import type { ReactNode } from "react";

// Облекчен markdown за статиите. НЕ приема суров HTML — всичко се рендира като React елементи,
// затова текстът от админ панела не може да вкара скрипт (XSS).
// Поддържа: ## заглавие, ### подзаглавие, - списък, 1. номериран списък, > цитат, --- разделител,
// ![описание](адрес) изображение, **удебелено**, *курсив*, [текст](адрес).

const safeHref = (u: string) => (/^(https?:\/\/|mailto:|\/(?!\/))/i.test(u.trim()) ? u.trim() : null);
const safeImg = (u: string) => (/^(https:\/\/|\/(?!\/))/i.test(u.trim()) ? u.trim() : null);

function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const tok = m[0];
    const key = `${keyPrefix}-${i++}`;
    if (tok.startsWith("**")) out.push(<strong key={key}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("*")) out.push(<em key={key}>{tok.slice(1, -1)}</em>);
    else {
      const [, label, url] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok)!;
      const href = safeHref(url);
      if (!href) out.push(label);
      else if (href.startsWith("/") || href.startsWith("mailto:")) out.push(<a key={key} href={href} className="link">{label}</a>);
      else out.push(<a key={key} href={href} className="link" rel="noopener noreferrer" target="_blank">{label}</a>);
    }
    last = idx + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function renderMarkdown(src: string): ReactNode[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const nodes: ReactNode[] = [];
  let k = 0;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { i++; continue; }
    const key = `b${k++}`;

    if (t.startsWith("### ")) { nodes.push(<h3 key={key} className="mt-10 text-[1.4rem] leading-snug md:text-[1.6rem]">{inline(t.slice(4), key)}</h3>); i++; continue; }
    if (t.startsWith("## ")) { nodes.push(<h2 key={key} className="mt-12 text-[1.8rem] leading-tight md:text-[2.2rem]">{inline(t.slice(3), key)}</h2>); i++; continue; }
    if (/^-{3,}$/.test(t)) { nodes.push(<hr key={key} className="my-10 border-cream-line" />); i++; continue; }

    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(t);
    if (img) {
      const src2 = safeImg(img[2]);
      if (src2) nodes.push(
        <figure key={key} className="my-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src2} alt={img[1]} loading="lazy" className="w-full" />
          {img[1] && <figcaption className="mt-2 text-xs text-ink-mute">{img[1]}</figcaption>}
        </figure>,
      );
      i++; continue;
    }

    if (t.startsWith("> ")) {
      const q: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) q.push(lines[i].trim().replace(/^>\s?/, "")), i++;
      nodes.push(<blockquote key={key} className="my-8 border-l-2 border-gold pl-5 font-serif text-[1.35rem] italic leading-snug">{inline(q.join(" "), key)}</blockquote>);
      continue;
    }

    if (/^[-*] /.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i].trim())) items.push(lines[i].trim().slice(2)), i++;
      nodes.push(<ul key={key} className="my-5 list-disc space-y-2 pl-6">{items.map((x, j) => <li key={j}>{inline(x, `${key}-${j}`)}</li>)}</ul>);
      continue;
    }
    if (/^\d+\. /.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i].trim())) items.push(lines[i].trim().replace(/^\d+\.\s/, "")), i++;
      nodes.push(<ol key={key} className="my-5 list-decimal space-y-2 pl-6">{items.map((x, j) => <li key={j}>{inline(x, `${key}-${j}`)}</li>)}</ol>);
      continue;
    }

    // параграф: до празен ред или начало на друг блок
    const p: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,3} |[-*] |\d+\. |> |-{3,}$|!\[)/.test(lines[i].trim())) p.push(lines[i].trim()), i++;
    if (!p.length) { i++; continue; }
    nodes.push(<p key={key} className="my-5">{inline(p.join(" "), key)}</p>);
  }
  return nodes;
}
