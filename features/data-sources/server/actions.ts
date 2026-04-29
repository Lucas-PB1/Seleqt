"use server";

import { revalidatePath } from "next/cache";

import { requireAdminSession } from "@/features/auth/server/authorization";
import {
  dataSourceCreateSchema,
  dataSourceUpdateSchema,
} from "@/features/data-sources/lib/validation";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import { buildPostgresSchemaMarkdown } from "@/features/report-runner/lib/schema-markdown";
import {
  introspectPostgresSchema,
  introspectPostgresSchemaFromConnectionString,
  testPostgresConnectionString,
} from "@/features/report-runner/server/postgres";
import {
  badRequest,
  integrationError,
  isAppError,
  notFound,
} from "@/features/shared/lib/app-error";
import { optionalString } from "@/features/shared/lib/nullable";

function parseCreateForm(formData: FormData) {
  return dataSourceCreateSchema.parse({
    name: formData.get("name"),
    type: "postgres",
    postgresConnectionUrl: String(formData.get("postgresConnectionUrl") ?? ""),
    schemaVersion: optionalString(formData.get("schemaVersion")),
    schemaDoc: optionalString(formData.get("schemaDoc")),
  });
}

function parseUpdateForm(formData: FormData) {
  return dataSourceUpdateSchema.parse({
    name: formData.get("name"),
    type: "postgres",
    postgresConnectionUrl: optionalString(
      formData.get("postgresConnectionUrl"),
    ),
    clearStoredPostgresConnection:
      formData.get("clearStoredPostgresConnection") === "on",
    schemaVersion: optionalString(formData.get("schemaVersion")),
    schemaDoc: optionalString(formData.get("schemaDoc")),
  });
}

export async function createDataSourceAction(formData: FormData) {
  await requireAdminSession();
  const parsed = parseCreateForm(formData);
  const url = parsed.postgresConnectionUrl.trim();

  try {
    const test = await testPostgresConnectionString(url);

    if (!test.ok) {
      throw integrationError("Conexao Postgres recusou antes de gravar.");
    }
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw integrationError(
      "Nao foi possivel ligar ao Postgres. Verifique a URL antes de salvar.",
    );
  }

  let schema;

  try {
    schema = await introspectPostgresSchemaFromConnectionString(url);
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw integrationError(
      "Ligou ao servidor mas falhou ao ler o schema ao gravar.",
    );
  }

  const schemaVersion = new Date().toISOString().slice(0, 10);
  const schemaDoc = buildPostgresSchemaMarkdown({
    schemaVersion,
    defaultSchema: "public",
    ...schema,
  });

  await getDataSourceRepository().create({
    name: parsed.name,
    type: "postgres",
    postgresConnectionUrl: url,
    schemaVersion,
    schemaDoc,
  });

  revalidatePath("/admin/data-sources");
}

export async function updateDataSourceAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  const parsed = parseUpdateForm(formData);
  const newUrl = parsed.postgresConnectionUrl?.trim();

  if (newUrl) {
    try {
      const test = await testPostgresConnectionString(newUrl);

      if (!test.ok) {
        throw integrationError("Conexao Postgres recusou antes de gravar.");
      }
    } catch (error) {
      if (isAppError(error)) {
        throw error;
      }

      throw integrationError(
        "Nao foi possivel validar a nova URL Postgres antes de gravar.",
      );
    }
  }

  await getDataSourceRepository().update(id, parsed);
  revalidatePath("/admin/data-sources");
}

export async function deleteDataSourceAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  await getDataSourceRepository().delete(id);
  revalidatePath("/admin/data-sources");
}

/** Introspeciona o Postgres e grava `schemaDoc` + `schemaVersion` na fonte (mesmo fluxo que "Gerar schema", mas persiste). */
export async function syncDataSourceSchemaAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    throw badRequest("Informe a fonte.");
  }

  const existing = await getDataSourceRepository().get(id);

  if (!existing) {
    throw notFound("Fonte de dados nao encontrada.");
  }

  const schemaVersion = new Date().toISOString().slice(0, 10);
  const schema = await introspectPostgresSchema(existing);
  const markdown = buildPostgresSchemaMarkdown({
    schemaVersion,
    defaultSchema: "public",
    ...schema,
  });

  await getDataSourceRepository().update(id, {
    name: existing.name,
    type: "postgres",
    schemaVersion,
    schemaDoc: markdown,
  });

  revalidatePath("/admin/data-sources");
}
