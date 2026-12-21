# CardioGuard

[Open CardioGuard](https://cardioguard-aussa7.onrender.com) · [Try the signal lab](https://cardioguard-aussa7.onrender.com/#lab)

An interactive wearable cardiac monitoring concept by **AUSSA7**. The prototype lets visitors compare cardiac activity at rest, during exercise and during a simulated signal change. The English and Azerbaijani interfaces run entirely in the browser.

![Chest strap concept render](public/cardioguard.png)

## What the prototype demonstrates

* Explore the proposed sensor module and chest band through the product hotspots.
* Switch among three scripted ECG scenarios. Pause playback, change playback speed and export the displayed six-second time window as a CSV.
* Read the research plan and download a local usability feedback note. Share the file manually only if you choose to.
* Use the language switch to change between English and Azerbaijani.

## Research boundaries

The device image is an AI-generated design concept. There is no connected device, prediction model, clinical validation, diagnostic service or emergency notification system. The waveform is an illustrative sum of curves, expressed in arbitrary units. Do not use it to make health decisions, train a medical model or evaluate detection accuracy. If you think you may be having a heart attack, contact local emergency services immediately.

The application includes no analytics, external scripts or backend. Answers are kept in the current tab until reload and are never submitted to a server. The hosting provider can process ordinary HTTP requests.

## Run locally

Open `public/index.html` in a browser, or run `python3 -m http.server 3000 --directory public` and visit http://localhost:3000.

## Checks and hosting

Run `node tests/signal.cjs` for the synthetic signal checks. For a browser smoke test on Linux x86-64 with Node 22, run `bash check.sh`. This installs build-only Chromium and Playwright packages and checks the interface at desktop and phone widths. No browser dependencies ship to visitors. The deployment step generates a WebP copy of the concept render and a social card in the site output. The PNG remains available for direct local use.

Render serves `public` as a static site from the main branch after checks pass. All assets use relative paths.
