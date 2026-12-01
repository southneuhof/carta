import { useEffect, useRef } from 'react'
import { materialShapePath, materialShapeViewBox } from '@southneuhof/loom-m3-core/shapes'
import { bindShapePreview, initialPair, shapeSamples } from '../../../loom-m3-workbench/src/shape-library/preview'
import '../../../loom-m3-workbench/src/shape-library/gallery.css'

const samples = shapeSamples()

export default function ShapeLibraryDemo() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (root.current) return bindShapePreview(root.current)
  }, [])

  return (
    <div ref={root} className="m3-shape-library">
      <div data-shape-preview="">
        <div data-shape-stage="">
          <svg viewBox={materialShapeViewBox} data-shape-morph="" aria-hidden="true" fill="currentColor">
            <path d={materialShapePath(initialPair.from)} />
          </svg>
        </div>
        <fieldset data-shape-controls="" disabled>
          <label>From
            <select name="from" defaultValue={initialPair.from}>
              {samples.map(shape => <option key={shape.name} value={shape.name}>{shape.label}</option>)}
            </select>
          </label>
          <label>To
            <select name="to" defaultValue={initialPair.to}>
              {samples.map(shape => <option key={shape.name} value={shape.name}>{shape.label}</option>)}
            </select>
          </label>
          <div data-shape-scrubber="">
            <label>Morph progress <input name="progress" type="range" min="0" max="100" defaultValue="0" /></label>
            <span data-shape-progress="" aria-hidden="true">0%</span>
          </div>
          <button type="button" data-shape-play="" className="m3-state-layer">Play morph</button>
        </fieldset>
      </div>
      <ul data-shape-catalog="" aria-label="Material shapes">
        {samples.map(shape => (
          <li key={shape.name} data-shape-name={shape.name}>
            <svg viewBox={materialShapeViewBox} aria-hidden="true" fill="currentColor"><path d={shape.path} /></svg>
            <span>{shape.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
