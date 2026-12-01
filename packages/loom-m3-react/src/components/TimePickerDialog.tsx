import { isValidElement, useLayoutEffect, useState, type ReactNode } from 'react'
import { normalizeTime } from '@southneuhof/loom-m3-core/time-picker'
import { useValue } from '../lib/useValue'
import type { ModalTeleport } from '../lib/modal'
import { Button, type ButtonProps } from './Button'
import { Dialog } from './Dialog'
import { DialogContent } from './DialogContent'
import { DialogFooter } from './DialogFooter'
import { DialogTitle } from './DialogTitle'
import { DialogTrigger } from './DialogTrigger'
import { TimePicker, type TimePickerProps } from './TimePicker'

export interface TimePickerDialogProps extends Omit<TimePickerProps, 'onCancel' | 'actions' | 'defaultMode' | 'onModeChange'> {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  teleport?: ModalTeleport
  cancelLabel?: string
  confirmLabel?: string
  onConfirm?: (value: string) => void
  onCancel?: () => void
  trigger?: ReactNode
}

export function TimePickerDialog({
  trigger, open, defaultOpen = false, onOpenChange, teleport, cancelLabel = 'Cancel', confirmLabel = 'OK', label = 'Select time',
  modelValue, defaultValue, onValueChange, onConfirm, onCancel, disabled, mode = 'dial', className, name, form, ...props
}: TimePickerDialogProps) {
  const [shown, setOpen] = useValue(open, defaultOpen, onOpenChange)
  const [value, setValue] = useValue<string | null>(modelValue, defaultValue ?? null, next => { if (next !== null) onValueChange?.(next) })
  const [draft, setDraft] = useState(() => normalizeTime(value ?? undefined))
  const [valid, setValid] = useState(true)
  const [activeMode, setActiveMode] = useState(mode)

  useLayoutEffect(() => {
    if (!shown) return
    setDraft(normalizeTime(value ?? undefined))
    setActiveMode(mode)
    setValid(true)
  }, [shown])

  function changeOpen(next: boolean) {
    if (!next && shown) onCancel?.()
    setOpen(next)
  }

  function confirm() {
    if (!valid || disabled) return
    setValue(draft)
    onConfirm?.(draft)
    setOpen(false)
  }

  const opener = isValidElement<ButtonProps>(trigger) && trigger.type === Button && trigger.props.variant === undefined
    && trigger.props['data-slot'] !== undefined
    ? <DialogTrigger disabled={disabled || trigger.props.disabled} data-slot={trigger.props['data-slot']} id={trigger.props.id}
        className={trigger.props.className} aria-label={trigger.props['aria-label']}>{trigger.props.children}</DialogTrigger>
    : isValidElement(trigger) && trigger.type === DialogTrigger ? trigger
    : trigger != null ? <DialogTrigger asChild={isValidElement(trigger)} disabled={disabled}>{trigger}</DialogTrigger>
    : <DialogTrigger disabled={disabled}>{label}</DialogTrigger>

  return (
    <Dialog open={shown} onOpenChange={changeOpen}>
      {name && <input type="hidden" name={name} form={form} value={value ?? ''} disabled={disabled} />}
      {opener}
      <DialogContent data-picker="time" teleport={teleport} className={className}>
        <DialogTitle className="sr-only">{label}</DialogTitle>
        <TimePicker {...props} modelValue={draft} onValueChange={setDraft} mode={activeMode} onModeChange={setActiveMode}
          disabled={disabled} onValidChange={setValid} actions={
            <DialogFooter>
              <Button variant="text" onClick={() => changeOpen(false)}>{cancelLabel}</Button>
              <Button variant="text" disabled={!valid || disabled} onClick={confirm}>{confirmLabel}</Button>
            </DialogFooter>
          } />
      </DialogContent>
    </Dialog>
  )
}
