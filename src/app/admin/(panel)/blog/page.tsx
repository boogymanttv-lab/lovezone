import Link from "next/link";
import { sql } from "@/lib/db/client";
import { requireAdmin } from "@/lib/auth/session";
import { Badge, Flash, LinkBtn, PageHead, Table, td } from "@/components/admin/ui";

const day = (d: string | Date) => new Date(d).toLocaleDateString("bg-BG", { timeZone: "Europe/Sofia" });

export default async function BlogAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin("content.manage");
  const sp = await searchParams;
  const rows = await sql()`select id, slug, title, status, published_at, updated_at from blog_posts order by coalesce(published_at, created_at) desc`;
  return (
    <>
      <PageHead title="Блог" sub="Статиите помагат на SEO: пишете за въпросите, които хората търсят в Google. Публикуват се само статии със статус „Публикувана“." actions={<LinkBtn href="/admin/blog/new" variant="primary">Нова статия</LinkBtn>} />
      <Flash ok={sp.ok} err={sp.err} />
      <Table head={["Заглавие", "Адрес", "Статус", "Публикувана", "Обновена"]} empty={!rows.length}>
        {rows.map((r) => {
          const live = r.status === "published" && r.published_at && new Date(r.published_at as string) <= new Date();
          const scheduled = r.status === "published" && !live;
          return (
            <tr key={r.id as string}>
              <td className={td}><Link href={`/admin/blog/${r.id}`} className="font-medium text-wine underline">{r.title as string}</Link></td>
              <td className={td}>{live ? <a href={`/blog/${r.slug}`} target="_blank" className="underline">/blog/{r.slug as string}</a> : <span className="text-ink-mute">/blog/{r.slug as string}</span>}</td>
              <td className={td}><Badge tone={live ? "green" : scheduled ? "gold" : "gray"}>{live ? "Публикувана" : scheduled ? "Планирана" : "Чернова"}</Badge></td>
              <td className={td}>{r.published_at ? day(r.published_at as string) : "—"}</td>
              <td className={td}>{day(r.updated_at as string)}</td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
