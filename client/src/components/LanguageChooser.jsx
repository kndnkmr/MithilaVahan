// First visit: ask which language to use (it then stays for every page, and on the account once logged in).
// Shown as a card at the top of the page, never as a pop-up, so nothing is blocked.
import { useState } from 'react';
import { hasChosenLang, setLang } from '../services/i18n';
import { useAuth } from '../context/AuthContext';

export default function LanguageChooser() {
  const { user } = useAuth();
  const [show, setShow] = useState(() => !hasChosenLang());
  if (!show || user?.lang) return null;
  const hiFirst = typeof navigator !== 'undefined' && /^hi\b/i.test(navigator.language || '');
  const choose = (l) => { setLang(l); setShow(false); };
  const btn = 'flex-1 rounded-xl py-3 font-semibold text-base border transition';
  return (
    <section aria-label="Choose language / भाषा चुनें" className="bg-paper-100 border-b border-ink-900/10">
      <div className="max-w-3xl mx-auto px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="text-sm text-ink-900/80 flex-1">
          <span className="font-semibold">Choose your language</span> · <span className="font-semibold">अपनी भाषा चुनें</span>
          <span className="block text-xs text-ink-900/60">You can change it any time from the menu. / इसे कभी भी मेनू से बदल सकते हैं।</span>
        </div>
        <div className="flex gap-2 sm:w-72">
          <button type="button" onClick={() => choose('hi')} className={`${btn} ${hiFirst ? 'bg-brand-600 text-white border-brand-600' : 'bg-white border-ink-900/15 text-ink-900'}`}>हिंदी</button>
          <button type="button" onClick={() => choose('en')} className={`${btn} ${hiFirst ? 'bg-white border-ink-900/15 text-ink-900' : 'bg-brand-600 text-white border-brand-600'}`}>English</button>
        </div>
      </div>
    </section>
  );
}
