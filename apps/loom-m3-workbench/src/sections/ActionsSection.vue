<script setup lang="ts">
import {
  Button,
  ButtonGroup,
  ButtonGroupItem,
  Fab,
  FabMenu,
  FabMenuItem,
  IconButton,
  SplitButton,
  SplitButtonMenuItem,
} from '@southneuhof/loom-m3'
import type { ButtonProps, IconButtonProps, SplitButtonProps } from '@southneuhof/loom-m3'
import { reactive, ref } from 'vue'

const buttonVariants = ['elevated', 'filled', 'tonal', 'outlined', 'text'] as const satisfies readonly ButtonProps['variant'][]
const iconVariants = ['filled', 'tonal', 'outlined', 'standard'] as const satisfies readonly IconButtonProps['variant'][]
const splitVariants = ['elevated', 'filled', 'tonal', 'outlined'] as const satisfies readonly SplitButtonProps['variant'][]
const compactSizes = ['xs', 'sm', 'md'] as const
const buttonSizes = [...compactSizes, 'lg', 'xl'] as const
const widths = ['narrow', 'default', 'wide'] as const
const periods = ['Day', 'Week', 'Month']
const emphasis = ['Bold', 'Italic', 'Underline']
const menuActions = ['Save a copy', 'Export as PDF', 'Download']
const star = 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'

const pinned = ref(false)
const saved = ref(false)
const favorite = ref(false)
const standardSingle = ref<string | string[] | undefined>('Week')
const standardMultiple = ref<string | string[] | undefined>(['Bold'])
const connectedSingle = reactive<Record<(typeof compactSizes)[number], string | string[] | undefined>>({
  xs: 'Day',
  sm: 'Week',
  md: 'Month',
})
const connectedMultiple = reactive<Record<(typeof compactSizes)[number], string | string[] | undefined>>({
  xs: ['Bold'],
  sm: ['Italic'],
  md: ['Underline'],
})
const actionCount = ref(0)
const lastAction = ref('')
const saves = ref(0)
const lastMenuAction = ref('')
const lastFabAction = ref('')
const lastFabMenuAction = ref('')
</script>

