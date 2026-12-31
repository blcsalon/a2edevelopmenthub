import type { AssetDef, CategoryId } from "./kit";
import { characters } from "./assets/characters";
import { cameraAssets } from "./assets/camera";
import { lightingAssets } from "./assets/lighting";
import { setAssets } from "./assets/sets";
import { propAssets } from "./assets/props";
import { vehicleAssets } from "./assets/vehicles";
import { environmentAssets } from "./assets/environment";
import { scifiAssets } from "./assets/scifi";
import { markerAssets } from "./assets/markers";

export interface Category {
  id: CategoryId;
  name: string;
  blurb: string;
}

export const CATEGORIES: Category[] = [
  { id: "characters", name: "Characters", blurb: "Rigged mannequins, robots, creatures & crowds" },
  { id: "camera", name: "Camera & Grip", blurb: "Shot cameras, dollies, cranes, tracks & set gear" },
  { id: "lighting", name: "Lighting", blurb: "Real light fixtures, practicals & flags" },
  { id: "sets", name: "Sets", blurb: "Walls, rooms, stairs, cycs & stage structures" },
  { id: "props", name: "Props", blurb: "Furniture and set dressing" },
  { id: "vehicles", name: "Vehicles", blurb: "Cars, bikes, aircraft & camera cars" },
  { id: "environment", name: "Environment", blurb: "Trees, terrain, buildings & street furniture" },
  { id: "scifi", name: "Sci-Fi & FX", blurb: "Spacecraft, portals, holograms & energy" },
  { id: "markers", name: "Previs Markers", blurb: "Scale refs, spike marks, FOV volumes" },
];

export const ASSETS: AssetDef[] = [
  ...characters,
  ...cameraAssets,
  ...lightingAssets,
  ...setAssets,
  ...propAssets,
  ...vehicleAssets,
  ...environmentAssets,
  ...scifiAssets,
  ...markerAssets,
];

export const ASSET_MAP = new Map(ASSETS.map((a) => [a.id, a]));
