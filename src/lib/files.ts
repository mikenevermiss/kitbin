export type FileLike = { name: string; type: string };

export function isImageFile(file: FileLike) {
  return file.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|avif|svg)$/i.test(file.name);
}

export function isPdfFile(file: FileLike) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

export function isCsvFile(file: FileLike) {
  return /csv|tab-separated/i.test(file.type) || /\.(csv|tsv)$/i.test(file.name);
}

export function isJsonFile(file: FileLike) {
  return /json/i.test(file.type) || /\.json$/i.test(file.name);
}

export function isTextFile(file: FileLike) {
  return file.type.startsWith('text/') || /\.(txt|md|log|css|html?)$/i.test(file.name);
}
