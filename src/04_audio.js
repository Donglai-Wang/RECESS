// ============================================================
//  RECESS — audio.js : WebAudio sample playback with cheap 3D
// ============================================================
const Sfx = {
  ctx: null, master: null, buffers: {}, ready: false,
  lx: 0, ly: 0, lz: 0, lyaw: 0, lastPlay: {},
};

function initAudio() {
  try { Sfx.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const ctx = Sfx.ctx;
  Sfx.master = ctx.createGain();
  Sfx.master.gain.value = SETTINGS.volume;
  // gentle limiter so stacked gunshots don't clip
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.15;
  Sfx.master.connect(comp); comp.connect(ctx.destination);
  const data = (typeof SFX_DATA !== 'undefined') ? SFX_DATA : {};
  const jobs = Object.keys(data).map(name => {
    const bin = atob(data[name]); const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return ctx.decodeAudioData(buf.buffer).then(b => { Sfx.buffers[name] = b; }).catch(() => { });
  });
  return Promise.all(jobs).then(() => { Sfx.ready = true; synthMissing(); try { buildDesignedSfx(); } catch (e) { console.warn(e); } });
}
function resumeAudio() { if (Sfx.ctx && Sfx.ctx.state !== 'running') Sfx.ctx.resume(); }
function setVolume(v) { if (Sfx.master) Sfx.master.gain.value = v; }

// Fallbacks for anything not shipped as a sample (keeps the game working without assets)
function synthMissing() {
  const ctx = Sfx.ctx, sr = ctx.sampleRate;
  const mk = (dur, fn) => { const b = ctx.createBuffer(1, Math.floor(sr * dur), sr); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i / sr, i); return b; };
  const noise = () => Math.random() * 2 - 1;
  const defs = {
    shot_pistol: () => mk(0.25, t => noise() * Math.exp(-t * 28) * 0.9 + Math.sin(t * 900) * Math.exp(-t * 40) * 0.4),
    shot_smg: () => mk(0.18, t => noise() * Math.exp(-t * 35) * 0.85),
    shot_ar: () => mk(0.3, t => noise() * Math.exp(-t * 20) * 0.9 + Math.sin(t * 500) * Math.exp(-t * 30) * 0.5),
    shot_shotgun: () => mk(0.5, t => noise() * Math.exp(-t * 10) * 1.0 + Math.sin(t * 200) * Math.exp(-t * 12) * 0.6),
    shot_sniper: () => mk(0.9, t => noise() * Math.exp(-t * 7) * 1.0 + Math.sin(t * 140) * Math.exp(-t * 6) * 0.7),
    hitmarker: () => mk(0.05, t => Math.sin(t * 2 * Math.PI * 2600) * Math.exp(-t * 90) * 0.6),
    kill_confirm: () => mk(0.25, t => (Math.sin(t * 2 * Math.PI * 1320) * 0.5 + Math.sin(t * 2 * Math.PI * 1980) * 0.3) * Math.exp(-t * 14)),
    headshot: () => mk(0.18, t => (noise() * 0.5 + Math.sin(t * 2 * Math.PI * 1800) * 0.5) * Math.exp(-t * 30)),
    footstep1: () => mk(0.08, t => noise() * Math.exp(-t * 70) * 0.5),
    flesh_hit1: () => mk(0.12, t => noise() * Math.exp(-t * 40) * 0.6 * Math.sin(t * 300)),
    gore_splat: () => mk(0.4, t => noise() * Math.exp(-t * 9) * 0.7 * (0.5 + 0.5 * Math.sin(t * 90))),
    impact_concrete1: () => mk(0.08, t => noise() * Math.exp(-t * 60) * 0.5),
    knife_swing: () => mk(0.2, t => noise() * Math.sin(t / 0.2 * Math.PI) * 0.35),
    bell: () => mk(2.0, t => { const env = Math.min(1, t * 60) * (t < 1.5 ? 1 : Math.max(0, 1 - (t - 1.5) / 0.5)); const ham = 0.55 + 0.45 * Math.sin(TAU * 21 * t); return env * ham * (Math.sin(TAU * 1046 * t) * 0.4 + Math.sin(TAU * 2214 * t) * 0.25 + Math.sin(TAU * 3371 * t) * 0.12 + (Math.random() * 2 - 1) * 0.04 * ham) * 0.6; }),
    whistle: () => mk(1.0, t => { const f = t < 0.42 ? 1500 + t * 1800 : 900 + Math.max(0, t - 0.5) * 2600; const env = (t < 0.42 ? Math.min(1, t * 30) * (1 - Math.max(0, t - 0.36) * 14) : t > 0.5 ? Math.min(1, (t - 0.5) * 30) * Math.max(0, 1 - (t - 0.5) / 0.5) : 0); return Math.sin(TAU * f * t) * env * 0.5 + Math.sin(TAU * f * 2 * t) * env * 0.08; }),
    taunt0: () => mk(0.55, t => { const f = 600 * Math.pow(0.25, t / 0.55); return Math.sin(TAU * f * t + Math.sin(TAU * 18 * t) * 2) * Math.exp(-t * 3) * 0.6; }),
    taunt1: () => mk(0.5, t => { const ph = (t * 330) % 1, sq = ph < 0.5 ? 1 : -1; const ph2 = (t * 415) % 1, sq2 = ph2 < 0.5 ? 1 : -1; const seg = t < 0.22 ? sq : t > 0.27 ? sq2 : 0; return seg * 0.25 * Math.min(1, (0.5 - t) * 20); }),
    taunt2: () => mk(0.7, t => { let s = 0; for (const [f, d] of [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.36]]) { const u = t - d; if (u > 0) s += Math.sin(TAU * f * u) * Math.exp(-u * 7) * 0.3; } return s; }),
    beep: () => mk(0.09, t => Math.sin(TAU * 2300 * t) * Math.min(1, t * 400) * Math.max(0, 1 - t / 0.09) * 0.55),
    keypad: () => mk(0.9, t => { const k = Math.floor(t / 0.13), u = t - k * 0.13; const f = [1320, 1480, 1175, 1568, 1320, 1760, 1480][k % 7]; return u < 0.07 ? Math.sin(TAU * f * u) * 0.35 * Math.min(1, u * 300) : 0; }),
    plant: () => mk(1.6, t => { const f = (Math.floor(t / 0.2) % 2) ? 880 : 660; return (Math.sin(TAU * f * t) * 0.35 + Math.sin(TAU * f * 2.01 * t) * 0.08) * Math.min(1, t * 40) * Math.max(0, 1 - t / 1.6); }),
    defused: () => mk(0.9, t => { let s = 0; for (const [f, d] of [[784, 0], [988, 0.11], [1175, 0.22], [1568, 0.34]]) { const u = t - d; if (u > 0) s += Math.sin(TAU * f * u) * Math.exp(-u * 6) * 0.3; } return s; }),
    flashring: () => mk(2.6, t => Math.sin(TAU * 3800 * t) * 0.25 * Math.exp(-t * 1.2) + Math.sin(TAU * 4100 * t) * 0.08 * Math.exp(-t * 1.6)),
    heart: () => mk(0.45, t => { const b = (u, f) => u > 0 ? Math.sin(TAU * f * u) * Math.exp(-u * 18) : 0; return (b(t, 52) * 0.9 + b(t - 0.17, 46) * 0.65) + (b(t, 104) * 0.15); }),
    sonar: () => mk(1.3, t => (Math.sin(TAU * 1240 * t) * 0.35 + Math.sin(TAU * 1860 * t) * 0.1) * Math.exp(-t * 3.2) * Math.min(1, t * 200)),
    ui_click: () => mk(0.04, t => Math.sin(t * 2 * Math.PI * 1400) * Math.exp(-t * 120) * 0.4),
    dry_fire: () => mk(0.05, t => noise() * Math.exp(-t * 150) * 0.5),
    mag_out: () => mk(0.08, t => noise() * Math.exp(-t * 60) * 0.4), mag_in: () => mk(0.08, t => noise() * Math.exp(-t * 70) * 0.5),
    bolt: () => mk(0.12, t => noise() * Math.exp(-t * 40) * 0.45),
  };
  const alias = { flesh_hit2: 'flesh_hit1', impact_concrete2: 'impact_concrete1', impact_metal: 'impact_concrete1', footstep2: 'footstep1', footstep3: 'footstep1', footstep4: 'footstep1', land: 'footstep1', knife_hit: 'flesh_hit1', shotgun_pump: 'bolt', slide: 'knife_swing', ui_hover: 'ui_click' };
  for (const k in defs) if (!Sfx.buffers[k]) Sfx.buffers[k] = defs[k]();
  for (const k in alias) if (!Sfx.buffers[k]) Sfx.buffers[k] = Sfx.buffers[alias[k]];
}

