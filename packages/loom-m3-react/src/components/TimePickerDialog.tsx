import { type ComponentProps, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import { TimePicker } from './TimePicker'
import './TimePickerDialog.css'
import { useWebParts } from '../lib/parts'
import { isBoolean, useNativeValues, useWebValue, type WebValueChangeHandler } from '../lib/use-web-value'

export interface TimePickerDialogProps extends Omit<ComponentProps<typeof TimePicker>, 'onCancel'> {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: WebValueChangeHandler<boolean>
  cancelLabel?: string
  confirmLabel?: string
  onConfirm?: (value: string) => void
  onCancel?: () => void

  trigger?: ReactNode
}
async function register() {
  await import('@southneuhof/loom-m3-core/dom/time-picker-dialog.ts')
}
export function TimePickerDialog({ trigger, ...props }: TimePickerDialogProps) {
  const reactId = useId()
  useWebParts(register)
  const {
    open,
    defaultOpen,
    onOpenChange,
    cancelLabel = 'Cancel',
    confirmLabel = 'OK',
    name,
    form,
    label = 'Select time',
    onValueChange,
    onConfirm,
    onCancel,
    modelValue,
    defaultValue = '00:00',
    id = `m3-time-dialog-${reactId}`,
    disabled,
    value,
    min,
    max,
    required,
    step,
    ...attributes
  } = props
  const host = useRef<HTMLElement>(null)
  useWebValue(host, 'open', open, onOpenChange, isBoolean)
  const controlled = modelValue === undefined ? (typeof value === 'string' ? value : undefined) : modelValue ?? ''
  const initial = controlled ?? defaultValue
  const timeStep = step ?? (initial.length < 8 ? undefined : initial.length === 8 ? 1 : 'any')
  useNativeValues(host, '[data-time-committed] input[type="time"]', controlled === undefined ? undefined : [controlled],
    ([field]) => {
      if (field?.validity.valid) onValueChange?.(field.value)
    })
  const fieldId = `${id}-value`
  return (
    <loom-time-picker-dialog
      ref={host}
      data-slot="time-picker-dialog"
      onconfirm={(event: CustomEvent<{ value: string }>) => onConfirm?.(event.detail.value)}
      oncancel={onCancel}
      data-default-open={(open ?? defaultOpen) ? '' : undefined}
      data-loom-time-picker-dialog=""
    >
      <div className="time-picker-trigger" hidden data-loom-time-picker-dialog="">
        {trigger ?? (
          <>
            <Button
              commandFor={id}
              command="show-modal"
              aria-haspopup="dialog"
              disabled={disabled}
              data-loom-time-picker-dialog=""
            >
              {label}
            </Button>
          </>
        )}
      </div>
      <div data-time-committed="" data-loom-time-picker-dialog="">
        <label htmlFor={fieldId} data-loom-time-picker-dialog="">
          {label}
        </label>
        <input
          id={fieldId}
          type="time"
          name={name}
          form={form}
          defaultValue={initial}
          min={min}
          max={max}
          step={timeStep}
          required={required}
          disabled={disabled}
          readOnly={attributes.readOnly}
          data-loom-time-picker-dialog=""
        />
      </div>
      <dialog
        id={id}
        aria-label={label}
        data-slot="dialog-content"
        data-variant="basic"
        data-picker="time"
        data-loom-time-picker-dialog=""
      >
        <TimePicker
          {...attributes}
          defaultValue={initial}
          label={label}
          disabled={disabled}
          min={min}
          max={max}
          step={timeStep}
          required
          form=""
          actions={
            <>
              <Button
                variant="text"
                commandFor={id}
                command="close"
                data-time-cancel=""
                data-loom-time-picker-dialog=""
              >
                {cancelLabel}
              </Button>
              <Button variant="text" data-time-confirm="" disabled={disabled} data-loom-time-picker-dialog="">
                {confirmLabel}
              </Button>
            </>
          }
          data-loom-time-picker-dialog=""
        />
      </dialog>
    </loom-time-picker-dialog>
  )
}
