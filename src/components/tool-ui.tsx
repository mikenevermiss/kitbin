'use client';

import { useState } from 'react';

export function FileDrop({
  label,
  hint,
  accept,
  multiple,
  inputLabel,
  onFiles,
}: {
  label: string;
  hint?: string;
  accept?: string;
  multiple?: boolean;
  inputLabel: string;
  onFiles: (files: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <label
      className={over ? 'filedrop over' : 'filedrop'}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const list = [...event.dataTransfer.files];
        if (list.length) onFiles(list);
      }}
    >
      <span className="filedrop-title">{label}</span>
      {hint ? <span className="note">{hint}</span> : null}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        aria-label={inputLabel}
        onChange={(event) => {
          const list = event.target.files ? [...event.target.files] : [];
          if (list.length) onFiles(list);
          event.target.value = '';
        }}
      />
    </label>
  );
}

export function Stats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="stats">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1200);
        } catch {
          setCopied(false);
        }
      }}
      disabled={!value}
    >
      {copied ? 'Copied' : label}
    </button>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="error">
      {message}
    </p>
  );
}

export function tooLarge(file: File, limit = 80 * 1024 * 1024) {
  return file.size > limit;
}
