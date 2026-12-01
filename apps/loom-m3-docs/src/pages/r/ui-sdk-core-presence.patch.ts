import patch from '../../../../../patches/ui-sdk-core-presence.patch?raw'

export function GET() {
  return new Response(patch, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
