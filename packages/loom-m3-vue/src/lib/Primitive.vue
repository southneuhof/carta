<script lang="ts">
import { Comment, Fragment, cloneVNode, defineComponent, h, isVNode, mergeProps } from 'vue'
import type { Component, PropType, VNode } from 'vue'

function flatten(children: VNode[]): VNode[] {
  return children.filter(child => child.type !== Comment).flatMap(child =>
    child.type === Fragment && Array.isArray(child.children) ? flatten(child.children.filter(isVNode)) : child,
  )
}

export default defineComponent({
  inheritAttrs: false,
  props: {
    as: { type: [String, Object, Function] as PropType<string | Component>, default: 'div' },
    asChild: Boolean,
  },
  setup(props, { attrs, slots }) {
    return () => {
      if (!props.asChild && props.as !== 'template') {
        return typeof props.as === 'string'
          ? h(props.as, attrs, slots.default?.())
          : h(props.as, attrs, slots)
      }

      const children = flatten(slots.default?.() ?? [])
      const child = children[0]
      if (!child) return null
      const root = cloneVNode({ ...child, props: null }, mergeProps(attrs, child.props ?? {}))
      if (children.length === 1) return root
      children[0] = root
      return children
    }
  },
})
</script>
