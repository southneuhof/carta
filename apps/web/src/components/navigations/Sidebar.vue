<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { activeNavigationModule, matchesNavigationPath, visibleNavigation, type VisibleNavigationRoute } from '@/manifest'
import { allowsPermission } from '@/framework/adapters/bundle'
import { Icon } from '@southneuhof/loom'
import { Button } from '@southneuhof/loom-m3-vue'
import ProfileSegment from './layouts/ProfileSegment.vue'

defineOptions({ name: 'NavigationSidebar' })

const route = useRoute()
const router = useRouter()
const navigation = computed(() => visibleNavigation(allowsPermission))
const activeModule = computed(() => activeNavigationModule(route.path, (to) => router.resolve(to), allowsPermission))
const collapsed = ref(new Set<string>())

function toggle(name: string) {
  const next = new Set(collapsed.value)
  if (next.has(name)) next.delete(name)
  else next.add(name)
  collapsed.value = next
}

function linkProps(moduleName: string, entry: VisibleNavigationRoute) {
  const active = entry.name === String(route.name) || (moduleName === activeModule.value && matchesNavigationPath(route.path, router.resolve(entry.to).path))
  return { variant: (active ? 'tonal' : 'text') as 'tonal' | 'text', 'aria-current': active ? (route.name === entry.name ? 'page' : 'location') : undefined }
}

watch(activeModule, (name) => {
  if (name && collapsed.value.has(name)) toggle(name)
})
</script>

<template>
  <aside class="relative hidden min-h-0 h-full w-full flex-col text-on-surface lg:flex">
    <nav aria-label="Main navigation" class="flex-1 overflow-y-auto px-3 pt-16 pb-2">
      <section v-for="module in navigation" :key="module.name" class="mb-2">
        <Button
          v-if="module.routes.length > 1"
          variant="text"
          class="w-full justify-start"
          v-bind="{ 'aria-expanded': !collapsed.has(module.name), 'aria-controls': `sidebar-group-${module.name}` }"
          @click="toggle(module.name)"
        >
          <template #leading><Icon :name="module.icon" /></template>
          <span class="min-w-0 flex-1 truncate text-left">{{ module.title }}</span>
          <template #trailing><Icon :name="collapsed.has(module.name) ? 'arrow-down-s' : 'arrow-up-s'" /></template>
        </Button>
        <div v-if="module.routes.length === 1 || !collapsed.has(module.name)" :id="`sidebar-group-${module.name}`" :class="module.routes.length > 1 ? 'mt-1 space-y-1 pl-3' : ''">
          <RouterLink v-for="entry in module.routes" :key="entry.name" v-slot="{ href, navigate }" :to="entry.to" custom>
            <Button :href="href" v-bind="linkProps(module.name, entry)" class="w-full justify-start" @click="navigate">
              <template #leading><Icon :name="entry.icon" /></template>
              <span class="min-w-0 truncate">{{ entry.title }}</span>
            </Button>
          </RouterLink>
        </div>
      </section>
    </nav>
    <div class="p-4 pt-2"><ProfileSegment /></div>
  </aside>
</template>
