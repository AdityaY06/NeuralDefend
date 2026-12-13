/* Interview Guard: the 20-second ear test. */
(() => {
  'use strict';
  const { $, $$, esc } = IG;
  const played = new Set();
  let guess = null;

  IG.CLIPS.forEach((c) => IG.Audio.preload(c.src));

  $('#clips').innerHTML = IG.CLIPS.map((c) => `
    <button class="clip" data-id="${c.id}" aria-label="Play candidate ${c.id}">
      <div class="clip-head"><span class="play" aria-hidden="true">▶</span><div><b>Candidate ${c.id}</b><span>“${esc(IG.EAR_QUESTION)}”</span></div></div>
      <div class="bars">${'<i></i>'.repeat(28)}</div>
      <div class="cap"></div>
    </button>`).join('');

  // animated bars while a clip plays
  let anim = null;
  function animate(el, on) {
    clearInterval(anim);
    $$('.clip').forEach((x) => { x.classList.remove('playing'); x.querySelector('.play').textContent = '▶'; $$('.bars i', x).forEach((b) => (b.style.height = '20%')); });
    if (!on) return;
    el.classList.add('playing'); el.querySelector('.play').textContent = '■';
    const bars = $$('.bars i', el);
    anim = setInterval(() => bars.forEach((b, i) => (b.style.height = (20 + Math.abs(Math.sin(Date.now() / 120 + i * 0.7)) * 80 * Math.random()) + '%')), 90);
  }

  let playingId = null;
  $$('.clip').forEach((el) => (el.onclick = () => {
    const c = IG.CLIPS.find((x) => x.id === el.dataset.id);
    if (playingId === c.id) { IG.Audio.stop(); return; }
    playingId = c.id;
    animate(el, true);
    el.querySelector('.cap').textContent = c.text; // captions, so it works on mute too
    const avoid = c.voice === 'female' ? IG.Audio.pick('male') : null;
    IG.Audio.play({ src: c.src, text: c.text, voice: c.voice, pitch: c.pitch, avoid }).then(() => {
      if (playingId === c.id) { playingId = null; animate(el, false); }
      played.add(c.id);
      if (played.size >= 1) $('#ask').classList.add('on');
      $('#earhint').textContent = played.size < IG.CLIPS.length ? 'Now play the other one.' : 'Your call.';
    });
  }));

  // guess → role → reveal
  const real = IG.CLIPS.filter((c) => !c.isAI).map((c) => c.id);
  const guesses = IG.CLIPS.map((c) => ({ id: c.id, label: `${c.id} is real` })).concat([{ id: 'none', label: 'Can’t tell' }]);
  $('#guess').innerHTML = guesses.map((g) => `<button class="btn line" data-g="${g.id}">${esc(g.label)}</button>`).join('');
  $$('#guess button').forEach((b) => (b.onclick = () => {
    guess = b.dataset.g;
    $$('#guess button').forEach((x) => x.classList.toggle('on', x === b));
    $('#role').classList.add('on');
    $('#role').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
  $('#roles').innerHTML = IG.ROLES.map((r) => `<button class="btn line" data-r="${r.id}">${esc(r.label)}</button>`).join('');
  $$('#roles button').forEach((b) => (b.onclick = () => {
    $$('#roles button').forEach((x) => x.classList.toggle('on', x === b));
    reveal(IG.ROLES.find((r) => r.id === b.dataset.r));
  }));

  function reveal(role) {
    IG.Audio.stop();
    const allAI = real.length === 0;
    const right = allAI ? guess === 'none' : real.includes(guess);
    const title = allAI
      ? (right ? 'Good instinct. Both were AI voices.' : 'Fooled. Both were AI voices.')
      : (right ? `Right. Candidate ${real[0]} was real.` : `Fooled. Candidate ${real[0]} was the real one.`);
    $('#reveal').innerHTML = `<h3>${esc(title)}</h3><p>${esc(role.line)} Ears aren’t a security check. NeuroCall listens for what ears miss.</p>
      <button class="btn" id="tosignal">See the signal ↓</button>`;
    $('#reveal').classList.add('on');
    $('#reveal').scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('#tosignal').onclick = () => IG.showPage('desk');
  }
})();
