import { MobileHeader } from "../mobile/MobileHeader";
import { DesktopHeader } from "../desktop/DesktopHeader";

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-black">
      <MobileHeader />
      <DesktopHeader />
    </header>
  );
}
