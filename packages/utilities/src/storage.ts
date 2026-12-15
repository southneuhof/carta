const cookieEntries = () =>
  document.cookie.split(';').map((e) => e.trim()).filter(Boolean).map((e) => {
    const i = e.indexOf('=')
    return i < 0 ? ([e, ''] as const) : ([e.slice(0, i), e.slice(i + 1)] as const)
  })

export const storage = {
  localStorage: {
    get: (key: string): unknown => {
      try { return JSON.parse(localStorage.getItem(key) ?? '') } catch { return undefined }
    },
    set: (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value)),
    delete: (key: string) => localStorage.removeItem(key),
    clear: () => localStorage.clear(),
  },
  cookie: {
    get: (key: string) => {
      const found = cookieEntries().find(([name]) => name === key)
      return found ? decodeURIComponent(found[1]) : undefined
    },
    set: (key: string, value: string) => { document.cookie = `${key}=${encodeURIComponent(value)};path=/` },
    clear: () => cookieEntries().forEach(([name]) => { document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/` }),
  },
}
