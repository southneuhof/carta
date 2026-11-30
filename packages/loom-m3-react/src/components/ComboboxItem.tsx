import { type ReactNode } from 'react'
import { ComboboxItemIndicator } from './ComboboxItemIndicator'
import { type HTMLAttributes, useRipple } from '../lib/parts'
export interface ComboboxItemProps extends HTMLAttributes<
  'div',
  'value' | 'textValue' | 'disabled' | 'children' | 'indicator'
> {
  value: string
  textValue?: string
  disabled?: boolean

  children?: ReactNode
  indicator?: ReactNode
}

export function ComboboxItem({ children, indicator, ...props }: ComboboxItemProps) {
  useRipple()
  const { textValue, ...attributes } = props
  return (
    <ui-combobox-item {...attributes} data-slot="combobox-item" label={textValue}>
      <span data-slot="combobox-item-text">{children}</span>
      <ComboboxItemIndicator>
        {indicator ?? (
          <>
            <svg
              data-slot="combobox-item-check"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="m5 12 4 4 10-10" />
            </svg>
          </>
        )}
      </ComboboxItemIndicator>
    </ui-combobox-item>
  )
}
