import { DEFAULT_ALLOWED_OUTSIDE_SELECTORS } from '@southneuhof/loom-m3-core'
import { bindPersistentLayer } from '@ui-sdk/core'
import type { DialogOpenChangeDetails } from '@ui-sdk/react/dialog'
import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import { preserveOutsidePress, type FloatingInteractionProps } from './floating'
import { useValue } from './useValue'

export interface ModalRootProps {
  open?: boolean
  defaultOpen?: boolean
  modal?: boolean
  onOpenChange?: (open: boolean) => void
}

export interface ModalInteractionProps extends FloatingInteractionProps {
  closeOnOutsideClick?: boolean
  closeOnEscape?: boolean
}

export type ModalTeleport = boolean | string | HTMLElement

interface ModalPolicy extends ModalInteractionProps {
  teleport?: ModalTeleport
}

export const ModalContext = createContext<{
  modal: boolean
  register: (policy: ModalPolicy | undefined) => void
} | null>(null)

const dynamicLayers = new WeakMap<Element, { count: number; release: () => void }>()

function keepDynamicLayer(element: Element) {
  const layer = dynamicLayers.get(element) ?? { count: 0, release: bindPersistentLayer(element) }
  dynamicLayers.set(element, layer)
  layer.count++
  return () => {
    if (--layer.count === 0) {
      layer.release()
      dynamicLayers.delete(element)
    }
  }
}

export function useModal({ open, defaultOpen = false, modal = true, onOpenChange }: ModalRootProps) {
  const [shown, setOpen] = useValue(open, defaultOpen, onOpenChange)
  const [policy, register] = useState<ModalPolicy>()
  const [container, setContainer] = useState<Element | null>(null)
  const preserve = policy?.preserveOutsideInteraction
  const teleport = policy?.teleport ?? true

  useLayoutEffect(() => {
    setContainer(teleport === false ? null : typeof teleport === 'string'
      ? document.querySelector(teleport) : teleport === true ? document.body : teleport)
  }, [teleport])

  useEffect(() => {
    if (!shown || !modal || !preserve || preserve === true) return
    const doc = container?.ownerDocument ?? document
    const selector = preserve.filter(item => !DEFAULT_ALLOWED_OUTSIDE_SELECTORS.includes(item)).join(', ')
    if (!selector) return

    const original = new Set(doc.querySelectorAll(selector))
    const releases = new Map<Element, () => void>()
    const observer = new MutationObserver(mutations => {
      for (const { addedNodes } of mutations) {
        for (const node of addedNodes) {
          if (!(node instanceof Element) || !node.isConnected) continue
          const matches = Array.from(node.querySelectorAll(selector))
          if (node.matches(selector)) matches.unshift(node)
          for (const element of matches) {
            if (!original.has(element) && !releases.has(element)) releases.set(element, keepDynamicLayer(element))
          }
        }
      }
      releases.forEach((release, element) => {
        if (element.isConnected) return
        release()
        releases.delete(element)
      })
    })
    observer.observe(doc.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      releases.forEach(release => release())
    }
  }, [shown, modal, preserve, container])

  function change(next: boolean, details: DialogOpenChangeDetails) {
    if (!next) {
      if (details.reason === 'escape-key' && policy?.closeOnEscape === false
        || details.reason === 'outside-press' && policy?.closeOnOutsideClick === false) {
        details.cancel()
        return
      }
      if (preserveOutsidePress(details, preserve)) return
    }
    setOpen(next)
  }

  return {
    context: { modal, register },
    props: {
      open: shown,
      modal,
      container,
      closeOnOutsidePress: true,
      onOpenChange: change,
      persistentElements: preserve === true ? [...DEFAULT_ALLOWED_OUTSIDE_SELECTORS] : preserve ? [...preserve] : undefined,
    },
    setOpen,
  }
}

export function useModalSurface({ closeOnEscape, closeOnOutsideClick, preserveOutsideInteraction, teleport }: ModalPolicy) {
  const context = useContext(ModalContext)
  if (!context) throw new Error('Use modal content inside Dialog or Sheet.')
  const { register } = context
  useLayoutEffect(() => {
    register({ closeOnEscape, closeOnOutsideClick, preserveOutsideInteraction, teleport })
    return () => register(undefined)
  }, [register, closeOnEscape, closeOnOutsideClick, preserveOutsideInteraction, teleport])
  return context.modal
}
