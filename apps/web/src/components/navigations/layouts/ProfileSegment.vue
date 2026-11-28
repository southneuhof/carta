<script setup lang="ts">
import { computed, ref } from 'vue'
import services from '@/utils/services'
import { useColorPreference } from '@/stores/colorpreference'
import { identity } from '@/framework/identity'
import Icon from '@southneuhof/loom/components/base/Icon.vue'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@southneuhof/loom-m3'

const profileData = computed(() => identity.value?.user)
const signingOut = ref(false)
const colorPreference = useColorPreference()

async function signOut() {
  if (signingOut.value) return
  signingOut.value = true
  try {
    await services.signOut()
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <Menu>
    <MenuTrigger
      class="m3-state-layer flex w-full items-center gap-3 rounded-2xl bg-surface-container-highest p-2.5 text-left outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
      v-bind="{ 'aria-label': 'Open account menu' }"
    >
      <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-container text-on-primary-container">
        <Icon name="user" size="lg" />
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-medium">{{ profileData?.name || 'Account' }}</span>
        <span class="block truncate text-xs text-on-surface-variant">{{ profileData?.email || '' }}</span>
      </span>
      <Icon name="arrow-up-s" size="base" class="shrink-0 text-on-surface-variant" />
    </MenuTrigger>
    <MenuContent side="top" :side-offset="12" align="start" :align-offset="-8" class="w-[var(--reka-dropdown-menu-trigger-width)] min-w-0 max-w-none">
      <div class="px-3 py-2 wrap-break-word">
        <p class="font-semibold">{{ profileData?.name || 'Account' }}</p>
        <p class="text-sm text-on-surface">{{ profileData?.email || '' }}</p>
      </div>
      <MenuSeparator />
      <MenuItem @select="colorPreference.toggle()">
        Mode Tampilan
        <template #trailing><Icon :name="colorPreference.value === 'dark' ? 'sun' : 'moon'" /></template>
      </MenuItem>
      <MenuItem :disabled="signingOut" class="text-error" @select="signOut">
        <template #leading><Icon name="logout-box" /></template>
        {{ signingOut ? 'Keluar…' : 'Keluar' }}
      </MenuItem>
    </MenuContent>
  </Menu>
</template>
