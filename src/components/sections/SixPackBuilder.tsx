"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { BEERS, type Beer } from "@/data/beers";
import {
  CAN_HEIGHT,
  createLabelGeometry,
  createMetalGeometry,
  createShoulderGeometry,
} from "@/lib/canGeometry";
import { flyToCart } from "@/lib/flyToCart";
import { paintBeerLabel } from "@/lib/labels";
import { damp } from "@/lib/rig";
import { useStore } from "@/store/useStore";

type PackItem = {
  key: string;
  beer: Beer;
  slot: number;
  addedAt: number;
};

function packPrice(sum: number) {
  return Math.ceil((sum * 0.88 + 1) / 10) * 10 - 1;
}

function formatInr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

function createKraftFrontTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 360;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#b58b57";
  ctx.fillRect(0, 0, 1024, 360);

  // Subtle kraft paper fibres
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(85,55,25,0.08)" : "rgba(255,235,205,0.06)";
    ctx.fillRect((i * 197) % 1024, (i * 89) % 360, 4 + (i % 6), 1.5);
  }

  // Top & bottom coloured dots flanking headline
  const leftDots = ["#2457d6", "#d23a22", "#e9a800"];
  const rightDots = ["#ff7a45", "#9b2f7c", "#c9962f"];
  leftDots.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(240 + idx * 24, 155, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  rightDots.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(736 + idx * 24, 155, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "#1a140e";
  ctx.textAlign = "center";
  ctx.font = `800 54px "Big Shoulders", sans-serif`;
  ctx.fillText("THE TN47 JUICE SIX", 512, 174);

  ctx.font = `600 18px "Inter Tight", sans-serif`;
  ctx.globalAlpha = 0.72;
  ctx.fillText("6 × 330 ML  ·  PACKED BY YOU  ·  TN47 JUICE", 512, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SLOT_X = [-2.55, -1.53, -0.51, 0.51, 1.53, 2.55];

function CarrierScene({
  items,
  hopTrigger,
  onRemoveSlot,
}: {
  items: PackItem[];
  hopTrigger: number;
  onRemoveSlot: (slot: number) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const labelGeo = useMemo(() => createLabelGeometry(), []);
  const shoulderGeo = useMemo(() => createShoulderGeometry(), []);
  const metalGeo = useMemo(() => createMetalGeometry(), []);
  const frontTex = useMemo(() => createKraftFrontTexture(), []);
  const hopState = useRef({ y: 0, v: 0, lastHop: 0 });

  useFrame((_, dt) => {
    if (hopTrigger !== hopState.current.lastHop) {
      hopState.current.lastHop = hopTrigger;
      hopState.current.v = 3.2;
    }
    const hs = hopState.current;
    hs.v -= 16 * dt;
    hs.y += hs.v * dt;
    if (hs.y < 0) {
      hs.y = 0;
      hs.v = Math.abs(hs.v) > 0.6 ? -hs.v * 0.45 : 0;
    }
    if (groupRef.current) {
      groupRef.current.position.y = -0.35 + hs.y;
    }
  });

  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 6]} intensity={1.5} color="#fff3e0" />
      <directionalLight position={[-5, 3, 4]} intensity={0.8} color="#ffd9b3" />

      <group ref={groupRef} position={[0, -0.35, 0]} rotation={[0.12, -0.14, 0]}>
        {/* Handle back board */}
        <mesh position={[0, 1.48, -0.52]}>
          <boxGeometry args={[3.2, 1.35, 0.08]} />
          <meshStandardMaterial color="#b38854" roughness={0.85} />
        </mesh>
        {/* Handle cutout dark recess */}
        <mesh position={[0, 1.78, -0.47]}>
          <boxGeometry args={[1.15, 0.34, 0.04]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>

        {/* Carrier base & back wall */}
        <mesh position={[0, -0.82, 0]}>
          <boxGeometry args={[6.4, 0.12, 1.18]} />
          <meshStandardMaterial color="#9e7442" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.05, -0.54]}>
          <boxGeometry args={[6.4, 1.65, 0.08]} />
          <meshStandardMaterial color="#a67c49" roughness={0.88} />
        </mesh>

        {/* Packed 3D cans */}
        {items.map((item) => {
          const x = SLOT_X[item.slot] ?? 0;
          return (
            <PackedCan
              key={item.key}
              beer={item.beer}
              targetX={x}
              labelGeo={labelGeo}
              shoulderGeo={shoulderGeo}
              metalGeo={metalGeo}
              onClick={() => onRemoveSlot(item.slot)}
            />
          );
        })}

        {/* Front printed kraft panel */}
        <mesh position={[0, -0.22, 0.56]}>
          <boxGeometry args={[6.4, 1.15, 0.06]} />
          <meshStandardMaterial map={frontTex} roughness={0.85} />
        </mesh>
      </group>
    </>
  );
}

