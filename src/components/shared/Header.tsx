import { MobileHeader } from "../mobile/MobileHeader";
import { DesktopHeader } from "../desktop/DesktopHeader";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-cream-line bg-cream/95 backdrop-blur-[2px]">
      <MobileHeader />
      <DesktopHeader />
    </header>
  );
}
