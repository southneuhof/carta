<script lang="ts">
export interface MenuProps {
  open?: boolean
  defaultOpen?: boolean
  dir?: 'ltr' | 'rtl'
  modal?: boolean
}
</script>

<script setup lang="ts">
import { createMenuController } from '@ui-sdk/core/menu'
import type { MenuOpenChangeReason } from '@ui-sdk/core/menu'
import type { ChangeDetails } from '@ui-sdk/core'
import { Menu as Root } from '@ui-sdk/vue/menu'
import { computed, provide, shallowRef } from 'vue'
import { preserveOutsidePress } from '../../lib/floating'
import { menuContext } from './context'
import type { MenuInteraction } from './context'

const props = withDefaults(defineProps<MenuProps>(), {
  open: undefined,
  modal: undefined,
})
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const controller = createMenuController()
const trigger = shallowRef<HTMLElement | null>(null)
const interaction = shallowRef<MenuInteraction | null>(null)
const interactiveOutside = computed(() => Boolean(interaction.value?.preserveOutsideInteraction) || interaction.value?.autoFocusOnOpen === false)
provide(menuContext, { trigger, interaction, direction: () => props.dir })

function onOpenChange(open: boolean, details: ChangeDetails<MenuOpenChangeReason>) {
  const options = interaction.value
  if (!open) {
    const preserve = options?.preserveOutsideInteraction
    if (details.reason === 'focus-out') {
      preserveOutsidePress({ ...details, reason: 'outside-press' }, preserve)
    } else {
      preserveOutsidePress(details, preserve)
    }
    return
  }

  if (options?.autoFocusOnOpen !== false || details.reason === 'imperative') return
  details.cancel()
  queueMicrotask(() => {
    if (!controller.isOpen()) void controller.open({ focus: 'none' })
  })
}

function updateOpen(open: boolean) {
  if (open !== props.open) emit('update:open', open)
}
</script>

<template>
  <Root
    :open="open"
    :default-open="defaultOpen"
    :modal="interactiveOutside ? false : modal"
    :loop="interaction?.loop ?? false"
    :controller="controller"
    @open-change="onOpenChange"
    @update:open="updateOpen"
  >
    <slot />
  </Root>
</template>
