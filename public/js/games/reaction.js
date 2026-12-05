'use strict';
(function () {
  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">⚡</div><div class="st-title rainbow" style="font-size:8vmin">LIGHTNING REFLEXES</div><div class="st-sub">Wait for GREEN… then tap!</div></div>`;
    if (st.phase === 'wait') return `<div class="st-fill" style="background:#b3182a;margin:-2.4vmin -3vmin -7vmin;padding:2.4vmin 3vmin 7vmin"><div class="st-title" style="font-size:12vmin">WAIT…</div><div class="st-sub" style="color:#fff">Don't tap yet! ${st.early ? '😬 ' + st.early + ' false start' + (st.early > 1 ? 's' : '') : ''}</div></div>`;
    if (st.phase === 'go') return `<div class="st-fill" style="background:#13a153;margin:-2.4vmin -3vmin -7vmin;padding:2.4vmin 3vmin 7vmin"><div class="st-title" style="font-size:20vmin">TAP NOW!</div><div class="st-sub" style="color:#fff">${st.responded} tapped</div></div>`;
    return `<div class="st-fill"><div class="st-title rainbow" style="font-size:6vmin">⚡ Round ${st.round} results</div>
      ${st.list.length ? `<table class="lb">${st.list.map((x, i) => `<tr><td>${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'} ${esc(x.name)}</td><td>${x.ms} ms</td></tr>`).join('')}</table>` : '<div class="st-sub">Nobody reacted in time!</div>'}
      <div class="st-sub">${st.count} reacted • ${st.early} jumped the gun</div></div>`;
  }
  let lp = '';
  function stageAfter(el, st) { if (st.phase === 'go' && lp !== 'go') Party.beep(880, .3, 'square', .2); if (st.phase === 'results' && lp !== 'results' && st.list.length) Party.fanfare(); lp = st.phase; }
  function controls(st) {
    if (st.phase === 'wait' || st.phase === 'go') return `<div class="mut">Round in progress…</div><button class="btn bad" style="width:100%;margin-top:.5rem" data-g="cancel">Cancel</button>`;
    return `<button class="btn pri big" style="width:100%" data-g="start">▶ ${st.round ? 'Next round' : 'Start round'}</button><p class="mut" style="font-size:.8rem">Top 3 each round earn 300/200/100 points. Tapping before green disqualifies you for the round.</p>${st.round ? '<button class="btn sm" data-g="reset">Back to intro</button>' : ''}`;
  }
  let t0 = 0, armed = false;
  function phone(v) {
    if (v.phase === 'setup') return Party.wait('⚡', 'Lightning Reflexes', 'Tap as soon as the screen turns green!');
    if (v.phase === 'wait') return v.early ? `<div class="pwait"><div class="em">😬</div><div class="pbig">False start!</div><p class="mut">You're out this round.</p></div>` : `<div style="margin:auto;text-align:center"><div class="pbig" style="margin-bottom:1rem">Wait for green…</div><button class="bigbtn" id="rbtn">WAIT</button></div>`;
    if (v.phase === 'go') return v.my ? `<div class="pwait"><div class="em">✅</div><div class="pbig">${v.my} ms</div><p class="mut">Waiting for results…</p></div>` : `<div style="margin:auto;text-align:center"><button class="bigbtn green" id="rbtn">TAP!</button></div>`;
    return `<div class="pwait"><div class="em">${v.early ? '😬' : v.rank === 1 ? '🥇' : '⚡'}</div><div class="pbig">${v.early ? 'False start' : v.my ? v.my + ' ms' : 'Too slow'}</div>${v.rank ? `<p class="mut">You were #${v.rank} of ${v.of} • fastest: ${v.best} ms</p>` : ''}</div>`;
  }
  function phoneAfter(el, v) {
    const b = $('#rbtn'); if (!b) { return; }
    if (v.phase === 'go' && !v.my && !b._go) { b._go = 1; t0 = performance.now(); }
    if (!b._b) { b._b = 1; b.addEventListener('pointerdown', e => { e.preventDefault(); if (b._sent) return; b._sent = 1; Party.act('tap', { ms: v.phase === 'go' && t0 ? Math.round(performance.now() - t0) : 0 }); }); }
  }
  Party.games.reaction = { stage, stageAfter, controls, phone, phoneAfter, phoneSig: v => JSON.stringify(v) };
})();
