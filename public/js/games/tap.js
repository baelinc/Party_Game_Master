'use strict';
(function () {
  let timer = null, count = 0, sent = 0, lastPhase = '';
  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">👆</div><div class="st-title rainbow" style="font-size:8vmin">TAP FRENZY</div><div class="st-sub">Tap your screen as fast as you can!${st.teams > 1 ? ' • ' + st.teams + ' teams' : ''}</div></div>`;
    if (st.phase === 'countdown') return `<div class="st-fill"><div class="st-title" style="font-size:6vmin">Get ready…</div><div class="st-big rainbow" style="font-size:30vmin"><span class="tm" data-end="${st.startAt}">3</span></div></div>`;
    const teamBar = st.teamTotals ? `<div class="row" style="width:100%;gap:1vmin;flex-wrap:nowrap">${st.teamInfo.map((t, i) => `<div style="flex:${Math.max(1, st.teamTotals[i])};background:${t[1]};border-radius:1vmin;padding:1.4vmin;font-weight:900;text-align:center;font-size:3vmin;transition:flex .3s;min-width:14vmin">${t[0]}<br>${fmt(st.teamTotals[i])}</div>`).join('')}</div>` : '';
    const max = Math.max(1, ...st.top.map(t => t[1]));
    const bars = st.top.map((t, i) => `<div class="bar" style="--bc:${st.teamInfo[t[2]] && st.teams > 1 ? st.teamInfo[t[2]][1] : COLORS[i % 6]}"><i style="width:${t[1] / max * 100}%;transition:width .25s"></i><span><b>${i + 1}. ${esc(t[0])}</b><b>${fmt(t[1])}</b></span></div>`).join('');
    if (st.phase === 'done') return `<div class="st-fill"><div class="st-title rainbow" style="font-size:6vmin">🏁 Time!</div>${teamBar}${Party.podium(st.top.map(t => [t[0], t[1]]), 'taps')}<div class="st-sub">${fmt(st.all)} total taps from ${st.players} players</div></div>`;
    return `<div class="st-fill" style="justify-content:flex-start"><div class="row" style="width:100%;justify-content:space-between"><div class="st-title" style="font-size:9vmin;color:var(--acc)"><span class="tm" data-end="${st.endAt}">${st.dur}</span>s</div><div class="st-sub">${fmt(st.all)} taps</div></div>${teamBar}<div class="bars" style="width:100%;margin-top:1vmin">${bars}</div></div>`;
  }
  let lp = '';
  function stageAfter(el, st) { if (st.phase === 'done' && lp !== 'done') { Party.fanfare(); Party.confetti(); } if (st.phase === 'countdown' && lp !== 'countdown') Party.beep(500, .3); lp = st.phase; }
  function controls(st) {
    if (st.phase === 'setup' || st.phase === 'done') return `<div class="row"><div class="field grow"><span>Duration (sec)</span><input type="number" name="dur" min="5" max="120" value="${st.dur}" data-gchange="cfg"></div><div class="field grow"><span>Teams (1 = solo)</span><input type="number" name="teams" min="1" max="4" value="${st.teams}" data-gchange="cfg"></div></div>
      <button class="btn pri big" style="width:100%" data-g="start">▶ Start ${st.phase === 'done' ? 'another round' : 'Tap Frenzy'}</button>`;
    return `<div class="mut">${st.players} players tapping • ${fmt(st.all)} taps</div><button class="btn bad" style="width:100%;margin-top:.5rem" data-g="abort" data-confirm="Cancel this round?">✖ Cancel round</button>`;
  }
  function phone(v) {
    if (v.phase === 'setup') return Party.wait('👆', 'Tap Frenzy', v.team ? '' : 'Get ready to tap as fast as you can!');
    if (v.phase === 'countdown') return `<div class="pwait"><div class="em"><span class="tm" data-end="${v.startAt}">3</span></div><div class="pbig">Get ready!</div>${v.team ? `<div class="pill" style="background:${v.team[1]};font-size:1.1rem">Team ${v.team[0]}</div>` : ''}</div>`;
    if (v.phase === 'running') return `<div class="pcard center"><div class="mut">Time left</div><div style="font-size:2.4rem;font-weight:900;color:var(--acc)"><span class="tm" data-end="${v.endAt}"></span></div><div class="mut">Your taps: <b id="mytaps" style="font-size:1.6rem;color:#fff">0</b></div></div>
      <div style="margin:auto"><button class="bigbtn ${v.team ? '' : 'blue'}" id="tapbtn" style="${v.team ? 'background:radial-gradient(circle at 30% 25%,#fff8,' + v.team[1] + ' 60%,#000a)' : ''}">TAP!</button></div>`;
    return `<div class="pwait"><div class="em">${v.rank === 1 ? '🥇' : v.rank <= 3 && v.rank ? '🏅' : '🏁'}</div><div class="pbig">${fmt(v.taps)} taps</div><p class="mut">You placed #${v.rank || '-'} of ${v.of}</p></div>`;
  }
  function phoneAfter(el, v) {
    if (v.phase === 'running') {
      const b = $('#tapbtn'); if (b && !b._b) {
        b._b = 1; count = 0; sent = 0; const label = $('#mytaps');
        const down = e => { e.preventDefault(); count++; label.textContent = count; if (navigator.vibrate) navigator.vibrate(8); };
        b.addEventListener('pointerdown', down); b.addEventListener('contextmenu', e => e.preventDefault());
        clearInterval(timer); timer = setInterval(() => { const n = count - sent; if (n > 0) { sent = count; Party.act('tap', { n }); } }, 120);
      }
    } else if (timer) { const n = count - sent; if (n > 0) { sent = count; Party.act('tap', { n }); } clearInterval(timer); timer = null; }
  }
  Party.games.tap = { stage, stageAfter, controls, phone, phoneAfter, phoneSig: v => v.phase + (v.team ? v.team[0] : '') + (v.rank || '') + (v.taps || '') };
})();
