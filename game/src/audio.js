// Synthesised sound for Kestrel Drift. No audio files are loaded.
// The context starts on the first user gesture; M toggles mute.

export function createAudio() {
  return { ctx: null, master: null, engineOsc: null, engineGain: null, muted: false, started: false };
}

export function ensureAudio(audio) {
  if (audio.started) return audio.ctx;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio.ctx = new Ctor();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.5;
    audio.master.connect(audio.ctx.destination);
    audio.engineOsc = audio.ctx.createOscillator();
    audio.engineOsc.type = 'sawtooth';
    audio.engineOsc.frequency.value = 55;
    audio.engineGain = audio.ctx.createGain();
    audio.engineGain.gain.value = 0;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    audio.engineOsc.connect(filter);
    filter.connect(audio.engineGain);
    audio.engineGain.connect(audio.master);
    audio.engineOsc.start();
    audio.started = true;
  } catch (error) {
    audio.started = false;
  }
  return audio.ctx;
}

export function engineHum(audio, thrusting, boosting) {
  if (!audio.ctx || !audio.engineGain) return;
  const target = thrusting ? (boosting ? 0.16 : 0.09) : 0.015;
  audio.engineGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
  audio.engineOsc.frequency.setTargetAtTime(boosting ? 92 : 62, audio.ctx.currentTime, 0.08);
}

export function tone(audio, frequency, duration, type, volume, delay) {
  if (!audio.ctx || !audio.master) return;
  const start = audio.ctx.currentTime + (delay || 0);
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume || 0.18, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

export function scanPing(audio, progress) {
  tone(audio, 520 + progress * 620, 0.12, 'sine', 0.14, 0);
}

export function discoveryChime(audio) {
  tone(audio, 660, 0.22, 'sine', 0.2, 0);
  tone(audio, 880, 0.26, 'sine', 0.2, 0.1);
  tone(audio, 1320, 0.34, 'sine', 0.18, 0.2);
}

export function dockClunk(audio) {
  tone(audio, 140, 0.25, 'triangle', 0.28, 0);
  tone(audio, 90, 0.3, 'sine', 0.22, 0.05);
}

export function lowFuelHorn(audio) {
  tone(audio, 220, 0.2, 'square', 0.1, 0);
  tone(audio, 220, 0.2, 'square', 0.1, 0.25);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}
