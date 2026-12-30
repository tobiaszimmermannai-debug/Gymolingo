# Gymbuddy (Repo: Gymolingo) – Development Status

> Persistente Aufgabenliste des autonomen Entwicklungs-Loops.
> **Beim nächsten Durchlauf zuerst diese Datei und den Code lesen, dann bei „Nächste konkrete Aufgabe" weitermachen.**

Status-Legende: ⬜ offen · 🟨 in Arbeit · 🟩 implementiert · ✅ implementiert & getestet

Letzte Aktualisierung: 2026-09-30

## Architektur (Kurzfassung)

| Bereich | Entscheidung |
|---|---|
| App | Expo SDK 57, React Native 0.86, Expo Router, TypeScript, Web-Export für Tests |
| Domänenlogik | `packages/core` – reines TypeScript, deterministisch, Vitest (Targets, Progression, Streaks, XP, Reminder, Wochenbericht, Sync) |
| Daten | Local-first Zustand-Store (`apps/mobile/src/data`), persistiert in SQLite-KV (nativ) / IndexedDB (Web) |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions), RLS auf allen Tabellen |
| Sync | Outbox + Pull-Cursor (`server_updated_at`), Last-Write-Wins auf `updated_at` (Client + DB-Trigger), Soft-Deletes |
| KI | **Google Gemini** (REST-Client + Prompts in `packages/core/src/ai`, von App und Edge Functions geteilt). Standard: **Schlüssel auf dem Gerät** (Einstellungen → KI), App ruft Google direkt – 25 Anfragen/Tag/Person, Circuit Breaker bei 429. Optional Server-Modus (Edge Functions, `GEMINI_API_KEY`, Limits 25/75). Ohne KI: regelbasierter Coach auf dem Gerät. Statistiken immer aus `@gymolingo/core` |
| Lebensmittel | Eigene deutsche Basis-DB (~140 Einträge, Durchschnittswerte) + Open Food Facts (Suche, Barcode) + eigene Lebensmittel/Rezepte |
| Tests | Vitest (core), pgTAP via psql (`scripts/test-db.sh`), Playwright E2E gegen den Web-Build |

## Anforderungen & Status

### 1. Design & Navigation
- ✅ Dark Mode (Anthrazit), ein Akzent: Icon-Blau #2E6FF2, Schrift Barlow + Barlow Condensed (Überschriften/Zahlen)
- ✅ Karten, Fortschrittsringe, Balken, interaktive SVG-Diagramme (Tooltip per Tippen/Ziehen)
- ✅ Mobile-first, max. Inhaltsbreite für Tablet/Web
- ✅ App-Icon, adaptives Android-Icon, Splash, Favicon, PWA-Icons (`node scripts/gen-icons.mjs` aus `assets-src/mark.svg`)
- ✅ PWA: Manifest, Service Worker (Offline-Start), deutsches `index.html` (`apps/mobile/public`)
- ✅ Tab-Navigation: Home, Training, Nutrition, Progress, Community
- 🟩 Animationen: dezente Press-States/Haptik; keine aufwendigen Übergangsanimationen

### 2. Profil & Onboarding
- ✅ Onboarding (Alter, Geschlecht, Größe, Gewicht, Erfahrung, Ziel, Häufigkeit, Plan-Art, Equipment, Alltag, Ernährungsform, Allergien, Ziele)
- ✅ Berechnung Kalorien/Makros (Mifflin-St Jeor, Aktivitätsfaktor, Zielanpassung) mit Erklärung, editierbar
- ✅ Startplan-Generator passend zu Frequenz/Equipment/Ziel
- ✅ Profil & Ziele nachträglich bearbeiten, Neuberechnung
- ✅ Registrierung/Login (Supabase Auth, E-Mail+Passwort), Gast → Konto-Übernahme, Wiederherstellung auf Zweitgerät (E2E gegen lokales Supabase)

### 3. Gym Tracking
- ✅ Pläne erstellen/bearbeiten (Tage, Übungen, Sätze, Wdh.-Bereich, RIR, Pause, Gewichtsschritt, Reihenfolge, fester Wochentag)
- ✅ Übungsdatenbank (~65 Übungen, deutsch) + eigene Übungen
- ✅ Live-Training: Start/Pause/Fortsetzen/Abschließen/Verwerfen, Sätze, Gewicht, Wdh., RIR, Satztypen (Aufwärm/Drop/Failure), Pausentimer
- ✅ Vorbelegung mit letzten Gewichten/Wdh.
- ✅ Progressive Überlastung (Double Progression, RIR-bewusst, Gewichtsschritte, Plateau/Deload, Begründung)
- ✅ Verlauf, Detailansicht, Bearbeiten abgeschlossener Sätze, PRs (Gewicht, e1RM, Wdh.)
- ✅ Statistiken: e1RM-Verlauf, Volumen, Sätze/Muskelgruppe

### 3b. Ausdauer & EMS
- ✅ Spazieren, Joggen, Laufen, EMS-Training (Training-Tab → „Ausdauer & EMS“): Dauer, Distanz (optional), Stufe Leicht/Mittel/Intensiv; kcal nach MET (Compendium 2011, Tempo aus Distanz) bzw. EMS-Studienwerten (MET 3,5/4,5/5,5); Pace & km/h; eigener Wert (Uhr) überschreibbar
- ✅ Zählt für Trainings-Serie/Wochenquote (Joggen/Laufen/EMS, nicht Spazieren), XP, Tagesbriefing, Progress, Wochenbericht, Coach-Kontext; optional „Verbrauch zum Kalorienziel addieren“ (als Kohlenhydrate)

