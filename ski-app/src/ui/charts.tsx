import { useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, Line, Path, Polyline, Text as SvgText } from 'react-native-svg'
import type { DayAnalysis, Segment } from '@/engine/types'
import { clock, kmh, num } from './format'
import { c, DIFF, f, SPEED_RAMP } from './theme'

/** Misst die Breite, damit Schrift und Linien nicht verzerrt werden. */
function useWidth() {
  const [w, setW] = useState(0)
  return [w, (e: { nativeEvent: { layout: { width: number } } }) => setW(Math.round(e.nativeEvent.layout.width))] as const
}

const minmax = (a: number[]) => a.reduce(([lo, hi], v) => [Math.min(lo, v), Math.max(hi, v)], [Infinity, -Infinity])

/** Höhenprofil des Tages: Abfahrten in Pistenfarbe, Lifte grau */
export function DayProfile({ a, height = 170 }: { a: DayAnalysis; height?: number }) {
  const [w, onLayout] = useWidth()
  const shapes = useMemo(() => {
    if (!w || a.track.length < 2) return null
    const [lo, hi] = minmax(a.track.map((p) => p[2]))
    const x = (t: number) => ((t - a.start) / Math.max(1, a.end - a.start)) * w
    const y = (h: number) => 14 + (1 - (h - lo) / Math.max(1, hi - lo)) * (height - 40)
    const base = height - 20
    const line = a.track.map((p) => `${x(p[4]).toFixed(1)},${y(p[2]).toFixed(1)}`)
    const runs = a.segments.flatMap((s, i) => {
      const pts = a.track.filter((p) => p[5] === i)
      if (s.kind !== 'run' || pts.length < 2) return []
      const top = pts.map((p) => `${x(p[4]).toFixed(1)} ${y(p[2]).toFixed(1)}`).join('L')
      return [{ d: `M${x(pts[0][4])} ${base}L${top}L${x(pts[pts.length - 1][4])} ${base}Z`, color: DIFF[s.difficulty!] }]
    })
    return { line: line.join(' '), runs, base, lo, hi }
  }, [a, w, height])
  return (
    <View onLayout={onLayout} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={shapes ? `Höhenprofil von ${num(shapes.lo)} bis ${num(shapes.hi)} Meter` : 'Höhenprofil'}>
      {shapes && (
        <Svg width={w} height={height}>
          {shapes.runs.map((r, i) => <Path key={i} d={r.d} fill={r.color} />)}
          <Polyline points={shapes.line} fill="none" stroke={c.ink} strokeWidth={1.5} strokeLinejoin="round" />
          <Line x1={0} x2={w} y1={shapes.base} y2={shapes.base} stroke={c.line} strokeWidth={1} />
          <SvgText x={0} y={height - 4} fontSize={13} fontFamily={f.mid} fill={c.mute}>{clock(a.start)}</SvgText>
          <SvgText x={w} y={height - 4} fontSize={13} fontFamily={f.mid} fill={c.mute} textAnchor="end">{clock(a.end)}</SvgText>
          <SvgText x={0} y={11} fontSize={13} fontFamily={f.mid} fill={c.mute}>{`${num(shapes.hi)} m`}</SvgText>
        </Svg>
      )}
    </View>
  )
}

