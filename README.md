<p align="center">
  <a href="https://deadline-dungeon.onrender.com/deep"><img src="docs/media/hero.webp" width="100%" alt="Deadline Dungeon. Pixel-art title above the five bosses: the Cinder Wyrm, the Indexer, the Rift Twins, the Gatekeeper and the Release King."></a>
</p>

<h1 align="center">Deadline Dungeon</h1>

<p align="center"><strong>Five promises. Eleven turns. One release.</strong></p>

<p align="center">
  <a href="https://deadline-dungeon.onrender.com/deep"><img src="docs/media/play.svg" width="336" height="68" alt="Play now in your browser"></a>
</p>

<p align="center">
  <img src="docs/media/badge-node.svg" alt="Node.js 24.12 or later">
  <img src="docs/media/badge-dependencies.svg" alt="Zero runtime dependencies">
  <a href="docs/verification.md"><img src="docs/media/badge-tests.svg" alt="70 Node tests"></a>
  <a href="#the-dungeon-master-and-ai"><img src="docs/media/badge-strikes.svg" alt="Public strikes are scripted"></a>
</p>

<p align="center">
  <a href="#how-a-chamber-works">How it plays</a> ·
  <a href="#rival-replay">Rival Replay</a> ·
  <a href="#run-it-locally">Run it</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#the-dungeon-master-and-ai">AI</a> ·
  <a href="docs/README.md">Documentation</a>
</p>

Every software promise is a dare. In this turn-based strategy game, you sign the contract, and then a boss goes looking for the part you didn't test.

You have **eleven turns for five chambers**. Spend them building extras, testing against named risks or cutting scope. Then launch and find out what is still standing. Nothing to install: the game runs in the browser with mouse, touch or keyboard.

## Five chambers, five bosses

<table>
  <tr>
    <td width="33%"><img src="docs/media/boss-1-cinder-wyrm.webp" alt="The Cinder Wyrm breathes a bolt of fire at the Export block, which holds behind a green shield."></td>
    <td width="33%"><img src="docs/media/boss-2-indexer.webp" alt="The Indexer, a floating eye above an open book, strikes the Search block."></td>
    <td width="33%"><img src="docs/media/boss-3-rift-twins.webp" alt="The Rift Twins strike the Themes and Sync blocks. Both are shielded."></td>
  </tr>
  <tr>
    <td align="center"><strong>The Cinder Wyrm</strong><br>Ember Keep · Export</td>
    <td align="center"><strong>The Indexer</strong><br>Crystal Archive · Search</td>
    <td align="center"><strong>The Rift Twins</strong><br>Storm Spire · Sync</td>
  </tr>
  <tr>
    <td><img src="docs/media/boss-4-gatekeeper.webp" alt="The Gatekeeper, an armored machine, strikes the Themes and API blocks."></td>
    <td><img src="docs/media/boss-5-release-king.webp" alt="The Release King drops two swords onto the Themes and Deploy blocks."></td>
    <td><img src="docs/media/strike.gif" alt="Animation: the Rift Twins strike. The untested Themes block shatters while the tested Sync block holds."></td>
  </tr>
  <tr>
    <td align="center"><strong>The Gatekeeper</strong><br>Firewall Foundry · API integration</td>
    <td align="center"><strong>The Release King</strong><br>The Release Throne · Deployment</td>
    <td align="center"><strong>An untested extra</strong><br>Themes falls. Sync was tested, so it holds.</td>
  </tr>
</table>

<sub>All gameplay images are captures of the running game. The art is drawn in code on Canvas.</sub>

## How a chamber works

<table>
  <tr>
    <td width="50%"><img src="docs/media/contract.webp" alt="The contract screen for Sync. It shows the promise, two possible risks with their footprints, and the Reliable and Ambitious contracts."></td>
    <td width="50%"><img src="docs/media/board.webp" alt="The Sync chamber before launch. Themes is untested, Sync is tested against both risks, and six turns are left."></td>
  </tr>
  <tr>
    <td><strong>1. Read the promise, then sign.</strong><br><em>Reliable</em> needs the core feature to survive. <em>Ambitious</em> also needs a standing extra, and pays +2.</td>
    <td><strong>2. Spend one to three turns, then launch.</strong><br>Either risk can strike. The first claim in the promise is a clue, not a guarantee.</td>
  </tr>
</table>

| Action | Turns | What it does |
| --- | :---: | --- |
| **Build** | 1 | Adds an untested extra worth points if it survives. |
| **Test** | 1 | Protects the selected block against one named risk. |
| **Cut** | 1 | Removes an extra before it can be hit. |
| **Launch** | 0 | Resolves one strike. Launch early to save turns for later chambers. |

A kept contract scores **5** for the core, **+1** for each standing extra, **−2** for each fallen extra and **+2** for Ambitious. A failed contract scores zero. Keep all five contracts for **Bronze**, with 27 points for **Silver** or 30 for **Gold**.

The [gameplay guide](docs/gameplay.md) covers strike footprints, turn reserves, controls and the two shorter modes.

## Rival Replay

Finish a run, then challenge your own record. **Replay same run** keeps the same contracts and the same strikes, so the only thing that can change is you. After each chamber, your previous attempt and your new one appear side by side, turn by turn.

<p align="center"><img src="docs/media/rival-replay.webp" width="860" alt="Rival Replay in the Sync chamber. The previous attempt lost Themes and scored 0. The current replay tested Themes and scored 8, a gain of 8 points."></p>

In this capture of seed 1042, both attempts spent three turns on Sync. The first tested the core twice and lost its only extra. The replay moved one test to Themes: **0 points became 8**, and the contract was rescued.

