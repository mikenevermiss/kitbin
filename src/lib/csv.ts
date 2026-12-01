export function stripBom(text: string) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function detectDelimiter(text: string): ',' | '\t' | ';' {
  const line = stripBom(text).split(/\r?\n/, 1)[0] ?? '';
  const scores = [
    { delimiter: ',' as const, count: (line.match(/,/g) || []).length },
    { delimiter: '\t' as const, count: (line.match(/\t/g) || []).length },
    { delimiter: ';' as const, count: (line.match(/;/g) || []).length },
  ];
  scores.sort((a, b) => b.count - a.count);
  return scores[0].count > 0 ? scores[0].delimiter : ',';
}

export function parseCsv(text: string, delimiter = detectDelimiter(text)) {
  const source = stripBom(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === delimiter) {
      row.push(cell);
      cell = '';
      continue;
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      continue;
    }
    cell += char;
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function formatCell(value: unknown) {
  if (value == null) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function rowsToJson(rows: string[][], header: boolean) {
  if (!rows.length) return [];
  if (!header) return rows;
  const [keys, ...rest] = rows;
  return rest.map((row) => {
    const record: Record<string, string> = {};
    keys.forEach((key, index) => {
      record[key || `column_${index + 1}`] = row[index] ?? '';
    });
    return record;
  });
}

export function jsonToRows(value: unknown): string[][] {
  if (Array.isArray(value)) {
    if (value.length === 0) return [];
    if (value.every((item) => Array.isArray(item))) {
      return value.map((row) => (row as unknown[]).map((cell) => formatCell(cell)));
    }
    if (value.every((item) => item == null || typeof item !== 'object')) {
      return [['value'], ...value.map((item) => [formatCell(item)])];
    }
    if (value.every((item) => item && typeof item === 'object' && !Array.isArray(item))) {
      const keys: string[] = [];
      for (const item of value as Record<string, unknown>[]) {
        for (const key of Object.keys(item)) if (!keys.includes(key)) keys.push(key);
      }
      return [keys, ...value.map((item) => keys.map((key) => formatCell((item as Record<string, unknown>)[key])))];
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) return jsonToRows([value]);
  throw new Error('Use a JSON array of objects, a JSON array of arrays, or a single object.');
}

export function escapeCell(value: string, delimiter: string) {
  if (/["\n\r]/.test(value) || value.includes(delimiter)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function toCsv(rows: string[][], delimiter = ',') {
  return rows.map((row) => row.map((cell) => escapeCell(cell, delimiter)).join(delimiter)).join('\n');
}

export function jsonToCsv(value: unknown, delimiter = ',') {
  return toCsv(jsonToRows(value), delimiter);
}
