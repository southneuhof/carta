<script lang="ts">
import type { ClassValue } from '@southneuhof/loom-m3-core'
import type { Component } from 'vue'

export interface ContextMenuCheckboxItemProps {
  as?: string | Component
  asChild?: boolean
  disabled?: boolean
  textValue?: string
  modelValue?: boolean | 'indeterminate'
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import { MenuItem as Root } from '@ui-sdk/vue/menu'
import { computed, mergeProps, ref, useAttrs } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import InertMenuItem from '../menu/InertMenuItem'
import { useRipple } from '../../lib/useRipple'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ContextMenuCheckboxItemProps>(), { as: 'div', modelValue: undefined })
const emit = defineEmits<{ select: [event: Event]; 'update:modelValue': [value: boolean] }>()
const attrs = useAttrs()
const slotName = typeof attrs['data-slot'] === 'string' ? attrs['data-slot'] : 'context-menu-checkbox-item'

const localChecked = ref(false)
const checked = computed(() => props.modelValue ?? localChecked.value)

function select(event: Event) {
  emit('select', event)
  localChecked.value = checked.value === 'indeterminate' || !checked.value
  emit('update:modelValue', localChecked.value)
}

useRipple()
</script>

<template>
  <component :is="disabled ? InertMenuItem : Root" :label="textValue" :on-select="select">
    <template #render="{ props: bindings }">
      <Primitive
        v-bind="mergeProps(bindings, $attrs, {
          role: 'menuitemcheckbox',
          'aria-checked': checked === 'indeterminate' ? 'mixed' : checked ? 'true' : 'false',
        })"
        :as="as"
        :as-child="asChild"
        :data-slot="slotName"
        :class="cn(props.class)"
        :data-state="checked === 'indeterminate' ? 'indeterminate' : checked ? 'checked' : 'unchecked'"
      >
        <slot v-if="asChild || as === 'template'" :model-value="checked" />
        <template v-else>
          <span v-if="$slots.leading" :data-slot="`${slotName}-leading`" aria-hidden="true">
            <slot name="leading" />
          </span>
          <slot :model-value="checked" />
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
