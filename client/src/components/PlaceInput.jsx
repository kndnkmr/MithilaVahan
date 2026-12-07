// Text box with place suggestions as you type (pickup, drop, destination).
// Picking a suggestion fills the text and, when we know it, the map point (so distance and nearby drivers work).
// Typing freely still works: the suggestions are only a shortcut.
//   <PlaceInput value={v} onChange={setV} onPick={(s) => setCoords(s.lat ? [s.lng, s.lat] : null)} city="Darbhanga" />
import { useEffect, useId, useRef, useState } from 'react';
import { placesAPI } from '../services/api';
import { useLang } from '../services/i18n';
import Icon from '../ui/Icon';

export default function PlaceInput({ value, onChange, onPick, city, kind, placeholder, required, className = 'input', ariaLabel }) {
  const lang = useLang();
  const listId = useId();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const typed = useRef(false); // only look up after the person types (not when a draft or link fills the box)
  const blurTimer = useRef(null);
  const picked = useRef(false); // the text came from a suggestion (editing it drops that suggestion's map point)

  useEffect(() => {
    const q = String(value || '').trim();
    if (!typed.current || q.length < 2) { setItems([]); setLoading(false); return undefined; }
    const ctrl = new AbortController();
    setLoading(true);
    // Our own list answers at once; the map search (slower) follows and adds to it.
    let full = false; // once the full answer is in, a late local-only answer must not replace it
    const show = (list) => { if (list.length) { setItems(list); setActive(-1); setOpen(true); } };
    const t = setTimeout(() => {
      placesAPI.suggest(q, { city, kind, local: true, signal: ctrl.signal }).then((r) => { if (!full) show(r.data.places || []); }).catch(() => {});
      placesAPI.suggest(q, { city, kind, signal: ctrl.signal })
        .then((r) => { full = true; const list = r.data.places || []; show(list); if (!list.length) setItems([]); })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 200);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [value, city, kind]);

  const pick = (s) => {
    typed.current = false;
    picked.current = true;
    onChange(s.label);
    onPick?.(s);
    setOpen(false);
    setItems([]);
  };
  const onKey = (e) => {
    if (!open || !items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (i + 1) % items.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i <= 0 ? items.length - 1 : i - 1)); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(items[active]); }
    else if (e.key === 'Escape') setOpen(false);
  };

  const show = open && items.length > 0;
  return (
    <div className="relative">
      <input
        value={value}
        onChange={(e) => { typed.current = true; onChange(e.target.value); if (picked.current) { picked.current = false; onPick?.(null); } }}
        onKeyDown={onKey}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => { blurTimer.current = setTimeout(() => setOpen(false), 150); }}
        placeholder={placeholder}
        required={required}
        className={className}
        autoComplete="off"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
      />
      {loading && <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-brand-300 border-t-transparent animate-spin" aria-hidden="true" />}
      {show && (
        <ul id={listId} role="listbox" className="absolute z-30 left-0 right-0 mt-1 bg-white border border-ink-900/10 rounded-xl shadow-lift max-h-72 overflow-y-auto py-1">
          {items.map((s, i) => (
            <li
              key={`${s.label}-${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); clearTimeout(blurTimer.current); pick(s); }}
              className={`flex items-start gap-2.5 px-3 py-2.5 cursor-pointer text-sm ${i === active ? 'bg-brand-50' : 'hover:bg-paper-100'}`}
            >
              <Icon name={s.source === 'local' ? 'pin' : 'map'} className="w-4 h-4 mt-0.5 shrink-0 text-brand-600" />
              <span className="min-w-0">
                <span className="block font-medium text-ink-900 truncate">{s.name}</span>
                {s.area && <span className="block text-xs text-ink-900/60 truncate">{s.area}</span>}
              </span>
            </li>
          ))}
          <li className="px-3 py-1.5 text-[11px] text-ink-900/60 border-t border-ink-900/5">
            {lang === 'hi' ? 'सूची में नहीं? पूरा पता लिख दें।' : 'Not listed? Just type the full address.'}
          </li>
        </ul>
      )}
    </div>
  );
}
