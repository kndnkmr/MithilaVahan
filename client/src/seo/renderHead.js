// Pure string helpers that turn the built index.html into a per-page HTML file
// with the right <title>, description, canonical, Open Graph / Twitter tags and
// JSON-LD. The <body> is left byte-for-byte unchanged, so the app runs exactly as
// before; only the <head> differs.
import { SITE, SITE_NAME, DEFAULT_IMAGE, DEFAULT_TITLE, DEFAULT_DESCRIPTION } from './pages.js';

const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const fullTitle = (page) => (page.path === '/' && !page.title ? DEFAULT_TITLE : `${page.title} | ${SITE_NAME}`);

// Replace the content of <meta name|property="key" content="..."> (adds it if missing).
function setMeta(html, attr, key, value) {
  const re = new RegExp(`<meta\\s+${attr}="${key}"[^>]*?>`, 'i');
  const tag = `<meta ${attr}="${key}" content="${escAttr(value)}" />`;
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
}

export function renderHead(template, page, jsonLd = []) {
  const title = fullTitle(page);
  const desc = page.description || DEFAULT_DESCRIPTION;
  const url = `${SITE}${page.path}`;
  const img = page.image || DEFAULT_IMAGE;
  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escText(title)}</title>`);
  html = setMeta(html, 'name', 'description', desc);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', desc);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:type', page.type || 'website');
  html = setMeta(html, 'property', 'og:image', img);
  html = setMeta(html, 'name', 'twitter:title', title);
  html = setMeta(html, 'name', 'twitter:description', desc);
  html = setMeta(html, 'name', 'twitter:image', img);
  html = html.replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '');
  const ld = jsonLd.map((o) => `    <script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  return html.replace('</head>', `    <link rel="canonical" href="${escAttr(url)}" />\n${ld ? ld + '\n' : ''}  </head>`);
}
