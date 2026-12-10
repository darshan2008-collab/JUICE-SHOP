"use client";

import { useEffect, useMemo, useRef } from "react";
import { Stage } from "@/components/Stage";
import { RIG, clamp01, damp } from "@/lib/rig";
import { selectActiveBeer, useStore } from "@/store/useStore";

function buildSplatPath(seed: number): string {
  const pts = 180;
  const spikes = Array.from({ length: 9 }, (_, i) => ({
    angle: ((i * 1.37 + seed) % (Math.PI * 2)),
    amp: 12 + ((i * 19 + seed * 7) % 24),
    width: 0.12 + ((i * 5) % 8) * 0.02,
  }));

  const coords: string[] = [];
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    let r = 88 + Math.sin(a * 3 + seed) * 6;
    for (const s of spikes) {
      let da = Math.abs(a - s.angle);
      if (da > Math.PI) da = Math.PI * 2 - da;
      r += s.amp * Math.exp(-(da * da) / (2 * s.width * s.width));
    }
    const x = 140 + Math.cos(a) * r;
    const y = 140 + Math.sin(a) * r;
    coords.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  coords.push("Z");
  return coords.join(" ");
}

function isLightColor(hex: string): boolean {
  const c = hex.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16) || 0;
  const g = parseInt(c.slice(2, 4), 16) || 0;
  const b = parseInt(c.slice(4, 6), 16) || 0;
  return (r * 299 + g * 587 + b * 114) / 1000 > 145;
}

export function FlavourSection() {
  const active = useStore(selectActiveBeer);
  const splatRefs = useRef<(HTMLDivElement | null)[]>([]);
  const windValRef = useRef<HTMLSpanElement>(null);
  const windBarRef = useRef<HTMLDivElement>(null);
  const giantRef = useRef<HTMLDivElement>(null);

  const splatPaths = useMemo(
    () => [buildSplatPath(1.1), buildSplatPath(2.7), buildSplatPath(4.3)],
    [],
  );

  useEffect(() => {
    let raf = 0;
    let wind = 1;
    let lastUpdate = 0;
    let wasActive = false;

    const tick = (now: number) => {
      const b = RIG.burst;
      const orbit = RIG.orbit;
      const isActive = b > 0.002 || orbit > 0.002;
      if (!isActive && !wasActive) {
        raf = requestAnimationFrame(tick);
        return;
      }
      wasActive = isActive;

      if (giantRef.current) {
        const dx = -orbit * 36;
        giantRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, 0, 0)`;
        giantRef.current.style.setProperty("--flavour-wdth", String(Math.round(92 + orbit * 22)));
      }

      splatRefs.current.forEach((el, idx) => {
        if (!el) return;
        const p = clamp01((b - idx * 0.14) / 0.45);
        const s = 0.5 + 0.5 * p;
        el.style.opacity = p.toFixed(3);
        el.style.transform = `scale(${s.toFixed(3)})`;
      });

      const targetWind = 1 + Math.min(2.6, Math.abs(RIG.vel) / 650);
      wind = damp(wind, targetWind, targetWind > wind ? 5 : 1.4, 0.016);

      if (now - lastUpdate > 66) {
        lastUpdate = now;
        const val = wind * 24.4 + (Math.random() - 0.5) * 0.6;
        if (windValRef.current) windValRef.current.textContent = val.toFixed(1);
        if (windBarRef.current) {
          windBarRef.current.style.width = `${Math.min(100, (val / 85) * 100).toFixed(1)}%`;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const leadUnit = (active.ingredients[0]?.name ?? "HOPS").toUpperCase() + "S / SEC";

  return (
    <Stage
      id="flavour"
      height="240vh"
      back={
        <div className="flavour-back">
          <div ref={giantRef} className="flavour-giant display-type ink-masked" data-vskew>
            FLAVOUR
          </div>
        </div>
      }
      front={
        <div className="flavour-front">
          <span className="section-tag">(03) ON THE PALATE</span>

          {/* Top-right aside */}
          <div className="flavour-aside">
            <h3 className="flavour-aside-title">
              <span className="display-type">TASTES</span>{" "}
              <span className="flavour-aside-italic">like</span>
            </h3>
            <p className="flavour-aside-body">
              {active.tastingNotes.map((n) => n.title.toLowerCase()).join(", ")}. Built to be
              crushed cold, but it rewards a slow sip too.
            </p>
            <p className="flavour-pour-at">pour at {active.servingTempC}°C →</p>
          </div>

          {/* Three Ink Splats */}
          {active.tastingNotes.map((note, idx) => {
            const light = isLightColor(note.color);
            return (
              <div
                key={note.title}
                ref={(el) => {
                  splatRefs.current[idx] = el;
                }}
                className={`flavour-splat splat-${idx}`}
                style={{ color: light ? "#16120e" : "#f2ece1" }}
              >
                <svg viewBox="0 0 280 280" className="flavour-splat-svg" aria-hidden="true">
                  <path d={splatPaths[idx]} fill={note.color} />
                  <circle cx="42" cy="48" r="5" fill={note.color} />
                  <circle cx="235" cy="58" r="4" fill={note.color} />
                  <circle cx="225" cy="232" r="6" fill={note.color} />
                  <circle cx="54" cy="222" r="4.5" fill={note.color} />
                </svg>
                <div className="flavour-splat-copy">
                  <p className="flavour-splat-title">{note.title}</p>
                  <p className="flavour-splat-text">{note.text}</p>
                </div>
              </div>
            );
          })}

          {/* Bottom-centre Wind Speed Gauge */}
          <div className="flavour-gauge">
            <div className="flavour-gauge-row">
              <span className="flavour-gauge-label">WIND SPEED</span>
              <span ref={windValRef} className="flavour-gauge-val">24.4</span>
              <span className="flavour-gauge-label">{leadUnit}</span>
            </div>
            <div className="flavour-gauge-track">
              <div ref={windBarRef} className="flavour-gauge-fill" />
            </div>
          </div>
        </div>
      }
    />
  );
}
