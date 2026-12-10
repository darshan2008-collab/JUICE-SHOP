import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Authentic 330ml soda can proportions (stouter, classic Coke/Fanta/Sprite silhouette)
export const CAN_HEIGHT = 2.12;
export const CAN_RADIUS = 0.56;
export const LABEL_BOTTOM_Y = -0.84;
export const LABEL_TOP_Y = 0.78;
export const LABEL_HEIGHT = LABEL_TOP_Y - LABEL_BOTTOM_Y;

/**
 * Builds a cylinder wall where u=0.5 faces +Z and u=0/1 meets at -Z.
 * Left-to-right on the front (+Z) corresponds to increasing u (0.25 -> 0.75).
 */
export function createLabelGeometry(): THREE.BufferGeometry {
  const radialSegs = 96;
  const heightSegs = 24;
  const geo = new THREE.BufferGeometry();

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const y = LABEL_BOTTOM_Y + v * LABEL_HEIGHT;
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const nx = -Math.sin(theta);
      const nz = -Math.cos(theta);
      positions.push(CAN_RADIUS * nx, y, CAN_RADIUS * nz);
      normals.push(nx, 0, nz);
      uvs.push(u, v);
    }
  }

  const row = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * row + ix;
      const b = a + 1;
      const c = (iy + 1) * row + ix;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Smooth metallic shoulder (neck) + bottom chime matching 330ml can curvature.
 */
export function createShoulderGeometry(): THREE.BufferGeometry {
  const topPts: THREE.Vector2[] = [
    new THREE.Vector2(CAN_RADIUS, LABEL_TOP_Y - 0.005),
    new THREE.Vector2(CAN_RADIUS, LABEL_TOP_Y + 0.015),
    new THREE.Vector2(0.552, 0.81),
    new THREE.Vector2(0.528, 0.86),
    new THREE.Vector2(0.496, 0.92),
    new THREE.Vector2(0.474, 0.965),
    new THREE.Vector2(0.47, 0.99),
  ];
  const top = new THREE.LatheGeometry(topPts, 72);

  const botPts: THREE.Vector2[] = [
    new THREE.Vector2(0.46, -1.015),
    new THREE.Vector2(0.482, -0.98),
    new THREE.Vector2(0.525, -0.92),
    new THREE.Vector2(0.554, -0.87),
    new THREE.Vector2(CAN_RADIUS, LABEL_BOTTOM_Y + 0.005),
  ];
  const bot = new THREE.LatheGeometry(botPts, 72);

  const merged = mergeGeometries([top, bot], false);
  top.dispose();
  bot.dispose();
  return merged;
}

/**
 * Rolled top & bottom rims, countersunk lid, dome base, and pull-tab.
 */
export function createMetalGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Top rolled rim + countersunk lid
  const lidPts: THREE.Vector2[] = [
    new THREE.Vector2(0.47, 0.985),
    new THREE.Vector2(0.484, 1.008),
    new THREE.Vector2(0.486, 1.028),
    new THREE.Vector2(0.472, 1.04),
    new THREE.Vector2(0.454, 1.026),
    new THREE.Vector2(0.442, 0.985),
    new THREE.Vector2(0.415, 0.978),
    new THREE.Vector2(0.0, 0.98),
  ];
  parts.push(new THREE.LatheGeometry(lidPts, 64));

  // Bottom rolled rim + concave base
  const basePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.97),
    new THREE.Vector2(0.35, -0.985),
    new THREE.Vector2(0.435, -1.022),
    new THREE.Vector2(0.46, -1.032),
    new THREE.Vector2(0.468, -1.02),
    new THREE.Vector2(0.46, -1.008),
  ];
  parts.push(new THREE.LatheGeometry(basePts, 64));

  // Pull-tab base plate
  const tabBody = new THREE.BoxGeometry(0.18, 0.018, 0.28);
  tabBody.translate(0, 1.002, 0.045);
  parts.push(tabBody);

  // Pull-tab ring
  const tabRing = new THREE.TorusGeometry(0.068, 0.014, 10, 24);
  tabRing.rotateX(Math.PI / 2);
  tabRing.translate(0, 1.006, -0.075);
  parts.push(tabRing);

  // Center rivet
  const rivet = new THREE.CylinderGeometry(0.03, 0.034, 0.022, 16);
  rivet.translate(0, 1.01, 0.025);
  parts.push(rivet);

  const nonIndexed = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    g.deleteAttribute("uv");
    return g;
  });
  const merged = mergeGeometries(nonIndexed, false);
  parts.forEach((p) => p.dispose());
  nonIndexed.forEach((p) => p.dispose());
  return merged;
}
