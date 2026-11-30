import { useRef, useState, type ReactNode } from 'react'
import './SearchBar.css'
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
  const [uncontrolledValue, setUncontrolledValue] = useState(String(defaultValue ?? value ?? ''))
  const hasValue = Boolean(modelValue ?? uncontrolledValue)
  return (
    <div role="search" className={className} data-slot="search-bar" data-loom-search-bar="">
      <span data-slot="search-bar-leading" aria-hidden="true" data-loom-search-bar="">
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
              data-loom-search-bar=""
            >
              <circle cx="10" cy="10" r="6" data-loom-search-bar="" />
              <path d="m14.5 14.5 5 5" data-loom-search-bar="" />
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
          setUncontrolledValue(next)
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
        data-loom-search-bar=""
      />
      {clearable && hasValue && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            if (input.current && modelValue === undefined) input.current.value = ''
            setUncontrolledValue('')
            onValueChange?.('')
            onClear?.()
            input.current?.focus()
          }}
          disabled={attributes.disabled}
          data-slot="search-bar-clear"
          data-loom-search-bar=""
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
                data-loom-search-bar=""
              >
                <path
                  d="m6 6 12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  data-loom-search-bar=""
                />
              </svg>
            </>
          )}
        </button>
      )}
      {Boolean(trailing) && (
        <span data-slot="search-bar-trailing" data-loom-search-bar="">
          {trailing}
        </span>
      )}
    </div>
  )
}
