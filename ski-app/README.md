# Falllinie

Ski-Tracker für iPhone und Android: Tempo, Höhenmeter, Abfahrten, Lifte, Technikanalyse, Sturzerkennung, Skipass-Abgleich, gemeinsame Urlaube mit Rangliste und ein Wrapped am Ende.

## Auf das Handy bringen

### Android
1. Auf GitHub: **Actions → Ski-App** → neuester grüner Lauf → unten bei **Artifacts** `falllinie-android` laden (dafür bei GitHub angemeldet sein).
2. ZIP auf dem Handy entpacken, APK antippen und die Installation aus dieser Quelle erlauben.

Die APK ist mit einem öffentlichen Testschlüssel signiert. Sie passt zum Ausprobieren, nicht für den Play Store.

### iPhone
Apple verlangt eine Signatur, die Datei lässt sich also nicht einfach antippen.

- **Mit Mac oder Windows, kostenlos:** Wie bei Android den neuesten grünen Lauf öffnen, `falllinie-iphone` laden und entpacken. Die `Falllinie.ipa` mit [Sideloadly](https://sideloadly.io) (Drittanbieter) und einer Apple-ID auf das angeschlossene iPhone spielen. Alle 7 Tage mit derselben Apple-ID wiederholen, ohne die App vorher zu löschen.
- **Mit Xcode, kostenlos:** iPhone per Kabel verbinden, dann `npm install` und `npx expo run:ios --device --configuration Release`. Braucht ein aktuelles macOS und gilt ebenfalls 7 Tage.
- **Für mehrere Leute:** Apple Developer Program (kostenpflichtig) und TestFlight, gebaut mit `npx eas-cli@latest build --platform ios`.

Expo Go reicht nicht: Dort gibt es weder Hintergrundbetrieb noch das Sensormodul.

## Freunde und Urlaube einrichten

Die App ist mit dem Supabase-Projekt „falllinie“ (Frankfurt) verbunden, das Schema ist eingespielt. **Anonymous sign-ins** müssen dort eingeschaltet sein (Schritt 3). Kostenlose Projekte pausiert Supabase nach etwa einer Woche ohne Nutzung, im Dashboard lassen sie sich wieder starten.

Für ein eigenes Projekt:

1. Auf <https://supabase.com> ein Projekt anlegen (kostenlos, Region Europa).
2. **SQL Editor**: Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen und auf **Run** tippen.
3. **Authentication → Sign In / Providers**: **Anonymous sign-ins** einschalten.
4. Über **Connect** oben im Projekt die Projekt-URL und den „publishable key“ (`sb_publishable_…`) kopieren und in `src/services/config.ts` eintragen. Beide Werte sind öffentlich. Der „secret key“ gehört nie in die App.
5. Änderung pushen, GitHub baut die App neu.

Alternativ gehen Umgebungsvariablen: `EXPO_PUBLIC_SUPABASE_URL` und `EXPO_PUBLIC_SUPABASE_KEY` (in `.env`, bei EAS oder als GitHub-Variable).

Das Konto ist anonym und hängt am Handy. Wer die App löscht, fängt neu an.

## Urlaube und Wrapped

Ein Urlaub hat Name, Zeitraum (höchstens 31 Tage) und Mitreisende. Eingeladen werden Freunde direkt, alle anderen per Code. Mitreisende sehen voneinander nur die Tage in diesem Zeitraum, deshalb lässt er sich später nicht ändern. Am letzten Tag ab 15 Uhr öffnet sich das Wrapped. Für die eigene Saison gibt es eines im Reiter „Saison“, auch ohne Freunde.

## Skiline

Skiline dokumentiert keine öffentliche Schnittstelle und untersagt in seiner `robots.txt` automatische Zugriffe auf die Skitag-Seiten. Die App liest deshalb nicht automatisch mit, sondern gleicht eine kopierte oder getippte Liste (Uhrzeit und Lift) mit den per GPS erkannten Fahrten ab. Der Einleser setzt kein festes Format voraus, ist aber **nicht mit einer echten Skiline-Seite getestet**.

Mit einem Partnerzugang von Skiline (Alturos Destinations) ließe sich das automatisieren: Die Daten müssen nur als `PassEntry[]` bei `setPass()` ankommen, Abgleich und Anzeige sind fertig. Zugangsdaten gehören dann auf einen Server, nicht in die App.

## Wie gemessen wird

| Wert | Methode |
|---|---|
| Tempo | GPS-Tempo, 1× pro Sekunde, Median aus drei Werten. Einzelne Ausreißer zählen nicht. |
| Höhe | iPhone: Systemwert mit Barometer. Android: Barometer, falls vorhanden, sonst GPS. |
| Abfahrt oder Lift | Richtungswechsel im Höhenverlauf ab 25 m. Kürzere Hügel und Übungslifte fallen heraus. |
| Technik | Drehrate um die Senkrechte, 10 Werte pro Sekunde. Schräglage = arctan(v·ω/g). Ohne Sensoren grob aus GPS. |
| Stürze | Plötzlicher Halt aus der Fahrt mit Aufprall oder Überschlag, dazu veränderte Lage des Handys. Braucht den Bewegungssensor. Fehler lassen sich im Skitag korrigieren. Kein Notrufsystem. |
| Pistenfarbe | Aus dem Gefälle: bis 25 % blau, bis 40 % rot, darüber schwarz. |

Die Schwellen sind an simulierten Tagen geprüft, nicht an echten. Nach den ersten Skitagen lohnt sich ein Blick auf `src/engine/`.

**Hintergrund:** Android nutzt einen Vordergrunddienst mit Benachrichtigung, das iPhone den Hintergrundmodus „Standort“. „Beim Verwenden der App“ genügt als Erlaubnis. Manche Android-Hersteller beenden Apps trotzdem, dann die App von der Akku-Optimierung ausnehmen.

## Daten

Spur, Sensordaten und Skipass-Nummer bleiben auf dem Handy. Freunde und Mitreisende sehen nur Profil und Tageswerte. „Liftnamen laden“ schickt den auf rund 1 km gerundeten Kartenausschnitt an OpenStreetMap (Overpass).

## Entwicklung

```bash
npm install
npm test             # Auswertung, Skipass-Abgleich, Rangliste
npm run typecheck
npm run web          # Vorschau mit Beispieldaten, ohne Aufzeichnung
```

```
src/engine/          Auswertung, reines TypeScript ohne Handy-Abhängigkeit
src/services/        Datenbank, Aufzeichnung, Freunde, Liftnamen
src/app/             Bildschirme (Expo Router)
modules/ski-motion/  natives Modul für Sensoren bei ausgeschaltetem Bildschirm
supabase/            Datenbankschema und Test der Zugriffsregeln
```
