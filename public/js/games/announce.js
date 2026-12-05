'use strict';
(function () {
  const BG = { purple: 'linear-gradient(135deg,#7c4dff,#ff4fa3)', blue: 'linear-gradient(135deg,#1368ce,#4dc3ff)', green: 'linear-gradient(135deg,#0a6a30,#2bd67b)', red: 'linear-gradient(135deg,#8d0f26,#ff4d5e)' };
  function stage(st) {
    return `<div class="st-fill"><div class="st-title rainbow" style="font-size:9vmin;max-width:94%">${esc(st.title || 'Announcement')}</div>${st.text ? `<div class="st-title" style="font-size:4.6vmin;max-width:90%;font-weight:600">${esc(st.text)}</div>` : ''}${st.endsAt ? `<div class="st-big" style="font-size:26vmin;font-variant-numeric:tabular-nums"><span class="tm" data-fmt="mmss" data-end="${st.endsAt}"></span></div>` : ''}</div>`;
  }
  function controls(st) {
    return `<div id="anf"><div class="field"><span>Headline</span><input name="title" value="${esc(st.title)}" placeholder="Dinner is served!"></div>
      <div class="field"><span>Message (optional)</span><textarea name="text" rows="3">${esc(st.text)}</textarea></div>
      <div class="field"><span>Countdown timer (minutes, 0 = none)</span><input type="number" name="minutes" min="0" step="0.5" value="0"></div>
      <button class="btn pri big" style="width:100%" data-g="set" data-from="#anf">📢 Show on screens</button>
      ${st.endsAt ? '<button class="btn sm" style="margin-top:.5rem" data-g="clearTimer">Remove timer</button>' : ''}</div>`;
  }
  function phone(v) {
    return `<div class="pwait"><div class="em">📢</div><div class="pbig">${esc(v.title || 'Announcement')}</div>${v.text ? `<p>${esc(v.text)}</p>` : ''}${v.endsAt ? `<div style="font-size:3rem;font-weight:900;color:var(--acc)"><span class="tm" data-fmt="mmss" data-end="${v.endsAt}"></span></div>` : ''}</div>`;
  }
  Party.games.announce = { stage, controls, phone };
})();
