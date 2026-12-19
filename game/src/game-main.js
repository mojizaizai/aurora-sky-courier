// Aurora Sky Courier — game loop and sortie director.
// Fly three mail sorties out of Kestrel Field: thread the gold rings in
// order, snatch supply crates, mind fuel, hull and weather, then land home.
import { MISSIONS, SCORE, clamp } from "./config.js";
import { paletteForTimeOfDay, terrainHeight } from "./terrain.js";
import {
  buildBalloons, buildCrates, buildRingCourse, buildStormCells,
  clouds, townBuildings, windTurbines,
} from "./world-objects.js";
import { newAircraft, resetForTakeoff, serviceAtField, stepFlight } from "./flight-model.js";
import { chaseCamera } from "./camera.js";
import { drawClouds, drawSky, drawTerrain } from "./sky-render.js";
import {
  drawBalloons, drawCrates, drawRings, drawRunway, drawScatter,
  drawStormCells, drawTown, drawTurbines,
} from "./objects-render.js";
import { drawAircraft, drawAircraftShadow } from "./aircraft-render.js";
import { drawHud } from "./hud-render.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import { createEffects } from "./effects.js";
import {
  drawBriefing, drawControlsFooter, drawDebrief, drawPause,
  drawTitleScreen, gradeForScore,
} from "./screens.js";
import { SHOT_SCENES, shotNameFromUrl } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const view = { width: 1280, height: 720 };

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 1.6);
  view.width = innerWidth; view.height = innerHeight;
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize);
resize();

const plane = newAircraft();
const audio = createAudio();
const effects = createEffects();
const town = townBuildings();
const turbines = windTurbines();
const cloudList = clouds();
const balloons = buildBalloons(4);

const game = {
  state: "title",           // title | briefing | flying | debrief | paused
  missionIndex: 0,
  mission: MISSIONS[0],
  rings: [], crates: [], storms: [],
  ringsDone: 0, cratesTaken: 0,
  score: 0, scoreAtSortieStart: 0,
  sortieTime: 0, time: 0,
  message: "", messageUntil: 0,
  debrief: null, bannerUntil: 0,
  windKnots: 5, shotMode: false, prevState: "flying",
  get nextRing() {
    return this.ringsDone < this.rings.length ? this.rings[this.ringsDone] : null;
  },
};

function say(text, seconds = 2.6) {
  game.message = text;
  game.messageUntil = game.time + seconds;
  statusEl.textContent = text;
}

function startSortie(index) {
  game.missionIndex = index;
  game.mission = MISSIONS[index];
  game.rings = buildRingCourse(game.mission, index + 1);
  game.crates = buildCrates(game.mission, game.rings);
  game.storms = buildStormCells(game.mission);
  game.ringsDone = 0;
  game.cratesTaken = 0;
  game.sortieTime = 0;
  game.scoreAtSortieStart = game.score;
  game.windKnots = Math.round(game.mission.wind * 1.944);
  resetForTakeoff(plane);
  game.state = "briefing";
}

function beginFlying() {
  game.state = "flying";
  game.bannerUntil = game.time + 4;
  say("Full throttle with Shift — rotate at 70 kt", 3.4);
}

function completeSortie(landingEvent) {
  const timeBonus = Math.max(0, Math.round(
    (game.mission.parTime - game.sortieTime) * SCORE.timeBonusPerSecond));
  const fuelBonus = Math.round(plane.fuel * SCORE.fuelBonusPerUnit);
  const landingPoints = SCORE.landing
    + (landingEvent === "greaser" ? SCORE.greaserBonus : 0);
  game.score += landingPoints + timeBonus + fuelBonus;
  const last = game.missionIndex >= MISSIONS.length - 1;
  game.debrief = {
    crashed: false,
    headline: landingEvent === "greaser" ? "GREASER! MAIL DELIVERED" : "MAIL DELIVERED",
    detail: last
      ? `Every sortie flown. Final grade: ${gradeForScore(game.score)}.`
      : `${game.mission.title} complete. The kettle is on at Kestrel Field.`,
    lines: [
      ["Rings threaded", `${game.ringsDone} / ${game.mission.rings}`],
      ["Landing", `+${landingPoints.toLocaleString()}`],
      ["Time bonus", `+${timeBonus.toLocaleString()}`],
      ["Fuel remaining", `+${fuelBonus.toLocaleString()}`],
    ],
    nextLabel: last ? "ENTER — FLY THE WHOLE ROUTE AGAIN"
      : `ENTER — ${MISSIONS[game.missionIndex + 1].title.toUpperCase()}`,
  };
  game.state = "debrief";
  audio.fanfare();
  effects.burst(plane.x, plane.y + 16, plane.z, "255,209,102", 60, 34);
}

