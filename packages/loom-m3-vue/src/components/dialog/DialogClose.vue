<script lang="ts">
import type { ModalPartProps } from '../../lib/modal'

export interface DialogCloseProps extends ModalPartProps {
  ariaLabel?: string
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogClose as Root } from '@ui-sdk/vue/dialog'
import Primitive from '../../lib/Primitive.vue'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DialogCloseProps>(), { as: 'button' })

useRipple()
</script>

<template>
  <Root v-bind="$attrs" :aria-label="ariaLabel" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as" :as-child="asChild" :data-slot="$attrs['data-slot'] ?? 'dialog-close'">
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
