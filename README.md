# Instagram Wrapped

**Dein Jahr. Deine Leute. Deine Story.** Ein persönlicher Instagram-Jahresrückblick im Stil eines Wrapped, berechnet aus deinem eigenen Instagram-Datenexport, **vollständig lokal im Browser**.

- ZIP hochladen (auch mehrteilige Exporte), nichts entpacken, kein Login, kein Passwort
- ~20 animierte Fullscreen-Slides, jede mit eigener visueller Idee; die Anzahl hängt von deinen Daten ab
- Rankings, Awards („Instagram-Ehepartner“, „Reel-Lieferant:in“, „3-Uhr-nachts-Chat“ …), Red Flags, Persönlichkeitstyp, Musik-Signale
- Jede Zahl mit Qualitätsstufe: **Exakt · Abgeleitet · Geschätzt · Nicht verfügbar**, inklusive Quelle, Methode, Zeitraum und Einschränkungen
- Teilen als 1080×1920-PNG (Instagram-Story-Format), einzeln, als Zusammenfassung oder alle als ZIP, optional anonymisiert
- **Reel-Zeit**: ungefähre Stunden, die du Reels geschaut hast (Schätzung, siehe unten), in der Übersicht mit eigener Bildschirmzeit verfeinerbar
- Auch für Nicht-Techniker: Schritt-für-Schritt-Anleitung für Handy und Computer, Hilfe/FAQ, Erklärung der Story-Bedienung beim ersten Start, keine Fachbegriffe
- Dein eigenes Profilbild aus dem Export (`media/profile/…`) im Intro, auf der Zusammenfassungskarte und in der Übersicht. Bilder anderer Personen enthält der Export nicht. Sie werden standardmäßig über unavatar.io geladen (abschaltbar). Ein Benutzername wird nur zugeordnet, wenn der Chat-Ordnername einem Account aus deinen Followern, Gefolgten oder Interaktionen entspricht; sonst erscheinen Initialen.
- **Soundtrack & Sound-Effekte**, live im Browser synthetisiert (Web Audio, keine Audiodateien, keine Lizenzfragen): Beat wechselt die Stimmung je Slide, Whoosh beim Wechseln, Ding wenn die Zahl landet. Stumm per Lautsprecher-Button oder Taste M
- **Reels im Fokus**: geschätzte Anzahl gesehener Reels, pro Tag, Daumen-Strecke, „Von 100 Reels hast du … geliked/verschickt“, zuletzt meistgeschauter Account
- **Kommentare**: Anzahl, unter Reels, wo du am meisten kommentierst, Ø Länge, Emoji-Anteil, Lieblings-Emoji, Stil. Texte werden nur beim Einlesen vermessen und nie gespeichert
- Lebendiges Design: Verläufe auf jeder Slide, wandernde Farb-Lichter, langsamer Zoom, animierte Verlaufsschrift (bei „Bewegung reduzieren“ aus)
- Demo-Modus mit erfundenen Personen

## Datenschutz

| | |
|---|---|
| Verarbeitung | ZIP-Streaming und Auswertung in einem Web Worker im Browser. Es gibt keinen Server. |
| Netzwerk | Strenge Content-Security-Policy (`default-src 'self'`): Die Seite kann keine Daten an fremde Server senden. Einzige Ausnahme ist `connect-src https://unavatar.io` für Profilbilder anderer Accounts (standardmäßig an, abschaltbar beim Import und in der Übersicht; nur Benutzernamen, nie im Demo- oder Anonym-Modus). Schriften sind selbst gehostet. |
| Inhalte | Nachrichtentexte und Kommentartexte werden nie gespeichert (bei Kommentaren nur Länge, Emojis, Anzahl Erwähnungen). Erfasst werden Zeitpunkt, Absender:in, Nachrichtentyp und Emoji-Zählungen der eigenen Nachrichten. |
| Speicherung | Standardmäßig nur im Arbeitsspeicher. Optional „Auf diesem Gerät merken“ (IndexedDB, reduzierte Daten), jederzeit löschbar. |
| Sicherheit | Nur bekannte JSON-Dateien werden entpackt (Medien werden übersprungen), mit Größenlimits pro Datei (512 MB) und insgesamt (3 GB), robust gegen kaputte Dateien. |

## So bekommst du deinen Export

Direkter Link: <https://accountscenter.instagram.com/info_and_permissions/dyi/?show_frameless=1>

Instagram → Profil → ☰ → **Kontenübersicht** (Accounts Center, teils „Meta-Konto“) → **Deine Informationen und Berechtigungen** → **Deine Informationen exportieren** → **Export erstellen** → Profil wählen → **Auf Gerät exportieren** → Zeitraum **Gesamter Zeitraum**, Format **JSON**, Medienqualität **Niedrig** → Export starten. Ältere App-Versionen nennen den Punkt „Informationen herunterladen“.

