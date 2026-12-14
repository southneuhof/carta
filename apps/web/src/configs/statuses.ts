export const statusCatalog = {
  active: { color: 'success', label: 'Active' },
  non_active: { color: 'neutral', label: 'Inactive' },
  expired: { color: 'error', label: 'Expired' },
  expiring_soon: { color: 'warning', label: 'Expiring soon' },
} as const

export const editableStatusCodes = ['active', 'non_active'] as const

export const activeCatalog = {
  true: { color: 'success', label: 'Active' },
  false: { color: 'error', label: 'Inactive' },
} as const
