'use strict';
function create(room) {
  const s = { phase: 'idle', prompt: '', buzzes: [], locked: new Set(), armedAt: 0, pts: 100, penalty: 0, winner: null, lockWrong: true };
  const nameOf = pid => (room.players.get(pid) || {}).name || '?';
  const pending = () => s.buzzes.filter(b => !b.done);
  return {
    host() {
      const list = s.buzzes.slice(0, 12).map(b => ({ name: nameOf(b.pid), ms: b.t - s.armedAt, done: b.done || '', num: (room.players.get(b.pid) || {}).num }));
      const cur = pending()[0];
      return { phase: s.phase, prompt: s.prompt, list, total: s.buzzes.length, pts: s.pts, penalty: s.penalty, lockWrong: s.lockWrong, current: cur ? nameOf(cur.pid) : null, winner: s.winner, locked: s.locked.size };
    },
    view(p) {
      const idx = s.buzzes.findIndex(b => b.pid === p.id); const cur = pending()[0];
      return { phase: s.phase, prompt: s.prompt, pos: idx + 1, locked: s.locked.has(p.id), turn: !!cur && cur.pid === p.id, winner: s.winner === p.id, status: idx >= 0 ? s.buzzes[idx].done : '' };
    },
    onPlayer(p, a) {
      if (a !== 'buzz' || s.phase !== 'armed' || s.locked.has(p.id) || s.buzzes.some(b => b.pid === p.id)) return;
      s.buzzes.push({ pid: p.id, t: Date.now(), done: '' });
      room.touch();
    },
    onHost(a, d) {
      switch (a) {
        case 'cfg': if ('pts' in d) s.pts = Math.max(0, +d.pts || 0); if ('penalty' in d) s.penalty = Math.max(0, +d.penalty || 0); if ('lockWrong' in d) s.lockWrong = !!d.lockWrong; if ('prompt' in d) s.prompt = String(d.prompt).slice(0, 200); break;
        case 'arm': s.buzzes = []; s.winner = null; s.phase = 'armed'; s.armedAt = Date.now(); break;
        case 'disarm': s.phase = 'idle'; break;
        case 'right': { const b = pending()[0]; if (!b) break; b.done = 'right'; s.winner = b.pid; room.award(room.players.get(b.pid), s.pts); s.phase = 'idle'; break; }
        case 'wrong': { const b = pending()[0]; if (!b) break; b.done = 'wrong'; if (s.lockWrong) s.locked.add(b.pid); if (s.penalty) room.award(room.players.get(b.pid), -s.penalty); break; }
        case 'reset': s.phase = 'idle'; s.buzzes = []; s.locked = new Set(); s.winner = null; break;
      }
    },
  };
}
module.exports = { id: 'buzzer', name: 'Buzzer Battle', icon: '🔔', cat: 'Quiz', blurb: 'Game-show buzz-in. First finger wins the right to answer; you judge right or wrong and award points.', create };
