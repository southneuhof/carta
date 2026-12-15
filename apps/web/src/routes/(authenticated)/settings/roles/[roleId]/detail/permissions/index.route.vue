<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ToggleAssignmentList from '@/components/ToggleAssignmentList.vue'
import { listRolePermissions } from '@/framework/routeAccess'
import { rolePermissions as resource } from './role-permissions.resource'

definePage({ meta: { permission: listRolePermissions } })

const route = useRoute('settings-roles-detail-permissions')
const roleId = computed(() => String(route.params.roleId))
</script>

<template>
  <ToggleAssignmentList
    :resource="resource"
    :scope="{ roleId }"
    :owner-id="roleId"
    title="Permissions"
    slot-name="cell:assigned"
    item-label="Permission"
    item-attr="data-permission"
    failure-message="Permission update failed."
    :exportable="false"
  />
</template>
