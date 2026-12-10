"use client";

import { useEffect } from "react";
import { BEERS } from "@/data/beers";
import { useStore } from "@/store/useStore";

export function AccentSync() {
  useEffect(() => {
    const apply = (index: number) => {
      const beer = BEERS[index] ?? BEERS[0];
      const root = document.documentElement;
      root.style.setProperty("--accent", beer.colors.accent);
      root.style.setProperty("--deep", beer.colors.deep);
    };
    apply(useStore.getState().activeIndex);
    const unsub = useStore.subscribe((state, prev) => {
      if (state.activeIndex !== prev.activeIndex) apply(state.activeIndex);
    });
    return unsub;
  }, []);

  return null;
}
