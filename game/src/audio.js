// Emberdeck Descent — tiny synthesised sounds. No audio files: a few
// WebAudio oscillators shaped into card snaps, hits, coins and chimes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone({ freq = 440, end = null, type = 'sine', dur = 0.12, gain = 0.08, delay = 0 }) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst({ dur = 0.08, gain = 0.05, delay = 0, low = 900 }) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const frames = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noiseBurst({ dur: 0.06, gain: 0.04, low: 2600 }); tone({ freq: 660, end: 880, dur: 0.06, gain: 0.03 }); },
  hit() { noiseBurst({ dur: 0.1, gain: 0.09, low: 700 }); tone({ freq: 160, end: 70, type: 'triangle', dur: 0.12, gain: 0.09 }); },
  bigHit() { noiseBurst({ dur: 0.18, gain: 0.12, low: 500 }); tone({ freq: 110, end: 45, type: 'sawtooth', dur: 0.2, gain: 0.07 }); },
  block() { tone({ freq: 320, end: 240, type: 'square', dur: 0.08, gain: 0.035 }); },
  hurt() { tone({ freq: 220, end: 110, type: 'sawtooth', dur: 0.16, gain: 0.06 }); },
  coin() { tone({ freq: 1180, dur: 0.07, gain: 0.05 }); tone({ freq: 1560, dur: 0.12, gain: 0.05, delay: 0.06 }); },
  heal() { tone({ freq: 520, end: 780, dur: 0.18, gain: 0.05 }); },
  power() { tone({ freq: 392, dur: 0.14, gain: 0.05 }); tone({ freq: 587, dur: 0.2, gain: 0.05, delay: 0.09 }); },
  turn() { tone({ freq: 440, end: 554, dur: 0.09, gain: 0.04 }); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.24, gain: 0.06, delay: i * 0.13 })); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone({ freq: f, dur: 0.3, gain: 0.06, delay: i * 0.16 })); },
  click() { tone({ freq: 740, dur: 0.04, gain: 0.03 }); },
};
