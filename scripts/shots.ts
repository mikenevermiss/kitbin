import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { makePng } from '../tests/png';

async function main() {
const outDir = '/opt/cursor/artifacts';
await mkdir(outDir, { recursive: true });

const server = spawn('node', ['scripts/static-server.mjs'], { stdio: 'inherit' });
await new Promise((resolve) => setTimeout(resolve, 400));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1 });

async function settle() {
  await page.waitForTimeout(900);
}

await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
await settle();
await page.screenshot({ path: `${outDir}/homepage.png` });

await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: `${outDir}/homepage_mobile.png`, fullPage: false });
await page.setViewportSize({ width: 1280, height: 900 });

await page.getByLabel('Toggle color theme').click();
await settle();
await page.screenshot({ path: `${outDir}/homepage_dark.png`, fullPage: false });
await page.getByLabel('Toggle color theme').click();

const png = makePng(320, 200);
await page.goto('http://127.0.0.1:4173/tools/image-compressor/', { waitUntil: 'networkidle' });
await page.locator('input[type="file"]').setInputFiles({ name: 'harbor.png', mimeType: 'image/png', buffer: png });
await page.getByText('Compressed').waitFor();
await settle();
await page.screenshot({ path: `${outDir}/image_compressor.png`, fullPage: true });

await page.goto('http://127.0.0.1:4173/tools/json-formatter/', { waitUntil: 'networkidle' });
await page.getByRole('textbox', { name: 'JSON', exact: true }).fill('{"kit":"bin","uploads":0,"tools":["images","pdf"]}');
await page.getByRole('button', { name: 'Format' }).click();
await settle();
await page.screenshot({ path: `${outDir}/json_formatter.png`, fullPage: false });

await page.goto('http://127.0.0.1:4173/tools/qr-code/', { waitUntil: 'networkidle' });
await page.getByLabel('Content').fill('https://kitbin.vercel.app');
await page.getByAltText('QR code preview').waitFor();
await settle();
await page.screenshot({ path: `${outDir}/qr_code.png`, fullPage: false });

const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
for (const label of ['Notes', 'Receipt']) {
  const pdfPage = doc.addPage([360, 280]);
  pdfPage.drawText(label, { x: 48, y: 140, size: 28, font });
}
const pdf = Buffer.from(await doc.save());
await page.goto('http://127.0.0.1:4173/tools/organize-pdf/', { waitUntil: 'networkidle' });
await page.locator('input[type="file"]').setInputFiles({ name: 'notes.pdf', mimeType: 'application/pdf', buffer: pdf });
await page.locator('.page-list img').first().waitFor();
await settle();
await page.screenshot({ path: `${outDir}/organize_pdf.png`, fullPage: false });

await browser.close();
server.kill();
console.log('screenshots written');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
