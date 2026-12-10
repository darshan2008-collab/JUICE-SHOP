"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { BEERS } from "@/data/beers";
import {
  CAN_HEIGHT,
  createLabelGeometry,
  createMetalGeometry,
  createShoulderGeometry,
} from "@/lib/canGeometry";
import { generateCondensationMaps } from "@/lib/condensation";
import { HERO_SLIDER } from "@/lib/heroState";
import { paintBeerLabel } from "@/lib/labels";
import { RIG, clamp01, damp, easeOut, lerp } from "@/lib/rig";
import { VIEW } from "@/lib/view";
import { useStore } from "@/store/useStore";
import { getHeroPose } from "@/components/Director";
import { DiveTide } from "@/components/three/DiveTide";
import { GarnishKit } from "@/components/three/GarnishKit";
import { IngredientStorm } from "@/components/three/IngredientStorm";
import { PourRig } from "@/components/three/PourRig";

type CanShaderUniforms = {
  uSpot: { value: number };
  uLitRow: { value: number };
  uFrost: { value: number };
  uDataMap: { value: THREE.Texture | null };
  uMistMap: { value: THREE.Texture | null };
};

function CanMesh({
  index,
  labelGeo,
  shoulderGeo,
  metalGeo,
  condMaps,
}: {
  index: number;
  labelGeo: THREE.BufferGeometry;
  shoulderGeo: THREE.BufferGeometry;
  metalGeo: THREE.BufferGeometry;
  condMaps: ReturnType<typeof generateCondensationMaps>;
}) {
  const group = useRef<THREE.Group>(null);
  const beer = BEERS[index];

  const labelMeshRef = useRef<THREE.Mesh>(null);
  const labelResult = useMemo(() => paintBeerLabel(beer, false), [beer]);

  const uniformsRef = useRef<CanShaderUniforms>({
    uSpot: { value: 0 },
    uLitRow: { value: 0.7 },
    uFrost: { value: 0 },
    uDataMap: { value: condMaps.dataMap },
    uMistMap: { value: condMaps.mistMap },
  });

  const labelMat = useMemo(() => {
    const uniforms = uniformsRef.current;
    const mat = new THREE.MeshPhysicalMaterial({
      map: labelResult.texture,
      metalness: 0.36,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      normalMap: condMaps.normalMap,
      normalScale: new THREE.Vector2(0, 0),
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSpot = uniforms.uSpot;
      shader.uniforms.uLitRow = uniforms.uLitRow;
      shader.uniforms.uFrost = uniforms.uFrost;
      shader.uniforms.uDataMap = uniforms.uDataMap;
      shader.uniforms.uMistMap = uniforms.uMistMap;

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uSpot;
          uniform float uLitRow;
          uniform float uFrost;
          uniform sampler2D uDataMap;
          uniform sampler2D uMistMap;`,
        )
        .replace(
          "#include <map_fragment>",
          `#ifdef USE_MAP
            vec2 labelUv = vMapUv;
            if (uFrost > 0.01) {
              vec4 cData = texture2D(uDataMap, labelUv);
              vec2 refractOff = (cData.rg - 0.5) * 0.045 * uFrost;
              float bead = cData.b * uFrost;
              float mist = texture2D(uMistMap, labelUv).r * uFrost;
              vec4 sampledDiffuseColor = texture2D(map, labelUv + refractOff);
              // Wet print deepens, mist pales
              sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, sampledDiffuseColor.rgb * 0.78, bead * 0.55);
              sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(0.86, 0.92, 0.97), mist * 0.24);
              diffuseColor *= sampledDiffuseColor;
            } else {
              vec4 sampledDiffuseColor = texture2D(map, labelUv);
              diffuseColor *= sampledDiffuseColor;
            }
            if (uSpot > 0.01) {
              float d = abs(labelUv.y - uLitRow);
              float band = exp(-(d * d) / (2.0 * 0.036 * 0.036));
              float spill = exp(-(d * d) / (2.0 * 0.14 * 0.14)) * 0.22;
              float lightMask = mix(1.0, 0.10 + band * 1.15 + spill, uSpot);
              diffuseColor.rgb *= lightMask;
            }
          #endif`,
        );
    };
    return mat;
  }, [condMaps.normalMap, labelResult.texture]);

  const shoulderMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: beer.colors.lid,
        metalness: 0.94,
        roughness: 0.16,
      }),
    [beer.colors.lid],
  );

  const metalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: beer.id === "nightjar" ? "#d4a64a" : "#deded8",
        metalness: 0.96,
        roughness: 0.2,
      }),
    [beer.id],
  );

  const stateRef = useRef({
    x: 0,
    y: -1.6,
    s: 0.5,
    rx: 0,
    ry: 0,
    rz: 0,
    openTurn: 0,
    wasOpen: false,
  });

  const { viewport } = useThree();

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;

    const store = useStore.getState();
    const isActive = store.activeIndex === index;
    const isHovered = store.hoveredCard === index;
    const isOpen = store.openCard === index;
    const t = clock.getElapsedTime();

    if (isOpen && !stateRef.current.wasOpen) {
      stateRef.current.openTurn += Math.PI * 2;
    }
    stateRef.current.wasOpen = isOpen;

    // 1. Hero pose
    const baseHero = getHeroPose();
    const canSlider = HERO_SLIDER.cans[index] ?? { off: 1, side: 1 };
    const off = canSlider.off;
    const side = canSlider.side;

    const hx = baseHero.x + side * off * 0.22;
    const hy = baseHero.y - off * 1.15 + Math.sin(t * 0.9 + index) * 0.012 + (1 - easeOut(RIG.intro)) * 0.85;
    const hs = baseHero.s;
    const hrx = baseHero.rx + off * 0.35;
    const hry = baseHero.ry + side * off * 1.3 * Math.PI + Math.sin(t * 0.6 + index) * 0.22;
    const hrz = baseHero.rz + side * off * 0.85;

    // 2. Story pose
    const sx = isActive ? RIG.pose.x : hx + side * 0.5;
    const sy = isActive ? RIG.pose.y : hy - 1.4;
    const ss = isActive ? RIG.pose.s : hs;
    const srx = isActive ? RIG.pose.rx : hrx;
    const sry = isActive ? RIG.pose.ry : hry;
    const srz = isActive ? RIG.pose.rz : hrz;

    const storyT = easeOut(RIG.story);
    let tx = lerp(hx, sx, storyT);
    let ty = lerp(hy, sy, storyT);
    let ts = lerp(hs, ss, storyT);
    let trx = lerp(hrx, srx, storyT);
    let tryy = lerp(hry, sry, storyT);
    let trz = lerp(hrz, srz, storyT);

    // Read section: keep lit row at fixed screen height
    if (isActive && RIG.spot > 0.01) {
      const r = Math.min(1, RIG.read / 0.9);
      const litRow =
        r < 0.1
          ? lerp(labelResult.panelTop, labelResult.descTop, r / 0.1)
          : r < 0.86
            ? lerp(labelResult.descTop, labelResult.descBottom, (r - 0.1) / 0.76)
            : lerp(labelResult.descBottom, labelResult.panelBottom, (r - 0.86) / 0.14);

      uniformsRef.current.uLitRow.value = litRow;
      RIG.litRow = litRow;
      // Keep lit row centered vertically
      const targetRowY = lerp(ty, RIG.readY - (litRow - 0.5) * ts * 0.8, RIG.spot);
      ty = targetRowY;
    }

    // Pour section: solve can center so pouring lip sits cleanly above glass rim (no overlap)
    if (isActive && RIG.lock > 0.01) {
      const lipLocalX = 0.36;
      const lipLocalY = 1.16;
      const cosR = Math.cos(trz);
      const sinR = Math.sin(trz);
      const rotLipX = lipLocalX * cosR - lipLocalY * sinR;
      const rotLipY = lipLocalX * sinR + lipLocalY * cosR;
      const unitScale = ts / CAN_HEIGHT;

      const lipTargetX = RIG.gx - 0.02;
      const lipTargetY = RIG.gy + RIG.gs * 0.5 + 0.095;

      const solvedX = lipTargetX - rotLipX * unitScale;
      const solvedY = lipTargetY - rotLipY * unitScale;

      tx = lerp(tx, solvedX, RIG.lock);
      ty = lerp(ty, solvedY, RIG.lock);
    }

    // 3. Range card box pose (direct live viewport box coordinates + hover shake)
    const box = RIG.cardBoxes[index];
    const rangeEase = isActive
      ? easeOut(RIG.range)
      : easeOut(clamp01(RIG.range * 1.6 - 0.25 - 0.06 * index));

    if (box && rangeEase > 0.001) {
      const rxBox = box.x;
      const ryBox = box.y + (isHovered ? 0.028 : 0);
      const rsBox = box.s * (isHovered ? 1.07 : 1);

      tx = lerp(tx, rxBox, rangeEase);
      ty = lerp(ty, ryBox, rangeEase);
      ts = lerp(ts, rsBox, rangeEase);
      trx = lerp(trx, isHovered ? 0.08 : 0.05, rangeEase);
      tryy = lerp(
        tryy,
        stateRef.current.openTurn +
          (isHovered ? Math.sin(t * 7.5) * 0.24 : Math.sin(t * 1.4 + index) * 0.12),
        rangeEase,
      );
      trz = lerp(
        trz,
        isHovered ? Math.sin(t * 11.0) * 0.12 : Math.sin(t * 1.1 + index) * 0.03,
        rangeEase,
      );
    }

    // Velocity lean & pointer parallax
    const lean =
      Math.max(-0.55, Math.min(0.55, RIG.vel * 0.00032)) *
      (1 - RIG.lock) *
      (1 - 0.8 * RIG.spot) *
      (1 - RIG.range);
    tryy += lean;
    trx += lean * 0.22;
    trz -= lean * 0.14;

    const pWeight = (1 - 0.7 * RIG.story) * (1 - RIG.range) * (1 - RIG.lock);
    tx += RIG.pointerX * 0.02 * pWeight;
    ty += RIG.pointerY * 0.015 * pWeight;
    tryy += RIG.pointerX * 0.22 * pWeight;
    trx -= RIG.pointerY * 0.08 * pWeight;

    // Visibility check
    const sliderVis = clamp01((1 - off) * 25);
    const vis = Math.max(sliderVis, RIG.range);

    if (vis < 0.03) {
      stateRef.current.x = tx;
      stateRef.current.y = ty;
      stateRef.current.s = ts;
      stateRef.current.rx = trx;
      stateRef.current.ry = tryy;
      stateRef.current.rz = trz;
      g.visible = false;
      return;
    }

    g.visible = true;
    const st = stateRef.current;
    st.x = damp(st.x, tx, 7.5, dt);
    st.y = damp(st.y, ty, 7.5, dt);
    st.s = damp(st.s, ts, 7.5, dt);
    st.rx = damp(st.rx, trx, 7.5, dt);
    st.ry = damp(st.ry, tryy, 7.5, dt);
    st.rz = damp(st.rz, trz, 7.5, dt);

    const worldW = viewport.width;
    const worldH = viewport.height;
    g.position.set(st.x * worldW, st.y * worldH, 0);
    g.scale.setScalar((st.s * worldH) / CAN_HEIGHT);
    g.rotation.set(st.rx, st.ry, st.rz);

    // Update shader uniforms (subtle cold condensation sheen everywhere, full frost in Cold section)
    const frostAmount = isActive ? Math.max(0.16 * (1 - RIG.spot), RIG.frost) : 0.14;
    uniformsRef.current.uSpot.value = isActive ? RIG.spot : 0;
    uniformsRef.current.uFrost.value = frostAmount;
    const lm = labelMeshRef.current?.material as THREE.MeshPhysicalMaterial | undefined;
    if (lm) lm.normalScale.setScalar(frostAmount * 0.85);
  });

  return (
    <group ref={group} visible={index === 0}>
      <mesh ref={labelMeshRef} geometry={labelGeo} material={labelMat} />
      <mesh geometry={shoulderGeo} material={shoulderMat} />
      <mesh geometry={metalGeo} material={metalMat} />
    </group>
  );
}

