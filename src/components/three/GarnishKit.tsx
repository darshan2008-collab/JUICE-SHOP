"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BEERS, type Beer } from "@/data/beers";
import { RIG, clamp01, damp, easeOut, easeOutBack } from "@/lib/rig";
import { useStore } from "@/store/useStore";

function createIngredientGeo(kind: string): THREE.BufferGeometry {
  if (kind === "hop") {
    const g = new THREE.ConeGeometry(0.16, 0.34, 7, 3);
    g.rotateX(Math.PI);
    return g;
  }
  if (kind === "citrus" || kind === "kokum" || kind === "berry") {
    return new THREE.SphereGeometry(0.18, 20, 16);
  }
  if (kind === "mango") {
    const g = new THREE.SphereGeometry(0.18, 20, 16);
    g.scale(0.82, 1.25, 0.82);
    return g;
  }
  if (kind === "bean") {
    const g = new THREE.SphereGeometry(0.14, 16, 12);
    g.scale(0.75, 1.2, 0.6);
    return g;
  }
  if (kind === "salt") {
    return new THREE.OctahedronGeometry(0.12, 0);
  }
  if (kind === "grain" || kind === "oat") {
    const g = new THREE.CapsuleGeometry(0.06, 0.18, 6, 10);
    return g;
  }
  if (kind === "nib") {
    return new THREE.DodecahedronGeometry(0.11, 0);
  }
  // leaf
  const g = new THREE.SphereGeometry(0.15, 12, 8);
  g.scale(0.55, 1.35, 0.14);
  return g;
}

const SLOTS = [
  // 2 large fruits
  { x: -0.78, y: 0.34, z: 0.15, size: 1.05, delay: 0.0, isPrimary: true, isChar: false, isLeaf: false },
  { x: 0.72, y: -0.22, z: 0.32, size: 0.92, delay: 0.08, isPrimary: true, isChar: true, isLeaf: false },
  // 3 small secondary
  { x: -1.15, y: -0.15, z: -0.15, size: 0.48, delay: 0.14, isPrimary: false, isChar: false, isLeaf: false },
  { x: 0.92, y: 0.56, z: -0.1, size: 0.46, delay: 0.18, isPrimary: false, isChar: false, isLeaf: false },
  { x: 1.22, y: 0.05, z: -0.2, size: 0.44, delay: 0.22, isPrimary: false, isChar: false, isLeaf: false },
  // 4 leaves
  { x: -0.72, y: -0.68, z: 0.22, size: 0.85, delay: 0.1, isPrimary: false, isChar: false, isLeaf: true },
  { x: 0.65, y: -0.78, z: 0.18, size: 0.95, delay: 0.15, isPrimary: false, isChar: false, isLeaf: true },
  { x: 1.38, y: -0.92, z: 0.12, size: 0.82, delay: 0.2, isPrimary: false, isChar: false, isLeaf: true },
  { x: 1.25, y: 0.82, z: -0.12, size: 0.78, delay: 0.25, isPrimary: false, isChar: false, isLeaf: true },
];

