# FRECKA-Exportkern Version 1

## COMPLIANCE-005 – Gutschein-Verkaufsstorno mit bestätigter Rückzahlung

Neue gekennzeichnete Verkaufsstornos werden ausdrücklich aus `voucherSaleCancellationSnapshot` projiziert und nicht als historisch ungeklärte Gutschein-Korrektur eingeordnet. Einzweck-Verkaufsstornos enthalten die negativen ursprünglichen Netto-/Steuer-/Bruttowerte. Mehrzweck-Ausgaberückzahlungen bleiben mit negativem Geldbetrag separat in der nicht steuerbaren Ausgabe-Kategorie; weder die Beleg- noch Positionszeile behauptet dafür einen steuerbaren Leistungsumsatz. Zahlungsstatus ist „Rückzahlung bestätigt“, Zahlungsweg der bestätigte tatsächliche Rückzahlungsweg. Bestehende CSV-Spalten und Paketstruktur bleiben erhalten.

Zeitraumfilter, Belegzeile und Historienzeile verwenden das bestätigte tatsächliche Rückzahlungsdatum, ohne eine Rückzahlungsuhrzeit zu erfinden. Der ST-Beleg selbst wird am Bestätigungstag ausgestellt und nennt die tatsächliche Rückzahlung gesondert. `Export-Info.txt` erklärt diese Datumsabgrenzung. Geschäftsbereich und steuerliche Herkunft stammen aus dem ursprünglichen Verkauf, nicht aus heutigen Einstellungen oder dem gerade aktiven Arbeitskontext. Die bestehenden historischen „Steuerliche Einordnung ungeklärt“-Kategorien bleiben unverändert.

## COMPLIANCE-005 – normale Korrekturbelege

Neue positionsbezogene Korrekturen werden aus ihrem gespeicherten Snapshot als **Rechnungskorrektur** oder **Teilkorrektur** ausgegeben; historische Gutschriften behalten ihre bisherige Bezeichnung. Die bestehenden CSV-Spalten und Dateien bleiben erhalten. Negative Netto-/Steuer-/Bruttowerte entsprechen exakt den korrigierten Ursprungspositionsanteilen. Der Zahlungsstatus lautet für neue Korrekturen **Rückzahlung nicht erfasst** oder **Forderung gemindert**, nicht pauschal „Bezahlt“. Beleg-PDF und Public Viewer verwenden dieselbe Abgrenzung. Der Export bestätigt keine tatsächliche Rückzahlung und führt sie nicht aus. Die Gutschein-Kategorien aus COMPLIANCE-004F bleiben unverändert.

## COMPLIANCE-004F – Dokument- und Exporttrennung

Der lokale Folgestand ersetzt die bisherige vermischte Summierung von Gutscheinverkäufen und Einlösungen. Quelle bleiben ausschließlich der zentrale validierte Snapshot und die gespeicherten `voucherSaleTaxSnapshot`-/`voucherRedemptionTaxSnapshot`-Werte; es wird keine Steuer neu berechnet und keine Persistenz geändert.

