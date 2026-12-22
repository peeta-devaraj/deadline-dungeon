# Verification

[← Documentation](README.md)

## Node tests

```sh
npm test
```

There are 70 tests. They use Node's built-in test runner and local listeners, and need no internet access, packages or credentials.

| File | What it covers |
| --- | --- |
| [`game.test.mjs`](../tests/game.test.mjs) | Actions, legal turns, eligible choices and opposite outcomes from the same strike |
| [`coverage.test.mjs`](../tests/coverage.test.mjs) | Named tests, per-block protection and score arithmetic for every legal three-turn route |
| [`sprint.test.mjs`](../tests/sprint.test.mjs) | Turn reserves, medals, replays and repeatable contracts for every seed |
| [`deep.test.mjs`](../tests/deep.test.mjs) | Reliable and Ambitious contracts, footprints, medals and strict strike checks |
| [`rival.test.mjs`](../tests/rival.test.mjs) | Rival Replay boards, the 0 → 8 rescue and rules for refusing a comparison |
| [`fixtures.test.mjs`](../tests/fixtures.test.mjs) | The two recorded AI selections and mock replies |
| [`picker.test.mjs`](../tests/picker.test.mjs) | Model adapter validation, budgets, timeouts and fallback, using mock replies |
| [`server.test.mjs`](../tests/server.test.mjs) | Listener settings, public origin and provider address rules |
| [`security.test.mjs`](../tests/security.test.mjs) | File allowlist, request limits, forged fields and secrets kept out of output |

## Browser checks

These five checks are separate from `npm test`. They need Google Chrome and Playwright, which the game itself doesn't use. Version 1.62.1 of Playwright was used for this release.

```sh
node tests/deep-browser.cjs
node tests/rival-browser.cjs
node tests/sprint-browser.cjs
node tests/browser.cjs
node tests/security-browser.cjs
```

| Check | What it covers |
| --- | --- |
| `deep-browser.cjs` | Full Deep Runs, contracts, scoring, replay and layout |
| `rival-browser.cjs` | Side-by-side attempts, the turn inspector and final comparison |
| `sprint-browser.cjs` | Final Sprint runs, medals and replay |
| `browser.cjs` | Practice at desktop and phone widths |
| `security-browser.cjs` | All three pages under the content policy, with player text shown as plain text |

Each check starts its own local scripted server and closes it afterward. Screenshots go to `.check/`, which Git ignores.

## What this doesn't prove

- No test contacts a model provider. Deep Run is unverified with live inference.
- The browser checks run in Chrome. Phone-sized checks emulate touch and aren't runs on physical devices.
- Local tests can't confirm how a hosting platform is configured. Run the [post-release checks](deployment.md#verify-after-a-release) after deploying.
