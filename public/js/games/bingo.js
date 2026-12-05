'use strict';
(function () {
  const PRESETS = {
    xmas: ['Santa hat', 'Ugly sweater', 'Jingle Bells plays', 'Someone says "Merry Christmas"', 'Eggnog', 'Candy cane', 'Mistletoe', 'Gift wrap', 'Reindeer', 'Snowman', 'Fruitcake', 'Christmas tree', 'Elf', 'Wreath', 'Stocking', 'Cookies', 'Hot cocoa', 'Tinsel', 'Sleigh bells', 'Gingerbread', 'Fireplace', 'Nutcracker', 'Twinkle lights', 'Secret Santa', 'Carolers', 'Snowflake', 'Ornament', 'Poinsettia', 'Bow on a gift', 'Rudolph', 'Angel', 'Star on top'],
    party: ['Someone dancing', 'Group selfie', 'Phone dies', 'Spilled drink', 'Cheers!', 'Someone sings', 'Bad dad joke', 'Birthday song', 'Karaoke', 'Balloon pops', 'Photo bomb', 'Lost keys', 'Someone is late', 'Toast', 'Conga line', 'Old friends meet', 'Someone tells a story', 'Free seat', 'Dessert table', 'DJ request', 'Lights flicker', 'Hat on', 'Loud laugh', 'Funny shirt', 'Hugging', 'Bad pun', 'Vegetarian option', 'Selfie stick', 'Napkin art', 'Name tag', 'Handshake', 'Encore!'],
    work: ['Synergy', 'Circle back', "You're on mute", 'Can everyone see my screen?', 'Let\'s take this offline', 'Low-hanging fruit', 'Touch base', 'Action items', 'Deep dive', 'Bandwidth', 'Moving forward', 'At the end of the day', 'Pivot', 'Stakeholders', 'Quick question', 'Next steps', 'Per my last email', 'Value add', 'Out of the box', 'Ping me', 'Agile', 'Roadmap', 'Align', 'Leverage', 'Scalable', 'Drill down', 'KPI', 'Win-win', 'Takeaway', 'Game changer', 'Run it up the flagpole', 'Ballpark'],
  };
  const isTxt = v => v === 'custom' || v === 'music';
  const hiddenLast = st => st.variant === 'music' && st.cfg.hideTitle && !st.revealed && st.called.length > 0;
  const shown = st => hiddenLast(st) ? st.called.slice(0, -1) : st.called;
  const letter = v => 'BINGO'[Math.min(4, Math.floor((v - 1) / 15))];
  const ballText = (variant, v) => variant === '75' ? letter(v) + '-' + v : String(v);
  const lc = v => LCOL[letter(v)];

  function cardHtml(cells, o) {
    const v = o.variant, is90 = v === '90';
    let h = `<div class="bc ${is90 ? 'g9' : 'g5'} ${v === 'custom' || v === 'music' ? 'txt' : ''}">`;
    if (v === '75') h += 'BINGO'.split('').map(l => `<div class="h L-${l}">${l}</div>`).join('');
    cells.forEach((val, i) => {
      let cls = 'c';
      if (val === null) cls += is90 ? ' blank' : ' free';
      else if (o.called && o.called.has(val)) cls += ' called';
      else if (o.daubs && o.daubs.has(i)) cls += ' called';
      if (o.win && o.win.has(i)) cls += ' win';
      if (o.miss && o.miss.has(i)) cls += ' miss';
      if (o.tap && val !== null) cls += ' tap';
      const txt = val === null ? (is90 ? '' : v === '75' ? 'FREE' : '★') : esc(val);
      h += `<div class="${cls}"${o.tap && val !== null ? ` data-fn="daub" data-d='{"n":${o.n},"i":${i}}'` : ''}>${txt}</div>`;
    });
    return h + '</div>';
  }
  const catalog = (st, ctx) => ((st.variant === '90' ? ctx.patterns.p90 : ctx.patterns.p75) || []).map(p => ({ id: p.id, name: p.name, group: p.group, need: p.need, masks: p.masks.map(m => m.c) }))
    .concat((st.custom || []).map(c => ({ id: c.id, name: c.name, group: 'Custom', need: 1, masks: [c.cells] })));

  function ballHtml(variant, v, size) {
    if (variant === 'music') return `<div class="ball" style="width:${size * 1.6}vmin;min-height:${size * .9}vmin;border-radius:3vmin;background:linear-gradient(135deg,#1368ce,#7c4dff);font-size:${size * .15}vmin;padding:2vmin;text-align:center;line-height:1.1;flex-direction:column"><div style="font-size:2.2em">🎵</div>${esc(v)}</div>`;
    if (variant === 'custom') return `<div class="ball" style="width:${size * 1.6}vmin;min-height:${size * .7}vmin;border-radius:3vmin;background:linear-gradient(135deg,#7c4dff,#ff4fa3);font-size:${size * .16}vmin;padding:2vmin;text-align:center;line-height:1.1">${esc(v)}</div>`;
    const bg = variant === '75' ? lc(v) : '#7c4dff';
    return `<div class="ball" style="width:${size}vmin;height:${size}vmin;font-size:${size * .5}vmin;background:radial-gradient(circle at 32% 28%,#fff8,${bg} 40%,${bg})">${variant === '75' ? `<div class="l">${letter(v)}</div>` : ''}<div class="n">${v}</div></div>`;
  }
  function boardHtml(st) {
    const sh = shown(st), cs = new Set(sh), last = sh[sh.length - 1];
    if (st.variant === '75') {
      let h = '<div class="board b75">';
      'BINGO'.split('').forEach((l, r) => { h += `<div class="hd L-${l}">${l}</div>`; for (let n = r * 15 + 1; n <= r * 15 + 15; n++) h += `<div class="bn ${cs.has(n) ? 'on' : ''} ${n === last ? 'last' : ''}">${n}</div>`; });
      return h + '</div>';
    }
    if (st.variant === '90') { let h = '<div class="board b90">'; for (let n = 1; n <= 90; n++) h += `<div class="bn ${cs.has(n) ? 'on' : ''} ${n === last ? 'last' : ''}">${n}</div>`; return h + '</div>'; }
    return `<div class="cloud" style="gap:1vmin">${st.cfg.items.map(it => `<span style="font-size:${st.cfg.items.length > 40 ? 1.9 : 2.4}vmin;font-weight:800;padding:.6vmin 1.4vmin;border-radius:99px;background:${cs.has(it) ? '#fff' : '#ffffff18'};color:${cs.has(it) ? '#1b1140' : '#ffffff77'};animation:none">${esc(it)}</span>`).join('')}</div>`;
  }
  function patChips(st, ctx) {
    const cat = catalog(st, ctx); const is90 = st.variant === '90';
    return st.active.map(id => cat.find(p => p.id === id)).filter(Boolean).map(p => `<div class="chip">${Party.mini(p.masks, is90)}<span>${esc(p.name)}${p.need > 1 ? '' : ''}</span></div>`).join('');
  }

  function verifyHtml(v, st, celebrate) {
    if (v.missing) return `<div class="st-fill" style="position:absolute;inset:0;z-index:9;background:#0a0620f2"><div class="vres no">Card #${v.n} does not exist</div></div>`;
    const called = new Set(st.called); const win = new Set(v.highlight), miss = new Set(v.closest ? v.closest.missing : []);
    const card = cardHtml(v.cells, { variant: st.variant, called, win: v.win ? win : null, miss: v.win ? null : miss });
    let info;
    const completed = v.win && v.completedAt ? `<div class="st-sub" style="text-align:left">Completed on call #${v.completedAt}${v.completedBy != null ? ' (' + esc(ballText(st.variant, v.completedBy)) + ')' : ''}${v.callsSince > 0 ? ` — <b style="color:var(--acc)">${v.callsSince} call${v.callsSince > 1 ? 's' : ''} ago</b>` : ' — <b style="color:var(--ok)">on the latest call</b>'}</div>` : '';
    if (v.win) {
      info = `<div class="vres ok">${celebrate ? '🎉 WINNER! 🎉' : '✅ VALID BINGO!'}</div>
        <div style="font-size:5vmin;font-weight:900">Card #${v.n}</div><div style="font-size:3.4vmin">${esc(v.name)}</div>
        <div style="font-size:3vmin;margin:1.4vmin 0;color:var(--acc);font-weight:800">${v.hits.map(h => esc(h.name) + (h.labels && h.labels.length ? ' <span style="color:#fff;font-weight:600">(' + h.labels.map(esc).join(', ') + ')</span>' : '')).join('<br>')}</div>${completed}
        <div class="st-sub" style="text-align:left;margin-top:1vmin">🟥 called &nbsp; 🟩 winning spaces</div>`;
    } else {
      const c = v.closest;
      info = `<div class="vres no">❌ NOT A WINNER</div><div style="font-size:5vmin;font-weight:900">Card #${v.n}</div><div style="font-size:3.4vmin">${esc(v.name)}</div>
        ${c ? `<div class="st-sub" style="text-align:left;margin-top:1.4vmin">Closest: <b style="color:var(--acc)">${esc(c.name)}</b><br>still needs <b>${c.missing.length}</b> more space${c.missing.length > 1 ? 's' : ''} (dashed)</div>` : ''}`;
    }
    return `<div class="st-fill" style="position:absolute;inset:0;z-index:9;background:#0a0620f2"><div class="vpanel ${st.variant === '90' ? 'g9wrap' : ''}" style="flex-direction:${st.variant === '90' ? 'column' : 'row'}">${card}<div>${info}</div></div></div>`;
  }

  // ---------------------------------------------------------------- STAGE
  function stage(st, ctx) {
    if (st.status === 'setup') {
      return `<div class="st-fill"><div style="font-size:14vmin">🎱</div><div class="st-title rainbow" style="font-size:9vmin">BINGO</div>
        <div class="st-sub">${st.variant === '75' ? '75-ball' : st.variant === '90' ? '90-ball' : 'Custom word'} bingo • the host is getting ready…</div>
        <div class="row" style="justify-content:center;gap:1.4vmin;max-width:90%">${patChips(st, ctx)}</div></div>`;
    }
    const hid = hiddenLast(st); const sc = shown(st); const last = st.called[st.called.length - 1]; const prev = (hid ? sc : st.called.slice(0, -1)).slice(-5).reverse();
    const left = `<div style="width:${isTxt(st.variant) ? '38' : '33'}%;display:flex;flex-direction:column;align-items:center;gap:1.6vmin">
        <div class="st-sub">Round ${st.round} • Call <b>${st.called.length}</b> • ${st.remaining} left</div>
        ${hid ? ballHtml('music', '🎶 Name that tune…', 29).replace('🎵', '❓') : last !== undefined ? ballHtml(st.variant, last, 29) : `<div class="st-title" style="margin:6vmin 0">Waiting for the first call…</div>`}
        <div class="row" style="gap:1vmin;justify-content:center;min-height:8vmin">${isTxt(st.variant) ? prev.slice(0, 3).map(v => `<span class="chip">${esc(v)}</span>`).join('') : prev.map(v => ballHtml(st.variant, v, 8).replace('animation', 'x')).join('')}</div>
        <div class="st-sub" style="margin-top:.6vmin">Playing for</div>
        <div style="display:flex;flex-direction:column;gap:.8vmin;width:100%;align-items:stretch">${patChips(st, ctx)}</div>
      </div>`;
    const right = `<div style="flex:1;display:flex;flex-direction:column;justify-content:center;min-width:0">${boardHtml(st)}</div>`;
    const winners = st.winners.filter(w => w.round === st.round);
    const claim = st.claims.length ? `<div class="claimbar">🙋 BINGO CLAIM! Card ${st.claims.map(c => '#' + c.n + ' (' + esc(c.name) + ')').join(' • ')}</div>` : '';
    const wbar = winners.length ? `<div style="position:absolute;left:3vmin;bottom:7vmin;font-size:2.2vmin" class="chip">🏆 Winner${winners.length > 1 ? 's' : ''}: ${winners.map(w => esc(w.name) + ' #' + w.n).join(', ')}</div>` : '';
    const ov = st.celebrate ? verifyHtml(st.celebrate, st, true) : st.verify ? verifyHtml(st.verify, st, false) : '';
    return `<div style="display:flex;gap:3vmin;flex:1;min-height:0;position:relative;${st.claims.length ? 'padding-top:5vmin' : ''}">${left}${right}</div>${claim}${wbar}${ov}`;
  }
  let audio = null, clipT = null;
  const playSongRs = {};
  function stopAudio() { clearTimeout(clipT); if (audio) { try { audio.pause(); } catch (e) {} audio = null; } }
  function playSong(st, item) {
    stopAudio(); if (location.pathname.startsWith('/display') || !st.cfg.play) return;
    const fn = st.music && st.music[item]; if (!fn) return;
    audio = new Audio('/music/' + encodeURIComponent(fn)); const a = audio;
    a.addEventListener('loadedmetadata', () => { try {
      let t = st.cfg.start || 0;
      if (st.cfg.randStart && isFinite(a.duration)) { const clip = st.cfg.clip > 0 ? st.cfg.clip : 30, lo = Math.min(10, a.duration * 0.1), hi = a.duration - clip - 5; if (hi > lo) { const k = item + '|' + clip; t = playSongRs[k] = playSongRs[k] !== undefined ? playSongRs[k] : lo + Math.random() * (hi - lo); } else t = 0; }
      a.currentTime = t; } catch (e) {} });
    const n = st.called.length, done = () => { if (audio === a) Party.send({ t: 'g', a: 'songDone', d: { n } }); };
    a.addEventListener('ended', done);
    a.play().catch(() => Party.toast && Party.toast('Click anywhere on this page once so the browser allows songs to play automatically'));
    if (st.cfg.clip > 0) clipT = setTimeout(() => { try { a.pause(); } catch (e) {} done(); }, st.cfg.clip * 1000);
  }
  Party.fns.bingoReplay = () => { const st = window.H.st; if (st && st.called.length) playSong(st, st.called[st.called.length - 1]); };
  Party.fns.bingoStop = () => stopAudio();
  let lastLen = null, lastClaims = 0, lastCel = '';
  function stageAfter(el, st) {
    const len = st.status === 'running' ? st.called.length : 0;
    if (lastLen !== null && len > lastLen) {
      const v = st.called[len - 1]; Party.beep(880, .12, 'triangle');
      if (st.variant !== 'music' && localStorage.getItem('pgm_voice') !== '0' && window.speechSynthesis) {
        try { const t = st.variant === '75' ? letter(v) + ', ' + v : String(v); const u = new SpeechSynthesisUtterance(t); u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
      }
    }
    if (lastLen !== null && len > lastLen && st.variant === 'music') playSong(st, st.called[len - 1]);
    lastLen = len;
    if (st.claims.length > lastClaims) { Party.beep(1175, .2, 'square'); setTimeout(() => Party.beep(1568, .3, 'square'), 200); }
    lastClaims = st.claims.length;
    const ck = st.celebrate ? st.celebrate.n + ':' + st.round : '';
    if (ck && ck !== lastCel) { Party.fanfare(); Party.confetti(220); }
    lastCel = ck;
  }

  // ---------------------------------------------------------------- CONTROLS
  const on = (a, b) => a === b ? 'on' : '';
  function patternList(st, ctx) {
    const cat = catalog(st, ctx); const groups = {};
    cat.forEach(p => (groups[p.group] = groups[p.group] || []).push(p));
    return `<div data-grp="patterns:ids">${Object.entries(groups).map(([g, ps]) => `<div class="pgroup"><b>${esc(g)}</b>${ps.map(p => `<label class="pitem"><input type="checkbox" value="${p.id}" ${st.active.includes(p.id) ? 'checked' : ''}> ${Party.mini(p.masks, st.variant === '90')}<span>${esc(p.name)}</span></label>`).join('')}</div>`).join('')}</div>`;
  }
  function designer(st) {
    if (st.variant === '90') return '';
    const sel = new Set((window.H.ctl.dz) || []);
    return `<details><summary>✏️ Draw your own pattern</summary><div class="designer" id="dz">${Array.from({ length: 25 }, (_, i) => `<div class="pcell ${sel.has(i) ? 'on' : ''} ${i === 12 && st.cfg.freeCenter ? 'fr' : ''}" data-fn="dz" data-d='{"i":${i}}'></div>`).join('')}</div>
      <div class="row" style="margin-top:.4rem"><input id="dzname" placeholder="Pattern name" style="flex:1"><button class="btn sm pri" data-fn="bingoAdd">Add pattern</button></div>
      <div class="mut" style="font-size:.75rem;margin-top:.3rem">Click squares to paint the shape, then add it. It will be selected automatically.</div></details>`;
  }
  function controls(st, ctx) {
    if (st.status === 'setup') {
      const v = st.variant;
      return `<div class="field"><span>Game type</span><div class="row">
          <button class="btn sm ${on(v, '75')}" data-g="variant" data-d='{"v":"75"}'>75-ball (B-I-N-G-O)</button>
          <button class="btn sm ${on(v, '90')}" data-g="variant" data-d='{"v":"90"}'>90-ball (UK tickets)</button>
          <button class="btn sm ${on(v, 'custom')}" data-g="variant" data-d='{"v":"custom"}'>Custom words</button>
          <button class="btn sm ${on(v, 'music')}" data-g="variant" data-d='{"v":"music"}'>🎵 Music bingo</button></div></div>
        <div class="row"><div class="field grow"><span>Cards per player</span><input type="number" min="1" max="10" name="cardsPer" value="${st.cfg.cardsPer}" data-gchange="cfg"></div></div>
        <label class="chk"><input type="checkbox" name="autoDaub" ${st.cfg.autoDaub ? 'checked' : ''} data-gchange="cfg"> Auto-mark called numbers on phones</label>
        ${v !== '90' ? `<label class="chk"><input type="checkbox" name="freeCenter" ${st.cfg.freeCenter ? 'checked' : ''} data-gchange="cfg"> FREE center space</label>` : ''}
        <label class="chk"><input type="checkbox" name="lateCards" ${st.cfg.lateCards ? 'checked' : ''} data-gchange="cfg"> Deal cards to people who join late</label>
        ${v === 'music' ? `<div class="sect" style="margin-top:.5rem"><h4>🎵 Music bingo</h4><div class="mut" style="font-size:.78rem;margin-bottom:.4rem">Pick a decade, then play the songs from your own Spotify (the Now Playing box gives a one-click link). Or put your own MP3/M4A files in the <b>music</b> folder next to the program (name them "Artist - Song.mp3"), then load them. Or type a song list below and play the songs yourself from any music app.</div><div class="mut" style="font-size:.78rem">Curated decade lists (edit below as you like):</div><div class="row" style="margin:.3rem 0">${(st.musicLists || []).map(k => `<button class="btn sm" data-g="musicPreset" data-d="${esc(JSON.stringify({ k }))}">${esc(k)}</button>`).join('')}</div><button class="btn sm ok" data-g="loadMusic">📂 Or load my MP3s from the music folder</button>
          <label class="chk" style="margin-top:.5rem"><input type="checkbox" name="play" ${st.cfg.play ? 'checked' : ''} data-gchange="cfg"> Play the clip on this PC when called</label>
          <label class="chk"><input type="checkbox" name="hideTitle" ${st.cfg.hideTitle ? 'checked' : ''} data-gchange="cfg"> Mystery mode: hide the title until I click Reveal</label>
          <div class="row" style="margin-top:.3rem"><div class="field grow"><span>Clip length (sec, 0 = whole song)</span><input type="number" name="clip" value="${st.cfg.clip}" data-gchange="cfg"></div><div class="field grow"><span>Start at (sec)</span><input type="number" name="start" value="${st.cfg.start}" data-gchange="cfg"></div></div><label class="chk"><input type="checkbox" name="randStart" ${st.cfg.randStart ? 'checked' : ''} data-gchange="cfg"> Start at a random point in each song (ignores &quot;Start at&quot;)</label></div>` : ''}
        ${isTxt(v) ? `<div class="field" style="margin-top:.5rem"><span>${v === 'music' ? 'Songs (one per line: Title - Artist; need 24+)' : 'Words / items (one per line, need 24+; 40+ is better)'}</span><textarea id="bitems" name="bitems" rows="6">${esc(st.cfg.items.join('\n'))}</textarea>
          <div class="row">${v === 'music' ? '' : `<button class="btn sm" data-fn="bingoPreset" data-d='{"k":"xmas"}'>🎄 Christmas</button><button class="btn sm" data-fn="bingoPreset" data-d='{"k":"party"}'>🎉 Party</button><button class="btn sm" data-fn="bingoPreset" data-d='{"k":"work"}'>💼 Buzzwords</button>`}<button class="btn sm ok" data-fn="bingoItems">Save items (${st.cfg.items.length})</button></div></div>` : ''}
        <div class="sect" style="margin:.6rem 0"><h4>Winning patterns (any selected pattern wins)</h4>${patternList(st, ctx)}${designer(st)}</div>
        <button class="btn pri big" style="width:100%" data-g="start">▶ Deal cards &amp; start (${st.players} players)</button>`;
    }
    const v = st.verify, last = st.called[st.called.length - 1];
    const claims = st.claims.length ? `<div class="sect" style="border-color:var(--acc2)"><h4>🙋 Bingo claims</h4>${st.claims.map(c => `<div class="row" style="margin-bottom:.3rem"><b class="grow">#${c.n} ${esc(c.name)}</b><button class="btn sm pri" data-g="verify" data-d='{"n":${c.n}}'>Verify</button><button class="btn sm" data-g="dismissClaim" data-d='{"n":${c.n}}'>✕</button></div>`).join('')}</div>` : '';
    let vbox = '';
    if (v) vbox = v.missing ? `<div class="sect"><b>Card #${v.n} not found</b></div>` : `<div class="sect" style="border-color:${v.win ? 'var(--ok)' : 'var(--bad)'}"><h4>Card #${v.n} — ${esc(v.name)}</h4>
        <div style="font-size:1.1rem;font-weight:800;color:${v.win ? 'var(--ok)' : 'var(--bad)'}">${v.win ? '✅ VALID: ' + v.hits.map(h => esc(h.name)).join(' + ') : '❌ Not a winner'}</div>
        ${v.win ? `<div class="mut" style="font-size:.8rem">${v.completedAt ? 'Completed on call #' + v.completedAt + (v.callsSince ? ' (' + v.callsSince + ' call(s) ago)' : ' (latest call)') : ''}</div>` : (v.closest ? `<div class="mut" style="font-size:.8rem">Closest: ${esc(v.closest.name)}, needs ${v.closest.missing.length} more</div>` : '')}
        <div class="row" style="margin-top:.5rem">${v.win ? `<button class="btn ok" data-g="confirmWinner" data-d='{"n":${v.n}}'>🏆 Confirm winner</button>` : `<button class="btn sm warn" data-g="confirmWinner" data-d='{"n":${v.n},"force":true}' data-confirm="Award this card as a winner anyway?">Override</button>`}<button class="btn sm" data-g="closeVerify">Hide</button></div></div>`;
    if (st.celebrate) vbox += `<div class="sect"><button class="btn" data-g="closeCelebrate" style="width:100%">Close winner screen</button></div>`;
    const pick = isTxt(st.variant) ? `<input id="mcall" name="mcall" placeholder="Call an item manually" data-enter="#mcallb"><button class="btn sm" id="mcallb" data-fn="bingoManual">Call</button>` : `<input id="mcall" name="mcall" type="number" placeholder="Call a number manually" data-enter="#mcallb"><button class="btn sm" id="mcallb" data-fn="bingoManual">Call</button>`;
    return `<button class="btn pri big" style="width:100%" data-g="call">🎲 Call next <span class="mut" style="font-size:.7em">(Space)</span></button>
      <div class="row" style="margin:.5rem 0"><span class="pill">Round ${st.round}</span><span class="pill">${st.called.length} called / ${st.remaining} left</span><span class="pill">${st.cardCount} cards</span>${last !== undefined ? `<span class="pill" style="background:#ffcf3333">Last: ${esc(ballText(st.variant, last))}</span>` : ''}</div>
      <div class="row"><button class="btn sm ${st.auto ? 'on' : ''}" data-g="auto" data-d='{"on":${!st.auto}}'>${st.auto ? '⏸ Auto-call ON' : '⏵ Auto-call'}</button>
        <input type="number" name="speed" min="2" max="60" value="${st.cfg.speed}" style="width:4.5rem" data-gchange="cfg" title="seconds between calls"> <span class="mut">${st.variant === 'music' && st.cfg.play ? 'sec pause after each song stops' : 'sec between calls'}</span>
        <button class="btn sm" data-g="undo">↶ Undo</button></div>
      ${st.variant === 'music' ? `<div class="row" style="margin:.5rem 0"><button class="btn sm" data-fn="bingoReplay">🔁 Replay clip</button><button class="btn sm" data-fn="bingoStop">⏹ Stop</button>${st.cfg.hideTitle ? `<button class="btn sm ${st.revealed ? '' : 'pri'}" data-g="reveal" ${st.revealed ? 'disabled' : ''}>👁 Reveal title</button>` : ''}</div>${st.called.length ? `<div class="sect"><h4>Now playing — play it from your music app</h4><b>${esc(st.called[st.called.length - 1])}</b><div class="row" style="margin-top:.4rem"><a class="btn sm ok" style="text-decoration:none" target="_blank" rel="noopener" href="spotify:search:${encodeURIComponent(st.called[st.called.length - 1])}">🎧 Spotify app</a><a class="btn sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://open.spotify.com/search/${encodeURIComponent(st.called[st.called.length - 1])}">Spotify web</a><a class="btn sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(st.called[st.called.length - 1])}">YouTube</a></div></div>` : ''}` : ''}
      <div class="row" style="margin:.5rem 0">${pick}</div>
      <label class="chk" style="margin:.2rem 0"><input type="checkbox" ${localStorage.getItem('pgm_voice') !== '0' ? 'checked' : ''} data-fn="bingoVoice"> Announce calls out loud</label>
      <label class="chk" style="margin:.2rem 0 .6rem"><input type="checkbox" name="autoDaub" ${st.cfg.autoDaub ? 'checked' : ''} data-gchange="cfg"> Auto-mark numbers on phones</label>
      ${claims}
      <div class="sect"><h4>🔍 Verify a card</h4><div class="row"><input id="vnum" name="vnum" type="number" min="1" placeholder="Card number" data-enter="#vbtn" style="flex:1"><button class="btn pri" id="vbtn" data-fn="bingoVerify">Verify</button></div>
        <div class="mut" style="font-size:.75rem;margin-top:.3rem">Shows the card on the big screen with the called and winning spaces.${st.falseClaims ? ' • ' + st.falseClaims + ' false claim(s) this round' : ''}</div></div>
      ${vbox}
      ${st.winners.length ? `<div class="sect"><h4>Winners</h4>${st.winners.map(w => `<div class="pitem">R${w.round} • <b>#${w.n}</b> ${esc(w.name)} <span class="mut">— ${esc(w.pattern)}</span></div>`).join('')}</div>` : ''}
      <details class="sect" style="margin-top:.6rem"><summary>🎯 Change winning patterns</summary>${patternList(st, ctx)}${designer(st)}</details>
      <div class="sect"><h4>Rounds</h4><div class="row"><button class="btn sm ok" data-g="nextRound" data-confirm="Start next round? (clears called numbers, keeps the same cards)">Next round (same cards)</button>
        <button class="btn sm warn" data-g="newCards" data-confirm="Deal brand-new cards to everyone and clear all calls?">New cards</button>
        <button class="btn sm bad" data-g="reset" data-confirm="End Bingo and return to setup? Cards will be discarded.">End game</button></div></div>`;
  }

  // ---------------------------------------------------------------- PHONE
  const daubs = {};
  const dkey = (n, round) => 'pgm_d_' + round + '_' + n;
  const getD = (n, round) => { const k = dkey(n, round); if (!daubs[k]) { try { daubs[k] = new Set(JSON.parse(localStorage.getItem(k) || '[]')); } catch (e) { daubs[k] = new Set(); } } return daubs[k]; };
  function phone(v, me) {
    if (!v) return '';
    const pats = v.patterns.map(p => `<span class="pill">${esc(p)}</span>`).join(' ');
    if (v.status === 'setup') return `<div class="pwait"><div class="em">🎱</div><div class="pbig">Bingo is about to start!</div><p class="mut">Your card${''}s will appear here when the host starts the game.</p><div>${pats}</div></div>`;
    const called = new Set(v.called); const last = v.called[v.called.length - 1];
    const recent = v.called.slice(-9, -1).reverse();
    const showBall = x => isTxt(v.variant) ? `<span class="pill" style="font-size:.9rem">${esc(x)}</span>` : `<span class="pill" style="background:${v.variant === '75' ? lc(x) : '#7c4dff'};font-weight:900">${ballText(v.variant, x)}</span>`;
    let h = `<div class="pcard center"><div class="mut" style="font-size:.8rem">Round ${v.round} • playing for</div><div style="margin:.3rem 0">${pats}</div>
      <div class="mut" style="font-size:.8rem;margin-top:.4rem">Last call</div>
      <div style="font-size:${isTxt(v.variant) ? '1.6rem' : '2.8rem'};font-weight:900;color:var(--acc)">${v.hidden ? '🎶 Name that tune!' : last !== undefined ? esc(ballText(v.variant, last)) : '—'}</div>
      <div class="row" style="justify-content:center;gap:.3rem;margin-top:.3rem">${recent.map(showBall).join('')}</div></div>`;
    if (v.won.length) h += `<div class="pcard center" style="border-color:var(--ok);background:#1faa6333"><div style="font-size:2.4rem">🏆</div><div class="pbig">You won Round ${v.round}!</div><div class="mut">Card #${v.won.join(', #')}</div></div>`;
    else if (v.winners.length) h += `<div class="pcard center"><div class="mut">Round winner: <b>${v.winners.map(esc).join(', ')}</b></div></div>`;
    for (const c of v.cards) {
      const d = v.autoDaub ? null : getD(c.n, v.round);
      h += `<div class="pcard"><div class="row" style="margin-bottom:.5rem"><b class="grow">Card #${c.n}</b>${v.autoDaub ? '' : '<span class="mut" style="font-size:.75rem">tap squares to mark</span>'}</div>
        <div style="font-size:${v.variant === '90' ? '.8' : '1'}rem">${cardHtml(c.cells, { variant: v.variant, called: v.autoDaub ? called : null, daubs: d, tap: !v.autoDaub, n: c.n, win: c.can ? new Set(winCells(v, c, called)) : null })}</div>
        <button class="btn ${c.can ? 'ok' : 'pri'} big" style="width:100%;margin-top:.7rem;${c.can ? 'animation:pulse .8s infinite' : ''}" data-a="bingo" data-d='{"n":${c.n}}'>🎉 BINGO! ${v.cards.length > 1 ? '(#' + c.n + ')' : ''}</button></div>`;
    }
    return h;
  }
  function winCells() { return []; }
  Party.fns.daub = (el, d) => { const round = window._bingoRound || 0; const s = getD(d.n, round); s.has(d.i) ? s.delete(d.i) : s.add(d.i); localStorage.setItem(dkey(d.n, round), JSON.stringify([...s])); el.classList.toggle('called'); };
  function phoneAfter(el, v) { window._bingoRound = v.round; }

  // ---------------------------------------------------------------- host helpers
  Party.fns.dz = (el, d) => { const s = new Set(window.H.ctl.dz || []); s.has(d.i) ? s.delete(d.i) : s.add(d.i); window.H.ctl.dz = [...s]; el.classList.toggle('on'); };
  Party.fns.bingoAdd = () => { const cells = window.H.ctl.dz || []; if (!cells.length) return; Party.send({ t: 'g', a: 'addCustom', d: { cells, name: ($('#dzname') || {}).value || '' } }); window.H.ctl.dz = []; window.H.ctl.dzname = ''; };
  Party.fns.bingoVerify = () => { const n = ($('#vnum') || {}).value; if (n) { Party.send({ t: 'g', a: 'verify', d: { n } }); const e = $('#vnum'); e.value = ''; delete window.H.ctl.vnum; e.focus(); } };
  Party.fns.bingoManual = () => { const e = $('#mcall'); if (e && e.value !== '') { Party.send({ t: 'g', a: 'callManual', d: { v: e.value } }); e.value = ''; delete window.H.ctl.mcall; } };
  Party.fns.bingoItems = () => { const t = ($('#bitems') || {}).value || ''; Party.send({ t: 'g', a: 'cfg', d: { items: t.split(/\r?\n/) } }); };
  Party.fns.bingoPreset = (el, d) => { const t = $('#bitems'); t.value = PRESETS[d.k].join('\n'); window.H.ctl.bitems = t.value; Party.send({ t: 'g', a: 'cfg', d: { items: PRESETS[d.k] } }); };
  Party.fns.bingoVoice = el => { localStorage.setItem('pgm_voice', el.checked ? '1' : '0'); };
  function key(e, st, send) { if (st && st.status === 'running' && e.code === 'Space') { e.preventDefault(); send({ t: 'g', a: 'call', d: {} }); } }

  Party.games.bingo = { stage, stageAfter, controls, phone, phoneAfter, key };
})();
