module.exports = async ({ ev, wait, log }) => {
  await wait(2500);
  log(JSON.stringify(await ev(() => {
    const S = RECESS_DEBUG.Sfx, out = {};
    for (const n of ['hit_head', 'hit_body', 'headshot', 'kill_1']) {
      const b = S.buffers[n]; if (!b) { out[n] = 'missing'; continue; }
      const d = b.getChannelData(0), sr = b.sampleRate, N = 2048, start = 0;
      // crude DFT energy split: <500Hz, 500-2000, >2000
      let lo = 0, mid = 0, hi = 0;
      for (let f = 50; f < 8000; f += 50) { let re = 0, im = 0; for (let i = 0; i < Math.min(N, d.length); i++) { const a = 2 * Math.PI * f * i / sr; re += d[start + i] * Math.cos(a); im -= d[start + i] * Math.sin(a); } const e = re * re + im * im; if (f < 500) lo += e; else if (f < 2000) mid += e; else hi += e; }
      const t = lo + mid + hi; out[n] = { dur: +b.duration.toFixed(2), low: +(lo / t).toFixed(2), mid: +(mid / t).toFixed(2), high: +(hi / t).toFixed(2) };
    }
    return out;
  })));
};
