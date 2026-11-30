import { type HTMLAttributes } from '../lib/parts'
export interface ComboboxSeparatorProps extends HTMLAttributes<'div'> {}

export function ComboboxSeparator(props: ComboboxSeparatorProps) {
  return <ui-combobox-separator {...props} data-slot="combobox-separator" />
}
