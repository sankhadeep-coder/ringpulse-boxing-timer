# RINGPULSE — Boxing Timer & Acoustic Punch Counter

A responsive **Red, Blue & White** boxing round timer (with a persistent **Dark / Light** theme toggle) that listens to your heavy-bag or mitt impacts via microphone, counts punches per round, and generates a post-session scorecard with coaching insights.

## Live App & Android Download

- **Live Web App (HTTPS / Installable PWA):** https://sankhadeep-coder.github.io/ringpulse-boxing-timer/
- **Android APK Download:** Check the [Releases](https://github.com/sankhadeep-coder/ringpulse-boxing-timer/releases) section to download `RINGPULSE-v1.0.0.apk`.

## Features

- **Boxing Round Timer:** Presets (`10×3:00 Pro`, `10×2:00 Bag`, `3×3:00 Amt`, `6×1:30 HIIT`, `3×0:15 Test`), custom round/rest/prep durations, synthesized Web Audio ringside bell & 10-second warning clapper.
- **Acoustic Punch Counter:** Real-time Web Audio API transient + 60–750 Hz impact detection with adaptive room noise floor, 24-segment VU meter, sensitivity & echo cooldown sliders, bell-sound muting, and manual tap / Spacebar fallback.
- **End-of-Round & Post-Session Analytics:** Round recap during rest, total punches, average pace (PPM), consistency score, round-by-round bar chart & table, JSON export, and tailored coaching drills.
- **Light & Dark Boxing Themes:** Crisp Red Corner / Blue Corner / White Ring default with a persistent Dark Mode toggle, plus Screen Wake Lock during active rounds.

## Local Development

```bash
npm install
npm run dev
```

To sync the web build into the Capacitor Android project:

```bash
npm run mobile:sync
```
