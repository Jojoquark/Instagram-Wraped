/**
 * Living gradient light over a slide: three blurred colour blobs drifting on slow, out-of-sync
 * loops, blended with soft-light so the slide's own colours stay in charge. Transform-only
 * animation (GPU friendly), frozen while the story is paused, off for reduced motion.
 */
const DEFAULT = { light: ['#ffc93d', '#ff2e7e', '#7a3cff'], dark: ['#ff2e7e', '#7a3cff', '#3d8bff'] }

export function Aurora({ colors, tone, paused }: { colors: string[]; tone: 'light' | 'dark'; paused?: boolean }) {
  const c = colors.filter((x) => x.toLowerCase() !== '#ffffff')
  const pal = c.length >= 2 ? c : DEFAULT[tone]
  const state = { animationPlayState: paused ? 'paused' : 'running' } as const
  return (
    <div aria-hidden className="aurora pointer-events-none absolute inset-0 overflow-hidden">
      <div className="aurora-blob aurora-a" style={{ ...state, background: `radial-gradient(closest-side, ${pal[0]}, transparent)` }} />
      <div className="aurora-blob aurora-b" style={{ ...state, background: `radial-gradient(closest-side, ${pal[1 % pal.length]}, transparent)` }} />
      <div className="aurora-blob aurora-c" style={{ ...state, background: `radial-gradient(closest-side, ${pal[2 % pal.length]}, transparent)` }} />
      <div className="aurora-sweep" style={state} />
    </div>
  )
}