function crashSortie(reason) {
  game.score = game.scoreAtSortieStart;
  game.debrief = {
    crashed: true,
    headline: "THE MAIL IS SCATTERED",
    detail: reason,
    lines: [
      ["Rings threaded", `${game.ringsDone} / ${game.mission.rings}`],
      ["Sortie score", "forfeited"],
      ["Hull", "0%"],
    ],
    nextLabel: "ENTER — TRY THE SORTIE AGAIN",
  };
  game.state = "debrief";
  audio.scrape();
}

function confirm() {
  if (game.state === "title") startSortie(0);
  else if (game.state === "briefing") beginFlying();
  else if (game.state === "debrief") {
    if (game.debrief.crashed) startSortie(game.missionIndex);
    else if (game.missionIndex >= MISSIONS.length - 1) {
      game.score = 0;
      startSortie(0);
    } else startSortie(game.missionIndex + 1);
  } else if (game.state === "flying" && plane.onGround && plane.speed < 4
    && plane.hull > 0 && game.ringsDone < game.mission.rings) {
    // Towed back to the runway after a rough-field stop or a refuel.
    const fuel = plane.fuel, hull = plane.hull;
    resetForTakeoff(plane);
    plane.fuel = Math.max(fuel, 55);
    plane.hull = hull;
    say("Towed to runway 36 — off you go again");
  }
}

const input = createInput(canvas, {
  onFirstInput: () => audio.unlock(),
  onConfirm: confirm,
  onGear: () => {
    if (game.state !== "flying" || plane.onGround) return;
    plane.gearDown = !plane.gearDown;
    say(plane.gearDown ? "Gear down" : "Gear up — cleaner, faster", 1.6);
  },
  onFlaps: () => {
    if (game.state !== "flying") return;
    plane.flaps = plane.flaps ? 0 : 1;
    say(plane.flaps ? "Flaps set — slower, steeper approach" : "Flaps up", 1.6);
  },
  onPause: () => {
    if (game.state === "flying") { game.prevState = "flying"; game.state = "paused"; }
    else if (game.state === "paused") game.state = "flying";
  },
  onMute: () => say(audio.toggleMute() ? "Sound off" : "Sound on", 1.4),
  onCamera: () => say("Chase view — the courier's favourite", 1.6),
  onThrottleWheel: (delta) => {
    plane.throttle = clamp(plane.throttle + delta, 0, 1);
  },
});

// Ring threading: the aircraft crosses the ring's plane inside its radius.
let prevRingSide = null;
function checkRingPass() {
  const ring = game.nextRing;
  if (!ring) { prevRingSide = null; return; }
  const fx = Math.sin(ring.heading), fz = Math.cos(ring.heading);
  const side = (plane.x - ring.x) * fx + (plane.z - ring.z) * fz;
  if (prevRingSide !== null && prevRingSide < 0 && side >= 0) {
    const lateral = Math.hypot(
      (plane.x - ring.x) * Math.cos(ring.heading)
        - (plane.z - ring.z) * Math.sin(ring.heading),
      plane.y - ring.y,
    );
    if (lateral <= ring.radius) {
      ring.passed = true;
      ring.centreQuality = 1 - lateral / ring.radius;
      game.ringsDone++;
      const points = SCORE.ring
        + Math.round(SCORE.ringCentreBonus * ring.centreQuality);
      game.score += points;
      effects.burst(ring.x, ring.y, ring.z, "255,196,77", 54, 30);
      audio.ring(ring.centreQuality);
      say(ring.centreQuality > 0.8
        ? `Dead centre! +${points}` : `Ring clear +${points}`);
      prevRingSide = null;
      if (!game.nextRing) say("All rings clear — land at Kestrel Field (runway 36)", 4);
      return;
    }
    say("Missed the ring — circle back through the gold hoop", 2.2);
  }
  prevRingSide = side;
}

