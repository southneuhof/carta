import type { HTMLAttributes } from '../lib/parts'

export function SelectGroup(props: HTMLAttributes<'div'>) {
  return <ui-select-group {...props} data-slot="select-group" />
}

export function SelectLabel(props: HTMLAttributes<'div'>) {
  return <ui-select-group-label {...props} data-slot="select-label" />
}

export function SelectSeparator(props: HTMLAttributes<'div'>) {
  return <div {...props} data-slot="select-separator" role="separator" />
}

export interface SelectValueProps extends HTMLAttributes<'span'> {
  placeholder?: string
}

export function SelectValue({ children, ...props }: SelectValueProps) {
  return <ui-select-value {...props} data-slot="select-value">{children}</ui-select-value>
}
