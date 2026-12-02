import { nextId, reflectStr } from './dom.js'

type KeyValue = string | number | bigint | object | null

const objectKeys = new WeakMap<object, string>()

export function valueKey(value: KeyValue | undefined): string | undefined {
  if (value === undefined) return undefined
  if (value === null) return 'null'
  if (typeof value === 'object') {
    let key = objectKeys.get(value)
    if (!key) {
      key = nextId('object')
      objectKeys.set(value, key)
    }
    return key
  }
  return `${typeof value}:${value}`
}

export class KeyedAttribute<T extends KeyValue> {
  #typed?: { source: string; value: T }

  constructor(private host: HTMLElement, private name: string) {}

  get value() {
    const source = this.host.getAttribute(this.name)
    return this.#typed && this.#typed.source === source ? this.#typed.value : source ?? undefined
  }

  set(value: T | string | undefined, write = (source: string | null) => reflectStr(this.host, this.name, source)) {
    const source = typeof value === 'string' ? value : valueKey(value) ?? null
    this.#typed = typeof value !== 'string' && value !== undefined && source !== null ? { source, value } : undefined
    write(source)
  }
}
