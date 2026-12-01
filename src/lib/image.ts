export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Could not encode the image.'));
        else resolve(blob);
      },
      type,
      quality,
    );
  });
}

export function loadImage(file: Blob) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This browser could not read that image.'));
    };
    image.src = url;
  });
}

function canvasFromImage(image: HTMLImageElement, width: number, height: number, type: string, background = '#ffffff') {
  if (!width || !height) throw new Error('The image has no pixels.');
  if (width * height > 40_000_000) throw new Error('That size is too large to process in the browser.');
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available.');
  if (type === 'image/jpeg') {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  return { canvas, context };
}

export async function encodeImage(image: HTMLImageElement, type: string, quality = 0.85, background = '#ffffff') {
  const { canvas, context } = canvasFromImage(image, image.naturalWidth, image.naturalHeight, type, background);
  context.drawImage(image, 0, 0);
  return canvasToBlob(canvas, type, type === 'image/png' ? undefined : quality);
}

export async function resizeImage(image: HTMLImageElement, width: number, height: number, type: string, quality = 0.92) {
  const { canvas, context } = canvasFromImage(image, width, height, type);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvasToBlob(canvas, type, type === 'image/png' ? undefined : quality);
}

export async function cropImage(
  image: HTMLImageElement,
  crop: { x: number; y: number; w: number; h: number },
  type: string,
  quality = 0.92,
) {
  const sx = Math.max(0, Math.min(image.naturalWidth - 1, Math.round(crop.x)));
  const sy = Math.max(0, Math.min(image.naturalHeight - 1, Math.round(crop.y)));
  const sw = Math.max(1, Math.min(image.naturalWidth - sx, Math.round(crop.w)));
  const sh = Math.max(1, Math.min(image.naturalHeight - sy, Math.round(crop.h)));
  const { canvas, context } = canvasFromImage(image, sw, sh, type);
  context.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvasToBlob(canvas, type, type === 'image/png' ? undefined : quality);
}

export async function fileToPngBytes(file: Blob) {
  const image = await loadImage(file);
  const { canvas, context } = canvasFromImage(image, image.naturalWidth, image.naturalHeight, 'image/png');
  context.drawImage(image, 0, 0);
  const blob = await canvasToBlob(canvas, 'image/png');
  return new Uint8Array(await blob.arrayBuffer());
}
