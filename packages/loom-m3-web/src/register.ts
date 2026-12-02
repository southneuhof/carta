import { installActionToggle } from './action-toggle.js'
import { defineComboboxBehavior } from './combobox-behavior.js'
import { defineAccordion } from './components/accordion.js'
import { defineAppBar } from './components/app-bar.js'
import { defineBadge } from './components/badge.js'
import { defineButtonGroup } from './components/button-group.js'
import { defineButton } from './components/button.js'
import { defineCard } from './components/card.js'
import { defineCarousel } from './components/carousel.js'
import { defineCheckbox } from './components/checkbox.js'
import { defineChip, defineChipGroup } from './components/chip.js'
import { defineCombobox } from './components/combobox.js'
import { defineContextMenu } from './components/context-menu.js'
import { defineDatePicker, defineDateRangePicker } from './components/date-picker.js'
import { defineDialog } from './components/dialog.js'
import { defineDivider } from './components/divider.js'
import { defineFabMenu, installFabMenu } from './components/fab-menu.js'
import { defineFab } from './components/fab.js'
import { defineIconButton } from './components/icon-button.js'
import { defineListItem } from './components/list-item.js'
import { defineLoadingIndicator } from './components/loading-indicator.js'
import { defineMenu } from './components/menu.js'
import { defineNavigationBar } from './components/navigation-bar.js'
import { defineNavigationRail } from './components/navigation-rail.js'
import { definePopover } from './components/popover.js'
import { defineProgress } from './components/progress.js'
import { defineRadioGroup } from './components/radio-group.js'
import { defineSearchBar } from './components/search-bar.js'
import { defineSearchView } from './components/search-view.js'
import { defineSelect } from './components/select.js'
import { defineSheet } from './components/sheet.js'
import { defineSkeleton } from './components/skeleton.js'
import { defineSlider } from './components/slider.js'
import { defineSnackbar } from './components/snackbar.js'
import { defineSplitButton } from './components/split-button.js'
import { defineSwitch } from './components/switch.js'
import { defineTabs } from './components/tabs.js'
import { defineTextField } from './components/text-field.js'
import { defineTextarea } from './components/textarea.js'
import { defineTimePickerDialog } from './components/time-picker.js'
import { defineToolbar } from './components/toolbar.js'
import { defineTooltip } from './components/tooltip.js'
import { defineMenuViewport } from './menu-viewport.js'
import { installNavigationRailExpand } from './navigation-rail-expand.js'
import { defineRemovableChip } from './removable-chip.js'
import { defineDockedSearch } from './search-view.js'
import { defineSdkSlots } from './sdk-slots.js'
import { defineSliderDisplay } from './slider-display.js'
import { installTabsScroll } from './tabs-scroll.js'
import { defineTextFieldCounter } from './text-field-counter.js'

export function defineAll() {
  if (typeof customElements === 'undefined') return
  defineSdkSlots()
  defineComboboxBehavior()
  defineMenuViewport()
  defineRemovableChip()
  defineSliderDisplay()
  defineTextFieldCounter()
  void defineDockedSearch()
  defineButton()
  defineIconButton()
  defineButtonGroup()
  defineSplitButton()
  defineCard()
  defineDivider()
  defineBadge()
  defineSkeleton()
  defineListItem()
  defineDialog()
  defineSheet()
  defineMenu()
  defineContextMenu()
  definePopover()
  defineTooltip()
  defineTabs()
  defineAccordion()
  defineTextField()
  defineTextarea()
  defineCheckbox()
  defineRadioGroup()
  defineSwitch()
  defineChip()
  defineChipGroup()
  defineSelect()
  defineCombobox()
  defineFab()
  defineFabMenu()
  defineLoadingIndicator()
  defineProgress()
  defineSlider()
  defineToolbar()
  defineNavigationRail()
  defineNavigationBar()
  defineSearchBar()
  defineSnackbar()
  void defineDatePicker()
  defineDateRangePicker()
  void defineTimePickerDialog()
  defineAppBar()
  defineCarousel()
  defineSearchView()
  installFabMenu()
  installActionToggle()
  installNavigationRailExpand()
  installTabsScroll()
}
