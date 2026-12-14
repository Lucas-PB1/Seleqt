"use server";

import { revalidatePath } from "next/cache";

import { requireAdminSession } from "@/features/auth/server/authorization";
import {
  dataSourceCreateSchema,
  dataSourceUpdateSchema,
} from "@/features/data-sources/lib/validation";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import {
  buildSchemaMarkdownForType,
  dataSourceTypeLabels,
  introspectDataSourceSchema,
  introspectSchemaFromConnectionStringForType,
  testConnectionStringForType,
} from "@/features/report-runner/server/sql-engines";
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
    type: formData.get("type"),
    connectionUrl: String(formData.get("connectionUrl") ?? ""),
    schemaVersion: optionalString(formData.get("schemaVersion")),
    schemaDoc: optionalString(formData.get("schemaDoc")),
  });
}

function parseUpdateForm(formData: FormData) {
  return dataSourceUpdateSchema.parse({
    name: formData.get("name"),
    type: formData.get("type"),
    connectionUrl: optionalString(formData.get("connectionUrl")),
    clearStoredConnection: formData.get("clearStoredConnection") === "on",
    schemaVersion: optionalString(formData.get("schemaVersion")),
    schemaDoc: optionalString(formData.get("schemaDoc")),
  });
}

export async function createDataSourceAction(formData: FormData) {
  await requireAdminSession();
  const parsed = parseCreateForm(formData);
  const url = parsed.connectionUrl.trim();
  const typeLabel = dataSourceTypeLabels[parsed.type];

  try {
    const test = await testConnectionStringForType(parsed.type, url);

    if (!test.ok) {
      throw integrationError(`Conexao ${typeLabel} recusou antes de gravar.`);
    }
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw integrationError(
      `Nao foi possivel ligar ao ${typeLabel}. Verifique a URL antes de salvar.`,
    );
  }

  let schema;

  try {
    schema = await introspectSchemaFromConnectionStringForType(
      parsed.type,
      url,
    );
  } catch (error) {
    if (isAppError(error)) {
      throw error;
    }

    throw integrationError(
      "Ligou ao servidor mas falhou ao ler o schema ao gravar.",
    );
  }

  const schemaVersion = new Date().toISOString().slice(0, 10);
  const schemaDoc = buildSchemaMarkdownForType({
    type: parsed.type,
    schemaVersion,
    ...schema,
  });

  await getDataSourceRepository().create({
    name: parsed.name,
    type: parsed.type,
    connectionUrl: url,
    schemaVersion,
    schemaDoc,
  });

  revalidatePath("/admin/data-sources");
}

export async function updateDataSourceAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  const parsed = parseUpdateForm(formData);
  const newUrl = parsed.connectionUrl?.trim();
  const typeLabel = dataSourceTypeLabels[parsed.type];
  const repository = getDataSourceRepository();
  const existing = await repository.get(id);

  if (!existing) {
    throw notFound("Fonte de dados nao encontrada.");
  }

  if (existing.type !== parsed.type && !newUrl) {
    throw badRequest(
      "Informe uma nova URL de conexao ao trocar o tipo da fonte.",
    );
  }

  if (newUrl) {
    try {
      const test = await testConnectionStringForType(parsed.type, newUrl);

      if (!test.ok) {
        throw integrationError(`Conexao ${typeLabel} recusou antes de gravar.`);
      }
    } catch (error) {
      if (isAppError(error)) {
        throw error;
      }

      throw integrationError(
        `Nao foi possivel validar a nova URL ${typeLabel} antes de gravar.`,
      );
    }
  }

  await repository.update(id, parsed);
  revalidatePath("/admin/data-sources");
}

export async function deleteDataSourceAction(formData: FormData) {
  await requireAdminSession();
  const id = String(formData.get("id") ?? "");
  await getDataSourceRepository().delete(id);
  revalidatePath("/admin/data-sources");
}

/** Introspeciona a fonte e grava `schemaDoc` + `schemaVersion`. */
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
  const schema = await introspectDataSourceSchema(existing);
  const markdown = buildSchemaMarkdownForType({
    type: existing.type,
    schemaVersion,
    ...schema,
  });

  await getDataSourceRepository().update(id, {
    name: existing.name,
    type: existing.type,
    schemaVersion,
    schemaDoc: markdown,
  });

  revalidatePath("/admin/data-sources");
}
