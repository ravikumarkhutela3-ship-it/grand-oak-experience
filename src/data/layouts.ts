/**
 * ILLUSTRATIVE sample layouts. These are not approved Grand Oak plans.
 * The same data drives both the 2D drawing and the 3D model, so replacing it
 * with approved geometry updates both views.
 * Units are drawing units (roughly metres) and are never shown as areas.
 */
export type Rect = { x: number; z: number; w: number; d: number }
export type RoomType = 'living' | 'bedroom' | 'kitchen' | 'bath' | 'balcony' | 'hall' | 'study'
export type Room = Rect & { id: string; name: string; type: RoomType }
export type Wall = { x1: number; z1: number; x2: number; z2: number; kind: 'wall' | 'window' | 'rail' | 'slider' }
export type FurnitureKind =
  | 'sofa' | 'armchair' | 'coffee' | 'tv' | 'bed' | 'wardrobe' | 'counter' | 'fridge'
  | 'dining' | 'plant' | 'rug' | 'basin' | 'wc' | 'shower' | 'desk' | 'bench' | 'lamp'
export type Furniture = { kind: FurnitureKind; x: number; z: number; w: number; d: number; rot?: number }
export type Hotspot = { id: string; room: string; x: number; y: number; z: number; title: string; body: string }
export type Layout = {
  id: 'a' | 'b' | 'c'
  name: string
  summary: string
  rooms: Room[]
  walls: Wall[]
  furniture: Furniture[]
  hotspots: Hotspot[]
}

const w = (x1: number, z1: number, x2: number, z2: number, kind: Wall['kind'] = 'wall'): Wall => ({ x1, z1, x2, z2, kind })
const r = (id: string, name: string, type: RoomType, x: number, z: number, wd: number, d: number): Room => ({ id, name, type, x, z, w: wd, d })
const f = (kind: FurnitureKind, x: number, z: number, wd: number, d: number, rot = 0): Furniture => ({ kind, x, z, w: wd, d, rot })

