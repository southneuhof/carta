export const copyToClipboard = (value: string) => navigator.clipboard.writeText(value)

export const redirect = (url: string) =>
  window.open(/^https?:\/\//i.test(url) ? url : `https://${url}`, '_blank', 'noopener,noreferrer')

export const openInMaps = (lat: number, lng: number) =>
  window.open(`https://maps.google.com/?q=${lat},${lng}`, '_blank', 'noopener,noreferrer')
