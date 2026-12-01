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
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                <path transform="translate(0 24) scale(.025)" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
              </svg>
            </slot>
          </span>
        </template>
      </Primitive>
    </template>
  </component>
</template>
