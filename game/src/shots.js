// Deterministic showcase scenes (?shot=cover|rings|storm|landing) so the
// screenshots in screenshots/ are real renders of exactly these moments:
// hero chase view, a banked ring over Brindleford, the dusk storm lane,
// and the debrief over a runway approach.
export const SHOT_SCENES = {
  cover: {
    mission: 0, state: "flying", banner: true,
    plane: { x: -70, y: 305, z: 180, heading: 0.14, pitch: 0.05, bank: -0.20,
      speed: 64, throttle: 0.74, gearDown: false, flaps: 0 },
    ringAhead: { distance: 410, rise: 40 },
    score: 1850, ringsDone: 2, sortieTime: 47,
  },
  rings: {
    mission: 1, state: "flying", banner: false,
    plane: { x: 210, y: 330, z: 560, heading: 0.42, pitch: 0.02, bank: 0.62,
      speed: 71, throttle: 0.82, gearDown: false, flaps: 0 },
    ringAhead: { distance: 370, rise: 16 },
    score: 4200, ringsDone: 4, cratesTaken: 2, sortieTime: 96,
  },
  storm: {
    mission: 2, state: "flying", banner: false,
    plane: { x: -190, y: 360, z: 980, heading: 0.10, pitch: 0.03, bank: 0.30,
      speed: 68, throttle: 0.88, gearDown: false, flaps: 0 },
    ringAhead: { distance: 500, rise: 52 },
    score: 9100, ringsDone: 5, cratesTaken: 1, sortieTime: 132,
  },
  landing: {
    mission: 0, state: "flying", banner: false,
    plane: { x: -165, y: 112, z: -790, heading: 0.20, pitch: -0.06, bank: 0.10,
      speed: 39, throttle: 0.34, gearDown: true, flaps: 1 },
    ringAhead: null,
    score: 4850, ringsDone: 6, sortieTime: 141,
  },
};

export function shotNameFromUrl() {
  const params = new URLSearchParams(location.search);
  const name = params.get("shot");
  return name && SHOT_SCENES[name] ? name : null;
}
