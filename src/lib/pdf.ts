import { PDFDocument, degrees } from 'pdf-lib';
import { canvasToBlob } from '@/lib/image';

export function pdfError(error: unknown) {
  const message = error instanceof Error ? error.message : 'Could not read that PDF.';
  if (/encrypt|password/i.test(message)) {
    return 'This PDF is encrypted. Remove the password and try again.';
  }
  return message;
}

async function loadPdfjs() {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  return pdfjs;
}

export async function pageCount(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}

export async function mergePdfs(parts: Uint8Array[]) {
  if (parts.length < 2) throw new Error('Add at least two PDFs.');
  const out = await PDFDocument.create();
  for (const bytes of parts) {
    const src = await PDFDocument.load(bytes);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((page) => out.addPage(page));
  }
  return out.save();
}

export async function extractPages(bytes: Uint8Array, indexes: number[]) {
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indexes);
  pages.forEach((page) => out.addPage(page));
  return out.save();
}

export async function splitIntoPdfs(bytes: Uint8Array, indexes: number[]) {
  const src = await PDFDocument.load(bytes);
  const files: { name: string; bytes: Uint8Array }[] = [];
  for (const index of indexes) {
    const out = await PDFDocument.create();
    const [page] = await out.copyPages(src, [index]);
    out.addPage(page);
    files.push({ name: `page-${index + 1}.pdf`, bytes: await out.save() });
  }
  return files;
}

export async function restackPdf(bytes: Uint8Array, items: { index: number; rotation: number }[]) {
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  for (const item of items) {
    const [page] = await out.copyPages(src, [item.index]);
    const base = page.getRotation().angle;
    page.setRotation(degrees((base + item.rotation) % 360));
    out.addPage(page);
  }
  return out.save();
}

export async function renderThumbUrls(bytes: Uint8Array) {
  const pdfjs = await loadPdfjs();
  const pdf = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
  const urls: string[] = [];
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: 0.28 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: context, viewport }).promise;
    urls.push(canvas.toDataURL('image/jpeg', 0.72));
    page.cleanup();
  }
  return urls;
}

export async function compressPdf(bytes: Uint8Array, quality: number) {
  const pdfjs = await loadPdfjs();
  const src = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
  const out = await PDFDocument.create();
  const q = Math.min(0.92, Math.max(0.3, quality));
  for (let number = 1; number <= src.numPages; number += 1) {
    const page = await src.getPage(number);
    const base = page.getViewport({ scale: 1 });
    const scale = q >= 0.75 ? 1.45 : q >= 0.5 ? 1.1 : 0.8;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas is not available.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: context, viewport }).promise;
    const blob = await canvasToBlob(canvas, 'image/jpeg', q);
    const image = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const pdfPage = out.addPage([base.width, base.height]);
    pdfPage.drawImage(image, { x: 0, y: 0, width: base.width, height: base.height });
    page.cleanup();
  }
  return out.save({ useObjectStreams: true });
}

export async function pdfToImageBlobs(bytes: Uint8Array, type: 'image/png' | 'image/jpeg', scale: number) {
  const pdfjs = await loadPdfjs();
  const pdf = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
  const blobs: Blob[] = [];
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const context = canvas.getContext('2d', { alpha: type === 'image/png' });
    if (!context) throw new Error('Canvas is not available.');
    if (type === 'image/jpeg') {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    await page.render({ canvasContext: context, viewport }).promise;
    blobs.push(await canvasToBlob(canvas, type, 0.92));
    page.cleanup();
  }
  return blobs;
}

const PAGE_SIZES = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
};

export async function imagesToPdf(pngs: Uint8Array[], size: 'a4' | 'letter' | 'match') {
  if (!pngs.length) throw new Error('Add at least one image.');
  const doc = await PDFDocument.create();
  for (const png of pngs) {
    const image = await doc.embedPng(png);
    if (size === 'match') {
      const width = image.width * 0.75;
      const height = image.height * 0.75;
      const page = doc.addPage([width, height]);
      page.drawImage(image, { x: 0, y: 0, width, height });
      continue;
    }
    const box = PAGE_SIZES[size];
    const margin = 36;
    const maxW = box.w - margin * 2;
    const maxH = box.h - margin * 2;
    const aspect = image.width / image.height;
    let width = maxW;
    let height = width / aspect;
    if (height > maxH) {
      height = maxH;
      width = height * aspect;
    }
    const page = doc.addPage([box.w, box.h]);
    page.drawImage(image, { x: (box.w - width) / 2, y: (box.h - height) / 2, width, height });
  }
  return doc.save();
}
