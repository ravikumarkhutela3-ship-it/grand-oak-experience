/**
 * Single source of truth for project information.
 * Only facts supplied in the project brief belong in KNOWN_FACTS.
 * Move an item from PENDING_FACTS to KNOWN_FACTS once official documents confirm it.
 */
export const KNOWN_FACTS = [
  { label: 'Project', value: 'Grand Oak by RPS Rudrom' },
  { label: 'Location', value: 'Sector 8, Palwal, Haryana' },
  { label: 'Developer', value: 'RPS Rudrom Infra LLP' },
  { label: 'Project category', value: 'Affordable Group Housing' },
  { label: 'RERA registration', value: 'HRERA-PKL-PWL-998-2026' },
] as const

export const PENDING_FACTS = [
  'Number of towers',
  'Number of floors',
  'Apartment configurations',
  'Carpet areas',
  'Prices',
  'Possession date',
  'Amenities',
  'Construction status',
] as const

export const RERA_PORTAL = 'https://haryanarera.gov.in/'
export const MAP_SEARCH =
  'https://www.google.com/maps/search/?api=1&query=Sector+8+Palwal+Haryana'

export const EXPLORE_STOPS = [
  {
    id: 'ex-entrance',
    title: 'Modern Living',
    where: 'Arrival level',
    body: 'The journey begins at the entrance, where a deep canopy and tall glazing frame the way home.',
    side: 'left',
  },
  {
    id: 'ex-cars',
    title: 'The Forecourt',
    where: 'Front court',
    body: 'Three cars drawn up on the paving beside the entrance, a few steps from the door.',
    side: 'right',
  },
  {
    id: 'ex-residential',
    title: 'Residential Spaces',
    where: 'Middle levels',
    body: 'Stacked homes read as calm horizontal bands, each level marked by its own shaded ledge.',
    side: 'right',
  },
  {
    id: 'ex-layouts',
    title: 'Thoughtful Layouts',
    where: 'One apartment section',
    body: 'A single home picked out of the whole: living spaces to the front, private rooms alongside.',
    side: 'left',
  },
  {
    id: 'ex-light',
    title: 'Natural Lighting',
    where: 'Side elevation',
    body: 'Tall openings and slim bronze fins are drawn to bring daylight in while softening glare.',
    side: 'right',
  },
  {
    id: 'ex-balcony',
    title: 'Balcony Views',
    where: 'Upper levels',
    body: 'Projecting balconies give each room an edge of open air. Next, step through this one.',
    side: 'left',
  },
] as const

export const AMENITIES = [
  {
    id: 'landscape',
    title: 'Landscaped spaces',
    body: 'A planted court with walking loops, seating edges and shade trees.',
    items: ['Planted court', 'Walking loop', 'Shaded seating'],
  },
  {
    id: 'community',
    title: 'Community areas',
    body: 'An open timber pavilion for neighbours to meet and gather.',
    items: ['Pavilion', 'Gathering lawn', 'Notice and meeting corner'],
  },
  {
    id: 'parking',
    title: 'Parking',
    body: 'Marked bays set to one side, with planted strips between the rows.',
    items: ['Resident bays', 'Visitor bays', 'Planted dividers'],
  },
  {
    id: 'security',
    title: 'Security',
    body: 'A single arrival point with a gatehouse and a boom barrier.',
    items: ['Gatehouse', 'Boom barrier', 'Lit approach'],
  },
  {
    id: 'recreation',
    title: 'Recreational spaces',
    body: 'A court and a soft play corner placed away from the road.',
    items: ['Multi-use court', 'Play corner', 'Viewing bench'],
  },
] as const
