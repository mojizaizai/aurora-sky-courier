// Seeded valley furniture: forests, the town of Brindleford, turbines, balloons,
// storm cells, supply crates and the gold courier rings each sortie threads.
import { hash2 } from "./config.js";
import { TOWN, terrainHeight } from "./terrain.js";

// A ring course that snakes up the valley and back toward the field.
export function buildRingCourse(mission, seed) {
  const rings = [];
  let heading = 0.15;
  let x = 0, z = 620, y = 230;
  for (let i = 0; i < mission.rings; i++) {
    const turn = Math.sin(seed * 3.1 + i * 1.35) * 0.62;
    heading += turn * 0.55;
    const leg = 620 + hash2(seed, i * 7) * 260;
    x += Math.sin(heading) * leg;
    z += Math.cos(heading) * leg;
    y = 170 + hash2(i * 13, seed) * 260 + (i % 3) * 40;
    rings.push({
      x, y, z, heading,
      radius: mission.ringRadius * (1 - i * 0.012),
      passed: false, centreQuality: 0,
    });
  }
  return rings;
}

export function buildCrates(mission, rings) {
  const crates = [];
  for (let i = 0; i < mission.crates; i++) {
    const ring = rings[Math.min(rings.length - 1, 1 + i * 2)];
    crates.push({
      x: ring.x + (hash2(i, 41) - 0.5) * 260,
      y: ring.y + 30 + hash2(i, 42) * 70,
      z: ring.z + 240,
      taken: false, spin: hash2(i, 43) * 6.28,
    });
  }
  return crates;
}

export function buildStormCells(mission) {
  const cells = [];
  const spots = [[-520, 1500], [640, 2100], [-240, 2900], [820, 3300]];
  for (let i = 0; i < mission.storms; i++) {
    const [x, z] = spots[i % spots.length];
    cells.push({ x, z, radius: 300 + i * 40, top: 780, flash: hash2(i, 9) });
  }
  return cells;
}

export function buildBalloons(count) {
  const balloons = [];
  for (let i = 0; i < count; i++) {
    balloons.push({
      x: -420 + i * 380, y: 300 + (i % 3) * 90, z: 1100 + i * 620,
      hue: [8, 200, 130, 45][i % 4], drift: hash2(i, 77) * 6.28,
    });
  }
  return balloons;
}

// Deterministic scatter sampled around the aircraft each frame: trees and farms
// appear from the same hash grid, so the valley never reshuffles under you.
export function scatterNear(plane, cellSize, reach) {
  const items = [];
  const cx = Math.floor(plane.x / cellSize), cz = Math.floor(plane.z / cellSize);
  const span = Math.ceil(reach / cellSize);
  for (let gx = cx - span; gx <= cx + span; gx++) {
    for (let gz = cz - span; gz <= cz + span; gz++) {
      const r = hash2(gx * 3 + 11, gz * 5 + 7);
      if (r > 0.62) continue;
      const x = gx * cellSize + hash2(gx, gz) * cellSize;
      const z = gz * cellSize + hash2(gz, gx + 99) * cellSize;
      const d = Math.hypot(x - plane.x, z - plane.z);
      if (d > reach || d < 60) continue;
      const h = terrainHeight(x, z);
      if (h < 15 || h > 330) continue;
      if (Math.abs(x) < 190 && Math.abs(z) < 640) continue; // keep the field clear
      items.push({ x, z, h, r, dist: d });
    }
  }
  return items;
}

export function townBuildings() {
  const buildings = [];
  for (let i = 0; i < 90; i++) {
    const a = hash2(i, 201) * Math.PI * 2;
    const d = Math.sqrt(hash2(i, 202)) * TOWN.radius * 0.78;
    const x = TOWN.x + Math.cos(a) * d;
    const z = TOWN.z + Math.sin(a) * d;
    buildings.push({
      x, z, h: terrainHeight(x, z),
      w: 22 + hash2(i, 203) * 30, depth: 22 + hash2(i, 204) * 30,
      height: 16 + hash2(i, 205) * 44,
      tone: hash2(i, 206), roof: hash2(i, 207),
    });
  }
  // Brindleford clock tower, the landmark every courier navigates by.
  buildings.push({
    x: TOWN.x, z: TOWN.z, h: terrainHeight(TOWN.x, TOWN.z),
    w: 26, depth: 26, height: 118, tone: 0.92, roof: 0.1, tower: true,
  });
  return buildings;
}

export function windTurbines() {
  const turbines = [];
  for (let i = 0; i < 7; i++) {
    const x = -1250 + i * 60, z = 700 + i * 430;
    turbines.push({ x, z, h: terrainHeight(x, z), phase: i * 1.3 });
  }
  for (let i = 0; i < 5; i++) {
    const x = 1380 - i * 40, z = 1500 + i * 460;
    turbines.push({ x, z, h: terrainHeight(x, z), phase: i * 2.1 });
  }
  return turbines;
}

export function clouds() {
  const list = [];
  for (let i = 0; i < 46; i++) {
    list.push({
      x: (hash2(i, 301) - 0.5) * 5600,
      y: 600 + hash2(i, 302) * 320,
      z: hash2(i, 303) * 5200 - 1400,
      scale: 130 + hash2(i, 304) * 240,
      puffs: 4 + Math.floor(hash2(i, 305) * 4),
      seed: i * 17,
    });
  }
  return list;
}
