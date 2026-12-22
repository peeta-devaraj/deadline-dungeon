# Architecture

[← Documentation](README.md)

Deadline Dungeon is plain JavaScript modules, HTML and CSS. It has no framework, build step or runtime packages. The browser owns the game. The server delivers files and picks one strike per launch.

## A launch, from click to score

```mermaid
sequenceDiagram
  participant P as Player
  participant B as Browser
  participant S as Node server
  participant K as Strike selector

  P->>B: Launch
  B->>S: POST /deep-strike with seed, chamber and contract
  S->>S: Check host, origin, size and fields
  S->>S: Rebuild the promise from the seed
  S->>K: Choose a strike for this promise
  K-->>S: Risk, target and exact quote
  S->>S: Check any model selection again
  S-->>B: One strike with its source label
  B->>B: Validate the strike, apply damage and score
  B-->>P: Attack, result and points
```

If the request fails or takes too long, the browser computes the same scripted strike itself, so a run can always be finished. During a replay the browser reuses the recorded strike and sends no request.

## Modules

| Module | Responsibility |
| --- | --- |
| [`public/game.mjs`](../public/game.mjs) | Actions, per-block tests, damage and room scores |
| [`public/sprint.mjs`](../public/sprint.mjs) | Seeds, turn reserves and the Final Sprint campaign |
| [`public/deep.mjs`](../public/deep.mjs) | Contracts, footprints, medals and Rival Replay comparisons |
| [`public/adventure.mjs`](../public/adventure.mjs) | Deep Run screens and controls |
| [`public/play.mjs`](../public/play.mjs) · [`public/app.mjs`](../public/app.mjs) | Final Sprint and Practice screens |
| [`public/scenes.mjs`](../public/scenes.mjs) · [`public/art.mjs`](../public/art.mjs) | Map, chambers, bosses and titles drawn on Canvas |
| [`public/effects.mjs`](../public/effects.mjs) | Attacks, shields and sound synthesized with Web Audio |
| [`server.mjs`](../server.mjs) | File list, security headers and the three strike routes |
| [`picker.mjs`](../picker.mjs) | Optional model adapter, validation, budgets and fallback |
| [`wire.mjs`](../wire.mjs) | Size-limited reading and strict JSON records |
| [`config.mjs`](../config.mjs) | Listener, public origin and provider settings |

## Strike routes

| Route | Mode | Request fields |
| --- | --- | --- |
| `POST /deep-strike` | Deep Run | `seed`, `id`, `type` |
| `POST /sprint-strike` | Final Sprint | `seed`, `id` |
| `POST /strike` | Practice | `id`, `promise` |

Every route returns `scenario`, `target`, `phrase` and `source`. In both campaigns the server rebuilds the promise from the seed, so a browser can't submit its own wording.

## The model adapter

The adapter is off by default, including on the public site. It runs only when an operator starts the server with `--model` and sets a provider. Environment variables alone never turn it on.

1. **Constrain.** The request carries a strict JSON schema that lists the chamber's two risks, its core feature and the exact clauses of the promise.
2. **Validate.** The reply must match those lists, with no extra fields. In Deep Run the quote must also belong to the chosen risk.
3. **Fall back.** A timeout, error or invalid reply produces the scripted strike.
4. **Label.** The screen shows **Model selection** or **Scripted fallback**.

The model never sees or sets damage, points or medals.

| Limit | Value |
| --- | --- |
| Time allowed for a reply | 3.5 seconds |
| Requests at once | 2 |
| Requests started per minute | 3 |
| Requests per server process | 12 |
| Pause after a failure | 15 seconds |

The adapter supports Ollama and OpenAI-compatible endpoints. The [AI evidence page](ai-evidence.md) explains what has been tested live.

## Design decisions

- **The rules are shared.** The browser and the server import the same modules, so both derive the same promise and the same scripted strike.
- **Scripted strikes follow the clue most of the time.** Across every seed, the first claim is struck about 74% of the time. It is worth reading, but not safe to rely on.
- **Replays keep facts, not recomputations.** Rival Replay compares recorded boards and strikes. It shows no comparison unless the contract, promise and strike all match.
- **There is no server-side player data.** Runs live in the browser tab. The best score is kept in that browser's local storage.
