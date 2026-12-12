/* Interview Guard: loud, clear playback.
   Uses a recorded file from /audio when one is there; otherwise the device's
   best built-in English voice at full volume. Every play starts from a tap. */
window.IG = window.IG || {};
(() => {
  'use strict';
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const PREFS = {
    male: [/Rishi/i, /Microsoft Ravi/i, /Google UK English Male/i, /Daniel/i, /Aaron/i, /Arthur/i, /Alex/i, /Guy/i, /\bMale\b/i],
    female: [/Veena/i, /Microsoft Heera/i, /Google US English/i, /Samantha/i, /Aria/i, /Karen/i, /Moira/i, /Tessa/i, /\bFemale\b/i]
  };
  const files = {}; // src -> HTMLAudioElement that loaded fine

  function voices() { return synth ? synth.getVoices().filter((v) => /^en/i.test(v.lang)) : []; }
  function score(v) { // higher = clearer voice
    let s = 0;
    if (/Natural|Neural|Enhanced|Premium|Online/i.test(v.name)) s += 3;
    if (/Google|Microsoft|Siri/i.test(v.name)) s += 2;
    if (/en[-_]IN/i.test(v.lang)) s += 1;
    if (v.localService === false) s += 1;
    return s;
  }
  function pick(kind, avoid) {
    const vs = voices();
    if (!vs.length) return null;
    for (const re of PREFS[kind]) {
      const m = vs.filter((v) => re.test(v.name) && v !== avoid).sort((a, b) => score(b) - score(a))[0];
      if (m) return m;
    }
    return vs.filter((v) => v !== avoid).sort((a, b) => score(b) - score(a))[0] || vs[0];
  }

  // Preload recorded clips; if a file is missing we quietly use text-to-speech.
  function preload(src) {
    if (!src || files[src] !== undefined) return;
    files[src] = null;
    try {
      const a = new Audio();
      a.preload = 'auto';
      a.addEventListener('canplaythrough', () => { files[src] = a; }, { once: true });
      a.addEventListener('error', () => { files[src] = null; }, { once: true });
      a.src = src;
      a.load();
    } catch (e) { /* no audio element: TTS only */ }
  }

  let current = null; // { stop() }
  function stop() { if (current) { current.stop(); current = null; } }

  /* play({src, text, voice, pitch}) -> Promise that resolves when done.
     Must be called straight from a click so phones allow sound. */
  function play(opt) {
    stop();
    const file = opt.src && files[opt.src];
    if (file) {
      return new Promise((res) => {
        file.currentTime = 0; file.volume = 1;
        const end = () => { file.removeEventListener('ended', end); res(); };
        file.addEventListener('ended', end);
        current = { stop() { file.pause(); end(); } };
        const p = file.play();
        if (p && p.catch) p.catch(() => end());
      });
    }
    return new Promise((res) => {
      const words = opt.text.split(' ').length;
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      const guard = setTimeout(fin, words * 520 + 2500); // never hang if a phone drops speech
      current = { stop() { clearTimeout(guard); try { synth && synth.cancel(); } catch (e) {} fin(); } };
      if (!synth || !window.SpeechSynthesisUtterance) { setTimeout(fin, words * 380); return; }
      const u = new SpeechSynthesisUtterance(opt.text);
      const v = pick(opt.voice || 'male', opt.avoid);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN';
      u.volume = 1; u.rate = 0.96; u.pitch = opt.pitch || 1;
      u.onend = () => { clearTimeout(guard); fin(); };
      u.onerror = () => { clearTimeout(guard); fin(); };
      try { if (synth.speaking || synth.pending) synth.cancel(); synth.resume(); synth.speak(u); } catch (e) { fin(); }
    });
  }

  function warm() { if (synth) synth.getVoices(); }
  if (synth) synth.onvoiceschanged = () => {};
  warm();

  IG.Audio = { play, stop, preload, warm, pick };
})();