- `Übersicht.csv` ergänzt nach den bisherigen Spalten `Summenart`. Bereichs-/Steuersatz-/Gesamtzeilen sind pro Summenart getrennt: **Steuerlich erfasste Beträge**, **Nicht steuerbare Mehrzweckausgaben**, **Bereits versteuerte Einzweckanteile**, **Steuerliche Einordnung ungeklärt**. Es gibt keine Gesamtsumme über diese unterschiedlichen Ereignisse. Beim Einzweckgutschein zählen Verkauf und gegebenenfalls spätere Zuzahlung zu den steuerlich erfassten Beträgen, nicht nochmals der eingelöste Anteil. Mehrzweckausgaben zählen nicht zum Leistungsumsatz; erst die Einlösung enthält die tatsächliche Leistung. Leere Netto-/Steuerfelder und `Nicht anwendbar` bei den beiden nicht erneut besteuerten Summenarten bedeuten ausdrücklich keinen Nullsatz.
- Auf ausdrückliche Produktfreigabe bleiben historische Gutscheinverkäufe/-einlösungen und deren eindeutig referenzierte Korrekturen ohne ausgeführten Steuersnapshot mit ihren gespeicherten Beträgen separat **Steuerliche Einordnung ungeklärt**. Sie werden weder umklassifiziert noch aus Detaildateien/PDFs entfernt, fließen aber nicht in die eindeutig zugeordneten steuerlichen Summen ein. Gespeicherte Widersprüche zwischen alten Beleg-/Positionssummen werden nicht repariert oder als geprüft bestätigt.
- `Belege.csv` behält alle bisherigen Spalten und gespeicherten Beträge, ergänzt jedoch `Steuerereignis`, `Gutscheinart`, `Steuerlich erfasstes Brutto`, `Bereits versteuerter Gutscheinanteil`, `Nicht steuerbare Gutscheinausgabe`, `Gutscheinzahlung`, `Zuzahlung` und `Gutscheinverkaufsbeleg`. Bei historischen ungeklärten Vorgängen bleiben die neuen steuerlichen Zuordnungsbeträge leer. `Brutto` bleibt der volle gespeicherte Belegwert; bei neuer Einzweckeinlösung betreffen Netto/Steuer nur die Zuzahlung.
- `Belegpositionen.csv` ergänzt `Steuerereignis`, `Steuerlich erfasstes Brutto` und `Bereits versteuerter Gutscheinanteil`. Die Aufteilung einer neuen Einzweckeinlösung ergibt sich ausschließlich aus den bereits gespeicherten Positionsbeträgen, ohne neue Rundungs-/Steuerberechnung. Bei neuer Mehrzweckausgabe bleibt der künstliche Positionssatz leer statt 0 %. `Gutscheine.csv` ergänzt `Gutscheinart`; die Historie ergänzt Ereignis-Geschäftsbereich und `Steuerereignis`.
- Der Zeitraum bleibt ereignisbezogen. Die Historie eines in einem anderen Monat oder Bereich ausgestellten Gutscheins verwendet bei vorhandener Belegreferenz den Geschäftsbereich des jeweiligen Ereignisbelegs; ohne Belegkontext bleibt der historische Gutscheinbereich die unveränderte Rückfallquelle. Stammdaten in `Gutscheine.csv` bleiben nach Ausstellungszeit/-bereich gefiltert. Für Dokumente benötigte Gutschein-Gegenobjekte werden aus demselben Unternehmenssnapshot bereitgehalten, auch wenn ihre Ausstellung außerhalb des Filters liegt; dadurch entstehen keine zusätzlichen CSV-Zeilen oder PDFs.
- Neue Verkaufs-/Einlösungsdokumente verwenden unterschiedliche Belegarten und sichtbare Betragsbezeichnungen. Einzweckverkauf zeigt Netto/Umsatzsteuer; Mehrzweckausgabe ist kein 0-%-Umsatz. Neue Einzweckeinlösung bezeichnet das Netto ausdrücklich als `Netto der Zuzahlung` und den Gesamtwert als `Leistungswert gesamt`. Dieselbe Engine erzeugt lokale und Steuerberater-PDFs. Öffentliche Links behalten ihr Whitelistformat und die bisherigen Steuerhinweise im Fußtext; zusätzliche interne Präsentationsfelder werden nicht transportiert. Historische Dokumentinhalte bleiben unverändert.
- Beide Exporttypen und der ZIP-Adapter verwenden dieselbe Projektion. Dateinamen, Kunden-Ausschluss im Steuerberaterpaket, CSV-Escaping/Injection-Schutz, UTF-8 und lokale Erzeugung bleiben erhalten. Die Erweiterung ist additiv für Spalten und bestehende API-Aufrufe, **nicht** für Verbraucher mit fester Spaltenanzahl oder der bisherigen vermischten Summensemantik. `Export-Info.txt` erklärt diese Grenze; keine bestätigte DATEV-Schnittstelle und keine pauschale steuerliche Betriebsfreigabe.

Besondere Gutschein-Korrekturen, historische steuerliche Klärung und reale Geräteabnahmen bleiben offene Folgegates.