HTML-Exporte werden erkannt; die App bittet dann um einen erneuten Export im JSON-Format.

## Entwicklung

```bash
npm install
npm run dev        # lokaler Dev-Server
npm test           # Parser- und Analyse-Tests (Vitest)
npm run build      # Typecheck + Produktions-Build nach dist/
npm run preview    # Build lokal ansehen
```

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · Motion · fflate (ZIP-Streaming) · html-to-image (PNG-Export) · Lucide · Fontsource (Inter Tight, Space Grotesk, Instrument Serif).

### Projektstruktur

```
src/
  lib/parse/      ZIP-Streaming (Worker), Pfaderkennung, Normalisierung, Mojibake-Reparatur
  lib/analyze/    Statistiken mit Qualitäts-Metadaten, Persönlichkeit, Künstler-Datenbank
  lib/            Demo-Daten, Anonymisierung, Share/Export, IndexedDB
  landing/        Landingpage, Anleitung, Slide-Vorschauen
  importer/       Upload, Fortschritt, Fehlerbehandlung, Jahresauswahl
  story/          Story-Player, Slide-Registry, Slides, Export-Renderer
  summary/        Detailübersicht, Datenqualität, Datenlöschung
docs/             Recherche & Designkonzept
```

### Neue Slides

Slides werden in `src/story/slides.tsx` registriert und erscheinen nur, wenn die benötigten Daten vorhanden sind. Slides nutzen Container-Query-Einheiten (`cqw`/`cqh`), damit sie auf jedem Bildschirm und im 1080×1920-Export identisch aussehen.

### Künstler-Datenbank

`src/lib/analyze/artists.ts` ist erweiterbar: Namen, Schreibweisen, offizielle Instagram-Handles, Genre, Szene. Mit `strict: true` markierte Namen, die auch normale Wörter sind („Future“, „Cro“), werden nur über Handle oder Hashtag erkannt. Für Künstlerfotos kann ein `image`-Pfad unter `public/artists/` ergänzt werden, **nur mit geklärten Nutzungsrechten**. Ohne Bild erzeugt die App ein eigenes Cover.

## Deployment (GitHub Pages)

> Wichtig: Unter **Settings → Pages → Source** muss **GitHub Actions** gewählt sein. Bei „Deploy from a branch“ liefert GitHub den Quellcode aus und die Seite bleibt schwarz bzw. zeigt nur „Instagram Wrapped lädt …“.

Der Workflow `.github/workflows/deploy.yml` testet und baut bei jedem Push und Pull Request und veröffentlicht `main` auf GitHub Pages.

Einmalig einrichten: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Die App nutzt relative Pfade (`base: './'`) und hat keine Client-Routen. Sie funktioniert deshalb unter `https://<user>.github.io/<repo>/` ohne 404-Workaround.

## Reel-Zeit (Schätzung)

Instagram speichert im Export nicht, wie lange du Reels schaust. Die App rechnet deshalb transparent mit drei Methoden und zeigt die beste verfügbare:

1. **Eigene Bildschirmzeit** (wenn angegeben): Minuten Instagram pro Tag × Reel-Anteil × Tage im Zeitraum.
2. **Hochrechnung**: `ads_information/ads_and_topics/videos_watched.json` enthält meist nur die letzten Tage. Videos pro Tag × Ø Sekunden pro Reel (Standard 20 s, einstellbar) × Tage im Zeitraum.
3. **Untergrenze**: verschiedene Reels, die du verschickt, geliked oder gespeichert hast, × Ø Sekunden pro Reel.

Alle Werte sind als **Geschätzt** markiert. Eingaben bleiben im Browser (`localStorage`) und werden mit „Alle Daten löschen“ entfernt.

## Grenzen der Daten

Instagram exportiert **keinen** vollständigen Wiedergabeverlauf angesehener Reels (die Reel-Zeit ist deshalb immer eine Schätzung), keine Bildschirmzeit und keine Reichweiten eigener Beiträge. Follower-Verläufe sind nur aus aktuellen Followern rekonstruierbar. Diese Werte erfindet die App nicht. Was fehlt, wird als „Nicht verfügbar“ ausgewiesen oder weggelassen. Musik-Statistiken beruhen auf Instagram-Interaktionen und sind keine Hördaten.

---

Unabhängiges Projekt. Nicht verbunden mit, unterstützt oder gesponsert von Instagram oder Meta Platforms, Inc. Instagram ist eine Marke von Meta Platforms, Inc.