### 4. Nutrition
- ✅ Suche (deutsche Basis-DB, eigene, Rezepte, Open Food Facts), Portionen, Mahlzeiten
- ✅ Kalorien/Makros/Ballaststoffe, verbleibend, Tages- & Wochenverlauf
- ✅ Eigene Lebensmittel (Plausibilitätsprüfung), Rezepte, Mahlzeit wiederholen, Schnelleintrag
- 🟩 Barcode-Scanner (expo-camera, EAN/UPC) + manuelle Eingabe; OFF-Abfrage ist in dieser Sandbox netzwerkseitig blockiert → nur mit Mocks getestet; ODbL-Namensnennung in App
- 🟩 KI-Foto-Erkennung (Gemini): UI + Edge Function `meal-photo`, Bild auf 1024 px verkleinert; gegen simulierte Gemini-API getestet (`npm run test:edge`), mit echtem Key nicht getestet
- ✅ Schätzungen gekennzeichnet (~) und korrigierbar
- ✅ Individuelle Ernährungstipps aus echten Daten
- ✅ Kühlschrank-Foto (`nutrition/fridge.tsx`, `core/nutrition/fridge.ts`, `suggestFromStock`): 1 bis 3 Fotos → Zutaten + Gerichte in einer KI-Anfrage, Mengen/kcal/Allergien rechnet der Core; Zutaten korrigieren ohne neue Anfrage, „Hast du immer da“, „Andere Gerichte“ (nur Text), Gekochtes wird abgezogen, Liste gilt 3 Tage und bleibt auf dem Gerät

### 5. Gewicht, Schritte, Body
- ✅ Schnelle Gewichtseingabe, Tageswert, 7-Tage-Schnitt, 30-Tage-Trend, Körperfett
- ✅ Körpermaße mit Verlauf
- ✅ KFA-Schätzung aus Fotos (KI, startet automatisch nach neuem Foto; Einwilligung, Spanne, Sicherheit) + Navy-Formel als Alternative; Übernahme als markierte Schätzung (~)
- ✅ Fortschrittsbilder (lokal + privater Storage-Bucket, Cloud-Symbol nach Upload) – E2E: Upload, Anzeige auf Zweitgerät per Signed URL, nicht öffentlich, Löschung mit Konto
- ✅ Abendlicher Check-in mit Schrittzahl (manuell)
- 🟩 Apple Health / Health Connect: Abstraktion, Adapter, Einstellungs-Schalter vorbereitet (`src/lib/health`), Aktivierung siehe `docs/HEALTH_INTEGRATION.md` (benötigt Dev-Build, nicht getestet)

### 6. Reminder & Motivation
- ✅ Reminder-Engine (core, getestet): Morgen, Gewicht, Ernährung, Vor/Nach Training, Protein, Abend-Eskalation, Wochenbericht
- ✅ Ruhezeiten, Tageslimit, Intensität (sanft/normal/hartnäckig), nicht beschämende Texte
- 🟩 Lokale Push-Notifications (expo-notifications) + Web-Notification-API; In-App-Aufgabenliste auf Home
- ⬜ Server-Push (Expo Push Service) für Nutzer, die die App tagelang nicht öffnen (optional)

### 7. Streaks & Gamification
- ✅ Separate Streaks (Training plan-basiert, Ernährung, Protein, Schritte, Check-in, Gewicht)
- ✅ Joker (2/Monat), Pausen für Urlaub/Krankheit
- ✅ XP, Level, Badges (inkl. 7/30/60/100-Tage-Meilensteine), wöchentliche Challenges, PRs

### 8. Community
- ✅ DB: Freundschaften, Challenges, Ranglisten, Freundesprofil mit Privatsphäre-Filter (pgTAP getestet)
- ✅ Privatsphäre-Einstellungen: **standardmäßig nur Streaks und „zuletzt online“ geteilt** (Nutzerwunsch), alles andere opt-in; unveränderte alte Einstellungen werden einmalig umgestellt
- ✅ Community-Screens (Benutzername, Suche, Anfragen, Freundesliste, Freundesprofil, Ranglisten, private Challenges) – E2E mit Backend inkl. Privatsphäre-Durchsetzung

