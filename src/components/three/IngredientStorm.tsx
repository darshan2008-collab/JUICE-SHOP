"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BEERS } from "@/data/beers";
import { RIG, clamp01, damp, easeOutBack } from "@/lib/rig";
import { useStore } from "@/store/useStore";

const ORBIT_COUNT = 5;
const STORM_COUNT = 12;
const TOTAL_COUNT = ORBIT_COUNT + STORM_COUNT;

export function IngredientStorm() {
  const activeIndex = useStore((s) => s.activeIndex);
  const { viewport } = useThree();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const windRef = useRef({ wind: 1, phase: 0 });

  const seeds = useMemo(
    () =>
      Array.from({ length: TOTAL_COUNT }, (_, i) => ({
        angle0: (i / TOTAL_COUNT) * Math.PI * 2,
        speed: 0.55 + (i % 4) * 0.25,
        r: 0.45 + (i % 5) * 0.14,
        y0: ((i * 0.37) % 1) * 2 - 1,
        rise: 0.4 + (i % 3) * 0.25,
        delay: (i % 6) * 0.05,
        scaleVar: 0.75 + (i % 4) * 0.18,
      })),
    [],
  );

  const geo = useMemo(() => new THREE.DodecahedronGeometry(0.18, 1), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.45,
        metalness: 0.08,
      }),
    [],
  );

  useFrame((_, dt) => {
    const m = meshRef.current;
    if (!m) return;

    const active = RIG.burst > 0.01 && RIG.frost < 0.95;
    m.visible = active;
    if (!active) return;

    const beer = BEERS[activeIndex] ?? BEERS[0];
    const targetWind = 1 + Math.min(2.6, Math.abs(RIG.vel) / 650);
    const rate = targetWind > windRef.current.wind ? 5 : 1.4;
    windRef.current.wind = damp(windRef.current.wind, targetWind, rate, dt);
    windRef.current.phase += windRef.current.wind * dt;

    const halfW = viewport.width * 0.5;
    const halfH = viewport.height * 0.5;
    const c = new THREE.Color();

    for (let i = 0; i < TOTAL_COUNT; i++) {
      const s = seeds[i];
      const appear = easeOutBack(clamp01(RIG.burst * 1.5 - s.delay));

      if (i < ORBIT_COUNT) {
        const ang = s.angle0 + RIG.orbit * s.speed * 1.4 * Math.PI + windRef.current.phase * 0.6;
        const rad = (0.95 + s.r * 0.9) * (0.3 + 0.7 * appear);
        dummy.position.set(
          Math.cos(ang) * rad,
          (s.y0 * 0.8) * appear,
          Math.sin(ang) * rad,
        );
        dummy.scale.setScalar(0.85 * s.scaleVar * appear * RIG.burst);
      } else {
        const ang = s.angle0 - windRef.current.phase * 0.45 * s.speed;
        const rad = 1.2 + halfW * 0.95 * s.r;
        const rawY = ((s.y0 + windRef.current.phase * s.rise * 0.35 + 1) % 2) - 1;
        const edgeFade = 1 - Math.pow(Math.abs(rawY), 4);
        dummy.position.set(
          Math.cos(ang) * rad,
          rawY * halfH * 1.15,
          Math.max(-3.5, Math.min(2.0, Math.sin(ang) * rad * 0.45)),
        );
        dummy.scale.setScalar(0.9 * s.scaleVar * appear * edgeFade * RIG.burst);
      }

      dummy.rotation.set(
        windRef.current.phase * s.speed + i,
        windRef.current.phase * 0.7 + i * 0.5,
        i * 0.4,
      );
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);

      const ing = beer.ingredients[i % beer.ingredients.length];
      c.set(ing?.color ?? beer.colors.accent);
      m.setColorAt(i, c);
    }

    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geo, mat, TOTAL_COUNT]} visible={false} />;
}
