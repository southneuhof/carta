import { useId, type ReactNode, type MouseEvent } from 'react'
import '@southneuhof/loom-m3-core/styles/web-hidden.css'
import '@southneuhof/loom-m3-core/styles/sdk-slots.css'
import type { SearchViewVariant } from '@southneuhof/loom-m3-core'
import { SearchBar } from './SearchBar'
import './SearchView.css'
import { cn } from '@southneuhof/loom-m3-core'
import { type HTMLAttributes, useRipple, useWebParts } from '../lib/parts'
export interface SearchViewProps extends HTMLAttributes<
  'div',
  | 'variant'
  | 'defaultOpen'
  | 'placeholder'
  | 'ariaLabel'
  | 'triggerLabel'
  | 'closeLabel'
  | 'clearable'
  | 'disabled'
  | 'name'
  | 'value'
  | 'form'
  | 'required'
  | 'trigger'
  | 'trailing'
  | 'clearIcon'
  | 'onSubmit'
  | 'children'
> {
  variant?: SearchViewVariant
  defaultOpen?: boolean
  placeholder?: string
  ariaLabel?: string
  triggerLabel?: string
  closeLabel?: string
  clearable?: boolean
  disabled?: boolean
  name?: string
  value?: string
  modelValue?: string
  onValueChange?: (value: string) => void
  onSubmit?: (value: string) => void
  onClear?: () => void
  search?: ReactNode
  form?: string
  required?: boolean

  trigger?: ReactNode
  trailing?: ReactNode
  clearIcon?: ReactNode
  children?: ReactNode
}
async function register() {
  await import('@southneuhof/loom-m3-core/dom/sdk-slots.ts')
  await import('@ui-sdk/web/dialog')
  await import('@ui-sdk/web/popover')
}
export function SearchView({ trigger, trailing, clearIcon, children, ...props }: SearchViewProps) {
  const reactId = useId()
  useRipple()
  useWebParts(register)
  const {
    variant = 'docked',
    defaultOpen,
    placeholder = 'Search',
    ariaLabel = 'Search',
    triggerLabel = 'Search',
    closeLabel = 'Close search',
    clearable = true,
    disabled,
    name,
    value,
    modelValue,
    onValueChange,
    onSubmit,
    onClear,
    search,
    form,
    required,
    className,
    style,
    'aria-label': ariaLabelAttribute,
    'aria-labelledby': labelledBy,
    ...attributes
  } = props
  const docked = variant === 'docked'
  const Root = docked ? 'ui-popover' : 'ui-dialog'
  const Trigger = docked ? 'ui-popover-trigger' : 'ui-dialog-trigger'
  const Content = docked ? 'ui-popover-content' : 'ui-dialog-content'
  const Close = docked ? 'ui-popover-close' : 'ui-dialog-close'
  const label = ariaLabelAttribute ?? ariaLabel
  const labelId = labelledBy ?? `m3-search-view-${reactId}`
  function preventFallback(event: MouseEvent) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.target instanceof Element && event.target.closest('a[href]')) event.preventDefault()
  }
  return (
    <loom-sdk-slots data-loom-search-view="">
      <Root default-open={defaultOpen} data-loom-search-view="">
        <Trigger
          disabled={disabled}
          data-search-view-trigger=""
          data-loom-search-view=""
          onClick={preventFallback}
        >
          {trigger ?? (
            <>
              <button
                type="button"
                data-slot="search-view-trigger"
                data-loom-slot="search-view-trigger"
                className="m3-state-layer m3-focus-ring"
                disabled={disabled}
                data-loom-search-view=""
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  data-loom-search-view=""
                >
                  <circle
                    cx="10.5"
                    cy="10.5"
                    r="5.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    data-loom-search-view=""
                  />
                  <path
                    d="m15 15 5 5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    data-loom-search-view=""
                  />
                </svg>
                {triggerLabel}
              </button>
            </>
          )}
        </Trigger>
        <Content
          {...attributes}
          data-slot={docked ? 'popover-content' : 'dialog-content'}
          data-variant={docked ? undefined : 'fullscreen'}
          className={cn([docked && 'search-view-popover'])}
          aria-label={label}
          aria-labelledby={labelId}
          align={docked ? 'start' : undefined}
          side-offset={docked ? 4 : undefined}
          initial-focus='[data-slot="search-bar-input"]'
          final-focus="trigger"
          keep-mounted
          hidden
          data-loom-search-view=""
        >
          <div
            data-slot="search-view"
            data-variant={variant}
            className={className}
            style={style}
            data-loom-search-view=""
          >
            <div data-slot="search-view-header" data-loom-search-view="">
              {!labelledBy && (
                <span id={labelId} hidden data-loom-search-view="">
                  {label}
                </span>
              )}
              <Close data-loom-search-view="">
                <button
                  type="button"
                  data-slot="search-view-close"
                  data-loom-slot="search-view-close"
                  className="m3-state-layer m3-focus-ring"
                  aria-label={closeLabel}
                  data-loom-search-view=""
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    data-loom-search-view=""
                  >
                    <path
                      d="m12 5-7 7 7 7M5 12h14"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      data-loom-search-view=""
                    />
                  </svg>
                </button>
              </Close>
              {search ?? <SearchBar
                placeholder={placeholder}
                ariaLabel={label}
                clearable={clearable}
                disabled={disabled}
                name={name}
                value={value}
              modelValue={modelValue}
              onValueChange={onValueChange}
              onSubmit={onSubmit}
              onClear={onClear}
                form={form}
                required={required}
                trailing={trailing}
                clearIcon={clearIcon}
                data-loom-search-view=""
              />}
            </div>
            {Boolean(children) && (
              <div data-slot="search-view-results" data-loom-search-view="">
                {children}
              </div>
            )}
          </div>
        </Content>
      </Root>
    </loom-sdk-slots>
  )
}
