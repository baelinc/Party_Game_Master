'use strict';
(function () {
  const isDisplay = location.pathname.startsWith('/display');
  const qs = new URLSearchParams(location.search);
  let pin = qs.get('pin') || localStorage.getItem('pgm_pin') || '';
  const H = { game: null, st: null, ov: null, meta: { online: 0, total: 0, players: [], urls: [], title: 'Party Game Master' }, catalog: [], patterns: {}, urlIdx: 0, ctl: {}, hostPin: '', panelOpen: true, lobbyShown: new Set() };
  window.H = H; H.refresh = () => { H._stageKey = ''; renderStage(); };
  const stageInner = $('#stageInner'), ribbon = $('#ribbon'), ovl = $('#ovl'), panel = $('#panel');
  let api = null;
  if (isDisplay) { panel.classList.add('hide'); $('#panelBtn').classList.add('hide'); }

  const ctx = () => ({ meta: H.meta, patterns: H.patterns, assets: Party.assets, catalog: H.catalog });
  const G = () => Party.games[H.game];
  const send = o => api && api.send(o);
  Party.send = send;

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toast._t); toast._t = setTimeout(() => t.style.display = 'none', 3200); }

  // ---------------------------------------------------------------- connection
  function connect() {
    api = Party.connect({
      role: isDisplay ? 'display' : 'host', pin,
      onmsg(m) {
        switch (m.t) {
          case 'hi': H.hostPin = m.pin; H.catalog = m.catalog; H.patterns = m.patterns; renderAll(); break;
          case 'denied': askPin(); break;
          case 'state': Party.syncTime(m); H.game = m.game; H.st = m.v; H.ov = m.ov; checkAssets(); renderStage(); renderGame(); renderOverlay(); renderTools(); break;
          case 'meta': H.meta = m; renderInfo(); renderRibbon(); renderStage(); renderLobbyDyn(); renderTools(); break;
          case 'assets': Party.assets = m.v || {}; Party.av[m.game] = m.av; renderStage(); break;
          case 'toast': toast(m.msg); break;
        }
      },
    });
  }
  function askPin() {
    const p = prompt('This screen needs the host PIN (shown in the Party Game Master window on the host PC):', pin || '');
    if (p) { localStorage.setItem('pgm_pin', p); location.href = location.pathname + '?pin=' + encodeURIComponent(p); }
  }
  function checkAssets() {
    const g = G(); if (!g || !g.usesAssets || !H.st) return;
    if (H.st.av !== undefined && Party.av[H.game] !== H.st.av) { Party.av[H.game] = H.st.av; send({ t: 'req' }); }
  }

  // ---------------------------------------------------------------- stage
  const wifiStr = w => { const e = x => String(x).replace(/([\\;,:"])/g, '\\$1'); return w.type === 'nopass' ? `WIFI:T:nopass;S:${e(w.ssid)};;` : `WIFI:T:${w.type};S:${e(w.ssid)};P:${e(w.pass)};;`; };
  const hasWifi = () => H.meta.wifi && H.meta.wifi.ssid;
  const joinUrl = () => { const u = H.meta.urls || []; return u.length ? u[Math.min(H.urlIdx, u.length - 1)].url : location.origin; };
  function lobbyHtml() {
    const url = joinUrl(), w = hasWifi() ? H.meta.wifi : null;
    const step = (n, t, qr, sub) => `<div class="center"><div class="st-sub" style="margin-bottom:1vmin"><b style="color:var(--acc)">${n}.</b> ${t}</div><div class="qrbig" style="width:${w ? 30 : 36}vmin;height:${w ? 30 : 36}vmin">${qr}</div><div style="margin-top:1vmin;font-weight:800;font-size:2.4vmin;max-width:34vmin;word-break:break-all">${sub}</div></div>`;
    return `<div class="center" style="margin-top:-1vmin"><img src="img/logo.svg" style="width:11vmin;height:11vmin;vertical-align:middle"> <span class="st-title rainbow" style="font-size:6.4vmin;vertical-align:middle">${esc(H.meta.title)}</span></div>
      <div class="lobbywrap" style="gap:6vmin">${w ? step(1, 'Scan to join the Wi-Fi', Party.qr(wifiStr(w)), '📶 ' + esc(w.ssid)) : ''}${step(w ? 2 : 1, 'Scan to join the game', Party.qr(url), '<span class="url" style="font-size:3vmin">' + esc(url.replace('http://', '')) + '</span>')}</div>
      <div class="st-title" style="font-size:4vmin;text-align:center"><span id="lobCount">0</span> joined</div><div class="namecloud" id="lobNames"></div>`;
  }
  function renderStage() {
    const g = G(); let html;
    try { html = g ? g.stage(H.st, ctx()) : lobbyHtml(); } catch (e) { console.error(e); html = '<div class="st-fill"><div class="st-title">Display error</div><div class="st-sub">' + esc(e.message) + '</div></div>'; }
    const key = (H.game || 'lobby') + html;
    if (key !== H._stageKey) { H._stageKey = key; stageInner.innerHTML = html; H.lobbyShown = new Set(); if (!H.game) renderLobbyDyn(); }
    try { g && g.stageAfter && g.stageAfter(stageInner, H.st, ctx()); } catch (e) { console.error(e); }
  }
  function renderLobbyDyn() {
    const c = $('#lobCount'); if (c) c.textContent = H.meta.online;
    const box = $('#lobNames'); if (!box) return;
    const online = (H.meta.players || []).filter(p => p[3]).sort((a, b) => b[1] - a[1]).slice(0, 70);
    const ids = new Set(online.map(p => p[0]));
    for (const el of [...box.children]) if (!ids.has(el.dataset.id)) el.remove();
    for (const p of online.slice().reverse()) if (!box.querySelector(`[data-id="${p[0]}"]`)) { const s = document.createElement('span'); s.dataset.id = p[0]; s.textContent = p[2]; box.prepend(s); }
  }
  function renderRibbon() {
    const lobby = !H.game; const url = joinUrl();
    ribbon.innerHTML = `<span>📱 Join: <b>${esc(url.replace('http://', ''))}</b></span><span class="mut">•</span><span><b>${H.meta.online}</b> players</span><span class="grow"></span><span class="mut">${esc(H.meta.title)}</span>` +
      (lobby ? '' : `<div class="qrs">${Party.qr(url)}</div>` + (hasWifi() ? `<div class="qrs" style="right:13vmin" title="Wi-Fi">${Party.qr(wifiStr(H.meta.wifi))}</div>` : ''));
  }
  function renderOverlay() {
    const o = H.ov;
    if (!o) { ovl.classList.remove('show'); ovl.innerHTML = ''; H._ovKey = ''; return; }
    if (o.type === 'lb') {
      const t = o.top || []; const key = JSON.stringify(t);
      if (key === H._ovKey) return; H._ovKey = key;
      const pod = [1, 0, 2].map(i => t[i] ? `<div class="pl p${i + 1}"><div style="font-size:5vmin">${['🥇', '🥈', '🥉'][i]}</div><div class="nm">${esc(t[i][0])}</div><div class="sc">${fmt(t[i][1])} pts</div></div>` : '').join('');
      ovl.innerHTML = `<div class="st-fill" style="width:100%"><div class="st-title rainbow" style="font-size:7vmin">🏆 Leaderboard</div><div class="podium">${pod}</div>
        <table class="lb">${t.slice(3).map((r, i) => `<tr><td>${i + 4}. ${esc(r[0])}</td><td>${fmt(r[1])}</td></tr>`).join('')}</table></div>`;
      ovl.classList.add('show');
      if (!H._lbShown) { Party.fanfare(); Party.confetti(120); } H._lbShown = true;
    }
    if (o.type !== 'lb') H._lbShown = false;
  }

  // ---------------------------------------------------------------- panel
  function renderInfo() {
    const m = H.meta; const urls = m.urls || [];
    const html = `<h4>Event</h4>
      <div class="field"><input id="titleIn" value="${esc(m.title)}" maxlength="60" title="Event title shown on the big screen"></div>
      <div class="row" style="margin-bottom:.4rem"><span class="pill">🟢 ${m.online} online</span><span class="pill">${m.total} joined</span></div>
      <details ${hasWifi() ? '' : 'open'}><summary>📶 Wi-Fi QR code ${hasWifi() ? '(' + esc(m.wifi.ssid) + ')' : '(set up)'}</summary>
        <div class="field"><span>Network name (SSID)</span><input id="wf_ssid" value="${esc((m.wifi || {}).ssid || '')}" autocomplete="off"></div>
        <div class="field"><span>Password</span><input id="wf_pass" value="${esc((m.wifi || {}).pass || '')}" autocomplete="off"></div>
        <div class="field"><span>Security</span><select id="wf_type"><option value="WPA" ${(m.wifi || {}).type !== 'WEP' && (m.wifi || {}).type !== 'nopass' ? 'selected' : ''}>WPA/WPA2/WPA3</option><option value="WEP" ${(m.wifi || {}).type === 'WEP' ? 'selected' : ''}>WEP</option><option value="nopass" ${(m.wifi || {}).type === 'nopass' ? 'selected' : ''}>Open (no password)</option></select></div>
        <button class="btn sm ok" data-fn="wifiSave">Save &amp; show on screen</button></details>
      <div style="font-size:.78rem;margin-top:.5rem" class="mut">Players open (click one to use it on the big screen):</div>
      ${urls.length ? urls.map((u, i) => `<div class="pitem"><button class="btn sm ${i === H.urlIdx ? 'on' : ''}" data-fn="pickUrl" data-d='{"i":${i}}'>${esc(u.url)}</button><span class="mut">${esc(u.name)}</span></div>`).join('') : '<div class="bad" style="color:#ff8b95">No network detected. Connect this PC to your router/Wi-Fi, or turn on Windows Mobile Hotspot.</div>'}
      <div style="font-size:.75rem;margin-top:.5rem" class="mut">Control from your phone: <b>${esc(joinUrl())}/host?pin=${esc(H.hostPin)}</b> &nbsp;|&nbsp; Projector-only view: <b>/display</b></div>`;
    if (html === H._infoHtml) return; H._infoHtml = html;
    Party.preserve(panel, H.ctl, () => { $('#pInfo').innerHTML = html; });
  }
  function renderGame() {
    if (isDisplay) return; const el = $('#pGame'); const g = G();
    let html;
    if (!H.game) {
      html = `<div class="sect"><h4>Choose a game</h4><div class="gamegrid">${H.catalog.map(c => `<button class="gtile" data-h="setGame" data-d='{"id":"${c.id}"}'><div class="i">${c.icon}</div><div class="n">${esc(c.name)}</div><div class="b">${esc(c.blurb)}</div></button>`).join('')}</div></div>`;
    } else {
      const c = H.catalog.find(x => x.id === H.game) || {};
      let body = ''; try { body = g.controls(H.st, ctx()); } catch (e) { console.error(e); body = 'Control error: ' + esc(e.message); }
      html = `<div class="sect"><div class="row" style="margin-bottom:.6rem"><b class="grow">${c.icon || ''} ${esc(c.name || '')}</b><button class="btn sm" data-h="setGame" data-d='{"id":null}' data-confirm="Leave this game and go back to the games menu? (Bingo cards/progress will be lost)">☰ Games menu</button></div>${body}</div>`;
    }
    if (html === H._gameHtml) return; H._gameHtml = html;
    if (H._ctlGame !== H.game) { H.ctl = {}; H._ctlGame = H.game; }
    Party.preserve(panel, H.ctl, () => { el.innerHTML = html; });
  }
  function renderTools() {
    if (isDisplay) return;
    const m = H.meta; const lb = H.ov && H.ov.type === 'lb';
    const plist = (m.players || []).slice().sort((a, b) => b[1] - a[1]);
    const q = (H.ctl.psearch || '').toLowerCase();
    const shown = plist.filter(p => !q || p[2].toLowerCase().includes(q)).slice(0, 150);
    const html = `<h4>Party tools</h4>
      <div class="row"><button class="btn sm ${lb ? 'on' : ''}" data-h="overlay" data-d='{"type":${lb ? 'null' : '"lb"'}}'>🏆 ${lb ? 'Hide' : 'Show'} leaderboard</button>
      <button class="btn sm" data-fn="fullscreen">⛶ Fullscreen</button>
      <button class="btn sm" data-fn="mute">${Party.mute ? '🔇 Sound off' : '🔊 Sound on'}</button></div>
      <details style="margin-top:.6rem"><summary>👥 Players (${m.total})</summary>
        <input id="psearch" placeholder="Search players…" style="margin-bottom:.4rem">
        <div class="plist">${shown.map(p => `<div class="pr"><span class="dot ${p[3] ? 'on' : ''}"></span><span class="mut">#${p[1]}</span><span class="grow">${esc(p[2])}</span><span>${fmt(p[4])}</span><button class="btn sm bad" data-h="kick" data-d='{"id":"${p[0]}"}' data-confirm="Remove ${esc(p[2]).replace(/'/g, '')}?">✕</button></div>`).join('') || '<span class="mut">Nobody yet</span>'}${plist.length > shown.length ? `<div class="mut">…and ${plist.length - shown.length} more (use search)</div>` : ''}</div>
      </details>
      <details style="margin-top:.4rem"><summary>⚙️ Reset</summary><div class="row">
        <button class="btn sm warn" data-h="resetScores" data-confirm="Reset everyone's score to 0?">Reset scores</button>
        <button class="btn sm bad" data-h="clearPlayers" data-confirm="Remove ALL players and start a fresh party?">New party (remove all)</button></div></details>`;
    if (html === H._toolsHtml) return; H._toolsHtml = html;
    Party.preserve(panel, H.ctl, () => { $('#pTools').innerHTML = html; });
  }
  function renderAll() { renderInfo(); renderRibbon(); renderStage(); renderGame(); renderOverlay(); renderTools(); }

  // ---------------------------------------------------------------- events
  Party.track(panel, H.ctl);
  panel.addEventListener('click', onClick);
  stageInner.addEventListener('click', onClick);
  ovl.addEventListener('click', () => { if (H.ov) send({ t: 'h', a: 'overlay', d: { type: null } }); });
  function onClick(e) {
    const el = e.target.closest('[data-g],[data-h],[data-fn]'); if (!el) return;
    if (el.dataset.confirm && !confirm(el.dataset.confirm)) return;
    let d = {}; try { d = JSON.parse(el.dataset.d || '{}'); } catch (x) {}
    if (el.dataset.from) { const c = $(el.dataset.from); if (c) Object.assign(d, Party.collect(c)); }
    if (el.dataset.fn) return Party.fns[el.dataset.fn](el, d);
    if (el.dataset.g) send({ t: 'g', a: el.dataset.g, d });
    else send({ t: 'h', a: el.dataset.h, d });
  }
  panel.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'titleIn') { delete H.ctl.titleIn; return send({ t: 'h', a: 'setTitle', d: { title: el.value } }); }
    const grp = el.closest('[data-grp]');
    if (grp) { const [act, key] = grp.dataset.grp.split(':'); const ids = $$('input:checked', grp).map(x => x.value); return send({ t: 'g', a: act, d: { [key]: ids } }); }
    if (el.dataset.gchange) {
      const v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value : el.value;
      delete H.ctl[el.name || el.id]; send({ t: 'g', a: el.dataset.gchange, d: { [el.name || el.id]: v } });
    }
  });
  panel.addEventListener('input', e => { if (e.target.id === 'psearch') { H.ctl.psearch = e.target.value; H._toolsHtml = ''; renderTools(); } });
  panel.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.dataset.enter) { const b = $(e.target.dataset.enter); if (b) b.click(); }
  });
  Party.fns.wifiSave = () => { send({ t: 'h', a: 'setWifi', d: { ssid: $('#wf_ssid').value, pass: $('#wf_pass').value, type: $('#wf_type').value } }); H._stageKey = ''; };
  Party.fns.pickUrl = (el, d) => { H.urlIdx = d.i; H._stageKey = ''; renderInfo(); renderRibbon(); renderStage(); };
  Party.fns.fullscreen = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); };
  Party.fns.mute = () => { Party.mute = !Party.mute; H._toolsHtml = ''; renderTools(); };
  const togglePanel = () => { panel.classList.toggle('hide'); };
  $('#panelBtn').onclick = togglePanel;
  document.addEventListener('keydown', e => {
    if (e.key === 'F2') { e.preventDefault(); togglePanel(); }
    if (e.key === 'Escape' && H.ov) send({ t: 'h', a: 'overlay', d: { type: null } });
    if (/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''))) return;
    const g = G(); if (g && g.key) g.key(e, H.st, send);
  });
  // make sounds respect mute
  const _beep = Party.beep; Party.beep = (...a) => { if (!Party.mute) _beep(...a); };
  if (isDisplay) document.body.style.cursor = 'none';
  connect();
})();
