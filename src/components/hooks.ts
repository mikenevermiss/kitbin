'use client';

import { useEffect, useRef, useState } from 'react';
import { clearStash, peekFile } from '@/lib/idb';
import { rememberFile } from '@/lib/recent';

export function useStashedFile(slug: string, accept: (file: File) => boolean, onFile: (file: File) => void) {
  const onFileRef = useRef(onFile);
  onFileRef.current = onFile;
  useEffect(() => {
    let live = true;
    peekFile()
      .then(async (file) => {
        if (!live || !file || !accept(file)) return;
        onFileRef.current(file);
        await clearStash();
        await rememberFile(file, slug);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [slug, accept]);
}

export function useLoadedImage(file: File | null) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setImage(null);
      setError(null);
      return;
    }
    let live = true;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (!live) return;
      setImage(img);
      setError(null);
    };
    img.onerror = () => {
      if (!live) return;
      setImage(null);
      setError('This browser could not read that image.');
    };
    img.src = url;
    return () => {
      live = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  return { image, error };
}

export function useBlobUrl(blob: Blob | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}
