#!/usr/bin/env bash
set -eu
node --check public/app.js
node tests/signal.cjs
npm ci --no-fund --no-audit --ignore-scripts
node build.cjs
node tests/browser.cjs
