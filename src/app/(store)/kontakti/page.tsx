import { PageIntro } from "@/components/shared/PageIntro";
import { ContactForm } from "@/components/shared/ContactForm";
import { JsonLd } from "@/components/shared/JsonLd";
import { Val } from "@/components/shared/Missing";
import { getStore } from "@/lib/content/store";
import { breadcrumbLd, buildMeta } from "@/lib/seo";


export const generateMetadata = () =>
  buildMeta({
    title: "Контакти и обратна връзка | LoveZone",
    description: "Свържете се с LoveZone по телефон, имейл или чрез формата за контакт. Данни за търговеца, адрес и работно време — отговаряме в рамките на работния ден.",
    path: "/kontakti",
  });

export default async function ContactPage() {
  const { settings } = await getStore();
  const { contact: ct, company: c } = settings;
  return (
    <>
      <JsonLd data={breadcrumbLd("Контакти", "/kontakti")} />
      <PageIntro eyebrow="Контакти" title={<>Тук сме, <span className="italic text-wine">ако имате въпрос</span></>} lead="Пишете ни или се обадете — отговаряме лично в работно време." />
      <div className="shell mt-12 md:grid md:grid-cols-12 md:gap-10">
        <div className="md:col-span-4">
          <dl className="space-y-6 text-[15px]">
            <div><dt className="eyebrow">Телефон</dt><dd className="mt-2 font-serif text-2xl">{ct.phone ? <a href={`tel:${ct.phone.replace(/\s/g, "")}`} className="hover:text-wine">{ct.phone}</a> : <Val v="" label="телефон" />}</dd></div>
            <div><dt className="eyebrow">Имейл</dt><dd className="mt-2 font-serif text-2xl">{ct.email ? <a href={`mailto:${ct.email}`} className="hover:text-wine">{ct.email}</a> : <Val v="" label="имейл" />}</dd></div>
            {ct.viber && <div><dt className="eyebrow">Viber</dt><dd className="mt-2"><a href={ct.viber} className="btn-ghost h-11 px-5 text-sm">Пишете ни във Viber</a></dd></div>}
            <div><dt className="eyebrow">Работно време</dt><dd className="mt-2 text-ink-soft"><Val v={ct.workingHours} label="работно време" /></dd></div>
            <div><dt className="eyebrow">Търговец</dt><dd className="mt-2 text-sm leading-6 text-ink-soft"><Val v={c.legalName} label="фирма" /><br />ЕИК <Val v={c.eik} label="ЕИК" /><br /><Val v={c.address} label="адрес" /></dd></div>
          </dl>
        </div>
        <div className="mt-12 md:col-span-7 md:col-start-6 md:mt-0">
          <ContactForm type="contact" />
        </div>
      </div>
    </>
  );
}
