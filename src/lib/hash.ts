export const HASH_ALGOS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
export type HashAlgo = (typeof HASH_ALGOS)[number];

export async function digest(algo: HashAlgo, data: BufferSource) {
  const buffer = await crypto.subtle.digest(algo, data);
  const bytes = new Uint8Array(buffer);
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return { hex, base64: btoa(binary) };
}

export async function digestAll(bytes: Uint8Array) {
  const result = {} as Record<HashAlgo, { hex: string; base64: string }>;
  for (const algo of HASH_ALGOS) result[algo] = await digest(algo, bytes.slice());
  return result;
}
