'use strict';
(function () {
  const store = {};
  const join = $('#join'), main = $('#main'), screen = $('#pscreen');
  let token = localStorage.getItem('pgm_token') || '', name = localStorage.getItem('pgm_name') || '';
  let api = null, joined = false, cur = { game: null, v: null, ov: null, me: { n: name, s: 0, num: 0 }, title: '' };

  const send = o => api && api.send(o);
  Party.send = o => send(o);
  Party.act = (a, d) => send({ t: 'a', a, d: d || {} });

  function toast(msg, good) {
    const t = $('#toast'); t.textContent = msg; t.className = good ? 'good' : ''; t.style.display = 'block';
    clearTimeout(toast._t); toast._t = setTimeout(() => t.style.display = 'none', 2800);
  }
  Party.toast = toast;

  function doJoin() {
    const n = $('#nameIn').value.trim(); if (n.length < 2) { $('#nameIn').focus(); toast('Please enter your name (at least 2 letters) so the host can call you!'); return; }
    name = n; localStorage.setItem('pgm_name', n); send({ t: 'join', name: n, token });
  }
  $('#joinBtn').onclick = doJoin;
  $('#nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') doJoin(); });
  $('#nameIn').value = name;

  api = Party.connect({
    role: 'player',
    onopen() { $('#conn').style.display = 'none'; if (name) send({ t: 'join', name, token }); else showJoin(); },
    onclose() { $('#conn').style.display = 'block'; },
    onmsg(m) {
      switch (m.t) {
        case 'joined': token = m.token; name = m.name; localStorage.setItem('pgm_token', token); localStorage.setItem('pgm_name', name); joined = true; join.classList.add('hide'); main.classList.remove('hide'); break;
        case 'view': Party.syncTime(m); cur = m; render(); break;
        case 'toast': toast(m.msg, m.good); if (navigator.vibrate) navigator.vibrate(m.good ? [80, 40, 80] : 40); break;
        case 'assets': Party.assets = m.v || {}; Party.av[m.game] = m.av; render(true); break;
      }
    },
  });
  function showJoin() { join.classList.remove('hide'); main.classList.add('hide'); }

  function lobby() {
    const me = cur.me || {};
    return `<div class="pwait"><div class="em">🎉</div><div class="pbig">You're in, ${esc(me.n)}!</div><p class="mut">Waiting for the host to start a game…</p>
      <div class="pcard center"><div class="mut">Your ticket number</div><div style="font-size:3rem;font-weight:900;color:var(--acc)">#${me.num}</div><div class="mut" style="font-size:.8rem">Keep this handy for prize draws</div></div></div>`;
  }
  function lbView() {
    const o = cur.ov, me = cur.me || {};
    return `<div class="pwait"><div class="em">🏆</div><div class="pbig">Leaderboard</div>
      <div class="pcard center"><div class="mut">Your rank</div><div style="font-size:3.4rem;font-weight:900;color:var(--acc)">#${o.rank || '-'}</div><div>${fmt(me.s || 0)} points</div></div>
      <div class="pcard" style="width:100%">${(o.top || []).map((r, i) => `<div class="row"><b>${i + 1}.</b><span class="grow">${esc(r[0])}</span><b>${fmt(r[1])}</b></div>`).join('')}</div></div>`;
  }

  function render(force) {
    if (!joined) return;
    const me = cur.me || {};
    $('#pName').textContent = me.n || name; $('#pNum').textContent = '#' + (me.num || ''); $('#pScore').textContent = fmt(me.s || 0) + ' pts';
    const g = Party.games[cur.game]; let html, key;
    try {
      if (cur.ov && cur.ov.type === 'lb') { html = lbView(); key = 'lb' + html; }
      else if (!cur.game || !g) { html = lobby(); key = 'lobby' + html; }
      else { html = g.phone(cur.v, me, { assets: Party.assets, now: Party.now }); key = cur.game + (g.phoneSig ? g.phoneSig(cur.v) : html); }
    } catch (e) { console.error(e); html = '<div class="pwait">Something went wrong. Please refresh the page.</div>'; key = 'err'; }
    if (key !== render._key || force === true && g && g.rerenderOnAssets) { render._key = key; Party.preserve(screen, store, () => { screen.innerHTML = html; }); }
    try { g && cur.game && !(cur.ov && cur.ov.type === 'lb') && g.phoneAfter && g.phoneAfter(screen, cur.v, me); } catch (e) { console.error(e); }
    // assets (phone-side)
    if (g && g.usesAssets && cur.v && cur.v.av !== undefined && Party.av[cur.game] !== cur.v.av) { Party.av[cur.game] = cur.v.av; send({ t: 'req' }); }
  }

  Party.track(screen, store);
  screen.addEventListener('click', e => {
    const el = e.target.closest('[data-a],[data-fn]'); if (!el || el.disabled) return;
    let d = {}; try { d = JSON.parse(el.dataset.d || '{}'); } catch (x) {}
    if (el.dataset.from) { const c = $(el.dataset.from); if (c) Object.assign(d, Party.collect(c)); }
    if (el.dataset.fn) return Party.fns[el.dataset.fn](el, d);
    if (navigator.vibrate && !el.dataset.quiet) navigator.vibrate(15);
    send({ t: 'a', a: el.dataset.a, d });
  });
  screen.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.enter) { const b = $(e.target.dataset.enter); if (b) b.click(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
})();
