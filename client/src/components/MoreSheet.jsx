// "More" menu for phones: everything that is not in the bottom bar (all pages, share, install, help, language, account).
import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePwa } from '../context/PwaContext';
import { useLang, setLang } from '../services/i18n';
import { shareApp, WHATSAPP_NUMBER } from '../services/share';
import { trackEvent } from './Analytics';
import Icon from '../ui/Icon';

export default function MoreSheet({ open, onClose }) {
  const { user, logout } = useAuth();
  const { canInstall, isInstalled, promptInstall } = usePwa();
  const lang = useLang();
  const navigate = useNavigate();
  const L = (en, hi) => (lang === 'hi' ? hi : en);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;

  const pages = [
    ['/services', 'compass', L('Services', 'सेवाएँ')],
    ['/routes', 'route', L('Routes', 'रूट')],
    ['/fleet', 'sparkles', L('Our fleet', 'हमारी गाड़ियाँ')],
    ['/fares', 'rupee', L('Fares', 'किराया')],
    ['/destinations', 'map', L('Places to explore', 'घूमने की जगहें')],
    ['/tours', 'compass', L('Tours', 'टूर')],
    ['/blog', 'list', L('Travel blog', 'ट्रैवल ब्लॉग')],
    ['/how-it-works', 'search', L('How it works', 'कैसे काम करता है')],
    ['/drive', 'users', L('Drive with us', 'ड्राइवर बनें')],
    ['/about', 'home', L('About us', 'हमारे बारे में')],
    ['/contact', 'phone', L('Contact', 'संपर्क')],
  ];
  const go = (fn) => () => { onClose(); fn(); };
  const install = () => { trackEvent('install_click', { native: canInstall, from: 'more' }); if (canInstall) promptInstall(); else navigate('/install'); };

  const Row = ({ icon, children, onClick, to }) => {
    const cls = 'flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-medium text-ink-900/80 hover:bg-brand-50 active:bg-brand-50 transition w-full text-left';
    const inner = (<><span className="grid place-items-center w-9 h-9 rounded-lg bg-brand-50 text-brand-600 shrink-0"><Icon name={icon} className="w-5 h-5" /></span><span className="flex-1">{children}</span></>);
    return to
      ? <Link to={to} onClick={onClose} className={cls}>{inner}</Link>
      : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
  };

  return (
    <div className="md:hidden fixed inset-0 z-[55]" role="dialog" aria-modal="true" aria-label={L('More', 'और')}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-paper-50 shadow-2xl pb-[env(safe-area-inset-bottom)]">
        <div className="sticky top-0 bg-paper-50 pt-2.5 pb-1 px-4 flex items-center justify-between">
          <span className="mx-auto absolute left-1/2 -translate-x-1/2 top-2 w-10 h-1.5 rounded-full bg-ink-900/15" aria-hidden="true" />
          <span className="font-display text-lg font-bold mt-3">{L('More', 'और')}</span>
          <button type="button" onClick={onClose} aria-label={L('Close', 'बंद करें')} className="mt-3 grid place-items-center w-9 h-9 rounded-full hover:bg-ink-900/5"><Icon name="x" className="w-5 h-5" /></button>
        </div>
        {/* Quick actions */}
        <div className={`px-4 pt-1 pb-3 grid gap-2 ${isInstalled || !WHATSAPP_NUMBER ? 'grid-cols-2' : 'grid-cols-3'}`}>
          <button type="button" onClick={go(() => shareApp(user, 'more'))}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-brand-500 text-white px-2 py-3 text-xs font-semibold shadow-soft active:scale-[0.97] transition">
            <Icon name="share" className="w-6 h-6" />{L('Share', 'शेयर')}
          </button>
          {!isInstalled && (
            <button type="button" onClick={go(install)}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-white border border-ink-900/10 text-ink-900/80 px-2 py-3 text-xs font-semibold active:scale-[0.97] transition">
              <Icon name="download" className="w-6 h-6 text-brand-600" />{L('Install app', 'ऐप इंस्टॉल')}
            </button>
          )}
          {WHATSAPP_NUMBER && (
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" onClick={() => { trackEvent('whatsapp_click', { from: 'more' }); onClose(); }}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-white border border-ink-900/10 text-ink-900/80 px-2 py-3 text-xs font-semibold active:scale-[0.97] transition">
              <Icon name="phone" className="w-6 h-6 text-leaf-600" />{L('WhatsApp help', 'WhatsApp मदद')}
            </a>
          )}
        </div>
        {/* Pages */}
        <div className="px-3 pb-2 grid grid-cols-2 gap-1">
          {pages.map(([to, icon, label]) => (
            <Link key={to} to={to} onClick={onClose}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[14px] font-medium text-ink-900/80 hover:bg-brand-50 active:bg-brand-50 transition">
              <span className="grid place-items-center w-8 h-8 rounded-lg bg-brand-50 text-brand-600 shrink-0"><Icon name={icon} className="w-[18px] h-[18px]" /></span>
              <span className="leading-tight">{label}</span>
            </Link>
          ))}
        </div>
        <div className="mx-4 my-1 border-t border-ink-900/10" />
        <div className="px-2 pb-3">
          {user && <Row to="/support" icon="alert">{L('Support & complaints', 'सहायता और शिकायत')}</Row>}
          {user && <Row to="/refer" icon="gift">{L('Invite friends', 'दोस्तों को बुलाएँ')}</Row>}
          <Row icon="globe" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}>{lang === 'en' ? 'हिंदी में देखें' : 'View in English'}</Row>
          {user ? (
            <>
              <Row to="/account" icon="lock">{L('Account settings', 'अकाउंट सेटिंग')}</Row>
              <Row icon="arrow" onClick={go(() => { logout(); navigate('/'); })}>{L('Log out', 'लॉग आउट')}</Row>
            </>
          ) : (
            <>
              <Row to="/login" icon="lock">{L('Log in', 'लॉगिन')}</Row>
              <Row to="/register" icon="users">{L('Create an account', 'अकाउंट बनाएँ')}</Row>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
