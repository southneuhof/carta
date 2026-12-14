const POST_LOGIN_REDIRECT_KEY = 'carta_post_login_redirect'

function normalizeInternalRoute(path: string): string | null {
  const trimmedPath = path.trim()
  if (!trimmedPath || !trimmedPath.startsWith('/') || trimmedPath.startsWith('//') || trimmedPath.startsWith('/auth/login')) {
    return null
  }
  return trimmedPath
}

function safeGetSessionStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function savePostLoginRedirect(path: string): void {
  const normalizedPath = normalizeInternalRoute(path)
  if (!normalizedPath) return
  safeGetSessionStorage()?.setItem(POST_LOGIN_REDIRECT_KEY, normalizedPath)
}

export function consumePostLoginRedirect(): string | null {
  const storage = safeGetSessionStorage()
  if (!storage) return null
  const storedPath = storage.getItem(POST_LOGIN_REDIRECT_KEY)
  if (!storedPath) return null
  storage.removeItem(POST_LOGIN_REDIRECT_KEY)
  return normalizeInternalRoute(storedPath)
}
