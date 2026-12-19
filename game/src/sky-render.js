// Sky, sun, clouds and the faceted terrain mesh the courier flies over.
import { WORLD, clamp, hash2, lerp } from "./config.js";
import { project } from "./camera.js";
import { terrainColour, terrainHeight } from "./terrain.js";

export function drawSky(ctx, cam, palette, timeOfDay, time) {
  const { width, height } = cam;
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.72);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Sun placed by time of day, swinging across the northern sky.
  const sunAzimuth = lerp(-1.15, 1.15, timeOfDay);
  const sunElevation = 0.62 - Math.abs(timeOfDay - 0.5) * 0.85;
  const rel = sunAzimuth - cam.heading;
  if (Math.cos(rel) > 0.15) {
    const sx = cam.cx + Math.tan(rel) * cam.focal;
    const sy = cam.cy - Math.tan(sunElevation - cam.pitch) * cam.focal;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, height * 0.42);
    glow.addColorStop(0, palette.sun);
    glow.addColorStop(0.12, "rgba(255,240,200,0.55)");
    glow.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = palette.sun;
    ctx.beginPath(); ctx.arc(sx, sy, height * 0.028, 0, 6.283); ctx.fill();
  }

  // High cirrus streaks.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) {
    const y = height * (0.05 + hash2(i, 55) * 0.24);
    const x = ((hash2(i, 56) * width + time * (4 + i)) % (width * 1.3)) - width * 0.15;
    ctx.beginPath();
    ctx.ellipse(x, y, width * (0.10 + hash2(i, 57) * 0.14), height * 0.012, 0, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}

function fogged(colour, depth, palette, shade) {
  const t = clamp((depth - WORLD.fogStart) / (WORLD.fogEnd - WORLD.fogStart), 0, 1);
  const r = lerp(colour[0] * shade, palette.fog[0], t);
  const g = lerp(colour[1] * shade, palette.fog[1], t);
  const b = lerp(colour[2] * shade, palette.fog[2], t);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// Terrain as a heading-aligned grid of shaded facets, far rows first. Row and
// column spacing grow with distance so the mesh stays cheap at the horizon.
export function drawTerrain(ctx, cam, plane, palette) {
  const fx = Math.sin(plane.heading), fz = Math.cos(plane.heading);
  const rx = Math.cos(plane.heading), rz = -Math.sin(plane.heading);

  const rows = [];
  let d = -120, step = 26;
  while (d < WORLD.terrainReach) { rows.push(d); d += step; step *= 1.16; }
  const cols = [];
  let lat = 0, latStep = 34;
  const half = [0];
  while (lat < 2400) { lat += latStep; half.push(lat); latStep *= 1.22; }
  for (let i = half.length - 1; i > 0; i--) cols.push(-half[i]);
  for (const v of half) cols.push(v);

  // Sample the height grid once, then paint quads back to front.
  const grid = rows.map((dist) => cols.map((side) => {
    const x = plane.x + fx * dist + rx * side;
    const z = plane.z + fz * dist + rz * side;
    return { x, z, y: terrainHeight(x, z), dist };
  }));

  for (let r = rows.length - 2; r >= 0; r--) {
    for (let c = 0; c < cols.length - 1; c++) {
      const a = grid[r][c], b = grid[r][c + 1];
      const e = grid[r + 1][c + 1], f = grid[r + 1][c];
      const pa = project(cam, a.x, a.y, a.z);
      const pb = project(cam, b.x, b.y, b.z);
      const pe = project(cam, e.x, e.y, e.z);
      const pf = project(cam, f.x, f.y, f.z);
      if (!pa || !pb || !pe || !pf) continue;
      if (pe.y < -80 && pf.y < -80) continue;
      const midH = (a.y + b.y + e.y + f.y) / 4;
      const slope = Math.abs(e.y - a.y) / Math.max(1, rows[r + 1] - rows[r]);
      const colour = terrainColour((a.x + e.x) / 2, (a.z + e.z) / 2, midH, slope, palette);
      // Sun shading from the facet's tilt toward the east.
      const shade = clamp(0.82 + (b.y - a.y) * 0.004 + (f.y - a.y) * 0.002, 0.55, 1.18);
      ctx.fillStyle = fogged(colour, rows[r + 1], palette, shade);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y);
      ctx.lineTo(pe.x, pe.y); ctx.lineTo(pf.x, pf.y);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawClouds(ctx, cam, cloudList, palette, time) {
  const sorted = cloudList
    .map((c) => ({ c, s: project(cam, c.x + time * 6, c.y, c.z) }))
    .filter((o) => o.s && o.s.depth > 750 && o.s.depth < 4200)
    .sort((a, b) => b.s.depth - a.s.depth);
  for (const { c, s } of sorted) {
    const w = c.scale * s.scale;
    if (w < 8) continue;
    ctx.save();
    ctx.globalAlpha = clamp(0.85 - s.depth / 5200, 0.25, 0.85);
    for (let i = 0; i < c.puffs; i++) {
      const ox = (hash2(c.seed, i) - 0.5) * w * 1.5;
      const oy = (hash2(i, c.seed) - 0.5) * w * 0.22;
      const r = w * (0.30 + hash2(c.seed + i, 3) * 0.30);
      const grad = ctx.createRadialGradient(s.x + ox, s.y + oy - r * 0.3, r * 0.1,
        s.x + ox, s.y + oy, r);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(0.7, "rgba(240,246,252,0.55)");
      grad.addColorStop(1, "rgba(240,246,252,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(s.x + ox, s.y + oy, r, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }
}
