export type RigPose = {
  x: number;
  y: number;
  s: number;
  rx: number;
  ry: number;
  rz: number;
};

export type CardBox = {
  x: number; // viewport fraction from center (-0.5..0.5)
  y: number; // viewport fraction from center at rangeTop (-0.5..0.5)
  s: number; // box height / viewport height
  cx: number; // px center
  cy: number; // px center
};

export type Rig = {
  pose: RigPose;
  intro: number;
  story: number;
  range: number;
  bubbles: number;
  dive: number;
  deep: number;
  spot: number;
  read: number;
  burst: number;
  pop: number;
  orbit: number;
  frost: number;
  fizz: number;
  glass: number;
  lock: number;
  pour: number;
  coldClip: number;
  taproom: number;
  gx: number;
  gy: number;
  gs: number;
  readY: number;
  litRow: number;
  vel: number;
  rangeTop: number;
  rangeEnd: number;
  pointerX: number;
  pointerY: number;
  cardBoxes: CardBox[];
};

export const RIG: Rig = {
  pose: { x: 0, y: 0.02, s: 0.54, rx: 0.06, ry: -0.45, rz: -0.08 },
  intro: 0,
  story: 0,
  range: 0,
  bubbles: 0,
  dive: 0,
  deep: 0,
  spot: 0,
  read: 0,
  burst: 0,
  pop: 0,
  orbit: 0,
  frost: 0,
  fizz: 0,
  glass: 0,
  lock: 0,
  pour: 0,
  coldClip: 0,
  taproom: 0,
  gx: 0.2,
  gy: -0.08,
  gs: 0.42,
  readY: 0.05,
  litRow: 0.7,
  vel: 0,
  rangeTop: 0,
  rangeEnd: 0,
  pointerX: 0,
  pointerY: 0,
  cardBoxes: [],
};

export function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

export function damp(current: number, target: number, lambda: number, dt: number) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function easeOut(t: number) {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

export function easeOutBack(t: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp01(t) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}
