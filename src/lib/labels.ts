import * as THREE from "three";
import { BEERS, type Beer } from "@/data/beers";

export type LabelPaintResult = {
  texture: THREE.CanvasTexture;
  descTop: number; // normalized 0..1 from bottom of label (UV v)
  descBottom: number; // normalized 0..1 from bottom of label (UV v)
  panelTop: number;
  panelBottom: number;
};

const labelCache = new Map<string, LabelPaintResult>();
const logoImageCache = new Map<string, HTMLImageElement>();

const LOGO_PATHS: Record<string, string> = {
  "coca-cola": "/logos/coca-cola.svg",
  fanta: "/logos/fanta.svg",
  sprite: "/logos/sprite.svg",
  campa: "/logos/campa.png",
  mirinda: "/logos/mirinda.svg",
  "red-bull": "/logos/red-bull.svg",
};

type NutritionData = {
  energy: string;
  carb: string;
  sugars: string;
  addedSugars: string;
  sodium: string;
  ingredients: string;
  lic: string;
};

const NUTRITION: Record<string, NutritionData> = {
  "coca-cola": {
    energy: "42 kcal",
    carb: "10.6 g",
    sugars: "10.6 g",
    addedSugars: "10.5 g",
    sodium: "11 mg",
    ingredients:
      "INGREDIENTS: CARBONATED WATER, SUGAR, ACIDITY REGULATOR (INS 338), CAFFEINE (9.0 mg/100 ml).",
    lic: "Lic. No. 10012064000010",
  },
  sprite: {
    energy: "32 kcal",
    carb: "8.0 g",
    sugars: "8.0 g",
    addedSugars: "8.0 g",
    sodium: "12 mg",
    ingredients:
      "INGREDIENTS: CARBONATED WATER, SUGAR, ACIDITY REGULATOR (INS 330), NATURAL LEMON-LIME FLAVOUR.",
    lic: "Lic. No. 10012064000010",
  },
  fanta: {
    energy: "45 kcal",
    carb: "11.1 g",
    sugars: "11.1 g",
    addedSugars: "11.1 g",
    sodium: "8 mg",
    ingredients:
      "INGREDIENTS: CARBONATED WATER, SUGAR, ACIDITY REGULATOR (INS 330), NATURAL ORANGE FLAVOUR.",
    lic: "Lic. No. 10012064000010",
  },
  campa: {
    energy: "44 kcal",
    carb: "11.0 g",
    sugars: "11.0 g",
    addedSugars: "11.0 g",
    sodium: "10 mg",
    ingredients:
      "INGREDIENTS: CARBONATED WATER, SUGAR, ACIDITY REGULATOR (INS 338), CAFFEINE, PERMITTED COLOUR (150d).",
    lic: "Lic. No. 10012064000010",
  },
  mirinda: {
    energy: "45 kcal",
    carb: "11.2 g",
    sugars: "11.2 g",
    addedSugars: "11.2 g",
    sodium: "9 mg",
    ingredients:
      "INGREDIENTS: CARBONATED WATER, SUGAR, ACIDITY REGULATOR (INS 330), NATURAL ORANGE FLAVOUR.",
    lic: "Lic. No. 10012064000010",
  },
  "red-bull": {
    energy: "45 kcal",
    carb: "11.0 g",
    sugars: "11.0 g",
    addedSugars: "11.0 g",
    sodium: "0.1 g",
    ingredients:
      "INGREDIENTS: CARBONATED WATER, SUCROSE, GLUCOSE, ACIDITY REGULATOR (INS 330), TAURINE, CAFFEINE, VITAMINS.",
    lic: "Lic. No. 10012064000010",
  },
};

function drawTintedLogo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  tintColor?: string,
) {
  if (!tintColor) {
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.round(dw));
  off.height = Math.max(1, Math.round(dh));
  const octx = off.getContext("2d");
  if (!octx) {
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }
  octx.drawImage(img, 0, 0, off.width, off.height);
  octx.globalCompositeOperation = "source-in";
  octx.fillStyle = tintColor;
  octx.fillRect(0, 0, off.width, off.height);
  ctx.drawImage(off, dx, dy, dw, dh);
}

function drawFittedLogo(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number,
  tintColor?: string,
) {
  const natW = img.naturalWidth || 400;
  const natH = img.naturalHeight || 200;
  const scale = Math.min(maxW / natW, maxH / natH);
  const w = natW * scale;
  const h = natH * scale;
  drawTintedLogo(ctx, img, cx - w / 2, cy - h / 2, w, h, tintColor);
}

