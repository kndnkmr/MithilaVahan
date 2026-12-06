import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { SITE, ALL_PAGES, STATIC_PAGES, pageFor, jsonLdFor, sitemapXml, prerenderedSegments, organizationLd, faqLd } from '../src/seo/pages.js';
import { renderHead } from '../src/seo/renderHead.js';
import { HOME_FAQS } from '../src/data/faqs.js';
import { ARTICLES } from '../src/data/blogData.js';
import { DESTINATIONS } from '../src/data/destinations.js';

const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('every page has a unique path, a title and a description of sensible length', () => {
  const paths = ALL_PAGES.map((p) => p.path);
  assert.strictEqual(new Set(paths).size, paths.length, 'duplicate paths');
  for (const p of ALL_PAGES) {
    assert.ok(p.title && p.title.length <= 90, `title: ${p.path}`);
    assert.ok(p.description && p.description.length >= 40 && p.description.length <= 320, `description: ${p.path} (${p.description?.length})`);
  }
});
test('titles are unique across the site', () => {
  const titles = ALL_PAGES.map((p) => p.title);
  const dupes = titles.filter((t, i) => titles.indexOf(t) !== i);
  assert.deepStrictEqual(dupes, []);
});
test('all blog articles and destinations are registered', () => {
  for (const a of ARTICLES) assert.ok(pageFor(`/blog/${a.slug}`), a.slug);
  for (const d of DESTINATIONS) assert.ok(pageFor(`/destinations/${d.slug}`), d.slug);
});
test('renderHead writes page-specific head and keeps the body untouched', () => {
  const page = pageFor('/fares');
  const html = renderHead(template, page, jsonLdFor(page));
  assert.match(html, /<title>Fares &amp; pricing \| MithilaVahan<\/title>/);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE}/fares" />`));
  assert.ok(html.includes(`<meta property="og:url" content="${SITE}/fares" />`));
  assert.strictEqual((html.match(/<title>/g) || []).length, 1);
  assert.strictEqual((html.match(/rel="canonical"/g) || []).length, 1);
  assert.strictEqual(html.split('</head>')[1], template.split('</head>')[1], 'body changed');
});
test('blog article gets Article + Breadcrumb JSON-LD and its own image', () => {
  const page = pageFor(`/blog/${ARTICLES[0].slug}`);
  const html = renderHead(template, page, jsonLdFor(page));
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.ok(html.includes(`<meta property="og:image" content="${ARTICLES[0].image.replace(/&/g, "&amp;")}"`));
  assert.match(html, /<meta property="og:type" content="article" \/>/);
});
test('JSON-LD is valid JSON and cannot break out of its script tag', () => {
  const evil = { path: '/x', title: 'T', description: 'd'.repeat(50) };
  const html = renderHead(template, evil, [{ a: '</script><script>alert(1)</script>' }]);
  assert.ok(!html.includes('</script><script>alert(1)'));
  for (const p of ALL_PAGES) for (const o of jsonLdFor(p)) JSON.parse(JSON.stringify(o));
  JSON.parse(JSON.stringify(organizationLd()));
});
test('home FAQ markup matches the visible FAQ', () => {
  const ld = faqLd(HOME_FAQS);
  assert.strictEqual(ld.mainEntity.length, HOME_FAQS.length);
  assert.strictEqual(ld.mainEntity[0].acceptedAnswer.text, HOME_FAQS[0][1]);
});
test('sitemap lists every page once and nothing private', () => {
  const xml = sitemapXml();
  assert.strictEqual((xml.match(/<url>/g) || []).length, ALL_PAGES.length);
  for (const bad of ['/admin', '/driver', '/trips', '/login', '/refer', '/t/']) assert.ok(!xml.includes(`${SITE}${bad}`), bad);
  assert.ok(SITE.startsWith('https://www.'), 'the live site redirects the bare domain to www');
});
test('vercel.json serves prerendered pages as files and everything else as the SPA', () => {
  const cfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const source = cfg.rewrites.find((r) => r.destination === '/index.html').source;
  const re = new RegExp('^' + source.replace(/^\/\(/, '/(').replace(/\(\.\*\)$/, '(.*)') + '$');
  for (const seg of prerenderedSegments()) assert.ok(source.includes(seg), `rewrite exclusion is missing "${seg}"`);
  // prerendered pages must NOT match the rewrite; app routes must
  assert.ok(!re.test('/fares'), '/fares must not be rewritten');
  assert.ok(!re.test(`/blog/${ARTICLES[0].slug}`));
  assert.ok(re.test('/vehicles/abc123'), 'dynamic vehicle page must still reach the SPA');
  assert.ok(re.test('/login') && re.test('/d/abc') && re.test('/trips'));
});
