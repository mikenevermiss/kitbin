export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes)) return '—';
  if (bytes < 1024) return `${Math.max(0, Math.round(bytes))} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

export function savedLabel(before: number, after: number) {
  if (before <= 0) return '';
  const delta = before - after;
  const pct = Math.round((Math.abs(delta) / before) * 100);
  if (delta > 0) return `${pct}% smaller`;
  if (delta < 0) return `${pct}% larger`;
  return 'Same size';
}

export function formatNumber(value: number) {
  if (!Number.isFinite(value)) return '';
  const abs = Math.abs(value);
  if (abs !== 0 && (abs < 1e-6 || abs >= 1e12)) return value.toExponential(6);
  return String(Number(value.toPrecision(10)));
}

export function extensionFor(type: string) {
  if (type === 'image/jpeg') return 'jpg';
  if (type === 'image/webp') return 'webp';
  if (type === 'image/png') return 'png';
  return 'bin';
}

export function replaceExtension(name: string, ext: string) {
  const base = name.replace(/\.[^.\\/]+$/, '');
  return `${base || 'download'}.${ext.replace(/^\./, '')}`;
}
