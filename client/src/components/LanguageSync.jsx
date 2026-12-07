// Keeps the language in step with the account, so it follows the person to any phone:
//  - after login, a language saved on the account wins;
//  - when a logged-in person switches language, it is saved on the account.
import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { useLang, setLang, hasChosenLang } from '../services/i18n';

export default function LanguageSync() {
  const { user, updateUser } = useAuth();
  const lang = useLang();
  const appliedFor = useRef(null); // the account whose saved language has been applied
  const lastLang = useRef(lang); // to save only real switches, not the first render or our own apply

  useEffect(() => {
    if (!user?.id) { appliedFor.current = null; lastLang.current = lang; return; }

    // First time we see this account: take its saved language, or save the one in use if it has none.
    if (appliedFor.current !== user.id) {
      appliedFor.current = user.id;
      if (user.lang && user.lang !== lang) {
        lastLang.current = user.lang;
        setLang(user.lang);
      } else {
        lastLang.current = lang;
        if (!user.lang && hasChosenLang()) authAPI.setLanguage(lang).then(() => updateUser({ lang })).catch(() => {});
      }
      return;
    }

    // A switch made while logged in.
    if (lang !== lastLang.current) {
      lastLang.current = lang;
      if (user.lang !== lang) authAPI.setLanguage(lang).then(() => updateUser({ lang })).catch(() => {});
    }
  }, [user?.id, user?.lang, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
