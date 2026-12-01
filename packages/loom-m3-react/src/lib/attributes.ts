import type { ComponentPropsWithoutRef, CSSProperties, DOMAttributes, JSX } from 'react'

type DataValue = string | number | boolean | undefined
type DataAttributes = { [name: `data-${string}`]: DataValue }

export type HTMLAttributes<Tag extends keyof JSX.IntrinsicElements, Replaced extends PropertyKey = never> =
  Omit<ComponentPropsWithoutRef<Tag>, Replaced> & DataAttributes

export type PolymorphicAttributes<Tag extends keyof JSX.IntrinsicElements, Replaced extends PropertyKey = never> =
  Omit<HTMLAttributes<Tag, Replaced>, keyof DOMAttributes<HTMLElement>> & DOMAttributes<HTMLElement>

export type Style = CSSProperties & { [name: `--${string}`]: string | number | undefined }
