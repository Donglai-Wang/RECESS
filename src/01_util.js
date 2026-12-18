'use strict';
// ============================================================
//  RECESS — util.js : math helpers, settings, small utilities
// ============================================================
const VERSION = '2.0.0';
const NET_PROTO = 5; // bump when the wire format changes
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
const smooth = t => t * t * (3 - 2 * t);
const r2 = v => Math.round(v * 100) / 100;
const r3 = v => Math.round(v * 1000) / 1000;
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
const $ = id => document.getElementById(id);
const now = () => performance.now() / 1000;
const V3 = THREE.Vector3;
const _v1 = new V3(), _v2 = new V3(), _v3 = new V3(), _q1 = new THREE.Quaternion(), _e1 = new THREE.Euler(0, 0, 0, 'YXZ');

// Critically-damped-ish spring used everywhere for game feel
class Spring {
  constructor(k = 120, d = 14) { this.k = k; this.d = d; this.x = 0; this.v = 0; }
  update(dt, target = 0) {
    const steps = Math.ceil(dt / (1 / 120));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) { const f = -this.k * (this.x - target) - this.d * this.v; this.v += f * h; this.x += this.v * h; }
    return this.x;
  }
  kick(v) { this.v += v; }
}

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function cleanName(s) { s = String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16); return s || 'Player'; }
function hexCss(c) { return '#' + (((+c) >>> 0) & 0xffffff).toString(16).padStart(6, '0'); }
// write innerHTML/textContent only when it changed (avoids per-frame layout work)
function setHTML(el, h) { if (typeof el === 'string') el = $(el); if (el._h !== h) { el._h = h; el.innerHTML = h; } }
function setText(el, t) { if (typeof el === 'string') el = $(el); if (el._t !== t) { el._t = t; el.textContent = t; } }
function cleanCol(c, def) { c = +c; return Number.isFinite(c) ? (c >>> 0) & 0xffffff : def; }
const hasOwn = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
// readable text colour for a jersey (lift very dark colours)
function nameCss(c) { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; const l = 0.3 * r + 0.59 * g + 0.11 * b; if (l > 90) return hexCss(c); const k = 90 / Math.max(l, 1) + 0.6; return 'rgb(' + [r, g, b].map(v => Math.min(255, Math.round(v * k + 60))).join(',') + ')'; }

// ---------------- settings ----------------
const DEFAULT_SETTINGS = {
  name: '', color: 0, hat: 0, primary: 'ar',
  sens: 1.0, adsSens: 0.8, fov: 90, invertY: false,
  quality: 'auto', renderScale: 1.0, volume: 0.8,
  gore: 'full', dmgNumbers: true, showFps: false, viewBob: 1.0, fullscreen: true, skin: -1, music: 0.6,
  hostBots: 6, hostDiff: 1, hostScore: 30, hostTime: 10,
  xhColor: '#ffffff', xhSize: 1, fbVol: 1, outlines: true, spray: 0, knife: 'shank', kskin: 'none',
};
const SETTINGS = Object.assign({}, DEFAULT_SETTINGS);
try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem('recess_settings') || '{}')); } catch (e) { }
function saveSettings() { try { localStorage.setItem('recess_settings', JSON.stringify(SETTINGS)); } catch (e) { } }

// ---------------- cosmetics ----------------
const JERSEYS = [0xff5a4e, 0xffb627, 0x2ec4b6, 0x3a86ff, 0x8f5cff, 0xff6fb5, 0x7bd148, 0xf4f1ea, 0x2b2d42, 0xff8c42, 0x00b4d8, 0xc1121f];
const SKINS = [0xf2c7a5, 0xe0a982, 0xc68863, 0x8d5a3b, 0x5c3a24, 0xffd9b8];
const HATS = ['None', 'Cap', 'Beanie', 'Headband', 'Helmet', 'Crown', 'Horns', 'Halo'];
const BOT_NAMES = ['Hall Monitor', 'Lunch Lady', 'Substitute', 'Pop Quiz', 'Detention', 'Coach Dave', 'Class Clown', 'Teacher\'s Pet', 'Hot Lunch', 'Fire Drill', 'Late Pass', 'Mystery Meat', 'Snow Day', 'Bus Driver', 'Janitor Joe'];

// Room code alphabet without confusable characters
const CODE_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function makeCode(n = 5) { let s = ''; for (let i = 0; i < n; i++) s += CODE_ALPHA[Math.floor(Math.random() * CODE_ALPHA.length)]; return s; }

// Tiny event-free timer list (for delayed actions in game time)
class Timers {
  constructor() { this.list = []; }
  after(t, fn) { this.list.push({ t, fn }); }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) { const e = this.list[i]; e.t -= dt; if (e.t <= 0) { this.list.splice(i, 1); e.fn(); } }
  }
  clear() { this.list.length = 0; }
}
