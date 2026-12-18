import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { defaultSiteUrl, renderLlmsFullTxt } from '../lib/llms'

export const GET: APIRoute = async ({ site }) => {
  const docs = await getCollection('docs')
  return new Response(renderLlmsFullTxt(docs, site ?? defaultSiteUrl), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
