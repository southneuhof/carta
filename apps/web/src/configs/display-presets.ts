import { activeCatalog, statusCatalog } from './statuses'

export const appDisplayPresets = {
  active: { renderer: 'chip', props: { options: activeCatalog } },
  statusCode: { renderer: 'chip', props: { options: statusCatalog } },
  createdAt: { format: 'datetime' },
  updatedAt: { format: 'datetime' },
  publishedAt: { format: 'datetime' },
  date: { format: 'date' },
  startDate: { format: 'date' },
  endDate: { format: 'date' },
} as const
