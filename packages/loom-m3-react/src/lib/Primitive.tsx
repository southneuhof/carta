import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { mergeProps } from '@ui-sdk/react/primitive'
import { Children, cloneElement, createElement, Fragment, isValidElement } from 'react'
import type { ElementType, ReactElement, ReactNode } from 'react'

export interface PrimitiveOptions {
  as?: string | Exclude<ElementType, string>
  asChild?: boolean
}

interface PrimitiveProps extends PrimitiveOptions {
  disableLink?: boolean
  children?: ReactNode
  [attribute: string]: unknown
}

function flatten(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap(child =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flatten(child.props.children)
      : [child],
  )
}

export function Primitive({ as = 'div', asChild, disableLink, children, ...attributes }: PrimitiveProps): ReactElement | null {
  if (!asChild && as !== 'template') return createElement(as, attributes, children)

  const nodes = flatten(children)
  const index = nodes.findIndex(isValidElement)
  const child = nodes[index]
  if (!isValidElement<Record<string, unknown>>(child)) return nodes.length ? <>{nodes}</> : null

  const bindings = mergeProps(attributes, child.props)
  if (typeof bindings.className === 'string') bindings.className = cn(bindings.className)
  if (attributes.onClickCapture) {
    bindings.onClickCapture = mergeProps(child.props, attributes).onClickCapture
  }
  if (disableLink && child.type === 'a') {
    const { attributes: disabled } = resolveActionAttributes({ as: 'a', disabled: true })
    Object.assign(bindings, {
      href: disabled.href,
      type: disabled.type,
      disabled: disabled.disabled,
      role: child.props.role ?? disabled.role,
      'aria-disabled': disabled['aria-disabled'],
      tabIndex: child.props.tabIndex ?? 0,
    })
  }
  const root = cloneElement(child, bindings)
  if (nodes.length === 1) return root
  nodes[index] = root
  return <>{nodes}</>
}
