import './ComboboxInput.css'
import { type HTMLAttributes } from '../lib/parts'
export interface ComboboxInputProps extends HTMLAttributes<'input', 'modelValue' | 'ariaLabel' | 'autoFocus'> {
  modelValue?: string
  ariaLabel?: string
  autoFocus?: boolean
}

export function ComboboxInput(props: ComboboxInputProps) {
  const {
    value,
    modelValue = value,
    ariaLabel,
    'aria-label': ariaLabelAttribute = ariaLabel,
    autoFocus,
    ...attributes
  } = props
  return (
    <ui-combobox-input data-loom-combobox-input="">
      <input
        {...attributes}
        defaultValue={modelValue}
        autoFocus={autoFocus}
        aria-label={ariaLabelAttribute}
        data-slot="combobox-input"
        data-loom-combobox-input=""
      />
    </ui-combobox-input>
  )
}
