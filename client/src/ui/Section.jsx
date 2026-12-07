// Page building blocks so every page shares one rhythm and heading style.
//   <Section tone="paper|white|dark|brand" id=...> ... </Section>
//   <SectionHead eyebrow="..." title="..." sub="..." align="center|left" />
const TONES = {
  paper: 'bg-paper-100',
  white: 'bg-white',
  warm: 'bg-paper-200/70',
  dark: 'bg-ink-900 text-white',
  brand: 'bg-brand-600 text-white',
};

export function Section({ tone = 'paper', className = '', inner = 'max-w-6xl', children, ...rest }) {
  return (
    <section className={`${TONES[tone] || TONES.paper} ${className}`} {...rest}>
      <div className={`${inner} mx-auto px-4 py-14 sm:py-20`}>{children}</div>
    </section>
  );
}

export function SectionHead({ eyebrow, title, sub, align = 'center', dark = false, className = '' }) {
  const a = align === 'center' ? 'text-center mx-auto' : 'text-left';
  return (
    <div className={`max-w-2xl mb-9 sm:mb-12 ${a} ${className}`}>
      {eyebrow && <span className={`eyebrow ${dark ? '!text-brand-300' : ''}`}>{eyebrow}</span>}
      <h2 className={`font-display text-3xl sm:text-4xl font-extrabold leading-tight mt-1.5 ${dark ? 'text-white' : 'text-ink-900'}`}>{title}</h2>
      {sub && <p className={`mt-3 text-base sm:text-lg ${dark ? 'text-brand-100/80' : 'text-ink-900/60'}`}>{sub}</p>}
    </div>
  );
}
