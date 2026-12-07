// Single source of truth for page SEO: titles, descriptions, sitemap entries and
// structured data (JSON-LD). Used by:
//   - components/SEO.jsx        (runtime tags, via <SEO path="/fares" />)
//   - scripts/prerender.mjs     (static HTML per page + sitemap.xml at build time)
//   - tests/seo.test.mjs
// Pure data and functions only (no React, no browser APIs) so Node can import it.
//
// To add a page: add one entry to STATIC_PAGES. Blog articles and destinations are
// picked up automatically from src/data. Pages whose route has dynamic children in
// the app (e.g. /vehicles/:id) must keep prerender: false.
import { ARTICLES } from '../data/blogData.js';
import { DESTINATIONS } from '../data/destinations.js';
import { HOME_FAQS } from '../data/faqs.js';

export const SITE = 'https://www.mithilavahan.in';
export const SITE_NAME = 'MithilaVahan';
export const DEFAULT_IMAGE = `${SITE}/og-image.png`;
export const DEFAULT_TITLE = 'MithilaVahan — Rent vehicles & book rides in Mithilanchal';
export const DEFAULT_DESCRIPTION =
  'Book cars, autos, tempos, buses and trucks with a driver in Darbhanga and Muzaffarpur. Local vehicle owners rent out; locals ride.';

// path, title (site name is appended), description, sitemap priority,
// prerender: write a static HTML file with these tags.
export const STATIC_PAGES = [
  { path: '/', title: 'Car, Auto & Truck Rental with Driver in Darbhanga', priority: 1.0, prerender: false,
    description: 'Book cars, autos, tempos, buses and trucks with a driver across Darbhanga & Muzaffarpur. Local owners rent out, locals ride — transparent fares, no commission.' },
  { path: '/destinations', title: 'Places to Explore from Darbhanga & Muzaffarpur', priority: 0.9, prerender: true,
    description: 'Book outstation taxis from Darbhanga & Muzaffarpur to Patna, Bodh Gaya, Kathmandu, Janakpur and more — with a driver, one-way or round-trip.' },
  { path: '/routes', title: 'Popular Taxi Routes & Airport Transfers from Darbhanga', priority: 0.9, prerender: true,
    description: 'One-way and round-trip taxi fares from Darbhanga to Patna, Bodh Gaya, Kathmandu, Janakpur and more, plus Darbhanga Airport (DBR) transfers to/from Muzaffarpur, Madhubani, Sitamarhi and nearby towns.' },
  { path: '/services', title: 'Our Services — Rides, Rentals, Airport, Weddings & Tours', priority: 0.8, prerender: true,
    description: 'Local rides, outstation trips, airport transfers, full-day hire, tempo traveller, luxury cars, wedding & corporate bookings, and tour packages across Mithilanchal.' },
  { path: '/drive', title: 'Drive with MithilaVahan', priority: 0.7, prerender: true,
    description: 'Own a vehicle in Darbhanga or Muzaffarpur? List it on MithilaVahan, accept local, airport and outstation trips and keep 100% of your fare.' },
  { path: '/how-it-works', title: 'How MithilaVahan works', priority: 0.7, prerender: true,
    description: 'Book a ride in four steps, or list your vehicle and start earning. How MithilaVahan works for riders and drivers.' },
  { path: '/fleet', title: 'Our Fleet — Cars, SUVs, Tempo Traveller, Bus & Trucks', priority: 0.7, prerender: true,
    description: 'Choose the right vehicle for your trip in Darbhanga & Muzaffarpur — cars, SUVs, autos, tempo travellers, buses and goods trucks, each with seats, luggage and best-for guidance.' },
  { path: '/tours', title: 'Tour Packages from Darbhanga: Sita Trail, Bodh Gaya, Janakpur, Kathmandu', priority: 0.8, prerender: true,
    description: 'Pilgrimage and heritage tours from Darbhanga by car with a local driver: Sitamarhi, Madhubani, Vaishali, Janakpur, Bodh Gaya, Deoghar and Kathmandu. See the price range and plan your tour.' },
  { path: '/fares', title: 'Fares & pricing', priority: 0.7, prerender: true,
    description: 'Simple, transparent, no commission — here’s exactly how MithilaVahan fares are worked out, with indicative per-km rates by vehicle.' },
  { path: '/vehicles', title: 'Browse Vehicles for Rent in Darbhanga & Muzaffarpur', priority: 0.7, prerender: false,
    description: 'See cars, autos, tempos, buses and trucks available with a driver in Mithilanchal — photos, capacity and rates. Book the one you want.' },
  { path: '/contact', title: 'Contact MithilaVahan — Support for Rides & Bookings', priority: 0.6, prerender: true,
    description: 'Reach MithilaVahan for bookings, support and enquiries across Darbhanga, Muzaffarpur and Mithilanchal. Email, WhatsApp, and in-app support.' },
  { path: '/blog', title: 'Travel Guide & Blog', priority: 0.7, prerender: true,
    description: 'Travel guides and tips for Darbhanga, Muzaffarpur and Mithilanchal — outstation routes, places to visit, and booking advice.' },
  { path: '/about', title: 'About Us — Local Rides & Vehicle Rental for Mithilanchal', priority: 0.5, prerender: true,
    description: 'MithilaVahan is a local ride and vehicle-rental platform for Darbhanga, Muzaffarpur and Mithilanchal — connecting riders with local vehicle owners and drivers.' },
  { path: '/install', title: 'Install the MithilaVahan app', priority: 0.5, prerender: true,
    description: 'Add MithilaVahan to your phone’s home screen in a few taps. No app store needed. Book rides and rentals in Darbhanga and Muzaffarpur.' },
  { path: '/terms', title: 'Terms & Conditions', priority: 0.3, prerender: true,
    description: 'The rules for using MithilaVahan, a local transport marketplace for Darbhanga, Muzaffarpur and Mithilanchal.' },
  { path: '/privacy', title: 'Privacy Policy', priority: 0.3, prerender: true,
    description: 'How MithilaVahan collects, uses and protects your information.' },
  { path: '/cancellation-refund', title: 'Cancellation & Refund Policy', priority: 0.3, prerender: true,
    description: 'How cancellations and refunds work on MithilaVahan. We take no commission and never hold your fare.' },
  // In the sitemap, but the page itself is not prerendered (it is a form).
  { path: '/register', title: 'Create your MithilaVahan account', priority: 0.7, prerender: false,
    description: 'Sign up as a rider or as a driver / vehicle owner on MithilaVahan.' },
];

