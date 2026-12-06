// Shared layout for legal/info pages — consistent header + readable prose.

import SEO from '../../components/SEO';
import PageHero from '../../ui/PageHero';

export default function LegalLayout({ title, subtitle, updated, path, children }) {
  return (
    <div>
      {path && <SEO path={path} />}
      <PageHero align="left" title={title} sub={subtitle}>
        {updated && <p className="text-brand-100/70 text-sm mt-3">Last updated: {updated}</p>}
      </PageHero>
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="prose-mv space-y-5 text-ink-900/75 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

// Small helpers for consistent section styling.
export function H2({ children }) {
  return <h2 className="text-xl font-bold text-gray-900 mt-6 mb-2">{children}</h2>;
}
export function P({ children }) {
  return <p className="text-gray-700">{children}</p>;
}
export function UL({ items }) {
  return (
    <ul className="list-disc pl-5 space-y-1 text-gray-700">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}
