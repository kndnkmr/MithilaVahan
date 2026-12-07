// Admin "Funnel": how many people move from looking at cars to making a trip request.
// Counts are anonymous. Trip requests and sign-ups come from the database.
import { useEffect, useState } from 'react';
import { adminAPI } from '../../services/api';
import LoadingBlock from '../LoadingBlock';
export default function FunnelTab() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  useEffect(() => {
    setData(null);
    adminAPI.funnel(days).then((r) => setData(r.data)).catch(() => setData({ steps: [], extras: [], error: true }));
  }, [days]);
  const max = data?.steps?.[0]?.count || 0;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-ink-900/60 max-w-xl">
          From opening Find a ride to a trip request. Counts start from the day this feature went live, and a person who comes back is counted again.
        </p>
        <div className="flex rounded-xl border border-ink-900/15 overflow-hidden text-sm">
          {[[1, 'Today'], [7, '7 days'], [30, '30 days']].map(([d, l]) => (
            <button key={d} onClick={() => setDays(d)} className={`px-3.5 py-2 font-medium ${days === d ? 'bg-ink-900 text-white' : 'bg-white text-ink-900/60'}`}>{l}</button>
          ))}
        </div>
      </div>
      {!data ? <LoadingBlock /> : data.error ? <p className="text-sm text-red-600">Could not load the funnel.</p> : (
        <>
          <div className="space-y-2">
            {data.steps.map((s) => (
              <div key={s.key} className="card p-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="font-semibold">{s.label}</div>
                  <div className="font-display text-2xl font-extrabold">{s.count}</div>
                </div>
                <div className="h-2 rounded-full bg-ink-900/[0.07] mt-2 overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full" style={{ width: `${max > 0 ? Math.max(2, Math.min(100, (s.count / max) * 100)) : 0}%` }} />
                </div>
                {s.pctOfPrev !== null && <div className="text-xs text-ink-900/50 mt-1">{s.pctOfPrev}% of the step above</div>}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {data.extras.map((x) => (
              <div key={x.label} className="card p-3">
                <div className="font-display text-xl font-extrabold">{x.count}</div>
                <div className="text-xs text-ink-900/55 leading-snug">{x.label}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-ink-900/45">Opening the booking form also includes people who came straight to it, so that step can be higher than the one above it.</p>
        </>
      )}
    </div>
  );
}
