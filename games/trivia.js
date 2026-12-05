'use strict';
const { randomInt } = require('crypto');
const bank = require('./trivia-data.js');

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// "Question | A | *B (correct) | C | D"  or  "Question | A | B | C | D | 2"
function parseQuestions(text) {
  const out = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const parts = line.split('|').map(x => x.trim()).filter((x, i) => i === 0 || x !== '');
    if (parts.length < 3) continue;
    const q = parts[0]; let opts = parts.slice(1), c = -1;
    const star = opts.findIndex(o => o.startsWith('*'));
    if (star >= 0) { c = star; opts = opts.map(o => o.replace(/^\*\s*/, '')); }
    else {
      const last = opts[opts.length - 1];
      if (/^[1-6A-Fa-f]$/.test(last) && opts.length >= 3) { c = /\d/.test(last) ? +last - 1 : last.toUpperCase().charCodeAt(0) - 65; opts = opts.slice(0, -1); }
    }
    opts = opts.slice(0, 6);
    if (c < 0 || c >= opts.length || opts.length < 2) continue;
    out.push({ q: q.slice(0, 200), o: opts.map(o => o.slice(0, 80)), c });
  }
  return out;
}

function create(room) {
  const s = { phase: 'setup', qs: [], idx: -1, limit: 20, bank: 'general', count: 10, shuffleQ: true, answers: new Map(), gs: new Map(), streak: new Map(), endsAt: 0, startedAt: 0, autoNext: false, counts: [], lastPts: new Map() };
  let timer = null, autoTimer = null;

  const cur = () => s.qs[s.idx];
  function startQ() {
    s.phase = 'question'; s.answers = new Map(); s.counts = []; s.lastPts = new Map();
    s.startedAt = Date.now(); s.endsAt = s.startedAt + s.limit * 1000;
    clearTimeout(timer); timer = setTimeout(reveal, s.limit * 1000 + 250);
  }
  function reveal() {
    if (s.phase !== 'question') return;
    clearTimeout(timer);
    const q = cur(); s.counts = q.o.map(() => 0);
    for (const [pid, a] of s.answers) {
      s.counts[a.c]++;
      const p = room.players.get(pid); if (!p) continue;
      if (a.c === q.c) {
        const frac = Math.min(1, (a.t - s.startedAt) / (s.limit * 1000));
        const st = (s.streak.get(pid) || 0) + 1; s.streak.set(pid, st);
        const pts = Math.round(1000 * (1 - frac / 2)) + Math.min(st - 1, 5) * 50;
        s.lastPts.set(pid, pts); s.gs.set(pid, (s.gs.get(pid) || 0) + pts); room.award(p, pts);
      } else { s.streak.set(pid, 0); s.lastPts.set(pid, 0); }
    }
    for (const p of room.players.values()) if (!s.answers.has(p.id)) { s.streak.set(p.id, 0); s.lastPts.set(p.id, 0); }
    s.phase = 'reveal'; room.touch();
    if (s.autoNext) autoTimer = setTimeout(() => { next(); room.touch(); }, 7000);
  }
  function next() {
    clearTimeout(autoTimer);
    if (s.idx + 1 >= s.qs.length) { s.phase = 'podium'; return; }
    s.idx++; startQ();
  }
  const ranking = () => [...s.gs.entries()].sort((a, b) => b[1] - a[1]).map(([pid, pts]) => { const p = room.players.get(pid); return p ? [p.name, pts, p.num] : null; }).filter(Boolean);
  const rankOf = pid => { const arr = [...s.gs.entries()].sort((a, b) => b[1] - a[1]); const i = arr.findIndex(x => x[0] === pid); return i < 0 ? 0 : i + 1; };

  return {
    host() {
      const q = cur(); const live = s.phase === 'question';
      return {
        phase: s.phase, idx: s.idx, total: s.qs.length, limit: s.limit, bank: s.bank, count: s.count, shuffleQ: s.shuffleQ, autoNext: s.autoNext,
        banks: Object.entries(bank).map(([k, v]) => [k, v.name, v.qs.length]), custom: s.qs.length && s.bank === 'custom' ? s.qs.length : 0,
        q: q ? { q: q.q, o: q.o, c: s.phase === 'question' ? undefined : q.c } : null, correctIdx: q && !live ? q.c : undefined,
        startedAt: s.startedAt, endsAt: s.endsAt, answered: s.answers.size, online: room.online(), counts: s.counts,
        top: s.phase !== 'question' ? ranking().slice(0, s.phase === 'podium' ? 10 : 5) : undefined,
      };
    },
    view(p) {
      const q = cur(); const a = s.answers.get(p.id);
      const v = { phase: s.phase, idx: s.idx, total: s.qs.length };
      if (q && s.phase !== 'setup') { v.q = q.q; v.o = q.o; }
      if (s.phase === 'question') { v.endsAt = s.endsAt; v.startedAt = s.startedAt; v.my = a ? a.c : -1; }
      if (s.phase === 'reveal') { v.my = a ? a.c : -1; v.correct = q.c; v.pts = s.lastPts.get(p.id) || 0; v.rank = rankOf(p.id); v.streak = s.streak.get(p.id) || 0; v.total_pts = s.gs.get(p.id) || 0; }
      if (s.phase === 'podium') { v.rank = rankOf(p.id); v.total_pts = s.gs.get(p.id) || 0; v.players = s.gs.size; }
      return v;
    },
    onPlayer(p, a, d) {
      if (a === 'answer' && s.phase === 'question' && !s.answers.has(p.id)) {
        const c = +d.c; if (!(c >= 0 && c < cur().o.length)) return;
        s.answers.set(p.id, { c, t: Date.now() });
        if (s.answers.size >= room.online() && room.online() > 0) { clearTimeout(timer); timer = setTimeout(reveal, 600); }
      }
    },
    onHost(a, d) {
      switch (a) {
        case 'cfg': for (const k of ['limit', 'count']) if (k in d) s[k] = Math.max(k === 'limit' ? 5 : 1, Math.min(k === 'limit' ? 120 : 200, +d[k] || 10));
          for (const k of ['bank', 'shuffleQ', 'autoNext']) if (k in d) s[k] = d[k]; break;
        case 'start': {
          let qs;
          if (s.bank === 'custom') { qs = parseQuestions(d.text); if (!qs.length) return room.hostToast('No valid questions found. Format: Question | Answer A | *Correct answer | Answer C'); }
          else qs = (bank[s.bank] || bank.general).qs.slice();
          if (s.shuffleQ) qs = shuffle(qs);
          if (s.bank !== 'custom') qs = qs.slice(0, s.count);
          s.qs = qs; s.idx = 0; s.gs = new Map(); s.streak = new Map(); startQ(); break;
        }
        case 'reveal': reveal(); break;
        case 'next': next(); break;
        case 'extend': if (s.phase === 'question') { s.endsAt += 10000; s.limit += 10; clearTimeout(timer); timer = setTimeout(reveal, s.endsAt - Date.now() + 250); } break;
        case 'stop': clearTimeout(timer); clearTimeout(autoTimer); s.phase = 'podium'; break;
        case 'again': clearTimeout(timer); clearTimeout(autoTimer); s.phase = 'setup'; s.idx = -1; break;
      }
    },
    destroy() { clearTimeout(timer); clearTimeout(autoTimer); },
  };
}
module.exports = { id: 'trivia', name: 'Trivia Showdown', icon: '🧠', cat: 'Quiz', blurb: 'Fast-paced multiple-choice trivia with speed scoring, streaks and a podium. Built-in or your own questions.', create, parseQuestions };