<template>
  <section id="actions" aria-labelledby="actions-title" class="pb-12">
    <h1 id="actions-title" class="m3-headline-large-emphasized mb-6">Actions</h1>

    <div class="grid gap-5">
      <section class="action-panel" aria-labelledby="error-tone-title">
        <h2 id="error-tone-title" class="m3-title-large-emphasized">Error tone</h2>
        <div class="action-row">
          <Button tone="error">Delete</Button>
          <Button variant="outlined" tone="error">Remove access</Button>
          <IconButton tone="error" aria-label="Delete item">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19q0 1 1 1h10q1 0 1-1V7H6zm3-9h2v7H9zm4 0h2v7h-2zM9 4h6l1 1h4v2H4V5h4z" /></svg>
          </IconButton>
          <SplitButton variant="tonal" tone="error" menu-aria-label="More removal options">
            Remove
            <template #menu><SplitButtonMenuItem>Remove all</SplitButtonMenuItem></template>
          </SplitButton>
        </div>
      </section>

      <section class="action-panel" aria-labelledby="button-title">
        <h2 id="button-title" class="m3-title-large-emphasized">Button</h2>

        <div class="action-row">
          <Button v-for="variant in buttonVariants" :key="variant" :variant="variant" class="capitalize">
            {{ variant }}
          </Button>
        </div>

        <div class="action-row">
          <Button v-for="size in buttonSizes" :key="size" :size="size" variant="tonal" class="uppercase">
            {{ size }}
          </Button>
        </div>

        <div class="action-row">
          <Button v-model:selected="pinned" toggle>
            <template #leading>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="m16 9 3 3v2h-6v7l-1 1-1-1v-7H5v-2l3-3V4H6V2h12v2h-2z" />
              </svg>
            </template>
            Pin
          </Button>

          <Button v-model:selected="saved" variant="outlined" shape="square" toggle>
            Save
            <template #trailing>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="m9 16.17-4.17-4.17-1.42 1.41L9 19 21 7l-1.41-1.41z" />
              </svg>
            </template>
          </Button>

          <Button disabled>Disabled</Button>
          <Button variant="outlined" disabled>Disabled outline</Button>
        </div>
      </section>

      <section class="action-panel" aria-labelledby="icon-button-title">
        <h2 id="icon-button-title" class="m3-title-large-emphasized">Icon button</h2>

        <div class="action-row">
          <div v-for="variant in iconVariants" :key="variant" class="grid justify-items-center gap-2">
            <IconButton :variant="variant" :aria-label="`${variant} star`">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path :d="star" />
              </svg>
            </IconButton>
            <span class="m3-label-medium capitalize">{{ variant }}</span>
          </div>
        </div>

        <div class="grid w-fit grid-cols-[auto_repeat(3,minmax(0,1fr))] items-center justify-items-center gap-3">
          <span></span>
          <span v-for="width in widths" :key="width" class="m3-label-medium capitalize">{{ width }}</span>
          <template v-for="size in compactSizes" :key="size">
            <span class="m3-label-medium uppercase">{{ size }}</span>
            <IconButton
              v-for="width in widths"
              :key="width"
              :size="size"
              :width="width"
              :aria-label="`${size} ${width} add`"
              variant="tonal"
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" />
              </svg>
            </IconButton>
          </template>
        </div>

        <div class="action-row">
          <IconButton v-model:selected="favorite" toggle shape="square" variant="filled" aria-label="Favorite">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
              <path :d="star" />
            </svg>
            <template #selected>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path :d="star" />
              </svg>
            </template>
          </IconButton>

          <IconButton v-for="variant in iconVariants" :key="variant" :variant="variant" :aria-label="`Disabled ${variant} star`" disabled>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path :d="star" />
            </svg>
          </IconButton>
        </div>
      </section>

      <section class="action-panel" aria-labelledby="button-group-title">
        <h2 id="button-group-title" class="m3-title-large-emphasized">Button group</h2>

        <div class="group-samples">
          <div class="grid justify-items-start gap-3">
            <h3 class="m3-title-medium">Single select</h3>
            <span class="m3-label-medium text-on-surface-variant">Standard</span>
            <ButtonGroup v-model="standardSingle" aria-label="Standard time range">
              <ButtonGroupItem v-for="period in periods" :key="period" :value="period">{{ period }}</ButtonGroupItem>
            </ButtonGroup>

            <span class="m3-label-medium text-on-surface-variant">Connected</span>
            <ButtonGroup
              v-for="size in compactSizes"
              :key="size"
              v-model="connectedSingle[size]"
              :size="size"
              :aria-label="`${size} connected time range`"
              variant="connected"
            >
              <ButtonGroupItem v-for="period in periods" :key="period" :value="period">{{ period }}</ButtonGroupItem>
            </ButtonGroup>
          </div>

          <div class="grid justify-items-start gap-3">
            <h3 class="m3-title-medium">Multiple select</h3>
            <span class="m3-label-medium text-on-surface-variant">Standard</span>
            <ButtonGroup v-model="standardMultiple" type="multiple" aria-label="Standard text styles">
              <ButtonGroupItem v-for="style in emphasis" :key="style" :value="style">{{ style }}</ButtonGroupItem>
            </ButtonGroup>

            <span class="m3-label-medium text-on-surface-variant">Connected</span>
            <ButtonGroup
              v-for="size in compactSizes"
              :key="size"
              v-model="connectedMultiple[size]"
              :size="size"
              :aria-label="`${size} connected text styles`"
              variant="connected"
              type="multiple"
            >
              <ButtonGroupItem v-for="style in emphasis" :key="style" :value="style">{{ style }}</ButtonGroupItem>
            </ButtonGroup>
          </div>
        </div>

        <div class="grid justify-items-start gap-3">
          <h3 class="m3-title-medium">Actions only</h3>
          <ButtonGroup type="none" aria-label="History actions">
            <ButtonGroupItem
              v-for="action in ['Undo', 'Redo']"
              :key="action"
              @click="actionCount++; lastAction = action"
            >
              {{ action }}
            </ButtonGroupItem>
          </ButtonGroup>
          <output v-if="lastAction" class="m3-body-medium">{{ lastAction }} · {{ actionCount }}</output>
        </div>
      </section>

      <section class="action-panel" aria-labelledby="split-button-title">
        <h2 id="split-button-title" class="m3-title-large-emphasized">Split button</h2>

        <div class="action-row">
          <SplitButton
            v-for="variant in splitVariants"
            :key="variant"
            :variant="variant"
            :menu-aria-label="`More ${variant} save options`"
            class="capitalize"
            @click="saves++"
          >
            {{ variant }}
            <template #menu>
              <SplitButtonMenuItem v-for="action in menuActions" :key="action" @select="lastMenuAction = action">
                {{ action }}
              </SplitButtonMenuItem>
            </template>
          </SplitButton>
        </div>

        <div class="action-row">
          <SplitButton
            v-for="size in compactSizes"
            :key="size"
            :size="size"
            :menu-aria-label="`More ${size} save options`"
            variant="tonal"
            @click="saves++"
          >
            Save {{ size }}
            <template #menu>
              <SplitButtonMenuItem v-for="action in menuActions" :key="action" @select="lastMenuAction = action">
                {{ action }}
              </SplitButtonMenuItem>
            </template>
          </SplitButton>
        </div>

        <output class="m3-body-medium">
          Saves {{ saves }}<template v-if="lastMenuAction"> · {{ lastMenuAction }}</template>
        </output>
      </section>

      <section class="action-panel" aria-labelledby="fab-title">
        <h2 id="fab-title" class="m3-title-large-emphasized">Floating action buttons</h2>
        <div class="action-row">
          <Fab size="sm" aria-label="Add favorite" @click="lastFabAction = 'Favorite added'">
            <template #icon><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="star" /></svg></template>
          </Fab>
          <Fab color="secondary" aria-label="Pin favorite" @click="lastFabAction = 'Favorite pinned'">
            <template #icon><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="star" /></svg></template>
          </Fab>
          <Fab size="lg" color="tertiary" aria-label="Save favorite" @click="lastFabAction = 'Favorite saved'">
            <template #icon><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="star" /></svg></template>
          </Fab>
          <Fab size="md" color="surface" extended lowered @click="lastFabAction = 'Project created'">New project</Fab>
        </div>
        <output v-if="lastFabAction" class="m3-body-medium">{{ lastFabAction }}</output>
      </section>

      <section class="action-panel" aria-labelledby="fab-menu-title">
        <h2 id="fab-menu-title" class="m3-title-large-emphasized">FAB menu</h2>
        <div class="flex min-h-58 items-end justify-between gap-4">
          <output v-if="lastFabMenuAction" class="m3-body-medium">{{ lastFabMenuAction }}</output>
          <FabMenu class="ms-auto" aria-label="Create" close-aria-label="Close create actions">
            <FabMenuItem @select="lastFabMenuAction = 'Folder created'">New folder</FabMenuItem>
            <FabMenuItem @select="lastFabMenuAction = 'Document created'">New document</FabMenuItem>
          </FabMenu>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
.action-panel {
  display: grid;
  min-width: 0;
  gap: 24px;
  padding: clamp(12px, 3vw, 28px);
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-large);
  background: var(--md-sys-color-surface-container-lowest);
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.group-samples {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: 24px;
}

.group-samples :deep([data-slot='button-group']) {
  max-width: 100%;
  overflow-wrap: anywhere;
}

@media (max-width: 520px) {
  .group-samples :deep([data-size='md'] > [data-slot='button-group-item']) {
    flex-shrink: 1;
    min-width: 0;
    white-space: normal;
  }
}
</style>
