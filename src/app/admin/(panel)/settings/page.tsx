import { requireAdmin } from "@/lib/auth/session";
import { loadSettings } from "@/lib/content/store";
import { Btn, Card, Check, Flash, Input, PageHead, Select } from "@/components/admin/ui";
import { ImageField } from "@/components/admin/ImageField";
import { saveBrand, saveEffects, saveFooter, saveCompany, saveContact, saveShipping, saveStore } from "./actions";

const eur = (m: number | null) => (m === null ? "" : (m / 100).toFixed(2).replace(".", ","));

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("settings.manage");
  const sp = await searchParams;
  const s = await loadSettings();
  const sh = s.shipping;
  return (
    <>
      <PageHead title="Настройки" />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Магазин">
          <form action={saveStore} className="space-y-3">
            <Select label="Режим" name="mode" defaultValue={s.store.mode}>
              <option value="preview">Предварителен преглед (noindex, банер)</option>
              <option value="live">Публичен (индексира се)</option>
            </Select>
            <Check label="Приемане на поръчки е включено" name="salesEnabled" defaultChecked={s.store.salesEnabled} />
            <Check label="Правните текстове са прегледани и одобрени от юрист" name="legalReviewed" defaultChecked={s.store.legalReviewed} />
            <div className="grid gap-3 sm:grid-cols-3">
              <Input label="Версия на общите условия" name="termsVersion" defaultValue={s.store.termsVersion} />
              <Input label="Версия на политиката за бисквитки" name="consentVersion" defaultValue={s.store.consentVersion} hint="Смяна = банерът се показва отново на всички" />
              <Input label="% код за следваща поръчка (0 = изкл.)" name="nextOrderPercent" type="number" min={0} max={50} defaultValue={s.store.nextOrderPercent} />
            </div>
            <Btn>Запази</Btn>
          </form>
        </Card>

        <Card title="Лого и иконка">
          <form action={saveBrand} className="space-y-4">
            <ImageField label="Лого (горе вляво на сайта)" name="logoUrl" defaultValue={s.brand.logoUrl} hint="Най-добре SVG (остава рязко при всякакъв размер) или PNG/WebP с прозрачен фон. Празно = текстово „LoveZone“." />
            <Input label="Височина на логото (px)" name="logoHeight" type="number" min={20} max={72} defaultValue={s.brand.logoHeight} hint="На телефон се смалява автоматично. Препоръчително 36–56." />
            <ImageField label="Иконка на раздела в браузъра (favicon)" name="faviconUrl" defaultValue={s.brand.faviconUrl} hint="Квадратна снимка, поне 256×256 px. Празно = стандартната." />
            <Btn>Запази</Btn>
          </form>
        </Card>

        <Card title="Празнична украса">
          <form action={saveEffects} className="space-y-3">
            <Check label="Падащ сняг по сайта" name="snow" defaultChecked={s.brand.snow} />
            <p className="text-xs text-ink-mute">Снежинките падат над магазина, без да пречат на кликовете. Не се показват в админа, при поръчката и на хора с включено „намалено движение“.</p>
            <Btn>Запази</Btn>
          </form>
        </Card>

        <Card title="Долен ред на сайта (футър)">
          <form action={saveFooter} className="space-y-3">
            <Input label="Текст за авторски права" name="copyright" defaultValue={s.footer.copyright} hint="Годината се добавя автоматично: „© 2026 …“." />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Създадено от (име)" name="creditName" defaultValue={s.footer.creditName} hint="Празно = не се показва." />
              <Input label="Връзка към създателя (по желание)" name="creditUrl" defaultValue={s.footer.creditUrl} placeholder="https://" />
            </div>
            <p className="text-xs text-ink-mute">Данните на фирмата (ЕИК, адрес) се показват в Контакти, Общите условия и Поверителност — те се редактират в „Търговец“.</p>
            <Btn>Запази</Btn>
          </form>
        </Card>

        <Card title="Търговец (задължително по закон)">
          <form action={saveCompany} className="space-y-3">
            <Input label="Наименование на фирмата" name="legalName" defaultValue={s.company.legalName} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="ЕИК" name="eik" defaultValue={s.company.eik} inputMode="numeric" />
              <Input label="ДДС номер (ако има)" name="vatNumber" defaultValue={s.company.vatNumber} />
            </div>
            <Input label="Седалище и адрес на управление" name="address" defaultValue={s.company.address} />
            <Input label="Управител" name="manager" defaultValue={s.company.manager} />
            <Btn>Запази</Btn>
          </form>
        </Card>

        <Card title="Контакти">
          <form action={saveContact} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Телефон" name="phone" defaultValue={s.contact.phone} />
              <Input label="Имейл" name="email" type="email" defaultValue={s.contact.email} />
              <Input label="Viber линк (viber://chat?number=%2B359…)" name="viber" defaultValue={s.contact.viber} />
              <Input label="Работно време" name="workingHours" defaultValue={s.contact.workingHours} />
              <Input label="Instagram" name="instagram" defaultValue={s.contact.social.instagram} />
              <Input label="Facebook" name="facebook" defaultValue={s.contact.social.facebook} />
              <Input label="TikTok" name="tiktok" defaultValue={s.contact.social.tiktok} />
            </div>
            <Btn>Запази</Btn>
          </form>
        </Card>

        <Card title="Доставка">
          <form action={saveShipping} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[auto_1fr_1fr] sm:items-end">
              <Check label="Еконт" name="econtOn" defaultChecked={sh.carriers.econt.enabled} />
              <Input label="До офис €" name="econtOffice" defaultValue={eur(sh.carriers.econt.officeMinor)} />
              <Input label="До адрес €" name="econtAddress" defaultValue={eur(sh.carriers.econt.addressMinor)} />
              <Check label="Спиди" name="speedyOn" defaultChecked={sh.carriers.speedy.enabled} />
              <Input label="До офис €" name="speedyOffice" defaultValue={eur(sh.carriers.speedy.officeMinor)} />
              <Input label="До адрес €" name="speedyAddress" defaultValue={eur(sh.carriers.speedy.addressMinor)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Безплатна доставка над € (празно = няма)" name="freeOver" defaultValue={eur(sh.freeOverMinor)} />
              <Input label="Такса наложен платеж €" name="codFee" defaultValue={eur(sh.codFeeMinor)} />
              <Input label="Срок за изпращане (текст)" name="handlingText" defaultValue={sh.handlingText} />
              <Input label="Срок за доставка (текст)" name="transitText" defaultValue={sh.transitText} />
            </div>
            <Check label="Потвърждавам, че цените и сроковете отговарят на договора с куриерите" name="confirmed" defaultChecked={sh.confirmed} />
            <fieldset className="space-y-3 rounded-soft border border-cream-line p-3">
              <legend className="px-1 text-xs text-ink-mute">Подател (за товарителници през API)</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Име / фирма" name="sName" defaultValue={sh.sender.name} />
                <Input label="Телефон" name="sPhone" defaultValue={sh.sender.phone} />
                <Input label="Град" name="sCity" defaultValue={sh.sender.city} />
                <Input label="Пощ. код" name="sPostcode" defaultValue={sh.sender.postcode} />
                <Input label="Код на офис за подаване (или празно)" name="sOffice" defaultValue={sh.sender.officeCode} />
                <Input label="Адрес за взимане" name="sAddress" defaultValue={sh.sender.address} />
                <Input label="Тегло на пратката (кг)" name="weight" defaultValue={String(sh.parcelWeightKg).replace(".", ",")} />
              </div>
              <Check label="Автоматично създаване на товарителница след нова поръчка (НП) / платена поръчка (карта)" name="autoCreateWaybill" defaultChecked={sh.autoCreateWaybill} />
            </fieldset>
            <Btn>Запази</Btn>
          </form>
        </Card>
      </div>
    </>
  );
}