function setListener(x, y, z, yaw) { Sfx.lx = x; Sfx.ly = y; Sfx.lz = z; Sfx.lyaw = yaw; }

// opts: {vol, rate, pos:[x,y,z], range, occlude, minGap}
function playSfx(name, opts = {}) {
  const ctx = Sfx.ctx; if (!ctx || ctx.state !== 'running') return null;
  const buf = Sfx.buffers[name]; if (!buf) return null;
  const t = ctx.currentTime;
  if (opts.minGap) { if (Sfx.lastPlay[name] && t - Sfx.lastPlay[name] < opts.minGap) return null; Sfx.lastPlay[name] = t; }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = (opts.rate || 1) * (opts.pitchVar === 0 ? 1 : rand(0.96, 1.04));
  const g = ctx.createGain();
  let vol = opts.vol ?? 1;
  let node = src;
  if (opts.pos) {
    const dx = opts.pos[0] - Sfx.lx, dy = opts.pos[1] - Sfx.ly, dz = opts.pos[2] - Sfx.lz;
    const d = Math.hypot(dx, dy, dz), range = opts.range || 25;
    const att = 1 / (1 + Math.pow(d / range, 1.6));
    vol *= att;
    if (vol < 0.01) return null;
    // stereo pan relative to listener yaw (camera looks toward -Z at yaw 0)
    const fx = -Math.sin(Sfx.lyaw), fz = -Math.cos(Sfx.lyaw);
    const rx = Math.cos(Sfx.lyaw), rz = -Math.sin(Sfx.lyaw);
    const pan = d > 0.5 ? clamp((dx * rx + dz * rz) / d, -1, 1) * 0.85 : 0;
    // distance / occlusion low-pass
    let cutoff = 20000;
    if (d > 15) cutoff = clamp(20000 * Math.pow(15 / d, 1.4), 1400, 20000);
    if (opts.occlude && d > 3 && !lineOfSight(Sfx.lx, Sfx.ly, Sfx.lz, opts.pos[0], opts.pos[1] + 0.2, opts.pos[2])) { cutoff = Math.min(cutoff, 1100); vol *= 0.7; }
    if (cutoff < 19000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; node.connect(f); node = f; }
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); node = p; }
  }
  g.gain.value = vol;
  node.connect(g); g.connect(Sfx.master);
  src.start(t + (opts.delay || 0));
  return src;
}
const uiClick = () => playSfx('ui_click', { vol: 0.5 });
