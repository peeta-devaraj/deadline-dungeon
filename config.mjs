import {isIP} from 'node:net'

function parseUrl(value) {
  try {
    const url = new URL(value)
    if (url.username || url.password || url.search || url.hash || /[?#]/.test(value)) throw Error()
    return url
  } catch {
    throw Error('Invalid URL configuration')
  }
}

function loopback(url) {
  return ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
}

export function serverConfig(env) {
  const port = Number(env.PORT ?? 52173)
  const host = env.BIND_HOST ?? '127.0.0.1'
  if (!Number.isInteger(port) || port < 1 || port > 65535 || !isIP(host))
    throw Error('Invalid listener configuration')
  const url = parseUrl(env.PUBLIC_ORIGIN ?? 'http://127.0.0.1:' + port)
  const local = host === '127.0.0.1' || host === '::1'
  if (url.pathname !== '/' ||
      !(url.protocol === 'https:' || (local && loopback(url) && url.protocol === 'http:')) ||
      (!local && loopback(url)))
    throw Error('Set a single HTTPS public origin for deployment')
  return {port, host, origin:url.origin, authority:url.host}
}

// Only read provider settings in explicitly enabled model mode.
export function providerConfig(env) {
  const kind = env.MODEL_PROVIDER
  const model = env.MODEL_NAME
  const key = env.MODEL_API_KEY
  if (!['ollama','openai-compatible'].includes(kind) ||
      !/^[a-zA-Z0-9._:/-]{1,120}$/.test(model ?? '') || !env.MODEL_URL)
    throw Error('Missing or invalid model settings')
  const url = parseUrl(env.MODEL_URL)
  if (url.protocol !== 'https:' && !(loopback(url) && url.protocol === 'http:'))
    throw Error('Model endpoint requires HTTPS outside loopback')
  if (key && (url.protocol !== 'https:' || !/^[!-~]+$/.test(key)))
    throw Error('Invalid model authorization configuration')
  return {kind, model, endpoint:url.href, key}
}
