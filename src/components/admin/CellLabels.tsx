"use client";
import { useEffect, useRef } from "react";

// На телефон таблицата става списък от карти — всяка клетка получава заглавието на колоната си.
export function CellLabels({ head }: { head: string[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.parentElement;
    if (!root) return;
    const apply = () => {
      root.querySelectorAll("tbody tr").forEach((tr) => {
        Array.from(tr.children).forEach((td, i) => {
          if (!td.hasAttribute("data-label")) td.setAttribute("data-label", head[i] ?? "");
        });
      });
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [head]);
  return <span ref={ref} hidden />;
}
