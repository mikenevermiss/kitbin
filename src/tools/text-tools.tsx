'use client';

import { useMemo, useState } from 'react';
import { CopyButton, ErrorNote } from '@/components/tool-ui';
import { downloadText } from '@/lib/download';
import { diffLines } from '@/lib/diff';
import {
  convertCase,
  countText,
  findReplace,
  formatMinutes,
  sortLines,
  uniqueLines,
  type CaseMode,
  type SortMode,
} from '@/lib/text';

const CASES: { id: CaseMode; label: string }[] = [
  { id: 'upper', label: 'UPPER' },
  { id: 'lower', label: 'lower' },
  { id: 'title', label: 'Title Case' },
  { id: 'sentence', label: 'Sentence case' },
  { id: 'camel', label: 'camelCase' },
  { id: 'pascal', label: 'PascalCase' },
  { id: 'snake', label: 'snake_case' },
  { id: 'kebab', label: 'kebab-case' },
  { id: 'constant', label: 'CONSTANT_CASE' },
];

export function WordCounter() {
  const [text, setText] = useState('');
  const counts = countText(text);
  return (
    <div className="stack">
      <label className="field">
        Text
        <textarea aria-label="Text" value={text} placeholder="Paste or type…" onChange={(event) => setText(event.target.value)} />
      </label>
      <dl className="stats">
        <div><dt>Words</dt><dd>{counts.words}</dd></div>
        <div><dt>Characters</dt><dd>{counts.characters}</dd></div>
        <div><dt>No spaces</dt><dd>{counts.charactersNoSpaces}</dd></div>
        <div><dt>Sentences</dt><dd>{counts.sentences}</dd></div>
        <div><dt>Paragraphs</dt><dd>{counts.paragraphs}</dd></div>
        <div><dt>Lines</dt><dd>{counts.lines}</dd></div>
        <div><dt>Reading time</dt><dd>{formatMinutes(counts.readingMinutes)}</dd></div>
        <div><dt>Speaking time</dt><dd>{formatMinutes(counts.speakingMinutes)}</dd></div>
      </dl>
      <p className="note">Reading time assumes 220 words per minute. Speaking time assumes 150.</p>
    </div>
  );
}

