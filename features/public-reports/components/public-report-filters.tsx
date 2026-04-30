"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import type { ReportParameterDefinition } from "@/features/reports/types";

type PublicReportFiltersProps = {
  slug: string;
  token?: string;
  pageSize: number;
  definitions: ReportParameterDefinition[];
  /** Valores atuais vindos da URL (nomes dos parâmetros do relatório). */
  currentValues: Record<string, string | undefined>;
};

const fieldClass =
  "h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";
const labelClass = "mb-1 block text-xs font-medium text-zinc-600";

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
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="text-sm font-semibold text-zinc-950">Filtros</h2>
      <p className="mt-1 text-xs leading-relaxed text-zinc-600">
        Cada campo envia o valor na URL com o{" "}
        <strong className="font-medium text-zinc-800">mesmo nome</strong> definido nos parâmetros do
        relatório — mas{" "}
        <strong className="font-medium text-zinc-800">
          a SQL tem de usar esse nome com dois pontos no WHERE
        </strong>{" "}
        (ex.: <code className="rounded bg-zinc-100 px-1 font-mono text-[11px]">:nome_cliente</code>), senão
        o resultado não muda. Aplicar recarrega desde a primeira página.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {definitions.map((def) => {
          const id = `filter-${def.name}`;
          const label = def.label?.trim() || def.name;

          if (def.type === "boolean") {
            return (
              <div className="sm:col-span-1" key={def.name}>
                <label className={labelClass} htmlFor={id}>
                  {label}
                  {def.required ? " *" : null}
                </label>
                <select
                  className={fieldClass}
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
                </select>
              </div>
            );
          }

          if (def.type === "date") {
            return (
              <div className="sm:col-span-1" key={def.name}>
                <label className={labelClass} htmlFor={id}>
                  {label}
                  {def.required ? " *" : null}
                </label>
                <input
                  className={fieldClass}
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
              </div>
            );
          }

          if (def.type === "number") {
            return (
              <div className="sm:col-span-1" key={def.name}>
                <label className={labelClass} htmlFor={id}>
                  {label}
                  {def.required ? " *" : null}
                </label>
                <input
                  className={fieldClass}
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
              </div>
            );
          }

          return (
            <div className="sm:col-span-1" key={def.name}>
              <label className={labelClass} htmlFor={id}>
                {label}
                {def.required ? " *" : null}
              </label>
              <input
                className={fieldClass}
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
        <button
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
          type="submit"
        >
          Aplicar filtros
        </button>
        <a
          className="inline-flex items-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          href={clearHref}
        >
          Limpar
        </a>
      </form>
    </section>
  );
}
