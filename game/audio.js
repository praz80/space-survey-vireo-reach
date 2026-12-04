// audio.js — one job: every sound the game makes, built from WebAudio
// oscillators only. No audio files, no network. Mute toggles everything.

export function createAudio() {
  return { ctx: null, muted: false, thrustNodes: null };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
  } catch {
    return null;
  }
  return audio.ctx;
}

function blip(audio, freq, dur, type, gainValue, slideTo) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx || ctx.state === 'suspended') return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio is decoration; a failure never breaks the game.
  }
}

// The scan ping: a short rising tone while the ring fills.
export function playScanPing(audio) {
  blip(audio, 660, 0.12, 'sine', 0.05, 990);
}

// The discovery chord: three notes that land when a scan completes.
export function playDiscovery(audio) {
  blip(audio, 523, 0.35, 'sine', 0.09);
  setTimeout(() => blip(audio, 659, 0.35, 'sine', 0.09), 90);
  setTimeout(() => blip(audio, 784, 0.5, 'sine', 0.1), 180);
}

// The mission-complete fanfare.
export function playComplete(audio) {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => blip(audio, f, 0.5, 'triangle', 0.1), i * 130);
  });
}

// Low-fuel / danger alarm.
export function playAlarm(audio) {
  blip(audio, 220, 0.25, 'square', 0.05, 180);
}

// Thrust hum: a quiet sawtooth that follows the engine, started and
// stopped by the caller.
export function setThrustHum(audio, on) {
  if (audio.muted) on = false;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  try {
    if (on && !audio.thrustNodes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      gain.gain.value = 0.035;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      audio.thrustNodes = { osc, gain };
    } else if (!on && audio.thrustNodes) {
      audio.thrustNodes.osc.stop();
      audio.thrustNodes = null;
    }
  } catch {
    audio.thrustNodes = null;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.muted) setThrustHum(audio, false);
  return audio.muted;
}
