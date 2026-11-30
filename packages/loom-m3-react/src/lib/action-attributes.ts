import type { HTMLAttributes, PolymorphicAttributes } from './parts'

type ButtonAttributes = PolymorphicAttributes<'button', 'disabled'>

export type ActionAttributes = ButtonAttributes & Omit<HTMLAttributes<'a'>, keyof ButtonAttributes | 'href'> & {
  commandFor?: string
  command?: string
  href?: string
  disabled?: boolean
}
