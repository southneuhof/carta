import { createContext, useState, type ReactNode } from 'react'
import { Combobox as Root, ComboboxStatus, createComboboxController, type ComboboxProps as SdkProps } from '@ui-sdk/react/combobox'
import type { HTMLAttributes } from '../lib/attributes'
import { useOptionSelectionGroup, type OptionListeners } from '../lib/option-selection'
import { useValue } from '../lib/useValue'

export type ComboboxValue = string | number | bigint | Record<string, unknown> | null
type ComboboxModel = ComboboxValue | ComboboxValue[]

export interface ComboboxProps extends HTMLAttributes<'div', 'defaultValue' | 'children'>,
  Pick<SdkProps<ComboboxValue, boolean>, 'open' | 'defaultOpen' | 'query' | 'defaultQuery' | 'multiple' | 'disabled' | 'name' | 'required'> {
  modelValue?: ComboboxModel
  defaultValue?: ComboboxModel
  onValueChange?: (value: ComboboxModel) => void
  onOpenChange?: (open: boolean) => void
  onQueryChange?: (query: string) => void
  ignoreFilter?: boolean
  openOnFocus?: boolean
  openOnClick?: boolean
  resetSearchTermOnBlur?: boolean
  resetSearchTermOnSelect?: boolean
  resetModelValueOnClear?: boolean
  children?: ReactNode | ((scope: { modelValue: ComboboxModel; open: boolean }) => ReactNode)
}

interface InputQuery {
  value?: string
  update?: (value: string) => void
  displayValue?: (value: ComboboxValue) => string
}

export const ComboboxItems = createContext<OptionListeners<ComboboxValue> | null>(null)
export const ComboboxContext = createContext<{
  anchor: HTMLElement | null
  setAnchor: (anchor: HTMLElement | null) => void
  input: HTMLElement | null
  setInput: (input: HTMLElement | null) => void
  setInputQuery: (query: InputQuery | undefined) => void
  openOnFocus?: boolean
  openOnClick?: boolean
  disabled?: boolean
  openList: (event: Event) => void
  clearSearch: () => void
} | null>(null)
export const ComboboxField = createContext<{ invalid: boolean; disabled: boolean } | null>(null)

export function Combobox({
  modelValue, defaultValue = null, open, defaultOpen = false, onOpenChange, onValueChange, children, query,
  defaultQuery, onQueryChange, multiple, disabled, name, required, ignoreFilter, openOnFocus, openOnClick,
  resetSearchTermOnSelect = true, resetSearchTermOnBlur = true, resetModelValueOnClear, ...props
}: ComboboxProps) {
  const [controller] = useState(() => createComboboxController<ComboboxValue, boolean>())
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [input, setInput] = useState<HTMLElement | null>(null)
  const [inputQuery, setInputQuery] = useState<InputQuery>()
  const [value, setValue] = useValue(modelValue, defaultValue, onValueChange)
  const [shown, setOpen] = useValue(open, defaultOpen, onOpenChange)
  const selection = useOptionSelectionGroup<ComboboxValue>()

  return (
    <ComboboxContext.Provider value={{
      anchor, setAnchor, input, setInput, setInputQuery, openOnFocus, openOnClick, disabled,
      openList: event => controller.setOpen(true, { reason: 'trigger-press', event }),
      clearSearch() {
        if (resetModelValueOnClear) controller.clear({ reason: 'clear-press' })
        else controller.setQuery('', { reason: 'clear-press' })
        controller.focus()
      },
    }}>
      <ComboboxItems.Provider value={selection.listeners}>
        <Root<ComboboxValue, boolean> value={value} open={shown} presentation="popover" multiple={multiple} disabled={disabled}
          name={name} required={required} filter={ignoreFilter ? false : undefined} autoHighlight controller={controller}
          isItemEqualToValue={Object.is} announcement={change => change.type === 'results' ? null : `${change.label} removed`} query={inputQuery?.value ?? query} defaultQuery={defaultQuery}
          onQueryChange={(next, details) => {
            if ((details.reason === 'item-press' && !resetSearchTermOnSelect) ||
              (!resetSearchTermOnBlur && ['outside-press', 'focus-out', 'window-blur', 'escape-key', 'anchor-hidden'].includes(details.reason))) {
              details.cancel()
              return
            }
            const selected = controller.getValue()
            if (!multiple && !Array.isArray(selected) && details.reason !== 'input-change' && details.reason !== 'clear-press') {
              const display = inputQuery?.displayValue?.(selected)
              if (display !== undefined && display !== next) {
                details.cancel()
                controller.setQuery(display)
                return
              }
            }
            inputQuery?.update?.(next)
            onQueryChange?.(next)
          }} onValueChange={(next, details) => {
            if (details.reason === 'item-press' && !selection.select(value, next, details.event)) details.cancel()
            else setValue(next)
          }} onOpenChange={(next, details) => {
            if (!next && details.reason === 'item-press' &&
              (selection.wasPrevented(details.event) || (!multiple && !selection.select(value, value, details.event)))) details.cancel()
            else setOpen(next)
          }}>
          <div {...props} data-slot="combobox">
            {typeof children === 'function' ? children({ modelValue: value, open: shown }) : children}
            <ComboboxStatus className="sr-only">
              {state => shown && controller.getQuery()?.trim() && (
                state.count === 0 ? 'No results' : state.count === 1 ? '1 result' : `${state.count} results`
              )}
            </ComboboxStatus>
          </div>
        </Root>
      </ComboboxItems.Provider>
    </ComboboxContext.Provider>
  )
}
