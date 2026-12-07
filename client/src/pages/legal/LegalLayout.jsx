// Shared layout for legal/info pages — consistent header + readable prose.
// Pages pass English and Hindi text; useLegalT() picks one. The Hindi text is a translation for convenience.
import SEO from '../../components/SEO';
import PageHero from '../../ui/PageHero';
import { useLang } from '../../services/i18n';
export function useLegalT() {
  const lang = useLang();
  return (en, hi) => (lang === 'hi' ? hi : en);
}
export default function LegalLayout({ title, subtitle, updated, path, children }) {
  const lang = useLang();
  return (
    <div>
      {path && <SEO path={path} />}
      <PageHero align="left" title={title} sub={subtitle}>
        {updated && <p className="text-brand-100/70 text-sm mt-3">{lang === 'hi' ? 'आख़िरी बदलाव' : 'Last updated'}: {updated}</p>}
      </PageHero>
      <div className="max-w-3xl mx-auto px-4 py-10">
        {lang === 'hi' && (
          <p className="text-sm bg-paper-200/70 border border-ink-900/10 rounded-xl px-4 py-3 mb-6 text-ink-900/75">
            यह हिंदी अनुवाद आपकी सुविधा के लिए है। किसी अंतर की स्थिति में अंग्रेज़ी संस्करण मान्य होगा।
          </p>
        )}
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
