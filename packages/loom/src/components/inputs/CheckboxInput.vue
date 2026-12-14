<script setup lang="ts">
import { computed } from 'vue'
import { Checkbox as M3Checkbox } from '@southneuhof/loom-m3-vue'
import BaseInput from './BaseInput.vue'
import { commonProps } from './commonprops'
import { useFieldAttrs } from './useFieldAttrs'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  onToggle: { type: Function, default: () => {} },
  onActive: { type: Function, default: () => {} },
  onDeactive: { type: Function, default: () => {} },
  description: { type: String, default: '' },
  checked: { type: Boolean, default: false },
  static: { type: Boolean, default: false },
  ...commonProps,
})

const emit = defineEmits<{ (event: 'validation:touch'): void }>()
const modelValue = defineModel<boolean | 'Y' | 'N'>()
const checkedValue = computed(() => {
  if (props.static) return props.checked
  return modelValue.value === true || modelValue.value === 'Y'
})

function setChecked(value: boolean | 'indeterminate') {
  if (props.disabled || typeof value !== 'boolean') return
  props.onToggle(value)
  if (value) props.onActive()
  else props.onDeactive()
  modelValue.value = value
}

const { fieldProps, nativeAttrs } = useFieldAttrs(props)
</script>

<template>
  <BaseInput
    v-bind="fieldProps()"
    v-slot="{ controlBindings }"
    @validation:touch="emit('validation:touch')"
  >
    <div class="flex w-fit items-center gap-2" @click.stop>
      <M3Checkbox
        v-bind="{ ...nativeAttrs(), ...controlBindings }"
        :model-value="checkedValue"
        :label="props.label ? undefined : props.description"
        :error="Boolean(error)"
        @update:model-value="setChecked"
      />
      <span v-if="props.label && props.description" class="text-sm text-on-surface-variant">{{ props.description }}</span>
    </div>
  </BaseInput>
</template>
