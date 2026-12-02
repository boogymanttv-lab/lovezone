import Link from "next/link";
import { Logo } from "../shared/Logo";
import { CartButton } from "../shared/CartButton";
import { mainNav } from "@/lib/nav";

export function DesktopHeader() {
  return (
    <div className="shell hidden h-header-lg grid-cols-[1fr_auto_1fr] items-center md:grid">
      <Logo className="text-[32px]" priority />
      <nav aria-label="Основна навигация" className="flex items-center gap-9 text-[14px] text-ink-soft">
        {mainNav.map((l) => (
          <Link key={l.href} href={l.href} className="relative py-2 transition-colors hover:text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-300 hover:after:scale-x-100">
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center justify-end gap-5">
        <Link href="/#paketi-d" className="btn-ghost h-10 px-5 text-[13px]">
          Бърза поръчка
        </Link>
        <CartButton />
      </div>
    </div>
  );
}
