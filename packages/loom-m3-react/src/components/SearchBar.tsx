import { useRef, type ReactNode } from 'react'
import { clearSearchInput } from '@southneuhof/loom-m3-core/dom/search-bar'
import { search } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { HTMLAttributes } from '../lib/attributes'
import { CloseIcon, Icon } from '../lib/CloseIcon'
import { useRipple } from '../lib/useRipple'
export interface SearchBarProps extends Omit<
  HTMLAttributes<'input', 'ariaLabel' | 'inputClass' | 'clearable' | 'leading' | 'clearIcon' | 'trailing'>,
  'type' | 'onSubmit'
> {
  ariaLabel?: string
  inputClass?: string
  clearable?: boolean
  modelValue?: string
  onValueChange?: (value: string) => void
  onSubmit?: (value: string) => void
  onClear?: () => void

  leading?: ReactNode
  clearIcon?: ReactNode
  trailing?: ReactNode
}

export function SearchBar({
  leading, clearIcon, trailing, placeholder = 'Search', ariaLabel, className, inputClass, clearable = true,
  modelValue, value, defaultValue, onChange, onKeyDown, onClear, onSubmit, onValueChange, disabled, style,
  'aria-label': ariaLabelAttribute, 'aria-labelledby': labelledBy, ...props
}: SearchBarProps) {
  useRipple()
  const input = useRef<HTMLInputElement>(null)

  function clear() {
    const field = input.current
    if (!field) return
    const previous = field.value
    if (!clearSearchInput(field)) return
    if (modelValue !== undefined || value !== undefined) field.value = previous
    onValueChange?.('')
    onClear?.()
  }

  return (
    <div role="search" className={cn(className)} style={style} data-slot="search-bar" data-disabled={disabled || undefined}>
      <span data-slot="search-bar-leading" aria-hidden="true">
        {leading ?? <Icon icon={search} data-slot="search-bar-search" width="24" height="24" aria-hidden="true" />}
      </span>
      <input
        {...props}
        ref={input}
        value={modelValue ?? value}
        defaultValue={defaultValue}
        disabled={disabled}
        onChange={event => {
          const next = event.currentTarget.value
          onChange?.(event)
          onValueChange?.(next)
        }}
        onKeyDown={event => {
          onKeyDown?.(event)
          if (event.defaultPrevented || event.key !== 'Enter' || disabled) return
          event.preventDefault()
          onSubmit?.(event.currentTarget.value)
        }}
        className={cn(inputClass)}
        type="search"
        placeholder={placeholder}
        aria-label={ariaLabel ?? ariaLabelAttribute ?? (labelledBy == null ? 'Search' : undefined)}
        aria-labelledby={labelledBy}
        data-slot="search-bar-input"
      />
      {clearable && (
        <button type="button" aria-label="Clear search" onClick={clear} disabled={disabled} data-slot="search-bar-clear">
          {clearIcon ?? <CloseIcon data-slot="search-bar-clear-icon" width="24" height="24" />}
        </button>
      )}
      {trailing != null && <span data-slot="search-bar-trailing">{trailing}</span>}
    </div>
  )
}