### 9. KI-Coach
- ✅ Deterministische Coach-Statistiken + Offline-Coach (regelbasiert) in core
- ✅ Wochenbericht (7 Abschnitte, 3 Empfehlungen) regelbasiert in core
- ✅ Tagesbriefing auf Home (heutiger Fokus, offene Kalorien/Protein, gefährdete Serie, Tester zuletzt online + Status)
- ✅ Kamera-Form-Check (Nutzerwunsch): eigener Tab „Kamera“ (mittiger Button), Vollbild-Live-Ansicht mit Front- und Rückkamera, Skelett-Overlay und Ampel (Grün sauber, Gelb okay, Rot korrigieren) mit Leuchtrand, Korrektur-Hinweis, Wiederholungszähler unten (große Zahl, farbige Punkte je Wiederholung), Sprachansage der Zahlen und Korrekturen, Hand-/Stangenweg als Spur, Satz-Zusammenfassung (sauber/okay/korrigieren, Tempo, häufigste Fehler). 10 Übungen: Kniebeuge (seitlich + frontal mit Knie-Check), Kreuzheben, Bankdrücken, Schulterdrücken, Bizepscurl, Seitheben, Liegestütz, Ausfallschritt, Rudern, freie Übung (nur zählen). Aufnahmen mit eingebranntem Overlay nur lokal (IndexedDB), Standard max. 3 (1–10 einstellbar), Player mit Teilen/Speichern/Löschen. Aus dem laufenden Training: Kamera-Knopf je Übung, „Wdh. als Satz eintragen“. Genauigkeit Präzise (full) / Schnell (lite)
- ✅ Kamera-Feedback aus dem Gym-Test (22.12., Nutzerwunsch): Zählung startet ohne Stillhalten (Startposition wird aus der Bewegung abgeleitet), teilweise verdeckter Körper (Bank, Scheiben, Hantel vor einem Gelenk) zählt weiter mit weicherer Bewertung (kein Rot auf geschätzte Gelenke, Hinweis „Teilweise verdeckt“), kurze Verdeckung bis 0,7 s ohne Abbruch. +/- am Zähler korrigiert und lernt (Plus: kleinere Bewegungen zählen ab jetzt, Minus: strenger; bleibt über Sätze). Countdown vor der Aufnahme (Aus/3/5/10/15 s, Standard 5, abbrechbar), Zählung startet mit der Aufnahme. Sprachcoach für Kopfhörer: Zahl sofort, Technik-Tipps nach gelb/rot, Lob alle 5 sauberen Wdh., „Ganzen Körper ins Bild“, Countdown, Satz-Zusammenfassung. Aufnahmen: Limit pro Übung (Standard 3), Rückfrage bevor die älteste ersetzt wird, Doppeltipp-Schutz 1 s, unter 2 s wird nicht gespeichert, Löschen direkt in der Liste und im Player, Liste nach Übung gruppiert. Player spielt standardmäßig nur den Teil mit den Wiederholungen (Schnittmarken, Datei bleibt ganz), Umschalter „Ganzes Video“.
- ✅ Form-Check für jede Übung (Nutzerwunsch): alle 64 Katalogübungen sind einem von 39 Bewegungsmustern zugeordnet (u. a. Beinpresse, RDL, Hip Thrust, Klimmzug/Latzug, Dips, Fliegende, Reverse Fly, Shrugs, Trizepsdrücken, Skull Crusher, Beinstrecker/-beuger, Abduktion/Adduktion, Wadenheben, Crunch, Beinheben, Ab Wheel, Face Pull), Unterarmstütz zählt Sekunden. Eigene Übungen laufen im freien Modus. Auswahl: Suche über alle Übungen, „Deine Übungen“ (aktiver Plan, zuletzt trainiert, eigene) zuerst. Kamera-Knopf im Training bei jeder Übung.
- ✅ Freier Modus mit Objektverfolgung (Nutzerwunsch): Stange, Kurzhantel oder Scheibe im Bild antippen → die App verfolgt das Objekt (Template-Matching auf verkleinertem Graubild, grob-fein, Vorhersage, Wiederfinden nach Verlust), zeichnet die Bahn, zählt Wiederholungen und bewertet sie gegen die ersten Wiederholungen (Bewegungsweite, Bahnform/seitliches Ausweichen, Tempoabfall). Funktioniert auch als Stangenweg-Anzeige in allen anderen Übungen. Chip zum Beenden, Hinweis bei Verlust („neu antippen“, Zählerstand bleibt).
- ✅ Aktivitäten-Katalog (Nutzerwunsch): 86 Sportarten und Alltagsaktivitäten (Ausdauer, Fitness & Kurse, Ballsport, Outdoor/Wasser/Winter, Haushalt, Garten, Alltag inkl. Sex) mit MET-Werten (Compendium of Physical Activities), bis zu 3 Intensitätsstufen mit eigenen Namen, Suche (ohne Umlaute, Synonyme), Kategorien-Filter, kcal/30 min fürs eigene Gewicht; Radfahren nach Tempo; Sport zählt als Trainingstag + XP, Alltag nicht; Alltag/Haushalt/Garten zählen nur den Mehrverbrauch (MET − 1); Schnellwahl zuletzt genutzter Aktivitäten
- ✅ Freunde einladen (Nutzerwunsch): persönlicher Link `…/invite?c=CODE` per WhatsApp (neuer Tab), System-Teilen, Kopieren oder QR-Code (qrcode-generator + SVG, per Decoder verifiziert). Wer den Link öffnet und sich anmeldet, ist sofort befreundet (`accept_invite`); Landingpage zeigt, wer einlädt; Hinweis-/Erfolgskarte auf Home; Link erneuerbar. Ohne Konto/Server wird der normale App-Link geteilt
- ✅ Bildanleitung „Als App aufs Handy“ (`/install`, Nutzerwunsch 22.12.): passende Schritte je Handy (iOS 27, iOS 26, älter oder iPad, Android) mit nachgezeichneten Bildern, Version aus dem Safari-User-Agent vorgewählt und umschaltbar; Android mit direktem Installieren-Knopf, wenn Chrome ihn anbietet. Einstiege: Einladungsseite, Freunde einladen, Startbildschirm, Heute (ausblendbar), Einstellungen; in der installierten App ausgeblendet
- ✅ Nutzer-Übersicht für den Betreiber (Einstellungen → Nutzer, Nutzerwunsch 22.12.): alle Konten mit zuletzt online, App installiert oder nur Browser, Gerät, seit wann, Tage mit Einträgen in 30 Tagen. Zugriff prüft die Datenbank (`private.app_admins`, nur per SQL Editor änderbar); keine Inhalte wie Gewicht oder Mahlzeiten; Hinweis dazu unter Datenschutz & Teilen
- ✅ Kamera-Aufnahmen teilen (Nutzerwunsch 29.12.): in der Videoansicht und in der Galerie (auch mehrere), öffnet das Teilen-Menü des Handys mit der Videodatei (WhatsApp, Instagram, Nachrichten, Fotos); ohne Unterstützung Download. Geteilt wird das ganze, ungeschnittene Video
- ✅ Kamera-Optimierungen für alle Übungen (30.12.): stabile Seitenwahl, verdeckte Körperseite wird nicht mehr bewertet, von der Seite nur eine Handspur, letzte Wiederholung zählt auch oben gehalten (`endsLifted`: Kreuzheben, Kettlebell Swing, Hyperextension)
- ✅ Seitenansicht zeigt nur eine Schulter und eine Hüfte (Nutzerwunsch 30.12.), die verdeckte Körperseite wird nicht gezeichnet; ein wirklich sichtbares hinteres Bein (Ausfallschritt) bleibt (`form/skeleton.ts`)
- ✅ Körper statt Rack verfolgen (Nutzerwunsch 29.12.): „Genau“ nutzt das große Pose-Modell, ein zweites Modell prüft dasselbe Bild laufend gegen (`form/guard.ts`). Bei Widerspruch: nichts zählen, Hinweis, neue Suche mit gedrehtem Bild. Schwellen an 32 Gym-Fotos gemessen; nicht am echten iPhone getestet
- ✅ Trainingsauswahl beim Start (Nutzerwunsch 29.12.): „Training starten“ fragt, welches Training; empfohlen werden die zuletzt gemachten (max. 5, ab zwei Wochen Verlauf nur die der letzten 14 Tage), Rest unter „Alle anzeigen“, plus freies Training (`recommendPlanDays`)
- ✅ Sätze löschen (Nutzerwunsch 29.12.): „Sätze löschen“ je Übung im laufenden Training (offene sofort, abgehakte und letzter Satz mit Rückfrage), im abgeschlossenen Training unter „Bearbeiten“
- ✅ Galerie für Kamera-Aufnahmen (`/camera/gallery`, Nutzerwunsch 29.12.): nach Tagen, Filter je Übung, Vergleich, mehrere auswählen zum Teilen/Löschen, Speicherbedarf; im Kamera-Tab nur noch die sechs neuesten
- ✅ Fun-Status-Meldungen (Nutzerwunsch): 26 Sport-Meme-/Tech-Sprüche („🥤 Monster Zero White intus – Pump incoming“) oder eigener Text (Emoji + max. 60 Zeichen), Dauer Heute/3 Tage/unbegrenzt; Chip auf Home, Anzeige bei Freunden im Tagesbriefing und in der Community-Freundesliste; lokal gespeichert, bei Konto per `set_status()` synchronisiert
- ✅ Coach-Chat (Offline-Coach kennt heutigen Plan) + Wochenbericht-Screen, automatischer Bericht 1×/Tag, Live-Neuberechnung, Leerzustand für Wochen ohne Daten (öffnet nie eine Woche vor dem Start)
- ✅ Edge Functions `coach`, `meal-photo`, `body-fat`, `ai-key` auf Gemini (persönliche Schlüssel, JSON-Schema, Safety/429-Fallback, Flash→Flash-Lite, Tageslimit) – 38 Checks gegen lokales Supabase + Mock-Gemini (inkl. Sperre bei Kontingent-Ende)

