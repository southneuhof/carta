<script setup lang="ts" generic="TRecord extends { id: string; name: string; assigned: boolean }, TQuery extends object">
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { ListView, useResource, type Resource, type ResourceCustomCommand } from '@southneuhof/loom'
import { Switch } from '@southneuhof/loom-m3-vue'
import { errorMessage } from '@/utils/error-message'

type SetCommand = ResourceCustomCommand<(ownerId: string, itemId: string, assigned: boolean) => Promise<unknown>, string, TRecord>
type AssignmentResource = Resource<TRecord, string, TQuery, Record<string, unknown>, { readonly set: SetCommand }>

const props = defineProps<{
  resource: AssignmentResource
  scope: Record<string, string>
  ownerId: string
  title: string
  slotName: 'row-actions' | 'cell:assigned'
  itemLabel: string
  itemAttr: string
  failureMessage: string
  exportable?: boolean
}>()

const { commands } = useResource(() => props.resource)
const pending = ref(new Map<string, boolean>())
const rowKey = (id: string) => `${props.ownerId}:${id}`
const canToggle = (row: TRecord) => commands.set.withContext({ record: row }).can(props.ownerId, row.id, !row.assigned)

async function toggle(row: TRecord) {
  const key = rowKey(row.id)
  const next = !row.assigned
  const command = commands.set.withContext({ record: row })
  if (!command.can(props.ownerId, row.id, next) || pending.value.has(key)) return
  pending.value.set(key, next)
  try {
    await command.run(props.ownerId, row.id, next)
  } catch (error) {
    toast.error(errorMessage(error, props.failureMessage))
  } finally {
    pending.value.delete(key)
  }
}
</script>

<template>
  <ListView :resource="resource" :scope="scope" :title="title" :export="exportable">
    <template #[slotName]="{ record }">
      <Switch
        :model-value="pending.get(rowKey(record.id)) ?? record.assigned"
        v-bind="{ [itemAttr]: record.id, 'aria-label': `${itemLabel} ${record.name}` }"
        :disabled="pending.has(rowKey(record.id)) || !canToggle(record)"
        @update:model-value="toggle(record)"
      />
    </template>
  </ListView>
</template>
