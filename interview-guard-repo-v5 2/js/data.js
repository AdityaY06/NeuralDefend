/* Interview Guard: every word and number the page shows. Candidates are fictional. */
window.IG = window.IG || {};

// The ear test. Both clips are synthetic voices unless you change isAI.
// To use recorded clips instead of the phone's text-to-speech, put files in /audio
// and set src (e.g. 'audio/a.mp3'; leave '' to use text-to-speech). Only use a stock AI voice or a teammate's own
// voice with their consent. Never clone a real person's voice.
IG.CLIPS = [
  { id: 'A', isAI: true, src: '', voice: 'male', pitch: 0.95,
    text: 'At my last company I moved our order service to read replicas and a Redis cache. Latency dropped from eight hundred to one hundred and twenty milliseconds.' },
  { id: 'B', isAI: true, src: '', voice: 'female', pitch: 1.05,
    text: 'I led the move of our payments service to Kafka. Failed transactions dropped by about forty percent in two months.' }
];
IG.EAR_QUESTION = 'Tell me about the last system you scaled.';

IG.ROLES = [
  { id: 'hire', label: 'I hire', line: 'Your recruiters screen hundreds of these calls a month.' },
  { id: 'interview', label: 'I interview', line: 'A panel judges the answers, not where the voice came from.' },
  { id: 'security', label: 'I run security', line: 'Whoever passes this call gets a laptop and system access.' }
];

// The signal desk call (simulated)
IG.CALL = {
  question: 'Quick one: walk me through the hardest bug on your last project.',
  answer: 'Sure. We had a race condition in our checkout service. Two workers updated the same order. We fixed it with a lock in Redis and an idempotency key.',
  clip: ''
};
IG.SIGNALS = [
  { id: 'clone', title: 'Cloned-voice indicators', sub: 'Possible indicators surfaced for review', end: 'Review',
    icon: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>' },
  { id: 'ai', title: 'Possible AI-caller indicators', sub: 'Signal attached to the live call', end: 'Review',
    icon: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M12 8V5M9 13h.01M15 13h.01"/>' },
  { id: 'route', title: 'Alert routing', sub: 'Sent to the TA and security review queue', end: 'Routed',
    icon: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 17V9a4 4 0 0 1 4-4h6"/>' }
];
IG.RESPONSES = [
  { id: 'continue', label: 'Continue', done: 'Logged. The call carries on.' },
  { id: 'stepup', label: 'Step-up verification', done: 'Recruiter asks a résumé question only Arjun would know, then calls back on the number from his application.' },
  { id: 'review', label: 'Manual review', done: 'Sent to TA and security with the call’s signal. The candidate isn’t told; the offer waits.' }
];

// Loss calculator. Fixed rates are shown on the page.
IG.RATES = { fraud: 0.06, ai: 0.10, offer: 0.10 };
IG.FIELDS = [
  { id: 'calls', label: 'Interview calls a year', min: 2000, max: 50000, step: 1000, value: 10000, fmt: 'num' },
  { id: 'cost', label: 'Cost of one fake hire', min: 200000, max: 2000000, step: 50000, value: 600000, fmt: 'inr' },
  { id: 'price', label: 'NeuroCall price per check', min: 20, max: 100, step: 5, value: 50, fmt: 'rs' }
];
IG.ASSUME = 'Assumes 6% of candidates attempt interview fraud (Gartner 2025), and that 10% of those use an AI voice and 10% reach an offer (our estimates). Fake-hire cost is our estimate; the price per check is our proposal (₹75 mid-market, ₹50 large, ₹35 mega), to test in a pilot.';
