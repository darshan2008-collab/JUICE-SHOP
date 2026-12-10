"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BEERS } from "@/data/beers";
import { RIG } from "@/lib/rig";
import { useStore } from "@/store/useStore";

const DIVE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DIVE_FRAG = /* glsl */ `
  uniform float uDive;
  uniform float uDeep;
  uniform float uTime;
  uniform float uIsFront;
  uniform vec3 uBeerColor;
  uniform vec3 uFoamColor;
  uniform vec3 uDarkColor;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    if (uDive <= 0.005) discard;

    float y = vUv.y * 2.0 - 1.0;
    float x = vUv.x * 2.0 - 1.0;

    float level = -1.08 + 2.35 * uDive;
    float wave = 0.022 * sin(6.0 * x + uTime * 1.4)
               + 0.011 * sin(15.0 * x - uTime * 1.9)
               + 0.005 * sin(33.0 * x + uTime * 2.5);
    float surface = level + wave;

    float foamThick = 0.065 + 0.025 * noise(vec2(x * 12.0 + uTime * 0.4, uTime * 0.2));
    if (y > surface + foamThick) discard;

    float distFromSurface = surface - y;

    // Foam band
    if (distFromSurface < foamThick && distFromSurface > -foamThick) {
      float cell = noise(vec2(x * 38.0, (y - surface) * 65.0 - uTime * 0.6));
      float edge = smoothstep(foamThick, foamThick * 0.25, abs(distFromSurface));
      vec3 fc = mix(uFoamColor * 0.9, uFoamColor, cell);
      float a = mix(0.88, 0.96, uIsFront) * edge;
      gl_FragColor = vec4(fc, a * smoothstep(0.0, 0.08, uDive));
      return;
    }

    float depth = clamp((surface - y) * 0.55, 0.0, 1.0);
    vec3 glow = uBeerColor * 1.38 + vec3(0.12, 0.08, 0.02);
    vec3 col = mix(glow, uBeerColor, smoothstep(0.0, 0.28, depth));
    col = mix(col, uBeerColor * 0.42, smoothstep(0.28, 0.95, depth));

    // Slanted light shafts
    float shaftCoord = x * 4.5 + y * 2.2 - uTime * 0.12;
    float shafts = pow(max(0.0, sin(shaftCoord * 3.1) * 0.5 + 0.5), 4.0) * 0.22;
    shafts += pow(max(0.0, sin(shaftCoord * 5.7 + 1.4) * 0.5 + 0.5), 5.0) * 0.14;
    col += shafts * (1.0 - depth * 0.7) * uFoamColor;

    // Caustics near surface
    float caustics = noise(vec2(x * 14.0 + uTime * 0.5, y * 14.0 - uTime * 0.4));
    col += pow(caustics, 3.0) * 0.18 * (1.0 - smoothstep(0.0, 0.45, depth));

    // Deepen toward dark read room
    col = mix(col, uDarkColor * 0.35, uDeep);

    float alpha = mix(0.92, 0.24 + shafts * 0.35, uIsFront);
    alpha = mix(alpha, 0.95, uDeep * 0.65);
    alpha *= smoothstep(0.0, 0.08, uDive);
    // Fade out as we enter read section completely
    alpha *= 1.0 - smoothstep(0.6, 1.0, RIG_SPOT_FADE);

    gl_FragColor = vec4(col, alpha);
  }
`.replace("RIG_SPOT_FADE", "0.0");

