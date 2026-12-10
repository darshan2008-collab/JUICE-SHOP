"use client";

import { useEffect, useRef } from "react";
import { Stage } from "@/components/Stage";
import { RIG, clamp01 } from "@/lib/rig";
import { selectActiveBeer, useStore } from "@/store/useStore";

export function DiveSection() {
  const active = useStore(selectActiveBeer);
  const copyRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let wasActive = false;
    const tick = () => {
      const dive = RIG.dive;
      const isActive = dive > 0.001 && RIG.spot < 0.99;
      if (isActive || wasActive) {
        wasActive = isActive;
        const spotFade = 1 - clamp01((RIG.spot - 0.1) / 0.5);
        if (copyRef.current) {
          const op = clamp01((dive - 0.35) / 0.35) * spotFade;
          copyRef.current.style.opacity = op.toFixed(3);
          copyRef.current.style.transform = `translate3d(0, ${(1 - clamp01((dive - 0.35) / 0.35)) * 24}px, 0)`;
        }
        if (hintRef.current) {
          const hop = (1 - clamp01(dive * 3.5)) * spotFade;
          hintRef.current.style.opacity = hop.toFixed(3);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <Stage
      id="dive"
      height="300vh"
      back={
        <div className="dive-back">
          <div className="dive-giant" data-vskew>
            <span className="dive-word ink-masked">DIVE</span>
            <span className="dive-in">in.</span>
          </div>
        </div>
      }
      front={
        <div className="dive-front">
          <span className="section-tag">(01) DIVE IN</span>

          <div ref={copyRef} className="dive-copy" style={{ opacity: 0 }}>
            <p className="dive-kicker">crisp · sparkling · ice-cold —</p>
            <h2 className="dive-title">
              <span className="display-type">CHILLED TO ZERO</span>
              <span className="dive-title-italic">fizz that never quits</span>
            </h2>
            <p className="dive-body">
              High-pressure carbonation locked in the moment it&apos;s canned. Crack open a{" "}
              {active.name} and feel that sharp, sparkling rush from the very first sip.
            </p>
          </div>

          <div ref={hintRef} className="dive-hint">
            <span>keep going, it&apos;s rising</span>
            <span className="dive-drip" aria-hidden="true" />
          </div>
        </div>
      }
    />
  );
}
