# Interview Guard

**The Glitch co. (Team 7) · The Next Bet · Tumkur · Neural Defend track**

A concept demo that sells Neural Defend's NeuroCall to hiring teams at Indian GCCs.

> In India, a mid-size GCC hiring remote engineers could lose ₹6 lakh when someone takes the phone screen pretending to be the shortlisted candidate, using an AI-cloned voice, and walks away with the offer and system access.

## What's on the page

The page opens on a cover that lifts away like a silk sheet (tap or swipe up) and comes back from the ↑ button or the logo. Then four pages, switched from a floating bar at the bottom.

1. **Cover.** One question for the hiring head and three sourced numbers. Swipe up or tap to open.
2. **20-second ear test.** Two candidates answer the same question; you pick the real one. Both are AI voices. You say your role and get the reveal.
3. **Signal desk.** One phone-screen answer plays in an AI voice. The NeuroCall signal reaches the recruiter, who picks Continue, Step-up verification or Manual review.
4. **Cost.** Three sliders: interview calls a year, cost of a fake hire, price per check. Shows the yearly loss and the payback from one fake hire stopped.
5. **Pilot offer.** A link to book with Neural Defend, and a button that copies a one-page brief for the CISO.

## What's real and what's simulated

| Part | Status |
| --- | --- |
| Ear test, role reveal, signal desk, calculator, CISO brief | Works on phone and laptop |
| Voices | The device's built-in text-to-speech at full volume, with captions. Optional: recorded clips (below) |
| The NeuroCall signal | **Simulated.** A fixed timeline in `js/detector.js`. With API access, only that file changes |
| Phone-line integration, backend | Not built |

All candidates are fictional. No real person's voice is cloned.

## Louder audio (optional)

Put MP3 files in `audio/` and set `src` in `js/data.js` (`audio/a.mp3`, `audio/b.mp3`, `audio/call.mp3`). Use only a stock AI voice or a teammate's own voice with consent. Make them loud first:

```
ffmpeg -i in.wav -af loudnorm=I=-14:TP=-1 -ar 44100 -b:a 128k audio/a.mp3
```

If a clip is a real teammate's voice, set its `isAI` to `false` in `js/data.js` and the reveal updates itself.

## Run and deploy

Open `index.html`. For a live link: repo **Settings → Pages → Deploy from a branch → main, / (root)**.

## Files and owners

| File | What it holds | Owner |
| --- | --- | --- |
| `index.html` | Page layout | _name_ |
| `css/style.css` | All styling | _name_ |
| `js/app.js` | Helpers and the swipe-up cover | _name_ |
| `js/data.js` | Every word, clip and number | _name_ |
| `js/audio.js` | Loud playback: recorded clip or best device voice | _name_ |
| `js/eartest.js` | 20-second ear test | _name_ |
| `js/detector.js` | Simulated NeuroCall signal | _name_ |
| `js/call.js` | Signal desk | _name_ |
| `js/calculator.js` | Calculator and CISO brief | _name_ |

## Sources

Neural Defend: [neuraldefend.com](https://neuraldefend.com), [NeuroCall](https://neuraldefend.com/platform/neurocall), track brief. Checkr Hiring Hoax 2026; Gartner (31 Jul 2025); Pindrop 2025 Voice Intelligence and Security Report; IBM Cost of a Data Breach 2026 (India). Source folder: [Google Drive](https://drive.google.com/drive/folders/1wtqPaiBLiG3uMxE0UJ9daFx-_VVn1_Qd?usp=sharing).

Built with AI assistance.


## Live voice check (beta)

The **Live** page records the microphone (or takes an uploaded clip) and runs a real, open-source deepfake-speech model in the browser with Transformers.js:

- Model: `ai8shiro/deepfake-audio-wav2vec2-ONNX` (wav2vec2, MIT), trained on ASVspoof 2021. Downloads once (about 70–90 MB), then the browser caches it.
- Audio is resampled to 16 kHz mono and scored in overlapping 4-second parts. Nothing is uploaded.
- The mic is opened with echo cancellation, noise suppression and auto gain switched off, so the model hears the raw voice.
- It is **not** NeuroCall and it makes mistakes. To plug in Neural Defend's API later, replace `analyse()` in `js/live.js`.
