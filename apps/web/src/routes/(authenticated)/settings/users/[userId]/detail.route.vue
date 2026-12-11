<script setup lang="ts">
import { api } from '@/framework/api'
import { useRoute } from 'vue-router'
import { DetailView, ViewTabs, type RoutedTabItem, useResourceRuntime } from '@southneuhof/loom'
import AppRouterView from '@/components/routing/AppRouterView.vue'
import { users as resource } from '../users.resource'

const users = resource.bind(useResourceRuntime())

const route = useRoute('settings-users-detail')
const userId = route.params.userId

const tabs = [
  { permission: api.permission('GET', '/users/{userId}/role-assignments'), to: { name: 'settings-users-detail-role-assignments', params: { userId: String(userId) } }, label: 'Role Assignments' },
] satisfies readonly RoutedTabItem[]
</script>

<template>
  <div class="flex flex-col gap-2">
    <DetailView v-bind="users.detail({ id: userId })" />
    <ViewTabs label="Pengguna" :items="tabs" />
    <AppRouterView />
  </div>
</template>
