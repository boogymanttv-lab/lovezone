"use client";
import { useEffect, useState } from "react";

// true, когато елементът с даденото id е излязъл над видимата област (преминат при скрол)
export function usePassed(id: string) {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPassed(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [id]);
  return passed;
}
