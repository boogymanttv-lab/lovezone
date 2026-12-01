"use client";
import { useEffect } from "react";
import { track } from "@/lib/analytics/client";
import { useSelectedOffer } from "./StoreProvider";

export function ViewItem() {
  const o = useSelectedOffer();
  useEffect(() => {
    track.viewItem(o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
