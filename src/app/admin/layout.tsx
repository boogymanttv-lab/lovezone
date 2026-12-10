import type { Metadata } from "next";

export const metadata: Metadata = { title: "LoveZone Admin", robots: { index: false, follow: false, nocache: true } };
export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="theme-admin relative min-h-screen bg-cream text-ink">{children}</div>;
}
