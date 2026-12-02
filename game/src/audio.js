// audio.js — tiny WebAudio synth for Verdant Acres. No audio files: every
// sound is a few oscillators, so the game stays a handful of static files
// and plays with no network request. Silent until the first click.

let ctx = null;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function ensureAudio() {
  ac();
}

function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // A browser that refuses audio must never break the game.
  }
}

export function playPlant(muted) {
  if (muted) return;
  tone(520, 0.12, 'sine', 0.12);
  tone(780, 0.14, 'sine', 0.10, 0.07);
}

export function playWater(muted) {
  if (muted) return;
  tone(300, 0.22, 'sine', 0.10, 0, 140);
  tone(420, 0.18, 'sine', 0.07, 0.08, 200);
}

export function playHarvest(muted) {
  if (muted) return;
  tone(660, 0.12, 'triangle', 0.12);
  tone(880, 0.14, 'triangle', 0.12, 0.08);
  tone(1320, 0.2, 'triangle', 0.10, 0.16);
}

export function playCoin(muted) {
  if (muted) return;
  tone(990, 0.1, 'square', 0.05);
  tone(1320, 0.16, 'square', 0.05, 0.07);
}

export function playDay(muted) {
  if (muted) return;
  tone(392, 0.18, 'sine', 0.09);
  tone(523, 0.22, 'sine', 0.09, 0.12);
}
