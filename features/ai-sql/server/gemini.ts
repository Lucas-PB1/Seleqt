import "server-only";
import { z } from "zod";

import { getUnsafePostgresDateSqlIssue } from "@/features/ai-sql/lib/postgres-sql-ai-lint";
import type { AiSqlSuggestion } from "@/features/ai-sql/types";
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

const STATIC_RULES = [
  "Voce gera rascunhos SQL para relatorios.",
  'Responda somente JSON com {"sql": string, "assumptions": string[]}.',
  "Use apenas SELECT, nunca escreva comandos de escrita ou DDL.",
  "Nao invente tabelas ou colunas fora do schema abaixo.",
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
  "",
  "Se precisar de parametros dinamicos no relatorio, use :nome_snake_case e liste nas assumptions; senao use literais fixos.",
].join("\n");

async function generateGeminiJson(
  apiKey: string,
  model: string,
  fullPrompt: string,
): Promise<string> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      body: JSON.stringify({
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
      }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    },
  );

  if (!response.ok) {
    console.error("Gemini request failed", await response.text());
    throw integrationError("Gemini indisponivel.");
  }

  const data = (await response.json()) as GeminiResponse;
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw integrationError("Gemini nao retornou SQL.");
  }

  return text;
}

function buildFullPrompt(input: {
  schemaDoc: string;
  dataSourceType: "postgres";
  userSection: string;
}): string {
  return [
    STATIC_RULES,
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
  dataSourceType: "postgres";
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

    assertReadOnlySelectSql(suggestion.sql);

    const lintIssue = getUnsafePostgresDateSqlIssue(suggestion.sql);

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

  throw integrationError("Nao foi possivel obter SQL valida apos nova tentativa.");
}
