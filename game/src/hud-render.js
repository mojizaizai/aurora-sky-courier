// Lit glass-cockpit HUD: heading ribbon, airspeed and altitude tapes,
// artificial horizon, throttle/fuel/hull bars and ring guidance.
import { clamp } from "./config.js";
import { project } from "./camera.js";

const PANEL = "rgba(10,22,32,0.62)";
const INK = "#dff4ff";
const CYAN = "#5ee6ff";
const AMBER = "#ffc44d";

function panel(ctx, x, y, w, h, r = 10) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = "rgba(120,220,255,0.35)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill(); ctx.stroke();
}

export function headingDegrees(plane) {
  return ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
}

export function drawHud(ctx, view, plane, game, cam) {
  const { width, height } = view;
  ctx.save();
  ctx.font = "600 14px system-ui, sans-serif";
  drawCompassRibbon(ctx, view, plane);
  drawSpeedTape(ctx, view, plane);
  drawAltitudeTape(ctx, view, plane);
  drawMissionPanel(ctx, view, game);
  drawHorizon(ctx, 26, height - 196, 118, plane);
  drawSystemsPanel(ctx, view, plane, game);
  drawFlightPathMarker(ctx, view, plane);
  if (game.nextRing) drawRingGuidance(ctx, view, plane, game, cam);
  if (plane.stalled) drawWarning(ctx, view, "STALL — NOSE DOWN, ADD POWER");
  else if (plane.fuel < 18 && !plane.onGround) drawWarning(ctx, view, "LOW FUEL — LAND AT KESTREL FIELD");
  else if (game.message && game.messageUntil > game.time) {
    drawCentreMessage(ctx, view, game.message);
  }
  ctx.restore();
}

function drawCompassRibbon(ctx, view, plane) {
  const w = Math.min(460, view.width * 0.44), h = 40;
  const x = view.width / 2 - w / 2, y = 14;
  panel(ctx, x, y, w, h);
  const hdg = headingDegrees(plane);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 8); ctx.clip();
  ctx.textAlign = "center";
  for (let d = -60; d <= 60; d += 5) {
    const deg = Math.round((hdg + d) / 5) * 5;
    const offset = ((deg - hdg + 540) % 360) - 180;
    const px = view.width / 2 + offset * (w / 110);
    const norm = ((deg % 360) + 360) % 360;
    ctx.strokeStyle = "rgba(223,244,255,0.75)";
    ctx.lineWidth = norm % 30 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(px, y + h - 8);
    ctx.lineTo(px, y + h - (norm % 30 === 0 ? 18 : 12));
    ctx.stroke();
    if (norm % 30 === 0) {
      const label = { 0: "N", 90: "E", 180: "S", 270: "W" }[norm]
        ?? String(norm / 10).padStart(2, "0");
      ctx.fillStyle = norm % 90 === 0 ? AMBER : INK;
      ctx.font = norm % 90 === 0 ? "800 16px system-ui" : "600 12px system-ui";
      ctx.fillText(label, px, y + 19);
    }
  }
  ctx.restore();
  // Lubber line and digital heading.
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(view.width / 2 - 7, y + h + 1);
  ctx.lineTo(view.width / 2 + 7, y + h + 1);
  ctx.lineTo(view.width / 2, y + h + 11);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PANEL;
  ctx.beginPath(); ctx.roundRect(view.width / 2 - 34, y + h + 12, 68, 24, 7); ctx.fill();
  ctx.font = "800 15px system-ui";
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.fillText(`${String(Math.round(hdg)).padStart(3, "0")}°`, view.width / 2, y + h + 30);
}

function tape(ctx, x, y, w, h, value, step, format, label, colour) {
  panel(ctx, x, y, w, h);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 8); ctx.clip();
  ctx.textAlign = "center";
  const base = Math.round(value / step) * step;
  for (let v = base - step * 6; v <= base + step * 6; v += step) {
    if (v < 0) continue;
    const py = y + h / 2 - (v - value) * (h / (step * 7));
    ctx.strokeStyle = "rgba(223,244,255,0.6)";
    ctx.beginPath(); ctx.moveTo(x + 8, py); ctx.lineTo(x + 20, py); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = "600 12px system-ui";
    ctx.fillText(format(v), x + w / 2 + 8, py + 4);
  }
  ctx.restore();
  // Current-value window.
  ctx.fillStyle = "rgba(6,16,24,0.92)";
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 15, w - 12, 30, 6);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 17px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(format(Math.round(value)), x + w / 2, y + h / 2 + 6);
  ctx.fillStyle = colour;
  ctx.font = "700 11px system-ui";
  ctx.fillText(label, x + w / 2, y - 7);
}

