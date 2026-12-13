/* Interview Guard: live voice check.
   Records the mic (or takes a clip), resamples it to 16 kHz mono and runs an
   open-source deepfake-speech model in the browser with Transformers.js.
   Nothing is uploaded: the model downloads once, then audio stays on the device.
   This is NOT NeuroCall. Swap MODEL (or run()) for Neural Defend's API later. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const MODEL = 'ai8shiro/deepfake-audio-wav2vec2-ONNX';
  const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3';
  const SR = 16000, MAX_SEC = 12, WIN = 4, HOP = 2, MIN_SEC = 1.5;

  const el = {
    status: $('#lv-status'), rec: $('#lv-rec'), file: $('#lv-file'), timer: $('#lv-timer'),
    meter: $('#lv-meter'), player: $('#lv-player'), out: $('#lv-out'), load: $('#lv-load')
  };
  if (!el.rec) return;

  /* ---------- backup router: opens Live even if an older app.js (without the Live page) is cached ---------- */
  function openLive() {
    const sec = document.getElementById('live');
    if (!sec || sec.classList.contains('on')) return;
    document.querySelectorAll('.page').forEach((p) => p.classList.toggle('on', p.id === 'live'));
    document.querySelectorAll('#dock button').forEach((b) => b.classList.toggle('on', b.dataset.go === 'live'));
    const sh = document.getElementById('sheet');
    if (sh && !sh.classList.contains('gone')) { if (IG.dismissCover) IG.dismissCover(); else { sh.classList.add('gone'); document.body.classList.remove('locked'); setTimeout(() => { sh.style.display = 'none'; }, 1050); } }
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-go="live"]')) setTimeout(openLive, 0); });
  if (location.hash === '#live') setTimeout(openLive, 0);
  window.addEventListener('hashchange', () => { if (location.hash === '#live') setTimeout(openLive, 0); });

  /* ---------- model ---------- */
  let clf = null, loading = null, lastPct = -1;
  const setStatus = (txt, kind = 'plain') => { el.status.textContent = txt; el.status.className = 'pill ' + kind; };

  function onProgress(p) {
    if (p.status === 'progress' && p.file && /\.onnx/.test(p.file) && p.total) {
      const pct = Math.floor((p.loaded / p.total) * 100);
      if (pct !== lastPct) { lastPct = pct; setStatus(`Downloading detector · ${pct}% of ${Math.round(p.total / 1e6)} MB`, 'amber'); }
    }
  }

  async function loadModel() {
    if (clf) return clf;
    if (loading) return loading;
    loading = (async () => {
      if (window.IG_LIVE_MOCK) { clf = window.IG_LIVE_MOCK; setStatus('Detector ready', 'green'); return clf; }
      setStatus('Loading detector…', 'amber');
      const T = await import(LIB);
      T.env.allowLocalModels = false;
      const tries = [];
      if (navigator.gpu) tries.push({ device: 'webgpu', dtype: 'q4f16' });
      tries.push({ device: 'wasm', dtype: 'q4' }, { device: 'wasm', dtype: 'bnb4' });
      let lastErr;
      for (const opt of tries) {
        try {
          lastPct = -1;
          clf = await T.pipeline('audio-classification', MODEL, { ...opt, progress_callback: onProgress });
          setStatus(`Detector ready · ${opt.device === 'webgpu' ? 'GPU' : 'CPU'}`, 'green');
          return clf;
        } catch (e) { lastErr = e; console.warn('Live check: load failed with', opt, e); }
      }
      throw lastErr || new Error('Could not load the detector');
    })();
    try { return await loading; }
    catch (e) { loading = null; setStatus('Detector failed to load', 'red'); throw e; }
  }
  el.load.onclick = () => loadModel().catch(showLoadError);

  function showLoadError(e) {
    el.out.innerHTML = `<div class="lv-warn"><b>The detector didn't load.</b> It downloads about 70–90 MB from Hugging Face the first time, so it needs a good connection and a recent Chrome, Edge or Safari. Reload and try again. If this page is open inside a preview frame, open the live link instead.<small>${IG.esc(e && e.message || e)}</small><button class="btn line lv-demo-btn" data-lvdemo>Watch an example run</button></div>`;
  }

  /* ---------- audio helpers ---------- */
  async function toMono16k(buffer) {
    const len = Math.ceil(buffer.duration * SR);
    const off = new OfflineAudioContext(1, Math.max(1, len), SR);
    const src = off.createBufferSource(); src.buffer = buffer; src.connect(off.destination); src.start();
    return (await off.startRendering()).getChannelData(0).slice();
  }
  function wavBlob(samples) {
    const b = new ArrayBuffer(44 + samples.length * 2), v = new DataView(b);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true);
    v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, samples.length * 2, true);
    samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
    return new Blob([b], { type: 'audio/wav' });
  }
  function quality(x) {
    let sum = 0, clip = 0;
    for (let i = 0; i < x.length; i++) { sum += x[i] * x[i]; if (Math.abs(x[i]) > 0.98) clip++; }
    const rms = Math.sqrt(sum / x.length), db = 20 * Math.log10(rms + 1e-9);
    const notes = [];
    if (x.length / SR < 3) notes.push('Short clip. 5–10 seconds of speech gives a steadier score.');
    if (db < -42) notes.push('Very quiet. Move closer to the mic or raise the volume.');
    if (clip / x.length > 0.002) notes.push('The audio is clipping (too loud), which can skew the score.');
    return { db, notes };
  }
  // cut long silences so the model hears speech, not room noise
  function trimSilence(x) {
    const f = 320, keep = [];
    let peak = 0;
    for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
    const th = Math.max(0.01, peak * 0.06);
    for (let i = 0; i < x.length; i += f) {
      let m = 0; for (let j = i; j < Math.min(i + f, x.length); j++) m = Math.max(m, Math.abs(x[j]));
      if (m > th) keep.push(i);
    }
    if (!keep.length) return x;
    const out = new Float32Array(keep.length * f);
    keep.forEach((s, k) => out.set(x.subarray(s, Math.min(s + f, x.length)), k * f));
    return out;
  }

  /* ---------- scoring ---------- */
  function spoofScore(res) {
    const list = Array.isArray(res[0]) ? res[0] : res;
    const fake = list.find((r) => /spoof|fake|synth|deepfake|^ai/i.test(r.label));
    if (fake) return fake.score;
    const real = list.find((r) => /bona|real|human|genuine/i.test(r.label));
    if (real) return 1 - real.score;
    const l1 = list.find((r) => r.label === 'LABEL_1');
    return l1 ? l1.score : NaN;
  }

  async function analyse(x16, sourceLabel) {
    el.player.src = URL.createObjectURL(wavBlob(x16));
    el.player.hidden = false;
    const q = quality(x16);
    const speech = trimSilence(x16);
    if (speech.length / SR < MIN_SEC) {
      el.out.innerHTML = `<div class="lv-warn"><b>Not enough speech.</b> I heard less than ${MIN_SEC} seconds of voice. Try again and talk for 5–10 seconds.</div>`;
      return;
    }
    el.out.innerHTML = `<div class="lv-busy"><i></i>Listening to ${sourceLabel}…</div>`;
    let model;
    try { model = await loadModel(); } catch (e) { showLoadError(e); return; }

    const win = WIN * SR, hop = HOP * SR, wins = [];
    if (speech.length <= win * 1.25) wins.push(speech);
    else for (let s = 0; s + win <= speech.length; s += hop) wins.push(speech.subarray(s, s + win));
    const scores = [];
    for (let i = 0; i < wins.length; i++) {
      el.out.innerHTML = `<div class="lv-busy"><i></i>Checking part ${i + 1} of ${wins.length}…</div>`;
      await new Promise((r) => setTimeout(r, 0));
      const res = await model(wins[i], { top_k: 5 });
      scores.push(spoofScore(res));
    }
    const ok = scores.filter((s) => !Number.isNaN(s));
    if (!ok.length) { el.out.innerHTML = `<div class="lv-warn"><b>The model answered with labels I didn't recognise.</b> Check the console.</div>`; console.log('Live check raw result', scores); return; }
    render(ok.reduce((a, b) => a + b, 0) / ok.length, ok, q, speech.length / SR);
  }

  function render(score, parts, q, secs, example) {
    const pct = Math.round(score * 100);
    const band = pct >= 65 ? ['fake', 'Likely AI-generated', 'The detector hears synthetic speech. In a real screen: ask a live follow-up and verify ID before the next round.']
      : pct >= 35 ? ['unsure', 'Unsure', 'Mixed signal. Ask an unscripted follow-up question and check again.']
        : ['real', 'Sounds human', 'The detector hears natural speech. Still a signal, not proof.'];
    el.out.innerHTML = `
      <div class="lv-res ${band[0]}">
        ${example ? `<div class="lv-ex">Example run · made-up numbers to show the screen, not a measurement</div>` : ''}
        <div class="lv-top"><div><small>AI-voice score</small><b>${pct}%</b></div><span class="lv-verdict">${band[1]}</span></div>
        <div class="lv-bar"><i style="width:${pct}%"></i><s style="left:35%"></s><s style="left:65%"></s></div>
        <div class="lv-scale"><span>Human</span><span>Unsure</span><span>AI</span></div>
        <p>${band[2]}</p>
        ${parts.length > 1 ? `<div class="lv-parts" aria-label="Score for each part">${parts.map((s, i) => `<span title="Part ${i + 1}: ${Math.round(s * 100)}%"><i style="height:${Math.max(6, Math.round(s * 100))}%"></i></span>`).join('')}</div><small class="lv-cap">${parts.length} overlapping 4-second parts · ${secs.toFixed(1)} s of speech</small>` : `<small class="lv-cap">${secs.toFixed(1)} s of speech</small>`}
        ${q.notes.length ? `<ul class="lv-notes">${q.notes.map((n) => `<li>${IG.esc(n)}</li>`).join('')}</ul>` : ''}
      </div>`;
  }

  /* ---------- recording: raw PCM, browser clean-up switched off ---------- */
  let rec = null;
  function drawMeter(level) {
    const c = el.meter, g = c.getContext('2d'), w = c.width, h = c.height;
    const hist = c._h || (c._h = new Array(64).fill(0));
    hist.push(level); hist.shift();
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#5B2EFF';
    hist.forEach((v, i) => { const bh = Math.max(2, Math.min(1, v * 4) * h); g.fillRect(i * (w / 64) + 1, (h - bh) / 2, w / 64 - 2, bh); });
  }

  async function startRec() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { IG.toast('This browser cannot record. Upload a clip instead.'); return; }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    } catch (e) { el.out.innerHTML = `<div class="lv-warn"><b>The microphone is blocked here.</b> Allow it in the address bar, upload a clip, or watch an example run. Preview frames (like Claude artifacts) never get the mic, so open the live link to record.<button class="btn line lv-demo-btn" data-lvdemo>Watch an example run</button></div>`; return; }
    loadModel().catch(() => {}); // start the download while they talk
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaStreamSource(stream);
    const node = ctx.createScriptProcessor(4096, 1, 1);
    const chunks = [];
    node.onaudioprocess = (e) => {
      const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d));
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      drawMeter(Math.sqrt(s / d.length));
    };
    src.connect(node); node.connect(ctx.destination);
    const t0 = performance.now();
    rec = { stream, ctx, node, src, chunks };
    rec.tick = setInterval(() => {
      const sec = (performance.now() - t0) / 1000;
      el.timer.textContent = `${sec.toFixed(1)} s / ${MAX_SEC} s`;
      if (sec >= MAX_SEC) stopRec();
    }, 100);
    el.rec.classList.add('on'); el.rec.querySelector('span').textContent = 'Stop and check';
    el.meter.hidden = false; el.out.innerHTML = '<p class="hint">Talk normally, like a phone screen. Stop whenever you like.</p>';
  }

  async function stopRec() {
    if (!rec) return;
    const r = rec; rec = null;
    clearInterval(r.tick);
    r.node.disconnect(); r.src.disconnect(); r.stream.getTracks().forEach((t) => t.stop());
    el.rec.classList.remove('on'); el.rec.querySelector('span').textContent = 'Record my voice';
    el.timer.textContent = ''; el.meter.hidden = true;
    const n = r.chunks.reduce((a, c) => a + c.length, 0);
    if (!n) { IG.toast('No audio came through. Check the mic.'); return; }
    const buf = r.ctx.createBuffer(1, n, r.ctx.sampleRate);
    const data = buf.getChannelData(0); let o = 0;
    r.chunks.forEach((c) => { data.set(c, o); o += c.length; });
    r.ctx.close();
    analyse(await toMono16k(buf), 'your recording');
  }
  el.rec.onclick = () => (rec ? stopRec() : startRec());

  /* ---------- upload a clip (audio or video) ---------- */
  el.file.onchange = async () => {
    const f = el.file.files[0]; el.file.value = '';
    if (!f) return;
    el.out.innerHTML = '<div class="lv-busy"><i></i>Reading the clip…</div>';
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const buf = await ctx.decodeAudioData(await f.arrayBuffer());
      ctx.close();
      let x = await toMono16k(buf);
      if (x.length > 60 * SR) x = x.slice(0, 60 * SR);
      analyse(x, IG.esc(f.name));
    } catch (e) {
      el.out.innerHTML = '<div class="lv-warn"><b>Couldn’t read that file.</b> Try a WAV, MP3, M4A or MP4.</div>';
    }
  };

  /* ---------- example run: plays the whole flow with labelled sample numbers ---------- */
  let demoing = false;
  async function demoRun() {
    if (demoing || rec) return;
    demoing = true;
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const keep = el.status.textContent, keepCls = el.status.className;
    for (const pct of [8, 31, 64, 100]) { setStatus(`Example · downloading detector ${pct}%`, 'amber'); await pause(350); }
    setStatus('Example run', 'violet');
    el.meter.hidden = false; el.rec.classList.add('on'); el.rec.querySelector('span').textContent = 'Recording (example)';
    el.out.innerHTML = '<p class="hint">Example: a candidate answering “Tell me about your last project”.</p>';
    const t0 = performance.now();
    while (performance.now() - t0 < 3200) {
      const t = (performance.now() - t0) / 1000;
      drawMeter(Math.max(0, 0.05 + 0.06 * Math.sin(t * 9) * Math.sin(t * 2.3) + 0.03 * Math.random()));
      el.timer.textContent = `${t.toFixed(1)} s / ${MAX_SEC} s`;
      await pause(60);
    }
    el.meter.hidden = true; el.timer.textContent = ''; el.rec.classList.remove('on'); el.rec.querySelector('span').textContent = 'Record my voice';
    for (let i = 1; i <= 4; i++) { el.out.innerHTML = `<div class="lv-busy"><i></i>Checking part ${i} of 4… (example)</div>`; await pause(380); }
    render(0.81, [0.74, 0.86, 0.79, 0.85], { notes: [] }, 9.6, true);
    el.status.textContent = keep; el.status.className = keepCls;
    demoing = false;
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-lvdemo]')) demoRun(); });

  IG.Live = { loadModel, analyse, MODEL, demoRun };
})();
