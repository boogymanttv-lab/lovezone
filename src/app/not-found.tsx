import Link from "next/link";
import { Logo } from "@/components/shared/Logo";

export default function NotFound() {
  return (
    <main className="shell flex min-h-screen flex-col items-start justify-center">
      <Logo className="text-3xl" scale={1.2} />
      <p className="eyebrow mt-16">Грешка 404</p>
      <h1 className="mt-4 text-display-xl">Тази страница <span className="italic text-wine">я няма</span></h1>
      <p className="mt-6 max-w-md text-ink-soft">Може би линкът е стар. Всичко за играта ще намерите на началната страница.</p>
      <Link href="/" className="btn-primary mt-8 h-12 px-8">Към LoveZone</Link>
    </main>
  );
}
