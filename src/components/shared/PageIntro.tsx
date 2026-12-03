export function PageIntro({ eyebrow, title, lead }: { eyebrow: string; title: React.ReactNode; lead?: string }) {
  return (
    <div className="intro-grad pb-2">
      <div className="shell pt-8 md:pt-12">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 max-w-4xl text-[2rem] leading-[1.08] md:text-[2.6rem]">{title}</h1>
        {lead && <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ink-soft md:text-[16px]">{lead}</p>}
        <div className="rule mt-5" />
      </div>
    </div>
  );
}
