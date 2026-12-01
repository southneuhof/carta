import { useId, type ReactNode, type MouseEvent } from 'react'
import '@southneuhof/loom-m3-web/styles.css'
import type { SearchViewVariant } from '@southneuhof/loom-m3-core'
import { PopoverContent } from './PopoverContent'
import { SearchBar } from './SearchBar'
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
  await Promise.all([
    import('@southneuhof/loom-m3-web/sdk-slots').then(({ defineSdkSlots }) => defineSdkSlots()),
    import('@ui-sdk/web/dialog'),
    import('@southneuhof/loom-m3-web/search-view').then(({ defineDockedSearch }) => defineDockedSearch()),
  ])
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
  const inlineDocked = docked && !trigger
  const anchorId = `m3-search-anchor-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const resultsId = `${anchorId}-results`
  const Root = docked ? 'ui-popover' : 'ui-dialog'
  const Trigger = docked ? 'ui-popover-trigger' : 'ui-dialog-trigger'
  const Content = docked ? PopoverContent : 'ui-dialog-content'
  const Close = docked ? 'ui-popover-close' : 'ui-dialog-close'
  const label = ariaLabelAttribute ?? ariaLabel
  const labelId = labelledBy ?? `m3-search-view-${reactId}`
  function preventFallback(event: MouseEvent) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.target instanceof Element && event.target.closest('a[href]')) event.preventDefault()
  }
  const searchField = search ?? (
    <SearchBar
        placeholder={placeholder}
        ariaLabel={label}
      aria-controls={inlineDocked ? resultsId : undefined}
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
      />
  )
  const closeButton = (
    <button
        type="button"
      data-search-view-dismiss={inlineDocked ? '' : undefined}
        data-slot="search-view-close"
        data-m3-action="search-view-close"
        className="m3-state-layer m3-focus-ring"
        aria-label={closeLabel}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m12 5-7 7 7 7M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
  )
  return (
    <loom-sdk-slots>
      <Root default-open={defaultOpen}>
        {inlineDocked ? (
          <loom-docked-search id={anchorId} data-search-anchor="" data-search-open={defaultOpen ? '' : undefined}>
            {searchField}
            {closeButton}
          </loom-docked-search>
        ) : (
          <Trigger
            disabled={disabled}
            data-search-view-trigger=""
            onClick={preventFallback}
          >
            {trigger ?? (
              <>
                <button
                  type="button"
                  data-slot="search-view-trigger"
                  data-m3-action="search-view-trigger"
                  className="m3-state-layer m3-focus-ring"
                  disabled={disabled}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="10.5"
                      cy="10.5"
                      r="5.5"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="m15 15 5 5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  {triggerLabel}
                </button>
              </>
            )}
          </Trigger>
        )}
        <Content
          {...attributes}
          {...(inlineDocked ? { id: resultsId, anchor: '#' + anchorId } : {})}
          data-slot={docked ? 'popover-content' : 'dialog-content'}
          data-variant={docked ? undefined : 'fullscreen'}
          data-search-view-frame={variant}
          data-search-view-inline={inlineDocked ? '' : undefined}
          aria-label={label}
          aria-labelledby={labelId}
          align={docked ? 'start' : undefined}
          side-offset={docked ? 4 : undefined}
          initial-focus={inlineDocked ? 'none' : '[data-slot="search-bar-input"]'}
          final-focus={inlineDocked ? 'none' : 'trigger'}
          keep-mounted
          hidden
        >
          <div
            data-slot="search-view"
            data-variant={variant}
            className={className}
            style={style}
          >
            {!labelledBy && <span id={labelId} hidden>{label}</span>}
            {!inlineDocked && <div data-slot="search-view-header">
              <Close>
                {closeButton}
              </Close>
              {searchField}
            </div>}
            {Boolean(children) && (
              <div data-slot="search-view-results">
                {children}
              </div>
            )}
          </div>
        </Content>
      </Root>
    </loom-sdk-slots>
  )
}
