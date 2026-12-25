/** Dimensions of the ILLUSTRATIVE massing. Not the approved Grand Oak design. */
export const B = {
  width: 24,
  depth: 12,
  plinth: 0.6,
  ground: 4,
  floorH: 3.1,
  floors: 8,
}
export const floorBase = (i: number) => B.plinth + B.ground + (i - 1) * B.floorH
export const ROOF = floorBase(B.floors + 1)

export type Box3 = { min: [number, number, number]; max: [number, number, number] }

export const HIGHLIGHTS: Record<string, { box: Box3; anchor: [number, number, number] }> = {
  'ex-entrance': { box: { min: [-6.4, 0.65, 5.1], max: [2.4, 4.55, 9.4] }, anchor: [-5.4, 4.55, 9.4] },
  'ex-residential': { box: { min: [-12.3, floorBase(3), -6.3], max: [12.3, floorBase(6), 6.35] }, anchor: [10.5, floorBase(5) + 1, 6.4] },
  'ex-layouts': { box: { min: [-12.15, floorBase(5), 0], max: [-3.62, floorBase(6), 7.5] }, anchor: [-10.8, floorBase(6), 7.5] },
  'ex-light': { box: { min: [11.7, floorBase(1), -4.9], max: [13.1, ROOF, 4.9] }, anchor: [13.1, floorBase(7), 1.5] },
  'ex-balcony': { box: { min: [3.02, floorBase(7), 4.8], max: [7.48, floorBase(8), 7.45] }, anchor: [3.1, floorBase(7) + 1.2, 7.45] },
}

export const unitBox = (floor: number): Box3 => ({
  min: [2.95, floorBase(floor), 0.5],
  max: [12.3, floorBase(floor + 1), 7.8],
})