function CharacterFace({ beer }: { beer: Beer }) {
  const faceRef = useRef<THREE.Group>(null);
  const leftPupilRef = useRef<THREE.Mesh>(null);
  const rightPupilRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const breathRef = useRef<THREE.Group>(null);
  const cheekLRef = useRef<THREE.Mesh>(null);
  const cheekRRef = useRef<THREE.Mesh>(null);

  const stateRef = useRef({
    px: 0,
    py: 0,
    nextBlink: 2.5,
    blinkEnd: 0,
    nextBreath: 1.8,
  });

  const breathParticles = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        speed: 0.9 + (i % 4) * 0.25,
        spreadY: ((i % 5) - 2) * 0.065,
        phase: i * 0.11,
        size: 0.04 + (i % 3) * 0.022,
      })),
    [],
  );

  const breathColor = useMemo(() => {
    switch (beer.id) {
      case "coca-cola":
        return "#e61d2b";
      case "fanta":
        return "#ff8800";
      case "sprite":
        return "#69e05a";
      case "campa":
        return "#b347e6";
      case "mirinda":
        return "#ff5500";
      case "red-bull":
        return "#f5b800";
      default:
        return "#ff7b1c";
    }
  }, [beer.id]);

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    const s = stateRef.current;

    // Face always looks at camera
    if (faceRef.current) {
      faceRef.current.quaternion.identity();
    }

    // Pupils chase pointer
    s.px = damp(s.px, RIG.pointerX * 0.022, 8, dt);
    s.py = damp(s.py, RIG.pointerY * 0.022, 8, dt);
    if (leftPupilRef.current) leftPupilRef.current.position.set(s.px, s.py, 0.012);
    if (rightPupilRef.current) rightPupilRef.current.position.set(s.px, s.py, 0.012);

    // Blink every 2.2 - 4.8s
    if (t > s.nextBlink) {
      s.blinkEnd = t + 0.15;
      s.nextBlink = t + 2.2 + Math.random() * 2.6;
    }
    const eyeScaleY = t < s.blinkEnd ? 0.12 : 1;
    if (leftEyeRef.current) leftEyeRef.current.scale.y = eyeScaleY;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = eyeScaleY;

    // Breath every ~9s
    const cycle = (t - 1.6) % 9.0;
    const isBreathing = t > 1.6 && cycle >= 0 && cycle < 1.3;
    const breathP = isBreathing ? cycle / 1.3 : 0;

    if (cheekLRef.current && cheekRRef.current) {
      const cScale = isBreathing ? 1 + 0.7 * Math.sin(Math.PI * breathP) : 1;
      cheekLRef.current.scale.setScalar(cScale);
      cheekRRef.current.scale.setScalar(cScale);
    }

    if (breathRef.current) {
      breathRef.current.visible = isBreathing && RIG.story < 0.35;
      if (isBreathing) {
        breathRef.current.children.forEach((child, idx) => {
          const bp = breathParticles[idx];
          if (!bp) return;
          const u = clamp01((breathP - bp.phase * 0.4) * 1.4);
          child.position.set(-0.14 - u * 0.62 * bp.speed, -0.04 + bp.spreadY * u * 2.2, 0.14);
          const sc = Math.sin(Math.PI * u) * (1 + u * 0.6);
          child.scale.setScalar(Math.max(0.001, sc));
        });
      }
    }
  });

  return (
    <group ref={faceRef} position={[0, 0, 0.2]}>
      {/* Left Eye */}
      <group ref={leftEyeRef} position={[-0.065, 0.045, 0]}>
        <mesh>
          <circleGeometry args={[0.056, 20]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
        <mesh position={[0, 0, 0.005]}>
          <circleGeometry args={[0.048, 20]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh ref={leftPupilRef} position={[0, 0, 0.012]}>
          <circleGeometry args={[0.025, 16]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
      </group>

      {/* Right Eye */}
      <group ref={rightEyeRef} position={[0.065, 0.045, 0]}>
        <mesh>
          <circleGeometry args={[0.056, 20]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
        <mesh position={[0, 0, 0.005]}>
          <circleGeometry args={[0.048, 20]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh ref={rightPupilRef} position={[0, 0, 0.012]}>
          <circleGeometry args={[0.025, 16]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
      </group>

      {/* Blush Cheeks */}
      <mesh ref={cheekLRef} position={[-0.115, -0.025, 0.004]}>
        <circleGeometry args={[0.032, 14]} />
        <meshBasicMaterial color="#ff6f8d" transparent opacity={0.8} />
      </mesh>
      <mesh ref={cheekRRef} position={[0.115, -0.025, 0.004]}>
        <circleGeometry args={[0.032, 14]} />
        <meshBasicMaterial color="#ff6f8d" transparent opacity={0.8} />
      </mesh>

      {/* Smile */}
      <mesh position={[0, -0.042, 0.006]} rotation={[0, 0, Math.PI]}>
        <circleGeometry args={[0.045, 16, 0, Math.PI]} />
        <meshBasicMaterial color="#16120e" />
      </mesh>
      {/* Pink Tongue */}
      <mesh position={[0, -0.062, 0.009]}>
        <circleGeometry args={[0.024, 12]} />
        <meshBasicMaterial color="#ff5c77" />
      </mesh>

      {/* Breath Stream */}
      <group ref={breathRef} visible={false}>
        {breathParticles.map((bp, i) => (
          <mesh key={i}>
            <circleGeometry args={[bp.size, 12]} />
            <meshBasicMaterial color={breathColor} transparent opacity={0.88} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function BeerGarnishSet({ beer, index }: { beer: Beer; index: number }) {
  const activeIndex = useStore((s) => s.activeIndex);
  const direction = useStore((s) => s.direction);
  const groupRef = useRef<THREE.Group>(null);
  const switchTimeRef = useRef(0);
  const modeRef = useRef<"idle" | "arriving" | "leaving">(index === 0 ? "arriving" : "idle");
  const prevActiveRef = useRef(activeIndex === index);

  const geos = useMemo(() => {
    const primary = createIngredientGeo(beer.ingredients[0]?.kind ?? "citrus");
    const secondary = createIngredientGeo(beer.ingredients[1]?.kind ?? "hop");
    const leaf = createIngredientGeo("leaf");
    return { primary, secondary, leaf };
  }, [beer.ingredients]);

  const mats = useMemo(() => {
    const primary = new THREE.MeshStandardMaterial({
      color: beer.ingredients[0]?.color ?? beer.colors.accent,
      roughness: 0.42,
      metalness: 0.05,
    });
    const secondary = new THREE.MeshStandardMaterial({
      color: beer.ingredients[1]?.color ?? "#7da842",
      roughness: 0.48,
      metalness: 0.05,
    });
    const leaf = new THREE.MeshStandardMaterial({
      color: "#5da62b",
      roughness: 0.45,
      metalness: 0.02,
    });
    return { primary, secondary, leaf };
  }, [beer.colors.accent, beer.ingredients]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const isNowActive = activeIndex === index;
    if (isNowActive !== prevActiveRef.current) {
      prevActiveRef.current = isNowActive;
      switchTimeRef.current = t;
      modeRef.current = isNowActive ? "arriving" : "leaving";
    }

    const g = groupRef.current;
    if (!g) return;

    const age = t - switchTimeRef.current;
    if (!isNowActive && modeRef.current === "idle") {
      g.visible = false;
      return;
    }
    if (modeRef.current === "leaving" && age > 0.9) {
      modeRef.current = "idle";
      g.visible = false;
      return;
    }

    const heroVis = clamp01(1 - RIG.story * 2.2) * clamp01(RIG.intro * 1.4);
    if (heroVis <= 0.01) {
      g.visible = false;
      return;
    }
    g.visible = true;

    const spread = 1 + RIG.story * 1.5;

    g.children.forEach((child, idx) => {
      const slot = SLOTS[idx];
      if (!slot) return;

      let px = slot.x * spread;
      let py = slot.y * spread;
      const pz = slot.z;
      let sc = slot.size * heroVis;
      let rotSpin = 0;

      if (modeRef.current === "arriving") {
        const p = clamp01((age - 0.15 - slot.delay * 0.7) / 0.95);
        sc *= easeOutBack(p);
        px += direction * 2.4 * (1 - easeOut(p));
        rotSpin = 4 * (1 - p);
      } else if (modeRef.current === "leaving") {
        const q = clamp01(age / 0.75);
        const q2 = q * q;
        px += -direction * 3.0 * q2;
        py += 1.4 * q2;
        sc *= 1 - 0.6 * q;
        rotSpin = q * 6;
      } else {
        py += Math.sin(t * (1.2 + idx * 0.15) + idx) * 0.025;
      }

      // Pointer parallax by depth
      px += RIG.pointerX * (0.08 + idx * 0.012);
      py += RIG.pointerY * (0.05 + idx * 0.008);

      child.position.set(px, py, pz);
      child.scale.setScalar(Math.max(0.001, sc));
      if (!slot.isChar) {
        child.rotation.set(
          Math.sin(t * 0.5 + idx) * 0.35 + rotSpin * 0.4,
          t * 0.4 + idx + rotSpin,
          Math.cos(t * 0.4 + idx) * 0.25,
        );
      } else {
        child.rotation.set(0, 0, Math.sin(t * 1.1) * 0.06);
      }
    });
  });

  return (
    <group ref={groupRef}>
      {SLOTS.map((slot, idx) => {
        const geo = slot.isLeaf ? geos.leaf : slot.isPrimary ? geos.primary : geos.secondary;
        const mat = slot.isLeaf ? mats.leaf : slot.isPrimary ? mats.primary : mats.secondary;
        return (
          <group key={idx}>
            <mesh geometry={geo} material={mat} />
            {slot.isChar ? <CharacterFace beer={beer} /> : null}
          </group>
        );
      })}
    </group>
  );
}

export function GarnishKit() {
  return (
    <group>
      {BEERS.map((beer, i) => (
        <BeerGarnishSet key={beer.id} beer={beer} index={i} />
      ))}
    </group>
  );
}
