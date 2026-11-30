import { type ReactNode } from 'react'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface AccordionTriggerProps extends HTMLAttributes<
  'button',
  'heading' | 'leading' | 'children' | 'icon'
> {
  heading?: 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

  leading?: ReactNode
  children?: ReactNode
  icon?: ReactNode
}

export function AccordionTrigger({ leading, children, icon, ...props }: AccordionTriggerProps) {
  useRipple()
  const { heading: Heading = 'h3', ...attributes } = props
  return (
    <ui-accordion-header>
      <Heading data-slot="accordion-header">
        <ui-accordion-trigger>
          <button {...attributes} type="button" data-slot="accordion-trigger">
            {Boolean(leading) && (
              <span data-slot="accordion-trigger-leading" aria-hidden="true">
                {leading}
              </span>
            )}
            <span data-slot="accordion-trigger-label">{children}</span>
            <span data-slot="accordion-trigger-icon" aria-hidden="true">
              {icon ?? (
                <>
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                    <path
                      transform="translate(0 24) scale(.025)"
                      d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z"
                    />
                  </svg>
                </>
              )}
            </span>
          </button>
        </ui-accordion-trigger>
      </Heading>
    </ui-accordion-header>
  )
}
