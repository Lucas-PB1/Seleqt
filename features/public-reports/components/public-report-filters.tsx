"use client";

import { useCallback, useMemo, useState } from "react";

import { useRouter } from "next/navigation";

import type { ReportParameterDefinition } from "@/features/reports/types";
import {
  Button,
  Field,
  Input,
  LinkButton,
  Select,
} from "@/features/shared/components/ui";

type PublicReportFiltersProps = {
  slug: string;
  token?: string;
  pageSize: number;
  definitions: ReportParameterDefinition[];
  /** Valores atuais vindos da URL (nomes dos parâmetros do relatório). */
  currentValues: Record<string, string | undefined>;
};

function buildQueryString(
  slug: string,
  token: string | undefined,
  pageSize: number,
  values: Record<string, string>,
) {
  const params = new URLSearchParams();
  if (token) {
    params.set("t", token);
  }
  params.set("pageSize", String(pageSize));
  for (const [key, value] of Object.entries(values)) {
    if (value !== "") {
      params.set(key, value);
    }
  }
  return `/r/${slug}?${params.toString()}`;
}

export function PublicReportFilters({
  slug,
  token,
  pageSize,
  definitions,
  currentValues,
}: PublicReportFiltersProps) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const def of definitions) {
      const fromUrl = currentValues[def.name];
      if (fromUrl != null) {
        initial[def.name] = fromUrl;
      } else if (def.defaultValue != null) {
        initial[def.name] = def.defaultValue;
      } else {
        initial[def.name] = "";
      }
    }
    return initial;
  });

  const hasFilters = definitions.length > 0;

  const clearHref = useMemo(
    () => buildQueryString(slug, token, pageSize, {}),
    [slug, token, pageSize],
  );

  const apply = useCallback(() => {
    router.replace(buildQueryString(slug, token, pageSize, values));
  }, [router, slug, token, pageSize, values]);

  if (!hasFilters) {
    return null;
  }

  return (
    <section className="rs-card p-4 sm:p-5">
      <h2 className="rs-section-title">Filtros</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {definitions.map((def) => {
          const id = `filter-${def.name}`;
          const label =
            def.label?.trim() ||
            def.name
              .replace(/[_-]+/g, " ")
              .replace(/^\w/, (c) => c.toUpperCase());

          if (def.type === "boolean") {
            return (
              <div className="sm:col-span-1" key={def.name}>
                <Field htmlFor={id} label={label} required={def.required}>
                  <Select
                    id={id}
                    onChange={(event) =>
                      setValues((previous) => ({
                        ...previous,
                        [def.name]: event.target.value,
                      }))
                    }
                    required={def.required}
                    value={values[def.name] ?? ""}
                  >
                    {!def.required ? <option value="">—</option> : null}
                    <option value="true">Sim</option>
                    <option value="false">Não</option>
                  </Select>
                </Field>
              </div>
            );
          }

          if (def.type === "date") {
            return (
              <div className="sm:col-span-1" key={def.name}>
                <Field htmlFor={id} label={label} required={def.required}>
                  <Input
                    id={id}
                    onChange={(event) =>
                      setValues((previous) => ({
                        ...previous,
                        [def.name]: event.target.value,
                      }))
                    }
                    required={def.required}
                    type="date"
                    value={values[def.name] ?? ""}
                  />
                </Field>
              </div>
            );
          }

          if (def.type === "number") {
            return (
              <div className="sm:col-span-1" key={def.name}>
                <Field htmlFor={id} label={label} required={def.required}>
                  <Input
                    id={id}
                    inputMode="decimal"
                    onChange={(event) =>
                      setValues((previous) => ({
                        ...previous,
                        [def.name]: event.target.value,
                      }))
                    }
                    placeholder={def.defaultValue}
                    required={def.required}
                    type="text"
                    value={values[def.name] ?? ""}
                  />
                </Field>
              </div>
            );
          }

          return (
            <div className="sm:col-span-1" key={def.name}>
              <Field htmlFor={id} label={label} required={def.required}>
                <Input
                  id={id}
                  onChange={(event) =>
                    setValues((previous) => ({
                      ...previous,
                      [def.name]: event.target.value,
                    }))
                  }
                  placeholder={def.defaultValue}
                  required={def.required}
                  type="text"
                  value={values[def.name] ?? ""}
                />
              </Field>
            </div>
          );
        })}
      </div>
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          apply();
        }}
      >
        <Button type="submit">Aplicar filtros</Button>
        <LinkButton href={clearHref} variant="secondary">
          Limpar
        </LinkButton>
      </form>
    </section>
  );
}
