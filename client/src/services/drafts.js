// ============================================
// Drafts — "pick up where you left off"
// ============================================
// Form progress is kept on THIS device only (localStorage) and never sent to the
// server. Entries are per account, so a shared family phone keeps people's work
// apart, and every draft has a maximum age. Mirrors the ProMedicoz approach.
//
//   key:   mv_draft:<userId or "guest">:<name>
//   value: { savedAt: <ms>, data: {...} }
//
// Never put passwords or payment details in a draft. An explicit logout deletes
// that account's drafts (see AuthContext); an EXPIRED login does not, so the
// work is still there after logging back in.

const PREFIX = 'mv_draft:';
export const HOUR = 60 * 60 * 1000;
export const DRAFT_TTL = { book: 12 * HOUR };

const store = () => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};
const owner = (userId) => String(userId || 'guest');
export const draftKey = (name, userId) => `${PREFIX}${owner(userId)}:${name}`;

export function saveDraft(name, data, userId) {
  const s = store();
  if (!s) return;
  try { s.setItem(draftKey(name, userId), JSON.stringify({ savedAt: Date.now(), data })); } catch { /* storage full — not worth breaking the form */ }
}

// Returns { data, savedAt } or null (missing, broken or too old; stale ones are removed).
export function loadDraft(name, userId, maxAgeMs) {
  const s = store();
  if (!s) return null;
  const key = draftKey(name, userId);
  try {
    const raw = s.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.savedAt !== 'number' || !parsed.data) throw new Error('bad');
    if (maxAgeMs && Date.now() - parsed.savedAt > maxAgeMs) { s.removeItem(key); return null; }
    return parsed;
  } catch {
    s.removeItem(key);
    return null;
  }
}

export function clearDraft(name, userId) {
  const s = store();
  if (s) s.removeItem(draftKey(name, userId));
}

// Remove every draft belonging to one account (used on explicit logout).
export function clearUserDrafts(userId) {
  const s = store();
  if (!s) return;
  const base = `${PREFIX}${owner(userId)}:`;
  const doomed = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (k && k.startsWith(base)) doomed.push(k);
  }
  doomed.forEach((k) => s.removeItem(k));
}
