// The courier aircraft herself: a cream-and-teal mail plane drawn in chase
// view, banking with the stick, control surfaces alive, nav lights blinking.
import { clamp } from "./config.js";
import { project } from "./camera.js";
import { terrainHeight } from "./terrain.js";

export function drawAircraftShadow(ctx, cam, plane) {
  const groundY = terrainHeight(plane.x, plane.z) + 1;
  const heightAbove = plane.y - groundY;
  if (heightAbove > 420) return;
  const s = project(cam, plane.x + heightAbove * 0.35, groundY, plane.z);
  if (!s) return;
  const w = clamp(26 * s.scale, 4, 220);
  ctx.save();
  ctx.globalAlpha = clamp(0.42 - heightAbove / 1100, 0.05, 0.42);
  ctx.fillStyle = "#14202a";
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, w, w * 0.20, -plane.bank * 0.5, 0, 6.283);
  ctx.fill();
  ctx.restore();
}

export function drawAircraft(ctx, view, plane, controls, time) {
  const scale = view.height / 720;
  const buffetX = plane.buffet * Math.sin(time * 47) * 5;
  const buffetY = plane.buffet * Math.cos(time * 53) * 4;
  const cx = view.width / 2 + buffetX;
  const cy = view.height * 0.615 - plane.pitch * view.height * 0.10 + buffetY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank * 0.92);
  ctx.scale(scale, scale);

  const aileron = controls.bank * 9;
  const elevator = controls.pitch * 8;

  // Propeller blur disc and spinner, ahead of the nose.
  ctx.save();
  ctx.globalAlpha = 0.16 + plane.throttle * 0.14;
  ctx.fillStyle = "#dfe9f2";
  ctx.beginPath(); ctx.ellipse(0, -16, 66, 66, 0, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.rotate(plane.propAngle);
  ctx.fillStyle = "rgba(38,42,48,0.75)";
  for (let i = 0; i < 3; i++) {
    ctx.rotate(2.094);
    ctx.beginPath();
    ctx.ellipse(0, -44, 7, 40, 0.22, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();

  // Main wing with teal tips and deflecting ailerons.
  wingPanel(ctx, -1, aileron);
  wingPanel(ctx, 1, -aileron);

  // Tailplane and fin.
  ctx.fillStyle = "#f2e8d5";
  ctx.beginPath();
  ctx.moveTo(-58, 74); ctx.lineTo(58, 74); ctx.lineTo(44, 90 + elevator);
  ctx.lineTo(-44, 90 - elevator); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#0f7d84";
  ctx.beginPath();
  ctx.moveTo(-58, 74); ctx.lineTo(-40, 74); ctx.lineTo(-36, 88); ctx.lineTo(-46, 88);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(58, 74); ctx.lineTo(40, 74); ctx.lineTo(36, 88); ctx.lineTo(46, 88);
  ctx.closePath(); ctx.fill();
  // Vertical fin rising toward the camera.
  const finGrad = ctx.createLinearGradient(0, 20, 0, 92);
  finGrad.addColorStop(0, "#12a3ab");
  finGrad.addColorStop(1, "#0b5f66");
  ctx.fillStyle = finGrad;
  ctx.beginPath();
  ctx.moveTo(0, 14); ctx.lineTo(9, 84); ctx.lineTo(-9, 84);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(0, 46, 5.5, 0, 6.283); ctx.fill();

  // Fuselage: tapered body from nose (far) to tail (near), cream over teal.
  const bodyGrad = ctx.createLinearGradient(-34, 0, 34, 0);
  bodyGrad.addColorStop(0, "#cbbfa4");
  bodyGrad.addColorStop(0.32, "#fdf6e3");
  bodyGrad.addColorStop(0.62, "#f2e8d5");
  bodyGrad.addColorStop(1, "#b7a888");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.bezierCurveTo(24, -48, 32, -18, 30, 18);
  ctx.bezierCurveTo(28, 52, 16, 82, 0, 92);
  ctx.bezierCurveTo(-16, 82, -28, 52, -30, 18);
  ctx.bezierCurveTo(-32, -18, -24, -48, 0, -58);
  ctx.closePath(); ctx.fill();
  // Teal cheatline sweeping along the flank.
  ctx.strokeStyle = "#0f7d84";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-29, 6); ctx.quadraticCurveTo(-14, 34, -6, 84);
  ctx.moveTo(29, 6); ctx.quadraticCurveTo(14, 34, 6, 84);
  ctx.stroke();
  ctx.strokeStyle = "#e86a4a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-30, 16); ctx.quadraticCurveTo(-15, 42, -8, 86);
  ctx.moveTo(30, 16); ctx.quadraticCurveTo(15, 42, 8, 86);
  ctx.stroke();

  // Engine cowling and exhaust stacks.
  ctx.fillStyle = "#0f7d84";
  ctx.beginPath(); ctx.ellipse(0, -46, 21, 17, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.ellipse(0, -52, 7, 9, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#4a4238";
  ctx.fillRect(-26, -34, 7, 14);
  ctx.fillRect(19, -34, 7, 14);

  // Glass canopy with a sky reflection and the pilot's helmet inside.
  const glass = ctx.createLinearGradient(-16, -34, 16, 16);
  glass.addColorStop(0, "#bfe6f7");
  glass.addColorStop(0.45, "#4d86b8");
  glass.addColorStop(1, "#274b6e");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.bezierCurveTo(16, -28, 19, -4, 15, 16);
  ctx.bezierCurveTo(9, 26, -9, 26, -15, 16);
  ctx.bezierCurveTo(-19, -4, -16, -28, 0, -36);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e86a4a";
  ctx.beginPath(); ctx.arc(0, 2, 8.5, 0, 6.283); ctx.fill(); // helmet
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath();
  ctx.ellipse(-7, -18, 4.5, 13, 0.35, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = "rgba(20,34,44,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-16, -8); ctx.quadraticCurveTo(0, -2, 16, -8); ctx.stroke();

  // Courier cargo pod under the belly and registration on the tail.
  ctx.fillStyle = "#e8b34b";
  ctx.beginPath();
  ctx.ellipse(0, 58, 15, 24, 0, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = "#8a5a1e";
  ctx.font = "bold 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MAIL", 0, 62);
  ctx.fillStyle = "#33505c";
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText("ASC-07", 0, 108);

  // Landing gear legs and wheels when the gear is down.
  if (plane.gearDown) {
    ctx.strokeStyle = "#3a4148";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-24, 30); ctx.lineTo(-40, 66);
    ctx.moveTo(24, 30); ctx.lineTo(40, 66);
    ctx.moveTo(0, 78); ctx.lineTo(0, 100);
    ctx.stroke();
    for (const gx of [-42, 42]) {
      ctx.fillStyle = "#22262c";
      ctx.beginPath(); ctx.ellipse(gx, 72, 9, 13, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#c8cfd6";
      ctx.beginPath(); ctx.ellipse(gx, 72, 4, 6, 0, 0, 6.283); ctx.fill();
    }
    ctx.fillStyle = "#22262c";
    ctx.beginPath(); ctx.ellipse(0, 104, 6, 9, 0, 0, 6.283); ctx.fill();
  }

  // Navigation lights: red port, green starboard, white strobe on the tail.
  navLight(ctx, -196, 4, "#ff4a4a", 1);
  navLight(ctx, 196, 4, "#3aff7a", 1);
  const strobe = (time * 1.4) % 1 < 0.07 ? 1 : 0.15;
  navLight(ctx, 0, 92, "#ffffff", strobe);

  ctx.restore();
}

function wingPanel(ctx, side, aileronDeflection) {
  const grad = ctx.createLinearGradient(side * 20, 0, side * 205, 0);
  grad.addColorStop(0, "#fdf6e3");
  grad.addColorStop(0.78, "#f2e8d5");
  grad.addColorStop(1, "#0f7d84");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(side * 18, -14);
  ctx.lineTo(side * 198, -4);
  ctx.lineTo(side * 204, 10);
  ctx.lineTo(side * 150, 22 + aileronDeflection * side);
  ctx.lineTo(side * 60, 28);
  ctx.lineTo(side * 20, 24);
  ctx.closePath(); ctx.fill();
  // Aileron hinge line and panel ribs.
  ctx.strokeStyle = "rgba(90,80,60,0.45)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(side * 70, 20); ctx.lineTo(side * 196, 8);
  ctx.stroke();
  for (let i = 1; i <= 5; i++) {
    const x = side * (44 + i * 28);
    ctx.beginPath();
    ctx.moveTo(x, -12 + i * 1.6);
    ctx.lineTo(x + side * 4, 24 - i * 0.6);
    ctx.stroke();
  }
  // Roundel on each wing.
  ctx.fillStyle = "#0f7d84";
  ctx.beginPath(); ctx.ellipse(side * 128, 4, 17, 10, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.ellipse(side * 128, 4, 9, 5.5, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#e86a4a";
  ctx.beginPath(); ctx.ellipse(side * 128, 4, 4, 2.6, 0, 0, 6.283); ctx.fill();
}

function navLight(ctx, x, y, colour, intensity) {
  ctx.save();
  ctx.globalAlpha = 0.35 + intensity * 0.65;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 16 * intensity;
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(x, y, 4.2, 0, 6.283); ctx.fill();
  ctx.restore();
}