### 10. Progress-Dashboard
- ✅ Zeiträume 7T/30T/90T/6M/1J/Alles, Vergleich zur Vorperiode, Gewicht, Kraft, Volumen, Muskelgruppen, Kalorien, Protein, Schritte, Serien, PRs

### 11. Technik
- ✅ Monorepo, TypeScript strict, Supabase-Migrationen, RLS, keine API-Keys im Frontend
- ✅ Offline-fähige Erfassung, LWW-Sync-Engine (getestet)
- ✅ Sync gegen echtes Supabase (lokal): Zwei-Geräte-Sync, Offline-Erfassung + späterer Sync (früher Abbruch, Timeouts, onLine-Check)
- ✅ Performance mit 2 Jahren Daten (Streaks/XP/Bericht < 35 ms, `useDeferredValue` auf Home)
- ✅ DSGVO: Export (JSON), Konto-/Datenlöschung, Privacy by default

### 12. Tests
- ✅ core: 255 Unit-Tests (Vitest, inkl. Kühlschrank-Foto, Aufwärmsätze, Tagesform, Ersatz-/Zwischenübungen, Sprachparser, Ermüdung aus Hubtempo, Technikverlauf, Mahlzeitvorschläge, Einkaufsliste, Zählstart an jeder Stelle der Bewegung, Form-Check mit synthetischen Posen und Kamerarauschen, Zählstart ohne Stillhalten, verdeckte Gelenke, Lernen aus Korrekturen, Abdeckung aller Katalogübungen, Objektverfolgung mit bewegter/rotierender Scheibe, Verlust und Wiederfinden, Gemini-Client/Circuit Breaker, 503-Überlastung/Retry/Fallback, Ausdauer/EMS, Aktivitäten-Katalog, Status)
- ✅ DB: 100 pgTAP-Assertions (Nutzer-Übersicht, RLS, LWW, Community, Privatsphäre, KI-Limits, KI-Schlüssel, Sperren, Online-Status, Gruppen-Schlüssel, Status, Einladungen, Aktivitäten); `setup.sql` (14 Migrationen)
- ✅ Edge Functions: 38 Checks (`npm run test:edge`)
- ✅ E2E lokal (38, inkl. Bildanleitung zum Installieren, Kühlschrank-Foto (simuliertes Google), Aufwärmsätze + „Besetzt“ + Ersatzübung, Sätze per Sprache (simulierte Browser-Erkennung) und Tippen, Tagesform, Ermüdungs-Coach mit RIR-Übernahme, Technikverlauf + Videovergleich, „Was esse ich noch?“, Einkaufsliste; Form-Check mit Fake-Kamera: Zählen, Ampel, +/- Korrektur, Countdown + Abbrechen, Aufnahmen + Limit pro Übung + Ersetzen-Rückfrage, Löschen in Liste und Player, Übernahme ins Training, echtes MediaPipe-Modell lädt offline aus der App, Übungsauswahl/Suche/Halten-Modus, freier Modus: Scheibe im echten Kamerabild antippen, verfolgen, zählen; Mahlzeitfoto bei Google-Überlastung (Fallback + Meldung + kein Zählerverbrauch), Aktivitäten-Katalog (Fußball/Staubsaugen/Sex), App teilen/QR/WhatsApp, Status-Meldungen, Lauf/EMS, inkl. KFA Navy und KI mit Geräte-Schlüssel gegen simuliertes Google: Coach, KFA aus Foto, Zähler, Sperre): Onboarding, Training+Progression+PR, Nutrition, Körper/Check-in/Progress/Erfolge/Settings/Export/Löschen, Coach, PWA-Offline-Start
- ✅ E2E Backend (7, Nutzer-Übersicht nur für Betreiber, Zwei-Geräte-Sync inkl. Katalog-Aktivität): Einladungslink → Onboarding → Konto → sofort befreundet, Link erneuern; Registrierung/Wiederherstellung/Zwei-Geräte-Sync, Freunde/Privatsphäre-Voreinstellung/Challenges + „zuletzt online“ + Status + Gruppen-Schlüssel (räumt Freigabe am Ende auf), Kontolöschung, Offline-Sync, Fortschrittsbilder
- ✅ GitHub Actions: CI (Typecheck + Unit-Tests), Deploy PWA (GitHub Pages, Unterordner `/Gymolingo`), Deploy Backend (Supabase, nur wenn konfiguriert)

