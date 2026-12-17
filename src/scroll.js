import Lenis from 'lenis'

// Shared scroll progress (0..1) across the "story" section.
const debugP = new URLSearchParams(location.search).get('p')
export const scroll = { p: 0, debug: debugP !== null, focus: new URLSearchParams(location.search).get('f') }

export function initScroll(getStoryEl) {
  const lenis = new Lenis({ lerp: 0.07 })
  let raf
  const loop = (t) => {
    lenis.raf(t)
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)

  const update = () => {
    if (debugP !== null) { scroll.p = +debugP; return }
    const el = getStoryEl()
    if (!el) return
    const max = el.offsetHeight - window.innerHeight
    scroll.p = Math.min(1, Math.max(0, (window.scrollY - el.offsetTop) / max))
  }
  lenis.on('scroll', update)
  window.addEventListener('resize', update)
  update()

  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', update)
    lenis.destroy()
  }
}
