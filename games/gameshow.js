'use strict';
// Team Game Show: Jeopardy-style board, Family-Feud-style survey, and team trivia. Players are split into teams.
const { randomInt } = require('crypto');
const bank = require('./trivia-data.js');
const NAMES = ['Red', 'Blue', 'Green', 'Gold', 'Purple', 'Orange'];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const SAMPLE_BOARD = `Space | 100 | This planet is closest to the Sun | Mercury
Space | 200 | The galaxy that contains our solar system | The Milky Way
Space | 300 | Earth's natural satellite | The Moon
Space | 400 | The "Red Planet" | Mars
Geography | 100 | The largest ocean | The Pacific
Geography | 200 | Capital of France | Paris
Geography | 300 | The Great Wall is found in this country | China
Geography | 400 | Africa's largest hot desert | The Sahara
Food | 100 | Fruit that keeps the doctor away, says the saying | An apple
Food | 200 | Italian dish of flat dough with tomato and cheese | Pizza
Food | 300 | Main ingredient of guacamole | Avocado
Food | 400 | Japanese dish of vinegared rice with fish | Sushi
Animals | 100 | The "King of the Jungle" | The lion
Animals | 200 | A baby kangaroo is called this | A joey
Animals | 300 | Largest mammal on Earth | The blue whale
Animals | 400 | An octopus has this many hearts | Three`;
const SAMPLE_SURVEYS = `Name something you take to the beach | Sunscreen:35 | Towel:28 | Umbrella:14 | Sunglasses:12 | Cooler:7 | Book:4
Name a popular pizza topping | Pepperoni:38 | Cheese:20 | Mushrooms:16 | Sausage:12 | Olives:8 | Onions:6
Name something people do at a party | Dance:34 | Eat:26 | Drink:18 | Talk:12 | Play games:6 | Take photos:4
Name a holiday gift people give | Gift card:30 | Clothes:24 | Candy:16 | Toys:14 | Jewelry:10 | Socks:6
Name something you do first thing in the morning | Brush teeth:32 | Make coffee:26 | Check phone:20 | Shower:14 | Eat breakfast:8`;

function parseBoard(text) {
  const cats = new Map();
  for (const line of String(text || '').split(/\r?\n/)) {
    const p = line.split('|').map(x => x.trim()); if (p.length < 4) continue;
    const v = parseInt(p[1], 10); if (!p[0] || !v || !p[2]) continue;
    if (!cats.has(p[0])) cats.set(p[0], []);
    cats.get(p[0]).push({ v, q: p[2].slice(0, 220), a: p.slice(3).join(' | ').slice(0, 120), done: false });
  }
  return [...cats.entries()].slice(0, 6).map(([name, clues]) => ({ name: name.slice(0, 24), clues: clues.sort((a, b) => a.v - b.v).slice(0, 6) }));
}
function parseSurveys(text) {
  const out = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const p = line.split('|').map(x => x.trim()); if (p.length < 3) continue;
    const answers = p.slice(1).map(x => { const m = /^(.*?)[:=]\s*(\d+)$/.exec(x); return m ? { t: m[1].trim().slice(0, 40), pts: +m[2], rev: false } : null; }).filter(Boolean).slice(0, 8);
    if (p[0] && answers.length >= 2) out.push({ q: p[0].slice(0, 200), answers: answers.sort((a, b) => b.pts - a.pts) });
  }
  return out;
}