function drawCocaColaFront(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  logo?: HTMLImageElement,
) {
  const fx = W * 0.5;
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, "#d4000c");
  bg.addColorStop(0.5, "#ef0010");
  bg.addColorStop(1, "#d4000c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Classic white dynamic ribbon below "ORIGINAL TASTE"
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, H * 0.68);
  for (let x = 0; x <= W; x += 16) {
    const t = (x / W) * Math.PI * 2;
    const y = H * 0.68 + Math.sin(t) * 52;
    ctx.lineTo(x, y);
  }
  for (let x = W; x >= 0; x -= 16) {
    const t = (x / W) * Math.PI * 2;
    const thick = 34 + Math.cos(t) * 18;
    const y = H * 0.68 + Math.sin(t) * 52 + thick;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (logo && logo.complete && logo.naturalWidth > 0) {
    drawFittedLogo(ctx, logo, fx, H * 0.39, 540, 220, "#ffffff");
  } else {
    ctx.save();
    ctx.translate(fx, H * 0.44);
    ctx.rotate(-0.04);
    ctx.textAlign = "center";
    ctx.font = `italic 700 185px "Instrument Serif", serif`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Coca-Cola", 0, 0);
    ctx.restore();
  }

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `700 32px "Inter Tight", sans-serif`;
  ctx.fillText("ORIGINAL TASTE", fx, H * 0.56);

  ctx.font = `italic 400 28px "Instrument Serif", serif`;
  ctx.fillText("Delicious & Refreshing", fx, H - 140);
  ctx.font = `700 28px "Inter Tight", sans-serif`;
  ctx.fillText("330 ml", fx, H - 72);
}

function drawSpriteFront(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  logo?: HTMLImageElement,
) {
  const fx = W * 0.5;
  const bg = ctx.createRadialGradient(fx, H * 0.45, 70, fx, H * 0.5, W * 0.48);
  bg.addColorStop(0, "#16c44e");
  bg.addColorStop(0.65, "#009438");
  bg.addColorStop(1, "#006626");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (logo && logo.complete && logo.naturalWidth > 0) {
    // Render official Sprite SVG over an offscreen white text-backing so cut-out letters are crisp white
    const lw = 560;
    const lh = Math.round((560 * (logo.naturalHeight || 648)) / (logo.naturalWidth || 917));
    const off = document.createElement("canvas");
    off.width = lw;
    off.height = lh;
    const octx = off.getContext("2d");
    if (octx) {
      // Draw white behind the letter area only (middle band)
      octx.fillStyle = "#ffffff";
      octx.beginPath();
      octx.moveTo(lw * 0.12, lh * 0.38);
      octx.lineTo(lw * 0.86, lh * 0.28);
      octx.lineTo(lw * 0.88, lh * 0.68);
      octx.lineTo(lw * 0.12, lh * 0.78);
      octx.closePath();
      octx.fill();
      octx.drawImage(logo, 0, 0, lw, lh);
      ctx.drawImage(off, fx - lw / 2, H * 0.45 - lh / 2);
    } else {
      drawFittedLogo(ctx, logo, fx, H * 0.45, 560, 390);
    }

    // Bright yellow lemon drop over the 'i'
    ctx.save();
    ctx.translate(fx + 26, H * 0.29);
    ctx.rotate(0.45);
    ctx.fillStyle = "#ffe600";
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(fx, H * 0.49);
    ctx.rotate(-0.14);
    ctx.textAlign = "center";
    ctx.font = `900 220px "Big Shoulders", sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Sprite", 0, 0);
    ctx.restore();
  }

  ctx.fillStyle = "#ffe600";
  ctx.textAlign = "center";
  ctx.font = `800 32px "Inter Tight", sans-serif`;
  ctx.fillText("LEMON-LIME", fx, H - 175);
  ctx.fillText("FLAVOURED DRINK", fx, H - 135);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 28px "Inter Tight", sans-serif`;
  ctx.fillText("330 ml", fx, H - 68);
}

function drawFantaFront(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  logo?: HTMLImageElement,
) {
  const fx = W * 0.5;
  const bg = ctx.createRadialGradient(fx, H * 0.45, 70, fx, H * 0.5, W * 0.45);
  bg.addColorStop(0, "#ff9100");
  bg.addColorStop(1, "#ff6800");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (logo && logo.complete && logo.naturalWidth > 0) {
    drawFittedLogo(ctx, logo, fx, H * 0.42, 540, 420);
  } else {
    ctx.fillStyle = "#0b4ea2";
    ctx.textAlign = "center";
    ctx.font = `900 215px "Big Shoulders", sans-serif`;
    ctx.fillText("Fanta", fx, H * 0.48);
  }

  // Orange wedge below wordmark
  ctx.save();
  ctx.translate(fx + 10, H * 0.67);
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.fillStyle = "#ffa200";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.fillStyle = "#fff3d6";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 60, 0, Math.PI * 2);
  ctx.fillStyle = "#ff6800";
  ctx.fill();
  ctx.strokeStyle = "#fff3d6";
  ctx.lineWidth = 4;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `800 30px "Inter Tight", sans-serif`;
  ctx.fillText("ORANGE FLAVOUR", fx, H - 125);
  ctx.font = `700 28px "Inter Tight", sans-serif`;
  ctx.fillText("330 ml", fx, H - 68);
}