/** Tempo und Höhe einer Abfahrt */
export function RunChart({ seg, height = 190 }: { seg: Segment; height?: number }) {
  const [w, onLayout] = useWidth()
  const d = useMemo(() => {
    if (!w || seg.series.length < 2) return null
    const [lo, hi] = minmax(seg.series.map((p) => p[2]))
    const top = Math.max(20, Math.ceil((seg.maxSpeed * 3.6) / 20) * 20)
    const end = seg.series[seg.series.length - 1][0]
    const base = height - 20
    const x = (t: number) => (t / end) * w
    const yS = (v: number) => base - ((v * 3.6) / top) * (base - 16)
    const yA = (h: number) => base - 8 - ((h - lo) / Math.max(1, hi - lo)) * (base - 40)
    return {
      top, base, end,
      mid: yS(top / 2 / 3.6),
      area: `M0 ${base}L${seg.series.map((p) => `${x(p[0]).toFixed(1)} ${yA(p[2]).toFixed(1)}`).join('L')}L${w} ${base}Z`,
      speed: seg.series.map((p) => `${x(p[0]).toFixed(1)},${yS(p[1]).toFixed(1)}`).join(' '),
    }
  }, [seg, w, height])
  return (
    <View style={{ gap: 8 }}>
      <View onLayout={onLayout} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={`Tempoverlauf, höchstens ${kmh(seg.maxSpeed)} km/h`}>
        {d && (
          <Svg width={w} height={height}>
            <Path d={d.area} fill="#DDE6EE" />
            <Line x1={0} x2={w} y1={16} y2={16} stroke={c.line} />
            <Line x1={0} x2={w} y1={d.mid} y2={d.mid} stroke={c.line} />
            <Polyline points={d.speed} fill="none" stroke={c.blau} strokeWidth={2.5} strokeLinejoin="round" />
            <SvgText x={0} y={12} fontSize={13} fontFamily={f.mid} fill={c.mute}>{`${d.top} km/h`}</SvgText>
            <SvgText x={0} y={d.mid - 4} fontSize={13} fontFamily={f.mid} fill={c.mute}>{d.top / 2}</SvgText>
            <SvgText x={0} y={height - 4} fontSize={13} fontFamily={f.mid} fill={c.mute}>0:00</SvgText>
            <SvgText x={w} y={height - 4} fontSize={13} fontFamily={f.mid} fill={c.mute} textAnchor="end">
              {`${Math.floor(d.end / 60)}:${String(d.end % 60).padStart(2, '0')} min`}
            </SvgText>
          </Svg>
        )}
      </View>
      <View style={st.legend}>
        <Key color={c.blau} label="Tempo" />
        <Key color="#C3D0DC" label="Höhe" />
      </View>
    </View>
  )
}

