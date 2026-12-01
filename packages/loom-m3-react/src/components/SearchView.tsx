import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { animateMenuItems, bindDockedSearch, isDockedSearchInteraction, type SearchViewVariant } from '@southneuhof/loom-m3-core'
import { POPOVER_SIDE_OFFSET } from '@southneuhof/loom-m3-core/contracts'
import { shouldPreventSearchTriggerLink } from '@southneuhof/loom-m3-core/dom/search-bar'
import { arrowBack, search as searchIcon } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@ui-sdk/react/dialog'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover'
import { mergeProps } from '@ui-sdk/react/primitive'
import { Icon } from '../lib/CloseIcon'
import { FloatingSurface } from '../lib/FloatingSurface'
import { Primitive } from '../lib/Primitive'
import type { HTMLAttributes } from '../lib/attributes'
import { useRipple } from '../lib/useRipple'
import { useValue } from '../lib/useValue'
import { SearchBar } from './SearchBar'

export interface SearchViewProps extends HTMLAttributes<'div', 'onSubmit' | 'children' | 'defaultValue'> {
  variant?: SearchViewVariant
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  placeholder?: string
  ariaLabel?: string
  triggerLabel?: string
  closeLabel?: string
  clearable?: boolean
  disabled?: boolean
  name?: string
  value?: string
  modelValue?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSubmit?: (value: string) => void
  onClear?: () => void
  search?: ReactNode
  form?: string
  required?: boolean
  trigger?: ReactNode
  trailing?: ReactNode
  clearIcon?: ReactNode
  children?: ReactNode | ((scope: { query: string }) => ReactNode)
}

export function SearchView({
  trigger, trailing, clearIcon, children, variant = 'docked', open, defaultOpen = false, onOpenChange, placeholder = 'Search',
  ariaLabel = 'Search', triggerLabel = 'Search', closeLabel = 'Close search', clearable = true, disabled, name, value,
  modelValue, defaultValue = '', onValueChange, onSubmit, onClear, search, form, required, className, style, id, onTransitionRun,
  'aria-label': ariaLabelAttribute, 'aria-labelledby': labelledBy, ...props
}: SearchViewProps) {
  const uid = useId()
  const docked = variant === 'docked'
  const inline = docked && trigger == null
  const anchorId = `m3-search-anchor-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const resultsId = id ?? `${anchorId}-results`
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null)
  const [shown, setOpen] = useValue(open, defaultOpen, onOpenChange)
  const [query, setQuery] = useValue(modelValue ?? value, defaultValue, onValueChange)
  const Root = docked ? Popover : Dialog
  const Trigger = docked ? PopoverTrigger : DialogTrigger
  const Content = docked ? PopoverContent : DialogContent
  const Close = docked ? PopoverClose : DialogClose
  const label = ariaLabelAttribute ?? ariaLabel
  useRipple()

  const updateOpen = useRef(setOpen)
  useLayoutEffect(() => { updateOpen.current = setOpen }, [setOpen])
  useEffect(() => {
    if (anchor) return bindDockedSearch(anchor, next => updateOpen.current(next))
  }, [anchor])

  const field = search ?? <SearchBar placeholder={placeholder} ariaLabel={label} aria-controls={inline ? resultsId : undefined}
    clearable={clearable} disabled={disabled} name={name} modelValue={query} onValueChange={setQuery} onSubmit={onSubmit}
    onClear={onClear} form={form} required={required} trailing={trailing} clearIcon={clearIcon} />
  const closeButton = <button type="button" data-search-view-dismiss={inline ? '' : undefined} data-slot="search-view-close"
    data-m3-action="search-view-close" className="m3-state-layer m3-focus-ring" aria-label={closeLabel}>
    <Icon icon={arrowBack} width="24" height="24" aria-hidden="true" />
  </button>

  return (
    <Root open={shown} modal={!docked} closeOnOutsidePress
      onOpenChange={(next, details) => {
        if (!next && inline && isDockedSearchInteraction(anchor, details.reason, details.event)) details.cancel()
        else setOpen(next)
      }}>
      {inline ? <div id={anchorId} ref={setAnchor} data-search-anchor="" data-search-open={shown || undefined}>
        {field}{closeButton}
      </div> : (
        <Trigger disabled={disabled} render={bindings => (
          <Primitive {...bindings} as="button" asChild={trigger != null}
            data-slot={trigger == null ? 'search-view-trigger' : undefined}
            data-m3-action={trigger == null ? 'search-view-trigger' : undefined}
            className={trigger == null ? 'm3-state-layer m3-focus-ring' : undefined}
            onClick={(event: React.MouseEvent) => {
              const preventLink = shouldPreventSearchTriggerLink(event.nativeEvent)
              bindings.onClick?.(event)
              if (preventLink) event.preventDefault()
            }}>
            {trigger ?? <><Icon icon={searchIcon} width="24" height="24" aria-hidden="true" />{triggerLabel}</>}
          </Primitive>
        )} />
      )}
      <Content {...props} {...(docked ? { align: 'start', sideOffset: POPOVER_SIDE_OFFSET, anchor: inline ? anchor : undefined } : {})}
        id={inline ? resultsId : id} initialFocus={inline ? 'none' : '[data-slot="search-bar-input"]'}
        finalFocus={inline ? 'none' : 'trigger'} aria-label={label} aria-labelledby={labelledBy}
        onTransitionRun={event => {
          onTransitionRun?.(event)
          if (docked) animateMenuItems(event.nativeEvent)
        }} render={(bindings: Record<string, unknown>) => {
          const view = <div data-slot="search-view" data-variant={variant} className={cn(className)} style={docked ? style : undefined}>
            {!inline && <div data-slot="search-view-header">
              <Close render={(closeBindings: Record<string, unknown>) => <Primitive {...closeBindings} asChild>{closeButton}</Primitive>} />
              {field}
            </div>}
            {children != null && <div data-slot="search-view-results">{typeof children === 'function' ? children({ query }) : children}</div>}
          </div>

          return docked ? <div {...bindings} aria-label={label} aria-labelledby={labelledBy} data-slot="popover-content"
            data-menu-shadow="" data-search-view-frame="docked" data-search-view-inline={inline || undefined}>
            <FloatingSurface>{view}</FloatingSurface>
          </div> : <Primitive {...mergeProps(bindings, { style })} asChild aria-label={label} aria-labelledby={labelledBy}>{view}</Primitive>
        }} />
    </Root>
  )
}
