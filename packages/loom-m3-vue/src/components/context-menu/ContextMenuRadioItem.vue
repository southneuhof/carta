<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'
import type { MenuRadioValue } from '../menu/context'

export interface ContextMenuRadioItemProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  textValue?: string
  value: MenuRadioValue
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { check } from '@southneuhof/loom-m3-core/icons'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuItem as Root } from '@ui-sdk/vue/menu'
import { computed, inject, mergeProps, useAttrs } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import InertMenuItem from '../menu/InertMenuItem'
import { menuRadioContext } from '../menu/context'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuRadioItemProps>(), { as: 'div' })
const emit = defineEmits<{ select: [event: Event] }>()
const attrs = useAttrs()
const slotName = typeof attrs['data-slot'] === 'string' ? attrs['data-slot'] : 'context-menu-radio-item'

const group = inject(menuRadioContext)
const checked = computed(() => group?.value() === props.value)

function select(event: Event) {
  emit('select', event)
  group?.select(props.value)
}

useRipple()
</script>

<template>
  <component :is="disabled ? InertMenuItem : Root" :label="textValue" :on-select="select">
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="mergeProps(bindings, $attrs, {
          role: 'menuitemradio',
          'aria-checked': checked ? 'true' : 'false',
        })"
        :as="as"
        :as-child="asChild"
        :data-slot="slotName"
        :class="cn(props.class)"
        :data-state="checked ? 'checked' : 'unchecked'"
      >
        <slot v-if="asChild || as === 'template'" />
        <template v-else>
          <span v-if="$slots.leading" :data-slot="`${slotName}-leading`" aria-hidden="true">
            <slot name="leading" />
          </span>
          <slot />
          <span v-if="$slots.trailing" :data-slot="`${slotName}-trailing`"><slot name="trailing" /></span>
          <span v-if="checked" :data-slot="`${slotName}-indicator`" aria-hidden="true">
            <slot name="indicator">
              <svg v-bind="check.svg" width="24" height="24" aria-hidden="true">
                <path v-bind="check.path" />
              </svg>
            </slot>
          </span>
        </template>
      </Primitive>
    </template>
  </component>
</template>
