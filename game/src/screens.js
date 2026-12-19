// Title, briefing, pause and debrief screens drawn over the live valley.
import { MISSIONS } from "./config.js";

function dim(ctx, view, alpha = 0.38) {
  ctx.fillStyle = `rgba(8,18,30,${alpha})`;
  ctx.fillRect(0, 0, view.width, view.height);
}

function card(ctx, view, w, h) {
  const x = view.width / 2 - w / 2, y = view.height / 2 - h / 2;
  ctx.fillStyle = "rgba(10,26,40,0.88)";
  ctx.strokeStyle = "rgba(255,196,77,0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.fill(); ctx.stroke();
  return { x, y, w, h };
}

export function drawTitleScreen(ctx, view, game, time) {
  dim(ctx, view, 0.22);
  const { width, height } = view;
  ctx.save();
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ffd166";
  ctx.font = "900 21px system-ui";
  ctx.fillText("✦  KESTREL FIELD AIR MAIL  ✦", width / 2, height * 0.145);
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.min(88, width * 0.072)}px system-ui`;
  ctx.fillText("AURORA SKY COURIER", width / 2, height * 0.145 + 82);
  ctx.shadowBlur = 8;
  ctx.fillStyle = "#dff4ff";
  ctx.font = "600 20px system-ui";
  ctx.fillText("Thread the gold rings, snatch the supply crates, and bring the mail home before dusk.",
    width / 2, height * 0.145 + 122);
  ctx.restore();

  const cw = Math.min(760, width * 0.86);
  const c = { x: width / 2 - cw / 2, y: height / 2 - 126, w: cw, h: 252 };
  // Shift the card lower so the aircraft stays the hero of the frame.
  ctx.save();
  ctx.translate(0, height * 0.16);
  ctx.fillStyle = "rgba(10,26,40,0.88)";
  ctx.strokeStyle = "rgba(255,196,77,0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 20); ctx.fill(); ctx.stroke();
  ctx.textAlign = "left";
  MISSIONS.forEach((m, i) => {
    const y = c.y + 52 + i * 52;
    ctx.fillStyle = "#ffc44d";
    ctx.font = "800 18px system-ui";
    ctx.fillText(m.title, c.x + 34, y);
    ctx.fillStyle = "#cfe8f7";
    ctx.font = "500 15.5px system-ui";
    ctx.fillText(m.briefing, c.x + 34, y + 24);
  });
  ctx.textAlign = "center";
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.4);
  ctx.fillStyle = `rgba(125,255,176,${pulse})`;
  ctx.font = "900 23px system-ui";
  ctx.fillText("PRESS ENTER OR CLICK TO FLY", width / 2, c.y + c.h - 26);
  ctx.restore();

  drawControlsFooter(ctx, view);
}

export function drawControlsFooter(ctx, view) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(8,20,32,0.66)";
  const text = "← → / A D bank · ↑ ↓ / W S pitch · Shift/Ctrl throttle · Mouse steers · Wheel power · G gear · F flaps · P pause · M mute";
  ctx.font = "600 14.5px system-ui";
  const w = ctx.measureText(text).width + 40;
  ctx.beginPath();
  ctx.roundRect(view.width / 2 - w / 2, view.height - 46, w, 32, 9);
  ctx.fill();
  ctx.fillStyle = "#dff4ff";
  ctx.fillText(text, view.width / 2, view.height - 25);
  ctx.restore();
}

export function drawBriefing(ctx, view, game) {
  dim(ctx, view, 0.30);
  const c = card(ctx, view, Math.min(640, view.width * 0.84), 300);
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffc44d";
  ctx.font = "900 30px system-ui";
  ctx.fillText(game.mission.title, view.width / 2, c.y + 62);
  ctx.fillStyle = "#eaf6ff";
  ctx.font = "500 18px system-ui";
  wrapText(ctx, game.mission.briefing, view.width / 2, c.y + 104, c.w - 90, 26);
  ctx.fillStyle = "#a8d8f0";
  ctx.font = "600 16px system-ui";
  ctx.fillText("You are lined up on runway 36. Full throttle (Shift), rotate at 70 kt (↑).",
    view.width / 2, c.y + 196);
  ctx.fillText("Centre a ring for bonus points. Land gently, gear down, to finish the sortie.",
    view.width / 2, c.y + 224);
  ctx.fillStyle = "#7dffb0";
  ctx.font = "900 21px system-ui";
  ctx.fillText("ENTER — BEGIN SORTIE", view.width / 2, c.y + 268);
  ctx.restore();
}

export function drawDebrief(ctx, view, game) {
  dim(ctx, view, 0.34);
  const d = game.debrief;
  const c = card(ctx, view, Math.min(620, view.width * 0.84), 380);
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = d.crashed ? "#ff8a6a" : "#7dffb0";
  ctx.font = "900 34px system-ui";
  ctx.fillText(d.headline, view.width / 2, c.y + 60);
  ctx.fillStyle = "#eaf6ff";
  ctx.font = "500 17px system-ui";
  wrapText(ctx, d.detail, view.width / 2, c.y + 96, c.w - 90, 24);

  ctx.textAlign = "left";
  ctx.font = "600 17px system-ui";
  let y = c.y + 168;
  for (const [label, value] of d.lines) {
    ctx.fillStyle = "#a8d8f0";
    ctx.fillText(label, c.x + 70, y);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "right";
    ctx.fillText(value, c.x + c.w - 70, y);
    ctx.textAlign = "left";
    y += 30;
  }
  ctx.strokeStyle = "rgba(255,196,77,0.5)";
  ctx.beginPath(); ctx.moveTo(c.x + 60, y - 18); ctx.lineTo(c.x + c.w - 60, y - 18); ctx.stroke();
  ctx.fillStyle = "#ffc44d";
  ctx.font = "900 22px system-ui";
  ctx.fillText("Total score", c.x + 70, y + 14);
  ctx.textAlign = "right";
  ctx.fillText(game.score.toLocaleString(), c.x + c.w - 70, y + 14);
  ctx.textAlign = "center";
  ctx.fillStyle = "#7dffb0";
  ctx.font = "900 20px system-ui";
  ctx.fillText(d.nextLabel, view.width / 2, c.y + c.h - 28);
  ctx.restore();
}

export function drawPause(ctx, view) {
  dim(ctx, view, 0.45);
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px system-ui";
  ctx.fillText("PAUSED", view.width / 2, view.height / 2 - 10);
  ctx.fillStyle = "#cfe8f7";
  ctx.font = "600 18px system-ui";
  ctx.fillText("P or Esc to resume · the mail can wait a moment", view.width / 2, view.height / 2 + 30);
  ctx.restore();
  drawControlsFooter(ctx, view);
}

export function gradeForScore(score) {
  if (score >= 15000) return "S — Aurora Ace";
  if (score >= 11500) return "A — Master Courier";
  if (score >= 8000) return "B — Valley Regular";
  if (score >= 4500) return "C — Fair-Weather Flyer";
  return "D — The Mail Is Mostly Intact";
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, yy);
      line = word; yy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, cx, yy);
  return yy;
}
