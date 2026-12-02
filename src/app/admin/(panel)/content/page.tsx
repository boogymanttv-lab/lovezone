import { requireAdmin } from "@/lib/auth/session";
import { ImageField } from "@/components/admin/ImageField";
import { loadContent } from "@/lib/content/store";
import { Btn, Card, Flash, Input, PageHead, Textarea } from "@/components/admin/ui";
import { saveBlock } from "./actions";

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Card title={title} className="scroll-mt-6">
      <form id={id} action={saveBlock} className="space-y-3">
        <input type="hidden" name="key" value={id} />
        {children}
        <Btn>Запази</Btn>
      </form>
    </Card>
  );
}

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("content.manage");
  const sp = await searchParams;
  const c = await loadContent();
  return (
    <>
      <PageHead title="Съдържание" sub="Промените се публикуват веднага. Пишете само реални твърдения за продукта." />
      <Flash ok={sp.ok} err={sp.err} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Block id="hero" title="Първи екран">
          <Input label="Надзаглавие" name="eyebrow" defaultValue={c.hero.eyebrow} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Заглавие (начало)" name="title" defaultValue={c.hero.title} />
            <Input label="Акцент (курсив, бордо)" name="accent" defaultValue={c.hero.accent} />
            <Input label="Заглавие (край)" name="titleEnd" defaultValue={c.hero.titleEnd} />
          </div>
          <p className="text-xs text-ink-mute">Краткото описание под заглавието се редактира в „Продукт и пакети“.</p>
        </Block>

        <Block id="trust" title="Лента с доверие">
          <Textarea label="По едно твърдение на ред (до 6)" name="items" rows={5} defaultValue={c.trust.join("\n")} />
        </Block>

        <Block id="benefits" title="Предимства (редакционни секции)">
          {[...c.benefits, ...Array(Math.max(1, 4 - c.benefits.length)).fill(null)].map((b, i) => (
            <fieldset key={i} className="space-y-2 rounded-soft border border-cream-line p-3">
              <legend className="px-1 text-xs text-ink-mute">Секция {i + 1}{b ? "" : " (нова)"}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input label="Надзаглавие" name={`b.${i}.eyebrow`} defaultValue={b?.eyebrow} />
                <Input label="Заглавие" name={`b.${i}.title`} defaultValue={b?.title} />
              </div>
              <Textarea label="Текст" name={`b.${i}.text`} rows={2} defaultValue={b?.text} />
              <div className="grid gap-2 sm:grid-cols-2">
                <ImageField label="Снимка" name={`b.${i}.image`} defaultValue={b?.image} />
                <Input label="Описание на снимката (alt)" name={`b.${i}.alt`} defaultValue={b?.alt} />
              </div>
            </fieldset>
          ))}
          <p className="text-xs text-ink-mute">Изтрийте заглавието, за да премахнете секция.</p>
        </Block>

        <Block id="howItWorks" title="Как се играе">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Заглавие" name="title" defaultValue={c.howItWorks.title} />
            <Input label="Акцент" name="accent" defaultValue={c.howItWorks.accent} />
          </div>
          <Textarea label="Въведение" name="intro" rows={2} defaultValue={c.howItWorks.intro} />
          {[...c.howItWorks.steps, null, null].slice(0, Math.max(c.howItWorks.steps.length + 1, 3)).map((s, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr]">
              <Input label={`Стъпка ${i + 1}`} name={`s.${i}.title`} defaultValue={s?.title} />
              <Input label="Текст" name={`s.${i}.text`} defaultValue={s?.text} />
            </div>
          ))}
        </Block>

        <Block id="specs" title="В кутията (характеристики)">
          <Input label="Заглавие" name="title" defaultValue={c.specs.title} />
          <div className="grid gap-3 sm:grid-cols-2">
            <ImageField label="Снимка" name="image" defaultValue={c.specs.image} />
            <Input label="Alt" name="alt" defaultValue={c.specs.alt} />
          </div>
          <Textarea label="Редове: Характеристика | Стойност" name="rows" rows={7} defaultValue={c.specs.rows.map((r) => r.join(" | ")).join("\n")} hint="Редове със „[ПОПЪЛНЕТЕ…]“ не се показват на сайта." />
        </Block>

        <Block id="discreet" title="Доставка и опаковка">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Заглавие" name="title" defaultValue={c.discreet.title} />
            <Input label="Акцент" name="accent" defaultValue={c.discreet.accent} />
          </div>
          <Textarea label="Точки (по една на ред)" name="points" rows={4} defaultValue={c.discreet.points.join("\n")} hint="Не обещавайте „анонимна“ доставка — данните на подателя присъстват в товарителницата." />
          <div className="grid gap-3 sm:grid-cols-2">
            <ImageField label="Снимка" name="image" defaultValue={c.discreet.image} />
            <Input label="Alt" name="alt" defaultValue={c.discreet.alt} />
          </div>
        </Block>

        <Block id="faq" title="Често задавани въпроси">
          {[...c.faq, null, null].map((q, i) => (
            <fieldset key={i} className="space-y-2 rounded-soft border border-cream-line p-3">
              <Input label={`Въпрос ${i + 1}`} name={`q.${i}.q`} defaultValue={q?.q} />
              <Textarea label="Отговор" name={`q.${i}.a`} rows={2} defaultValue={q?.a} />
            </fieldset>
          ))}
        </Block>

        <Block id="finalCta" title="Финален призив">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Надзаглавие" name="eyebrow" defaultValue={c.finalCta.eyebrow} />
            <Input label="Заглавие" name="title" defaultValue={c.finalCta.title} />
            <Input label="Акцент" name="accent" defaultValue={c.finalCta.accent} />
            <Input label="Бележка под бутона" name="note" defaultValue={c.finalCta.note} />
          </div>
        </Block>
      </div>
    </>
  );
}
