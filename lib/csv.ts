/**
 * Escapes a CSV cell. Values starting with formula characters are prefixed with
 * a single quote so spreadsheet apps don't execute them (CSV injection).
 */
export function csvCell(raw: string): string {
  const value = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string;
}

/** Builds a CSV document (with a UTF-8 BOM so Excel detects the encoding). */
export function toCsv<T>(columns: CsvColumn<T>[], rows: T[]): string {
  const lines = [columns.map((c) => csvCell(c.header)).join(",")];
  for (const row of rows) lines.push(columns.map((c) => csvCell(c.value(row))).join(","));
  return "﻿" + lines.join("\r\n");
}
