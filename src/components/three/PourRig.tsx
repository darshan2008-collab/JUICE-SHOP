"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BEERS } from "@/data/beers";
import { RIG, clamp01, smoothstep } from "@/lib/rig";
import { useStore } from "@/store/useStore";

const GLASS_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mv.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;

const GLASS_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    if (uOpacity <= 0.01) discard;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fresnel = pow(1.0 - abs(dot(n, v)), 2.8);
    float spec = pow(max(0.0, dot(reflect(-v, n), normalize(vec3(0.4, 0.7, 0.8)))), 22.0);
    float rimL = smoothstep(0.55, 0.95, abs(n.x)) * 0.38;
    float a = (0.04 + fresnel * 0.58 + spec * 0.55 + rimL) * uOpacity;
    vec3 col = mix(vec3(0.88, 0.92, 0.96), vec3(1.0, 0.96, 0.90), spec);
    gl_FragColor = vec4(col * a, a);
  }
`;

const STREAM_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uFlow;
  uniform float uStartU;
  uniform float uEndU;
  uniform vec3 uLip;
  uniform vec3 uHit;
  varying float vU;
  varying vec3 vNormal;

  void main() {
    float u = uv.y;
    vU = u;

    // Hide outside active stream front/tail
    float active = step(uStartU, u) * step(u, uEndU);

    // Ballistic arc from lip to hit
    vec3 p0 = uLip;
    vec3 p1 = mix(uLip, uHit, 0.45) + vec3(-0.08, 0.08, 0.0);
    vec3 p2 = uHit;
    float iu = 1.0 - u;
    vec3 center = iu * iu * p0 + 2.0 * iu * u * p1 + u * u * p2;

    vec3 tangent = normalize(2.0 * iu * (p1 - p0) + 2.0 * u * (p2 - p1));
    vec3 side = normalize(cross(tangent, vec3(0.0, 0.0, 1.0)));
    vec3 binorm = normalize(cross(tangent, side));

    float neck = pow(1.0 + u * 2.5, -0.25);
    float ripple = 1.0 + (0.08 * sin(u * 26.0 - uTime * 18.0) + 0.04 * sin(u * 42.0 - uTime * 27.0)) * u;
    float r = 0.042 * neck * ripple * active * uFlow;

    float ang = position.x * 6.2831853 + u * 4.0;
    vec3 offset = (side * cos(ang) + binorm * sin(ang)) * r;
    vNormal = normalize(side * cos(ang) + binorm * sin(ang));

    gl_Position = projectionMatrix * modelViewMatrix * vec4(center + offset, 1.0);
  }
`;

const STREAM_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uFlow;
  varying float vU;
  varying vec3 vNormal;
  void main() {
    if (uFlow <= 0.01) discard;
    float spec = pow(max(0.0, dot(normalize(vNormal), normalize(vec3(0.4, 0.6, 0.8)))), 8.0);
    vec3 col = uColor * (0.85 + spec * 0.55);
    gl_FragColor = vec4(col, 0.92 * uFlow);
  }
