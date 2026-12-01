import Link from "next/link";
import { Logo } from "../shared/Logo";
import { CartButton } from "../shared/CartButton";
import { MobileMenu } from "./MobileMenu";

export function MobileHeader() {
  return (
    <div className="flex h-header items-center justify-between px-5 md:hidden">
      <Logo className="text-[26px]" />
      <div className="flex items-center gap-2">
        <Link href="/#paketi" className="btn-primary h-9 px-4 text-[13px]">
          Поръчай
        </Link>
        <CartButton />
        <MobileMenu />
      </div>
    </div>
  );
}
