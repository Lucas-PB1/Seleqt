import "server-only";
import { z } from "zod";

import { getUnsafePostgresDateSqlIssue } from "@/features/ai-sql/lib/postgres-sql-ai-lint";
import type { AiSqlSuggestion } from "@/features/ai-sql/types";
import type { DataSourceType } from "@/features/data-sources/types";
import { assertReadOnlySelectSql } from "@/features/report-runner/lib/sql-guard";
import {
  configurationError,
  integrationError,
} from "@/features/shared/lib/app-error";

const responseSchema = z.object({
  sql: z.string().trim().min(1),
  assumptions: z.array(z.string()).default([]),
});

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};

const COMMON_RULES = [
  "Voce gera rascunhos SQL para relatorios.",
  'Responda somente JSON com {"sql": string, "assumptions": string[]}.',
  "Use apenas SELECT, nunca escreva comandos de escrita ou DDL.",
  "Nao invente tabelas ou colunas fora do schema abaixo.",
  "Se precisar de parametros dinamicos no relatorio, use :nome_snake_case e liste nas assumptions; senao use literais fixos.",
].join("\n");

const POSTGRES_RULES = [
  "**Datas e INTERVAL no Postgres (obrigatorio seguir):**",
  "- PROIBIDO: INTERVAL '', \"\"::interval, ''::date, ''::timestamp, CAST('' AS INTERVAL), TIMESTAMP ''.",
  "- PERMITIDO: INTERVAL '1 month', INTERVAL '30 days', INTERVAL '7 days', INTERVAL '12 hours'.",
  "- PERMITIDO: current_date, now(), CURRENT_TIMESTAMP, constantes 'YYYY-MM-DD'::date.",
  "- Para ultimos N dias: coluna >= current_date - INTERVAL '30 days' (ajuste o numero).",
  "",
  "Exemplos CORRETOS:",
  "  WHERE emitido_em >= current_date - INTERVAL '12 months'",
  "  WHERE criado_em BETWEEN date '2025-01-01' AND date '2025-12-31'",
  "  WHERE criado_em >= now() - INTERVAL '7 days'",
  "",
  "Exemplos ERRADOS (nunca escreva assim):",
  "  WHERE x > INTERVAL ''",
  "  WHERE x > ''::interval",
].join("\n");

const MYSQL_RULES = [
  "**MySQL (obrigatorio seguir):**",
  "- Gere SQL compativel com MySQL 8.",
  "- Nao use casts Postgres como ::date, ::timestamp ou ILIKE.",
  "- Para ultimos N dias, prefira DATE_SUB(CURDATE(), INTERVAL 30 DAY).",
  "- Para texto parcial, use LIKE com CONCAT('%', :param, '%') quando fizer sentido.",
].join("\n");

const MSSQL_RULES = [
  "**SQL Server / T-SQL (obrigatorio seguir):**",
  "- Gere T-SQL compativel com SQL Server 2019+. Nao use LIMIT, ILIKE, :: nem backticks.",
  "- Para limitar linhas use SELECT TOP (n) ou ORDER BY ... OFFSET n ROWS FETCH NEXT m ROWS ONLY.",
  "- Datas: DATEADD(day, -30, CAST(GETDATE() AS date)), CONVERT/FORMAT para texto.",
  "- Texto parcial: LIKE '%' + :param + '%'. Identificadores com colchetes [assim] quando necessario.",
  "- Nunca use INTO, EXEC, sp_*, xp_*: apenas SELECT/WITH.",
].join("\n");

const GEMINI_RETRY_MAX_ATTEMPTS = 4;
const GEMINI_RETRY_BASE_MS = 900;

type GeminiErrorBody = {
  error?: { code?: number; message?: string; status?: string };
};

function parseGeminiErrorBody(text: string): GeminiErrorBody | undefined {
  try {
    return JSON.parse(text) as GeminiErrorBody;
  } catch {
    return undefined;
  }
}

function isRetryableGeminiHttpStatus(status: number, body?: GeminiErrorBody) {
  if (status === 429 || status === 503 || status === 500 || status === 502) {
    return true;
  }
  const s = body?.error?.status;
  return (
    s === "UNAVAILABLE" ||
    s === "RESOURCE_EXHAUSTED" ||
    s === "DEADLINE_EXCEEDED"
  );
}

