<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ToggleAssignmentList from '@/components/ToggleAssignmentList.vue'
import { listRoleAssignments } from '@/framework/routeAccess'
import { roleAssignments as resource } from './role-assignments.resource'

definePage({ meta: { permission: listRoleAssignments } })

const route = useRoute('settings-users-detail-role-assignments')
const userId = computed(() => String(route.params.userId))
</script>

<template>
  <ToggleAssignmentList
    :resource="resource"
    :scope="{ userId }"
    :owner-id="userId"
    title="Role Assignments"
    slot-name="row-actions"
    item-label="Role"
    item-attr="data-role"
    failure-message="Role assignment update failed."
  />
</template>
