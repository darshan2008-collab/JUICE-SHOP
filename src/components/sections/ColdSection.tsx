"use client";

import { useEffect, useRef } from "react";
import { Stage } from "@/components/Stage";
import { RIG, clamp01, lerp } from "@/lib/rig";
import { selectActiveBeer, useStore } from "@/store/useStore";

export function ColdSection() {
  const active = useStore(selectActiveBeer);
  const roomRef = useRef<HTMLDivElement>(null);
  const row1Ref = useRef<HTMLDivElement>(null);
  const row2Ref = useRef<HTMLDivElement>(null);
  const tempRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    let lastKey = "";
    const tick = () => {
      const clip = RIG.coldClip;
      const fizz = RIG.fizz;
      const frost = RIG.frost;
      const key = `${clip.toFixed(3)}|${fizz.toFixed(3)}|${frost.toFixed(3)}`;
      if (key !== lastKey) {
        lastKey = key;
        if (roomRef.current) {
          const pct = clip * 78;
          roomRef.current.style.clipPath = `circle(${pct.toFixed(2)}% at 50% 50%)`;
        }

        if (row1Ref.current) {
          row1Ref.current.style.transform = `translate3d(${(-fizz * 18).toFixed(2)}%, 0, 0)`;
        }
        if (row2Ref.current) {
          row2Ref.current.style.transform = `translate3d(${(fizz * 18 - 18).toFixed(2)}%, 0, 0)`;
        }

        if (tempRef.current) {
          const temp = Math.round(lerp(24, active.servingTempC, clamp01(frost * 1.15)));
          tempRef.current.textContent = String(temp);
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active.servingTempC]);

  return (
    <Stage
      id="cold"
      height="230vh"
      back={
        <div ref={roomRef} className="cold-back">
          <div className="cold-glow" />
          <div className="cold-marquee-wrap">
            <div ref={row1Ref} className="cold-marquee cold-marquee-accent">
              <span>CRACK ✦ POUR ✦ <em>repeat</em> ✦ CRACK ✦ POUR ✦ <em>repeat</em> ✦</span>
            </div>
            <div ref={row2Ref} className="cold-marquee cold-marquee-outline">
              <span>{active.name.toUpperCase()} ✦ ICE <em>cold</em> ✦ {active.name.toUpperCase()} ✦ ICE <em>cold</em> ✦</span>
            </div>
          </div>
        </div>
      }
      front={
        <div className="cold-front">
          <span className="section-tag is-dark">(04) SERVED ICE COLD</span>

          <div className="cold-temp">
            <span ref={tempRef} className="cold-temp-num">24</span>
            <sup className="cold-temp-unit">°C</sup>
          </div>

          <div className="cold-copy">
            <h2 className="cold-title">
              <span className="display-type">CHILLED TO PERFECTION.</span>
              <span className="cold-title-italic">Never flat.</span>
            </h2>
            <p className="cold-body">
              Every can is chilled right down to its sweet spot so the carbonation bites sharp
              and stays lively from the first crack to the last drop.
            </p>
          </div>
        </div>
      }
    />
  );
}
