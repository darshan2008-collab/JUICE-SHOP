"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RIG, type RigPose } from "@/lib/rig";
import { VIEW, updateViewSize } from "@/lib/view";

gsap.registerPlugin(ScrollTrigger);

type PosePair = { from: RigPose; to: RigPose };
type PoseSet = {
  hero: RigPose;
  dive: PosePair;
  read: PosePair;
  tasting: PosePair;
  chill: PosePair;
  pour: PosePair;
};

const DESKTOP_POSES: PoseSet = {
  hero: { x: 0, y: 0.02, s: 0.56, rx: 0.06, ry: -0.22, rz: -0.11 },
  dive: {
    from: { x: 0.02, y: 0.04, s: 0.54, rx: 0.08, ry: -0.35, rz: -0.14 },
    to: { x: 0.2, y: -0.02, s: 0.52, rx: 0.14, ry: 0.45, rz: -0.24 },
  },
  read: {
    // Back of can turned to camera (ry = Math.PI)
    from: { x: 0.24, y: -0.18, s: 0.88, rx: 0.02, ry: Math.PI + 0.04, rz: 0.02 },
    to: { x: 0.24, y: 0.28, s: 0.88, rx: 0.02, ry: Math.PI - 0.04, rz: -0.02 },
  },
  tasting: {
    from: { x: 0.0, y: 0.0, s: 0.54, rx: 0.05, ry: -0.15, rz: -0.04 },
    to: { x: 0.0, y: 0.02, s: 0.56, rx: 0.04, ry: 0.28, rz: 0.04 },
  },
  chill: {
    from: { x: 0.0, y: 0.02, s: 0.56, rx: 0.04, ry: 0.28, rz: 0.03 },
    to: { x: 0.0, y: 0.0, s: 0.58, rx: 0.02, ry: -0.32, rz: -0.03 },
  },
  pour: {
    from: { x: 0.04, y: 0.22, s: 0.46, rx: 0.04, ry: -0.25, rz: -0.35 },
    to: { x: 0.04, y: 0.22, s: 0.46, rx: 0.04, ry: -0.15, rz: -2.05 },
  },
};

const MOBILE_POSES: PoseSet = {
  hero: { x: 0, y: -0.03, s: 0.42, rx: 0.06, ry: -0.22, rz: -0.09 },
  dive: {
    from: { x: 0, y: 0.04, s: 0.4, rx: 0.08, ry: -0.25, rz: -0.12 },
    to: { x: 0.14, y: -0.06, s: 0.38, rx: 0.14, ry: 0.4, rz: -0.2 },
  },
  read: {
    from: { x: 0.12, y: -0.15, s: 0.62, rx: 0.02, ry: Math.PI + 0.04, rz: 0.02 },
    to: { x: 0.12, y: 0.22, s: 0.62, rx: 0.02, ry: Math.PI - 0.04, rz: -0.02 },
  },
  tasting: {
    from: { x: 0, y: 0.04, s: 0.4, rx: 0.05, ry: -0.12, rz: -0.03 },
    to: { x: 0, y: 0.06, s: 0.42, rx: 0.04, ry: 0.25, rz: 0.03 },
  },
  chill: {
    from: { x: 0, y: 0.04, s: 0.42, rx: 0.04, ry: 0.2, rz: 0.02 },
    to: { x: 0, y: 0.02, s: 0.44, rx: 0.02, ry: -0.25, rz: -0.02 },
  },
  pour: {
    from: { x: 0.0, y: 0.2, s: 0.36, rx: 0.04, ry: -0.2, rz: -0.35 },
    to: { x: 0.0, y: 0.2, s: 0.36, rx: 0.04, ry: -0.15, rz: -2.0 },
  },
};

export function getHeroPose(): RigPose {
  const isMob = VIEW.width < 768 || VIEW.width / Math.max(1, VIEW.height) < 0.8;
  return isMob ? MOBILE_POSES.hero : DESKTOP_POSES.hero;
}

