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
import { animateMenuItems, bindDockedSearch, isDockedSearchInteraction } from '@southneuhof/loom-m3-core'
import { cn } from '@southneuhof/loom-m3-core/tailwind'
import type { ChangeDetails } from '@ui-sdk/core'
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@ui-sdk/vue/dialog'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@ui-sdk/vue/popover'
import { computed, mergeProps, ref, useId, useSlots, useTemplateRef, watchPostEffect } from 'vue'
import type { AriaAttributes } from 'vue'
import Primitive from '../../lib/Primitive.vue'
import FloatingSurface from '../../lib/FloatingSurface.vue'
import { floatingHostAttrs } from '../../lib/floating'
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

const slots = useSlots()
const isDocked = computed(() => props.variant === 'docked')
const inlineDocked = computed(() => isDocked.value && !slots.trigger)
const anchorId = `m3-search-anchor-${useId()}`
const resultsId = `${anchorId}-results`
const anchor = useTemplateRef<HTMLDivElement>('anchor')
const dockedOpen = ref(props.defaultOpen ?? false)
const searchOpen = computed(() => props.open ?? dockedOpen.value)

function changeOpen(open: boolean) {
  if (inlineDocked.value && searchOpen.value === open) return
  if (inlineDocked.value) dockedOpen.value = open
  emit('update:open', open)
}

function guardDockedClose(open: boolean, details: ChangeDetails<string>) {
  if (!open && inlineDocked.value && isDockedSearchInteraction(anchor.value, details.reason, details.event)) details.cancel()
}

watchPostEffect(cleanup => {
  if (!anchor.value) return
  const unbind = bindDockedSearch(anchor.value, changeOpen)
  if (unbind) cleanup(unbind)
})
const SearchRoot = computed(() => isDocked.value ? Popover : Dialog)
const SearchTrigger = computed(() => isDocked.value ? PopoverTrigger : DialogTrigger)
const SearchContent = computed(() => isDocked.value ? PopoverContent : DialogContent)
const SearchClose = computed(() => isDocked.value ? PopoverClose : DialogClose)

useRipple()
</script>

<template>
  <SearchRoot
    :open="inlineDocked ? searchOpen : open"
    :default-open="defaultOpen"
    :modal="variant === 'full-screen'"
    :presentation="variant === 'docked' ? 'popover' : 'dialog'"
    @open-change="guardDockedClose"
    @update:open="changeOpen"
  >
    <div v-if="inlineDocked" :id="anchorId" ref="anchor" data-search-anchor :data-search-open="searchOpen || undefined">
      <SearchBar
        v-model="query"
        :placeholder="placeholder"
        :ariaLabel="ariaLabel"
        v-bind="{ 'aria-controls': resultsId } satisfies AriaAttributes"
        :clearable="clearable"
        :disabled="disabled"
        @submit="emit('submit', $event)"
        @clear="emit('clear')"
      >
        <template v-if="$slots.trailing" #trailing><slot name="trailing" /></template>
        <template v-if="$slots['clear-icon']" #clear-icon><slot name="clear-icon" /></template>
      </SearchBar>
      <button type="button" data-search-view-dismiss data-slot="search-view-close" class="m3-state-layer m3-focus-ring" :aria-label="closeLabel">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m12 5-7 7 7 7M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
    <SearchTrigger v-else :disabled="disabled">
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
      v-bind="isDocked ? { align: 'start', sideOffset: 4, anchor: inlineDocked ? '#' + anchorId : undefined } : {}"
      :id="inlineDocked ? resultsId : undefined"
      :initial-focus="inlineDocked ? 'none' : '[data-slot=&quot;search-bar-input&quot;]'"
      :final-focus="inlineDocked ? 'none' : 'trigger'"
    >
      <template #render="{ props: bindings }">
        <Primitive
          :as="isDocked ? 'div' : 'template'"
          v-bind="mergeProps(
            bindings,
            isDocked ? floatingHostAttrs($attrs) : $attrs,
            isDocked ? { onTransitionrun: animateMenuItems } : {},
            {
              'aria-label': ariaLabel,
              'aria-labelledby': typeof $attrs['aria-labelledby'] === 'string' ? $attrs['aria-labelledby'] : undefined,
            } satisfies AriaAttributes,
          )"
          :data-slot="isDocked ? 'popover-content' : undefined"
          :data-menu-shadow="isDocked ? '' : undefined"
          :data-search-view-frame="isDocked ? 'docked' : undefined"
          :data-search-view-inline="inlineDocked || undefined"
        >
          <component :is="isDocked ? FloatingSurface : Primitive" :as="isDocked ? undefined : 'template'">
            <div data-slot="search-view" :data-variant="variant" :class="cn(props.class)" :style="isDocked ? $attrs.style : undefined">
              <div v-if="!inlineDocked" data-slot="search-view-header">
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
          </component>
        </Primitive>
      </template>
    </SearchContent>
  </SearchRoot>
</template>
