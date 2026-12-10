"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { LogoCan } from "@/components/LogoCan";
import { useStore } from "@/store/useStore";

export function Preloader() {
  const ready = useStore((s) => s.ready);
  const entered = useStore((s) => s.entered);
  const setEntered = useStore((s) => s.setEntered);
  const setLogoDone = useStore((s) => s.setLogoDone);

  const [dismissed, setDismissed] = useState(false);
  const [status, setStatus] = useState("Chilling the cans");
  const [phase, setPhase] = useState<"build" | "clink" | "merged">("build");
  const [kick, setKick] = useState(0);
  const [liquidLevel, setLiquidLevel] = useState(0.15);

  const gateRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const logoSlotRef = useRef<HTMLDivElement>(null);
  const leftCanRef = useRef<HTMLDivElement>(null);
  const rightCanRef = useRef<HTMLDivElement>(null);
  const burstRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({
    pct: 0,
    full: false,
    finaleStarted: false,
  });

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      queueMicrotask(() => {
        setLogoDone(true);
        setEntered(true);
        setDismissed(true);
      });
      return;
    }

    const seen = typeof sessionStorage !== "undefined" && sessionStorage.getItem("kh_seen") === "1";
    const pctObj = { v: 0 };

    const tween86 = gsap.to(pctObj, {
      v: 86,
      duration: seen ? 0.9 : 2.1,
      ease: "power2.out",
      onUpdate: () => {
        stateRef.current.pct = pctObj.v;
        if (pctRef.current) pctRef.current.textContent = `${Math.round(pctObj.v)}%`;
        setLiquidLevel(0.15 + (pctObj.v / 100) * 0.72);
      },
    });

    return () => {
      tween86.kill();
    };
  }, [setEntered, setLogoDone]);

  useEffect(() => {
    if (!ready || stateRef.current.finaleStarted) return;
    stateRef.current.finaleStarted = true;

    const seen = typeof sessionStorage !== "undefined" && sessionStorage.getItem("kh_seen") === "1";
    const speed = seen ? 1.8 : 1.0;

    const pctObj = { v: stateRef.current.pct };
    gsap.killTweensOf(pctObj);
    gsap.to(pctObj, {
      v: 100,
      duration: 0.35 / speed,
      ease: "power2.out",
      onUpdate: () => {
        if (pctRef.current) pctRef.current.textContent = `${Math.round(pctObj.v)}%`;
        setLiquidLevel(0.15 + (pctObj.v / 100) * 0.72);
      },
      onComplete: () => {
        if (pctRef.current) {
          gsap.fromTo(pctRef.current, { scale: 1 }, { scale: 1.25, duration: 0.18, yoyo: true, repeat: 1 });
        }
      },
    });

    const runFinale = async () => {
      await document.fonts?.ready;
      setStatus("Cracking one open");
      setKick((k) => k + 1);
      setPhase("clink");

      const tl = gsap.timeline({ defaults: { ease: "power2.inOut" } });

      // Wind up and swing to CLINK
      if (leftCanRef.current && rightCanRef.current) {
        tl.fromTo(
          rightCanRef.current,
          { x: 64, opacity: 0, rotation: 16 },
          { x: 36, opacity: 1, rotation: 14, duration: 0.35 / speed },
          0,
        )
          .to(leftCanRef.current, { x: -24, rotation: -14, duration: 0.35 / speed }, 0)
          .to(leftCanRef.current, { x: -8, rotation: 6, duration: 0.22 / speed, ease: "power3.in" })
          .to(rightCanRef.current, { x: 8, rotation: -6, duration: 0.22 / speed, ease: "power3.in" }, "<")
          .add(() => {
            setStatus("Cheers!");
            setKick((k) => k + 1);
            if (burstRef.current) {
              gsap.fromTo(
                burstRef.current,
                { scale: 0.2, opacity: 1 },
                { scale: 1.5, opacity: 0, duration: 0.45 / speed, ease: "power2.out" },
              );
            }
          })
          .to(leftCanRef.current, { x: 0, rotation: 0, duration: 0.3 / speed, ease: "back.out(2)" })
          .to(
            rightCanRef.current,
            { x: 0, opacity: 0, scale: 0.85, duration: 0.3 / speed, ease: "power2.in" },
            "<",
          );
      }

      tl.add(() => {
        setPhase("merged");
        setLogoDone(true);
        try {
          sessionStorage.setItem("kh_seen", "1");
        } catch {
          // ignore
        }
      });

      // Fly logo from gate to nav slot while wiping gate up
      tl.add(() => {
        setEntered(true);
        const gate = gateRef.current;
        const logoEl = logoSlotRef.current;
        const navSlot = document.getElementById("nav-logo-slot");

        if (gate) {
          gsap.to(gate, {
            clipPath: "inset(0% 0% 100% 0%)",
            duration: 0.95 / speed,
            ease: "expo.inOut",
            onComplete: () => setDismissed(true),
          });
        }

        if (logoEl && navSlot) {
          const from = logoEl.getBoundingClientRect();
          const to = navSlot.getBoundingClientRect();
          const dx = to.left + to.width / 2 - (from.left + from.width / 2);
          const dy = to.top + to.height / 2 - (from.top + from.height / 2);
          const scale = to.width / Math.max(1, from.width);

          gsap.to(logoEl, {
            x: dx,
            y: dy,
            scale,
            rotation: 10,
            duration: 1.15 / speed,
            ease: "expo.inOut",
          });
        }
      }, "+=0.12");
    };

    runFinale();
  }, [ready, setEntered, setLogoDone]);

  // Fallback safety: if scene takes > 3s, mark ready
  useEffect(() => {
    const t = setTimeout(() => {
      if (!useStore.getState().ready) {
        useStore.getState().setReady(true);
      }
    }, 3000);
    return () => clearTimeout(t);
  }, []);

  if (dismissed && entered) return null;

  return (
    <div
      ref={gateRef}
      className="preloader-gate"
      aria-hidden={entered}
      style={{
        clipPath: "inset(0% 0% 0% 0%)",
      }}
    >
      <div className="preloader-center">
        <div ref={logoSlotRef} className="preloader-logo-stage">
          <div ref={leftCanRef} className="preloader-can-wrap">
            <LogoCan size={116} liquidLevel={liquidLevel} kickTrigger={kick} />
          </div>
          <div
            ref={rightCanRef}
            className="preloader-can-wrap preloader-can-twin"
            style={{ opacity: phase === "clink" ? 1 : 0, ["--accent" as string]: "#2457d6" }}
          >
            <LogoCan size={116} liquidLevel={liquidLevel} kickTrigger={kick} />
          </div>
          <div ref={burstRef} className="preloader-clink-burst" aria-hidden="true">
            {Array.from({ length: 10 }).map((_, i) => (
              <span
                key={i}
                style={{ transform: `rotate(${i * 36}deg) translateY(-48px)` }}
              />
            ))}
          </div>
        </div>

        <p className="preloader-pct">
          <span ref={pctRef}>0%</span>
        </p>
        <p className="preloader-status">{status}</p>
      </div>
    </div>
  );
}
