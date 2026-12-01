function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, '');
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (production) return `https://${production}`;
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return 'http://localhost:3000';
}

export const SITE_NAME = 'Kitbin';
export const SITE_DESCRIPTION =
  'Free tools that run entirely in your browser. Compress images, edit PDFs, format data, and handle everyday text and developer tasks. No uploads, no accounts, no tracking.';
export const SITE_URL = resolveSiteUrl();
