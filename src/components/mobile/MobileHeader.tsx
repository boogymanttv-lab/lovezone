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
        <CartButton />
      </div>
    </div>
  );
}
