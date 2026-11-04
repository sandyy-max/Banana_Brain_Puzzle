// Short tones via Web Audio. Nothing plays until the player clicks once.
const KEY = 'banana-muted';
let ctx = null;

function muted() {
  return localStorage.getItem(KEY) === '1';
}

export function isMuted() {
  return muted();
}

export function setMuted(value) {
  localStorage.setItem(KEY, value ? '1' : '0');
}

function ensureCtx() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function beep(freq, ms, type = 'sine') {
  if (muted()) return;
  try {
    const audio = ensureCtx();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.05;
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    setTimeout(() => osc.stop(), ms);
  } catch {
    /* ignore autoplay blocks */
  }
}

export const sound = {
  click: () => beep(520, 60, 'triangle'),
  correct: () => beep(880, 140),
  wrong: () => beep(220, 180, 'square'),
  timeout: () => beep(180, 220, 'sawtooth'),
  complete: () => {
    beep(523, 100);
    setTimeout(() => beep(659, 120), 90);
  },
  unlock: () => {
    try {
      ensureCtx();
    } catch {
      /* ignore */
    }
  },
};
