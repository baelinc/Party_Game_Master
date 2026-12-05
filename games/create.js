'use strict';
// Create & Vote: doodle battle, photo challenge, caption / fill-in-the-blank contest.
const { randomInt } = require('crypto');
const PROMPTS = {
  draw: ['Draw a penguin riding a bicycle', 'Draw your boss as a superhero', 'Draw the world\'s worst pizza', 'Draw a monster that is afraid of people', 'Draw a snowman having a bad day', 'Draw your dream vacation', 'Draw a dog wearing a business suit', 'Draw something that doesn\'t exist yet'],
  photo: ['Take a photo of the silliest thing you can see', 'Photo challenge: best group selfie', 'Photo challenge: something red', 'Photo challenge: your best "surprised" face', 'Photo challenge: the coolest shoes in the room'],
  text: ['Caption: "When the DJ plays your song..."', 'Finish the sentence: The secret to a great party is…', 'Name this: a cat wearing a tiny hat', 'Write the worst fortune-cookie message ever', 'Finish: "I knew it was a bad idea when…"'],
};
const okImg = (s, max) => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= max;

function create(room) {
  const s = { phase: 'setup', mode: 'draw', prompt: '', secs: 90, endsAt: 0, subs: new Map(), entries: [], votes: new Map(), results: [], av: 0 };
  let timer = null;
  const nm = pid => (room.players.get(pid) || {}).name || '?';
  function startVote() {
    clearTimeout(timer);
    const arr = [...s.subs.entries()]; // shuffle for anonymity
    for (let i = arr.length - 1; i > 0; i--) { const j = randomInt(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    s.entries = arr.map(([pid, sub], i) => ({ n: i + 1, pid, ...sub }));
    s.votes = new Map(); s.phase = s.entries.length ? 'vote' : 'setup'; s.av++;
    if (!s.entries.length) room.hostToast('Nobody submitted anything.');
    room.touch();
  }
  function counts() { const c = new Map(); for (const n of s.votes.values()) c.set(n, (c.get(n) || 0) + 1); return c; }
  function finish() {
    const c = counts();
    s.results = s.entries.map(e => ({ n: e.n, pid: e.pid, name: nm(e.pid), votes: c.get(e.n) || 0 })).sort((a, b) => b.votes - a.votes || a.n - b.n);
    [300, 200, 100].forEach((pts, i) => { if (s.results[i] && s.results[i].votes > 0) room.award(room.players.get(s.results[i].pid), pts); });
    s.phase = 'results'; s.av++;
  }
  return {
    get av() { return s.av; },
    host() {
      return {
        phase: s.phase, mode: s.mode, prompt: s.prompt, endsAt: s.endsAt, submitted: s.subs.size, online: room.online(), av: s.av, secs: s.secs,
        entries: s.entries.length, votes: s.votes.size, text: s.mode === 'text' && s.phase !== 'create' ? s.entries.map(e => [e.n, e.text]) : undefined,
        results: s.phase === 'results' ? s.results.slice(0, 10) : undefined, prompts: PROMPTS,
      };
    },
    assets(role, p) {
      if (role === 'host') return { entries: s.entries.map(e => ({ n: e.n, data: e.data })) };
      if (s.mode !== 'text' && s.entries.length <= 40) return { entries: s.entries.map(e => ({ n: e.n, data: e.thumb })) };
      return { entries: null };
    },
    view(p) {
      const v = { phase: s.phase, mode: s.mode, prompt: s.prompt, endsAt: s.endsAt, submitted: s.subs.has(p.id), av: s.av };
      if (s.phase === 'vote') { const mine = s.entries.find(e => e.pid === p.id); v.total = s.entries.length; v.myVote = s.votes.get(p.id) || 0; v.mine = mine ? mine.n : 0; if (s.mode === 'text') v.texts = s.entries.map(e => [e.n, e.text]); }
      if (s.phase === 'results') { const i = s.results.findIndex(r => r.pid === p.id); v.rank = i + 1; v.votes = i >= 0 ? s.results[i].votes : 0; v.top = s.results.slice(0, 3).map(r => r.name); }
      return v;
    },
    onPlayer(p, a, d) {
      if (a === 'submit' && s.phase === 'create') {
        if (s.endsAt && Date.now() > s.endsAt + 3000) return;
        if (s.mode === 'text') {
          const text = String(d.text || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 140); if (!text) return;
          s.subs.set(p.id, { text, t: Date.now() });
        } else {
          if (!okImg(d.data, 330000) || !okImg(d.thumb, 30000)) return room.toast(p, 'Image too large - try again');
          s.subs.set(p.id, { data: d.data, thumb: d.thumb, t: Date.now() });
        }
        room.toast(p, 'Submitted! ✅'); room.touch();
      } else if (a === 'vote' && s.phase === 'vote') {
        const n = +d.n; const e = s.entries.find(x => x.n === n);
        if (!e) return room.toast(p, 'No entry #' + d.n);
        if (e.pid === p.id) return room.toast(p, 'You can\'t vote for your own entry!');
        s.votes.set(p.id, n); room.toast(p, 'Voted for #' + n); room.touch();
      }
    },
    onHost(a, d) {
      switch (a) {
        case 'open': s.mode = ['draw', 'photo', 'text'].includes(d.mode) ? d.mode : 'draw'; s.prompt = String(d.prompt || PROMPTS[s.mode][0]).slice(0, 200);
          s.secs = Math.max(0, Math.min(600, +d.secs || 0)); s.subs = new Map(); s.entries = []; s.votes = new Map(); s.results = []; s.phase = 'create'; s.av++;
          s.endsAt = s.secs ? Date.now() + s.secs * 1000 : 0; clearTimeout(timer); if (s.secs) timer = setTimeout(() => { startVote(); room.touch(); }, s.secs * 1000 + 3200); break;
        case 'startVote': startVote(); break;
        case 'finish': finish(); break;
        case 'reopenVote': s.phase = 'vote'; break;
        case 'reset': clearTimeout(timer); s.phase = 'setup'; s.subs = new Map(); s.entries = []; s.av++; break;
      }
    },
    destroy() { clearTimeout(timer); },
  };
}
module.exports = { id: 'create', name: 'Doodle / Photo / Caption Contest', icon: '🎨', cat: 'Creative', blurb: 'Everyone draws, snaps a photo or writes a caption from their phone; the room votes and the winners go on the big screen.', create };
