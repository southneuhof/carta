<script lang="ts">
import type { ModalPartProps } from '../../lib/modal'

export interface DialogTitleProps extends ModalPartProps {}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { DialogTitle as Root } from '@ui-sdk/vue/dialog'
import Primitive from '../../lib/Primitive.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DialogTitleProps>(), { as: 'h2' })
</script>

<template>
  <Root v-bind="$attrs" :class="cn(props.class)">
    <template #render="{ props: bindings }">
      <Primitive v-bind="bindings" :as="as" :as-child="asChild" :data-slot="$attrs['data-slot'] ?? 'dialog-title'">
        <slot />
      </Primitive>
    </template>
  </Root>
</template>
