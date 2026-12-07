// Admin navigation: every section is visible at once, grouped by what you are doing (no sideways scrolling).
// To add a section: add one entry to GROUPS and render its content in AdminDashboard.
import Icon from '../../ui/Icon';

export const GROUPS = [
  { label: 'Operations', icon: 'route', items: [['help', 'Needs help'], ['trips', 'Trips'], ['book', 'Book for caller'], ['funnel', 'Funnel']] },
  { label: 'People', icon: 'users', items: [['drivers', 'Drivers'], ['riders', 'Riders'], ['vehicles', 'Vehicles'], ['person', 'Find person']] },
  { label: 'Inbox', icon: 'receipt', items: [['enquiries', 'Enquiries'], ['complaints', 'Complaints']] },
  { label: 'Manage', icon: 'wrench', items: [['announcements', 'Announcements'], ['tidy', 'Tidy up'], ['deleted', 'Deleted accounts'], ['settings', 'Settings']] },
];

export default function AdminNav({ tab, onSelect, counts = {} }) {
  return (
    <nav aria-label="Admin sections" className="card p-3 sm:p-4 mb-5 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-4">
      {GROUPS.map((g) => (
        <div key={g.label}>
          <div className="flex items-center gap-1.5 px-1 mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-900/40">
            <Icon name={g.icon} className="w-3.5 h-3.5" /> {g.label}
          </div>
          <div className="flex flex-col gap-1">
            {g.items.map(([key, label]) => {
              const on = tab === key;
              const n = counts[key] || 0;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelect(key)}
                  aria-current={on ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 text-left text-sm font-semibold rounded-xl px-3 py-2 transition ${
                    on ? 'bg-ink-900 text-white shadow-soft' : 'text-ink-900/70 hover:bg-brand-50 hover:text-brand-700'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  {n > 0 && <span className="shrink-0 bg-red-500 text-white text-xs rounded-full px-1.5 min-w-[1.25rem] text-center">{n}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
