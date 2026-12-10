"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { updateViewSize, VIEW } from "@/lib/view";
import { useStore } from "@/store/useStore";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScroll() {
  const entered = useStore((s) => s.entered);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    updateViewSize();
    const onResize = () => {
      updateViewSize();
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    const onScroll = ({ scroll }: { scroll: number }) => {
      VIEW.y = scroll;
      ScrollTrigger.update();
    };
    lenis.on("scroll", onScroll);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    if (!useStore.getState().entered) {
      lenis.stop();
    } else {
      lenis.start();
    }

    return () => {
      lenisRef.current = null;
      lenis.off("scroll", onScroll);
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    if (entered) {
      lenisRef.current?.start();
    } else {
      lenisRef.current?.stop();
    }
  }, [entered]);

  return null;
}
