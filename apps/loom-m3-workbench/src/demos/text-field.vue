<script setup lang="ts">
import { TextField } from '@southneuhof/loom-m3-vue/components/text-field/index'
</script>

<template>
  <div class="grid grid-cols-1 items-start gap-6 sm:grid-cols-2">
    <TextField label="Project name" supporting-text="Appears on the project page." :max-length="32" show-counter />
    <TextField variant="filled" label="Email address" type="email" autocomplete="email">
      <template #leading>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      </template>
      <template #trailing>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 11v5m0-8v1" />
        </svg>
      </template>
    </TextField>
    <TextField label="Budget" prefix="$" suffix="USD" placeholder="0.00" v-bind="{ inputmode: 'decimal' }" />
    <TextField label="Workspace URL" error-text="Enter a valid URL." model-value="workspace" />
    <TextField variant="filled" label="Workspace ID" model-value="WS-207" disabled />
  </div>
</template>
