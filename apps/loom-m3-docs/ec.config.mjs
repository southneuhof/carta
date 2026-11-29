import { pluginLineNumbers } from '@expressive-code/plugin-line-numbers'

export default {
  plugins: [pluginLineNumbers()],
  defaultProps: { frame: 'none', showLineNumbers: false },
  styleOverrides: { frames: { frameBoxShadowCssValue: 'none' } },
  useDarkModeMediaQuery: false,
  themeCssSelector: theme => `[data-theme="${theme.type}"]`,
}