function create(room) {
  const s = { mode: 'jeopardy', phase: 'setup', n: 2, names: NAMES.slice(), teamOf: new Map(), counts: [0, 0], ts: [0, 0],
    board: [], cur: null, showAns: false, armed: false, first: null, locked: [], wrongPenalty: true,
    surveys: [], si: -1, strikes: 0, bank: 0,
    qs: [], qi: -1, answers: new Map(), startedAt: 0, endsAt: 0, limit: 20, qcounts: [], lastPts: new Map() };
  let timer = null;

  function assign(p) {
    if (s.teamOf.has(p.id)) return s.teamOf.get(p.id);
    let t = 0; for (let i = 1; i < s.n; i++) if (s.counts[i] < s.counts[t]) t = i;
    s.teamOf.set(p.id, t); s.counts[t]++; return t;
  }
  function rebuild(randomize) {
    s.teamOf = new Map(); s.counts = Array(s.n).fill(0);
    const arr = [...room.players.values()]; (randomize ? shuffle(arr) : arr).forEach(p => assign(p));
    s.ts = Array.from({ length: s.n }, (_, i) => s.ts[i] || 0);
  }
  rebuild(false);
  const tn = i => s.names[i] || NAMES[i];
  const cur = () => s.cur && s.board[s.cur.c] ? s.board[s.cur.c].clues[s.cur.i] : null;
  const survey = () => s.surveys[s.si];
  const nameOf = pid => (room.players.get(pid) || {}).name || '?';

  function reveal() {
    if (s.phase !== 'q') return; clearTimeout(timer);
    const q = s.qs[s.qi]; s.qcounts = q.o.map(() => 0); const tp = Array(s.n).fill(0); s.lastPts = new Map();
    for (const [pid, a] of s.answers) {
      s.qcounts[a.c]++;
      if (a.c === q.c) { const frac = Math.min(1, (a.t - s.startedAt) / (s.limit * 1000)); const pts = Math.round(1000 * (1 - frac / 2)); tp[s.teamOf.get(pid)] += pts; s.lastPts.set(pid, pts); }
    }
    for (let i = 0; i < s.n; i++) s.ts[i] += Math.round(tp[i] / Math.max(1, s.counts[i]));
    s.phase = 'reveal'; room.touch();
  }

  const g = {
    host() {
      const base = { samples: s.phase === 'setup' ? { board: SAMPLE_BOARD, surveys: SAMPLE_SURVEYS } : undefined, mode: s.mode, phase: s.phase, n: s.n, names: s.names.slice(0, s.n), ts: s.ts, counts: s.counts, online: room.online() };
      if (s.mode === 'jeopardy') {
        const c = cur();
        return Object.assign(base, { board: s.board.map(cat => ({ name: cat.name, clues: cat.clues.map(x => ({ v: x.v, done: x.done })) })), cur: s.cur, clue: c && s.phase !== 'board' ? { v: c.v, q: c.q, a: s.showAns ? c.a : undefined, ansHost: c.a } : null, showAns: s.showAns, armed: s.armed, first: s.first, locked: s.locked, penalty: s.wrongPenalty, cat: s.cur && s.board[s.cur.c] ? s.board[s.cur.c].name : '' });
      }
      if (s.mode === 'feud') { const sv = survey(); return Object.assign(base, { survey: sv || null, si: s.si, total: s.surveys.length, strikes: s.strikes, bank: s.bank, armed: s.armed, first: s.first }); }
      const q = s.qs[s.qi];
      return Object.assign(base, { q: q ? { q: q.q, o: q.o, c: s.phase === 'reveal' ? q.c : undefined } : null, qi: s.qi, total: s.qs.length, endsAt: s.endsAt, startedAt: s.startedAt, limit: s.limit, answered: s.answers.size, counts2: s.qcounts });
    },
    view(p) {
      const t = assign(p); const v = { mode: s.mode, phase: s.phase, team: t, tname: tn(t), tcount: s.counts[t], ts: s.ts[t] };
      if (s.mode === 'jeopardy') { const c = cur(); v.armed = s.armed && !s.locked.includes(t); v.clue = c && s.phase !== 'board' ? c.q : ''; v.first = s.first ? { name: s.first.name, team: tn(s.first.team) } : null; v.mine = !!s.first && s.first.pid === p.id; v.locked = s.locked.includes(t); }
      else if (s.mode === 'feud') { v.armed = s.armed; v.first = s.first ? { name: s.first.name, team: tn(s.first.team) } : null; v.mine = !!s.first && s.first.pid === p.id; v.q = survey() ? survey().q : ''; }
      else { const q = s.qs[s.qi]; if (q && s.phase !== 'setup') { v.q = q.q; v.o = q.o; v.endsAt = s.endsAt; v.startedAt = s.startedAt; const a = s.answers.get(p.id); v.my = a ? a.c : -1; if (s.phase === 'reveal') { v.correct = q.c; v.pts = s.lastPts.get(p.id) || 0; } } }
      return v;
    },
    onJoin(p) { assign(p); },
    onPlayer(p, a, d) {
      const t = assign(p);
      if (a === 'buzz' && s.armed && !s.first && !s.locked.includes(t)) { s.first = { pid: p.id, team: t, name: p.name }; s.armed = false; }
      if (a === 'answer' && s.mode === 'quiz' && s.phase === 'q' && !s.answers.has(p.id)) {
        const c = +d.c; if (!(c >= 0 && c < s.qs[s.qi].o.length)) return; s.answers.set(p.id, { c, t: Date.now() });
        if (s.answers.size >= room.online() && room.online() > 0) { clearTimeout(timer); timer = setTimeout(reveal, 600); }
      }
    },
    onHost(a, d) {
      switch (a) {
        case 'cfg': if (s.phase === 'setup') {
          if (['jeopardy', 'feud', 'quiz'].includes(d.mode)) s.mode = d.mode;
          if ('n' in d) { s.n = Math.max(2, Math.min(6, +d.n || 2)); rebuild(true); }
          if (Array.isArray(d.names)) s.names = d.names.map((x, i) => String(x || '').trim().slice(0, 18) || NAMES[i]).concat(NAMES).slice(0, 6);
          if ('limit' in d) s.limit = Math.max(5, Math.min(90, +d.limit || 20));
          if ('penalty' in d) s.wrongPenalty = !!d.penalty;
        } break;
        case 'shuffle': rebuild(true); break;
        case 'start': {
          s.ts = Array(s.n).fill(0); s.first = null; s.armed = false; s.locked = [];
          if (s.mode === 'jeopardy') { s.board = parseBoard(d.board || SAMPLE_BOARD); if (!s.board.length) return room.hostToast('Board format: Category | 200 | Clue | Answer (one clue per line)'); s.cur = null; s.phase = 'board'; }
          else if (s.mode === 'feud') { s.surveys = parseSurveys(d.surveys || SAMPLE_SURVEYS); if (!s.surveys.length) return room.hostToast('Survey format: Question | Answer:points | Answer:points …'); s.si = 0; s.strikes = 0; s.bank = 0; s.phase = 'play'; }
          else { s.qs = shuffle(bank.general.qs.concat(bank.holiday.qs)).slice(0, Math.max(3, Math.min(40, +d.count || 10))); s.qi = 0; s.answers = new Map(); s.startedAt = Date.now(); s.endsAt = s.startedAt + s.limit * 1000; s.phase = 'q'; clearTimeout(timer); timer = setTimeout(reveal, s.limit * 1000 + 250); }
          break;
        }
        case 'score': { const t = +d.team; if (t >= 0 && t < s.n) s.ts[t] += +d.delta || 0; break; }
        // ---- jeopardy
        case 'pick': { const c = s.board[d.c] && s.board[d.c].clues[d.i]; if (c && !c.done) { s.cur = { c: +d.c, i: +d.i }; s.phase = 'clue'; s.showAns = false; s.first = null; s.armed = false; s.locked = []; } break; }
        case 'arm': s.first = null; s.armed = true; break;
        case 'disarm': s.armed = false; break;
        case 'correct': {
          if (s.mode === 'jeopardy') { const c = cur(); if (c && s.first) { s.ts[s.first.team] += c.v; c.done = true; s.showAns = true; s.first = null; s.armed = false; s.phase = 'answer'; } }
          break;
        }
        case 'wrong': { if (s.mode === 'jeopardy') { const c = cur(); if (c && s.first) { if (s.wrongPenalty) s.ts[s.first.team] -= c.v; s.locked.push(s.first.team); s.first = null; s.armed = s.locked.length < s.n; } } else { s.first = null; } break; }
        case 'showAnswer': { const c = cur(); if (c) { c.done = true; s.showAns = true; s.armed = false; s.first = null; s.phase = 'answer'; } break; }
        case 'back': s.phase = 'board'; s.cur = null; s.first = null; s.armed = false; s.showAns = false; break;
        // ---- feud
        case 'reveal': if (s.mode === 'feud') { const sv = survey(); const x = sv && sv.answers[d.i]; if (x && !x.rev) { x.rev = true; s.bank += x.pts; } } else reveal(); break;
        case 'revealAll': { const sv = survey(); if (sv) sv.answers.forEach(x => { x.rev = true; }); break; }
        case 'strike': s.strikes = Math.min(3, s.strikes + 1); break;
        case 'clearStrikes': s.strikes = 0; break;
        case 'award': { const t = +d.team; if (t >= 0 && t < s.n) { s.ts[t] += s.bank; s.bank = 0; } break; }
        case 'nextSurvey': if (s.si + 1 < s.surveys.length) { s.si++; s.strikes = 0; s.bank = 0; s.first = null; s.armed = false; } else s.phase = 'done'; break;
        // ---- quiz
        case 'next': if (s.mode === 'quiz') { if (s.qi + 1 >= s.qs.length) { s.phase = 'done'; break; } s.qi++; s.answers = new Map(); s.qcounts = []; s.startedAt = Date.now(); s.endsAt = s.startedAt + s.limit * 1000; s.phase = 'q'; clearTimeout(timer); timer = setTimeout(reveal, s.limit * 1000 + 250); } break;
        case 'finish': s.phase = 'done'; break;
        case 'reset': clearTimeout(timer); s.phase = 'setup'; s.armed = false; s.first = null; break;
      }
    },
    destroy() { clearTimeout(timer); },
  };
  return g;
}
module.exports = { id: 'gameshow', name: 'Team Game Show', icon: '🏆', cat: 'Teams', blurb: 'Split the room into teams for Jeopardy-style boards, Family-Feud-style surveys, and team trivia. Team scoreboard included.', create, parseBoard, parseSurveys, SAMPLE_BOARD, SAMPLE_SURVEYS };
