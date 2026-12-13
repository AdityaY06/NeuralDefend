/* Interview Guard: the simulated NeuroCall signal.
   SIMULATED. This is a fixed timeline that shows how NeuroCall's live signal
   would look on a recruiter's screen. With API access from Neural Defend,
   replace run() with real results and keep the same events. */
window.IG = window.IG || {};

IG.Detector = {
  mode: 'simulated',
  // ms after the candidate starts speaking → what changes on the desk
  timeline: [
    { t: 900, row: 'clone', state: 'checking' },
    { t: 2300, row: 'clone', state: 'hit', pill: 'Elevated signal · review', desk: 'Recruiter review' },
    { t: 3300, row: 'ai', state: 'hit' },
    { t: 4300, row: 'route', state: 'hit', ready: true }
  ],
  run(onEvent) {
    const timers = this.timeline.map((e) => setTimeout(() => onEvent(e), e.t));
    return () => timers.forEach(clearTimeout); // cancel
  }
};
