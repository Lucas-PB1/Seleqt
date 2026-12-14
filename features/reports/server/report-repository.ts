import { FieldValue } from "firebase-admin/firestore";
import "server-only";

import type { Report, ReportInput } from "@/features/reports/types";
import { conflict, notFound } from "@/features/shared/lib/app-error";
import { nowIso, toIsoDate } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { getOptionalFirestore } from "@/features/shared/server/firebase-admin";
import { sharedMemoryMap } from "@/features/shared/server/memory-store";

/** Firestore não aceita `undefined` nos valores do documento. */
function omitUndefinedValues<T extends Record<string, unknown>>(object: T): T {
  return Object.fromEntries(
    Object.entries(object).filter(([, value]) => value !== undefined),
  ) as T;
}

const CLEARABLE_FIELDS = [
  "description",
  "publicSlug",
  "defaultTimezone",
  "columnPresentation",
] as const;

export type ReportRepository = {
  list(): Promise<Report[]>;
  get(id: string): Promise<Report | null>;
  getBySlug(slug: string): Promise<Report | null>;
  create(input: ReportInput): Promise<Report>;
  update(id: string, input: ReportInput): Promise<Report>;
  delete(id: string): Promise<void>;
};

const memoryReports = sharedMemoryMap<Report>("reports");

function normalizeReport(id: string, data: Record<string, unknown>): Report {
  return {
    id,
    name: String(data.name ?? ""),
    description:
      typeof data.description === "string" ? data.description : undefined,
    dataSourceId: String(data.dataSourceId ?? ""),
    sql: String(data.sql ?? ""),
    parameterDefinitions: Array.isArray(data.parameterDefinitions)
      ? (data.parameterDefinitions as Report["parameterDefinitions"])
      : [],
    status: data.status === "published" ? "published" : "draft",
    publicEnabled: data.publicEnabled === true,
    publicSlug:
      typeof data.publicSlug === "string" ? data.publicSlug : undefined,
    publicAccess: data.publicAccess === "token" ? "token" : "open",
    publicTokenHash:
      typeof data.publicTokenHash === "string"
        ? data.publicTokenHash
        : undefined,
    defaultTimezone:
      typeof data.defaultTimezone === "string"
        ? data.defaultTimezone
        : undefined,
    columnPresentation:
      data.columnPresentation &&
      typeof data.columnPresentation === "object" &&
      !Array.isArray(data.columnPresentation)
        ? (data.columnPresentation as Report["columnPresentation"])
        : undefined,
    createdAt: toIsoDate(data.createdAt),
    updatedAt: toIsoDate(data.updatedAt),
  };
}

function assertUniqueSlug(report: ReportInput, currentId?: string) {
  if (!report.publicSlug) {
    return;
  }

  const exists = [...memoryReports.values()].some(
    (item) => item.publicSlug === report.publicSlug && item.id !== currentId,
  );

  if (exists) {
    throw conflict("Slug publico ja esta em uso.");
  }
}

class MemoryReportRepository implements ReportRepository {
  async list() {
    return [...memoryReports.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }

  async get(id: string) {
    return memoryReports.get(id) ?? null;
  }

  async getBySlug(slug: string) {
    return (
      [...memoryReports.values()].find(
        (report) => report.publicSlug === slug,
      ) ?? null
    );
  }

  async create(input: ReportInput) {
    assertUniqueSlug(input);
    const timestamp = nowIso();
    const report: Report = {
      id: createId("rep"),
      ...input,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    memoryReports.set(report.id, report);
    return report;
  }

  async update(id: string, input: ReportInput) {
    const existing = memoryReports.get(id);

    if (!existing) {
      throw notFound("Relatorio nao encontrado.");
    }

    assertUniqueSlug(input, id);
    const report: Report = {
      ...existing,
      ...input,
      updatedAt: nowIso(),
    };

    memoryReports.set(id, report);
    return report;
  }

  async delete(id: string) {
    memoryReports.delete(id);
  }
}

class FirestoreReportRepository implements ReportRepository {
  constructor(
    private readonly firestore: NonNullable<
      ReturnType<typeof getOptionalFirestore>
    >,
  ) {}

  async list() {
    const snapshot = await this.firestore
      .collection("reports")
      .orderBy("name")
      .get();
    return snapshot.docs.map((doc) => normalizeReport(doc.id, doc.data()));
  }

  async get(id: string) {
    const snapshot = await this.firestore.collection("reports").doc(id).get();

    if (!snapshot.exists) {
      return null;
    }

    return normalizeReport(snapshot.id, snapshot.data() ?? {});
  }

  async getBySlug(slug: string) {
    const snapshot = await this.firestore
      .collection("reports")
      .where("publicSlug", "==", slug)
      .limit(1)
      .get();
    const [doc] = snapshot.docs;

    if (!doc) {
      return null;
    }

    return normalizeReport(doc.id, doc.data());
  }

  async create(input: ReportInput) {
    if (input.publicSlug && (await this.getBySlug(input.publicSlug))) {
      throw conflict("Slug publico ja esta em uso.");
    }

    const ref = this.firestore.collection("reports").doc();
    const timestamp = nowIso();
    const data = omitUndefinedValues({
      ...input,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    await ref.set(data);

    return normalizeReport(ref.id, data);
  }

  async update(id: string, input: ReportInput) {
    const existing = await this.get(id);

    if (!existing) {
      throw notFound("Relatorio nao encontrado.");
    }

    if (input.publicSlug) {
      const reportBySlug = await this.getBySlug(input.publicSlug);

      if (reportBySlug && reportBySlug.id !== id) {
        throw conflict("Slug publico ja esta em uso.");
      }
    }

    const data = omitUndefinedValues({
      ...input,
      updatedAt: nowIso(),
    });
    /** Com `merge`, omitir a chave mantém o valor antigo; campos limpos precisam ser apagados. */
    const cleared = Object.fromEntries(
      CLEARABLE_FIELDS.filter((key) => input[key] === undefined).map((key) => [
        key,
        FieldValue.delete(),
      ]),
    );

    await this.firestore
      .collection("reports")
      .doc(id)
      .set({ ...data, ...cleared }, { merge: true });

    return normalizeReport(id, {
      ...existing,
      ...data,
      ...Object.fromEntries(CLEARABLE_FIELDS.map((key) => [key, input[key]])),
    });
  }

  async delete(id: string) {
    await this.firestore.collection("reports").doc(id).delete();
  }
}

export function getReportRepository(): ReportRepository {
  const firestore = getOptionalFirestore();

  if (firestore) {
    return new FirestoreReportRepository(firestore);
  }

  return new MemoryReportRepository();
}
