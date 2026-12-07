import { sceneConfig } from "@/config/scene";
import { OrbitHero } from "./OrbitHero";
import { TruckHero } from "./TruckHero";
import { Hero as ThreeHero } from "./hero/Hero";

/**
 * Default hero: scrolling turns the camera around our Volvo (OrbitHero).
 * NEXT_PUBLIC_HERO_MODE=truck brings back the drive-in photo hero, =3d the real-time 3D scene.
 */
export function HomeHero() {
  if (sceneConfig.heroMode === "3d") return <ThreeHero />;
  if (process.env.NEXT_PUBLIC_HERO_MODE === "truck") return <TruckHero />;
  return <OrbitHero />;
}