function drawCampaFront(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  logo?: HTMLImageElement,
) {
  const fx = W * 0.5;
  const bg = ctx.createRadialGradient(fx, H * 0.45, 70, fx, H * 0.5, W * 0.45);
  bg.addColorStop(0, "#751ca8");
  bg.addColorStop(1, "#3d0761");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `italic 400 32px "Instrument Serif", serif`;
  ctx.fillText("The Great Indian Taste", fx, H * 0.23);

  if (logo && logo.complete && logo.naturalWidth > 0) {
    drawFittedLogo(ctx, logo, fx, H * 0.46, 540, 320);
  } else {
    ctx.save();
    ctx.translate(fx, H * 0.5);
    ctx.rotate(-0.14);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 185px "Big Shoulders", sans-serif`;
    ctx.fillText("CAMPA", 0, 0);
    ctx.restore();
  }

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `800 44px "Inter Tight", sans-serif`;
  ctx.fillText("C O L A", fx, H * 0.69);
  ctx.font = `700 28px "Inter Tight", sans-serif`;
  ctx.fillText("330 ml", fx, H - 68);
}

function drawMirindaFront(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  logo?: HTMLImageElement,
) {
  const fx = W * 0.5;
  const bg = ctx.createRadialGradient(fx, H * 0.45, 70, fx, H * 0.5, W * 0.48);
  bg.addColorStop(0, "#ff9100");
  bg.addColorStop(1, "#e64a00");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Green leaf & splash behind Mirinda
  ctx.save();
  ctx.translate(fx, H * 0.46);
  ctx.rotate(-0.12);
  ctx.fillStyle = "#0c7a3e";
  ctx.beginPath();
  ctx.ellipse(0, 0, 290, 118, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (logo && logo.complete && logo.naturalWidth > 0) {
    drawFittedLogo(ctx, logo, fx, H * 0.46, 520, 320);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = `900 190px "Big Shoulders", sans-serif`;
    ctx.fillText("MIRINDA", fx, H * 0.52);
  }

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `800 30px "Inter Tight", sans-serif`;
  ctx.fillText("TANGY ORANGE", fx, H - 125);
  ctx.font = `700 28px "Inter Tight", sans-serif`;
  ctx.fillText("330 ml", fx, H - 68);
}

function drawRedBullFront(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  logo?: HTMLImageElement,
) {
  const fx = W * 0.5;
  ctx.fillStyle = "#14378c";
  ctx.fillRect(0, 0, W, H);

  // Diagonal quartered silver panels
  const drawSilver = (pts: Array<[number, number]>) => {
    ctx.save();
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    const sg = ctx.createLinearGradient(fx - 300, 0, fx + 300, H);
    sg.addColorStop(0, "#d4dae6");
    sg.addColorStop(0.5, "#eef2f8");
    sg.addColorStop(1, "#bfc6d4");
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.restore();
  };

  drawSilver([
    [fx + 25, 0],
    [W * 0.78, 0],
    [W * 0.78, H * 0.54],
    [fx - 45, H * 0.54],
  ]);
  drawSilver([
    [W * 0.22, H * 0.54],
    [fx - 45, H * 0.54],
    [fx - 105, H],
    [W * 0.22, H],
  ]);

  if (logo && logo.complete && logo.naturalWidth > 0) {
    drawFittedLogo(ctx, logo, fx, H * 0.42, 460, 140);
  } else {
    ctx.fillStyle = "#d61f3c";
    ctx.textAlign = "center";
    ctx.font = `900 158px "Big Shoulders", sans-serif`;
    ctx.fillText("Red Bull", fx, H * 0.44);
  }

  // Always draw the iconic Golden Sun Disc + Twin Charging Red Bulls below the wordmark
  const sunY = H * 0.56;
  ctx.beginPath();
  ctx.arc(fx, sunY, 76, 0, Math.PI * 2);
  ctx.fillStyle = "#f5b800";
  ctx.fill();

  const drawBull = (dir: 1 | -1) => {
    ctx.save();
    ctx.translate(fx + dir * 8, sunY + 4);
    ctx.scale(dir * 0.68, 0.68);
    ctx.fillStyle = "#d61f3c";
    ctx.beginPath();
    ctx.moveTo(12, 14);
    ctx.quadraticCurveTo(54, -22, 126, -30);
    ctx.lineTo(152, -16);
    ctx.lineTo(118, 16);
    ctx.lineTo(142, 54);
    ctx.lineTo(92, 30);
    ctx.lineTo(40, 44);
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, 8);
    ctx.quadraticCurveTo(2, -16, 16, -28);
    ctx.lineTo(26, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawBull(-1);
  drawBull(1);

  ctx.fillStyle = "#d61f3c";
  ctx.textAlign = "center";
  ctx.font = `800 42px "Inter Tight", sans-serif`;
  ctx.fillText("ENERGY DRINK", fx, H * 0.72);

  ctx.fillStyle = "#14378c";
  ctx.font = `700 28px "Inter Tight", sans-serif`;
  ctx.fillText("330 ml", fx - 95, H - 105);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(W * 0.22, H - 72, W * 0.56, 72);
  ctx.fillStyle = "#14378c";
  ctx.font = `700 28px "Inter Tight", sans-serif`;
  ctx.fillText("Vitalizes Body and Mind®", fx, H - 26);
}

function drawBackPanel(
  ctx: CanvasRenderingContext2D,
  beer: Beer,
  centerX: number,
  H: number,
  logo?: HTMLImageElement,
): { descTop: number; descBottom: number; panelTop: number; panelBottom: number } {
  const panelW = 540;
  const x0 = centerX - panelW / 2;
  const isLightBack = beer.id === "red-bull";
  const nut = NUTRITION[beer.id] ?? NUTRITION["coca-cola"];

  ctx.save();
  if (beer.id === "red-bull") {
    ctx.fillStyle = "#14378c";
    ctx.fillRect(x0, 0, panelW * 0.48, H);
    ctx.fillStyle = "#e6eaf2";
    ctx.fillRect(x0 + panelW * 0.48, 0, panelW * 0.52, H);
  }

  const topY = 120;
  if (logo && logo.complete && logo.naturalWidth > 0) {
    drawFittedLogo(
      ctx,
      logo,
      centerX,
      topY - 20,
      240,
      86,
      beer.id === "coca-cola" ? "#ffffff" : undefined,
    );
  } else {
    ctx.fillStyle = beer.id === "red-bull" ? "#d61f3c" : "#ffffff";
    ctx.textAlign = "center";
    ctx.font = `900 58px "Big Shoulders", sans-serif`;
    ctx.fillText(beer.name, centerX, topY);
  }

  ctx.fillStyle = isLightBack ? "#14378c" : "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `700 20px "Inter Tight", sans-serif`;
  ctx.fillText(beer.style.toUpperCase(), centerX, topY + 38);

  // Green veg dot mark top-right
  const vx = x0 + panelW - 52;
  const vy = topY - 22;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(vx, vy, 28, 28);
  ctx.strokeStyle = "#118c3a";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(vx, vy, 28, 28);
  ctx.fillStyle = "#118c3a";
  ctx.beginPath();
  ctx.arc(vx + 14, vy + 14, 7, 0, Math.PI * 2);
  ctx.fill();

  const boxTop = topY + 62;
  const boxW = panelW - 56;
  const bx0 = centerX - boxW / 2;
  const boxH = 440;

  ctx.strokeStyle = isLightBack ? "#14378c" : "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(bx0, boxTop, boxW, boxH);

  ctx.fillStyle = isLightBack ? "#14378c" : "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `800 24px "Inter Tight", sans-serif`;
  ctx.fillText("NUTRITION INFORMATION", centerX, boxTop + 34);
  ctx.font = `500 18px "Inter Tight", sans-serif`;
  ctx.fillText("(Approx. values per 100 ml)", centerX, boxTop + 60);

  const rows: Array<[string, string]> = [
    ["Energy", nut.energy],
    ["Protein", "0 g"],
    ["Carbohydrate", nut.carb],
    ["  Total Sugars", nut.sugars],
    ["  Added Sugars", nut.addedSugars],
    ["Total Fat", "0 g"],
    ["Sodium", nut.sodium],
  ];

  const rowStart = boxTop + 82;
  const rowStep = 48;
  ctx.font = `600 21px "Inter Tight", sans-serif`;
  rows.forEach(([label, val], idx) => {
    const ry = rowStart + idx * rowStep;
    ctx.strokeStyle = isLightBack ? "rgba(20,55,140,0.4)" : "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx0 + 10, ry - 26);
    ctx.lineTo(bx0 + boxW - 10, ry - 26);
    ctx.stroke();

    ctx.fillStyle = isLightBack ? "#14378c" : "#ffffff";
    ctx.textAlign = "left";
    ctx.fillText(label, bx0 + 16, ry + 6);
    ctx.textAlign = "right";
    ctx.fillText(val, bx0 + boxW - 16, ry + 6);
  });

  const ingTop = boxTop + boxH + 42;
  ctx.fillStyle = isLightBack ? "#14378c" : "#ffffff";
  ctx.textAlign = "left";
  ctx.font = `600 15px "Inter Tight", sans-serif`;
  const words = nut.ingredients.split(" ");
  let line = "";
  let ly = ingTop;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > boxW - 125) {
      ctx.fillText(line, bx0, ly);
      line = w;
      ly += 22;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, bx0, ly);

  ctx.font = `italic 800 26px "Instrument Serif", serif`;
  ctx.fillText("fssai", bx0 + 50, ingTop + 145);
  ctx.font = `600 14px "Inter Tight", sans-serif`;
  ctx.fillText(nut.lic, bx0, ingTop + 172);

  const barX = bx0 + boxW - 92;
  const barY = ingTop + 10;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(barX - 6, barY - 6, 98, 225);
  ctx.fillStyle = "#111111";
  let by = barY;
  for (let b = 0; b < 46; b++) {
    const bh = ((b * 7 + beer.name.length) % 4) + 1.5;
    if (b % 2 === 0) ctx.fillRect(barX, by, 86, bh * 1.4);
    by += bh * 2.1;
    if (by > barY + 210) break;
  }

  ctx.fillStyle = isLightBack ? "#14378c" : "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `700 28px "Inter Tight", sans-serif`;
  ctx.fillText("330 ml", centerX, H - 56);

  ctx.restore();

  return {
    descTop: 1 - boxTop / H,
    descBottom: 1 - (boxTop + boxH) / H,
    panelTop: 1 - (topY - 40) / H,
    panelBottom: 1 - (H - 50) / H,
  };
}

function renderCanvas(
  canvas: HTMLCanvasElement,
  beer: Beer,
  scale: number,
  logo?: HTMLImageElement,
) {
  const ctx = canvas.getContext("2d")!;
  ctx.save();
  ctx.scale(scale, scale);
  const VW = 2048;
  const VH = 1316;

  if (beer.id === "coca-cola") drawCocaColaFront(ctx, VW, VH, logo);
  else if (beer.id === "fanta") drawFantaFront(ctx, VW, VH, logo);
  else if (beer.id === "sprite") drawSpriteFront(ctx, VW, VH, logo);
  else if (beer.id === "campa") drawCampaFront(ctx, VW, VH, logo);
  else if (beer.id === "mirinda") drawMirindaFront(ctx, VW, VH, logo);
  else drawRedBullFront(ctx, VW, VH, logo);

  const metrics = drawBackPanel(ctx, beer, 0, VH, logo);
  drawBackPanel(ctx, beer, VW, VH, logo);
  ctx.restore();
  return metrics;
}

export function paintBeerLabel(beer: Beer, isMobile = false): LabelPaintResult {
  const key = `${beer.id}:${isMobile ? "m" : "d"}`;
  const existing = labelCache.get(key);
  if (existing) return existing;

  const scale = isMobile ? 0.62 : 1;
  const W = Math.round(2048 * scale);
  const H = Math.round(1316 * scale);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;

  const cachedLogo = logoImageCache.get(beer.id);
  const metrics = renderCanvas(canvas, beer, scale, cachedLogo);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  // Load official brand logo SVG/PNG and repaint once decoded
  const src = LOGO_PATHS[beer.id];
  if (src && typeof Image !== "undefined" && !cachedLogo) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      logoImageCache.set(beer.id, img);
      renderCanvas(canvas, beer, scale, img);
      texture.needsUpdate = true;
    };
    img.src = src;
  }

  const result: LabelPaintResult = {
    texture,
    ...metrics,
  };
  labelCache.set(key, result);
  return result;
}

export function getAllLabelTextures(isMobile = false) {
  return BEERS.map((b) => paintBeerLabel(b, isMobile));
}
