<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { activeNavigationEntry, visibleNavigation, type VisibleNavigationModule, type VisibleNavigationRoute } from '@/manifest'
import { allowsPermission } from '@/framework/identity'
import { Icon } from '@southneuhof/loom'
import { Button } from '@southneuhof/loom-m3-vue'
import ProfileSegment from '../../layouts/ProfileSegment.vue'
import NavigationLink from '../../NavigationLink.vue'

const route = useRoute()
const router = useRouter()
type SidebarNavigationModule = VisibleNavigationModule & { directRoute: VisibleNavigationRoute | undefined }

function getDirectRoute(module: VisibleNavigationModule) {
  const [entry] = module.routes
  return module.routes.length === 1 && entry && !('separator' in entry) ? entry : undefined
}

const navigation = computed<SidebarNavigationModule[]>(() => visibleNavigation(allowsPermission).map((module) => ({ ...module, directRoute: getDirectRoute(module) })))
const current = computed(() => activeNavigationEntry(route.path, (to) => router.resolve(to), navigation.value))
const openGroups = ref(new Set<string>())
const navigationElement = ref<HTMLElement>()
const showTopFade = ref(false)
const showBottomFade = ref(false)

function toggleGroup(name: string) {
  const groups = openGroups.value
  if (groups.has(name)) groups.delete(name)
  else groups.add(name)
  void nextTick(updateScrollFades)
}

function isActiveRoute(entry: VisibleNavigationRoute) {
  return route.name === entry.name || current.value?.entry === entry
}

function measureGroup(element: Element) {
  const group = element as HTMLElement
  const height = group.children[0].getBoundingClientRect().height
  group.style.setProperty('--sidebar-group-height', `${height}px`)
}

function updateScrollFades() {
  const element = navigationElement.value
  if (!element) return
  showTopFade.value = element.scrollTop > 4
  showBottomFade.value = element.scrollTop + element.clientHeight < element.scrollHeight - 4
}

watch(
  navigation,
  (modules) => {
    for (const module of modules) openGroups.value.add(module.name)
    void nextTick(updateScrollFades)
  },
  { immediate: true }
)

watch(
  () => current.value?.module.name,
  (name) => {
    if (name) openGroups.value.add(name)
  }
)

onMounted(() => {
  updateScrollFades()
  window.addEventListener('resize', updateScrollFades)
})

onBeforeUnmount(() => window.removeEventListener('resize', updateScrollFades))
</script>

<template>
  <aside
    class="relative hidden min-h-0 h-full w-full text-on-surface lg:block"
    style="--sidebar-scroll-fade-height: 72px; --sidebar-scroll-fade-blur: 6px; --sidebar-scroll-fade-color: var(--md-sys-color-surface-container-low)"
  >
    <div class="relative h-full">
      <div v-if="showTopFade" class="sidebar-scroll-fade sidebar-scroll-fade--top" aria-hidden="true" />
      <nav ref="navigationElement" aria-label="Main navigation" class="absolute inset-0 z-0 overflow-y-auto px-3 pt-16 pb-[72px]" @scroll="updateScrollFades">
        <section v-for="module in navigation" :key="module.name" class="mb-2">
          <NavigationLink v-if="module.directRoute" :entry="module.directRoute" :active="isActiveRoute(module.directRoute)" class="w-full" />

          <template v-else>
            <Button
              variant="text"
              class="w-full justify-start"
              v-bind="{ 'aria-expanded': openGroups.has(module.name), 'aria-controls': `sidebar-group-${module.name}` }"
              @click="toggleGroup(module.name)"
            >
              <template #leading><Icon :name="module.icon" /></template>
              <span class="min-w-0 flex-1 truncate text-left">{{ module.title }}</span>
              <template #trailing><Icon :name="openGroups.has(module.name) ? 'arrow-up-s' : 'arrow-down-s'" /></template>
            </Button>

            <Transition name="sidebar-collapse" @enter="measureGroup" @before-leave="measureGroup">
              <div v-if="openGroups.has(module.name)" :id="`sidebar-group-${module.name}`" class="overflow-hidden">
                <div class="space-y-1">
                  <div class="h-1"></div>
                  <template v-for="entry in module.routes" :key="entry.name">
                    <p v-if="'separator' in entry" class="ml-3 px-3 pb-1 pt-2 text-xs font-medium text-on-surface-variant">{{ entry.name }}</p>
                    <NavigationLink v-else :entry="entry" :active="isActiveRoute(entry)" class="ml-3 w-[calc(100%-0.75rem)]" />
                  </template>
                </div>
              </div>
            </Transition>
          </template>
        </section>
      </nav>
      <div v-if="showBottomFade" class="sidebar-scroll-fade sidebar-scroll-fade--bottom" aria-hidden="true" />
    </div>

    <div class="pointer-events-none absolute inset-x-0 bottom-0 z-[2] p-4 pt-2">
      <div class="pointer-events-auto">
        <ProfileSegment />
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar-scroll-fade {
  position: absolute;
  inset-inline: 0;
  z-index: 1;
  height: var(--sidebar-scroll-fade-height);
  pointer-events: none;
  backdrop-filter: blur(var(--sidebar-scroll-fade-blur));
  -webkit-backdrop-filter: blur(var(--sidebar-scroll-fade-blur));
}

.sidebar-scroll-fade--top {
  top: 0;
  background: linear-gradient(to bottom, var(--sidebar-scroll-fade-color), transparent);
  mask-image: linear-gradient(to bottom, var(--sidebar-scroll-fade-color) 50%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, var(--sidebar-scroll-fade-color) 50%, transparent);
}

.sidebar-scroll-fade--bottom {
  bottom: 0;
  background: linear-gradient(to top, var(--sidebar-scroll-fade-color), transparent);
  mask-image: linear-gradient(to top, var(--sidebar-scroll-fade-color) 50%, transparent);
  -webkit-mask-image: linear-gradient(to top, var(--sidebar-scroll-fade-color) 50%, transparent);
}

.sidebar-collapse-enter-active,
.sidebar-collapse-leave-active {
  transition: height 120ms ease-in-out;
}

.sidebar-collapse-enter-to,
.sidebar-collapse-leave-from {
  height: var(--sidebar-group-height);
}

.sidebar-collapse-enter-from,
.sidebar-collapse-leave-to {
  height: 0;
}

@media (prefers-reduced-motion: reduce) {
  .sidebar-collapse-enter-active,
  .sidebar-collapse-leave-active {
    transition: none;
  }
}
</style>
