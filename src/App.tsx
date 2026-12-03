import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Fallback } from './components/Fallback'
import { Header } from './components/Header'
import { Loader } from './components/Loader'
import { HoverTip, Leaders, LevelGauge } from './components/Overlays'
import { useStore } from './lib/store'
import { initStory } from './lib/story'
import { AmenitiesSection } from './sections/Amenities'
import { ApartmentSection } from './sections/Apartment'
import { Enquire } from './sections/Enquire'
import { Explore } from './sections/Explore'
import { FloorPlans } from './sections/FloorPlans'
import { Hero } from './sections/Hero'
import { Location } from './sections/Location'
import { Overview } from './sections/Overview'

// The 3D engine is split into its own chunk and fetched after the page shell.
const SceneCanvas = lazy(() => import('./scene/SceneCanvas'))

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error('3D scene unavailable', error)
    useStore.getState().set({ webgl: false, ready: true })
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function App() {
  const webgl = useStore((s) => s.webgl)
  const reduced = useStore((s) => s.reducedMotion)

  useEffect(() => initStory(), [])
  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'
  }, [reduced])
  useEffect(() => {
    if (!webgl) useStore.getState().set({ ready: true, planMode: '2d' })
  }, [webgl])
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => useStore.getState().set({ reducedMotion: q.matches })
    q.addEventListener('change', change)
    return () => q.removeEventListener('change', change)
  }, [])

  return (
    <>
      <a href="#enquire" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2">
        Skip to the enquiry form
      </a>
      <div className="fixed inset-0 z-0">
        {webgl ? (
          <SceneBoundary>
            <Suspense fallback={null}>
              <SceneCanvas />
            </Suspense>
          </SceneBoundary>
        ) : (
          <Fallback />
        )}
      </div>
      <div id="veil" aria-hidden className="pointer-events-none fixed inset-0 z-[1] bg-limewash opacity-0" />
      {webgl && <Leaders />}
      <Header />
      <main className="pointer-events-none relative z-[3]">
        <Hero />
        <Explore />
        <ApartmentSection />
        <AmenitiesSection />
        <Overview />
        <FloorPlans />
        <Location />
        <Enquire />
      </main>
      {webgl && <LevelGauge />}
      {webgl && <HoverTip />}
      <Loader />
    </>
  )
}
