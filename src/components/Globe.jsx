import { useEffect, useRef } from 'react'
import { geoOrthographic, geoPath, geoGraticule10, geoDistance } from 'd3-geo'
import { feature } from 'topojson-client'

// A real spinnable globe (country shapes from world-atlas). It turns slowly on its own,
// you can drag it, and tapping a pin calls onPick. When `sel` changes it spins to that place.
// `dark` uses the colours meant for sitting inside a dark header block.
let worldP
const loadWorld = () => worldP ||= import('world-atlas/countries-110m.json').then(m => feature(m.default, m.default.objects.countries))
const NS = 'http://www.w3.org/2000/svg'
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e }

export default function Globe({ places = [], sel = null, onPick, size = 330, dark = false, route = true, speed = 0.12, className = '', style }) {
  const svgRef = useRef(), api = useRef({})
  const v = k => `var(--${dark ? 'd' : ''}${k})`

  useEffect(() => {
    const svg = svgRef.current, W = size, R = size / 2 - 6
    const pr = geoOrthographic().scale(R).translate([W / 2, W / 2]).rotate([75, -30]).clipAngle(90), path = geoPath(pr)
    svg.replaceChildren()
    el('circle', { cx: W / 2, cy: W / 2, r: R, style: `fill:${v('glob')};stroke:var(--line);stroke-width:2` }, svg)
    const grat = el('path', { style: 'fill:none;stroke:var(--line);stroke-width:.6;stroke-opacity:.6' }, svg)
    const land = el('path', { style: `fill:${v('land')};stroke:${v('glob')};stroke-width:.4` }, svg)
    const line = el('path', { style: `fill:none;stroke:${dark ? 'var(--dpin)' : 'var(--hi)'};stroke-width:2;stroke-dasharray:4 5` }, svg)
    const pins = el('g', {}, svg)
    let world = null, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches, raf, anim
    const s = api.current
    s.places = places; s.sel = sel
    const draw = () => {
      grat.setAttribute('d', path(geoGraticule10()) || '')
      if (world) land.setAttribute('d', path(world) || '')
      const P = s.places, r = pr.rotate(), c = [-r[0], -r[1]]
      line.setAttribute('d', route && P.length > 1 ? path({ type: 'LineString', coordinates: P.slice(0, 2).map(p => [p.lng, p.lat]) }) || '' : '')
      while (pins.children.length < P.length) {
        const g = el('g', { style: 'cursor:pointer' }, pins)
        el('circle', { r: 15, class: 'halo', style: `fill:${dark ? 'var(--dpin)' : 'var(--hi)'};opacity:.3` }, g)
        el('circle', { r: 6, style: `fill:${dark ? 'var(--dpin)' : 'var(--hi)'};stroke:${dark ? 'var(--block)' : 'var(--panel)'};stroke-width:2` }, g)
        g.addEventListener('click', () => { auto = false; s.onPick?.(+g.dataset.i) })
      }
      ;[...pins.children].forEach((g, i) => {
        const p = P[i]
        if (!p || geoDistance([p.lng, p.lat], c) > 1.5) return g.setAttribute('display', 'none')
        g.removeAttribute('display'); g.dataset.i = i
        const [x, y] = pr([p.lng, p.lat]); g.setAttribute('transform', `translate(${x},${y})`)
        g.firstChild.setAttribute('r', i === s.sel ? 15 : 0)
      })
    }
    s.draw = draw
    s.spinTo = p => {
      auto = false; cancelAnimationFrame(anim)
      const from = pr.rotate(), to = [-p.lng, -p.lat + 10, 0], t0 = performance.now()
      const ip = (a, b, t) => a + (b - a) * t, dx = ((to[0] - from[0] + 540) % 360) - 180
      const step = now => { const t = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - t, 3)
        pr.rotate([from[0] + dx * e, ip(from[1], to[1], e), 0]); draw(); if (t < 1) anim = requestAnimationFrame(step) }
      anim = requestAnimationFrame(step)
    }
    loadWorld().then(w => { world = w; draw() })
    const tick = () => { if (auto) { const r = pr.rotate(); pr.rotate([r[0] + speed, r[1]]); draw() } raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    // drag to spin
    let last = null
    const down = e => { auto = false; cancelAnimationFrame(anim); last = [e.clientX, e.clientY]; svg.setPointerCapture?.(e.pointerId) }
    const move = e => { if (!last) return; const r = pr.rotate(), k = 0.35 * 330 / size
      pr.rotate([r[0] + (e.clientX - last[0]) * k, Math.max(-80, Math.min(80, r[1] - (e.clientY - last[1]) * k))]); last = [e.clientX, e.clientY]; draw() }
    const up = () => { last = null }
    svg.addEventListener('pointerdown', down); svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up)
    draw()
    return () => { cancelAnimationFrame(raf); cancelAnimationFrame(anim); svg.removeEventListener('pointerdown', down); svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up) }
  }, [size, dark, route, speed]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const s = api.current; s.places = places; s.onPick = onPick; s.draw?.() }, [places, onPick])
  useEffect(() => { const s = api.current; s.sel = sel; if (sel != null && s.places?.[sel]) s.spinTo?.(s.places[sel]); else s.draw?.() }, [sel])

  return <svg ref={svgRef} width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={'globe ' + className} style={{ touchAction: 'none', cursor: 'grab', ...style }} role="img" aria-label="Globe of the places you have been" />
}
