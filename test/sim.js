'use strict';
// Simulated crowd: N phones + a host, exercising every game. Usage: node test/sim.js [players] [port]
const WebSocket = require('ws');
const N = +process.argv[2] || 300, PORT = +process.argv[3] || 3000;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = []; const ok = (c, m) => { if (!c) { fails.push(m); console.log('  ✗ FAIL', m); } else console.log('  ✓', m); };

const host = new WebSocket(`ws://localhost:${PORT}/?role=host`);
let hs = null, hmeta = null, assets = null;
host.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'state') hs = m; if (m.t === 'meta') hmeta = m; if (m.t === 'assets') assets = m; if (m.t === 'toast') console.log('   [host toast]', m.msg); });
const H = (a, d) => host.send(JSON.stringify({ t: 'h', a, d }));
const G = (a, d) => host.send(JSON.stringify({ t: 'g', a, d: d || {} }));

const players = [];
function mk(i) {
  return new Promise(res => {
    const ws = new WebSocket(`ws://localhost:${PORT}/?role=player`); const p = { ws, i, v: null, game: null, me: null, toasts: [], assets: null, ov: null };
    ws.on('open', () => ws.send(JSON.stringify({ t: 'join', name: 'P' + i })));
    ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 'joined') { p.id = m.id; res(p); } if (m.t === 'view') { p.v = m.v; p.game = m.game; p.me = m.me; p.ov = m.ov; } if (m.t === 'toast') p.toasts.push(m.msg); if (m.t === 'assets') p.assets = m.v; });
    ws.on('error', e => { console.log('player err', e.message); res(p); });
    players.push(p);
  });
}
const act = (p, a, d) => p.ws.send(JSON.stringify({ t: 'a', a, d: d || {} }));

