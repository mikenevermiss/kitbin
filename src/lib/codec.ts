export function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(value: string) {
  const cleaned = value.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!cleaned) return new Uint8Array();
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) throw new Error('That is not valid Base64.');
  const padded = cleaned.padEnd(cleaned.length + ((4 - (cleaned.length % 4)) % 4), '=');
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error('That is not valid Base64.');
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function encodeUtf8(text: string) {
  return bytesToBase64(new TextEncoder().encode(text));
}

export function decodeUtf8(value: string) {
  const bytes = base64ToBytes(value);
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), bytes, binary: false };
  } catch {
    return { text: null, bytes, binary: true };
  }
}

export function encodeUrl(value: string, mode: 'component' | 'uri') {
  return mode === 'uri' ? encodeURI(value) : encodeURIComponent(value);
}

export function decodeUrl(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    try {
      return decodeURI(value);
    } catch {
      throw new Error('That value could not be decoded.');
    }
  }
}
