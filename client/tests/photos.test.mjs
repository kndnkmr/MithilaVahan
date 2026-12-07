import test from 'node:test';
import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { PHOTOS } from '../src/data/placePhotos.js';
import { DESTINATIONS } from '../src/data/destinations.js';
import { TOURS } from '../src/data/tours.js';
import { ARTICLES } from '../src/data/blogData.js';

const file = (src) => new URL(`../public${src}`, import.meta.url);

test('every photo file exists (WebP to show, JPG for link previews) and has a full credit', () => {
  for (const [k, p] of Object.entries(PHOTOS)) {
    assert.ok(existsSync(file(p.src)), `${k} webp`);
    assert.ok(existsSync(file(p.src.replace('.webp', '.jpg'))), `${k} jpg`);
    assert.ok(p.alt && p.author && p.license && /^https:\/\/commons\.wikimedia\.org\//.test(p.source), `${k} credit`);
    assert.match(p.license, /^(CC0|Public domain|CC BY(-SA)? [0-9.]+)$/, `${k} licence`);
  }
});

test('every destination, tour and blog article shows a real photo of the place', () => {
  for (const d of DESTINATIONS) assert.ok(PHOTOS[d.slug], `destination ${d.slug}`);
  for (const t of TOURS) assert.ok(PHOTOS[t.photo], `tour ${t.key}`);
  for (const a of ARTICLES) {
    assert.ok(PHOTOS[a.photo], `article ${a.slug}`);
    assert.strictEqual(a.image, `https://www.mithilavahan.in/places/${a.photo}.jpg`, `article ${a.slug} preview image`);
  }
});