`;

export function PourRig() {
  const activeIndex = useStore((s) => s.activeIndex);
  const beer = BEERS[activeIndex] ?? BEERS[0];
  const { viewport } = useThree();

  const groupRef = useRef<THREE.Group>(null);
  const glassRef = useRef<THREE.Mesh>(null);
  const liquidRef = useRef<THREE.Mesh>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const streamRef = useRef<THREE.Mesh>(null);
  const poolRef = useRef<THREE.Mesh>(null);

  const glassGeo = useMemo(() => {
    // Tulip pint glass profile (height ~ 2.0, radius ~ 0.52..0.62)
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.44, 0.0),
      new THREE.Vector2(0.47, 0.06),
      new THREE.Vector2(0.49, 0.4),
      new THREE.Vector2(0.56, 1.25),
      new THREE.Vector2(0.58, 1.65),
      new THREE.Vector2(0.55, 1.98),
      new THREE.Vector2(0.57, 2.01),
      new THREE.Vector2(0.53, 2.0),
    ];
    return new THREE.LatheGeometry(pts, 56);
  }, []);

  const glassMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: GLASS_VERT,
        fragmentShader: GLASS_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { uOpacity: { value: 0 } },
      }),
    [],
  );

  const liquidGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, 0.09),
      new THREE.Vector2(0.44, 0.09),
      new THREE.Vector2(0.46, 0.4),
      new THREE.Vector2(0.525, 1.25),
      new THREE.Vector2(0.545, 1.65),
      new THREE.Vector2(0.515, 1.92),
      new THREE.Vector2(0.0, 1.92),
    ];
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  const streamGeo = useMemo(() => {
    const segU = 80;
    const segR = 16;
    const geo = new THREE.BufferGeometry();
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      for (let ir = 0; ir <= segR; ir++) {
        const r = ir / segR;
        pos.push(r, u, 0);
        uvs.push(r, u);
      }
    }
    const row = segR + 1;
    for (let iu = 0; iu < segU; iu++) {
      for (let ir = 0; ir < segR; ir++) {
        const a = iu * row + ir;
        const b = a + 1;
        const c = (iu + 1) * row + ir;
        const d = c + 1;
        idx.push(a, b, d, a, d, c);
      }
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    return geo;
  }, []);

  const streamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: STREAM_VERT,
        fragmentShader: STREAM_FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uFlow: { value: 0 },
          uStartU: { value: 0 },
          uEndU: { value: 1 },
          uLip: { value: new THREE.Vector3(-0.1, 2.42, 0) },
          uHit: { value: new THREE.Vector3(-0.02, 1.0, 0) },
          uColor: { value: new THREE.Color(BEERS[0].colors.liquid) },
        },
      }),
    [],
  );

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;

    const vis = RIG.glass * (1 - RIG.range);
    g.visible = vis > 0.01;
    if (!g.visible) return;

    const worldW = viewport.width;
    const worldH = viewport.height;
    const glassScale = (RIG.gs * worldH) / 2.0;

    // Glass slides up smoothly as RIG.glass -> 1
    const gyOffset = (1 - RIG.glass) * -1.4;
    g.position.set(RIG.gx * worldW, (RIG.gy + gyOffset) * worldH - glassScale, 0);
    g.scale.setScalar(glassScale);

    const gm = glassRef.current?.material as THREE.ShaderMaterial | undefined;
    if (gm) gm.uniforms.uOpacity.value = vis;

    const fill = smoothstep(0.12, 0.8, RIG.pour);
    const liquidY = 0.1 + (1.72 - 0.1) * fill;
    const headH = smoothstep(0.32, 0.96, RIG.pour) * 0.24;

    if (liquidRef.current) {
      liquidRef.current.visible = fill > 0.01;
      liquidRef.current.scale.set(1, Math.max(0.02, fill * 0.92), 1);
    }

    if (foamRef.current) {
      foamRef.current.visible = headH > 0.005;
      foamRef.current.position.y = liquidY + headH * 0.5;
      foamRef.current.scale.set(1, Math.max(0.01, headH / 0.24), 1);
    }

    if (poolRef.current) {
      poolRef.current.visible = fill > 0.05;
      poolRef.current.scale.setScalar(0.6 + fill * 0.8);
      (poolRef.current.material as THREE.MeshBasicMaterial).opacity = 0.28 * fill * vis;
    }

    // Stream
    const flow =
      RIG.pour > 0.075 && RIG.pour < 0.86
        ? smoothstep(0.075, 0.12, RIG.pour) * (1 - smoothstep(0.81, 0.86, RIG.pour))
        : 0;
    const sm = streamRef.current?.material as THREE.ShaderMaterial | undefined;
    if (sm) {
      sm.uniforms.uTime.value = clock.getElapsedTime();
      sm.uniforms.uFlow.value = flow;
      sm.uniforms.uStartU.value = clamp01((0.125 - RIG.pour) / 0.05) > 0 ? 0 : 0;
      sm.uniforms.uEndU.value = 1;
      sm.uniforms.uHit.value.set(-0.03, liquidY, 0);
      sm.uniforms.uColor.value.set(beer.colors.liquid);
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Pint glass */}
      <mesh ref={glassRef} geometry={glassGeo} material={glassMat} renderOrder={4} />

      {/* Liquid body */}
      <mesh ref={liquidRef} geometry={liquidGeo} renderOrder={2}>
        <meshPhysicalMaterial
          color={beer.colors.liquid}
          roughness={0.18}
          metalness={0.0}
          transmission={0.25}
          transparent
          opacity={0.94}
        />
      </mesh>

      {/* Creamy foam head */}
      <mesh ref={foamRef} position={[0, 1.5, 0]} renderOrder={3}>
        <cylinderGeometry args={[0.535, 0.525, 0.24, 48]} />
        <meshStandardMaterial color={beer.colors.foam} roughness={0.65} metalness={0.0} />
      </mesh>

      {/* Ballistic pouring stream */}
      <mesh ref={streamRef} geometry={streamGeo} material={streamMat} renderOrder={3} />

      {/* Light pool on counter */}
      <mesh ref={poolRef} position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.95, 32]} />
        <meshBasicMaterial color={beer.colors.liquid} transparent opacity={0.25} />
      </mesh>
    </group>
  );
}
