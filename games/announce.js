'use strict';
function create(room) {
  const s = { title: '', text: '', endsAt: 0, color: 'purple' };
  return {
    host() { return { title: s.title, text: s.text, endsAt: s.endsAt, color: s.color }; },
    view() { return { title: s.title, text: s.text, endsAt: s.endsAt, color: s.color }; },
    onPlayer() {},
    onHost(a, d) {
      if (a === 'set') { s.title = String(d.title || '').slice(0, 80); s.text = String(d.text || '').slice(0, 300); s.color = d.color || 'purple'; const m = Math.max(0, +d.minutes || 0); s.endsAt = m ? Date.now() + m * 60000 : 0; }
      if (a === 'clearTimer') s.endsAt = 0;
    },
  };
}
module.exports = { id: 'announce', name: 'Announcement / Countdown', icon: '📢', cat: 'Tools', blurb: 'Put a message and/or a big countdown timer on the screen and every phone (intermissions, "dinner in 10 minutes", etc.).', create };
