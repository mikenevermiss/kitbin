import { loadImage } from '@/lib/image';

const RECENT_KEY = 'kitbin-recent';

export type RecentFile = {
  id: string;
  name: string;
  type: string;
  size: number;
  toolSlug: string;
  thumb?: string;
  at: number;
};

export function readRecent(): RecentFile[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentFile[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.name === 'string' && typeof item.toolSlug === 'string');
  } catch {
    return [];
  }
}

function writeRecent(items: RecentFile[]) {
  localStorage.setItem(RECENT_KEY, JSON.stringify(items.slice(0, 12)));
  window.dispatchEvent(new Event('kitbin-recent'));
}

async function makeThumb(file: File) {
  const image = await loadImage(file);
  const edge = Math.max(image.naturalWidth, image.naturalHeight);
  const scale = Math.min(1, 160 / edge);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) return undefined;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL('image/jpeg', 0.7);
  return url.length < 120_000 ? url : undefined;
}

export async function rememberFile(file: File, toolSlug: string) {
  try {
    let thumb: string | undefined;
    if (file.type.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(file.name)) {
      try {
        thumb = await makeThumb(file);
      } catch {
        thumb = undefined;
      }
    }
    const item: RecentFile = {
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type || 'application/octet-stream',
      size: file.size,
      toolSlug,
      thumb,
      at: Date.now(),
    };
    const prev = readRecent().filter(
      (entry) => !(entry.name === item.name && entry.size === item.size && entry.toolSlug === item.toolSlug),
    );
    writeRecent([item, ...prev]);
  } catch {
    // Storage can be full or blocked. The tool still works without the recent list.
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(RECENT_KEY);
    window.dispatchEvent(new Event('kitbin-recent'));
  } catch {
    // Ignore storage failures.
  }
}
