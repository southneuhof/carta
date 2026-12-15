<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { activeNavigationEntry, visibleNavigation, type VisibleNavigationRoute } from '@/manifest'
import { allowsPermission } from '@/framework/adapters/bundle'
import { Button, IconButton, Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@southneuhof/loom-m3-vue'
import { Icon } from '@southneuhof/loom'
import Wordmark from '@/assets/corporate/common/Wordmark.vue'
import CommandPalette from './CommandPalette.vue'
import ProfileSegment from './layouts/ProfileSegment.vue'

const route = useRoute()
const router = useRouter()
const open = ref(false)
const navigation = computed(() => visibleNavigation(allowsPermission))
const current = computed(() => activeNavigationEntry(route.path, (to) => router.resolve(to), navigation.value))
const linkProps = (entry: VisibleNavigationRoute) => ({
  variant: (current.value?.entry.name === entry.name ? 'tonal' : 'text') as 'tonal' | 'text',
  'aria-current': current.value?.entry.name === entry.name ? (route.name === entry.name ? 'page' : 'location') : undefined,
})

watch(
  () => route.fullPath,
  () => (open.value = false)
)
</script>

<template>
  <Sheet v-model:open="open">
    <SheetTrigger as-child>
      <IconButton variant="tonal" type="button" ariaLabel="Open navigation" class="fixed right-4 bottom-4 z-10 h-12 w-12 shadow-lg lg:hidden"><Icon name="menu" /></IconButton>
    </SheetTrigger>
    <SheetContent side="left" class="flex flex-col p-0 lg:hidden">
      <SheetHeader class="flex flex-row items-center justify-between border-b border-outline-variant px-6 py-4">
        <Wordmark class="text-2xl" />
        <CommandPalette />
        <SheetTitle class="sr-only">Menu</SheetTitle>
        <SheetDescription class="sr-only">Menu links</SheetDescription>
      </SheetHeader>
      <nav aria-label="Mobile navigation" class="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <section v-for="module in navigation" :key="module.name">
          <h3 class="mb-2 flex items-center gap-2 px-3 text-xs font-medium text-on-surface-variant">
            <span aria-hidden="true" class="inline-flex"><Icon :name="module.icon" size="sm" /></span>{{ module.title }}
          </h3>
          <RouterLink v-for="entry in module.routes" :key="entry.name" v-slot="{ href, navigate }" :to="entry.to" custom>
            <Button :href="href" v-bind="linkProps(entry)" size="md" class="w-full justify-start" @click="(event) => (void navigate(event), (open = false))">
              <template #leading><Icon :name="entry.icon" /></template>
              <span class="min-w-0 flex-1 truncate text-left">{{ entry.title }}</span>
              <template v-if="current?.entry.name === entry.name" #trailing><Icon name="check" /></template>
            </Button>
          </RouterLink>
        </section>
      </nav>
      <SheetFooter class="border-t border-outline-variant p-3"><ProfileSegment /></SheetFooter>
    </SheetContent>
  </Sheet>
</template>
