"use client";

import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { BEERS } from "@/data/beers";
import { flyToCart } from "@/lib/flyToCart";
import { HERO_SLIDER } from "@/lib/heroState";
import { RIG } from "@/lib/rig";
import { useStore, selectActiveBeer } from "@/store/useStore";

const SPATTER_DOTS = Array.from({ length: 56 }, (_, i) => {
  const angle = (i * 137.5 * Math.PI) / 180;
  const rx = ((i * 37) % 100) / 100;
  const ry = ((i * 53) % 100) / 100;
  return {
    left: `${8 + rx * 84}%`,
    top: `${16 + ry * 68}%`,
    size: 3 + (i % 5) * 2.5,
    rot: Math.round((angle * 180) / Math.PI),
    stretch: i % 7 === 0 ? 2.4 : 1,
    delay: (i % 12) * 0.025,
  };
});

export function Hero() {
  const active = useStore(selectActiveBeer);
  const activeIndex = useStore((s) => s.activeIndex);
  const direction = useStore((s) => s.direction);
  const entered = useStore((s) => s.entered);
  const setActive = useStore((s) => s.setActive);
  const nextBeer = useStore((s) => s.nextBeer);

  const trackRef = useRef<HTMLDivElement>(null);
  const washARef = useRef<HTMLDivElement>(null);
  const washBRef = useRef<HTMLDivElement>(null);
  const swipesRef = useRef<HTMLDivElement>(null);
  const spatterRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const prevIndexRef = useRef(0);
  const dragRef = useRef<{ x: number; y: number; down: boolean }>({ x: 0, y: 0, down: false });

  // Entrance after preloader opens
  useEffect(() => {
    if (!entered) return;
    gsap.fromTo(
      RIG,
      { intro: 0 },
      { intro: 1, duration: 2.0, ease: "power3.out" },
    );
  }, [entered]);

  // Choreographed beer switch
  useEffect(() => {
    const prev = prevIndexRef.current;
    if (prev === activeIndex) return;
    prevIndexRef.current = activeIndex;

    const n = BEERS.length;
    let steps = activeIndex - prev;
    if (direction > 0 && steps < 0) steps += n;
    if (direction < 0 && steps > 0) steps -= n;
    if (steps === 0) steps = direction;

    const absSteps = Math.abs(steps);
    const dur = 0.95 + 0.15 * Math.max(0, absSteps - 1);

    // Tween continuous slidePos
    const slideObj = { pos: HERO_SLIDER.slidePos, last: HERO_SLIDER.slidePos };
    gsap.killTweensOf(HERO_SLIDER);
    gsap.to(HERO_SLIDER, {
      slidePos: HERO_SLIDER.slidePos + steps,
      duration: dur,
      ease: "power3.inOut",
      onUpdate: () => {
        const dp = HERO_SLIDER.slidePos - slideObj.last;
        slideObj.last = HERO_SLIDER.slidePos;
        HERO_SLIDER.speed = Math.abs(dp) * 60;
        if (trackRef.current) {
          const frac = ((HERO_SLIDER.slidePos % n) + n) % n;
          const stretch = 1 + Math.min(0.45, HERO_SLIDER.speed * 0.08);
          trackRef.current.style.setProperty("--slide-pos", String(HERO_SLIDER.slidePos));
          trackRef.current.style.setProperty("--slide-stretch", stretch.toFixed(3));
          void frac;
        }
        // Cross-fade backdrop washes by opacity
        const i0 = ((Math.floor(HERO_SLIDER.slidePos) % n) + n) % n;
        const i1 = (i0 + 1) % n;
        const f = HERO_SLIDER.slidePos - Math.floor(HERO_SLIDER.slidePos);
        const smoothF = f * f * (3 - 2 * f);
        if (washARef.current) {
          washARef.current.style.setProperty("--wash-color", BEERS[i0].colors.accent);
        }
        if (washBRef.current) {
          washBRef.current.style.setProperty("--wash-color", BEERS[i1].colors.accent);
          washBRef.current.style.opacity = smoothF.toFixed(3);
        }
      },
      onComplete: () => {
        HERO_SLIDER.speed = 0;
        if (trackRef.current) trackRef.current.style.setProperty("--slide-stretch", "1");
      },
    });

    // Old can drops out, new can rises in
    const oldCan = HERO_SLIDER.cans[prev];
    const newCan = HERO_SLIDER.cans[activeIndex];
    if (oldCan) {
      oldCan.side = -direction;
      gsap.killTweensOf(oldCan);
      gsap.to(oldCan, { off: 1, duration: 0.7, ease: "power3.in" });
    }
    if (newCan) {
      gsap.killTweensOf(newCan);
      if (newCan.off > 0.75) {
        newCan.off = 1;
        newCan.side = direction;
      }
      gsap.to(newCan, { off: 0, duration: 1.15, delay: 0.28, ease: "power4.out" });
    }

    // Swipes & spatter paint-on (GPU compositor-friendly)
    if (swipesRef.current) {
      gsap.fromTo(
        swipesRef.current,
        { scaleX: 0.15, opacity: 0 },
        { scaleX: 1, opacity: 1, duration: 0.72, delay: 0.25, ease: "power3.out" },
      );
    }
    if (spatterRef.current) {
      gsap.fromTo(
        spatterRef.current,
        { scale: 0.72, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.55, delay: 0.3, ease: "back.out(1.4)" },
      );
    }

    // Copy stagger in
    if (copyRef.current) {
      gsap.fromTo(
        copyRef.current.children,
        { x: 28 * direction, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.55, stagger: 0.05, delay: 0.24, ease: "power3.out" },
      );
    }
  }, [activeIndex, direction]);

  // Keyboard navigation while hero is near top
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (RIG.story > 0.25) return;
      if (e.key === "ArrowRight") nextBeer(1);
      else if (e.key === "ArrowLeft") nextBeer(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nextBeer]);

  const swipeTones = useMemo(
    () => [
      active.colors.accent,
      active.colors.deep,
      active.colors.accent,
      active.colors.can,
    ],
    [active],
  );

  return (
    <section
      className="hero"
      id="hero"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button, a")) return;
        dragRef.current = { x: e.clientX, y: e.clientY, down: true };
      }}
      onPointerUp={(e) => {
        if (!dragRef.current.down) return;
        dragRef.current.down = false;
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          nextBeer(dx < 0 ? 1 : -1);
        }
      }}
    >
      {/* Cross-fading backdrop */}
      <div className="hero-backdrop" aria-hidden="true">
        <div
          ref={washARef}
          className="hero-wash hero-wash-a"
          style={{ ["--wash-color" as string]: active.colors.accent }}
        />
        <div
          ref={washBRef}
          className="hero-wash hero-wash-b"
          style={{ ["--wash-color" as string]: active.colors.accent, opacity: 0 }}
        />
        <div className="hero-glow" />
      </div>

      {/* Paint splash + spatter + brushed name */}
      <div className="hero-name-wrap" aria-hidden="true">
        <div ref={swipesRef} className="hero-swipes ink-masked" style={{ transformOrigin: "left center" }}>
          {swipeTones.map((tone, idx) => (
            <span key={idx} style={{ background: tone }} />
          ))}
        </div>

        <div ref={spatterRef} className="hero-spatter">
          {SPATTER_DOTS.map((d, i) => (
            <span
              key={i}
              style={{
                left: d.left,
                top: d.top,
                width: d.size * d.stretch,
                height: d.size,
                background: active.colors.accent,
                transform: `rotate(${d.rot}deg)`,
              }}
            />
          ))}
        </div>

        <div ref={trackRef} className="hero-name-track">
          {BEERS.map((beer, i) => {
            // Position relative to active slidePos (shortest wrap)
            const n = BEERS.length;
            const mod = (((i - activeIndex) % n) + n) % n;
            const offset = mod > n / 2 ? mod - n : mod;
            const isVisible = Math.abs(offset) <= 1;
            return (
              <div
                key={beer.id}
                className={`hero-name ink-masked ${i === activeIndex ? "is-active" : ""}`}
                style={{
                  transform: `translate3d(${offset * 100}vw, 0, 0) rotate(-7deg) scaleX(var(--slide-stretch, 1))`,
                  opacity: isVisible ? (i === activeIndex ? 1 : 0) : 0,
                }}
              >
                <span>{beer.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="hero-stage">
        <div className="hero-left">
          <div ref={copyRef} className="hero-index">
            <div className="hero-index-head">
              <span className="hero-index-num">0{activeIndex + 1}</span>
              <p className="hero-style">{active.style}</p>
            </div>
            <p className="hero-blurb">
              {active.description}
            </p>
            <p className="hero-specs">
              {active.abv > 0 ? `${active.abv} MG CAF` : "ZERO CAF"} · {active.ibu} KCAL · {active.volumeMl} ML
            </p>
          </div>
        </div>

        <div className="hero-center" aria-hidden="true" />

        <div className="hero-right">
          <p className="hero-price">₹{active.priceInr}</p>
          <button
            ref={addBtnRef}
            type="button"
            className="hero-add interactive"
            onClick={() => flyToCart(addBtnRef.current, active)}
          >
            ADD TO CART <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>

      <div className="hero-controls">
        <button
          type="button"
          className="hero-arrow interactive"
          aria-label="Previous beer"
          onClick={() => nextBeer(-1)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="hero-pager">
          <div className="hero-dots" aria-label="Beer selection">
            {BEERS.map((beer, i) => (
              <button
                key={beer.id}
                type="button"
                className={`hero-dot interactive ${i === activeIndex ? "is-active" : ""}`}
                aria-label={`Show ${beer.name}`}
                aria-pressed={i === activeIndex}
                onClick={() => setActive(i)}
              />
            ))}
          </div>
          <p className="hero-count">
            <span>0{activeIndex + 1}</span> / <span>0{BEERS.length}</span>
          </p>
        </div>

        <button
          type="button"
          className="hero-arrow interactive"
          aria-label="Next beer"
          onClick={() => nextBeer(1)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}
