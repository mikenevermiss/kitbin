'use client';

import { useEffect, useMemo, useState } from 'react';
import { CopyButton, ErrorNote, FileDrop } from '@/components/tool-ui';
import { useStashedFile } from '@/components/hooks';
import { decodeUtf8, decodeUrl, encodeUrl, encodeUtf8 } from '@/lib/codec';
import { downloadBytes, downloadText } from '@/lib/download';
import { HASH_ALGOS, digestAll, type HashAlgo } from '@/lib/hash';
import { interpretTime } from '@/lib/time';

function highlight(text: string, source: string, flags: string) {
  const expression = new RegExp(source, flags.includes('g') ? flags : `${flags}g`);
  const parts: { text: string; match: boolean }[] = [];
  const matches: RegExpExecArray[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let guard = 0;
  while ((match = expression.exec(text))) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), match: false });
    parts.push({ text: match[0], match: true });
    matches.push(match);
    last = match.index + match[0].length;
    if (match[0].length === 0) expression.lastIndex += 1;
    if (expression.lastIndex > text.length || ++guard > 5000) break;
  }
  if (last < text.length) parts.push({ text: text.slice(last), match: false });
  return { parts, matches };
}

export function RegexTester() {
  const [pattern, setPattern] = useState('\\b\\w{3}\\b');
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState('cat dog bird fish');
  const result = useMemo(() => {
    try {
      return { ...highlight(text, pattern, flags), error: null as string | null };
    } catch (reason) {
      return { parts: [{ text, match: false }], matches: [], error: reason instanceof Error ? reason.message : 'Invalid pattern.' };
    }
  }, [pattern, flags, text]);

  function toggleFlag(flag: string) {
    setFlags((current) => (current.includes(flag) ? current.replace(flag, '') : current + flag));
  }

  return (
    <div className="stack">
      <div className="row">
        <label className="field">
          Pattern
          <input className="mono" aria-label="Pattern" value={pattern} onChange={(event) => setPattern(event.target.value)} />
        </label>
        <div className="actions" aria-label="Flags">
          {['g', 'i', 'm', 's', 'u'].map((flag) => (
            <label key={flag} className="check">
              <input type="checkbox" checked={flags.includes(flag)} onChange={() => toggleFlag(flag)} />
              {flag}
            </label>
          ))}
        </div>
      </div>
      <label className="field">
        Test text
        <textarea className="mono" aria-label="Test text" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <ErrorNote message={result.error} />
      <p className="output" aria-label="Highlighted matches">
        {result.parts.map((part, index) =>
          part.match ? <mark key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>,
        )}
      </p>
      <p className="note">{result.matches.length} matches</p>
      <ol>
        {result.matches.slice(0, 100).map((match, index) => (
          <li key={index}>
            <code>{match[0]}</code>
            {match.slice(1).map((group, groupIndex) => (
              <span key={groupIndex}> · Group {groupIndex + 1}: {group ?? '∅'}</span>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Base64Tool() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [text, setText] = useState('hi');
  const [file, setFile] = useState<File | null>(null);
  const [output, setOutput] = useState('aGk=');
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useStashedFile('base64', () => true, setFile);

  useEffect(() => {
    let live = true;
    async function run() {
      try {
        if (mode === 'encode') {
          if (file) {
            const data = new Uint8Array(await file.arrayBuffer());
            if (!live) return;
            if (data.byteLength > 1_500_000) {
              setOutput('');
              setBytes(data);
              setNote('The result is large, so download it instead of showing it here.');
            } else {
              const { bytesToBase64 } = await import('@/lib/codec');
              setOutput(bytesToBase64(data));
              setBytes(data);
              setNote(null);
            }
          } else {
            setOutput(encodeUtf8(text));
            setBytes(null);
            setNote(null);
          }
        } else {
          const decoded = decodeUtf8(text);
          if (!live) return;
          setBytes(decoded.bytes);
          setOutput(decoded.text ?? '');
          setNote(decoded.binary ? 'This is not UTF-8 text. Download the decoded file instead.' : null);
        }
        if (live) setError(null);
      } catch (reason) {
        if (!live) return;
        setError(reason instanceof Error ? reason.message : 'Could not convert that value.');
        setOutput('');
      }
    }
    void run();
    return () => {
      live = false;
    };
  }, [mode, text, file]);

  return (
    <div className="stack">
      <div className="actions">
        <button type="button" className={mode === 'encode' ? 'btn btn-primary' : 'btn btn-ghost'} onClick={() => setMode('encode')}>Encode</button>
        <button type="button" className={mode === 'decode' ? 'btn btn-primary' : 'btn btn-ghost'} onClick={() => setMode('decode')}>Decode</button>
      </div>
      <FileDrop label="Or drop a file" inputLabel="Choose a file" onFiles={(list) => setFile(list[0] ?? null)} />
      {file ? <p className="note">Using file {file.name}. Clear it to encode the text box instead.</p> : null}
      {file ? <button type="button" className="btn btn-ghost" onClick={() => setFile(null)}>Clear file</button> : null}
      <label className="field">
        {mode === 'encode' ? 'Text' : 'Base64'}
        <textarea className="mono" aria-label={mode === 'encode' ? 'Text' : 'Base64'} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <ErrorNote message={error} />
      {note ? <p className="note">{note}</p> : null}
      {output ? <pre className="output">{output}</pre> : null}
      <div className="actions">
        <CopyButton value={output} />
        {mode === 'encode' && (output || bytes) ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              const { bytesToBase64 } = await import('@/lib/codec');
              const value = output || (bytes ? bytesToBase64(bytes) : '');
              downloadText('encoded.b64.txt', value);
            }}
          >
            Download Base64
          </button>
        ) : null}
        {mode === 'decode' && bytes ? (
          <button type="button" className="btn btn-primary" onClick={() => downloadBytes(bytes, 'decoded.bin', 'application/octet-stream')}>
            Download decoded file
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function UrlEncode() {
  const [text, setText] = useState('a b/c?');
  const [mode, setMode] = useState<'component' | 'uri'>('component');
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode');
  const result = useMemo(() => {
    try {
      return { text: direction === 'encode' ? encodeUrl(text, mode) : decodeUrl(text), error: null as string | null };
    } catch (reason) {
      return { text: '', error: reason instanceof Error ? reason.message : 'Could not convert that value.' };
    }
  }, [text, mode, direction]);
  return (
    <div className="stack">
      <div className="actions">
        <button type="button" className={direction === 'encode' ? 'btn btn-primary' : 'btn btn-ghost'} onClick={() => setDirection('encode')}>Encode</button>
        <button type="button" className={direction === 'decode' ? 'btn btn-primary' : 'btn btn-ghost'} onClick={() => setDirection('decode')}>Decode</button>
      </div>
      <label className="field">
        Mode
        <select aria-label="Mode" value={mode} onChange={(event) => setMode(event.target.value as 'component' | 'uri')}>
          <option value="component">Component (encodeURIComponent)</option>
          <option value="uri">Full URI (encodeURI)</option>
        </select>
      </label>
      <label className="field">
        Value
        <textarea className="mono" aria-label="Value" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <ErrorNote message={result.error} />
      <pre className="output">{result.text}</pre>
      <CopyButton value={result.text} />
    </div>
  );
}

export function UuidGenerator() {
  const [count, setCount] = useState(4);
  const [hyphens, setHyphens] = useState(true);
  const [upper, setUpper] = useState(false);
  const [ids, setIds] = useState<string[]>([]);

  function make(nextCount = count, nextHyphens = hyphens, nextUpper = upper) {
    const amount = Math.min(50, Math.max(1, Math.round(nextCount) || 1));
    const values = Array.from({ length: amount }, () => {
      let id = crypto.randomUUID();
      if (!nextHyphens) id = id.replace(/-/g, '');
      if (nextUpper) id = id.toUpperCase();
      return id;
    });
    setIds(values);
  }

  useEffect(() => {
    make(4, true, false);
    // Generate once on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="stack">
      <div className="row">
        <label className="field">
          Count
          <input type="number" min={1} max={50} aria-label="Count" value={count} onChange={(event) => setCount(Number(event.target.value))} />
        </label>
        <label className="check"><input type="checkbox" checked={hyphens} onChange={(event) => setHyphens(event.target.checked)} /> Hyphens</label>
        <label className="check"><input type="checkbox" checked={upper} onChange={(event) => setUpper(event.target.checked)} /> Uppercase</label>
      </div>
      <button type="button" className="btn btn-primary" onClick={() => make()}>Generate</button>
      <ol className="mono">
        {ids.map((id) => (
          <li key={id}>{id}</li>
        ))}
      </ol>
      <CopyButton value={ids.join('\n')} label="Copy all" />
    </div>
  );
}

export function HashGenerator() {
  const [text, setText] = useState('abc');
  const [file, setFile] = useState<File | null>(null);
  const [hashes, setHashes] = useState<Partial<Record<HashAlgo, { hex: string; base64: string }>>>({});
  const [error, setError] = useState<string | null>(null);
  useStashedFile('hash-generator', () => true, setFile);

  useEffect(() => {
    let live = true;
    async function run() {
      try {
        const bytes = file ? new Uint8Array(await file.arrayBuffer()) : new TextEncoder().encode(text);
        const next = await digestAll(bytes);
        if (live) {
          setHashes(next);
          setError(null);
        }
      } catch (reason) {
        if (live) setError(reason instanceof Error ? reason.message : 'Could not hash that input.');
      }
    }
    void run();
    return () => {
      live = false;
    };
  }, [text, file]);

  return (
    <div className="stack">
      <FileDrop label="Drop a file to hash" inputLabel="Choose a file" onFiles={(list) => setFile(list[0] ?? null)} />
      {file ? (
        <p className="note">
          Hashing {file.name}. <button type="button" className="btn btn-ghost" onClick={() => setFile(null)}>Use text instead</button>
        </p>
      ) : (
        <label className="field">
          Text
          <textarea className="mono" aria-label="Text" value={text} onChange={(event) => setText(event.target.value)} />
        </label>
      )}
      <ErrorNote message={error} />
      <div className="stack">
        {HASH_ALGOS.map((algo) => (
          <div key={algo} className="panel">
            <strong>{algo}</strong>
            <p className="mono" style={{ wordBreak: 'break-all' }}>{hashes[algo]?.hex}</p>
            <CopyButton value={hashes[algo]?.hex ?? ''} label={`Copy ${algo}`} />
          </div>
        ))}
      </div>
      <p className="note">SHA-1 is legacy. Prefer SHA-256 or stronger for anything that needs to stay trustworthy.</p>
    </div>
  );
}

export function TimestampConverter() {
  const [input, setInput] = useState('0');
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const parsed = interpretTime(input);
  return (
    <div className="stack">
      <label className="field">
        Unix time or date
        <input aria-label="Unix time or date" value={input} onChange={(event) => setInput(event.target.value)} />
      </label>
      <button type="button" className="btn btn-ghost" onClick={() => setInput(String(Math.floor(Date.now() / 1000)))}>
        Use current time
      </button>
      {input.trim() && !parsed ? <ErrorNote message="That is not a Unix timestamp or a date this browser understands." /> : null}
      {parsed ? (
        <dl className="stats">
          <div><dt>Unix seconds</dt><dd>{parsed.unixSeconds}</dd></div>
          <div><dt>Unix milliseconds</dt><dd>{parsed.unixMillis}</dd></div>
          <div><dt>ISO</dt><dd>{parsed.iso}</dd></div>
          <div><dt>UTC</dt><dd>{parsed.utc}</dd></div>
          {mounted ? <div><dt>Local</dt><dd>{parsed.local}</dd></div> : null}
          {mounted ? <div><dt>Relative</dt><dd>{parsed.relative}</dd></div> : null}
        </dl>
      ) : null}
      {parsed ? <CopyButton value={parsed.iso} label="Copy ISO" /> : null}
    </div>
  );
}
