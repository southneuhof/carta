import { installRipple } from '@southneuhof/loom-m3-core/dom/ripple'

installRipple(document)
document.addEventListener('astro:after-swap', () => installRipple(document))
