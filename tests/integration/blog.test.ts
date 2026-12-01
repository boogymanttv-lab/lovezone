import { beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { resetDb, TEST_URL } from "./setup";

const run = TEST_URL ? describe : describe.skip;

run("блог срещу реален Postgres", () => {
  let repo: typeof import("@/lib/blog/repo");
  let db: postgres.Sql;

  beforeAll(async () => {
    await resetDb();
    repo = await import("@/lib/blog/repo");
    db = postgres(TEST_URL!, { max: 2 });
    await db`insert into blog_posts (slug, title, excerpt, body, status, published_at) values
      ('publikuvana', 'Публикувана', 'e', 'b', 'published', now() - interval '1 day'),
      ('chernova', 'Чернова', 'e', 'b', 'draft', null),
      ('planirana', 'Планирана', 'e', 'b', 'published', now() + interval '3 days'),
      ('po-nova', 'По-нова', 'e', 'b', 'published', now() - interval '1 hour')`;
  });

  it("публично се виждат само публикувани и вече настъпили, най-новите първо", async () => {
    const list = await repo.listPublished();
    expect(list.map((p) => p.slug)).toEqual(["po-nova", "publikuvana"]);
  });

  it("чернова и планирана статия не се отварят по адрес", async () => {
    expect(await repo.getPublished("chernova")).toBeNull();
    expect(await repo.getPublished("planirana")).toBeNull();
    expect((await repo.getPublished("publikuvana"))?.title).toBe("Публикувана");
  });

  it("свързаните статии изключват текущата", async () => {
    expect((await repo.listPublished(3, "po-nova")).map((p) => p.slug)).toEqual(["publikuvana"]);
  });

  it("адресът е уникален и само от латински знаци", async () => {
    await expect(db`insert into blog_posts (slug, title) values ('publikuvana', 'x')`).rejects.toThrow();
    await expect(db`insert into blog_posts (slug, title) values ('Лошо Име', 'x')`).rejects.toThrow();
  });

  it("публичните роли на Supabase нямат достъп до таблицата", async () => {
    const [r] = await db`select relrowsecurity from pg_class where relname = 'blog_posts'`;
    expect(r.relrowsecurity).toBe(true);
  });
});
