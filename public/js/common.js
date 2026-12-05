'use strict';
// Shared client helpers for the host screen and the phones.
const Party = { games: {}, fns: {}, off: 0, assets: {}, av: {} };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n).toLocaleString();
const mmss = sec => { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
const SHAPES = ['▲', '◆', '●', '■', '★', '⬟'];
const COLORS = ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)'];
const LCOL = { B: '#1368ce', I: '#e21b3c', N: '#8a8f98', G: '#26890c', O: '#e8590c' };
Party.now = () => Date.now() + Party.off;
Party.syncTime = m => { if (m && m.now) Party.off = m.now - Date.now(); };

// ---- websocket with auto-reconnect
Party.connect = function (opts) {
  let ws, tries = 0, closed = false;
  const api = { send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }, close() { closed = true; ws && ws.close(); } };
  function open() {
    const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/?role=' + opts.role + (opts.pin ? '&pin=' + encodeURIComponent(opts.pin) : '');
    ws = new WebSocket(url);
    ws.onopen = () => { tries = 0; opts.onopen && opts.onopen(api); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } opts.onmsg(m, api); };
    ws.onclose = () => { opts.onclose && opts.onclose(); if (!closed) setTimeout(open, Math.min(4000, 400 + tries++ * 600)); };
    ws.onerror = () => {};
  }
  open();
  return api;
};

// ---- timers / countdowns: <span class="tm" data-end=ms> and <div class="tbar" data-start data-end>
setInterval(() => {
  const now = Party.now();
  for (const el of document.querySelectorAll('[data-end]')) {
    const end = +el.dataset.end, start = +el.dataset.start || 0, rem = Math.max(0, end - now);
    if (el.classList.contains('tbar')) el.style.width = (end > start ? rem / (end - start) * 100 : 0) + '%';
    else el.textContent = el.dataset.fmt === 'mmss' ? mmss(rem / 1000) : Math.ceil(rem / 1000);
  }
  // cycling mini pattern previews
  const tick = Math.floor(Date.now() / 1100);
  for (const el of document.querySelectorAll('.mini[data-masks]')) {
    if (el._t === tick) continue; el._t = tick;
    const masks = JSON.parse(el.dataset.masks); const m = masks[tick % masks.length];
    el.querySelectorAll('i').forEach((i, k) => i.classList.toggle('on', m.includes(k)));
  }
}, 100);
Party.mini = (masks, is90) => {
  const n = is90 ? 27 : 25;
  return `<div class="mini ${is90 ? 'm9' : ''}" data-masks='${JSON.stringify(masks)}'>${'<i></i>'.repeat(n)}</div>`;
};

// ---- sound
let actx = null;
Party.beep = (f = 660, d = .15, type = 'sine', vol = .15) => {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; g.gain.value = vol;
    o.connect(g); g.connect(actx.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + d); o.stop(actx.currentTime + d + .02);
  } catch (e) {}
};
Party.fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => Party.beep(f, .25, 'triangle', .2), i * 130));
Party.mute = false;
document.addEventListener('pointerdown', () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) {} }, { once: true });

// ---- confetti
Party.confetti = (n = 160) => {
  let c = $('#confetti'); if (!c) { c = document.createElement('canvas'); c.id = 'confetti'; document.body.appendChild(c); }
  c.width = innerWidth; c.height = innerHeight; const x = c.getContext('2d');
  const cols = ['#ffcf33', '#ff4fa3', '#7c4dff', '#4dc3ff', '#2bd67b', '#fff'];
  const ps = Array.from({ length: n }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 5, s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.random() * cols.length | 0] }));
  let frames = 0;
  (function step() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    if (++frames < 260) requestAnimationFrame(step); else x.clearRect(0, 0, c.width, c.height);
  })();
};

// ---- QR code (local library, works offline)
Party.qr = (text, cls) => {
  try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ scalable: true, margin: 0 }); } catch (e) { return ''; }
};

// ---- keep form values / focus when panels re-render
Party.preserve = function (root, store, htmlFn) {
  const act = document.activeElement; const inRoot = act && root.contains(act);
  const key = inRoot ? (act.name || act.id) : null; let ss = null, se = null;
  if (inRoot && act.selectionStart != null) { ss = act.selectionStart; se = act.selectionEnd; }
  const sc = root.scrollTop;
  htmlFn();
  for (const el of root.querySelectorAll('input,textarea,select')) {
    const k = el.name || el.id; if (!k || !(k in store)) continue;
    if (el.type === 'checkbox') el.checked = !!store[k]; else if (el.type === 'radio') el.checked = store[k] === el.value; else el.value = store[k];
  }
  if (key) { const el = [...root.querySelectorAll('input,textarea,select')].find(e => (e.name || e.id) === key); if (el) { el.focus(); try { if (ss != null) el.setSelectionRange(ss, se); } catch (e) {} } }
  root.scrollTop = sc;
};
Party.track = (root, store) => {
  const h = e => { const el = e.target; const k = el.name || el.id; if (!k || !/INPUT|TEXTAREA|SELECT/.test(el.tagName)) return; store[k] = el.type === 'checkbox' ? el.checked : el.value; };
  root.addEventListener('input', h); root.addEventListener('change', h);
};
Party.collect = (container) => {
  const d = {};
  for (const el of container.querySelectorAll('input[name],textarea[name],select[name]')) {
    if (el.type === 'checkbox') d[el.name] = el.checked; else if (el.type === 'radio') { if (el.checked) d[el.name] = el.value; } else if (el.type === 'number') d[el.name] = el.value === '' ? '' : +el.value; else d[el.name] = el.value;
  }
  return d;
};
Party.img = (src, w, h, q = .7) => new Promise(res => { // downscale an image/canvas to a jpeg data URL
  const draw = img => { const r = Math.min(w / (img.width || img.naturalWidth), h / (img.height || img.naturalHeight), 1); const c = document.createElement('canvas'); c.width = Math.round((img.width || img.naturalWidth) * r); c.height = Math.round((img.height || img.naturalHeight) * r); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q)); };
  if (src instanceof HTMLCanvasElement) return draw(src);
  const i = new Image(); i.onload = () => draw(i); i.src = src;
});

// ---- small shared view helpers
Party.wait = (em, title, sub) => `<div class="pwait"><div class="em">${em}</div><div class="pbig">${title}</div>${sub ? `<p class="mut">${sub}</p>` : ''}</div>`;
Party.podium = (rows, unit = 'pts') => {
  const pod = [1, 0, 2].map(i => rows[i] ? `<div class="pl p${i + 1}"><div style="font-size:5vmin">${['🥇', '🥈', '🥉'][i]}</div><div class="nm">${esc(rows[i][0])}</div><div class="sc">${fmt(rows[i][1])} ${unit}</div></div>` : '').join('');
  return `<div class="podium">${pod}</div>` + (rows.length > 3 ? `<table class="lb">${rows.slice(3, 10).map((r, i) => `<tr><td>${i + 4}. ${esc(r[0])}</td><td>${fmt(r[1])}</td></tr>`).join('')}</table>` : '');
};
Party.bars = (items, total, win) => `<div class="bars">${items.map((it, i) => { const pct = total ? Math.round(it.n / total * 100) : 0; return `<div class="bar ${win === i ? 'win' : ''}" style="--bc:${COLORS[i % 6]}"><i style="width:${total ? it.n / Math.max(1, ...items.map(x => x.n)) * 100 : 0}%"></i><span><b>${SHAPES[i % 6]} ${esc(it.label)}</b><b>${it.n} · ${pct}%</b></span></div>`; }).join('')}</div>`;
