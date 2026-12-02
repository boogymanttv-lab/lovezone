import "server-only";
import { loadSettings } from "@/lib/content/store";
import { siteUrl } from "@/lib/seo/site-url";
import type { EmailCtx } from "@/lib/email/templates";

export async function emailCtx(): Promise<EmailCtx> {
  const s = await loadSettings();
  return { siteUrl: siteUrl(), companyLine: s.company.legalName || "LoveZone", contactLine: s.contact.email ?? "" };
}
