import type { Furniture, Layout } from '../data/layouts'

const fill: Record<string, string> = {
  living: '#ece1cb', bedroom: '#e4dccb', kitchen: '#dde0d4', bath: '#d5dedb', balcony: '#d9ceb8', hall: '#f0eadb', study: '#e8e2d2',
}

function Item({ f }: { f: Furniture }) {
  const common = { fill: '#fbf8f0', stroke: '#8c6a43', strokeWidth: 0.03 }
  let body
  if (f.kind === 'plant') body = <circle r={f.w / 2.2} {...common} fill="#a9b996" />
  else if (f.kind === 'dining')
    body = (
      <>
        <circle r={f.w / 2} {...common} />
        {[0, 90, 180, 270].map((a) => <rect key={a} x={-0.2} y={f.w / 2 + 0.07} width={0.4} height={0.3} rx={0.06} transform={`rotate(${a})`} {...common} />)}
      </>
    )
  else if (f.kind === 'lamp') body = <circle r={0.17} {...common} />
  else {
    body = (
      <>
        <rect x={-f.w / 2} y={-f.d / 2} width={f.w} height={f.d} rx={f.kind === 'rug' ? 0 : 0.08} {...common} fill={f.kind === 'rug' ? 'none' : common.fill} strokeDasharray={f.kind === 'rug' ? '.1 .1' : undefined} />
        {f.kind === 'bed' && [-1, 1].map((s) => <rect key={s} x={s * f.w * 0.23 - f.w * 0.19} y={-f.d / 2 + 0.15} width={f.w * 0.38} height={0.4} rx={0.1} {...common} />)}
        {f.kind === 'bed' && <line x1={-f.w / 2} x2={f.w / 2} y1={-0.2} y2={-0.2} {...common} />}
        {(f.kind === 'sofa' || f.kind === 'armchair') && <line x1={-f.w / 2} x2={f.w / 2} y1={-f.d / 2 + 0.22} y2={-f.d / 2 + 0.22} {...common} />}
        {f.kind === 'wc' && <ellipse cy={0.1} rx={f.w * 0.32} ry={f.d * 0.25} {...common} />}
        {f.kind === 'basin' && <ellipse rx={f.w * 0.26} ry={f.d * 0.3} {...common} />}
        {f.kind === 'shower' && <path d={`M${-f.w / 2} ${-f.d / 2}L${f.w / 2} ${f.d / 2}M${f.w / 2} ${-f.d / 2}L${-f.w / 2} ${f.d / 2}`} {...common} />}
        {f.kind === 'counter' && <><rect x={f.w * 0.1} y={-0.2} width={0.55} height={0.4} rx={0.08} {...common} />{[-1, 1].map((a) => [-1, 1].map((b) => <circle key={`${a}${b}`} cx={-f.w * 0.24 + a * 0.13} cy={b * 0.11} r={0.075} {...common} />))}</>}
      </>
    )
  }
  return <g transform={`translate(${f.x} ${f.z}) rotate(${-(f.rot ?? 0)})`}>{body}</g>
}

type Props = { layout: Layout; selected?: string | null; onSelect?: (id: string) => void; className?: string }

export function FloorPlanSVG({ layout, selected, onSelect, className }: Props) {
  const xs = layout.rooms.flatMap((r) => [r.x, r.x + r.w])
  const zs = layout.rooms.flatMap((r) => [r.z, r.z + r.d])
  const x = Math.min(...xs) - 0.4
  const y = Math.min(...zs) - 0.4
  const width = Math.max(...xs) - x + 0.4
  const height = Math.max(...zs) - y + 0.9
  return (
    <svg viewBox={`${x} ${y} ${width} ${height}`} className={className} role="group" aria-label={`${layout.name}, illustrative floor plan`}>
      {layout.rooms.map((r) => (
        <rect
          key={r.id} x={r.x} y={r.z} width={r.w} height={r.d} fill={selected === r.id ? '#c9d3bd' : fill[r.type]}
          className={onSelect ? 'cursor-pointer outline-none hover:brightness-95 focus-visible:brightness-90' : ''}
          {...(onSelect && {
            role: 'button', tabIndex: 0, 'aria-label': r.name, 'aria-pressed': selected === r.id,
            onClick: () => onSelect(r.id),
            onKeyDown: (e: React.KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(r.id)),
          })}
        />
      ))}
      <g pointerEvents="none">
        {layout.furniture.map((f, i) => <Item key={i} f={f} />)}
        {layout.walls.map((w, i) => {
          const line = { x1: w.x1, y1: w.z1, x2: w.x2, y2: w.z2 }
          if (w.kind === 'wall') return <line key={i} {...line} stroke="#24272a" strokeWidth={0.16} strokeLinecap="square" />
          if (w.kind === 'rail') return <line key={i} {...line} stroke="#8c6a43" strokeWidth={0.07} />
          return (
            <g key={i}>
              <line {...line} stroke="#24272a" strokeWidth={0.18} />
              <line {...line} stroke="#fbf8f0" strokeWidth={0.11} />
              <line {...line} stroke={w.kind === 'slider' ? '#1f3d2f' : '#6c8f8d'} strokeWidth={0.035} />
            </g>
          )
        })}
        {layout.rooms.map((r) => {
          const ty = r.type === 'balcony' ? r.z + r.d - 0.2 : r.z + r.d / 2 + 0.08
          const size = r.w < 2.5 ? 0.22 : 0.27
          const bw = Math.min(r.w - 0.2, r.name.length * size * 0.55 + 0.24)
          return (
            <g key={r.id}>
              <rect x={r.x + r.w / 2 - bw / 2} y={ty - size} width={bw} height={size * 1.45} rx={0.04} fill="#fbf8f0" opacity={0.9} />
              <text x={r.x + r.w / 2} y={ty} textAnchor="middle" fontSize={size} fontWeight={600} fill="#1f3d2f" textLength={r.name.length * size * 0.55 > bw - 0.16 ? bw - 0.16 : undefined} lengthAdjust="spacingAndGlyphs">{r.name}</text>
            </g>
          )
        })}
        <text x={x + width / 2} y={y + height - 0.16} textAnchor="middle" fontSize={0.24} fill="#5d5f5c">Illustrative sample, not an approved Grand Oak plan</text>
      </g>
    </svg>
  )
}
