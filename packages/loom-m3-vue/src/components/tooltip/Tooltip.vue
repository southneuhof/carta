<script lang="ts">
export interface TooltipProps {
  open?: boolean
  defaultOpen?: boolean
  delayDuration?: number
  disableHoverableContent?: boolean
  disableClosingTrigger?: boolean
  disabled?: boolean
  ignoreNonKeyboardFocus?: boolean
}
</script>

<script setup lang="ts">
import { isFocusFromKeyboard } from '@ui-sdk/core'
import { createTooltipController, Tooltip as SdkTooltip } from '@ui-sdk/vue/tooltip'
import { computed, inject, onScopeDispose, provide, ref, shallowRef, watch } from 'vue'
import { tooltipContext, tooltipProvider } from './context'
import type { TooltipReference } from './context'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TooltipProps>(), {
  open: undefined,
  disableHoverableContent: undefined,
  disableClosingTrigger: undefined,
  disabled: undefined,
  ignoreNonKeyboardFocus: undefined,
})
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
defineSlots<{ default?: (scope: { open: boolean }) => unknown }>()

const provider = inject(tooltipProvider, undefined)
const reference = shallowRef<TooltipReference>()
const controller = createTooltipController()
const tooltip = Symbol()
const localOpen = ref(props.defaultOpen ?? false)
const open = computed(() => props.open ?? localOpen.value)
const disabled = computed(() => props.disabled ?? provider?.props.disabled ?? false)
const ignoreNonKeyboardFocus = computed(() => props.ignoreNonKeyboardFocus ?? provider?.props.ignoreNonKeyboardFocus ?? false)
const delayed = ref(false)
const state = computed(() => !open.value ? 'closed' : delayed.value ? 'delayed-open' : 'instant-open')
let openedOnHover = false
let pending: ReturnType<typeof setTimeout> | undefined

function clearPending() {
  clearTimeout(pending)
  pending = undefined
}

watch(open, value => {
  clearPending()
  if (!value) {
    openedOnHover = false
    delayed.value = false
  }
  provider?.setOpen(tooltip, value)
}, { immediate: true })
watch(disabled, value => {
  if (value) clearPending()
})
onScopeDispose(() => {
  clearPending()
  provider?.setOpen(tooltip, false)
})

function setOpen(value: boolean) {
  if (open.value === value) return
  if (props.open === undefined) localOpen.value = value
  emit('update:open', value)
}

function onOpenChange(value: boolean, details: { reason: string; event?: Event; cancel: () => void }) {
  clearPending()
  if (value && details.reason === 'trigger-focus' && ignoreNonKeyboardFocus.value &&
    details.event?.target instanceof HTMLElement && !details.event.target.matches(':focus-visible')) {
    details.cancel()
    return
  }

  openedOnHover = value && details.reason === 'trigger-hover'
  const delay = openedOnHover && !provider?.skipDelay()
    ? props.delayDuration ?? provider?.props.delayDuration ?? 700
    : 0

  if (delay > 0) {
    details.cancel()
    pending = setTimeout(() => {
      pending = undefined
      delayed.value = true
      setOpen(true)
    }, delay)
    return
  }

  delayed.value = false
  setOpen(value)
}

provide(tooltipContext, {
  reference,
  state,
  leave() {
    clearPending()
    if (openedOnHover && (props.disableHoverableContent ?? provider?.props.disableHoverableContent)) setOpen(false)
  },
  focus(event) {
    if (!disabled.value && !ignoreNonKeyboardFocus.value && !isFocusFromKeyboard()) {
      controller.setOpen(true, { reason: 'trigger-focus', event })
    }
  },
})
</script>

<template>
  <SdkTooltip
    :open="open"
    :delay="0"
    :disabled="disabled"
    :controller="controller"
    :close-on-press="!(disableClosingTrigger ?? provider?.props.disableClosingTrigger)"
    type="description"
    @open-change="onOpenChange"
  >
    <slot :open="open" />
  </SdkTooltip>
</template>
