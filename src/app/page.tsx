import { AccentSync } from "@/components/AccentSync";
import { Director } from "@/components/Director";
import { Hero } from "@/components/Hero";
import { Nav } from "@/components/Nav";
import { Preloader } from "@/components/Preloader";
import { Scene } from "@/components/Scene";
import { SmoothScroll } from "@/components/SmoothScroll";
import { ColdSection } from "@/components/sections/ColdSection";
import { DiveSection } from "@/components/sections/DiveSection";
import { FlavourSection } from "@/components/sections/FlavourSection";
import { Footer } from "@/components/sections/Footer";
import { PourSection } from "@/components/sections/PourSection";
import { RangeSection } from "@/components/sections/RangeSection";
import { ReadSection } from "@/components/sections/ReadSection";

export default function Home() {
  return (
    <>
      <div
        id="vh-probe"
        style={{ position: "fixed", height: "100vh", width: 0, pointerEvents: "none", opacity: 0 }}
      />
      <SmoothScroll />
      <AccentSync />
      <Director />
      <Scene />
      <Preloader />
      <Nav />

      <main>
        <Hero />
        <DiveSection />
        <ReadSection />
        <FlavourSection />
        <ColdSection />
        <PourSection />
        <RangeSection />
        <Footer />
      </main>

      <div className="grain" aria-hidden="true" />
    </>
  );
}
