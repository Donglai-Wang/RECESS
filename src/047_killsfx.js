// ============================================================
//  RECESS — killsfx.js : designed feedback sounds (rendered once at start-up)
//  kill_1..kill_5 : "da-DING" two-note confirm over a punchy thump, rising with the streak
//  kill_hs        : headshot crack layered on top of a kill
//  hit_body       : dull punchy thwack when your bullet lands
//  hit_head       : crisp metallic "tink" for headshots
//  hit_armor      : flatter, muffled thwack (Defusal armour)
// ============================================================
function buildDesignedSfx() {
  const ctx = Sfx.ctx; if (!ctx) return;
  const sr = ctx.sampleRate;
  const buf = (dur, fill) => { const b = ctx.createBuffer(1, Math.floor(sr * dur), sr); fill(b.getChannelData(0)); return b; };
  // little helpers working on Float32Arrays
  const noise = () => Math.random() * 2 - 1;
  const bell = (d, t0, f, amp, dec) => {
    const P = [[1, 1, 1], [2.0, 0.42, 1.6], [3.01, 0.22, 2.3], [4.18, 0.1, 3.2], [5.43, 0.05, 4.1]];
    const i0 = Math.floor(t0 * sr);
    for (let i = i0; i < d.length; i++) {
      const t = (i - i0) / sr, att = Math.min(1, t * 500);
      let s = 0;
      for (const [r, a, k] of P) s += Math.sin(TAU * f * r * t + Math.sin(TAU * f * t) * 0.15) * a * Math.exp(-t * dec * k);
      // slight chorus for width/shine
      s += Math.sin(TAU * f * 1.003 * t) * 0.35 * Math.exp(-t * dec);
      d[i] += s * amp * att;
    }
  };
  const thump = (d, f0, f1, amp, dec, t0 = 0) => {
    let ph = 0; const i0 = Math.floor(t0 * sr);
    for (let i = i0; i < d.length; i++) { const t = (i - i0) / sr, f = f1 + (f0 - f1) * Math.exp(-t * 28); ph += TAU * f / sr; d[i] += Math.sin(ph) * amp * Math.exp(-t * dec) * Math.min(1, t * 2000); }
  };
  const click = (d, amp, dec, t0 = 0) => { let prev = 0; const i0 = Math.floor(t0 * sr); for (let i = i0; i < Math.min(d.length, i0 + sr * 0.05); i++) { const n = noise(), hp = n - prev; prev = n; d[i] += hp * amp * Math.exp(-(i - i0) / sr * dec); } };
  const reverb = (d, mix, len) => {
    const taps = [[0.029, 0.42], [0.037, 0.36], [0.041, 0.31], [0.053, 0.27]];
    const out = new Float32Array(d.length);
    for (const [dt, g] of taps) { const D = Math.floor(dt * sr); const y = new Float32Array(d.length); let lp = 0; for (let i = 0; i < d.length; i++) { const fb = i >= D ? y[i - D] : 0; lp += (fb - lp) * 0.45; y[i] = d[i] + lp * g * (len || 1); out[i] += y[i] - d[i]; } }
    for (let i = 0; i < d.length; i++) d[i] += out[i] * mix;
  };
  const finish = (d, drive = 1.3, peak = 0.92) => {
    let m = 0; for (let i = 0; i < d.length; i++) { d[i] = Math.tanh(d[i] * drive); m = Math.max(m, Math.abs(d[i])); }
    const k = peak / (m || 1); const fo = Math.floor(sr * 0.02);
    for (let i = 0; i < d.length; i++) { d[i] *= k; if (i > d.length - fo) d[i] *= (d.length - i) / fo; }
  };
  // kills: pitch climbs through a bright major scale with the streak
  const roots = [659.3, 740, 830.6, 987.8, 1108.7];
  roots.forEach((f, k) => {
    Sfx.buffers['kill_' + (k + 1)] = buf(0.95, d => {
      thump(d, 190, 58, 0.95, 16);
      click(d, 0.35, 220);
      bell(d, 0.0, f, 0.38, 7.5);
      bell(d, 0.082, f * 1.498, 0.55, 5.5);          // the higher "DING", a fifth up
      if (k >= 2) bell(d, 0.082, f * 2.0, 0.16 * (k - 1), 6);  // more sparkle on bigger streaks
      reverb(d, 0.55);
      finish(d, 1.35);
    });
  });
  Sfx.buffers.kill_hs = buf(0.5, d => {
    click(d, 0.9, 120);
    bell(d, 0.0, 2637, 0.32, 14);
    thump(d, 900, 300, 0.25, 40);
    reverb(d, 0.35);
    finish(d, 1.5, 0.8);
  });
  Sfx.buffers.hit_body = buf(0.16, d => {
    thump(d, 160, 72, 1.0, 34);
    let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (noise() - lp) * 0.22; d[i] += lp * 1.6 * Math.exp(-t * 70); }
    click(d, 0.25, 400);
    finish(d, 1.6, 0.85);
  });
  Sfx.buffers.hit_head = buf(0.22, d => {
    thump(d, 150, 55, 1.0, 26);                     // heavy meat thump
    let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (noise() - lp) * 0.3; d[i] += lp * 1.9 * Math.exp(-t * 45); }   // wet slap
    click(d, 0.55, 520);                            // short bony crack on the attack
    finish(d, 1.7, 0.9);
  });
  Sfx.buffers.hit_armor = buf(0.14, d => {
    thump(d, 130, 80, 0.8, 40);
    let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (noise() - lp) * 0.08; d[i] += lp * 2.2 * Math.exp(-t * 55); }
    finish(d, 1.4, 0.8);
  });
  // admin unlock fanfare: three rising dings
  Sfx.buffers.adm_unlock = buf(1.3, d => {
    [[0, 784], [0.11, 988], [0.22, 1175], [0.36, 1568]].forEach(([t0, f], i) => bell(d, t0, f, 0.35 + i * 0.05, 4.5));
    thump(d, 160, 60, 0.6, 12);
    reverb(d, 0.6, 1.3);
    finish(d, 1.2, 0.85);
  });
}
// pick the kill sound for the current multi-kill / streak
function playKillSfx(mk, hs) {
  const k = clamp(mk | 0, 1, 5);
  const fb = SETTINGS.fbVol ?? 1;
  playSfx('kill_' + k, { vol: 0.75 * fb, pitchVar: 0 });
  if (hs) playAny(['headshot', 'kill_hs'], { vol: 0.65 * fb, delay: 0.01 });
}
