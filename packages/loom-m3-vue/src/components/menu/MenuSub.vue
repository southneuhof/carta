<script lang="ts">
export interface MenuSubProps {
  open?: boolean
  defaultOpen?: boolean
}
</script>

<script setup lang="ts">
import { MenuSub as Root } from '@ui-sdk/vue/menu'
import { inject, provide, shallowRef } from 'vue'
import { menuContext } from './context'
import type { MenuInteraction } from './context'

withDefaults(defineProps<MenuSubProps>(), { open: undefined })
const emit = defineEmits<{ 'update:open': [open: boolean] }>()

const parent = inject(menuContext)
const interaction = shallowRef<MenuInteraction | null>(null)
provide(menuContext, {
  trigger: shallowRef(null),
  interaction,
  direction: () => parent?.direction(),
})
</script>

<template>
  <Root :open="open" :default-open="defaultOpen" :loop="interaction?.loop ?? false" @update:open="emit('update:open', $event)">
    <slot />
  </Root>
</template>
