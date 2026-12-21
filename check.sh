#!/usr/bin/env bash
set -eu
node --check public/app.js
node tests/signal.cjs
npm install --no-save --no-package-lock --no-fund --no-audit --ignore-scripts playwright-core@1.55.0 @sparticuz/chromium@140.0.0
node tests/browser.cjs