COMPLIANCE-003 ergänzte lokal vorbereitet am 29. November 2026 die drei nachgestellten Spalten `Rechnungsform`, `Leistung von`, `Leistung bis` in `Belege.csv`. Quelle bleibt der gespeicherte `invoiceSnapshot`; historische Belege ohne diese Angaben bleiben dort leer. Datumsformat: `TT.MM.JJJJ`. Die weiteren nachgestellten Spalten und die neue Summen-/Historiensemantik aus COMPLIANCE-004F sind oben beschrieben. Beide Erweiterungen gelten für beide Exporttypen und garantieren keine feste Spaltenanzahl. Beleg-PDFs verwenden denselben historischen Rechnungs-/Leistungskontext. Siehe [B2C-Rechnungsangaben](compliance-v1.md#compliance-003--b2c-rechnungsangaben).

**Stand:** MULTI-COMPANY-004 auf Basis MULTI-COMPANY-002/003, TSE-002, SETTINGS-002, SETTINGS-001, USER-001 und EXPORT-003
**Datenbankschema:** Version 9; zentrale Snapshotquelle mit sieben Fachstores und profilbezogenen Nummernkontexten
**Exportformat:** `FRECKA_EXPORT`, Version 1

## Zweck und Abgrenzung

PODOLOGY-001 erweitert ausschließlich die zentrale Snapshotquelle: `prescriptions`, Behandlungstext und interne Rezeptnotizen werden weder in „Datenexport (CSV)“/Kundenexport noch in Steuerberater-CSV/ZIP/PDF projiziert. Nur das verschlüsselte Vollbackup enthält den Rezeptbestand. Kein medizinischer Export und keine Änderung der bisherigen Exportdatei-API.

PODOLOGY-003 hält dieselbe Datenschutzgrenze ein: `treatmentRecords`, interne Behandlungsdokumentation, Kundenpflegehinweise und deren Vorlagen werden weder in „Datenexport (CSV)“ noch in Steuerberater-CSV/ZIP/PDF projiziert. PODOLOGY-004 ändert daran nichts: Die lokale Kundenansicht darf Rezeptdatum und Pflegehinweis anzeigen, der Steuerberater-Paketadapter ruft dieselbe Dokumentenengine jedoch ausdrücklich im Modus `tax-advisor` auf. Dadurch bleiben Rezeptdatum, Pflegehinweis und alle internen medizinischen Inhalte aus CSV, TXT, ZIP-Metadaten und Beleg-PDFs ausgeschlossen. Die zentrale Exportprojektion bleibt unverändert; nur das verschlüsselte Vollbackup enthält den Behandlungsbestand.

Der Exportkern erzeugt fachlich nachvollziehbare Dateien für Steuerberatung und die eigene Weiterverarbeitung. Er ist keine bestätigte DATEV-Importschnittstelle und ersetzt weder das verschlüsselte FRECKA-Backup noch eine steuerliche Prüfung.

`Datenexport (CSV)` bezeichnet den bestehenden Export des aktuell ausgewählten Unternehmens, begrenzt durch den gewählten Zeitraum und Geschäftsbereich, optional mit zugeordneten Kundendaten. Er ist kein Backup, kein installationsweiter Gesamtexport und kein vollständiges Wiederherstellungsformat. Die interne Kennung `own-data` und alle Dateiinhalte bleiben unverändert; `Export-Info.txt` verwendet aus Kompatibilitätsgründen weiterhin die bisherige Bezeichnung „Eigene Daten“.

Der Steuerberaterexport wird als ein einziges lokales ZIP-Gesamtpaket mit CSV-Dateien und Beleg-PDFs erzeugt. Mailversand, Synology-Ablage, neue Gutscheinsteuerlogik, TSE und Fiskalisierung sind nicht Bestandteil dieses Blocks. Der Export schreibt keine Geschäftsdaten und führt keine neue Persistenz ein.

## Verbindliche Architektur

`js/app.js` fordert genau einmal über `currentTenantSnapshot()` den vorhandenen zentralen Tenant-Snapshot an. Diese Funktion verwendet ausschließlich `exportTenantSnapshot()` aus `js/persistence.js`; damit gelten dieselbe Store-Sammlung, Mandantengrenze und Validierung wie beim Backup.

`js/export.js` ist eine reine Projektion:

1. Es erhält den bereits geprüften Tenant-Snapshot.
2. Es wendet Zeitraum und Geschäftsbereich auf Belege, Gutscheine und Historieneinträge an.
3. Es erzeugt eine gemeinsame, unveränderliche Exportprojektion.
4. CSV, Übersicht, Beleg-PDFs und ZIP-Adapter verwenden ausschließlich diese Projektion.

Das Modul liest weder IndexedDB noch Laufzeitlisten der Oberfläche. Es kennt keine Dialoge, Routen oder gerenderten Elemente. Eine zweite Datensammlung und parallele Fachlogik entstehen dadurch nicht.

Ab Schema 9 löst die Projektion Unternehmensidentität, Steuer-/Betriebseinstellungen, TSE-Vorbereitung und portable Lizenzreferenz über das aktive Profil in `settings.companies[]` auf. Geschäftsbereiche bleiben per direkter `companyId` eindeutig zugeordnet. MULTI-COMPANY-004 begrenzt die bestehende Projektion sicher auf `activeCompanyId`: Belege, Gutscheine, Historien, Bereiche und Betriebseinstellungen eines anderen Profils werden nicht beigemischt. Globale Kunden werden im Exporttyp „Datenexport (CSV)“ nur entsprechend dem bestehenden Vertrag projiziert. Es gibt weiterhin keinen profilübergreifenden Steuerberaterexport und keine neue Profilfilter-UI. Historische Dokumente verwenden nur ihre unveränderten Snapshots und ihre bereits gespeicherte sichtbare Belegnummer; der Export leitet keine Nummer aus aktuellen Kürzeln oder Zählern neu ab.

Vor jeder Projektion wird die zentrale Persistenz-Invariante für Gutschein und Verkaufsbeleg erneut auf dem tatsächlich übergebenen Snapshot ausgeführt. Der Export akzeptiert einen Gutscheinverkauf nur, wenn stabile Receipt-ID, Belegnummer, Belegart `voucher-sale` und `voucherReference` in beiden Richtungen exakt zusammenpassen. Fehlende oder widersprüchliche Gegenobjekte stoppen den gesamten Export mit einer verständlichen Meldung. Der Export ergänzt, errät oder rekonstruiert keinen Verkaufsbeleg.

Die öffentlichen Kernfunktionen sind:

- `createExportProjection(snapshot, options)` für die formatneutrale Projektion;
- `createExportFiles(snapshotOrProjection, options)` für den bisherigen Einzeldateisatz;
- `createSummaryFile(snapshotOrProjection, options)` für `Übersicht.csv`;
- `FRECKA_EXPORT_PACKAGE.createTaxAdvisorPackage(snapshotOrProjection, options)` für den reinen ZIP-Ausgabeadapter;
- `resolvePeriod(period, referenceDate)` für reproduzierbare Monatsgrenzen.

Der Paketadapter in `js/export-package.js` filtert nicht erneut. Er erhält von derselben Projektion die bereits ausgewählten Belegdatensätze und reicht sie nacheinander an die zentrale Dokumentenengine weiter. Mail und eine spätere kundeneigene Ablage müssen dasselbe fertige Paket verwenden; sie dürfen keine eigenen Sammelroutinen über IndexedDB oder UI-Zustände einführen.

## Filtersemantik

Unterstützte Zeiträume:

- aktueller Monat;
- letzter Monat;
- eigener, beidseitig eingeschlossener Zeitraum.

Für Belege zählt das gespeicherte lokale Belegdatum, für Gutscheine das Ausstellungsdatum und für die Gutscheinhistorie der Zeitpunkt des einzelnen Ereignisses. Deshalb erscheint eine Einlösung im gewählten Zeitraum auch dann in `Gutschein-Historie.csv`, wenn der Gutschein früher verkauft wurde. `Gutscheine.csv` enthält dagegen die im Zeitraum ausgestellten Gutscheine.

Der Geschäftsbereich wird über die stabile ID gefiltert. Standard für Steuerberatung sind alle Geschäftsbereiche gemeinsam. Wird ein einzelner Bereich gewählt, gilt dieselbe Auswahl ausnahmslos für CSV-Zeilen, Übersicht und Beleg-PDFs. Ausgegeben wird vorrangig die unveränderliche Geschäftsbereichsbezeichnung des jeweiligen Snapshots. Änderungen an heutigen Einstellungen schreiben alte Exporteinträge dadurch nicht um.

## Exporttypen und Datenschutz

`Steuerberatung` erzeugt keine Kundenstammdatendatei. Insbesondere enthält das ZIP niemals `Kunden.csv`. Namen und Anschriften, die bereits unveränderlicher Bestandteil eines Belegs, Gutscheins oder Beleg-PDFs sind, bleiben als fachlicher Dokumentinhalt erhalten.

`Datenexport (CSV)` bietet `Kunden.csv` als ausdrückliche, standardmäßig nicht aktivierte Option an. Enthalten sind ausschließlich Kunden, die in den gefilterten Belegen, Gutscheinen oder relevanten Gutscheinhistorien referenziert werden. Nicht zugeordnete Kunden werden nicht vorsorglich mit exportiert.

USER-001 ergänzt ausschließlich den strukturierten Projektionskontext `activeUser` für den Exporttyp `Datenexport (CSV)`; `Export-Info.txt` nennt dort den Anzeigenamen des aktiven Benutzers. Im Steuerberaterexport ist `activeUser` ausdrücklich `null`. Es entsteht keine Benutzer-CSV und der bestehende Steuerberater-Dateisatz bleibt unverändert.

LICENSE-005 projiziert entsprechend ausschließlich die portable `settings.companies[].license`-Referenz Version 2 des aktiven Profils für `Datenexport (CSV)`: lokale Tenant- und Lizenzreferenz, optionale Server-Tenant- und Verknüpfungsreferenz sowie Produkt/Hauptversion. `Export-Info.txt` nennt Lizenz-ID, Produkt und den nicht verknüpften beziehungsweise verknüpften Referenzstand. `licenseRuntime`, Geräte-ID, CryptoKeys, Thumbprint, Token, Zeitanker, Bindungsversion und gecachte Entitlements werden von keiner Exportprojektion gelesen. Im Steuerberaterexport ist `license` weiterhin ausdrücklich `null`; CSV-Dateien, ZIP-Struktur und Beleg-PDFs enthalten keine Lizenz- oder Gerätedaten.

SETTINGS-001 ergänzt nur für `Datenexport (CSV)` die zentralen Unternehmensangaben in der Projektion und in `Export-Info.txt`: Ansprechpartner, getrennte Anschrift, Land, Kontaktwege, Website, optionale Steuerkennungen und eigener Änderungszeitpunkt. BRANDING-002 ergänzt dort je aktiver Zuordnung und Registereintrag ausschließlich Asset-ID, Dateiname, MIME-Type, Bytegröße, Format- und Zeitmetadaten. Data-URLs und andere Bildrohdaten werden nicht projiziert. Der Steuerberaterexport erhält weder diese Stammdatenprojektion noch Bildrohdaten oder einen veränderten Datei-/ZIP-Vertrag.

SETTINGS-002 ergänzt ebenfalls nur für `Datenexport (CSV)` den strukturierten Kontext `operatingSettings`: feste Währung und Sprache, Steuerstatus, aktive und Standard-Steuersätze, Standard-Geschäftsbereich, Zahlungsarten samt Reihenfolge und Aktivstatus, die vorhandene Ein-Profil-Kompatibilitätsprojektion des geschützten Belegnummernstands sowie die Belegtexte. Die vollständigen profil-/typ-/jahresbezogenen Zähler bleiben Bestandteil des verschlüsselten Vollbackups und werden nicht als zusätzliche Exportdatei offengelegt. `Export-Info.txt` weist die vorhandenen Werte lesbar aus. Im Steuerberaterexport ist `operatingSettings` ausdrücklich `null`; CSV-Dateien, Übersicht, PDF-Inhalte und ZIP-Struktur bleiben unverändert.

BACKUP-004 ergänzt darin ausschließlich die gewählte Intervallkennung als Einstellungsmetadatum und weist sie in `Export-Info.txt` verständlich aus. Operative Reminder-Zeitpunkte und Snooze werden nicht projiziert. Der Steuerberaterexport bleibt unverändert und enthält weder Intervall noch Reminder-Metadaten.

TSE-002 ergänzt nur für `Datenexport (CSV)` den strukturierten Kontext `tseSettings` und vier lesbare Zeilen in `Export-Info.txt`: Anbieter, optionale Nutzung, nicht eingerichtete Anbindung und nicht verbundener Status. Im Steuerberaterexport ist `tseSettings` ausdrücklich `null`; CSV-Dateien, Übersicht, PDF-Inhalte und ZIP-Struktur enthalten weder TSE-Platzhalter noch fingierte Fiskaldaten.

Alle Dateien entstehen im Arbeitsspeicher des Endgeräts. Die Anwendung überträgt weder Snapshot noch Exportdateien an FRECKA oder einen anderen Server. Ein Download ist eine bewusste Nutzeraktion; ab diesem Zeitpunkt ist der Nutzer für den gewählten Speicherort verantwortlich.

## Steuerberaterpaket

Ein vollständiger Monatszeitraum eines künftig ausdrücklich mit `FR` konfigurierten Profils erzeugt beispielsweise:

```text
FRECKA-Steuerberatung-2030-01.zip
└── FRECKA-Steuerberatung-2030-01/
    ├── Übersicht.csv
    ├── Belege.csv
    ├── Belegpositionen.csv
    ├── Gutscheine.csv
    ├── Gutschein-Historie.csv
    ├── Export-Info.txt
    └── Belege/
        ├── FR-2030-000132.pdf
        ├── FR-GS-2030-000101.pdf
        └── FR-ST-2030-000101.pdf
```

Eigene oder bereichsübergreifende Zeiträume verwenden `YYYY-MM-DD_bis_YYYY-MM-DD`; ein einzelner Geschäftsbereich wird zusätzlich als sicherer Dateinamensbestandteil ausgewiesen. Jedes Beleg-PDF wird aus der unveränderten gespeicherten Belegnummer benannt. Deshalb bleiben auch historische Dateinamen wie `2030-000132.pdf`, `GS-2030-000101.pdf` oder `ST-2030-000101.pdf` gültig. Doppelte resultierende Dateinamen führen zu einem klaren Fehler, nicht zu einem Überschreiben.

Normale Belege, offene Belege, Stornos, Gutschriften und Gutscheinverkaufsbelege werden durch `FRECKA_DOCUMENTS` als echte PDFs erzeugt. Sie verwenden denselben gespeicherten Snapshot und dieselbe PDF-Engine wie die Belegansicht, aber den festen Ausgabemodus `tax-advisor`. BRANDING-002 reicht dem Dokumentmodell zusätzlich ausschließlich den zentralen Resolver und das Register aus demselben Tenant-Snapshot; dadurch enthält jedes PDF genau die historisch referenzierte Logo-Version. Die Rohbilder werden nicht als eigene ZIP-Dateien oder CSV-/TXT-Inhalte exportiert. PDF-Dateien werden weder in IndexedDB noch dauerhaft im Exportmodul gespeichert.

## Dateien der Version 1

### `Übersicht.csv`

Spalten: Zeilenart, Geschäftsbereich, Steuersatz, Anzahl Belege, Netto, Steuer, Brutto und Summenart.

Je Summenart und Geschäftsbereich erscheinen zuerst die gespeicherten Steuersatzgruppen beziehungsweise `Nicht anwendbar`, danach eine Bereichssumme. Abschließend folgt die Gesamtsumme dieser Summenart über alle gefilterten Bereiche. `Anzahl Belege` zählt innerhalb einer Zeile eindeutige Belege; ein Beleg kann in mehreren Steuersatzzeilen und bei Einzweckeinlösung in mehreren Summenarten vorkommen, innerhalb einer Bereichs-/Gesamtsumme derselben Summenart aber nur einmal. Summenarten und ihre Beleganzahlen sind nicht zu einer Gesamtsumme zu addieren.

Grundlage sind ausschließlich gespeicherte Beleg-/Positionswerte und ausgeführte Gutschein-Steuersnapshots. Bei Einzweckeinlösung wird für die steuerlich erfasste Summe nur das gespeicherte neu zu versteuernde Brutto verwendet, während der bereits versteuerte Anteil separat steht. Mehrzweckausgaben werden separat ohne Steuersatz/Netto/Steuer summiert. Historische ungeklärte Gutscheinvorgänge behalten ihre gespeicherten Werte außerhalb der eindeutig zugeordneten steuerlichen Summen. Steuersatzzeilen verwenden vorhandene Steuergruppen, ersatzweise gespeicherte Positionswerte; fehlende Gruppen werden nicht neu berechnet. Es erfolgt keine nachträgliche steuerliche Einordnung historischer Gutscheine.

### `Belege.csv`

Spalten: Belegnummer, Belegart, Datum, Uhrzeit, Geschäftsbereich, Leistungsort, Leistungsort-Anschrift, verwendete Steuernummer, Kunde, Netto, Steuer, Brutto, Zahlungsstatus, Zahlungsart, Storno und Gutschrift.

DOCUMENT-002 ergänzt die drei Leistungsort-/Steuernummernspalten ausschließlich aus dem unveränderlichen Belegsnapshot. Historische Belege ohne Leistungsortdaten bleiben leer und werden nicht aus heutigen Einstellungen angereichert. Normale Belege, Gutscheinverkaufsbelege, offene Zahlungen, Stornobelege und Gutschriften bleiben über eigene skalare Kennzeichnungen unterscheidbar.

### `Belegpositionen.csv`

Spalten: Belegnummer, Position, Bezeichnung, Typ, Menge, Einzelpreis, Rabatt, Steuersatz, Netto, Steuer und Brutto.

Jede Position besitzt genau eine Zeile. Es werden keine Positionslisten in eine Zelle geschrieben.

### `Gutscheine.csv`

Spalten: Code, Status, Ausstellungsdatum, Ursprungswert, Restwert, Verkaufsbeleg, Geschäftsbereich und Kunde.

### `Gutschein-Historie.csv`

Spalten: Code, Ereignis, Datum, Uhrzeit, Betrag, Restwert danach und Belegnummer.

Jedes Ereignis besitzt eine eigene chronologisch sortierte Zeile. Unterstützte Ereignisse sind Verkauf, teilweise Einlösung, vollständige Einlösung, Storno und Gutschrift.

### `Kunden.csv`

Nur bei `Datenexport (CSV)` und ausdrücklicher Auswahl. Spalten: Kunden-ID, Status, Vorname, Nachname, Firma, Telefon, Mobil, E-Mail, Straße, PLZ, Ort, Erstellt und Aktualisiert.

### `Export-Info.txt`

Dokumentiert FRECKA-Version, Exportdatum, Exporttyp, Zeitraum, Anzahl Belege, Anzahl Gutscheine, Geschäftsbereichsfilter, Datums-/Zeitformat und CSV-Regeln. Die Datei enthält ausdrücklich:

> Dies ist ein FRECKA-Export.  
> Keine bestätigte DATEV-Importschnittstelle.

## CSV-Vertrag

- Zeichencodierung: UTF-8 mit BOM;
- Trennzeichen: Semikolon;
- Zeilenende: CRLF;
- Datumsformat: `TT.MM.JJJJ`;
- Uhrzeitformat: `HH:mm`;
- Geldbeträge: zwei Nachkommastellen mit deutschem Dezimalkomma;
- Steuersätze: zwei Nachkommastellen mit deutschem Dezimalkomma;
- jede Zelle wird in doppelte Anführungszeichen gesetzt;
- enthaltene Anführungszeichen werden verdoppelt;
- Zeilenumbrüche und Semikolons innerhalb einer Zelle bleiben korrekt eingeschlossen;
- Freitextwerte, deren erstes relevantes Zeichen `=`, `+`, `-` oder `@` ist, erhalten vor dem CSV-Escaping ein führendes Apostroph als Schutz gegen CSV-/Formel-Injection. Von FRECKA selbst formatierte negative Dezimalzahlen bleiben als Zahlen auswertbar; nichtnumerische Minuswerte werden weiterhin geschützt.

Die fachlichen Geldwerte stammen vorrangig aus den ganzzahligen Centfeldern der Persistenz. Dezimalfelder dienen nur als Kompatibilitätsfallback.

## ZIP-Entscheidung und Vendor-Grenze

Browser stellen keinen vollständigen nativen ZIP-Writer bereit. Nach ausdrücklicher Freigabe verwendet FRECKA deshalb ausschließlich den lokal vendorten Browser-Build von JSZip `3.10.1`. Er wird vor `js/export-package.js` geladen und ist weder CDN-, npm-Runtime- noch serverabhängig. Version, Lizenz und SHA-256-Prüfsummen stehen in `vendor/README.md`; der vollständige Upstream-Lizenztext wird mit dem Laufzeitartefakt ausgeliefert.

`createExportFiles()` bleibt unverändert als rückwärtskompatible Einzeldatei-API erhalten. Der Exporttyp `Datenexport (CSV)` nutzt ihn weiterhin direkt. Nur `Steuerberatung` ergänzt `Übersicht.csv` und die Beleg-PDFs und verpackt alles in genau ein ZIP.

## Fehlerverhalten

- Fehlender oder unvollständiger Snapshot: Export wird abgelehnt.
- Fehlender, verwaister oder widersprüchlich referenzierter Gutscheinverkaufsbeleg: Export wird vor CSV-, PDF- und ZIP-Erzeugung vollständig abgelehnt.
- Ungültiger oder umgekehrter Zeitraum: Export wird abgelehnt.
- Unbekannter Geschäftsbereich: Export wird abgelehnt.
- Fehlende oder falsche lokale JSZip-Version: Paketexport wird abgelehnt.
- Fehlgeschlagenes Beleg-PDF oder doppelter PDF-Dateiname: Das gesamte Paket wird abgelehnt; es gibt kein Teilpaket.
- Es gibt keine stillen Fehler und keine teilweise veränderten Geschäftsdaten, weil der Export ausschließlich liest.
- Auch leere Ergebnisse erzeugen die dokumentierten Dateien mit Kopfzeilen und `Export-Info.txt`.

## Prüfungen

`tests/persistence-smoke.html` prüft Exportprojektion und Paketadapter unter anderem durch folgende Fälle:

- aktuelle, letzte und eigene Zeiträume;
- Geschäftsbereichsfilter;
- offene Zahlung, Storno und Gutschrift;
- Gutscheinverkauf und periodengerechte Historie;
- getrennte Dateien und chronologische Einzelzeilen;
- UTF-8-BOM, Semikolon, Umlaute, Anführungszeichen und Centwerte;
- CSV-Injection-Schutz;
- datensparsame Kundendatei;
- Export-Info und DATEV-Abgrenzung;
- unveränderten Eingangssnapshot und unverändertes Datenbankschema;
- Bereichs-, Steuersatz- und Gesamtsummen in `Übersicht.csv`;
- ein lesbares ZIP mit CRC-Prüfung und exakt dokumentierter Struktur;
- echte PDF-Signaturen für normale Belege, Stornos, Gutschriften und Gutscheinverkaufsbelege;
- identische Zeitraum-/Geschäftsbereichsauswahl für CSV und PDFs;
- Ausschluss von `Kunden.csv` aus dem Steuerberaterpaket;
- harter Export-Stopp bei fehlendem Gutscheinverkaufsbeleg ohne Snapshot-Mutation oder Export-Rekonstruktion;
- atomarer Gutscheinverkauf über Reload, validierten Tenant-Snapshot, Exportpaket und echtes PDF.

Die Produktoberfläche wurde zusätzlich bei 320 px und 390 px ohne horizontalen Überlauf sowie ohne Konsolenfehler geprüft.
