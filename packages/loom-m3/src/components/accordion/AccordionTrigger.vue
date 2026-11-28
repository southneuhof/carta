<script lang="ts">
import type { AccordionTriggerProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface AccordionTriggerProps extends Omit<RootProps, 'asChild'> {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { AccordionHeader, AccordionTrigger as Root, useForwardProps } from 'reka-ui'
import { cn } from '../../lib/cn'

defineOptions({ inheritAttrs: false })

const { class: className, ...props } = defineProps<AccordionTriggerProps>()
const forwarded = useForwardProps(props)
</script>

<template>
  <AccordionHeader data-slot="accordion-header">
    <Root
      v-bind="{ ...forwarded, ...$attrs }"
      data-slot="accordion-trigger"
      :class="cn('group flex w-full min-h-14 cursor-pointer items-center justify-between gap-4 px-4 py-3 text-start m3-title-medium text-on-surface m3-state-layer m3-focus-ring disabled:opacity-38 disabled:pointer-events-none', className)"
    >
      <span v-if="$slots.leading" data-slot="accordion-trigger-leading" aria-hidden="true" class="inline-flex shrink-0 [&>svg]:size-6">
        <slot name="leading" />
      </span>
      <span data-slot="accordion-trigger-label" class="flex-1"><slot /></span>
      <span
        data-slot="accordion-trigger-icon"
        aria-hidden="true"
        class="inline-flex size-6 shrink-0 transition-[rotate] duration-(--md-sys-motion-spring-fast-spatial-duration) ease-m3-fast-spatial group-data-[state=open]:rotate-180"
      >
        <slot name="icon">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
            <path transform="translate(0 24) scale(.025)" d="M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z" />
          </svg>
        </slot>
      </span>
    </Root>
  </AccordionHeader>
</template>
