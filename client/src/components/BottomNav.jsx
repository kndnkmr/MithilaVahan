// Mobile bottom navigation bar: app-style, with a highlighted active tab. Hidden on md+ screens.
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import MoreSheet from './MoreSheet';
import IosInstallHint from './IosInstallHint';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';
import Icon from '../ui/Icon';

export default function BottomNav() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const [moreOpen, setMoreOpen] = useState(false);
  const isDriver = user?.role === 'driver';
  const isAdmin = user?.role === 'admin';

  // [path, icon, label, isPrimary]
  const tabs = isAdmin
    ? [['/', 'home', L('Home', 'होम')], ['/admin', 'wrench', 'Admin']]
    : isDriver
    ? [['/', 'home', L('Home', 'होम')], ['/driver', 'list', L('Dashboard', 'डैशबोर्ड')], ['/trips', 'route', L('Trips', 'ट्रिप')]]
    : [['/', 'home', L('Home', 'होम')], ['/vehicles', 'search', L('Vehicles', 'वाहन')], ['/book', 'plus', L('Book', 'बुक'), true], ['/trips', 'receipt', L('Trips', 'ट्रिप')]];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper-50/95 backdrop-blur-md border-t border-ink-900/[0.08] flex justify-around px-2 pb-[env(safe-area-inset-bottom)]">
      {tabs.map(([to, icon, label, primary]) => {
        const active = pathname === to;
        if (primary) {
          return (
            <Link key={to} to={to} className="flex-1 flex flex-col items-center -mt-5 text-[11px] font-semibold text-brand-700">
              <span className="grid place-items-center w-14 h-14 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-[0_10px_20px_-6px_rgba(201,97,27,.8)] ring-4 ring-paper-50">
                <Icon name={icon} className="w-6 h-6" strokeWidth={2.4} />
              </span>
              <span className="mt-0.5">{label}</span>
            </Link>
          );
        }
        return (
          <Link
            key={to}
            to={to}
            className={`flex-1 flex flex-col items-center py-2 text-[11px] font-medium transition ${active ? 'text-brand-700' : 'text-ink-900/60'}`}
          >
            <span className={`grid place-items-center w-11 h-7 rounded-full transition ${active ? 'bg-brand-100' : ''}`}>
              <Icon name={icon} className="w-5 h-5" />
            </span>
            <span className="mt-0.5">{label}</span>
          </Link>
        );
      })}
      <button
        type="button"
        onClick={() => setMoreOpen(true)}
        aria-haspopup="dialog"
        className="flex-1 flex flex-col items-center py-2 text-[11px] font-medium text-ink-900/60 transition"
      >
        <span className="grid place-items-center w-11 h-7 rounded-full"><Icon name="menu" className="w-5 h-5" /></span>
        <span className="mt-0.5">{L('More', 'और')}</span>
      </button>
      <IosInstallHint />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </nav>
  );
}
