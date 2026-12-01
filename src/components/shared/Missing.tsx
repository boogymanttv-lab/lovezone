// Маркира липсващи търговски данни. Сайтът не може да премине в режим „live“, докато има такива (вж. /admin).
export function Val({ v, label }: { v: string | null | undefined; label: string }) {
  if (v && v.trim()) return <>{v}</>;
  return <mark className="bg-wine-light px-1 text-wine">[липсва: {label}]</mark>;
}
