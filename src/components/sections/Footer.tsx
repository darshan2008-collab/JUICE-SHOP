"use client";

import { useEffect, useRef, useState } from "react";
import { BEERS } from "@/data/beers";
import { useStore } from "@/store/useStore";

function getTaproomStatus(): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      hour: "numeric",
      hour12: false,
    }).formatToParts(new Date());

    const day = parts.find((p) => p.type === "weekday")?.value ?? "Wed";
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "12");
    const openDays = ["Wed", "Thu", "Fri", "Sat", "Sun"];
    const order = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const idx = order.indexOf(day);
    const tomorrow = order[(idx + 1) % 7];

    if (openDays.includes(day)) {
      if (hour >= 16 && hour < 23) return "Open now · till 11 pm";
      if (hour < 16) return "Opens today at 4 pm";
    }
    if (openDays.includes(tomorrow)) return "Closed · opens tomorrow, 4 pm";
    return "Closed · back Wednesday, 4 pm";
  } catch {
    return "Wed – Sun · 4 pm – 11 pm";
  }
}

const LETTERS = "TN47 JUICE".split("");

export function Footer() {
  const showToast = useStore((s) => s.showToast);
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [statusText, setStatusText] = useState("Opens today at 4 pm");
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const id0 = setTimeout(() => setStatusText(getTaproomStatus()), 0);
    const id = setInterval(() => setStatusText(getTaproomStatus()), 60000);
    return () => {
      clearTimeout(id0);
      clearInterval(id);
    };
  }, []);

  const onWordMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const mx = e.clientX;
    letterRefs.current.forEach((el, idx) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const dist = Math.abs(mx - cx);
      const t = Math.max(0, 1 - dist / 180);
      el.style.fontVariationSettings = `"wdth" ${Math.round(100 + t * 50)}, "wght" 900`;
      el.style.transform = `translate3d(0, ${(-t * 14).toFixed(1)}px, 0)`;
      el.style.color = t > 0.35 ? BEERS[idx % BEERS.length].colors.accent : "";
    });
  };

  const onWordLeave = () => {
    letterRefs.current.forEach((el) => {
      if (!el) return;
      el.style.fontVariationSettings = `"wdth" 100, "wght" 900`;
      el.style.transform = "translate3d(0, 0, 0)";
      el.style.color = "";
    });
  };

  return (
    <footer className="kh-footer">
      <div className="kh-footer-rainbow" aria-hidden="true" />
      <div className="kh-footer-glow" aria-hidden="true" />

      <div className="kh-footer-top">
        <div className="kh-footer-newsletter">
          <p className="kh-footer-kicker">fresh drops, first</p>
          <h2 className="kh-footer-heading display-type">
            GET ON THE <span className="kh-footer-outline">CAN LIST</span>
          </h2>
          {joined ? (
            <p className="kh-footer-joined">You&apos;re on the list. First dibs on the next small batch.</p>
          ) : (
            <form
              className="kh-footer-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (!email.trim()) return;
                setJoined(true);
                showToast("You're on the TN47 Juice can list!");
              }}
            >
              <input
                type="email"
                required
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label="Email address"
              />
              <button type="submit">JOIN →</button>
            </form>
          )}
        </div>

        <div className="kh-footer-cols">
          <div>
            <h3>TAPROOM</h3>
            <p>Gandhigramam</p>
            <p>Karur, Tamil Nadu</p>
            <a href="#hero" className="kh-footer-link">Get directions ↗</a>
          </div>
          <div>
            <h3>HOURS</h3>
            <p>Wed – Sun</p>
            <p>4 pm – 11 pm</p>
            <p className="kh-footer-status">
              <span className="kh-status-dot" aria-hidden="true" />
              {statusText}
            </p>
          </div>
          <div>
            <h3>FOLLOW</h3>
            <a href="#hero" className="kh-footer-link">Instagram ↗</a>
            <a href="#hero" className="kh-footer-link">YouTube ↗</a>
            <a href="#hero" className="kh-footer-link">X / Twitter ↗</a>
          </div>
        </div>
      </div>

      <div className="kh-footer-word-row">
        <div
          className="kh-footer-wordmark ink-masked"
          onMouseMove={onWordMove}
          onMouseLeave={onWordLeave}
        >
          {LETTERS.map((ch, i) => (
            <span
              key={i}
              ref={(el) => {
                letterRefs.current[i] = el;
              }}
            >
              {ch}
            </span>
          ))}
        </div>

        <button
          type="button"
          className="kh-top-sticker"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <svg viewBox="0 0 120 120" className="kh-top-sticker-svg" aria-hidden="true">
            <defs>
              <path id="top-ring" d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0" />
            </defs>
            <circle cx="60" cy="60" r="56" fill="#231d18" stroke="rgba(242,236,225,0.22)" />
            <text fill="#f2ece1" fontSize="9.2" fontWeight="700" letterSpacing="2">
              <textPath href="#top-ring">BACK TO THE TOP ✦ BACK TO THE TOP ✦</textPath>
            </text>
          </svg>
          <span className="kh-top-arrow" aria-hidden="true">↖</span>
        </button>
      </div>

      <div className="kh-footer-legal">
        <p>
          © 2026 TN47 Juice · Served ice-cold.{" "}
          <em>Drink it cold, drink it fresh.</em>
        </p>
        <button
          type="button"
          className="kh-credits-btn"
          onClick={() => setCreditsOpen((o) => !o)}
        >
          Credits
        </button>
        <p>Please drink responsibly. For adults of legal drinking age only.</p>
      </div>

      {creditsOpen ? (
        <div className="kh-credits-drawer">
          <p>
            3D Aluminium Can inspired by &ldquo;HexaBerry Soda Cans&rdquo; (CC BY 4.0). Procedural
            pint glass, kraft six-pack carrier, condensation normal/refraction maps, and custom
            WebGL shaders built with Three.js, React Three Fiber, GSAP, and Lenis.
          </p>
        </div>
      ) : null}
    </footer>
  );
}
