import { useRef, type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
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

export function SearchBar({ leading, clearIcon, trailing, ...props }: SearchBarProps) {
  useRipple()
  const input = useRef<HTMLInputElement>(null)
  const {
    placeholder = 'Search',
    ariaLabel,
    className,
    inputClass,
    clearable = true,
    modelValue, value, defaultValue, onChange, onKeyDown, onClear, onSubmit, onValueChange,
    'aria-label': ariaLabelAttribute,
    'aria-labelledby': labelledBy,
    ...attributes
  } = props
  return (
    <div role="search" className={className} data-slot="search-bar">
      <span data-slot="search-bar-leading" aria-hidden="true">
        {leading ?? (
          <>
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="10" cy="10" r="6" />
              <path d="m14.5 14.5 5 5" />
            </svg>
          </>
        )}
      </span>
      <input
        {...attributes}
        ref={input}
        value={modelValue}
        defaultValue={defaultValue ?? value}
        onChange={event => {
          const next = event.currentTarget.value
          onChange?.(event)
          onValueChange?.(next)
        }}
        onKeyDown={event => {
          onKeyDown?.(event)
          if (!event.defaultPrevented && event.key === 'Enter') onSubmit?.(event.currentTarget.value)
        }}
        className={inputClass}
        type="search"
        placeholder={placeholder}
        aria-label={ariaLabelAttribute ?? ariaLabel ?? (labelledBy ? undefined : 'Search')}
        aria-labelledby={labelledBy}
        data-slot="search-bar-input"
      />
      {clearable && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            if (input.current && modelValue === undefined) input.current.value = ''
            onValueChange?.('')
            onClear?.()
            input.current?.focus()
          }}
          disabled={attributes.disabled}
          data-slot="search-bar-clear"
        >
          {clearIcon ?? (
            <>
              <svg
                data-slot="search-bar-clear-icon"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="m6 6 12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </>
          )}
        </button>
      )}
      {Boolean(trailing) && (
        <span data-slot="search-bar-trailing">
          {trailing}
        </span>
      )}
    </div>
  )
}
