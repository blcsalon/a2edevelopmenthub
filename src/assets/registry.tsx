import type { ComponentType } from "react";
import type { SceneObj } from "../types";
import Mannequin, { Crowd } from "./models/Mannequin";
import ProceduralModel from "./models/Procedural";
import CineCam from "./models/Cameras";
import LightModel from "./models/Lights";
import { Blinds, Chroma, Column, Curtain, Cyc, Door, Fence, Ramp, Room, Slab, Stairs, Truss, Wall } from "./models/SetPieces";
import { Bed, Books, Cabinet, Chair, Crate, Desk, Frame, Laptop, Plant, Shelf, Sofa, Table, Tableware, TV } from "./models/Furniture";
import { AppleBox, Boom, Bounce, Cable, Clapper, CStand, Label, Ladder, Mark, MonitorCart, Sandbag, Sign } from "./models/Grip";
import { Bicycle, Car, Motorbike } from "./models/Vehicles";
import { Building, Bush, Fire, Ground, Precip, Road, Rock, Skyline, Smoke, StreetProp, TrafficLight, Tree } from "./models/World";

export type ModelProps = { o: SceneObj; preview?: boolean };

export const MODEL_COMPONENTS: Record<string, ComponentType<ModelProps>> = {
  proc: ProceduralModel,
  cinecam: CineCam,
  light: LightModel,
  mannequin: Mannequin,
  crowd: Crowd,
  wall: Wall,
  room: Room,
  slab: Slab,
  stairs: Stairs,
  ramp: Ramp,
  column: Column,
  truss: Truss,
  chroma: Chroma,
  cyc: Cyc,
  door: Door,
  blinds: Blinds,
  curtain: Curtain,
  chair: Chair,
  table: Table,
  sofa: Sofa,
  desk: Desk,
  bed: Bed,
  cabinet: Cabinet,
  shelf: Shelf,
  tv: TV,
  plant: Plant,
  frame: Frame,
  laptop: Laptop,
  tableware: Tableware,
  books: Books,
  crate: Crate,
  sign: Sign,
  cstand: CStand,
  bounce: Bounce,
  applebox: AppleBox,
  sandbag: Sandbag,
  monitorcart: MonitorCart,
  boom: Boom,
  clapper: Clapper,
  cable: Cable,
  mark: Mark,
  label: Label,
  ladder: Ladder,
  streetprop: StreetProp,
  fence: Fence,
  tree: Tree,
  bush: Bush,
  rock: Rock,
  building: Building,
  road: Road,
  trafficlight: TrafficLight,
  skyline: Skyline,
  ground: Ground,
  car: Car,
  motorbike: Motorbike,
  bicycle: Bicycle,
  smoke: Smoke,
  fire: Fire,
  precip: Precip,
};
