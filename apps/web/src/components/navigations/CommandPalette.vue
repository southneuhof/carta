<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { visibleNavigation, type VisibleNavigationRoute } from '@/manifest'
import { allowsPermission } from '@/framework/adapters/bundle'
import { Icon } from '@southneuhof/loom'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger, IconButton } from '@southneuhof/loom-m3-vue'

const router = useRouter()
const open = ref(false)
const query = ref('')
const selectedIndex = ref(0)

const routes = computed(() => visibleNavigation(allowsPermission).flatMap((module) => module.routes.map((entry) => ({ ...entry, moduleTitle: module.title }))))
const filtered = computed(() => {
  const value = query.value.trim().toLocaleLowerCase()
  return value ? routes.value.filter((entry) => `${entry.title} ${entry.moduleTitle}`.toLocaleLowerCase().includes(value)) : routes.value
})
const selected = computed(() => filtered.value[selectedIndex.value])
const setIndex = (index: number) => (selectedIndex.value = filtered.value.length ? Math.min(Math.max(index, 0), filtered.value.length - 1) : 0)

function select(entry: VisibleNavigationRoute) {
  open.value = false
  void router.push(entry.to)
}

function onInputKeydown(event: KeyboardEvent) {
  const moves: Record<string, number> = { ArrowDown: selectedIndex.value + 1, ArrowUp: selectedIndex.value - 1, Home: 0, End: filtered.value.length - 1 }
  if (event.key in moves) {
    event.preventDefault()
    setIndex(moves[event.key]!)
  } else if (event.key === 'Enter' && selected.value) {
    event.preventDefault()
    select(selected.value)
  }
}

function onGlobalKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    open.value = !open.value
  }
}

watch(open, () => ((query.value = ''), (selectedIndex.value = 0)))
watch(filtered, () => setIndex(selectedIndex.value))
onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onGlobalKeydown))
</script>

<template>
  <Dialog v-model:open="open">
    <DialogTrigger as-child>
      <IconButton data-command-palette-trigger type="button" variant="standard" ariaLabel="Open navigation"><Icon name="search" size="lg" /></IconButton>
    </DialogTrigger>
    <DialogContent class="max-w-2xl p-0">
      <DialogTitle class="sr-only">Navigate to a page</DialogTitle>
      <DialogDescription class="sr-only">Search the pages available in the navigation menu.</DialogDescription>
      <div class="flex items-center gap-3 border-b border-outline-variant px-4">
        <Icon name="search" size="lg" class="shrink-0 text-primary" />
        <input
          v-model="query"
          v-bind="{ 'data-command-palette-input': true, 'aria-activedescendant': selected ? `command-palette-option-${selected.name}` : undefined }"
          type="search"
          autocomplete="off"
          placeholder="Search navigation..."
          aria-label="Search navigation"
          aria-controls="command-palette-list"
          class="min-h-14 min-w-0 flex-1 bg-transparent text-base text-on-surface outline-hidden placeholder:text-on-surface-variant"
          @keydown="onInputKeydown"
        />
      </div>
      <div v-if="filtered.length" id="command-palette-list" role="listbox" aria-label="Navigation pages" class="max-h-[min(28rem,calc(100vh-12rem))] overflow-y-auto p-1" data-slot="menu-viewport">
        <template v-for="(entry, index) in filtered" :key="entry.name">
          <p v-if="index === 0 || filtered[index - 1]?.moduleTitle !== entry.moduleTitle" data-slot="menu-label">{{ entry.moduleTitle }}</p>
          <button
            :id="`command-palette-option-${entry.name}`"
            type="button"
            role="option"
            v-bind="{ 'aria-label': `${entry.title} — ${entry.moduleTitle}`, 'aria-selected': selectedIndex === index, 'data-highlighted': selectedIndex === index ? '' : undefined }"
            class="text-left"
            data-slot="menu-item"
            @click="select(entry)"
            @mouseenter="setIndex(index)"
          >
            <span data-slot="menu-icon"><Icon :name="entry.icon" size="xl" /></span>
            <span class="min-w-0 flex-1 truncate">{{ entry.title }}</span>
            <span class="max-w-[35%] truncate text-xs text-on-surface-variant">{{ entry.moduleTitle }}</span>
          </button>
        </template>
      </div>
      <div v-else class="flex min-h-32 items-center justify-center px-6 text-center text-sm text-on-surface-variant">No navigation results</div>
    </DialogContent>
  </Dialog>
</template>
