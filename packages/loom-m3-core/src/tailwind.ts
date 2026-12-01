import { twMerge } from 'tailwind-merge'
import { cn as joinClasses, type ClassValue } from './cn.js'

export type { ClassValue } from './cn.js'

export function twCn(...inputs: ClassValue[]): string {
  return twMerge(joinClasses(...inputs))
}

export { twCn as cn }
