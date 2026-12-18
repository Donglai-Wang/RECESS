// ============================================================
//  RECESS — celebrate.js : graffiti round/match win & loss feedback, confetti
// ============================================================
const CEL = { parts: [], raf: 0, cv: null, g: null, last: 0, hideT: 0 };
const CONF_COLS = ['#ffd23f', '#ff4f7b', '#2ec4b6', '#7bd148', '#3a86ff', '#b06cff', '#ff9a52', '#ffffff'];

function celCanvas() {
  if (!CEL.cv) { CEL.cv = $('celCv'); CEL.g = CEL.cv.getContext('2d'); }
  const dpr = Math.min(1.5, devicePixelRatio || 1), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (CEL.cv.width !== w || CEL.cv.height !== h) { CEL.cv.width = w; CEL.cv.height = h; }
  CEL.dpr = dpr;
}
// confetti burst from a point (screen fraction coords); kind: 'pop' | 'rain' | 'firework'
function confetti(n, fx, fy, kind = 'pop') {
  celCanvas();
  const W = CEL.cv.width, H = CEL.cv.height, d = CEL.dpr;
  const fwCol = pick(CONF_COLS);
  for (let i = 0; i < n; i++) {
    let x = fx * W, y = fy * H, vx, vy;
    if (kind === 'rain') { x = Math.random() * W; y = -20 - Math.random() * H * 0.6; vx = rand(-60, 60); vy = rand(80, 220); }
    else if (kind === 'firework') { const a = Math.random() * TAU, s = rand(150, 520); vx = Math.cos(a) * s; vy = Math.sin(a) * s; }
    else { const a = -Math.PI / 2 + (fx < 0.5 ? 0.55 : -0.55) + rand(-0.55, 0.55), s = rand(500, 1250); vx = Math.cos(a) * s; vy = Math.sin(a) * s; }
    CEL.parts.push({ x, y, vx: vx * d, vy: vy * d, r: rand(0, TAU), vr: rand(-12, 12), w: rand(6, 13) * d, h: rand(4, 8) * d, c: kind === 'firework' && Math.random() < 0.7 ? fwCol : pick(CONF_COLS), life: kind === 'firework' ? rand(0.9, 1.5) : rand(2.6, 4.2), t: 0, kind, wob: rand(0, TAU) });
  }
  if (!CEL.raf) { CEL.last = performance.now(); CEL.raf = requestAnimationFrame(celStep); }
}
function celStep(ts) {
  const dt = Math.min(0.05, (ts - CEL.last) / 1000); CEL.last = ts;
  const g = CEL.g, W = CEL.cv.width, H = CEL.cv.height, d = CEL.dpr;
  g.clearRect(0, 0, W, H);
  const P = CEL.parts;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.t += dt;
    if (p.t > p.life || p.y > H + 40) { P[i] = P[P.length - 1]; P.pop(); continue; }
    const drag = p.kind === 'firework' ? 2.2 : 1.4;
    p.vx -= p.vx * drag * dt; p.vy += (p.kind === 'firework' ? 260 : 520) * d * dt; p.vy -= p.vy * drag * 0.5 * dt;
    p.wob += dt * 6; p.x += (p.vx + Math.sin(p.wob) * 40 * d) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    const a = Math.min(1, (p.life - p.t) * 2);
    g.globalAlpha = a; g.fillStyle = p.c;
    g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.abs(Math.cos(p.wob)) * 0.8 + 0.2);
    if (p.kind === 'firework') { g.beginPath(); g.arc(0, 0, p.h * 0.6, 0, TAU); g.fill(); }
    else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    g.restore();
  }
  g.globalAlpha = 1;
  if (P.length) CEL.raf = requestAnimationFrame(celStep); else { CEL.raf = 0; g.clearRect(0, 0, W, H); }
}
function celClear() { CEL.parts.length = 0; clearTimeout(CEL.hideT); $('celBox').className = 'hidden'; $('c').style.filter = ''; }

// big graffiti stamp: kind = 'win' | 'lose' | 'neutral'
function celStamp(kind, title, sub, color, dur = 3.2, big = false) {
  const box = $('celBox');
  const col = color || (kind === 'win' ? '#ffd23f' : kind === 'lose' ? '#8fa3c7' : '#ffffff');
  const splat = kind === 'win' ? '#ff4f7b' : kind === 'lose' ? '#3a4152' : '#2ec4b6';
  box.innerHTML = `<div class="celSplat" style="--s:${splat}"></div><div class="celT gfx" style="--c:${col}">${escapeHtml(title)}</div>${sub ? `<div class="celS mkr">${escapeHtml(sub)}</div>` : ''}${kind === 'win' ? '<div class="celStars"><i>★</i><i>★</i><i>★</i></div>' : ''}`;
  box.className = `on ${kind}${big ? ' big' : ''}`;
  void box.offsetWidth; box.classList.add('go');
  clearTimeout(CEL.hideT);
  CEL.hideT = setTimeout(() => { box.classList.add('out'); CEL.hideT = setTimeout(() => { box.className = 'hidden'; }, 450); }, dur * 1000);
}
// ---------- round result (Defusal / Prop Hunt) ----------
function celebrateRound(won, title, sub, color) {
  if (won) {
    celStamp('win', title, sub, color, 3.4);
    confetti(70, 0.06, 1.02); confetti(70, 0.94, 1.02);
    playAny(['round_win', 'stinger'], { vol: 0.75, pitchVar: 0 });
    setTimeout(() => playAny(['crowd_cheer'], { vol: 0.45, pitchVar: 0 }), 250);
    $('celFlash').classList.remove('go'); void $('celFlash').offsetWidth; $('celFlash').classList.add('go');
  } else {
    celStamp('lose', title, sub, color, 3.0);
    playAny(['round_lose'], { vol: 0.6, pitchVar: 0 }) || playSfx('bell', { vol: 0.5, rate: 0.7, pitchVar: 0 });
    $('c').style.transition = 'filter .4s'; $('c').style.filter = 'saturate(.35) brightness(.9)';
    setTimeout(() => { $('c').style.filter = ''; }, 2600);
  }
}
// ---------- match result ----------
function celebrateMatch(won, title, sub) {
  if (won) {
    celStamp('win', title, sub, '#ffd23f', 5.5, true);
    confetti(90, 0.05, 1.02); confetti(90, 0.95, 1.02);
    let k = 0; const rain = () => { if (G.match.state !== 'ended' || k++ > 5) return; confetti(45, 0, 0, 'rain'); setTimeout(rain, 700); }; rain();
    for (let i = 0; i < 6; i++) setTimeout(() => { if (G.match.state === 'ended') { confetti(60, rand(0.15, 0.85), rand(0.12, 0.45), 'firework'); playAny(['confetti_pop', 'hitmarker'], { vol: 0.35, rate: rand(0.6, 0.9), pitchVar: 0 }); } }, 400 + i * 520);
    playAny(['match_win', 'round_win', 'stinger'], { vol: 0.8, pitchVar: 0 });
    setTimeout(() => playAny(['crowd_cheer'], { vol: 0.55, pitchVar: 0 }), 300);
    setTimeout(() => playAny(['airhorn'], { vol: 0.35, pitchVar: 0 }), 900);
  } else {
    celStamp('lose', title, sub, '#8fa3c7', 4.5, true);
    playAny(['round_lose'], { vol: 0.6, pitchVar: 0, rate: 0.85 }) || playSfx('bell', { vol: 0.5, rate: 0.6, pitchVar: 0 });
  }
}
