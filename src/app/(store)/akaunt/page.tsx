import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/shared/PageIntro";
import { currentAccount, listAddresses, listOrders, subscriptionStatus } from "@/lib/account";
import { formatMoney } from "@/lib/money";
import { orderStatusLabel, type OrderStatus } from "@/lib/orders/status";
import { addAddressAction, deleteAccountAction, logoutAction, removeAddressAction, saveProfileAction, subscriptionAction } from "./actions";
import { ReorderButton } from "./ReorderButton";

export const metadata: Metadata = { title: "Моят акаунт", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const box = "neon-card p-5 sm:p-6";
const dt = new Intl.DateTimeFormat("bg-BG", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Sofia" });

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const a = await currentAccount();
  if (!a) redirect("/akaunt/vhod");
  const sp = await searchParams;
  const [orders, addresses, sub] = await Promise.all([listOrders(a.email), listAddresses(a.id), subscriptionStatus(a.email)]);
  return (
    <>
      <PageIntro eyebrow="Акаунт" title="Моят акаунт" lead={a.email} />
      <div className="shell mt-8 max-w-3xl space-y-6 pb-20">
        {sp.ok && <p className="neon-card p-4 text-sm" role="status">{sp.ok}</p>}
        {sp.err && <p className="neon-card border-wine p-4 text-sm text-wine" role="alert">{sp.err}</p>}

        <section className={box} aria-labelledby="o-h">
          <h2 id="o-h" className="eyebrow font-sans">Моите поръчки</h2>
          {!orders.length && <p className="mt-3 text-sm text-ink-soft">Още нямате поръчки с този имейл.</p>}
          <ul className="mt-3 divide-y divide-cream-line">
            {orders.map((o) => (
              <li key={o.number} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{o.number} · {formatMoney(o.totalMinor)}</p>
                  <p className="text-ink-soft">{dt.format(o.createdAt)} · {orderStatusLabel[o.status as OrderStatus] ?? o.status}</p>
                  <p className="truncate text-ink-mute">{o.items.map((i) => `${i.title} × ${i.quantity}`).join(", ")}</p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/prosledi-porachka?t=${o.trackToken}`} className="btn-ghost h-10 px-5 text-[13px]">Проследи</Link>
                  <ReorderButton items={o.items.map((i) => ({ code: i.code, quantity: i.quantity }))} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={box} aria-labelledby="p-h">
          <h2 id="p-h" className="eyebrow font-sans">Лични данни</h2>
          <form action={saveProfileAction} className="mt-3 grid gap-3 sm:grid-cols-3">
            <input name="firstName" className="field" placeholder="Име" defaultValue={a.firstName} autoComplete="given-name" aria-label="Име" />
            <input name="lastName" className="field" placeholder="Фамилия" defaultValue={a.lastName} autoComplete="family-name" aria-label="Фамилия" />
            <input name="phone" type="tel" className="field" placeholder="Телефон" defaultValue={a.phone} autoComplete="tel" aria-label="Телефон" />
            <div className="sm:col-span-3"><button className="btn-primary h-11 px-8 text-sm">Запази</button></div>
          </form>
          <p className="mt-2 text-xs text-ink-mute">Ползваме ги, за да попълним поръчката вместо вас.</p>
        </section>

        <section className={box} aria-labelledby="a-h">
          <h2 id="a-h" className="eyebrow font-sans">Адреси за доставка</h2>
          <ul className="mt-3 divide-y divide-cream-line">
            {addresses.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>{d.carrier === "econt" ? "Еконт" : "Спиди"} · {d.deliveryType === "office" ? d.officeName : `${d.city}, ${d.address}`}</span>
                <form action={removeAddressAction}><input type="hidden" name="id" value={d.id} /><button className="text-xs text-ink-mute underline hover:text-wine">Изтрий</button></form>
              </li>
            ))}
            {!addresses.length && <li className="py-3 text-sm text-ink-soft">Няма запазени адреси. Можете да запазите адрес при следващата поръчка или тук.</li>}
          </ul>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm text-ink-soft hover:text-ink">Добави адрес</summary>
            <form action={addAddressAction} className="mt-3 grid gap-3 sm:grid-cols-2">
              <select name="carrier" className="field" aria-label="Куриер"><option value="econt">Еконт</option><option value="speedy">Спиди</option></select>
              <select name="deliveryType" className="field" aria-label="Тип доставка"><option value="office">До офис/автомат</option><option value="address">До адрес</option></select>
              <input name="officeName" className="field sm:col-span-2" placeholder="Офис/автомат (име и град) — за доставка до офис" aria-label="Офис" />
              <input name="city" className="field" placeholder="Град" aria-label="Град" />
              <input name="postcode" className="field" placeholder="Пощенски код" aria-label="Пощенски код" />
              <input name="address" className="field sm:col-span-2" placeholder="Улица, номер, вход, ап. — за доставка до адрес" aria-label="Адрес" />
              <input name="addressNote" className="field sm:col-span-2" placeholder="Бележка за куриера (по желание)" aria-label="Бележка" />
              <div className="sm:col-span-2"><button className="btn-primary h-11 px-8 text-sm">Запази адреса</button></div>
            </form>
          </details>
        </section>

        <section className={box} aria-labelledby="s-h">
          <h2 id="s-h" className="eyebrow font-sans">Имейли с идеи и оферти</h2>
          <p className="mt-3 text-sm text-ink-soft">
            {sub.status === "active" ? "Абонирани сте. Пишем ви рядко, а отписването е с един клик." : sub.status === "pending" ? "Чакаме потвърждение — проверете писмото в пощата си." : "Не сте абонирани."}
          </p>
          <form action={subscriptionAction} className="mt-3">
            {sub.status === "active" ? (
              <button name="do" value="off" className="btn-ghost h-11 px-6 text-sm">Отпиши ме</button>
            ) : (
              <button name="do" value="on" className="btn-primary h-11 px-6 text-sm">Абонирай ме (−10% за първа поръчка)</button>
            )}
          </form>
        </section>

        <section className={box} aria-labelledby="x-h">
          <h2 id="x-h" className="eyebrow font-sans">Вход и данни</h2>
          <div className="mt-3 flex flex-wrap items-start gap-4">
            <form action={logoutAction}><button className="btn-ghost h-11 px-6 text-sm">Изход</button></form>
            <details className="min-w-[240px] flex-1">
              <summary className="cursor-pointer text-sm text-ink-soft hover:text-wine">Изтрий акаунта и данните ми</summary>
              <form action={deleteAccountAction} className="mt-3 space-y-3 text-sm">
                <p className="text-ink-soft">Изтриваме профила, адресите и абонамента ви. Направените поръчки се пазят по закон за счетоводни цели, но не са свързани с акаунт.</p>
                <label className="flex items-start gap-3"><input type="checkbox" name="confirm" className="mt-0.5 h-5 w-5 accent-wine" /> <span>Разбирам, че това е необратимо.</span></label>
                <button className="btn-ghost h-11 px-6 text-sm text-wine">Изтрий завинаги</button>
              </form>
            </details>
          </div>
        </section>
      </div>
    </>
  );
}
