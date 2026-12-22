# Documentation

[← Project README](../README.md) · [Play the game](https://deadline-dungeon.onrender.com/deep)

| If you want to… | Read |
| --- | --- |
| Learn the rules or aim for Gold | [Gameplay](gameplay.md) |
| Understand how the code fits together | [Architecture](architecture.md) |
| Know what the AI has and hasn't done | [AI evidence](ai-evidence.md) |
| Run the tests or see what they cover | [Verification](verification.md) |
| Review the trust boundaries | [Security](security.md) |
| Host your own instance | [Deployment](deployment.md) |

## Repository map

```text
deadline-dungeon/
├── README.md             Project overview
├── server.mjs            HTTP server and strike routes
├── picker.mjs            Strike selection, model adapter and validation
├── wire.mjs              Bounded request reading and strict JSON records
├── config.mjs            Listener and provider settings
├── package.json          Node version and commands
├── Procfile              Web process for hosting platforms
├── DD-02-results.jsonl   Original record of the two live model requests
├── public/               The 17 files the server delivers to browsers
├── tests/                Node tests and Chrome checks
└── docs/                 These guides
    └── media/            README artwork and game captures
```

`DD-02-results.jsonl` stays at the root because the tests read it there and check its SHA-256 hash.

## About the images

The screenshots, boss images and animation in [`media/`](media) are captures of release `c81203e` running locally with scripted strikes. They are cropped and resized, with nothing added. The banner is a composition: the game's own drawing code produced its title, map and bosses. `social-preview.png` is the same banner, sized for a link preview.
