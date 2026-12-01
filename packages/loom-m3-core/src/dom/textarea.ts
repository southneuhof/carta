export function resizeTextarea(field: HTMLTextAreaElement, rows: number): () => void {
  const { height, minHeight } = field.style
  field.style.minHeight = `${rows}lh`
  field.style.height = '0px'
  field.style.height = `${field.scrollHeight}px`

  return () => {
    field.style.height = height
    field.style.minHeight = minHeight
  }
}
