// Flight model: throttle, bank-to-turn, stall, wind, fuel, damage and landings.
// Deliberately forgiving arcade physics, but throttle and turn discipline pay:
// climb bleeds speed, steep bank sinks, and a greaser landing earns its bonus.
import { AIRCRAFT, AIRFIELD, clamp, lerp } from "./config.js";
import { onRunway, terrainHeight } from "./terrain.js";

export function newAircraft() {
  return {
    x: 0, y: AIRFIELD.elevation + 2, z: -330,
    heading: 0, pitch: 0, bank: 0,
    speed: 0, throttle: 0, verticalSpeed: 0,
    fuel: AIRCRAFT.fuelCapacity, hull: AIRCRAFT.hullCapacity,
    gearDown: true, flaps: 0, onGround: true, stalled: false,
    buffet: 0, propAngle: 0,
  };
}

export function resetForTakeoff(plane) {
  Object.assign(plane, newAircraft());
}

export function stepFlight(plane, controls, dt, weather) {
  const targetBank = controls.bank * AIRCRAFT.maxBank;
  const targetPitch = controls.pitch * AIRCRAFT.maxPitch;
  plane.bank = lerp(plane.bank, targetBank, 1 - Math.exp(-dt * 3.2));
  plane.pitch = lerp(plane.pitch, targetPitch, 1 - Math.exp(-dt * 2.4));
  plane.throttle = clamp(plane.throttle + controls.throttleDelta * dt, 0, 1);

  // Engine thrust against drag, gravity along the flight path, flap drag.
  const thrust = plane.throttle * 26;
  const drag = 0.0038 * plane.speed * plane.speed + plane.flaps * 2.2
    + (plane.gearDown ? 0.9 : 0);
  const gravityAlongPath = -Math.sin(plane.pitch) * 11;
  plane.speed = clamp(
    plane.speed + (thrust - drag + gravityAlongPath) * dt,
    0, AIRCRAFT.maxSpeed + 18,
  );

  const liftSpeed = plane.flaps ? 24 : 31;
  plane.stalled = !plane.onGround && plane.speed < liftSpeed + 6
    && plane.pitch > 0.12;
  plane.buffet = plane.stalled ? Math.min(1, plane.buffet + dt * 3)
    : Math.max(0, plane.buffet - dt * 2);

  if (plane.onGround) {
    plane.pitch = Math.max(0, plane.pitch);
    plane.bank = lerp(plane.bank, 0, dt * 6);
    if (plane.speed > liftSpeed + 4 && controls.pitch > 0.25) {
      plane.onGround = false; // rotate
    }
  } else {
    // Bank turns the nose; steep bank without pitch lets the nose drop.
    const turn = Math.sin(plane.bank) * AIRCRAFT.turnRate
      * clamp(plane.speed / AIRCRAFT.cruiseSpeed, 0.45, 1.25);
    plane.heading += turn * dt;
    if (plane.stalled) plane.pitch = lerp(plane.pitch, -0.34, dt * 1.6);
  }

  const climb = plane.onGround ? 0
    : Math.sin(plane.pitch) * plane.speed
      - Math.max(0, Math.abs(plane.bank) - 0.55) * 9
      - (plane.stalled ? 13 : 0);
  plane.verticalSpeed = lerp(plane.verticalSpeed, climb, 1 - Math.exp(-dt * 2.2));

  // Wind and gusts push the airframe sideways; storm cells shake it.
  const gust = Math.sin(weather.time * 0.7 + plane.z * 0.002) * weather.wind * 0.35;
  const windX = weather.wind + gust;
  plane.x += (Math.sin(plane.heading) * plane.speed + windX * 0.55) * dt;
  plane.z += Math.cos(plane.heading) * plane.speed * dt;
  plane.y += plane.verticalSpeed * dt;
  plane.propAngle += dt * (6 + plane.throttle * 46);

  // Fuel burns with throttle; an empty tank is a glider with opinions.
  if (!plane.onGround || plane.throttle > 0.05) {
    plane.fuel = Math.max(0, plane.fuel - dt * (0.22 + plane.throttle * 0.85));
  }
  if (plane.fuel <= 0) plane.throttle = Math.max(0, plane.throttle - dt * 0.5);

  return touchGround(plane, dt);
}

// Returns an event string when the aircraft meets the earth: "landed",
// "greaser", "scrape", "crashed" or null while still flying.
export function touchGround(plane, dt) {
  const ground = terrainHeight(plane.x, plane.z);
  const floorY = (onRunway(plane.x, plane.z) ? AIRFIELD.elevation : ground) + 2;
  if (plane.y > floorY) return null;
  if (plane.onGround) { plane.y = floorY; return null; }

  const sink = -plane.verticalSpeed;
  const aligned = Math.abs(Math.sin(plane.heading)) < 0.35;
  const gentle = sink < 4.5 && Math.abs(plane.bank) < 0.22 && plane.pitch > -0.08;
  plane.y = floorY;

  if (onRunway(plane.x, plane.z) && aligned && gentle && plane.gearDown) {
    plane.onGround = true;
    plane.verticalSpeed = 0;
    return sink < 1.8 ? "greaser" : "landed";
  }
  if (sink < 7 && plane.speed < 46 && Math.abs(plane.bank) < 0.4) {
    // Rough-field scrape: survivable, expensive, and it stops the sortie clock
    // only if the hull gives out.
    plane.hull = Math.max(0, plane.hull - 22);
    plane.onGround = true;
    plane.speed *= 0.4;
    plane.verticalSpeed = 0;
    return plane.hull <= 0 ? "crashed" : "scrape";
  }
  plane.hull = 0;
  plane.onGround = true;
  return "crashed";
}

export function serviceAtField(plane) {
  plane.fuel = AIRCRAFT.fuelCapacity;
  plane.hull = Math.min(AIRCRAFT.hullCapacity, plane.hull + 55);
}
