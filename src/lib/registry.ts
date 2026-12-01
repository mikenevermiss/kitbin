import { isCsvFile, isImageFile, isJsonFile, isPdfFile, isTextFile, type FileLike } from '@/lib/files';

export const categories = [
  {
    id: 'images',
    name: 'Images',
    blurb: 'Resize, compress, convert, crop, and color-correct pictures on this device.',
  },
  {
    id: 'pdf',
    name: 'PDF',
    blurb: 'Merge, split, compress, reorder, and convert PDFs without a server.',
  },
  {
    id: 'data',
    name: 'Data',
    blurb: 'Read CSV, check JSON, and convert between the two.',
  },
  {
    id: 'text',
    name: 'Text',
    blurb: 'Count, recase, clean, sort, replace, and compare writing.',
  },
  {
    id: 'developer',
    name: 'Developer',
    blurb: 'Regular expressions, encodings, hashes, IDs, and timestamps.',
  },
  {
    id: 'utilities',
    name: 'Utilities',
    blurb: 'QR codes, passwords, units, and colors for everyday tasks.',
  },
] as const;

export type CategoryId = (typeof categories)[number]['id'];

export type Tool = {
  slug: string;
  name: string;
  category: CategoryId;
  description: string;
  keywords: string[];
  steps: string[];
  popularRank?: number;
};

/**
 * Tool registry. To add a tool:
 * 1. Add an entry to this list.
 * 2. Build the component under src/tools.
 * 3. Register the component in src/tools/view.tsx.
 */
