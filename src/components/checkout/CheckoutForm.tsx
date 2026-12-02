"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { formatMoney } from "@/lib/money";
import { useCart } from "@/lib/cart-store";
import { quote, type DiscountRule } from "@/lib/pricing";
import { attributionForOrder, readConsent, track } from "@/lib/analytics/client";
import type { CarrierCode, DeliveryType, PaymentMethod } from "@/lib/types";
import { Choice, Field } from "./Choice";
import { OfficePicker, type OfficeValue } from "./OfficePicker";
import { SummaryLines, SummaryTotals } from "./OrderSummary";
import { FreeShippingMeter } from "../shared/CartContents";
import { useCartLines, useMounted, useStore } from "../shared/StoreProvider";

const cookie = (n: string) => document.cookie.split("; ").find((c) => c.startsWith(n + "="))?.split("=")[1];

function CheckoutInner() {
  const store = useStore();
  const { shipping } = store;
  const router = useRouter();
  const params = useSearchParams();
  const mounted = useMounted();
  const lines = useCartLines();
  const setQty = useCart((s) => s.setQty);
  const clear = useCart((s) => s.clear);
  const idem = useRef<string>("");

  const firstCarrier = (Object.keys(shipping.carriers) as CarrierCode[]).find((c) => shipping.carriers[c].enabled) ?? "econt";
  const [f, setF] = useState({ firstName: "", lastName: "", phone: "", email: "", city: "", postcode: "", address: "", addressNote: "", notes: "", website: "" });
  const [carrier, setCarrier] = useState<CarrierCode>(firstCarrier);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("office");
  const [office, setOffice] = useState<OfficeValue | null>(null);
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [discreet, setDiscreet] = useState(true);
  const [terms, setTerms] = useState(false);
  const [adult, setAdult] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [remind, setRemind] = useState(false);
  type SavedAddr = { id: string; carrier: CarrierCode; deliveryType: DeliveryType; officeCode: string; officeName: string; city: string; postcode: string; address: string; addressNote: string };
  const [acc, setAcc] = useState<{ addresses: SavedAddr[] } | null>(null);
  const [saveAddr, setSaveAddr] = useState(true);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ rule: DiscountRule; label: string } | null>(null);
  const [promoMsg, setPromoMsg] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const cancelToken = params.get("otkaz");

  // Страницата за поръчка винаги се скролира, дори ако панелът за количката е оставил заключване
  useEffect(() => {
    document.body.style.removeProperty("overflow");
  }, []);
  useEffect(() => {
    idem.current = sessionStorage.getItem("lz-idem") || crypto.randomUUID();
    sessionStorage.setItem("lz-idem", idem.current);
  }, []);

  const q = useMemo(() => {
    if (!lines.length) return null;
    try {
      return quote({ lines, offers: store.offers, shipping, carrier, deliveryType, payment, discount: promo?.rule ?? null });
    } catch {
      return null;
    }
  }, [lines, store.offers, shipping, carrier, deliveryType, payment, promo]);

  // Влязъл клиент: попълваме данните и предлагаме запазените адреси
  useEffect(() => {
    fetch("/api/account/me").then((r) => r.json()).then((d) => {
      if (!d?.loggedIn) return;
      setF((x) => ({ ...x, firstName: x.firstName || d.firstName, lastName: x.lastName || d.lastName, phone: x.phone || d.phone, email: x.email || d.email }));
      setAcc({ addresses: d.addresses ?? [] });
    }).catch(() => {});
  }, []);
  const applyAddr = (id: string) => {
    const a = acc?.addresses.find((x) => x.id === id);
    if (!a) return;
    setCarrier(a.carrier);
    setDeliveryType(a.deliveryType);
    setOffice(a.deliveryType === "office" ? { code: a.officeCode, name: a.officeName, city: "" } : null);
    setF((x) => ({ ...x, city: a.city, postcode: a.postcode, address: a.address, addressNote: a.addressNote }));
  };

  // Напомняне за изоставена количка — само с изрична отметка и валиден имейл
  useEffect(() => {
    if (!remind || !lines.length || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) return;
    const t = setTimeout(() => {
      fetch("/api/cart-reminder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: f.email.trim(), lines, consent: true }) }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [remind, f.email, lines]);

  // GA4: add_shipping_info / add_payment_info при избор
  const trackedShip = useRef("");
  useEffect(() => {
    if (!q || !lines.length) return;
    const key = `${carrier}-${deliveryType}`;
    if (trackedShip.current && trackedShip.current !== key) track.addShippingInfo(lines, q.totalMinor, key);
    trackedShip.current = key;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carrier, deliveryType]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  const err = (k: string) => errors[k];

  const applyPromo = async () => {
    setPromoMsg("");
    if (!promoInput.trim()) return;
    const r = await fetch("/api/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoInput, lines: lines.map((l) => ({ code: l.code, qty: l.qty })), phone: f.phone }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) {
      setPromo({ rule: j.rule, label: j.label });
      setPromoMsg(`Кодът ${j.code} е приложен (${j.label}).`);
    } else {
      setPromo(null);
      setPromoMsg(j.error ?? "Кодът не може да бъде проверен");
    }
  };

  const retryPayment = async () => {
    setSending(true);
    const r = await fetch("/api/orders/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: cancelToken }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok && j.redirect) window.location.href = j.redirect;
    else {
      setFormError(j.error ?? "Неуспешен опит. Свържете се с нас.");
      setSending(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || !q) return;
    const local: Record<string, string> = {};
    if (!terms) local.terms = "Необходимо е да приемете Общите условия";
    if (!adult) local.adult = "Продуктът е само за лица над 18 г.";
    if (deliveryType === "office" && !office?.name) local.officeName = "Изберете офис или автомат";
    if (Object.keys(local).length) {
      setErrors(local);
      setFormError("Моля, проверете отбелязаните полета.");
      return;
    }
    setErrors({});
    setFormError("");
    setSending(true);
    track.addPaymentInfo(lines, q.totalMinor, payment);
    const consent = readConsent(store.consentVersion);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idem.current,
          ...f,
          carrier,
          deliveryType,
          officeCode: deliveryType === "office" ? office?.code ?? "" : "",
          officeName: deliveryType === "office" ? [office?.name, office?.city].filter(Boolean).join(", ") : "",
          city: deliveryType === "office" && office?.city ? office.city : f.city,
          payment,
          discountCode: promo?.rule.code ?? "",
          discreet,
          terms,
          adult,
          marketing,
          saveAddress: Boolean(acc && saveAddr),
          lines: lines.map((l) => ({ code: l.code, qty: l.qty })),
          consent: { analytics: Boolean(consent?.analytics), marketing: Boolean(consent?.marketing) },
          attribution: attributionForOrder(consent),
          fbp: consent?.marketing ? cookie("_fbp") : undefined,
          fbc: consent?.marketing ? cookie("_fbc") : undefined,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        // 4xx = поръчката НЕ е създадена → нов ключ за следващия опит; 5xx = неизвестно → същият ключ (без дубликат)
        if (r.status < 500) {
          idem.current = crypto.randomUUID();
          sessionStorage.setItem("lz-idem", idem.current);
        }
        setErrors(j.fieldErrors ?? {});
        setFormError(j.error ?? "Възникна грешка. Опитайте отново.");
        const first = Object.keys(j.fieldErrors ?? {})[0];
        if (first) document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        setSending(false);
        return;
      }
      sessionStorage.removeItem("lz-idem");
      if (j.redirect) {
        window.location.href = j.redirect;
        return;
      }
      clear();
      router.push(`/porachka/uspeshna?t=${encodeURIComponent(j.token)}`);
    } catch {
      setFormError("Няма връзка със сървъра. Проверете интернета и опитайте отново — поръчката няма да бъде дублирана.");
      setSending(false);
    }
  };

  if (!mounted) return <div className="min-h-[60vh]" />;

  if (cancelToken && !lines.length)
    return (
      <div className="shell flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-display-m">Плащането не беше завършено</h1>
        <p className="mt-3 max-w-md text-ink-soft">Поръчката ви е запазена и очаква плащане. Можете да опитате отново.</p>
        {formError && <p className="mt-4 text-sm text-wine" role="alert">{formError}</p>}
        <button type="button" onClick={retryPayment} disabled={sending} className="btn-primary mt-6 h-12 px-8">{sending ? "Пренасочване…" : "Опитай плащането отново"}</button>
      </div>
    );

  if (!lines.length || !q)
    return (
      <div className="shell flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-display-m">Количката е празна</h1>
        <p className="mt-3 text-ink-soft">Изберете пакет LoveZone, за да продължите.</p>
        <Link href="/#produkt" className="btn-primary mt-6 h-12 px-8">Към продукта</Link>
      </div>
    );

  const c = shipping.carriers[carrier];
  const afterDiscount = q.subtotalMinor - q.discountMinor;
  const free = shipping.freeOverMinor !== null && afterDiscount >= shipping.freeOverMinor;
  const anySoldOut = lines.some((l) => l.soldOut);
  const salesOff = !store.salesEnabled || anySoldOut;

  return (
    <form onSubmit={submit} noValidate className="shell pb-10 pt-6 md:grid md:grid-cols-[1fr_420px] md:gap-16 md:pt-12 lg:grid-cols-[1fr_460px]">
      <div className="-mx-5 mb-6 border-b border-cream-line bg-cream-deep px-5 md:hidden">
        <button type="button" onClick={() => setSummaryOpen((v) => !v)} className="flex w-full items-center justify-between py-4 text-sm" aria-expanded={summaryOpen} aria-controls="m-summary">
          <span className="text-wine underline decoration-gold underline-offset-4">{summaryOpen ? "Скрий" : "Покажи"} поръчката</span>
          <span className="font-serif text-xl tabular-nums">{formatMoney(q.totalMinor)}</span>
        </button>
        <div id="m-summary" className={`grid transition-[grid-template-rows] duration-300 ease-calm ${summaryOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className="overflow-hidden">
            <SummaryLines lines={lines} onQty={setQty} />
            <div className="pb-4"><SummaryTotals t={q} promoLabel={promo?.label} /></div>
          </div>
        </div>
      </div>

      <div>
        <h1 className="text-[2.1rem] leading-tight md:text-display-l">Завършете поръчката</h1>
        <p className="mt-2 text-sm text-ink-soft">Една стъпка — без регистрация.</p>

        {cancelToken && (
          <div className="mt-6 border-l-2 border-gold bg-cream-deep px-4 py-3 text-sm">
            Плащането с карта не беше завършено. <button type="button" onClick={retryPayment} className="link">Опитай плащането отново</button> или направете нова поръчка.
          </div>
        )}
        {salesOff && <p role="alert" className="mt-6 border-l-2 border-wine bg-wine-light px-4 py-3 text-sm text-wine">{anySoldOut ? "Някой от продуктите в количката временно е изчерпан. Премахнете го, за да продължите." : "Онлайн поръчките временно не са активни."}</p>}
        {formError && <p role="alert" className="mt-6 border-l-2 border-wine bg-wine-light px-4 py-3 text-sm text-wine">{formError}</p>}

        <section className="mt-8 space-y-4" aria-labelledby="k-h">
          <h2 id="k-h" className="eyebrow font-sans">1 · Данни за контакт</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Име" error={err("firstName")}>
              <input name="firstName" className="field" autoComplete="given-name" value={f.firstName} onChange={set("firstName")} aria-invalid={Boolean(err("firstName"))} required />
            </Field>
            <Field label="Фамилия" error={err("lastName")}>
              <input name="lastName" className="field" autoComplete="family-name" value={f.lastName} onChange={set("lastName")} aria-invalid={Boolean(err("lastName"))} required />
            </Field>
          </div>
          <Field label="Телефон" error={err("phone")} hint="За връзка с куриера.">
            <input name="phone" type="tel" inputMode="tel" className="field" autoComplete="tel" placeholder="08X XXX XXXX" value={f.phone} onChange={set("phone")} aria-invalid={Boolean(err("phone"))} required />
          </Field>
          <Field label={payment === "card" ? "Имейл" : "Имейл (препоръчително)"} error={err("email")} hint="За потвърждение на поръчката и линк за проследяване.">
            <input name="email" type="email" inputMode="email" className="field" autoComplete="email" value={f.email} onChange={set("email")} aria-invalid={Boolean(err("email"))} />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-ink-soft">
            <input name="remind" type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-wine" />
            <span>Искам да получа напомняне по имейл, ако не завърша поръчката. (Можете да се откажете по всяко време.)</span>
          </label>
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" value={f.website} onChange={set("website")} aria-hidden />
        </section>

        <section className="mt-10 space-y-4" aria-labelledby="d-h">
          <h2 id="d-h" className="eyebrow font-sans">2 · Доставка</h2>
          {acc && acc.addresses.length > 0 && (
            <select className="field" aria-label="Запазени адреси" defaultValue="" onChange={(e) => applyAddr(e.target.value)}>
              <option value="">Изберете запазен адрес…</option>
              {acc.addresses.map((a) => <option key={a.id} value={a.id}>{a.carrier === "econt" ? "Еконт" : "Спиди"} · {a.deliveryType === "office" ? a.officeName : `${a.city}, ${a.address}`}</option>)}
            </select>
          )}
          <Choice
            name="carrier"
            legend="Куриер"
            value={carrier}
            onChange={(v) => {
              setCarrier(v);
              setOffice(null);
            }}
            options={(["econt", "speedy"] as const).filter((k) => shipping.carriers[k].enabled).map((k) => ({ value: k, title: k === "econt" ? "Еконт" : "Спиди" }))}
          />
          <Choice
            name="deliveryType"
            legend="Къде да доставим"
            value={deliveryType}
            onChange={setDeliveryType}
            cols={1}
            options={[
              { value: "office", title: "До офис или автомат", note: shipping.transitText, aside: free ? "Безплатно" : formatMoney(c.officeMinor) },
              { value: "address", title: "До адрес", note: shipping.transitText, aside: free ? "Безплатно" : formatMoney(c.addressMinor) },
            ]}
          />
          <FreeShippingMeter amountMinor={afterDiscount} />
          {deliveryType === "office" ? (
            <OfficePicker carrier={carrier} value={office} onChange={(v) => setOffice(v)} error={err("officeName")} />
          ) : (
            <>
              <div className="grid grid-cols-[1fr_120px] gap-3">
                <Field label="Населено място" error={err("city")}>
                  <input name="city" className="field" autoComplete="address-level2" value={f.city} onChange={set("city")} aria-invalid={Boolean(err("city"))} />
                </Field>
                <Field label="Пощ. код" error={err("postcode")}>
                  <input name="postcode" inputMode="numeric" maxLength={4} className="field" autoComplete="postal-code" value={f.postcode} onChange={set("postcode")} />
                </Field>
              </div>
              <Field label="Улица и номер" error={err("address")}>
                <input name="address" className="field" autoComplete="street-address" value={f.address} onChange={set("address")} aria-invalid={Boolean(err("address"))} />
              </Field>
              <Field label="Блок, вход, етаж, ап. / указания (по желание)">
                <input name="addressNote" className="field" value={f.addressNote} onChange={set("addressNote")} />
              </Field>
            </>
          )}
          <label className="flex cursor-pointer items-start gap-3 rounded-soft border border-cream-line bg-cream-deep p-4">
            <input type="checkbox" checked={discreet} onChange={(e) => setDiscreet(e.target.checked)} className="mt-0.5 h-5 w-5 accent-wine" />
            <span className="text-sm leading-5">
              <span className="font-medium">Неутрална опаковка без лого</span>
              <span className="block text-ink-mute">Без допълнително заплащане. Данните на подателя присъстват, както изисква куриерът.</span>
            </span>
          </label>
        </section>

        <section className="mt-10 space-y-4" aria-labelledby="p-h">
          <h2 id="p-h" className="eyebrow font-sans">3 · Плащане</h2>
          <Choice
            name="payment"
            legend="Начин на плащане"
            value={payment}
            onChange={setPayment}
            cols={1}
            options={[
              { value: "cod", title: "Наложен платеж", note: "Плащате на куриера при получаване", aside: shipping.codFeeMinor ? `+${formatMoney(shipping.codFeeMinor)}` : undefined },
              { value: "card", title: "Банкова карта", note: "Сигурно плащане на страницата на платежния оператор" },
            ]}
          />
          <div>
            <label htmlFor="promo" className="label">Промо код</label>
            <div className="flex gap-2">
              <input id="promo" className="field uppercase" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyPromo())} />
              <button type="button" onClick={applyPromo} className="btn-secondary h-field shrink-0 px-5 text-sm">Приложи</button>
            </div>
            {(promoMsg || err("discountCode")) && <p className={`mt-1.5 text-xs ${promo && !err("discountCode") ? "text-ink-soft" : "text-wine"}`} role="status">{err("discountCode") ?? promoMsg}</p>}
          </div>
          <Field label="Бележка към поръчката (по желание)">
            <textarea name="notes" rows={2} className="field h-auto py-3" value={f.notes} onChange={set("notes")} />
          </Field>
        </section>

        <div className="mt-8 md:hidden"><SummaryTotals t={q} promoLabel={promo?.label} /></div>

        <div className="mt-8 space-y-3 text-sm leading-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input name="terms" type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-wine" aria-invalid={Boolean(err("terms"))} />
            <span>Приемам <Link href="/obshti-usloviya" target="_blank" className="link">Общите условия</Link> и съм запознат/а с <Link href="/poveritelnost" target="_blank" className="link">Политиката за поверителност</Link>.</span>
          </label>
          {err("terms") && <p className="text-xs text-wine" role="alert">{err("terms")}</p>}
          <label className="flex cursor-pointer items-start gap-3">
            <input name="adult" type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-wine" aria-invalid={Boolean(err("adult"))} />
            <span>Потвърждавам, че съм навършил/а 18 години.</span>
          </label>
          {err("adult") && <p className="text-xs text-wine" role="alert">{err("adult")}</p>}
          <label className="flex cursor-pointer items-start gap-3 text-ink-soft">
            <input name="marketing" type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-wine" />
            <span>Искам да получавам новини и оферти по имейл (по желание, можете да се откажете по всяко време).</span>
          </label>
        </div>

        {acc && (
          <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-ink-soft">
            <input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-wine" />
            <span>Запази адреса за следващи поръчки в акаунта ми.</span>
          </label>
        )}
        <button type="submit" disabled={sending || salesOff} aria-busy={sending} className="btn-primary mt-6 h-14 w-full text-base">
          {sending ? "Изпращане…" : payment === "card" ? `Поръчка със задължение за плащане · ${formatMoney(q.totalMinor)}` : `Поръчка със задължение за плащане · ${formatMoney(q.totalMinor)}`}
        </button>
        <p className="mt-3 text-center text-xs text-ink-mute">{payment === "card" ? "Ще бъдете пренасочени към защитената страница на платежния оператор." : "Плащате на куриера при получаване."}</p>
      </div>

      <aside className="hidden md:block">
        <div className="sticky top-8 bg-cream-deep p-8">
          <h2 className="font-serif text-2xl">Вашата поръчка</h2>
          <div className="mt-2"><SummaryLines lines={lines} onQty={setQty} /></div>
          <SummaryTotals t={q} promoLabel={promo?.label} />
          <ul className="mt-8 space-y-4 border-t border-cream-line pt-6">
            {[
              ["Неутрална опаковка", "Без лого и без изображения на продукта."],
              ["Сигурно плащане", "Наложен платеж или карта при платежния оператор. Не съхраняваме данни за карти."],
              ["14 дни право на отказ", "Подробности в „Връщане и замяна“."],
            ].map(([h, p]) => (
              <li key={h} className="border-l border-gold pl-4">
                <p className="text-sm font-medium">{h}</p>
                <p className="mt-0.5 text-xs leading-5 text-ink-soft">{p}</p>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </form>
  );
}

export function CheckoutForm() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <CheckoutInner />
    </Suspense>
  );
}