<p align="center"><img src="docs/media/results.webp" width="860" alt="Final results. The replay earned Gold with 34 points and five of five contracts, up from 26 points and four of five."></p>

## Run it locally

You need [Node.js](https://nodejs.org/) 24.12 or later. There are no packages to install, no build step, no database and no credentials.

```sh
git clone https://github.com/peeta-devaraj/deadline-dungeon.git
cd deadline-dungeon
npm start
```

Then open <http://127.0.0.1:52173/deep>.

| Mode | Route | Goal |
| --- | --- | --- |
| **Deep Run** (start here) | [`/deep`](https://deadline-dungeon.onrender.com/deep) | Keep five contracts in 11 shared turns. |
| **Final Sprint** | [`/`](https://deadline-dungeon.onrender.com/) | Save three features in seven shared turns. |
| **Practice** | [`/practice`](https://deadline-dungeon.onrender.com/practice) | Edit one promise and take exactly three actions. |

**Controls:** use a mouse, touch, or **Tab** and **Enter**. In Deep Run, **?** opens the field guide and the speaker button turns on sound. The game respects your reduced-motion setting.

**Repeatable runs:** add a seed, such as [`/deep?seed=1042`](https://deadline-dungeon.onrender.com/deep?seed=1042), to share the same scripted challenge.

## Architecture

The browser runs the rules, the art and the score. A small Node server delivers the game and answers one question per launch: *which risk strikes?*

```mermaid
%%{init: {"theme": "base", "themeVariables": {"lineColor": "#9d86cf", "edgeLabelBackground": "#2b1f45", "primaryTextColor": "#fff3d5"}, "flowchart": {"wrappingWidth": 340, "rankSpacing": 38}}}%%
flowchart TB
  UI["<b>Browser</b><br/>The player launches"]
  G["<b>Node server</b><br/>Checks the request, rebuilds the promise"]
  M["<b>Model adapter</b> (off by default)<br/>Asks a provider for a risk and a quote"]
  V["<b>Validator</b><br/>Checks the risk, target and exact quote"]
  S["<b>Scripted selector</b><br/>Used by the public site"]
  R["<b>Browser</b><br/>Rules set damage and score, Canvas shows it"]

  UI --> G
  G --> S
  G -.-> M
  M -.-> V
  V -.->|"invalid or late"| S
  V -.->|"model strike"| R
  S -->|"scripted strike"| R

  classDef live fill:#2b1f45,stroke:#ffcc70,stroke-width:2px,color:#fff3d5
  classDef optional fill:#1d2b3a,stroke:#7feaff,stroke-width:2px,color:#e6f7ff,stroke-dasharray:5 4
  class UI,G,S,R live
  class M,V optional
  linkStyle default color:#fff3d5
```

Boxes with solid gold borders are what the public site uses. Dashed blue ones run only when an operator starts the server with `--model` and configures a provider.

| Part | Files |
| --- | --- |
| Rules shared by the browser and the server | [`game.mjs`](public/game.mjs) · [`sprint.mjs`](public/sprint.mjs) · [`deep.mjs`](public/deep.mjs) |
| Deep Run screens, scenes and effects | [`adventure.mjs`](public/adventure.mjs) · [`scenes.mjs`](public/scenes.mjs) · [`effects.mjs`](public/effects.mjs) |
| Server, request parsing and settings | [`server.mjs`](server.mjs) · [`wire.mjs`](wire.mjs) · [`config.mjs`](config.mjs) |
| Strike selection and validation | [`picker.mjs`](picker.mjs) |

The [architecture guide](docs/architecture.md) follows a single launch from click to score.

## The Dungeon Master and AI

**The public game is scripted.** The seed decides which risk strikes, and the game labels every strike **Scripted fallback**. The public server makes no model requests.

**The code also includes an optional model adapter.** It asks a language model to read the promise and choose the risk that best challenges it. The model's authority is deliberately narrow:

- It picks from the two eligible risks and must quote the promise word for word.
- It never sets damage, points or grades. The game's own rules do that.
- A late, invalid or failed reply is replaced by the scripted strike.

**It has been tried live exactly twice.** An early experiment sent two requests to a model hosted by Groq. Both used the same board and the same two claims in opposite order:

| First claim in the promise | Strike chosen | Quote returned |
| --- | --- | --- |
| Export a PDF offline | Network Lost | “Export a PDF offline” |
| Export a huge attachment | Huge Attachment | “Export a huge attachment” |

Those two replies differed. Two requests can't show that a model is reliable, and they were made under earlier game rules. **Deep Run remains unverified with a live model.** The [AI evidence page](docs/ai-evidence.md) has the settings, the numbers and the original record.

## Verification

```sh
npm test
```

The 70 Node tests cover scoring, turn budgets, contracts, replays, request validation and the recorded AI selections. They need no internet access or credentials. Five separate Chrome checks cover play at desktop and phone sizes, and the browser security policy. See the [verification guide](docs/verification.md).

## Documentation

| Guide | What you'll find |
| --- | --- |
| [Gameplay](docs/gameplay.md) | Rules, footprints, scoring, controls and modes |
| [Architecture](docs/architecture.md) | Request flow, module map and design decisions |
| [AI evidence](docs/ai-evidence.md) | What was tested live, what was not, and the raw record |
| [Verification](docs/verification.md) | Test commands, coverage and known limits |
| [Security](docs/security.md) | Trust boundaries, limits and what the server doesn't do |
| [Deployment](docs/deployment.md) | Hosting on a single Node instance, with post-release checks |

---

<p align="center">
  Created by <a href="https://github.com/peeta-devaraj">Peeta Devaraj</a> for Larpathon, December 2026.<br>
  <sub>This repository doesn't currently include an open-source license.</sub>
</p>
