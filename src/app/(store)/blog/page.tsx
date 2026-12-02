import Link from "next/link";
import { PageIntro } from "@/components/shared/PageIntro";
import { BlogCard } from "@/components/shared/BlogCard";
import { JsonLd } from "@/components/shared/JsonLd";
import { listPublished } from "@/lib/blog/repo";
import { breadcrumbLd, buildMeta } from "@/lib/seo";


// Празен блог не се индексира (тънко съдържание)
export async function generateMetadata() {
  const posts = await listPublished(1);
  return buildMeta({
    title: "Блог за двойки — идеи за вечери и игри | LoveZone",
    description: "Идеи за вечери само за двама, въпроси за разговор, подаръци за половинката и съвети как да прекарвате качествено време заедно — от екипа на LoveZone.",
    path: "/blog",
    noindex: posts.length === 0,
  });
}

export default async function BlogIndex() {
  const posts = await listPublished();
  return (
    <>
      <JsonLd data={breadcrumbLd("Блог", "/blog")} />
      <PageIntro
        eyebrow="Блог"
        title={<>Идеи за <span className="neon-text italic">вашата вечер</span></>}
        lead="Практични идеи за двойки: игри, въпроси за разговор и малки ритуали, които ви доближават."
      />
      {posts.length ? (
        <div className="shell mt-10 grid gap-x-8 gap-y-6 md:mt-12 md:grid-cols-3 md:gap-y-12 xl:grid-cols-4">
          {posts.map((p, i) => <BlogCard key={p.id} post={p} priority={i < 3} heading="h2" />)}
        </div>
      ) : (
        <div className="shell mt-12">
          <p className="max-w-xl font-serif text-[1.6rem] italic leading-snug">Подготвяме първите статии. Заповядайте отново скоро.</p>
          <Link href="/produkt" className="btn-ghost mt-8 h-12 px-6 text-sm">Разгледайте играта</Link>
        </div>
      )}
    </>
  );
}
