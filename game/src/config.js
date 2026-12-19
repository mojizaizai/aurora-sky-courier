// Aurora Sky Courier — shared tuning: world scale, aircraft limits, mission table.
export const WORLD = {
  terrainReach: 2800,      // metres of terrain drawn ahead of the aircraft
  fogStart: 900,
  fogEnd: 2700,
  cloudBase: 620,
  ceiling: 1150,
};

export const AIRCRAFT = {
  minSpeed: 26,            // m/s, below this the wing stalls
  cruiseSpeed: 62,
  maxSpeed: 102,
  maxBank: 1.05,           // radians
  maxPitch: 0.52,
  turnRate: 0.62,          // rad/s at full bank
  fuelCapacity: 100,
  hullCapacity: 100,
};

export const AIRFIELD = {
  name: "Kestrel Field",
  runwayHalfWidth: 26,
  runwayHalfLength: 430,
  elevation: 18,
  heading: 0,              // runway 36/18, aligned north
};

export const MISSIONS = [
  {
    id: "dawn-delivery",
    title: "Sortie 1 · Dawn Delivery",
    briefing: "Thread 6 gold rings over the river valley, then land back at Kestrel Field.",
    rings: 6, crates: 0, storms: 0, ringRadius: 46,
    timeOfDay: 0.32, wind: 2.5, parTime: 150,
  },
  {
    id: "valley-run",
    title: "Sortie 2 · Valley Run",
    briefing: "8 tighter rings, 3 supply crates to snatch, and a crosswind off the ridge.",
    rings: 8, crates: 3, storms: 0, ringRadius: 38,
    timeOfDay: 0.52, wind: 5.5, parTime: 190,
  },
  {
    id: "storm-post",
    title: "Sortie 3 · Storm Post",
    briefing: "Dusk, 8 rings between storm cells, balloons in the lane. Bring the mail home.",
    rings: 8, crates: 2, storms: 4, ringRadius: 34,
    timeOfDay: 0.82, wind: 8.5, parTime: 210,
  },
];

export const SCORE = {
  ring: 500,
  ringCentreBonus: 350,
  crate: 300,
  landing: 800,
  greaserBonus: 500,
  timeBonusPerSecond: 6,
  fuelBonusPerUnit: 4,
};

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
// Deterministic hash so the valley, town and forests are identical every flight.
export function hash2(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
export function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
