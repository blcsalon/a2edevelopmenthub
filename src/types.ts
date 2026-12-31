export type Vec3 = [number, number, number];
export type ParamValue = number | string | boolean;
export type Params = Record<string, ParamValue>;
export type Interp = "ease" | "linear" | "step" | "spline";

export interface Keyframe {
  id: string;
  t: number;
  pos: Vec3;
  rot: Vec3;
  scl: Vec3;
  /** snapshot of animatable numeric params */
  p: Record<string, number>;
  interp: Interp;
}

export interface SceneObj {
  id: string;
  model: string;
  assetId: string;
  name: string;
  position: Vec3;
  rotation: Vec3; // radians, XYZ
  scale: Vec3;
  color: string;
  visible: boolean;
  locked: boolean;
  params: Params;
  keys: Keyframe[];
}

export type ShotSize = "ECU" | "CU" | "MCU" | "MS" | "MLS" | "WS" | "EWS" | "OTS" | "POV" | "AERIAL";
export type ShotMove = "Static" | "Pan" | "Tilt" | "Dolly" | "Track" | "Crane" | "Handheld" | "Zoom" | "Orbit" | "Drone";

export interface Shot {
  id: string;
  name: string;
  cameraId: string | null;
  start: number;
  end: number;
  size: ShotSize;
  move: ShotMove;
  notes: string;
  thumb?: string;
}

export type FloorKind =
  | "studio"
  | "cyc-white"
  | "cyc-black"
  | "green"
  | "grass"
  | "asphalt"
  | "sand"
  | "snow"
  | "concrete"
  | "wood"
  | "none";

export interface SceneSettings {
  name: string;
  floor: FloorKind;
  sky: boolean;
  sunAz: number; // degrees
  sunEl: number; // degrees
  sunIntensity: number;
  ambient: number;
  exposure: number;
  fog: boolean;
  fogDensity: number;
  fogColor: string;
  shadows: boolean;
  grid: boolean;
  bg: string;
}

export type ParamDef = (
  | { key: string; label: string; type: "number"; min: number; max: number; step?: number; unit?: string; animatable?: boolean }
  | { key: string; label: string; type: "select"; options: (string | { value: string; label: string })[] }
  | { key: string; label: string; type: "bool" }
  | { key: string; label: string; type: "color" }
  | { key: string; label: string; type: "text" }
) & { showIf?: [string, string[]] };

export type Category =
  | "Cameras"
  | "Lights"
  | "Characters"
  | "Set"
  | "Furniture"
  | "Props"
  | "Grip & Stage"
  | "Vehicles"
  | "Exterior"
  | "FX"
  | "Wedding"
  | "Seaside"
  | "Volcano"
  | "Villa"
  | "Office";

export interface AssetDef {
  id: string;
  model: string;
  name: string;
  category: Category;
  icon: string;
  tags?: string[];
  color?: string;
  params?: Params;
  scale?: Vec3;
  y?: number;
  desc?: string;
}

export type ViewMode = "persp" | "top" | "front" | "side" | "camera";
export type GizmoMode = "translate" | "rotate" | "scale";
