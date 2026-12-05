'use strict';
(function () {
  const tcol = i => COLORS[i % 6];
  function score(st) {
    return `<div class="row" style="gap:1.2vmin;flex-wrap:nowrap;width:100%;margin-top:1vmin">${st.names.map((n, i) => `<div style="flex:1;background:${tcol(i)};border-radius:1.2vmin;padding:1vmin 1.4vmin;text-align:center;min-width:0"><div style="font-weight:900;font-size:2.2vmin;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(n)}</div><div style="font-size:4.4vmin;font-weight:900;line-height:1">${fmt(st.ts[i])}</div><div style="font-size:1.6vmin;opacity:.8">${st.counts[i]} players</div></div>`).join('')}</div>`;
  }
  const buzzBanner = st => st.first ? `<div class="st-title" style="color:var(--acc);font-size:5vmin;animation:pulse .8s infinite">🔔 ${esc(st.first.name)} <span style="color:#fff">(${esc(st.names[st.first.team])})</span> buzzed in!</div>` : st.armed ? `<div class="st-title" style="color:var(--ok);font-size:4.4vmin;animation:pulse .8s infinite">🔔 BUZZERS OPEN!</div>` : '';

  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">🏆</div><div class="st-title rainbow" style="font-size:8vmin">TEAM GAME SHOW</div><div class="st-sub">${st.mode === 'jeopardy' ? 'Pick a category, buzz in, win the board' : st.mode === 'feud' ? 'Survey says…' : 'Team trivia'}</div>${st.n ? `<div class="row" style="justify-content:center;gap:1.4vmin">${st.names.map((n, i) => `<span class="chip" style="background:${tcol(i)}">${esc(n)} • ${st.counts[i]}</span>`).join('')}</div>` : ''}</div>`;
    if (st.phase === 'done') { const rows = st.names.map((n, i) => [n, st.ts[i]]).sort((a, b) => b[1] - a[1]); return `<div class="st-fill"><div class="st-title rainbow" style="font-size:7vmin">🏆 ${esc(rows[0][0])} wins!</div>${Party.podium(rows, 'pts')}</div>`; }
    let main = '';
    if (st.mode === 'jeopardy') {
      if (st.phase === 'board') {
        const rows = Math.max(...st.board.map(c => c.clues.length));
        main = `<div style="display:grid;grid-template-columns:repeat(${st.board.length},1fr);gap:1vmin;flex:1;min-height:0;width:100%">${st.board.map(cat => `<div style="display:flex;flex-direction:column;gap:1vmin"><div style="background:#1368ce;border-radius:1vmin;padding:1.4vmin;text-align:center;font-weight:900;font-size:2.4vmin;display:flex;align-items:center;justify-content:center;min-height:9vmin">${esc(cat.name)}</div>${Array.from({ length: rows }, (_, k) => { const c = cat.clues[k]; return c ? `<div style="flex:1;background:${c.done ? '#ffffff10' : '#1d3a8a'};border-radius:1vmin;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:4.6vmin;color:${c.done ? 'transparent' : 'var(--acc)'}">${c.v}</div>` : '<div style="flex:1"></div>'; }).join('')}</div>`).join('')}</div>`;
      } else {
        const c = st.clue;
        main = `<div class="st-fill"><div class="pill" style="font-size:3vmin">${esc(st.cat)} • ${c.v}</div><div class="st-title" style="font-size:6vmin;max-width:92%;line-height:1.2">${esc(c.q)}</div>${c.a !== undefined ? `<div class="st-title" style="color:var(--ok);font-size:6vmin">✅ ${esc(c.a)}</div>` : ''}${st.phase === 'clue' ? buzzBanner(st) : ''}${st.locked.length ? `<div class="st-sub">Locked out: ${st.locked.map(t => esc(st.names[t])).join(', ')}</div>` : ''}</div>`;
      }
    } else if (st.mode === 'feud') {
      const sv = st.survey;
      main = `<div class="st-fill" style="justify-content:flex-start;gap:1.4vmin"><div class="st-title" style="font-size:4.6vmin;max-width:94%">${esc(sv.q)}</div><div class="row" style="gap:3vmin"><span class="pill" style="font-size:3vmin;background:#ffcf3355">Bank: ${st.bank}</span><span style="font-size:6vmin;font-weight:900;color:var(--bad)">${'❌'.repeat(st.strikes) || ''}</span></div>${buzzBanner(st)}
        <div style="display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(${Math.ceil(sv.answers.length / 2)},1fr);gap:1.2vmin;width:96%;flex:1;min-height:0">${sv.answers.map((a, i) => `<div style="background:${a.rev ? 'linear-gradient(90deg,#1368ce,#4d8dff)' : '#1d3a8a'};border-radius:1.2vmin;display:flex;align-items:center;gap:1.4vmin;padding:0 2vmin;font-weight:900;font-size:3.4vmin;border:.3vmin solid #ffffff44"><span style="background:#000a;border-radius:99px;width:5vmin;height:5vmin;display:flex;align-items:center;justify-content:center;font-size:2.8vmin">${i + 1}</span><span style="flex:1">${a.rev ? esc(a.t) : ''}</span><span style="color:var(--acc)">${a.rev ? a.pts : ''}</span></div>`).join('')}</div></div>`;
    } else {
      const q = st.q; const rev = st.phase === 'reveal';
      main = `<div class="st-fill" style="gap:1.6vmin"><div class="row" style="gap:3vmin"><span class="pill" style="font-size:2.4vmin">Question ${st.qi + 1} / ${st.total}</span>${rev ? '' : `<span class="st-title" style="font-size:6vmin"><span class="tm" data-end="${st.endsAt}">${st.limit}</span></span><span class="pill" style="font-size:2.4vmin">${st.answered} answered</span>`}</div>
        <div class="st-title" style="font-size:5vmin;max-width:94%">${esc(q.q)}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:1.4vmin;width:94%">${q.o.map((o, i) => `<div class="ans" style="background:${COLORS[i % 6]};font-size:3.2vmin;min-height:11vmin;${rev && i !== q.c ? 'opacity:.3' : ''}"><span class="sh">${SHAPES[i % 6]}</span>${esc(o)}${rev ? `<b style="margin-left:auto">${st.counts2[i] || 0}</b>` : ''}</div>`).join('')}</div></div>`;
    }
    return `<div style="display:flex;flex-direction:column;flex:1;min-height:0;align-items:center">${main}${score(st)}</div>`;
  }
  let lp = '';
  function stageAfter(el, st) { if (st.phase === 'done' && lp !== 'done') { Party.fanfare(); Party.confetti(); } lp = st.phase; const k = st.first ? 'f' + st.first.pid : ''; if (k && k !== stageAfter.k) Party.beep(900, .25, 'square'); stageAfter.k = k; if (st.strikes > (stageAfter.s || 0)) Party.beep(150, .6, 'sawtooth', .3); stageAfter.s = st.strikes || 0; }

  const adj = st => `<div class="sect" style="margin-top:.6rem"><h4>Team scores (tap to adjust)</h4>${st.names.map((n, i) => `<div class="row" style="margin-bottom:.25rem"><b style="color:${tcol(i)};min-width:5.5rem">${esc(n)}</b><span class="grow" style="flex:1">${fmt(st.ts[i])}</span><button class="btn sm" data-g="score" data-d='{"team":${i},"delta":-100}'>−100</button><button class="btn sm" data-g="score" data-d='{"team":${i},"delta":100}'>+100</button></div>`).join('')}</div>`;
  function controls(st) {
    const M = st.mode;
    if (st.phase === 'setup') return `<div id="gsf"><div class="field"><span>Game</span><div class="row">${[['jeopardy', '🎯 Jeopardy board'], ['feud', '📋 Survey Says'], ['quiz', '🧠 Team trivia']].map(([k, n]) => `<button class="btn sm ${M === k ? 'on' : ''}" data-g="cfg" data-d='{"mode":"${k}"}'>${n}</button>`).join('')}</div></div>
      <div class="row"><div class="field grow"><span>Number of teams (2–6)</span><input type="number" name="n" min="2" max="6" value="${st.n}" data-gchange="cfg"></div></div>
      <div class="field"><span>Team names (comma separated)</span><input name="tnames" value="${esc(st.names.join(', '))}" data-gchange="x" data-fn="gsNames" id="tnames"><button class="btn sm" data-fn="gsNames" style="margin-top:.3rem">Save names</button></div>
      <div class="mut" style="font-size:.8rem;margin-bottom:.5rem">Players are split into balanced teams automatically (${st.counts.join(' / ')}). <button class="btn sm" data-g="shuffle">🔀 Re-shuffle</button></div>
      ${M === 'jeopardy' ? `<div class="field"><span>Board — one clue per line: Category | Value | Clue | Answer</span><textarea name="board" rows="8">${esc(st.samples ? st.samples.board : '')}</textarea></div>` : M === 'feud' ? `<div class="field"><span>Surveys — Question | Answer:points | Answer:points …</span><textarea name="surveys" rows="8">${esc(st.samples ? st.samples.surveys : '')}</textarea></div>` : `<div class="field"><span>Seconds per question</span><input type="number" name="limit" value="20" data-gchange="cfg"></div><div class="field"><span>Number of questions</span><input type="number" name="count" value="10"></div>`}
      <button class="btn pri big" style="width:100%" data-g="start" data-from="#gsf">▶ Start game</button></div>`;
    if (st.phase === 'done') return `<button class="btn pri" style="width:100%" data-g="reset">↻ New game</button>`;
    let h = '';
    if (M === 'jeopardy') {
      if (st.phase === 'board') h = `<div class="sect"><h4>Pick a clue</h4><div style="display:grid;grid-template-columns:repeat(${st.board.length},1fr);gap:.3rem">${st.board.map((cat, c) => `<div><div class="mut" style="font-size:.7rem;text-align:center;min-height:2rem">${esc(cat.name)}</div>${cat.clues.map((x, i) => `<button class="btn sm" style="width:100%;margin-bottom:.25rem" ${x.done ? 'disabled' : ''} data-g="pick" data-d='{"c":${c},"i":${i}}'>${x.v}</button>`).join('')}</div>`).join('')}</div></div>`;
      else h = `<div class="sect"><div style="font-size:.8rem" class="mut">${esc(st.cat)} • ${st.clue.v}</div><div style="margin:.3rem 0">${esc(st.clue.q)}</div><div style="color:var(--ok)">Answer: <b>${esc(st.clue.ansHost)}</b></div></div>
        ${st.phase === 'clue' ? `<div class="row" style="margin:.5rem 0"><button class="btn pri grow" data-g="arm">🔔 ${st.armed ? 'Re-open' : 'Open'} buzzers</button><button class="btn sm" data-g="disarm">Close</button></div>
        ${st.first ? `<div class="sect" style="border-color:var(--acc)"><b>${esc(st.first.name)} (${esc(st.names[st.first.team])})</b><div class="row" style="margin-top:.4rem"><button class="btn ok grow" data-g="correct">✅ Correct +${st.clue.v}</button><button class="btn bad grow" data-g="wrong">❌ Wrong</button></div></div>` : ''}
        <button class="btn sm" data-g="showAnswer">Show answer (no points)</button>` : `<button class="btn pri big" style="width:100%" data-g="back">⬅ Back to board</button>`}`;
    } else if (M === 'feud') {
      const sv = st.survey;
      h = `<div class="sect"><b>${esc(sv.q)}</b> <span class="mut">(${st.si + 1}/${st.total})</span><div style="margin-top:.4rem">${sv.answers.map((a, i) => `<div class="row" style="margin-bottom:.25rem"><button class="btn sm ${a.rev ? 'on' : ''}" style="flex:1;text-align:left" ${a.rev ? 'disabled' : ''} data-g="reveal" data-d='{"i":${i}}'>${i + 1}. ${esc(a.t)} <b style="color:var(--acc)">${a.pts}</b></button></div>`).join('')}</div></div>
        <div class="row" style="margin:.5rem 0"><button class="btn bad" data-g="strike">❌ Strike (${st.strikes})</button><button class="btn sm" data-g="clearStrikes">Clear</button><button class="btn sm" data-g="revealAll">Reveal all</button></div>
        <div class="row"><button class="btn sm" data-g="arm">🔔 Open face-off buzzers</button>${st.first ? `<span class="pill" style="background:#ffcf3344">${esc(st.first.name)} (${esc(st.names[st.first.team])})</span>` : ''}</div>
        <div class="sect" style="margin-top:.5rem"><h4>Award bank (${st.bank}) to</h4><div class="row">${st.names.map((n, i) => `<button class="btn sm" style="background:${tcol(i)}" data-g="award" data-d='{"team":${i}}'>${esc(n)}</button>`).join('')}</div></div>
        <button class="btn pri" style="width:100%;margin-top:.5rem" data-g="nextSurvey">${st.si + 1 >= st.total ? '🏁 Finish game' : '➡ Next survey'}</button>`;
    } else {
      h = st.phase === 'q' ? `<div class="mut">${st.answered} answered</div><button class="btn pri" style="width:100%;margin-top:.4rem" data-g="reveal">⏭ Reveal now</button>` : `<button class="btn pri big" style="width:100%" data-g="next">${st.qi + 1 >= st.total ? '🏁 Finish' : '➡ Next question'}</button>`;
    }
    return h + adj(st) + `<button class="btn sm bad" style="margin-top:.6rem" data-g="finish" data-confirm="End the game and show the winner?">🏁 End game now</button>`;
  }
  Party.fns.gsNames = () => { const v = $('#tnames').value.split(','); Party.send({ t: 'g', a: 'cfg', d: { names: v } }); };

  function phone(v) {
    const banner = `<div class="pcard center" style="background:${tcol(v.team)};border:0"><div style="font-size:.8rem;opacity:.85">YOUR TEAM</div><div style="font-size:1.8rem;font-weight:900">${esc(v.tname)}</div><div style="font-size:.9rem">${fmt(v.ts)} pts • ${v.tcount} players</div></div>`;
    if (v.phase === 'setup') return banner + Party.wait('🏆', 'Team game show', 'Get ready…');
    if (v.phase === 'done') return banner + Party.wait('🏁', 'Game over', 'Look at the big screen!');
    if (v.mode === 'quiz') {
      if (!v.o) return banner;
      if (v.phase === 'reveal') return banner + `<div class="pwait" style="min-height:30vh"><div class="em">${v.my < 0 ? '⌛' : v.my === v.correct ? '✅' : '❌'}</div><div class="pbig">${v.my === v.correct ? 'Correct! +' + v.pts : 'Not quite'}</div></div><div class="pcard"><div class="mut">Answer</div><b>${esc(v.o[v.correct])}</b></div>`;
      return banner + `<div class="pcard center"><div class="tbarwrap"><div class="tbar" data-start="${v.startedAt}" data-end="${v.endsAt}"></div></div><div style="font-size:1.2rem;font-weight:800;margin-top:.6rem">${esc(v.q)}</div></div><div class="pgrid">${v.o.map((o, i) => `<button class="ans ${v.my === i ? 'sel' : v.my >= 0 ? 'off' : ''}" style="background:${COLORS[i % 6]}" ${v.my >= 0 ? 'disabled' : ''} data-a="answer" data-d='{"c":${i}}'><span class="sh">${SHAPES[i % 6]}</span>${esc(o)}</button>`).join('')}</div>`;
    }
    const clue = v.mode === 'jeopardy' && v.clue ? `<div class="pcard center" style="font-weight:700">${esc(v.clue)}</div>` : v.mode === 'feud' && v.q ? `<div class="pcard center" style="font-weight:700">${esc(v.q)}</div>` : '';
    if (v.first) return banner + clue + `<div class="pwait" style="min-height:30vh"><div class="em">${v.mine ? '🎤' : '🔔'}</div><div class="pbig">${v.mine ? 'You buzzed first!' : esc(v.first.name) + ' (' + esc(v.first.team) + ') buzzed'}</div></div>`;
    if (v.armed) return banner + clue + `<div style="margin:1rem auto"><button class="bigbtn" data-a="buzz" data-quiet="1">BUZZ!</button></div>`;
    return banner + clue + Party.wait(v.locked ? '🚫' : '👀', v.locked ? 'Your team is locked out' : 'Watch the big screen', v.mode === 'jeopardy' ? 'Buzzers open when the clue is up' : '');
  }
  Party.games.gameshow = { stage, stageAfter, controls, phone, phoneSig: v => JSON.stringify(v) };
})();
