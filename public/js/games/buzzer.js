'use strict';
(function () {
  function stage(st) {
    const armed = st.phase === 'armed';
    const list = st.list.map((b, i) => `<div class="chip" style="font-size:3vmin;opacity:${b.done === 'wrong' ? .4 : 1};${i === 0 && !b.done ? 'border-color:var(--ok);background:#2bd67b33' : ''}"><b>${i + 1}</b><span style="flex:1;min-width:20vmin">${esc(b.name)}</span><span class="mut">${i === 0 ? '' : '+'}${i === 0 ? (b.ms / 1000).toFixed(2) + 's' : ((b.ms - st.list[0].ms) / 1000).toFixed(2) + 's'}</span>${b.done === 'right' ? '✅' : b.done === 'wrong' ? '❌' : ''}</div>`).join('');
    return `<div class="st-fill"><div style="font-size:${st.prompt ? 8 : 12}vmin">🔔</div>
      <div class="st-title ${armed ? '' : 'rainbow'}" style="font-size:${armed ? 11 : 8}vmin;${armed ? 'color:#2bd67b;animation:pulse .8s infinite' : ''}">${armed ? (st.total ? (st.current ? 'BUZZED!' : 'ALL BUZZED') : 'BUZZ IN NOW!') : 'BUZZER BATTLE'}</div>
      ${st.prompt ? `<div class="st-title" style="font-size:5vmin;max-width:90%">${esc(st.prompt)}</div>` : ''}
      ${st.current ? `<div class="st-title" style="color:var(--acc);font-size:7vmin">${esc(st.current)}</div><div class="st-sub">is up to answer</div>` : (st.winner ? '<div class="st-title" style="color:var(--ok);font-size:5vmin">✅ Correct!</div>' : '')}
      <div style="display:flex;flex-direction:column;gap:1vmin;margin-top:1vmin">${list}</div>${st.total > st.list.length ? `<div class="st-sub">+${st.total - st.list.length} more buzzed</div>` : ''}</div>`;
  }
  let last = 0;
  function stageAfter(el, st) { if (st.total > last) Party.beep(st.total === 1 ? 1000 : 700, .25, 'square'); last = st.total; }
  function controls(st) {
    return `<div class="field"><span>Question / prompt shown on screen (optional)</span><input name="prompt" id="bz_prompt" value="${esc(st.prompt)}" placeholder="e.g. Name the movie…" data-gchange="cfg"></div>
      <div class="row"><div class="field grow"><span>Points for correct</span><input type="number" name="pts" value="${st.pts}" data-gchange="cfg"></div><div class="field grow"><span>Penalty if wrong</span><input type="number" name="penalty" value="${st.penalty}" data-gchange="cfg"></div></div>
      <label class="chk"><input type="checkbox" name="lockWrong" ${st.lockWrong ? 'checked' : ''} data-gchange="cfg"> Wrong answer locks that player out</label>
      <div class="row" style="margin-top:.7rem"><button class="btn pri big grow" data-g="arm">🔔 ${st.phase === 'armed' ? 'Re-arm (clear)' : 'Arm buzzers'}</button></div>
      ${st.current ? `<div class="sect" style="margin-top:.6rem;border-color:var(--ok)"><h4>${esc(st.current)} is answering</h4><div class="row"><button class="btn ok grow" data-g="right">✅ Correct (+${st.pts})</button><button class="btn bad grow" data-g="wrong">❌ Wrong</button></div></div>` : ''}
      <div class="row" style="margin-top:.6rem"><button class="btn sm" data-g="disarm">Close buzzers</button><button class="btn sm warn" data-g="reset">Reset all lockouts</button><span class="mut">${st.total} buzzed • ${st.locked} locked out</span></div>`;
  }
  function phone(v) {
    if (v.phase === 'idle') return v.winner ? Party.wait('✅', 'You got it!', 'Nice buzzing!') : Party.wait('🔔', 'Buzzer is off', 'Wait for the host to open the buzzers…');
    if (v.locked) return Party.wait('🚫', 'Locked out', 'You can\'t buzz on this question.');
    if (v.pos) return `<div class="pwait"><div class="em">${v.turn ? '🎤' : '⏳'}</div><div class="pbig">${v.status === 'wrong' ? '❌ Wrong answer' : v.turn ? "You're up! Answer now!" : 'You buzzed in #' + v.pos}</div></div>`;
    return `${v.prompt ? `<div class="pcard center pbig" style="font-size:1.2rem">${esc(v.prompt)}</div>` : ''}<div style="margin:auto"><button class="bigbtn" data-a="buzz" data-quiet="1">BUZZ!</button></div>`;
  }
  Party.games.buzzer = { stage, stageAfter, controls, phone };
})();
