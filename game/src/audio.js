// Generated sound only: engine thrum, wind rush, ring chimes, landing thud
// and a little courier fanfare. No audio files, everything synthesised.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null;
  let windGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    // Looping filtered noise for the slipstream.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer; noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass"; windFilter.frequency.value = 900;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function tone(freq, at, dur, type = "sine", gain = 0.16) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    const t0 = ctx.currentTime + at;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    update(plane, flying) {
      if (!ctx) return;
      const t = ctx.currentTime;
      const engineLevel = muted || !flying ? 0 : 0.015 + plane.throttle * 0.05;
      engineGain.gain.setTargetAtTime(engineLevel, t, 0.12);
      engineOsc.frequency.setTargetAtTime(52 + plane.throttle * 88, t, 0.12);
      const windLevel = muted || !flying ? 0
        : Math.max(0, (plane.speed - 30) / 70) * 0.075;
      windGain.gain.setTargetAtTime(windLevel, t, 0.2);
    },
    ring(centreQuality) {
      const base = centreQuality > 0.8 ? 880 : 660;
      tone(base, 0, 0.28, "sine", 0.18);
      tone(base * 1.335, 0.07, 0.34, "sine", 0.16);
      if (centreQuality > 0.8) tone(base * 2, 0.14, 0.4, "sine", 0.14);
    },
    crate() { tone(523, 0, 0.2, "triangle", 0.18); tone(784, 0.09, 0.3, "triangle", 0.18); },
    thud(hard) { tone(hard ? 62 : 84, 0, 0.32, "sine", hard ? 0.34 : 0.2); },
    scrape() { tone(140, 0, 0.4, "sawtooth", 0.10); tone(96, 0.05, 0.45, "sawtooth", 0.10); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.5, "triangle", 0.17));
    },
    stallHorn(on) { if (on) tone(392, 0, 0.16, "square", 0.05); },
  };
}