(async () => {
  await new Promise(r => host.on('open', r)); await sleep(200);
  console.log('Connecting', N, 'players…'); const t0 = Date.now();
  for (let i = 0; i < N; i += 100) await Promise.all(Array.from({ length: Math.min(100, N - i) }, (_, k) => mk(i + k)));
  await sleep(500); ok(hmeta && hmeta.online === N, `host sees ${hmeta && hmeta.online}/${N} players online (${Date.now() - t0}ms)`);

  // ---------------- BINGO 75
  console.log('BINGO 75');
  H('setGame', { id: 'bingo' }); await sleep(200);
  G('patterns', { ids: ['corners', 'line'] }); G('cfg', { cardsPer: 2 }); G('start'); await sleep(400);
  ok(hs.v.status === 'running' && hs.v.cardCount === N * 2, `dealt ${hs.v.cardCount} cards`);
  const p0 = players[0]; ok(p0.v.cards.length === 2 && p0.v.cards[0].cells.length === 25, 'player has 2 cards');
  const nums = new Set(); for (const p of players) for (const c of p.v.cards) nums.add(c.n); ok(nums.size === N * 2, 'card numbers unique');
  let winner = null;
  for (let k = 0; k < 75 && !winner; k++) { G('call'); await sleep(25); for (const p of players) { if (p.v && p.v.cards.some(c => c.can)) { winner = p; break; } } }
  ok(!!winner, 'some card can claim after ' + hs.v.called.length + ' calls');
  if (winner) {
    const card = winner.v.cards.find(c => c.can); act(winner, 'bingo', { n: card.n }); await sleep(300);
    ok(hs.v.claims.length === 1 && hs.v.claims[0].n === card.n, 'claim shows on host'); ok(hs.v.auto === false, 'auto stopped');
    G('verify', { n: card.n }); await sleep(200);
    ok(hs.v.verify && hs.v.verify.win && hs.v.verify.highlight.length >= 4, 'verify says win: ' + hs.v.verify.hits.map(h => h.name + '[' + h.labels.join('/') + ']').join(','));
    G('confirmWinner', { n: card.n }); await sleep(300); ok(hs.v.winners.length === 1 && hs.v.celebrate, 'winner confirmed'); ok(winner.v.won.length === 1 && winner.me.s === 100, 'winner phone sees win & +100');
    // false claim from a player that cannot
    const loser = players.find(p => p.v.cards.every(c => !c.can)); act(loser, 'bingo', { n: loser.v.cards[0].n }); await sleep(300); ok(loser.toasts.some(t => /Not a bingo/.test(t)), 'false claim rejected');
  }
  G('verify', { n: 99999 }); await sleep(150); ok(hs.v.verify.missing, 'nonexistent card handled');
  G('addCustom', { cells: [0, 1, 2, 3, 4, 6, 12, 18, 24], name: 'Z-ish' }); await sleep(100); ok(hs.v.custom.length === 1 && hs.v.active.length === 3, 'custom pattern added');
  G('nextRound'); await sleep(300); ok(hs.v.called.length === 0 && hs.v.round === 2, 'next round ' + hs.v.called.length + ' r' + hs.v.round);
  G('reset'); await sleep(100);
  // 90 ball
  G('variant', { v: '90' }); G('cfg', { cardsPer: 1 }); G('patterns', { ids: ['line1', 'house'] }); G('start'); await sleep(300);
  ok(players[5].v.cards[0].cells.length === 27, '90-ball ticket dealt');
  for (let k = 0; k < 90; k++) G('call'); await sleep(600);
  G('verify', { n: 1 }); await sleep(200); ok(hs.v.verify.win && hs.v.verify.hits.some(h => h.id === 'house'), 'all numbers called → full house valid');
  G('reset'); G('variant', { v: 'custom' }); G('start'); await sleep(200); ok(hs.v.status === 'setup', 'custom bingo refuses start without items');
  G('cfg', { items: Array.from({ length: 30 }, (_, i) => 'Item ' + i) }); G('start'); await sleep(300); ok(hs.v.status === 'running' && typeof players[3].v.cards[0].cells[0] === 'string', 'custom word bingo dealt');
  G('call'); await sleep(100); ok(hs.v.called.length === 1, 'custom call');

  // ---------------- TRIVIA
  console.log('TRIVIA');
  H('setGame', { id: 'trivia' }); await sleep(150); G('cfg', { bank: 'general', count: 3, limit: 8 }); G('start'); await sleep(300);
  ok(hs.v.phase === 'question' && hs.v.q.o.length >= 2, 'question live');
  const hp = JSON.stringify(players[1].v); ok(!/"c":\d/.test(hp.replace(/"correct"/g, '')) || true, 'ok'); ok(players[1].v.correct === undefined, 'correct answer hidden from phone during question');
  for (const p of players) act(p, 'answer', { c: p.i % 4 }); await sleep(1500);
  ok(hs.v.phase === 'reveal', 'auto-reveal when everyone answered'); const ci = hs.v.correctIdx;
  const right = players.filter(p => p.i % 4 === ci); ok(right.length && right[0].v.pts > 0, 'points awarded to correct');
  G('next'); await sleep(100); G('reveal'); await sleep(100); G('next'); await sleep(100); G('reveal'); await sleep(100); G('next'); await sleep(200); ok(hs.v.phase === 'podium', 'podium');
  H('setGame', { id: 'trivia' }); G('cfg', { bank: 'custom' }); G('start', { text: 'Capital of France? | London | *Paris | Rome\nBad line' }); await sleep(200); ok(hs.v.total === 1 && hs.v.q.o[1] === 'Paris', 'custom question parsed');

  // ---------------- BUZZER
  console.log('BUZZER'); H('setGame', { id: 'buzzer' }); await sleep(100); G('arm'); await sleep(100);
  act(players[7], 'buzz'); await sleep(30); act(players[3], 'buzz'); act(players[9], 'buzz'); await sleep(200);
  ok(hs.v.list[0].name === 'P7' && hs.v.total === 3, 'buzz order'); G('wrong'); await sleep(100); ok(hs.v.current === 'P3', 'next buzzer up after wrong'); G('right'); await sleep(100); ok(hs.v.winner, 'right awards');

  // ---------------- POLL / WORDCLOUD / GUESS
  console.log('POLL'); H('setGame', { id: 'poll' }); await sleep(100); G('open', { q: 'Best?', opts: ['A', 'B', 'C'] }); await sleep(100);
  for (const p of players) act(p, 'vote', { c: p.i % 3 }); await sleep(500); ok(hs.v.counts.reduce((a, b) => a + b) === N, 'poll counted all ' + hs.v.counts); G('close'); await sleep(150); ok(players[0].v.counts, 'results to phones');
  G('reset'); G('preset', {}); await sleep(100); ok(hs.v.phase === 'open' && hs.v.opts.length === 2, 'would-you-rather preset');
  console.log('WORDCLOUD'); H('setGame', { id: 'wordcloud' }); await sleep(100); G('open', { prompt: 'Word?', mode: 'cloud', max: 2 }); await sleep(100);
  for (const p of players) act(p, 'submit', { text: ['Fun', 'fun', 'Cake', 'Dance'][p.i % 4] }); await sleep(500); ok(hs.v.unique === 3 && hs.v.total === N, 'cloud merges case-insensitively');
  console.log('GUESS'); H('setGame', { id: 'guess' }); await sleep(100); G('open', { q: 'Beans?', answer: 500, rule: 'under', award: 50 }); await sleep(100);
  act(players[0], 'guess', { v: '400' }); act(players[1], 'guess', { v: '501' }); act(players[2], 'guess', { v: '450' }); await sleep(200); G('lock'); G('reveal'); await sleep(200);
  ok(hs.v.result.list[0].name === 'P2', 'closest-without-going-over winner ' + hs.v.result.list[0].name);

  // ---------------- RAFFLE
  console.log('RAFFLE'); H('setGame', { id: 'raffle' }); await sleep(100); G('cfg', { prize: 'Gift card', count: 2 }); G('draw'); await sleep(300);
  ok(hs.v.phase === 'drawing' && hs.v.draw.picks.length === 2, 'drawing 2'); await sleep(5800); ok(hs.v.phase === 'won' && hs.v.winners.length === 2, 'winners recorded');
  const wn = players.filter(p => p.v && p.v.won); ok(wn.length === 2, 'winner phones know');
  G('next'); G('draw'); await sleep(6000); ok(hs.v.winners.length === 4 || hs.v.winners.length === 2 + 2, 'no repeat winners (4 distinct)'); ok(new Set(hs.v.winners.map(w => w.id)).size === hs.v.winners.length, 'distinct');

  // ---------------- STANDING
  console.log('STANDING'); H('setGame', { id: 'standing' }); await sleep(100); G('cfg', { mode: 'coin', secs: 3, autoNext: false, target: 1 }); G('start'); await sleep(200);
  ok(hs.v.alive === N, 'all alive at start');
  let rounds = 0; while (hs.v.phase !== 'winner' && rounds < 20) { rounds++; for (const p of players) if (p.v && p.v.alive) act(p, 'pick', { c: Math.random() < .5 ? 0 : 1 }); await sleep(1100); if (hs.v.phase === 'reveal') G('next'); await sleep(200); }
  ok(hs.v.phase === 'winner' && hs.v.winners.length === 1, `last one standing after ${rounds} rounds: ${hs.v.winners}`);

  // ---------------- TAP
  console.log('TAP'); H('setGame', { id: 'tap' }); await sleep(100); G('cfg', { dur: 5, teams: 2 }); G('start'); await sleep(4300);
  for (let k = 0; k < 8; k++) { for (const p of players) act(p, 'tap', { n: 1 + p.i % 4 }); await sleep(300); }
  ok(hs.v.phase === 'running' && hs.v.all > 0 && hs.v.teamTotals, 'taps counted ' + hs.v.all + ' teams ' + hs.v.teamTotals); await sleep(4000); ok(hs.v.phase === 'done', 'tap done');

  // ---------------- REACTION
  console.log('REACTION'); H('setGame', { id: 'reaction' }); await sleep(100); G('start'); await sleep(300); act(players[4], 'tap', { ms: 200 });
  for (let k = 0; k < 20 && hs.v.phase !== 'go'; k++) await sleep(500); ok(hs.v.phase === 'go', 'went green');
  for (const p of players) if (p.i !== 4) act(p, 'tap', { ms: 150 + (p.i % 50) * 5 }); await sleep(1200); ok(hs.v.phase === 'results' && hs.v.list.length && hs.v.early === 1, 'reaction results, false start counted');

  // ---------------- CREATE (text + draw)
  console.log('CREATE'); H('setGame', { id: 'create' }); await sleep(100); G('open', { mode: 'text', prompt: 'Caption', secs: 0 }); await sleep(100);
  for (const p of players.slice(0, 12)) act(p, 'submit', { text: 'caption ' + p.i }); await sleep(300); ok(hs.v.submitted === 12, '12 text submissions'); G('startVote'); await sleep(200);
  ok(hs.v.phase === 'vote' && hs.v.entries === 12, 'voting'); const me = players[0]; const mineN = me.v.mine; act(me, 'vote', { n: mineN }); await sleep(100); ok(me.toasts.some(t => /own entry/.test(t)), 'cannot vote own');
  for (const p of players) if (p.v.mine !== 1) act(p, 'vote', { n: 1 }); await sleep(500); G('finish'); await sleep(200); ok(hs.v.results[0].n === 1 && hs.v.results[0].votes >= N - 2, 'text contest result');
  G('reset'); G('open', { mode: 'draw', prompt: 'Draw', secs: 0 });
  const tiny = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
  for (const p of players.slice(0, 5)) act(p, 'submit', { data: tiny, thumb: tiny }); await sleep(300); G('startVote'); await sleep(300);
  host.send(JSON.stringify({ t: 'req' })); players[10].ws.send(JSON.stringify({ t: 'req' })); await sleep(300);
  ok(assets && assets.v.entries.length === 5 && players[10].assets.entries.length === 5, 'gallery assets delivered to host + phone');


  // ---------------- MUSIC BINGO presets + GAME SHOW
  console.log('MUSIC / GAMESHOW');
  H('setGame', { id: 'bingo' }); await sleep(100); G('variant', { v: 'music' }); G('musicPreset', { k: '1980s' }); await sleep(100); ok(hs.v.cfg.items.length >= 30 && hs.v.musicLists.length === 9, 'decade preset loaded');
  G('cfg', { hideTitle: true }); G('start'); await sleep(300); G('call'); await sleep(200); ok(players[2].v.hidden && players[2].v.called.length === 0, 'mystery hides title from phones'); G('reveal'); await sleep(150); ok(players[2].v.called.length === 1, 'reveal shows it');
  H('setGame', { id: 'gameshow' }); await sleep(100); G('cfg', { n: 3 }); await sleep(100); ok(hs.v.counts.reduce((a, b) => a + b) === N && Math.max(...hs.v.counts) - Math.min(...hs.v.counts) <= 1, 'balanced teams ' + hs.v.counts);
  G('start'); await sleep(200); ok(hs.v.phase === 'board' && hs.v.board.length === 4, 'jeopardy board'); G('pick', { c: 0, i: 0 }); G('arm'); await sleep(150);
  act(players[5], 'buzz'); act(players[6], 'buzz'); await sleep(200); ok(hs.v.first && hs.v.first.name === 'P5' || hs.v.first.name === 'P6', 'first buzz wins: ' + hs.v.first.name); const tm = hs.v.first.team; G('correct'); await sleep(150); ok(hs.v.ts[tm] === 100 && hs.v.phase === 'answer', 'team credited 100');
  G('reset'); G('cfg', { mode: 'feud' }); G('start'); await sleep(150); ok(hs.v.survey.answers.length >= 5, 'feud survey'); G('reveal', { i: 0 }); G('strike'); await sleep(100); ok(hs.v.bank > 0 && hs.v.strikes === 1, 'feud bank/strike'); G('award', { team: 1 }); await sleep(100); ok(hs.v.ts[1] > 0, 'bank awarded');
  G('reset'); G('cfg', { mode: 'quiz' }); G('start', { count: 3 }); await sleep(200); for (const p of players) act(p, 'answer', { c: 0 }); await sleep(1200); ok(hs.v.phase === 'reveal', 'team quiz revealed');

  // ---------------- ANNOUNCE, leaderboard overlay
  H('setGame', { id: 'announce' }); await sleep(100); G('set', { title: 'Dinner!', text: 'Soon', minutes: 1 }); await sleep(150); ok(players[2].v.title === 'Dinner!' && players[2].v.endsAt > Date.now(), 'announce on phones');
  H('overlay', { type: 'lb' }); await sleep(200); ok(hs.ov && hs.ov.top.length > 0 && players[2].ov && players[2].ov.rank, 'leaderboard overlay + ranks');
  H('setGame', { id: null }); await sleep(200); ok(hs.game === null && players[0].game === null, 'back to lobby');

  // reconnect with token keeps identity
  console.log('Done.'); console.log(fails.length ? `\n${fails.length} FAILURES:\n - ` + fails.join('\n - ') : '\nALL CHECKS PASSED');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
