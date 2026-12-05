'use strict';
(function () {
  const tile = (o, i, cls, extra) => `<div class="ans ${cls || ''}" style="background:${COLORS[i % 6]};${extra || ''}"><span class="sh">${SHAPES[i % 6]}</span><span>${esc(o)}</span></div>`;
  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">🧠</div><div class="st-title rainbow" style="font-size:9vmin">TRIVIA SHOWDOWN</div><div class="st-sub">Get your phones ready!</div></div>`;
    if (st.phase === 'podium') return `<div class="st-fill"><div class="st-title rainbow" style="font-size:7vmin">🏆 Final Results</div>${Party.podium(st.top || [])}</div>`;
    const q = st.q; const rev = st.phase === 'reveal';
    const cols = q.o.length > 4 ? 3 : 2;
    const max = Math.max(1, ...(st.counts || [1]));
    const tiles = q.o.map((o, i) => tile(o, i, rev && i !== st.correctIdx ? 'off' : '', `min-height:13vmin;font-size:3.4vmin;${rev && i === st.correctIdx ? 'outline:.7vmin solid #fff;' : ''}`).replace('</div>', rev ? `<b style="margin-left:auto;font-size:4vmin">${(st.counts || [])[i] || 0}</b></div>` : '</div>')).join('');
    return `<div style="display:flex;gap:3vmin;flex:1;min-height:0"><div style="flex:1;display:flex;flex-direction:column;gap:2vmin;min-width:0">
        <div class="row" style="justify-content:space-between"><span class="pill" style="font-size:2.4vmin">Question ${st.idx + 1} / ${st.total}</span>
          ${rev ? `<span class="pill" style="font-size:2.4vmin;background:#2bd67b55">✔ Correct answer revealed</span>` : `<span class="st-title" style="font-size:7vmin"><span class="tm" data-end="${st.endsAt}">${st.limit}</span></span><span class="pill" style="font-size:2.4vmin">${st.answered} / ${st.online} answered</span>`}</div>
        ${rev ? '' : `<div class="tbarwrap"><div class="tbar" data-start="${st.startedAt}" data-end="${st.endsAt}"></div></div>`}
        <div class="st-fill" style="flex:1"><div class="st-title" style="font-size:5.6vmin;line-height:1.15">${esc(q.q)}</div></div>
        <div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:1.6vmin">${tiles}</div></div>
        ${rev ? `<div style="width:28vmin"><div class="st-sub" style="margin-bottom:1vmin">Top players</div>${(st.top || []).map((r, i) => `<div class="chip" style="margin-bottom:.8vmin"><b>${i + 1}</b><span class="grow" style="flex:1;overflow:hidden;text-overflow:ellipsis">${esc(r[0])}</span><b style="color:var(--acc)">${fmt(r[1])}</b></div>`).join('')}</div>` : ''}</div>`;
  }
  function stageAfter(el, st) { if (st.phase === 'podium' && !stageAfter.done) { stageAfter.done = 1; Party.fanfare(); Party.confetti(); } if (st.phase !== 'podium') stageAfter.done = 0; }
  function controls(st) {
    if (st.phase === 'setup') return `<div id="tsetup"><div class="field"><span>Question set</span><select name="bank" data-gchange="cfg">${st.banks.map(b => `<option value="${b[0]}" ${st.bank === b[0] ? 'selected' : ''}>${esc(b[1])} (${b[2]})</option>`).join('')}<option value="custom" ${st.bank === 'custom' ? 'selected' : ''}>✏️ My own questions…</option></select></div>
      ${st.bank === 'custom' ? `<div class="field"><span>One question per line. Put * before the correct answer:</span><textarea name="text" rows="8" placeholder="What is 2+2? | 3 | *4 | 5 | 22\nThe sky is blue | *True | False"></textarea></div>` : `<div class="field"><span>Number of questions</span><input type="number" name="count" min="1" max="200" value="${st.count}" data-gchange="cfg"></div>`}
      <div class="field"><span>Seconds per question</span><input type="number" name="limit" min="5" max="120" value="${st.limit}" data-gchange="cfg"></div>
      <label class="chk"><input type="checkbox" name="shuffleQ" ${st.shuffleQ ? 'checked' : ''} data-gchange="cfg"> Shuffle question order</label>
      <label class="chk"><input type="checkbox" name="autoNext" ${st.autoNext ? 'checked' : ''} data-gchange="cfg"> Auto-advance to next question</label>
      <button class="btn pri big" style="width:100%;margin-top:.7rem" data-g="start" data-from="#tsetup">▶ Start trivia</button></div>`;
    if (st.phase === 'question') return `<div class="mut">Question ${st.idx + 1}/${st.total} • ${st.answered}/${st.online} answered</div><div class="row" style="margin-top:.5rem"><button class="btn pri" data-g="reveal">⏭ End now &amp; reveal</button><button class="btn" data-g="extend">+10 sec</button></div>`;
    if (st.phase === 'reveal') return `<div class="mut">Answer: <b style="color:var(--ok)">${esc(st.q.o[st.correctIdx])}</b></div><button class="btn pri big" style="width:100%;margin:.5rem 0" data-g="next">${st.idx + 1 >= st.total ? '🏁 Finish — show podium' : '➡ Next question'}</button>
      <label class="chk"><input type="checkbox" name="autoNext" ${st.autoNext ? 'checked' : ''} data-gchange="cfg"> Auto-advance</label>`;
    return `<button class="btn pri" style="width:100%" data-g="again">↻ Play again / new set</button>`;
  }
  const phone = v => {
    if (v.phase === 'setup') return Party.wait('🧠', 'Trivia time!', 'Get ready…');
    if (v.phase === 'question') {
      return `<div class="pcard center"><div class="mut">Question ${v.idx + 1} / ${v.total}</div><div class="tbarwrap" style="margin:.6rem 0"><div class="tbar" data-start="${v.startedAt}" data-end="${v.endsAt}"></div></div><div style="font-size:1.25rem;font-weight:800">${esc(v.q)}</div></div>
      <div class="pgrid">${v.o.map((o, i) => `<button class="ans ${v.my === i ? 'sel' : v.my >= 0 ? 'off' : ''}" style="background:${COLORS[i % 6]}" ${v.my >= 0 ? 'disabled' : ''} data-a="answer" data-d='{"c":${i}}'><span class="sh">${SHAPES[i % 6]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      ${v.my >= 0 ? '<div class="pbig">Answer locked in! ✔</div>' : ''}`;
    }
    if (v.phase === 'reveal') {
      const ok = v.my === v.correct;
      return `<div class="pwait" style="min-height:35vh"><div class="em">${v.my < 0 ? '⌛' : ok ? '✅' : '❌'}</div><div class="pbig">${v.my < 0 ? 'Too slow!' : ok ? 'Correct!' : 'Not quite'}</div>
        ${ok ? `<div style="font-size:2rem;font-weight:900;color:var(--acc)">+${v.pts}</div>${v.streak > 1 ? `<div>🔥 ${v.streak} in a row</div>` : ''}` : ''}</div>
        <div class="pcard"><div class="mut">Correct answer</div><div style="font-weight:800;font-size:1.2rem">${esc(v.o[v.correct])}</div></div>
        <div class="pcard center"><div class="mut">Your rank</div><div style="font-size:2rem;font-weight:900">#${v.rank || '-'}</div><div>${fmt(v.total_pts)} pts in this game</div></div>`;
    }
    return `<div class="pwait"><div class="em">${v.rank === 1 ? '🥇' : v.rank === 2 ? '🥈' : v.rank === 3 ? '🥉' : '🎉'}</div><div class="pbig">You finished #${v.rank || '-'}${v.players ? ' of ' + v.players : ''}</div><div style="font-size:1.6rem;font-weight:900;color:var(--acc)">${fmt(v.total_pts)} pts</div></div>`;
  };
  Party.games.trivia = { stage, stageAfter, controls, phone, phoneSig: v => JSON.stringify(v) };
})();
