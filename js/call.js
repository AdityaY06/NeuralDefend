/* Interview Guard: the signal desk. Plays one phone-screen answer in an AI voice
   and shows the (simulated) NeuroCall signal reaching the recruiter. */
(() => {
  'use strict';
  const { $, $$, esc, wait } = IG;
  let cancel = null, runId = 0;

  IG.Audio.preload(IG.CALL.clip);
  $('#srows').innerHTML = IG.SIGNALS.map((s) => `
    <div class="srow" data-row="${s.id}">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${s.icon}</svg>
      <div><b>${esc(s.title)}</b><span>${esc(s.sub)}</span></div><em>Waiting</em>
    </div>`).join('');
  $('#opts').innerHTML = IG.RESPONSES.map((r) => `<button data-r="${r.id}" disabled>${esc(r.label)}</button>`).join('');

  function reset() {
    $$('.srow').forEach((r) => { r.classList.remove('hit'); r.querySelector('em').textContent = 'Waiting'; });
    $('#sigpill').className = 'pill plain'; $('#sigpill').textContent = 'Idle';
    $('#callstate').textContent = 'Ready to connect'; $('#state').textContent = 'Waiting';
    $('#livecap').innerHTML = ''; $('#done').textContent = '';
    $$('#opts button').forEach((b) => { b.disabled = true; b.classList.remove('on', 'suggest'); });
  }

  function onEvent(e) {
    const row = $(`.srow[data-row="${e.row}"]`);
    const sig = IG.SIGNALS.find((s) => s.id === e.row);
    if (e.state === 'checking') row.querySelector('em').textContent = 'Checking…';
    if (e.state === 'hit') { row.classList.add('hit'); row.querySelector('em').textContent = sig.end; }
    if (e.pill) { $('#sigpill').className = 'pill amber'; $('#sigpill').textContent = e.pill; }
    if (e.desk) $('#state').textContent = e.desk;
    if (e.ready) {
      $$('#opts button').forEach((b) => (b.disabled = false));
      $('#opts button[data-r="stepup"]').classList.add('suggest');
    }
  }

  $('#playcall').onclick = () => {
    const my = ++runId;
    if (cancel) cancel();
    IG.Audio.stop();
    reset();
    $('#playcall').textContent = '↻ Replay the call';
    $('#callstate').textContent = 'Candidate connected';
    $('#state').textContent = 'Phone screen';
    $('#sigpill').className = 'pill violet'; $('#sigpill').textContent = 'Listening';
    $('#livecap').innerHTML = `<b>Recruiter:</b> ${esc(IG.CALL.question)}`;
    // the candidate answers in an AI voice; start inside the tap so phones allow sound
    const speaking = IG.Audio.play({ src: IG.CALL.clip, text: IG.CALL.answer, voice: 'male', pitch: 0.95 });
    wait(0).then(() => {
      if (my !== runId) return;
      $('#livecap').innerHTML = `<b>Candidate (AI voice):</b> ${esc(IG.CALL.answer)}`;
      cancel = IG.Detector.run((e) => { if (my === runId) onEvent(e); });
    });
    speaking.then(() => { if (my === runId) $('#callstate').textContent = 'Call in progress'; });
  };

  $$('#opts button').forEach((b) => (b.onclick = () => {
    $$('#opts button').forEach((x) => x.classList.toggle('on', x === b));
    const r = IG.RESPONSES.find((x) => x.id === b.dataset.r);
    $('#done').textContent = r.done;
    $('#state').textContent = r.label;
  }));

  reset();
})();
