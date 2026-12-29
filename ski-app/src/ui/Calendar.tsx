import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { localDate, parseDate } from '@/engine/season'
import { longDate, MONTHS } from './format'
import { s, Txt } from './kit'
import { c, f } from './theme'

/** Zeitraum wählen: erst Anreise antippen, dann Abreise */
export function RangePicker({ start, end, onChange, maxDays }: { start: string; end: string; onChange: (a: string, b: string) => void; maxDays: number }) {
  const [month, setMonth] = useState(() => parseDate(`${start.slice(0, 7)}-01`))
  const [open, setOpen] = useState(false)
  const y = month.getFullYear()
  const m = month.getMonth()
  const lead = (month.getDay() + 6) % 7
  const n = new Date(y, m + 1, 0).getDate()
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => localDate(new Date(y, m, i + 1)))]
  while (cells.length % 7) cells.push(null)

  const tap = (d: string) => {
    const span = Math.round((parseDate(d).getTime() - parseDate(start).getTime()) / 86_400_000)
    if (open && span >= 0 && span <= maxDays) {
      onChange(start, d)
      setOpen(false)
    } else {
      onChange(d, d)
      setOpen(true)
    }
  }
  const step = (k: number, label: string, sign: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setMonth(new Date(y, m + k, 1))} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <Txt style={{ fontFamily: f.num, fontSize: 28, lineHeight: 32 }}>{sign}</Txt>
    </Pressable>
  )
  return (
    <View style={{ gap: 6 }}>
      <View style={s.row}>
        {step(-1, 'Voriger Monat', '‹')}
        <Txt style={{ fontFamily: f.bold }}>{MONTHS[m]} {y}</Txt>
        {step(1, 'Nächster Monat', '›')}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => <Txt key={d} style={{ flex: 1, textAlign: 'center', fontSize: 13, color: c.mute }}>{d}</Txt>)}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, w) => (
        <View key={w} style={{ flexDirection: 'row' }}>
          {cells.slice(w * 7, w * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={{ flex: 1 }} />
            const edge = d === start || d === end
            const inside = d >= start && d <= end
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={longDate(d)}
                accessibilityState={{ selected: inside }}
                onPress={() => tap(d)}
                style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: edge ? c.ink : inside ? '#DDE6EE' : undefined, borderRadius: edge ? 10 : 0 }}
              >
                <Txt style={{ fontFamily: edge ? f.bold : f.text, color: edge ? '#fff' : c.ink }}>{Number(d.slice(8))}</Txt>
              </Pressable>
            )
          })}
        </View>
      ))}
      <Txt style={{ color: c.mute }}>{open ? 'Tippe jetzt auf den letzten Tag.' : `${longDate(start)} bis ${longDate(end)}`}</Txt>
    </View>
  )
}