function drawSpeedTape(ctx, view, plane) {
  const knots = plane.speed * 1.18;
  tape(ctx, 22, view.height * 0.30, 84, view.height * 0.34,
    knots, 20, (v) => String(v), "AIRSPEED KT", CYAN);
}

function drawAltitudeTape(ctx, view, plane) {
  const feet = Math.max(0, plane.y * 3.281);
  tape(ctx, view.width - 106, view.height * 0.30, 84, view.height * 0.34,
    feet, 200, (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v),
    "ALTITUDE FT", AMBER);
  // Vertical speed readout under the tape.
  const fpm = Math.round(plane.verticalSpeed * 196.85 / 50) * 50;
  ctx.fillStyle = plane.verticalSpeed >= 0 ? "#7dffb0" : "#ffb0a0";
  ctx.font = "700 13px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(`${fpm >= 0 ? "▲" : "▼"} ${Math.abs(fpm)} fpm`,
    view.width - 64, view.height * 0.30 + view.height * 0.34 + 24);
}

function drawMissionPanel(ctx, view, game) {
  const w = 268, h = 92, x = 22, y = 16;
  panel(ctx, x, y, w, h);
  ctx.textAlign = "left";
  ctx.fillStyle = AMBER;
  ctx.font = "800 15px system-ui";
  ctx.fillText(game.mission.title.toUpperCase(), x + 14, y + 24);
  ctx.fillStyle = INK;
  ctx.font = "600 14px system-ui";
  const ringText = game.ringsDone >= game.mission.rings
    ? "All rings clear — land at Kestrel Field"
    : `Ring ${game.ringsDone + 1} of ${game.mission.rings}`;
  ctx.fillText(ringText, x + 14, y + 47);
  ctx.fillStyle = CYAN;
  ctx.font = "800 16px system-ui";
  ctx.fillText(`SCORE ${game.score.toLocaleString()}`, x + 14, y + 73);
  ctx.fillStyle = INK;
  ctx.font = "600 14px system-ui";
  const t = Math.max(0, Math.floor(game.sortieTime));
  ctx.fillText(`⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`,
    x + w - 74, y + 73);
  if (game.mission.crates > 0) {
    ctx.fillStyle = "#ffd9a0";
    ctx.font = "600 13px system-ui";
    ctx.fillText(`Crates ${game.cratesTaken}/${game.mission.crates}`, x + w - 92, y + 47);
  }
}

function drawHorizon(ctx, x, y, size, plane) {
  panel(ctx, x, y, size, size, 14);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, size - 8, size - 8, 11); ctx.clip();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(plane.bank);
  const pitchPx = plane.pitch * size * 0.9;
  ctx.fillStyle = "#3d7dc4";
  ctx.fillRect(-size, -size + pitchPx, size * 2, size);
  ctx.fillStyle = "#8a6a44";
  ctx.fillRect(-size, pitchPx, size * 2, size);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-size, pitchPx); ctx.lineTo(size, pitchPx); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 1.4;
  for (const deg of [-20, -10, 10, 20]) {
    const py = pitchPx - deg * size * 0.016;
    const w = deg % 20 === 0 ? size * 0.22 : size * 0.13;
    ctx.beginPath(); ctx.moveTo(-w, py); ctx.lineTo(w, py); ctx.stroke();
  }
  ctx.restore();
  // Fixed aircraft symbol.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3.4;
  const cx = x + size / 2, cy = y + size / 2;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 11, cy); ctx.lineTo(cx - 11, cy + 7);
  ctx.moveTo(cx + 34, cy); ctx.lineTo(cx + 11, cy); ctx.lineTo(cx + 11, cy + 7);
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, 6.283); ctx.fill();
  ctx.fillStyle = CYAN;
  ctx.font = "700 10px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("ATTITUDE", cx, y + size + 15);
}

