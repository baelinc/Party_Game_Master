'use strict';
(function () {
  const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
  const PAL = ['#ffcf33', '#ff4fa3', '#4dc3ff', '#2bd67b', '#c79bff', '#ff8a4d', '#fff'];
  function stage(st) {
    if (st.phase === 'setup') return `<div class="st-fill"><div style="font-size:14vmin">☁️</div><div class="st-title rainbow" style="font-size:8vmin">WORD CLOUD</div></div>`;
    const head = `<div class="st-title" style="font-size:4.6vmin">${esc(st.prompt)}</div><div class="st-sub">${st.total} answers • ${st.unique} unique ${st.phase === 'closed' ? '• closed' : ''}</div>`;
    if (st.mode === 'wall') {
      const feat = st.featured ? `<div style="position:absolute;inset:0;z-index:7;background:#0a0620ee;display:flex;align-items:center;justify-content:center;padding:6vmin"><div class="st-title" style="font-size:7vmin;line-height:1.2">“${esc(st.featured.text)}”</div></div>` : '';
      return `${head}<div class="wall" style="flex:1;margin-top:1vmin">${st.recent.map(w => `<div>${esc(w[0])}${w[1] > 1 ? ' <b style="color:var(--acc)">×' + w[1] + '</b>' : ''}</div>`).join('')}</div>${feat}`;
    }
    const max = Math.max(1, ...st.cloud.map(w => w[1]));
    const words = st.cloud.slice().sort((a, b) => a[0].localeCompare(b[0]));
    const n = words.length; const base = n > 40 ? 2.4 : n > 20 ? 3.4 : 4.4, span = n > 40 ? 5 : n > 20 ? 7 : 9;
    return `${head}<div class="cloud" style="flex:1">${words.map(w => `<span style="font-size:${(base + (w[1] / max) * span).toFixed(1)}vmin;color:${PAL[hash(w[2]) % PAL.length]}">${esc(w[0])}</span>`).join('') || '<span class="mut" style="font-size:3vmin">Waiting for answers…</span>'}</div>`;
  }
  Party.fns.wcOpen = () => Party.send({ t: 'g', a: 'open', d: Object.assign(Party.collect($('#wcf')), { mode: $('#wcf [name=mode]:checked') ? $('#wcf [name=mode]:checked').value : 'cloud' }) });
  function controls(st) {
    if (st.phase === 'setup') return `<div id="wcf"><div class="field"><span>Prompt</span><input name="prompt" value="What word describes tonight?"></div>
      <div class="field"><span>Display</span><label class="chk"><input type="radio" name="mode" value="cloud" checked> Word cloud (same words merge, bigger = more)</label><label class="chk"><input type="radio" name="mode" value="wall"> Answer wall (short sentences, each separate)</label></div>
      <div class="field"><span>Answers allowed per person</span><input type="number" name="max" value="3" min="1" max="20"></div>
      <button class="btn pri big" style="width:100%" data-fn="wcOpen">▶ Open submissions</button></div>`;
    const list = st.recent.slice(0, 25).map(w => `<div class="pitem"><span class="grow" style="flex:1">${esc(w[0])}${w[1] > 1 ? ' ×' + w[1] : ''}</span>${st.mode === 'wall' ? `<button class="btn sm" data-g="feature" data-d="${esc(JSON.stringify({ key: w[2] }))}">⭐</button>` : ''}<button class="btn sm bad" data-g="hide" data-d="${esc(JSON.stringify({ key: w[2] }))}">✕</button></div>`).join('');
    return `<div class="row">${st.phase === 'open' ? '<button class="btn pri grow" data-g="close">⏹ Close submissions</button>' : '<button class="btn grow" data-g="reopen">Reopen</button>'}<button class="btn warn" data-g="reset">New</button></div>
      ${st.mode === 'wall' ? `<div class="row" style="margin-top:.5rem"><button class="btn sm" data-g="randomFeature">🎲 Feature a random answer</button>${st.featured ? '<button class="btn sm" data-g="feature" data-d=\'{"key":""}\'>Hide featured</button>' : ''}</div>` : ''}
      <div class="sect" style="margin-top:.6rem"><h4>Moderate (latest)</h4><div class="plist">${list || '<span class="mut">No answers yet</span>'}</div></div>`;
  }
  function phone(v) {
    if (v.phase === 'setup') return Party.wait('☁️', 'Word cloud', 'Get ready to type!');
    if (v.phase === 'closed') return Party.wait('🔒', 'Submissions closed', 'Look at the big screen!');
    return `<div class="pcard center pbig" style="font-size:1.3rem">${esc(v.prompt)}</div><div id="wcp" class="pcard"><input id="wtext" name="wtext" maxlength="140" placeholder="Type here…" autocomplete="off" data-enter="#wsend"><button class="btn pri big" id="wsend" style="width:100%;margin-top:.7rem" data-fn="wcSend">Send</button><p class="center mut" id="wleft" style="margin-top:.6rem">${v.left} left</p></div>`;
  }
  Party.fns.wcSend = () => { const e = $('#wtext'); if (!e.value.trim()) return; Party.act('submit', { text: e.value }); e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); e.focus(); };
  Party.games.wordcloud = { stage, controls, phone, phoneSig: v => v.phase + v.prompt, phoneAfter: (el, v) => { const l = $('#wleft'); if (l) l.textContent = v.left ? v.left + ' left' : 'No entries left'; } };
})();
