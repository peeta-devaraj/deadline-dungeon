# Serve Deadline Dungeon on one Node instance

The public judge entry is **`/deep`**. Keep **`/`** for Final Sprint and **`/practice`** for Practice. Serve all three routes and their APIs from the root of one HTTPS origin. The application expects a Node web service with a TLS-terminating reverse proxy.

## Configure the service

1. Use the repository root as the working directory. Select Node.js 24.12 or later. Run `npm test` before release. There are no runtime dependencies, generated assets or build command.
2. Run **one** web process with `node server.mjs`. The included [Procfile](Procfile) declares this command. `npm start` is equivalent. Use one replica with autoscaling off.
3. Configure the following environment variables. Replace the example origin with the exact HTTPS origin assigned to the service.

| Variable | Example | Meaning |
| --- | --- | --- |
| `PORT` | `8080` | Use the platform's assigned port if it supplies one. |
| `BIND_HOST` | `0.0.0.0` | Use for a platform with private container ingress. Use `127.0.0.1` for a reverse proxy on the same host. |
| `PUBLIC_ORIGIN` | `https://game.example.org` | Scheme and hostname, plus any nonstandard public port. Omit paths, queries and fragments. |

Leave model settings and credentials unset. The web process uses scripted selection. Do not pass `--model`. No persistent volume or database is needed.

For example, on a host where the HTTPS proxy runs alongside Node, the foreground command in a POSIX shell is

```sh
PORT=8080 BIND_HOST=127.0.0.1 PUBLIC_ORIGIN=https://game.example.org node server.mjs
```

## Route requests

Forward all paths unchanged to the private HTTP listener. Preserve the original public **Host** header, including any nonstandard port, and the browser's **Origin** header on POST. Pass through JSON request bodies and their content type. The server ignores forwarded-host overrides. A host or origin mismatch returns 403. Configure one canonical hostname and serve the game directly in a browser tab. The content security policy blocks framing.

Use **GET /deep** with the public Host header for a health check and expect HTTP 200. If the platform only probes an internal hostname, use a TCP port check instead. The application supports GET for pages and POST for strikes. A HEAD probe will fail.

## Security boundaries

- Host and Origin checks help browsers enforce the expected site boundary. They do not authenticate callers. A direct client can supply both headers. The Node listener has no per-user rate limit. Keep it private behind the proxy and apply traffic limits at the edge.
- Forward only the intended routes. Never expose the checkout as a static directory. The application serves an explicit asset list and returns empty errors. Keep private briefs, archives, local test output and environment files out of release artifacts.
- Strike requests accept uncompressed UTF-8 JSON up to 1,024 bytes. Node limits headers to 8 KiB and allows 5 seconds for headers and 10 seconds for the whole request, checked once per second. The idle socket timeout is 12 seconds and the keep-alive setting is 5 seconds. Proxies have independent buffering, limits and logs. Disable body, authorization and sensitive query logging there.
- Scripted mode ignores provider settings. Only an explicit `--model` flag opts in. In that mode, player-entered Practice text goes to the configured provider as data and in the allowed quotation list. Never enter sensitive text. The provider can influence which eligible strike wins. Its output cannot set scores or supply arbitrary response fields.
- One picker allows two concurrent requests, three starts per rolling minute and twelve starts over its lifetime. Failed starts consume budget and trigger a 15-second cooldown. **Process-local budgets and caches reset on restart.** Other instances have independent limits. These controls cannot enforce an account-wide spending limit or prevent a caller from consuming the shared allowance.
- The game runs locally in the browser. Personal bests and replay history are player-controlled. The application offers no trusted leaderboard or server-side score verification.

## Verify after an authorized release

Replace the example origin below. Each GET should print 200. The final POST should return JSON with source `Scripted fallback`, target `Export`, scenario `disconnect` and phrase `Save a PDF without Wi-Fi`.

```sh
origin=https://game.example.org
for path in /deep / /practice; do
  curl -fsS -o /dev/null -w "%{http_code} $path\n" "$origin$path"
done
curl -fsS "$origin/deep-strike" \
  -H "Origin: $origin" -H 'Content-Type: application/json' \
  --data '{"seed":1042,"id":0,"type":"Reliable"}'
```

Open `/deep?seed=1042`, start Deep Run, sign Reliable, test Network Lost and launch Export. Check for a kept contract, 5 points, 10 turns left and the scripted source label. Check the other two mode links. A browser can fall back locally when an API route fails, so also check the POST status above.

Share `https://game.example.org/deep` with the actual hostname substituted. Keep the previous release available for rollback. To revert, restore that version as the single web process with the same origin and port, then repeat the checks.