export function Director() {
  useEffect(() => {
    let tl: gsap.core.Timeline | null = null;
    let st: ScrollTrigger | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let lastW = window.innerWidth;

    const buildDirector = () => {
      updateViewSize();
      const vh = Math.max(1, VIEW.height);
      const vw = Math.max(1, VIEW.width);
      const isMob = vw < 768 || vw / vh < 0.8;
      const isShort = isMob && vh / vw < 1.95;
      const P = isMob ? MOBILE_POSES : DESKTOP_POSES;

      if (isShort) {
        RIG.gx = 0.06;
        RIG.gy = -0.12;
        RIG.gs = 0.34;
      } else if (isMob) {
        RIG.gx = 0.06;
        RIG.gy = -0.1;
        RIG.gs = 0.36;
      } else {
        RIG.gx = 0.16;
        RIG.gy = -0.11;
        RIG.gs = 0.42;
      }

      const elDive = document.getElementById("dive");
      const elRead = document.getElementById("read");
      const elFlavour = document.getElementById("flavour");
      const elCold = document.getElementById("cold");
      const elPour = document.getElementById("pour");
      const elRange = document.getElementById("range");

      if (!elDive || !elRead || !elFlavour || !elCold || !elPour || !elRange) return;

      const topOf = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
      const pinOf = (el: HTMLElement) => Math.max(vh * 0.5, el.offsetHeight - vh);

      const K = topOf(elDive);
      const Rd = topOf(elRead);
      const T = topOf(elFlavour);
      const C = topOf(elCold);
      const Po = topOf(elPour);
      const R = topOf(elRange);

      RIG.rangeTop = R;
      RIG.rangeEnd = R + elRange.offsetHeight;

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

      st?.kill();
      tl?.kill();

      tl = gsap.timeline({ paused: true });
      tl.set(
        RIG,
        {
          story: 0,
          dive: 0,
          deep: 0,
          spot: 0,
          read: 0,
          burst: 0,
          orbit: 0,
          frost: 0,
          fizz: 0,
          bubbles: 0,
          glass: 0,
          lock: 0,
          pour: 0,
          range: 0,
          coldClip: 0,
          taproom: 0,
        },
        0,
      );
      tl.set(RIG.pose, { ...P.dive.from }, 0);

      // Hero -> solo flight
      tl.to(RIG, { story: 1, duration: K, ease: "none" }, 0);

      // 01 Dive
      const divePin = pinOf(elDive);
      tl.to(RIG, { dive: 1, duration: 0.3 * vh + 0.4 * divePin, ease: "none" }, Math.max(0, K - 0.3 * vh));
      tl.to(RIG.pose, { ...P.dive.to, duration: 0.85 * divePin, ease: "power1.inOut" }, K + 0.12 * divePin);
      tl.to(RIG, { deep: 1, duration: 0.38 * divePin + 0.1 * vh, ease: "power1.in" }, K + 0.62 * divePin);

      // 02 Read
      const readPin = pinOf(elRead);
      tl.to(RIG.pose, { ...P.read.from, duration: vh, ease: "power2.inOut" }, Rd - vh);
      tl.to(RIG, { spot: 1, duration: 0.9 * vh, ease: "power2.out" }, Rd - vh);
      tl.to(RIG, { read: 1, duration: 0.9 * readPin, ease: "none" }, Rd);
      tl.to(RIG.pose, { ...P.read.to, duration: readPin, ease: "none" }, Rd);
      tl.to(RIG, { spot: 0, duration: 0.85 * vh, ease: "power2.inOut" }, T - vh);

      // 03 Flavour
      const flavPin = pinOf(elFlavour);
      tl.to(RIG.pose, { ...P.tasting.from, duration: vh, ease: "power2.inOut" }, T - vh);
      tl.to(RIG, { burst: 1, duration: 0.8 * vh, ease: "power3.out" }, T - 0.55 * vh);
      tl.to(RIG.pose, { ...P.tasting.to, duration: flavPin, ease: "none" }, T);
      tl.to(RIG, { orbit: 1, duration: flavPin, ease: "none" }, T);
      tl.to(RIG, { burst: 0, duration: 0.6 * vh, ease: "power2.in" }, C - vh);

      // 04 Cold
      const chillPin = pinOf(elCold);
      tl.to(RIG, { coldClip: 1, duration: 0.85 * vh, ease: "power2.out" }, C - 0.9 * vh);
      tl.to(RIG, { frost: 1, duration: 0.9 * vh, ease: "power2.out" }, C - 0.5 * vh);
      tl.to(RIG, { fizz: 1, duration: 0.55 * chillPin, ease: "none" }, C);
      tl.to(RIG.pose, { ...P.chill.to, duration: chillPin, ease: "none" }, C);
      tl.to(RIG, { bubbles: 1, duration: chillPin, ease: "none" }, C);

      // 05 Pour
      const pourPin = pinOf(elPour);
      tl.to(RIG.pose, { ...P.pour.from, duration: vh, ease: "power2.inOut" }, Po - vh);
      tl.to(RIG, { taproom: 1, duration: 0.9 * vh, ease: "power2.out" }, Po - 0.95 * vh);
      tl.to(RIG, { glass: 1, duration: 0.8 * vh, ease: "power3.out" }, Po);
      tl.to(RIG, { lock: 1, duration: 0.9 * vh, ease: "power2.inOut" }, Po);
      tl.to(RIG, { pour: 1, duration: 0.92 * pourPin, ease: "none" }, Po);
      tl.to(RIG.pose, { rz: P.pour.to.rz, duration: 0.92 * pourPin, ease: "none" }, Po);

      // 06 Range
      tl.to(
        RIG,
        {
          range: 1,
          lock: 0,
          glass: 0,
          frost: 0,
          bubbles: 0,
          coldClip: 0,
          taproom: 0,
          duration: vh,
          ease: "power2.inOut",
        },
        R - vh,
      );

      // Pad timeline to maxScroll
      tl.to({}, { duration: 0.01 }, maxScroll);

      st = ScrollTrigger.create({
        start: 0,
        end: maxScroll,
        scrub: true,
        animation: tl,
      });
    };

    buildDirector();
    if (document.fonts?.ready) {
      document.fonts.ready.then(buildDirector);
    }

    const onResize = () => {
      const w = window.innerWidth;
      const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
      if (isTouch && Math.abs(w - lastW) < 2) return;
      lastW = w;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildDirector, 180);
    };
    window.addEventListener("resize", onResize);

    // Velocity skew and stretch for giant type
    let lastY = VIEW.y;
    let skew = 0;
    let observed = new Set<Element>();
    let visibleEls = new Set<HTMLElement>();

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visibleEls.add(e.target as HTMLElement);
          else visibleEls.delete(e.target as HTMLElement);
        }
      },
      { rootMargin: "25% 0px" },
    );

    const scanTagged = () => {
      const els = document.querySelectorAll("[data-vskew]");
      els.forEach((el) => {
        if (!observed.has(el)) {
          observed.add(el);
          io.observe(el);
        }
      });
    };
    scanTagged();

    let ticks = 0;
    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      const v = (VIEW.y - lastY) / dt;
      lastY = VIEW.y;
      const dampVel = 1 - Math.exp(-10 * dt);
      RIG.vel = RIG.vel + (v - RIG.vel) * dampVel;
      if (Math.abs(RIG.vel) < 0.5) RIG.vel = 0;

      const targetSkew = Math.max(-2.5, Math.min(2.5, RIG.vel * -0.0016));
      const prevSkew = skew;
      skew = skew + (targetSkew - skew) * (1 - Math.exp(-8 * dt));

      if (Math.abs(skew - prevSkew) > 0.004 || Math.abs(skew) > 0.01) {
        const stretch = Math.min(46, Math.abs(skew) * 18);
        visibleEls.forEach((el) => {
          el.style.setProperty("--vskew", `${skew.toFixed(3)}deg`);
          el.style.setProperty("--vst", stretch.toFixed(2));
        });
      }

      ticks++;
      if (ticks % 120 === 0) scanTagged();
    };

    gsap.ticker.add(tick);

    return () => {
      window.removeEventListener("resize", onResize);
      if (resizeTimer) clearTimeout(resizeTimer);
      gsap.ticker.remove(tick);
      io.disconnect();
      st?.kill();
      tl?.kill();
      observed = new Set();
      visibleEls = new Set();
    };
  }, []);

  return null;
}