function checkPickupsAndHazards(dt) {
  for (const crate of game.crates) {
    if (crate.taken) continue;
    if (Math.hypot(crate.x - plane.x, crate.y - plane.y, crate.z - plane.z) < 42) {
      crate.taken = true;
      game.cratesTaken++;
      game.score += SCORE.crate;
      plane.fuel = clamp(plane.fuel + 14, 0, 100);
      effects.burst(crate.x, crate.y, crate.z, "125,255,176", 40, 24);
      audio.crate();
      say(`Supply crate snatched +${SCORE.crate} · fuel topped up`);
    }
  }
  for (const b of balloons) {
    const by = b.y + Math.sin(game.time * 0.4 + b.drift) * 14;
    if (Math.hypot(b.x - plane.x, by - plane.y, b.z - plane.z) < 46) {
      plane.hull = Math.max(0, plane.hull - 16);
      plane.bank += plane.x < b.x ? -0.5 : 0.5;
      say("Balloon bump! Watch the traffic", 2.2);
      audio.thud(true);
      b.x += plane.x < b.x ? 160 : -160;
      if (plane.hull <= 0) crashSortie("A balloon envelope and a mail plane should never meet.");
    }
  }
  for (const cell of game.storms) {
    const d = Math.hypot(cell.x - plane.x, cell.z - plane.z);
    if (d < cell.radius && plane.y < cell.top) {
      plane.buffet = Math.min(1, plane.buffet + dt * 1.6);
      plane.hull = Math.max(0, plane.hull - dt * 2.4);
      if (Math.random() < dt * 0.7) say("Storm cell — hail is chewing the paintwork!", 1.8);
      if (plane.hull <= 0) {
        crashSortie("The storm cell won. The mail is drying on a hillside.");
      }
    }
  }
  // Brindleford rooftops are not a runway.
  if (!plane.onGround && plane.y < 190) {
    for (const b of town) {
      if (Math.abs(plane.x - b.x) < b.w / 2 + 4
        && Math.abs(plane.z - b.z) < b.depth / 2 + 4
        && plane.y < b.h + b.height) {
        plane.hull = 0;
        crashSortie("Brindleford's clock tower sends its regards.");
        break;
      }
    }
  }
}

function handleGroundEvent(event) {
  if (!event) return;
  if (event === "crashed") {
    audio.thud(true);
    effects.dust(plane.x, plane.y, plane.z);
    crashSortie("That arrival was more geology than aviation. Gear down, wings level, sink under 900 fpm.");
  } else if (event === "scrape") {
    audio.scrape();
    effects.dust(plane.x, plane.y, plane.z);
    say("Rough-field stop — hull dented. Press Enter for a tow to the runway", 4);
  } else if (event === "landed" || event === "greaser") {
    audio.thud(false);
    effects.dust(plane.x, plane.y, plane.z);
    if (game.ringsDone >= game.mission.rings) {
      completeSortie(event);
    } else {
      serviceAtField(plane);
      say(event === "greaser"
        ? "Greaser! Refuelled and patched — take off when ready"
        : "Touchdown. Refuelled and patched — take off when ready", 3.6);
    }
  }
}

function stepGame(dt) {
  game.time += dt;
  if (game.state !== "flying") return;
  game.sortieTime += dt;
  const controls = input.poll();
  const wasAirborne = !plane.onGround;
  const event = stepFlight(plane, controls, dt, {
    wind: game.mission.wind, time: game.time,
  });
  if (wasAirborne) handleGroundEvent(event);
  if (game.state === "flying") {
    checkRingPass();
    checkPickupsAndHazards(dt);
  }
  effects.exhaust(plane);
  if (plane.stalled && Math.random() < dt * 2.2) audio.stallHorn(true);
  audio.update(plane, true);
}

function drawBanner() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px system-ui";
  ctx.fillText("AURORA SKY COURIER", view.width / 2, view.height * 0.19);
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 16px system-ui";
  ctx.fillText(game.mission.title.toUpperCase(), view.width / 2, view.height * 0.19 + 30);
  ctx.restore();
}

function render() {
  const palette = paletteForTimeOfDay(game.mission.timeOfDay);
  const cam = chaseCamera(plane, view);
  drawSky(ctx, cam, palette, game.mission.timeOfDay, game.time);
  drawTerrain(ctx, cam, plane, palette);
  drawRunway(ctx, cam, game.time);
  drawScatter(ctx, cam, plane, game.time);
  drawTown(ctx, cam, town, game.mission.timeOfDay > 0.68);
  drawTurbines(ctx, cam, turbines, game.time);
  drawStormCells(ctx, cam, game.storms, game.time);
  drawBalloons(ctx, cam, balloons, game.time);
  drawCrates(ctx, cam, game.crates, game.time);
  drawRings(ctx, cam, game.rings, game.ringsDone, game.time);
  drawClouds(ctx, cam, cloudList, palette, game.time);
  effects.draw(ctx, cam);
  drawAircraftShadow(ctx, cam, plane);
  drawAircraft(ctx, view, plane, input, game.time);

  if (game.state === "title") {
    drawTitleScreen(ctx, view, game, game.time);
  } else {
    drawHud(ctx, view, plane, game, cam);
    if (game.state === "briefing") drawBriefing(ctx, view, game);
    if (game.state === "debrief") drawDebrief(ctx, view, game);
    if (game.state === "paused") drawPause(ctx, view);
    if (game.state === "flying" && game.time < game.bannerUntil) drawBanner();
    if (game.state === "flying") drawControlsFooter(ctx, view);
  }
}

