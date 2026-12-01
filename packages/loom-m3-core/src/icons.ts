export interface SvgPath {
  readonly d: string
}

interface SvgAttributes {
  readonly viewBox: string
  readonly fill: 'currentColor' | 'none'
  readonly stroke?: 'currentColor'
  readonly 'stroke-width'?: number
  readonly 'stroke-linecap'?: 'round'
  readonly 'stroke-linejoin'?: 'round'
}

export interface SvgIcon {
  readonly svg: SvgAttributes
  readonly path: SvgPath
}

export const check = {
  svg: { viewBox: '0 -960 960 960', fill: 'currentColor' },
  path: { d: 'm382-354 339-339q12-12 28-12t28 12q12 12 12 28.5T777-636L410-268q-12 12-28 12t-28-12L182-440q-12-12-11.5-28.5T183-497q12-12 28.5-12t28.5 12l142 143Z' },
} satisfies SvgIcon

export const close = {
  svg: { viewBox: '0 -960 960 960', fill: 'currentColor' },
  path: { d: 'M480-424 284-228q-11 11-28 11t-28-11q-11-11-11-28t11-28l196-196-196-196q-11-11-11-28t11-28q11-11 28-11t28 11l196 196 196-196q11-11 28-11t28 11q11 11 11 28t-11 28L536-480l196 196q11 11 11 28t-11 28q-11 11-28 11t-28-11L480-424Z' },
} satisfies SvgIcon

export const chevronDown = {
  svg: { viewBox: '0 -960 960 960', fill: 'currentColor' },
  path: { d: 'M480-361q-8 0-15-2.5t-13-8.5L268-556q-11-11-11-28t11-28q11-11 28-11t28 11l156 156 156-156q11-11 28-11t28 11q11 11 11 28t-11 28L508-372q-6 6-13 8.5t-15 2.5Z' },
} satisfies SvgIcon

export const submenuChevron = {
  svg: { viewBox: '0 -960 960 960', fill: 'currentColor' },
  path: { d: 'M504-480 348-636q-11-11-11-28t11-28q11-11 28-11t28 11l184 184q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13L404-268q-11 11-28 11t-28-11q-11-11-11-28t11-28l156-156Z' },
} satisfies SvgIcon

export const search = {
  svg: { viewBox: '0 -960 960 960', fill: 'currentColor' },
  path: { d: 'M380-320q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l224 224q11 11 11 28t-11 28q-11 11-28 11t-28-11L532-372q-30 24-69 38t-83 14Zm0-80q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z' },
} satisfies SvgIcon

export const add = {
  svg: { viewBox: '0 -960 960 960', fill: 'currentColor' },
  path: { d: 'M440-440H240q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h200v-200q0-17 11.5-28.5T480-760q17 0 28.5 11.5T520-720v200h200q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H520v200q0 17-11.5 28.5T480-200q-17 0-28.5-11.5T440-240v-200Z' },
} satisfies SvgIcon

export const checkboxDash = {
  svg: { viewBox: '0 -960 960 960', fill: 'currentColor' },
  path: { d: 'M240-440q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h480q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H240Z' },
} satisfies SvgIcon

export const loadingIndicator = {
  svg: { viewBox: '0 0 48 48', fill: 'currentColor' },
  path: { d: 'M24 4C29 4 28 13 33 15C38 17 44 19 44 24C44 29 35 28 33 33C31 38 29 44 24 44C19 44 20 35 15 33C10 31 4 29 4 24C4 19 13 20 15 15C17 10 19 4 24 4Z' },
} satisfies SvgIcon

export const splitChevron = {
  svg: { viewBox: '0 0 24 24', fill: 'currentColor' },
  path: { d: 'M12 14.975q-.2 0-.375-.062T11.3 14.7l-4.6-4.6q-.275-.275-.275-.7t.275-.7q.275-.275.475-.275t.7.275l3.9 3.9l3.9-3.9q.275-.275.7-.275t.7.275q.275.275.275.7t-.275.7l-4.6 4.6q-.15.15-.325.213t-.375.062' },
} satisfies SvgIcon

export const edit = {
  svg: { viewBox: '0 0 24 24', fill: 'currentColor' },
  path: { d: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm17.71-10.04a.996.996 0 0 0 0-1.41l-2.51-2.51a.996.996 0 0 0-1.41 0L14.96 5.12l3.75 3.75 2-2.66Z' },
} satisfies SvgIcon

export const calendar = {
  svg: { viewBox: '0 0 24 24', fill: 'currentColor' },
  path: { d: 'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V6c0-1.1-.9-2-2-2Zm0 16H5V9h14v11ZM5 7V6h14v1H5Z' },
} satisfies SvgIcon

export const chevronLeft = {
  svg: { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  path: { d: 'm15 6-6 6 6 6' },
} satisfies SvgIcon

export const chevronRight = {
  svg: { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  path: { d: 'm9 6 6 6-6 6' },
} satisfies SvgIcon

export const arrowBack = {
  svg: { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  path: { d: 'm12 5-7 7 7 7M5 12h14' },
} satisfies SvgIcon

export const timePickerMode = {
  svg: { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } satisfies SvgAttributes,
  paths: {
    keyboard: { d: 'M3 5h18v14H3zM7 9h.01M11 9h.01M15 9h.01M19 9h.01M7 12h.01M11 12h.01M15 12h.01M19 12h.01M8 16h8' },
    dial: { d: 'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0' },
    scroll: { d: 'M6 8l3-3 3 3M9 5v14m3-3 3 3 3-3m-3 3V5' },
  } satisfies Record<'keyboard' | 'dial' | 'scroll', SvgPath>,
}

export const linearWave = {
  pattern: { width: 24, height: 10, patternUnits: 'userSpaceOnUse' },
  path: { d: 'M0 5C4 1 8 1 12 5S20 9 24 5', fill: 'none', stroke: 'currentColor', 'stroke-width': 3 },
}

interface SvgMaskPath extends SvgPath {
  readonly fill: 'none'
  readonly stroke: 'white'
  readonly 'stroke-width': number
  readonly 'stroke-linecap': 'round'
  readonly 'stroke-linejoin'?: 'round'
  readonly pathLength: number
  readonly 'stroke-dasharray': string
}

export const checkboxCheckMask = { d: 'm210-468 172 172 367-369', fill: 'none', stroke: 'white', 'stroke-width': 104, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 2' } satisfies SvgMaskPath

export const checkboxDashMask = { d: 'M240-480h480', fill: 'none', stroke: 'white', 'stroke-width': 88, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 2' } satisfies SvgMaskPath