## Fehlende API-Schlüssel / Konfiguration

| Schlüssel | Wo | Wofür |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | `apps/mobile/.env` | Konto, Sync, Community (ohne: lokaler Modus). Free-Plan reicht |
| `EXPO_PUBLIC_AI_ENABLED` | `apps/mobile/.env` | `true` schaltet KI-Funktionen ein – **kostenpflichtig**, Standard `false` |
| Eigener Gemini-Schlüssel | App → Einstellungen → KI (pro Person) | KI-Coach, Wochenbericht, Mahlzeitfoto, KFA aus Fotos (ohne: regelbasierter Coach) |
| `AI_KEY_SECRET` | Supabase Secret (vom Deploy-Workflow erzeugt) | Verschlüsselung der persönlichen Schlüssel |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, Variablen `SUPABASE_PROJECT_REF/URL/ANON_KEY` | GitHub Actions | Deploy von Backend und PWA (siehe `docs/KOSTENLOS_BETREIBEN.md`) |
| EAS `projectId` | `app.json` | nur für Server-Push-Tokens (optional) |

## Bekannte Einschränkungen / Fehler
- Form-Check: Ohne Antippen werden Stange und Kurzhanteln über die Handgelenke verfolgt; die Objektverfolgung braucht ein Objekt mit Kontrast/Struktur (glatte, einfarbige Stange vor gleichfarbigem Hintergrund → Meldung „nichts Klares zum Verfolgen“, dann Hantelende oder Scheibe antippen). Muster wie Shrugs, Wadenheben, Abduktion sind grobe Schätzungen aus dem Skelett; Rücken-Rundung ist aus 33 Körperpunkten nicht zuverlässig messbar und wird nicht bewertet. Native Builds zeigen einen Hinweis, der Form-Check läuft in der Web-App/PWA. Echtes Modell mit einem echten Personenfoto (MediaPipe-Beispielbild als Fake-Kamera) verifiziert, nicht mit Live-Video.
- Sandbox-Netzwerk blockiert `world.openfoodfacts.org` und `docs.expo.dev` → OFF nur per Unit-Test (Mock) verifiziert.
- Native Builds (iOS/Android) konnten in der Sandbox nicht erzeugt werden; getestet wird der Web-Build. Native-spezifische Module (Kamera, Notifications, SQLite-KV, FileSystem) sind typgeprüft.
- `supabase test db` kann das pg_prove-Image nicht laden → `scripts/test-db.sh` führt dieselben pgTAP-Dateien via psql aus.

