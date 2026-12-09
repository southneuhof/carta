<script setup lang="ts">
import { useRoute } from 'vue-router'
import { DetailView, useResourceRuntime } from '@southneuhof/loom'
import { permissionResource as resource } from '../permissions.resource'

const permissionResource = resource.bind(useResourceRuntime())
const route = useRoute('settings-permissions-detail')
</script>
<template><DetailView v-bind="permissionResource.detail({ id: String(route.params.permissionId) })" /></template>
