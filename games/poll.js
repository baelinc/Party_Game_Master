'use strict';
const WYR = [
  ['Would you rather have unlimited pizza for life', 'or unlimited tacos for life?'],
  ['Would you rather be able to fly', 'or be invisible?'],
  ['Would you rather always be 10 minutes late', 'or always be 20 minutes early?'],
  ['Would you rather live in a treehouse', 'or in a houseboat?'],
  ['Would you rather give up coffee forever', 'or give up dessert forever?'],
  ['Would you rather travel to the past', 'or to the future?'],
  ['Would you rather have a rewind button for your life', 'or a pause button?'],
  ['Would you rather speak every language', 'or play every instrument?'],
  ['Would you rather have summer all year', 'or winter all year?'],
  ['Would you rather never use social media again', 'or never watch TV/movies again?'],
  ['Would you rather be a famous singer', 'or a famous actor?'],
  ['Would you rather have a personal chef', 'or a personal driver?'],
  ['Would you rather fight one horse-sized duck', 'or a hundred duck-sized horses?'],
  ['Would you rather sing everything you say', 'or dance everywhere you walk?'],
  ['Would you rather explore deep space', 'or the deep ocean?'],
  ['Would you rather have a pet dragon', 'or a pet unicorn?'],
  ['Would you rather read minds', 'or see the future?'],
  ['Would you rather eat breakfast for every meal', 'or never eat breakfast again?'],
  ['Would you rather win the lottery', 'or find your dream job?'],
  ['Would you rather be the funniest person in the room', 'or the smartest person in the room?'],
];
function create(room) {
  const s = { phase: 'setup', q: '', opts: ['', ''], votes: new Map(), live: true, counts: [], multi: 2, i: -1 };
  const recount = () => { s.counts = s.opts.map(() => 0); for (const v of s.votes.values()) if (v < s.counts.length) s.counts[v]++; };
  return {
    host() {
      return { phase: s.phase, q: s.q, opts: s.opts, live: s.live, counts: s.phase === 'open' && !s.live ? undefined : s.counts, total: s.votes.size, online: room.online(), presets: WYR.length };
    },
    view(p) {
      const v = s.votes.get(p.id);
      return { phase: s.phase, q: s.q, opts: s.opts, my: v === undefined ? -1 : v, counts: s.phase === 'closed' ? s.counts : undefined };
    },
    onPlayer(p, a, d) {
      if (a === 'vote' && s.phase === 'open') { const c = +d.c; if (c >= 0 && c < s.opts.length) { s.votes.set(p.id, c); recount(); } }
    },
    onHost(a, d) {
      switch (a) {
        case 'open': {
          const opts = (d.opts || []).map(x => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 8);
          if (!String(d.q || '').trim() || opts.length < 2) return room.hostToast('Enter a question and at least 2 options.');
          s.q = String(d.q).trim().slice(0, 200); s.opts = opts; s.votes = new Map(); s.live = d.live !== false; recount(); s.phase = 'open'; break;
        }
        case 'preset': { const i = d.i >= 0 ? d.i % WYR.length : Math.floor(Math.random() * WYR.length); s.q = 'Would you rather…'; s.opts = [WYR[i][0].replace(/^Would you rather /, '').replace(/^./, c => c.toUpperCase()) , WYR[i][1].replace(/^or /, '').replace(/\?$/, '').replace(/^./, c => c.toUpperCase())]; s.votes = new Map(); recount(); s.live = d.live !== false; s.phase = 'open'; break; }
        case 'live': s.live = !!d.on; break;
        case 'close': s.phase = 'closed'; recount(); break;
        case 'reopen': s.phase = 'open'; break;
        case 'reset': s.phase = 'setup'; s.votes = new Map(); break;
      }
    },
  };
}
module.exports = { id: 'poll', name: 'Live Poll / Would You Rather', icon: '📊', cat: 'Crowd', blurb: 'Ask the room anything with 2–8 options, or play Would You Rather. Results animate live on the big screen.', create };