const layoutA: Layout = {
  id: 'a',
  name: 'Sample A',
  summary: 'Open living room that runs out to a front balcony, with one large bedroom beside it.',
  rooms: [
    r('living', 'Living room', 'living', -5.5, -0.5, 6, 4.5),
    r('kitchen', 'Kitchen', 'kitchen', -5.5, -4, 4, 3.5),
    r('hall', 'Entry and dining', 'hall', -1.5, -4, 2.5, 3.5),
    r('bedroom', 'Bedroom', 'bedroom', 0.5, -0.5, 5, 4.5),
    r('bath', 'Bathroom', 'bath', 1, -4, 2.2, 3.5),
    r('study', 'Flexible room', 'study', 3.2, -4, 2.3, 3.5),
    r('balcony', 'Balcony', 'balcony', -5.5, 4, 6, 1.7),
  ],
  walls: [
    w(-5.5, -4, -0.9, -4), w(0.3, -4, 1, -4), w(1, -4, 5.5, -4, 'window'),
    w(-5.5, -4, -5.5, -2.8), w(-5.5, -2.8, -5.5, -1.4, 'window'), w(-5.5, -1.4, -5.5, 4),
    w(5.5, -4, 5.5, 0.8), w(5.5, 0.8, 5.5, 2.8, 'window'), w(5.5, 2.8, 5.5, 4),
    w(-5.5, 4, -4.6, 4), w(-4.6, 4, -0.4, 4, 'slider'), w(-0.4, 4, 1.6, 4), w(1.6, 4, 4.4, 4, 'window'), w(4.4, 4, 5.5, 4),
    w(0.5, -0.5, 0.5, 0), w(0.5, 1.2, 0.5, 4),
    w(0.5, -0.5, 1, -0.5), w(1, -4, 1, -0.5), w(1, -0.5, 1.5, -0.5), w(2.6, -0.5, 3.7, -0.5), w(4.8, -0.5, 5.5, -0.5), w(3.2, -4, 3.2, -0.5),
    w(-1.5, -4, -1.5, -2.4), w(-5.5, -0.5, -3.8, -0.5),
    w(-5.5, 5.7, 0.5, 5.7, 'rail'), w(-5.5, 4, -5.5, 5.7, 'rail'), w(0.5, 4, 0.5, 5.7, 'rail'),
  ],
  furniture: [
    f('rug', -3, 1.7, 3.4, 2.6),
    f('sofa', -4.7, 1.7, 2.7, 1, 90),
    f('coffee', -3.1, 1.7, 0.75, 1.3),
    f('armchair', -2.8, 3.25, 0.85, 0.85, 180),
    f('tv', 0.2, 2.5, 2, 0.4, -90),
    f('lamp', -5, 3.4, 0.4, 0.4),
    f('plant', -0.1, 0.2, 0.55, 0.55),
    f('counter', -3.5, -3.6, 3.8, 0.7),
    f('counter', -5.1, -2.25, 2, 0.7, 90),
    f('fridge', -1.95, -2.95, 0.75, 0.75, -90),
    f('dining', -0.4, -1.9, 1.1, 1.1),
    f('bed', 3.7, 1.9, 2.1, 2.3, -90),
    f('wardrobe', 1.9, -0.15, 1.6, 0.6),
    f('bench', 1.3, 2.9, 1.4, 0.5, 90),
    f('plant', 5, 3.5, 0.5, 0.5),
    f('basin', 1.45, -2.6, 0.9, 0.55, 90),
    f('wc', 2.65, -1.5, 0.5, 0.75, -90),
    f('shower', 2.1, -3.45, 2.1, 1.05),
    f('desk', 4.35, -3.5, 1.7, 0.65),
    f('armchair', 4.9, -1.5, 0.7, 0.7, -100),
    f('armchair', -3.8, 4.9, 0.75, 0.75, 20),
    f('coffee', -2.7, 4.9, 0.6, 0.6),
    f('armchair', -1.6, 4.9, 0.75, 0.75, -20),
    f('plant', -5, 5.2, 0.55, 0.55),
    f('plant', 0, 5.2, 0.55, 0.55),
  ],
  hotspots: [
    { id: 'sofa', room: 'living', x: -4.6, y: 1.05, z: 1.7, title: 'Seating wall', body: 'A long sofa faces the media wall and leaves a clear path to the balcony.' },
    { id: 'slider', room: 'living', x: -2.5, y: 1.9, z: 4, title: 'Sliding glazing', body: 'Wide glass doors let the living room borrow light and air from the balcony.' },
    { id: 'bed', room: 'bedroom', x: 4, y: 1.15, z: 1.9, title: 'Bed wall', body: 'The headboard sits on a solid wall, with windows to the front and side.' },
    { id: 'wardrobe', room: 'bedroom', x: 1.9, y: 2.3, z: -0.15, title: 'Storage run', body: 'A full-height wardrobe keeps the rest of the floor open.' },
    { id: 'counter', room: 'kitchen', x: -3.7, y: 1.3, z: -3.6, title: 'L-shaped counter', body: 'Cooking, washing and preparation along two walls, next to a side window.' },
    { id: 'dining', room: 'kitchen', x: -0.4, y: 1.1, z: -1.9, title: 'Dining spot', body: 'A compact round table between the entrance and the kitchen.' },
    { id: 'rail', room: 'balcony', x: -2.7, y: 1.25, z: 5.7, title: 'Balcony edge', body: 'A glass guard with a bronze handrail keeps the view open when seated.' },
  ],
}

