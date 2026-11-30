import type { HTMLAttributes } from 'astro/types'

type ButtonAttributes = Omit<HTMLAttributes<'button'>, 'disabled'>

export type ActionAttributes = ButtonAttributes & Omit<HTMLAttributes<'a'>, keyof ButtonAttributes | 'href'> & {
  href?: string
  disabled?: boolean
}
