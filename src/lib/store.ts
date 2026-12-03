import { create } from 'zustand'
import type { ApartmentRoomId, Layout } from '../data/layouts'
import { detectQuality, detectWebGL, prefersReducedMotion, type Quality } from './device'

export type ApartmentView = 'exterior' | 'interior' | 'plan'
export type PlanMode = '2d' | '3d'

type State = {
  webgl: boolean
  quality: Quality
  reducedMotion: boolean
  ready: boolean
  /** id of the story shot nearest to the viewport centre */
  activeShot: string
  aptView: ApartmentView
  aptRoom: ApartmentRoomId
  planLayout: Layout['id']
  planMode: PlanMode
  planRoom: string | null
  amenity: number
  floor: number
  hoverFloor: number | null
  hotspot: string | null
  set: (patch: Partial<Omit<State, 'set'>>) => void
}

export const useStore = create<State>((set) => ({
  webgl: detectWebGL(),
  quality: detectQuality(),
  reducedMotion: prefersReducedMotion(),
  ready: false,
  activeShot: 'hero',
  aptView: 'interior',
  aptRoom: 'living',
  planLayout: 'a',
  planMode: '2d',
  planRoom: null,
  amenity: 0,
  floor: 7,
  hoverFloor: null,
  hotspot: null,
  set: (patch) => set(patch),
}))
