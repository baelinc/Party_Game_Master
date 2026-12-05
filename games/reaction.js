'use strict';
const { randomInt } = require('crypto');
function create(room) {
  const s = { phase: 'setup', times: new Map(), early: new Set(), goAt: 0, round: 0, pts: [300, 200, 100], list: [] };
  let t1 = null, t2 = null;
  function finish() {
    clearTimeout(t1); clearTimeout(t2);
    s.list = [...s.times.entries()].sort((a, b) => a[1] - b[1]).map(([pid, ms]) => { const p = room.players.get(pid); return p ? { id: pid, name: p.name, ms } : null; }).filter(Boolean);
    s.list.slice(0, 3).forEach((x, i) => room.award(room.players.get(x.id), s.pts[i]));
    s.phase = 'results'; room.touch();
  }
  return {
    host() {
      return { phase: s.phase, round: s.round, list: s.list.slice(0, 10), responded: s.times.size, early: s.early.size, online: room.online(), count: s.list.length };
    },
    view(p) {
      const i = s.list.findIndex(x => x.id === p.id);
      return { phase: s.phase, round: s.round, early: s.early.has(p.id), my: s.times.get(p.id) || 0, rank: i + 1, of: s.list.length, best: s.list[0] ? s.list[0].ms : 0 };
    },
    onPlayer(p, a, d) {
      if (a !== 'tap') return;
      if (s.phase === 'wait') { s.early.add(p.id); room.touch(); return; }
      if (s.phase !== 'go' || s.early.has(p.id) || s.times.has(p.id)) return;
      let ms = +d.ms; const srv = Date.now() - s.goAt;
      if (!(ms >= 90 && ms <= 6000)) ms = srv;
      ms = Math.max(90, Math.min(ms, srv + 50));    // can't be faster than possible
      s.times.set(p.id, Math.round(ms));
      if (s.times.size + s.early.size >= room.online()) { clearTimeout(t2); t2 = setTimeout(finish, 400); }
      room.touch();
    },
    onHost(a) {
      switch (a) {
        case 'start': {
          clearTimeout(t1); clearTimeout(t2); s.times = new Map(); s.early = new Set(); s.list = []; s.round++; s.phase = 'wait';
          t1 = setTimeout(() => { s.phase = 'go'; s.goAt = Date.now(); room.touch(); t2 = setTimeout(finish, 4500); }, 2500 + randomInt(4500));
          break;
        }
        case 'cancel': clearTimeout(t1); clearTimeout(t2); s.phase = 'setup'; break;
        case 'reset': clearTimeout(t1); clearTimeout(t2); s.phase = 'setup'; s.round = 0; break;
      }
    },
    destroy() { clearTimeout(t1); clearTimeout(t2); },
  };
}
module.exports = { id: 'reaction', name: 'Lightning Reflexes', icon: '⚡', cat: 'Action', blurb: 'Wait for green, then tap! Fastest reaction time wins; jump the gun and you\'re out of the round.', create };
