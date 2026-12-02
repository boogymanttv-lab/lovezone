import Link from "next/link";
import { Logo } from "../shared/Logo";
import { CartButton } from "../shared/CartButton";

export function MobileHeader() {
  return (
    <div className="flex h-header items-center justify-between px-5 md:hidden">
      <Logo className="text-[26px]" scale={0.8} priority />
      <div className="flex items-center gap-2">
        <Link href="/#paketi" className="btn-primary h-9 px-4 text-[13px]">
          Поръчай
        </Link>
        <Link href="/akaunt" aria-label="Моят акаунт" className="p-1.5 text-ink-soft">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
        </Link>
        <CartButton />
      </div>
    </div>
  );
}
