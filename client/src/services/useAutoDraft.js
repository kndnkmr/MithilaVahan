// useAutoDraft — keep a form's progress on the device as the user types.
// Saves `data` under `name` ~0.8s after the last change, only when `enabled` and
// `isEmpty(data)` is false (so an untouched form never leaves a draft). Also saves
// immediately when the page is hidden (switching to WhatsApp / a UPI app, locking
// the phone) so nothing typed in the last second is lost.

import { useEffect, useRef } from 'react';
import { saveDraft } from './drafts';

export default function useAutoDraft(name, data, { userId, enabled = true, isEmpty = () => false, delay = 800 } = {}) {
  const latest = useRef({ name, data, userId, enabled, isEmpty });
  latest.current = { name, data, userId, enabled, isEmpty };
  const serialized = JSON.stringify(data);

  useEffect(() => {
    if (!enabled || !name || isEmpty(data)) return undefined;
    const t = setTimeout(() => saveDraft(name, data, userId), delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized, name, userId, enabled]);

  useEffect(() => {
    const flush = () => {
      const c = latest.current;
      if (c.enabled && c.name && !c.isEmpty(c.data)) saveDraft(c.name, c.data, c.userId);
    };
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    };
  }, []);
}
