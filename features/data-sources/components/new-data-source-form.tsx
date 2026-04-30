"use client";

import { useCallback, useState } from "react";

import { DatabaseZap } from "lucide-react";

import { createDataSourceAction } from "@/features/data-sources/server/actions";
import type { DataSourceType } from "@/features/data-sources/types";
import {
  Alert,
  Button,
  Field,
  Input,
  Select,
  Textarea,
} from "@/features/shared/components/ui";

const connectionPlaceholder: Record<DataSourceType, string> = {
  mysql: "mysql://root:senha@shared-mysql:3306/base",
  postgres: "postgres://usuario:senha@host:5432/base",
};

export function NewDataSourceForm() {
  const [type, setType] = useState<DataSourceType>("postgres");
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

  const handleTypeChange = useCallback(
    (value: DataSourceType) => {
      setType(value);
      resetVerification();
    },
    [resetVerification],
  );

  const handlePreview = useCallback(async () => {
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/admin/data-sources/preview", {
        body: JSON.stringify({ connectionUrl: url, type }),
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
  }, [type, url]);

  return (
    <div className="mt-4 space-y-4">
      <form
        action={createDataSourceAction}
        className="grid gap-4 md:grid-cols-2"
      >
        <Field htmlFor="new-ds-name" label="Nome" required>
          <Input id="new-ds-name" name="name" minLength={2} required />
        </Field>
        <Field htmlFor="new-ds-type" label="Tipo" required>
          <Select
            id="new-ds-type"
            name="type"
            onChange={(e) => handleTypeChange(e.target.value as DataSourceType)}
            value={type}
          >
            <option value="postgres">Postgres</option>
            <option value="mysql">MySQL</option>
          </Select>
        </Field>
        <div className="md:col-span-2">
          <Field htmlFor="new-ds-url" label="URL de conexão" required>
            <Input
              autoComplete="off"
              id="new-ds-url"
              name="connectionUrl"
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder={connectionPlaceholder[type]}
              required
              type="password"
              value={url}
            />
          </Field>
        </div>
        <div className="md:col-span-2 flex flex-wrap items-center gap-2">
          <Button
            disabled={pending || url.trim().length < 8}
            formNoValidate
            icon={DatabaseZap}
            onClick={(e) => {
              e.preventDefault();
              void handlePreview();
            }}
            type="button"
            variant="secondary"
          >
            {pending ? "A testar…" : "Testar conexão e carregar schema"}
          </Button>
          {durationMs !== null ? (
            <span className="text-sm text-[var(--hd-ink-muted)]">
              Conexão OK em {durationMs} ms
              {schemaVersion ? (
                <>
                  {" "}
                  · versão do schema{" "}
                  <span className="font-mono">{schemaVersion}</span>
                </>
              ) : null}
            </span>
          ) : null}
        </div>
        {error ? (
          <Alert className="md:col-span-2" tone="danger">
            {error}
          </Alert>
        ) : null}
        {schemaMarkdown ? (
          <div className="md:col-span-2">
            <Field htmlFor="new-ds-schema-preview" label="Schema">
              <Textarea
                className="min-h-40 bg-[var(--hd-surface-muted)] font-mono text-xs"
                id="new-ds-schema-preview"
                readOnly
                rows={12}
                value={schemaMarkdown}
              />
            </Field>
          </div>
        ) : null}
        <div className="md:col-span-2">
          <Button disabled={!verified || pending} type="submit">
            Salvar fonte
          </Button>
          {!verified ? (
            <p className="mt-2 text-xs text-[var(--hd-ink-muted)]">
              Só pode gravar depois de{" "}
              <strong>Testar conexão e carregar schema</strong> com sucesso. No
              servidor a conexão é validada outra vez ao salvar.
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
