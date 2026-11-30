import { type ReactNode } from 'react'
import type { AppBarVariant } from '@southneuhof/loom-m3-core'
import { bindAppBarScroll } from '@southneuhof/loom-m3-core/dom/app-bar.ts'
import { type HTMLAttributes, useBinding } from '../lib/parts'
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
  const binding = useBinding(bindAppBarScroll)
  const { variant = 'small', ...attributes } = props
  return (
    <header {...attributes} data-slot="app-bar" data-variant={variant} ref={binding}>
      {Boolean(navigation) && <div data-slot="app-bar-navigation">{navigation}</div>}
      {variant === 'search' && Boolean(search) ? (
        <div data-slot="app-bar-search">{search}</div>
      ) : (
        <div data-slot="app-bar-heading">
          {(title || Boolean(title)) && <div data-slot="app-bar-title">{title ?? <>{title}</>}</div>}
          {(subtitle || Boolean(subtitle)) && (
            <div data-slot="app-bar-subtitle">{subtitle ?? <>{subtitle}</>}</div>
          )}
        </div>
      )}
      {Boolean(actions) && <div data-slot="app-bar-actions">{actions}</div>}
    </header>
  )
}
