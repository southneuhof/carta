import vueRegistry from '../../../../packages/loom-m3-vue/registry.json'

export const componentPages = vueRegistry.items
  .filter(({ type }) => type === 'registry:ui')
  .map(({ name, title, description }) => ({ name, title, description }))
  .sort((first, second) => first.title.localeCompare(second.title))
