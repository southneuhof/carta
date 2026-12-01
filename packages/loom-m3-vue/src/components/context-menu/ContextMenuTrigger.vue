<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ContextMenuTriggerProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuContextTrigger as Root } from '@ui-sdk/vue/menu'
import { inject, mergeProps, onScopeDispose } from 'vue'
import { asHTMLElement } from '../../lib/floating'
import { menuContext } from '../menu/context'
import Primitive from '../../lib/Primitive.vue'
import { contextMenuDelay } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuTriggerProps>(), { as: 'div' })

const context = inject(menuContext)
const pressDelay = inject(contextMenuDelay)
let cancelHold: (() => void) | undefined

function startHold(event: PointerEvent) {
  if (!pressDelay || props.disabled || event.defaultPrevented || !event.isPrimary || event.button !== 0) return
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
  const target = event.currentTarget
  if (!(target instanceof HTMLElement)) return
  const view = target.ownerDocument.defaultView
  if (!view) return

  event.preventDefault()
  cancelHold?.()
  const { clientX, clientY, pointerId, pointerType } = event
  const listeners = new AbortController()
  const timer = view.setTimeout(() => {
    cancelHold?.()
    if (props.disabled) return
    target.dispatchEvent(new PointerEvent('contextmenu', {
      bubbles: true, cancelable: true, composed: true, button: 2,
      clientX, clientY, pointerId, pointerType, isPrimary: true,
    }))
  }, pressDelay())

  cancelHold = () => {
    view.clearTimeout(timer)
    listeners.abort()
    cancelHold = undefined
  }

  const options = { signal: listeners.signal }
  const cancelOnRelease = (release: PointerEvent) => {
    if (release.pointerId === pointerId) cancelHold?.()
  }
  target.ownerDocument.addEventListener('pointerup', cancelOnRelease, options)
  target.ownerDocument.addEventListener('pointercancel', cancelOnRelease, options)
  target.ownerDocument.addEventListener('pointermove', move => {
    if (move.pointerId === pointerId && Math.hypot(move.clientX - clientX, move.clientY - clientY) > 10) {
      cancelHold?.()
    }
  }, options)
  view.addEventListener('blur', () => cancelHold?.(), options)
}

function preventEarlyContextMenu(event: PointerEvent) {
  if (!cancelHold || (event.pointerType !== 'touch' && event.pointerType !== 'pen')) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

onScopeDispose(() => cancelHold?.())

function setTrigger(value: unknown) {
  if (context) context.trigger.value = asHTMLElement(value)
}
</script>

<template>
  <Root :disabled="disabled">
    <template #render="{ props: bindings, state }">
      <Primitive
        :ref="setTrigger"
        v-bind="mergeProps(bindings, { dir: context?.direction() }, $attrs, {
          onPointerdownCapture: startHold,
          onContextmenuCapture: preventEarlyContextMenu,
        })"
        :as="as"
        :as-child="asChild"
        :data-slot="$attrs['data-slot'] ?? 'context-menu-trigger'"
        :data-state="state.open ? 'open' : 'closed'"
        :class="cn(props.class)"
      >
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
