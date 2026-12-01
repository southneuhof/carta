import { close, type SvgIcon } from '@southneuhof/loom-m3-core/icons'
import type { HTMLAttributes } from './attributes'

export function Icon({ icon, glyphSlot, ...attributes }: HTMLAttributes<'svg'> & {
  icon: SvgIcon
  glyphSlot?: string
}) {
  const { 'stroke-width': strokeWidth, 'stroke-linecap': strokeLinecap, 'stroke-linejoin': strokeLinejoin, ...svg } = icon.svg
  return (
    <svg {...svg} strokeWidth={strokeWidth} strokeLinecap={strokeLinecap} strokeLinejoin={strokeLinejoin} {...attributes}>
      <path {...icon.path} data-slot={glyphSlot} />
    </svg>
  )
}

export function CloseIcon(props: HTMLAttributes<'svg'> & { glyphSlot?: string }) {
  return <Icon icon={close} aria-hidden="true" {...props} />
}
