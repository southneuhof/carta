import { DEFAULT_ALLOWED_OUTSIDE_SELECTORS } from '@southneuhof/loom-m3-core'
import type { ClassValue } from '@southneuhof/loom-m3-core'
import { bindPersistentLayer } from '@ui-sdk/core'
import { computed, inject, onScopeDispose, provide, ref, shallowRef, watch } from 'vue'
import type { Component, InjectionKey, Ref } from 'vue'
import { preserveOutsidePress } from './floating'
import type { FloatingInteractionProps } from './floating'

export interface ModalRootProps {
  open?: boolean
  defaultOpen?: boolean
  modal?: boolean
}

export interface ModalInteractionProps extends FloatingInteractionProps {
  closeOnOutsideClick?: boolean
  closeOnEscape?: boolean
}

export interface ModalPartProps {
  as?: string | Component
  asChild?: boolean
  class?: ClassValue
}

type ReadInteraction = () => ModalInteractionProps

interface ModalContext {
  modal: Readonly<Ref<boolean>>
  register: (read: ReadInteraction) => () => void
}

const modalContext: InjectionKey<ModalContext> = Symbol('loom-m3-modal')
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

export function provideModal(props: ModalRootProps, emitOpen: (open: boolean) => void) {
  const localOpen = ref(props.defaultOpen ?? false)
  const open = computed(() => props.open ?? localOpen.value)
  const interaction = shallowRef<ReadInteraction>()
  const modal = computed(() => props.modal !== false)

  provide(modalContext, {
    modal,
    register(read) {
      interaction.value = read
      return () => {
        if (interaction.value === read) interaction.value = undefined
      }
    },
  })

  function setOpen(value: boolean) {
    if (open.value === value) return
    if (props.open === undefined) localOpen.value = value
    emitOpen(value)
  }

  function onOpenChange(value: boolean, details: { reason?: string; event?: Event; cancel: () => void }) {
    if (value) return
    const policy = interaction.value?.()
    if (details.reason === 'escape-key' && policy?.closeOnEscape === false
      || details.reason === 'outside-press' && policy?.closeOnOutsideClick === false) {
      details.cancel()
      return
    }
    preserveOutsidePress(details, policy?.preserveOutsideInteraction)
  }

  const preserve = computed(() => interaction.value?.().preserveOutsideInteraction)

  function persistentElements() {
    const selectors = preserve.value === true ? DEFAULT_ALLOWED_OUTSIDE_SELECTORS : preserve.value
    return selectors ? selectors.flatMap(selector => Array.from(document.querySelectorAll(selector))) : []
  }

  watch([open, modal, preserve], ([active, modal, preserve], _, cleanup) => {
    if (!active || !modal || !preserve || typeof document === 'undefined') return
    const selectors = preserve === true
      ? DEFAULT_ALLOWED_OUTSIDE_SELECTORS.filter(selector => !selector.startsWith('[data-slot='))
      : preserve
    const selector = selectors.join(', ')
    if (!selector) return

    const original = new Set(document.querySelectorAll(selector))
    const releases = new Map<Element, () => void>()
    const observer = new MutationObserver(mutations => {
      for (const { addedNodes } of mutations) {
        for (const node of addedNodes) {
          if (!(node instanceof Element) || !node.isConnected) continue
          const matches = [...node.querySelectorAll(selector)]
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
    observer.observe(document.body, { childList: true, subtree: true })
    cleanup(() => {
      observer.disconnect()
      releases.forEach(release => release())
    })
  }, { flush: 'post' })

  return { open, setOpen, close: () => setOpen(false), onOpenChange, persistentElements }
}

export function useModalSurface(read: ReadInteraction) {
  const context = inject(modalContext)
  if (!context) throw new Error('Use modal content inside Dialog or Sheet.')
  onScopeDispose(context.register(read))
  return context.modal
}
