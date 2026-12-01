import type { ActionTone } from '@southneuhof/loom-m3-core'
import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { Button } from '@ui-sdk/react/button'
import { mergeProps } from '@ui-sdk/react/primitive'
import { useCallback, useState, type Ref, type MouseEvent } from 'react'
import type { ActionAttributes } from './action-attributes'
import { Primitive } from './Primitive'
import { useRipple } from './useRipple'

interface ActionControlProps extends ActionAttributes {
  slotName: 'button' | 'icon-button' | 'fab' | 'navigation-rail-item' | 'navigation-bar-item'
  tone?: ActionTone
  ref?: Ref<HTMLButtonElement>
}

export function ActionControl({
  as, asChild, disabled, href, type = 'button', tone, slotName, children, role,
  'aria-disabled': ariaDisabled, 'data-tone': dataTone, onClickCapture, commandFor, className, ...props
}: ActionControlProps) {
  useRipple()
  const [isLink, setIsLink] = useState(false)
  const readElement = useCallback((element: HTMLElement | null) => {
    setIsLink(element instanceof HTMLAnchorElement && element.hasAttribute('href'))
  }, [])
  const action = resolveActionAttributes({ as, disabled, href, type, tone, role, ariaDisabled })
  const childHost = asChild || action.tag === 'template'

  function capture(event: MouseEvent<HTMLElement>) {
    if (disabled) {
      event.preventDefault()
      event.stopPropagation()
      event.nativeEvent.stopImmediatePropagation()
      return
    }
    onClickCapture?.(event)
  }

  return (
    <Button
      {...props}
      className={cn(className)}
      disabled={disabled}
      focusableWhenDisabled={isLink}
      type={type}
      render={bindings => (
        <Primitive
          {...bindings}
          {...(!childHost && typeof action.tag === 'string' ? {
            href: action.attributes.href,
            type: action.attributes.type,
            disabled: action.tag === 'button' ? action.attributes.disabled ?? bindings.disabled : undefined,
            role: action.attributes.role ?? bindings.role,
            'aria-disabled': action.attributes['aria-disabled'] ?? bindings['aria-disabled'],
          } : {})}
          as={action.tag}
          asChild={asChild}
          disableLink={disabled}
          data-tone={tone === undefined ? dataTone : action.attributes['data-tone']}
          data-slot={slotName}
          commandFor={commandFor}
          data-m3-action={slotName}
          ref={mergeProps(bindings, { ref: readElement }).ref}
          onClickCapture={capture}
        >
          {children}
        </Primitive>
      )}
    />
  )
}