const layoutB: Layout = {
  id: 'b',
  name: 'Sample B',
  summary: 'Two bedrooms on either side of a central living room, with a shared front balcony.',
  rooms: [
    r('bedroom', 'Bedroom one', 'bedroom', -6, -0.4, 4, 4.4),
    r('living', 'Living room', 'living', -2, -0.4, 4.4, 4.4),
    r('bedroom2', 'Bedroom two', 'bedroom', 2.4, -0.4, 3.6, 4.4),
    r('bath', 'Bathroom', 'bath', -6, -4, 2.6, 3.6),
    r('hall', 'Entry and dining', 'hall', -3.4, -4, 3.4, 3.6),
    r('kitchen', 'Kitchen', 'kitchen', 0, -4, 3.6, 3.6),
    r('study', 'Utility', 'study', 3.6, -4, 2.4, 3.6),
    r('balcony', 'Balcony', 'balcony', -2, 4, 8, 1.7),
  ],
  walls: [
    w(-6, -4, -2.6, -4), w(-1.4, -4, 0, -4), w(0, -4, 3.6, -4, 'window'), w(3.6, -4, 6, -4),
    w(-6, -4, -6, 0.8), w(-6, 0.8, -6, 2.8, 'window'), w(-6, 2.8, -6, 4),
    w(6, -4, 6, 0.8), w(6, 0.8, 6, 2.8, 'window'), w(6, 2.8, 6, 4),
    w(-6, 4, -5.2, 4), w(-5.2, 4, -2.8, 4, 'window'), w(-2.8, 4, -1.6, 4), w(-1.6, 4, 2, 4, 'slider'), w(2, 4, 3, 4), w(3, 4, 5.4, 4, 'window'), w(5.4, 4, 6, 4),
    w(-2, -0.4, -2, 0), w(-2, 1.2, -2, 4), w(2.4, -0.4, 2.4, 0), w(2.4, 1.2, 2.4, 4),
    w(-6, -0.4, -3.4, -0.4), w(-3.4, -0.4, -2, -0.4), w(2.4, -0.4, 6, -0.4),
    w(-3.4, -4, -3.4, -2), w(-3.4, -0.9, -3.4, -0.4), w(3.6, -4, 3.6, -2), w(3.6, -0.9, 3.6, -0.4),
    w(-2, 5.7, 6, 5.7, 'rail'), w(-2, 4, -2, 5.7, 'rail'), w(6, 4, 6, 5.7, 'rail'),
  ],
  furniture: [
    f('rug', 0.2, 1.8, 2.8, 2.4),
    f('sofa', -1.4, 1.9, 2.4, 0.95, 90),
    f('coffee', 0.15, 1.9, 0.7, 1.15),
    f('tv', 2.1, 2.5, 1.8, 0.35, -90),
    f('bed', -4.5, 1.7, 2, 2.2, 90),
    f('wardrobe', -4.9, -0.05, 1.8, 0.6),
    f('bed', 4.6, 1.8, 1.7, 2.1, -90),
    f('wardrobe', 4.6, -0.05, 1.7, 0.6),
    f('counter', 1.8, -3.6, 3.4, 0.7),
    f('fridge', 3.1, -2.6, 0.75, 0.75, -90),
    f('dining', -1.6, -2.2, 1.4, 1.4),
    f('plant', -0.4, -3.5, 0.5, 0.5),
    f('basin', -5.55, -2.6, 1, 0.55, 90),
    f('wc', -4.1, -1.2, 0.5, 0.75, 180),
    f('shower', -4.7, -3.45, 2.4, 1),
    f('desk', 5.1, -3.5, 1.6, 0.7),
    f('armchair', 0.4, 4.9, 0.75, 0.75, 20),
    f('coffee', 1.5, 4.9, 0.55, 0.55),
    f('armchair', 2.6, 4.9, 0.75, 0.75, -20),
    f('plant', 5.5, 5.15, 0.6, 0.6),
    f('lamp', -1.55, 3.55, 0.4, 0.4),
  ],
  hotspots: [
    { id: 'sofa', room: 'living', x: -1.4, y: 1.05, z: 1.9, title: 'Central living', body: 'The shared room sits between the two bedrooms and opens to the balcony.' },
    { id: 'bed', room: 'bedroom', x: -4.4, y: 1.15, z: 1.7, title: 'Bedroom one', body: 'A front window and a side window give light from two directions.' },
    { id: 'bed2', room: 'bedroom2', x: 4.5, y: 1.15, z: 1.8, title: 'Bedroom two', body: 'A second private room, usable for family, guests or work.' },
    { id: 'counter', room: 'kitchen', x: 1.2, y: 1.3, z: -3.6, title: 'Straight counter', body: 'A single run under a wide window, open to the dining area.' },
    { id: 'rail', room: 'balcony', x: 3.8, y: 1.25, z: 5.7, title: 'Long balcony', body: 'One continuous ledge serving the living room and a bedroom.' },
  ],
}

