'use client';

import { useEffect, useRef, useState } from 'react';
import { ErrorNote, FileDrop, Stats, tooLarge } from '@/components/tool-ui';
import { useBlobUrl, useLoadedImage, useStashedFile } from '@/components/hooks';
import { downloadBlob } from '@/lib/download';
import { extensionFor, formatBytes, replaceExtension, savedLabel } from '@/lib/format';
import { isImageFile } from '@/lib/files';
import { cropImage, encodeImage, resizeImage } from '@/lib/image';
import { rememberFile } from '@/lib/recent';

type ImageType = 'image/jpeg' | 'image/png' | 'image/webp';

const FORMAT_OPTIONS: { value: ImageType; label: string }[] = [
  { value: 'image/jpeg', label: 'JPEG' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/webp', label: 'WebP' },
];

function defaultCompressFormat(file: File): ImageType {
  if (file.type === 'image/webp') return 'image/webp';
  if (file.type === 'image/png') return 'image/webp';
  return 'image/jpeg';
}

function outputType(file: File): ImageType {
  if (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp') return file.type;
  return 'image/png';
}

function ImageMeta({ file, image }: { file: File; image: HTMLImageElement | null }) {
  return (
    <p className="meta">
      <strong>{file.name}</strong>
      <span>{formatBytes(file.size)}</span>
      {image ? (
        <span>
          {image.naturalWidth} × {image.naturalHeight} pixels
        </span>
      ) : null}
    </p>
  );
}

async function acceptImage(list: File[], slug: string) {
  const next = list.find(isImageFile);
  if (!next) throw new Error('Choose a PNG, JPEG, WebP, or GIF.');
  if (tooLarge(next)) throw new Error('That image is over 80 MB. Try a smaller file.');
  await rememberFile(next, slug);
  return next;
}

export function ImageCompressor() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(0.8);
  const [format, setFormat] = useState<ImageType>('image/jpeg');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const preview = useBlobUrl(blob);
  const originalUrl = useBlobUrl(file);
  const { image, error: loadError } = useLoadedImage(file);
  useStashedFile('image-compressor', isImageFile, (incoming) => {
    setFile(incoming);
    setFormat(defaultCompressFormat(incoming));
  });

  useEffect(() => {
    if (!image) {
      setBlob(null);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      encodeImage(image, format, quality)
        .then((next) => {
          if (live) setBlob(next);
        })
        .catch((reason) => {
          if (live) setError(reason instanceof Error ? reason.message : 'Could not compress that image.');
        });
    }, 70);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [image, format, quality]);

  return (
    <div className="stack">
      <FileDrop
        label="Drop an image"
        hint="PNG, JPEG, WebP, or GIF"
        accept="image/*"
        inputLabel="Choose an image"
        onFiles={(list) => {
          acceptImage(list, 'image-compressor')
            .then((next) => {
              setError(null);
              setFile(next);
              setFormat(defaultCompressFormat(next));
            })
            .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not open that image.'));
        }}
      />
      <ErrorNote message={error || loadError} />
      {file ? <ImageMeta file={file} image={image} /> : null}
      <div className="panel stack">
        <label className="field">
          Quality {Math.round(quality * 100)}%
          <input
            type="range"
            min={0.35}
            max={1}
            step={0.01}
            value={quality}
            aria-label="Quality"
            disabled={format === 'image/png'}
            onChange={(event) => setQuality(Number(event.target.value))}
          />
        </label>
        <label className="field">
          Format
          <select aria-label="Format" value={format} onChange={(event) => setFormat(event.target.value as ImageType)}>
            {FORMAT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <p className="note">PNG output is lossless, so the slider applies to JPEG and WebP. The preview is the file you will download.</p>
        {file && blob ? (
          <Stats
            items={[
              { label: 'Original', value: formatBytes(file.size) },
              { label: 'Compressed', value: formatBytes(blob.size) },
              { label: 'Change', value: savedLabel(file.size, blob.size) },
            ]}
          />
        ) : null}
        {preview && originalUrl ? (
          <div className="preview-grid">
            <figure>
              <figcaption className="note">Original</figcaption>
              <img src={originalUrl} alt="Original upload" />
            </figure>
            <figure>
              <figcaption className="note">Preview at this quality</figcaption>
              <img src={preview} alt="Compressed preview" />
            </figure>
          </div>
        ) : null}
        <div className="actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!blob || !file}
            onClick={() => blob && file && downloadBlob(blob, replaceExtension(file.name, extensionFor(format)))}
          >
            Download image
          </button>
        </div>
      </div>
    </div>
  );
}

export function ImageConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<ImageType>('image/webp');
  const [quality, setQuality] = useState(0.9);
  const [background, setBackground] = useState('#ffffff');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const preview = useBlobUrl(blob);
  const { image, error: loadError } = useLoadedImage(file);
  useStashedFile('image-converter', isImageFile, (incoming) => {
    setFile(incoming);
    setFormat(incoming.type === 'image/png' ? 'image/jpeg' : 'image/png');
  });

  useEffect(() => {
    if (!image) {
      setBlob(null);
      return;
    }
    let live = true;
    encodeImage(image, format, quality, background)
      .then((next) => {
        if (live) setBlob(next);
      })
      .catch((reason) => {
        if (live) setError(reason instanceof Error ? reason.message : 'Could not convert that image.');
      });
    return () => {
      live = false;
    };
  }, [image, format, quality, background]);

  return (
    <div className="stack">
      <FileDrop
        label="Drop an image to convert"
        accept="image/*"
        inputLabel="Choose an image"
        onFiles={(list) => {
          acceptImage(list, 'image-converter')
            .then((next) => {
              setError(null);
              setFile(next);
              setFormat(next.type === 'image/png' ? 'image/jpeg' : 'image/png');
            })
            .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not open that image.'));
        }}
      />
      <ErrorNote message={error || loadError} />
      {file ? <ImageMeta file={file} image={image} /> : null}
      <div className="panel stack">
        <div className="row">
          <label className="field">
            Format
            <select aria-label="Format" value={format} onChange={(event) => setFormat(event.target.value as ImageType)}>
              {FORMAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Quality {Math.round(quality * 100)}%
            <input type="range" min={0.4} max={1} step={0.01} value={quality} aria-label="Quality" disabled={format === 'image/png'} onChange={(event) => setQuality(Number(event.target.value))} />
          </label>
          <label className="field">
            JPEG background
            <input type="color" aria-label="Background" value={background} onChange={(event) => setBackground(event.target.value)} />
          </label>
        </div>
        {preview ? <img src={preview} alt="Converted preview" /> : null}
        {blob ? <p className="note">Converted size {formatBytes(blob.size)}</p> : null}
        <button
          type="button"
          className="btn btn-primary"
          disabled={!blob || !file}
          onClick={() => blob && file && downloadBlob(blob, replaceExtension(file.name, extensionFor(format)))}
        >
          Download image
        </button>
      </div>
    </div>
  );
}

export function ImageResizer() {
  const [file, setFile] = useState<File | null>(null);
  const [width, setWidth] = useState(1);
  const [height, setHeight] = useState(1);
  const [lock, setLock] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ratio = useRef(1);
  const { image, error: loadError } = useLoadedImage(file);
  useStashedFile('image-resizer', isImageFile, setFile);

  useEffect(() => {
    if (!image) return;
    ratio.current = image.naturalWidth / image.naturalHeight || 1;
    setWidth(image.naturalWidth);
    setHeight(image.naturalHeight);
  }, [image]);

  function updateWidth(value: number) {
    const next = Math.max(1, Math.round(value) || 1);
    setWidth(next);
    if (lock) setHeight(Math.max(1, Math.round(next / ratio.current)));
  }
  function updateHeight(value: number) {
    const next = Math.max(1, Math.round(value) || 1);
    setHeight(next);
    if (lock) setWidth(Math.max(1, Math.round(next * ratio.current)));
  }

  async function download() {
    if (!image || !file) return;
    try {
      const type = outputType(file);
      const blob = await resizeImage(image, width, height, type);
      downloadBlob(blob, replaceExtension(file.name, extensionFor(type)));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not resize that image.');
    }
  }

  return (
    <div className="stack">
      <FileDrop
        label="Drop an image to resize"
        accept="image/*"
        inputLabel="Choose an image"
        onFiles={(list) => {
          acceptImage(list, 'image-resizer')
            .then((next) => {
              setError(null);
              setFile(next);
            })
            .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not open that image.'));
        }}
      />
      <ErrorNote message={error || loadError} />
      {file ? <ImageMeta file={file} image={image} /> : null}
      <div className="panel stack">
        <div className="row">
          <label className="field">
            Width
            <input type="number" min={1} value={width} aria-label="Width" onChange={(event) => updateWidth(Number(event.target.value))} />
          </label>
          <label className="field">
            Height
            <input type="number" min={1} value={height} aria-label="Height" onChange={(event) => updateHeight(Number(event.target.value))} />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={lock}
              onChange={(event) => {
                setLock(event.target.checked);
                if (event.target.checked && height > 0) ratio.current = width / height;
              }}
            />
            Lock aspect ratio
          </label>
        </div>
        <div className="actions">
          {[0.25, 0.5, 0.75].map((pct) => (
            <button
              key={pct}
              type="button"
              className="btn btn-ghost"
              disabled={!image}
              onClick={() => {
                if (!image) return;
                setWidth(Math.max(1, Math.round(image.naturalWidth * pct)));
                setHeight(Math.max(1, Math.round(image.naturalHeight * pct)));
              }}
            >
              {pct * 100}%
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-primary" disabled={!image} onClick={() => void download()}>
          Download image
        </button>
      </div>
    </div>
  );
}

type Crop = { x: number; y: number; w: number; h: number };

export function ImageCropper() {
  const [file, setFile] = useState<File | null>(null);
  const [crop, setCrop] = useState<Crop>({ x: 0, y: 0, w: 1, h: 1 });
  const [format, setFormat] = useState<ImageType>('image/png');
  const [error, setError] = useState<string | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const originalUrl = useBlobUrl(file);
  const { image, error: loadError } = useLoadedImage(file);
  useStashedFile('image-cropper', isImageFile, setFile);

  useEffect(() => {
    if (!image) return;
    setCrop({ x: 0, y: 0, w: image.naturalWidth, h: image.naturalHeight });
  }, [image]);

  function point(event: React.PointerEvent) {
    const node = imageRef.current;
    if (!node || !image) return { x: 0, y: 0 };
    const rect = node.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * image.naturalWidth;
    const y = ((event.clientY - rect.top) / rect.height) * image.naturalHeight;
    return {
      x: Math.max(0, Math.min(image.naturalWidth, x)),
      y: Math.max(0, Math.min(image.naturalHeight, y)),
    };
  }

  async function download() {
    if (!image || !file) return;
    try {
      const blob = await cropImage(image, crop, format);
      downloadBlob(blob, replaceExtension(file.name, extensionFor(format)));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not crop that image.');
    }
  }

  const box = image
    ? {
        left: `${(crop.x / image.naturalWidth) * 100}%`,
        top: `${(crop.y / image.naturalHeight) * 100}%`,
        width: `${(crop.w / image.naturalWidth) * 100}%`,
        height: `${(crop.h / image.naturalHeight) * 100}%`,
      }
    : undefined;

  return (
    <div className="stack">
      <FileDrop
        label="Drop an image to crop"
        accept="image/*"
        inputLabel="Choose an image"
        onFiles={(list) => {
          acceptImage(list, 'image-cropper')
            .then((next) => {
              setError(null);
              setFile(next);
              setFormat(outputType(next));
            })
            .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not open that image.'));
        }}
      />
      <ErrorNote message={error || loadError} />
      {file ? <ImageMeta file={file} image={image} /> : null}
      {originalUrl && image ? (
        <div
          className="stage"
          onPointerDown={(event) => {
            drag.current = point(event);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!drag.current || !image) return;
            const current = point(event);
            const x = Math.min(drag.current.x, current.x);
            const y = Math.min(drag.current.y, current.y);
            setCrop({
              x,
              y,
              w: Math.max(1, Math.abs(current.x - drag.current.x)),
              h: Math.max(1, Math.abs(current.y - drag.current.y)),
            });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
        >
          <img ref={imageRef} src={originalUrl} alt="Crop source" />
          <div className="cropbox" style={box} />
        </div>
      ) : null}
      <div className="panel stack">
        <div className="row">
          {(['x', 'y', 'w', 'h'] as const).map((key) => (
            <label className="field" key={key}>
              {key === 'x' ? 'Left' : key === 'y' ? 'Top' : key === 'w' ? 'Width' : 'Height'}
              <input
                type="number"
                min={key === 'w' || key === 'h' ? 1 : 0}
                aria-label={key === 'x' ? 'Left' : key === 'y' ? 'Top' : key === 'w' ? 'Width' : 'Height'}
                value={Math.round(crop[key])}
                onChange={(event) => setCrop((current) => ({ ...current, [key]: Number(event.target.value) }))}
              />
            </label>
          ))}
          <label className="field">
            Format
            <select aria-label="Format" value={format} onChange={(event) => setFormat(event.target.value as ImageType)}>
              {FORMAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="button" className="btn btn-primary" disabled={!image} onClick={() => void download()}>
          Download crop
        </button>
      </div>
    </div>
  );
}

export function PhotoAdjust() {
  const [file, setFile] = useState<File | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [hue, setHue] = useState(0);
  const [background, setBackground] = useState('#ffffff');
  const [keepAlpha, setKeepAlpha] = useState(true);
  const [format, setFormat] = useState<ImageType>('image/png');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { image, error: loadError } = useLoadedImage(file);
  useStashedFile('photo-adjust', isImageFile, setFile);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const maxEdge = 2400;
    const edge = Math.max(image.naturalWidth, image.naturalHeight);
    const scale = Math.min(1, maxEdge / edge);
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) return;
    if (keepAlpha && format !== 'image/jpeg') context.clearRect(0, 0, canvas.width, canvas.height);
    else {
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hue}deg)`;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    context.filter = 'none';
    setNote(scale < 1 ? 'Very large photos are limited to 2400 pixels on the long edge so the tab stays responsive.' : null);
  }, [image, brightness, contrast, saturation, hue, background, keepAlpha, format]);

  async function download() {
    const canvas = canvasRef.current;
    if (!canvas || !file) return;
    let target: HTMLCanvasElement = canvas;
    if (format === 'image/jpeg') {
      target = document.createElement('canvas');
      target.width = canvas.width;
      target.height = canvas.height;
      const context = target.getContext('2d');
      if (!context) return;
      context.fillStyle = background;
      context.fillRect(0, 0, target.width, target.height);
      context.drawImage(canvas, 0, 0);
    }
    const blob = await new Promise<Blob | null>((resolve) => target.toBlob(resolve, format, 0.92));
    if (!blob) {
      setError('Could not encode that image.');
      return;
    }
    downloadBlob(blob, replaceExtension(file.name, extensionFor(format)));
  }

  return (
    <div className="stack">
      <FileDrop
        label="Drop a photo"
        accept="image/*"
        inputLabel="Choose an image"
        onFiles={(list) => {
          acceptImage(list, 'photo-adjust')
            .then((next) => {
              setError(null);
              setFile(next);
              setFormat(outputType(next));
            })
            .catch((reason) => setError(reason instanceof Error ? reason.message : 'Could not open that image.'));
        }}
      />
      <ErrorNote message={error || loadError} />
      {file ? <ImageMeta file={file} image={image} /> : null}
      <canvas ref={canvasRef} className="preview" hidden={!image} />
      <div className="panel stack">
        {(
          [
            ['Brightness', brightness, setBrightness, 0, 200],
            ['Contrast', contrast, setContrast, 0, 200],
            ['Saturation', saturation, setSaturation, 0, 200],
            ['Hue', hue, setHue, -180, 180],
          ] as const
        ).map(([label, value, setter, min, max]) => (
          <label className="field" key={label}>
            {label} {value}
            {label === 'Hue' ? '°' : '%'}
            <input type="range" min={min} max={max} value={value} aria-label={label} onChange={(event) => setter(Number(event.target.value))} />
          </label>
        ))}
        <div className="row">
          <label className="field">
            Background
            <input type="color" aria-label="Background" value={background} onChange={(event) => setBackground(event.target.value)} />
          </label>
          <label className="field">
            Format
            <select aria-label="Format" value={format} onChange={(event) => setFormat(event.target.value as ImageType)}>
              {FORMAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={keepAlpha} onChange={(event) => setKeepAlpha(event.target.checked)} />
            Keep transparency
          </label>
        </div>
        {note ? <p className="note">{note}</p> : null}
        <p className="note">The background color shows through transparent pixels, and it is flattened into JPEG downloads.</p>
        <button type="button" className="btn btn-primary" disabled={!image} onClick={() => void download()}>
          Download image
        </button>
      </div>
    </div>
  );
}
