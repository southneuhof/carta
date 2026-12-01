<script lang="ts">
import type { ModalPartProps } from '../../lib/modal'

export interface DialogTriggerProps extends ModalPartProps {
  disabled?: boolean
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogTrigger as Root } from '@ui-sdk/vue/dialog'
import Primitive from '../../lib/Primitive.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DialogTriggerProps>(), { as: 'button' })
</script>

<template>
  <Root v-bind="$attrs" :disabled="disabled" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as" :as-child="asChild" :data-slot="$attrs['data-slot'] ?? 'dialog-trigger'">
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
