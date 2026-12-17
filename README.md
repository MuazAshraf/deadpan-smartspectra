# Deadpan · Adaptive AI Comedy Club

Milo is a stand-up comedian who works out your sense of humour from your face, then uses it against you. You have 90 seconds to keep a straight face. Look away mid-joke and he’ll notice. Start to crack and he’ll stop talking and wait.

![Mid-joke, Milo turns to see what the player is looking at. The caption reads: Don’t look at the wall. The wall’s heard it.](preview.jpg)

## Play

Use Node.js 22 or newer and npm. Run from the folder containing this README.

```sh
npm ci
npm start
```

**Practice** works without a key or webcam. Tap **S** for a near miss on any of the first four jokes and Milo builds his finale from that style. Hold **S** to simulate a sustained smile. During a setup, press **A** to look away, **T** to talk or **B** to blink a lot, and he’ll stop to mention it. Press **P** to pause and **Esc** to leave.

**Play live** needs a working default camera and a [Presage developer key](https://physiology.presagetech.com/auth/login). Copy `.env.example` to `.env`, enter your own key and restart. A process environment variable of the same name takes precedence. Keep the file private. Live sessions can use account credits.

1. Read the camera notice, then choose **Allow & start**. Sit alone facing soft light.
2. Relax, smile naturally, then relax again. If your smile doesn’t read clearly, the sound check asks for a bigger one. If your resting face already reads as a smile, the show stops so you can retry.
3. Keep the smile signal below the line. A sustained 700 ms smile ends the round, including one completed exactly at the buzzer. A shorter smile that recovers tells Milo what works on you. Get close and he falls silent until you recover, you lose or he runs out of patience.
4. Losing tracking pauses the performance. Manual pause keeps the camera active. Exiting, switching away from the live window or reaching a result stops it. A rematch requires fresh consent.

## Optional AI improv

Set `OPENAI_API_KEY` in your ignored `.env` file. Select **AI improv → Enable improv** before starting a round. It starts off at launch. Once Milo has a read on you, the offstage club manager can add one new line linking the joke that landed with the one after it. Milo keeps performing while the line is being generated. Slow or unavailable services fall back to local material.

OpenAI receives the scripted joke pair for text generation (GPT-4.1 mini with storage disabled) and the new line for synthetic speech (GPT-4o mini TTS). Calls can incur charges. Which jokes are sent can indicate what got a reaction. No camera frames, scores or other face readings are uploaded. Generated audio is discarded on exit. [Provider retention policies](https://developers.openai.com/api/docs/guides/your-data/) apply, including default abuse monitoring for up to 30 days.

## How it works

- [Camera adapter](camera.cjs) uses SmartSpectra 3.5.0’s native camera, expression and face landmark metrics, and protobuf decoder. It reads the latest stable HAPPY score when face validation permits. Mouth width relative to eye span can count as a near miss. Blink and talking detections, plus a head-turn ratio worked out from the landmarks, drive Milo’s interruptions. Only sustained expression evidence can decide a loss. A chest-only warning is allowed because this game uses no breathing data.
- [Round and set list](src/game.js) use the median of each calibration phase, scale every reading to the player’s own smile, and apply time-based smoothing, separate smile and release thresholds, and a hold timer. A near miss must last 200 ms and clear a bar set by the player’s own resting wobble. Gaps longer than 400 ms buy no survival time. Thresholds are initial playtest settings.
- [Set list](src/game.js) tells one joke from each of four styles and adds up the reaction to each, strength multiplied by time. Follow-ups don’t count, so every style gets the same chance. A close second is named. The style that got closest decides his reveal, the callback and the rest of the round. Below a minimum reaction he admits he has nothing and names no weakness. Choices are rule-based and local.
- [Heckler](src/heckler.js) compares head turn with your own resting pose, merges blink samples and needs sustained talking. Interruptions are limited to three a round, at least 12 seconds apart, and never land on a punchline. If the camera loses you and you come back, he welcomes you.
- [Stare](src/stare.js) stops the show when the smile passes half strength, for up to 3.5 seconds. It never cuts off a punchline, and happens at most three times a round.
- [Replay](src/replay.js) draws the smile signal across the round on the result screen. Hover, or use the arrow keys, to see which line was playing.
- [Show controller](src/app.js) fades the joke out, plays the interruption, then resumes from the start of the phrase using [measured pauses](src/cues.js). There are 26 premises with a follow-up and callback each. A rematch uses new jokes and pays off one that was cut short.
- New lines go in [material.js](src/material.js). [tools/](tools) renders the missing clips and measures their pauses.
- [Milo](src/milo.js) is a procedural Three.js character. Web Audio drives the mouth from the actual performance. Captions stay visible when muted. The app respects the OS reduced-motion preference.

## Privacy

Practice never opens the camera. The native SDK runs in Electron’s main process. The page receives a smile score, timestamp, mouth-width and head-turn ratios, blink and talking flags, or a status message. No audio is captured: talking is read from mouth movement. Coordinates stay in the main process. No microphone, stored recordings, saved profiles or analytics. **Copy readings** on the live result screen puts that round’s numbers on your clipboard, only when you press it. The app keeps transient game state in memory. It disables optional SDK telemetry. Presage can still receive account authentication and usage requests. See [Presage’s telemetry disclosure](https://raw.githubusercontent.com/Presage-Security/SmartSpectra/main/docs/telemetry-and-privacy.md). A smile score is a game input and cannot establish what someone feels.

## Verification

```sh
npm test
```

The Node tests cover scoring, timing, recovery, the learned finale, interruptions, rematches, audio coverage and real protobuf encoding with synthetic observations. Electron practice and simulated camera runs were exercised on Windows. On one HP laptop the real SDK authenticated, calibrated and reached gameplay. A player reported missed grins and then a premature loss with landmark-assisted scoring. The revised loss rule, the interruptions and the learned finale passed automated tests and full simulated-camera rounds. They still need a consenting playtest on real faces. Other operating systems are unverified. See the [playtest plan](DEADPAN.md).

## Credits

Written for the [Round Two challenge](https://dev.to/challenges/presage-2026-12-09). Camera integration follows the [SmartSpectra Node SDK](https://github.com/Presage-Security/SmartSpectra/tree/main/nodejs). The game uses Electron, Three.js, Anton and DM Sans via Fontsource. Original scripted lines were rendered offline with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) using the synthetic `bm_george` voice, then normalized and encoded as Opus with FFmpeg. Only the finished clips are needed to play.