export const tools: Tool[] = [
  {
    slug: 'image-compressor',
    name: 'Image compressor',
    category: 'images',
    description: 'Shrink PNG, JPEG, and WebP files with a live preview of quality and file size. Everything happens in your browser.',
    keywords: ['compress', 'optimize', 'jpg', 'jpeg', 'png', 'webp', 'quality', 'photo'],
    steps: ['Drop a PNG, JPEG, WebP, or GIF.', 'Move the quality slider and watch the size change.', 'Download the smaller file.'],
    popularRank: 1,
  },
  {
    slug: 'image-converter',
    name: 'Image converter',
    category: 'images',
    description: 'Convert images between PNG, JPEG, and WebP without uploading them.',
    keywords: ['convert', 'jpg', 'jpeg', 'png', 'webp', 'format'],
    steps: ['Choose an image.', 'Pick PNG, JPEG, or WebP.', 'Download the converted file.'],
    popularRank: 3,
  },
  {
    slug: 'image-resizer',
    name: 'Image resizer',
    category: 'images',
    description: 'Change image width and height in pixels, with an optional aspect-ratio lock.',
    keywords: ['resize', 'scale', 'pixels', 'dimensions', 'aspect'],
    steps: ['Open an image.', 'Set the width, height, or a percentage.', 'Download the resized image.'],
  },
  {
    slug: 'image-cropper',
    name: 'Image cropper',
    category: 'images',
    description: 'Cut an image down to the region you want and download the result.',
    keywords: ['crop', 'trim', 'cut', 'photo'],
    steps: ['Open an image.', 'Drag a rectangle or type the crop in pixels.', 'Download the cropped image.'],
  },
  {
    slug: 'photo-adjust',
    name: 'Photo adjust',
    category: 'images',
    description: 'Change brightness, contrast, saturation, and hue, and place a solid color behind transparent pixels.',
    keywords: ['brightness', 'contrast', 'saturation', 'background', 'color', 'photo', 'edit'],
    steps: ['Open a photo.', 'Adjust the sliders and background color.', 'Download the tuned image.'],
  },
  {
    slug: 'merge-pdf',
    name: 'Merge PDF',
    category: 'pdf',
    description: 'Combine several PDFs into one document, in the order you choose.',
    keywords: ['merge', 'combine', 'join', 'pdf'],
    steps: ['Add two or more PDFs.', 'Reorder them if you need to.', 'Download the merged document.'],
    popularRank: 2,
  },
  {
    slug: 'split-pdf',
    name: 'Split PDF',
    category: 'pdf',
    description: 'Pull specific pages or ranges out of a PDF and save them as a new file or a zip of files.',
    keywords: ['split', 'extract', 'pages', 'range', 'pdf'],
    steps: ['Open a PDF.', 'Enter pages such as 1-3, 5.', 'Download one PDF or a zip of single pages.'],
  },
  {
    slug: 'compress-pdf',
    name: 'Compress PDF',
    category: 'pdf',
    description: 'Reduce a PDF by rebuilding each page as a compressed image. Useful for scans and photo-heavy files.',
    keywords: ['compress', 'shrink', 'optimize', 'pdf', 'size'],
    steps: ['Open a PDF.', 'Choose a quality level.', 'Download the smaller copy.'],
    popularRank: 5,
  },
  {
    slug: 'organize-pdf',
    name: 'Rotate & reorder PDF',
    category: 'pdf',
    description: 'Turn pages and drag them into a new order, then download the rearranged PDF.',
    keywords: ['rotate', 'reorder', 'organize', 'pages', 'pdf'],
    steps: ['Open a PDF.', 'Rotate pages or move them up and down.', 'Download the rearranged file.'],
  },
  {
    slug: 'images-to-pdf',
    name: 'Images to PDF',
    category: 'pdf',
    description: 'Place one or more images onto PDF pages sized to A4, Letter, or the image itself.',
    keywords: ['jpg', 'png', 'image', 'pdf', 'convert'],
    steps: ['Add one or more images.', 'Choose a page size.', 'Download the PDF.'],
  },
  {
    slug: 'pdf-to-images',
    name: 'PDF to images',
    category: 'pdf',
    description: 'Render each PDF page to a PNG or JPEG and download them as a zip.',
    keywords: ['pdf', 'png', 'jpg', 'export', 'pages', 'render'],
    steps: ['Open a PDF.', 'Pick PNG or JPEG and a scale.', 'Download the images.'],
  },
  {
    slug: 'json-formatter',
    name: 'JSON formatter',
    category: 'data',
    description: 'Pretty-print, minify, and validate JSON, with the parser error shown when the text is invalid.',
    keywords: ['json', 'format', 'validate', 'minify', 'pretty'],
    steps: ['Paste JSON or drop a .json file.', 'Format or minify it.', 'Copy or download the result.'],
    popularRank: 4,
  },
  {
    slug: 'csv-viewer',
    name: 'CSV viewer',
    category: 'data',
    description: 'Open a CSV or TSV file and read it as a table, entirely in the browser.',
    keywords: ['csv', 'tsv', 'table', 'spreadsheet', 'view'],
    steps: ['Paste CSV or drop a file.', 'Read the table.', 'The first 300 rows are shown for very large files.'],
  },
  {
    slug: 'csv-to-json',
    name: 'CSV to JSON',
    category: 'data',
    description: 'Turn CSV rows into a JSON array of objects or a JSON array of arrays.',
    keywords: ['csv', 'json', 'convert', 'rows'],
    steps: ['Paste or drop a CSV file.', 'Choose whether the first row is headers.', 'Copy or download the JSON.'],
  },
  {
    slug: 'json-to-csv',
    name: 'JSON to CSV',
    category: 'data',
    description: 'Convert a JSON array of objects or arrays into a CSV file you can download.',
    keywords: ['json', 'csv', 'convert', 'spreadsheet'],
    steps: ['Paste a JSON array of objects.', 'Review the CSV preview.', 'Download the spreadsheet.'],
  },
  {
    slug: 'word-counter',
    name: 'Word counter',
    category: 'text',
    description: 'Count words, characters, sentences, and paragraphs, and estimate reading and speaking time.',
    keywords: ['words', 'characters', 'reading time', 'count', 'text'],
    steps: ['Paste or type text.', 'Read the live counts.', 'Reading time uses 220 words per minute.'],
    popularRank: 6,
  },
  {
    slug: 'case-converter',
    name: 'Case converter',
    category: 'text',
    description: 'Switch text between upper, lower, title, sentence, camel, snake, kebab, and constant case.',
    keywords: ['uppercase', 'lowercase', 'title case', 'camel', 'snake', 'kebab'],
    steps: ['Paste the text.', 'Pick a case.', 'Copy the converted text.'],
  },
  {
    slug: 'remove-duplicate-lines',
    name: 'Remove duplicate lines',
    category: 'text',
    description: 'Delete repeated lines while keeping the first copy, with options for case and trimming.',
    keywords: ['duplicate', 'unique', 'lines', 'dedupe'],
    steps: ['Paste a list.', 'Choose case and empty-line options.', 'Copy the cleaned list.'],
  },
  {
    slug: 'sort-lines',
    name: 'Sort lines',
    category: 'text',
    description: 'Sort lines alphabetically, numerically, by length, or reverse their order.',
    keywords: ['sort', 'alphabetical', 'lines', 'reverse', 'numeric'],
    steps: ['Paste lines of text.', 'Choose a sort order.', 'Copy the sorted lines.'],
  },
  {
    slug: 'find-and-replace',
    name: 'Find and replace',
    category: 'text',
    description: 'Replace plain text or a regular expression across a document and see how many changes were made.',
    keywords: ['find', 'replace', 'regex', 'search'],
    steps: ['Paste the document.', 'Enter the find and replace text.', 'Copy the updated document.'],
  },
  {
    slug: 'text-diff',
    name: 'Text diff',
    category: 'text',
    description: 'Compare two texts line by line and highlight additions and removals.',
    keywords: ['diff', 'compare', 'changes', 'text'],
    steps: ['Paste the original and the revised text.', 'Read the highlighted line changes.', 'Copy is not required — the comparison stays on the page.'],
    popularRank: 11,
  },
  {
    slug: 'regex-tester',
    name: 'Regex tester',
    category: 'developer',
    description: 'Try a JavaScript regular expression, see matches and capture groups, and catch pattern errors.',
    keywords: ['regex', 'regular expression', 'match', 'groups'],
    steps: ['Enter a pattern and flags.', 'Paste the text to test.', 'Review matches and capture groups.'],
    popularRank: 8,
  },
  {
    slug: 'base64',
    name: 'Base64',
    category: 'developer',
    description: 'Encode and decode Base64 for text or any file, including URL-safe alphabets.',
    keywords: ['base64', 'encode', 'decode', 'file'],
    steps: ['Choose encode or decode.', 'Paste text or drop a file.', 'Copy the result or download the decoded file.'],
  },
  {
    slug: 'url-encode',
    name: 'URL encoder',
    category: 'developer',
    description: 'Encode or decode URL components and full URIs.',
    keywords: ['url', 'encode', 'decode', 'percent', 'uri'],
    steps: ['Paste a URL or a piece of text.', 'Choose component or full URI encoding.', 'Copy the encoded or decoded value.'],
  },
  {
    slug: 'uuid-generator',
    name: 'UUID generator',
    category: 'developer',
    description: 'Create version-4 UUIDs with the built-in cryptographic random source.',
    keywords: ['uuid', 'guid', 'v4', 'identifier', 'random'],
    steps: ['Choose how many IDs you need.', 'Toggle hyphens and letter case.', 'Copy one ID or the whole list.'],
    popularRank: 10,
  },
  {
    slug: 'hash-generator',
    name: 'Hash generator',
    category: 'developer',
    description: 'Compute SHA-1, SHA-256, SHA-384, and SHA-512 hashes for text or a file.',
    keywords: ['hash', 'sha256', 'sha-256', 'sha1', 'checksum', 'digest'],
    steps: ['Paste text or drop a file.', 'Read the hex and Base64 digests.', 'SHA-256 or stronger is the better default. SHA-1 is legacy.'],
    popularRank: 12,
  },
  {
    slug: 'timestamp',
    name: 'Timestamp converter',
    category: 'developer',
    description: 'Convert Unix timestamps between seconds, milliseconds, UTC, and local time.',
    keywords: ['unix', 'epoch', 'timestamp', 'date', 'time'],
    steps: ['Paste a Unix time or a date string.', 'Read seconds, milliseconds, UTC, and local time.', 'Use the current time button to start from now.'],
  },
  {
    slug: 'qr-code',
    name: 'QR code',
    category: 'utilities',
    description: 'Create a QR code from any text and download it as PNG or SVG.',
    keywords: ['qr', 'code', 'png', 'svg', 'barcode'],
    steps: ['Enter a link or any text.', 'Adjust size, colors, and error correction.', 'Download a PNG or SVG.'],
    popularRank: 7,
  },
  {
    slug: 'password-generator',
    name: 'Password generator',
    category: 'utilities',
    description: 'Build a random password from the character sets you choose, using cryptographic randomness.',
    keywords: ['password', 'random', 'generator', 'secure'],
    steps: ['Set the length and character sets.', 'Copy the password.', 'The strength estimate is based on length and alphabet size.'],
    popularRank: 9,
  },
  {
    slug: 'unit-converter',
    name: 'Unit converter',
    category: 'utilities',
    description: 'Convert length, mass, temperature, data size, speed, area, volume, and time.',
    keywords: ['unit', 'convert', 'length', 'temperature', 'bytes', 'weight'],
    steps: ['Pick a category.', 'Enter a value in either unit.', 'The other side updates immediately.'],
  },
  {
    slug: 'color-converter',
    name: 'Color converter',
    category: 'utilities',
    description: 'Pick a color and convert it between HEX, RGB, and HSL.',
    keywords: ['color', 'hex', 'rgb', 'hsl', 'picker'],
    steps: ['Pick a color or type a hex code.', 'Read RGB and HSL.', 'Copy the format you need.'],
  },
];

