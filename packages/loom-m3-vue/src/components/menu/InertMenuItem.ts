import { defineComponent } from 'vue'

function blockClick(event: MouseEvent) {
  event.preventDefault()
  event.stopImmediatePropagation()
}

export default defineComponent({
  inheritAttrs: false,
  setup(_, { slots }) {
    return () => slots.render?.({
      props: {
        role: 'menuitem',
        'aria-disabled': 'true',
        'data-disabled': '',
        tabindex: -1,
        onClickCapture: blockClick,
      },
    })
  },
})
