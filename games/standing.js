'use strict';
const { randomInt } = require('crypto');
// Last One Standing: pick a side each round; wrong side (or the crowd's choice) is eliminated until winner(s) remain.
function create(room) {
  const s = { phase: 'setup', mode: 'coin', labels: ['Heads', 'Tails'], alive: new Set(), started: 0, round: 0, picks: new Map(), result: -1, counts: [0, 0], elim: 0, note: '', secs: 10, endsAt: 0, target: 1, winners: [], autoNext: true };
  let timer = null, auto = null;
  const nm = pid => (room.players.get(pid) || {}).name || '?';
  function startRound() {
    clearTimeout(auto); s.round++; s.phase = 'pick'; s.picks = new Map(); s.result = -1; s.note = ''; s.endsAt = Date.now() + s.secs * 1000;
    clearTimeout(timer); timer = setTimeout(resolve, s.secs * 1000 + 300);
  }
  function resolve() {
    if (s.phase !== 'pick') return; clearTimeout(timer);
    const before = [...s.alive];
    const c = [0, 0]; for (const pid of before) { const pk = s.picks.get(pid); if (pk !== undefined) c[pk]++; }
    s.counts = c; let keep;
    if (s.mode === 'coin') { s.result = randomInt(2); keep = before.filter(pid => s.picks.get(pid) === s.result); }
    else {
      const small = c[0] <= c[1] ? 0 : 1, big = 1 - small;
      if (c[0] === c[1] || c[small] === 0) { s.result = -1; keep = before.filter(pid => s.picks.has(pid)); s.note = 'Even split – everyone who picked survives!'; }
      else { s.result = s.mode === 'minority' ? small : big; keep = before.filter(pid => s.picks.get(pid) === s.result); }
    }
    if (!keep.length) { keep = before; s.note = 'Everyone was out – round replayed, everyone survives!'; }
    s.elim = before.length - keep.length; s.alive = new Set(keep);
    s.phase = 'reveal';
    if (s.alive.size <= s.target) {
      s.winners = [...s.alive]; s.phase = 'winner';
      for (const pid of s.winners) room.award(room.players.get(pid), 500);
    } else if (s.autoNext) auto = setTimeout(() => { startRound(); room.touch(); }, 6000);
    room.touch();
  }
  return {
    host() {
      return { phase: s.phase, mode: s.mode, labels: s.labels, round: s.round, alive: s.alive.size, started: s.started, result: s.result, counts: s.counts, elim: s.elim, note: s.note, endsAt: s.endsAt, picked: s.picks.size, secs: s.secs, target: s.target, autoNext: s.autoNext, winners: s.phase === 'winner' ? s.winners.slice(0, 12).map(nm) : [], online: room.online() };
    },
    view(p) {
      return { phase: s.phase, mode: s.mode, labels: s.labels, round: s.round, alive: s.alive.has(p.id), left: s.alive.size, my: s.picks.has(p.id) ? s.picks.get(p.id) : -1, result: s.result, endsAt: s.endsAt, note: s.note, won: s.phase === 'winner' && s.winners.includes(p.id), played: s.phase !== 'setup' && s.round > 0 };
    },
    onPlayer(p, a, d) { if (a === 'pick' && s.phase === 'pick' && s.alive.has(p.id) && (d.c === 0 || d.c === 1)) { s.picks.set(p.id, d.c); if (s.picks.size >= [...s.alive].filter(x => (room.players.get(x) || {}).online).length) { clearTimeout(timer); timer = setTimeout(resolve, 700); } room.touch(); } },
    onHost(a, d) {
      switch (a) {
        case 'cfg':
          if ('mode' in d && ['coin', 'minority', 'majority'].includes(d.mode)) s.mode = d.mode;
          if ('secs' in d) s.secs = Math.max(3, Math.min(60, +d.secs || 10));
          if ('target' in d) s.target = Math.max(1, Math.min(50, +d.target || 1));
          if ('autoNext' in d) s.autoNext = !!d.autoNext;
          if (Array.isArray(d.labels)) s.labels = [String(d.labels[0] || 'Heads').slice(0, 20), String(d.labels[1] || 'Tails').slice(0, 20)];
          break;
        case 'start': s.alive = new Set(room.onlinePlayers().map(p => p.id)); s.started = s.alive.size; if (s.started < 2) { s.alive = new Set(); return room.hostToast('Need at least 2 connected players.'); } s.round = 0; s.winners = []; startRound(); break;
        case 'next': startRound(); break;
        case 'now': resolve(); break;
        case 'reset': clearTimeout(timer); clearTimeout(auto); s.phase = 'setup'; s.alive = new Set(); s.round = 0; break;
      }
    },
    destroy() { clearTimeout(timer); clearTimeout(auto); },
  };
}
module.exports = { id: 'standing', name: 'Heads or Tails', icon: '🪙', cat: 'Crowd', blurb: 'Everyone picks Heads or Tails, the coin flips, wrong side is out. Keep flipping until ONE person is left. (Also has minority/majority modes.)', create };
