'use client';

import { useState } from 'react';
import { ErrorNote, FileDrop, tooLarge } from '@/components/tool-ui';
import { useStashedFile } from '@/components/hooks';
import { downloadBlob, downloadBytes } from '@/lib/download';
import { formatBytes, replaceExtension } from '@/lib/format';
import { isImageFile, isPdfFile } from '@/lib/files';
import { fileToPngBytes } from '@/lib/image';
import { pdfError } from '@/lib/pdf';
import { parsePageRanges } from '@/lib/ranges';
import { rememberFile } from '@/lib/recent';

type PageItem = { id: string; index: number; rotation: number; thumb?: string };

function moveItem<T>(items: T[], index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = items.slice();
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

async function readBytes(file: File) {
  return new Uint8Array(await file.arrayBuffer());
}

export function MergePdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useStashedFile('merge-pdf', isPdfFile, (file) => setFiles((current) => [...current, file]));

  async function add(list: File[]) {
    const pdfs = list.filter(isPdfFile);
    if (!pdfs.length) {
      setError('Choose PDF files.');
      return;
    }
    if (pdfs.some((file) => tooLarge(file, 120 * 1024 * 1024))) {
      setError('One of those PDFs is over 120 MB.');
      return;
    }
    setError(null);
    setFiles((current) => [...current, ...pdfs]);
    await Promise.all(pdfs.map((file) => rememberFile(file, 'merge-pdf')));
  }

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const { mergePdfs } = await import('@/lib/pdf');
      const parts = await Promise.all(files.map(readBytes));
      const bytes = await mergePdfs(parts);
      downloadBytes(bytes, 'merged.pdf', 'application/pdf');
    } catch (reason) {
      setError(pdfError(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <FileDrop label="Drop PDFs to merge" hint="Add two or more" accept="application/pdf,.pdf" multiple inputLabel="Choose PDFs" onFiles={(list) => void add(list)} />
      <ErrorNote message={error} />
      {files.length ? (
        <ol className="file-list">
          {files.map((file, index) => (
            <li key={`${file.name}-${file.size}-${index}`}>
              <span>
                <strong>{file.name}</strong>
                <span className="note"> {formatBytes(file.size)}</span>
              </span>
              <span className="actions">
                <button type="button" className="btn btn-ghost" aria-label={`Move ${file.name} up`} disabled={index === 0} onClick={() => setFiles((current) => moveItem(current, index, -1))}>
                  Up
                </button>
                <button type="button" className="btn btn-ghost" aria-label={`Move ${file.name} down`} disabled={index === files.length - 1} onClick={() => setFiles((current) => moveItem(current, index, 1))}>
                  Down
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                  Remove
                </button>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      <button type="button" className="btn btn-primary" disabled={files.length < 2 || busy} onClick={() => void download()}>
        {busy ? 'Working…' : 'Download merged PDF'}
      </button>
    </div>
  );
}

export function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [count, setCount] = useState(0);
  const [range, setRange] = useState('1');
  const [mode, setMode] = useState<'single' | 'zip'>('single');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load(next: File) {
    if (!isPdfFile(next)) {
      setError('Choose a PDF.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const data = await readBytes(next);
      const { pageCount } = await import('@/lib/pdf');
      const pages = await pageCount(data.slice(0));
      setFile(next);
      setBytes(data);
      setCount(pages);
      setRange(pages > 1 ? `1-${pages}` : '1');
      await rememberFile(next, 'split-pdf');
    } catch (reason) {
      setError(pdfError(reason));
    } finally {
      setBusy(false);
    }
  }

  useStashedFile('split-pdf', isPdfFile, (incoming) => void load(incoming));

  async function download() {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const indexes = parsePageRanges(range, count);
      if (mode === 'single') {
        const { extractPages } = await import('@/lib/pdf');
        const out = await extractPages(bytes.slice(0), indexes);
        downloadBytes(out, replaceExtension(file.name, 'pdf').replace(/\.pdf$/, '-pages.pdf'), 'application/pdf');
      } else {
        const { splitIntoPdfs } = await import('@/lib/pdf');
        const JSZip = (await import('jszip')).default;
        const parts = await splitIntoPdfs(bytes.slice(0), indexes);
        const zip = new JSZip();
        parts.forEach((part) => zip.file(part.name, part.bytes));
        downloadBlob(await zip.generateAsync({ type: 'blob' }), replaceExtension(file.name, 'zip'));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : pdfError(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <FileDrop label="Drop a PDF to split" accept="application/pdf,.pdf" inputLabel="Choose a PDF" onFiles={(list) => list[0] && void load(list[0])} />
      <ErrorNote message={error} />
      {file ? (
        <p className="meta">
          <strong>{file.name}</strong>
          <span>{count} pages</span>
        </p>
      ) : null}
      <div className="panel stack">
        <label className="field">
          Pages
          <input type="text" aria-label="Pages" value={range} placeholder="1-3, 5" onChange={(event) => setRange(event.target.value)} />
        </label>
        <label className="field">
          Output
          <select aria-label="Output" value={mode} onChange={(event) => setMode(event.target.value as 'single' | 'zip')}>
            <option value="single">Single PDF</option>
            <option value="zip">Zip of PDFs</option>
          </select>
        </label>
        <button type="button" className="btn btn-primary" disabled={!bytes || busy} onClick={() => void download()}>
          {busy ? 'Working…' : 'Download'}
        </button>
      </div>
    </div>
  );
}

export function CompressPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [quality, setQuality] = useState(0.6);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<number | null>(null);

  async function load(next: File) {
    if (!isPdfFile(next)) {
      setError('Choose a PDF.');
      return;
    }
    setFile(next);
    setBytes(await readBytes(next));
    setResult(null);
    setError(null);
    await rememberFile(next, 'compress-pdf');
  }

  useStashedFile('compress-pdf', isPdfFile, (incoming) => void load(incoming));

  async function download() {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const { compressPdf } = await import('@/lib/pdf');
      const out = await compressPdf(bytes.slice(0), quality);
      setResult(out.byteLength);
      downloadBytes(out, replaceExtension(file.name, 'pdf').replace(/\.pdf$/, '-compressed.pdf'), 'application/pdf');
    } catch (reason) {
      setError(pdfError(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <FileDrop label="Drop a PDF to compress" accept="application/pdf,.pdf" inputLabel="Choose a PDF" onFiles={(list) => list[0] && void load(list[0])} />
      <ErrorNote message={error} />
      {file ? (
        <p className="meta">
          <strong>{file.name}</strong>
          <span>{formatBytes(file.size)}</span>
          {result != null ? <span>New file {formatBytes(result)}</span> : null}
        </p>
      ) : null}
      <div className="panel stack">
        <label className="field">
          Quality {Math.round(quality * 100)}%
          <input type="range" min={0.35} max={0.9} step={0.01} value={quality} aria-label="Quality" onChange={(event) => setQuality(Number(event.target.value))} />
        </label>
        <p className="note">Each page is rebuilt as a JPEG. That shrinks scans and photo-heavy files. Text will not stay selectable.</p>
        {file && result != null && result > file.size ? <p className="note">This copy is larger than the original. Try a lower quality, or keep the original if it was already small.</p> : null}
        <button type="button" className="btn btn-primary" disabled={!bytes || busy} onClick={() => void download()}>
          {busy ? 'Working…' : 'Download compressed PDF'}
        </button>
      </div>
    </div>
  );
}

export function OrganizePdf() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [items, setItems] = useState<PageItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  async function load(next: File) {
    if (!isPdfFile(next)) {
      setError('Choose a PDF.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const data = await readBytes(next);
      const { pageCount, renderThumbUrls } = await import('@/lib/pdf');
      const count = await pageCount(data.slice(0));
      let thumbs: string[] = [];
      try {
        thumbs = await renderThumbUrls(data.slice(0));
      } catch (reason) {
        setError(pdfError(reason));
      }
      setFile(next);
      setBytes(data);
      setItems(
        Array.from({ length: count }, (_, index) => ({
          id: `${next.name}-${next.size}-${index}`,
          index,
          rotation: 0,
          thumb: thumbs[index],
        })),
      );
      await rememberFile(next, 'organize-pdf');
    } catch (reason) {
      setError(pdfError(reason));
    } finally {
      setBusy(false);
    }
  }

  useStashedFile('organize-pdf', isPdfFile, (incoming) => void load(incoming));

  async function download() {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const { restackPdf } = await import('@/lib/pdf');
      const out = await restackPdf(
        bytes.slice(0),
        items.map((item) => ({ index: item.index, rotation: item.rotation })),
      );
      downloadBytes(out, replaceExtension(file.name, 'pdf').replace(/\.pdf$/, '-arranged.pdf'), 'application/pdf');
    } catch (reason) {
      setError(pdfError(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <FileDrop label="Drop a PDF to organize" accept="application/pdf,.pdf" inputLabel="Choose a PDF" onFiles={(list) => list[0] && void load(list[0])} />
      <ErrorNote message={error} />
      {busy && !items.length ? <p className="note">Drawing page previews…</p> : null}
      {items.length ? (
        <ol className="page-list">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="page-card"
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragIndex == null) return;
                setItems((current) => {
                  const next = current.slice();
                  const [moved] = next.splice(dragIndex, 1);
                  next.splice(index, 0, moved);
                  return next;
                });
                setDragIndex(null);
              }}
            >
              {item.thumb ? <img src={item.thumb} alt="" style={{ transform: `rotate(${item.rotation}deg)` }} /> : <span>Page {item.index + 1}</span>}
              <strong>Page {item.index + 1}</strong>
              <div className="actions">
                <button type="button" className="btn btn-ghost" aria-label={`Move page ${index + 1} up`} disabled={index === 0} onClick={() => setItems((current) => moveItem(current, index, -1))}>
                  Up
                </button>
                <button type="button" className="btn btn-ghost" aria-label={`Move page ${index + 1} down`} disabled={index === items.length - 1} onClick={() => setItems((current) => moveItem(current, index, 1))}>
                  Down
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  aria-label={`Rotate page ${index + 1}`}
                  onClick={() =>
                    setItems((current) => current.map((page, pageIndex) => (pageIndex === index ? { ...page, rotation: (page.rotation + 90) % 360 } : page)))
                  }
                >
                  Rotate
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      <button type="button" className="btn btn-primary" disabled={!items.length || busy} onClick={() => void download()}>
        {busy ? 'Working…' : 'Download PDF'}
      </button>
    </div>
  );
}

export function ImagesToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [size, setSize] = useState<'a4' | 'letter' | 'match'>('a4');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useStashedFile('images-to-pdf', isImageFile, (file) => setFiles((current) => [...current, file]));

  async function add(list: File[]) {
    const images = list.filter(isImageFile);
    if (!images.length) {
      setError('Choose image files.');
      return;
    }
    setError(null);
    setFiles((current) => [...current, ...images]);
    await Promise.all(images.map((file) => rememberFile(file, 'images-to-pdf')));
  }

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const pngs: Uint8Array[] = [];
      for (const file of files) pngs.push(await fileToPngBytes(file));
      const { imagesToPdf } = await import('@/lib/pdf');
      const bytes = await imagesToPdf(pngs, size);
      downloadBytes(bytes, 'images.pdf', 'application/pdf');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not build that PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <FileDrop label="Drop images" hint="One image per page" accept="image/*" multiple inputLabel="Choose images" onFiles={(list) => void add(list)} />
      <ErrorNote message={error} />
      {files.length ? (
        <ol className="file-list">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`}>
              <span>
                {index + 1}. {file.name}
              </span>
              <button type="button" className="btn btn-ghost" onClick={() => setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                Remove
              </button>
            </li>
          ))}
        </ol>
      ) : null}
      <label className="field">
        Page size
        <select aria-label="Page size" value={size} onChange={(event) => setSize(event.target.value as 'a4' | 'letter' | 'match')}>
          <option value="a4">A4</option>
          <option value="letter">Letter</option>
          <option value="match">Match image</option>
        </select>
      </label>
      <button type="button" className="btn btn-primary" disabled={!files.length || busy} onClick={() => void download()}>
        {busy ? 'Working…' : 'Download PDF'}
      </button>
    </div>
  );
}

export function PdfToImages() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [scale, setScale] = useState(1.5);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);

  async function load(next: File) {
    if (!isPdfFile(next)) {
      setError('Choose a PDF.');
      return;
    }
    setBusy(true);
    try {
      const data = await readBytes(next);
      const { pageCount } = await import('@/lib/pdf');
      setCount(await pageCount(data.slice(0)));
      setFile(next);
      setBytes(data);
      setError(null);
      await rememberFile(next, 'pdf-to-images');
    } catch (reason) {
      setError(pdfError(reason));
    } finally {
      setBusy(false);
    }
  }

  useStashedFile('pdf-to-images', isPdfFile, (incoming) => void load(incoming));

  async function download() {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const { pdfToImageBlobs } = await import('@/lib/pdf');
      const blobs = await pdfToImageBlobs(bytes.slice(0), format, scale);
      const ext = format === 'image/png' ? 'png' : 'jpg';
      if (blobs.length === 1) {
        downloadBlob(blobs[0], replaceExtension(file.name, ext));
      } else {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        blobs.forEach((blob, index) => zip.file(`page-${index + 1}.${ext}`, blob));
        downloadBlob(await zip.generateAsync({ type: 'blob' }), replaceExtension(file.name, 'zip'));
      }
    } catch (reason) {
      setError(pdfError(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <FileDrop label="Drop a PDF" accept="application/pdf,.pdf" inputLabel="Choose a PDF" onFiles={(list) => list[0] && void load(list[0])} />
      <ErrorNote message={error} />
      {file ? (
        <p className="meta">
          <strong>{file.name}</strong>
          <span>{count} pages</span>
        </p>
      ) : null}
      <div className="panel stack">
        <div className="row">
          <label className="field">
            Format
            <select aria-label="Format" value={format} onChange={(event) => setFormat(event.target.value as 'image/png' | 'image/jpeg')}>
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPEG</option>
            </select>
          </label>
          <label className="field">
            Scale {scale.toFixed(1)}×
            <input type="range" min={0.8} max={2.5} step={0.1} value={scale} aria-label="Scale" onChange={(event) => setScale(Number(event.target.value))} />
          </label>
        </div>
        <button type="button" className="btn btn-primary" disabled={!bytes || busy} onClick={() => void download()}>
          {busy ? 'Working…' : 'Download'}
        </button>
      </div>
    </div>
  );
}
