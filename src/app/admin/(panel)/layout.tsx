import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { can, roleLabel, type Permission } from "@/lib/auth/permissions";
import { logout } from "@/lib/admin/auth-actions";
import { AdminNav, AdminMobileBar } from "@/components/admin/AdminNav";
import { Logo } from "@/components/shared/Logo";

type Item = { href: string; label: string; perm: Permission };
const groups: { title?: string; items: Item[] }[] = [
  { items: [{ href: "/admin", label: "Табло", perm: "orders.view" }] },
  {
    title: "Продажби",
    items: [
      { href: "/admin/orders", label: "Поръчки", perm: "orders.view" },
      { href: "/admin/products", label: "Продукти и пакети", perm: "inventory.manage" },
      { href: "/admin/categories", label: "Категории", perm: "catalog.manage" },
      { href: "/admin/promotions", label: "Промо кодове", perm: "promotions.manage" },
    ],
  },
  {
    title: "Клиенти",
    items: [
      { href: "/admin/messages", label: "Съобщения", perm: "messages.view" },
      { href: "/admin/subscribers", label: "Абонати", perm: "marketing.manage" },
      { href: "/admin/automations", label: "Автоматизации", perm: "marketing.manage" },
      { href: "/admin/campaigns", label: "Кампании", perm: "marketing.manage" },
      { href: "/admin/reviews", label: "Отзиви", perm: "reviews.manage" },
    ],
  },
  {
    title: "Сайт",
    items: [
      { href: "/admin/content", label: "Съдържание", perm: "content.manage" },
      { href: "/admin/blog", label: "Блог", perm: "content.manage" },
      { href: "/admin/seo", label: "SEO", perm: "seo.manage" },
    ],
  },
  {
    title: "Система",
    items: [
      { href: "/admin/settings", label: "Настройки", perm: "settings.manage" },
      { href: "/admin/api-keys", label: "API", perm: "integrations.manage" },
      { href: "/admin/integrations", label: "Интеграции", perm: "integrations.manage" },
      { href: "/admin/users", label: "Потребители", perm: "users.manage" },
      { href: "/admin/audit", label: "История", perm: "audit.view" },
    ],
  },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin();
  const navGroups = groups
    .map((g) => ({ title: g.title, items: g.items.filter((n) => can(u.role, n.perm)).map(({ href, label }) => ({ href, label })) }))
    .filter((g) => g.items.length);
  return (
    <div className="md:grid md:min-h-screen md:grid-cols-[272px_minmax(0,1fr)]">
      {/* Телефон: горна лента с логото */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-cream-line bg-black/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2.5 text-[26px]">
          <Logo href="/admin" scale={0.7} />
          <span className="rounded-full border border-cream-line px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-mute">admin</span>
        </div>
        <Link href="/" target="_blank" className="btn-ghost h-9 px-4 text-xs">Към сайта ↗</Link>
      </header>
      <aside className="hidden border-cream-line bg-black md:sticky md:top-0 md:block md:h-screen md:overflow-y-auto md:border-r">
        <div className="px-5 py-6">
          <div className="flex items-center gap-3 text-[34px]">
            <Logo href="/admin" />
            <span className="rounded-full border border-cream-line px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-mute">admin</span>
          </div>
          <Link href="/" target="_blank" className="mt-3 block text-xs text-ink-mute underline">Към сайта ↗</Link>
        </div>
        <AdminNav groups={navGroups} />
        <div className="border-t border-cream-line px-5 py-4 text-xs text-ink-mute">
          <p className="font-medium text-ink">{u.name}</p>
          <p>{roleLabel[u.role]}</p>
          <div className="mt-3 flex gap-3">
            <Link href="/admin/account" className="underline">Профил</Link>
            <form action={logout}><button className="underline">Изход</button></form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 pb-28 pt-6 md:px-10 md:py-8">{children}</main>
      <AdminMobileBar groups={navGroups} name={u.name} role={roleLabel[u.role]} logoutAction={logout} />
    </div>
  );
}
