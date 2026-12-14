"use client";

import { useMemo, useState } from "react";

import { Plus, Trash2 } from "lucide-react";

import type { ColumnSemantic } from "@/features/report-runner/types";
import type {
  ParameterType,
  ReportColumnPresentation,
  ReportParameterDefinition,
} from "@/features/reports/types";
import { Button, Field, Input, Select } from "@/features/shared/components/ui";

const parameterTypes: ParameterType[] = ["text", "number", "date", "boolean"];
const semanticTypes: ColumnSemantic[] = [
  "text",
  "integer",
  "decimal",
  "date",
  "datetime",
  "boolean",
  "json",
  "id",
];

type PresentationRow = {
  key: string;
  columnName: string;
  headerLabel: string;
  semantic: "" | ColumnSemantic;
  format: string;
};

function createKey() {
  return crypto.randomUUID();
}

function normalizeParameters(parameters: ReportParameterDefinition[]) {
  return parameters.map((parameter) => ({
    ...parameter,
    label: parameter.label ?? "",
    defaultValue: parameter.defaultValue ?? "",
  }));
}

function presentationToRows(
  presentation?: Record<string, ReportColumnPresentation>,
): PresentationRow[] {
  return Object.entries(presentation ?? {}).map(([columnName, value]) => ({
    key: createKey(),
    columnName,
    headerLabel: value.headerLabel ?? "",
    semantic: value.semantic ?? "",
    format: value.format ?? "",
  }));
}

function compactPresentation(rows: PresentationRow[]) {
  const entries = rows
    .map((row) => {
      const columnName = row.columnName.trim();
      if (!columnName) {
        return null;
      }

      const value: ReportColumnPresentation = {
        format: row.format.trim() || undefined,
        headerLabel: row.headerLabel.trim() || undefined,
        semantic: row.semantic || undefined,
      };

      return [columnName, value] as const;
    })
    .filter((entry): entry is readonly [string, ReportColumnPresentation] =>
      Boolean(entry),
    );

  return Object.fromEntries(entries);
}

function compactParameters(parameters: ReportParameterDefinition[]) {
  return parameters.map((parameter) => ({
    name: parameter.name.trim(),
    type: parameter.type,
    label: parameter.label?.trim() || undefined,
    required: parameter.required,
    defaultValue: parameter.defaultValue?.trim() || undefined,
  }));
}

function parseParametersFromHidden(value: string) {
  try {
    const parsed = JSON.parse(value) as ReportParameterDefinition[];
    if (!Array.isArray(parsed)) {
      return null;
    }
    return normalizeParameters(parsed);
  } catch {
    return null;
  }
}

