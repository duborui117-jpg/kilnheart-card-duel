// Soft ceramic WebAudio: porcelain clinks, a low kiln rumble, no harsh beeps.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

// A struck porcelain note: two inharmonic partials with a fast, soft decay.
function clink(freq, gain, when, decay) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t = ac.currentTime + when;
  for (const [mult, amp] of [[1, 1], [2.76, 0.35], [5.4, 0.12]]) {
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = 'sine'; osc.frequency.value = freq * mult;
    g.gain.setValueAtTime(gain * amp, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g).connect(ac.destination);
    osc.start(t); osc.stop(t + decay + 0.05);
  }
}

export function playSelect() { clink(1560, 0.05, 0, 0.35); }
export function playPlace() { clink(1040, 0.08, 0, 0.5); clink(1568, 0.04, 0.03, 0.4); }
export function playUndo() { clink(780, 0.05, 0, 0.3); }
export function playFire() {
  clink(520, 0.1, 0, 0.9); clink(784, 0.08, 0.12, 0.9); clink(1046, 0.07, 0.24, 1.1);
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
  osc.type = 'sawtooth'; osc.frequency.setValueAtTime(58, t);
  osc.frequency.linearRampToValueAtTime(44, t + 1.1);
  f.type = 'lowpass'; f.frequency.value = 220;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.07, t + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  osc.connect(f).connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + 1.25);
}
export function playCrack() { clink(2210, 0.06, 0, 0.22); clink(1760, 0.05, 0.07, 0.3); }
export function playWin() { [784, 988, 1175, 1568].forEach((f, i) => clink(f, 0.08, i * 0.14, 1.0)); }
export function playLoss() { [660, 554, 440, 330].forEach((f, i) => clink(f, 0.07, i * 0.18, 1.1)); }
