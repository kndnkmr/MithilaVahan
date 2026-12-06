// ============================================
// Logo: MithilaVahan mark + wordmark
// ============================================
// The mark is a wheel ("Vahan", vehicle) whose spokes are lotus petals (Mithila).
// The wordmark uses the site's display font, dark "Mithila" against marigold "Vahan".
//
// Props:
//   size      pixel size of the square mark (default 32)
//   showText  show the wordmark next to the mark (default true)
//   tone      'dark' for light backgrounds (default), 'light' for dark backgrounds
//   textClass wordmark size classes (default: 19px on phones, 22px from tablet up)
//   className extra classes on the wrapper
// The same artwork is in public/icon.svg and the app icons. Change them together.
const PETAL = 'M32 32 C26.5 25.5 27.5 18 32 13.5 C36.5 18 37.5 25.5 32 32Z';

export default function Logo({ size = 32, showText = true, tone = 'dark', textClass = 'text-[19px] sm:text-[22px]', className = '' }) {
  const light = tone === 'light';
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      {showText && (
        <span
          className={`font-display font-extrabold leading-none tracking-tight ${textClass} ${light ? 'text-white' : 'text-ink-900'}`}
        >
          Mithila<span className={light ? 'text-brand-400' : 'text-brand-600'}>Vahan</span>
        </span>
      )}
    </span>
  );
}

// The square mark on its own.
export function LogoMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="MithilaVahan" className="shrink-0">
      <defs>
        <linearGradient id="mvGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ea8a3c" />
          <stop offset="1" stopColor="#c9611b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#mvGrad)" />
      {/* tyre */}
      <circle cx="32" cy="32" r="22.5" fill="none" stroke="#ffffff" strokeWidth="3.6" />
      {/* eight lotus-petal spokes, alternating tone for depth */}
      {[...Array(8)].map((_, i) => (
        <path key={i} d={PETAL} transform={`rotate(${i * 45} 32 32)`} fill="#ffffff" fillOpacity={i % 2 ? 0.62 : 1} />
      ))}
      {/* hub */}
      <circle cx="32" cy="32" r="4.6" fill="#c9611b" />
      <circle cx="32" cy="32" r="2.2" fill="#ffffff" />
    </svg>
  );
}
