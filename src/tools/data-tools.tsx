'use client';

import { useMemo, useState } from 'react';
import { CopyButton, ErrorNote, FileDrop } from '@/components/tool-ui';
import { useStashedFile } from '@/components/hooks';
import { downloadText } from '@/lib/download';
import { jsonToCsv, parseCsv, rowsToJson, stripBom } from '@/lib/csv';
import { isCsvFile, isJsonFile } from '@/lib/files';
import { rememberFile } from '@/lib/recent';

function useTextFile(slug: string, accept: (file: File) => boolean, setText: (value: string) => void) {
  useStashedFile(slug, accept, (file) => {
    file.text().then((value) => setText(stripBom(value))).catch(() => undefined);
  });
  return async (list: File[]) => {
    const file = list[0];
    if (!file) return;
    setText(stripBom(await file.text()));
    await rememberFile(file, slug);
  };
}

export function JsonFormatter() {
  const [text, setText] = useState('{\n  "tool": "Kitbin",\n  "uploads": 0\n}');
  const [error, setError] = useState<string | null>(null);
  const load = useTextFile('json-formatter', (file) => isJsonFile(file) || isTextFileLoose(file), setText);

  function validate(value: string) {
    if (!value.trim()) {
      setError(null);
      return null;
    }
    try {
      const parsed = JSON.parse(value);
      setError(null);
      return parsed;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Invalid JSON.');
      return null;
    }
  }

  return (
    <div className="stack">
      <FileDrop label="Drop a JSON file" accept="application/json,.json,.txt" inputLabel="Choose a JSON file" onFiles={(list) => void load(list)} />
      <label className="field">
        JSON
        <textarea className="mono" aria-label="JSON" value={text} spellCheck={false} onChange={(event) => { setText(event.target.value); validate(event.target.value); }} />
      </label>
      <ErrorNote message={error} />
      {!error && text.trim() ? <p className="note">Valid JSON.</p> : null}
      <div className="actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            const parsed = validate(text);
            if (parsed !== null) setText(JSON.stringify(parsed, null, 2));
          }}
        >
          Format
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            const parsed = validate(text);
            if (parsed !== null) setText(JSON.stringify(parsed));
          }}
        >
          Minify
        </button>
        <CopyButton value={text} />
        <button type="button" className="btn btn-ghost" onClick={() => downloadText('data.json', text, 'application/json')}>
          Download JSON
        </button>
      </div>
    </div>
  );
}

function isTextFileLoose(file: File) {
  return file.type.startsWith('text/') || /\.(json|txt|csv|tsv)$/i.test(file.name);
}

export function CsvViewer() {
  const [text, setText] = useState('name,qty\napples,2\npears,5');
  const load = useTextFile('csv-viewer', (file) => isCsvFile(file) || isTextFileLoose(file), setText);
  const rows = useMemo(() => parseCsv(text), [text]);
  const shown = rows.slice(0, 300);

  return (
    <div className="stack">
      <FileDrop label="Drop a CSV or TSV file" accept=".csv,.tsv,text/csv,text/plain" inputLabel="Choose a CSV file" onFiles={(list) => void load(list)} />
      <label className="field">
        CSV
        <textarea className="mono" aria-label="CSV" value={text} spellCheck={false} onChange={(event) => setText(event.target.value)} />
      </label>
      <p className="note">
        {rows.length} rows · {rows[0]?.length ?? 0} columns
        {rows.length > shown.length ? ' · showing the first 300 rows' : ''}
      </p>
      <div className="table-wrap">
        <table>
          <tbody>
            {shown.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) =>
                  rowIndex === 0 ? <th key={cellIndex}>{cell}</th> : <td key={cellIndex}>{cell}</td>,
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CsvToJson() {
  const [text, setText] = useState('name,qty\napples,2\npears,5');
  const [header, setHeader] = useState(true);
  const load = useTextFile('csv-to-json', (file) => isCsvFile(file) || isTextFileLoose(file), setText);
  const output = useMemo(() => {
    try {
      return { text: JSON.stringify(rowsToJson(parseCsv(text), header), null, 2), error: null as string | null };
    } catch (reason) {
      return { text: '', error: reason instanceof Error ? reason.message : 'Could not convert that CSV.' };
    }
  }, [text, header]);

  return (
    <div className="stack">
      <FileDrop label="Drop a CSV file" accept=".csv,.tsv,text/csv" inputLabel="Choose a CSV file" onFiles={(list) => void load(list)} />
      <label className="field">
        CSV
        <textarea className="mono" aria-label="CSV" value={text} spellCheck={false} onChange={(event) => setText(event.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" checked={header} onChange={(event) => setHeader(event.target.checked)} />
        First row is headers
      </label>
      <ErrorNote message={output.error} />
      <pre className="output">{output.text}</pre>
      <div className="actions">
        <CopyButton value={output.text} />
        <button type="button" className="btn btn-primary" onClick={() => downloadText('data.json', output.text, 'application/json')}>
          Download JSON
        </button>
      </div>
    </div>
  );
}

export function JsonToCsv() {
  const [text, setText] = useState('[{"name":"apples","qty":2},{"name":"pears","qty":5}]');
  const load = useTextFile('json-to-csv', (file) => isJsonFile(file) || isTextFileLoose(file), setText);
  const output = useMemo(() => {
    if (!text.trim()) return { text: '', error: null as string | null };
    try {
      return { text: jsonToCsv(JSON.parse(text)), error: null as string | null };
    } catch (reason) {
      return { text: '', error: reason instanceof Error ? reason.message : 'Could not convert that JSON.' };
    }
  }, [text]);

  return (
    <div className="stack">
      <FileDrop label="Drop a JSON file" accept="application/json,.json" inputLabel="Choose a JSON file" onFiles={(list) => void load(list)} />
      <label className="field">
        JSON
        <textarea className="mono" aria-label="JSON" value={text} spellCheck={false} onChange={(event) => setText(event.target.value)} />
      </label>
      <ErrorNote message={output.error} />
      <pre className="output">{output.text}</pre>
      <div className="actions">
        <CopyButton value={output.text} />
        <button type="button" className="btn btn-primary" disabled={!output.text} onClick={() => downloadText('data.csv', output.text, 'text/csv')}>
          Download CSV
        </button>
      </div>
    </div>
  );
}
