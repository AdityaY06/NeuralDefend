/* Interview Guard: three-slider loss calculator and the CISO brief. */
(() => {
  'use strict';
  const { $, esc, inr, num, copy } = IG;
  const fmt = { num: (v) => num(v), inr: (v) => inr(v), rs: (v) => '₹' + v };

  $('#fields').innerHTML = IG.FIELDS.map((f) => `
    <div class="field"><label for="${f.id}">${esc(f.label)} <output id="o_${f.id}"></output></label>
    <input type="range" id="${f.id}" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.value}"></div>`).join('');
  $('#assume').textContent = IG.ASSUME;

  let last = {};
  function calc() {
    const v = {};
    IG.FIELDS.forEach((f) => { v[f.id] = +$('#' + f.id).value; $('#o_' + f.id).textContent = fmt[f.fmt](v[f.id]); });
    const R = IG.RATES;
    const fakes = v.calls * R.fraud * R.ai * R.offer;
    const loss = fakes * v.cost;
    const checks = v.calls * v.price;
    const payback = checks ? loss / checks : 0;
    $('#loss').textContent = inr(loss);
    $('#checks').textContent = inr(checks);
    $('#payback').textContent = payback.toFixed(1).replace(/\.0$/, '') + '×';
    last = { ...v, fakes, loss, checks, payback };
  }
  IG.FIELDS.forEach((f) => ($('#' + f.id).oninput = calc));
  calc();

  $('#brief').onclick = () => {
    const b = last;
    const text = [
      'AI-voiced candidates on our phone screens: a one-page brief',
      '',
      `We run about ${num(b.calls)} interview calls a year. If 6% of candidates attempt interview fraud (Gartner 2025) and 10% of those use an AI voice and 10% reach an offer (estimates), that is about ${b.fakes.toFixed(1).replace(/\.0$/, '')} fake hires a year.`,
      `At ${inr(b.cost)} per fake hire, that is ${inr(b.loss)} a year, before any data breach (IBM 2026: Indian average ₹25.5 crore). A fake hire gets a laptop and system access.`,
      '',
      `NeuroCall by Neural Defend listens to live calls and flags synthetic or cloned voices mid-call. It never blocks a candidate; the recruiter decides. At about ₹${b.price} per check, checking every interview call costs ${inr(b.checks)} a year, against ${inr(b.loss)} of fake-hire loss: ${b.payback.toFixed(1).replace(/\.0$/, '')}× payback a year.`,
      '',
      'Independent proof: #1 and #2 of 28 systems on the Podonos benchmark, 99.93% (3 errors in 4,524 clips).',
      'Runs in Neural Defend’s cloud, a private VPC or on-prem.',
      '',
      'Proposal: a one-week pilot on our recruiter phone screens, signal only.',
      '(Prepared with Interview Guard, a concept demo by The Glitch co. Price and rates are estimates.)'
    ].join('\n');
    copy(text, 'Brief copied. Paste it into an email to your CISO.');
  };
})();
