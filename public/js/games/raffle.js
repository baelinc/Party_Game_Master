'use strict';
(function () {
  let animId = 0, doneId = 0;
  function stage(st) {
    const wl = st.winners.slice(-12).reverse();
    const side = wl.length ? `<div class="st-sub" style="margin-top:1vmin">Winners so far</div><div class="row" style="justify-content:center;gap:1vmin;max-width:90%">${wl.map(w => `<span class="chip">🎟️ #${w.num} ${esc(w.name)}${w.prize ? ' — ' + esc(w.prize) : ''}</span>`).join('')}</div>` : '';
    if (st.phase === 'drawing') return `<div class="st-fill"><div class="st-title" style="font-size:5vmin">${st.draw.prize ? '🎁 ' + esc(st.draw.prize) : '🎟️ Drawing…'}</div><div class="reel" id="reel">…</div><div class="st-sub">Good luck everyone!</div></div>`;
    if (st.phase === 'won' && st.draw) return `<div class="st-fill"><div class="st-title" style="font-size:5vmin">${st.draw.prize ? '🎁 ' + esc(st.draw.prize) : '🎉 Winner!'}</div>${st.draw.picks.map(w => `<div class="st-big rainbow" style="font-size:${st.draw.picks.length > 3 ? 7 : 11}vmin;animation:bump .7s">${esc(w.name)}</div><div class="st-sub">Ticket #${w.num}</div>`).join('')}${side}</div>`;
    return `<div class="st-fill"><div style="font-size:14vmin">🎟️</div><div class="st-title rainbow" style="font-size:9vmin">PRIZE DRAWING</div>${st.prize ? `<div class="st-title" style="font-size:5vmin">🎁 ${esc(st.prize)}</div>` : ''}<div class="st-sub">${st.eligible} players in the hat</div>${side}</div>`;
  }
  function stageAfter(el, st) {
    if (st.phase === 'drawing' && st.draw && animId !== st.draw.id) {
      animId = st.draw.id; const reel = $('#reel'); const names = st.draw.reel, final = st.draw.picks.map(p => p.name).join('  •  ');
      const t0 = Date.now(), total = st.draw.ms; let i = 0;
      (function tick() {
        const el2 = $('#reel'); if (!el2) return; const e = Date.now() - t0;
        if (e >= total) { el2.textContent = final; el2.style.fontSize = st.draw.picks.length > 2 ? '5vmin' : ''; Party.beep(1046, .4, 'triangle'); return; }
        el2.textContent = names[i++ % names.length]; Party.beep(300 + (i % 5) * 40, .04, 'square', .05);
        setTimeout(tick, 45 + Math.pow(e / total, 3) * 520);
      })();
    }
    if (st.phase === 'won' && st.draw && doneId !== st.draw.id) { doneId = st.draw.id; Party.fanfare(); Party.confetti(200); }
  }
  function controls(st) {
    return `<div class="field"><span>Prize (shown on screen)</span><input name="prize" value="${esc(st.prize)}" placeholder="e.g. $50 gift card" data-gchange="cfg"></div>
      <div class="row"><div class="field grow"><span>Winners this draw</span><input type="number" name="count" min="1" max="50" value="${st.count}" data-gchange="cfg"></div></div>
      <label class="chk"><input type="checkbox" name="excludeWon" ${st.excludeWon ? 'checked' : ''} data-gchange="cfg"> Previous winners can't win again</label>
      <label class="chk"><input type="checkbox" name="onlineOnly" ${st.onlineOnly ? 'checked' : ''} data-gchange="cfg"> Only people currently connected</label>
      <div class="mut" style="margin:.4rem 0">${st.eligible} eligible</div>
      <button class="btn pri big" style="width:100%" data-g="draw" ${st.phase === 'drawing' ? 'disabled' : ''}>🎰 Draw ${st.count > 1 ? st.count + ' winners' : 'a winner'}</button>
      <div class="row" style="margin-top:.5rem"><button class="btn sm warn" data-g="redraw" data-confirm="Winner didn't show up? Remove them and draw again?">↻ No-show: redraw</button><button class="btn sm" data-g="next">Clear screen</button><button class="btn sm bad" data-g="reset" data-confirm="Clear the winners list?">Reset list</button></div>
      ${st.winners.length ? `<div class="sect" style="margin-top:.6rem"><h4>Winners</h4>${st.winners.map(w => `<div class="pitem">🎟️ #${w.num} <b>${esc(w.name)}</b> <span class="mut">${esc(w.prize || '')}</span></div>`).join('')}</div>` : ''}`;
  }
  function phone(v) {
    if (v.won) return `<div class="pwait"><div class="em">🎉</div><div class="pbig">YOU WON!</div>${v.wonPrize ? `<div style="font-size:1.4rem;color:var(--acc);font-weight:800">${esc(v.wonPrize)}</div>` : ''}<p class="mut">Show this screen to the host.<br>Ticket #${v.ticket}</p></div>`;
    return `<div class="pwait"><div class="em">🎟️</div><div class="pbig">${v.phase === 'drawing' ? 'Drawing now…' : 'Prize drawing'}</div>${v.prize ? `<div style="font-size:1.2rem">🎁 ${esc(v.prize)}</div>` : ''}<div class="pcard center"><div class="mut">Your ticket number</div><div style="font-size:3rem;font-weight:900;color:var(--acc)">#${v.ticket}</div></div></div>`;
  }
  Party.games.raffle = { stage, stageAfter, controls, phone };
})();
