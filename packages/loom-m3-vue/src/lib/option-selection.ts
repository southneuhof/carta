import { inject, provide, toRaw, watchEffect } from 'vue'
import type { InjectionKey } from 'vue'

type Activation = MouseEvent | KeyboardEvent
export type OptionSelectEvent<T> = CustomEvent<{ originalEvent: Activation; value?: T }>
export type OptionListeners<T> = Map<T, (event: Activation) => boolean>

export function provideOptionSelection<T>(key: InjectionKey<OptionListeners<T>>) {
  const listeners: OptionListeners<T> = new Map()
  provide(key, listeners)
  let dispatched: Event | undefined
  let prevented: Event | undefined

  return {
    select(current: T | T[] | null | undefined, next: T | T[] | null, event: Activation | undefined) {
      if (!event || event === dispatched) return true
      const before = (Array.isArray(current) ? current : [current]).map(toRaw)
      const after = (Array.isArray(next) ? next : [next]).map(toRaw)
      const changed = after.find(value => !before.includes(value))
        ?? before.find(value => value !== undefined && !after.includes(value))
        ?? after[0]
      if (changed === undefined || changed === null) return true
      dispatched = event
      const accepted = listeners.get(changed)?.(event) ?? true
      if (!accepted) prevented = event
      return accepted
    },
    wasPrevented(event: Event | undefined) {
      if (!event || event !== prevented) return false
      prevented = undefined
      return true
    },
  }
}

export function useOptionSelection<T, Value extends T>(
  key: InjectionKey<OptionListeners<T>>,
  getValue: () => Value,
  listener: (event: OptionSelectEvent<Value>) => void,
) {
  const listeners = inject(key)
  watchEffect(cleanup => {
    const value = toRaw(getValue())
    const select = (originalEvent: Activation) => {
      const event = new CustomEvent('select', { cancelable: true, detail: { originalEvent, value } })
      listener(event)
      return !event.defaultPrevented
    }
    listeners?.set(value, select)
    cleanup(() => {
      if (listeners?.get(value) === select) listeners.delete(value)
    })
  })
}
