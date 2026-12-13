// audio.js — every sound is synthesised with WebAudio, no audio files.
// Gentle water noise, a cast whoosh, the bite "plip", reel clicks that
// quicken with tension, and a small jingle when a fish lands.

let ctx = null;
let master = null;
let waterGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWaterLoop();
  return ctx;
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startWaterLoop() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  waterGain = ctx.createGain();
  waterGain.gain.value = 0.035;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain); lfoGain.connect(waterGain.gain);
  src.connect(filter); filter.connect(waterGain); waterGain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime;
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function splashNoise(dur, vol, freq) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  const t = ctx.currentTime;
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t);
}

export const sfx = {
  castWhoosh() { splashNoise(0.35, 0.12, 1400); },
  plop() { tone(320, 0.18, 'sine', 0.16, 90); splashNoise(0.22, 0.1, 800); },
  nibble() { tone(720, 0.07, 'sine', 0.06, 520); },
  bite() { tone(980, 0.12, 'triangle', 0.18, 620); tone(1240, 0.16, 'sine', 0.12, 880); },
  reelClick(tension) { tone(1800 + tension * 900, 0.03, 'square', 0.025); },
  snap() { splashNoise(0.12, 0.22, 2600); tone(1400, 0.25, 'sawtooth', 0.06, 200); },
  escape() { splashNoise(0.4, 0.14, 600); tone(420, 0.3, 'sine', 0.08, 180); },
  caught(rare) {
    const notes = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((n, i) => setTimeout(() => tone(n, 0.28, 'triangle', 0.14), i * 95));
    splashNoise(0.3, 0.1, 900);
  },
  coin() { tone(1320, 0.09, 'square', 0.05); setTimeout(() => tone(1760, 0.16, 'square', 0.05), 70); },
  buy() { tone(660, 0.12, 'triangle', 0.12); setTimeout(() => tone(990, 0.18, 'triangle', 0.12), 90); },
  denied() { tone(196, 0.2, 'square', 0.06, 147); },
  gull() { tone(1150, 0.35, 'sine', 0.035, 760); },
};
