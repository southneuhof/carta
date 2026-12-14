export const storage = {
  localStorage: {
    get: (key: string): unknown => {
      const item = localStorage.getItem(key)
      if (item === null) return undefined
      try {
        return JSON.parse(item)
      } catch {
        return undefined
      }
    },
    set: (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value)),
    delete: (key: string) => localStorage.removeItem(key),
    clear: () => localStorage.clear(),
  },
  cookie: {
    get: (key: string) => {
      for (const entry of document.cookie.split(';')) {
        const trimmed = entry.trim()
        if (!trimmed) continue
        const eq = trimmed.indexOf('=')
        const name = eq === -1 ? trimmed : trimmed.slice(0, eq)
        if (name === key) return eq === -1 ? '' : decodeURIComponent(trimmed.slice(eq + 1))
      }
      return undefined
    },
    set: (key: string, value: string) => {
      document.cookie = `${key}=${encodeURIComponent(value)};path=/`
    },
    clear: () => {
      for (const entry of document.cookie.split(';')) {
        const trimmed = entry.trim()
        if (!trimmed) continue
        const eq = trimmed.indexOf('=')
        const name = eq === -1 ? trimmed : trimmed.slice(0, eq)
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`
      }
    },
  },
}
