# Deployment

[← Documentation](README.md)

Deadline Dungeon runs as **one Node process behind an HTTPS proxy**. It needs no database, volume or build command. The public instance is at <https://deadline-dungeon.onrender.com/deep>.

## Configure the service

1. Use the repository root as the working directory and select Node.js 24.12 or later.
2. Run `npm test` before a release.
3. Start one web process with `node server.mjs`. The [`Procfile`](../Procfile) declares this command, and `npm start` is equivalent.
4. Use a single replica with autoscaling off.
5. Set these environment variables:

| Variable | Example | Meaning |
| --- | --- | --- |
| `PORT` | `8080` | The platform's assigned port, if it supplies one. |
| `BIND_HOST` | `0.0.0.0` | Use this for a platform with private container ingress. Use `127.0.0.1` when the proxy runs on the same host. |
| `PUBLIC_ORIGIN` | `https://game.example.org` | Exact scheme and hostname, plus any nonstandard port. Leave out paths, queries and fragments. |

Leave model settings and credentials unset, and don't pass `--model`. The server then uses scripted strikes.

For an HTTPS proxy on the same host, run this in a POSIX shell:

```sh
PORT=8080 BIND_HOST=127.0.0.1 PUBLIC_ORIGIN=https://game.example.org node server.mjs
```

## Route requests

- Serve `/deep`, `/`, `/practice` and their APIs from the root of one HTTPS origin. Forward every path unchanged.
- Preserve the public **Host** header, including any nonstandard port, and the browser's **Origin** header. A mismatch returns 403. Forwarded-host headers are ignored.
- Pass JSON bodies and their content type through unchanged.
- Never expose the repository folder as a static directory.
- Turn off proxy logging of request bodies, authorization headers and sensitive queries. Proxies have their own buffering, limits and logs.
- Serve the game directly in a browser tab. Its content policy blocks framing.

**Health check:** use `GET /deep` with the public Host header and expect 200. `HEAD` requests fail. If the platform can only probe an internal hostname, use a TCP port check.

See [Security](security.md) for request limits and trust boundaries.

## Verify after a release

Replace the example origin. Each page should print 200.

```sh
origin=https://game.example.org
for path in /deep / /practice; do
  curl -fsS -o /dev/null -w "%{http_code} $path\n" "$origin$path"
done
curl -fsS "$origin/deep-strike" \
  -H "Origin: $origin" -H 'Content-Type: application/json' \
  --data '{"seed":1042,"id":0,"type":"Reliable"}'
```

The last command should return:

```json
{"scenario":"disconnect","target":"Export","phrase":"Save a PDF without Wi-Fi","source":"Scripted fallback"}
```

Then play one chamber:

1. Open `/deep?seed=1042` and start Deep Run.
2. Sign **Reliable**, test **Network Lost** and launch Export.
3. Expect a kept contract, 5 points, 10 turns left and the **Scripted fallback** label.
4. Open Final Sprint and Practice from their links.

The browser can finish a run even when the strike route fails, so a playable game alone doesn't prove the API works. Check the `curl` result too.

## Roll back

Keep the previous release available. To revert, restore it as the single web process with the same origin and port, then repeat the checks above.
