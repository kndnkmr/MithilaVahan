import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AccountMenu from './AccountMenu';
import Logo from './Logo';
import ShareButton from './ShareButton';
import { useT, useLang, setLang } from '../services/i18n';

const linkCls = ({ isActive }) =>
  `px-3 py-2 rounded-lg text-sm font-medium transition ${isActive ? 'text-brand-700 bg-brand-50' : 'text-ink-900/70 hover:text-brand-700 hover:bg-brand-50/70'}`;

export default function Navbar() {
  const { user } = useAuth();
  const t = useT();
  const lang = useLang();
  const isRiderOrGuest = !user || user.role === 'rider';

  return (
    <header className="bg-paper-50/85 backdrop-blur-md border-b border-ink-900/[0.07] sticky top-0 z-40">
      <nav className="max-w-6xl mx-auto px-2.5 min-[375px]:px-3 sm:px-4 h-16 flex items-center justify-between gap-2 min-[375px]:gap-3">
        <Link to="/" className="shrink-0" aria-label="MithilaVahan home">
          <Logo size={30} textClass="text-[16px] min-[375px]:text-[19px] sm:text-[22px]" />
        </Link>

        {/* Main links: tablet and desktop. Mobile uses the bottom bar. */}
        <div className="hidden md:flex items-center gap-0.5 min-w-0">
          <NavLink to="/services" className={linkCls}>{t('services')}</NavLink>
          <NavLink to="/routes" className={linkCls}>{t('routes')}</NavLink>
          <NavLink to="/vehicles" className={linkCls}>{t('vehicles')}</NavLink>
          <NavLink to="/destinations" className={(st) => `${linkCls(st)} hidden lg:inline-block`}>{t('explore')}</NavLink>
          <NavLink to="/blog" className={(st) => `${linkCls(st)} hidden lg:inline-block`}>{t('blog')}</NavLink>
          {(!user || user.role === 'driver') && (
            <NavLink to={user ? '/driver' : '/drive'} className={linkCls}>
              {user ? 'Dashboard' : (lang === 'hi' ? 'ड्राइव करें' : 'Drive with us')}
            </NavLink>
          )}
          {user?.role === 'rider' && <NavLink to="/trips" className={linkCls}>{t('myTrips')}</NavLink>}
          {user?.role === 'driver' && <NavLink to="/trips" className={linkCls}>{t('myTrips')}</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin" className={linkCls}>Admin</NavLink>}
        </div>

        <div className="flex items-center gap-1 min-[375px]:gap-2 text-sm min-w-0">
          <span className="hidden md:inline-flex"><ShareButton app variant="icon" from="header" /></span>
          {/* Language switch: one small button on phones, segmented pill from sm up */}
          <button
            onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
            className="sm:hidden shrink-0 rounded-full bg-ink-900/[0.06] px-3 py-2 text-xs font-semibold text-ink-900/70"
            aria-label="Switch language"
          >
            {lang === 'en' ? 'हिं' : 'EN'}
          </button>
          <div className="hidden sm:flex rounded-full bg-ink-900/[0.06] p-0.5 text-xs font-semibold shrink-0" role="group" aria-label="Language">
            {[['en', 'EN'], ['hi', 'हिं']].map(([code, label]) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                className={`px-3 py-1.5 rounded-full transition ${lang === code ? 'bg-white text-brand-700 shadow-sm' : 'text-ink-900/55 hover:text-ink-900'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Book: desktop/tablet only. On mobile the bottom bar has Book, and a third button here would push Login/Register off screen. */}
          {isRiderOrGuest && (
            <Link to="/book" className="hidden md:inline-flex btn-primary !py-2 !px-4 text-sm whitespace-nowrap">{t('book')}</Link>
          )}

          {!user && (
            <>
              <Link to="/login" className="px-1.5 min-[375px]:px-2 sm:px-3 py-2 rounded-lg font-semibold text-ink-900/80 hover:text-brand-700 shrink-0 whitespace-nowrap transition">
                {t('login')}
              </Link>
              <Link to="/register" className="md:hidden btn-primary !py-2 !px-2.5 min-[375px]:!px-3 text-sm shrink-0 whitespace-nowrap">
                {t('register')}
              </Link>
            </>
          )}
          {user && <AccountMenu />}
        </div>
      </nav>
    </header>
  );
}