const Key = ({ color, label }: { color: string; label: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <View style={{ width: 14, height: 5, borderRadius: 3, backgroundColor: color }} />
    <Text style={st.key}>{label}</Text>
  </View>
)

/** Spur von oben, Norden ist oben. `only` zeigt ein einzelnes Segment. */
export function TrackMap({ a, only, height = 320 }: { a: DayAnalysis; only?: number; height?: number }) {
  const [w, onLayout] = useWidth()
  const m = useMemo(() => {
    const pts = only == null ? a.track : a.track.filter((p) => p[5] === only)
    if (!w || pts.length < 2) return null
    const [la0, la1] = minmax(pts.map((p) => p[0]))
    const [lo0, lo1] = minmax(pts.map((p) => p[1]))
    const kx = Math.cos((((la0 + la1) / 2) * Math.PI) / 180)
    const pad = 18
    const scale = Math.min((w - 2 * pad) / Math.max(1e-6, (lo1 - lo0) * kx), (height - 2 * pad) / Math.max(1e-6, la1 - la0))
    const ox = (w - (lo1 - lo0) * kx * scale) / 2
    const oy = (height - (la1 - la0) * scale) / 2
    const xy = (p: { 0: number; 1: number }) => [ox + (p[1] - lo0) * kx * scale, height - oy - (p[0] - la0) * scale] as const
    const top = Math.max(1, a.stats.topSpeed)
    const lifts: string[] = []
    const runs: { d: string; color: string }[] = []
    let bucket = -1
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]]
      if (q[5] < 0 || p[5] !== q[5]) {
        bucket = -1
        continue
      }
      const kind = a.segments[q[5]].kind
      const [x1, y1] = xy(p)
      const [x2, y2] = xy(q)
      const step = `L${x2.toFixed(1)} ${y2.toFixed(1)}`
      const from = `M${x1.toFixed(1)} ${y1.toFixed(1)}`
      if (kind !== 'run') {
        lifts.push(from + step)
        bucket = -1
      } else {
        const b = Math.min(SPEED_RAMP.length - 1, Math.floor((q[3] / top) * SPEED_RAMP.length))
        if (b === bucket) runs[runs.length - 1].d += step
        else runs.push({ d: from + step, color: SPEED_RAMP[b] })
        bucket = b
      }
    }
    return { lifts: lifts.join(''), runs, start: xy(pts[0]), end: xy(pts[pts.length - 1]) }
  }, [a, only, w, height])
  return (
    <View style={{ gap: 10 }}>
      <View onLayout={onLayout} style={{ height, borderRadius: 14, overflow: 'hidden', backgroundColor: '#fff' }} accessible accessibilityRole="image" accessibilityLabel="Karte deiner Spur, gefärbt nach Tempo">
        {m && (
          <Svg width={w} height={height}>
            <Path d={m.lifts} stroke={c.lift} strokeWidth={2} strokeDasharray="6 5" fill="none" />
            {m.runs.map((r, i) => <Path key={i} d={r.d} stroke={r.color} strokeWidth={only == null ? 3 : 4.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
            {only != null && <Circle cx={m.start[0]} cy={m.start[1]} r={6} fill="#fff" stroke={c.ink} strokeWidth={3} />}
            {only != null && <Circle cx={m.end[0]} cy={m.end[1]} r={6} fill={c.ink} />}
          </Svg>
        )}
      </View>
      <View style={st.legend}>
        <Text style={st.key}>0</Text>
        <View style={{ flexDirection: 'row', borderRadius: 3, overflow: 'hidden' }}>
          {SPEED_RAMP.map((x) => <View key={x} style={{ width: 26, height: 6, backgroundColor: x }} />)}
        </View>
        <Text style={st.key}>{kmh(a.stats.topSpeed)} km/h</Text>
        {only == null && <Key color={c.lift} label="Lift" />}
      </View>
    </View>
  )
}

/** Schwungband: jeder Schwung ein Bogen, Höhe = Kantwinkel, links oben, rechts unten */
export function TurnBand({ turns, height = 110 }: { turns: { dir: 'L' | 'R'; dur: number; edge: number }[]; height?: number }) {
  const [w, onLayout] = useWidth()
  const shown = turns.slice(0, 40)
  const total = shown.reduce((n, x) => n + x.dur, 0)
  const mid = height / 2
  let x = 0
  return (
    <View onLayout={onLayout} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={`Die ersten ${shown.length} Schwünge`}>
      {w > 0 && (
        <Svg width={w} height={height}>
          {shown.map((t, i) => {
            const x0 = x
            x += (t.dur / total) * w
            const h = Math.min(1, t.edge / 60) * (mid - 4) * (t.dir === 'L' ? -1 : 1)
            return <Path key={i} d={`M${x0} ${mid}Q${(x0 + x) / 2} ${mid + 2 * h} ${x} ${mid}Z`} fill={t.dir === 'L' ? c.blau : c.orange} />
          })}
          <Line x1={0} x2={w} y1={mid} y2={mid} stroke={c.line} />
        </Svg>
      )}
    </View>
  )
}

/** Säulen, zum Beispiel Höhenmeter pro Tag */
export function Bars({ data, unit, height = 150 }: { data: { label: string; value: number }[]; unit: string; height?: number }) {
  const [w, onLayout] = useWidth()
  const max = Math.max(1, ...data.map((d) => d.value))
  const slot = w / Math.max(data.length, 5)
  const bar = Math.min(34, slot * 0.66)
  const every = Math.ceil(data.length / Math.max(1, Math.floor(w / 46)))
  return (
    <View onLayout={onLayout} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={data.map((d) => `${d.label} ${num(d.value)} ${unit}`).join(', ')}>
      {w > 0 && (
        <Svg width={w} height={height}>
          {data.map((d, i) => {
            const h = (d.value / max) * (height - 46)
            const x = i * slot + (slot - bar) / 2
            const y = height - 22 - h
            const r = Math.min(4, h, bar / 2)
            const best = d.value === max
            return [
              <Path key={i} d={`M${x} ${height - 22}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bar - r}Q${x + bar} ${y} ${x + bar} ${y + r}V${height - 22}Z`} fill={best ? c.orange : c.blau} />,
              best && <SvgText key={`v${i}`} x={Math.min(w - 30, Math.max(30, x + bar / 2))} y={y - 7} fontSize={15} fontFamily={f.num} fill={c.ink} textAnchor="middle">{`${num(d.value)} ${unit}`}</SvgText>,
              i % every === 0 && <SvgText key={`l${i}`} x={x + bar / 2} y={height - 5} fontSize={13} fontFamily={f.mid} fill={c.mute} textAnchor="middle">{d.label}</SvgText>,
            ]
          })}
        </Svg>
      )}
    </View>
  )
}

const st = StyleSheet.create({
  legend: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  key: { fontFamily: f.mid, fontSize: 14, color: c.mute },
})