// Showcase scenes for screenshots: pose the aircraft, place the live ring
// dead ahead, and hold the moment while the world keeps breathing.
function applyShotScene(name) {
  const scene = SHOT_SCENES[name];
  game.shotMode = true;
  startSortie(scene.mission);
  Object.assign(plane, scene.plane);
  plane.onGround = false;
  plane.fuel = 78; plane.hull = 92;
  game.state = scene.state;
  game.score = scene.score;
  game.ringsDone = scene.ringsDone;
  game.cratesTaken = scene.cratesTaken ?? 0;
  game.sortieTime = scene.sortieTime;
  game.rings.forEach((ring, i) => {
    ring.passed = i < scene.ringsDone;
    if (ring.passed) { // already threaded: leave them astern
      ring.x = plane.x - Math.sin(plane.heading) * (500 + i * 300);
      ring.z = plane.z - Math.cos(plane.heading) * (500 + i * 300);
      ring.y = plane.y + 30;
    }
  });
  if (scene.ringAhead && game.nextRing) {
    const ring = game.nextRing;
    ring.x = plane.x + Math.sin(plane.heading) * scene.ringAhead.distance;
    ring.z = plane.z + Math.cos(plane.heading) * scene.ringAhead.distance;
    ring.y = plane.y + scene.ringAhead.rise;
    ring.heading = plane.heading;
    // Following rings trail onward so the course reads into the distance.
    for (let i = game.ringsDone + 1; i < game.rings.length; i++) {
      const prev = game.rings[i - 1];
      game.rings[i].x = prev.x + Math.sin(plane.heading + (i % 2 ? 0.35 : -0.3)) * 640;
      game.rings[i].z = prev.z + Math.cos(plane.heading + (i % 2 ? 0.35 : -0.3)) * 640;
      game.rings[i].y = prev.y + (i % 2 ? 55 : -40);
      game.rings[i].heading = plane.heading;
    }
  }
  if (scene.banner) game.bannerUntil = Number.POSITIVE_INFINITY;
  if (name === "landing") say("ALL RINGS CLEAR — LAND AT KESTREL FIELD", 9999);
  if (scene.state === "debrief") {
    game.debrief = {
      crashed: false,
      headline: "GREASER! MAIL DELIVERED",
      detail: "Sortie 1 complete. The kettle is on at Kestrel Field.",
      lines: [
        ["Rings threaded", "6 / 6"],
        ["Landing", "+1,300"],
        ["Time bonus", "+54"],
        ["Fuel remaining", "+312"],
      ],
      nextLabel: "ENTER — SORTIE 2 · VALLEY RUN",
    };
  }
  // Keep the posed aircraft's ground clearance honest for the shadow.
  plane.y = Math.max(plane.y, terrainHeight(plane.x, plane.z) + 60);
}

const shot = shotNameFromUrl();
if (shot) applyShotScene(shot);
else {
  // Title backdrop: already airborne over the valley at dawn.
  startSortie(0);
  Object.assign(plane, {
    x: -70, y: 305, z: 180, heading: 0.14, pitch: 0.05, bank: -0.20,
    speed: 64, throttle: 0.74, gearDown: false, onGround: false,
  });
  const ring = game.rings[0];
  ring.x = plane.x + Math.sin(plane.heading) * 560;
  ring.z = plane.z + Math.cos(plane.heading) * 560;
  ring.y = plane.y + 34;
  ring.heading = plane.heading;
  game.state = "title";
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (game.shotMode) {
    game.time += dt;
    plane.propAngle += dt * 30;
    effects.step(dt);
  } else if (game.state !== "paused") {
    stepGame(dt);
    effects.step(dt);
    if (game.state === "title") {
      // Gentle title drift so the valley feels alive behind the card.
      plane.x += Math.sin(plane.heading) * plane.speed * dt * 0.35;
      plane.z += Math.cos(plane.heading) * plane.speed * dt * 0.35;
      plane.propAngle += dt * 30;
      plane.bank = -0.20 + Math.sin(game.time * 0.5) * 0.05;
    }
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
