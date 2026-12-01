'use client';

import { ImageCompressor, ImageConverter, ImageCropper, ImageResizer, PhotoAdjust } from '@/tools/image-tools';
import { CompressPdf, ImagesToPdf, MergePdf, OrganizePdf, PdfToImages, SplitPdf } from '@/tools/pdf-tools';
import { CsvToJson, CsvViewer, JsonFormatter, JsonToCsv } from '@/tools/data-tools';
import { CaseConverter, FindAndReplace, RemoveDuplicateLines, SortLines, TextDiff, WordCounter } from '@/tools/text-tools';
import { Base64Tool, HashGenerator, RegexTester, TimestampConverter, UrlEncode, UuidGenerator } from '@/tools/dev-tools';
import { ColorConverter, PasswordGenerator, QrCodeTool, UnitConverter } from '@/tools/util-tools';

const views: Record<string, () => React.JSX.Element> = {
  'image-compressor': ImageCompressor,
  'image-converter': ImageConverter,
  'image-resizer': ImageResizer,
  'image-cropper': ImageCropper,
  'photo-adjust': PhotoAdjust,
  'merge-pdf': MergePdf,
  'split-pdf': SplitPdf,
  'compress-pdf': CompressPdf,
  'organize-pdf': OrganizePdf,
  'images-to-pdf': ImagesToPdf,
  'pdf-to-images': PdfToImages,
  'json-formatter': JsonFormatter,
  'csv-viewer': CsvViewer,
  'csv-to-json': CsvToJson,
  'json-to-csv': JsonToCsv,
  'word-counter': WordCounter,
  'case-converter': CaseConverter,
  'remove-duplicate-lines': RemoveDuplicateLines,
  'sort-lines': SortLines,
  'find-and-replace': FindAndReplace,
  'text-diff': TextDiff,
  'regex-tester': RegexTester,
  'base64': Base64Tool,
  'url-encode': UrlEncode,
  'uuid-generator': UuidGenerator,
  'hash-generator': HashGenerator,
  'timestamp': TimestampConverter,
  'qr-code': QrCodeTool,
  'password-generator': PasswordGenerator,
  'unit-converter': UnitConverter,
  'color-converter': ColorConverter,
};

export function ToolView({ slug }: { slug: string }) {
  const View = views[slug];
  if (!View) return <p role="alert">This tool is unavailable.</p>;
  return <View />;
}
