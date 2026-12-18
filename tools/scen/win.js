const { fakeClock, startMatch } = require('./lib');
module.exports = async ({ page, ev, shot, wait, log }) => {
  await wait(1000);
  await startMatch(page, ev, 'snd', 'portables');
  await ev(() => { RECESS_DEBUG.Intro.t = 99; RECESS_DEBUG.tick(1/30); });
  await ev(() => { RECESS_DEBUG.celebrateRound(true, 'ROUND WON!', 'ENEMIES ELIMINATED · ★ MVP Player — 3 eliminations'); });
  await wait(900); await shot('w1_round');
  await ev(() => { RECESS_DEBUG.celebrateRound(false, 'ROUND LOST', 'THE BOMB WAS DEFUSED', '#8fa3c7'); });
  await wait(900); await shot('w2_lost');
  await ev(() => { RECESS_DEBUG.G.match.state = 'ended'; RECESS_DEBUG.celebrateMatch(true, 'VICTORY!', '7 – 3 · TOP OF THE CLASS'); });
  await wait(1500); await shot('w3_match');
};
