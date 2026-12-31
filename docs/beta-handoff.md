# FRECKA – Produktiver Erststart und Beta-Übergabe

Stand: 8. September 2026
Block: BETA-HANDOFF-001, ergänzt durch COMPLIANCE-002
Geltungsbereich: zukünftige, vollständig neue Mandanten; vorhandene Beta-/iPhone-Daten bleiben unverändert

## Ergebnis des Erststart-Audits

Der frühere Laufzeit-Ausgangsbestand enthielt fachlich wirkende Demo-Daten: zwei Geschäftsbereiche, einen umfangreichen Katalog, vier Kunden, Belege einschließlich offener Zahlung und Korrekturen, vier Gutscheine sowie einen bereits fortgeschrittenen Belegnummernstand. Bei leerer IndexedDB waren diese Objekte in der App aktiv und hätten beim ersten produktiven Schreibvorgang zusammen mit echten Daten persistiert werden können. Das war für einen neuen produktiven Mandanten nicht zulässig.

Der aktive Erststartbestand ist deshalb neutral. Die vier für PERSISTENCE-010 zwingend benötigten historischen Gutscheinverkaufsbelege und Gutscheine bleiben als ausdrücklich benannte, inaktive Reparaturquelle erhalten. Sie werden ausschließlich nach bewusster Integritätsdiagnose, exakter Vierer-Allowlist und separater Bestätigung verwendet. Sie gehören nicht zu `receipts`, `vouchers`, Backup-, Export- oder normalen Erststartprojektionen.

Es findet keine automatische Löschung, Migration, Reparatur oder Rücksetzung vorhandener Mandanten statt. Persistierte Settings-, Katalog-, Kunden-, Beleg- und Gutscheinstores haben beim Laden weiterhin Vorrang vor den Erststartdefaults.

## Exaktes Inventar eines frischen Mandanten

| Bereich | Klassifikation | Ausgangsbestand |
| --- | --- | --- |
| Mandant | technischer Default | `local-default` |
| Benutzer | technischer Default | genau ein aktiver lokaler Benutzer `user-primary`, Anzeigename `Benutzer/in`; später bearbeitbar |
| Lizenz/Gerät | technischer Default | genau ein lokales, datenschutzfreundlich erzeugtes Lizenz-/Gerätemodell im Settings-Datensatz; keine Onlineaktivierung |
| Unternehmen | produktiv leer | keine Geschäftsbezeichnung, Unternehmerangabe, Kontakt-, Adress-, Steuer- oder Logodaten; Land `Deutschland` |
| Geschäftsbereiche | technischer Default | genau ein neutraler Bereich `general` mit Bezeichnung `Geschäftsbereich` |
| Leistungsorte | technischer Default | genau ein neutraler, dem Bereich zugeordneter Ort `location-default`; Adresse wird erst über die Unternehmensdaten befüllt |
| Kategorien | produktiv leer | 0 |
| Leistungen/Produkte | produktiv leer | 0 |
| Branchenvorlagen | Onboarding-Beispiele | vorhanden, aber nur nach ausdrücklicher Auswahl importierbar; keine automatische Preis- oder Steuerbestätigung |
| Kunden | produktiv leer | 0 |
| Belege/offene Zahlungen | produktiv leer | 0 |
| Stornos/Gutschriften | produktiv leer | 0 |
| Belegaktivitäten/Testumsatz | produktiv leer | 0 |
| Gutscheine/Verkäufe/Einlösungen/Historie | produktiv leer | 0 |
| Zahlungsarten | technische Produktauswahl | aktiv: Bar, EC, Gutschein; deaktiviert: Visa, Mastercard, PayPal, Überweisung; vor Nutzung im Assistenten prüfbar |
| Kundenzuordnung | reine UI-Auswahl | ohne Kunde, bestehenden Kunden wählen oder neuen Kunden anlegen; keine Kundendatensätze |
| Steuer | entscheidungsoffen | Status `Noch nicht sicher`; 19 % als technische Vorauswahl, 7 % verfügbar, aber keine fachliche Steuerentscheidung |
| Sprache/Währung | technische V1.0-Vorgabe | Deutsch und EUR |
| Belegtexte | Produktdefault | leerer Fußtext; neutraler Dankestext `Vielen Dank für Ihren Besuch.`; im Assistenten änderbar |
| Belegnummer | produktiver Start | aktuelles Kalenderjahr, nächster Stand `000001` |
| Storno/Gutschrift | produktiver Start | je Dokumentart erste automatisch abgeleitete Nummer `000101`; kein Eingriff in vorhandene Nummernfolgen |
| Gutscheinreferenz/-code | produktiver Start | wird erst beim Verkauf stabil und zufällig erzeugt; kein Seed verbraucht eine Referenz |
| TSE | technischer Default | vorbereitet, deaktiviert, nicht eingerichtet und nicht verbunden; für das definierte V1.0-Betriebsmodell nach individueller steuerberaterlicher Einordnung nicht aktiv, ohne allgemeine TSE-Befreiung |
| Logos/Logoassets | produktiv leer | keine Zuordnung, 0 Assets; Textfallback aktiv |
| Sicherungserinnerung | technischer Default | lokale Schonfrist wird beim ersten Settings-Snapshot initialisiert; keine Sicherung wird automatisch erzeugt |
| Testbeleg im Assistenten | Onboarding-Beispiel | reine Vorschau; nicht persistiert, keine produktive Nummer, kein Umsatz |
| Historische PERSISTENCE-010-Quelle | eng begrenzte Reparaturdaten | vier Beleg-/Gutscheinpaare, inaktiv und vom produktiven Erststart getrennt |

