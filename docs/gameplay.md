# Gameplay

[← Documentation](README.md)

<p align="center"><img src="media/deep-run.webp" width="860" alt="The Deep Run start screen, with a map of five floating chambers and eleven turns on the meter."></p>

Deep Run is the full game: five chambers, five contracts and 11 turns shared between them.

- [A chamber, step by step](#a-chamber-step-by-step)
- [Risks and footprints](#risks-and-footprints)
- [Scoring and medals](#scoring-and-medals)
- [Replays and seeds](#replays-and-seeds)
- [Controls and accessibility](#controls-and-accessibility)
- [Other modes](#other-modes)

## A chamber, step by step

1. **Read the promise.** It makes two claims. Each claim points to one of the two risks shown on the map.
2. **Sign a contract.** Signing costs no turns.
   - **Reliable:** the core feature must survive.
   - **Ambitious:** the core and at least one extra must survive. Success pays +2.
3. **Spend one to three turns.** Select a block first to choose what to protect. The core starts selected.
4. **Launch.** One of the two risks strikes. Blocks tested against it hold. Untested blocks in its path fall.

| Action | Turns | Details |
| --- | :---: | --- |
| **Build** | 1 | Adds an untested extra: Themes, Badges or Chat. |
| **Test** | 1 | Protects only the selected block, against only the named risk. Covering both risks takes two turns. |
| **Cut** | 1 | Removes the selected extra, or the newest extra when the core is selected. |
| **Launch** | 0 | Available after at least one action. |

The deadline meter reserves one turn for each later chamber, so you can never strand yourself. A failed contract doesn't end the run.

## Risks and footprints

A strike always hits the core. Its footprint decides whether it also hits extras. Build order matters: “oldest” and “newest” refer to the order in which the extras were built.

| Chamber | Boss | Risk | Footprint |
| --- | --- | --- | --- |
| **Export** · Ember Keep | The Cinder Wyrm | Network Lost | Core only |
| | | Huge Attachment | Core + newest extra |
| **Search** · Crystal Archive | The Indexer | Query timed out | Core + oldest extra |
| | | Index missing | Core only |
| **Sync** · Storm Spire | The Rift Twins | Conflicting edits | Core + oldest extra |
| | | Network Lost | Core + newest extra |
| **API integration** · Firewall Foundry | The Gatekeeper | Rate limit | Core + newest extra |
| | | Schema change | Core + all extras |
| **Deployment** · The Release Throne | The Release King | Cold start | Core only |
| | | Data migration | Core + all extras |

The first claim in the promise is a clue, not a guarantee. Either risk can strike.

## Scoring and medals

| Result | Points |
| --- | ---: |
| Core survives | +5 |
| Each standing extra | +1 |
| Each fallen extra | −2 |
| Ambitious contract kept | +2 |
| Contract failed | 0 for the chamber |

An Ambitious chamber with no standing extra scores zero, even when its core survives.

| Campaign | Bronze | Silver | Gold |
| --- | --- | --- | --- |
| Deep Run | All five contracts kept | All five and at least 27 points | All five and at least 30 points |
| Final Sprint | All three features saved | All three and at least 15 points | All three and at least 17 points |

## Replays and seeds

**Replay same run** keeps the seed, contracts and strikes. In Deep Run, Rival Replay compares each chamber with your previous attempt. Select a turn to see both boards as they stood at that moment. The final screen compares the two totals.

**New run** moves to the next seed. Add a four-digit seed to the address to choose one, such as [`/deep?seed=1042`](https://deadline-dungeon.onrender.com/deep?seed=1042) or [`/deep?seed=1043`](https://deadline-dungeon.onrender.com/deep?seed=1043). With scripted strikes, the same seed and contract choices always bring the same challenge.

Your best finished Deep Run score is saved in this browser. Reloading the page resets the current attempt.

## Controls and accessibility

- Play with a mouse, touch, or **Tab** and **Enter**.
- In Deep Run, **?** opens the field guide. The speaker button turns on sound, which starts muted.
- When your system asks for reduced motion, the campaigns cut back their animation.

## Other modes

**Final Sprint** (`/`) is a shorter campaign: Export, Search and Sync in seven shared turns, with no contract choice.

**Practice** (`/practice`) is a sandbox: pick one feature, edit its promise and take exactly three actions. With scripted strikes, editing the promise can change the quote but not the risk.
