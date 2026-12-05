'use strict';
// "Closest guess": jelly beans in a jar, price is right, how tall is..., etc.
function create(room) {
  const s = { phase: 'setup', q: '', unit: '', answer: null, rule: 'closest', guesses: new Map(), result: null, award: 200 };
  const nm = pid => (room.players.get(pid) || {}).name || '?';
  function compute() {
    let arr = [...s.guesses.entries()].map(([pid, g]) => ({ pid, v: g.v, t: g.t, diff: Math.abs(g.v - s.answer), over: g.v > s.answer }));
    if (s.rule === 'under') { const u = arr.filter(x => !x.over); arr = u.length ? u : arr; }
    arr.sort((a, b) => a.diff - b.diff || a.t - b.t);
    s.result = arr.slice(0, 10).map((x, i) => ({ rank: i + 1, pid: x.pid, name: nm(x.pid), v: x.v, diff: x.diff, over: x.over }));
    return arr;
  }
  return {
    host() {
      const r = s.phase === 'revealed' ? { answer: s.answer, list: s.result, rule: s.rule } : null;
      return { phase: s.phase, q: s.q, unit: s.unit, rule: s.rule, count: s.guesses.size, online: room.online(), result: r, award: s.award };
    },
    view(p) {
      const g = s.guesses.get(p.id); const v = { phase: s.phase, q: s.q, unit: s.unit, my: g ? g.v : null, rule: s.rule };
      if (s.phase === 'revealed') { v.answer = s.answer; const i = s.result.findIndex(x => x.pid === p.id); v.rank = i >= 0 ? i + 1 : 0; if (g) v.diff = Math.abs(g.v - s.answer); v.top = s.result.slice(0, 3).map(x => x.name); }
      return v;
    },
    onPlayer(p, a, d) {
      if (a !== 'guess' || s.phase !== 'open') return;
      const v = parseFloat(String(d.v).replace(/,/g, '')); if (!isFinite(v)) return room.toast(p, 'Enter a number');
      s.guesses.set(p.id, { v, t: Date.now() }); room.toast(p, 'Guess saved: ' + v);
    },
    onHost(a, d) {
      switch (a) {
        case 'open': {
          const ans = parseFloat(String(d.answer).replace(/,/g, ''));
          if (!String(d.q || '').trim() || !isFinite(ans)) return room.hostToast('Enter a question and the correct numeric answer.');
          s.q = String(d.q).trim().slice(0, 200); s.unit = String(d.unit || '').slice(0, 20); s.answer = ans; s.rule = d.rule === 'under' ? 'under' : 'closest';
          s.award = Math.max(0, +d.award || 0); s.guesses = new Map(); s.result = null; s.phase = 'open'; break;
        }
        case 'lock': s.phase = 'locked'; break;
        case 'reopen': s.phase = 'open'; break;
        case 'reveal': {
          const arr = compute(); s.phase = 'revealed';
          if (arr.length && s.award) room.award(room.players.get(s.result[0].pid), s.award);
          break;
        }
        case 'reset': s.phase = 'setup'; s.guesses = new Map(); s.result = null; break;
      }
    },
  };
}
module.exports = { id: 'guess', name: 'Closest Guess', icon: '🎯', cat: 'Crowd', blurb: 'Jelly beans in the jar, price is right, how many…? Everyone guesses a number; closest (or closest without going over) wins.', create };
