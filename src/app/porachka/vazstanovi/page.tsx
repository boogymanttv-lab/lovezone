import type { Metadata } from "next";
import { cartByToken } from "@/lib/marketing/automation";
import { Restore } from "./Restore";

export const metadata: Metadata = { title: "Вашата количка", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function RecoverPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const lines = await cartByToken(t);
  return <Restore lines={lines} />;
}