export function DiveTide() {
  const activeIndex = useStore((s) => s.activeIndex);
  const beer = BEERS[activeIndex] ?? BEERS[0];
  const { viewport } = useThree();

  const backMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: DIVE_VERT,
        fragmentShader: DIVE_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uDive: { value: 0 },
          uDeep: { value: 0 },
          uTime: { value: 0 },
          uIsFront: { value: 0 },
          uBeerColor: { value: new THREE.Color(BEERS[0].colors.liquid) },
          uFoamColor: { value: new THREE.Color(BEERS[0].colors.foam) },
          uDarkColor: { value: new THREE.Color("#140b06") },
        },
      }),
    [],
  );

  const frontMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: DIVE_VERT,
        fragmentShader: DIVE_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uDive: { value: 0 },
          uDeep: { value: 0 },
          uTime: { value: 0 },
          uIsFront: { value: 1 },
          uBeerColor: { value: new THREE.Color(BEERS[0].colors.liquid) },
          uFoamColor: { value: new THREE.Color(BEERS[0].colors.foam) },
          uDarkColor: { value: new THREE.Color("#140b06") },
        },
      }),
    [],
  );

  // Bubble particles (deterministic seeded layout)
  const bubbleCount = 240;
  const bubbleGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(bubbleCount * 3);
    const seed = new Float32Array(bubbleCount);
    const frac = (n: number) => {
      const s = Math.sin(n) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < bubbleCount; i++) {
      pos[i * 3] = (frac(i * 1.13 + 0.7) - 0.5) * 14;
      pos[i * 3 + 1] = (frac(i * 2.71 + 1.3) - 0.5) * 8;
      pos[i * 3 + 2] = (frac(i * 3.97 + 2.1) - 0.5) * 4;
      seed[i] = 0.5 + frac(i * 5.23 + 0.4) * 1.2;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return geo;
  }, []);

  const bubbleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uAlpha: { value: 0 },
          uDive: { value: 0 },
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          varying float vDepth;
          void main() {
            vDepth = aSeed;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = (18.0 * aSeed) / max(1.0, -mv.z * 0.14);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uAlpha;
          varying float vDepth;
          void main() {
            if (uAlpha <= 0.01) discard;
            vec2 c = gl_PointCoord - 0.5;
            float r = length(c) * 2.0;
            if (r > 1.0) discard;
            float ring = smoothstep(0.45, 0.85, r) * (1.0 - smoothstep(0.85, 1.0, r));
            float highlight = smoothstep(0.25, 0.0, length(c - vec2(-0.18, 0.18)));
            float a = (ring * 0.65 + highlight * 0.55) * uAlpha;
            gl_FragColor = vec4(1.0, 0.96, 0.88, a);
          }
        `,
      }),
    [],
  );

  const backRef = useRef<THREE.Mesh>(null);
  const frontRef = useRef<THREE.Mesh>(null);
  const pointsRef = useRef<THREE.Points>(null);

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime();
    const active = RIG.dive > 0.005 && RIG.spot < 0.95 && RIG.burst < 0.5 && RIG.range < 0.1;

    if (backRef.current) backRef.current.visible = active;
    if (frontRef.current) frontRef.current.visible = active;

    if (active) {
      const fadeOut =
        (1 - Math.max(0, Math.min(1, (RIG.spot - 0.2) / 0.75))) *
        (1 - Math.max(0, Math.min(1, RIG.burst * 2)));
      for (const mesh of [backRef.current, frontRef.current]) {
        const m = mesh?.material as THREE.ShaderMaterial | undefined;
        if (!m) continue;
        m.uniforms.uDive.value = RIG.dive * fadeOut;
        m.uniforms.uDeep.value = RIG.deep;
        m.uniforms.uTime.value = t;
        m.uniforms.uBeerColor.value.set(beer.colors.liquid);
        m.uniforms.uFoamColor.value.set(beer.colors.foam);
      }
    }

    // Bubbles in Dive & Cold sections only
    const bubbleVis = Math.max(
      RIG.dive * (1 - RIG.spot) * (1 - RIG.burst) * (1 - RIG.range),
      RIG.bubbles * (1 - RIG.range),
    );
    if (pointsRef.current) {
      pointsRef.current.visible = bubbleVis > 0.01;
      const pm = pointsRef.current.material as THREE.ShaderMaterial;
      pm.uniforms.uAlpha.value = bubbleVis * 0.75;
      if (bubbleVis > 0.01) {
        const attr = pointsRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const speedMul = 0.9 + Math.min(4, Math.abs(RIG.vel) / 500);
        for (let i = 0; i < bubbleCount; i++) {
          arr[i * 3 + 1] += dt * speedMul * (0.4 + (i % 5) * 0.14);
          arr[i * 3] += Math.sin(t * 2 + i) * dt * 0.08;
          if (arr[i * 3 + 1] > 4) arr[i * 3 + 1] = -4;
        }
        attr.needsUpdate = true;
      }
    }
  });

  const w = Math.max(16, viewport.width * 2.2);
  const h = Math.max(10, viewport.height * 2.2);

  return (
    <group>
      <mesh ref={backRef} position={[0, 0, -3.5]} material={backMat} visible={false}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh ref={frontRef} position={[0, 0, 2.2]} material={frontMat} visible={false}>
        <planeGeometry args={[w * 0.75, h * 0.75]} />
      </mesh>
      <points ref={pointsRef} geometry={bubbleGeo} material={bubbleMat} visible={false} />
    </group>
  );
}
