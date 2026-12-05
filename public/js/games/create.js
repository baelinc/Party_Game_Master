'use strict';
(function () {
  const ICON = { draw: '🎨', photo: '📸', text: '✍️' };
  const NAME = { draw: 'DOODLE BATTLE', photo: 'PHOTO CHALLENGE', text: 'CAPTION CONTEST' };
  const assetMap = () => { const m = {}; ((Party.assets && Party.assets.entries) || []).forEach(e => m[e.n] = e.data); return m; };
  function gallery(st) {
    const per = st.entries <= 6 ? 6 : 12, cols = per === 6 ? 3 : 4;
    let items;
    if (st.mode === 'text') items = (st.text || []).map(t => ({ n: t[0], text: t[1] }));
    else { const m = assetMap(); items = Array.from({ length: st.entries }, (_, i) => ({ n: i + 1, data: m[i + 1] })); }
    const pages = Math.max(1, Math.ceil(items.length / per)); const page = Math.floor(Date.now() / 8000) % pages;
    const slice = items.slice(page * per, page * per + per);
    return `<div class="gal" style="grid-template-columns:repeat(${cols},1fr)">${slice.map(it => `<div><b>${it.n}</b>${it.text != null ? `<span class="tx">${esc(it.text)}</span>` : it.data ? `<img src="${it.data}">` : '<span class="mut">…</span>'}</div>`).join('')}</div><div class="st-sub">${pages > 1 ? 'Page ' + (page + 1) + ' of ' + pages + ' • ' : ''}${st.entries} entries</div>`;
  }
  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">🎨</div><div class="st-title rainbow" style="font-size:7vmin">DOODLE • PHOTO • CAPTION</div><div class="st-sub">Creative contest — get your phones ready!</div></div>`;
    if (st.phase === 'create') return `<div class="st-fill"><div style="font-size:9vmin">${ICON[st.mode]}</div><div class="st-title rainbow" style="font-size:5vmin">${NAME[st.mode]}</div><div class="st-title" style="font-size:6vmin;max-width:92%;line-height:1.15">${esc(st.prompt)}</div>
      ${st.endsAt ? `<div class="st-big" style="font-size:16vmin"><span class="tm" data-fmt="mmss" data-end="${st.endsAt}"></span></div>` : ''}<div class="st-sub">${st.submitted} / ${st.online} submitted</div></div>`;
    if (st.phase === 'vote') return `<div class="row" style="justify-content:center"><div class="st-title" style="font-size:4vmin">🗳️ Vote for your favourite on your phone!</div><span class="pill" style="font-size:2.4vmin">${st.votes} votes</span></div><div class="st-sub">${esc(st.prompt)}</div>${gallery(st)}`;
    const m = assetMap(); const r = st.results || [];
    const top = r.slice(0, 3).map((x, i) => `<div style="flex:${i === 0 ? 1.3 : 1};display:flex;flex-direction:column;align-items:center;gap:1vmin;min-width:0;animation:bump ${.6 + i * .3}s">
      <div style="font-size:5vmin">${['🥇', '🥈', '🥉'][i]}</div>${st.mode === 'text' ? `<div class="chip" style="font-size:${i ? 2.6 : 3.4}vmin;white-space:normal">${esc((st.text.find(t => t[0] === x.n) || [0, ''])[1])}</div>` : m[x.n] ? `<img src="${m[x.n]}" style="max-width:100%;max-height:${i ? 30 : 40}vmin;border-radius:1vmin;background:#fff">` : ''}
      <div style="font-size:3vmin;font-weight:900">#${x.n} ${esc(x.name)}</div><div class="mut">${x.votes} vote${x.votes === 1 ? '' : 's'}</div></div>`).join('');
    return `<div class="st-title rainbow" style="font-size:6vmin;text-align:center">🏆 Winners</div><div style="display:flex;gap:3vmin;flex:1;align-items:center;justify-content:center;min-height:0">${top}</div>`;
  }
  let lp = '', tmr = null;
  function stageAfter(el, st) {
    if (st.phase === 'results' && lp !== 'results') { Party.fanfare(); Party.confetti(); }
    lp = st.phase;
    if (!tmr) tmr = setInterval(() => { if (window.H && H.game === 'create' && H.st && H.st.phase === 'vote' && H.st.entries > (H.st.entries <= 6 ? 6 : 12)) H.refresh(); }, 8000);
  }
  Party.fns.crOpen = () => { const d = Party.collect($('#crf')); Party.send({ t: 'g', a: 'open', d }); };
  Party.fns.crRandom = () => { const mode = $('#crf [name=mode]').value; const list = H.st.prompts[mode]; $('#crf [name=prompt]').value = list[Math.floor(Math.random() * list.length)]; H.ctl.prompt = $('#crf [name=prompt]').value; };
  function controls(st) {
    if (st.phase === 'setup') return `<div id="crf"><div class="field"><span>Contest type</span><select name="mode" data-fn="noop"><option value="draw">🎨 Doodle battle (draw on phone)</option><option value="photo">📸 Photo challenge (take a picture)</option><option value="text">✍️ Caption / fill-in-the-blank</option></select></div>
      <div class="field"><span>Prompt</span><textarea name="prompt" rows="3">${esc(st.prompts.draw[0])}</textarea></div><button class="btn sm" data-fn="crRandom">🎲 Random prompt for this type</button>
      <div class="field" style="margin-top:.5rem"><span>Time limit in seconds (0 = no limit)</span><input type="number" name="secs" value="90" min="0" max="600"></div>
      <button class="btn pri big" style="width:100%" data-fn="crOpen">▶ Open submissions</button></div>`;
    if (st.phase === 'create') return `<div class="mut">${st.submitted} / ${st.online} submitted</div><button class="btn pri big" style="width:100%;margin-top:.5rem" data-g="startVote">🗳️ Close &amp; start voting</button>`;
    if (st.phase === 'vote') return `<div class="mut">${st.entries} entries • ${st.votes} votes in</div><button class="btn pri big" style="width:100%;margin-top:.5rem" data-g="finish">🏆 End voting &amp; show winners</button>`;
    return `${(st.results || []).map((r, i) => `<div class="pitem">${i + 1}. #${r.n} <b>${esc(r.name)}</b> — ${r.votes} votes</div>`).join('')}<button class="btn pri" style="width:100%;margin-top:.5rem" data-g="reset">New contest</button><button class="btn sm" style="margin-top:.4rem" data-g="reopenVote">Reopen voting</button>`;
  }
  Party.fns.noop = () => {};
  // ------------------------------------------------------------ phone
  const COLS = ['#111111', '#e21b3c', '#ff8a1f', '#ffd400', '#26a53c', '#1368ce', '#8e3fd1', '#8b5a2b', '#ffffff'];
  function phone(v) {
    if (v.phase === 'setup') return Party.wait('🎨', 'Creative contest', 'Get ready…');
    if (v.phase === 'create') {
      const head = `<div class="pcard center"><div class="pbig" style="font-size:1.15rem">${esc(v.prompt)}</div>${v.endsAt ? `<div style="font-size:1.8rem;font-weight:900;color:var(--acc)"><span class="tm" data-fmt="mmss" data-end="${v.endsAt}"></span></div>` : ''}</div>`;
      const foot = `<p class="center mut" id="subst">${v.submitted ? '✅ Submitted! You can change it and send again.' : ''}</p>`;
      if (v.mode === 'draw') return `${head}<canvas id="cv" class="dr" width="600" height="600"></canvas>
        <div class="row" style="justify-content:center">${COLS.map((c, i) => `<span class="sw ${i === 0 ? 'on' : ''}" style="background:${c}" data-fn="drawColor" data-d='{"c":"${c}"}'></span>`).join('')}</div>
        <div class="row" style="justify-content:center"><button class="btn sm" data-fn="drawW" data-d='{"w":5}'>Thin</button><button class="btn sm" data-fn="drawW" data-d='{"w":12}'>Medium</button><button class="btn sm" data-fn="drawW" data-d='{"w":28}'>Thick</button><button class="btn sm bad" data-fn="drawClear">Clear</button></div>
        <button class="btn pri big" data-fn="drawSubmit">Submit drawing</button>${foot}`;
      if (v.mode === 'photo') return `${head}<div class="pcard center"><img id="pprev" style="max-width:100%;border-radius:.8rem;display:none"><label class="btn pri big" style="display:block;margin-top:.6rem">📸 Take / choose photo<input id="pfile" type="file" accept="image/*" capture="environment" style="display:none"></label></div><button class="btn ok big" data-fn="photoSubmit">Submit photo</button>${foot}`;
      return `${head}<div class="pcard"><textarea id="ctext" name="ctext" rows="4" maxlength="140" placeholder="Type your answer…"></textarea></div><button class="btn pri big" data-fn="textSubmit">Submit</button>${foot}`;
    }
    if (v.phase === 'vote') {
      const head = `<div class="pcard center"><div class="pbig" style="font-size:1.1rem">🗳️ Vote for your favourite</div><div class="mut" style="font-size:.85rem">${esc(v.prompt)}</div>${v.myVote ? `<div style="color:var(--ok);font-weight:800;margin-top:.3rem">You voted #${v.myVote}</div>` : ''}</div>`;
      const btn = n => `<button class="btn ${v.myVote === n ? 'ok' : 'pri'} sm" ${n === v.mine ? 'disabled' : ''} data-a="vote" data-d='{"n":${n}}'>${n === v.mine ? 'Yours' : v.myVote === n ? '✓ Voted' : 'Vote #' + n}</button>`;
      if (v.mode === 'text') return head + v.texts.map(t => `<div class="pcard"><div style="font-weight:700;margin-bottom:.5rem">${esc(t[1])}</div>${btn(t[0])}</div>`).join('');
      const ents = Party.assets && Party.assets.entries;
      if (ents && ents.length) return head + `<div class="pgrid" style="grid-template-columns:1fr 1fr">${ents.map(e => `<div class="pcard center" style="padding:.5rem"><div style="position:relative"><img src="${e.data}" style="width:100%;border-radius:.6rem;background:#fff"><b style="position:absolute;left:.3rem;top:.3rem;background:#000b;border-radius:99px;padding:.1rem .6rem">${e.n}</b></div><div style="margin-top:.4rem">${btn(e.n)}</div></div>`).join('')}</div>`;
      return head + `<div class="pcard"><p class="mut center">Look at the big screen and enter the number of your favourite (1–${v.total})</p><input id="vn" name="vn" type="number" inputmode="numeric" min="1" max="${v.total}" placeholder="Entry #" style="font-size:1.6rem;text-align:center" data-enter="#vgo"><button class="btn pri big" id="vgo" style="width:100%;margin-top:.6rem" data-fn="voteNum">Vote</button></div>`;
    }
    return `<div class="pwait"><div class="em">${v.rank === 1 ? '🥇' : v.rank === 2 ? '🥈' : v.rank === 3 ? '🥉' : '🎉'}</div><div class="pbig">${v.rank ? 'You placed #' + v.rank : 'Contest finished'}</div>${v.rank ? `<p class="mut">${v.votes} vote${v.votes === 1 ? '' : 's'}</p>` : ''}<p class="mut">Winners: ${v.top.map(esc).join(', ')}</p></div>`;
  }
  Party.fns.voteNum = () => { const e = $('#vn'); if (e.value) Party.act('vote', { n: e.value }); };
  Party.fns.textSubmit = () => { const t = $('#ctext').value.trim(); if (t) Party.act('submit', { text: t }); };
  Party.fns.drawColor = (el, d) => { const cv = $('#cv'); cv._c = d.c; $$('.sw').forEach(s => s.classList.remove('on')); el.classList.add('on'); };
  Party.fns.drawW = (el, d) => { $('#cv')._w = d.w; };
  Party.fns.drawClear = () => { const cv = $('#cv'); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 600); };
  Party.fns.drawSubmit = async () => { const cv = $('#cv'); const data = await Party.img(cv, 400, 400, .72), thumb = await Party.img(cv, 130, 130, .6); Party.act('submit', { data, thumb }); };
  Party.fns.photoSubmit = async () => { const f = $('#pfile').files[0]; if (!f) return Party.toast('Take a photo first'); const url = URL.createObjectURL(f); const data = await Party.img(url, 800, 800, .7), thumb = await Party.img(url, 150, 150, .6); Party.act('submit', { data, thumb }); };
  function phoneAfter(el, v) {
    const st = $('#subst'); if (st) st.textContent = v.submitted ? '✅ Submitted! You can change it and send again.' : '';
    const cv = $('#cv');
    if (cv && !cv._init) {
      cv._init = 1; cv._c = '#111111'; cv._w = 12; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 600); x.lineCap = 'round'; x.lineJoin = 'round';
      let last = null;
      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 600 / r.height]; };
      cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); last = pos(e); x.fillStyle = cv._c; x.beginPath(); x.arc(last[0], last[1], cv._w / 2, 0, 7); x.fill(); });
      cv.addEventListener('pointermove', e => { if (!last) return; e.preventDefault(); const p = pos(e); x.strokeStyle = cv._c; x.lineWidth = cv._w; x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; });
      const end = () => { last = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    }
    const pf = $('#pfile'); if (pf && !pf._init) { pf._init = 1; pf.addEventListener('change', () => { const f = pf.files[0]; if (f) { const i = $('#pprev'); i.src = URL.createObjectURL(f); i.style.display = 'block'; } }); }
  }
  const phoneSig = v => v.phase === 'vote' ? 'vote' + v.mode + v.total + v.myVote + v.mine + ((Party.assets && Party.assets.entries) ? Party.assets.entries.length : -1) + (v.texts ? v.texts.length : '') : v.phase + v.mode + v.prompt + (v.phase === 'results' ? v.rank : '');
  Party.games.create = { stage, stageAfter, controls, phone, phoneAfter, phoneSig, usesAssets: true };
})();
