export function appPort(value: string | undefined) {
  const port = Number(value)
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : undefined
}

export function requiredPort(value: string, name: string, owner: string) {
  const port = appPort(value)
  if (port === undefined) throw new Error(`${name} is invalid in ${owner}. Set ${name} to a port 1-65535.`)
  return String(port)
}

interface AppUrls {
  apiPort: string
  webPort: string
  betterAuthUrl: string
  appOrigin: string
  viteApiUrl: string
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])

function isLoopbackHost(hostname: string) {
  return LOOPBACK_HOSTS.has(hostname.toLowerCase())
}

export function checkAppUrls(urls: AppUrls, apiEnv: string, webEnv: string) {
  const parsed = new Map<string, URL>()
  for (const [name, url, owner, portName, expected, portOwner] of [
    ['BETTER_AUTH_URL', urls.betterAuthUrl, apiEnv, 'API_PORT', urls.apiPort, apiEnv],
    ['VITE_API_URL', urls.viteApiUrl, webEnv, 'API_PORT', urls.apiPort, apiEnv],
    ['APP_ORIGIN', urls.appOrigin, apiEnv, 'WEB_PORT', urls.webPort, webEnv],
  ] as const) {
    const value = URL.parse(url)
    if (!value || !['http:', 'https:'].includes(value.protocol) || !value.hostname) {
      throw new Error(`${name} is invalid in ${owner}. Set ${name} to an http or https URL.`)
    }
    parsed.set(name, value)
    if (isLoopbackHost(value.hostname)) {
      if (!value.port) throw new Error(`${name} is invalid in ${owner}. Set ${name} to a URL with an explicit port.`)
      if (value.port !== expected) throw new Error(`${name} port must equal ${portName} in ${portOwner}.`)
    }
  }
  const authUrl = parsed.get('BETTER_AUTH_URL')!
  const viteUrl = parsed.get('VITE_API_URL')!
  if (!isLoopbackHost(authUrl.hostname) || !isLoopbackHost(viteUrl.hostname)) {
    if (authUrl.origin !== viteUrl.origin) {
      throw new Error(`VITE_API_URL origin in ${webEnv} must equal BETTER_AUTH_URL origin in ${apiEnv}.`)
    }
  }
  return urls
}
