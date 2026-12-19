// Procedural valley: river, lake, ridge mountains, patchwork fields, Kestrel Field.
import { AIRFIELD, clamp, hash2, lerp, smoothstep } from "./config.js";

export function riverCentreX(z) {
  return 340 * Math.sin(z * 0.00042 + 0.8) + 150 * Math.sin(z * 0.0011);
}

const LAKE = { x: -780, z: 1500, radius: 430 };
const TOWN = { x: 560, z: 980, radius: 330 };

export function terrainHeight(x, z) {
  // Rolling farmland floor.
  let h = 34
    + 26 * Math.sin(x * 0.0016 + 1.7) * Math.cos(z * 0.0013)
    + 15 * Math.sin(x * 0.0042) * Math.sin(z * 0.0037 + 2.1)
    + 6 * Math.sin(x * 0.013 + z * 0.009);
  // Ridge mountains rise away from the valley spine.
  const spine = Math.abs(x - riverCentreX(z) * 0.35);
  const ridge = smoothstep(650, 2100, spine);
  const peaks = 0.55 + 0.45 * Math.sin(z * 0.0011 + Math.sin(x * 0.0007) * 2.4);
  h += ridge * ridge * 520 * peaks;
  h += smoothstep(1500, 3200, Math.abs(z - 600)) * 180;
  // River carves its channel through the floor.
  const riverDist = Math.abs(x - riverCentreX(z));
  h = lerp(9, h, smoothstep(38, 210, riverDist));
  // Lake basin west of the town.
  const lakeDist = Math.hypot(x - LAKE.x, z - LAKE.z);
  h = lerp(7, h, smoothstep(LAKE.radius * 0.72, LAKE.radius * 1.25, lakeDist));
  // Town bench: gentle, buildable ground.
  const townDist = Math.hypot(x - TOWN.x, z - TOWN.z);
  h = lerp(42 + 4 * Math.sin(x * 0.01), h, smoothstep(TOWN.radius * 0.55, TOWN.radius, townDist));
  // Airfield plateau, flat enough to land on.
  const fieldDist = Math.max(Math.abs(x) - 120, Math.abs(z) - 560);
  h = lerp(AIRFIELD.elevation, h, smoothstep(-40, 320, fieldDist));
  return h;
}

export function isWater(x, z, h) {
  if (h > 13) return false;
  return Math.abs(x - riverCentreX(z)) < 95 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.radius;
}

// Colour one terrain facet by height, slope, field parcel and shore.
export function terrainColour(x, z, h, slope, palette) {
  if (isWater(x, z, h)) return palette.water;
  if (h < 16) return palette.sand;
  if (h > 430) return palette.snow;
  if (h > 300) return slope > 0.55 ? palette.rock : palette.alpine;
  if (h > 170) return slope > 0.6 ? palette.rock : palette.forest;
  // Patchwork farm parcels on the valley floor.
  const parcel = hash2(Math.floor(x / 190), Math.floor(z / 190));
  if (parcel < 0.30) return palette.fieldA;
  if (parcel < 0.55) return palette.fieldB;
  if (parcel < 0.74) return palette.meadow;
  if (parcel < 0.88) return palette.fieldC;
  return palette.forest;
}

export const DAY_PALETTES = [
  { // dawn
    skyTop: "#4a7fc9", skyMid: "#9fc7ec", skyLow: "#f7d9ae", sun: "#fff2cf",
    fog: [247, 217, 174], water: [64, 140, 168], sand: [216, 196, 150],
    fieldA: [126, 176, 84], fieldB: [168, 196, 96], fieldC: [214, 190, 104],
    meadow: [96, 160, 86], forest: [52, 112, 66], alpine: [110, 138, 104],
    rock: [128, 116, 108], snow: [244, 248, 252],
  },
  { // midday
    skyTop: "#2f7fe0", skyMid: "#7ec3f7", skyLow: "#dff3ff", sun: "#ffffff",
    fog: [205, 232, 250], water: [38, 132, 178], sand: [228, 210, 164],
    fieldA: [104, 178, 76], fieldB: [158, 204, 92], fieldC: [226, 202, 110],
    meadow: [82, 166, 82], forest: [38, 108, 60], alpine: [104, 146, 102],
    rock: [134, 122, 112], snow: [250, 252, 255],
  },
  { // dusk storm light
    skyTop: "#2c3560", skyMid: "#6d5a8e", skyLow: "#f2a56b", sun: "#ffd9a0",
    fog: [176, 132, 140], water: [52, 92, 128], sand: [178, 150, 118],
    fieldA: [84, 128, 72], fieldB: [118, 148, 80], fieldC: [172, 148, 92],
    meadow: [66, 122, 70], forest: [34, 82, 54], alpine: [82, 104, 86],
    rock: [104, 92, 94], snow: [232, 226, 238],
  },
];

export function paletteForTimeOfDay(t) {
  if (t < 0.42) return DAY_PALETTES[0];
  if (t < 0.68) return DAY_PALETTES[1];
  return DAY_PALETTES[2];
}

export { LAKE, TOWN };
export function groundClearance(plane) {
  return plane.y - terrainHeight(plane.x, plane.z);
}
export function onRunway(x, z) {
  return Math.abs(x) <= AIRFIELD.runwayHalfWidth + 6
    && Math.abs(z) <= AIRFIELD.runwayHalfLength;
}
export function clampToWorld(plane) {
  plane.x = clamp(plane.x, -3400, 3400);
  plane.z = clamp(plane.z, -2600, 4200);
}
