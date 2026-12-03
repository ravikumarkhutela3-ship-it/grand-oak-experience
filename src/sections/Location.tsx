import { ExternalLink, Landmark, MapPin, Route } from 'lucide-react'
import { MAP_SEARCH } from '../data/project'

export function Location() {
  return (
    <section data-shot="location" aria-label="Location" className="shell flex min-h-[130svh] items-center py-24 max-md:items-end max-md:pt-[46svh] max-md:pb-6 md:justify-end">
      <div className="glass w-full max-w-[31rem] !bg-limewash/90 p-5 md:p-9">
        <h2 className="title">Sector 8, Palwal</h2>
        <p className="mt-3 text-[0.97rem] leading-relaxed">Grand Oak by RPS Rudrom is located in Sector 8, Palwal, in the state of Haryana.</p>
        <figure className="m-0 mt-5">
          <svg viewBox="0 0 400 230" className="block w-full bg-sand" role="img" aria-label="Map placeholder with a symbolic marker for Sector 8, Palwal">
            <defs>
              <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line y2="10" stroke="#8c6a43" strokeOpacity=".22" />
              </pattern>
            </defs>
            <rect width="400" height="230" fill="url(#hatch)" />
            <g stroke="#f8f4ea" fill="none">
              <path d="M-10 168 L410 120" strokeWidth="13" />
              <path d="M96 -10 L128 240" strokeWidth="8" />
              <path d="M290 -10 L262 240" strokeWidth="8" />
              <path d="M-10 62 L410 38" strokeWidth="5" />
            </g>
            <path d="M126 62 L266 54 L254 130 L120 145Z" fill="#1f3d2f" fillOpacity=".16" stroke="#1f3d2f" strokeDasharray="5 4" />
            <circle cx="193" cy="96" r="19" fill="#1f3d2f" />
            <circle cx="193" cy="96" r="6" fill="#f4f0e7" />
            <rect x="12" y="193" width="206" height="26" fill="#f8f4ea" />
            <text x="22" y="210" fontSize="12" fontWeight="600" fill="#1f3d2f">Map placeholder, not to scale</text>
          </svg>
          <figcaption className="note mt-2">The shapes above do not represent real roads or the project boundary.</figcaption>
        </figure>
        <a href={MAP_SEARCH} target="_blank" rel="noreferrer" className="btn btn-solid mt-4">
          <MapPin size={16} /> Search Sector 8 in Google Maps <ExternalLink size={13} />
        </a>
        <ul className="mt-5">
          {[[Landmark, 'Nearby landmarks'], [Route, 'Connectivity and travel']].map(([Icon, label]) => {
            const I = Icon as typeof Route
            return (
              <li key={label as string} className="flex items-center gap-3 border-t border-charcoal/15 py-3 text-sm">
                <I size={18} className="text-bronze-deep" />
                <span className="font-medium">{label as string}</span>
                <span className="ml-auto text-right text-[0.76rem] text-stone">To be added once verified</span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
