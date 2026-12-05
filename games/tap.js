'use strict';
const TEAMS = [['Red', '#ef4444'], ['Blue', '#3b82f6'], ['Green', '#22c55e'], ['Gold', '#eab308']];
function create(room) {
  const s = { phase: 'setup', dur: 10, teams: 1, taps: new Map(), startAt: 0, endAt: 0, final: null };
  let t1 = null, t2 = null;
  const teamOf = p => (p.num - 1) % s.teams;
  function totals() {
    const tt = Array(s.teams).fill(0); let all = 0;
    for (const [pid, n] of s.taps) { const p = room.players.get(pid); if (p) tt[teamOf(p)] += n; all += n; }
    return { tt, all };
  }
  function top(n) { return [...s.taps.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([pid, c]) => { const p = room.players.get(pid); return p ? [p.name, c, teamOf(p)] : null; }).filter(Boolean); }
  function finish() {
    s.phase = 'done';
    const arr = [...s.taps.entries()].sort((a, b) => b[1] - a[1]);
    s.final = new Map(arr.map(([pid], i) => [pid, i + 1]));
    [300, 200, 100].forEach((pts, i) => { if (arr[i]) room.award(room.players.get(arr[i][0]), pts); });
    room.touch();
  }
  return {
    host() {
      const { tt, all } = totals();
      return { phase: s.phase, dur: s.dur, teams: s.teams, startAt: s.startAt, endAt: s.endAt, top: top(s.phase === 'done' ? 10 : 8), teamTotals: s.teams > 1 ? tt : null, teamInfo: TEAMS.slice(0, s.teams), all, players: s.taps.size, online: room.online() };
    },
    view(p) {
      const v = { phase: s.phase, startAt: s.startAt, endAt: s.endAt, team: s.teams > 1 ? TEAMS[teamOf(p)] : null };
      if (s.phase === 'done') { v.rank = s.final.get(p.id) || 0; v.taps = s.taps.get(p.id) || 0; v.of = s.taps.size; }
      return v;
    },
    onPlayer(p, a, d) {
      if (a !== 'tap' || s.phase !== 'running') return;
      const now = Date.now(); if (now < s.startAt || now > s.endAt + 400) return;
      const cur = s.taps.get(p.id) || 0;
      const max = Math.floor((now - s.startAt) / 1000 * 14) + 6;           // humans can't tap faster than ~14/s
      const add = Math.max(0, Math.min(+d.n || 0, 12, max - cur));
      if (add) { s.taps.set(p.id, cur + add); room.touch(); }
    },
    onHost(a, d) {
      switch (a) {
        case 'cfg': if ('dur' in d) s.dur = Math.max(5, Math.min(120, +d.dur || 10)); if ('teams' in d) s.teams = Math.max(1, Math.min(4, +d.teams || 1)); break;
        case 'start':
          clearTimeout(t1); clearTimeout(t2); s.taps = new Map(); s.final = null; s.phase = 'countdown'; s.startAt = Date.now() + 4000; s.endAt = s.startAt + s.dur * 1000;
          t1 = setTimeout(() => { s.phase = 'running'; room.touch(); }, 4000);
          t2 = setTimeout(finish, 4000 + s.dur * 1000 + 500); break;
        case 'abort': clearTimeout(t1); clearTimeout(t2); s.phase = 'setup'; break;
        case 'again': s.phase = 'setup'; break;
      }
    },
    destroy() { clearTimeout(t1); clearTimeout(t2); },
  };
}
module.exports = { id: 'tap', name: 'Tap Frenzy', icon: '👆', cat: 'Action', blurb: 'Everyone mashes their phone as fast as they can. Individual or team battle with a live race on the big screen.', create };
