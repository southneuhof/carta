import type { HTMLAttributes, PolymorphicAttributes } from './attributes'
import type { PrimitiveOptions } from './Primitive'

type ButtonAttributes = PolymorphicAttributes<'button', 'disabled'>

export type ActionAttributes = ButtonAttributes & Omit<HTMLAttributes<'a'>, keyof ButtonAttributes | 'href'> & PrimitiveOptions & {
  commandFor?: string
  command?: string
  href?: string
  disabled?: boolean
}
