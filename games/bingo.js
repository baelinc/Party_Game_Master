'use strict';
const { randomInt } = require('crypto');
const core = require('./bingo-core.js');
const MUSIC = require('./music-lists.js');

const WIN_POINTS = 100;
const DEFAULT_ACTIVE = { '75': ['line'], '90': ['line1'], custom: ['line'], music: ['line'] };
const fs = require('fs'), path = require('path');
const AUDIO = /\.(mp3|m4a|wav|ogg|aac|flac)$/i;
const musicDirs = () => [path.join(process.cwd(), 'music'), path.join(__dirname, '..', 'music')];

function newState() {
  return {
    variant: '75', status: 'setup', round: 1,
    cfg: { cardsPer: 1, autoDaub: true, speed: 8, freeCenter: true, lateCards: true, items: [], hideTitle: false, clip: 45, start: 0, randStart: true, play: true },
    revealed: false, music: {},
    active: ['line'], custom: [], called: [], cards: {}, byOwner: {}, nextCard: 1,
    claims: [], falseClaims: 0, winners: [], verify: null, celebrate: null, auto: false,
  };
}

function create(room, opts, saved) {
  const s = saved || newState();
  let timer = null, cs = new Set(s.called), sigs = new Set(Object.values(s.cards).map(c => c.cells.join('|')));
  const lastClaim = new Map();
  if (saved) s.auto = false;

  const catalog = () => (s.variant === '90' ? core.P90 : core.P75).concat(s.custom.map(c => ({ id: c.id, name: c.name, group: 'Custom', masks: [{ l: c.name, c: c.cells }], need: 1 })));
  const activePats = () => { const cat = catalog(); return s.active.map(id => cat.find(p => p.id === id)).filter(Boolean); };
  const pool = () => s.variant === '90' ? Array.from({ length: 90 }, (_, i) => i + 1) : isTxt() ? s.cfg.items : Array.from({ length: 75 }, (_, i) => i + 1);
  const isTxt = () => s.variant === 'custom' || s.variant === 'music';
  const rebuild = () => { cs = new Set(s.called); };

  function genCard() {
    for (let tries = 0; tries < 200; tries++) {
      const cells = s.variant === '90' ? core.gen90() : isTxt() ? core.genCustom(s.cfg.items, s.cfg.freeCenter) : core.gen75(s.cfg.freeCenter);
      const sig = cells.join('|');
      if (!sigs.has(sig)) { sigs.add(sig); return cells; }
    }
    return core.gen75(s.cfg.freeCenter);
  }
  function dealTo(p) {
    if (s.byOwner[p.id] && s.byOwner[p.id].length) return;
    s.byOwner[p.id] = [];
    for (let i = 0; i < s.cfg.cardsPer; i++) {
      const n = s.nextCard++;
      s.cards[n] = { n, owner: p.id, cells: genCard() };
      s.byOwner[p.id].push(n);
    }
  }
  function dealAll() { s.cards = {}; s.byOwner = {}; s.nextCard = 1; sigs = new Set(); for (const p of room.players.values()) dealTo(p); }

  function stopAuto() { s.auto = false; clearTimeout(timer); timer = null; }
  function schedule() {
    clearTimeout(timer); timer = null;
    if (!s.auto || s.status !== 'running') return;
    const gap = Math.max(2, s.cfg.speed) * 1000, song = s.variant === 'music' && s.cfg.play && Object.keys(s.music || {}).length;
    // music with audio: wait for the clip to finish, then the gap (host page reports 'songDone'; this is the fallback)
    timer = setTimeout(() => { if (!drawNext()) s.auto = false; schedule(); room.touch(); }, song ? (s.cfg.clip > 0 ? s.cfg.clip * 1000 + 1500 : 240000) + gap : gap);
  }
  function drawNext() {
    const rest = pool().filter(v => !cs.has(v));
    if (!rest.length) return false;
    const v = rest[randomInt(rest.length)];
    s.called.push(v); cs.add(v); room.save();
    return true;
  }

  function describe(n) {
    const card = s.cards[n];
    if (!card) return { n, missing: true };
    const owner = room.players.get(card.owner);
    const pats = activePats();
    const r = core.evalCard(card.cells, cs, pats);
    const at = r.win ? core.firstWinCall(card.cells, s.called, pats) : 0;
    return {
      n, name: owner ? owner.name : '?', num: owner ? owner.num : 0, cells: card.cells, win: r.win,
      hits: r.hits, highlight: r.cells, closest: r.closest, completedAt: at, callsSince: r.win ? s.called.length - at : 0,
      completedBy: at ? s.called[at - 1] : null, round: s.round, calls: s.called.length,
    };
  }

  const g = {
    host() {
      return {
        variant: s.variant, cfg: s.cfg, status: s.status, round: s.round, active: s.active, custom: s.custom,
        called: s.called, revealed: s.revealed, music: s.variant === 'music' ? s.music : undefined, musicLists: s.variant === 'music' && s.status === 'setup' ? Object.keys(MUSIC) : undefined, remaining: pool().length - s.called.length, auto: s.auto,
        claims: s.claims.map(c => ({ n: c.n, name: (room.players.get(c.pid) || {}).name || '?', at: c.at })),
        falseClaims: s.falseClaims, winners: s.winners, verify: s.verify, celebrate: s.celebrate,
        cardCount: Object.keys(s.cards).length, players: room.players.size,
      };
    },
    view(p) {
      const mine = (s.byOwner[p.id] || []).map(n => {
        const c = s.cards[n];
        return { n, cells: c.cells, can: s.status === 'running' && s.cfg.autoDaub ? core.evalCard(c.cells, cs, activePats()).win : false };
      });
      return {
        variant: s.variant, status: s.status, round: s.round, cards: mine, called: s.variant === 'music' && s.cfg.hideTitle && !s.revealed ? s.called.slice(0, -1) : s.called, autoDaub: s.cfg.autoDaub,
        patterns: activePats().map(x => x.name),
        hidden: s.variant === 'music' && s.cfg.hideTitle && !s.revealed && s.called.length > 0,
        won: s.winners.filter(w => w.pid === p.id && w.round === s.round).map(w => w.n),
        winners: s.winners.filter(w => w.round === s.round).map(w => w.name + ' (#' + w.n + ')'),
        free: s.cfg.freeCenter,
      };
    },
    onJoin(p) { if (s.status === 'running' && s.cfg.lateCards) dealTo(p); },
    onPlayer(p, a, d) {
      if (a !== 'bingo' || s.status !== 'running') return;
      const n = +d.n; const card = s.cards[n];
      if (!card || card.owner !== p.id) return;
      const now = Date.now();
      if (now - (lastClaim.get(p.id) || 0) < 3000) return room.toast(p, 'Hold on a moment before claiming again…');
      lastClaim.set(p.id, now);
      const r = core.evalCard(card.cells, cs, activePats());
      if (r.win) {
        if (!s.claims.find(c => c.n === n)) s.claims.push({ n, pid: p.id, at: now });
        stopAuto(); room.hostToast('BINGO claim: card #' + n + ' (' + p.name + ')');
        room.send(p, { t: 'toast', msg: '🎉 Claim sent! The host is verifying card #' + n, good: 1 });
      } else { s.falseClaims++; room.send(p, { t: 'toast', msg: 'Not a bingo yet — keep playing!' }); }
      room.touch();
    },
    onHost(a, d) {
      switch (a) {
        case 'cfg': if (s.status === 'setup' || ['autoDaub', 'speed', 'lateCards'].some(k => k in d)) {
          for (const k of ['cardsPer', 'autoDaub', 'speed', 'freeCenter', 'lateCards', 'hideTitle', 'play', 'randStart', 'clip', 'start']) if (k in d) s.cfg[k] = k === 'cardsPer' ? Math.max(1, Math.min(10, +d[k] || 1)) : k === 'speed' ? Math.max(2, Math.min(60, +d[k] || 8)) : k === 'clip' ? Math.max(0, Math.min(600, +d[k] || 0)) : k === 'start' ? Math.max(0, Math.min(600, +d[k] || 0)) : !!d[k];
          if (Array.isArray(d.items)) s.cfg.items = [...new Set(d.items.map(x => String(x).trim().slice(0, 40)).filter(Boolean))];
          if ('speed' in d) schedule();
        } break;
        case 'loadMusic': {
          let dir = musicDirs().find(p => fs.existsSync(p)), files = [];
          try { files = dir ? fs.readdirSync(dir).filter(n => AUDIO.test(n)).sort() : []; } catch (e) {}
          if (!files.length) return room.hostToast('No audio files found. Put MP3 files in the "music" folder next to the program (' + musicDirs()[0] + ') and try again.');
          s.music = {}; const items = [];
          for (const fn of files.slice(0, 300)) { const t = fn.replace(AUDIO, '').replace(/_/g, ' ').trim(); if (!s.music[t]) { s.music[t] = fn; items.push(t); } }
          s.cfg.items = items; room.hostToast('Loaded ' + items.length + ' songs from the music folder'); break;
        }
        case 'musicPreset': { const l = MUSIC[d.k]; if (l && s.status === 'setup') { s.cfg.items = l.slice(); s.music = {}; } break; }
        case 'reveal': s.revealed = true; break;
        case 'variant': if (s.status === 'setup' && DEFAULT_ACTIVE[d.v]) { s.variant = d.v; s.active = DEFAULT_ACTIVE[d.v].slice(); s.custom = []; } break;
        case 'patterns': s.active = (d.ids || []).filter(id => catalog().some(p => p.id === id)); if (!s.active.length) s.active = DEFAULT_ACTIVE[s.variant].slice(); break;
        case 'addCustom': {
          const cells = [...new Set((d.cells || []).map(Number).filter(i => i >= 0 && i < 25))].sort((x, y) => x - y);
          if (!cells.length || s.variant === '90') break;
          const id = 'c' + (s.custom.length + 1) + '_' + Date.now() % 10000;
          s.custom.push({ id, name: String(d.name || 'Custom shape ' + (s.custom.length + 1)).slice(0, 30), cells }); s.active.push(id); break;
        }
        case 'start': {
          if (s.status !== 'setup') break;
          if (isTxt() && s.cfg.items.length < (s.cfg.freeCenter ? 24 : 25)) return room.hostToast('' + (s.variant === 'music' ? 'Music' : 'Custom') + ' bingo needs at least ' + (s.cfg.freeCenter ? 24 : 25) + ' items (30+ recommended).');
          dealAll(); s.status = 'running'; s.round = 1; s.called = []; rebuild(); break;
        }
        case 'call': if (s.status === 'running') { s.verify = null; s.revealed = false; if (!drawNext()) room.hostToast('Everything has been called!'); } break;
        case 'callManual': if (s.status === 'running') {
          let v = isTxt() ? String(d.v) : +d.v;
          if (!pool().includes(v)) return room.hostToast('Not a valid value for this game');
          if (cs.has(v)) return room.hostToast(v + ' was already called');
          s.called.push(v); cs.add(v); s.verify = null; s.revealed = false; room.save();
        } break;
        case 'undo': if (s.called.length) { s.called.pop(); rebuild(); s.verify = null; s.revealed = true; } break;
        case 'auto': s.auto = !!d.on; schedule(); break;
        case 'songDone': if (s.auto && s.status === 'running' && s.variant === 'music' && d.n === s.called.length) {
          clearTimeout(timer); timer = setTimeout(() => { if (!drawNext()) s.auto = false; schedule(); room.touch(); }, Math.max(2, s.cfg.speed) * 1000); } break;
        case 'verify': { const n = parseInt(d.n, 10); s.verify = describe(n); s.celebrate = null; s.claims = s.claims.filter(c => c.n !== n); break; }
        case 'closeVerify': s.verify = null; break;
        case 'dismissClaim': s.claims = s.claims.filter(c => c.n !== +d.n); break;
        case 'confirmWinner': {
          const n = +d.n; const card = s.cards[n]; if (!card) break;
          const v = describe(n); if (!v.win && !d.force) return room.hostToast('That card is not a winner (use override to force).');
          if (s.winners.some(w => w.n === n && w.round === s.round)) break;
          const owner = room.players.get(card.owner);
          s.winners.push({ round: s.round, n, pid: card.owner, name: owner ? owner.name : '?', pattern: v.hits.map(h => h.name).join(' + ') || 'Host override', at: Date.now() });
          room.award(owner, WIN_POINTS); stopAuto();
          s.celebrate = v; s.verify = null; s.claims = s.claims.filter(c => c.n !== n); break;
        }
        case 'closeCelebrate': s.celebrate = null; break;
        case 'nextRound': s.revealed = false; stopAuto(); s.called = []; rebuild(); s.claims = []; s.verify = null; s.celebrate = null; s.falseClaims = 0; s.round++; break;
        case 'newCards': stopAuto(); dealAll(); s.called = []; rebuild(); s.claims = []; s.verify = null; s.celebrate = null; s.round++; break;
        case 'reset': stopAuto(); Object.assign(s, newState(), { cfg: s.cfg }); s.cards = {}; s.byOwner = {}; cs = new Set(); sigs = new Set(); break;
      }
    },
    serialize() { return s; },
    destroy() { clearTimeout(timer); },
  };
  return g;
}

module.exports = {
  id: 'bingo', name: 'Bingo', icon: '🎱', cat: 'Classic',
  blurb: '75-ball, 90-ball, custom-word or MUSIC bingo with every winning pattern, card numbers and instant win verification.',
  create, restore: (room, data) => create(room, {}, data),
};
