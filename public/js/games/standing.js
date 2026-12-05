'use strict';
(function () {
  const MODES = { coin: ['🪙 Coin flip', 'Wrong side of the coin is out'], minority: ['🐑 Minority survives', 'Smaller group stays in'], majority: ['👥 Majority survives', 'Bigger group stays in'] };
  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">🪙</div><div class="st-title rainbow" style="font-size:8vmin">HEADS OR TAILS</div><div class="st-sub">Last one standing wins! ${MODES[st.mode][1]} • ${esc(st.labels[0])} or ${esc(st.labels[1])}</div></div>`;
    const head = `<div class="row" style="justify-content:center;gap:3vmin"><span class="pill" style="font-size:2.6vmin">Round ${st.round}</span><span class="pill" style="font-size:2.6vmin;background:#2bd67b55">${st.alive} still in</span><span class="pill" style="font-size:2.6vmin">of ${st.started}</span></div>`;
    if (st.phase === 'winner') return `<div class="st-fill">${head}<div style="font-size:14vmin">🏆</div><div class="st-title" style="font-size:5vmin">${st.winners.length > 1 ? 'THE LAST ONES STANDING' : 'LAST ONE STANDING'}</div>${st.winners.map(n => `<div class="st-big rainbow" style="font-size:${st.winners.length > 3 ? 5 : 11}vmin;animation:bump .7s">${esc(n)}</div>`).join('')}</div>`;
    const sides = [0, 1].map(i => `<div class="ans" style="background:${COLORS[i]};font-size:5vmin;justify-content:center;min-height:16vmin;flex:1;${st.phase === 'reveal' && st.result >= 0 && st.result !== i ? 'opacity:.3' : ''}"><span class="sh">${SHAPES[i]}</span>${esc(st.labels[i])}${st.phase === 'reveal' ? `<b style="margin-left:2vmin">${st.counts[i]}</b>` : ''}</div>`).join('');
    if (st.phase === 'pick') return `<div class="st-fill">${head}<div class="st-title" style="font-size:7vmin">Pick your side!</div><div class="st-title" style="font-size:9vmin"><span class="tm" data-end="${st.endsAt}">${st.secs}</span></div><div class="row" style="width:90%;gap:3vmin;flex-wrap:nowrap">${sides}</div><div class="st-sub">${st.picked} picked • ${MODES[st.mode][1]}</div></div>`;
    const lbl = st.result >= 0 ? st.labels[st.result] : '';
    return `<div class="st-fill">${head}${st.mode === 'coin' ? `<div class="coin flip" style="font-size:3vmin">${esc(lbl)}</div>` : ''}<div class="st-title" style="font-size:6vmin">${st.result >= 0 ? (st.mode === 'coin' ? 'It\'s ' + esc(lbl) + '!' : esc(lbl) + ' survives!') : 'No elimination'}</div>
      <div class="row" style="width:90%;gap:3vmin;flex-wrap:nowrap">${sides}</div><div class="st-title" style="font-size:5vmin;color:var(--bad)">${st.elim} eliminated</div>${st.note ? `<div class="st-sub">${esc(st.note)}</div>` : ''}</div>`;
  }
  let lw = false;
  function stageAfter(el, st) { if (st.phase === 'winner' && !lw) { Party.fanfare(); Party.confetti(250); } lw = st.phase === 'winner'; }
  function controls(st) {
    if (st.phase === 'setup') return `<div class="field"><span>Mode</span><select name="mode" data-gchange="cfg">${Object.entries(MODES).map(([k, m]) => `<option value="${k}" ${st.mode === k ? 'selected' : ''}>${m[0]} — ${m[1]}</option>`).join('')}</select></div>
      <div class="row"><div class="field grow"><span>Side 1</span><input id="l0" value="${esc(st.labels && st.labels[0] || 'Heads')}"></div><div class="field grow"><span>Side 2</span><input id="l1" value="${esc(st.labels && st.labels[1] || 'Tails')}"></div></div>
      <div class="row"><div class="field grow"><span>Seconds to pick</span><input type="number" name="secs" value="${st.secs}" data-gchange="cfg"></div><div class="field grow"><span>Stop at # winners</span><input type="number" name="target" value="${st.target}" min="1" data-gchange="cfg"></div></div>
      <label class="chk"><input type="checkbox" name="autoNext" ${st.autoNext ? 'checked' : ''} data-gchange="cfg"> Auto-start next round</label>
      <p class="mut" style="font-size:.8rem">Everyone connected right now plays. Late joiners spectate.</p>
      <button class="btn pri big" style="width:100%" data-fn="stStart">▶ Start (${st.online} players)</button>`;
    if (st.phase === 'pick') return `<div class="mut">${st.picked} picked • ${st.alive} alive</div><button class="btn pri" style="width:100%;margin-top:.5rem" data-g="now">⏭ Resolve now</button>`;
    if (st.phase === 'reveal') return `<button class="btn pri big" style="width:100%" data-g="next">➡ Next round (${st.alive} left)</button>`;
    return `<button class="btn pri" style="width:100%" data-g="reset">↻ New game</button>`;
  }
  Party.fns.stStart = () => { Party.send({ t: 'g', a: 'cfg', d: { labels: [$('#l0').value, $('#l1').value] } }); Party.send({ t: 'g', a: 'start', d: {} }); };
  function phone(v) {
    if (v.phase === 'setup') return Party.wait('🪙', 'Heads or Tails', 'Waiting for the host to start…');
    if (v.phase === 'winner') return v.won ? `<div class="pwait"><div class="em">🏆</div><div class="pbig">YOU WON!</div><p class="mut">Last one standing! Tell the host.</p></div>` : Party.wait(v.alive ? '🏆' : '👏', v.alive ? 'Game over' : 'Thanks for playing', 'See the big screen for the winner');
    if (!v.alive) return Party.wait('👀', v.played && v.round ? "You're out" : 'Spectating', `${v.left} players left — watch the big screen!`);
    if (v.phase === 'pick') return `<div class="pcard center"><div class="mut">Round ${v.round} • ${v.left} left</div><div class="pbig">Pick a side!</div><div style="font-size:2rem;font-weight:900"><span class="tm" data-end="${v.endsAt}"></span></div></div>
      <div class="pgrid">${[0, 1].map(i => `<button class="ans ${v.my === i ? 'sel' : v.my >= 0 ? 'off' : ''}" style="background:${COLORS[i]};min-height:9rem;justify-content:center;font-size:1.8rem" data-a="pick" data-d='{"c":${i}}'><span class="sh">${SHAPES[i]}</span>${esc(v.labels[i])}</button>`).join('')}</div>${v.my >= 0 ? '<div class="pbig">Locked in ✔</div>' : ''}`;
    const surv = v.alive;
    return Party.wait('😅', "You're still in!", `${v.result >= 0 ? esc(v.labels[v.result]) + (v.mode === 'coin' ? ' came up.' : ' survives.') : ''} ${esc(v.note)} ${v.left} players left.`);
  }
  Party.games.standing = { stage, stageAfter, controls, phone, phoneSig: v => JSON.stringify(v) };
})();