## Nummernkreise

Normale Belege und Gutscheinverkaufsbelege teilen den geschützten Nummernkreis `<Jahr>-<sechs Stellen>` und starten bei einem neuen Mandanten mit `000001`. Erst ein erfolgreich atomar gespeicherter Abschluss erhöht den Stand. Stornos verwenden `ST-<Jahr>-<sechs Stellen>`, Gutschriften `GS-<Jahr>-<sechs Stellen>`; beide starten je Art bei `000101` und werden aus dem vorhandenen Belegbestand kollisionsfrei fortgeführt.

Die Assistentenvorschau verbraucht keine Nummer. Persistierte Mandanten behalten ihren geladenen `nextNumber`-Stand. Resets des Entwicklerbereichs senken den Nummernstand nicht. Historische Reparaturdaten verändern weder Settings noch Nummernfolge.

## Einrichtungsassistent und ergänzende Einstellungen

Der Assistent führt durch Unternehmen, Leistungsort, Steuerstatus, nur lesbaren Nummernstand, Zahlungsarten, Geschäftsbereich mit Katalogzugang, Belegtexte, optionalen TSE-Hinweis, Zusammenfassung und eine nicht persistierte Testbelegvorschau. Die Einrichtung kann unterbrochen und später fortgesetzt werden.

Folgende Punkte bleiben bewusst außerhalb des Assistenten und sind vor dem produktiven Start über **Einstellungen** zu erledigen:

- Anzeigename unter **Benutzer**;
- Unternehmenslogo unter **Unternehmen** und optionale Bereichslogos unter **Geschäftsbereiche**;
- erste verschlüsselte Sicherung unter **Sicherung & Wiederherstellung**.

Der Assistent darf bei `Noch nicht sicher` und beim nicht eingerichteten TSE-Status fortfahren. COMPLIANCE-002 dokumentiert für das konkret definierte V1.0-Betriebsmodell die mitgeteilte individuelle steuerberaterliche Einordnung ohne aktive TSE. Das ist keine allgemeine TSE-Befreiung. Der Steuerstatus und die übrigen offenen Compliance-Punkte müssen vor dem ersten echten Geschäftsvorfall geklärt sein; bei einer vom dokumentierten Betriebsmodell abweichenden Nutzung ist auch die TSE-Einordnung erneut zu prüfen.

## Branding-Bewertung

BRANDING-001/002 bleibt unverändert: Unternehmen und Geschäftsbereiche akzeptieren lokal ausschließlich PNG oder JPEG bis 1 MB. Die Priorität lautet Bereichslogo, Unternehmenslogo, Textfallback. Das versionierte Asset-Register hält jede tatsächlich referenzierte Bildversion einmal; neue Beleg- und Gutscheinsnapshots speichern die wirksame Asset-ID. Interne Ansicht, Dokumentvorschau, Beleg-/Gutschein-/Korrektur-PDF und Steuerberater-PDF verwenden den zentralen Resolver. Backup und Restore transportieren das Register vollständig. Historische Dokumente behalten ihre frühere Asset-Referenz; Public Viewer, QR-Payload und Steuerberater-CSV enthalten keine Bildrohdaten.

## Übergabe-Checkliste für Angèle

