# Grand Oak: immersive 3D concept prototype

Not an official developer website. All visuals, layouts and lifestyle ideas are illustrative.

## Run
    npm install
    npm run dev            # local development
    npm run build          # chunked site in dist/ (3D scene lazy loaded)
    npm run build:single   # one self-contained HTML file in dist-single/

Test switches: `?nogl` (fallback), `?quality=low`, `?quality=high`.

## Where to edit
| What | File |
| --- | --- |
| Verified facts, pending facts, tour cards, amenity placeholders | src/data/project.ts |
| Sample floor plans (drives both 2D and 3D), room text | src/data/layouts.ts |
| Illustrative building massing | src/data/building.ts, src/scene/Building.tsx |
| Camera positions per scroll stop | src/scene/shots.ts |
| Enquiry handling (currently browser-only) | src/lib/enquiry.ts |

## Before going live
- Get written approval from RPS Rudrom Infra LLP to use the project name.
- Verify RERA registration HRERA-PKL-PWL-998-2026 on haryanarera.gov.in (taken from the brief, not independently confirmed).
- Replace illustrative building, plans, amenities and map with approved material.
- Connect the enquiry form to an approved backend with consent and privacy wording; set the WhatsApp number.
- Remove the prototype notices and the `noindex` tag only after the above.
