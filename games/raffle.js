'use strict';
const { randomInt } = require('crypto');
// Door-prize drawing. Every joined player has a ticket number (their player #).
function create(room) {
  const s = { prize: '', winners: [], phase: 'idle', excludeWon: true, onlineOnly: true, gone: new Set(), draw: null, seq: 0, count: 1 };
  const nm = p => ({ name: p.name, num: p.num, id: p.id });
  const eligible = () => [...room.players.values()].filter(p => (!s.onlineOnly || p.online) && (!s.excludeWon || !s.winners.some(w => w.id === p.id)));
  return {
    host() {
      return { phase: s.phase, prize: s.prize, winners: s.winners, draw: s.draw, excludeWon: s.excludeWon, onlineOnly: s.onlineOnly, eligible: eligible().length, count: s.count };
    },
    view(p) {
      const mine = s.winners.find(w => w.id === p.id);
      return { phase: s.phase, prize: s.prize, ticket: p.num, won: !!mine, wonPrize: mine ? mine.prize : '' };
    },
    onHost(a, d) {
      switch (a) {
        case 'cfg': if ('excludeWon' in d) s.excludeWon = !!d.excludeWon; if ('onlineOnly' in d) s.onlineOnly = !!d.onlineOnly; if ('prize' in d) s.prize = String(d.prize).slice(0, 80); if ('count' in d) s.count = Math.max(1, Math.min(50, +d.count || 1)); break;
        case 'draw': {
          if (s.phase === 'drawing') break;
          const pool = eligible(); if (!pool.length) return room.hostToast('No eligible players to draw from.');
          const picks = [];
          for (let i = 0; i < s.count && pool.length; i++) picks.push(pool.splice(randomInt(pool.length), 1)[0]);
          const all = [...room.players.values()];
          const reel = Array.from({ length: 60 }, () => all[randomInt(all.length)].name);
          s.draw = { id: ++s.seq, reel, picks: picks.map(nm), prize: s.prize, ms: 5200 };
          s.phase = 'drawing';
          setTimeout(() => {   // winners become official once the animation is done
            if (!s.draw || s.draw.id !== s.seq) return;
            for (const w of s.draw.picks) if (!s.winners.some(x => x.id === w.id)) s.winners.push({ ...w, prize: s.prize });
            s.phase = 'won'; room.touch(); room.save();
          }, s.draw.ms + 300);
          break;
        }
        case 'redraw': { // last winner(s) didn't show up: remove them and draw again (they stay excluded this round via 'gone')
          if (s.draw) { for (const w of s.draw.picks) { s.winners = s.winners.filter(x => x.id !== w.id); s.gone.add(w.id); } }
          s.phase = 'idle'; s.draw = null; return this.onHost('draw', {});
        }
        case 'removeWinner': s.winners = s.winners.filter(w => w.id !== d.id); break;
        case 'next': s.phase = 'idle'; s.draw = null; break;
        case 'reset': s.winners = []; s.gone = new Set(); s.phase = 'idle'; s.draw = null; break;
      }
    },
  };
}
module.exports = { id: 'raffle', name: 'Raffle / Door Prize', icon: '🎟️', cat: 'Crowd', blurb: 'Slot-machine style random drawing from everyone connected. Every player gets a ticket number. Supports multiple prizes and no repeat winners.', create };
