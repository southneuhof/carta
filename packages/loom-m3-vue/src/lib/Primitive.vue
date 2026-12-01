<script lang="ts">
import { resolveActionAttributes } from '@southneuhof/loom-m3-core/contracts'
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
    disableLink: Boolean,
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
      const bindings = mergeProps(attrs, child.props ?? {})
      if (props.disableLink && child.type === 'a') {
        const { attributes } = resolveActionAttributes({ as: 'a', disabled: true })
        bindings.href = attributes.href
        bindings.type = attributes.type
        bindings.disabled = attributes.disabled
        bindings.role = child.props?.role ?? attributes.role
        bindings['aria-disabled'] = attributes['aria-disabled']
        bindings.tabindex = child.props?.tabindex ?? 0
      }
      const root = cloneVNode({ ...child, props: null }, bindings)
      if (children.length === 1) return root
      children[0] = root
      return children
    }
  },
})
</script>
