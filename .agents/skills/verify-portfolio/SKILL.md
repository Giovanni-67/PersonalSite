---
name: verify-portfolio
description: "Explicit request only. Verify PersonalSite journeys with the repository's isolated Playwright checks."
---

# Verify PersonalSite

Use only on explicit invocation. Read [the journey index](features/README.md) and record the checkout, HEAD and local changes. Use synthetic data only. No live accounts, external writes or publication.

## Doctor
Confirm Chromium, locked dependencies and a free port 4180. Set CI=1 to prevent server reuse. Check trace output under test-results after the run.

## Launch
From the repository root, run `npm run test:e2e -- --grep 'Experience changes the painted scene|Experience artwork identity|all projects remain readable without pinning|clicked selection stays stable' --trace on`. Playwright waits for Vite on 127.0.0.1:4180. Use `npm run verify` for the full gate.

## Drive
Follow each mapped action and check its observable result against the named fixture. Report unavailable cases as blocked. Keep the full CI gate intact.

## Evidence
Keep the command, revision, exit status and individual results in a new run directory outside the checkout. Retain relevant screenshots or redacted test output there before another run. Record retries and skipped tests separately.

## Cleanup
Playwright owns the local server and fresh contexts. Check the port is free afterward. Stop only your own remaining process. Confirm the proof remains readable.
