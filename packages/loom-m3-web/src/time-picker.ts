import type { TimePickerMode } from '@southneuhof/loom-m3-core/types'

const parts = ['hour', 'minute'] as const
type Part = typeof parts[number]

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, index) => index + min)
const pad = (value: number) => String(value).padStart(2, '0')

function move(key: string, value: number, [min, max]: readonly [number, number], wrap: boolean) {
  switch (key) {
    case 'ArrowUp':
    case 'ArrowRight':
      return value < max ? value + 1 : wrap ? min : max
    case 'ArrowDown':
    case 'ArrowLeft':
      return value > min ? value - 1 : wrap ? max : min
    case 'Home': return min
    case 'End': return max
  }
}

export interface TimePicker extends HTMLElement {
  reset(): void
  connectedCallback(): void
  disconnectedCallback(): void
}

function timePickerClass(): new () => TimePicker {
  return class TimePicker extends HTMLElement {
    #events?: AbortController
    #reset?: () => void

    reset() {
      this.#reset?.()
    }

    connectedCallback() {
      const native = this.querySelector<HTMLElement>('[data-time-native]')
      const field = native?.querySelector<HTMLInputElement>('input')
      const enhanced = this.querySelector<HTMLElement>('[data-time-enhanced]')
      const entry = this.querySelector<HTMLElement>('[data-time-entry]')
      const entries = this.querySelectorAll<HTMLInputElement>('[data-time-entry] input')
      const [hourEntry, minuteEntry] = entries
      const error = this.querySelector<HTMLElement>('[data-slot="time-picker-input-error"]')
      if (!native || !field || !enhanced || !entry || !hourEntry || !minuteEntry || !error) return

      this.#events = new AbortController()
      const { signal } = this.#events
      const { timeMode } = this.dataset
      const initialMode = timeMode === 'dial' || timeMode === 'scroll' ? timeMode : 'input'
      let mode: TimePickerMode = initialMode
      let part: Part = 'hour'
      const visual = this.querySelector<HTMLElement>('[data-time-visual]')
      const dial = this.querySelector<HTMLElement>('[data-slot="time-picker-dial"]')
      const choices = this.querySelectorAll<HTMLButtonElement>('button[data-slot="time-picker-hour"], button[data-slot="time-picker-minute"]')
      const wheels = this.querySelectorAll<HTMLElement>('[data-slot="time-picker-wheel"]')
      const periodGroup = this.querySelector<HTMLElement>('[data-slot="time-picker-period-group"]')
      const periods = this.querySelectorAll<HTMLButtonElement>('[data-slot="time-picker-period"]')
      const toggle = this.querySelector<HTMLButtonElement>('[data-time-mode-toggle]')
      const icon = toggle?.querySelector('svg')
      let locale: string | undefined
      try {
        locale = Intl.getCanonicalLocales(this.lang || undefined)[0]
      } catch {
        locale = undefined
      }
      const twelve = this.dataset.hourCycle === '12' || (this.dataset.hourCycle !== '24' &&
        new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12 === true)
      this.dataset.hourCycle = twelve ? '12' : '24'
      const limits = { hour: twelve ? [1, 12] : [0, 23], minute: [0, 59] } satisfies Record<Part, [number, number]>
      const number = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false })
      const digit = new Intl.NumberFormat(locale, { useGrouping: false })
      const disabled = () => field.matches(':disabled') || field.readOnly
      const read = () => {
        const [hour = '0', minute = '0', seconds] = field.value.split(':')
        const storedHour = Number(hour)
        return {
          storedHour,
          hour: twelve ? storedHour % 12 || 12 : storedHour,
          minute: Number(minute),
          seconds,
        }
      }

      const renderDial = dial && makeDial(dial, twelve, number, digit)
      const wheelOptions = Array.from(wheels, (wheel, index) => {
        const [min, max] = limits[index ? 'minute' : 'hour']
        wheel.setAttribute('aria-valuemin', String(min))
        wheel.setAttribute('aria-valuemax', String(max))
        const options = range(min, max).map(value => {
          const option = document.createElement('div')
          option.dataset.slot = 'time-picker-wheel-option'
          option.setAttribute('aria-hidden', 'true')
          option.textContent = number.format(value)
          return option
        })
        wheel.replaceChildren(...options)
        return options
      })

      const render = ({ refreshEntry = true, scrolling }: { refreshEntry?: boolean; scrolling?: HTMLElement } = {}) => {
        const time = read()
        const locked = disabled()
        if (refreshEntry) {
          hourEntry.value = field.value ? number.format(time.hour) : ''
          minuteEntry.value = field.value ? number.format(time.minute) : ''
        }
        for (const [index, choice] of choices.entries()) {
          const item = index ? 'minute' : 'hour'
          choice.textContent = number.format(time[item])
          choice.setAttribute('aria-label', `${index ? 'Minute' : 'Hour'} ${number.format(time[item])}`)
          choice.setAttribute('aria-pressed', String(part === item))
        }
        for (const [index, period] of periods.entries()) period.setAttribute('aria-pressed', String(Number(time.storedHour >= 12) === index))
        if (mode === 'dial') renderDial?.(part, time[part], limits[part], locked)
        if (mode === 'scroll') for (const [index, wheel] of wheels.entries()) {
          const item = index ? 'minute' : 'hour'
          const value = time[item]
          const selected = value - limits[item][0]
          const options = wheelOptions[index]
          const height = options[0].offsetHeight
          wheel.setAttribute('aria-valuenow', String(value))
          wheel.setAttribute('aria-valuetext', number.format(value))
          wheel.setAttribute('aria-disabled', String(locked))
          wheel.tabIndex = locked ? -1 : 0
          for (const [i, option] of options.entries()) option.setAttribute('aria-selected', String(i === selected))
          if (wheel !== scrolling && height && Math.round(wheel.scrollTop / height) !== selected) {
            wheel.scrollTop = selected * height
          }
        }
      }

      const showError = () => {
        error.textContent = field.validationMessage
        error.hidden = !error.textContent
      }
      const clearEntryError = () => {
        field.setCustomValidity('')
        for (const input of entries) input.removeAttribute('aria-invalid')
        error.hidden = true
      }
      const setMode = (next: TimePickerMode) => {
        mode = next
        part = 'hour'
        this.dataset.mode = next
        if (icon) {
          icon.setAttribute('data-mode', next)
          icon.setAttribute('data-visual-mode', initialMode)
        }
        if (toggle) toggle.setAttribute('aria-label', next !== 'input' ? 'Switch to keyboard input' :
          initialMode === 'scroll' ? 'Switch to scroll picker' : 'Switch to clock dial')
        entry.hidden = next !== 'input'
        if (visual) visual.hidden = next === 'input'
        if (dial) dial.hidden = next !== 'dial'
        clearEntryError()
        render()
      }

      let publishedInput: Event | undefined
      const publish = (value: string, options?: Parameters<typeof render>[0]) => {
        const previous = field.value
        field.value = value
        render(options)
        showError()
        if (field.value === previous) return
        publishedInput = new Event('input', { bubbles: true })
        field.dispatchEvent(publishedInput)
        field.dispatchEvent(new Event('change', { bubbles: true }))
      }

      const update = ({ storedHour, minute }: Pick<ReturnType<typeof read>, 'storedHour' | 'minute'>,
        options?: Parameters<typeof render>[0]) => {
        const { seconds } = read()
        publish([pad(storedHour), pad(minute), seconds].filter(value => value !== undefined).join(':'), options)
      }

      const select = (item: Part, value: number, scrolling?: HTMLElement) => {
        if (disabled()) return
        const time = read()
        if (item === 'hour') time.storedHour = twelve ? value % 12 + (time.storedHour >= 12 ? 12 : 0) : value
        else time.minute = value
        update(time, { scrolling })
      }

      const localizedDigits = range(0, 9).map(value => digit.format(value))
      const entryValue = (input: HTMLInputElement) => {
        const text = Array.from(input.value, character => {
          const value = localizedDigits.indexOf(character)
          return value < 0 ? character : String(value)
        }).join('')
        return /^\d{1,2}$/.test(text) ? Number(text) : NaN
      }
      const edit = (event: Event) => {
        event.stopPropagation()
        const hour = entryValue(hourEntry)
        const minute = entryValue(minuteEntry)
        const validHour = hour >= limits.hour[0] && hour <= limits.hour[1]
        const validMinute = minute >= 0 && minute <= 59
        clearEntryError()
        if (!hourEntry.value && !minuteEntry.value) {
          publish('', { refreshEntry: false })
        } else if (validHour && validMinute) {
          update({ storedHour: twelve ? hour % 12 + (read().storedHour >= 12 ? 12 : 0) : hour, minute }, { refreshEntry: false })
        } else {
          hourEntry.setAttribute('aria-invalid', String(!validHour))
          minuteEntry.setAttribute('aria-invalid', String(!validMinute))
          field.setCustomValidity(!validHour ? `Enter an hour from ${limits.hour[0]} to ${limits.hour[1]}.` : 'Enter a minute from 0 to 59.')
          showError()
        }
      }

      for (const input of entries) {
        input.addEventListener('input', edit, { signal })
        input.addEventListener('change', event => event.stopPropagation(), { signal })
        input.addEventListener('blur', () => {
          if (input.value && !field.validity.customError) input.value = number.format(entryValue(input))
        }, { signal })
      }
      if (twelve) {
        const periodsFormat = new Intl.DateTimeFormat(locale, { hour: 'numeric', hourCycle: 'h12', timeZone: 'UTC' })
        if (periodGroup) periodGroup.hidden = false
        for (const [index, period] of periods.entries()) {
          period.textContent = periodsFormat.formatToParts(Date.UTC(1970, 0, 1, index * 12))
            .find(item => item.type === 'dayPeriod')?.value ?? (index ? 'PM' : 'AM')
          period.addEventListener('click', () => {
            if (disabled() || field.validity.customError) return
            const time = read()
            update({ ...time, storedHour: time.storedHour % 12 + index * 12 })
          }, { signal })
        }
      }

      choices.forEach((choice, index) => choice.addEventListener('click', () => {
        part = parts[index]
        render()
        dial?.focus()
      }, { signal }))
      if (dial) {
        const pointer = (event: PointerEvent) => {
          const bounds = dial.getBoundingClientRect()
          const x = (event.clientX - bounds.left) / bounds.width - 0.5
          const y = (event.clientY - bounds.top) / bounds.height - 0.5
          const radius = Math.hypot(x, y)
          if (radius < 0.1) return false
          const steps = part === 'hour' ? 12 : 60
          const step = (Math.round(Math.atan2(x, -y) / (2 * Math.PI) * steps) + steps) % steps
          select(part, part === 'hour' && !twelve && radius < 0.33 ? step + 12 :
            step < limits[part][0] ? 12 : step)
          return true
        }
        dial.addEventListener('pointerdown', event => {
          if (disabled() || event.button !== 0) return
          dial.focus({ preventScroll: true })
          dial.setPointerCapture(event.pointerId)
          pointer(event)
        }, { signal })
        dial.addEventListener('pointermove', event => {
          if (dial.hasPointerCapture(event.pointerId)) pointer(event)
        }, { signal })
        dial.addEventListener('pointerup', event => {
          if (!disabled() && dial.hasPointerCapture(event.pointerId) && pointer(event) && part === 'hour') {
            part = 'minute'
            render()
          }
        }, { signal })
        dial.addEventListener('keydown', event => {
          if (disabled()) return
          const next = move(event.key, read()[part], limits[part], true)
          if (next !== undefined) select(part, next)
          else if (event.key === 'Enter' || event.key === ' ') {
            part = 'minute'
            render()
          } else return
          event.preventDefault()
        }, { signal })
      }

      wheels.forEach((wheel, index) => {
        const item = parts[index]
        const options = wheelOptions[index]
        const [min, max] = limits[item]
        wheel.addEventListener('scroll', () => {
          const height = options[0].offsetHeight
          if (mode !== 'scroll' || !height) return
          const next = Math.min(max, Math.max(min, min + Math.round(wheel.scrollTop / height)))
          if (next !== read()[item]) select(item, next, wheel)
        }, { passive: true, signal })
        wheel.addEventListener('keydown', event => {
          const next = move(event.key, read()[item], limits[item], false)
          if (disabled() || next === undefined) return
          event.preventDefault()
          select(item, next)
        }, { signal })
        wheel.addEventListener('click', event => {
          if (!(event.target instanceof HTMLDivElement)) return
          const choice = options.indexOf(event.target)
          if (choice !== -1) select(item, min + choice)
        }, { signal })
      })

      toggle?.addEventListener('click', () => {
        setMode(mode === 'input' ? initialMode : 'input')
        if (mode === 'input') {
          hourEntry.focus()
          hourEntry.select()
        }
      }, { signal })
      field.addEventListener('input', event => {
        if (event !== publishedInput) {
          clearEntryError()
          render()
        }
      }, { signal })
      field.addEventListener('invalid', event => {
        event.preventDefault()
        showError()
        if (mode === 'input') (hourEntry.matches('[aria-invalid="false"]') ? minuteEntry : hourEntry).focus()
        else (dial ?? wheels[0])?.focus()
      }, { signal })
      this.#reset = () => {
        setMode(initialMode)
        if (mode === 'scroll') requestAnimationFrame(() => { if (!signal.aborted) render() })
      }
      field.form?.addEventListener('reset', event => setTimeout(() => {
        if (event.defaultPrevented || signal.aborted) return
        this.reset()
      }), { signal })

      native.hidden = true
      enhanced.hidden = false
      if (toggle) toggle.hidden = false
      this.reset()
    }

    disconnectedCallback() {
      this.#events?.abort()
      this.#reset = undefined
    }
  }
}

