# FRECKA – 0.11.16 / BETA-PREVIEW-007

**Vorbereitete iPhone-/iPad-Beta:** 0.11.16 bündelt die seit 0.11.15 implementierten COMPLIANCE-003 bis -006-Teilblöcke einschließlich Zahlungs-/TSE-Textkorrekturen und Verfahrensvorlage. Asset-Key `betapreview007-1`, App-Shell-Cache `frecka-app-shell-0.11.16-betapreview007-1`, Schema 9. Technische Freigabe, Geräteabnahme und Produktion bleiben getrennt. [Release-Freigabenachweis](docs/releases/0.11.16.md).

**Historisches Release 0.11.14:** bündelt MULTI-COMPANY-004D/005 für stabile Belegmutationen und die gemeinsame Belegübersicht. Sein historischer [Release-Freigabenachweis](docs/releases/0.11.14.md) bleibt unverändert.

**Vorgängerbasis 0.11.15:** Der historische [Gerätenachweis](docs/releases/0.11.15.md) bleibt erhalten. Der nachfolgende Fachstand ist für 0.11.16 vorgesehen, aber noch nicht getaggt oder ausgeliefert. Aktuelle Gates: [konsolidierte Restplanung](docs/beta-handoff.md#v10-restplanung-nach-beta-01115), [Betriebs- und Verfahrensvorlage](docs/betriebsverfahren-v1.md). Anfänglicher V1-Umfang: iPhone/iPad; Android und direkter Mailversand später. Teilen/Speichern bleibt. Historische Testberichte sind keine Abnahme dieses Folgestands und keine Produktivfreigabe.

Browserbasierte FRECKA-PWA 0.11.16 mit lokaler IndexedDB-Persistenz, verschlüsselter Gesamtsicherung, snapshotbasiertem Steuerberater-ZIP sowie zentraler Dokument-, QR-, Public-Viewer-, Share-, PWA-Update- und Beta-Release-Infrastruktur. MULTI-COMPANY-002/003/004 führen mit IndexedDB-Schema 9 eine kanonische Unternehmensprofilgrenze, profilbezogene Belegnummernkontexte und eine kontrollierte Unternehmensverwaltung ein. Mehrere Profile sind lokal konfigurierbar; bis zum getrennten Lizenz-Multi-Binding-Block bleibt regulär ausschließlich Profil 1 produktiv nutzbar. MULTI-COMPANY-004B ergänzt in den explizit erlaubten Builds `BETA-PREVIEW-002`, `BETA-PREVIEW-003`, `BETA-PREVIEW-004`, `BETA-PREVIEW-005`, `BETA-PREVIEW-006` und `BETA-PREVIEW-007` eine deutlich gekennzeichnete, lokale und nicht portable Testfreigabe für ausgewählte Zusatzprofile. MULTI-COMPANY-004C verwendet auf der Startseite denselben kanonischen Unternehmenswechsel und denselben Draft-Schutz wie die Einstellungen. Beide Blöcke verändern weder den Status `activation_required` noch Lizenzreferenz oder `licenseRuntime`.

ANDROID-001 sichert die mobile Skalierung und Touch-Ziele auch für Android-nahe Darstellungsprofile ab. IOS-NAV-001 verankert die Bottom-Navigation außerhalb der scrollenden App-Shell direkt am Viewport. ANDROID-002 behandelt den tatsächlichen File-Share nicht mehr als durch `canShare()` garantiert, klassifiziert Fehler neutral und bietet PDF- sowie ZIP-Speichern ausschließlich als bewusste Folgeaktion an. Der erfolgreiche iPhone-Datei-Share bleibt ohne Plattformweiche erhalten.

0.11.15 / BETA-PREVIEW-006 ist die getaggte Vorgängerbasis für 0.11.16. Vor dem realen In-place-Update den tatsächlich installierten Ausgangsstand prüfen und eine vollständige verschlüsselte Sicherung außerhalb der App aufbewahren. Schema 9 bleibt unverändert. Die ausdrücklich freigegebene Ergänzung von `BETA-PREVIEW-007` erhält die kontrollierte Zusatzprofil-Testmöglichkeit; sie ist keine neue Lizenz oder Produktivfreigabe. Lizenz-Multi-Binding, Gerätewechsel, Synchronisation und eine TSE-Implementierung sind nicht Bestandteil dieser Vorbereitung.

Ein vollständig neuer Mandant startet ohne Kunden, Katalogpositionen, Belege, offene Zahlungen, Korrekturen, Gutscheine, Umsätze oder Logoassets. Neutrale technische Defaults, optionale Vorlagen und die ausschließlich für PERSISTENCE-010 erlaubte historische Vierer-Reparaturquelle sind strikt getrennt. Die verbindliche Erststartinventur und die 15-Punkte-Übergabecheckliste stehen in [`docs/beta-handoff.md`](docs/beta-handoff.md).

## Betriebsmodell V1.0

Historischer Entwicklungsstand der Onboarding-Beta 0.11.15 nach Release 0.11.14: MULTI-COMPANY-007 benennt den bestehenden unternehmensbezogenen CSV-Export verständlicher. ONBOARDING-003/004A/004B/005A sowie F2/F3 sichern den Einrichtungsablauf, Navigation, Leistungsorte, Geschäftsbereichsanlage, unabhängige Profildefaults und Nummernvorschau ab. Die danach hinzugekommenen COMPLIANCE-Teilblöcke sind im neuen [Freigabenachweis 0.11.16](docs/releases/0.11.16.md) abgegrenzt; keine Übertragung historischer Geräteabnahmen.

FRECKA V1.0 ist im definierten Einsatz ein lokales Beleg- und Dokumentationstool für Geschäftsvorfälle, Einnahmen und Zahlungsarten. Es ersetzt weder Kassenbuch, vollständige Kassenführung, Kassenbericht, Kassensturz noch Buchhaltung. Nach der mitgeteilten individuellen steuerberaterlichen Einordnung ist für genau dieses Betriebsmodell keine TSE vorgesehen; daraus folgt keine allgemeine TSE-Befreiung für FRECKA oder andere Betriebe. Abweichende Nutzung oder erweiterter Funktionsumfang muss erneut steuerlich eingeordnet werden. Die verbindliche Reichweite, Grenze zur offenen Ladenkasse und weiterhin offenen V1-Compliance-Punkte stehen in [`docs/compliance-v1.md`](docs/compliance-v1.md).

UX-011 / UPDATE-002 / BACKUP-003/004 ergänzt darauf eine reale Seite **Einstellungen → Update**, bereinigt veraltete „Geplant“-Kennzeichnungen und erinnert nach einem wählbaren Intervall ohne bestätigte Sicherungsdatei nicht blockierend an ein neues lokales Backup. Zur Auswahl stehen 48 Stunden, 5 Tage und wöchentlich; wöchentlich ist der abwärtskompatible Standard. Die manuelle Suche verwendet den vorhandenen Updatecontroller; Restore übernimmt die Intervallwahl, gilt aber niemals als neue Sicherung und bewahrt lokale Frist- und Snooze-Zeitpunkte.

ONBOARDING-001 ergänzt unter **Einstellungen → Hilfe & Lernen** eine jederzeit aufrufbare Installationshilfe für iPhone/iPad und Android. Sie priorisiert die passende Anleitung ausschließlich anhand lokaler Browsermerkmale, zeigt im Standalone-Modus den bereits installierten Zustand und bleibt vollständig offline verfügbar. Beide Plattformen können immer manuell gewählt werden. Der kompakte Ablauf und die abweichenden Android-Bezeichnungen sind in [`docs/installation.md`](docs/installation.md) dokumentiert.

## Vorbereitet für 0.11.16

- B2C-Rechnungsangaben und Steuerkonsistenz, getrennte Einzweck-/Mehrzweckgutschein-Verkaufs-/Einlösungs-/Exportpfade.
- Normale Rechnungskorrekturen sowie bestätigtes Verkaufsstorno unbenutzter steuerlich eingeordneter Gutscheine; nicht unterstützte Fälle bleiben gesperrt.
- Restore-Verlustschutz mit Sicherheitsbackup, Writer-/Reset-Sperren, ergänzende Notizhistorie und betriebliche Verfahrensvorlage ohne pauschale Aufbewahrungsfreigabe.
- Zahlungs-/TSE-Texte bereinigt; exakte Beta-Allowlist mit ausdrücklicher Freigabe um `BETA-PREVIEW-007` ergänzt. Keine Wildcards oder reguläre Lizenzfreigabe.
- Versionsvorbereitung ohne neue Fachfunktion, Schema-/Formatmigration oder Änderung des bewussten Updateablaufs. Reale Geräteabnahme steht aus.

## Historisch: Neu in 0.11.15

- MULTI-COMPANY-007: bestehender unternehmensbezogener Export heißt verständlich „Datenexport (CSV)“; Exportumfang unverändert.
- ONBOARDING-003/004A/004B: Belegkürzel-Kompatibilität, Schrittzustand, Speichern und Navigation sowie Zugang zur Leistungsortverwaltung abgesichert.
- ONBOARDING-005A: Geschäftsbereich und Katalog werden gemeinsam atomar gespeichert; neue Unternehmensprofile starten mit neutralen Defaults.
- F2/F3: fehlgeschlagener Einrichtungsstart erhält den bestätigten Zustand; Nummernvorschau verwendet dieselbe rein lesende Berechnung wie die Vergabe und reserviert keine Nummer.
- Kontrollierte Beta-Allowlist ausschließlich um `BETA-PREVIEW-006` ergänzt; andere Schreibweisen und unbekannte Builds bleiben gesperrt.
- Neue Versions-, Asset- und Cachekennung; Schema 9 und nutzergesteuerter Updateablauf unverändert. Noch kein Tag, Artefakt, Upload oder Geräte-GO.

## Neu in 0.11.13

- MULTI-COMPANY-004C: schneller Home-Kontextwechsel für Unternehmen und Geschäftsbereich ohne parallele Zustandsquelle
- Single-Company bleibt einfach; bei mehreren Unternehmen zeigt der kompakte Header beide Kontexte und eine gemeinsame Auswahl mit getrennten Abschnitten
- Unternehmenswechsel verwendet den kanonischen persistierenden `activeCompanyId`-Pfad; Geschäftsbereichswechsel verwendet den bestehenden Laufzeitzustand
- der vorhandene Draft-Schutz blockiert auch den Home-Wechsel vollständig und lässt Kontext sowie Entwurf unverändert
- explizite Build-Allowlist ausschließlich für `BETA-PREVIEW-002`, `BETA-PREVIEW-003` und `BETA-PREVIEW-004`; unbekannte oder abgewandelte Werte bleiben gesperrt
- einheitliche Release-, Asset- und App-Shell-Kennung `0.11.13 / BETA-PREVIEW-004 / betapreview004-1`; Update von 0.11.12 bleibt bewusst nutzergesteuert und lädt genau einmal neu

## Neu in 0.11.12

- MULTI-COMPANY-004B: gezielt ausgewählte Zusatzprofile können lokal für reale Produktivpfadtests freigegeben und wieder gesperrt werden; `activation_required` bleibt der echte Lizenzstatus
- explizite Build-Allowlist ausschließlich für `BETA-PREVIEW-002` und `BETA-PREVIEW-003`; unbekannte Beta-, Release-, leere und ähnlich manipulierte Buildwerte bleiben gesperrt
- keine Kopie oder Änderung von Lizenzreferenz, Serveridentität, Token, CryptoKey oder `licenseRuntime`
- dieselben profilgebundenen Write Guards, Nummernkreise, Snapshots und Cross-Company-Regeln gelten unverändert für Belege, Korrekturen, Gutscheine und Podologie
- lokale Testfreigabe bleibt aus Backup, Restore, Export, PDF, Public QR und Public Viewer ausgeschlossen
- einheitliche Release-, Asset- und App-Shell-Kennung `0.11.12 / BETA-PREVIEW-003 / betapreview003-1`; Update von 0.11.11 bleibt bewusst nutzergesteuert und lädt genau einmal neu

## Neu in 0.11.10

- ANDROID-004: vorbereitete Sicherungen werden erst durch eine ausdrückliche Nutzeraktion über den zentralen Share-/Download-Pfad ausgegeben; Abbruch, Ausgabefehler, Doppelaktionen und veralteter asynchroner Zustand sind abgesichert
- reale Android-Akzeptanz von ANDROID-004 weiterhin offen; automatisierte Tests ersetzen keinen Test auf einem echten Android-Gerät
- COMPLIANCE-002: definiertes lokales Betriebsmodell und TSE-Abgrenzung dokumentiert, ohne eine pauschale allgemeine TSE-Befreiung zu behaupten
- DOCUMENT-002: history-sicherer Leistungsort auf neuen Belegen und PDFs, optionale abweichende Leistungsort-Steuernummer und zentrale Unternehmens-Steuernummer als Fallback
- Bestandsbelege bleiben unverändert; Public-QR bleibt restriktiv, der Steuerberaterexport erhält ausschließlich gesnapshotte Leistungsort-/Steuernummerinformationen
- einheitliche Release-, Asset- und App-Shell-Kennung `0.11.10 / BETA-PREVIEW-001 / betapreview001-1`; reale iPhone-Sichtprüfung und Android-Abnahme bleiben nachgelagerte Gates

## Neu in 0.11.11

- IndexedDB-Schema 9 mit `settings.companies[]` als einziger persistierter Wahrheit für Unternehmensidentität, Steuer-, Beleg-, Zahlungs-, TSE-, portable Lizenz- und Einrichtungsdaten
- deterministische Migration eines vollständigen Schema-8-Bestands in exakt Profil 1; Kunden, IDs, Nummern, Zeitpunkte, Beträge und historische Snapshots bleiben unverändert
- direkte, hart validierte `companyId` an Geschäftsbereichen, Leistungsorten, Belegen, Gutscheinen, Rezepten und Behandlungsdatensätzen
- Kunden, V1-Benutzer, Logo-Asset-Register, Backup-Erinnerung, Behandlungsvorlagen, eingebettete Positionen und Gutscheinhistorien bleiben installationsweit gemeinsam
- versionierter Nummernkontext innerhalb jedes Profils; getrennte Normal-, Storno- und Gutschriftsequenzen je fachlichem Abschlussjahr
- neue Testprofile verwenden eindeutige explizite Kürzel und starten je Nummernart bei `000001`; Profil 1 setzt seinen bisherigen Nummernstand ohne erfundenes Kürzel im bisherigen Format fort
- Gutscheinverkaufsbelege teilen den normalen Profilkreis; Zähler und Beleg werden atomar gespeichert, parallele Abschlüsse sowie Doppelklicks bleiben kollisionsfrei
- neue Korrekturbeziehungen verwenden primär stabile Receipt-IDs; sichtbare Nummern bleiben unveränderte Anzeige-, Dokument- und Exportwerte
- Unternehmensprofile werden unter **Einstellungen → Unternehmen** angezeigt, bearbeitet, neu angelegt und zentral über `activeCompanyId` gewechselt
- neue Profile verlangen ein explizites eindeutiges Kürzel aus 2 bis 8 Großbuchstaben/Ziffern, erhalten opake IDs und getrennte Nummernkreise ab `000001`; Profil 1 behält unverändert seinen Legacy-Nummernmodus
- ein offener Beleg-, Gutschein- oder Podologieentwurf blockiert den Profilwechsel; Geschäftsbereiche und Leistungsorte werden ausschließlich im aktiven Profil bearbeitet
- Kunden bleiben gemeinsam, während Gutscheine, Rezepte, Behandlungen und produktive Mutationen profilgebunden bleiben
- zusätzliche Profile sind zur Konfiguration auswählbar, aber bis zum gesonderten Lizenz-Multi-Binding-Block technisch `activation_required` und nicht produktiv schreibfähig
- Im Release 0.11.11 sind Beleglisten und Exporte auf das aktive Profil begrenzt; der spätere Entwicklungsblock MULTI-COMPANY-005 erweitert nur die Belegliste, nicht die steuerliche Auswertung
- zentrale Auflösung statt verstreuter `companies[0]`-Annahmen; nach Schema 9 gibt es keinen stillen Profil-1-Fallback für fehlende Referenzen
- einheitliche Release-, Asset- und App-Shell-Kennung `0.11.11 / BETA-PREVIEW-002 / betapreview002-1`; reale In-place-Migration und Geräteabnahme bleiben nachgelagerte Gates

## Neu in 0.11.9

- kompakter interner Behandlungsverlauf; alle Einträge initial geschlossen, mehrere unabhängig aufklappbar
- Datum/Uhrzeit, Geschäftsbereich, Belegnummer, Rezeptstatus und Abschlussstatus sofort sichtbar
- medizinische Freitexte und „Beleg öffnen“ ausschließlich im aufgeklappten Detailbereich
- native Buttons mit ARIA-Zuordnung, sichtbarem Fokus und mindestens 44 Pixeln Touchhöhe
- flüchtiger Disclosure-Zustand ohne Datenmigration; reine visuelle Diskretion, keine Zugriffskontrolle
- Regressionen mit 0, 1, 10 und 20 Einträgen bei 320, 360, 390, 411, 768 und 1280 Pixeln
- einheitliche Release-, Asset- und App-Shell-Kennung `0.11.9 / PODOLOGY-006 / podology006-1`; [Release-Freigabenachweis](docs/releases/0.11.9.md), reale Geräteabnahme ausstehend

## Neu in 0.11.8

- native, eindeutige Vorlagenauswahl beim Belegabschluss mit „Keine Vorlage“ als bewusstem Zustand
- Schutz vor unbeabsichtigtem Überschreiben bereits eingegebener Behandlungs- und Pflegehinweise
- kurze, kontextbezogene Hilfetexte für interne Dokumentation, Kundenpflegehinweis und Vorlagen
- kompaktere Vorlagenkarten und mobile Layoutprüfungen für 320, 360, 390, 411 und 768 Pixel sowie große Ansichten
- unverändertes IndexedDB-Schema 8, unveränderte Datenschutz- und Dokumentgrenzen und keine neue Abhängigkeit
- einheitliche Release-, Asset- und App-Shell-Kennung `0.11.8 / PODOLOGY-005 / podology005-1`

## Neu in 0.11.7

- optionale Capability für Rezept- und Behandlungsdokumentation je Geschäftsbereich sowie mehrere Rezepte pro Kunde
- aus unveränderlichen Ursprungsbelegen abgeleiteter Rezeptverbrauch mit expliziter Überziehungsbestätigung, Vollstornofreigabe und historischen Zuordnungssnapshots
- mandantenbezogene Stores `prescriptions` und `treatmentRecords` in IndexedDB-Schema 8; interne Behandlungshistorie, Pflegehinweise und zentrale Vorlagen
- genau eine zentrale Dokumentenprojektion mit den Ausgabemodi `customer`, `tax-advisor` und `restricted`; ohne ausdrücklichen Kundenmodus gilt die restriktive Ausgabe
- lokaler normaler Kundenbeleg mit deutschem Rezeptdatum aus dem unveränderlichen Belegsnapshot und Kundenpflegehinweis aus dem exakt referenzierten historischen Behandlungsdatensatz
- keine Ausgabe auf Storno, Gutschrift oder Gutscheinverkaufsbeleg; keine interne Dokumentation, Rezept-ID, Behandlung, Einheiten, Verbrauchs- oder Statusdaten im Kundendokument
- unveränderte `FPD/v1`-Whitelist: Public Viewer, QR-Payload, Steuerberater-PDF/ZIP, CSV/TXT, Diagnose und Logs bleiben frei von Rezeptdatum und Pflegehinweis
- verlustfreier 80-mm-PDF-Umbruch auch für exakt 300 Zeichen, lange Einzelwörter, URLs, Umlaute und Unicode
- unveränderte Backup-Verschlüsselung, Export-, Public-, Lizenzruntime- und Service-Worker-Architektur; keine neue Abhängigkeit
- einheitliche Release-, Asset- und App-Shell-Kennung `0.11.7 / PODOLOGY-004 / podology004-1`

## Neu in 0.11.6

- ANDROID-001: robuste mobile Mindestgrößen, Touch-Target-Untergrenzen und Android-nahe 411×807-Regressionsprofile
- IOS-NAV-001: Bottom-Navigation als direktes `body`-Kind außerhalb der scrollenden `.app-shell`, mit unverändertem Fixed-/Safe-Area-Vertrag
- ANDROID-002: differenzierte File-Share-Fehlerklassifikation ohne Samsung-UA-Weiche und ohne unbewiesene Berechtigungsbehauptung
- explizite PDF- und Steuerberater-ZIP-Speichern-Fallbacks nach tatsächlichem Share-Fehler
- kein automatischer zweiter Share-Dialog oder Download nach fehlgeschlagenem Share beziehungsweise Benutzerabbruch
- 17 gezielte Share-Smoke-Fälle für PDF, ZIP, Capability, Erfolg, Abbruch und technische Fehler
- einheitliche Release-, Asset- und App-Shell-Kennung `0.11.6 / ANDROID-002 / android002-1`
- ANDROID-003 ist nicht enthalten

## Neu in 0.11.5

- DOCUMENT-001 korrigiert den Abstand zwischen echtem PNG-/JPEG-Logo und folgendem Brandingtext zentral in Ansicht und PDF
- portable, nicht autoritative `settings.license`-Referenz Version 2 und getrennter lokaler `licenseRuntime`-Store
- IndexedDB-Schema 6 mit ausschließlich einem zusätzlichen gerätelokalen Runtime-Store; die fünf Geschäftsstores bleiben unverändert
- nicht exportierbarer P-256-Privatkey, exportierbarer Public Key, gespeicherter RFC-7638-Thumbprint und persistenter Reloadpfad
- strikte Compact-JWS-/ES256-Prüfgrenze ohne eingebauten Serverprüfschlüssel und ohne Aktivierungsbehauptung
- gekürzter öffentlicher Schlüsselvergleichswert und lokaler Signatur-Selbsttest für die reale Geräteprüfung, ohne private Schlüssel, Geräte-ID oder Token anzuzeigen
- Runtime bleibt aus Tenant-Snapshot, Backup, Restore, Diagnose sowie Steuerberater- und Eigene-Daten-Export ausgeschlossen
- noch kein Lizenzserver, Trialstart, Kauf, Active-Status, Netzwerkpfad oder Produktsperre
- reale CryptoKey-Persistenztests auf iPhone/Home-Screen-PWA und Android bleiben zwingendes Gate vor LICENSE-006

## Neu in 0.11.4

- semantische statt eigenschaftsreihenfolgeabhängige Validierung des BACKUP-004-Reminders
- ausschließlich deterministische, additive und vollständig nachvalidierte Normalisierung historischer Settings; mehrdeutige Zustände bleiben `fail closed`
- unveränderte aktuelle Settings sowie unveränderte Belege, Kunden, Gutscheine, Historien, Beträge, Nummern und Referenzen
- datenschutzgehärtete lokale Integritätsdiagnose ohne Geschäftsdaten, IDs, Bilddaten oder Zugangsdaten
- Backupformat 1, IndexedDB-Schema 5 sowie AES-GCM/PBKDF2 bleiben unverändert
- realer iPhone-Test auf dem bestehenden historischen Datenbestand: Backup, Restore und Offline-Kaltstart bestanden; Beta-GO

## Neu in 0.11.3

- historische BRANDING-001-Inline-Logos werden beim Start verlustfrei in das vorhandene BRANDING-002-Asset-Register übernommen und im bestehenden Settings-Store persistiert
- die zentrale Snapshotprüfung bleibt mit historischen Backups ohne `logoAssets` sowie mit Inline-Logos kompatibel
- aktuelle und historische Logoassets bleiben vollständig Bestandteil der verschlüsselten Sicherung und des Restorepfads
- Backupformat, Datenbankschema, AES-GCM-Verschlüsselung und BACKUP-004-Reminder bleiben unverändert
- getrennte, datensparsame Fehlerklassifikation für Backup-Vorbereitung und Datei-/Share-Ausgabe

## Neu in 0.11.2

- wählbare Sicherungsintervalle **Alle 48 Stunden**, **Alle 5 Tage** und **Wöchentlich**; wöchentlich bleibt der Standard für neue und historische Einstellungen
- unveränderter 24-Stunden-Snooze; ausschließlich eine erfolgreich an Share oder Download übergebene Sicherung startet das Intervall neu
- lokale Speicherhilfe für Dateien auf iPhone/iPad und Android sowie persönliche Ordner in iCloud Drive, Google Drive oder OneDrive, ohne Cloudanbindung durch FRECKA
- jederzeit erreichbare, vollständig lokal und offline verfügbare Installationshilfe für iPhone/iPad und Android mit lokaler Plattformpriorisierung und Standalone-Erkennung
- keine neue Abhängigkeit sowie keine Änderung an TSE, Lizenz, Zahlungen, Nummernkreisen, Geschäftsdatenformaten oder Service-Worker-Architektur

## Neu in 0.11.1

- produktiver Erststart ohne Katalogpositionen, Kunden, Belege, offene Zahlungen, Korrekturen, Gutscheine, Umsätze oder Logoassets; neutrale technische Defaults bleiben erhalten
- unveränderter Bestandsvorrang: vorhandene Mandanten- und Beta-Daten werden beim Update weder automatisch gelöscht, repariert noch auf Erststartwerte zurückgesetzt
- lokale PNG-/JPEG-Logos bis 1 MB für Unternehmen und Geschäftsbereiche mit der Priorität Bereichslogo, Unternehmenslogo, Textfallback
- versioniertes, unveränderliches Logo-Asset-Register; historische interne Ansichten und PDFs lösen weiterhin exakt die beim Geschäftsvorgang referenzierte Bildversion auf
- Public Viewer und QR-Payload bleiben frei von Bildrohdaten; TSE bleibt technisch vorbereitet, im definierten V1.0-Betriebsmodell jedoch ohne Aktivierung, Anbieterkommunikation oder Fiskalisierung
- verbindliches Erststartinventar und manuelle Beta-Übergabecheckliste in [`docs/beta-handoff.md`](docs/beta-handoff.md)

## Neu in TSE-002

- eine reale, rein lesende Seite **Einstellungen → TSE-Vorbereitung** mit dem verbindlichen Anbieter `fiskaly SIGN DE`
- neutrale technische Vorbereitung; standardmäßig weder eingerichtet noch aktiviert oder verbunden und keine allgemeine Aussage zur TSE-Pflicht oder -Befreiung
- ausschließlich lokale Konfigurationsmetadaten im bestehenden Settings-Datensatz sowie in Backup, Restore und dem Exporttyp **Datenexport (CSV)**
- keine Zugangsdaten, Anbieterkommunikation, TSE-Transaktionen, Belegfelder, Signaturen oder simulierte Fiskalisierung
- unveränderter Steuerberaterexport; TSE-003 und Folgeblöcke bleiben für Aktivierung, Verbindung und echte Fiskaldaten zuständig

## Neu in SETTINGS-002

- eine kompakte Seite **Einstellungen → Betrieb** für die vorhandenen Zahlungsarten, Steuerstatus und Standard-MwSt., den Standard-Geschäftsbereich sowie Belegtexte
- Währung EUR und Sprache Deutsch eindeutig nur lesbar; keine Mehrwährungs- oder neue Beleglogik
- bestehende Beleg-, Storno- und Gutschriftnummernkreise nur lesbar, auch beim erneuten Durchlauf der Ersteinrichtung
- Standard-MwSt. ausschließlich als Vorauswahl für neue Katalogeinträge; keine Änderung vorhandener Positions- oder Belegsteuern
- automatische Aufnahme in Settings-Persistenz, verschlüsseltes Backup und Restore sowie betriebliche Metadaten ausschließlich im Exporttyp **Datenexport (CSV)**
- unveränderter Steuerberaterexport und keine neuen Zahlungsarten, Rechtstexte, Stores oder Schema-Versionen

## Neu in SETTINGS-001

- eine zentrale Seite **Einstellungen → Unternehmen** für optionale Geschäftsbezeichnung, verpflichtende rechtliche Person, optionalen Ansprechpartner, getrennte Anschrift, Kontaktwege, Website und optionale Steuerkennungen
- verlustfreie Kompatibilität für bestehende kombinierte Straßenwerte ohne automatische oder mutmaßliche Zerlegung
- ein eigener Unternehmens-Änderungszeitpunkt, der nur bei tatsächlichen Änderungen fortgeschrieben wird
- ausschließlich lokal gespeicherte, inhaltlich geprüfte PNG-/JPEG-Logos bis 1 MB in einem versionierten, unveränderlichen Asset-Register des vorhandenen Settings-Datensatzes sowie in verschlüsseltem Backup und Restore
- klare Branding-Priorität: Geschäftsbereichslogo, sonst Unternehmenslogo, sonst textbasierter Fallback; historische Belege und Gutscheine lösen ihre gespeicherte Asset-ID weiterhin zur damaligen Bildversion auf
- zusätzliche Unternehmensangaben nur im Exporttyp **Datenexport (CSV)**; unveränderter Steuerberaterexport und unveränderte Public-Viewer-Whitelist
- proportionale Logo-Bildausgabe in interner Ansicht sowie Beleg-, Gutschein-, Storno-, Gutschrift- und Steuerberater-PDF; Public Viewer und öffentliche QR-Payloads bleiben frei von Bildrohdaten

## Neu in RELEASE-AUTOMATION-001/002

- ein lokaler Ein-Befehl-Prozess prüft einen bereits freigegebenen und gepushten Release-Commit, erzeugt erst danach den annotierten Tag und baut das unveränderliche Artefakt ausschließlich aus diesem Tag
- eine versionierte Laufzeit-Allowlist, reproduzierbare `RELEASE.txt`/`SHA256SUMS`, exakte `0444`/`0555`-Rechte und No-Clobber-Gates sichern Artefakt und Beta-Upload
- der bestehende Synology-Transport bleibt bei rein lesender Zielprüfung, Dry-Run und anschließendem ausdrücklichem Upload; Web Station und Geräteabnahme bleiben manuell
- die kompakte Erfolgsausgabe nennt Version, Tag, Release-ID und `/volume1/web/FRECKA/releases/<release-id>/site`

## Neu in SERVICEWORKER-003

- die einmalige SERVICEWORKER-002-Legacy-Konstante und ihre Installations-Autoaktivierung sind nach bestandener 0.10.9-Übergangsabnahme entfernt
- eine App-Shell-Installation aktiviert den Worker nicht mehr selbst; `skipWaiting()` bleibt ausschließlich hinter der bewussten `SKIP_WAITING`-Nachricht
- der UPDATE-001b-Nutzeraktionspfad, genau ein Reload, Mehrfachtipp-Schutz, Timeout-/Fehlerpfad und „Später erinnern“ bleiben unverändert
- das Release-Gate bleibt als Regressionsschutz bestehen und blockiert 0.10.10 nicht mehr

## Neu in UPDATE-001b

- die bewusste Updateaktion erkennt eine bereits erfolgte Worker-Übernahme über `registration.active`, den Controllerstand seit Anzeige der Updatekarte und den Workerzustand, statt ausschließlich auf ein noch kommendes `controllerchange` zu warten
- während des ausdrücklich gestarteten Updateversuchs wird der Übernahmestand kurzzeitig und begrenzt nachgeprüft; ein verlorenes Lifecycle-Ereignis blockiert den Reload dadurch nicht
- genau eine bewusste Nutzeraktion führt weiterhin zu höchstens einer Aktivierungsnachricht und genau einem Reload; Mehrfachtippen, Zustandswechsel, Nachprüfung und `controllerchange` teilen dieselbe Reload-Sperre
- ein ausbleibender Aktivierungs- oder Navigationsabschluss wird zeitlich begrenzt und als verständlicher Fehler mit „Erneut versuchen“ und „Später“ aufgelöst
- „Später erinnern“ verschiebt den Hinweis nur in der laufenden Sitzung und bietet ihn nach 15 Minuten erneut an; beim nächsten App-Start wird ein noch vorhandenes Update ebenfalls wieder erkannt
- **Einstellungen → Update** zeigt Version, Build und den letzten manuellen Prüfstatus; „Nach Updates suchen“ verwendet dieselbe Registration, Updatekarte, Aktivierungsnachricht und Einmal-Reload-Sperre
- offene Belegentwürfe und laufende Schreibvorgänge blockieren die bewusste Aktivierung weiterhin; Offline-App-Shell, IndexedDB und sämtliche Geschäftsdaten bleiben unberührt

Der reale iPhone/Home-Screen-PWA-Test von `0.10.8-6056e64` am 11. August 2026 bestätigte Updateerkennung und Offline-Kaltstart, blieb nach „Jetzt aktualisieren“ jedoch bei „Wird aktualisiert …“ ohne sichtbaren Reload stehen. Das korrigierte Release `0.10.9-5b180b6` bestand anschließend den realen Updatepfad, Offline-Kaltstart, Offline-Belegerstellung und den fortbestehenden lokalen Datenbestand nach Rückkehr ins Netz. `0.10.10-b3456bf` entfernte danach die bestätigte Legacy-Brücke und validierte den Ein-Befehl-Releaseprozess real. Nach den weiteren realen Freigaben von 0.11.0 und 0.11.1 sowie den gesperrten Zwischenständen 0.11.2/0.11.3 ist `0.11.4-e628c11` die aktuelle real abgenommene Beta-Basis, jedoch noch keine Produktivfreigabe für `app.frecka.app`.

## Grundlage aus PERSISTENCE-010

- ausschließlich nach bewusster Nutzeraktion verfügbare lokale Reparatur für exakt vier bekannte historische Demo-Gutscheinverkaufsbelege;
- feste Allowlist aus Receipt-ID, Belegnummer, Gutscheinreferenz und Gutscheincode; keine allgemeine Migration und keine Rekonstruktion realer Geschäftsdaten;
- vollständige Read-only-Vorprüfung aller Gutschein-/Verkaufsbelegreferenzen sowie harter Stopp bei jeder Kollision, Abweichung, Mehrdeutigkeit oder weiteren Snapshotverletzung;
- ein einziger atomarer Receipt-Store-Schreibvorgang nach erfolgreicher Vollvalidierung; Einstellungen, Nummernstand, Katalog, Kunden, Gutscheine und bestehende Belege bleiben unverändert;
- erneute vollständige Snapshotprüfung nach dem Schreiben und idempotenter No-op beim zweiten Aufruf;
- 161 bestandene native Browser-Smoke-Tests, 320 px und 390 px ohne horizontalen Überlauf sowie keine Browser-Konsolenfehler.

## Start

Über `localhost` oder ein HTTPS-Testdeployment öffnen. Der native Teilen-Dialog steht nur bereit, wenn der Browser den Kontext als sicher einstuft; auf einem unsicheren HTTP-Deployment bleibt der lokale Speichern-Fallback. Ein direkter `file://`-Start ist für verlässliche IndexedDB-Tests nicht vorgesehen.

## Kernablauf

Start → Neuer Beleg → Positionen direkt antippen → Beleg bei Bedarf aufklappen und bearbeiten → Weiter → Kunde optional und Zahlungsart simulieren → Demo abschließen.

## Beta-Release

Nach vollständig geprüfter Versionsvorbereitung, Commit und Push auf `origin/main` ist der normale technische Releaseweg genau ein lokaler Befehl:

```sh
./scripts/release-beta.sh
```

Der Befehl leitet Version und Build aus dem sauberen `main` ab, prüft `origin/main`, den versionierten Freigabenachweis, lokale und entfernte Tag-/Release-Kollisionen, die Laufzeit-Allowlist und alle automatisierbaren Regressionen. Erst danach erzeugt und veröffentlicht er den annotierten Tag, baut das unveränderliche Artefakt ausschließlich aus diesem Tag und ruft den bestehenden Beta-Dry-Run sowie bei Erfolg den Beta-Upload auf. Er ändert weder Versionsquellen noch Fachcode, Commit, Web Station oder Produktion.

Die Release-Notiz `docs/releases/<version>.md` muss vor dem Commit mindestens die eindeutigen Felder `Status: Für automatisierten Beta-Release freigegeben`, `Beta-Release-Freigabe: FREIGEGEBEN`, `Lokale Release-Prüfung: BESTANDEN`, Release-Verantwortung, Vorgängerversion, Migrations-/Bestandsprüfung und einen Abschnitt `Bekannte Einschränkungen` enthalten. Nach erfolgreichem Upload bleiben Web-Station-Umschaltung und realer Home-Screen-PWA-Test bewusste manuelle Freigabegates.

## Neu in PERSISTENCE-008

- unter **Einstellungen → Sicherung & Wiederherstellung → Lokale Datenintegrität prüfen** steht eine ausdrücklich gestartete Read-only-Diagnose bereit
- Diagnose und Backup/Export lesen denselben zentralen Tenant-Snapshot; die fachliche Entscheidung trifft weiterhin ausschließlich `validateTenantSnapshot()` einschließlich der Gutschein-/Beleg-Invariante
- BACKUP-006 begrenzt die teilbare Diagnose auf sichere technische Fehlercodes, Kategorien sowie gegebenenfalls Store, Datentyp und Invariante
- Namen, Beträge, IDs, Beleg- und Gutscheinnummern, Steuer-, Bild- und Zugangsdaten werden nicht in die Diagnose übernommen
- die Diagnose verändert keine IndexedDB-Daten, repariert oder migriert nichts und besitzt keinen Netzwerkpfad
- der Bericht bleibt lokal sichtbar und kann erst nach bewusster Nutzeraktion über den zentralen Share-/Speichern-Pfad als Textdatei ausgegeben werden
- weil Belege und Gutscheine keine erzeugende App-Version speichern, behauptet die Diagnose keine unbelegbare automatische Zuordnung „vor/nach 0.10.3“
- die aktuelle Regression umfasst 198 bestandene native Browser-Smoke-Tests einschließlich konsistentem Bestand, historischer Settingsprofile, fehlendem/falsch referenziertem/verwaistem Gutscheinverkaufsbeleg, Duplikaten und nachweislich unveränderter IndexedDB

Für den realen iPhone-Test genau einmal **Diagnose erstellen** antippen, den lokal angezeigten Bericht prüfen und anschließend **Diagnose teilen oder speichern** wählen. Es findet vorher keine Datei- oder Serverausgabe statt.

## Neu in BACKUP-002

- klare Zweiphasenfolge: Snapshot und Verschlüsselung bereiten nur den verschlüsselten Inhalt vor; `File`, Share oder Download entstehen erst durch die ausdrückliche Ausgabeaktion
- verständliche Sperrmeldung bei historisch inkonsistentem Gesamtbestand ohne interne Referenzen
- Navigation, neue Eingabe, Fehler und neue Versuche entwerten laufende oder vorbereitete Ausgaben; verspätete Promises können danach keinen Dialog mehr auslösen
- ein Ausgabeversuch verbraucht den vorbereiteten Zustand vor dem ersten Systemaufruf; Share-Abbruch löst weder Download-Fallback noch zweiten Dialog aus
- Sicherungskennwörter bleiben bei Fehlern und Share-Abbruch erhalten und werden nur nach erfolgreichem Share oder Download geleert
- eine nicht blockierende Sicherungserinnerung nach 48 Stunden, 5 Tagen oder wöchentlich mit 24-Stunden-Snooze; Erstinstallationen und historische Settings ohne Auswahl verwenden wöchentlich
- ausschließlich bestätigter Share oder Download setzt den letzten erfolgreichen Sicherungszeitpunkt; Vorbereitung, Fehler und Share-Abbruch tun dies nicht
- eine aufklappbare Speicherhilfe für iPhone/iPad, Android und persönliche Cloud-Ordner ohne Cloudintegration oder Zugriff durch FRECKA
- explizite iOS-taugliche Share-/Speichern-Aktion mit ausreichend lange lesbarer Objekt-URL für einen bewusst gestarteten Download
- native Browser-Smoke-Tests einschließlich Erfolgs-, Invarianten-, Navigations-, Verschlüsselungs-, Datei-, Share-Abbruch- und Sicherungserinnerungspfad

## Grundlage aus PERSISTENCE-007

- globale historische Gutschein-/Belegabweichungen bleiben sichtbar, setzen aber sicher geladene Receipt- und Voucher-Stores nicht mehr pauschal auf schreibgesperrt
- unabhängige neue Belege sowie lokal vollständig gegengeprüfte Gutscheintransaktionen bleiben atomar speicherbar
- neue fehlerhafte Gegenreferenzen, ID-/Nummernkollisionen und unvollständige Einlösungsverknüpfungen werden weiterhin vor Bestätigung abgewiesen
- globale Tenant-Snapshots, Backup, Steuerberaterexport und inkonsistente Restore-Kandidaten bleiben bei verletzter Bestandsinvariante gesperrt
- keine automatische Reparatur, Migration oder Löschung historischer Daten
- 145 bestandene native Browser-Smoke-Tests einschließlich Altbestand, deterministischem Backup-Fehlerpfad, Reload, Kollisionsschutz und unveränderter globaler Sperrgrenzen

## Grundlage aus SERVICEWORKER-002

- zentrale, zustandslose Update-Komponente für `registration.waiting`, `updatefound` und genau eine gezielte Prüfung beim Online-Start
- nichtblockierender Hinweis „Neue FRECKA-Version verfügbar.“ mit bewusster Aktion „Jetzt aktualisieren“
- Aktivierung eines wartenden Workers ausschließlich über `{ type: "SKIP_WAITING" }` nach Nutzeraktion
- genau ein kontrollierter Reload nach `controllerchange`; kein Reload ohne vorherige Nutzeraktion und keine Reload-Schleife
- Schutz offener Belegentwürfe und laufender lokaler Schreibvorgänge vor einem Updatewechsel
- Offline-Start ohne falsche Updatefehlermeldung sowie unveränderte App-Shell-, Public-Viewer- und IndexedDB-Isolation
- historische, ausschließlich bis zur realen Altclient-Abnahme freigegebene Legacy-Brücke für 0.10.0-/0.10.1-Clients; in 0.10.10 durch SERVICEWORKER-003 entfernt
- eigene automatisierte Lifecycle-Tests zusätzlich zum 145-Fälle-Fach- und Persistenzlauf

Die Legacy-Brücke aus SERVICEWORKER-002 blieb in 0.10.9 ausnahmsweise erhalten. Nach der erfolgreichen realen Übergangsabnahme entfernt SERVICEWORKER-003 sie in 0.10.10 vollständig. Die dauerhafte Reihenfolge lautet: Hinweis → Nutzeraktion → `SKIP_WAITING` → genau ein Reload.

## Neu in EXPORT-003

- zentrale bidirektionale Invariante zwischen Gutschein und Gutscheinverkaufsbeleg
- eindeutige Prüfung von Receipt-ID, Belegnummer, Belegart und Gutschein-Gegenreferenz
- vollständiger Abbruch von Laufzeitschreibvorgängen, Backup/Restore und Export bei inkonsistentem Datenstand
- vier konsistent vervollständigte Demo-Gutscheinverkaufsbelege ohne neue Gutscheinsteuerlogik
- End-to-End- und Negativtests für Persistenz, Reload, Snapshot, Exportpaket und PDF

## Neu in OFFLINE-001

- produktiver, lokal registrierter Service Worker ohne externe Abhängigkeit
- vollständiger, atomar vorab geladener App-Shell-Cache für HTML, CSS, JavaScript, Manifest, Icons und lokale Vendor-Dateien
- Navigation-Fallback auf die gecachte `index.html`, auch bei einer Bereitstellung unter einem Release-Unterpfad
- versionsgebundene Cachebereinigung ausschließlich für ältere FRECKA-App-Shell-Caches
- keine Speicherung von Geschäftsdaten im Cache und keine Änderung an IndexedDB
- kein erzwungener Service-Worker-Wechsel während einer laufenden App-Sitzung

## Neu in COMM-001 / QR-002

- ein einziger zentraler Share-Service für echte `File`-Objekte, öffentliche Links und den lokalen Speichern-Fallback
- Feature Detection über sicheren Kontext, `navigator.share()` und die exakte Prüfung der tatsächlichen Dateien mit `navigator.canShare({ files })`
- Ausgabeaktionen **PDF anzeigen**, **QR-Code anzeigen** und **Teilen** für normale Belege, Gutscheine und Gutschein-Verkaufsbelege
- Wiederverwendung der bestehenden Dokumentenengine: PDF-Anzeige und Teilen verwenden dasselbe echte, vollständig lokal erzeugte PDF
- Fallbackfolge für Dokumente: PDF-Datei → öffentlicher Kundenlink → lokales Speichern
- Steuerberater-ZIP als eine fertige Datei im nativen Teilen-Dialog oder als lokaler Speichern-Fallback
- Dateiauswahl beim rückwärtskompatiblen Exporttyp `Datenexport (CSV)`; `Kunden.csv` bleibt bis zur ausdrücklichen Auswahl abgewählt
- ein öffentlicher Read-only-Viewer für Belege und Gutscheine, der seine datensparsame, versionierte Darstellung ausschließlich aus dem URL-Fragment liest
- geräteübergreifender QR-Kundenbeleg ohne serverseitige Belegablage und ohne Zugriff auf lokale Unternehmerdaten des Kundengeräts
- öffentliche Darstellung ohne interne Historien, Notizen, Kunden-Telefonnummern, Kunden-E-Mail-Adressen oder rohe FRECKA-Stores

Der native Teilen-Dialog kann je nach Gerät unterschiedliche installierte Ziele anbieten. FRECKA ermittelt diese Ziele nicht, versendet nichts automatisch und bestätigt keine Zustellung. Ein öffentlicher Link ist außerdem kein kryptografisch verifizierter Originalbeleg.

Die Architekturverträge stehen in `docs/sharing.md` und `docs/public-receipt-qr.md`.

## Neu in DOCUMENT-001

- reine, eingefrorene Dokumentmodelle für Belege und Gutscheine ohne DOM- oder IndexedDB-Abhängigkeit
- dieselbe Projektion für Bildschirmvorschau und PDF; spätere Versandwege müssen sie wiederverwenden
- echte, vollständig lokale PDFs mit durchsuchbarem Text und vektoriellem QR-Code
- schmale digitale Belege ohne Leistungserbringungsort und Gutscheine mit gespeichertem Einlöseort
- unveränderte Snapshot-, Cent-, Beleg- und Gutscheinwerte ohne zweite Geschäftslogik
- sichere Dateinamen ohne Kundendaten
- lokal vendortes `pdf-lib` 1.17.1 unter MIT-Lizenz; kein CDN und kein Server
- 145 bestandene native Browser-Smoke-Tests sowie automatisiertes PDF-Rendering mit Text- und Sichtprüfung

Der vollständige Dokumentvertrag steht in `docs/documents-pdf.md`.

## Grundlage aus QR-001 und QR-002

- eine einzige öffentliche QR-API in `js/qr.js` für beliebige FRECKA-App-Links
- klar getrennte interne Verwaltungslinks im Format `#/receipt/<referenz>` beziehungsweise `#/voucher/<referenz>` und transportable öffentliche Kundenlinks
- echte, zur Laufzeit erzeugte QR-Codes als skalierbares SVG; keine dauerhaft gespeicherten QR-Bilder
- große, zentrierte Beleg-QR-Codes und Gutschein-QR-Codes über dieselbe Komponente
- fokussierte, bildschirmfüllende PWA-Ansicht ohne Navigation, Menüs oder Werkzeugleisten
- lokale Deep-Link-Auflösung nach Reload sowie verständliche Fehlerzustände für ungültige oder auf dem Gerät nicht vorhandene Referenzen
- Public Viewer ohne Unternehmernavigation, Einstellungen oder ungefragte lokale Speicherung
- Public-Viewer-Boot-Test ohne `IndexedDB.open`, reproduzierbare QR-Dichtemessung und Einbindung in den 145-Fälle-Gesamtlauf

Der grundlegende QR-Vertrag steht in `docs/qr.md`; öffentlicher Payload, Fragmenttransport, Datenschutz und Größenlimits stehen in `docs/public-receipt-qr.md`.

## Grundlage aus EXPORT-001

- eine gemeinsame, formatneutrale Exportprojektion auf Basis der vorhandenen Tenant-Snapshot-API
- Zeitraumfilter für aktuellen Monat, letzten Monat und ein eigenes Datum
- Geschäftsbereichsfilter über stabile IDs und historische Snapshots
- ein einziges Steuerberater-ZIP mit `Übersicht.csv`, den bestehenden CSV-/Infodateien und je einem PDF für jeden gefilterten Beleg
- Bereichs-, Steuersatz- und Gesamtsummen ausschließlich aus gespeicherten Beleg- und Steuergruppenwerten
- PDFs für normale Belege, offene Belege, Stornos, Gutschriften und Gutscheinverkaufsbelege über dieselbe Dokumentenengine
- rückwärtskompatible Einzeldatei-API mit `Belege.csv`, `Belegpositionen.csv`, `Gutscheine.csv`, `Gutschein-Historie.csv` und `Export-Info.txt`
- optionale, datensparsame `Kunden.csv` ausschließlich beim Exporttyp „Datenexport (CSV)“
- UTF-8-BOM, Semikolon, deutsche Dezimalwerte, sauberes Escaping und CSV-Injection-Schutz
- lokal vendortes JSZip 3.10.1 unter MIT-Lizenzoption; kein CDN, keine npm-Runtime und kein Server
- 145 bestandene native Browser-Smoke-Tests im aktuellen Stand

Der vollständige Exportvertrag steht in `docs/export.md`.

## Grundlage aus HARDEN-001

- verständliche Sicherungskennwort-Texte in der gesamten Produktoberfläche
- iOS-robuste Auswahl von `.frecka-backup`-Dateien ohne unzuverlässigen Dateityp-Vorfilter
- chronologisch sortierbare Dateinamen im Format `FRECKA-Backup-YYYY-MM-DD-HHMM.frecka-backup`
- Kundenstatus Aktiv/Deaktiviert mit Filter und reversibler Deaktivierung
- deaktivierte Kunden bleiben in Belegen, Gutscheinen und Historien erhalten, sind für neue Vorgänge aber nicht auswählbar

## Grundlage aus BACKUP-001

- eine zentrale Tenant-Snapshot-API für Einstellungen, Katalog, Kunden, Belege und Gutscheine
- verschlüsselte `.frecka-backup`-Dateien mit PBKDF2-HMAC-SHA-256 und AES-GCM-256 über Web Crypto
- vollständige Prüfung von Format, Mandant, Stores, IDs, Referenzen, Werten und Nummernstand vor jedem Restore
- Vorschau des Sicherungsinhalts vor dem Überschreiben
- angebotenes verschlüsseltes Sicherheitsbackup des aktuellen Stands
- atomarer Restore aller sieben fachlichen IndexedDB-Stores ohne Teilzustände
- keine Passphrase, Schlüssel, Geschäftsdaten oder Sicherungsdatei in zentraler Speicherung
- zentrale und validierte Tenant-Snapshot-API für Backup, Restore und Export

## Nicht umgesetzt

Noch keine Persistenz für Belegentwürfe. Keine Cloudablage, Synchronisation, automatische Backups, Zahlungsanbieteranbindung, automatische E-Mail oder Versandbestätigung, Synology-Export, Kamera-QR-Scanner, aktive TSE-Anbindung, Fiskalisierung oder eigener Druckworkflow. Der Steuerberaterexport erzeugt sein ZIP ausschließlich lokal und führt weder Serverübertragung noch neue Gutscheinsteuerlogik ein.

Web Share bleibt vollständig feature-basiert: Ein vorhandener Button ist keine Zusage, dass ein bestimmtes Betriebssystem, ein bestimmtes Share-Ziel oder Multiple-File-Sharing verfügbar ist. Die reale Abnahme auf iPhone/iPad, Android und Desktop sowie Scanversuche mit echten Gerätekameras sind vor einer Produktfreigabe weiterhin ein offenes Release-Gate.

Der Datenbankvertrag steht in `docs/persistence.md`; Dateiformat, Sicherheitsmodell, Restore-Ablauf und Prüfungen stehen in `docs/backup-restore.md`; Projektion, CSV-Vertrag und Datenschutz des Exports stehen in `docs/export.md`; QR-Service, App-Link-Struktur und Laufzeitdarstellung stehen in `docs/qr.md`; öffentliche QR-Dokumente stehen in `docs/public-receipt-qr.md`; Share-Service und Plattformfallbacks stehen in `docs/sharing.md`; Dokumentmodelle und PDF-Vertrag stehen in `docs/documents-pdf.md`.


## Ergänzung UX-004b

- Ausgewählte Kacheln werden deutlich farblich hervorgehoben und mit einem Haken markiert.
- Erneutes Antippen derselben Kachel entfernt die Position vollständig aus dem aktuellen Beleg.
- Mengen über 1 werden weiterhin ausschließlich im aufgeklappten aktuellen Beleg über Plus/Minus geändert.


## Wichtig für Netlify

Für Netlify die Datei `UX-004c-NETLIFY.zip` direkt hochladen.  
Diese ZIP ist absichtlich **flach gepackt**: `index.html` liegt direkt im Hauptverzeichnis des Archivs.


## UX-005

Der aktuelle Beleg besitzt jetzt einen eigenen Bearbeitungsbildschirm. Dort können Mengen geändert und Positionen entfernt werden.

Für Netlify ausschließlich `UX-005-NETLIFY.zip` hochladen. `index.html` liegt direkt im Hauptverzeichnis des Archivs.


## UX-006

Im Bearbeitungsbildschirm unterscheiden sich Dienstleistungen und Produkte:

- Dienstleistungen: Preis ändern, Rabatt geben oder entfernen
- Produkte: zusätzlich Menge mit Plus/Minus ändern

Für Netlify ausschließlich `UX-006-NETLIFY.zip` hochladen.


## UX-007

Rabatt kann jetzt wahlweise in Prozent oder Euro vergeben werden. Der kompakte Umschalter hält den Bearbeitungsdialog schlank.

Für Netlify ausschließlich `UX-007-NETLIFY.zip` hochladen.


## UX-009

Nach dem simulierten Abschluss erscheint eine Erfolgsseite mit PDF-Vorschau, zentral erzeugtem QR-Code sowie direktem Neustart. Die damalige E-Mail-Simulation wurde mit COMM-001 durch die zentrale native Aktion „Teilen“ ersetzt; FRECKA selbst versendet keine E-Mail.

Für Netlify ausschließlich `UX-009-NETLIFY.zip` hochladen.


## UX-010

Die Positionsauswahl besitzt jetzt eine dauerhaft sichtbare Live-Belegleiste mit Anzahl, Summe, Bearbeiten und Weiter. Für Netlify ausschließlich `UX-010-NETLIFY.zip` hochladen.


## UX-010b
Strukturfix: Die Live-Belegleiste befindet sich außerhalb des animierten Scrollbereichs und berücksichtigt die dynamische Safari-Viewport-Höhe.


## UX-010e

Der Friseur-Demokatalog enthält jetzt 44 Einträge. Damit können lange Favoriten-, Leistungs- und Produktlisten realistisch getestet werden.


## UX-011

Die kompakte POS-Darstellung wurde auf die wichtigsten Arbeitsseiten übertragen. Start- und Erfolgsseite bleiben bewusst großzügiger.


## UX-012

Die Belegvorschau enthält Unternehmensdaten, die für den Vorgang gesnapshotte effektive Steuernummer, Netto-/MwSt.-Aufschlüsselung und sichtbare Rabatte. Ein vom Unternehmenssitz abweichender gespeicherter Leistungsort wird kompakt und eindeutig getrennt vom Aussteller dargestellt; bei identischer Unternehmensanschrift wird keine doppelte Adresse ausgegeben. Ohne Kundenzuordnung wird keine Kundenzeile ausgegeben.
