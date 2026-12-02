import { MobileHeader } from "../mobile/MobileHeader";
import { DesktopHeader } from "../desktop/DesktopHeader";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-cream-line bg-cream/75 backdrop-blur-xl shadow-[0_1px_30px_-10px_rgba(40,190,255,.35)]">
      <MobileHeader />
      <DesktopHeader />
    </header>
  );
}