const layoutC: Layout = {
  id: 'c',
  name: 'Sample C',
  summary: 'A compact plan: combined living and kitchen, one bedroom and a corner balcony.',
  rooms: [
    r('living', 'Living room', 'living', -4.2, -0.2, 4.6, 3.8),
    r('kitchen', 'Kitchen', 'kitchen', -4.2, -3.6, 4.6, 3.4),
    r('bedroom', 'Bedroom', 'bedroom', 0.4, -0.2, 3.8, 3.8),
    r('bath', 'Bathroom', 'bath', 0.4, -3.6, 2.2, 3.4),
    r('hall', 'Entry', 'hall', 2.6, -3.6, 1.6, 3.4),
    r('balcony', 'Balcony', 'balcony', -4.2, 3.6, 4.6, 1.6),
  ],
  walls: [
    w(-4.2, -3.6, -3.4, -3.6), w(-3.4, -3.6, -1.2, -3.6, 'window'), w(-1.2, -3.6, 2.9, -3.6), w(4, -3.6, 4.2, -3.6),
    w(-4.2, -3.6, -4.2, 0.4), w(-4.2, 0.4, -4.2, 2.4, 'window'), w(-4.2, 2.4, -4.2, 3.6),
    w(4.2, -3.6, 4.2, 0.6), w(4.2, 0.6, 4.2, 2.6, 'window'), w(4.2, 2.6, 4.2, 3.6),
    w(-4.2, 3.6, -3.6, 3.6), w(-3.6, 3.6, -0.4, 3.6, 'slider'), w(-0.4, 3.6, 1.2, 3.6), w(1.2, 3.6, 3.4, 3.6, 'window'), w(3.4, 3.6, 4.2, 3.6),
    w(0.4, -3.6, 0.4, -0.2), w(0.4, -0.2, 0.4, 0.2), w(0.4, 1.4, 0.4, 3.6),
    w(0.4, -0.2, 1, -0.2), w(2.1, -0.2, 4.2, -0.2), w(2.6, -3.6, 2.6, -0.2),
    w(-4.2, 5.2, 0.4, 5.2, 'rail'), w(-4.2, 3.6, -4.2, 5.2, 'rail'), w(0.4, 3.6, 0.4, 5.2, 'rail'),
  ],
  furniture: [
    f('rug', -2.2, 1.6, 2.8, 2.2),
    f('sofa', -3.45, 1.6, 2.2, 0.95, 90),
    f('coffee', -2, 1.6, 0.65, 1),
    f('tv', 0.1, 2.4, 1.6, 0.35, -90),
    f('counter', -2.2, -3.2, 3.8, 0.7),
    f('fridge', -0.05, -2.3, 0.75, 0.75, -90),
    f('dining', -2.3, -1.4, 1.2, 1.2),
    f('bed', 2.8, 1.7, 1.9, 2.2, -90),
    f('wardrobe', 3.3, 0.15, 1.6, 0.6),
    f('basin', 0.85, -2.2, 0.9, 0.55, 90),
    f('wc', 2.1, -1.2, 0.5, 0.75, -90),
    f('shower', 1.5, -3.05, 2.1, 1),
    f('plant', 3.75, -0.75, 0.5, 0.5),
    f('armchair', -2.8, 4.4, 0.75, 0.75, 20),
    f('plant', -3.7, 4.7, 0.55, 0.55),
    f('coffee', -1.7, 4.4, 0.55, 0.55),
  ],
  hotspots: [
    { id: 'sofa', room: 'living', x: -3.4, y: 1.05, z: 1.6, title: 'Compact living', body: 'One open room for sitting, with the kitchen just behind.' },
    { id: 'bed', room: 'bedroom', x: 2.9, y: 1.15, z: 1.7, title: 'Bedroom', body: 'Front and side windows, with storage along the inner wall.' },
    { id: 'counter', room: 'kitchen', x: -2.4, y: 1.3, z: -3.2, title: 'Single-wall kitchen', body: 'Everything on one run, leaving room for a table.' },
    { id: 'rail', room: 'balcony', x: -1.9, y: 1.25, z: 5.2, title: 'Corner balcony', body: 'Room for two chairs and planting off the living area.' },
  ],
}

export const LAYOUTS: Record<Layout['id'], Layout> = { a: layoutA, b: layoutB, c: layoutC }
export const LAYOUT_IDS = ['a', 'b', 'c'] as const

export const APARTMENT_ROOMS = [
  { id: 'living', title: 'Living room', body: 'A sitting space that opens straight on to the balcony through sliding glass.' },
  { id: 'bedroom', title: 'Bedroom', body: 'A quiet room with windows on two walls and full-height storage.' },
  { id: 'kitchen', title: 'Kitchen', body: 'A working corner with a long counter, beside a small dining spot.' },
  { id: 'balcony', title: 'Balcony', body: 'An outdoor edge for morning tea, plants and the evening breeze.' },
  { id: 'layout', title: 'Interior layout', body: 'The whole home in one look, with walls cut away to show how rooms connect.' },
] as const
export type ApartmentRoomId = (typeof APARTMENT_ROOMS)[number]['id']
