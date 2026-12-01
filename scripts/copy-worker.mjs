import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = dirname(require.resolve('pdfjs-dist/package.json'));
const candidates = [
  join(root, 'build', 'pdf.worker.min.mjs'),
  join(root, 'build', 'pdf.worker.mjs'),
  join(root, 'legacy', 'build', 'pdf.worker.min.mjs'),
];
const source = candidates.find((path) => existsSync(path));
if (!source) {
  console.error('Could not find the pdf.js worker.\n' + candidates.join('\n'));
  process.exit(1);
}
mkdirSync('public', { recursive: true });
copyFileSync(source, 'public/pdf.worker.min.mjs');
console.log('Copied pdf.js worker to public/pdf.worker.min.mjs');
