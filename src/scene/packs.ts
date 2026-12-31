import { TEMPLATES, type Template } from "./templates";
import { PACK_A } from "./packA";
import { PACK_B } from "./packB";

export const PACK_INFO = {
  id: "expansion-1",
  name: "Expansion Pack 1",
  subtitle: "Weddings · Volcano · Seaside · Villas · Offices",
  version: "1.0.0",
};

const HINTS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  "p1-ceremony": { pos: [12, 6.5, 19], target: [0, 1.5, -3] },
  "p1-reception": { pos: [10, 6, 25], target: [0, 1.4, -3] },
  "p1-volcano": { pos: [34, 16, 96], target: [0, 70, -300] },
  "p1-seaside": { pos: [-22, 12, 66], target: [12, 2, -30] },
  "p1-villa": { pos: [-28, 14, 54], target: [0, 3, -14] },
  "p1-salon": { pos: [9.5, 5.2, 15], target: [0, 1.6, -1] },
  "p1-office": { pos: [7, 13, 25], target: [0, 0.5, -2] },
  "p1-boardroom": { pos: [8, 10.5, 10], target: [0, 0.4, -0.5] },
};
export const TEMPLATE_VIEWS = new Map(Object.entries(HINTS));
export const PACK1: Template[] = [...PACK_A, ...PACK_B];
export const ALL_TEMPLATES: Template[] = [...TEMPLATES, ...PACK1];