1. **Unternehmensdaten:** Unternehmer/in, optionale Geschäftsbezeichnung, vollständige Anschrift und gewünschte Kontaktdaten eintragen; Anzeigevorschau prüfen.
2. **Geschäftsbereiche:** neutrale Bezeichnung ersetzen, benötigte Bereiche anlegen, Standardbereich und jeweilige Leistungsorte eindeutig zuordnen.
3. **Leistungen/Produkte:** nur tatsächlich angebotene Positionen mit Kategorie, Preis und Status anlegen; Vorlagen nur bewusst verwenden und jede importierte Angabe prüfen.
4. **Steuern:** Steuerstatus, Standard-MwSt. und jeden Positionssteuersatz vor dem ersten echten Beleg fachlich mit der Steuerberatung klären und bestätigen.
5. **Zahlungsarten:** nur tatsächlich akzeptierte Arten aktivieren; Bar, EC und Gutschein sind beim Erststart lediglich die sichtbare Produktauswahl.
6. **Benutzer:** unter Einstellungen den Anzeigenamen der tatsächlich arbeitenden Person setzen; V1.0 bleibt bei genau einem lokalen Benutzer.
7. **Logos:** optional Unternehmenslogo und abweichende Geschäftsbereichslogos als PNG/JPEG bis 1 MB hochladen; Fallback und Dokumentvorschau prüfen.
8. **Nummernkreis:** vor dem ersten echten Abschluss prüfen, dass Jahr und nächste Nummer `000001` zum Betrieb passen; danach nicht zurücksetzen.
9. **Betriebsmodell/TSE:** prüfen, dass der tatsächliche Einsatz dem unter `docs/compliance-v1.md` definierten und individuell eingeordneten V1.0-Betriebsmodell entspricht; bei Abweichung erneut steuerlich prüfen.
10. **Erste Sicherung:** nach vollständiger Einrichtung eine verschlüsselte Sicherung erzeugen, Sicherungskennwort getrennt sicher verwahren und die Datei außerhalb des Geräts ablegen.
11. **Testbeleg:** zuerst die Assistentenvorschau prüfen; einen echten Beleg nur dann erzeugen, wenn Nummern-, Steuer-, Beleg- und gegebenenfalls Gutscheinfragen geklärt sind. Ein echter Testbeleg ist steuerlich nicht automatisch folgenlos.
12. **PDF/QR:** Text, Unternehmerdarstellung, Logo/Fallback, Positionen, Beträge und QR eines geeigneten Belegs sowie eines Gutscheins auf dem Zielgerät prüfen.
13. **Steuerberaterexport:** lokalen Steuerberater-ZIP für einen begrenzten Prüfzeitraum erzeugen, Geschäftsbereichs-/Steuersummen und Beleg-PDFs kontrollieren; keine Kundenstammdaten erwarten.
14. **Offline-Test:** Home-Screen-PWA einmal online vollständig laden, schließen, im Flugmodus kalt starten, lokale Daten öffnen und erst in einem ausdrücklich freigegebenen Test einen Offline-Beleg erzeugen.
15. **Produktiver Start:** erst nach bestandener Checkliste, gesicherter Konfiguration, bestätigtem V1.0-Betriebsmodell und geklärten offenen Compliance-Punkten den ersten echten Geschäftsvorfall abschließen; anschließend Beleg und Sicherungsstatus kontrollieren.

## Freigabegrenze

Die Codebasis ist nach bestandener Regression für einen neuen, bewusst eingerichteten Beta-Mandanten vorbereitet. Der reale Übergang bleibt ein manuelles Gate: neuer iPhone-/Home-Screen-Erststart, vollständige Checkliste, verschlüsselte Erstsicherung und Zielgerätetest. Die individuelle TSE-Einordnung des definierten Betriebsmodells ist keine allgemeine Steuerfreigabe und keine Produktivfreigabe. Kleinunternehmer-/Steuerbefreiungslogik, Rechnungsangaben, Gutscheine, Teilkorrekturen sowie GoBD-/Restore-/Aufbewahrungsgrenzen bleiben nach `docs/compliance-v1.md` eigenständige V1-Gates.

## V1.0-Restplanung nach Beta 0.11.15

Historische Basis: 29. November 2026; nach den implementierten COMPLIANCE-003 bis -006-Teilblöcken konsolidiert. Das vorstehende Erststartinventar und der Gerätenachweis bleiben historische Nachweise ihrer jeweiligen Softwarestände, keine Vollständigkeitsgarantie für spätere Änderungen.

