"use client";

import { useEffect, useRef, useState } from "react";
import { Stage } from "@/components/Stage";
import { RIG, smoothstep } from "@/lib/rig";
import { selectActiveBeer, useStore } from "@/store/useStore";

const STEPS = [
  { num: "01", text: "Tilt the glass to 45°", at: 0.05 },
  { num: "02", text: "Pour hard down the side", at: 0.35 },
  { num: "03", text: "Straighten up for the head", at: 0.68 },
];

export function PourSection() {
  const active = useStore(selectActiveBeer);
  const backRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const giantRef = useRef<HTMLDivElement>(null);
  const fillNumRef = useRef<HTMLSpanElement>(null);
  const headNumRef = useRef<HTMLSpanElement>(null);
  const meterFillRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    let raf = 0;
    let lastStep = 0;
    let lastKey = "";

    const tick = () => {
      const tap = RIG.taproom;
      const pour = RIG.pour;
      const key = `${tap.toFixed(3)}|${pour.toFixed(3)}`;
      if (key === lastKey) {
        raf = requestAnimationFrame(tick);
        return;
      }
      lastKey = key;
      const fill = smoothstep(0.12, 0.8, pour);
      const head = smoothstep(0.32, 0.96, pour) * 1.5;

      if (backRef.current) {
        backRef.current.style.opacity = tap.toFixed(3);
      }
      if (counterRef.current) {
        counterRef.current.style.transform = `translate3d(0, ${(1 - tap) * 100}%, 0)`;
      }
      if (giantRef.current) {
        giantRef.current.style.setProperty("--pour-wdth", String(Math.round(80 + fill * 45)));
      }
      if (fillNumRef.current) {
        fillNumRef.current.textContent = String(Math.round(fill * 94));
      }
      if (headNumRef.current) {
        headNumRef.current.textContent = head.toFixed(1);
      }
      if (meterFillRef.current) {
        meterFillRef.current.style.height = `${(fill * 100).toFixed(1)}%`;
      }

      let cur = 0;
      if (pour >= STEPS[2].at) cur = 2;
      else if (pour >= STEPS[1].at) cur = 1;
      if (cur !== lastStep) {
        lastStep = cur;
        setActiveStep(cur);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <Stage
      id="pour"
      height="320vh"
      back={
        <div ref={backRef} className="pour-back" style={{ opacity: 0 }}>
          <div className="pour-stripes" />
          <div className="pour-bokeh">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div ref={giantRef} className="pour-giant display-type">
            POUR
          </div>
          <div ref={counterRef} className="pour-counter" />
        </div>
      }
      front={
        <div className="pour-front">
          <span className="section-tag is-dark">(05) THE PERFECT POUR</span>

          <div className="pour-left">
            <h2 className="pour-title">
              <span className="display-type">POUR IT LIKE</span>
              <span className="pour-title-italic">you mean it</span>
            </h2>

            <ol className="pour-steps">
              {STEPS.map((st, idx) => (
                <li
                  key={st.num}
                  className={`pour-step ${idx <= activeStep ? "is-lit" : ""}`}
                >
                  <span className="pour-step-num">{st.num}</span>
                  <span>{st.text}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="pour-right">
            <div className="pour-meter-wrap">
              <div className="pour-meter-track">
                <div ref={meterFillRef} className="pour-meter-fill" />
              </div>
              <div className="pour-stats">
                <p className="pour-stat-label">FILL</p>
                <p className="pour-stat-val">
                  <span ref={fillNumRef}>0</span>
                  <span>%</span>
                </p>
                <p className="pour-stat-label">HEAD</p>
                <p className="pour-stat-val">
                  <span ref={headNumRef}>0.0</span>
                  <span>cm</span>
                </p>
              </div>
            </div>
            <p className="pour-hand-note">
              {active.name.toLowerCase()} pours{" "}
              {active.id === "coca-cola" || active.id === "campa"
                ? "dark caramel fizz"
                : active.id === "sprite"
                  ? "crystal clear"
                  : active.id === "red-bull"
                    ? "bright amber gold"
                    : "vibrant citrus"}
            </p>
          </div>
        </div>
      }
    />
  );
}
