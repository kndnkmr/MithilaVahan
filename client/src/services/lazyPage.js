// Route-level code splitting: a page's code is downloaded only when someone opens it.
// If the download fails because a new version was deployed (the old file no longer exists),
// reload once to pick up the new version instead of showing a blank page.
import { lazy } from 'react';

const FLAG = 'mv_chunk_reload';

export function lazyPage(factory) {
  return lazy(() => factory()
    .then((mod) => { try { sessionStorage.removeItem(FLAG); } catch { /* storage unavailable */ } return mod; })
    .catch((err) => {
      try {
        if (!sessionStorage.getItem(FLAG)) {
          sessionStorage.setItem(FLAG, '1');
          window.location.reload();
          return new Promise(() => {}); // wait for the reload
        }
        sessionStorage.removeItem(FLAG);
      } catch { /* storage unavailable: fall through */ }
      throw err;
    }));
}
