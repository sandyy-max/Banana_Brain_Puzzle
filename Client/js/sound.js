// Web Audio beeps. Browsers block sound until a click/key; we unlock on that gesture.
const KEY = 'banana-muted';
let ctx = null;
let unlocked = false;

export function isMuted() {
  return localStorage.getItem(KEY) === '1';
}

export function setMuted(value) {
  localStorage.setItem(KEY, value ? '1' : '0');
}

async function ensureCtx() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  if (!ctx) ctx = new Audio();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  unlocked = ctx.state === 'running';
  return ctx;
}

export async function unlock() {
  try {
    await ensureCtx();
  } catch {
    /* autoplay policy */
  }
}

function beep(freq, durationMs, type = 'sine') {
  if (isMuted()) return;
  ensureCtx().then((audio) => {
    if (!audio) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + durationMs / 1000 + 0.02);
  });
}

export const sound = {
  click: () => beep(620, 80, 'triangle'),
  correct: () => beep(880, 180, 'sine'),
  wrong: () => beep(196, 220, 'square'),
  timeout: () => beep(160, 260, 'sawtooth'),
  complete: () => {
    beep(523, 120, 'sine');
    setTimeout(() => beep(659, 160, 'sine'), 110);
  },
  unlock,
};

if (typeof window !== 'undefined') {
  const wake = () => {
    unlock();
  };
  window.addEventListener('pointerdown', wake);
  window.addEventListener('keydown', wake);
}
