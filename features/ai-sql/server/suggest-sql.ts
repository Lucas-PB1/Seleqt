import "server-only";

import { logAiSuggestion } from "@/features/ai-sql/server/ai-suggestion-repository";
import { suggestSqlWithGemini } from "@/features/ai-sql/server/gemini";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import { badRequest, notFound } from "@/features/shared/lib/app-error";

export async function suggestSqlForDataSource(input: {
  userId: string;
  dataSourceId: string;
  prompt: string;
}) {
  if (input.prompt.trim().length < 8) {
    throw badRequest("Descreva melhor o relatorio desejado.");
  }

  const dataSource = await getDataSourceRepository().get(input.dataSourceId);

  if (!dataSource) {
    throw notFound("Fonte de dados nao encontrada.");
  }

  if (!dataSource.schemaDoc) {
    throw badRequest("Gere ou informe o schema Markdown antes de usar IA.");
  }

  const suggestion = await suggestSqlWithGemini({
    userPrompt: input.prompt,
    schemaDoc: dataSource.schemaDoc,
    dataSourceType: dataSource.type,
  });

  await logAiSuggestion({
    userId: input.userId,
    dataSourceId: input.dataSourceId,
    userPrompt: input.prompt,
    proposedSql: suggestion.sql,
  });

  return suggestion;
}