const bySlug = new Map(tools.map((tool) => [tool.slug, tool]));

export function getTool(slug: string) {
  return bySlug.get(slug);
}

export function toolsInCategory(category: CategoryId) {
  return tools.filter((tool) => tool.category === category);
}

export function popularTools() {
  return tools
    .filter((tool) => tool.popularRank != null)
    .sort((a, b) => (a.popularRank ?? 0) - (b.popularRank ?? 0));
}

export function toolHaystack(tool: Tool) {
  const category = categories.find((item) => item.id === tool.category);
  return [tool.name, tool.description, tool.category, category?.name ?? '', ...tool.keywords].join(' ').toLowerCase();
}

export function filterTools(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return tools;
  return tools.filter((tool) => {
    const haystack = toolHaystack(tool);
    return words.every((word) => haystack.includes(word));
  });
}

export function toolsBySlugs(slugs: string[]) {
  return slugs.map((slug) => bySlug.get(slug)).filter((tool): tool is Tool => Boolean(tool));
}

export function suggestTools(file: FileLike) {
  if (isImageFile(file)) {
    return toolsBySlugs(['image-compressor', 'image-converter', 'image-resizer', 'image-cropper', 'photo-adjust', 'images-to-pdf']);
  }
  if (isPdfFile(file)) {
    return toolsBySlugs(['merge-pdf', 'split-pdf', 'compress-pdf', 'organize-pdf', 'pdf-to-images']);
  }
  if (isCsvFile(file)) return toolsBySlugs(['csv-viewer', 'csv-to-json']);
  if (isJsonFile(file)) return toolsBySlugs(['json-formatter', 'json-to-csv']);
  if (isTextFile(file)) return toolsBySlugs(['word-counter', 'remove-duplicate-lines', 'sort-lines', 'find-and-replace', 'text-diff']);
  return [];
}
