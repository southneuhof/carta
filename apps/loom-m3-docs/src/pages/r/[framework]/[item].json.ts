import type { APIContext, GetStaticPaths } from 'astro'
import registries from '../../../../.generated/source-registries.json'

export const getStaticPaths = (() => Object.entries(registries).flatMap(([framework, registry]) =>
  Object.entries(registry).map(([item, content]) => ({ params: { framework, item }, props: { content } })),
)) satisfies GetStaticPaths

export function GET({ props }: APIContext) {
  return Response.json(props.content)
}
