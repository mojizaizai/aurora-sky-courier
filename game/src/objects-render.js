// Everything standing on the valley floor or floating in the lane: Kestrel
// Field's runway, Brindleford, forests, turbines, balloons, storm cells,
// supply crates and the gold rings.
import { AIRFIELD, clamp, hash2 } from "./config.js";
import { project, projectPolygon } from "./camera.js";
import { scatterNear } from "./world-objects.js";

function quad(ctx, cam, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (projectPolygon(ctx, cam, pts)) ctx.fill();
}

export function drawRunway(ctx, cam, time) {
  const hw = AIRFIELD.runwayHalfWidth, hl = AIRFIELD.runwayHalfLength;
  const y = AIRFIELD.elevation + 2.2;
  // Apron and taxiway first, then the strip itself.
  quad(ctx, cam, [
    { x: hw, y, z: -hl }, { x: hw + 130, y, z: -hl },
    { x: hw + 130, y, z: -hl + 260 }, { x: hw, y, z: -hl + 260 },
  ], "#8d9299");
  quad(ctx, cam, [
    { x: -hw, y, z: -hl }, { x: hw, y, z: -hl },
    { x: hw, y, z: hl }, { x: -hw, y, z: hl },
  ], "#3c4148");
  // Threshold piano keys, centreline dashes and edge lights.
  for (const end of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      quad(ctx, cam, [
        { x: i * 6 - 1.6, y: y + 0.2, z: end * (hl - 46) },
        { x: i * 6 + 1.6, y: y + 0.2, z: end * (hl - 46) },
        { x: i * 6 + 1.6, y: y + 0.2, z: end * (hl - 12) },
        { x: i * 6 - 1.6, y: y + 0.2, z: end * (hl - 12) },
      ], "#f4f6f8");
    }
  }
  for (let z = -hl + 80; z < hl - 60; z += 64) {
    quad(ctx, cam, [
      { x: -1.4, y: y + 0.2, z }, { x: 1.4, y: y + 0.2, z },
      { x: 1.4, y: y + 0.2, z: z + 34 }, { x: -1.4, y: y + 0.2, z: z + 34 },
    ], "#f8e58a");
  }
  for (let z = -hl; z <= hl; z += 86) {
    for (const side of [-1, 1]) {
      const s = project(cam, side * (hw + 5), y + 1.6, z);
      if (!s) continue;
      const pulse = 0.65 + 0.35 * Math.sin(time * 3 + z * 0.05);
      ctx.fillStyle = `rgba(255,214,110,${pulse})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, clamp(2.4 * s.scale * 10, 1.2, 5), 0, 6.283);
      ctx.fill();
    }
  }
  drawHangars(ctx, cam);
}

function drawHangars(ctx, cam) {
  const y = AIRFIELD.elevation;
  const hangars = [
    { x: 105, z: -330, w: 64, d: 52, h: 24, c: "#b0563a" },
    { x: 112, z: -240, w: 54, d: 46, h: 20, c: "#5d7d99" },
    { x: 96, z: -160, w: 40, d: 38, h: 30, c: "#d8cfc0" },
  ];
  for (const hgr of hangars) drawBox(ctx, cam, hgr.x, y, hgr.z, hgr.w, hgr.d, hgr.h, hgr.c, "#6e4a3a");
  // Control tower with a lit glass cab.
  drawBox(ctx, cam, 150, y, -90, 20, 20, 62, "#cfd6dd", "#44586b");
  const cab = project(cam, 150, y + 68, -90);
  if (cab) {
    ctx.fillStyle = "#ffe9a8";
    const w = clamp(26 * cab.scale, 3, 46);
    ctx.fillRect(cab.x - w / 2, cab.y - w * 0.32, w, w * 0.34);
  }
}

// Axis-aligned building: two visible faces plus roof, shaded for depth.
export function drawBox(ctx, cam, x, baseY, z, w, d, h, wall, roof) {
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  const top = baseY + h;
  quad(ctx, cam, [
    { x: x0, y: baseY, z: z1 }, { x: x1, y: baseY, z: z1 },
    { x: x1, y: top, z: z1 }, { x: x0, y: top, z: z1 },
  ], shade(wall, 0.86));
  quad(ctx, cam, [
    { x: x1, y: baseY, z: z0 }, { x: x1, y: baseY, z: z1 },
    { x: x1, y: top, z: z1 }, { x: x1, y: top, z: z0 },
  ], shade(wall, 0.68));
  quad(ctx, cam, [
    { x: x0, y: baseY, z: z0 }, { x: x0, y: baseY, z: z1 },
    { x: x0, y: top, z: z1 }, { x: x0, y: top, z: z0 },
  ], shade(wall, 0.76));
  quad(ctx, cam, [
    { x: x0, y: top, z: z0 }, { x: x1, y: top, z: z0 },
    { x: x1, y: top, z: z1 }, { x: x0, y: top, z: z1 },
  ], roof);
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) * f, 0, 255) | 0;
  const g = clamp(((n >> 8) & 255) * f, 0, 255) | 0;
  const b = clamp((n & 255) * f, 0, 255) | 0;
  return `rgb(${r},${g},${b})`;
}

const WALLS = ["#e8ddcb", "#d9c3a5", "#c9d4dc", "#e3b7a0", "#f0e6d4", "#b8c8b4"];
const ROOFS = ["#8a4f3d", "#5d6d7e", "#7a5a44", "#94503e"];

export function drawTown(ctx, cam, buildings, dusk) {
  const sorted = buildings
    .map((b) => ({ b, s: project(cam, b.x, b.h, b.z) }))
    .filter((o) => o.s && o.s.depth < 3400)
    .sort((a, b) => b.s.depth - a.s.depth);
  for (const { b, s } of sorted) {
    const wall = WALLS[Math.floor(b.tone * WALLS.length) % WALLS.length];
    const roof = ROOFS[Math.floor(b.roof * ROOFS.length) % ROOFS.length];
    drawBox(ctx, cam, b.x, b.h - 2, b.z, b.w, b.depth, b.height, wall, roof);
    if (b.tower) {
      // Clock face and spire.
      const face = project(cam, b.x, b.h + b.height - 12, b.z - b.depth / 2);
      if (face) {
        ctx.fillStyle = "#fff6da";
        ctx.beginPath(); ctx.arc(face.x, face.y, clamp(7 * face.scale, 1.5, 15), 0, 6.283); ctx.fill();
      }
      quad(ctx, cam, [
        { x: b.x - 14, y: b.h + b.height, z: b.z },
        { x: b.x + 14, y: b.h + b.height, z: b.z },
        { x: b.x, y: b.h + b.height + 34, z: b.z },
      ], "#3f5a52");
    }
    if (dusk && s.depth < 1800) {
      // Lit windows prickling on at dusk.
      ctx.fillStyle = "rgba(255,214,130,0.9)";
      for (let i = 0; i < 4; i++) {
        if (hash2(b.x + i, b.z) < 0.45) continue;
        const wx = s.x + (hash2(i, b.x) - 0.5) * b.w * s.scale;
        const wy = s.y - hash2(i, b.z) * b.height * s.scale;
        ctx.fillRect(wx, wy, Math.max(1.4, 2.4 * s.scale), Math.max(1.4, 2.4 * s.scale));
      }
    }
  }
}

export function drawScatter(ctx, cam, plane, time) {
  const items = scatterNear(plane, 120, 2100)
    .map((it) => ({ it, s: project(cam, it.x, it.h, it.z) }))
    .filter((o) => o.s)
    .sort((a, b) => b.s.depth - a.s.depth);
  for (const { it, s } of items) {
    if (it.r < 0.42) {
      // Pine: trunk plus three stacked cones.
      const size = clamp(30 * s.scale, 1.5, 90);
      ctx.fillStyle = "#5a4230";
      ctx.fillRect(s.x - size * 0.03, s.y - size * 0.22, size * 0.06, size * 0.22);
      for (let i = 0; i < 3; i++) {
        const w = size * (0.42 - i * 0.10);
        const base = s.y - size * (0.16 + i * 0.26);
        ctx.fillStyle = i % 2 ? "#2e6b42" : "#35784a";
        ctx.beginPath();
        ctx.moveTo(s.x - w / 2, base);
        ctx.lineTo(s.x + w / 2, base);
        ctx.lineTo(s.x, base - size * 0.42);
        ctx.closePath(); ctx.fill();
      }
    } else if (it.r < 0.52) {
      // Round orchard tree.
      const size = clamp(24 * s.scale, 1.5, 70);
      ctx.fillStyle = "#6b4a30";
      ctx.fillRect(s.x - size * 0.035, s.y - size * 0.4, size * 0.07, size * 0.4);
      ctx.fillStyle = "#4c8a4a";
      ctx.beginPath(); ctx.arc(s.x, s.y - size * 0.62, size * 0.34, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#5da055";
      ctx.beginPath(); ctx.arc(s.x - size * 0.14, s.y - size * 0.74, size * 0.22, 0, 6.283); ctx.fill();
    } else {
      // Farmhouse with a red barn roof.
      drawBox(ctx, cam, it.x, it.h - 1, it.z, 30, 24, 15, "#efe4d2", "#9a4a38");
    }
  }
}

export function drawTurbines(ctx, cam, turbines, time) {
  for (const t of turbines) {
    const base = project(cam, t.x, t.h, t.z);
    const hub = project(cam, t.x, t.h + 92, t.z);
    if (!base || !hub || hub.depth > 3600) continue;
    ctx.strokeStyle = "rgba(240,246,250,0.92)";
    ctx.lineWidth = clamp(3.2 * hub.scale, 0.8, 7);
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(hub.x, hub.y); ctx.stroke();
    const blade = clamp(44 * hub.scale, 2, 130);
    ctx.lineWidth = clamp(2.2 * hub.scale, 0.6, 5);
    for (let i = 0; i < 3; i++) {
      const a = time * 1.5 + t.phase + i * 2.094;
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.lineTo(hub.x + Math.cos(a) * blade, hub.y + Math.sin(a) * blade);
      ctx.stroke();
    }
  }
}

export function drawBalloons(ctx, cam, balloons, time) {
  for (const b of balloons) {
    const y = b.y + Math.sin(time * 0.4 + b.drift) * 14;
    const s = project(cam, b.x + Math.sin(time * 0.1 + b.drift) * 60, y, b.z);
    if (!s || s.depth > 3400) continue;
    const r = clamp(34 * s.scale, 2, 150);
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = `hsl(${b.hue + i * 26},72%,${i % 2 ? 58 : 46}%)`;
      ctx.beginPath();
      ctx.ellipse(s.x + i * r * 0.30, s.y, r * 0.34, r, 0, 0, 6.283);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(60,44,30,0.8)";
    ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.beginPath();
    ctx.moveTo(s.x - r * 0.5, s.y + r * 0.8); ctx.lineTo(s.x - r * 0.18, s.y + r * 1.35);
    ctx.moveTo(s.x + r * 0.5, s.y + r * 0.8); ctx.lineTo(s.x + r * 0.18, s.y + r * 1.35);
    ctx.stroke();
    ctx.fillStyle = "#7a5636";
    ctx.fillRect(s.x - r * 0.2, s.y + r * 1.35, r * 0.4, r * 0.3);
  }
}

export function drawStormCells(ctx, cam, cells, time) {
  for (const cell of cells) {
    const s = project(cam, cell.x, cell.top * 0.55, cell.z);
    if (!s || s.depth > 4200) continue;
    const w = cell.radius * s.scale;
    const hgt = cell.top * 0.62 * s.scale;
    // Bruised cumulonimbus column with a rain shaft beneath.
    for (let i = 0; i < 7; i++) {
      const ox = (hash2(cell.x, i) - 0.5) * w * 1.3;
      const oy = (hash2(i, cell.z) - 0.5) * hgt * 0.7;
      const r = w * (0.34 + hash2(i, cell.x) * 0.3);
      const grad = ctx.createRadialGradient(s.x + ox, s.y + oy - r * 0.4, r * 0.1,
        s.x + ox, s.y + oy, r);
      grad.addColorStop(0, "rgba(88,84,112,0.92)");
      grad.addColorStop(0.75, "rgba(52,50,74,0.82)");
      grad.addColorStop(1, "rgba(52,50,74,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(s.x + ox, s.y + oy, r, 0, 6.283); ctx.fill();
    }
    ctx.fillStyle = "rgba(120,140,170,0.30)";
    ctx.beginPath();
    ctx.moveTo(s.x - w * 0.55, s.y + hgt * 0.28);
    ctx.lineTo(s.x + w * 0.55, s.y + hgt * 0.28);
    ctx.lineTo(s.x + w * 0.8, s.y + hgt * 1.05);
    ctx.lineTo(s.x - w * 0.8, s.y + hgt * 1.05);
    ctx.closePath(); ctx.fill();
    // Lightning forks when the cell flashes.
    const flashPhase = (time * 0.35 + cell.flash * 7) % 1;
    if (flashPhase < 0.06) {
      ctx.strokeStyle = "rgba(255,246,190,0.95)";
      ctx.lineWidth = Math.max(1.4, w * 0.012);
      let lx = s.x + (hash2(cell.flash, Math.floor(time)) - 0.5) * w;
      let ly = s.y + hgt * 0.2;
      ctx.beginPath(); ctx.moveTo(lx, ly);
      for (let i = 0; i < 5; i++) {
        lx += (hash2(i, time | 0) - 0.5) * w * 0.22;
        ly += hgt * 0.17;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
  }
}

export function drawRings(ctx, cam, rings, activeIndex, time) {
  const order = rings
    .map((ring, i) => ({ ring, i, s: project(cam, ring.x, ring.y, ring.z) }))
    .filter((o) => o.s)
    .sort((a, b) => b.s.depth - a.s.depth);
  for (const { ring, i, s } of order) {
    const active = i === activeIndex;
    const rx = Math.cos(ring.heading), rz = -Math.sin(ring.heading);
    ctx.beginPath();
    let ok = true;
    for (let k = 0; k <= 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      const px = ring.x + rx * Math.cos(a) * ring.radius;
      const py = ring.y + Math.sin(a) * ring.radius;
      const pz = ring.z + rz * Math.cos(a) * ring.radius;
      const p = project(cam, px, py, pz);
      if (!p) { ok = false; break; }
      if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    if (!ok) continue;
    const pulse = active ? 0.75 + 0.25 * Math.sin(time * 5) : 1;
    ctx.strokeStyle = ring.passed ? "rgba(120,230,160,0.55)"
      : active ? `rgba(255,196,64,${pulse})` : "rgba(110,220,255,0.55)";
    ctx.lineWidth = clamp((active ? 5.2 : 3.2) * s.scale, 1.4, 26);
    ctx.shadowColor = active ? "rgba(255,180,40,0.9)" : "transparent";
    ctx.shadowBlur = active ? 22 : 0;
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (active) {
      // Beacon chevrons above the live ring so it reads at a glance.
      ctx.fillStyle = "rgba(255,210,90,0.95)";
      const bob = Math.sin(time * 4) * 6;
      for (let k = 0; k < 2; k++) {
        const cy = s.y - ring.radius * s.scale - 26 - k * 20 + bob;
        ctx.beginPath();
        ctx.moveTo(s.x - 15, cy); ctx.lineTo(s.x + 15, cy); ctx.lineTo(s.x, cy + 13);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

export function drawCrates(ctx, cam, crates, time) {
  for (const crate of crates) {
    if (crate.taken) continue;
    const bob = Math.sin(time * 1.6 + crate.spin) * 6;
    const s = project(cam, crate.x, crate.y + bob, crate.z);
    if (!s || s.depth > 3000) continue;
    const size = clamp(17 * s.scale, 2, 90);
    // Parachute canopy, lines and the supply crate swinging beneath.
    ctx.fillStyle = "#e86a4a";
    ctx.beginPath();
    ctx.arc(s.x, s.y - size * 1.15, size * 1.05, Math.PI, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4f0e4";
    ctx.beginPath();
    ctx.arc(s.x, s.y - size * 1.15, size * 0.55, Math.PI, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(40,36,30,0.75)";
    ctx.lineWidth = Math.max(1, size * 0.05);
    ctx.beginPath();
    ctx.moveTo(s.x - size, s.y - size * 1.1); ctx.lineTo(s.x - size * 0.4, s.y);
    ctx.moveTo(s.x + size, s.y - size * 1.1); ctx.lineTo(s.x + size * 0.4, s.y);
    ctx.stroke();
    ctx.fillStyle = "#a8743c";
    ctx.fillRect(s.x - size * 0.45, s.y, size * 0.9, size * 0.8);
    ctx.strokeStyle = "#6e4a22";
    ctx.strokeRect(s.x - size * 0.45, s.y, size * 0.9, size * 0.8);
    ctx.beginPath();
    ctx.moveTo(s.x - size * 0.45, s.y); ctx.lineTo(s.x + size * 0.45, s.y + size * 0.8);
    ctx.moveTo(s.x + size * 0.45, s.y); ctx.lineTo(s.x - size * 0.45, s.y + size * 0.8);
    ctx.stroke();
  }
}
