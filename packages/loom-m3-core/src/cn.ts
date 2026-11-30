import { twMerge } from 'tailwind-merge'

export type ClassValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ClassValue[]
  | Record<string, boolean | null | undefined>

export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = []

  function collect(input: ClassValue): void {
    if (!input) return

    if (typeof input === 'string' || typeof input === 'number') {
      classes.push(String(input))
    } else if (Array.isArray(input)) {
      input.forEach(collect)
    } else if (typeof input === 'object') {
      for (const [name, enabled] of Object.entries(input)) {
        if (enabled) classes.push(name)
      }
    }
  }

  inputs.forEach(collect)
  return twMerge(classes.join(' '))
}
