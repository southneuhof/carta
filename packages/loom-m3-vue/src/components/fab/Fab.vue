<script lang="ts">
import type { FabColor, FabSize } from '@southneuhof/loom-m3-core'
import type { ActionControlProps } from '../../lib/ActionControl.vue'

export interface FabProps extends ActionControlProps {
  size?: FabSize
  color?: FabColor
  extended?: boolean
  lowered?: boolean
  ariaLabel?: string
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import ActionControl from '../../lib/ActionControl.vue'

const props = withDefaults(defineProps<FabProps>(), {
  size: 'md',
  color: 'primary',
})
const emit = defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <ActionControl
    slot-name="fab"
    :as="as"
    :href="href"
    :as-child="asChild"
    :disabled="disabled"
    :type="type"
    v-bind="{ 'aria-label': ariaLabel }"
    :data-size="size"
    :data-color="color"
    :data-extended="extended"
    :data-lowered="lowered"
    :class="cn(props.class)"
    @click="emit('click', $event)"
  >
    <slot v-if="!asChild && as !== 'template'" name="icon" />
    <slot />
  </ActionControl>
</template>
