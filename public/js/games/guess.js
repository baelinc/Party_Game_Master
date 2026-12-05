'use strict';
(function () {
  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">🎯</div><div class="st-title rainbow" style="font-size:8vmin">CLOSEST GUESS</div></div>`;
    const r = st.result; const rule = st.rule === 'under' ? 'Closest <b>without going over</b> wins' : 'Closest guess wins';
    if (!r) return `<div class="st-fill"><div class="st-title" style="font-size:6vmin;max-width:92%">${esc(st.q)}</div><div class="st-sub">${rule}${st.unit ? ' • answer in ' + esc(st.unit) : ''}</div>
      <div class="st-big rainbow">${st.count}</div><div class="st-sub">${st.phase === 'open' ? 'guesses in — send yours!' : '🔒 guesses locked — drumroll…'}</div></div>`;
    return `<div class="st-fill"><div class="st-title" style="font-size:4.4vmin;max-width:92%">${esc(st.q)}</div><div class="st-sub">The answer is</div><div class="st-big" style="color:var(--acc)">${fmt(r.answer)} <span style="font-size:.3em">${esc(st.unit)}</span></div>
      ${r.list.length ? `<div class="st-title" style="font-size:5vmin">🏆 ${esc(r.list[0].name)} <span class="mut" style="font-size:.6em">guessed ${fmt(r.list[0].v)}</span></div>` : '<div class="st-sub">No guesses</div>'}
      <table class="lb">${r.list.slice(0, 5).map(x => `<tr><td>${x.rank}. ${esc(x.name)}${x.over ? ' <span class="mut">(over)</span>' : ''}</td><td>${fmt(x.v)} <span class="mut" style="font-size:.6em">off by ${fmt(+x.diff.toFixed(2))}</span></td></tr>`).join('')}</table></div>`;
  }
  let lastP = '';
  function stageAfter(el, st) { if (st.phase === 'revealed' && lastP !== 'revealed') { Party.fanfare(); Party.confetti(); } lastP = st.phase; }
  function controls(st) {
    if (st.phase === 'setup') return `<div id="gf"><div class="field"><span>Question</span><input name="q" placeholder="How many jelly beans are in the jar?"></div>
      <div class="row"><div class="field grow"><span>Correct answer (secret)</span><input type="number" step="any" name="answer"></div><div class="field grow"><span>Unit (optional)</span><input name="unit" placeholder="beans"></div></div>
      <div class="field"><span>Rule</span><select name="rule"><option value="closest">Closest guess wins</option><option value="under">Closest without going over</option></select></div>
      <div class="field"><span>Points for winner</span><input type="number" name="award" value="200"></div>
      <button class="btn pri big" style="width:100%" data-g="open" data-from="#gf">▶ Open guessing</button></div>`;
    if (st.phase === 'open') return `<div class="mut">${st.count} / ${st.online} guesses</div><button class="btn pri big" style="width:100%;margin-top:.5rem" data-g="lock">🔒 Lock guesses</button>`;
    if (st.phase === 'locked') return `<div class="mut">${st.count} guesses locked</div><div class="row" style="margin-top:.5rem"><button class="btn pri big grow" data-g="reveal">🎉 Reveal answer</button><button class="btn" data-g="reopen">Reopen</button></div>`;
    return `<button class="btn pri" style="width:100%" data-g="reset">New question</button>`;
  }
  function phone(v) {
    if (v.phase === 'setup') return Party.wait('🎯', 'Guessing game', 'Get ready!');
    const head = `<div class="pcard center pbig" style="font-size:1.3rem">${esc(v.q)}</div>`;
    if (v.phase === 'open') return `${head}<div class="pcard"><input id="gv" name="gv" type="number" inputmode="decimal" step="any" placeholder="Your guess${v.unit ? ' (' + esc(v.unit) + ')' : ''}" data-enter="#gsend" style="font-size:1.6rem;text-align:center"><button class="btn pri big" id="gsend" style="width:100%;margin-top:.7rem" data-fn="gsend">Submit guess</button><p class="center mut" id="gcur" style="margin-top:.5rem">${v.my != null ? 'Your guess: <b>' + fmt(v.my) + '</b> (you can change it)' : ''}</p></div>`;
    if (v.phase === 'locked') return `${head}${Party.wait('🔒', 'Guesses locked', v.my != null ? 'Your guess: ' + fmt(v.my) : 'You didn\'t guess')}`;
    return `${head}<div class="pcard center"><div class="mut">Correct answer</div><div style="font-size:2.4rem;font-weight:900;color:var(--acc)">${fmt(v.answer)}</div>${v.my != null ? `<div>You guessed ${fmt(v.my)} (off by ${fmt(+v.diff.toFixed(2))})</div><div class="pbig" style="margin-top:.5rem">${v.rank ? (v.rank === 1 ? '🏆 You win!' : 'You placed #' + v.rank) : 'Better luck next time'}</div>` : ''}<div class="mut" style="margin-top:.5rem">Top: ${v.top.map(esc).join(', ')}</div></div>`;
  }
  Party.fns.gsend = () => { const e = $('#gv'); if (e.value === '') return; Party.act('guess', { v: e.value }); };
  Party.games.guess = { stage, stageAfter, controls, phone, phoneSig: v => v.phase + v.q + (v.phase === 'open' ? '' : v.my + '|' + v.rank), phoneAfter: (el, v) => { const c = $('#gcur'); if (c && v.my != null) c.innerHTML = 'Your guess: <b>' + fmt(v.my) + '</b> (you can change it)'; } };
})();