export function defineTimePicker() {
  if (!customElements.get('loom-time-picker')) customElements.define('loom-time-picker', timePickerClass())
}

function makeDial(face: HTMLElement, twelve: boolean, number: Intl.NumberFormat, digit: Intl.NumberFormat) {
  const arm = face.querySelector<HTMLElement>('[data-slot="time-picker-dial-arm"]')
  const indicator = face.querySelector<HTMLElement>('[data-slot="time-picker-dial-indicator"]')
  const tick = indicator?.firstElementChild
  const container = face.querySelector('[data-time-dial-labels]')
  if (!arm || !indicator || !(tick instanceof HTMLElement) || !container) return

  let activePart: Part | undefined
  let labels = new Map<number, HTMLElement>()
  return (part: Part, value: number, [min, max]: [number, number], disabled: boolean) => {
    const steps = part === 'hour' ? 12 : 60
    const angle = (value: number) => value % steps / steps * Math.PI * 2
    const radius = (value: number) => part === 'hour' && !twelve && value >= 12 ? 26 : 40
    const position = (element: HTMLElement, value: number) => {
      element.style.left = `${50 + Math.sin(angle(value)) * radius(value)}%`
      element.style.top = `${50 - Math.cos(angle(value)) * radius(value)}%`
    }
    if (activePart !== part) {
      activePart = part
      const values = part === 'hour' ? range(min, max) : range(0, 11).map(index => index * 5)
      labels = new Map(values.map(value => {
        const label = document.createElement('span')
        label.dataset.slot = 'time-picker-dial-label'
        label.textContent = (part === 'hour' && twelve ? digit : number).format(value)
        position(label, value)
        return [value, label]
      }))
      container.replaceChildren(...labels.values())
    }

    face.dataset.part = part
    face.tabIndex = disabled ? -1 : 0
    face.setAttribute('aria-disabled', String(disabled))
    face.setAttribute('aria-label', part === 'hour' ? 'Clock hours' : 'Clock minutes')
    face.setAttribute('aria-valuemin', String(min))
    face.setAttribute('aria-valuemax', String(max))
    face.setAttribute('aria-valuenow', String(value))
    face.setAttribute('aria-valuetext', digit.format(value))
    arm.style.height = `${radius(value)}%`
    arm.style.transform = `rotate(${angle(value)}rad)`
    position(indicator, value)
    tick.hidden = labels.has(value)
    for (const [candidate, label] of labels) label.toggleAttribute('data-selected', candidate === value)
  }
}
