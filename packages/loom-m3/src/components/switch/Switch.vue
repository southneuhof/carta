<script lang="ts">
import type { ClassValue } from '../../lib/cn'

export interface SwitchProps {
  disabled?: boolean
  required?: boolean
  name?: string
  value?: string
  id?: string
  label?: string
  showIcons?: boolean
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { SwitchRoot, SwitchThumb } from 'reka-ui'
import { computed, useId } from 'vue'
import { cn } from '../../lib/cn'
import { FieldChildren, fastEffects } from '../../lib/field-classes'

defineOptions({ inheritAttrs: false })

const props = defineProps<SwitchProps>()
const slots = defineSlots<{
  default?: () => unknown
  'thumb-on-icon'?: () => unknown
  'thumb-off-icon'?: () => unknown
}>()
const modelValue = defineModel<boolean>({ default: false })
const uid = useId()
const switchId = computed(() => props.id ?? `switch-${uid}`)
const hasLabel = computed(() => Boolean(props.label || slots.default))
</script>

<template>
  <component
    :is="hasLabel ? 'div' : FieldChildren"
    v-bind="hasLabel ? { 'data-slot': 'switch-field', class: 'inline-flex items-center gap-2' } : {}"
  >
    <SwitchRoot
      v-bind="$attrs"
      :id="switchId"
      v-model="modelValue"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="value"
      data-slot="switch"
      :class="cn(
        'flex h-8 w-13 shrink-0 items-center rounded-[16px] border-2 border-outline bg-surface-container-highest transition-colors m3-focus-ring m3-touch-target enabled:cursor-pointer data-[state=checked]:border-transparent data-[state=checked]:bg-primary',
        'disabled:border-on-surface/12 disabled:bg-on-surface/12 disabled:data-[state=checked]:border-transparent disabled:data-[state=checked]:bg-on-surface/12',
        fastEffects,
        props.class,
      )"
    >
      <SwitchThumb
        data-slot="switch-thumb"
        v-bind="{ 'aria-hidden': true }"
        :data-icon="showIcons || Boolean($slots['thumb-off-icon'])"
        class="switch-thumb grid shrink-0 place-items-center bg-outline text-surface-container-highest data-[state=checked]:bg-on-primary data-[state=checked]:text-on-primary-container data-[disabled]:bg-on-surface/38 data-[disabled]:data-[state=checked]:bg-surface"
      >
        <span v-if="modelValue && (showIcons || $slots['thumb-on-icon'])" data-slot="switch-thumb-on-icon" class="inline-flex [&>svg]:size-4">
          <slot name="thumb-on-icon">
            <svg data-slot="switch-check" viewBox="0 -960 960 960" width="16" height="16" fill="currentColor">
              <path data-slot="switch-check-glyph" d="m382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z" />
            </svg>
          </slot>
        </span>
        <span v-else-if="!modelValue && (showIcons || $slots['thumb-off-icon'])" data-slot="switch-thumb-off-icon" class="inline-flex [&>svg]:size-4">
          <slot name="thumb-off-icon">
            <svg data-slot="switch-close" viewBox="0 -960 960 960" width="16" height="16" fill="currentColor">
              <path data-slot="switch-close-glyph" d="M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z" />
            </svg>
          </slot>
        </span>
      </SwitchThumb>
    </SwitchRoot>
    <label v-if="hasLabel" :for="switchId" data-slot="switch-label" :class="cn('m3-body-large select-none', disabled ? 'text-on-surface/38' : 'cursor-pointer text-on-surface')">
      <slot>{{ label }}</slot>
    </label>
  </component>
</template>

<style scoped>
.switch-thumb {
  --switch-thumb-size: 16px;
  --switch-thumb-offset: 6px;
  --switch-motion: var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
  --switch-effects: var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects);

  width: var(--switch-thumb-size);
  height: var(--switch-thumb-size);
  border-radius: calc(min(var(--switch-thumb-size), var(--switch-thumb-size)) / 2);
  translate: var(--switch-thumb-offset);
  transition:
    width var(--switch-motion),
    height var(--switch-motion),
    border-radius var(--switch-motion),
    translate var(--switch-motion),
    background-color var(--switch-effects),
    color var(--switch-effects);
}

.switch-thumb[data-icon='true'] {
  --switch-thumb-size: 24px;
  --switch-thumb-offset: 2px;
}

.switch-thumb[data-state='checked'] {
  --switch-thumb-size: 24px;
  --switch-thumb-offset: 22px;
}

[data-slot='switch']:enabled:active .switch-thumb {
  --switch-thumb-size: 28px;
  --switch-thumb-offset: 0px;
}

[data-slot='switch']:enabled:active .switch-thumb[data-state='checked'] {
  --switch-thumb-offset: 20px;
}

[data-slot='switch']:dir(rtl) .switch-thumb {
  translate: calc(-1 * var(--switch-thumb-offset));
}
</style>
