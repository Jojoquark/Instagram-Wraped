import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '../lib/motion'

interface Props {
  colors?: string[]
  /** particles per 10.000 px² (auto-reduced on small/low-power screens) */
  density?: number
  className?: string
  /** react to pointer with gentle parallax + burst on click */
  interactive?: boolean
  speed?: number
}

interface P { x: number; y: number; z: number; vx: number; vy: number; r: number; c: string; life: number; burst?: boolean }

/**
 * Subtle depth-layered particle field on a single canvas.
 * Pauses when off-screen or the tab is hidden; renders a static frame for reduced motion.
 */
export function Particles({ colors = ['#ffffff'], density = 0.9, className = '', interactive = true, speed = 1 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = usePrefersReducedMotion()
  const colorKey = colors.join(',')

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return
    let w = 0, h = 0, dpr = 1
    let parts: P[] = []
    let raf = 0
    let visible = true
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }
    const palette = colorKey.split(',')
    const lowPower = (navigator.hardwareConcurrency ?? 8) <= 4

    const make = (x?: number, y?: number, burst = false): P => {
      const z = Math.random() ** 1.6
      const a = Math.random() * Math.PI * 2
      const sp = burst ? 0.6 + Math.random() * 2.2 : 0.04 + Math.random() * 0.12
      return {
        x: x ?? Math.random() * w,
        y: y ?? Math.random() * h,
        z,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (burst ? 0 : 0.05),
        r: 0.5 + z * 1.9,
        c: palette[Math.floor(Math.random() * palette.length)],
        life: burst ? 1 : Infinity,
        burst,
      }
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = rect.width
      h = rect.height
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const small = w < 700
      const n = Math.round((w * h) / 10000 * density * (small ? 0.55 : 1) * (lowPower ? 0.6 : 1))
      parts = Array.from({ length: Math.min(n, 260) }, () => make())
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      pointer.x += (pointer.tx - pointer.x) * 0.04
      pointer.y += (pointer.ty - pointer.y) * 0.04
      const ox = (pointer.x - 0.5) * 30
      const oy = (pointer.y - 0.5) * 30
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        if (!reduced) {
          p.x += p.vx * speed * (0.4 + p.z)
          p.y += p.vy * speed * (0.4 + p.z)
          // slow organic drift
          p.vx += Math.sin((p.y + t * 0.02) * 0.004) * 0.0015
          if (p.burst) {
            p.vx *= 0.965
            p.vy = p.vy * 0.965 + 0.01
            p.life -= 0.012
            if (p.life <= 0) { parts.splice(i, 1); continue }
          }
        }
        if (p.x < -10) p.x = w + 10
        if (p.x > w + 10) p.x = -10
        if (p.y < -10) p.y = h + 10
        if (p.y > h + 10) p.y = -10
        const x = p.x + ox * p.z
        const y = p.y + oy * p.z
        const twinkle = reduced ? 1 : 0.65 + 0.35 * Math.sin(t * 0.0012 + i)
        ctx.globalAlpha = (p.burst ? p.life : 0.18 + p.z * 0.55) * twinkle
        ctx.fillStyle = p.c
        ctx.beginPath()
        ctx.arc(x, y, p.r, 0, Math.PI * 2)
        ctx.fill()
        if (p.z > 0.82) {
          // a few soft glowing points for depth
          ctx.globalAlpha *= 0.18
          ctx.beginPath()
          ctx.arc(x, y, p.r * 4, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }

    const loop = (t: number) => {
      draw(t)
      if (visible && !reduced) raf = requestAnimationFrame(loop)
    }
    const start = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop) }

    resize()
    start()

    const ro = new ResizeObserver(() => { resize(); if (reduced) draw(0) })
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !document.hidden
      if (visible) start()
    })
    io.observe(canvas)
    const onVis = () => { visible = !document.hidden; if (visible) start() }
    document.addEventListener('visibilitychange', onVis)

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      pointer.tx = (e.clientX - r.left) / r.width
      pointer.ty = (e.clientY - r.top) / r.height
    }
    const onDown = (e: PointerEvent) => {
      if (reduced) return
      const r = canvas.getBoundingClientRect()
      const x = e.clientX - r.left, y = e.clientY - r.top
      if (x < 0 || y < 0 || x > r.width || y > r.height) return
      for (let i = 0; i < 26; i++) parts.push(make(x, y, true))
      if (!visible) { visible = true; start() }
    }
    if (interactive) {
      window.addEventListener('pointermove', onMove, { passive: true })
      window.addEventListener('pointerdown', onDown, { passive: true })
    }
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [colorKey, density, interactive, reduced, speed])

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />
}
