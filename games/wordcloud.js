'use strict';
function create(room) {
  const s = { phase: 'setup', prompt: '', mode: 'cloud', words: new Map(), per: new Map(), max: 3, seq: 0, featured: null };
  return {
    host() {
      const all = [...s.words.values()];
      const top = all.sort((a, b) => b.count - a.count || b.seq - a.seq);
      return {
        phase: s.phase, prompt: s.prompt, mode: s.mode, max: s.max, total: all.reduce((n, w) => n + w.count, 0), unique: all.length,
        cloud: top.slice(0, 70).map(w => [w.text, w.count, w.key]),
        recent: all.slice().sort((a, b) => b.seq - a.seq).slice(0, 40).map(w => [w.text, w.count, w.key]),
        featured: s.featured,
      };
    },
    view(p) { return { phase: s.phase, prompt: s.prompt, max: s.max, left: Math.max(0, s.max - (s.per.get(p.id) || 0)) }; },
    onPlayer(p, a, d) {
      if (a !== 'submit' || s.phase !== 'open') return;
      const text = String(d.text || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, s.mode === 'wall' ? 140 : 30);
      if (!text) return;
      const n = s.per.get(p.id) || 0; if (n >= s.max) return room.toast(p, 'You\'ve used all your entries');
      s.per.set(p.id, n + 1);
      const key = s.mode === 'wall' ? 'w' + (++s.seq) : text.toLowerCase();
      const w = s.words.get(key);
      if (w) { w.count++; w.seq = ++s.seq; } else s.words.set(key, { text, count: 1, key, seq: ++s.seq });
      room.toast(p, 'Added!');
    },
    onHost(a, d) {
      switch (a) {
        case 'open': s.prompt = String(d.prompt || 'Type a word!').slice(0, 160); s.mode = d.mode === 'wall' ? 'wall' : 'cloud'; s.max = Math.max(1, Math.min(20, +d.max || 3)); s.words = new Map(); s.per = new Map(); s.phase = 'open'; s.featured = null; break;
        case 'close': s.phase = 'closed'; break;
        case 'reopen': s.phase = 'open'; break;
        case 'hide': s.words.delete(String(d.key)); if (s.featured && s.featured.key === d.key) s.featured = null; break;
        case 'feature': { const w = s.words.get(String(d.key)); s.featured = w ? { text: w.text, key: w.key } : null; break; }
        case 'randomFeature': { const all = [...s.words.values()]; s.featured = all.length ? (({ text, key }) => ({ text, key }))(all[Math.floor(Math.random() * all.length)]) : null; break; }
        case 'reset': s.phase = 'setup'; s.words = new Map(); s.per = new Map(); break;
      }
    },
  };
}
module.exports = { id: 'wordcloud', name: 'Word Cloud / Answer Wall', icon: '☁️', cat: 'Crowd', blurb: 'Everyone types a word or short answer; the big screen builds a live word cloud or a wall of answers.', create };
