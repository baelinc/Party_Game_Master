'use strict';
(function () {
  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">📊</div><div class="st-title rainbow" style="font-size:8vmin">LIVE POLL</div><div class="st-sub">Get your phones ready to vote!</div></div>`;
    const closed = st.phase === 'closed'; const counts = st.counts;
    const total = counts ? counts.reduce((a, b) => a + b, 0) : st.total;
    const max = counts ? Math.max(...counts) : 0; const win = closed && max > 0 && counts.filter(c => c === max).length === 1 ? counts.indexOf(max) : -1;
    return `<div class="st-fill"><div class="st-title" style="font-size:5.4vmin;max-width:92%">${esc(st.q)}</div>
      ${counts ? Party.bars(st.opts.map((o, i) => ({ label: o, n: counts[i] })), total, win) : `<div class="bars">${st.opts.map((o, i) => `<div class="bar" style="--bc:${COLORS[i % 6]}"><span><b>${SHAPES[i % 6]} ${esc(o)}</b></span></div>`).join('')}</div><div class="st-title" style="font-size:7vmin">${st.total} votes in</div>`}
      <div class="st-sub">${closed ? 'Voting closed • ' + total + ' votes' : counts ? total + ' votes so far' : 'Results hidden until voting closes'}</div></div>`;
  }
  let lastClosed = false;
  function stageAfter(el, st) { if (st.phase === 'closed' && !lastClosed) Party.beep(660, .3, 'triangle'); lastClosed = st.phase === 'closed'; }
  Party.fns.pollOpen = () => { const q = $('#pq').value, opts = $('#popts').value.split(/\r?\n/); Party.send({ t: 'g', a: 'open', d: { q, opts, live: $('#plive').checked } }); };
  Party.fns.pollWyr = () => Party.send({ t: 'g', a: 'preset', d: { live: $('#plive') ? $('#plive').checked : true } });
  function controls(st) {
    if (st.phase === 'setup') return `<div class="field"><span>Question</span><input id="pq" name="pq" placeholder="What should we do next?"></div>
      <div class="field"><span>Options (one per line, 2–8)</span><textarea id="popts" name="popts" rows="4" placeholder="Pizza\nTacos\nBurgers"></textarea></div>
      <label class="chk"><input type="checkbox" id="plive" name="plive" checked> Show live results while voting</label>
      <div class="row" style="margin-top:.7rem"><button class="btn pri big grow" data-fn="pollOpen">▶ Start poll</button></div>
      <div class="row" style="margin-top:.5rem"><button class="btn grow" data-fn="pollWyr">🎲 Random "Would You Rather"</button></div>`;
    if (st.phase === 'open') return `<div class="mut">${st.total} / ${st.online} voted</div><div class="row" style="margin-top:.5rem"><button class="btn pri big grow" data-g="close">⏹ Close voting &amp; reveal</button></div>
      <label class="chk" style="margin-top:.5rem"><input type="checkbox" ${st.live ? 'checked' : ''} data-gchange="live" name="on"> Show live results</label>`;
    return `<div class="row"><button class="btn" data-g="reopen">↺ Reopen voting</button><button class="btn pri grow" data-g="reset">New poll</button><button class="btn" data-fn="pollWyr">🎲 Next Would You Rather</button></div>`;
  }
  function phone(v) {
    if (v.phase === 'setup') return Party.wait('📊', 'Poll coming up', 'Get ready to vote!');
    const closed = v.phase === 'closed';
    const tot = v.counts ? v.counts.reduce((a, b) => a + b, 0) : 0;
    return `<div class="pcard center pbig" style="font-size:1.3rem">${esc(v.q)}</div><div class="pgrid">${v.opts.map((o, i) => `<button class="ans ${v.my === i ? 'sel' : ''} ${v.my >= 0 && v.my !== i && !closed ? 'off' : ''}" style="background:${COLORS[i % 6]}" ${closed ? 'disabled' : ''} data-a="vote" data-d='{"c":${i}}'><span class="sh">${SHAPES[i % 6]}</span><span class="grow" style="flex:1">${esc(o)}</span>${closed && v.counts ? `<b>${tot ? Math.round(v.counts[i] / tot * 100) : 0}%</b>` : ''}</button>`).join('')}</div>
      <p class="center mut">${closed ? 'Voting closed' : v.my >= 0 ? 'Vote counted — tap another option to change it' : 'Tap to vote'}</p>`;
  }
  Party.games.poll = { stage, stageAfter, controls, phone };
})();
