import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

export type WebValueChange = CustomEvent<{ value: unknown }>
export type WebValueChangeHandler<Value> = (value: Value, event: WebValueChange) => void

type WebProperty = 'value' | 'open' | 'checked' | 'query'
type WebValue = boolean | string | number | readonly string[] | readonly number[] | null

export const isBoolean = (value: unknown) => typeof value === 'boolean'
export const isString = (value: unknown) => typeof value === 'string'
export const isNullableString = (value: unknown) => value === null || isString(value)
export const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every(isString)
export const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every(item => typeof item === 'number')
export const isSelection = (value: unknown) => isNullableString(value) || isStringArray(value)

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

function changesValue(event: Event): event is WebValueChange {
  if (!(event instanceof CustomEvent)) return false
  const detail: unknown = event.detail
  return detail !== null && typeof detail === 'object' && 'value' in detail
}

function applyValue(host: HTMLElement, property: WebProperty, value: WebValue | undefined) {
  if (value === undefined || !(property in host)) return
  const current: unknown = Reflect.get(host, property)
  if (Object.is(current, value)) return
  if (Array.isArray(current) && Array.isArray(value) && current.length === value.length &&
    current.every((item: unknown, index) => Object.is(item, value[index]))) return
  Reflect.set(host, property, value)
}

export function useWebValue<Value extends WebValue>(
  hostRef: RefObject<HTMLElement | null>,
  property: WebProperty,
  value: Value | undefined,
  onChange: WebValueChangeHandler<Value> | undefined,
  accepts: (value: unknown) => value is Value,
) {
  const latest = useRef({ value, onChange, accepts })

  useBrowserLayoutEffect(() => {
    latest.current = { value, onChange, accepts }
  }, [value, onChange, accepts])

  useBrowserLayoutEffect(() => {
    if (hostRef.current) applyValue(hostRef.current, property, value)
  }, [hostRef, property, value])

  useBrowserLayoutEffect(() => {
    const host = hostRef.current
    const view = host?.ownerDocument.defaultView
    if (!host || !view) return

    let active = true
    let frame: number | undefined
    const sync = () => {
      if (active && host.isConnected) applyValue(host, property, latest.current.value)
    }
    const receive = (event: Event) => {
      if (event.target !== host || !changesValue(event)) return
      const { value, onChange, accepts } = latest.current
      const nextValue = event.detail.value
      if (accepts(nextValue)) onChange?.(nextValue, event)
      if (event.defaultPrevented || value === undefined || frame !== undefined) return
      frame = view.requestAnimationFrame(() => {
        frame = undefined
        sync()
      })
    }
    const changeEvent = `${property}change`
    host.addEventListener(changeEvent, receive)
    if (host.localName.includes('-') && !view.customElements.get(host.localName)) {
      void view.customElements.whenDefined(host.localName).then(sync)
    }
    return () => {
      active = false
      if (frame !== undefined) view.cancelAnimationFrame(frame)
      host.removeEventListener(changeEvent, receive)
    }
  }, [hostRef, property])
}

function syncFields(fields: HTMLInputElement[], values: readonly string[] | undefined) {
  const changed = fields.filter((field, index) => {
    if (!values || field.value === (values[index] ?? '')) return false
    field.value = values[index] ?? ''
    return true
  })
  for (const field of changed) {
    field.dispatchEvent(new Event('input'))
    field.dispatchEvent(new Event('change'))
  }
  return fields.map(field => field.value)
}

export function useNativeValues(
  hostRef: RefObject<HTMLElement | null>,
  selector: string,
  values: readonly string[] | undefined,
  onChange?: (fields: HTMLInputElement[]) => boolean | void,
) {
  const latest = useRef({ values, onChange })
  const previous = useRef<string[]>([])
  useBrowserLayoutEffect(() => {
    latest.current = { values, onChange }
    const fields = hostRef.current?.querySelectorAll<HTMLInputElement>(selector)
    if (fields) previous.current = syncFields([...fields], values)
  }, [hostRef, selector, values, onChange])

  useBrowserLayoutEffect(() => {
    const host = hostRef.current
    const view = host?.ownerDocument.defaultView
    if (!host || !view) return
    let frame: number | undefined
    const receive = (event: Event) => {
      const fields = [...host.querySelectorAll<HTMLInputElement>(selector)]
      if (!fields.some(field => field === event.target)) return
      const changed = fields.map(field => field.value)
      if (changed.length === previous.current.length &&
        changed.every((value, index) => value === previous.current[index])) return
      previous.current = changed
      const settled = latest.current.onChange?.(fields)
      if (settled === false || latest.current.values === undefined || frame !== undefined) return
      frame = view.requestAnimationFrame(() => {
        frame = undefined
        previous.current = syncFields(fields, latest.current.values)
      })
    }
    host.addEventListener('change', receive)
    return () => {
      host.removeEventListener('change', receive)
      if (frame !== undefined) view.cancelAnimationFrame(frame)
    }
  }, [hostRef, selector])
}
