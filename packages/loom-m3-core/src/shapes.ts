import {
  materialShape, materialShapeNames as androidShapeNames, Morph, morphToPath, polygonToPath, toSvgPathData,
  type MaterialShapeName,
} from '@kyralabs/m3e-shapes'

export type { MaterialShapeName }

export const materialShapeNames = Object.freeze([...androidShapeNames])
export const materialShapeViewBox = '0 0 1 1'

const paths = new Map<MaterialShapeName, string>()

export function materialShapePath(name: MaterialShapeName): string {
  const cached = paths.get(name)
  if (cached !== undefined) return cached

  const path = toSvgPathData(polygonToPath(materialShape(name)), 6)
  paths.set(name, path)
  return path
}

export function createMaterialShapeMorph({ from, to }: { from: MaterialShapeName; to: MaterialShapeName }): (progress: number) => string {
  const start = materialShapePath(from)
  if (from === to) return () => start

  const end = materialShapePath(to)
  let morph: Morph | undefined

  return progress => {
    if (!Number.isFinite(progress) || progress === 0) return start
    if (progress === 1) return end

    morph ??= new Morph(materialShape(from), materialShape(to))
    return toSvgPathData(morphToPath(morph, progress), 6)
  }
}