## Entscheidungen
- „Unslop“ (Nutzerwunsch 21.12., Design & Texte): Tabs auf Deutsch (Heute/Training/Ernährung/Fortschritt/Community); dekorative Emojis durch Ionicons ersetzt (Home-Serien, Aufgaben, Trainingskarte, Onboarding, Erinnerungen); Emojis bleiben nur als Inhalt (Status, Avatare, Aktivitäten, Abzeichen, Stimmung); keine Gedankenstriche als Satzzeichen in UI-Texten (Zahlen- und Datumsbereiche bleiben); lange Erklärtexte gekürzt, Floskeln und Motivationssprüche entfernt; Serien-Karte ohne Verlauf; KI-Prompts mit Stilregel (keine Gedankenstriche/Emojis/Floskeln).
- Form-Check-Technik: MediaPipe Pose Landmarker 1.5.0 (gepinnt) im Browser, Runtime + Modelle (lite 5,8 MB, full 9,4 MB) werden von `scripts/pose-assets.mjs` in `public/mediapipe/v1.5.0` gelegt (Build + Deploy-Workflow, Service Worker cached sie) → offline, kein Video verlässt das Gerät. Analyse in `packages/core/src/form` (rein, getestet): Gelenkwinkel aus 3D-Weltpunkten, Lot-Bezug (Oberkörperneigung) aus dem Bild; Ansicht (seitlich/frontal) automatisch; adaptiver Zähler (Startposition lernt beim Stillhalten, Umkehr mit Hysterese, Halb-Wdh. ignoriert, Endposition wird nach dem Zählen geprüft); Ampel mit Entprellung. Bild wird vollständig angezeigt (contain über dem Zähler-Panel, unscharfer Hintergrund).
- Gemini-Überlastung (Nutzer-Bug „KI-Dienst nicht erreichbar“ beim Foto-Tracking, 30.09.): Google antwortet seit Mitte 09/2026 häufig mit 503 „high demand“ für Flash-Modelle. Jetzt: 503/5xx → 2 Wiederholungen (1 s / 2,5 s), danach nächstes Modell (Foto: Flash → Flash-Lite → `gemini-3.5-flash-lite` → `gemini-3.8-flash`; Text: Flash-Lite → Flash → dieselben Ersatzmodelle, nur bei Überlastung, bei Kontingent-Ende sofortige Sperre wie gewünscht, `quotaFallback: false`); 404/Timeout → nächstes Modell; klare Meldungen (überlastet / zu lange / offline); unbeantwortete Anfragen zählen nicht gegen das 25er-Tageslimit.
- Gemini-Schlüssel: Google gibt seit 2026 „AQ.“-Auth-Keys aus, alte „AIza“-Keys werden seit 09/2026 abgelehnt → Format-Prüfung akzeptiert beide (`looksLikeGeminiKey`), eingefügter Text wird bereinigt, Google-Fehlertext wird verständlich angezeigt; Prüfung per `models?pageSize=1`.
- **0 € Betrieb** (Nutzerwunsch): KI standardmäßig aus, alles läuft lokal; Supabase optional im Free-Plan. Siehe `docs/KOSTENLOS_BETREIBEN.md`.
- **KI = Google Gemini, kostenlos per „Bring your own key“** (Nutzerwunsch: 4 Personen, 100–120 Anfragen/Tag, 0 €). Grund: Google verlangt für Apps, die anderen EWR-Nutzern bereitgestellt werden, ein Abrechnungskonto; mit eigenem Schlüssel nutzt jede Person die Gratis-Stufe selbst. Kein Zahlungsmittel hinterlegt → keine Kosten möglich.
- Testphase (Nutzerwunsch): bis zu 3 Tester mit **demselben Gratis-Schlüssel**, eingetragen in der App (kein GitHub/Server nötig); 25 Anfragen/Person/Tag; Sperre sofort bei Google-429 (Tageskontingent bis Reset, Minutenlimit für RetryInfo-Dauer). Server-Modus: 25/Person, 75 gesamt (`ai_usage_global`), `ai_model_blocks`.
- Einrichtung vereinfacht (Nutzer kam mit Secrets/Tokens nicht zurecht): `supabase/setup.sql` (aus Migrationen generiert, CI prüft Aktualität) im SQL Editor ausführen; öffentliche URL/Key in `config/backend.env`; Pages 1 Klick.
- **Ein Gemini-Schlüssel für alle** (Nutzerwunsch): Besitzer gibt seinen Geräte-Schlüssel frei (`shared_ai_key`, `set_shared_ai_key`/`get_shared_ai_key`), **alle angemeldeten Nutzer** erhalten ihn automatisch (Limit 25/Person/Tag bleibt; Migration 08).
- Aktivitäten: `cardio_sessions.activity` = Katalog-ID (Check `^[a-z0-9_]{2,32}$`, Migration 13); unbekannte IDs (neuere App-Version) → „Aktivität“, 4 MET. Sex: Compendium 1,8/2,8 MET, Stufe „Leidenschaftlich“ 3,5 MET nach Frappier 2013 (≈ 4,2 kcal/min). Padel/E-Bike geschätzt. Schema-Marker `gymolingo_schema()` (2026093003) für den Deploy-Check; Sync-Fehler 23514 wird verständlich erklärt.
- Einladungen: `profiles.invite_code` (12 Hex-Zeichen, geheim), `my_invite_code`/`renew_invite_code`, `invite_info` (auch anonym, für die Landingpage), `accept_invite` (legt sofort eine akzeptierte Freundschaft an – Teilen des Links = Zustimmung). Code wird in `prefs.pendingInvite` gemerkt und nach Anmeldung im Hintergrund-Sync eingelöst. Nach Login `router.dismissTo('/')` statt `replace` (kein doppelter Home-Screen im Stack).
- Status-Meldungen: `profiles.status_emoji/status_text/status_until`, `set_status()` (kürzt auf 80 Zeichen), `friends_activity()` liefert aktive Status (unabhängig von `share_online_status` – der Status ist bewusst gesetzt). Migration idempotent; Update für bestehende Projekte: `supabase/updates/2026-09-30-status.sql`. Ohne Update speichert die App lokal und meldet „Datenbank-Update nötig“.
- „Zuletzt online“: `profiles.last_seen_at`, `touch_last_seen()`, `friends_activity()` (nur Freunde, abschaltbar via `share_online_status`), Anzeige im **Tagesbriefing** auf Home.
- Edge Functions prüfen den Nutzer selbst (`verify_jwt = false`, `auth.getUser`) – kompatibel mit neuen Supabase-Signaturschlüsseln; `apikey` wird aus der Anfrage übernommen.
- Logo (21.12., Nutzerwunsch „moderner, im WRSTBHVR-Schriftstil“): Wortmarke GYMLNG (Gymolingo ohne Vokale), gestapelt GYM/LNG in Barlow Condensed Black (OFL), weiß auf flachem Blau #2E6FF2. Eigene Gestaltung, nur der Stil (fette schmale Versalien ohne Vokale) ist angelehnt. Icons erzeugt `node scripts/gen-icons.mjs`.
- Umbenennung in **Gymbuddy** (22.12., Nutzerwunsch; kurz als „Gymbody“ live, war ein Missverständnis): Logo GYM/BDDY (gleicher Stil), Anzeigename in App, Manifest, Texten, Einladung, Coach-Prompt. Unverändert (sonst Datenverlust/URL-Bruch): Repo, Pages-Pfad `/Gymolingo/`, Paketname `@gymolingo/core`, IndexedDB `gymolingo-formcheck`, Store-Präfix, Bundle-IDs/Scheme. Icon-Dateien heißen jetzt `icons/gymbuddy-*.png` und der Service-Worker-Cache `gymbuddy-v3`: vorher lagen die alten Icons im Cache `gymolingo-v1` fest (cache-first), deshalb kam das neue Logo nicht aufs Handy.
- KFA: primär aus Fotos (startet automatisch nach neuem Foto, Einwilligung einmalig), Navy-Formel als Alternative ohne KI.
- Hosting der PWA auf GitHub Pages (Repo öffentlich) mit `EXPO_BASE_URL=/Gymolingo`; `scripts/pwa-base.mjs` passt index.html/Manifest an und legt 404.html als SPA-Fallback an.
- Trends/PRs/Plateaus mit reinem Epley-e1RM; RIR-bereinigter e1RM nur für die Größe von Gewichtssprüngen. Kraftveränderung = Median der Sitzungsbestwerte.
- Wochenbericht wird live aus den Daten berechnet; gespeichert nur, wenn die Woche Daten hat; KI-Text bleibt, bis er erzwungen neu erzeugt wird.
- Web persistiert sofort (IndexedDB), nativ mit 150 ms Debounce + Flush bei App-Wechsel.
- Demo-Daten (`generateDemoData`, 12 Wochen, deterministisch) für visuelle QA: `EXPO_PUBLIC_DEV_TOOLS=true` oder `npm run db:seed-demo`.

