import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { tools } from '../src/lib/registry';
import { makePng } from './png';

const png = {
  name: 'gradient.png',
  mimeType: 'image/png',
  buffer: makePng(80, 48),
};

async function pdfBuffer(pages: { text: string; width: number; height: number }[]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const item of pages) {
    const page = doc.addPage([item.width, item.height]);
    page.drawText(item.text, { x: 24, y: item.height / 2, size: 18, font });
  }
  return Buffer.from(await doc.save());
}

async function upload(page: Page, file: { name: string; mimeType: string; buffer: Buffer } | { name: string; mimeType: string; buffer: Buffer }[]) {
  await page.locator('input[type="file"]').first().setInputFiles(file);
}

test('homepage search, counters, and theme', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('stays on your machine');
  await expect(page.locator('.counter').nth(0)).toContainText(String(tools.length));
  await expect(page.locator('.counter').nth(1)).toContainText(String(6));
  await expect(page.locator('.counter').nth(2)).toContainText('0');
  await page.getByLabel('Search tools').fill('uuid');
  await expect(page.getByRole('link', { name: /UUID generator/ }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Merge PDF/ })).toHaveCount(0);
  await page.getByLabel('Toggle color theme').click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
  expect(overflow).toBe(false);
});

test('drop zone routes an image to the compressor', async ({ page }) => {
  await page.goto('/');
  await upload(page, png);
  await page.locator('.suggest').getByRole('link', { name: 'Image compressor', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Image compressor');
  await expect(page.getByText('gradient.png')).toBeVisible();
  await expect(page.getByText('Compressed')).toBeVisible();
});

test('every tool page renders its own heading', async ({ page }) => {
  for (const tool of tools) {
    await page.goto(`/tools/${tool.slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(tool.name);
    await expect(page.locator('main').getByRole('alert')).toHaveCount(0);
  }
});

test('image tools process a real PNG', async ({ page }) => {
  await page.goto('/tools/image-converter/');
  await upload(page, png);
  await page.getByLabel('Format').selectOption('image/webp');
  await expect(page.getByText(/Converted size/)).toBeVisible();
  const webp = await download(page, 'Download image');
  expect(webp.subarray(0, 4).toString()).toBe('RIFF');

  await page.goto('/tools/image-resizer/');
  await upload(page, png);
  await expect(page.getByText('80 × 48 pixels')).toBeVisible();
  await page.getByLabel('Width').fill('20');
  await expect(page.getByLabel('Height')).toHaveValue('12');
  const resized = await download(page, 'Download image');
  expect(resized.subarray(0, 4).toString('hex')).toBe('89504e47');

  await page.goto('/tools/image-cropper/');
  await upload(page, png);
  await expect(page.getByText('80 × 48 pixels')).toBeVisible();
  await page.getByLabel('Width').fill('16');
  await page.getByLabel('Height').fill('10');
  const cropped = await download(page, 'Download crop');
  expect(cropped[0]).toBe(0x89);

  await page.goto('/tools/photo-adjust/');
  await upload(page, png);
  await page.getByLabel('Brightness').fill('140');
  const adjusted = await download(page, 'Download image');
  expect(adjusted[0]).toBe(0x89);
});

test('pdf tools merge, split, compress, reorder, and convert', async ({ page }) => {
  const first = await pdfBuffer([{ text: 'One', width: 220, height: 220 }]);
  const second = await pdfBuffer([{ text: 'Two', width: 340, height: 260 }]);
  const both = await pdfBuffer([
    { text: 'Alpha', width: 200, height: 200 },
    { text: 'Beta', width: 420, height: 300 },
  ]);

  await page.goto('/tools/merge-pdf/');
  await upload(page, [
    { name: 'one.pdf', mimeType: 'application/pdf', buffer: first },
    { name: 'two.pdf', mimeType: 'application/pdf', buffer: second },
  ]);
  const merged = await download(page, 'Download merged PDF');
  expect(merged.subarray(0, 4).toString()).toBe('%PDF');
  expect(await pageCount(merged)).toBe(2);

  await page.goto('/tools/split-pdf/');
  await upload(page, { name: 'both.pdf', mimeType: 'application/pdf', buffer: both });
  await expect(page.getByText('2 pages')).toBeVisible();
  await page.getByLabel('Pages').fill('2');
  const split = await download(page, 'Download');
  const splitDoc = await PDFDocument.load(split);
  expect(splitDoc.getPageCount()).toBe(1);
  expect(splitDoc.getPage(0).getWidth()).toBe(420);

  await page.goto('/tools/compress-pdf/');
  await upload(page, { name: 'both.pdf', mimeType: 'application/pdf', buffer: both });
  const compressed = await download(page, 'Download compressed PDF');
  expect(await pageCount(compressed)).toBe(2);

  await page.goto('/tools/organize-pdf/');
  await upload(page, { name: 'both.pdf', mimeType: 'application/pdf', buffer: both });
  await expect(page.locator('.page-list img').first()).toBeVisible();
  await page.getByRole('button', { name: 'Rotate page 1' }).click();
  await page.getByRole('button', { name: 'Move page 1 down' }).click();
  const arranged = await download(page, 'Download PDF');
  const arrangedDoc = await PDFDocument.load(arranged);
  expect(arrangedDoc.getPageCount()).toBe(2);
  expect(arrangedDoc.getPage(0).getWidth()).toBe(420);
  expect(arrangedDoc.getPage(1).getRotation().angle).toBe(90);

  await page.goto('/tools/images-to-pdf/');
  await upload(page, png);
  await page.getByLabel('Page size').selectOption('letter');
  const fromImage = await download(page, 'Download PDF');
  expect(await pageCount(fromImage)).toBe(1);

  await page.goto('/tools/pdf-to-images/');
  await upload(page, { name: 'both.pdf', mimeType: 'application/pdf', buffer: both });
  await expect(page.getByText('2 pages')).toBeVisible();
  const zipBytes = await download(page, 'Download');
  const zip = await JSZip.loadAsync(zipBytes);
  const names = Object.keys(zip.files);
  expect(names).toHaveLength(2);
  const image = await zip.files[names[0]].async('uint8array');
  expect(image[0]).toBe(0x89);
});

test('data tools format json and convert csv', async ({ page }) => {
  await page.goto('/tools/json-formatter/');
  const jsonBox = page.getByRole('textbox', { name: 'JSON', exact: true });
  await jsonBox.fill('{"b":1,"a":[2,3]}');
  await page.getByRole('button', { name: 'Format' }).click();
  await expect(jsonBox).toHaveValue(/\{\n {2}"b": 1/);
  await jsonBox.fill('{');
  await expect(page.locator('.error')).toBeVisible();

  await page.goto('/tools/csv-viewer/');
  await page.getByRole('textbox', { name: 'CSV', exact: true }).fill('name,qty\napples,2');
  await expect(page.getByRole('cell', { name: 'apples' })).toBeVisible();

  await page.goto('/tools/csv-to-json/');
  await page.getByRole('textbox', { name: 'CSV', exact: true }).fill('name,qty\napples,2');
  await expect(page.locator('.output')).toContainText('"name": "apples"');

  await page.goto('/tools/json-to-csv/');
  await page.getByRole('textbox', { name: 'JSON', exact: true }).fill('[{"name":"apples","qty":2}]');
  await expect(page.locator('.output')).toContainText('name,qty');
  await expect(page.locator('.output')).toContainText('apples,2');
});

test('text tools count, recase, clean, sort, replace, and diff', async ({ page }) => {
  await page.goto('/tools/word-counter/');
  await page.getByLabel('Text').fill('one two three');
  await expect(page.locator('.stats div', { hasText: 'Words' })).toContainText('3');
  await expect(page.locator('.stats div', { hasText: 'Reading time' })).toContainText('Under 1 min');

  await page.goto('/tools/case-converter/');
  await page.getByLabel('Text').fill('hello world');
  await page.getByRole('button', { name: 'Title Case' }).click();
  await expect(page.locator('.output')).toHaveText('Hello World');

  await page.goto('/tools/remove-duplicate-lines/');
  await page.getByRole('textbox', { name: 'Lines', exact: true }).fill('a\na\nb');
  await expect(page.locator('.output')).toHaveText('a\nb');

  await page.goto('/tools/sort-lines/');
  await page.getByRole('textbox', { name: 'Lines', exact: true }).fill('b\na\nc');
  await page.getByLabel('Order').selectOption('az');
  await expect(page.locator('.output')).toHaveText('a\nb\nc');

  await page.goto('/tools/find-and-replace/');
  await page.getByLabel('Text').fill('a a a');
  await page.getByLabel('Find').fill('a');
  await page.getByLabel('Replace').fill('b');
  await expect(page.getByText('3 replacements')).toBeVisible();
  await expect(page.locator('.output')).toHaveText('b b b');

  await page.goto('/tools/text-diff/');
  await page.getByLabel('Original').fill('a\nb');
  await page.getByLabel('Revised').fill('a\nc');
  await expect(page.getByText('1 added · 1 removed')).toBeVisible();
  await expect(page.locator('.diff .add')).toContainText('c');
  await expect(page.locator('.diff .del')).toContainText('b');
});

test('developer tools encode, hash, match, and stamp', async ({ page }) => {
  await page.goto('/tools/regex-tester/');
  await page.getByLabel('Pattern').fill('c(at)');
  await page.getByLabel('Test text').fill('cat cot');
  await expect(page.getByText('Group 1: at')).toBeVisible();

  await page.goto('/tools/base64/');
  await page.getByLabel('Text').fill('hi');
  await expect(page.locator('.output')).toHaveText('aGk=');
  await page.getByRole('button', { name: 'Decode' }).click();
  await page.getByLabel('Base64').fill('aGk=');
  await expect(page.locator('.output')).toHaveText('hi');

  await page.goto('/tools/url-encode/');
  await page.getByLabel('Value').fill('a b');
  await expect(page.locator('.output')).toHaveText('a%20b');
  await page.getByRole('button', { name: 'Decode' }).click();
  await expect(page.locator('.output')).toHaveText('a b');

  await page.goto('/tools/uuid-generator/');
  await page.getByLabel('Count').fill('2');
  await page.getByRole('button', { name: 'Generate' }).click();
  await expect(page.locator('ol.mono li')).toHaveCount(2);
  await expect(page.locator('ol.mono li').first()).toHaveText(/[0-9a-f-]{36}/i);

  await page.goto('/tools/hash-generator/');
  await page.getByLabel('Text').fill('abc');
  await expect(page.getByText('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')).toBeVisible();

  await page.goto('/tools/timestamp/');
  await page.getByLabel('Unix time or date').fill('0');
  await expect(page.getByText('1970-01-01T00:00:00.000Z')).toBeVisible();
});

test('utility tools make a qr code, password, conversion, and color', async ({ page }) => {
  await page.goto('/tools/qr-code/');
  await page.getByLabel('Content').fill('hello kitbin');
  await expect(page.getByAltText('QR code preview')).toBeVisible();
  const qr = await download(page, 'Download PNG');
  expect(qr[0]).toBe(0x89);
  const svg = await download(page, 'Download SVG');
  expect(svg.toString()).toContain('<svg');

  await page.goto('/tools/password-generator/');
  await page.getByLabel('Length').fill('24');
  const password = await page.getByLabel('Password').innerText();
  expect(password.trim().length).toBe(24);

  await page.goto('/tools/unit-converter/');
  await page.getByLabel('Category').selectOption('length');
  await page.getByLabel('From', { exact: true }).selectOption('km');
  await page.getByLabel('To', { exact: true }).selectOption('m');
  await page.getByLabel('From value').fill('1');
  await expect(page.getByLabel('To value')).toHaveValue('1000');

  await page.goto('/tools/color-converter/');
  await page.getByLabel('HEX').fill('#0000ff');
  await expect(page.getByText('rgb(0 0 255)')).toBeVisible();
});

test('sitemap and robots list the tools', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  const body = await sitemap.text();
  expect(body).toContain('/tools/image-compressor/');
  expect(body).toContain('/tools/color-converter/');
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain('sitemap.xml');
  const worker = await request.get('/pdf.worker.min.mjs');
  expect(worker.ok()).toBeTruthy();
});

async function download(page: Page, name: string) {
  const [item] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name, exact: true }).click(),
  ]);
  const path = await item.path();
  if (!path) throw new Error('Download was not saved');
  return readFileSync(path);
}

async function pageCount(buffer: Buffer) {
  const doc = await PDFDocument.load(buffer);
  return doc.getPageCount();
}
