/* Interview Guard: shared helpers and the peel-up cover sheet. Loaded first. */
window.IG = window.IG || {};
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('on'), 2600);
  }

  const inr = (n) => {
    n = Math.round(n);
    if (n >= 1e7) return '₹' + (n / 1e7).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, '') + ' crore';
    if (n >= 1e5) return '₹' + (n / 1e5).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, '') + ' lakh';
    return '₹' + n.toLocaleString('en-IN');
  };
  const num = (n) => Math.round(n).toLocaleString('en-IN');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function copy(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg); }
    catch (e) { toast('Copy is blocked here. Try the live link in Chrome or Safari.'); }
  }

  /* ---------- cover sheet: silk lift on tap or swipe up; comes back from the dock or the logo ---------- */
  const sheet = $('#sheet');
  let startY = null, dy = 0, open = true;
  const curve = (d) => { // the bottom edge bends as the sheet is pulled
    const k = Math.min(1, -d / 320);
    return `0 0 ${28 + k * 22}% ${28 + k * 22}% / 0 0 ${28 + k * 150}px ${28 + k * 150}px`;
  };
  function dismiss() {
    if (!open) return;
    open = false;
    sheet.classList.remove('dragging');
    sheet.style.transform = ''; sheet.style.borderRadius = '';
    sheet.classList.add('gone');
    document.body.classList.remove('locked');
    setTimeout(() => { if (!open) sheet.style.display = 'none'; }, 1050);
    IG.Audio && IG.Audio.warm(); // load voices early so the first clip starts fast
  }
  function showCover() {
    if (open) return;
    open = true;
    IG.Audio && IG.Audio.stop();
    sheet.style.display = 'flex';
    void sheet.offsetHeight; // start from the lifted position
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.remove('gone')));
    document.body.classList.add('locked');
  }
  $('#enter').onclick = dismiss;
  sheet.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; dy = 0; sheet.classList.add('dragging'); }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (startY === null) return;
    dy = Math.min(0, e.touches[0].clientY - startY);
    sheet.style.transform = `translateY(${dy}px)`;
    sheet.style.borderRadius = curve(dy);
  }, { passive: true });
  sheet.addEventListener('touchend', () => {
    sheet.classList.remove('dragging');
    if (dy < -80) dismiss(); else { sheet.style.transform = ''; sheet.style.borderRadius = ''; }
    startY = null;
  });
  sheet.addEventListener('wheel', (e) => { if (e.deltaY > 20) dismiss(); }, { passive: true });
  document.addEventListener('keydown', (e) => { if (open && (e.key === 'Enter' || e.key === 'Escape' || e.key === 'ArrowDown' || e.key === ' ')) { e.preventDefault(); dismiss(); } });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-cover]')) showCover(); });

  /* ---------- four pages, switched from the dock or a Next button ---------- */
  const PAGES = ['test', 'live', 'desk', 'money', 'pilot'];
  function showPage(name, push = true) {
    if (!PAGES.includes(name)) name = 'test';
    $$('.page').forEach((p) => p.classList.toggle('on', p.id === name));
    $$('#dock button').forEach((b) => b.classList.toggle('on', b.dataset.go === name));
    window.scrollTo(0, 0);
    const mp = $('#modepill'); if (mp) { mp.textContent = name === 'live' ? 'Live model · beta' : 'Simulated signal'; mp.className = 'pill ' + (name === 'live' ? 'violet' : 'amber'); }
    if (push) { try { history.replaceState(null, '', '#' + name); } catch (e) { /* sandboxed viewer */ } }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) { showPage(b.dataset.go); if (open) dismiss(); }
  });
  window.addEventListener('hashchange', () => showPage(location.hash.slice(1), false));
  const start = (location.hash || '').slice(1);
  if (PAGES.includes(start) && start !== 'test') { showPage(start, false); dismiss(); }

  Object.assign(IG, { $, $$, esc, toast, inr, num, wait, copy, dismissCover: dismiss, showCover, showPage });
})();
