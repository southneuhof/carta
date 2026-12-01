export function defineButtonGroup() {
  if (customElements.get('loom-button-group')) return

  class ButtonGroup extends HTMLElement {
    #events?: AbortController
    #read?: () => string | string[] | null
    #apply?: (value?: Set<string>) => void

    get value() {
      return this.#read?.() ?? null
    }

    set value(value: string | string[] | null) {
      this.#apply?.(new Set(Array.isArray(value) ? value : value === null ? [] : [value]))
    }

    connectedCallback() {
      const selection = this.dataset.selection
      if (selection === 'none') return

      this.#events = new AbortController()
      const { signal } = this.#events
      const items = () => [...this.querySelectorAll<HTMLButtonElement>(
        'button:is([data-m3-action="button-group-item"], [data-slot="button-group-item"]:not([data-m3-action]))',
      )]
        .filter(item => item.closest('loom-button-group') === this)
      const enabled = () => items().filter(item => !item.matches(':disabled, [aria-disabled="true"]'))
      const selectionValue = (item: HTMLButtonElement) => item.dataset.selectionValue ?? item.value
      const setSelected = (item: HTMLButtonElement, selected: boolean) => {
        item.setAttribute('aria-pressed', String(selected))
        item.dataset.selected = String(selected)
        item.dataset.state = selected ? 'on' : 'off'
      }
      const setTabStop = (item?: HTMLButtonElement) => {
        for (const button of items()) button.tabIndex = button === item ? 0 : -1
      }
      this.#apply = value => {
        let hasSelection = false
        for (const item of items()) {
          const selected: boolean = (value?.has(selectionValue(item)) ?? (item.dataset.selected === 'true')) &&
            (selection === 'multiple' || !hasSelection)
          setSelected(item, selected)
          hasSelection ||= selected
        }
        setTabStop(enabled().find(item => item.dataset.selected === 'true') ?? enabled()[0])
      }
      this.#read = () => {
        const values = items().filter(item => item.dataset.selected === 'true').map(selectionValue)
        return selection === 'multiple' ? values : values[0] ?? null
      }
      this.#apply(this.dataset.value ? new Set<string>(JSON.parse(this.dataset.value)) : undefined)

      this.addEventListener('click', event => {
        if (event.defaultPrevented || !(event.target instanceof Element)) return
        const item = event.target.closest('button')
        if (!item || !enabled().includes(item)) return
        const selected = item.dataset.selected !== 'true'
        if (selection === 'single') {
          for (const button of items()) setSelected(button, button === item && selected)
        } else {
          setSelected(item, selected)
        }
        setTabStop(item)
        this.dispatchEvent(new CustomEvent('valuechange', { bubbles: true, detail: { value: this.value ?? undefined } }))
      }, { signal })

      this.addEventListener('keydown', event => {
        const buttons = enabled()
        const index = buttons.findIndex(button => button === event.target)
        if (index < 0) return
        const horizontal = this.dataset.orientation !== 'vertical'
        const rtl = getComputedStyle(this).direction === 'rtl'
        const previous = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
        const next = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
        const offset = event.key === previous ? -1 : event.key === next ? 1 : 0
        const target = event.key === 'Home' ? buttons[0] : event.key === 'End' ? buttons.at(-1) :
          offset ? buttons[(index + offset + buttons.length) % buttons.length] : undefined
        if (!target) return
        event.preventDefault()
        setTabStop(target)
        target.focus()
      }, { signal })
    }

    disconnectedCallback() {
      this.#events?.abort()
      this.#read = undefined
      this.#apply = undefined
    }
  }

  customElements.define('loom-button-group', ButtonGroup)
}