- UI-Überarbeitung (Nutzerwunsch 21.12., „unten ungleich, sieht nach AI slop aus“): Tab-Leiste mit gleichen Feldern (Icon-Slot 44×28 + eine Label-Zeile, gemeinsame Grundlinie), Kamera-Tab ohne erhöhten Leuchtknopf, Leiste deckend. Seit 22.12. ohne eigene Füllfläche: Umriss-Kamera wie die anderen Tabs, blau und gefüllt nur wenn offen (wirkte sonst dauerhaft aktiv). Keine Glows, flache Flächen, gruppierte Listen (`ui/List.tsx`) statt Kartenstapel. Radien: Karten 14, Buttons/Eingaben 10, Sheets 20, Chips Pill. Kamera-Tab neu: aktuelle Übung + „Kamera starten“, Übungsliste, Aufnahmen, Einstellungen als Liste; Legende und lange Erklärtexte entfernt.

- Smarte Funktionen (Nutzerwunsch 22.12.), Logik in `packages/core/src` (`training/warmup|readiness|alternatives|voice`, `form/fatigue|history`, `nutrition/suggest|shopping`):
  - **Ermüdung**: Tempo der Hebephase pro Wiederholung, Verlust gegen die schnellsten Wdh. des Satzes → grobe RIR-Schätzung (ab 4 Wdh.), Ansage im Sprachcoach je Stufe einmal, Stopp beim Ziel-RIR des Plans, Übernahme als RIR nur wenn das Feld leer ist. Schwellen (20/33/43/53 %) sind Richtwerte, keine Messung. Abschaltbar im Kamera-Tab.
  - **Tagesform**: Schlaf + Energie vor dem ersten Satz, gespeichert im Check-in mit `day_closed: false` (zählt nicht als Abend-Check-in). „Leichter“ ca. 5 %, „leicht“ ca. 10 % weniger.
  - **Besetzt**: erst offene Übungen von heute in Planreihenfolge (andere Muskeln zuerst), dann kleine Übungen anderer Plantage; Ersatz gleicher Muskel mit Gewicht aus dem Verlauf oder Schätzung.
  - **Sprache**: Web Speech API (`de-DE`); in iPhone-Home-Bildschirm-Apps oft gesperrt → Textfeld mit Tastatur-Diktat im selben Fenster.
  - **Technikverlauf / Einkaufsliste** liegen nur auf dem Gerät (`prefs.technique`, max. 300 Sätze; `prefs.shopping`), kein Sync, keine Migration nötig.
  - **Videovergleich**: gleiche Übung (`recordingGroup`), beide Videos starten 1 s vor der ersten Wdh. (`repsStartMs`).
