// Search box and status chips (with counts) for an admin list. Used by every list tab so they all behave the same.
//   <FilterBar q={q} onQ={setQ} placeholder="Search name or phone" chips={[{ key, label, count }]} chip={chip} onChip={setChip} shown={n} total={m} />
export default function FilterBar({ q, onQ, placeholder = 'Search', chips = [], chip, onChip, shown, total }) {
  return (
    <div className="mb-3 space-y-2">
      <div className="relative">
        <input
          className="input pr-9"
          value={q}
          onChange={(e) => onQ(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        {q && (
          <button type="button" onClick={() => onQ('')} aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-900/60 hover:text-ink-900 text-lg leading-none">×</button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => onChip(c.key)}
            aria-pressed={chip === c.key}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition ${
              chip === c.key ? 'bg-brand-600 text-white' : 'bg-white border border-ink-900/10 text-ink-900/65 hover:border-brand-400'
            }`}
          >
            {c.label}
            <span className={`text-xs rounded-full px-1.5 ${chip === c.key ? 'bg-white/25' : 'bg-ink-900/[0.07] text-ink-900/55'}`}>{c.count}</span>
          </button>
        ))}
        {total != null && shown !== total && (
          <span className="text-xs text-ink-900/60 ml-1">Showing {shown} of {total}</span>
        )}
      </div>
    </div>
  );
}
