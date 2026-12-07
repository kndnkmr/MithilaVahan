// Which websites may call the API from a browser. Everything else is refused.
// Requests with no Origin header (the uptime check, curl, server-to-server) are always fine: CORS only guards browsers.
const DEFAULTS = [
  'https://www.mithilavahan.in',
  'https://mithilavahan.in',
  'https://mithilavahan.vercel.app',
];
const DEV = ['http://localhost:5173', 'http://localhost:4173', 'http://127.0.0.1:5173', 'http://127.0.0.1:4173'];

const clean = (o) => String(o || '').trim().replace(/\/+$/, '').toLowerCase();

// Extra origins can be added with CORS_ORIGINS (comma separated) and CLIENT_URL, without a code change.
function allowedList(env = process.env) {
  const extra = [env.CORS_ORIGINS, env.CLIENT_URL].filter(Boolean).join(',').split(',').map(clean).filter(Boolean);
  const dev = env.NODE_ENV === 'production' ? [] : DEV;
  return new Set([...DEFAULTS, ...extra, ...dev].map(clean));
}

function isAllowedOrigin(origin, env = process.env) {
  if (!origin) return true;
  return allowedList(env).has(clean(origin));
}

// For the `cors` package and socket.io: allow or refuse (never throws, so a bad origin just gets no CORS headers).
const originCheck = (env) => (origin, cb) => cb(null, isAllowedOrigin(origin, env));

module.exports = { isAllowedOrigin, allowedList, originCheck };
