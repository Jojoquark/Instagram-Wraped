# Designkonzept

## Idee

**„Ein Magazin über dein Jahr, das sich bewegt.“** Die Landingpage ist ruhig, dunkel und typografisch, wie das Cover eines Magazins. Die Story ist laut, farbig und schnell, wie eine Kampagne. Der Wechsel zwischen beiden Welten erzeugt den Moment „Jetzt geht's los“.

## Farbsystem (`src/styles/index.css`)

| Token | Wert | Einsatz |
|---|---|---|
| `ink` / `ink-2` / `ash` | #09090b / #111114 / #1b1b20 | Grundflächen, Panels |
| `paper` / `bone` | #f4f1ea / #e6e0d3 | Text auf Dunkel, helle Editorial-Slides |
| `pink` | #ff2e7e | Primärakzent, Interaktion, Focus |
| `magenta` / `violet` | #d40fc2 / #7a3cff | Verläufe, Story-Slides |
| `orange` / `sun` | #ff6b1a / #ffc93d | Wärme, Reels, Monate |
| `sky` / `night` | #4d7cff / #0b1030 | Nacht-/Uhrzeit-Slides |
| `mint` | #2ee6a6 | „Exakt“, Serien, Musik, Datenschutz |
| `flag` | #ff3b30 | Red Flags, Löschen |

Regel: maximal **eine** Akzentfarbe pro Fläche auf der Landingpage. Der volle Verlauf (sun → pink → violet) ist dem Jahr und dem Logo vorbehalten.

## Typografie

- **Inter Tight 800**, Laufweite −0,055 em, Zeilenhöhe 0,84: Headlines und Zahlen (`.display`)
- **Instrument Serif Italic**: emotionale Gegenstimme („Your year …“, „nach Mitternacht.“)
- **Space Grotesk**, Versalien, Laufweite +0,14 em: Labels/Eyebrows
- Zahlen immer `tabular-nums`, deutsches Zahlenformat

## Layout

- Linien statt Karten; Radien sparsam (`--radius-panel` nur für Upload und Dialoge).
- Asymmetrisches 12er-Grid auf Desktop, versetzte Statistiken.
- Max-Breite 110 rem, fluid `--spacing-gutter`, `--spacing-section`.
- Breakpoints: `xs` 400 · `sm` 640 · `tab` 768 · `lap` 1024 · `desk` 1440 · `wide` 1920.

## Motion (`--ease-out-expo`, 180/420/900 ms)

- Masked-Line-Reveal für Headlines, Rise-Ins mit Stagger, Count-ups beim Eintritt.
- Partikelfeld (Canvas, Tiefenebenen, Maus-Parallax, Klick-Burst): pausiert außerhalb des Viewports und bei verstecktem Tab, reduziert auf Mobile und schwacher Hardware, statisch bei `prefers-reduced-motion`.
- Story: Progress per CSS-Animation (kein React-Re-Render pro Frame), Slide-Übergang Scale+Fade.

## Story-Dramaturgie

1. Intro (Jahr) → 2. Zahlen → 3. Gesendet/Empfangen → 4. Ehepartner → 5. Top 5 → 6. Reels → 7. Uhrzeit → 8. Chat-Marathon → 9. Monate → 10. Serie (Heatmap) → 11. Awards → 12. Stories → 13. Follower (Venn) → 14. Feed-Ikonen → 15. Musik → 16. Emoji → 17. Red Flags → 18. Persönlichkeit → 19. Share-Karte → 20. Outro

Slides ohne Datengrundlage entfallen automatisch.

## Responsive

- **Smartphone:** Story im Vollbild, Tap links/rechts, Halten = Pause, Wischen = vor/zurück, nach unten wischen = schließen. Safe-Area-Insets.
- **Tablet/Laptop:** Story als 9:16-Bühne mit Pfeil-Buttons; ab `lap` mit Seitenleiste („Wie berechnet?“, Tastenkürzel).
- **Desktop:** Tastatur (←/→, Leertaste, A, F, Esc), Vollbild, Hover- und Magnet-Interaktionen.
- Slides nutzen Container-Query-Einheiten und sehen deshalb in jeder Bühnengröße und im 1080×1920-Export identisch aus. Die Story-Chrome reagiert per Container Query auf schmale Bühnen (z. B. Smartphone quer).
