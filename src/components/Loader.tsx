import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'

export function Loader() {
  const ready = useStore((s) => s.ready)
  const [gone, setGone] = useState(false)
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    document.body.style.overflow = ready ? '' : 'hidden'
    if (!ready) return
    const t = setTimeout(() => setGone(true), 900)
    return () => clearTimeout(t)
  }, [ready])
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 7000)
    return () => clearTimeout(t)
  }, [])

  if (gone) return null
  return (
    <div
      role="status"
      className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-7 bg-limewash transition-opacity duration-700"
      style={{ opacity: ready ? 0 : 1, pointerEvents: ready ? 'none' : 'auto' }}
    >
      {/* growth rings of an oak, drawn one after another */}
      <svg width="104" height="104" viewBox="0 0 104 104" fill="none" aria-hidden>
        {[8, 17, 26, 36, 47].map((r, i) => (
          <ellipse key={r} cx={52 + i * 0.7} cy={52 - i * 0.4} rx={r} ry={r * 0.96} stroke={i % 2 ? '#8c6a43' : '#1f3d2f'} strokeWidth="1.3" pathLength={1} strokeDasharray={1} strokeDashoffset={1} style={{ animation: `ring 1.1s ${i * 0.22}s ease-out forwards` }} />
        ))}
      </svg>
      <div className="text-center">
        <p className="font-display text-3xl text-oak">Grand Oak</p>
        <p className="note mt-1">Preparing the 3D model</p>
      </div>
      {slow && !ready && (
        <button className="btn btn-line" onClick={() => useStore.getState().set({ webgl: false, ready: true })}>
          Continue without 3D
        </button>
      )}
    </div>
  )
}
