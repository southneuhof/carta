<script lang="ts">
import type { ClassValue, SearchViewVariant } from '@southneuhof/loom-m3-core'

export interface SearchViewProps {
  variant?: SearchViewVariant
  open?: boolean
  defaultOpen?: boolean
  placeholder?: string
  ariaLabel?: string
  clearable?: boolean
  disabled?: boolean
  triggerLabel?: string
  closeLabel?: string
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { cn } from '@southneuhof/loom-m3-core'
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@ui-sdk/vue/dialog'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@ui-sdk/vue/popover'
import { computed, mergeProps } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import { useRipple } from '../../lib/useRipple'
import SearchBar from '../search-bar/SearchBar.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SearchViewProps>(), {
  variant: 'docked',
  open: undefined,
  placeholder: 'Search',
  ariaLabel: 'Search',
  triggerLabel: 'Search',
  closeLabel: 'Close search',
  clearable: true,
})
const query = defineModel<string>({ default: '' })
const emit = defineEmits<{
  'update:open': [open: boolean]
  submit: [value: string]
  clear: []
}>()
defineSlots<{
  default?: (scope: { query: string }) => unknown
  trigger?: () => unknown
  trailing?: () => unknown
  'clear-icon'?: () => unknown
}>()

const isDocked = computed(() => props.variant === 'docked')
const SearchRoot = computed(() => isDocked.value ? Popover : Dialog)
const SearchTrigger = computed(() => isDocked.value ? PopoverTrigger : DialogTrigger)
const SearchContent = computed(() => isDocked.value ? PopoverContent : DialogContent)
const SearchClose = computed(() => isDocked.value ? PopoverClose : DialogClose)

useRipple()
</script>

<template>
  <SearchRoot
    :open="open"
    :default-open="defaultOpen"
    :modal="variant === 'full-screen'"
    :presentation="variant === 'docked' ? 'popover' : 'dialog'"
    @update:open="emit('update:open', $event)"
  >
    <SearchTrigger :disabled="disabled">
      <template #render="{ props: bindings }">
        <Primitive v-if="$slots.trigger" v-bind="bindings" as-child>
          <slot name="trigger" />
        </Primitive>
        <button v-else v-bind="bindings" type="button" data-slot="search-view-trigger" class="m3-state-layer m3-focus-ring">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="5.5" stroke="currentColor" stroke-width="2" />
            <path d="m15 15 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
          {{ triggerLabel }}
        </button>
      </template>
    </SearchTrigger>
    <SearchContent
      v-bind="variant === 'docked' ? { align: 'start', sideOffset: 4 } : {}"
      initial-focus='[data-slot="search-bar-input"]'
      final-focus="trigger"
    >
      <template #render="{ props: bindings }">
        <div
          v-bind="mergeProps(bindings, $attrs)"
          :aria-label="ariaLabel"
          :aria-labelledby="typeof $attrs['aria-labelledby'] === 'string' ? $attrs['aria-labelledby'] : undefined"
          data-slot="search-view"
          :data-variant="variant"
          :class="cn(props.class)"
        >
          <div data-slot="search-view-header">
            <SearchClose>
              <template #render="{ props: closeBindings }">
                <button
                  v-bind="closeBindings"
                  type="button"
                  data-slot="search-view-close"
                  class="m3-state-layer m3-focus-ring"
                  :aria-label="closeLabel"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="m12 5-7 7 7 7M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </button>
              </template>
            </SearchClose>
            <SearchBar
              v-model="query"
              :placeholder="placeholder"
              :ariaLabel="ariaLabel"
              :clearable="clearable"
              :disabled="disabled"
              @submit="emit('submit', $event)"
              @clear="emit('clear')"
            >
              <template v-if="$slots.trailing" #trailing><slot name="trailing" /></template>
              <template v-if="$slots['clear-icon']" #clear-icon><slot name="clear-icon" /></template>
            </SearchBar>
          </div>
          <div v-if="$slots.default" data-slot="search-view-results"><slot :query="query" /></div>
        </div>
      </template>
    </SearchContent>
  </SearchRoot>
</template>
