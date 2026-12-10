import gsap from "gsap";
import type { Beer } from "@/data/beers";
import { paintBeerLabel } from "@/lib/labels";
import { useStore } from "@/store/useStore";

export function flyToCart(
  sourceEl: HTMLElement | null,
  beer: Beer,
  opts?: { quiet?: boolean },
) {
  const store = useStore.getState();
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const badge = document.getElementById("nav-cart-badge");
  const cartPill = document.getElementById("nav-cart-pill");

  if (reduced || !sourceEl || !badge) {
    store.addToCart(beer.id, opts);
    return;
  }

  const srcRect = sourceEl.getBoundingClientRect();
  const dstRect = badge.getBoundingClientRect();

  const h = Math.min(Math.max(54, srcRect.height * 0.52), srcRect.width * 2.1, 132);
  const w = h / 1.9;

  // Build 2D foreshortened can token
  const token = document.createElement("div");
  token.className = "fly-can-token";
  token.style.width = `${w}px`;
  token.style.height = `${h}px`;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * 2);
  canvas.height = Math.round(h * 2);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const labelTex = paintBeerLabel(beer, false).texture.image as HTMLCanvasElement;
    const cw = canvas.width;
    const ch = canvas.height;
    const rimH = Math.round(ch * 0.08);
    const bodyH = ch - rimH * 2;

    // Top & bottom aluminium rims
    const rimGrad = ctx.createLinearGradient(0, 0, cw, 0);
    rimGrad.addColorStop(0, "#8f8f8a");
    rimGrad.addColorStop(0.35, "#f0efe9");
    rimGrad.addColorStop(0.65, "#c9c8c0");
    rimGrad.addColorStop(1, "#7b7b76");
    ctx.fillStyle = rimGrad;
    ctx.fillRect(cw * 0.06, 0, cw * 0.88, rimH);
    ctx.fillRect(cw * 0.06, ch - rimH, cw * 0.88, rimH);

    // Cylinder foreshortening via arcsine sampling
    for (let x = 0; x < cw; x++) {
      const nx = (x / (cw - 1)) * 2 - 1;
      const u = 0.5 + (Math.asin(Math.max(-0.98, Math.min(0.98, nx))) / Math.PI) * 0.42;
      const sx = Math.floor(u * labelTex.width);
      ctx.drawImage(labelTex, sx, 0, 2, labelTex.height, x, rimH, 1, bodyH);
    }

    // Specular shading strip
    const shade = ctx.createLinearGradient(0, 0, cw, 0);
    shade.addColorStop(0, "rgba(0,0,0,0.34)");
    shade.addColorStop(0.28, "rgba(255,255,255,0.22)");
    shade.addColorStop(0.55, "rgba(255,255,255,0.0)");
    shade.addColorStop(1, "rgba(0,0,0,0.38)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, rimH, cw, bodyH);
  }

  token.appendChild(canvas);
  document.body.appendChild(token);

  const P0 = {
    x: srcRect.left + srcRect.width / 2,
    y: srcRect.top + srcRect.height / 2,
  };
  const P2 = {
    x: dstRect.left + dstRect.width / 2,
    y: dstRect.top + dstRect.height / 2,
  };
  const dy = Math.abs(P2.y - P0.y);
  const P1 = {
    x: P0.x + (P2.x - P0.x) * 0.35,
    y: Math.min(P0.y, P2.y) - Math.max(70, Math.min(220, 0.35 * dy + 60)),
  };

  const endScale = (dstRect.height * 1.15) / h;
  const dir = P2.x >= P0.x ? 1 : -1;
  const rotAmp = dir * (16 + Math.random() * 8);

  const prog = { t: 0 };
  gsap.fromTo(token, { opacity: 0 }, { opacity: 1, duration: 0.12 });
  gsap.to(prog, {
    t: 1,
    duration: 0.85,
    ease: "power2.in",
    onUpdate: () => {
      const t = prog.t;
      const u = 1 - t;
      const x = u * u * P0.x + 2 * u * t * P1.x + t * t * P2.x;
      const y = u * u * P0.y + 2 * u * t * P1.y + t * t * P2.y;
      const sc = 1 + (endScale - 1) * (t * t);
      const rot = rotAmp * Math.sin(Math.PI * t);
      token.style.transform = `translate3d(${x - w / 2}px, ${y - h / 2}px, 0) scale(${sc}) rotate(${rot}deg)`;
    },
    onComplete: () => {
      store.addToCart(beer.id, opts);
      gsap.fromTo(
        badge,
        { scale: 1.6 },
        { scale: 1, duration: 0.45, ease: "elastic.out(1, 0.45)" },
      );
      if (cartPill) {
        gsap.fromTo(
          cartPill,
          { scaleX: 1.08, scaleY: 0.9 },
          { scaleX: 1, scaleY: 1, duration: 0.42, ease: "elastic.out(1, 0.5)" },
        );
      }
      gsap.to(token, {
        opacity: 0,
        duration: 0.14,
        onComplete: () => token.remove(),
      });
    },
  });
}
