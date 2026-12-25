import { useMemo } from 'react'
import { cars, CAR_PARTS, CAR_SCALE, type CarModel, type CarPart } from './assets'
import { Instanced, type Item } from './Instanced'
import { M } from './materials'

const MATERIAL = { paint: M.car, glass: M.carGlass, dark: M.tyre, metal: M.alloy, lamp: M.headlamp, tail: M.tail } satisfies Record<CarPart, unknown>

/** Parked cars of one model, nose toward +z. An item's colour is its paint. */
export function Cars({ items, model = 'hatch' }: { items: Item[]; model?: CarModel }) {
  // The file stores positions as fractions of CAR_SCALE to keep it small.
  const scaled = useMemo(() => items.map((it) => ({ ...it, s: it.s.map((v) => v * CAR_SCALE) as Item['s'] })), [items])
  const plain = useMemo(() => scaled.map(({ c: _, ...it }) => it), [scaled])
  return (
    <>
      {CAR_PARTS.map((part) => (
        <Instanced
          key={part}
          items={part === 'paint' ? scaled : plain}
          geometry={cars[model][part]}
          material={MATERIAL[part]}
          castShadow={part === 'paint' || part === 'dark'}
        />
      ))}
    </>
  )
}
