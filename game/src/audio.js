// Senja Liga — synthesized sound: no audio files, everything is WebAudio.
// Whistle, kick thump, crowd roar and the goal cheer are built from
// oscillators and filtered noise, so the game ships zero audio assets.

let ctx = null;
let muted = false;
let crowdGain = null;
let crowdSrc = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.05;
  return muted;
}

// Created on the first user gesture; headless runs never call it.
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    startCrowdBed();
    return true;
  } catch {
    return false;
  }
}

function startCrowdBed() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  crowdSrc = ctx.createBufferSource();
  crowdSrc.buffer = buf;
  crowdSrc.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.6;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = muted ? 0 : 0.05;
  crowdSrc.connect(filter).connect(crowdGain).connect(ctx.destination);
  crowdSrc.start();
}

// crowdLevel 0..1 drives the bed volume: a goal makes the stands roar.
export function setCrowd(level) {
  if (crowdGain && !muted) crowdGain.gain.value = 0.04 + level * 0.16;
}

function blip(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio is decoration; never break the game for it.
  }
}

export function playKick(power) {
  blip(150 + power * 60, 0.09, 'triangle', 0.25, 60);
}

export function playPass() {
  blip(320, 0.06, 'sine', 0.14, 210);
}

export function playWhistle(long) {
  if (!ctx || muted) return;
  blip(2350, long ? 0.7 : 0.22, 'square', 0.08);
  setTimeout(() => blip(2350, long ? 0.7 : 0.18, 'square', 0.08), long ? 0 : 240);
}

export function playGoalCheer() {
  if (!ctx || muted) return;
  setCrowd(1);
  blip(523, 0.5, 'sine', 0.16, 784);
  setTimeout(() => blip(659, 0.5, 'sine', 0.16, 988), 120);
  setTimeout(() => blip(784, 0.7, 'sine', 0.16, 1046), 240);
}

export function playSave() {
  blip(180, 0.15, 'sawtooth', 0.12, 90);
}

export function playClick() {
  blip(660, 0.05, 'sine', 0.1);
}
