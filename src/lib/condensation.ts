import * as THREE from "three";

export type CondensationMaps = {
  normalMap: THREE.DataTexture;
  dataMap: THREE.DataTexture;
  mistMap: THREE.DataTexture;
};

let cachedMaps: CondensationMaps | null = null;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrappingValueNoise(W: number, H: number, gx: number, gy: number, rand: () => number) {
  const grid = new Float32Array(gx * gy);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  const out = new Float32Array(W * H);

  for (let y = 0; y < H; y++) {
    const fy = (y / H) * gy;
    const y0 = Math.floor(fy) % gy;
    const y1 = (y0 + 1) % gy;
    const ty = fy - Math.floor(fy);
    const sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < W; x++) {
      const fx = (x / W) * gx;
      const x0 = Math.floor(fx) % gx;
      const x1 = (x0 + 1) % gx;
      const tx = fx - Math.floor(fx);
      const sx = tx * tx * (3 - 2 * tx);

      const v00 = grid[y0 * gx + x0];
      const v10 = grid[y0 * gx + x1];
      const v01 = grid[y1 * gx + x0];
      const v11 = grid[y1 * gx + x1];
      const a = v00 + (v10 - v00) * sx;
      const b = v01 + (v11 - v01) * sx;
      out[y * W + x] = a + (b - a) * sy;
    }
  }
  return out;
}

export function generateCondensationMaps(isMobile = false): CondensationMaps {
  if (cachedMaps) return cachedMaps;

  const W = isMobile ? 256 : 384;
  const H = isMobile ? 164 : 248;
  const rand = mulberry32(133742);

  const mist = wrappingValueNoise(W, H, 14, 9, rand);
  for (let i = 0; i < mist.length; i++) {
    mist[i] = Math.min(1, mist[i] * (0.65 + 0.35 * rand()));
  }

  const height = new Float32Array(W * H);
  const coverage = new Float32Array(W * H);

  const stampBead = (cx: number, cy: number, r: number, sag: number, haloFactor: number) => {
    const hr = Math.ceil(r * haloFactor);
    for (let dy = -hr; dy <= hr; dy++) {
      const py = cy + dy;
      if (py < 0 || py >= H) continue;
      for (let dx = -hr; dx <= hr; dx++) {
        const px = ((cx + dx) % W + W) % W;
        const distSq = dx * dx + (dy - sag * r * 0.25) * (dy - sag * r * 0.25);
        const dist = Math.sqrt(distSq);
        const idx = py * W + px;
        if (dist <= r * haloFactor) {
          const haloClear = 1 - Math.max(0, (dist - r) / (r * (haloFactor - 1) + 0.001));
          mist[idx] *= 1 - haloClear * 0.85;
        }
        if (dist < r) {
          const u = dist / r;
          const h = Math.sqrt(Math.max(0, 1 - u * u)) * (0.7 + 0.3 * (r / 14));
          if (h > height[idx]) height[idx] = h;
          coverage[idx] = Math.max(coverage[idx], 1 - Math.pow(u, 4));
        }
      }
    }
  };

  const passes: Array<[number, number, number, number, number]> = isMobile
    ? [
        [45, 5, 9, 0.35, 1.5],
        [280, 2.2, 5, 0.12, 1.4],
        [950, 1.0, 2.2, 0, 1.25],
      ]
    : [
        [65, 6, 11, 0.4, 1.55],
        [450, 2.5, 5.5, 0.15, 1.45],
        [1600, 1.1, 2.4, 0, 1.3],
      ];

  for (const [tries, rMin, rMax, sag, halo] of passes) {
    for (let i = 0; i < tries; i++) {
      const cx = Math.floor(rand() * W);
      const cy = Math.floor(rand() * H);
      if (coverage[cy * W + cx] > 0.25) continue;
      const r = rMin + rand() * (rMax - rMin);
      stampBead(cx, cy, r, sag, halo);
    }
  }

  // 9 runners sliding down
  for (let k = 0; k < 9; k++) {
    let rx = Math.floor(rand() * W);
    const yStart = Math.floor(rand() * H * 0.45);
    const len = Math.floor(65 + rand() * 190);
    const r = 4.5 + rand() * 3.5;
    for (let step = 0; step < len; step += 2) {
      const ry = yStart + step;
      if (ry >= H - 6) break;
      rx = (rx + (rand() < 0.3 ? (rand() < 0.5 ? -1 : 1) : 0) + W) % W;
      // wipe clean channel
      for (let dx = -Math.ceil(r * 1.1); dx <= Math.ceil(r * 1.1); dx++) {
        const px = (rx + dx + W) % W;
        mist[ry * W + px] *= 0.15;
      }
      if (step % 14 === 0) {
        stampBead(rx, ry, r * 0.55, 0.2, 1.2);
      }
    }
    stampBead(rx, Math.min(H - 8, yStart + len), r * 1.25, 0.45, 1.5);
  }

  const normalBytes = new Uint8Array(W * H * 4);
  const dataBytes = new Uint8Array(W * H * 4);
  const mistBytes = new Uint8Array(W * H * 4);

  for (let y = 0; y < H; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(H - 1, y + 1);
    for (let x = 0; x < W; x++) {
      const xm = (x - 1 + W) % W;
      const xp = (x + 1) % W;
      const idx = y * W + x;
      const dx = (height[y * W + xp] - height[y * W + xm]) * 2.4;
      const dy = (height[yp * W + x] - height[ym * W + x]) * 2.4;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = invLen;

      const p = idx * 4;
      normalBytes[p] = Math.round((nx * 0.5 + 0.5) * 255);
      normalBytes[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalBytes[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalBytes[p + 3] = 255;

      const hVal = height[idx];
      dataBytes[p] = Math.round(Math.max(0, Math.min(1, 0.5 + nx * hVal * 0.42)) * 255);
      dataBytes[p + 1] = Math.round(Math.max(0, Math.min(1, 0.5 + ny * hVal * 0.42)) * 255);
      dataBytes[p + 2] = Math.round(Math.max(0, Math.min(1, coverage[idx])) * 255);
      dataBytes[p + 3] = 255;

      const m = Math.round(Math.max(0, Math.min(1, mist[idx])) * 255);
      mistBytes[p] = m;
      mistBytes[p + 1] = m;
      mistBytes[p + 2] = m;
      mistBytes[p + 3] = 255;
    }
  }

  const makeTex = (bytes: Uint8Array) => {
    const tex = new THREE.DataTexture(bytes, W, H, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  cachedMaps = {
    normalMap: makeTex(normalBytes),
    dataMap: makeTex(dataBytes),
    mistMap: makeTex(mistBytes),
  };
  return cachedMaps;
}
