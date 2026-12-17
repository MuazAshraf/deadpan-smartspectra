# Deadpan — Adaptive AI Comedy Club

**Product spec and build checklist · 14 December 2026 · Muaz Ashraf**

| Decision | Current state |
|---|---|
| Direction | **Selected.** A voiced AI comedian gets 90 seconds to make one player smile. |
| Signature moment | A joke almost breaks you. The comedian notices, moves on, then brings it back when you least expect it. |
| Competition | Presage SmartSpectra SDK Challenge, Round Two · Best Game or Interactive Experience + overall consideration |
| Deadline | 27 December 2026, 11:59 PM PST · 28 December, 12:59 PM in Pakistan. Aim to publish on 26 December. |
| Status | Windows build playable. One real player tested. Final detector tuning and broader playtesting remain open. |
| First milestone | Prove one joke can take two different paths on a real webcam and both paths sound intentional. |

**Resume here.** This is the working checklist at the root of the Deadpan repository. Run Git commands here. This project has independent history and is excluded locally from the enclosing Poker Face repository. The [Round Two FAQ](https://dev.to/challenges/presage-2026-12-09) requires a new project built for this round.

### Field test · 15 December 2026

- Four Windows camera sessions on the HP Wide Vision HD. The first failed calibration. The next three reached gameplay. The SDK reported intermittent low light and reverted to auto exposure. Each run reported clean SDK teardown. No video was recorded.
- One tester reported missed smiles with expression-only scoring and an early loss after adding mouth-width tracking. The last camera run saw 478 points, 365 usable width readings and a near miss. After that run we limited the influence of width to callbacks and increased the loss threshold. The updated rule passed automated checks. Recheck it on consenting players before claiming reliability.
- 22 premises and 66 local clips. The first four have timed punchlines. The therapy-cat opener replaces Excel. In practice, the optional AI manager generated and voiced a callback linking the new opener to the kitchen-camera joke. Offline fallback also played. No camera-triggered AI callback has been confirmed yet.
- See [README](README.md) for opt-in AI data handling and setup. The next evaluation should compare neutral, short grin and sustained smile with the new meter. Record false losses separately from missed smiles.

### Accuracy, stare and replay · 17 December 2026

- First live round after the redesign (Muaz): sound check passed, 6 near misses, lost at 48.7 s on the fourth joke. Three styles read nearly full, so the named weakness was close to a tie. Whether all six smiles were real is unknown.
- [x] Near misses need 200 ms and clear the player's own resting wobble. Talking and head turns no longer count as mouth widening. Styles are ranked by strength x time instead of one peak.
- [x] Milo stops and stares while the player is close to cracking.
- [x] Result screen replays the smile signal with each line. Copy readings exports the numbers for tuning.
- [x] 37 Node tests, plus full practice and simulated-camera rounds.
- [ ] Play one deliberately straight-faced live round and one natural one. Compare the replay with what the player remembers, then tune.

### Redesign · 17 December 2026

**New pitch:** a comedian who works out your sense of humour from your face, then uses it against you. The old version was too close to Straight Face and its smile signal only changed which line played next.

- [x] Four styles tested, then a finale built from the one that got closest. Result screen names a weakness only when a reaction registered.
- [x] Live interruptions for looking away, talking, heavy blinking and leaving the frame.
- [x] 31 Node tests. Full practice and simulated-camera rounds in Electron.
- [ ] **Real webcam check, with Muaz's permission.** Does a head turn register before the SDK drops the face? Is the direction Milo looks correct? Do normal blinking and smiling ever trigger a false interruption? Tune TURN, the 600 ms and 700 ms holds and the blink count in src/heckler.js.
- [ ] Hear a generated club-manager line in its new slot after the second finale joke.
- [ ] Add a fixed-order mode for the comparison in section 6, then run it with friends.

### Calibration fix · 16 December 2026

- Some players could not lose. The sound check accepted smiles that could never reach the loss threshold, including any expression rise under 37.5 points and mouth-only smiles. Every reading is now scaled to the player's own calibrated smile.
- The expression score must rise at least 30 points above neutral to start a round. A mouth-only smile gets a prompt for a clearer one. A resting score above 70 asks for a retry.
- Verified with Node tests and a simulated camera feed in Electron. **Not yet checked on real faces.** Watch for early losses and near misses from players whose smile barely clears 30 points, and count anyone who cannot finish the sound check.

### Historical checkpoint · 14 December 2026

Run `npm start` in this directory. See [README](README.md) and the [captured menu](preview.jpg). Practice uses **S** and never needs the camera. Live mode uses SmartSpectra 3.5.0 native capture and the expression metric. No microphone, pulse or remote AI service. Milo uses 54 locally voiced lines with rule-based follow-ups and callbacks. His mouth is driven by speech volume. This build has no live generative writer, video preview or share cards.

- [x] Playable desktop stage with consent, calibration, Survival, Rematch, sound toggle, captions and keyboard practice.
- [x] Verified the Excel → consulting → fridge → HR sequence in Electron practice. Simulated camera runs covered interrupted tracking, weak calibration, both results, an SDK error and teardown. Node tests cover timestamps, hold thresholds, callbacks and missing data. All clips decoded successfully.
- [ ] Verify real camera startup, stable HAPPY scores, consent, repeated shutdown and account usage on target hardware. Do not mark simulated coverage as real player evidence.
- [ ] Review comedy timing with people and run the comparison in section 6. Tune thresholds from observations. Decide whether a generative writer adds value after measuring the local baseline.

## 1. Why we chose it

A viewer should understand the challenge in five seconds, hear the performance change, and want a rematch. Muaz’s experience with voice AI, Electron and live signals makes comedic timing a practical place to invest. The biggest creative risk is that the comedian feels like a playlist. The biggest technical risk is that a false smile ends a great round.

**The bet we need to prove** — a set that remembers a near-smile earns more genuine smiles than an equally well-written fixed set. Test that claim before putting it in the submission.

### What already exists

| Reference | What it already does | What Deadpan must demonstrate |
|---|---|---|
| [Straight Face · Round Two](https://dev.to/rizqihamid41/straight-face-a-webcam-game-where-your-blinks-laughs-and-pulse-can-lose-you-the-round-3165) | Silly prompts, a staring contest, expression strikes, pulse scoring and keyboard practice. The post describes fixed prompts and no AI service. | Let the reaction change what the performer says, when they say it and which joke comes back. Show both paths from the same setup. |
| [Glassbreath · Round One winner](https://dev.to/anishisbusy/glassbreath-blow-a-glass-vessel-with-your-own-breathing-pgi) | Uses a smoothed, held smile to finish a glass vessel. | Make brief, recoverable smiles useful during play. Reserve a clearly sustained smile for the loss. |
| [Pulse CAPTCHA · Round Two](https://dev.to/depapp/i-built-a-captcha-that-checks-you-have-a-pulse-it-read-my-smile-as-contempt-403h) | Its author reports that their smile was classified as contempt. | Check that the detector distinguishes this player’s neutral face and smile before scoring. Offer a retry or practice when it cannot. |
| [Poker Face · our November entry](https://dev.to/muazashraf/poker-face-ai-detective-a-game-where-your-heartbeat-can-get-you-caught-4g81) | AI detective, voice, calibration, six questions and a signal-based verdict. Local simulation found a win with zero scored questions, audio transmission while typing and vitals still sent after the verdict. | Build a new performance, with no microphone requirement, no winning through camera loss and immediate capture shutdown. |

**Alternatives reviewed.** [Systole](https://dev.to/sarthak_p07/systole-your-heartbeat-is-the-drum-machine-4i74) already drives drums from individual heartbeats. [Hold the Floor](https://dev.to/hassan_shah_733ea1eb37c88/hold-the-floor-a-voice-agent-that-can-see-youre-not-finished-yet-10f5) already uses breathing and facial cues to wait through speech pauses. The opportunity we chose is comedy that changes mid-performance. Revisit the choice only if the prototype exposes a material problem.

## 2. The first playable show

**Opening line** — “I’ve got 90 seconds to make you smile. You have one job. Don’t.”

| Beat | What the player experiences | What the game does |
|---|---|---|
| Take a seat | Choose live camera or clearly labelled practice. Read the rules and camera notice. | Wait for consent. Offer captions, volume and reduced motion. |
| Sound check | Look neutral, then give one natural smile. See the calibration register. | Learn the player’s range. Check signal quality and separation. Retry if uncertain. |
| Opening set | One original comedian performs short, varied bits. | Start the clock on the first spoken line. Track reactions against the actual audio playback time. |
| Near miss | The comedian pauses, leans in or adds a follow-up. The player recovers. | Keep the premise in session memory. Let the next bit change subject. |
| Callback | A detail from the earlier bit returns in a new context. | Select a related line while there is still time for it to land. Avoid repeating the setup. |
| Curtain | A sustained smile ends the round, or the player survives 90 valid seconds. | Stop sensors immediately. Show the decisive line, elapsed time and strongest near miss if one occurred. Offer a rematch. |

### Write this scene first

> **Comedian** “I put ‘advanced Excel’ on my résumé. I know how to make a cell green.”

| Live reaction | Next line or action | Later payoff |
|---|---|---|
| Neutral | Change subject. “My fridge has an app. Now I can disappoint it from work.” | Follow the new topic if it lands. Leave Excel behind. |
| Brief calibrated smile, then recovery | Hold eye contact. “Sometimes I make it red. That’s consulting.” | After an unrelated joke, “Good news. HR reviewed your performance tonight. You’re still in the green.” |
| Sustained smile | Let the comedian take a bow. | Reveal the line that coincided with the smile. No invented callback. |
| Tracking lost | Pause the clock and audio. Show one useful framing hint. | Resume from a clean sentence after stable tracking returns. Discard the interrupted reaction window. |

These are rehearsal lines. Replace weak material after testing. **The demo must capture the difference between the first two paths.** A change in the score alone would miss the central idea.

## 3. Signal and performance rules

Check the [SDK model limitations](https://smartspectra.presagetech.com/docs/model-cards-and-limitations/), [metric schema](https://smartspectra.presagetech.com/docs/data-types/) and [measurement guidance](https://smartspectra.presagetech.com/docs/measurement-quality/) against the version installed in the new project.

| Input | Intended use | Limit or fallback |
|---|---|---|
| SmartSpectra HAPPY confidence | Smooth fresh samples relative to this player’s neutral and smile calibration. | An expression score cannot establish laughter or enjoyment. Tell players exactly what counts as a smile. |
| Face validity and timestamps | Accept only fresh, valid samples for one visible player. | Ignore duplicate timestamps. Pause on stale data, a missing face or ambiguous tracking. Never let missing data advance a win. |
| Talking and face landmarks | Test whether they reduce false calls while speaking, yawning or moving. | Validate on real people before using them as a veto. A talking flag could suppress a genuine laugh. |
| Pulse rate, optional | If useful, vary the pace between longer parts of the set using stable trends. | Presage advises roughly 12 seconds for initial readings. A pulse rise cannot identify which punchline worked or predict an imminent laugh. No pulse-based losses. |

**Starting values to test, not measured results.** Try a sustained smile of 700 ms for a loss. A shorter rise becomes a near miss only after recovery below a lower reset threshold. Tune the thresholds and hold time with consenting players. One sustained expression counts once. A tracking gap clears any pending smile. If the completed hold lands exactly on the buzzer, Milo wins. A partial hold at the buzzer is a player win.

### Keep the show moving

- [ ] Write three short humor styles with tagged setups, follow-ups, transitions and callbacks. Each branch must work aloud.
- [ ] Prepare two possible next lines while the current one plays. Keep a local, voiced fallback ready. Give the AI a bounded role selecting or writing a callback from an approved premise.
- [x] Choose the branch locally. Store only the premise ID, cue time, response category and whether the callback already played. Keep this state in memory for the session.
- [ ] Synchronize the voice, animated mouth, gaze, captions and reaction timing to the same audio clock. Cancel stale audio when a round ends.
- [ ] If AI or speech generation fails, play the prepared line on cue. Make a full round playable without extra AI credentials. Clearly label any simulated controls.
- [x] Keep the humor about fictional situations. No jokes about the player’s body, identity, disability or perceived mental state.

## 4. Premium finish checklist

**Art direction.** A small, late-night theater with deep burgundy curtains, warm amber light, a single microphone and one original, expressive 3D performer. Spend the animation budget on the face, hands and timing. Keep the player’s preview small and optional after setup.

| Area | Acceptance check |
|---|---|
| Stage | [ ] The first frame reads as a comedy club. The performer stays in focus. The timer and captions remain legible on a laptop. |
| Acting | [ ] Rehearse a deadpan stare, lean-in, recovery, callback glance and victory bow. A muted recording still shows the performer reacting. |
| Sound | [ ] Voice is clear on laptop speakers. Room tone stays below dialogue. Deliberate pauses survive. No overlapping lines or accidental waits for the network. |
| Interface | [ ] One obvious action per screen. Keyboard navigation, readable synchronized captions, mute, reduced motion, pause and exit all work. No result depends on color alone. |
| Feedback | [ ] The player can tell a near miss from a loss and a tracking pause from either. Offer a plain explanation of the call. |
| Rematch | [ ] Keep one premise for a fresh callback on an immediate rematch. Avoid repeating the opener. A fresh session forgets everything. |
| Results | [ ] Show only real events. An optional locally generated ticket can show time and the decisive joke. Exclude face images and biometric traces. |
| Setup | [ ] A first-time tester follows the README on a clean machine. Clearly explain required keys, platform support, live mode and practice mode. |

**Scope order.** Finish Survival, one polished performer and the adaptive callback first. Then add Rematch. Extra comedian personalities, Boss Battle, Party Mode and share cards are optional. Cut them before cutting signal testing, consent, performance polish or the demo.

## 5. Trust and reliability

### Presage setup before the first live test

- [x] Premium activated, as confirmed by Muaz on 14 December 2026. Check the [developer portal](https://physiology.presagetech.com/auth/login) for remaining credits before large playtests. See the [DEV offer](https://dev.to/challenges/presage-2026-12-09) for terms.
- [ ] Use the existing account key for local development if active. [Presage documents](https://raw.githubusercontent.com/Presage-Security/SmartSpectra/main/docs/mcp-server.md) that credits apply across the account and rotation invalidates the current key immediately. Keep only the SmartSpectra setting in a private, ignored file or environment variable. Verify with a real SDK start. Never ship the developer key to judges.

### Camera and data handling

The [official SDK telemetry page](https://raw.githubusercontent.com/Presage-Security/SmartSpectra/main/docs/telemetry-and-privacy.md) was reviewed on 14 December 2026. Telemetry defaults to on. It can send session summaries and, when a device readiness check runs, full diagnostic reports. These can contain paths and error text. Authentication can link requests to an account. Presage excludes raw camera frames and measured vital values from telemetry. It lists no automatic expiry for readiness reports and access logs. Avoid calling telemetry anonymous.

- [ ] Configure `enableTelemetry: false` at SDK creation before any readiness check. Verify both startup and live play. Account validation can still contact Presage. Recheck the installed SDK before publishing the consent notice.
- [x] Explain camera use before requesting access. Keep the camera off in practice. No microphone is needed for the comedian to speak.
- [ ] Process video and signal classification locally. Document key validation and any remaining network traffic.
- [ ] If using cloud AI or voice, document the exact text or IDs sent, provider retention and deletion options. Keep frames, measurements and live expression scores on device. Keep service secrets out of the app bundle and repository.
- [ ] Stop SDK processing, media tracks, timers and pending callbacks on results, exit, error and restart. Check the camera indicator and network activity, then repeat for three consecutive rounds.
- [ ] Test permission denial, poor light, two faces, lost tracking at 89 seconds, repeated samples, stale audio, offline operation and an interrupted rematch. No missing-data win or loss.
- [ ] Keep evaluation separate from normal play. Ask permission before recording demo footage or retaining playtest notes. No automatic uploads.

## 6. Evidence before release

**First experiment.** Build one 20–30 second scene with two recorded branches, real SmartSpectra input and a later callback. Watch several people play without coaching. Can they explain why the comedian changed course? If they miss the connection, rewrite the callback or adjust timing before adding more content.

**Playtest target** — 15–20 consenting players. This is a proposed sample, not completed research.

1. Prepare two comparably strong sets, A and B, with similar duration, delivery and joke count. Give each player one adaptive and one fixed round. Rotate which set adapts and which goes first. Avoid telling the player which version is active.
2. Ask an observer to independently mark visible smiles and ask the player whether each loss felt fair. Include silent neutral trials, speech, a natural smile and changed lighting. Count missed smiles as well as false calls.
3. Compare how often each version earned an observer-confirmed smile, how long it took and which version players wanted to replay. Report players who survived the full round separately. Keep tracking failures visible in the totals.
4. Report actual counts and individual differences. If adaptive delivery fails to improve the experience, revise the material and repeat. Publish a mixed result honestly.

| Measure | Release question | Actual result |
|---|---|---|
| Calibration | How many players could start live play, and who needed practice? | Pending |
| Fairness | How many losses were disputed or missed by the detector? | Pending |
| Reliability | Did any tracking gap award a result? Target zero. | Pending |
| Timing | Did a network delay ever create silence, overlap or a stale line? | Pending |
| Adaptation | How many confirmed smiles in adaptive versus fixed rounds? | Pending |
| Replay | How many players chose a rematch without prompting? | Pending |

## 7. Build and submission plan

Proposed dates in Pakistan time. Keep 27 December as contingency.

| Dates | Deliverable | Proof to attach here |
|---|---|---|
| 14–16 Dec | [ ] Fresh project, consent flow, real calibration and two-path scene | Short live capture of both branches |
| 17–20 Dec | [ ] One complete 90-second show, animated performer, voice and fallback | Uninterrupted round and forced outage test |
| 21–23 Dec | [ ] Rematch, fairness checks and comparison playtests | Counts, issues and changes made |
| 24–25 Dec | [ ] Polish, accessibility, clean install and demo recording | Fresh-machine notes and final video |
| 26 Dec | [ ] Publish after Muaz approves the submission | Public repository, video and DEV links |

### Submission checklist

- [ ] Use the [official template and rules](https://dev.to/challenges/presage-2026-12-09). One individual entry, 18+, new work. Write in English for prize eligibility, tag `#presagechallenge` and name **Best Game or Interactive Experience**.
- [ ] Include a public repository, setup instructions, credits and demo video. Confirm links work signed out. Show where the code reads SmartSpectra and how those readings change the next line.
- [ ] Open the 90–120 second demo with the strongest callback. Show consent, a real camera run, two outcomes from the same setup, tracking recovery and a rematch. Label edits or simulations. Show at least one uninterrupted live sequence.
- [ ] Explain the closest precedent, one failure discovered in tests, the fix, actual comparison results and remaining limitations. Include the required Consent and Data Handling section.
- [ ] Review the public files, video and any optional agent transcript for keys, personal information and unapproved footage. Verify the [launch requirements](https://dev.to/devteam/join-the-presage-smartspectra-sdk-challenge-round-two-3000-in-prizes-across-10-winners-196j) before publishing.

**Next session** — begin with the two-path Excel scene. Update this file with the SDK version, evidence and remaining blockers as work progresses. Mark items complete only after verification.
