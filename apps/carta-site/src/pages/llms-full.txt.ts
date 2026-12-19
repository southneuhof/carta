import type { APIRoute } from 'astro'
import { renderLlmsFullTxt, renderLlmsResponse } from '../lib/llms'

export const GET: APIRoute = ({ site }) => renderLlmsResponse(site, 'text/plain', renderLlmsFullTxt)
