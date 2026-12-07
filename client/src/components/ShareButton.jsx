// A share button for any page. variant: 'chip' (default), 'icon', or 'light' (for dark backgrounds).
//   <ShareButton title="..." text="..." path="/blog/x" from="blog" />   (omit path to share the current page)
//   <ShareButton app from="footer" />                                    (shares the app, with the user's referral code)
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';
import { shareLink, shareApp, SITE_URL } from '../services/share';
import Icon from '../ui/Icon';

export default function ShareButton({ title, text, path, from = 'page', app = false, variant = 'chip', label, className = '' }) {
  const { user } = useAuth();
  const lang = useLang();
  const text0 = label || (lang === 'hi' ? 'साझा करें' : 'Share');
  const go = () => {
    if (app) return shareApp(user, from);
    const url = `${SITE_URL}${path || window.location.pathname}?utm_source=share&utm_medium=${encodeURIComponent(from)}`;
    return shareLink({ title: title || 'MithilaVahan', text: text || title || 'MithilaVahan', url, from });
  };
  if (variant === 'icon') {
    return (
      <button type="button" onClick={go} aria-label={text0} title={text0}
        className={`grid place-items-center w-9 h-9 rounded-full text-ink-900/60 hover:bg-brand-50 hover:text-brand-700 transition ${className}`}>
        <Icon name="share" className="w-[18px] h-[18px]" />
      </button>
    );
  }
  const cls = variant === 'light'
    ? 'border border-white/25 text-white/90 hover:bg-white/10'
    : 'border border-ink-900/15 bg-white text-ink-900/75 hover:border-brand-400 hover:text-brand-700';
  return (
    <button type="button" onClick={go}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${cls} ${className}`}>
      <Icon name="share" className="w-4 h-4" /> {text0}
    </button>
  );
}
