"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { LogoCan } from "@/components/LogoCan";
import { useStore, selectCartCount } from "@/store/useStore";

const LINKS = [
  { label: "Juice", href: "#hero", section: "hero" },
  { label: "Dive in", href: "#dive", section: "dive" },
  { label: "Flavour", href: "#flavour", section: "flavour" },
  { label: "Shop", href: "#range", section: "range" },
];

export function Nav() {
  const cartCount = useStore(selectCartCount);
  const logoDone = useStore((s) => s.logoDone);
  const toast = useStore((s) => s.toast);

  const [activeLink, setActiveLink] = useState(0);
  const [darkMode, setDarkMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const linksRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const linkElsRef = useRef<(HTMLAnchorElement | null)[]>([]);
  const pillRef = useRef<HTMLElement>(null);

  // Measure section tops on resize and check once per frame
  useEffect(() => {
    let tops: Array<{ id: string; top: number; height: number; dark: boolean }> = [];

    const measure = () => {
      const ids = [
        { id: "hero", dark: false },
        { id: "dive", dark: false },
        { id: "read", dark: true },
        { id: "flavour", dark: false },
        { id: "cold", dark: true },
        { id: "pour", dark: true },
        { id: "range", dark: false },
        { id: "builder", dark: true },
      ];
      tops = ids
        .map((item) => {
          const el = document.getElementById(item.id);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {
            id: item.id,
            top: r.top + window.scrollY,
            height: el.offsetHeight,
            dark: item.dark,
          };
        })
        .filter(Boolean) as typeof tops;
    };

    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);

    let lastIdx = -1;
    let lastDark = false;
    let rafId = 0;

    const tick = () => {
      const vh = window.innerHeight;
      const y = window.scrollY + vh * 0.45;
      let curSection = "hero";
      let isDark = false;

      for (const sec of tops) {
        if (sec.top <= y) {
          curSection = sec.id;
          isDark = sec.dark;
        }
      }

      if (isDark !== lastDark) {
        lastDark = isDark;
        setDarkMode(isDark);
      }

      let navIdx = 0;
      if (curSection === "dive" || curSection === "read") navIdx = 1;
      else if (curSection === "flavour" || curSection === "cold" || curSection === "pour") navIdx = 2;
      else if (curSection === "range" || curSection === "builder") navIdx = 3;

      if (navIdx !== lastIdx) {
        lastIdx = navIdx;
        setActiveLink(navIdx);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Slide & stretch active-link pill
  useEffect(() => {
    const wrap = linksRef.current;
    const ind = indicatorRef.current;
    const target = linkElsRef.current[activeLink];
    if (!wrap || !ind || !target) return;

    const wr = wrap.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    const x = tr.left - wr.left;
    const w = tr.width;

    gsap.to(ind, {
      x,
      width: w,
      duration: 0.7,
      ease: "expo.out",
    });
  }, [activeLink]);

  return (
    <>
      <header className="nav-shell">
        <nav
          ref={pillRef}
          className={`nav-pill ${darkMode ? "is-dark" : ""}`}
          aria-label="Primary"
        >
          <a className="nav-brand" href="#hero" aria-label="TN47 Juice home">
            <span
              id="nav-logo-slot"
              className={`nav-logo-mark ${logoDone ? "is-visible" : ""}`}
              aria-hidden="true"
            >
              <LogoCan size={30} liquidLevel={0.74} />
            </span>
            <span className={`nav-wordmark ${logoDone ? "is-visible" : ""}`}>TN47 JUICE</span>
          </a>

          <div ref={linksRef} className="nav-links">
            <span ref={indicatorRef} className="nav-link-indicator" aria-hidden="true" />
            {LINKS.map((link, i) => (
              <a
                key={link.href}
                ref={(el) => {
                  linkElsRef.current[i] = el;
                }}
                className={`nav-link ${i === activeLink ? "is-active" : ""}`}
                href={link.href}
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="nav-right">
            <a
              id="nav-cart-pill"
              className="nav-cart"
              href="#builder"
              aria-label={`Cart, ${cartCount} items`}
            >
              <span>Cart</span>
              <span id="nav-cart-badge" className="nav-cart-badge" aria-hidden="true">
                {cartCount}
              </span>
            </a>

            <button
              type="button"
              className={`nav-burger ${menuOpen ? "is-open" : ""}`}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span />
              <span />
            </button>
          </div>
        </nav>

        {/* Toast under nav */}
        <div className={`nav-toast ${toast ? "is-visible" : ""}`} role="status" aria-live="polite">
          <span className="nav-toast-dot" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      </header>

      {/* Mobile full-screen menu */}
      <div className={`mobile-menu ${menuOpen ? "is-open" : ""}`} aria-hidden={!menuOpen}>
        <nav className="mobile-menu-nav">
          {LINKS.map((link, i) => (
            <a
              key={link.href}
              href={link.href}
              className="mobile-menu-link"
              style={{ transitionDelay: `${0.08 + i * 0.05}s` }}
              onClick={() => setMenuOpen(false)}
            >
              <span className="mobile-menu-num">0{i + 1}</span>
              <span className="mobile-menu-label">{link.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}