function SceneContents() {
  const { camera, gl, scene } = useThree();
  const setReady = useStore((s) => s.setReady);
  const isMob = typeof window !== "undefined" && window.innerWidth < 768;

  const labelGeo = useMemo(() => createLabelGeometry(), []);
  const shoulderGeo = useMemo(() => createShoulderGeometry(), []);
  const metalGeo = useMemo(() => createMetalGeometry(), []);
  const condMaps = useMemo(() => generateCondensationMaps(isMob), [isMob]);

  const ambRef = useRef<THREE.AmbientLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const rimLRef = useRef<THREE.DirectionalLight>(null);
  const rimRRef = useRef<THREE.DirectionalLight>(null);

  useEffect(() => {
    // Paint & upload 1 label per frame so the preloader animation never stutters
    let cancelled = false;
    let idx = 0;

    const stepWarmup = () => {
      if (cancelled) return;
      if (idx < BEERS.length) {
        const res = paintBeerLabel(BEERS[idx], isMob);
        gl.initTexture(res.texture);
        idx++;
        requestAnimationFrame(stepWarmup);
        return;
      }

      gl.initTexture(condMaps.normalMap);
      gl.initTexture(condMaps.dataMap);
      gl.initTexture(condMaps.mistMap);

      const prevVis: Array<[THREE.Object3D, boolean]> = [];
      scene.traverse((obj) => {
        if (!obj.visible) {
          prevVis.push([obj, false]);
          obj.visible = true;
        }
      });
      gl.compile(scene, camera);
      prevVis.forEach(([obj, v]) => {
        obj.visible = v;
      });

      setReady(true);
    };

    const raf = requestAnimationFrame(stepWarmup);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [camera, condMaps, gl, scene, setReady]);

  useFrame((state, dt) => {
    RIG.pointerX = state.pointer.x;
    RIG.pointerY = state.pointer.y;

    state.camera.position.x = damp(
      state.camera.position.x,
      state.pointer.x * 0.14 * (1 - RIG.range),
      2.5,
      dt,
    );
    state.camera.position.y = damp(
      state.camera.position.y,
      0.35 + state.pointer.y * 0.06 * (1 - RIG.range),
      2.5,
      dt,
    );
    state.camera.lookAt(0, 0, 0);

    // House lights dim for Read section; orange rim lights come up
    const s = RIG.spot;
    if (ambRef.current) ambRef.current.intensity = 0.52 * (1 - 0.88 * s);
    if (keyRef.current) keyRef.current.intensity = 1.65 * (1 - 0.9 * s);
    if (fillRef.current) fillRef.current.intensity = 0.95 * (1 - 0.92 * s);
    if (rimLRef.current) rimLRef.current.intensity = 4.6 * s;
    if (rimRRef.current) rimRRef.current.intensity = 3.2 * s;
  });

  return (
    <>
      <ambientLight ref={ambRef} intensity={0.52} />
      <directionalLight ref={keyRef} position={[4, 6, 6]} intensity={1.65} color="#fff4e4" />
      <directionalLight ref={fillRef} position={[-6, 2, 3]} intensity={0.95} color="#d6e4ff" />
      <directionalLight ref={rimLRef} position={[-5, 1.5, -3]} intensity={0} color="#ff8a3d" />
      <directionalLight ref={rimRRef} position={[5, 1.0, -3]} intensity={0} color="#ff6a26" />

      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, -2]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={1.8} position={[-5, 1, -1]} scale={[2, 10, 1]} />
        <Lightformer form="rect" intensity={1.8} position={[5, 1, -1]} scale={[2, 10, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[0, 1, 4]} scale={[6, 3, 1]} color="#ffe7c7" />
        <Lightformer form="ring" intensity={1.2} position={[0, 2, -5]} scale={6} color="#ffb06a" />
      </Environment>

      <DiveTide />
      <GarnishKit />
      <IngredientStorm />
      <PourRig />

      {BEERS.map((beer, i) => (
        <CanMesh
          key={beer.id}
          index={i}
          labelGeo={labelGeo}
          shoulderGeo={shoulderGeo}
          metalGeo={metalGeo}
          condMaps={condMaps}
        />
      ))}
    </>
  );
}

export function Scene() {
  const entered = useStore((s) => s.entered);
  const [dpr, setDpr] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 768 ? 1.35 : 1.5,
  );
  const [sleeping, setSleeping] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      if (RIG.rangeEnd > 0) {
        setSleeping(VIEW.y > RIG.rangeEnd + VIEW.height * 0.25);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 20,
        pointerEvents: "none",
      }}
    >
      <Canvas
        dpr={dpr}
        frameloop={!entered ? "demand" : sleeping ? "never" : "always"}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0.35, 10], fov: 30 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.setClearColor(0x000000, 0);
        }}
      >
        {entered ? (
          <PerformanceMonitor
            onChange={({ factor }) => {
              const next = Math.round((1 + factor * 0.75) * 4) / 4;
              setDpr(Math.max(1, Math.min(2, next)));
            }}
          />
        ) : null}
        <Suspense fallback={null}>
          <SceneContents />
        </Suspense>
      </Canvas>
    </div>
  );
}
