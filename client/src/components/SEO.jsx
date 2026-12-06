import { Helmet } from 'react-helmet-async';
import { SITE, SITE_NAME, DEFAULT_TITLE, DEFAULT_DESCRIPTION, DEFAULT_IMAGE, pageFor, jsonLdFor } from '../seo/pages';

// Per-page <title>, description, canonical URL, social-share tags and structured data.
//
// Usually just: <SEO path="/fares" />. Title, description, image and JSON-LD come
// from the registry in src/seo/pages.js, the same data the build uses to write static
// HTML for crawlers (scripts/prerender.mjs). Props override the registry, for pages
// that are not in it (e.g. /enquire?type=wedding).
//
// Props: path, title, description, type, image, jsonLd (array of objects)
export default function SEO({ title, description, path = '/', type, image, jsonLd }) {
  const page = pageFor(path);
  const t = title ?? page?.title;
  const fullTitle = t ? `${t} | ${SITE_NAME}` : DEFAULT_TITLE;
  const desc = description ?? page?.description ?? DEFAULT_DESCRIPTION;
  const url = `${SITE}${path}`;
  const img = image ?? page?.image ?? DEFAULT_IMAGE;
  const ogType = type ?? page?.type ?? 'website';
  const ld = jsonLd ?? jsonLdFor(page);
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      {/* Open Graph: WhatsApp, Facebook, LinkedIn sharing previews */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:image" content={img} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={img} />
      {ld.map((o, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(o).replace(/</g, '\\u003c')}</script>
      ))}
    </Helmet>
  );
}
