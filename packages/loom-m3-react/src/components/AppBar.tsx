import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { useCallback, type ReactNode } from 'react'
import type { AppBarVariant } from '@southneuhof/loom-m3-core'
import { bindAppBarScroll } from '@southneuhof/loom-m3-core/dom/app-bar'
import type { HTMLAttributes } from '../lib/attributes'
export interface AppBarProps extends HTMLAttributes<
  'header',
  'variant' | 'title' | 'subtitle' | 'navigation' | 'search' | 'actions'
> {
  variant?: AppBarVariant
  title?: ReactNode
  subtitle?: ReactNode

  navigation?: ReactNode
  search?: ReactNode
  actions?: ReactNode
}

export function AppBar({ navigation, search, title, subtitle, actions, ...props }: AppBarProps) {
  const { variant = 'small', className, ...attributes } = props
  const binding = useCallback((element: HTMLElement | null) => {
    if (element) return bindAppBarScroll(element)
  }, [variant])
  return (
    <header {...attributes} className={cn(className)} data-slot="app-bar" data-variant={variant} ref={binding}>
      {Boolean(navigation) && <div data-slot="app-bar-navigation">{navigation}</div>}
      {variant === 'search' && Boolean(search) ? (
        <div data-slot="app-bar-search">{search}</div>
      ) : (
        <div data-slot="app-bar-heading">
          {title != null && <div data-slot="app-bar-title">{title}</div>}
          {subtitle != null && (
            <div data-slot="app-bar-subtitle">{subtitle}</div>
          )}
        </div>
      )}
      {Boolean(actions) && <div data-slot="app-bar-actions">{actions}</div>}
    </header>
  )
}
