// Web Audio API synthesizer for authentic ringside boxing bells and clappers.
// Keeps a mute-window callback so the acoustic punch detector ignores speaker output.

let sharedAudioCtx = null;

function getAudioContext() {
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function strikeBell(ctx, startTime, duration = 1.25, volume = 0.35) {
  // Metallic inharmonic partials characteristic of a brass ringside bell
  const partials = [
    { freq: 860, gain: 0.42, decay: duration },
    { freq: 1315, gain: 0.28, decay: duration * 0.85 },
    { freq: 1790, gain: 0.2, decay: duration * 0.65 },
    { freq: 2440, gain: 0.12, decay: duration * 0.45 },
    { freq: 3180, gain: 0.08, decay: duration * 0.3 },
  ];

  const master = ctx.createGain();
  master.gain.setValueAtTime(volume, startTime);
  master.connect(ctx.destination);

  partials.forEach(({ freq, gain, decay }) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.001, startTime);
    env.gain.exponentialRampToValueAtTime(gain, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + decay);

    osc.connect(env);
    env.connect(master);

    osc.start(startTime);
    osc.stop(startTime + decay + 0.05);
  });
}

function strikeClapper(ctx, startTime, volume = 0.32) {
  // Short, sharp wooden clapper sound (10-second warning)
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1150, startTime);
  osc.frequency.exponentialRampToValueAtTime(420, startTime + 0.045);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, startTime);
  filter.Q.setValueAtTime(2.5, startTime);

  env.gain.setValueAtTime(volume, startTime);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);

  osc.connect(filter);
  filter.connect(env);
  env.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + 0.08);
}

export function playRoundStartBell(soundEnabled = true, notifyMuteWindow) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    notifyMuteWindow?.(900);
    strikeBell(ctx, now, 1.35, 0.38);
    strikeBell(ctx, now + 0.16, 1.25, 0.32);
  } catch {
    // Ignore audio context errors when browser blocks autoplay
  }
}

export function playRoundEndBell(soundEnabled = true, notifyMuteWindow) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    notifyMuteWindow?.(1200);
    strikeBell(ctx, now, 1.2, 0.36);
    strikeBell(ctx, now + 0.18, 1.2, 0.34);
    strikeBell(ctx, now + 0.36, 1.4, 0.38);
  } catch {
    // Ignore audio context errors
  }
}

export function playWarningClapper(soundEnabled = true, notifyMuteWindow) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    notifyMuteWindow?.(650);
    strikeClapper(ctx, now, 0.35);
    strikeClapper(ctx, now + 0.12, 0.35);
    strikeClapper(ctx, now + 0.24, 0.38);
  } catch {
    // Ignore audio context errors
  }
}

export function playCountdownTick(soundEnabled = true, notifyMuteWindow) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    notifyMuteWindow?.(200);

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    env.gain.setValueAtTime(0.14, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  } catch {
    // Ignore audio context errors
  }
}

export function playSessionCompleteBell(soundEnabled = true, notifyMuteWindow) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    notifyMuteWindow?.(1500);
    strikeBell(ctx, now, 1.4, 0.4);
    strikeBell(ctx, now + 0.2, 1.4, 0.36);
    strikeBell(ctx, now + 0.4, 1.8, 0.42);
  } catch {
    // Ignore audio context errors
  }
}
