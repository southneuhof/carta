import { useContext, useLayoutEffect, useState, type Context } from 'react'

type Activation = MouseEvent | KeyboardEvent
export type OptionSelectEvent<T> = CustomEvent<{ originalEvent: Activation; value?: T }>
export type OptionListeners<T> = Map<T, (event: Activation) => boolean>

export function useOptionSelectionGroup<T>() {
  const [group] = useState(() => {
    const listeners: OptionListeners<T> = new Map()
    let dispatched: Event | undefined
    let prevented: Event | undefined

    return {
      listeners,
      select(current: T | T[] | null | undefined, next: T | T[] | null, event: Activation | undefined) {
        if (!event || event === dispatched) return true
        const before = Array.isArray(current) ? current : [current]
        const after = Array.isArray(next) ? next : [next]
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
  })
  return group
}

export function useOptionSelection<T, Value extends T>(
  context: Context<OptionListeners<T> | null>,
  value: Value,
  listener: (event: OptionSelectEvent<Value>) => void,
) {
  const listeners = useContext(context)
  useLayoutEffect(() => {
    const select = (originalEvent: Activation) => {
      const event = new CustomEvent('select', { cancelable: true, detail: { originalEvent, value } })
      listener(event)
      return !event.defaultPrevented
    }
    listeners?.set(value, select)
    return () => {
      if (listeners?.get(value) === select) listeners.delete(value)
    }
  }, [listeners, listener, value])
}
