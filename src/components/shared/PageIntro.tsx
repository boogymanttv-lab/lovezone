export function PageIntro({ eyebrow, title, lead }: { eyebrow: string; title: React.ReactNode; lead?: string }) {
  return (
    <div className="shell pt-12 md:pt-20">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-4 max-w-4xl text-[2.4rem] leading-[1.05] md:text-display-xl">{title}</h1>
      {lead && <p className="mt-6 max-w-2xl text-[16px] leading-7 text-ink-soft md:text-[17px]">{lead}</p>}
      <div className="rule mt-8" />
    </div>
  );
}
