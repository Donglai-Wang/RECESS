// ============================================================
//  RECESS — paint.js : hand-drawn cartoon textures + graffiti / chalk painter
//  (pure canvas drawing; used by render.js. Everything is deterministic per seed.)
// ============================================================
const FONT_BANG = '"RBang", "Arial Black", Impact, sans-serif';
const FONT_MARK = '"RMark", "Comic Sans MS", "Segoe Print", cursive';
const PAINT_INK = '#1b1a22';
function mkRng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function hashStr(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const gv = v => { v = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${v},${v},${v})`; };
// call fn at the 9 wrapped positions so tiles are seamless
function wrap9(W, H, x, y, fn) { for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) fn(x + dx, y + dy); }
// wobbly hand-drawn line
function wobLine(g, x0, y0, x1, y1, rng, amp = 1.2) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14));
  g.beginPath(); g.moveTo(x0, y0);
  for (let i = 1; i <= n; i++) { const t = i / n, j = i < n ? (rng() - 0.5) * 2 * amp : 0; g.lineTo(x0 + (x1 - x0) * t + j * (y1 - y0 ? 1 : 0), y0 + (y1 - y0) * t + j * (x1 - x0 ? 1 : 0)); }
  g.stroke();
}
function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function speckle(g, W, H, n, lo, hi, rng, size = 2, alpha = 1) {
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) { g.fillStyle = gv(lo + rng() * (hi - lo)); const s = size * (0.5 + rng()); g.fillRect(rng() * W, rng() * H, s, s); }
  g.globalAlpha = 1;
}
function blotches(g, W, H, n, rng, rMin, rMax, light = 255, dark = 0, a = 0.05) {
  for (let i = 0; i < n; i++) {
    const x = rng() * W, y = rng() * H, r = rMin + rng() * (rMax - rMin), c = rng() < 0.5 ? light : dark;
    g.fillStyle = `rgba(${c},${c},${c},${a})`;
    wrap9(W, H, x, y, (px, py) => { g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill(); });
  }
}

// ---------------- surface textures (grey-scale; tinted by vertex colour) ----------------
const TEX_PAINTERS = {
  plain(g, W, H, rng) {
    g.fillStyle = gv(242); g.fillRect(0, 0, W, H);
    blotches(g, W, H, 30, rng, 5, 16, 255, 150, 0.035);
    speckle(g, W, H, 120, 225, 252, rng, 1.4, 0.3);
  },
  brick(g, W, H, rng) {
    g.fillStyle = gv(214); g.fillRect(0, 0, W, H);
    const bh = 32, bw = 64;
    for (let r = 0; r < H / bh; r++) for (let c = -1; c < W / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2, y = r * bh, v = 206 + rng() * 34 - (rng() < 0.1 ? 26 : 0);
      g.fillStyle = gv(v); rrect(g, x + 3, y + 3, bw - 6, bh - 6, 4); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + 7, y + bh - 9); g.lineTo(x + 7, y + 7); g.lineTo(x + bw - 12 - rng() * 14, y + 7); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 10, y + bh - 5.5); g.lineTo(x + bw - 5.5, y + bh - 5.5); g.lineTo(x + bw - 5.5, y + 10); g.stroke();
      g.strokeStyle = 'rgba(40,30,30,0.85)'; g.lineWidth = 2.4; rrect(g, x + 3, y + 3, bw - 6, bh - 6, 4); g.stroke();
      if (rng() < 0.12) { g.strokeStyle = 'rgba(40,30,30,0.7)'; g.lineWidth = 1.6; const cx = x + 14 + rng() * 30; wobLine(g, cx, y + 4, cx + 6, y + 14 + rng() * 8, rng, 1.5); }
    }
  },
  wood(g, W, H, rng) {
    const ph = 32;
    for (let r = 0; r < H / ph; r++) {
      const y = r * ph; let x = rng() * W;
      const joints = [x, x + 90 + rng() * 80];
      g.fillStyle = gv(212 + rng() * 26); g.fillRect(0, y, W, ph);
      // grain
      g.strokeStyle = 'rgba(70,40,20,0.22)'; g.lineWidth = 1.4;
      for (let k = 0; k < 3; k++) {
        const yy = y + 7 + k * 8 + rng() * 3, a = 1 + rng() * 2, f = 0.02 + rng() * 0.03, o = rng() * 9;
        g.beginPath(); for (let xx = 0; xx <= W; xx += 8) g.lineTo(xx, yy + Math.sin(xx * f + o) * a); g.stroke();
      }
      if (rng() < 0.5) { const kx = rng() * W, ky = y + 10 + rng() * 12; g.strokeStyle = 'rgba(70,40,20,0.4)'; g.lineWidth = 1.6; wrap9(W, H, kx, ky, (px, py) => { g.beginPath(); g.ellipse(px, py, 7, 3, 0, 0, TAU); g.stroke(); }); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, y + 3, W, 2);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y + ph - 6, W, 3);
      g.strokeStyle = 'rgba(35,22,15,0.75)'; g.lineWidth = 2.6; wobLine(g, -4, y + 1, W + 4, y + 1, rng, 0.6);
      for (const jx of joints) {
        const xx = ((jx % W) + W) % W;
        wrap9(W, H, xx, y, (px, py) => {
          g.strokeStyle = 'rgba(35,22,15,0.85)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py + 1); g.lineTo(px, py + ph); g.stroke();
          g.fillStyle = 'rgba(35,22,15,0.75)'; for (const s of [-6, 6]) { g.beginPath(); g.arc(px + s, py + 9, 1.8, 0, TAU); g.arc(px + s, py + ph - 8, 1.8, 0, TAU); g.fill(); }
        });
      }
    }
  },
  metal(g, W, H, rng) {
    const p = 32;
    for (let x = 0; x < W; x++) {
      const u = (x % p) / p;
      let v = u < 0.42 ? 246 : u < 0.5 ? 255 : u < 0.9 ? 204 : 176;
      g.fillStyle = gv(v); g.fillRect(x, 0, 1, H);
    }
    for (let x = 0; x < W; x += p) { g.fillStyle = 'rgba(30,34,40,0.55)'; g.fillRect(x + p - 2, 0, 2, H); }
    g.fillStyle = 'rgba(30,34,40,0.6)'; g.fillRect(0, H - 3, W, 3);
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 0, W, 2);
    for (let x = 8; x < W; x += p) { g.fillStyle = 'rgba(30,34,40,0.7)'; g.beginPath(); g.arc(x, H - 10, 2.2, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - 0.6, H - 10.6, 0.9, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(40,40,50,0.18)'; g.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { const x = rng() * W, y = rng() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rng() * 18 - 9, y + 6 + rng() * 10); g.stroke(); }
    blotches(g, W, H, 10, rng, 6, 22, 0, 0, 0.04);
  },
  grass(g, W, H, rng) {
    g.fillStyle = gv(222); g.fillRect(0, 0, W, H);
    blotches(g, W, H, 16, rng, 26, 60, 255, 40, 0.05);
    g.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const x = rng() * W, y = rng() * H, s = 3 + rng() * 4, lean = (rng() - 0.5) * 0.8, dark = rng() < 0.6;
      wrap9(W, H, x, y, (px, py) => {
        if (px < -10 || py < -10 || px > W + 10 || py > H + 10) return;
        for (let k = -1; k <= 1; k++) {
          const bx = px + k * s * 0.45, tx = bx + (lean + k * 0.35) * s, ty = py - s * (1.2 - Math.abs(k) * 0.3);
          g.strokeStyle = dark ? 'rgba(25,70,15,0.24)' : 'rgba(255,255,220,0.42)'; g.lineWidth = dark ? 1.5 : 1.3;
          g.beginPath(); g.moveTo(bx, py); g.quadraticCurveTo(bx + lean * s * 0.2, py - s * 0.6, tx, ty); g.stroke();
        }
      });
    }
    for (let i = 0; i < 10; i++) { const x = rng() * W, y = rng() * H; const c = rng() < 0.5 ? 'rgba(255,255,255,0.95)' : 'rgba(255,245,150,0.95)'; wrap9(W, H, x, y, (px, py) => { g.fillStyle = c; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(px + Math.cos(k * 1.256) * 2.4, py + Math.sin(k * 1.256) * 2.4, 1.7, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,190,60,1)'; g.beginPath(); g.arc(px, py, 1.3, 0, TAU); g.fill(); }); }
  },
  asphalt(g, W, H, rng) {
    g.fillStyle = gv(214); g.fillRect(0, 0, W, H);
    blotches(g, W, H, 18, rng, 20, 60, 255, 0, 0.04);
    speckle(g, W, H, 1600, 170, 250, rng, 2.2, 0.55);
    // patch
    const px = rng() * W * 0.6, py = rng() * H * 0.6, pw = 50 + rng() * 40, ph = 30 + rng() * 30;
    g.fillStyle = 'rgba(0,0,0,0.09)'; rrect(g, px, py, pw, ph, 6); g.fill(); g.strokeStyle = 'rgba(20,20,25,0.35)'; g.lineWidth = 1.6; g.stroke();
    // cracks
    g.strokeStyle = 'rgba(15,15,20,0.42)'; g.lineCap = 'round';
    for (let c = 0; c < 2; c++) {
      let x = rng() * W, y = rng() * H, a = rng() * TAU; g.lineWidth = 1.5;
      const pts = [[x, y]];
      for (let k = 0; k < 6; k++) { a += (rng() - 0.5) * 1.3; x += Math.cos(a) * 9; y += Math.sin(a) * 9; pts.push([x, y]); }
      for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, H], [0, -H]]) { g.beginPath(); pts.forEach(([u, v], i) => i ? g.lineTo(u + ox, v + oy) : g.moveTo(u + ox, v + oy)); g.stroke(); }
      const [bx, by] = pts[3]; g.lineWidth = 1.3; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (rng() - 0.5) * 30, by + (rng() - 0.5) * 30); g.stroke();
    }
  },
  concrete(g, W, H, rng) {
    const s = W / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      g.fillStyle = gv(226 + rng() * 18); g.fillRect(i * s, j * s, s, s);
    }
    blotches(g, W, H, 10, rng, 10, 26, 255, 0, 0.03);
    speckle(g, W, H, 500, 190, 250, rng, 1.8, 0.45);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = i * s, y = j * s;
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x + 3, y + 3, s - 6, 2); g.fillRect(x + 3, y + 3, 2, s - 6);
      g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x + 3, y + s - 6, s - 6, 3); g.fillRect(x + s - 6, y + 3, 3, s - 6);
      if (rng() < 0.3) { g.strokeStyle = 'rgba(30,28,30,0.32)'; g.lineWidth = 1.2; let cx = x + 10 + rng() * (s - 20), cy = y + 6; g.beginPath(); g.moveTo(cx, cy); for (let k = 0; k < 4; k++) { cx += (rng() - 0.5) * 22; cy += 8 + rng() * 10; g.lineTo(cx, cy); } g.stroke(); }
    }
    g.strokeStyle = 'rgba(30,28,30,0.8)'; g.lineWidth = 3;
    for (let k = 0; k <= 2; k++) { wobLine(g, k * s, -2, k * s, H + 2, rng, 0.7); wobLine(g, -2, k * s, W + 2, k * s, rng, 0.7); }
  },
  tile(g, W, H, rng) {
    const n = 4, s = W / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = i * s, y = j * s; g.fillStyle = gv(((i + j) % 2 ? 226 : 244) + rng() * 8); g.fillRect(x, y, s, s);
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x + 3, y + 3, s * 0.45, 2.5);
      g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(x + 2, y + s - 5, s - 4, 3);
    }
    g.strokeStyle = 'rgba(40,40,50,0.55)'; g.lineWidth = 2.2;
    for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * s, 0); g.lineTo(k * s, H); g.moveTo(0, k * s); g.lineTo(W, k * s); g.stroke(); }
    speckle(g, W, H, 120, 200, 240, rng, 1.5, 0.3);
  },
  roof(g, W, H, rng) {
    g.fillStyle = gv(220); g.fillRect(0, 0, W, H);
    speckle(g, W, H, 900, 160, 255, rng, 2.4, 0.6);
    g.strokeStyle = 'rgba(25,25,30,0.6)'; g.lineWidth = 2.5;
    for (let y = 0; y < H; y += H / 2) wobLine(g, -2, y + 1, W + 2, y + 1, rng, 0.8);
    g.fillStyle = 'rgba(255,255,255,0.35)'; for (let y = 0; y < H; y += H / 2) g.fillRect(0, y + 4, W, 2);
  },
  stucco(g, W, H, rng) {
    g.fillStyle = gv(238); g.fillRect(0, 0, W, H);
    blotches(g, W, H, 40, rng, 6, 20, 255, 90, 0.05);
    g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const x = rng() * W, y = rng() * H, a = rng() * TAU; g.beginPath(); g.arc(x, y, 6 + rng() * 8, a, a + 1.2); g.stroke(); }
  },
  siding(g, W, H, rng) {
    const ph = 32;
    for (let r = 0; r < H / ph; r++) {
      const y = r * ph; g.fillStyle = gv(236 + rng() * 10); g.fillRect(0, y, W, ph);
      g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(0, y + ph - 9, W, 9);
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, y + 2, W, 2);
      g.strokeStyle = 'rgba(30,30,40,0.7)'; g.lineWidth = 2.2; wobLine(g, -2, y + ph - 1, W + 2, y + ph - 1, rng, 0.5);
    }
  },
};
TEX_PAINTERS.glass = function (g, W, H, rng) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, gv(250)); gr.addColorStop(1, gv(190)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [o, w] of [[0.15, 0.16], [0.42, 0.06], [0.7, 0.1]]) wrap9(W, H, 0, 0, (dx, dy) => { g.beginPath(); g.moveTo(dx + W * o, dy + H); g.lineTo(dx + W * (o + w), dy + H); g.lineTo(dx + W * (o + w) + H, dy); g.lineTo(dx + W * o + H, dy); g.closePath(); g.fill(); });
};
// size per texture (px), uv scale (repeats per metre)
const TEX_DEF = { glass: [128, 0.4], plain: [128, 0.5], brick: [256, 0.5], wood: [256, 0.45], metal: [128, 0.7], grass: [256, 0.16], asphalt: [256, 0.17], concrete: [256, 0.3], tile: [128, 0.55], roof: [128, 0.3], stucco: [128, 0.4], siding: [128, 0.55] };

// ---------------- graffiti / chalk painter ----------------
// palette that sits with the jersey colours
const GPAL = {
  pink: ['#ff5fa2', '#ffc1dc'], yellow: ['#ffd23f', '#fff3a6'], cyan: ['#2ec4e6', '#b8f2ff'], orange: ['#ff8c42', '#ffd0a6'], lime: ['#8ad94a', '#d9ffb0'],
  purple: ['#9b5cff', '#dcc8ff'], red: ['#ff4b4b', '#ffb3a8'], blue: ['#3a86ff', '#bcd6ff'], white: ['#f4f1ea', '#ffffff'], mint: ['#3ddc97', '#c3ffe5'],
};
function gcol(k, i = 0) { const p = GPAL[k] || GPAL.yellow; return p[i]; }

// multi-pass bubble letters. o: {text, size, c1, c2, out, inner, shadow, rot, font, bounce, spacing}
function bubbleText(g, cx, cy, o, rng) {
  const text = o.text, size = o.size, font = o.font || FONT_BANG;
  g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const letters = [...text], ws = letters.map(ch => g.measureText(ch).width), sp = (o.spacing ?? -0.01) * size;
  const total = ws.reduce((a, b) => a + b, 0) + sp * (letters.length - 1);
  let x = cx - total / 2;
  const L = letters.map((ch, i) => { const w = ws[i]; const l = { ch, x: x + w / 2, y: cy + (o.bounce ?? 0.06) * size * (rng() - 0.5) * 2, r: (o.rot ?? 0.1) * (rng() - 0.5) * 2, s: 1 + (rng() - 0.5) * 0.12 }; x += w + sp; return l; });
  const each = fn => { for (const l of L) { g.save(); g.translate(l.x, l.y); g.rotate(l.r); g.scale(l.s, l.s); fn(l); g.restore(); } };
  // extruded 3D shadow
  const sd = size * 0.07, sx = o.sdx ?? 1, sy = o.sdy ?? 1;
  g.fillStyle = o.shadow || PAINT_INK; g.strokeStyle = o.shadow || PAINT_INK; g.lineWidth = size * 0.3;
  for (let k = 1; k <= 5; k++) each(l => { g.translate(sd * k / 5 * sx, sd * k / 5 * sy); g.strokeText(l.ch, 0, 0); });
  // outer ink + spray halo
  g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = size * 0.08;
  g.strokeStyle = o.out || PAINT_INK; g.lineWidth = size * 0.3; each(l => g.strokeText(l.ch, 0, 0)); g.restore();
  // inner light border
  g.strokeStyle = o.inner || '#ffffff'; g.lineWidth = size * 0.17; each(l => g.strokeText(l.ch, 0, 0));
  // fill with 2-tone split + highlight
  each(l => {
    const gr = g.createLinearGradient(0, -size * 0.45, 0, size * 0.45);
    gr.addColorStop(0, o.c2 || o.c1); gr.addColorStop(0.48, o.c2 || o.c1); gr.addColorStop(0.52, o.c1); gr.addColorStop(1, o.c1);
    g.fillStyle = gr; g.fillText(l.ch, 0, 0);
  });
  // shine dashes
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = size * 0.035;
  each(l => { if (rng() < 0.75) { g.beginPath(); g.moveTo(-size * 0.16, -size * 0.25); g.lineTo(-size * 0.1, -size * 0.31); g.stroke(); g.beginPath(); g.arc(-size * 0.05, -size * 0.335, size * 0.018, 0, TAU); g.stroke(); } });
  return { w: total, L };
}
// shrink a font size until the text fits maxW
function fitSize(g, text, font, size, maxW) { g.font = size + 'px ' + font; const w = g.measureText(text).width; return w > maxW ? size * maxW / w : size; }
function drips(g, x0, x1, y, col, rng, n = 5, maxLen = 40, w = 6) {
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = x0 + rng() * (x1 - x0), len = maxLen * (0.3 + rng() * 0.7), ww = w * (0.6 + rng() * 0.6);
    g.lineWidth = ww; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len); g.stroke();
    g.beginPath(); g.arc(x, y + len, ww * 0.75, 0, TAU); g.fill();
  }
}
function starPath(g, cx, cy, r0, r1, n, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r1 : r0; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }
function inkFill(g, fill, lw, halo = true) {
  if (halo) { g.save(); g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = lw * 1.5; g.strokeStyle = PAINT_INK; g.lineWidth = lw; g.stroke(); g.restore(); }
  else { g.strokeStyle = PAINT_INK; g.lineWidth = lw; g.stroke(); }
  g.fillStyle = fill; g.fill();
}
function sparkle(g, x, y, r, col = '#ffffff') { g.fillStyle = col; starPath(g, x, y, r, r * 0.28, 4, 0); g.fill(); g.strokeStyle = PAINT_INK; g.lineWidth = Math.max(1.5, r * 0.15); g.stroke(); }
// background "throw-up" cloud blob behind letters
function cloudBlob(g, cx, cy, w, h, fill, rng) {
  g.beginPath();
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, r = 1 + (rng() - 0.5) * 0.18;
    const x = cx + Math.cos(a) * w / 2 * r, y = cy + Math.sin(a) * h / 2 * r;
    if (!i) g.moveTo(x, y); else { const am = (i - 0.5) / n * TAU; g.quadraticCurveTo(cx + Math.cos(am) * w / 2 * 1.16, cy + Math.sin(am) * h / 2 * 1.2, x, y); }
  }
  g.closePath(); inkFill(g, fill, Math.max(5, h * 0.035));
}
function chalkStroke(g, pts, rng, w = 4, col = 'rgba(255,255,255,0.85)') {
  g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let k = 0; k < 3; k++) {
    g.lineWidth = w * (0.5 + k * 0.25); g.globalAlpha = 0.45;
    g.beginPath(); pts.forEach(([x, y], i) => { const jx = (rng() - 0.5) * w * 0.5, jy = (rng() - 0.5) * w * 0.5; i ? g.lineTo(x + jx, y + jy) : g.moveTo(x + jx, y + jy); }); g.stroke();
  }
  g.globalAlpha = 1;
}
function chalkCircle(g, cx, cy, r, rng, w) { const pts = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } chalkStroke(g, pts, rng, w); }
// knock out tiny dots so the wall texture shows through (spray on brick)
function weather(g, x, y, w, h, rng, n) { g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${0.15 + rng() * 0.35})`; g.fillRect(x + rng() * w, y + rng() * h, 1 + rng() * 3, 1 + rng() * 2); } g.restore(); }

