// After `vite build`: write one static HTML file per public page (dist/<path>/index.html)
// with the correct <head> (title, description, canonical, social tags, JSON-LD), and
// generate dist/sitemap.xml from the same registry. Page data lives in src/seo/pages.js.
//
// Why: the app is a client-rendered SPA, so every URL used to ship the same generic
// <head>. WhatsApp and Facebook do not run JavaScript, so shared links (blog articles,
// routes, fares) all showed the home-page preview. Google also indexes faster with
// correct tags in the raw HTML.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ALL_PAGES, jsonLdFor, organizationLd, sitemapXml } from '../src/seo/pages.js';
import { renderHead } from '../src/seo/renderHead.js';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const template = await readFile(join(DIST, 'index.html'), 'utf8');

// Site-wide structured data goes into the base page (served for every SPA route).
const base = template.replace('</head>', `    <script type="application/ld+json">${JSON.stringify(organizationLd())}</script>\n  </head>`);
await writeFile(join(DIST, 'index.html'), base);

let n = 0;
for (const page of ALL_PAGES.filter((p) => p.prerender)) {
  const out = join(DIST, page.path, 'index.html');
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, renderHead(base, page, jsonLdFor(page)));
  n += 1;
}
await writeFile(join(DIST, 'sitemap.xml'), sitemapXml());
console.log(`[prerender] wrote ${n} pages and sitemap.xml (${ALL_PAGES.length} URLs)`);
