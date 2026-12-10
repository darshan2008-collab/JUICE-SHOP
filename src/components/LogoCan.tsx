"use client";

import { useEffect, useId, useRef } from "react";
import { RIG, damp } from "@/lib/rig";

type LogoCanProps = {
  size?: number;
  className?: string;
  liquidLevel?: number; // 0..1 (1 = full)
  canTilt?: number;
  amp?: number;
  kickTrigger?: number;
  pourProgress?: number; // 0..1 brand colour pour down
  tabAngle?: number; // degrees
  showWordmark?: boolean;
};

const INITIAL_BUBBLES = Array.from({ length: 9 }, (_, i) => ({
  x: 18 + ((i * 11) % 34),
  y: 25 + ((i * 17) % 52),
  r: 1.2 + (i % 3) * 0.65,
  speed: 16 + (i % 5) * 5.5,
  wobble: i * 1.1,
}));

export function LogoCan({
  size = 44,
  className = "",
  liquidLevel = 0.72,
  canTilt = 0,
  amp = 4.5,
  kickTrigger = 0,
  pourProgress = 1,
  tabAngle = 22,
  showWordmark = true,
}: LogoCanProps) {
  const uid = useId().replace(/:/g, "");
  const pathARef = useRef<SVGPathElement>(null);
  const pathBRef = useRef<SVGPathElement>(null);
  const bubblesRef = useRef<SVGGElement>(null);

  const simRef = useRef({
    slope: 0,
    slopeVel: 0,
    level: liquidLevel,
    targetLiquidLevel: liquidLevel,
    kick: 0,
    phase: 0,
    amp,
    canTilt,
    bubbles: INITIAL_BUBBLES.map((b) => ({ ...b })),
  });

  useEffect(() => {
    simRef.current.targetLiquidLevel = liquidLevel;
    simRef.current.amp = amp;
    simRef.current.canTilt = canTilt;
  }, [amp, canTilt, liquidLevel]);

  useEffect(() => {
    if (kickTrigger > 0) {
      simRef.current.kick = Math.min(10, simRef.current.kick + 6);
    }
  }, [kickTrigger]);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const s = simRef.current;
      s.phase += dt;

      const targetSlope =
        Math.tan((-s.canTilt * Math.PI) / 180) + Math.max(-0.22, Math.min(0.22, RIG.vel * -0.00006));
      s.slopeVel += (targetSlope - s.slope) * 70 * dt - s.slopeVel * 6 * dt;
      s.slope += s.slopeVel * dt;
      s.kick *= Math.exp(-2.2 * dt);

      const targetY = 82 - s.targetLiquidLevel * 56;
      s.level = damp(s.level, targetY, 5, dt);

      const waveAmp = s.amp + s.kick + Math.min(9, Math.abs(s.slopeVel) * 12);

      const buildWavePath = (freq: number, phaseMul: number, ampMul: number) => {
        const pts: string[] = [];
        for (let x = 10; x <= 60; x += 5) {
          const dx = x - 35;
          const y =
            s.level +
            s.slope * dx +
            waveAmp * ampMul * Math.sin(x * freq + s.phase * phaseMul);
          pts.push(`${x === 10 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
        }
        pts.push("L60,92 L10,92 Z");
        return pts.join(" ");
      };

      if (pathARef.current) pathARef.current.setAttribute("d", buildWavePath(0.16, 2.3, 1));
      if (pathBRef.current) pathBRef.current.setAttribute("d", buildWavePath(0.21, -2.3, 0.6));

      if (bubblesRef.current) {
        const children = bubblesRef.current.children;
        for (let i = 0; i < s.bubbles.length && i < children.length; i++) {
          const b = s.bubbles[i];
          b.y -= b.speed * dt;
          if (b.y < s.level + 2) {
            b.y = 86;
          }
          const bx = b.x + Math.sin(s.phase * 3 + b.wobble) * 1.6;
          const el = children[i] as SVGCircleElement;
          el.setAttribute("cx", bx.toFixed(1));
          el.setAttribute("cy", b.y.toFixed(1));
          const fade = Math.max(0, Math.min(1, (b.y - s.level) / 14));
          el.setAttribute("opacity", (0.7 * fade).toFixed(2));
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const clipId = `can-clip-${uid}`;
  const pourHeight = Math.max(0, Math.min(1, pourProgress)) * 74;

  return (
    <svg
      viewBox="0 0 70 96"
      width={size}
      height={Math.round((size * 96) / 70)}
      className={className}
      style={{ overflow: "visible" }}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M16,18 L20,12 L50,12 L54,18 L54,82 Q54,87 48,87 L22,87 Q16,87 16,82 Z" />
        </clipPath>
      </defs>

      {/* Pull tab */}
      <g transform={`translate(35, 11) rotate(${-tabAngle})`}>
        <rect x="-5" y="-5" width="12" height="5" rx="2.5" fill="#d8d2c8" stroke="#16120e" strokeWidth="1.4" />
      </g>

      {/* Clipped body contents */}
      <g clipPath={`url(#${clipId})`}>
        {/* Paper base */}
        <rect x="14" y="10" width="42" height="80" fill="#f2ece1" />

        {/* Brand colour pour-down */}
        <rect x="14" y="13" width="42" height={pourHeight} fill="var(--accent, #d23a22)" opacity="0.92" />

        {/* Two wavy cream-gold liquid layers */}
        <path ref={pathBRef} fill="#f2c464" opacity="0.55" />
        <path ref={pathARef} fill="#f8df9c" opacity="0.82" />

        {/* 9 rising bubbles */}
        <g ref={bubblesRef}>
          {INITIAL_BUBBLES.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#fff7e6" />
          ))}
        </g>

        {/* White shine bar */}
        <rect x="20" y="19" width="3.5" height="62" rx="1.75" fill="#ffffff" opacity="0.32" />

        {/* Top lid strip & bottom band */}
        <rect x="14" y="12" width="42" height="5.5" fill="#dfd9cf" />
        <rect x="14" y="81.5" width="42" height="5.5" fill="#dfd9cf" />
      </g>

      {/* Can outline */}
      <path
        d="M16,18 L20,12 L50,12 L54,18 L54,82 Q54,87 48,87 L22,87 Q16,87 16,82 Z"
        fill="none"
        stroke="#16120e"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <line x1="16" y1="18" x2="54" y2="18" stroke="#16120e" strokeWidth="1.6" />

      {/* Sticker wordmark "TN47" / "JUICE" */}
      {showWordmark ? (
        <g textAnchor="middle" fontFamily="var(--font-logo), sans-serif" fontWeight="700">
          <text
            x="35"
            y="49"
            fontSize="14.5"
            letterSpacing="-0.4"
            stroke="#f2ece1"
            strokeWidth="4.5"
            strokeLinejoin="round"
            paintOrder="stroke"
            fill="var(--accent, #d23a22)"
          >
            TN47
          </text>
          <text
            x="35"
            y="63"
            fontSize="11"
            letterSpacing="0.2"
            stroke="#f2ece1"
            strokeWidth="3.8"
            strokeLinejoin="round"
            paintOrder="stroke"
            fill="#d99a26"
          >
            JUICE
          </text>
        </g>
      ) : null}
    </svg>
  );
}
