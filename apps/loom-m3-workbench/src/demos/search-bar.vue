<script setup lang="ts">
import { SearchBar } from '@southneuhof/loom-m3-vue/components/search-bar/index'
import { ref } from 'vue'

const search = ref('')
const submittedSearch = ref('')
</script>

<template>
  <SearchBar
    v-model="search"
    ariaLabel="Search project files"
    placeholder="Search project files"
    class="max-w-120"
    @submit="submittedSearch = $event"
    @clear="submittedSearch = ''"
  />
  <output v-if="submittedSearch" class="m3-body-medium">Search for “{{ submittedSearch }}”</output>
</template>