- Zählfehler behoben (22.12.): Begann das Zählen mitten in der Bewegung, wurde ein Zwischenpunkt als Startposition gelernt und es blieb bei 0. Die Startposition wandert jetzt mit, bis die echte erreicht ist. Freier Modus: ohne Pause zwischen den Wdh. kam nie eine Startposition zustande (0 gezählt), jetzt dient der letzte Umkehrpunkt. Dort hat außerdem die Objektverfolgung Vorrang vor der Körpererkennung (höchstens ein Viertel der Rechenzeit), wichtig für ältere Handys.
- Speichern im Web in einer einzigen IndexedDB-Transaktion (`kv.setMany`): vorher konnte ein Schließen direkt nach dem Onboarding einen Plan ohne Übungen hinterlassen.
- Kühlschrank-Foto: Die KI benennt nur Zutaten (Schlüssel der eigenen Datenbank) und denkt sich Gerichte aus. Ein Gericht zählt nur, wenn alle Zutaten da sind; unbekannte Lebensmittel brauchen plausible Nährwerte, sonst fallen sie weg. Unklare Ernährungsform gilt als Fleisch. Fotos werden nicht gespeichert.
- Installieren auf dem iPhone: Die App auf dem Home-Bildschirm hat einen eigenen Speicher, und der Einladungscode liegt nur in Safari. Deshalb sagt `/install` bei offener Einladung „erst Konto, dann Icon“, ohne Einladung „erst Icon, dann Profil“. Bilder neu zeichnen (z. B. nach neuem Icon): `node scripts/install-guide-images.mjs` (braucht den Web-Build auf Port 8099).
- Nutzer-Übersicht: `admin_users()`/`is_app_admin()` (Fehler 42501 für alle anderen), `report_client()` meldet je Start Gerät und ob aus dem Icon geöffnet (`profiles.last_client`, `app_since`). „Zuletzt online“ ausgeschaltet gilt auch hier. Personen ohne Konto sind absichtlich nicht erfasst (kein Tracking). Bei neuer Installation: `supabase/updates/2026-12-22-admin-users.sql` mit eigener E-Mail im SQL Editor ausführen.

## Letzter erfolgreich getesteter Stand
- Stand „Körper-Prüfung der Kamera“ (29.12.): core 281/281, E2E lokal 40/40, Typecheck grün.
- Stand „Teilen, Galerie, Sätze löschen, Trainingsauswahl“ (29.12.): core 260/260, E2E lokal 40/40, Typecheck grün.
- Stand „Nutzer-Übersicht“ (22.12.): DB 100/100, E2E lokal 38/38, E2E Backend 7/7, Typecheck grün (lokaler Supabase-Stack läuft wieder, dafür `dockerd` starten).
- Stand „Bildanleitung Installieren“ (22.12.): core 255/255, E2E lokal 38/38 (visuelle übersprungen), Typecheck grün. Nicht auf einem echten iPhone/Android geprüft; Backend-E2E nicht gelaufen (lokaler Supabase-Stack aus).
- Stand „Kühlschrank-Foto“ (22.12.): core 255/255, E2E lokal 31/31 (3 visuelle übersprungen), Typecheck grün, Edge-Bundle neu erzeugt. Erkennung nur gegen simuliertes Google getestet, nicht mit echtem Foto. Edge/DB/Backend-E2E nicht gelaufen (lokaler Supabase-Stack aus).
- Stand „Smarte Funktionen“ (22.12.): core 245/245, E2E lokal 30/30 (3 visuelle übersprungen), Typecheck grün, Edge-Bundle neu erzeugt. `expo lint` läuft in der Sandbox nicht (keine ESLint-Konfiguration, Installation braucht `api.expo.dev`). Backend-E2E/DB nicht erneut gelaufen (lokaler Supabase-Stack aus, keine Schemaänderung).
- Stand „Kamera-Form-Check": core 169/169, DB 83/83, Edge 38/38, E2E lokal 22/22, E2E Backend 6/6, Typecheck grün.
- Stand „Gymbuddy + Kamera-Feedback“: core 189/189, E2E lokal 24/24 (3 visuelle übersprungen), Typecheck grün, Edge-Bundle neu erzeugt.
- Stand „Form-Check alle Übungen + freier Modus": core 185/185, E2E lokal 24/24, Typecheck grün, Edge-Bundle neu erzeugt und lädt (Edge/DB/Backend-E2E nicht erneut gelaufen: lokaler Supabase-Stack aus, Änderungen betreffen nur App und neue core-Exporte).

## Nächste konkrete Aufgabe
1. **Supabase live eingerichtet** (Deploy-Check 29.09.: alle Tabellen/Funktionen vorhanden, E-Mail-Bestätigung aus). Updates „Status“ und „Einladungen“ vom Nutzer eingespielt (30.09.). `supabase/updates/2026-12-22-admin-users.sql` (Nutzer-Übersicht) ist seit 23.12. eingespielt (Deploy-Check „Aktivitäten-Katalog“). Nächstes: Live-Test mit echten Konten (Registrierung, Sync, Freunde, zuletzt online, Gruppen-KI-Schlüssel) – Rückmeldungen des Nutzers abarbeiten.
2. Visuelle QA fortsetzen: `VISUAL=1 SHOT_DIR=… npx playwright test e2e/visual.spec.ts --project=local` (Demo-Daten, Leerzustände + langer Name, Tablet) – zuletzt geprüft: Home, Training, Progress, Bericht, Community.
3. Optional: Server-Push (Expo Push) – nur falls kostenlos gewünscht; lokale Notifications decken den Bedarf.
