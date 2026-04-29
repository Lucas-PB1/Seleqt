import type { ReportQueryResult } from "@/features/report-runner/types";

function formatValue(value: unknown) {
  if (value == null) {
    return "—";
  }

  if (value instanceof Date) {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(value);
  }

  if (typeof value === "boolean") {
    return value ? "Sim" : "Nao";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

export function ReportTable({ result }: { result: ReportQueryResult }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
      <table className="min-w-full border-collapse text-left text-sm">
        <thead className="bg-zinc-100 text-xs uppercase tracking-wide text-zinc-600">
          <tr>
            {result.columns.map((column) => (
              <th className="whitespace-nowrap px-4 py-3" key={column.name}>
                {column.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows.length === 0 ? (
            <tr>
              <td
                className="px-4 py-8 text-center text-zinc-500"
                colSpan={Math.max(result.columns.length, 1)}
              >
                Nenhum dado encontrado.
              </td>
            </tr>
          ) : (
            result.rows.map((row, index) => (
              <tr className="border-t border-zinc-100" key={index}>
                {result.columns.map((column) => (
                  <td
                    className="max-w-md whitespace-nowrap px-4 py-3 text-zinc-800"
                    key={column.name}
                  >
                    {formatValue(row[column.name])}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
