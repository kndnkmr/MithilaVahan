// Only follow a ?next= target if it is a plain in-site path ("/book?mode=airport").
// Rejects absolute URLs, protocol-relative ("//evil.com"), and auth pages (which
// would just loop the user back to login).
export function safeNext(next) {
  if (typeof next !== 'string') return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null;
  if (/^\/(login|register|forgot-password|reset-password)(\/|\?|$)/.test(next)) return null;
  return next;
}
