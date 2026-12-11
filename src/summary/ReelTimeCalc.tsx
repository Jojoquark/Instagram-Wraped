import { ChevronDown, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { QualityBadge } from '../components/QualityBadge'
import { Reveal } from '../components/Reveal'
import { actVerbs, fmtEvery, formatDay, formatDuration } from '../lib/analyze/analyze'
import { DEFAULT_REEL_PREFS, FALLBACK_ACT_EVERY, type ReelPrefs, type Wrapped } from '../lib/analyze/types'

const fmtD = (min: number) => {
  const d = formatDuration(min)
  return `${d.value} ${d.unit}`
}

/** Explains and lets people refine the reel watch-time estimate, in plain language. */
export function ReelTimeCalc({ w, prefs, onPrefs }: { w: Wrapped; prefs: ReelPrefs; onPrefs: (p: ReelPrefs) => void }) {
  const rt = w.reelTime
  const [help, setHelp] = useState(false)
  const set = (p: Partial<ReelPrefs>) => onPrefs({ ...prefs, ...p })
  const cal = rt?.calibration
  const actEvery = prefs.actEvery ?? cal?.actEvery ?? FALLBACK_ACT_EVERY
  const fa = rt?.fromActivity

  const rows = [
    {
      title: 'Hochrechnung aus deinem Verlauf',
      text: cal
        ? `Instagram speichert etwa einen Monat lang, welche Reels du gesehen hast (${formatDay(cal.from)} – ${formatDay(cal.to)}): ${cal.viewed.toLocaleString('de-DE')} Reels. Der Verlauf ist nicht ganz vollständig: Nur ${Math.round(cal.coverage * 100)} % der Reels, die du in der Zeit geliked, verschickt oder gespeichert hast, stehen drin. Korrigiert sind das ≈ ${cal.watchedInWindow.toLocaleString('de-DE')} Reels, also ${Math.round(cal.perDay).toLocaleString('de-DE')} pro Tag. So viel jeden Tag des Jahres ergibt diesen Wert.`
        : rt?.rate
          ? `Instagram hat nur die letzten paar Tage gespeichert (${formatDay(rt.rate.value.from)} – ${formatDay(rt.rate.value.to)}): ${rt.rate.value.videos.toLocaleString('de-DE')} Videos. Das haben wir aufs Jahr hochgerechnet.`
          : 'Dein Export enthält keinen Verlauf angesehener Reels.',
      value: rt?.rate ? fmtD(rt.rate.value.minutes) : '–',
      meta: rt?.rate,
    },
    {
      title: 'Hochrechnung aus Likes, Verschicktem und Gespeichertem',
      text: fa
        ? `${fa.value.acted.toLocaleString('de-DE')} verschiedene Reels hast du ${actVerbs(fa.value)}. ${fa.value.source === 'measured' ? `In deinem Reel-Verlauf hast du mit ${cal!.actedInWindow.toLocaleString('de-DE')} von ≈ ${cal!.watchedInWindow.toLocaleString('de-DE')} Reels etwas gemacht, also mit etwa jedem ${fmtEvery(cal!.actEvery)}.` : `Wenn du mit etwa jedem ${fmtEvery(fa.value.actEvery)}. Reel etwas machst,`} Hochgerechnet sind das ${fa.value.reels.toLocaleString('de-DE')} gesehene Reels.`
        : 'Zu wenige gelikte, verschickte oder gespeicherte Reels im Export.',
      value: fa ? fmtD(fa.value.minutes) : '–',
      meta: fa,
    },
    {
      title: 'Sichere Untergrenze',
      text: rt?.lowerBound
        ? `${rt.lowerBound.value.reels.toLocaleString('de-DE')} verschiedene Reels hast du verschickt, geliked oder gespeichert. Die musst du mindestens einmal gesehen haben.`
        : 'Zu wenige Reels mit Link im Export.',
      value: rt?.lowerBound ? `mind. ${fmtD(rt.lowerBound.value.minutes)}` : '–',
      meta: rt?.lowerBound,
    },
    {
      title: 'Deine Bildschirmzeit',
      text: rt?.manual ? 'Aus deiner eigenen Angabe unten.' : 'Optional: Trag unten ein, wie lange du täglich auf Instagram bist. Das ist meist die genaueste Schätzung.',
      value: rt?.manual ? fmtD(rt.manual.value.minutes) : '–',
      meta: rt?.manual,
    },
  ]

  return (
    <div className="grid gap-14 lap:grid-cols-[1fr_1.1fr]">
      <Reveal>
        {rt ? (
          <>
            <div className="editorial text-2xl text-paper/70">In {w.year} hast du {rt.best.basis === 'lower' ? 'mindestens' : 'ungefähr'}</div>
            <div className="display mt-2 text-[clamp(4rem,12vw,9rem)] text-sun">{rt.best.basis === 'lower' ? '' : '≈'}{formatDuration(rt.best.minutes).value}</div>
            <div className="mt-1 text-2xl font-semibold tracking-tight">{formatDuration(rt.best.minutes).unit} Reels geschaut</div>
            <div className="mt-3 text-paper/70">Das sind etwa <b className="text-paper">{Math.round(rt.best.minutes / rt.days)} Minuten pro Tag</b>.</div>
            <div className="mt-4"><QualityBadge meta={rt.best.meta} /></div>
          </>
        ) : (
          <p className="text-lg text-paper/70">Aus deinem Export lässt sich keine Reel-Zeit schätzen. Trag rechts deine Bildschirmzeit ein, dann rechnen wir es für dich aus.</p>
        )}
        <ul className="mt-10">
          {rows.map((r) => (
            <li key={r.title} className="border-t border-white/10 py-4">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">{r.title}</span>
                <span className="tabular shrink-0 font-semibold">{r.value}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-paper/65">{r.text}</p>
              {r.meta && <div className="mt-2"><QualityBadge meta={r.meta} /></div>}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-paper/60">Warum nur geschätzt? Instagram speichert in deinem Export nicht, wie lange du etwas angeschaut hast. Wir rechnen deshalb mit einer Durchschnittsdauer pro Reel.</p>
      </Reveal>

      <Reveal className="rounded-[var(--radius-panel)] bg-ink-2 p-6 ring-1 ring-white/10 tab:p-8">
        <h3 className="text-2xl font-semibold tracking-tight">Genauer machen</h3>
        <p className="mt-1 text-paper/65">Alles optional. Deine Angaben bleiben auf diesem Gerät.</p>

        <label className="mt-7 block">
          <span className="block font-semibold">1. Wie viele Minuten bist du am Tag auf Instagram?</span>
          <span className="mt-1 block text-sm text-paper/60">Steht in der Bildschirmzeit deines Handys.</span>
          <span className="mt-3 flex items-center gap-3">
            <button type="button" aria-label="10 Minuten weniger" onClick={() => set({ dailyMinutes: Math.max(0, (prefs.dailyMinutes ?? 0) - 10) || undefined })} className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl hover:bg-white/15">−</button>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={1440}
              placeholder="z. B. 90"
              value={prefs.dailyMinutes ?? ''}
              onChange={(e) => { const v = Number(e.target.value); set({ dailyMinutes: v > 0 ? Math.min(1440, v) : undefined }) }}
              className="h-12 w-28 rounded-2xl bg-white/5 px-4 text-center text-xl font-semibold ring-1 ring-white/15 placeholder:text-paper/55 focus:outline-none focus:ring-2 focus:ring-pink"
              aria-label="Minuten pro Tag auf Instagram"
            />
            <button type="button" aria-label="10 Minuten mehr" onClick={() => set({ dailyMinutes: Math.min(1440, (prefs.dailyMinutes ?? 0) + 10) })} className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl hover:bg-white/15">+</button>
            <span className="text-paper/70">Min.</span>
          </span>
        </label>

        <button type="button" onClick={() => setHelp((h) => !h)} aria-expanded={help} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-pink">
          Wo finde ich das? <ChevronDown className={`h-4 w-4 transition ${help ? 'rotate-180' : ''}`} />
        </button>
        {help && (
          <div className="mt-3 space-y-3 rounded-2xl bg-white/5 p-4 text-sm leading-relaxed text-paper/80">
            <p><b>iPhone:</b> Einstellungen → Bildschirmzeit → „Alle Aktivitäten anzeigen“ → oben „Woche“ wählen → bei Instagram steht der Tagesdurchschnitt.</p>
            <p><b>Android:</b> Einstellungen → Digital Wellbeing (bei Samsung: „Digital Wellbeing und Kindersicherung“) → Instagram antippen.</p>
            <p><b>In Instagram:</b> Profil → Menü ☰ → „Deine Aktivität“ → „Verbrachte Zeit“. Die Bezeichnung kann je nach Version abweichen.</p>
          </div>
        )}

        <label className={`mt-7 block ${prefs.dailyMinutes ? '' : 'opacity-50'}`}>
          <span className="flex justify-between font-semibold"><span>2. Wie viel davon sind Reels?</span><span className="tabular">{Math.round(prefs.reelShare * 100)} %</span></span>
          <span className="mt-1 block text-sm text-paper/60">Dein Bauchgefühl reicht.</span>
          <input type="range" min={0} max={100} step={5} disabled={!prefs.dailyMinutes} value={Math.round(prefs.reelShare * 100)} onChange={(e) => set({ reelShare: Number(e.target.value) / 100 })} className="mt-3 h-8 w-full accent-pink" aria-label="Anteil Reels in Prozent" />
          <span className="flex justify-between text-xs text-paper/55"><span>kaum</span><span>fast nur Reels</span></span>
        </label>

        <label className="mt-7 block">
          <span className="flex justify-between font-semibold"><span>3. Wie lange schaust du ein Reel im Schnitt?</span><span className="tabular">{prefs.secPerReel} Sek.</span></span>
          <span className="mt-1 block text-sm text-paper/60">Wer oft weiterwischt, nimmt weniger, wer Reels zu Ende schaut, mehr.</span>
          <input type="range" min={5} max={60} step={5} value={prefs.secPerReel} onChange={(e) => set({ secPerReel: Number(e.target.value) })} className="mt-3 h-8 w-full accent-pink" aria-label="Sekunden pro Reel" />
          <span className="flex justify-between text-xs text-paper/55"><span>schnell weiter</span><span>immer bis zum Ende</span></span>
        </label>

        <label className="mt-7 block">
          <span className="flex justify-between font-semibold"><span>4. Mit jedem wievielten Reel machst du etwas?</span><span className="tabular">jedes {fmtEvery(actEvery)}.</span></span>
          <span className="mt-1 block text-sm text-paper/60">
            Liken, verschicken oder speichern zählt. {cal && !prefs.actEvery
              ? 'Aus deinem Reel-Verlauf gemessen. Du kannst es trotzdem ändern.'
              : cal
                ? <>Gemessen wäre jedes {fmtEvery(cal.actEvery)}. <button type="button" onClick={() => set({ actEvery: undefined })} className="font-semibold text-pink underline">Messwert nehmen</button></>
                : 'Machst du das selten, schieb nach rechts. Dann hast du mehr gesehen.'}
          </span>
          <input type="range" min={1.5} max={100} step={0.5} value={actEvery} onChange={(e) => set({ actEvery: Number(e.target.value) })} className="mt-3 h-8 w-full accent-pink" aria-label="Mit jedem wievielten Reel machst du etwas" />
          <span className="flex justify-between text-xs text-paper/55"><span>fast bei jedem</span><span>fast nie</span></span>
        </label>

        <button type="button" onClick={() => onPrefs(DEFAULT_REEL_PREFS)} className="mt-7 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-paper/70 ring-1 ring-white/15 hover:text-paper">
          <RotateCcw className="h-4 w-4" /> Zurücksetzen
        </button>
      </Reveal>
    </div>
  )
}
