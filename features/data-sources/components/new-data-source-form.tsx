"use client";

import { createDataSourceAction } from "@/features/data-sources/server/actions";
import { useCallback, useState } from "react";

const fieldClassName =
  "h-10 w-full rounded-md border border-zinc-400 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-600 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200";
const textAreaClassName =
  "min-h-40 w-full rounded-md border border-zinc-400 bg-zinc-100 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200";
const labelClassName = "mb-1 block text-sm font-medium text-zinc-900";

export function NewDataSourceForm() {
  const [url, setUrl] = useState("");
  const [verified, setVerified] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schemaMarkdown, setSchemaMarkdown] = useState("");
  const [schemaVersion, setSchemaVersion] = useState("");
  const [durationMs, setDurationMs] = useState<number | null>(null);

  const resetVerification = useCallback(() => {
    setVerified(false);
    setSchemaMarkdown("");
    setSchemaVersion("");
    setDurationMs(null);
    setError(null);
  }, []);

  const onUrlChange = useCallback(
    (value: string) => {
      setUrl(value);
      resetVerification();
    },
    [resetVerification],
  );

  const handlePreview = useCallback(async () => {
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/admin/data-sources/preview", {
        body: JSON.stringify({ postgresConnectionUrl: url }),
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof (payload as { error?: { message?: string } }).error
            ?.message === "string"
            ? (payload as { error: { message: string } }).error.message
            : "Falha ao testar a conexão.";

        setVerified(false);
        setSchemaMarkdown("");
        setSchemaVersion("");
        setDurationMs(null);
        setError(message);

        return;
      }

      const data = payload as {
        durationMs: number;
        schemaMarkdown: string;
        schemaVersion: string;
      };

      setVerified(true);
      setSchemaMarkdown(data.schemaMarkdown);
      setSchemaVersion(data.schemaVersion);
      setDurationMs(data.durationMs);
      setError(null);
    } catch {
      setVerified(false);
      setError("Erro de rede ao contactar o servidor.");
    } finally {
      setPending(false);
    }
  }, [url]);

  return (
    <div className="mt-4 space-y-4">
      <form action={createDataSourceAction} className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={labelClassName} htmlFor="new-ds-name">
            Nome
          </label>
          <input
            className={fieldClassName}
            id="new-ds-name"
            name="name"
            minLength={2}
            required
          />
        </div>
        <div className="md:col-span-2">
          <label className={labelClassName} htmlFor="new-ds-url">
            URL Postgres
          </label>
          <input
            autoComplete="off"
            className={fieldClassName}
            id="new-ds-url"
            name="postgresConnectionUrl"
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="postgres://usuario:senha@localhost:54329/relatorios_test"
            required
            type="password"
            value={url}
          />
        </div>
        <input name="type" type="hidden" value="postgres" />
        <div className="md:col-span-2 flex flex-wrap items-center gap-2">
          <button
            className="rounded-md border border-emerald-700 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-50"
            disabled={pending || url.trim().length < 12}
            formNoValidate
            onClick={(e) => {
              e.preventDefault();
              void handlePreview();
            }}
            type="button"
          >
            {pending ? "A testar…" : "Testar conexão e carregar schema"}
          </button>
          {durationMs !== null ? (
            <span className="text-sm text-zinc-600">
              Conexão OK em {durationMs} ms
              {schemaVersion ? (
                <>
                  {" "}
                  · versão do schema <span className="font-mono">{schemaVersion}</span>
                </>
              ) : null}
            </span>
          ) : null}
        </div>
        {error ? (
          <p className="md:col-span-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        {schemaMarkdown ? (
          <div className="md:col-span-2">
            <label className={labelClassName} htmlFor="new-ds-schema-preview">
              Schema (pré-visualização — gravado ao salvar)
            </label>
            <textarea
              className={textAreaClassName}
              id="new-ds-schema-preview"
              readOnly
              rows={12}
              value={schemaMarkdown}
            />
          </div>
        ) : null}
        <div className="md:col-span-2">
          <button
            className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!verified || pending}
            type="submit"
          >
            Salvar fonte
          </button>
          {!verified ? (
            <p className="mt-2 text-xs text-zinc-600">
              Só pode gravar depois de <strong>Testar conexão e carregar schema</strong> com sucesso.
              No servidor a conexão é validada outra vez ao salvar.
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
