<script lang="ts">
export default { render: () => null }
</script>

<script setup lang="ts">
import { api } from '@/framework/api'
import { useResourceRuntime } from '@southneuhof/loom'

definePage({
  beforeEnter: (to) => {
    if (to.name !== 'settings-users-detail') return true
    if (!useResourceRuntime().adapters.access.allows({ operation: 'detail', permission: api.permission('GET', '/users/{userId}/role-assignments') })) return true
    return {
      name: 'settings-users-detail-role-assignments',
      params: { userId: to.params.userId },
      query: to.query,
      hash: to.hash,
    }
  },
})
</script>