function PackedCan({
  beer,
  targetX,
  labelGeo,
  shoulderGeo,
  metalGeo,
  onClick,
}: {
  beer: Beer;
  targetX: number;
  labelGeo: THREE.BufferGeometry;
  shoulderGeo: THREE.BufferGeometry;
  metalGeo: THREE.BufferGeometry;
  onClick: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const labelRes = useMemo(() => paintBeerLabel(beer, false), [beer]);
  const anim = useRef({ y: 2.6, ry: -Math.PI });

  useFrame((_, dt) => {
    anim.current.y = damp(anim.current.y, 0.36, 9, dt);
    anim.current.ry = damp(anim.current.ry, 0, 8, dt);
    if (ref.current) {
      ref.current.position.set(targetX, anim.current.y, 0);
      ref.current.rotation.y = anim.current.ry;
    }
  });

  return (
    <group
      ref={ref}
      position={[targetX, 2.6, 0]}
      scale={0.92 / (CAN_HEIGHT / 2.42)}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <mesh geometry={labelGeo}>
        <meshStandardMaterial map={labelRes.texture} roughness={0.28} metalness={0.18} />
      </mesh>
      <mesh geometry={shoulderGeo}>
        <meshStandardMaterial color={beer.colors.lid} metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh geometry={metalGeo}>
        <meshStandardMaterial
          color={beer.id === "nightjar" ? "#d4a64a" : "#deded8"}
          metalness={0.94}
          roughness={0.22}
        />
      </mesh>
    </group>
  );
}

export function SixPackBuilder() {
  const showToast = useStore((s) => s.showToast);
  const [items, setItems] = useState<PackItem[]>([]);
  const [hopTrigger, setHopTrigger] = useState(0);
  const [mountedCanvas, setMountedCanvas] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const carrierWrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  // Lazy mount canvas when near viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMountedCanvas(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const addBeer = (beer: Beer) => {
    setItems((prev) => {
      if (prev.length >= 6) {
        if (carrierWrapRef.current) {
          gsap.fromTo(
            carrierWrapRef.current,
            { x: -8 },
            { x: 0, duration: 0.35, ease: "elastic.out(1, 0.3)" },
          );
        }
        return prev;
      }
      const used = new Set(prev.map((p) => p.slot));
      let free = 0;
      while (used.has(free) && free < 6) free++;
      return [...prev, { key: `${beer.id}-${Date.now()}-${Math.random()}`, beer, slot: free, addedAt: performance.now() }];
    });
  };

  const removeSlot = (slot: number) => {
    setItems((prev) => prev.filter((p) => p.slot !== slot));
  };

  const oneOfEach = () => {
    setItems(
      BEERS.map((beer, slot) => ({
        key: `${beer.id}-${Date.now()}-${slot}`,
        beer,
        slot,
        addedAt: performance.now(),
      })),
    );
  };

  const surpriseMe = () => {
    setItems(
      Array.from({ length: 6 }, (_, slot) => {
        const beer = BEERS[Math.floor(Math.random() * BEERS.length)];
        return {
          key: `${beer.id}-${Date.now()}-${slot}`,
          beer,
          slot,
          addedAt: performance.now(),
        };
      }),
    );
  };

  const emptyIt = () => setItems([]);

  const countByBeer = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of items) map[it.beer.id] = (map[it.beer.id] ?? 0) + 1;
    return map;
  }, [items]);

  const rawSum = items.reduce((s, it) => s + it.beer.priceInr, 0);
  const discounted = packPrice(rawSum);
  const isFull = items.length === 6;

  const checkout = () => {
    if (!isFull) {
      if (btnRef.current) {
        gsap.fromTo(btnRef.current, { x: -6 }, { x: 0, duration: 0.3, ease: "elastic.out(1, 0.3)" });
      }
      return;
    }
    setHopTrigger((h) => h + 1);
    const src = carrierWrapRef.current;
    items.forEach((it, idx) => {
      setTimeout(() => {
        flyToCart(src, it.beer, { quiet: true });
      }, 280 + idx * 75);
    });
    setTimeout(() => {
      showToast(`Your six-pack is in the cart: 6 cans for ${formatInr(discounted)}`);
    }, 850);
  };

  return (
    <section ref={sectionRef} id="builder" className="builder-section">
      <div className="builder-panel">
        {/* Spinning save 12% stamp */}
        <div className="builder-stamp" aria-hidden="true">
          <svg viewBox="0 0 120 120" className="builder-stamp-svg">
            <defs>
              <path id="stamp-ring" d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0" />
            </defs>
            <circle cx="60" cy="60" r="56" fill="var(--accent)" />
            <text fill="#f2ece1" fontSize="9.5" fontWeight="700" letterSpacing="2">
              <textPath href="#stamp-ring">ANY SIX ✦ ANY MIX ✦ ANY SIX ✦ ANY MIX ✦</textPath>
            </text>
          </svg>
          <div className="builder-stamp-center">
            <span>save</span>
            <strong>12%</strong>
          </div>
        </div>

        <div className="builder-grid">
          {/* Left column: Heading + 6 tiles */}
          <div className="builder-left">
            <p className="builder-kicker">can&apos;t pick one?</p>
            <h2 className="builder-title display-type">
              BUILD YOUR <span className="builder-six">6</span> PACK &amp;{" "}
              <span className="builder-outline">SAVE 12%</span>
            </h2>

            <div className="builder-tiles">
              {BEERS.map((beer) => {
                const cnt = countByBeer[beer.id] ?? 0;
                return (
                  <div key={beer.id} className="builder-tile-wrap">
                    <p className="builder-tile-name">{beer.name.toUpperCase()}</p>
                    <p className="builder-tile-style">{beer.style}</p>
                    <button
                      type="button"
                      className="builder-tile"
                      style={{
                        ["--tile-color" as string]: beer.colors.can,
                        ["--tile-deep" as string]: beer.colors.deep,
                      }}
                      onClick={() => addBeer(beer)}
                    >
                      <span className="builder-tile-price">₹{beer.priceInr}</span>
                      {cnt > 0 ? <span className="builder-tile-count">×{cnt}</span> : null}
                      <span
                        className="builder-tile-can"
                        style={{ background: beer.colors.can }}
                      >
                        <strong>{beer.name.toUpperCase()}</strong>
                      </span>
                      <span className="builder-tile-plus">+</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <p className="builder-hint">TAP A CAN TO PACK IT INTO THE CARRIER</p>
          </div>

          {/* Right column: 3D Carrier + controls */}
          <div className="builder-right">
            <div ref={carrierWrapRef} className="builder-carrier-box">
              {mountedCanvas ? (
                <Canvas
                  dpr={[1, 1.5]}
                  camera={{ position: [0, 0.55, 8.2], fov: 30 }}
                  gl={{ antialias: true, alpha: true }}
                >
                  <Suspense fallback={null}>
                    <CarrierScene
                      items={items}
                      hopTrigger={hopTrigger}
                      onRemoveSlot={removeSlot}
                    />
                  </Suspense>
                </Canvas>
              ) : null}
            </div>

            <div className="builder-chips">
              <button type="button" className="builder-chip" onClick={oneOfEach}>
                ONE OF EACH
              </button>
              <button type="button" className="builder-chip" onClick={surpriseMe}>
                SURPRISE ME
              </button>
              <button type="button" className="builder-chip" onClick={emptyIt}>
                EMPTY IT
              </button>
            </div>

            <button
              ref={btnRef}
              type="button"
              className={`builder-cta ${isFull ? "is-ready" : ""}`}
              onClick={checkout}
            >
              <span className="builder-pips" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <i
                    key={idx}
                    style={{
                      background: items[idx]?.beer.colors.accent ?? "rgba(255,255,255,0.28)",
                    }}
                  />
                ))}
              </span>
              <span className="builder-cta-label">
                {items.length === 0
                  ? "PICK 6 CANS"
                  : items.length < 6
                    ? `PICK ${6 - items.length} MORE`
                    : "ADD THE SIX-PACK →"}
              </span>
              {items.length > 0 ? (
                <span className="builder-cta-price">
                  <s>{formatInr(rawSum)}</s> <strong>{formatInr(discounted)}</strong>
                </span>
              ) : null}
            </button>

            <p className="builder-subhint">TAP A CAN IN THE CARRIER TO PUT IT BACK</p>
          </div>
        </div>
      </div>
    </section>
  );
}
