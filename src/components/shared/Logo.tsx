import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="LoveZone — начало" className={`group inline-flex items-baseline font-serif leading-none ${className}`}>
      <span className="text-wine">Love</span>
      <span className="italic text-ink transition-colors group-hover:text-wine">Zone</span>
      <span aria-hidden className="ml-1 inline-block h-1.5 w-1.5 translate-y-[-0.2em] rounded-full bg-gold" />
    </Link>
  );
}
