import { Analytics } from "./Analytics";
import { consentDefaultsScript } from "@/lib/analytics/consent-defaults";
import { CookieBanner } from "./CookieBanner";
import { analyticsIds } from "@/lib/analytics/config";
import { ensureKeys } from "@/lib/integrations/keys";

// Consent Mode по подразбиране + банер + тагове (само за публичните страници, не за /admin)
export function PublicChromeHead({ version }: { version: string }) {
  return <script dangerouslySetInnerHTML={{ __html: consentDefaultsScript(version) }} />;
}

export async function PublicChromeTail({ version }: { version: string }) {
  await ensureKeys();
  return (
    <>
      <CookieBanner version={version} />
      <Analytics version={version} ids={analyticsIds()} />
    </>
  );
}

export function PreviewBanner({ mode, fromDatabase }: { mode: "preview" | "live"; fromDatabase: boolean }) {
  if (mode === "live" && fromDatabase) return null;
  return (
    <div className="bg-gradient-to-r from-wine-dark via-[#a3125a] to-wine-dark px-4 py-2 text-center text-[12px] text-snow">
      {fromDatabase
        ? "Предварителен преглед — сайтът още не е пуснат официално и не се индексира."
        : "Режим на разработка — базата данни не е свързана, показват се черновите данни."}
    </div>
  );
}
