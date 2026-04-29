import "server-only";
import { z } from "zod";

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

  const prompt = [
    "Voce gera rascunhos SQL para relatorios.",
    'Responda somente JSON com {"sql": string, "assumptions": string[]}.',
    "Use apenas SELECT, nunca escreva comandos de escrita ou DDL.",
    "Nao invente tabelas ou colunas fora do schema abaixo.",
    `Dialeto: ${input.dataSourceType}.`,
    "",
    "Schema em Markdown:",
    input.schemaDoc,
    "",
    "Pedido do usuario:",
    input.userPrompt,
  ].join("\n");
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              sql: { type: "STRING" },
              assumptions: {
                type: "ARRAY",
                items: { type: "STRING" },
              },
            },
            required: ["sql", "assumptions"],
          },
        },
      }),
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

  const suggestion = responseSchema.parse(JSON.parse(text));
  assertReadOnlySelectSql(suggestion.sql);

  return suggestion;
}