function bar(ctx, x, y, w, label, fraction, colour) {
  ctx.fillStyle = INK;
  ctx.font = "700 11px system-ui";
  ctx.textAlign = "left";
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath(); ctx.roundRect(x + 52, y - 7, w, 11, 5); ctx.fill();
  ctx.fillStyle = colour;
  const fw = clamp(fraction, 0, 1) * w;
  if (fw > 3) {
    ctx.beginPath(); ctx.roundRect(x + 52, y - 7, fw, 11, 5); ctx.fill();
  }
}

function drawSystemsPanel(ctx, view, plane, game) {
  const w = 238, h = 118;
  const x = view.width - w - 22, y = view.height - h - 62;
  panel(ctx, x, y, w, h);
  bar(ctx, x + 14, y + 26, 148, "THR", plane.throttle, CYAN);
  bar(ctx, x + 14, y + 50, 148, "FUEL", plane.fuel / 100,
    plane.fuel < 18 ? "#ff7a5c" : "#7dffb0");
  bar(ctx, x + 14, y + 74, 148, "HULL", plane.hull / 100,
    plane.hull < 35 ? "#ff7a5c" : AMBER);
  ctx.fillStyle = INK;
  ctx.font = "700 12px system-ui";
  ctx.textAlign = "left";
  const gear = plane.gearDown ? "GEAR ▼ DOWN" : "GEAR ▲ UP";
  const flaps = plane.flaps ? "FLAPS 1" : "FLAPS 0";
  ctx.fillText(`${gear}   ${flaps}`, x + 14, y + 100);
  ctx.fillStyle = "#a8d8f0";
  ctx.textAlign = "right";
  ctx.fillText(`WIND ${game.windKnots} kt`, x + w - 14, y + 100);
}

function drawFlightPathMarker(ctx, view, plane) {
  const cx = view.width / 2;
  const cy = view.height * 0.52 - plane.pitch * view.height * 0.16;
  ctx.strokeStyle = "rgba(125,255,176,0.9)";
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 6.283); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy); ctx.lineTo(cx - 11, cy);
  ctx.moveTo(cx + 11, cy); ctx.lineTo(cx + 24, cy);
  ctx.moveTo(cx, cy - 11); ctx.lineTo(cx, cy - 19);
  ctx.stroke();
}

function drawRingGuidance(ctx, view, plane, game, cam) {
  const ring = game.nextRing;
  const dist = Math.hypot(ring.x - plane.x, ring.y - plane.y, ring.z - plane.z);
  const s = project(cam, ring.x, ring.y, ring.z);
  const onScreen = s && s.x > 40 && s.x < view.width - 40
    && s.y > 40 && s.y < view.height - 40;
  ctx.save();
  ctx.textAlign = "center";
  if (onScreen) {
    ctx.fillStyle = AMBER;
    ctx.font = "800 14px system-ui";
    ctx.fillText(`${Math.round(dist)} m`, s.x + ring.radius * s.scale + 34, s.y + 5);
  } else {
    // Edge arrow pointing the pilot toward the live ring.
    const bearing = Math.atan2(ring.x - plane.x, ring.z - plane.z);
    let rel = bearing - plane.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const cx = view.width / 2, cy = view.height * 0.44;
    const ax = cx + Math.sin(rel) * view.width * 0.30;
    const ay = cy - Math.cos(rel) * view.height * 0.20;
    ctx.translate(ax, ay);
    ctx.rotate(rel);
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(13, 12); ctx.lineTo(0, 4); ctx.lineTo(-13, 12);
    ctx.closePath(); ctx.fill();
    ctx.rotate(-rel);
    ctx.font = "800 14px system-ui";
    ctx.fillText(`${Math.round(dist)} m`, 0, 34);
  }
  ctx.restore();
}

function drawWarning(ctx, view, text) {
  if (Math.floor(performance.now() / 420) % 2 === 0) return;
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 24px system-ui";
  const w = ctx.measureText(text).width + 44;
  panel(ctx, view.width / 2 - w / 2, view.height * 0.20, w, 44, 8);
  ctx.fillStyle = "#ff8a6a";
  ctx.fillText(text, view.width / 2, view.height * 0.20 + 30);
  ctx.restore();
}

function drawCentreMessage(ctx, view, text) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 30px system-ui";
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText(text, view.width / 2, view.height * 0.24);
  ctx.restore();
}
