export function copyToClipboard(value: string) {
  return navigator.clipboard.writeText(value)
}

export function redirect(url: string) {
  const target = /^https?:\/\//i.test(url) ? url : `https://${url}`
  window.open(target, '_blank', 'noopener,noreferrer')
}

export function openInMaps(lat: number, lng: number) {
  window.open(`https://maps.google.com/?q=${lat},${lng}`, '_blank', 'noopener,noreferrer')
}
