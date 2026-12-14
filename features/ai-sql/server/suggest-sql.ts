import "server-only";

import {
  type SchemaColumnPick,
  type WireFilterColumnPayload,
  assignUniqueParamNames,
  parameterDefinitionsFromWireColumns,
} from "@/features/ai-sql/lib/filter-columns";
import { logAiSuggestion } from "@/features/ai-sql/server/ai-suggestion-repository";
import { suggestSqlWithGemini } from "@/features/ai-sql/server/gemini";
import { ENGINES } from "@/features/data-sources/lib/engines";
import { getDataSourceRepository } from "@/features/data-sources/server/data-source-repository";
import type { DataSourceType } from "@/features/data-sources/types";
import type { ReportParameterDefinition } from "@/features/reports/types";
import { badRequest, notFound } from "@/features/shared/lib/app-error";

function buildWireFiltersPrompt(
  currentSql: string,
  definitions: ReportParameterDefinition[],
  bindings: WireFilterColumnPayload[],
  dataSourceType: DataSourceType,
): string {
  const dialectLabel = ENGINES[dataSourceType].aiDialect;
  const paramLines = definitions
    .map((definition) => {
      const label = definition.label ? ` — ${definition.label}` : "";
      return `- :${definition.name} (${definition.type})${label}: filtro opcional; quando NULL ou vazio, nao aplicar.`;
    })
    .join("\n");

  const mappingLines = bindings
    .map(
      (binding) =>
        `- :${binding.paramName} -> coluna "${binding.tableSchema}.${binding.tableName}.${binding.columnName}" (${dialectLabel} ${binding.dataType}); tipo de parametro ${binding.parameterType}.`,
    )
    .join("\n");

  return [
    `TAREFA: Ajuste APENAS a consulta SQL abaixo para suportar os parametros nomeados listados (${dialectLabel} :nome_snake).`,
    "Use OBRIGATORIAMENTE o mapeamento parametro -> coluna abaixo para saber qual coluna filtrar em cada :param.",
    "Preserve joins, SELECT, GROUP BY, ORDER BY quando possivel; altere sobretudo o WHERE para filtros opcionais.",
    "Todos os parametros sao opcionais: quando :param for NULL ou texto vazio apos trim, ignore esse filtro.",
    {
      mssql:
        "Para texto use LIKE '%' + :param + '%' quando fizer sentido; para datas use CAST/CONVERT e DATEADD do T-SQL.",
      mysql:
        "Para texto em colunas de texto/nome use LIKE + CONCAT quando fizer sentido; para datas/timestamps use funcoes MySQL.",
      postgres:
        "Para texto em colunas de texto/nome use ILIKE parcial quando fizer sentido; para datas/timestamps compare com cast adequado.",
    }[dataSourceType],
    "Nao invente colunas fora do mapeamento.",
    "",
    "Mapeamento parametro -> coluna fisica:",
    mappingLines,
    "",
    "Lista dos parametros:",
    paramLines,
    "",
    "SQL atual (devolva uma unica SELECT completa e valida):",
    "```sql",
    currentSql.trim(),
    "```",
  ].join("\n");
}

function buildFixPrompt(
  currentSql: string,
  errorMessage: string,
  dialectLabel: string,
): string {
  return [
    `TAREFA: Corrija a consulta ${dialectLabel} abaixo, que falhou ao executar.`,
    "Mantenha a intencao original (mesmas colunas e filtros); altere o minimo necessario.",
    "Use somente tabelas e colunas que existam no schema. Preserve os parametros :nome existentes.",
    "Explique a causa do erro em uma frase nas assumptions.",
    "",
    "Erro retornado pelo banco:",
    errorMessage.slice(0, 1500),
    "",
    "SQL com erro (devolva uma unica SELECT completa e valida):",
    "```sql",
    currentSql.trim(),
    "```",
  ].join("\n");
}

export async function suggestSqlForDataSource(input: {
  userId: string;
  dataSourceId: string;
  prompt: string;
  mode?: "full" | "wire_filters" | "fix";
  currentSql?: string;
  /** Mensagem de erro da execução, usada no modo `fix`. */
  errorMessage?: string;
  /** Colunas escolhidas no admin (sem paramName — gerado no servidor). */
  filterColumns?: SchemaColumnPick[];
}): Promise<{
  sql: string;
  assumptions: string[];
  parameterDefinitions?: ReportParameterDefinition[];
}> {
  const dataSource = await getDataSourceRepository().get(input.dataSourceId);

  if (!dataSource) {
    throw notFound("Fonte de dados nao encontrada.");
  }

  if (!dataSource.schemaDoc) {
    throw badRequest("Gere ou informe o schema Markdown antes de usar IA.");
  }

  if (input.mode === "fix") {
    const sql = input.currentSql?.trim();

    if (!sql || !input.errorMessage?.trim()) {
      throw badRequest("Informe a SQL e o erro para a correcao.");
    }

    const suggestion = await suggestSqlWithGemini({
      userPrompt: buildFixPrompt(
        sql,
        input.errorMessage,
        ENGINES[dataSource.type].aiDialect,
      ),
      schemaDoc: dataSource.schemaDoc,
      dataSourceType: dataSource.type,
    });

    await logAiSuggestion({
      userId: input.userId,
      dataSourceId: input.dataSourceId,
      userPrompt: `[fix] ${input.errorMessage.slice(0, 500)}`,
      proposedSql: suggestion.sql,
    });

    return { sql: suggestion.sql, assumptions: suggestion.assumptions };
  }

  if (input.mode === "wire_filters") {
    const picks = input.filterColumns ?? [];

    if (picks.length === 0) {
      throw badRequest("Selecione pelo menos uma coluna para filtro.");
    }

    const sql = input.currentSql?.trim();

    if (!sql) {
      throw badRequest(
        "Cole ou escreva a SQL atual no editor antes de encaixar filtros.",
      );
    }

    const bindings = assignUniqueParamNames(picks);
    const definitions = parameterDefinitionsFromWireColumns(bindings);
    const userPrompt = buildWireFiltersPrompt(
      sql,
      definitions,
      bindings,
      dataSource.type,
    );

    const suggestion = await suggestSqlWithGemini({
      userPrompt,
      schemaDoc: dataSource.schemaDoc,
      dataSourceType: dataSource.type,
    });

    await logAiSuggestion({
      userId: input.userId,
      dataSourceId: input.dataSourceId,
      userPrompt: `[wire_filters] ${userPrompt.slice(0, 2000)}`,
      proposedSql: suggestion.sql,
    });

    return {
      sql: suggestion.sql,
      assumptions: suggestion.assumptions,
      parameterDefinitions: definitions,
    };
  }

  if (input.prompt.trim().length < 8) {
    throw badRequest("Descreva melhor o relatorio desejado.");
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
