import { type ComponentProps, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { DialogClose } from './DialogClose'
import { DialogContent } from './DialogContent'
import { DialogFooter } from './DialogFooter'
import { TimePicker } from './TimePicker'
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
  const { defineTimePickerDialog } = await import('@southneuhof/loom-m3-web/time-picker-dialog')
  await defineTimePickerDialog()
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
    >
      <div data-time-committed="">
        <label htmlFor={fieldId}>{label}</label>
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
        />
      </div>
      <Dialog>
        <div hidden data-time-trigger="">
          <ui-dialog-trigger disabled={disabled}>
            {trigger ?? <Button disabled={disabled}>{label}</Button>}
          </ui-dialog-trigger>
        </div>
        <DialogContent id={id} aria-label={label} data-picker="time">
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
              <DialogFooter>
                <DialogClose>{cancelLabel}</DialogClose>
                <Button variant="text" data-time-confirm="" disabled={disabled}>
                  {confirmLabel}
                </Button>
              </DialogFooter>
            }
          />
        </DialogContent>
      </Dialog>
    </loom-time-picker-dialog>
  )
}
