# Kitbin

Free tools that run entirely in your browser. Shrink a photo, merge a PDF, format JSON, test a regex, or generate a password without uploading the file, creating an account, or being tracked.

Kitbin is a static site. Each tool reads the file in the tab you already have open and processes it with browser APIs (`canvas`, `pdf.js`, `pdf-lib`, and Web Crypto). Recent file names and thumbnails stay in `localStorage` on that device. Nothing is sent to a server.

## Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production build

```bash
npm run build
npm run preview
```

`npm run build` writes a static export to `out/`. That folder can be hosted on any static host. On Vercel, import the repo and leave the framework preset on Next.js. Set `NEXT_PUBLIC_SITE_URL` to the public origin (for example `https://kitbin.example`) so canonical URLs and `sitemap.xml` use the real domain. If that variable is unset, Vercel’s own URL is used.

## Tests

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm test` covers parsing, conversion, and the tool registry. The browser suite drives every tool with real files.

## Add a tool

The catalog lives in `src/lib/registry.ts`. Each entry has a name, category, description, route slug, and short steps.

1. Add the entry to `tools` in `src/lib/registry.ts`.
2. Build the UI under `src/tools/`. Keep file processing in the browser.
3. Register the component in `src/tools/view.tsx`.

The homepage, tool page, metadata, and sitemap pick the new tool up from the registry.

## Credits

made by Mike (@mikenevermiss) — https://x.com/mikenevermiss
