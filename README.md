# CardioGuard

[Explore the 3D wearable](https://cardioguard-aussa7.onrender.com) · [Try the signal lab](https://cardioguard-aussa7.onrender.com/#lab)

An interactive cardiac monitoring research concept by **AUSSA7**. The English and Azerbaijani interfaces run entirely in the browser.

![Front view of the 3D chest strap](public/view-0.webp)

## Explore the device

Scroll through the full-screen introduction to turn the strap over, separate the proposed sensor layers and follow a field of particles into a beating heart. Move the pointer through the particles or tap to send out a ripple. The abstract heart and illustrated circuit board are design studies. Neither depicts measured signals or a finished device.

The sound control plays a synthesized heartbeat. Audio is off at first. Use the pause control to stop automatic 3D motion or enable reduced motion in your device settings for still chapters.

Drag the wearable to rotate it. Select **Explore device** to see the sensor, electrodes and adjustable band up close. In the expanded view, pinch to zoom or use the zoom controls. With the canvas focused, use arrow keys to rotate, + and − to zoom, Home to reset and Escape to close.

The model uses Three.js, a custom woven surface and procedural geometry. On devices without WebGL 2, the viewer switches to four static views rendered from the same model. No external asset server is needed.

## Signal lab

* Compare three scripted ECG scenarios at rest, during movement and after a change in the waveform.
* Pause playback, adjust speed or export the six-second window as a CSV.
* Review the research plan and download a local usability note. Sharing the file is up to you.

## Research boundaries

The wearable is a design concept. There is no connected device, trained model, clinical validation or emergency notification service. The waveform uses illustrative curves in arbitrary units. Never use this demo to make health decisions or evaluate detection accuracy. If you suspect a heart attack, contact local emergency services immediately.

There is no analytics or data collection backend. Responses stay in the current tab until reload unless downloaded. The hosting provider may process ordinary HTTP requests.

## Build and run

With Node 22 or 24 installed, run

```sh
npm ci --ignore-scripts
node build.cjs
python3 -m http.server 3000 --directory public
```

Visit http://localhost:3000. The build bundles the viewer and copies Manrope variable font files and third-party license notices. Rebuild after changing files in src.

## Verification

- Run `node tests/signal.cjs` for waveform and CSV checks.
- Run `bash check.sh` on Linux x86-64 for a clean build and browser checks at five viewport sizes in both languages. Set `REQUIRE_3D=1` to require a working WebGL 2 context.
- Run `node tests/posters.cjs` on Linux x86-64 with Chromium WebGL support to regenerate fallback images after geometry changes.
- Render runs the checks, generates a social preview and publishes the public directory from the main branch.
