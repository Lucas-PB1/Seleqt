/**
 * Heurísticas para SQL gerada por IA que costuma falhar no Postgres (datas/intervalos).
 * Devolve uma mensagem curta ou null se não encontrar problema óbvio.
 */
export function getUnsafePostgresDateSqlIssue(sql: string): string | null {
  const s = sql;

  if (/\bINTERVAL\s+''/i.test(s)) {
    return "uso de INTERVAL '' (literal vazio).";
  }

  if (/\bINTERVAL\s+""/i.test(s)) {
    return "uso de INTERVAL \"\" (literal vazio).";
  }

  if (/''\s*::\s*interval/i.test(s)) {
    return "uso de ''::interval (string vazia).";
  }

  if (/""\s*::\s*interval/i.test(s)) {
    return "uso de \"\"::interval.";
  }

  // INTERVAL '   ' ou INTERVAL '' já cobertos de perto
  if (/\bINTERVAL\s+'[\s]*'/i.test(s)) {
    return "INTERVAL com aspas simples vazias ou só espaços.";
  }

  if (/\bINTERVAL\s+"[\s]*"/i.test(s)) {
    return "INTERVAL com aspas duplas vazias ou só espaços.";
  }

  if (/''\s*::\s*date\b/i.test(s)) {
    return "''::date (data vazia).";
  }

  if (/''\s*::\s*timestamp\b/i.test(s)) {
    return "''::timestamp (timestamp vazio).";
  }

  if (/''\s*::\s*timestamptz\b/i.test(s)) {
    return "''::timestamptz.";
  }

  if (/CAST\s*\(\s*''\s+AS\s+INTERVAL\s*\)/i.test(s)) {
    return "CAST('' AS INTERVAL).";
  }

  if (/CAST\s*\(\s*''\s+AS\s+DATE\s*\)/i.test(s)) {
    return "CAST('' AS DATE).";
  }

  if (/CAST\s*\(\s*''\s+AS\s+TIMESTAMP/i.test(s)) {
    return "CAST('' AS TIMESTAMP...).";
  }

  // Alguns modelos geram timestamptz ''
  if (/TIMESTAMP\s+''/i.test(s) || /TIMESTAMPTZ\s+''/i.test(s)) {
    return "TIMESTAMP ou TIMESTAMPTZ com literal vazio.";
  }

  return null;
}
