interface Segment {
  x: number
  y: number
  dx: number
  dy: number
  size: number
  start: number
}

export function createSystemsArtwork(canvas: HTMLCanvasElement) {
  const base = document.createElement('canvas')
  const light = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { alpha: false })
  const baseContext = base.getContext('2d')
  const painter = light.getContext('2d')
  if (!ctx || !baseContext || !painter) return

  const colors = {
    ground: [82, 47, 76],
    paper: [245, 213, 210],
    wash: [255, 181, 154],
    edge: [241, 153, 165],
    light: [255, 220, 202],
  }
  let width = 0
  let height = 0
  let unit: number
  let pixels: ImageData
  let distance: Float32Array
  let along: Float32Array
  const fade = Float32Array.from({ length: 1024 }, (_, i) => Math.exp(-((i / 512) ** 2.4)))

  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return false
    unit = Math.min(width, height)
    const scale = Math.min(devicePixelRatio, 2, 2400 / Math.max(width, height))
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)

    const density = Math.sqrt(48000 / (width * height))
    base.width = light.width = Math.ceil(width * density)
    base.height = light.height = Math.ceil(height * density)
    pixels = painter.createImageData(base.width, base.height)
    distance = new Float32Array(base.width * base.height)
    along = new Float32Array(distance.length)
    return true
  }

  function contour(x: number, y: number) {
    const path = new Path2D()
    path.moveTo(x, y)
    const segments: Segment[] = []
    let length = 0
    function sample(toX: number, toY: number) {
      const dx = toX - x
      const dy = toY - y
      const size = Math.hypot(dx, dy)
      if (!size) return
      segments.push({ x, y, dx: dx / size, dy: dy / size, size, start: length })
      length += size
      x = toX
      y = toY
    }
    function bend(a: number, b: number, c: number, d: number, e: number, f: number) {
      path.bezierCurveTo(a, b, c, d, e, f)
      const x0 = x
      const y0 = y
      for (let i = 1; i <= 16; i++) {
        const t = i / 16
        const u = 1 - t
        const p = u ** 3
        const q = 3 * t * u * u
        const r = 3 * t * t * u
        const s = t ** 3
        sample(p * x0 + q * a + r * c + s * e, p * y0 + q * b + r * d + s * f)
      }
    }
    function finish() {
      path.closePath()
      return { path, segments, length }
    }
    return { path, bend, finish }
  }

  function arch(lean: number) {
    const w = width
    const h = height
    const crest = w * (0.27 + 0.46 * lean)
    const top = h * ((h < 620 ? 0.19 : 0.148) - 0.025 * Math.sin(Math.PI * lean))
    const depth = h * (w <= h ? 0.22 : 0.37)
    const left = top + depth * (1.22 - 0.5 * lean)
    const right = top + depth * (0.72 + 0.5 * lean)
    const edge = contour(-0.04 * w, left)
    edge.bend(0.045 * w, top + depth * 0.22, crest * 0.43, top, crest, top)
    edge.bend(crest + (w - crest) * 0.57, top, 0.955 * w, top + depth * 0.22, 1.04 * w, right)
    edge.path.lineTo(1.04 * w, h)
    edge.path.lineTo(-0.04 * w, h)
    return edge.finish()
  }

  function mapEdges(edge: ReturnType<typeof arch>) {
    const { width: w, height: h } = base
    const step = 4
    const cols = Math.ceil(w / step) + 1
    const rows = Math.ceil(h / step) + 1
    const distances = new Float32Array(cols * rows)
    const positions = new Float32Array(cols * rows)
    for (let row = 0; row < rows; row++) {
      const py = ((row * step + 0.5) * height) / h
      for (let col = 0; col < cols; col++) {
        const px = ((col * step + 0.5) * width) / w
        const k = row * cols + col
        let nearest = Infinity
        let sign = 1
        for (const s of edge.segments) {
          const x = px - s.x
          const y = py - s.y
          const u = Math.max(0, Math.min(s.size, x * s.dx + y * s.dy))
          const d2 = (x - u * s.dx) ** 2 + (y - u * s.dy) ** 2
          if (d2 >= nearest) continue
          nearest = d2
          sign = Math.sign(s.dx * y - s.dy * x)
          positions[k] = (s.start + u) / edge.length
        }
        distances[k] = (sign * Math.sqrt(nearest)) / unit
      }
    }
    function interpolate(grid: Float32Array, k: number, x: number, y: number) {
      const a = grid[k] * (1 - x) + grid[k + 1] * x
      const b = grid[k + cols] * (1 - x) + grid[k + cols + 1] * x
      return a * (1 - y) + b * y
    }
    for (let row = 0; row < h; row++) {
      const start = Math.floor(row / step) * cols
      const y = (row % step) / step
      for (let col = 0; col < w; col++) {
        const k = start + Math.floor(col / step)
        const x = (col % step) / step
        const i = row * w + col
        distance[i] = interpolate(distances, k, x, y)
        along[i] = interpolate(positions, k, x, y)
      }
    }
  }

  const steps = 512
  const strength = new Float32Array(steps)
  const tintScale = new Float32Array(steps)
  const colorSurface = (progress: number) => {
    const { paper, wash, edge } = colors
    const { width: w, height: h } = base
    const surface = pixels.data
    const travel = 0.12 + 0.74 * progress
    for (let k = 0; k < steps; k++) {
      const angle = 2 * Math.PI * (k / steps - travel)
      strength[k] = 0.63 + 0.3 * Math.cos(angle) + 0.06 * Math.sin(2 * angle + 3 * progress)
      tintScale[k] = 512 / (0.19 + 0.105 * Math.cos(angle + 2.1 * progress - 0.6))
    }
    for (let y = 0; y < h; y++) {
      const row = 0.5 - 0.16 * (y / h - 0.5)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const d = Math.abs(distance[i])
        const u = row + (x / w - 0.5)
        const k = Math.floor((u - Math.floor(u)) * steps) & 511
        const mix = strength[k] * fade[Math.min(1023, Math.floor((d * 512) / 0.43))]
        const tint = fade[Math.min(1023, Math.floor(d * tintScale[k]))]
        for (let ch = 0; ch < 3; ch++) {
          const color = wash[ch] + (edge[ch] - wash[ch]) * tint
          surface[i * 4 + ch] = paper[ch] + (color - paper[ch]) * mix
        }
        surface[i * 4 + 3] = 255
      }
    }
    baseContext.putImageData(pixels, 0, 0)
  }

  const draw = (progress: number) => {
    if (!width || !height) return
    const edge = arch(progress)
    const ground = new Path2D()
    ground.rect(-width, -height, 3 * width, 3 * height)
    ground.addPath(edge.path)
    mapEdges(edge)
    colorSurface(progress)
    const center = 0.12 + progress * 0.76
    const halfLength = 0.46 * 0.33
    const taper = 0.46 * 1.04
    const data = pixels.data
    const resolution = Math.min(base.width, base.height)
    for (let i = 0; i < along.length; i++) {
      const k = i * 4
      const d = distance[i]
      data[k + 3] = 0
      if (d < -0.04 || d > 0.2) continue
      const offset = Math.abs(along[i] - center) - halfLength
      if (offset >= taper) continue
      const t = 1 - Math.max(0, offset) / taper
      const band = t * t * (3 - 2 * t)
      const luminance = band * Math.max(0, 1 - (d / 0.2) ** 2) ** 3
      const blur = 0.024 * band
      const lifted = d + 0.009 * band
      const u = Math.max(0, Math.min(1, 0.5 + lifted / (2 * blur)))
      const coverage = u * u * (3 - 2 * u)
      if (coverage === 0 && d < -0.012) continue
      for (let ch = 0; ch < 3; ch++) {
        const baseColor = data[k + ch]
        const color = baseColor + (colors.light[ch] - baseColor) * luminance
        data[k + ch] = colors.ground[ch] + (color - colors.ground[ch]) * coverage
      }
      const opacity = Math.min(1, (blur * resolution) / 2)
      data[k + 3] = 255 * opacity * opacity * (3 - 2 * opacity)
    }
    painter.putImageData(pixels, 0, 0)
    ctx.drawImage(base, 0, 0, width, height)
    ctx.fillStyle = 'rgb(' + colors.ground.join(',') + ')'
    ctx.fill(ground, 'evenodd')
    ctx.drawImage(light, 0, 0, width, height)
  }

  return { draw, resize }
}