export function ReportConfigurationEditor({
  initialParameters,
  initialColumnPresentation,
}: {
  initialParameters: ReportParameterDefinition[];
  initialColumnPresentation?: Record<string, ReportColumnPresentation>;
}) {
  const [parameters, setParameters] = useState(() =>
    normalizeParameters(initialParameters),
  );
  const [presentationRows, setPresentationRows] = useState(() =>
    presentationToRows(initialColumnPresentation),
  );

  const parameterDefinitionsJson = useMemo(
    () => JSON.stringify(compactParameters(parameters)),
    [parameters],
  );
  const columnPresentationJson = useMemo(
    () => JSON.stringify(compactPresentation(presentationRows)),
    [presentationRows],
  );

  return (
    <div className="space-y-6">
      <input
        name="parameterDefinitions"
        onInput={(event) => {
          const next = parseParametersFromHidden(event.currentTarget.value);
          if (next) {
            setParameters(next);
          }
        }}
        readOnly
        type="hidden"
        value={parameterDefinitionsJson}
      />
      <input
        name="columnPresentation"
        readOnly
        type="hidden"
        value={columnPresentationJson}
      />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="rs-section-title">Filtros públicos</h3>
            <p className="text-sm text-[var(--rs-ink-muted)]">
              Campos disponíveis na página pública do relatório.
            </p>
          </div>
          <Button
            icon={Plus}
            onClick={() =>
              setParameters((current) => [
                ...current,
                {
                  name: "",
                  type: "text",
                  label: "",
                  required: false,
                  defaultValue: "",
                },
              ])
            }
            size="sm"
            type="button"
            variant="secondary"
          >
            Adicionar filtro
          </Button>
        </div>

        {parameters.length === 0 ? (
          <div className="rounded-[var(--radius-surface)] border border-dashed border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 py-6 text-sm text-[var(--rs-ink-muted)]">
            Nenhum filtro público configurado.
          </div>
        ) : (
          <div className="space-y-3">
            {parameters.map((parameter, index) => (
              <div
                className="rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-white p-3"
                key={`${parameter.name}-${index}`}
              >
                <div className="grid gap-3 md:grid-cols-[1fr_1fr_11rem_auto]">
                  <Field label="Nome" required>
                    <Input
                      onChange={(event) =>
                        setParameters((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, name: event.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="nome_cliente"
                      value={parameter.name}
                    />
                  </Field>
                  <Field label="Rótulo">
                    <Input
                      onChange={(event) =>
                        setParameters((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, label: event.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Nome do cliente"
                      value={parameter.label ?? ""}
                    />
                  </Field>
                  <Field label="Tipo">
                    <Select
                      onChange={(event) =>
                        setParameters((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  type: event.target.value as ParameterType,
                                }
                              : item,
                          ),
                        )
                      }
                      value={parameter.type}
                    >
                      {parameterTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div className="flex items-end justify-end">
                    <Button
                      aria-label="Remover filtro"
                      icon={Trash2}
                      onClick={() =>
                        setParameters((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                      type="button"
                      variant="danger"
                    >
                      Remover
                    </Button>
                  </div>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto]">
                  <Field label="Valor padrão">
                    <Input
                      onChange={(event) =>
                        setParameters((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, defaultValue: event.target.value }
                              : item,
                          ),
                        )
                      }
                      value={parameter.defaultValue ?? ""}
                    />
                  </Field>
                  <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold text-[var(--rs-ink)]">
                    <input
                      checked={parameter.required}
                      className="h-4 w-4 rounded border-[var(--rs-border-strong)] text-[var(--rs-primary)] focus:ring-[var(--rs-primary)]"
                      onChange={(event) =>
                        setParameters((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, required: event.target.checked }
                              : item,
                          ),
                        )
                      }
                      type="checkbox"
                    />
                    Obrigatório
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-[var(--rs-border)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="rs-section-title">Apresentação de colunas</h3>
            <p className="text-sm text-[var(--rs-ink-muted)]">
              Rótulos e formatos aplicados às tabelas de prévia e públicas.
            </p>
          </div>
          <Button
            icon={Plus}
            onClick={() =>
              setPresentationRows((current) => [
                ...current,
                {
                  key: createKey(),
                  columnName: "",
                  headerLabel: "",
                  semantic: "",
                  format: "",
                },
              ])
            }
            size="sm"
            type="button"
            variant="secondary"
          >
            Adicionar coluna
          </Button>
        </div>

        {presentationRows.length === 0 ? (
          <div className="rounded-[var(--radius-surface)] border border-dashed border-[var(--rs-border)] bg-[var(--rs-surface-muted)] px-4 py-6 text-sm text-[var(--rs-ink-muted)]">
            As colunas usam os nomes e tipos detectados automaticamente.
          </div>
        ) : (
          <div className="space-y-3">
            {presentationRows.map((row) => (
              <div
                className="grid gap-3 rounded-[var(--radius-surface)] border border-[var(--rs-border)] bg-white p-3 md:grid-cols-[1fr_1fr_11rem_1fr_auto]"
                key={row.key}
              >
                <Field label="Coluna SQL" required>
                  <Input
                    onChange={(event) =>
                      setPresentationRows((current) =>
                        current.map((item) =>
                          item.key === row.key
                            ? { ...item, columnName: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="total"
                    value={row.columnName}
                  />
                </Field>
                <Field label="Rótulo">
                  <Input
                    onChange={(event) =>
                      setPresentationRows((current) =>
                        current.map((item) =>
                          item.key === row.key
                            ? { ...item, headerLabel: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="Total"
                    value={row.headerLabel}
                  />
                </Field>
                <Field label="Semântica">
                  <Select
                    onChange={(event) =>
                      setPresentationRows((current) =>
                        current.map((item) =>
                          item.key === row.key
                            ? {
                                ...item,
                                semantic: event.target.value as
                                  | ""
                                  | ColumnSemantic,
                              }
                            : item,
                        ),
                      )
                    }
                    value={row.semantic}
                  >
                    <option value="">Auto</option>
                    {semanticTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Formato">
                  <Input
                    onChange={(event) =>
                      setPresentationRows((current) =>
                        current.map((item) =>
                          item.key === row.key
                            ? { ...item, format: event.target.value }
                            : item,
                        ),
                      )
                    }
                    placeholder="currency:BRL"
                    value={row.format}
                  />
                </Field>
                <div className="flex items-end justify-end">
                  <Button
                    aria-label="Remover coluna"
                    icon={Trash2}
                    onClick={() =>
                      setPresentationRows((current) =>
                        current.filter((item) => item.key !== row.key),
                      )
                    }
                    type="button"
                    variant="danger"
                  >
                    Remover
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
