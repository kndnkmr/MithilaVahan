// Testimonials — shows recent REAL 4–5★ reviews from completed trips.
// Renders nothing if there are none yet (honest: no fake reviews). Used on the
// Home and Services pages for trust.

import { useEffect, useState } from 'react';
import { tripAPI } from '../services/api';
import { useLang } from '../services/i18n';

function Stars({ n }) {
  return <span className="text-amber-500 text-sm">{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
}

export default function Testimonials({ limit = 6 }) {
  const lang = useLang();
  const [reviews, setReviews] = useState(null); // null = loading

  useEffect(() => {
    tripAPI.reviews()
      .then((r) => setReviews(r.data.reviews || []))
      .catch(() => setReviews([]));
  }, []);

  // While loading or when there are genuinely no reviews yet, render nothing —
  // better an honest absence than filler.
  if (!reviews || reviews.length === 0) return null;

  const shown = reviews.slice(0, limit);
  const heading = lang === 'hi' ? 'हमारे यात्री क्या कहते हैं' : 'What our riders say';

  return (
    <section className="bg-paper-200/60">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-10"><span className="eyebrow">{lang === 'hi' ? 'समीक्षाएँ' : 'Reviews'}</span><h2 className="font-display text-3xl sm:text-4xl font-extrabold mt-1.5">{heading}</h2></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map((r, i) => (
            <div key={i} className="card p-6 relative"><span className="absolute top-3 right-5 font-display text-6xl leading-none text-brand-200" aria-hidden="true">“</span>
              <Stars n={r.rating} />
              <p className="text-ink-900/75 mt-2 mb-4 leading-relaxed">{r.review}</p>
              <div className="text-sm text-ink-900/55">
                <span className="font-semibold text-ink-900">{r.name}</span>
                {r.route ? ` · ${r.route}` : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
