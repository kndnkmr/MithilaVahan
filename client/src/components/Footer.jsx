import { Link } from 'react-router-dom';
import Logo from './Logo';
import ShareButton from './ShareButton';

const COLS = [
  {
    title: 'Book',
    links: [
      ['How it works', '/how-it-works'],
      ['Our services', '/services'],
      ['Popular routes', '/routes'],
      ['Book a ride', '/book'],
      ['Browse vehicles', '/vehicles'],
      ['Our fleet', '/fleet'],
      ['Fares & pricing', '/fares'],
      ['Places to explore', '/destinations'],
      ['Tours', '/tours'],
      ['Travel blog', '/blog'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['About us', '/about'],
      ['Contact us', '/contact'],
      ['Become a driver', '/drive'],
      ['Invite friends', '/refer'],
      ['Support & Grievance', '/support'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['Terms & Conditions', '/terms'],
      ['Privacy Policy', '/privacy'],
      ['Cancellation & Refund', '/cancellation-refund'],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-auto bg-ink-900 text-brand-100/70">
      <div className="border-strip" aria-hidden="true" />
      <div className="relative overflow-hidden pb-24 md:pb-8 pt-12">
      <div className="absolute inset-0 pattern-gold opacity-[0.04]" aria-hidden="true" />
      <div className="relative max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Logo size={36} tone="light" textClass="text-[24px]" />
            <p className="text-sm text-brand-100/60 mt-3 leading-relaxed">
              Local rides & vehicle rentals for Mithilanchal. Darbhanga · Muzaffarpur.
            </p>
            <a href="mailto:support@mithilavahan.in" className="text-sm text-brand-100/60 hover:text-white mt-1 inline-block py-2">
              support@mithilavahan.in
            </a>
            <div className="flex flex-wrap gap-2 mt-3">
              <ShareButton app variant="light" from="footer" />
              <Link to="/install" className="inline-flex items-center rounded-full border border-white/25 text-white/90 hover:bg-white/10 px-3.5 py-2 text-sm font-semibold transition">Install app</Link>
            </div>
          </div>

          {COLS.map((col) => (
            <div key={col.title}>
              <div className="text-white font-semibold mb-3 text-sm">{col.title}</div>
              <ul className="space-y-2 text-sm">
                {col.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="inline-block py-1.5 text-brand-100/60 hover:text-white">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 text-xs text-brand-100/45 flex flex-col sm:flex-row justify-between gap-2">
          <div>© {new Date().getFullYear()} MithilaVahan. All rights reserved.</div>
          <div>Made in Mithilanchal, for Mithilanchal</div>
        </div>
      </div>
      </div>
    </footer>
  );
}
