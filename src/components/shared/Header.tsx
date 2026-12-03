import { MobileHeader } from "../mobile/MobileHeader";
import { DesktopHeader } from "../desktop/DesktopHeader";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-black/25">
      <MobileHeader />
      <DesktopHeader />
    </header>
  );
}
