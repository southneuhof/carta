import { hasInjectionContext, inject, type InjectionKey } from 'vue'
import type { Coordinate } from '../contracts/location'

export interface ResolvedFrameworkUiDefaults {
  locale: string
  backLabel?: string
  saveLabel: string
  previewUnavailableLabel: string
  submitLabel: string
  loadingLabel: string
  notFoundLabel: string
  retryLabel: string
  activeFiltersLabel: (count: number) => string
  applyFiltersLabel: string
  resetFilterLabel: string
  exportLabel: string
  exportPdfLabel: string
  exportXlsxLabel: string
  exportWorksheetLabel: string
  exportWorksheetsLabel: string
  exportDocumentLabel: string
  exportPreviewLabel: string
  addLabel: string
  addRowLabel: string
  editRowLabel: string
  cancelLabel: string
  confirmTitle: string
  confirmMessage: string
  removeLabel: string
  expandLabel: string
  collapseLabel: string
  selectPlaceholder: string
  searchPlaceholder: string
  emptyOptionsLabel: string
  emptyDataLabel: string
  clearSelectionLabel: string
  moreItemsLabel: (count: number) => string
  timePlaceholder: string
  deviceLocationUnsupportedLabel: string
  defaultMapCenter: Coordinate
}

export type FrameworkUiDefaultsInput = Partial<ResolvedFrameworkUiDefaults>

export const frameworkUiDefaultsKey: InjectionKey<ResolvedFrameworkUiDefaults> = Symbol.for('loom-ui-defaults')

const baseUiDefaults: ResolvedFrameworkUiDefaults = {
  locale: 'en-US',
  submitLabel: 'Submit',
  saveLabel: 'Save',
  previewUnavailableLabel: 'Preview is unavailable for this file type.',
  loadingLabel: 'Loading…',
  notFoundLabel: 'Record not found.',
  retryLabel: 'Retry',
  activeFiltersLabel: (count) => `${count} active`,
  applyFiltersLabel: 'Apply filters',
  resetFilterLabel: 'Reset filter',
  exportLabel: 'Export',
  exportPdfLabel: 'Export as PDF',
  exportXlsxLabel: 'Export as XLSX',
  exportWorksheetLabel: 'Data',
  exportWorksheetsLabel: 'Worksheets',
  exportDocumentLabel: 'Export document',
  exportPreviewLabel: 'Export preview',
  addLabel: 'Add',
  addRowLabel: 'Add row',
  editRowLabel: 'Edit row',
  cancelLabel: 'Cancel',
  confirmTitle: 'Are you sure you want to continue?',
  confirmMessage: 'Select Continue to proceed.',
  removeLabel: 'Remove',
  expandLabel: 'Expand',
  collapseLabel: 'Collapse',
  selectPlaceholder: 'Select an option',
  searchPlaceholder: 'Search…',
  emptyOptionsLabel: 'No options available.',
  emptyDataLabel: 'No data',
  clearSelectionLabel: 'Clear selection',
  moreItemsLabel: (count) => `+${count} more`,
  timePlaceholder: 'Select time',
  deviceLocationUnsupportedLabel: 'Device location is unavailable. Search for a location or pick a point on the map.',
  defaultMapCenter: { lat: 0, lng: 0 },
}

export function resolveFrameworkUiDefaults(input: FrameworkUiDefaultsInput = {}): ResolvedFrameworkUiDefaults {
  const overrides = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined))
  return { ...baseUiDefaults, ...overrides }
}

export function useFrameworkUiDefaults(): ResolvedFrameworkUiDefaults {
  return (hasInjectionContext() ? inject(frameworkUiDefaultsKey, undefined) : undefined) ?? baseUiDefaults
}