Verbindlicher anfänglicher V1-Umfang: iPhone/iPad. Android und direkter Mailversand folgen später; Teilen/Speichern bleibt erhalten. Die bestehenden Android-Funktionen und Tests werden nicht entfernt. Diese Scope-Entscheidung ersetzt keine Geräte- oder Produktivabnahme.

Die bestätigten realen Tests und ihre Grenzen stehen ausschließlich im [Gerätenachweis 0.11.15](releases/0.11.15.md#nachgelagerter-release--und-gerätenachweis--29-november-2026). iPhone-Update/Bestand/Offline sowie iPad-Einrichtung, Beleg/PDF/QR, Neustart und Offline-Nutzung nach Sicherungseinspielung sind im dort beschriebenen Umfang erfolgreich. Die Datenbestände bleiben gerätelokal; Restore ist keine Synchronisierung und keine Lizenzübertragung.

### Erreichter Implementierungsstand und verbleibende Gates

Der konsolidierte Fachstand ist für [0.11.16 / BETA-PREVIEW-007](releases/0.11.16.md) vorgesehen. Dieser neue Nachweis enthält die Prüfungen der Versionsvorbereitung und die anschließende manuelle iPhone-/iPad-Testmatrix; die nachstehenden historischen lokalen Prüfergebnisse und 0.11.15-Gerätenachweise werden dadurch nicht umgedeutet.

| Priorität | Bestehender Block / Gate | Nächster begrenzter Schritt | Abschlussnachweis |
| --- | --- | --- | --- |
| 1 | COMPLIANCE-003: Steuerstatus und Rechnungsfelder | B2C-Rechnungsangaben, Kleinunternehmerhinweis und Steuerkonsistenz sind implementiert; keine Freigabe beliebiger Steuerbefreiungsgründe oder B2B-/B2G-Verfahren. | Aktuelle Regression und reale Prüfung von Rechnung, Korrektur, PDF, Public Viewer und Export; betriebliche Steuereinrichtung fachlich bestätigen. |
| 2 | COMPLIANCE-004B–F: Gutscheine | Konfiguration, Einzweck-/Mehrzweckverkauf, Einlösung mit Zuzahlung sowie Dokument-/Exporttrennung sind implementiert. Historische ungeklärte Vorgänge bleiben separat ungeklärt; keine automatische Umklassifizierung. | Reale Verkaufs-/Einlösungs-/Exportfälle prüfen; konkrete betriebliche Einordnung und Altbestandsbehandlung bleiben fachliche Abnahmen. |
| 3 | COMPLIANCE-005: Korrekturen | Normale Voll-/Teilkorrekturen und Verkaufsstorno unbenutzter steuerlich eingeordneter Gutscheine mit bestätigter voller Rückzahlung sind implementiert. Fehlbuchung ohne Geldfluss, Teilrückzahlung und Einlösungsstorno bleiben gesperrt. | Ursprungsreferenzen, Restforderungen, Steuer-/Dokumentsummen und Sperren real prüfen; keine Zusage weiterer Gutschein-Korrekturen. |
| 4 | COMPLIANCE-006: Aufbewahrung und Restore | Restore-Verlustschutz, Sicherheitsbackup, generische Writer-/Reset-Sperren und ergänzende Notizhistorie sind implementiert. [Betriebs- und Verfahrensvorlage](betriebsverfahren-v1.md) liegt als Entwurf vor. Kein allgemeines revisionssicheres Archiv. | Betriebliche Ablage, Fristen, Reproduktion und Verfahren ergänzen und fachlich abnehmen; aktuelle Restore-/Negativfälle und reale Probe nachweisen. |
| 5 | LICENSE-006 und weitere Lizenzblöcke | Zuerst den bestehenden Preflight und reale gerätelokale CryptoKey-Persistenz prüfen; erst danach den vorhandenen Lizenzvertrag umsetzen. | Nachweis der Schlüsselbeständigkeit und später der profilbezogenen Aktivierung/Geräteübertragung; lokale Beta-Ausnahme bleibt keine reguläre Lizenz. |
| Später | Direkter Mailversand und Android | Bewusst außerhalb des anfänglichen V1-Umfangs. Mailrelay bleibt ein separater Infrastrukturblock; vorhandenes Teilen/Speichern bleibt. | Eigene Freigabe vor Einführung; keine Zustellungszusage durch einen geöffneten Share-Dialog. |
| Begleitend | Datenverlustschutz und UX | Persistenz von Belegentwürfen gegen das bestehende V1.0-Ziel prüfen; Installation, Unterbrechen/Fortsetzen, Manifest/Icons und Offline-Bereitschaft abschließend abnehmen. | Kein ungeklärter Entwurfsverlust; erfüllte oder ausdrücklich entschiedene V1.0-Grenzen. |
| Vor Produktivfreigabe | Geräte, Sicherheit und Dokumentation | Gerätefälle, Datenschutz, Barrierefreiheit, Performance und Nutzer-/Wiederherstellungsanleitung vollständig abnehmen. | Separate ausdrückliche Produktivfreigabe, nicht aus Beta-GO ableiten. |

Für die nächste kontrollierte iPhone-/iPad-Beta sind nach diesen Textkorrekturen der unabhängige Diff-Audit und die vollständige aktuelle Regression erforderlich. Danach folgt eine gesondert freizugebende Versionsvorbereitung mit neuem Release-Nachweis. Erst nach Commit/Push und sauberem Release-HEAD darf der etablierte Tag-/Artefakt-/Uploadprozess starten. Keine dieser Stufen ist eine Produktivfreigabe. Lizenzierung, Entwurfspersistenz und die betrieblichen Aufbewahrungsangaben werden dadurch nicht als erledigt markiert; offene Punkte verhindern nicht automatisch ein kontrolliertes Beta-Testrelease mit ausgewiesenem Testumfang.

Lokaler Prüfnachweis dieses Text-/Konsolidierungsstands: 504 Browser-/IndexedDB-Fälle bestanden, 0 fehlgeschlagen, isolierte Testdatenbank vollständig gelöscht. Die Regression enthält TSE-Status/Hilfe bei 320/390 px ohne horizontalen Überlauf oder Fachdatenänderung sowie Checkout-Textprüfungen bei Einzweck-/Mehrzweck-Einlösung. `scripts/verify-release.sh` einschließlich PDF-/QR-, Backup-Ausgabe-, Update-/Offline-, Deployment- und Release-Automations-Smoke-Tests sowie `git diff --check` bestanden. Die Infrastruktur-Smokes verwenden lokale Testumgebungen, keinen echten Transfer. Kein realer iPhone-/iPad-, Tastatur- oder Screenreader-Nachweis dieses Folgestands; unabhängiger Diff-Audit weiterhin erforderlich.

### Auffälligkeiten aus der iPad-Sichtprüfung

- Die damalige Bezeichnung des regulären Zahlungsabschlusses als Simulation wird im lokalen Folgestand durch „Zahlungsart wählen“ ersetzt. Die Kennzeichnung tatsächlich simulierter QR-Scans bleibt erhalten; Zahlungslogik und Speicherung bleiben unverändert.
- Pauschale TSE-Optionalitäts-/Nutzbarkeitszusagen in Assistent, Statusseite und Hilfe werden im lokalen Folgestand durch einsatzbezogene Hinweise zur Klärung mit Steuerberatung oder Finanzamt ersetzt. Keine allgemeine Befreiung, neue TSE-Pflicht oder Anbieterkommunikation.
- Die Testbelegvorschau und der anschließende reguläre Abschluss sind deutlich getrennte Vorgänge. Ein regulärer Testabschluss verbraucht eine Nummer und ist nicht nachträglich als unverbindliche Vorschau zu behandeln.

Die Textkorrekturen sind noch nicht veröffentlicht und ändern den historischen Gerätenachweis nicht. Dieser Konsolidierungsblock implementiert keine neue Fachfunktion und ersetzt keine rechtliche Abnahme des konkreten Betriebs.

### Android bleibt eingeplant

Android wurde zunächst ohne Termin zurückgestellt und ist durch die nachfolgend ausdrücklich freigegebene Plattformentscheidung nicht Teil der anfänglichen V1-Freigabe. Es bleibt später eingeplant und gilt nicht als abgenommen. Die Android-Gates gelten vor einer späteren Android-Freigabe, nicht als Pflichtabnahme für die kontrollierte iPhone-/iPad-Beta.

Bei Wiederaufnahme: reales Gerät mit Android-/Browserversion dokumentieren; Installation, Ersteinrichtung, Update, Offline-Kaltstart, Beleg nach Neustart, Backup/Restore, CSV/ZIP, PDF, QR einschließlich Grenzdichte und native Share-/Speichern-/Abbruchfälle prüfen. Für LICENSE-006 CryptoKey-Persistenz gesondert nachweisen. Screenshots oder iPad-Erfolge ersetzen diese Tests nicht.
