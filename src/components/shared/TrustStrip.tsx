export function TrustStrip({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="border-y border-[#3d8fb3] bg-black">
      <ul className="shell no-scrollbar flex gap-8 overflow-x-auto py-4 text-[14px] text-ink md:justify-between md:gap-0 md:py-5">
        {items.map((t) => (
          <li key={t} className="flex shrink-0 items-center gap-8 whitespace-nowrap">
            <span className="text-[14px] md:text-[15px]">{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
