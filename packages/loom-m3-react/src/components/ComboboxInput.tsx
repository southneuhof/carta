import { useContext, useLayoutEffect, type ReactNode } from 'react'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { ComboboxInput as Root } from '@ui-sdk/react/combobox'
import { Primitive, type PrimitiveOptions } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { ComboboxContext, ComboboxField, type ComboboxValue } from './Combobox'

export interface ComboboxInputProps extends HTMLAttributes<'input', 'value' | 'defaultValue' | 'readOnly' | 'children'>, PrimitiveOptions {
  modelValue?: string
  onValueChange?: (value: string) => void
  ariaLabel?: string
  displayValue?: (value: ComboboxValue) => string
  children?: ReactNode | ((scope: { modelValue: string }) => ReactNode)
}

export function ComboboxInput({
  as = 'input', asChild, children, className, disabled, modelValue, onValueChange, ariaLabel,
  displayValue, onFocus, onClick, ...props
}: ComboboxInputProps) {
  const root = useContext(ComboboxContext)
  const field = useContext(ComboboxField)
  const inactive = disabled || field?.disabled || root?.disabled
  const setQuery = root?.setInputQuery
  useLayoutEffect(() => {
    setQuery?.({ value: modelValue, update: onValueChange, displayValue })
    return () => setQuery?.(undefined)
  }, [setQuery, modelValue, onValueChange, displayValue])

  return <Root {...props} ref={root?.setInput} disabled={inactive} className={cn(className)} data-slot="combobox-input"
    aria-label={ariaLabel ?? props['aria-label']} aria-invalid={field?.invalid || props['aria-invalid']}
    onFocus={event => {
      onFocus?.(event)
      if (!inactive && root?.openOnFocus && !event.defaultPrevented) root.openList(event.nativeEvent)
    }} onClick={event => {
      onClick?.(event)
      if (!inactive && root?.openOnClick && !event.defaultPrevented) root.openList(event.nativeEvent)
    }} render={bindings => (
      <Primitive {...bindings} as={as} asChild={asChild}>
        {typeof children === 'function' ? children({ modelValue: typeof bindings.value === 'string' ? bindings.value : '' }) : children}
      </Primitive>
    )} />
}
