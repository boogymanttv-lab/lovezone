import Link from "next/link";
import { Logo } from "../shared/Logo";
import { CartButton } from "../shared/CartButton";
import { mainNav } from "@/lib/nav";

export function DesktopHeader() {
  return (
    <div className="shell hidden h-header-lg grid-cols-[1fr_auto_1fr] items-center md:grid">
      <Logo className="text-[32px]" priority />
      <nav aria-label="Основна навигация" className="flex items-center gap-9 text-[14px] font-medium text-ink">
        {mainNav.map((l) => (
          <Link key={l.href} href={l.href} className="relative py-2 transition-colors hover:text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-300 hover:after:scale-x-100">
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center justify-end gap-5">
        <Link href="/#paketi-d" className="btn-secondary h-9 px-5 text-[13px]">
          Бърза поръчка
        </Link>
        <Link href="/akaunt" aria-label="Моят акаунт" className="text-gold transition-colors hover:text-gold-soft">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
        </Link>
        <CartButton />
      </div>
    </div>
  );
}