function delay(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function generateGeminiJson(
  apiKey: string,
  model: string,
  fullPrompt: string,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const requestBody = JSON.stringify({
    contents: [
      {
        parts: [{ text: fullPrompt }],
        role: "user",
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        properties: {
          assumptions: {
            items: { type: "STRING" },
            type: "ARRAY",
          },
          sql: { type: "STRING" },
        },
        required: ["sql", "assumptions"],
        type: "OBJECT",
      },
      temperature: 0.15,
    },
  });

  let lastStatus = 0;
  let lastBodyText = "";
  let lastParsed: GeminiErrorBody | undefined;

  for (let attempt = 0; attempt < GEMINI_RETRY_MAX_ATTEMPTS; attempt++) {
    const response = await fetch(url, {
      body: requestBody,
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    if (response.ok) {
      const data = (await response.json()) as GeminiResponse;
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        throw integrationError("Gemini nao retornou SQL.");
      }

      return text;
    }

    lastStatus = response.status;
    lastBodyText = await response.text();
    lastParsed = parseGeminiErrorBody(lastBodyText);
    console.error("Gemini request failed", lastBodyText);

    const retryable = isRetryableGeminiHttpStatus(lastStatus, lastParsed);
    if (retryable && attempt < GEMINI_RETRY_MAX_ATTEMPTS - 1) {
      const backoff =
        GEMINI_RETRY_BASE_MS * 2 ** attempt + Math.floor(Math.random() * 200);
      await delay(Math.min(backoff, 12_000));
      continue;
    }

    const overload =
      lastStatus === 503 ||
      lastParsed?.error?.status === "UNAVAILABLE" ||
      /high demand/i.test(lastParsed?.error?.message ?? "");

    throw integrationError(
      overload
        ? "Gemini esta sobrecarregado no momento (503). Ja tentamos novamente automaticamente; aguarde um pouco e tente outra vez."
        : "Gemini indisponivel.",
    );
  }

  throw integrationError("Gemini indisponivel.");
}

function buildFullPrompt(input: {
  schemaDoc: string;
  dataSourceType: DataSourceType;
  userSection: string;
}): string {
  return [
    COMMON_RULES,
    {
      mssql: MSSQL_RULES,
      mysql: MYSQL_RULES,
      postgres: POSTGRES_RULES,
    }[input.dataSourceType],
    `Dialeto: ${input.dataSourceType}.`,
    "",
    "Schema em Markdown:",
    input.schemaDoc,
    "",
    input.userSection,
  ].join("\n");
}

export async function suggestSqlWithGemini(input: {
  userPrompt: string;
  schemaDoc: string;
  dataSourceType: DataSourceType;
}): Promise<AiSqlSuggestion> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  if (!apiKey) {
    throw configurationError("GEMINI_API_KEY ausente.");
  }

  let userSection = ["Pedido do usuario:", input.userPrompt.trim()].join("\n");

  for (let attempt = 0; attempt < 2; attempt++) {
    const fullPrompt = buildFullPrompt({
      dataSourceType: input.dataSourceType,
      schemaDoc: input.schemaDoc,
      userSection,
    });

    const text = await generateGeminiJson(apiKey, model, fullPrompt);
    const suggestion = responseSchema.parse(JSON.parse(text));

    assertReadOnlySelectSql(suggestion.sql, input.dataSourceType);

    const lintIssue =
      input.dataSourceType === "postgres"
        ? getUnsafePostgresDateSqlIssue(suggestion.sql)
        : null;

    if (!lintIssue) {
      return suggestion;
    }

    if (attempt === 1) {
      throw integrationError(
        `O Gemini gerou SQL com problema de data/INTERVAL (${lintIssue}) Ajuste o pedido ou use SQL manual.`,
      );
    }

    userSection = [
      "CORRECAO OBRIGATORIA — a SQL anterior foi invalida para Postgres.",
      `Problema detectado: ${lintIssue}`,
      "Gere NOVAMENTE o JSON completo com uma SQL diferente que cumpra o pedido original, sem strings vazias em casts nem INTERVAL vazio.",
      "",
      "Pedido original do usuario:",
      input.userPrompt.trim(),
      "",
      "SQL incorreta (nao repita este padrao):",
      suggestion.sql,
    ].join("\n");
  }

  throw integrationError(
    "Nao foi possivel obter SQL valida apos nova tentativa.",
  );
}
