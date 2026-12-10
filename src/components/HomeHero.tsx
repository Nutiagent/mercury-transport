import { sceneConfig } from "@/config/scene";
import { TruckHero } from "./TruckHero";
import { Hero as ThreeHero } from "./hero/Hero";

/**
 * Default hero: our Volvo drives onto the stage, which follows day and night in Tallinn.
 * NEXT_PUBLIC_HERO_MODE=3d uses the real-time 3D scene. (OrbitHero is kept in the code, unused.)
 */
export function HomeHero() {
  return sceneConfig.heroMode === "3d" ? <ThreeHero /> : <TruckHero />;
}