// Each art fn draws into a w x h box at the origin. it: the graffiti item (text, col, col2…)
const GRAFFITI_ART = {
  bubble(g, w, h, it, rng) {
    const c = it.col || 'pink';
    const size = fitSize(g, it.text || 'RECESS', FONT_BANG, h * 0.66, w * 0.74);
    if (it.blob) cloudBlob(g, w / 2, h / 2, w * 0.94, h * 0.84, gcol(it.blob, 0), rng);
    bubbleText(g, w / 2, h * 0.53, { text: it.text || 'RECESS', size, c1: gcol(c, 0), c2: gcol(c, 1), inner: it.inner || '#ffffff', shadow: it.shadow || PAINT_INK }, rng);
    drips(g, w * 0.2, w * 0.8, h * 0.78, gcol(c, 0), rng, it.drips ?? 4, h * 0.16, size * 0.05);
    if (it.stars !== false) { sparkle(g, w * 0.08, h * 0.22, h * 0.09); sparkle(g, w * 0.93, h * 0.75, h * 0.07, gcol(it.col2 || 'yellow', 0)); }
  },
  mural(g, w, h, it, rng) {
    // wide "RECESS" production piece: splash background + bubble letters + characters
    const bgc = gcol(it.bg || 'cyan', 0);
    for (let i = 0; i < 9; i++) { g.fillStyle = [gcol('yellow'), gcol('pink'), gcol('lime'), gcol('purple')][i % 4]; g.globalAlpha = 0.9; const x = w * (0.08 + rng() * 0.84), y = h * (0.2 + rng() * 0.6), r = h * (0.08 + rng() * 0.12); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    cloudBlob(g, w * 0.5, h * 0.52, w * 0.86, h * 0.8, bgc, rng);
    const size = fitSize(g, it.text || 'RECESS', FONT_BANG, h * 0.62, w * 0.7);
    bubbleText(g, w / 2, h * 0.55, { text: it.text || 'RECESS', size, c1: gcol(it.col || 'yellow', 0), c2: gcol(it.col || 'yellow', 1), rot: 0.16, bounce: 0.1 }, rng);
    drips(g, w * 0.15, w * 0.85, h * 0.85, bgc, rng, 7, h * 0.12, h * 0.025);
    sparkle(g, w * 0.06, h * 0.2, h * 0.1); sparkle(g, w * 0.95, h * 0.28, h * 0.08, gcol('yellow')); sparkle(g, w * 0.9, h * 0.85, h * 0.06);
    GRAFFITI_ART.crown(g, h * 0.36, h * 0.3, { col: 'yellow' }, rng, w * 0.1, -h * 0.02);
  },
  tag(g, w, h, it, rng) {
    const col = gcol(it.col || 'white', 0), size = fitSize(g, it.text || 'ZOOM', FONT_MARK, h * 0.62, w * 0.8);
    g.font = `${size}px ${FONT_MARK}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.save(); g.translate(w / 2, h * 0.48); g.rotate(-0.12 + (rng() - 0.5) * 0.1);
    g.strokeStyle = PAINT_INK; g.lineWidth = size * 0.12; g.strokeText(it.text || 'ZOOM', 0, 0);
    g.fillStyle = col; g.fillText(it.text || 'ZOOM', 0, 0);
    const tw = g.measureText(it.text || 'ZOOM').width;
    g.strokeStyle = col; g.lineWidth = size * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(-tw * 0.5, size * 0.45); g.quadraticCurveTo(0, size * 0.62, tw * 0.55, size * 0.32); g.stroke();
    g.restore();
    drips(g, w * 0.25, w * 0.75, h * 0.62, col, rng, 3, h * 0.2, size * 0.05);
    if (it.star !== false) sparkle(g, w * 0.88, h * 0.22, h * 0.1, col);
  },
  crown(g, w, h, it, rng, ox = 0, oy = 0) {
    g.save(); g.translate(ox, oy);
    const c = gcol(it.col || 'yellow', 0), lw = Math.max(4, h * 0.06);
    g.beginPath(); g.moveTo(w * 0.12, h * 0.8); g.lineTo(w * 0.08, h * 0.3); g.lineTo(w * 0.32, h * 0.55); g.lineTo(w * 0.5, h * 0.15); g.lineTo(w * 0.68, h * 0.55); g.lineTo(w * 0.92, h * 0.3); g.lineTo(w * 0.88, h * 0.8); g.closePath();
    inkFill(g, c, lw);
    for (const [x, y] of [[0.08, 0.26], [0.5, 0.1], [0.92, 0.26]]) { g.beginPath(); g.arc(w * x, h * y, h * 0.07, 0, TAU); inkFill(g, gcol('pink'), lw * 0.6, false); }
    g.fillStyle = PAINT_INK; for (let i = 0; i < 3; i++) { g.fillRect(w * (0.28 + i * 0.18), h * 0.66, w * 0.06, h * 0.06); }
    if (it.drips !== false) drips(g, w * 0.2, w * 0.8, h * 0.8, c, rng, 3, h * 0.16, lw * 0.8);
    g.restore();
  },
  smiley(g, w, h, it, rng) {
    const r = Math.min(w, h) * 0.4, cx = w / 2, cy = h * 0.46, lw = r * 0.1;
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); inkFill(g, gcol(it.col || 'yellow', 0), lw);
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(cx - r * 0.45, cy - r * 0.45, r * 0.18, r * 0.1, -0.7, 0, TAU); g.fill();
    g.strokeStyle = PAINT_INK; g.lineWidth = lw; g.lineCap = 'round';
    if (it.xeyes) { for (const s of [-1, 1]) { const ex = cx + s * r * 0.35, ey = cy - r * 0.2, e = r * 0.13; g.beginPath(); g.moveTo(ex - e, ey - e); g.lineTo(ex + e, ey + e); g.moveTo(ex + e, ey - e); g.lineTo(ex - e, ey + e); g.stroke(); } }
    else { g.fillStyle = PAINT_INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * r * 0.33, cy - r * 0.2, r * 0.09, r * 0.17, 0, 0, TAU); g.fill(); } }
    g.beginPath(); g.arc(cx, cy + r * 0.05, r * 0.55, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    g.fillStyle = gcol('red', 0); g.beginPath(); g.ellipse(cx + r * 0.18, cy + r * 0.62, r * 0.12, r * 0.16, 0, 0, TAU); g.fill(); g.stroke();
    drips(g, cx - r * 0.6, cx + r * 0.6, cy + r * 0.85, gcol(it.col || 'yellow', 0), rng, 3, h * 0.12, lw * 0.9);
  },
  star(g, w, h, it, rng) {
    const r = Math.min(w, h) * 0.45; starPath(g, w / 2, h / 2, r, r * 0.45, it.n || 5); inkFill(g, gcol(it.col || 'yellow', 0), r * 0.09);
    starPath(g, w / 2, h / 2, r * 0.6, r * 0.27, it.n || 5); g.fillStyle = gcol(it.col || 'yellow', 1); g.fill();
  },
  heart(g, w, h, it, rng) {
    const s = Math.min(w, h) * 0.9, cx = w / 2, cy = h * 0.5;
    g.beginPath(); g.moveTo(cx, cy + s * 0.38); g.bezierCurveTo(cx - s * 0.6, cy - s * 0.05, cx - s * 0.35, cy - s * 0.5, cx, cy - s * 0.22); g.bezierCurveTo(cx + s * 0.35, cy - s * 0.5, cx + s * 0.6, cy - s * 0.05, cx, cy + s * 0.38); g.closePath();
    inkFill(g, gcol(it.col || 'red', 0), s * 0.06);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(cx - s * 0.2, cy - s * 0.15, s * 0.07, s * 0.04, -0.6, 0, TAU); g.fill();
  },
  bolt(g, w, h, it, rng) {
    g.beginPath(); g.moveTo(w * 0.58, h * 0.05); g.lineTo(w * 0.22, h * 0.55); g.lineTo(w * 0.47, h * 0.55); g.lineTo(w * 0.36, h * 0.95); g.lineTo(w * 0.8, h * 0.4); g.lineTo(w * 0.54, h * 0.4); g.lineTo(w * 0.7, h * 0.05); g.closePath();
    inkFill(g, gcol(it.col || 'yellow', 0), Math.min(w, h) * 0.06);
  },
  splat(g, w, h, it, rng) {
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.3, col = gcol(it.col || 'pink', 0);
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, rr = r * (0.8 + rng() * 0.5); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    g.fill();
    for (let i = 0; i < 12; i++) { const a = rng() * TAU, d = r * (1.1 + rng() * 0.6), rr = r * (0.05 + rng() * 0.12); g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr, 0, TAU); g.fill(); }
    if (it.wall) drips(g, cx - r * 0.7, cx + r * 0.7, cy + r * 0.6, col, rng, 4, h * 0.3, r * 0.12);
  },
  arrow(g, w, h, it, rng) {
    // chunky curved graffiti arrow pointing right (rotate the item to aim), with optional label
    const col = gcol(it.col || 'yellow', 0), lw = h * 0.07;
    g.save(); if (it.left) { g.translate(w, 0); g.scale(-1, 1); }
    g.beginPath();
    g.moveTo(w * 0.04, h * 0.62); g.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.62, h * 0.5); g.lineTo(w * 0.6, h * 0.3); g.lineTo(w * 0.96, h * 0.58); g.lineTo(w * 0.62, h * 0.9); g.lineTo(w * 0.63, h * 0.72);
    g.quadraticCurveTo(w * 0.32, h * 0.66, w * 0.06, h * 0.84); g.closePath();
    inkFill(g, col, lw);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = lw * 0.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.12, h * 0.64); g.quadraticCurveTo(w * 0.3, h * 0.52, w * 0.5, h * 0.55); g.stroke();
    g.restore();
    if (it.text) bubbleText(g, it.left ? w * 0.64 : w * 0.36, h * 0.3, { text: it.text, size: h * 0.42, c1: gcol(it.col2 || 'white', 0), c2: gcol(it.col2 || 'white', 1), inner: col, rot: 0.08 }, rng);
    drips(g, w * 0.2, w * 0.6, h * 0.75, col, rng, 2, h * 0.14, lw * 0.6);
  },
  site(g, w, h, it, rng) {
    // big site badge: spray circle + huge bubble letter + "SITE" ribbon
    const cx = w / 2, cy = h * 0.47, r = Math.min(w, h) * 0.43, col = it.col || (it.text === 'B' ? 'cyan' : 'orange');
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); inkFill(g, gcol(it.bg || 'white', 0), r * 0.07);
    g.beginPath(); g.arc(cx, cy, r * 0.84, 0, TAU); g.strokeStyle = gcol(col, 0); g.lineWidth = r * 0.08; g.setLineDash([r * 0.2, r * 0.1]); g.stroke(); g.setLineDash([]);
    bubbleText(g, cx, cy + r * 0.02, { text: it.text || 'A', size: r * 1.35, c1: gcol(col, 0), c2: gcol(col, 1), rot: 0, bounce: 0 }, rng);
    // ribbon
    const rw = r * 1.5, rh = r * 0.36, ry = cy + r * 0.78;
    g.beginPath(); g.moveTo(cx - rw / 2, ry - rh / 2); g.lineTo(cx + rw / 2, ry - rh / 2); g.lineTo(cx + rw / 2 - rh * 0.3, ry); g.lineTo(cx + rw / 2, ry + rh / 2); g.lineTo(cx - rw / 2, ry + rh / 2); g.lineTo(cx - rw / 2 + rh * 0.3, ry); g.closePath();
    inkFill(g, PAINT_INK, rh * 0.12, false);
    g.font = `${rh * 0.8}px ${FONT_BANG}`; g.fillStyle = gcol(col, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.label || 'BOMB SITE', cx, ry + rh * 0.04);
    drips(g, cx - r * 0.5, cx + r * 0.5, ry + rh * 0.45, PAINT_INK, rng, 3, h * 0.07, rh * 0.1);
    sparkle(g, cx + r * 0.92, cy - r * 0.8, r * 0.16); sparkle(g, cx - r * 0.95, cy - r * 0.55, r * 0.11, gcol('yellow'));
  },
  stencil(g, w, h, it, rng) {
    const col = gcol(it.col || 'white', 0), size = fitSize(g, it.text || 'NO RUNNING', FONT_BANG, h * 0.8, w * 0.92);
    g.font = `${size}px ${FONT_BANG}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = col; g.fillText(it.text || 'NO RUNNING', w / 2, h / 2);
    // stencil bridges + spray grain
    g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (let x = rng() * 20; x < w; x += size * 0.42) g.fillRect(x, 0, size * 0.05, h);
    g.restore();
    weather(g, 0, 0, w, h, rng, w * h / 90);
  },
  eyes(g, w, h, it, rng) {
    for (const s of [-1, 1]) {
      const cx = w / 2 + s * w * 0.22, cy = h / 2, rx = w * 0.2, ry = h * 0.4;
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); inkFill(g, '#ffffff', Math.min(w, h) * 0.06);
      g.fillStyle = PAINT_INK; g.beginPath(); g.ellipse(cx + rx * 0.3, cy + ry * 0.15, rx * 0.42, ry * 0.42, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + rx * 0.15, cy - ry * 0.05, rx * 0.12, 0, TAU); g.fill();
    }
  },
  skull(g, w, h, it, rng) {
    const cx = w / 2, cy = h * 0.42, r = Math.min(w, h) * 0.36, lw = r * 0.1;
    g.beginPath(); g.arc(cx, cy, r, Math.PI * 0.85, Math.PI * 0.15); g.lineTo(cx + r * 0.6, cy + r * 1.05); g.lineTo(cx - r * 0.6, cy + r * 1.05); g.closePath();
    inkFill(g, gcol(it.col || 'white', 0), lw);
    g.fillStyle = PAINT_INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * r * 0.38, cy + r * 0.05, r * 0.22, r * 0.26, 0, 0, TAU); g.fill(); }
    g.beginPath(); g.moveTo(cx, cy + r * 0.38); g.lineTo(cx - r * 0.1, cy + r * 0.55); g.lineTo(cx + r * 0.1, cy + r * 0.55); g.fill();
    g.strokeStyle = PAINT_INK; g.lineWidth = lw * 0.6; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * r * 0.17, cy + r * 0.78); g.lineTo(cx + i * r * 0.17, cy + r * 1.05); g.stroke(); }
    g.fillStyle = gcol('pink', 0); g.beginPath(); g.arc(cx + r * 0.78, cy - r * 0.7, r * 0.18, 0, TAU); g.fill(); g.stroke();
  },
  clock(g, w, h, it, rng) {
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.44;
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); inkFill(g, '#f4f1ea', r * 0.12, false);
    g.strokeStyle = PAINT_INK; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.lineWidth = r * (i % 3 ? 0.04 : 0.08); g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); g.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); g.stroke(); }
    g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + r * 0.35, cy - r * 0.2); g.stroke();
    g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - r * 0.05, cy - r * 0.7); g.stroke();
    g.fillStyle = gcol('red'); g.beginPath(); g.arc(cx, cy, r * 0.08, 0, TAU); g.fill();
  },
  // ---------- chalk (floor) ----------
  hopscotch(g, w, h, it, rng) {
    // w along the hop direction (right = forward)
    const s = h / 2, rows = [[1], [2], [3], [4, 5], [6], [7, 8], [9], [10]];
    let x = s * 0.15;
    g.font = `${s * 0.6}px ${FONT_MARK}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const r of rows) {
      if (r.length === 1) { chalkStroke(g, [[x, h / 2 - s / 2], [x + s, h / 2 - s / 2], [x + s, h / 2 + s / 2], [x, h / 2 + s / 2], [x, h / 2 - s / 2]], rng, s * 0.06); g.fillStyle = 'rgba(255,255,255,0.8)'; g.save(); g.translate(x + s / 2, h / 2); g.rotate(Math.PI / 2); g.fillText(r[0], 0, 0); g.restore(); }
      else for (let k = 0; k < 2; k++) { const y0 = k * s; chalkStroke(g, [[x, y0], [x + s, y0], [x + s, y0 + s], [x, y0 + s], [x, y0]], rng, s * 0.06); g.fillStyle = 'rgba(255,255,255,0.8)'; g.save(); g.translate(x + s / 2, y0 + s / 2); g.rotate(Math.PI / 2); g.fillText(r[k], 0, 0); g.restore(); }
      x += s;
    }
    chalkCircle(g, x + s * 0.55, h / 2, s * 0.45, rng, s * 0.06);
    g.fillStyle = gcol('pink', 0); g.globalAlpha = 0.8; g.save(); g.translate(x + s * 0.55, h / 2); g.rotate(Math.PI / 2); g.font = `${s * 0.32}px ${FONT_MARK}`; g.fillText('HOME', 0, 0); g.restore(); g.globalAlpha = 1;
  },
  chalk(g, w, h, it, rng) {
    // doodle sheet: sun, flower, stick kid, tic-tac-toe, "hi!"
    const u = Math.min(w / 4, h / 2), lw = u * 0.06;
    const sx = u * 0.6, sy = u * 0.6;
    chalkCircle(g, sx, sy, u * 0.28, rng, lw);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; chalkStroke(g, [[sx + Math.cos(a) * u * 0.38, sy + Math.sin(a) * u * 0.38], [sx + Math.cos(a) * u * 0.52, sy + Math.sin(a) * u * 0.52]], rng, lw, 'rgba(255,230,120,0.95)'); }
    // flower
    const fx = u * 1.7, fy = u * 1.3;
    chalkStroke(g, [[fx, fy], [fx, fy + u * 0.6]], rng, lw, 'rgba(150,240,140,0.95)');
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; chalkCircle(g, fx + Math.cos(a) * u * 0.16, fy + Math.sin(a) * u * 0.16, u * 0.1, rng, lw * 0.8); }
    // stick kid
    const kx = u * 2.8, ky = u * 0.55;
    chalkCircle(g, kx, ky, u * 0.16, rng, lw);
    chalkStroke(g, [[kx, ky + u * 0.16], [kx, ky + u * 0.7]], rng, lw); chalkStroke(g, [[kx - u * 0.3, ky + u * 0.35], [kx, ky + u * 0.3], [kx + u * 0.3, ky + u * 0.2]], rng, lw);
    chalkStroke(g, [[kx - u * 0.22, ky + u * 1.1], [kx, ky + u * 0.7], [kx + u * 0.22, ky + u * 1.1]], rng, lw);
    // tic tac toe
    const tx = u * 3.1, ty = u * 1.25, ts = u * 0.22;
    for (let i = 1; i <= 2; i++) { chalkStroke(g, [[tx + i * ts, ty], [tx + i * ts, ty + 3 * ts]], rng, lw * 0.8); chalkStroke(g, [[tx, ty + i * ts], [tx + 3 * ts, ty + i * ts]], rng, lw * 0.8); }
    chalkCircle(g, tx + ts * 0.5, ty + ts * 0.5, ts * 0.3, rng, lw * 0.7); chalkCircle(g, tx + ts * 1.5, ty + ts * 1.5, ts * 0.3, rng, lw * 0.7);
    chalkStroke(g, [[tx + ts * 2.2, ty + ts * 0.2], [tx + ts * 2.8, ty + ts * 0.8]], rng, lw * 0.7, 'rgba(255,150,200,0.95)'); chalkStroke(g, [[tx + ts * 2.8, ty + ts * 0.2], [tx + ts * 2.2, ty + ts * 0.8]], rng, lw * 0.7, 'rgba(255,150,200,0.95)');
    g.font = `${u * 0.42}px ${FONT_MARK}`; g.fillStyle = 'rgba(170,220,255,0.9)'; g.textAlign = 'left'; g.fillText(it.text || 'hi!', u * 0.4, u * 1.65);
  },
  target(g, w, h, it, rng) {
    // floor plant-zone stencil: dashed ring + X + letter
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.45, col = gcol(it.col || 'orange', 0);
    g.strokeStyle = col; g.lineWidth = r * 0.07; g.setLineDash([r * 0.22, r * 0.13]); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.setLineDash([]);
    g.lineWidth = r * 0.04; g.beginPath(); g.arc(cx, cy, r * 0.82, 0, TAU); g.stroke();
    g.font = `${r * 1.1}px ${FONT_BANG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(it.text || 'A', cx, cy + r * 0.05);
    weather(g, 0, 0, w, h, rng, w * h / 60);
  },
  sign(g, w, h, it, rng) {
    // painted wooden/metal sign board with cartoon lettering
    const bg = it.bg || '#1f3a5f', r = h * 0.18;
    rrect(g, 3, 3, w - 6, h - 6, r); g.fillStyle = bg; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.13)'; rrect(g, 3, 3, w - 6, (h - 6) * 0.45, r); g.fill();
    g.lineWidth = Math.max(4, h * 0.07); g.strokeStyle = PAINT_INK; rrect(g, 3, 3, w - 6, h - 6, r); g.stroke();
    g.lineWidth = Math.max(2, h * 0.03); g.strokeStyle = 'rgba(255,255,255,0.55)'; rrect(g, h * 0.12, h * 0.12, w - h * 0.24, h - h * 0.24, r * 0.6); g.stroke();
    const fs = fitSize(g, it.text, FONT_BANG, h * 0.66, w - h * 0.9);
    g.font = `${fs}px ${FONT_BANG}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = fs * 0.2; g.strokeStyle = PAINT_INK; g.strokeText(it.text, w / 2 + fs * 0.04, h / 2 + fs * 0.08);
    g.fillStyle = it.fg || '#ffd23f'; g.fillText(it.text, w / 2, h / 2 + fs * 0.04);
    g.fillStyle = PAINT_INK; for (const x of [h * 0.3, w - h * 0.3]) { g.beginPath(); g.arc(x, h / 2, Math.max(2.5, h * 0.05), 0, TAU); g.fill(); }
  },
  paint(g, w, h, it, rng) {
    // legacy 'paint' props (site letters, arrows) rendered as spray pieces
    const t = it.text || 'A', col = it.color || '#ffd23f';
    const size = Math.min(h * 0.7, w / Math.max(1.2, [...t].length * 0.6)) * (it.fs ? Math.min(1.2, it.fs / 160) : 1);
    bubbleText(g, w / 2, h / 2, { text: t, size, c1: col, c2: col, inner: '#ffffff', rot: 0.05, bounce: 0.03 }, rng);
  },
};
