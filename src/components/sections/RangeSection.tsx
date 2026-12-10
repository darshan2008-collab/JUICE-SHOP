"use client";

import { useEffect, useRef, useState } from "react";
import { Stage } from "@/components/Stage";
import { BEERS } from "@/data/beers";
import { flyToCart } from "@/lib/flyToCart";
import { RIG, clamp01 } from "@/lib/rig";
import { useStore } from "@/store/useStore";

export function RangeSection() {
  const openCard = useStore((s) => s.openCard);
  const tapCard = useStore((s) => s.tapCard);
  const closeCard = useStore((s) => s.closeCard);
  const setHoveredCard = useStore((s) => s.setHoveredCard);

  const boxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const [peekVisible, setPeekVisible] = useState(false);

  // Measure each card's can box directly in viewport coordinates
  useEffect(() => {
    const measure = () => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);

      RIG.cardBoxes = boxRefs.current.map((box) => {
        if (!box) return { x: 0, y: 0, s: 0.2, cx: 0, cy: 0 };
        const r = box.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        return {
          x: (cx - vw / 2) / vw,
          y: (vh / 2 - cy) / vh,
          s: (r.height / vh) * 0.96,
          cx,
          cy,
        };
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);

    let raf = 0;
    let last = false;
    const tick = () => {
      if (RIG.range > 0.01) {
        measure();
      }
      const show = clamp01(RIG.range) > 0.65;
      if (show !== last) {
        last = show;
        setPeekVisible(show);
      }
      if (RIG.range < 0.3 && useStore.getState().openCard !== null) {
        closeCard();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [closeCard]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCard();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeCard]);

  return (
    <Stage
      id="range"
      height="160vh"
      frontClassName="range-front-layer"
      back={
        <div ref={stageRef} className="range-back">
          <div className="range-head">
            <p className="range-tag">(06) THE RANGE</p>
            <h2 className="range-title" data-vskew>
              <span className="display-type">THE</span>{" "}
              <span className="range-title-italic">line-up</span>
            </h2>
            <p className="range-sub">Six iconic cans. Ice cold. Zero filler.</p>
          </div>
        </div>
      }
      front={
        <div className="range-front">
          <div className="range-grid">
            {BEERS.map((beer, i) => {
              const isOpen = openCard === i;
              const isDimmed = openCard !== null && !isOpen;
              return (
                <div
                  key={beer.id}
                  role="button"
                  tabIndex={0}
                  className={`range-card interactive ${isOpen ? "is-open" : ""} ${
                    isDimmed ? "is-dimmed" : ""
                  }`}
                  style={{
                    ["--card-bg" as string]: beer.colors.can,
                    ["--card-deep" as string]: beer.colors.deep,
                    ["--card-ink" as string]: beer.colors.labelInk,
                  }}
                  onMouseEnter={() => setHoveredCard(i)}
                  onMouseLeave={() => setHoveredCard(null)}
                  onClick={() => tapCard(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      tapCard(i);
                    }
                  }}
                >
                  <div className="range-card-inner">
                    {/* Front face */}
                    <div className="range-card-face range-card-front">
                      <div className="range-card-frame" />
                      <h3 className="range-card-name">{beer.name.toUpperCase()}</h3>

                      <div
                        ref={(el) => {
                          boxRefs.current[i] = el;
                        }}
                        className="range-can-box"
                      />

                      {/* Peeking character */}
                      <div
                        className={`range-peek ${peekVisible ? "is-out" : ""}`}
                        style={{
                          transitionDelay: `${0.06 * i}s`,
                          background: beer.ingredients[0]?.color ?? beer.colors.accent,
                        }}
                        aria-hidden="true"
                      >
                        <span className="range-peek-eye"><i /></span>
                        <span className="range-peek-eye"><i /></span>
                      </div>

                      <div className="range-card-bottom">
                        <span className="range-card-price">₹{beer.priceInr}</span>
                        <button
                          type="button"
                          className="range-card-plus interactive"
                          aria-label={`Add ${beer.name} to cart`}
                          onClick={(e) => {
                            e.stopPropagation();
                            flyToCart(e.currentTarget, beer);
                          }}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Back face (open stats) */}
                    <div className="range-card-face range-card-back">
                      <div className="range-card-frame" />
                      <div className="range-stats-row">
                        <div>
                          <span>CAF</span>
                          <strong>{beer.abv}mg</strong>
                        </div>
                        <div>
                          <span>KCAL</span>
                          <strong>{beer.ibu}</strong>
                        </div>
                        <div>
                          <span>SERVE</span>
                          <strong>{beer.servingTempC}°C</strong>
                        </div>
                      </div>

                      <div className="range-card-spacer" />

                      <button
                        type="button"
                        className="range-add-pill interactive"
                        onClick={(e) => {
                          e.stopPropagation();
                          flyToCart(e.currentTarget, beer);
                        }}
                      >
                        Add · ₹{beer.priceInr}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      }
    />
  );
}
