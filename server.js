'use strict';
function fatal(e) {
  const msg = (e && e.stack) || String(e);
  console.error('\n*** Party Game Master hit an error ***\n' + msg + '\n');
  try { require('fs').writeFileSync(require('path').join(process.cwd(), 'party-error.log'), new Date().toISOString() + '\n' + msg + '\n'); } catch (x) {}
  console.error('Press Enter to close this window...');
  try { process.stdin.resume(); process.stdin.once('data', () => process.exit(1)); } catch (x) { setTimeout(() => process.exit(1), 600000); }
}
process.on('uncaughtException', fatal);
process.on('unhandledRejection', fatal);

/*
 * Party Game Master - server
 * Serves the host/big-screen UI and the phone (player) UI, and relays realtime game state
 * over WebSockets. There is no cap on the number of players in the code; the practical limit
 * is your Wi-Fi hardware (use a proper router/AP for big crowds).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { exec } = require('child_process');
const { WebSocketServer } = require('ws');
const registry = require('./games/index.js');

const PUB = path.join(__dirname, 'public');
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/+$/, ''); // hosted mode: e.g. https://party.abasthan.com
const SESSION_FILE = path.join(process.env.DATA_DIR || process.cwd(), 'party-session.json');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.mp3': 'audio/mpeg' };

const args = process.argv.slice(2);
const FRESH = args.includes('--fresh');
const NO_OPEN = args.includes('--no-open') || !!PUBLIC_URL;

// ---------------------------------------------------------------- room
const room = {
  title: 'Party Game Master',
  players: new Map(),      // id -> player
  byToken: new Map(),
  nextNum: 1,
  game: null,
  overlay: null,           // {type:'lb'} | {type:'msg',text}
  hosts: new Set(),
  wifi: { ssid: '', pass: '', type: 'WPA' },
  pin: process.env.HOST_PIN ? String(process.env.HOST_PIN).slice(0, 12) : (process.env.PUBLIC_URL ? String(crypto.randomInt(10000000, 100000000)) : String(crypto.randomInt(1000, 10000))),
  _dirty: false, _timer: null, _metaDirty: true, _saveDirty: false,
  lastHost: '', port: 0,
  touch() { this._dirty = true; if (!this._timer) this._timer = setTimeout(() => { this._timer = null; flush(); }, 90); },
  touchMeta() { this._metaDirty = true; this.touch(); },
  save() { this._saveDirty = true; },
  award(p, pts) { if (p && pts) { p.score += pts; this.touchMeta(); this.save(); } },
  online() { let n = 0; for (const p of this.players.values()) if (p.online) n++; return n; },
  onlinePlayers() { return [...this.players.values()].filter(p => p.online); },
  top(n) { return [...this.players.values()].sort((a, b) => b.score - a.score || a.num - b.num).slice(0, n); },
  send(p, obj) { if (p.ws && p.ws.readyState === 1) p.ws.send(typeof obj === 'string' ? obj : JSON.stringify(obj)); },
  toast(p, msg) { this.send(p, { t: 'toast', msg }); },
  hostToast(msg) { for (const h of this.hosts) h.send(JSON.stringify({ t: 'toast', msg })); },
};

function urls() {
  if (PUBLIC_URL) return [{ name: 'Public address', url: PUBLIC_URL }];
  const list = [];
  const ifs = os.networkInterfaces();
  for (const name of Object.keys(ifs)) for (const i of ifs[name]) {
    if (i.family === 'IPv4' && !i.internal) list.push({ name, ip: i.address });
  }
  list.sort((a, b) => (b.ip === '192.168.137.1') - (a.ip === '192.168.137.1') || (/^(Virtual|vEthernet|VMware|Vbox)/i.test(a.name) - /^(Virtual|vEthernet|VMware|Vbox)/i.test(b.name)));
  const suffix = room.port === 80 ? '' : ':' + room.port;
  return list.map(x => ({ name: x.name, url: 'http://' + x.ip + suffix }));
}

function setGame(id, opts) {
  if (room.game) { try { room.game.destroy && room.game.destroy(); } catch (e) { console.error(e); } }
  room.game = null;
  if (id) {
    const def = registry.byId[id];
    if (!def) return;
    room.game = def.create(room, opts || {});
    room.game.id = id;
    for (const p of room.players.values()) { try { room.game.onJoin && room.game.onJoin(p); } catch (e) { console.error(e); } }
  }
  room.overlay = null;
  for (const p of room.players.values()) p._last = '';
  room.lastHost = '';
  room.touch(); room.save();
}

// ---------------------------------------------------------------- flush
function flush() {
  room._dirty = false;
  const g = room.game;
  // host / display
  if (room.hosts.size) {
    let hv = null;
    try { hv = g ? g.host() : null; } catch (e) { console.error('host view', e); }
    const ov = room.overlay ? Object.assign({}, room.overlay, room.overlay.type === 'lb' ? { top: room.top(10).map(p => [p.name, p.score, p.num]) } : {}) : null;
    const msg = JSON.stringify({ t: 'state', game: g ? g.id : null, v: hv, ov, now: Date.now() });
    const cmp = msg.replace(/"now":\d+/, '');
    if (cmp !== room.lastHost) {
      room.lastHost = cmp;
      for (const h of room.hosts) if (h.readyState === 1) h.send(msg);
    }
    if (room._metaDirty) {
      room._metaDirty = false;
      const pl = [...room.players.values()].map(p => [p.id, p.num, p.name, p.online ? 1 : 0, p.score]);
      const meta = JSON.stringify({ t: 'meta', online: room.online(), total: room.players.size, title: room.title, wifi: room.wifi, players: pl, urls: urls() });
      for (const h of room.hosts) if (h.readyState === 1) h.send(meta);
    }
  }
  // players
  let rankMap = null, ovTop = null;
  if (room.overlay && room.overlay.type === 'lb') {
    const all = [...room.players.values()].sort((a, b) => b.score - a.score || a.num - b.num);
    rankMap = new Map(all.map((p, i) => [p.id, i + 1]));
    ovTop = all.slice(0, 5).map(p => [p.name, p.score]);
  }
  for (const p of room.players.values()) {
    if (!p.online) continue;
    let v = null;
    try { v = g ? g.view(p) : null; } catch (e) { console.error('player view', e); }
    const ov = room.overlay ? (room.overlay.type === 'lb' ? { type: 'lb', rank: rankMap.get(p.id), top: ovTop } : room.overlay) : null;
    const s = JSON.stringify({ t: 'view', game: g ? g.id : null, v, ov, me: { n: p.name, s: p.score, num: p.num }, title: room.title, now: Date.now() });
    const cmp = s.replace(/"now":\d+/, '');
    if (cmp !== p._last) { p._last = cmp; room.send(p, s); }
  }
}

// ---------------------------------------------------------------- persistence
function saveSession() {
  if (!room._saveDirty) return;
  room._saveDirty = false;
  try {
    const data = { ts: Date.now(), title: room.title, wifi: room.wifi, nextNum: room.nextNum,
      players: [...room.players.values()].map(p => ({ id: p.id, token: p.token, name: p.name, score: p.score, num: p.num })),
      game: room.game && room.game.serialize ? { id: room.game.id, data: room.game.serialize() } : null };
    fs.writeFileSync(SESSION_FILE, JSON.stringify(data));
  } catch (e) { console.error('save failed', e.message); }
}
function loadSession() {
  if (FRESH || !fs.existsSync(SESSION_FILE)) return;
  try {
    const d = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
    if (Date.now() - d.ts > 12 * 3600 * 1000) return;
    room.title = d.title || room.title; if (d.wifi) room.wifi = d.wifi; room.nextNum = d.nextNum || 1;
    for (const x of d.players) {
      const p = { id: x.id, token: x.token, name: x.name, score: x.score, num: x.num, ws: null, online: false, _last: '' };
      room.players.set(p.id, p); room.byToken.set(p.token, p);
    }
    if (d.game && registry.byId[d.game.id] && registry.byId[d.game.id].restore) {
      room.game = registry.byId[d.game.id].restore(room, d.game.data); room.game.id = d.game.id;
    }
    console.log(`  Restored previous session: ${room.players.size} players${room.game ? ', game: ' + room.game.id : ''}  (start with --fresh to ignore)`);
  } catch (e) { console.error('Could not restore session:', e.message); }
}
setInterval(saveSession, 4000);

// ---------------------------------------------------------------- http
const server = http.createServer((req, res) => {
  let u;
  try { u = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end(); }
  if (u.startsWith('/music/')) {
    const dir = [path.join(process.cwd(), 'music'), path.join(__dirname, 'music')].find(p => fs.existsSync(p));
    const fp = dir && path.normalize(path.join(dir, u.slice(7)));
    if (!fp || !fp.startsWith(dir) || !fs.existsSync(fp)) { res.writeHead(404); return res.end(); }
    const size = fs.statSync(fp).size, ext = path.extname(fp).toLowerCase();
    const type = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.aac': 'audio/aac', '.flac': 'audio/flac' }[ext] || 'application/octet-stream';
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (m) { const a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], size - 1) : size - 1; res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 }); return fs.createReadStream(fp, { start: a, end: b }).pipe(res); }
    res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': size }); return fs.createReadStream(fp).pipe(res);
  }
  if (u === '/') u = '/index.html';
  else if (u === '/host' || u === '/display' || u === '/host/') u = '/host.html';
  const fp = path.normalize(path.join(PUB, u));
  if (!fp.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(fp, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});

// ---------------------------------------------------------------- websocket
const wss = new WebSocketServer({ server, maxPayload: 1024 * 1024, perMessageDeflate: false });
wss.on("error", () => {}); // server errors (e.g. port in use) are handled in listen()
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function cleanName(s) {
  s = String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  return s || 'Player';
}
function uniqueName(name) {
  const taken = new Set([...room.players.values()].map(p => p.name.toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  for (let i = 2; ; i++) { const n = name.slice(0, 17) + ' ' + i; if (!taken.has(n.toLowerCase())) return n; }
}

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://x');
  const role = url.searchParams.get('role');
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('error', () => {});
  let tokens = 30, last = Date.now();
  const allow = () => { const n = Date.now(); tokens = Math.min(30, tokens + (n - last) / 1000 * 30); last = n; if (tokens < 1) return false; tokens--; return true; };

  if (role === 'host' || role === 'display') {
    const ok = (!PUBLIC_URL && LOOPBACK.has(req.socket.remoteAddress)) || url.searchParams.get('pin') === room.pin; // hosted: a reverse proxy makes everyone look local, so always require the PIN
    if (!ok) { ws.send(JSON.stringify({ t: 'denied' })); return ws.close(); }
    ws.isDisplay = role === 'display';
    room.hosts.add(ws);
    ws.send(JSON.stringify({ t: 'hi', role, pin: room.pin, port: room.port, catalog: registry.catalog, patterns: registry.patternCatalog }));
    room.lastHost = ''; room._metaDirty = true; room.touch();
    ws.on('close', () => room.hosts.delete(ws));
    ws.on('message', raw => {
      let m; try { m = JSON.parse(raw); } catch (e) { return; }
      if (m.t === 'req') { const g = room.game; if (g && g.assets) ws.send(JSON.stringify({ t: 'assets', game: g.id, av: g.av, v: g.assets('host') })); return; }
      if (ws.isDisplay) return;
      try { hostMsg(m); } catch (e) { console.error('host action error', e); room.hostToast('Error: ' + e.message); }
    });
    return;
  }

  let player = null;
  ws.on('message', raw => {
    if (!allow()) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'join') {
      let p = m.token && room.byToken.get(m.token);
      if (p) { if (p.ws && p.ws !== ws) { try { p.ws.close(); } catch (e) {} } }
      else {
        const id = crypto.randomBytes(4).toString('hex');
        p = { id, token: crypto.randomBytes(12).toString('hex'), name: uniqueName(cleanName(m.name)), score: 0, num: room.nextNum++, ws: null, online: false, _last: '' };
        room.players.set(id, p); room.byToken.set(p.token, p);
        try { room.game && room.game.onJoin && room.game.onJoin(p); } catch (e) { console.error(e); }
      }
      p.ws = ws; p.online = true; p._last = ''; player = p;
      ws.send(JSON.stringify({ t: 'joined', token: p.token, id: p.id, name: p.name, num: p.num }));
      room.touchMeta(); room.save();
      return;
    }
    if (!player) return;
    if (m.t === 'req') { const g = room.game; if (g && g.assets) room.send(player, { t: 'assets', game: g.id, av: g.av, v: g.assets('player', player) }); return; }
    if (m.t === 'a') {
      try { room.game && room.game.onPlayer(player, String(m.a), m.d || {}); room.touch(); } catch (e) { console.error('player action', e); }
    }
  });
  ws.on('close', () => {
    if (player && player.ws === ws) { player.online = false; player.ws = null; try { room.game && room.game.onLeave && room.game.onLeave(player); } catch (e) {} room.touchMeta(); }
  });
});

function hostMsg(m) {
  if (m.t === 'g') { if (room.game) room.game.onHost(String(m.a), m.d || {}); room.touch(); room.save(); return; }
  if (m.t !== 'h') return;
  const d = m.d || {};
  switch (m.a) {
    case 'setGame': setGame(d.id || null, d.opts); break;
    case 'overlay': room.overlay = d.type ? { type: d.type, text: d.text } : null; room.lastHost = ''; room.touch(); break;
    case 'kick': { const p = room.players.get(d.id); if (p) { try { p.ws && p.ws.close(); } catch (e) {} room.players.delete(p.id); room.byToken.delete(p.token); room.touchMeta(); room.save(); } break; }
    case 'resetScores': for (const p of room.players.values()) p.score = 0; room.touchMeta(); room.save(); break;
    case 'clearPlayers': for (const p of room.players.values()) { try { p.ws && p.ws.close(); } catch (e) {} } room.players.clear(); room.byToken.clear(); room.nextNum = 1; setGame(null); room.touchMeta(); break;
    case 'setWifi': room.wifi = { ssid: String(d.ssid || '').slice(0, 64), pass: String(d.pass || '').slice(0, 64), type: ['WPA', 'WEP', 'nopass'].includes(d.type) ? d.type : 'WPA' }; room.touchMeta(); room.save(); break;
    case 'setTitle': room.title = String(d.title || '').slice(0, 60) || 'Party Game Master'; room.touchMeta(); room.save(); break;
  }
}

setInterval(() => { // heartbeat: drop dead sockets (phones that went to sleep)
  for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; try { ws.ping(); } catch (e) {} }
}, 20000);

// ---------------------------------------------------------------- start
function listen(port, fallback) {
  server.once('error', err => {
    if ((err.code === 'EACCES' || err.code === 'EADDRINUSE') && fallback) { console.log(`  (port ${port} unavailable, using ${fallback})`); listen(fallback); }
    else fatal(new Error('Cannot start server: ' + err.message));
  });
  server.listen(port, '0.0.0.0', () => {
    room.port = server.address().port;
    loadSession();
    const us = urls();
    console.log('\n==============================================================');
    console.log('   PARTY GAME MASTER is running');
    console.log('==============================================================');
    if (PUBLIC_URL) console.log('   Host screen:  ' + PUBLIC_URL + '/host?pin=' + room.pin + '   (projector: ' + PUBLIC_URL + '/display)');
    else console.log('   Host screen (this PC):  http://localhost' + (room.port === 80 ? '' : ':' + room.port) + '/host');
    console.log('   Players join at:');
    if (!us.length) console.log('      (no network found - connect to your Wi-Fi/router or start the Windows Mobile Hotspot)');
    us.forEach(x => console.log('      ' + x.url + '    [' + x.name + ']'));
    console.log('   Remote-control PIN (host from a phone/other PC): ' + room.pin);
    console.log('   Leave this window open during your event. Ctrl+C to quit.');
    console.log('==============================================================\n');
    if (!NO_OPEN) {
      const target = 'http://localhost' + (room.port === 80 ? '' : ':' + room.port) + '/host';
      if (process.platform === 'win32') exec(`start "" "${target}"`); else if (process.platform === 'darwin') exec(`open "${target}"`);
    }
  });
}
const wanted = parseInt(process.env.PORT || '', 10);
if (wanted) listen(wanted); else listen(80, 3000);
process.on('SIGINT', () => { room._saveDirty = true; saveSession(); process.exit(0); });
