# Falllinie

Ski-Tracker für iPhone und Android: Tempo, Höhenmeter, Abfahrten, Lifte, Technikanalyse, Skipass-Abgleich und Ranglisten mit Freunden.

## Auf das Handy bringen

### Android
1. Auf GitHub: **Actions → Ski-App** → neuester grüner Lauf → unten bei **Artifacts** `falllinie-android` laden (dafür bei GitHub angemeldet sein).
2. ZIP auf dem Handy entpacken, APK antippen und die Installation aus dieser Quelle erlauben.

Die APK ist mit einem öffentlichen Testschlüssel signiert. Sie passt zum Ausprobieren, nicht für den Play Store.

### iPhone
Apple verlangt eine Signatur, es gibt also keine Datei zum direkten Installieren.

- **Mit einem Mac, kostenlos:** Xcode installieren, iPhone per Kabel verbinden, dann `npm install` und `npx expo run:ios --device --configuration Release`. Mit kostenloser Apple-ID muss man das alle 7 Tage wiederholen.
- **Ohne Mac:** Apple Developer Program (kostenpflichtig) und ein Expo-Konto, dann `npx eas-cli@latest build --platform ios --profile preview`.

Expo Go reicht nicht: Dort gibt es weder Hintergrundbetrieb noch das Sensormodul.

## Freunde einrichten

Ohne diesen Schritt läuft alles außer der Rangliste.

1. Auf <https://supabase.com> ein Projekt anlegen.
2. **SQL Editor**: Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen und ausführen.
3. **Authentication → Sign In / Providers**: **Anonymous sign-ins** einschalten.
4. Projekt-URL und öffentlichen Schlüssel („publishable“ oder „anon“) eintragen:
   - für die GitHub-APK unter **Settings → Secrets and variables → Actions → Variables** als `EXPO_PUBLIC_SUPABASE_URL` und `EXPO_PUBLIC_SUPABASE_KEY`,
   - für eigene Builds in `.env` (Vorlage: `.env.example`), bei EAS als Umgebungsvariablen.
5. App neu bauen.

Das Konto ist anonym und hängt am Handy. Wer die App löscht, fängt in der Rangliste neu an.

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
| Pistenfarbe | Aus dem Gefälle: bis 25 % blau, bis 40 % rot, darüber schwarz. |

Die Schwellen sind an simulierten Tagen geprüft, nicht an echten. Nach den ersten Skitagen lohnt sich ein Blick auf `src/engine/`.

**Hintergrund:** Android nutzt einen Vordergrunddienst mit Benachrichtigung, das iPhone den Hintergrundmodus „Standort“. „Beim Verwenden der App“ genügt als Erlaubnis. Manche Android-Hersteller beenden Apps trotzdem, dann die App von der Akku-Optimierung ausnehmen.

## Daten

Spur, Sensordaten und Skipass-Nummer bleiben auf dem Handy. Freunde sehen nur Name und Tageswerte. „Liftnamen laden“ schickt den auf rund 1 km gerundeten Kartenausschnitt an OpenStreetMap (Overpass).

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
