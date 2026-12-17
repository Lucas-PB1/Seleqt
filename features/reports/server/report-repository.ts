import "server-only";

import type { Report, ReportInput } from "@/features/reports/types";
import { conflict, notFound } from "@/features/shared/lib/app-error";
import { nowIso, toIsoDate } from "@/features/shared/lib/dates";
import { createId } from "@/features/shared/lib/ids";
import { type Doc, documents } from "@/features/shared/server/database";

export type ReportRepository = {
  list(): Promise<Report[]>;
  get(id: string): Promise<Report | null>;
  getBySlug(slug: string): Promise<Report | null>;
  create(input: ReportInput): Promise<Report>;
  update(id: string, input: ReportInput): Promise<Report>;
  delete(id: string): Promise<void>;
};

const COLLECTION = "reports";

function normalizeReport(data: Doc & { id: string }): Report {
  return {
    id: data.id,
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

class SqliteReportRepository implements ReportRepository {
  async list() {
    const items = await documents.list(COLLECTION);

    return items
      .map(normalizeReport)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async get(id: string) {
    const data = await documents.get(COLLECTION, id);

    return data ? normalizeReport(data) : null;
  }

  async getBySlug(slug: string) {
    const data = await documents.findOne(COLLECTION, "publicSlug", slug);

    return data ? normalizeReport(data) : null;
  }

  async create(input: ReportInput) {
    await this.assertSlugFree(input.publicSlug);

    const timestamp = nowIso();
    const id = createId("rep");

    await documents.put(COLLECTION, id, {
      ...input,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    return (await this.get(id))!;
  }

  async update(id: string, input: ReportInput) {
    const existing = await this.get(id);

    if (!existing) {
      throw notFound("Relatorio nao encontrado.");
    }

    await this.assertSlugFree(input.publicSlug, id);

    /** Substitui o documento: campos omitidos (descricao, slug...) deixam de existir. */
    await documents.put(COLLECTION, id, {
      ...input,
      createdAt: existing.createdAt,
      updatedAt: nowIso(),
    });

    return (await this.get(id))!;
  }

  async delete(id: string) {
    await documents.remove(COLLECTION, id);
  }

  private async assertSlugFree(slug: string | undefined, currentId?: string) {
    if (!slug) {
      return;
    }

    const owner = await this.getBySlug(slug);

    if (owner && owner.id !== currentId) {
      throw conflict("Slug publico ja esta em uso.");
    }
  }
}

export function getReportRepository(): ReportRepository {
  return new SqliteReportRepository();
}