export function CaseConverter() {
  const [text, setText] = useState('hello world');
  const [mode, setMode] = useState<CaseMode>('title');
  const output = convertCase(text, mode);
  return (
    <div className="stack">
      <label className="field">
        Text
        <textarea aria-label="Text" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <div className="case-grid">
        {CASES.map((item) => (
          <button key={item.id} type="button" className={mode === item.id ? 'btn btn-primary' : 'btn btn-ghost'} aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <pre className="output">{output}</pre>
      <div className="actions">
        <CopyButton value={output} />
        <button type="button" className="btn btn-ghost" onClick={() => downloadText('text.txt', output)}>Download text</button>
      </div>
    </div>
  );
}

export function RemoveDuplicateLines() {
  const [text, setText] = useState('apple\napple\nPear\npear');
  const [caseInsensitive, setCaseInsensitive] = useState(false);
  const [trim, setTrim] = useState(false);
  const [dropEmpty, setDropEmpty] = useState(false);
  const output = uniqueLines(text, { caseInsensitive, trim, dropEmpty });
  return (
    <div className="stack">
      <label className="field">
        Lines
        <textarea className="mono" aria-label="Lines" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <label className="check"><input type="checkbox" checked={caseInsensitive} onChange={(event) => setCaseInsensitive(event.target.checked)} /> Ignore case</label>
      <label className="check"><input type="checkbox" checked={trim} onChange={(event) => setTrim(event.target.checked)} /> Trim each line</label>
      <label className="check"><input type="checkbox" checked={dropEmpty} onChange={(event) => setDropEmpty(event.target.checked)} /> Drop empty lines</label>
      <pre className="output">{output}</pre>
      <CopyButton value={output} />
    </div>
  );
}

export function SortLines() {
  const [text, setText] = useState('banana\napple\n10\n2');
  const [mode, setMode] = useState<SortMode>('az');
  const [caseInsensitive, setCaseInsensitive] = useState(true);
  const [dropEmpty, setDropEmpty] = useState(false);
  const output = sortLines(text, mode, { caseInsensitive, dropEmpty });
  return (
    <div className="stack">
      <label className="field">
        Lines
        <textarea className="mono" aria-label="Lines" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <label className="field">
        Order
        <select aria-label="Order" value={mode} onChange={(event) => setMode(event.target.value as SortMode)}>
          <option value="az">A to Z</option>
          <option value="za">Z to A</option>
          <option value="short">Shortest first</option>
          <option value="long">Longest first</option>
          <option value="num">Numeric</option>
          <option value="reverse">Reverse order</option>
        </select>
      </label>
      <label className="check"><input type="checkbox" checked={caseInsensitive} onChange={(event) => setCaseInsensitive(event.target.checked)} /> Ignore case</label>
      <label className="check"><input type="checkbox" checked={dropEmpty} onChange={(event) => setDropEmpty(event.target.checked)} /> Drop empty lines</label>
      <pre className="output">{output}</pre>
      <CopyButton value={output} />
    </div>
  );
}

export function FindAndReplace() {
  const [text, setText] = useState('red red blue');
  const [find, setFind] = useState('red');
  const [replace, setReplace] = useState('green');
  const [regex, setRegex] = useState(false);
  const [caseInsensitive, setCaseInsensitive] = useState(false);
  const result = useMemo(() => {
    try {
      return { ...findReplace(text, find, replace, { regex, caseInsensitive }), error: null as string | null };
    } catch (reason) {
      return { text: '', count: 0, error: reason instanceof Error ? reason.message : 'Could not replace.' };
    }
  }, [text, find, replace, regex, caseInsensitive]);
  return (
    <div className="stack">
      <label className="field">
        Text
        <textarea aria-label="Text" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <div className="row">
        <label className="field">Find<input aria-label="Find" value={find} onChange={(event) => setFind(event.target.value)} /></label>
        <label className="field">Replace<input aria-label="Replace" value={replace} onChange={(event) => setReplace(event.target.value)} /></label>
      </div>
      <label className="check"><input type="checkbox" checked={regex} onChange={(event) => setRegex(event.target.checked)} /> Regular expression</label>
      <label className="check"><input type="checkbox" checked={caseInsensitive} onChange={(event) => setCaseInsensitive(event.target.checked)} /> Ignore case</label>
      <ErrorNote message={result.error} />
      <p className="note">{result.count} replacements</p>
      <pre className="output">{result.text}</pre>
      <CopyButton value={result.text} />
    </div>
  );
}

export function TextDiff() {
  const [before, setBefore] = useState('alpha\nbeta\ngamma');
  const [after, setAfter] = useState('alpha\nbeta\ndelta');
  const parts = useMemo(() => diffLines(before, after), [before, after]);
  const adds = parts.filter((part) => part.type === 'add').length;
  const dels = parts.filter((part) => part.type === 'del').length;
  return (
    <div className="stack">
      <div className="split">
        <label className="field">Original<textarea aria-label="Original" className="mono" value={before} onChange={(event) => setBefore(event.target.value)} /></label>
        <label className="field">Revised<textarea aria-label="Revised" className="mono" value={after} onChange={(event) => setAfter(event.target.value)} /></label>
      </div>
      <p className="note">{adds} added · {dels} removed</p>
      <div className="diff" aria-label="Diff">
        {parts.map((part, index) => (
          <div key={index} className={part.type === 'same' ? '' : part.type}>
            {part.type === 'add' ? '+ ' : part.type === 'del' ? '- ' : '  '}
            {part.line}
          </div>
        ))}
      </div>
    </div>
  );
}
