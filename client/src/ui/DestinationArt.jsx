// Illustrated header for a destination (gradient by category + the Mithila lattice + the place's emoji).
// Used instead of stock photos, which were often the wrong place. Props: destination object from data/destinations.js
const BY_CATEGORY = {
  'Nearby': 'from-brand-500 to-ink-800',
  'Pilgrimage & Tourism': 'from-violet-600 to-ink-800',
  'Major Cities': 'from-sky-600 to-ink-800',
  'Nepal': 'from-rose-600 to-ink-800',
};

export default function DestinationArt({ dest, className = 'h-40' }) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${BY_CATEGORY[dest.category] || BY_CATEGORY.Nearby} ${className}`}>
      <div className="absolute inset-0 pattern-gold opacity-[0.1]" aria-hidden="true" />
      <div className="absolute right-4 bottom-0 text-[5.5rem] leading-none opacity-90 drop-shadow-lg select-none" aria-hidden="true">{dest.emoji}</div>
      <div className="absolute top-3 left-3 rounded-full bg-white/15 backdrop-blur px-2.5 py-1 text-xs font-semibold text-white">{dest.km} km · {dest.time}</div>
    </div>
  );
}
