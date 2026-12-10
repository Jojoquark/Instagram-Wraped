# Recherche

Stand: Dezember 2026.

## 1. Zugang zu Instagram-Daten

| Weg | Bewertung |
|---|---|
| **Datenexport über die Kontenübersicht (Accounts Center)** | ✅ Gewählt. Offizieller Weg zu den eigenen Daten, auch für private Accounts. Liefert ZIP mit JSON oder HTML. Kein Passwort an Dritte. |
| Instagram Graph API / Instagram API with Instagram Login | ❌ Nur für Business-/Creator-Konten, verlangt App-Review und einen Server. Keine Direktnachrichten-Historie für Privatpersonen und keine Likes anderer Beiträge. |
| Instagram Basic Display API | ❌ Von Meta Ende 2024 eingestellt. |
| Scraping / Login mit Passwort | ❌ Verstößt gegen die Nutzungsbedingungen, ist unsicher und kommt deshalb nicht in Frage. |

### Export-Ablauf (aktuelle Bezeichnungen)

Profil → ☰ → Kontenübersicht (*Accounts Center*; bei manchen Konten bereits „Meta-Konto“) → Deine Informationen und Berechtigungen → Deine Informationen exportieren (*Export your information*) → Export erstellen → Profil → Auf Gerät exportieren → Zeitraum, Format **JSON**, Medienqualität → Export starten. Ältere Versionen: „Informationen herunterladen“ / „Download or transfer information“. Der Export kann Minuten bis Tage dauern. Große Exporte werden in mehrere ZIP-Teile aufgeteilt.

### Exportstruktur (JSON)

Die Ordner haben sich mehrfach geändert (Ende 2023: Umzug in `your_instagram_activity/`, 2024/25: `media/` statt `content/` u. a.). Der Parser erkennt Dateien daher **über Dateinamen-Muster unabhängig vom Ordner**, siehe `src/lib/parse/extract.ts`.

| Daten | Datei(en) | Felder |
|---|---|---|
| Direktnachrichten | `messages/inbox/<thread>/message_N.json` (auch `message_requests/`) | `participants[].name`, `messages[].sender_name`, `timestamp_ms`, `content`, `share.link`, `share.original_content_owner`, `share.share_text`, `photos`, `videos`, `audio_files`, `reactions[]` |
| Likes | `likes/liked_posts.json`, `liked_comments.json` | `title` (Account), `string_list_data[].timestamp`; neuere Varianten: `label_values` |
| Kommentare | `comments/post_comments_N.json`, `reels_comments.json` | `string_map_data.{Comment, Media Owner, Time}` |
| Gespeichert | `saved/saved_posts.json` | `title`, `string_map_data["Saved on"].timestamp` |
| Story-Interaktionen | `story_interactions/story_likes.json`, `polls.json`, `quizzes.json`, `emoji_sliders.json`, `questions.json`, `countdowns.json` | `title`, `string_list_data[].timestamp` |
| Eigene Inhalte | `media/` oder `content/`: `posts_N.json`, `stories.json`, `reels.json` | `creation_timestamp` |
| Follower / Gefolgt | `connections/followers_and_following/followers_N.json`, `following.json`, `recently_unfollowed_profiles.json` | `string_list_data[].{value, href, timestamp}`; bei `following.json` teils nur `title` |
| Profil | `personal_information/personal_information.json` | `string_map_data.{Username, Name}` |
| Angesehene Inhalte | `ads_information/…/posts_viewed.json`, `videos_watched.json` | nur ein kurzer, jüngerer Zeitraum; **kein** vollständiger Reel-Verlauf |

**Besonderheit Encoding:** Instagram schreibt UTF-8-Bytes als einzelne `\u00XX`-Zeichen („Ã¤“ statt „ä“). `fixText()` repariert das verlustfrei.

**Was fehlt:** vollständiger Wiedergabeverlauf, Bildschirmzeit, Reichweite und Aufrufe eigener Beiträge, ehemalige Follower. Daraus folgt das Qualitätssystem der App: Werte werden nie erfunden, und fehlende Bereiche lassen ihre Slides aus.

## 2. Design-Recherche

### Spotify Wrapped (2023–2025)
- **Eine Aussage pro Screen.** Große Zahl, kurzer Satz, sonst nichts.
- **Jeder Screen eine eigene Farbwelt.** Kontrast zwischen Slides erzeugt Rhythmus. 2023 kräftige Farbflächen, 2024 weichere, „lebendige“ Formen, 2025 noch mehr Personalisierung und spielerische Momente.
- **Dramaturgie.** Aufwärmen (Zahlen) → Höhepunkt (Top-Person/Top-Künstler) → Identität (Typ/Persönlichkeit) → teilbare Zusammenfassung.
- **Shareability ist ein Feature.** Die Zusammenfassungskarte ist für den Story-Post gebaut.
- **Humor und Selbstironie.** Kategorien, die einen „ertappen“, machen den viralen Effekt.

### Editorial / Apple / Stripe / Linear / Framer / Awwwards
- Extrem große Typografie als Bild-Ersatz; Serif-Kursive als Kontrapunkt zur Grotesk.
- Großzügiger Weißraum, wenige Elemente, Linien statt Karten.
- Masked-Line-Reveals, subtiles Parallax und Easing mit langem Auslauf (expo-out) statt Bounce.
- Echte Produktbilder statt Stock-Fotos: Die Landingpage zeigt deshalb **echte Slides** aus Demo-Daten.

### Übernommene Prinzipien → eigene Umsetzung
| Prinzip | Umsetzung |
|---|---|
| Eine Aussage pro Slide | Jede Slide hat eine Hero-Zahl oder einen Hero-Namen. |
| Farbwechsel als Rhythmus | Hell/Dunkel/Farbe wechseln bewusst ab (Paper → Violett → Pink → Ink → Orange …). |
| Eigene Visual-Idee je Slide | Ringe, Venn-Diagramm, 24h-Radialuhr, Jahres-Heatmap, gefächerte Reel-Karten, Vinyl, Chat-Bubble-Stream, Marquee … |
| Ehrlichkeit als Markenwert | Fußnoten auf Slides; Qualitätsbadges in der Übersicht. |

## 3. Assets

- **Bilder:** Keine Stock-Fotos. Das passt zum Datenschutzversprechen (keine externen Requests) und vermeidet Lizenzrisiken. Visuals entstehen aus SVG/CSS/Canvas, die Hero-Vorschauen aus echten Slides.
- **Künstlerbilder:** Offizielle Pressefotos sind fast nie frei lizenziert. Die App erzeugt deterministische „Cover“ (Verlauf + Monogramm). Die Datenbank hat ein optionales `image`-Feld für Bilder mit geklärten Rechten.
- **Schriften:** Inter Tight (Display/UI), Space Grotesk (Labels), Instrument Serif (Editorial-Akzente), alle SIL Open Font License, selbst gehostet über Fontsource.
- **Icons:** Lucide (ISC-Lizenz).
