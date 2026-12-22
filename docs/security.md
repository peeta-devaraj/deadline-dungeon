# Security

[← Documentation](README.md)

The server delivers a fixed list of game files and answers three small JSON requests. It has no accounts, database, uploads or server-side player history.

## Protections

| Area | Behavior |
| --- | --- |
| Files | Only 17 listed public files can be served. Every other path returns an empty 404. |
| Requests | The host must match the configured public address. Strike requests must also carry the matching browser origin and a JSON content type. |
| Request size | Bodies stop at 1,024 bytes and headers at 8 KiB. |
| Time limits | Headers have 5 seconds and whole requests 10 seconds. Idle sockets close after 12 seconds. |
| Input | Unknown, missing or duplicate fields are refused. Campaign promises are rebuilt on the server. |
| Browser policy | Scripts, styles, images and connections are limited to the game's own origin. Framing is blocked. |
| Player text | Practice promises are displayed as text, never as HTML. |
| Errors | Responses are empty. Startup and provider messages leave out the supplied settings. |

## What it doesn't do

- **Host and origin checks aren't authentication.** They help browsers respect the site boundary, but a direct client can send both headers.
- **There is no per-user rate limit.** Put traffic limits at the hosting edge, and keep the Node listener private behind its proxy.
- **Scores aren't verified by the server.** Runs and personal bests belong to the player's browser. Don't use them for a trusted leaderboard.

## Optional model mode

Model mode needs an explicit `--model` flag. Without it, provider settings are ignored.

- Promises are sent to the configured provider, including text typed in Practice.
- The API key is sent only as a request header, and only over HTTPS.
- Player text is passed as untrusted data. Replies are limited to eligible choices and can't set scores.
- One server process starts at most 12 requests, with limits of three per minute and two at a time. A failure pauses new requests for 15 seconds.
- **Those limits reset on restart.** They aren't an account spending cap. Set one with the provider.

## Reporting a problem

Open a [GitHub issue](https://github.com/peeta-devaraj/deadline-dungeon/issues). Issues are public, so don't include credentials or personal information.
