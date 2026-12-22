# Deadline Dungeon

**Five promises. Eleven turns. One release.** Build extra features, test the risks you expect, or cut scope before the Dungeon Master strikes. Every room shows two possible failures. Your promise offers a clue, and either risk can strike.

## Play

Use Node.js 24.12 or later. From the repository root, run

```sh
npm start
```

Open **[Deep Run](http://127.0.0.1:52173/deep)** for the full game. The default server runs locally with scripted selections. It needs no credentials, runtime packages, database or build step.

| Mode | Local route | Objective |
| --- | --- | --- |
| **Deep Run** · recommended for judging | [`/deep`](http://127.0.0.1:52173/deep) | Keep five contracts in 11 shared turns. |
| Final Sprint · quick play | [`/`](http://127.0.0.1:52173/) | Save Export, Search and Sync in seven shared turns. |
| Practice | [`/practice`](http://127.0.0.1:52173/practice) | Choose one feature, edit its promise and take exactly three actions. |

### Your first chamber

In Deep Run, select **Start Deep Run**. Read the Export promise and both risks on the map. **Reliable** requires the core feature to survive. **Ambitious** also requires at least one standing extra and pays **+2** on success. Your choice changes the promise. Signing costs no turns.

Select a block to choose what to protect. The core starts selected.

| Control | Effect |
| --- | --- |
| **Build** | Add an untested extra. |
| **Test** a named risk | Protect only the selected block against that risk. You can cover both risks in two turns. Duplicate tests are disabled. |
| **Cut** | Remove the selected extra, or the newest extra when the core is selected. |
| **Launch** | Resolve one strike for free. Compare its quoted phrase with your promise and inspect the score. |

Every action costs one turn. In either campaign, spend one to three actions per chamber. Launch early to save time. The deadline meter reserves one turn for each later room. The first claim is a clue. Either claim can be challenged. Check the footprint beside each risk before building. A strike targets the core and may also hit the oldest, newest or all extras.

Use mouse, touch or **Tab** and **Enter**. In Deep Run, **?** opens the field guide and the speaker enables synthesized sound. Both campaigns respect reduced motion.

### Scoring and replay

A kept contract earns **5** for the core, **+1** per standing extra and **−2** per fallen extra, plus any Ambitious bonus. A failed room earns zero, including an Ambitious room whose core survives alone. Continue after a loss to see the entire run. Expand each result row to review the strike and points.

| Campaign | Bronze | Silver | Gold |
| --- | --- | --- | --- |
| Deep Run | All five contracts kept | All five and ≥27 | All five and ≥30 |
| Final Sprint | All three cores saved | All three and ≥15 | All three and ≥17 |

**Replay same run** keeps the contracts and actual strikes in the current tab. Try different actions without requesting new selections. **New run** advances the seed. For a repeatable scripted challenge, open [seed 1042](http://127.0.0.1:52173/deep?seed=1042) or [seed 1043](http://127.0.0.1:52173/deep?seed=1043). A reload resets the attempt. Deep Run stores the highest finished score in local browser storage when available.

## How it works

- [Shared rules](public/game.mjs) handle actions, per-block coverage, damage and score arithmetic. [Final Sprint](public/sprint.mjs) and [Deep Run](public/deep.mjs) manage turn reservations, seeded promises, results and replay. The game resolves the outcome locally.
- [The Node server](server.mjs) serves an explicit list of game files. At launch it derives campaign promises from the seed, chamber and, for Deep Run, contract type. Practice sends the player's promise. The server checks the public host and browser origin.
- [The selector](picker.mjs) can request a scenario, core target and exact phrase using a strict schema. Validation checks eligible risks, target and verbatim clauses. Deep Run also matches the phrase to the selected risk. A model cannot assign damage, points or grades.
- [Pixel scenes](public/scenes.mjs) and [effects](public/effects.mjs) draw Deep Run's map, bosses and impacts with Canvas and synthesize sound with Web Audio. The game uses local assets.

## What the AI evidence shows

**Current default — scripted.** The launch screen labels scripted strikes **Scripted fallback**. Campaign choices are reproducible from the seed. In Practice the scripted risk is fixed for the quest at seed 1042. Editing a promise in scripted Practice can change the quotation without changing the risk. Scripted play makes no external inference requests.

**Historical DD-02 experiment — two live requests.** The [original record](DD-02-results.jsonl) contains two successful Groq `openai/gpt-oss-20b` selections. Both used seed 1042, the same Export board, Build → Test → Build, the same eligible choices, strict structured output, low reasoning effort and a 512-token completion cap. Only the clause order changed. Both targeted Export and returned HTTP 200.

| Promise | Selected risk and exact quote | Blocks standing under DD-02 rules | Latency | Input / output tokens |
| --- | --- | --- | ---: | ---: |
| Export a PDF offline. Export a huge attachment. | Network Lost · “Export a PDF offline” | Export, Themes, Badges | 553 ms | 255 / 98 |
| Export a huge attachment. Export a PDF offline. | Huge Attachment · “Export a huge attachment” | Export, Themes | 547 ms | 255 / 101 |

DD-02 used universal Test protection. Both cores survived under those earlier rules. Today's named tests can produce different outcomes. The two observations show different selections for this pair of prompts. They cannot establish general model reliability or predict the next strike.

**Deep Run inference remains unverified with a live provider.** Its schema, new quests and fallback have been tested with mocks and scripts. The optional server adapter is disabled at startup. If an operator enables a provider, promises can leave the server, including text typed in Practice. Keep sensitive data out of promises. Cache and request limits live in one process and reset on restart. Run history has no server-side persistence or cross-device sync.

## Verification

```sh
npm test
```

The Node suite exercises deterministic outcomes, turn budgets, contract obligations, grading, replay, historical fixtures, mock selection and HTTP validation. It uses loopback listeners and never needs provider credentials.

For browser checks, make Playwright available to Node and install Chrome. The tested setup used Playwright 1.62.1. These independent checks start and close local scripted servers, exercise desktop keyboard and 390px emulated touch, and write screenshots to the ignored `.check/` directory.

```sh
node tests/deep-browser.cjs
node tests/rival-browser.cjs
node tests/sprint-browser.cjs
node tests/browser.cjs
node tests/security-browser.cjs
```

For a public instance, follow the [single-instance deployment guide](DEPLOYMENT.md). Share the HTTPS URL ending in **`/deep`**.