const articlePages = () => ARTICLES.map((a) => ({
  path: `/blog/${a.slug}`, title: a.title, description: a.description, image: a.image,
  type: 'article', priority: 0.6, prerender: true, lastmod: a.date, article: a,
}));

const destinationPages = () => DESTINATIONS.map((d) => ({
  path: `/destinations/${d.slug}`,
  title: `Darbhanga to ${d.name} Taxi & Cab`,
  description: `Book a Darbhanga to ${d.name} taxi with a driver — approx ${d.km} km, ${d.time}. One-way or round-trip. Live tracking, no commission.`,
  priority: 0.6, prerender: true, destination: d,
}));

export const ALL_PAGES = [...STATIC_PAGES, ...articlePages(), ...destinationPages()];
const BY_PATH = new Map(ALL_PAGES.map((p) => [p.path, p]));
export const pageFor = (path) => BY_PATH.get(path) || null;

// ---- Structured data (JSON-LD). Only facts that are true and visible on the site. ----
const ORG_ID = `${SITE}/#organization`;
export const organizationLd = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: SITE,
      logo: `${SITE}/icon-512.png`, email: 'support@mithilavahan.in',
      areaServed: [{ '@type': 'City', name: 'Darbhanga' }, { '@type': 'City', name: 'Muzaffarpur' }],
    },
    { '@type': 'WebSite', '@id': `${SITE}/#website`, url: SITE, name: SITE_NAME, publisher: { '@id': ORG_ID }, inLanguage: ['en-IN', 'hi-IN'] },
  ],
});

export const faqLd = (faqs) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

const breadcrumb = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })),
});

// Array of JSON-LD objects for one page.
export function jsonLdFor(page) {
  if (!page) return [];
  if (page.path === '/') return [faqLd(HOME_FAQS)];
  if (page.article) {
    const a = page.article;
    return [
      {
        '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description,
        image: a.image, datePublished: a.date, dateModified: a.date,
        mainEntityOfPage: `${SITE}${page.path}`,
        author: { '@type': 'Organization', name: SITE_NAME, url: SITE },
        publisher: { '@id': ORG_ID, '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png` } },
      },
      breadcrumb([['Home', '/'], ['Blog', '/blog'], [a.title, page.path]]),
    ];
  }
  if (page.destination) {
    return [breadcrumb([['Home', '/'], ['Places to explore', '/destinations'], [`Darbhanga to ${page.destination.name}`, page.path]])];
  }
  return [];
}

// sitemap.xml text for every indexable page.
export function sitemapXml(pages = ALL_PAGES) {
  const body = pages.map((p) =>
    `  <url><loc>${SITE}${p.path === '/' ? '/' : p.path}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}<priority>${Number(p.priority).toFixed(1)}</priority></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

// Top-level path segments that are prerendered (used to build the Vercel rewrite exclusion).
export const prerenderedSegments = () =>
  [...new Set(ALL_PAGES.filter((p) => p.prerender).map((p) => p.path.split('/')[1]))];
