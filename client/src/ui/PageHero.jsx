// Header band for inner pages: dark maroon with the Mithila lattice, one title style everywhere.
//   <PageHero eyebrow="Fares" title="..." sub="..."> optional extra (buttons) </PageHero>
export default function PageHero({ eyebrow, title, sub, children, align = 'center' }) {
  const a = align === 'center' ? 'text-center items-center' : 'text-left items-start';
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900 text-white">
      <div className="absolute inset-0 pattern-gold opacity-[0.07]" aria-hidden="true" />
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand-500/25 blur-3xl" aria-hidden="true" />
      <div className={`relative max-w-6xl mx-auto px-4 py-12 sm:py-16 flex flex-col ${a}`}>
        {eyebrow && <span className="eyebrow !text-brand-300">{eyebrow}</span>}
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight mt-1.5 max-w-3xl">{title}</h1>
        {sub && <p className="mt-3 text-brand-100/85 text-base sm:text-lg max-w-2xl">{sub}</p>}
        {children}
      </div>
      <div className="border-strip" aria-hidden="true" />
    </section>
  );
}
