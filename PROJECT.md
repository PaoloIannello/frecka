# FRECKA – Architektur- und Entwicklungsrichtlinie

**Status:** Verbindliche Leitlinie

**Geltungsbereich:** Alle zukünftigen Produkt-, Architektur- und Entwicklungsarbeiten an FRECKA

**Letzte Aktualisierung:** 31. Dezember 2026

Dieses Dokument beschreibt die verbindliche Zielrichtung von FRECKA. Der aktuelle Stand ist ein browserbasierter Prototyp mit lokaler IndexedDB-Persistenz für Einstellungen, Katalog, Kunden, Belege und Gutscheine sowie manueller verschlüsselter Gesamtsicherung und atomarer Wiederherstellung. COMM-001 / QR-002 ergänzt einen zentralen, zustandslosen Share-Service und geräteübergreifende Kundenlinks mit einer datensparsamen Dokumentprojektion im URL-Fragment; eine zentrale Belegablage entsteht dadurch nicht. OFFLINE-001 ergänzt eine versionierte statische App-Shell mit Service Worker und Navigation-Fallback für den Offline-Kaltstart; Geschäftsdaten bleiben davon getrennt in IndexedDB. Der reale iPhone-Beta-Smoke-Test des Releases `0.9.1-26dc63f` hat Online-Start, Offline-Kaltstart, lokale Datennutzung und einen vollständig offline erzeugten, nach Rückkehr ins Netz weiterhin vorhandenen Beleg bestätigt. Das getaggte und auf Beta bereitgestellte Release `0.10.4-2d5d3c4` mit Build `BACKUP-001` machte den gesperrten Backup-Fehlerpfad verständlich, zeigte im realen iPhone-Test jedoch einen verzögerten Systemdialog nach einer abgelehnten Sicherung. Version `0.10.5` mit Build `BACKUP-002` trennt Backup-Vorbereitung und ausdrückliche Ausgabe lifecycle-sicher. Version `0.10.6` mit Build `PERSISTENCE-008` ergänzt eine ausschließlich lokale, begrenzte Read-only-Diagnose für Snapshot-Inkonsistenzen. Version `0.10.7` mit Build `PERSISTENCE-010` ergänzt darauf ausschließlich eine bewusst ausgelöste, feste Vierer-Allowlist-Reparatur für eindeutig bekannte historische Demo-Gutscheinverkaufsbelege; sie ist keine allgemeine Migration und rekonstruiert keine realen Geschäftsdaten. Release `0.10.8-6056e64` mit Build `UPDATE-001` wurde am 11. August 2026 real auf einem iPhone als Home-Screen-PWA getestet: Updateerkennung und Offline-Kaltstart bestanden, der bewusste Updateabschluss blieb jedoch ohne sichtbaren Reload hängen. 0.10.8 erhielt deshalb kein Beta-GO. Das Folge-Release `0.10.9-5b180b6` mit Build `UPDATE-001b` hat den realen iPhone-Updatepfad, Offline-Kaltstart, Offline-Belegerstellung und den fortbestehenden lokalen Datenbestand nach Rückkehr ins Netz bestanden. Release `0.10.10-b3456bf` mit Build `SERVICEWORKER-003` entfernte danach die bestätigte einmalige Legacy-Brücke und validierte den lokalen Ein-Befehl-Releaseprozess real. Das real abgenommene Release `0.11.0-99a1511` mit Build `TSE-002` war die unmittelbare Basis für das nachfolgende, veröffentlichte und real abgenommene Beta-Release `0.11.1-3a4ff57` mit Build `BETA-HANDOFF-001`; eine Produktivfreigabe für `app.frecka.app` folgt daraus nicht. Seit SERVICEWORKER-003 gilt dauerhaft Hinweis, Nutzeraktion, `SKIP_WAITING` und genau ein Reload. RELEASE-AUTOMATION-001 führt für künftige bereits geprüfte und gepushte Release-Commits einen lokalen Ein-Befehl-Prozess für Preflight, Tests, annotierten Tag, reproduzierbares Artefakt und Beta-Upload ein; Web Station und reale Geräteabnahme bleiben manuelle Gates. Aussagen zu noch offenen Teilen der Zielarchitektur kennzeichnen nicht automatisch bereits implementierte Funktionen. Abweichungen von diesen Leitlinien benötigen eine dokumentierte Architekturentscheidung (ADR) mit Begründung, Folgen und Migrationsweg.

Die veröffentlichte Version `0.11.1` mit Build `BETA-HANDOFF-001` ergänzt gegenüber `0.11.0-99a1511` ausschließlich BRANDING-001, BRANDING-002 und BETA-HANDOFF-001. Ein neuer Mandant startet ohne Demo-Geschäftsdaten und ohne Logoassets; vorhandene Mandanten- und Beta-Daten behalten beim Laden Vorrang und werden weder automatisch gelöscht noch zurückgesetzt. Release `0.11.2` mit Build `ONBOARDING-001` und `0.11.3` mit Build `BACKUP-005` bleiben nach real fehlgeschlagenen iPhone-Backuptests NO-GO. `0.11.4-e628c11` mit Build `BACKUP-006` korrigierte den historischen Settingsvergleich und bestand Backup, Restore und Offline-Kaltstart. Das unveränderliche Release `0.11.5-c80edc7` ergänzte DOCUMENT-001 und LICENSE-005; `0.11.6-ee13b12` mit ANDROID-001, IOS-NAV-001 und ANDROID-002 ist die bestätigte Beta-Basis vor den Podologie-Blöcken. `0.11.7-608257f / PODOLOGY-004` bündelt PODOLOGY-001 bis PODOLOGY-004. Das veröffentlichte Release `0.11.8-d9093e7 / PODOLOGY-005` verbessert ausschließlich Vorlagenauswahl, Hilfetexte und Vorlagenkarten; `0.11.9-2d6b2d4 / PODOLOGY-006` ergänzt den kompakten internen Behandlungsverlauf. `0.11.10-b6512dd / BETA-PREVIEW-001` bündelt darauf ANDROID-004, COMPLIANCE-002 und DOCUMENT-002. `0.11.11 / BETA-PREVIEW-002` nimmt zusätzlich MULTI-COMPANY-002/003/004 für die reale Schema-8→9-Migration und Profilprüfung auf. `0.11.12 / BETA-PREVIEW-003` ergänzt darauf ausschließlich MULTI-COMPANY-004B und die ausdrückliche Buildfreigabe für den kontrollierten Test produktiver Fachpfade eines Zusatzprofils. Der vorbereitete Stand `0.11.13 / BETA-PREVIEW-004` ergänzt ausschließlich MULTI-COMPANY-004C und die exakte Buildfreigabe für den Home-Kontextwechsel-Betatest. Technische Release-Freigabe, reale Geräteabnahme und Produktivfreigabe bleiben getrennte Gates.

MULTI-COMPANY-002/003/004 bilden den Fachstand der 0.11.11-Zwischen-Beta. Schema 9 macht `companies[]` zur kanonischen Unternehmensstruktur; MULTI-COMPANY-003 ergänzt darin versionierte, profil- und jahresbezogene Nummernkontexte für Normalbeleg, Storno und Gutschrift. MULTI-COMPANY-004 macht die Profile in den Einstellungen verwaltbar, verwendet `activeCompanyId` als zentralen Arbeitskontext und verlangt für jedes neue Profil ein explizites, installationsweit eindeutiges Belegkürzel. Geschäftsbereiche, Leistungsorte, Belege, Gutscheine, Rezepte und Behandlungsdatensätze tragen eine direkte, hart validierte `companyId`; Kunden, V1-Benutzer, Logo-Asset-Register und Geräteruntime bleiben installationsweit gemeinsam. Ein offener Entwurf blockiert den Profilwechsel. Historische Snapshots, Nummern, Zeitpunkte und Steuerwerte werden nicht neu erzeugt oder verändert. Bis zu einem eigenen Lizenz-Multi-Binding-Block ist regulär nur Profil 1 produktiv; weitere Profile bleiben `activation_required`. MULTI-COMPANY-004B erlaubt ausschließlich in den explizit freigegebenen kanonischen Builds `BETA-PREVIEW-002`, `BETA-PREVIEW-003`, `BETA-PREVIEW-004`, `BETA-PREVIEW-005`, `BETA-PREVIEW-006` und `BETA-PREVIEW-007` eine getrennte, profilbezogene und installationslokale Testfreigabe am zentralen Write-Guard. Sie ist keine Lizenz, wird nicht portabel gesichert und ist in allen anderen Builds wirkungslos. MULTI-COMPANY-004C verwendet für den schnellen Wechsel auf der Startseite denselben kanonischen Unternehmenswechsel und denselben Draft-Schutz; der Geschäftsbereich bleibt bestehender Laufzeitzustand. MULTI-COMPANY-005 ergänzt ausschließlich die gemeinsame Belegliste; Exporte behalten ihren bisherigen Unternehmensvertrag.

## 1. Projektvision

Aktueller vorbereiteter Release-Stand: `0.11.16 / BETA-PREVIEW-007`, Asset-Key `betapreview007-1`, App-Shell-Cache `frecka-app-shell-0.11.16-betapreview007-1`. Er bündelt die seit 0.11.15 implementierten COMPLIANCE-003 bis -006-Teilblöcke einschließlich Zahlungs-/TSE-Textkorrekturen und Verfahrensvorlage. Die kontrollierte Beta-Allowlist wird nach ausdrücklicher Nutzerfreigabe ausschließlich um `BETA-PREVIEW-007` ergänzt; Schema 9, bestehende Formate und Updatearchitektur bleiben in dieser Versionsvorbereitung unverändert. [Release 0.11.16](docs/releases/0.11.16.md) trennt technische Beta-Freigabe, ausstehende reale iPhone-/iPad-Abnahme und Produktivfreigabe. Android und direkter Mailversand folgen später; Teilen/Speichern bleibt.

Version 0.11.13 / BETA-PREVIEW-004 führt den Fachstand von 0.11.12 fort und ergänzt ausschließlich MULTI-COMPANY-004C: Der Home-Kontextwechsel verwendet für Unternehmen denselben kanonischen, persistierenden `activeCompanyId`-Wechsel und denselben Draft-Schutz wie die Unternehmensverwaltung; der Geschäftsbereich bleibt vorhandener Laufzeitzustand. Schema 9, Stores, Nummernkreise, Lizenzruntime, Backup-, Export- und Dokumentformate bleiben unverändert. Die temporäre lokale Testfreigabe ist nun exakt auf `BETA-PREVIEW-002`, `BETA-PREVIEW-003`, `BETA-PREVIEW-004` und `BETA-PREVIEW-005` begrenzt. Der aktuelle Freigabenachweis steht in [Release 0.11.13](docs/releases/0.11.13.md).

Version 0.11.12 führt die in 0.11.11 enthaltene Architektur fort und ergänzt MULTI-COMPANY-004B für den kontrollierten Multi-Company-Betatest; die zugrunde liegenden Fachstände bleiben MULTI-COMPANY-002/003/004: `features.prescriptionDocumentation` ist pro Geschäftsbereich optional und standardmäßig aus. Rezepte sind ein eigener mandantenbezogener Bestand (`prescriptions`, Schema 7), nicht Teil von Kundenobjekten. Ein normaler Beleg kann beim Abschluss optional einen unveränderlichen Rezept-Snapshot aufnehmen. Der Verbrauch wird ausschließlich aus diesen abgeschlossenen Belegen abgeleitet; es gibt weder gespeicherte Restwerte noch eine zweite Nutzungsliste. PODOLOGY-003 ergänzt in Schema 8 genau einen getrennten mandantenbezogenen Bestand `treatmentRecords`. Ein Behandlungsdatensatz entsteht ausschließlich zusammen mit einem erfolgreich abgeschlossenen normalen Ursprungsbeleg und wird in derselben IndexedDB-Transaktion geschrieben; ohne Inhalt entsteht kein Datensatz. PODOLOGY-004 projiziert ausschließlich in das lokale Kundendokument eines normalen Belegs das historische Rezeptdatum und den exakt beleggebundenen Kundenpflegehinweis. PODOLOGY-005 verbessert ausschließlich die UX der Vorlagenauswahl, kontextbezogene Hilfetexte und die Kompaktheit der Vorlagenkarten. PODOLOGY-006 zeigt Behandlungen im Kundenprofil initial geschlossen; mehrere Einträge sind unabhängig aufklappbar, ohne persistierten UI-Zustand. Das verbessert die visuelle Diskretion, ist aber keine Zugriffskontrolle. ANDROID-004 härtet ausschließlich die bewusste lokale Backup-Ausgabe; COMPLIANCE-002 dokumentiert Betriebsmodell und TSE-Abgrenzung ohne pauschale Befreiungsbehauptung; DOCUMENT-002 ergänzt den history-sicheren Leistungsort und die effektive Steuernummer auf neuen Belegen. Interne Behandlungsdokumentation bleibt immer intern; Public Viewer, QR-Payload, Steuerberaterausgabe, reguläre Exporte, Diagnose und Logs bleiben frei von diesen Angaben. Vorlagen liegen ausschließlich in den zentralen Einstellungen. Snapshot, verschlüsselte Sicherung, Wiederherstellung und Integritätsprüfung umfassen sieben Fachstores; `licenseRuntime` bleibt getrennt. Verbindliche Details: [Rezeptverwaltung](docs/prescriptions.md), [Behandlungsdokumentation](docs/treatment-documentation.md), [Compliance-Abgrenzung](docs/compliance-v1.md) und [Release 0.11.12](docs/releases/0.11.12.md).

FRECKA ist ein verlässliches, mobiles Belegwerkzeug für kleine Unternehmen und Selbstständige. Es soll Belege im direkten Kundenkontakt schnell, verständlich und auch ohne Internetverbindung erfassbar machen. Die Anwendung gehört funktional dem Betrieb: Geschäftsdaten verbleiben unter seiner Kontrolle, der laufende Betrieb hängt nicht von einem zentralen FRECKA-Dienst ab.

Der Produkterfolg wird an einem einfachen, robusten Arbeitsablauf gemessen – nicht an der Anzahl verfügbarer Funktionen.

## 2. Zielgruppe

FRECKA richtet sich primär an kleine, lokal arbeitende Dienstleistungsbetriebe und Selbstständige, beispielsweise Friseur-, Kosmetik-, Podologie- oder vergleichbare Betriebe.

Typische Rahmenbedingungen:

- überwiegend mobile Nutzung auf Smartphone oder Tablet;
- wenig Zeit für Einarbeitung und Administration;
- häufige Nutzung während des Kundentermins;
- zeitweise instabile oder fehlende Internetverbindung;
- hoher Bedarf an Datenschutz, Datensouveränität und nachvollziehbaren Abläufen;
- keine eigene IT-Abteilung.

## 3. Produktphilosophie

1. **Einfachheit vor Funktionsvielfalt.** Jede Funktion muss einen klaren, häufigen Anwendungsfall lösen.
2. **Offline ist der Normalfall.** Kernabläufe dürfen keine Netzwerkverbindung voraussetzen.
3. **Lokale Datenhoheit.** Geschäftsdaten gehören dem Kunden und bleiben auf seinen Geräten beziehungsweise in seinem selbst gewählten Cloudspeicher.
4. **Verlässlichkeit vor Neuheit.** Vorhersehbares Verhalten ist wichtiger als technische oder visuelle Trends.
5. **Wartbarkeit vor Entwicklungsgeschwindigkeit.** Verständlicher, testbarer Code hat Vorrang vor kurzfristig schnellen Lösungen.
6. **Schrittweise Weiterentwicklung.** Kleine, rückwärtskompatible Änderungen reduzieren Betriebs- und Datenrisiken.

## Nichtziele / Out of Scope

FRECKA ist ausdrücklich kein ERP-System, keine Warenwirtschaft, kein vollständiges CRM, keine Buchhaltungssoftware, keine klassische Kassensoftware und kein komplexes Termin- oder Buchungssystem. FRECKA wird weder ein zentrales SaaS noch eine Plattform mit zentraler Speicherung von Geschäfts- oder Kundendaten. Es wird auch kein Funktionssammelsurium für seltene Sonderfälle.

Für V1.0 gilt das in [COMPLIANCE-002](docs/compliance-v1.md) definierte Betriebsmodell: FRECKA dokumentiert lokal Geschäftsvorfälle, Einnahmen und Zahlungsarten, ersetzt aber weder Kassenbuch, vollständige Kassenführung, Kassenbericht, Kassensturz noch Buchhaltung. Die TSE-Einordnung beruht auf der individuellen steuerberaterlichen Bewertung dieses konkreten Einsatzes und ist keine allgemeine TSE-Befreiung für FRECKA oder seine Anwender.

Neue Funktionen werden nur aufgenommen, wenn sie den einfachen Kernablauf für die Zielgruppe nachweislich verbessern und die Bedienung nicht unnötig verkomplizieren.

## 4. Architekturprinzipien

MULTI-COMPANY-005 ergänzt nach dem unveränderten Release 0.11.13 ausschließlich die gemeinsame Belegübersicht. `activeCompanyId` bleibt produktiver Kontext; der unabhängige Receipt-Unternehmensfilter bleibt flüchtiger Ansichtsstate. `receipt.id` identifiziert den Vorgang, `receipt.companyId` dessen Unternehmen und der Snapshot dessen historischen Aussteller. Der Filter besitzt keine Schreib-, Lizenz-, Export- oder Backupautorität. Die frühere Ankündigung profilübergreifender Exporte in MULTI-COMPANY-005 wird hier ausdrücklich eingegrenzt: Steuerberaterexport bleibt unternehmensbezogen; kein gemeinsamer Steuerberaterexport ist Teil dieses Blocks. Verbindlicher Vertrag: [ADR-0008](docs/adr/ADR-0008-unternehmensprofilverwaltung-und-aktivkontext.md).

- FRECKA ist eine **Offline-First Progressive Web App (PWA)**.
- Die Anwendung wird als statische Webanwendung ausgeliefert. Für den Kernbetrieb ist kein FRECKA-Backend erforderlich.
- UI, Geschäftslogik, Persistenz und Infrastrukturzugriffe werden klar voneinander getrennt.
- Domänenregeln dürfen nicht von DOM, Netzwerk oder einem konkreten Speicheradapter abhängen.
- IndexedDB-Zugriffe erfolgen ausschließlich über eine definierte Persistenzschicht; direkte Datenbankzugriffe aus UI-Komponenten sind unzulässig.
- Netzwerkzugriffe sind explizit, minimal und für den Nutzer nachvollziehbar. Ein Netzwerkausfall darf keine lokalen Geschäftsdaten beschädigen.
- Datenformate und Datenbankschemata werden versioniert. Migrationen sind vorwärtsgerichtet, atomar soweit technisch möglich und wiederholbar testbar.
- Unternehmensbezogene Daten werden ab Schema 9 ausschließlich über zentrale Profilresolver aufgelöst. Fehlende oder profilfremde `companyId`-Referenzen sind Integritätsfehler; ein Profil-1-Fallback ist nur innerhalb der kontrollierten Schema-8→9-Migration zulässig.
- Neue Abhängigkeiten und Frameworks benötigen einen belegbaren Nutzen, eine Wartbarkeitsprüfung und eine dokumentierte Entscheidung.
- Progressive Enhancement gilt als Grundsatz: Kernabläufe müssen auf unterstützten mobilen Browsern robust funktionieren.
- Rechtlich oder fachlich relevante Regeln werden nicht stillschweigend in der Darstellung versteckt, sondern als testbare Geschäftslogik umgesetzt.
- Ausgabe- und Kommunikationswege verwenden zentrale, fachlich neutrale Services. Der Share-Service erzeugt und sammelt keine Geschäftsdaten, besitzt keine Persistenz und erhält ausschließlich bereits erzeugte Dateien, Links und Anzeigemetadaten.
- Der öffentliche Kundenviewer ist eine zustandslose Route derselben statischen Anwendung. Er liest ausschließlich eine versionierte Whitelist-Payload aus dem URL-Fragment, startet keine Unternehmer-Persistenz und importiert fremde Dokumente nicht in IndexedDB.
- Interne Verwaltungs-Deep-Links und öffentliche Kundenlinks sind getrennte Formate. Beide verwenden dieselbe QR-Engine; weder Beleg- noch Gutscheinlogik darf im Link-, Share- oder Viewer-Code dupliziert werden.

## 5. Technologiestack

### Aktueller Prototyp

- semantisches HTML5;
- CSS ohne Build-Schritt;
- modernes, browsernatives JavaScript;
- Web App Manifest;
- statische Auslieferung.

Seit PERSIST-001a speichert der Prototyp die vollständigen Einstellungen über eine zentrale, versionierte IndexedDB-Schicht. PERSIST-002 ergänzt den Katalog, PERSIST-003 die Kundenstammdaten, PERSIST-004 normale Belege, offene Zahlungen, Stornos sowie Gutschriften und PERSIST-005 Gutscheine samt Historie. Verkauf und Einlösung bestätigen Nummernstand, Beleg, Gutschein und Historie atomar. BACKUP-001 ergänzt einen vollständigen Tenant-Snapshot, eine lokal verschlüsselte `.frecka-backup`-Datei und einen atomaren Restore aller fünf Stores. BACKUP-002 trennt die validierte und verschlüsselte Vorbereitung von der ausschließlich ausdrücklich ausgelösten File-/Share-/Download-Ausgabe und verwirft veraltete Ausgabezustände bei Fehlern oder Navigation. PERSISTENCE-008 verwendet dieselbe zentrale Snapshot- und Gutschein-/Beleg-Validierung für einen read-only gelesenen, datensparsamen Diagnosebericht. PERSISTENCE-010 verwendet denselben Tenant-Snapshot für eine explizite, idempotente und atomare Reparatur ausschließlich der vier freigegebenen historischen Demo-Receipt-Identitäten; jede Kollision, Mehrdeutigkeit oder weitere Verletzung stoppt vor dem Schreiben. HARDEN-001 macht Kunden deaktivierbar statt löschbar und härtet Sicherungskennwort, Dateiname und iOS-Dateiauswahl UX-seitig. EXPORT-001 verwendet denselben geprüften Tenant-Snapshot für eine zentrale, formatneutrale Exportprojektion und sichere CSV-Dateien; der Steuerberaterweg ergänzt daraus lokal `Übersicht.csv`, Beleg-PDFs und ein einziges ZIP-Gesamtpaket, ohne neue Stores oder eigene Sammelroutinen. QR-001 ergänzt einen einzigen laufzeitbasierten QR-Service für stabile Beleg- und Gutschein-App-Links. QR-Matrizen und SVGs werden nicht gespeichert; Beleg, Gutschein und spätere Ausgabewege verwenden dieselbe API. DOCUMENT-001 ergänzt daraus reine Beleg- und Gutscheindokumentmodelle sowie echte lokale PDFs mit durchsuchbarem Text und vektoriellen QR-Codes. Bildschirmvorschau und PDF verwenden dieselbe Projektion; PDFs werden nicht persistiert. COMM-001 / QR-002 ergänzt Web-Share-Feature-Detection mit PDF-, Link- und Download-Fallbacks sowie das versionierte Public-Format `FPD/v1`. Beleg- und Gutscheindaten werden dafür ausschließlich als validierte Whitelist im Fragment eines statischen Viewer-Links transportiert; Share-Service und Viewer besitzen weder eine eigene Fachdatenstruktur noch Persistenz. UPDATE-001 ergänzt den bestehenden PWA-Updatecontroller um eine gemeinsame Einmal-Reload-Sperre für `activated` und `controllerchange`, begrenzte Fehlerzustände und eine rein sitzungsbezogene Erinnerung. UPDATE-001b ergänzt innerhalb eines ausdrücklich gestarteten Updateversuchs eine begrenzte Verifikation von Worker-, Registration- und Controllerstand, damit ein bereits vergangenes oder ausgebliebenes Lifecycle-Ereignis den Abschluss nicht blockiert. Beide Blöcke ändern weder Service-Worker-Fachdatenzugriffe noch IndexedDB. Belegentwürfe bleiben bis zu ihrem Persistenzblock ausschließlich im Arbeitsspeicher. Dieser Zwischenstand darf nicht mit der vollständigen Zielarchitektur verwechselt werden.

LICENSE-005 ergänzt die getrennte lokale Lizenzruntime: Die portable, nicht autoritative Lizenzreferenz Version 2 liegt ab MULTI-COMPANY-002 unter `settings.companies[].license`, während Geräte-ID, nicht exportierbarer P-256-Privatkey, exportierbarer Public Key, Thumbprint und optionale Token-/Zeitmetadaten ausschließlich im IndexedDB-Store `licenseRuntime` liegen. LICENSE-005 hob das Schema von 5 auf 6 an; MULTI-COMPANY-002 verschiebt nur die portable Referenz in Profil 1 und lässt Runtime, Schlüssel und Autoritätslogik unverändert. Der strikte ES256/JWS-Prüfpfad enthält keinen eingebauten Serverprüfschlüssel und erzeugt daher weder Trial-/Active-Status noch Produktsperre. LICENSE-006 bleibt bis zur realen CryptoKey-Persistenzprüfung auf iPhone/Home-Screen-PWA und Android gesperrt.

SETTINGS-001 definiert das Unternehmensfeldmodell, das seit MULTI-COMPANY-004 je Profil im selben Settings-Datensatz gilt. Optionale Geschäftsbezeichnung, verpflichtende rechtliche Person und optionaler Ansprechpartner bleiben getrennt. Historische kombinierte Straßenangaben werden nicht automatisch zerlegt; neu bearbeitete Anschriften können Straße und Hausnummer getrennt führen. BRANDING-001 macht validierte PNG-/JPEG-Logos bis 1 MB für Unternehmen und Geschäftsbereiche praktisch nutzbar. BRANDING-002 führt dafür innerhalb desselben Settings-Datensatzes ein versioniertes, unveränderliches Logo-Asset-Register ein. Aktive Zuordnungen und neue Geschäftsvorgänge speichern nur die stabile Asset-ID samt Metadaten; das Bild liegt je Version genau einmal im Register. Der zentrale Resolver liefert interner Ansicht, Dokumentvorschau, Beleg-/Gutschein-PDF und Steuerberater-PDF exakt die historische Version. Entfernen oder Ersetzen einer aktiven Zuordnung löscht keine historischen Assets. Verschlüsseltes Backup und Restore enthalten das Register vollständig; Public-QR und Exporte bleiben frei von Bildrohdaten.

SETTINGS-002 bündelt die bereits vorhandenen betrieblichen Vorgaben ohne neues Fachmodell unter **Einstellungen → Betrieb**. Zahlungsarten behalten IDs und Reihenfolge, `taxSettings.defaultRate` bleibt ausschließlich die Vorauswahl für neue Katalogeinträge, `businessAreas[].isDefault` bleibt die einzige Standardbereichsquelle und EUR die feste V1.0-Währung. Belegtexte werden nur in neue Dokument-Snapshots übernommen. Produktiv verwendete Belegnummern und die seit MULTI-COMPANY-003 getrennten Storno-/Gutschriftzähler sind in der normalen Oberfläche und im erneut gestarteten Assistenten nicht bearbeitbar.

UX-011 / UPDATE-002 bildet Benutzer und Update als reale Einstellungsbereiche ab. TSE-002 ergänzt eine reale, rein lesende TSE-Vorbereitungsseite und streng begrenzte lokale Konfigurationsmetadaten im bestehenden Settings-Datensatz. TSE ist im definierten V1.0-Betriebsmodell nicht aktiv; `fiskaly SIGN DE` bleibt der vorgesehene Anbieter einer eigenständigen späteren Erweiterung, aber weder Aktivierung noch Verbindung, Zugangsdaten, Transaktionen oder Fiskalisierung sind Bestandteil dieses Stands. Die sichtbare Vorbereitung ist weder eine allgemeine TSE-Pflicht noch eine allgemeine TSE-Befreiung. Betriebsmodell und individuelle Einordnung stehen in `docs/compliance-v1.md`, der technische Vertrag und die Abgrenzung zu Folgeblöcken in `docs/tse.md`. Die manuelle Updateprüfung verwendet dieselbe Service-Worker-Registration und denselben kontrollierten UPDATE-001b-Aktivierungspfad wie die automatische Updatekarte. BACKUP-003 ergänzt im vorhandenen Settings-Datensatz ausschließlich gerätelokale Erinnerungsmetadaten: sieben Tage ab lokaler Initialisierung beziehungsweise letzter bestätigter Sicherung und 24 Stunden nach „Später erinnern“. Erst eine tatsächlich an Share oder Download übergebene Sicherungsdatei setzt die Frist zurück. Restore ersetzt diesen lokalen Erinnerungsstatus nicht durch Metadaten einer älteren Sicherungsdatei.

BACKUP-004 erweitert die Erinnerung ohne neuen Store um genau eine lokale Intervallwahl: alle 48 Stunden, alle 5 Tage oder wöchentlich. Wöchentlich bleibt der Standard für neue und historische Daten. Intervallwechsel verändern weder letzte erfolgreiche Sicherung noch Snooze; ausschließlich eine bestätigte Share-/Download-Ausgabe startet die Frist neu. Die Speicherhilfe bleibt reine Bedieninformation ohne Cloudzugriff oder Integration.

ONBOARDING-001 nutzt ausschließlich die vorhandene Seite **Einstellungen → Hilfe & Lernen** für eine nicht blockierende, lokal verfügbare Installationshilfe. Eine datensparsame Geräteerkennung priorisiert iPhone/iPad oder Android und erkennt den Standalone-Modus; sie wird weder gespeichert noch übertragen. Beide Anleitungen bleiben manuell auswählbar. Nummerierte Schritte und lokale CSS-Piktogramme erklären Safari/Teilen/Home-Bildschirm beziehungsweise Chrome/Menü/Installation auch ohne Farbe. Die Anleitung ist unter `docs/installation.md` zusammengefasst und benötigt weder neue Laufzeitdateien noch eine Änderung der Service-Worker-Architektur.

### Verbindliche Zielbasis

- HTML5, CSS und modernes JavaScript als Webplattform;
- PWA mit Web App Manifest und Service Worker;
- IndexedDB als Hauptdatenbank für Geschäftsdaten;
- Web Crypto API für kryptografische Funktionen;
- lokal ausgelieferter, fest versionierter Nayuki-QR-Kern hinter der einzigen FRECKA-QR-Service-API;
- lokal ausgeliefertes, fest versioniertes `pdf-lib` hinter der einzigen FRECKA-Dokumenten-API;
- lokal ausgeliefertes, fest versioniertes JSZip ausschließlich hinter dem Steuerberater-Paketadapter;
- Web Share API und Compression Streams API hinter zentralen, per Feature Detection abgesicherten Services;
- statische, versionierte Programmdateien auf der Synology als Update-Quelle;
- standardisierte Browser-APIs bevorzugt vor zusätzlichen Laufzeitabhängigkeiten.

Ein Build-System, Framework, eine UI-Bibliothek oder zusätzliche Backend-Komponente wird erst eingeführt, wenn der Nutzen die zusätzliche Komplexität, Updatefläche und langfristige Wartung rechtfertigt. Die Entscheidung ist in einem ADR festzuhalten.

## 6. Offline-First-Konzept

- Nach erfolgreicher Erstinstallation müssen alle Kernabläufe ohne Internet funktionieren: App starten, Beleg erfassen und bearbeiten, lokale Stammdaten verwenden, vorhandene Belege und Gutscheine einschließlich ihrer QR-Codes anzeigen, lokale Beleg- und Gutschein-PDFs erzeugen, den lokalen Einzeldatei- und Steuerberater-ZIP-Export erzeugen sowie eine verschlüsselte Gesamtsicherung erstellen und wiederherstellen.
- Der Service Worker hält eine versionierte, in sich konsistente App-Shell aus HTML, CSS, JavaScript, Manifest und notwendigen statischen Assets vor.
- Geschäftsdaten werden nicht im Service-Worker-Cache gespeichert. Dafür ist ausschließlich die Persistenzschicht auf Basis von IndexedDB zuständig.
- Schreibvorgänge werden zuerst lokal und transaktional abgeschlossen. Die UI bestätigt einen Vorgang erst nach erfolgreicher lokaler Speicherung.
- Netzwerkfunktionen sind Zusatzfunktionen. Sie müssen einen eindeutigen Offline-, Fehler- und Wiederholungszustand besitzen.
- PDFs, QR-Matrizen und zum Teilen vorbereitete Dateien werden weiterhin ausschließlich zur Laufzeit erzeugt. Die lokale PDF-Erzeugung und der Download-Fallback bleiben offline nutzbar; native Share-Ziele und das Öffnen eines Kundenlinks auf einem zweiten Gerät hängen von Browser, Betriebssystem und erreichbarer statischer App-Adresse ab.
- Der geräteübergreifende Public Viewer lädt nur die statische App-Shell aus dem Netz. Der sichtbare Dokumentinhalt liegt im URL-Fragment, wird nicht an einen FRECKA-Server übertragen und nicht in die lokale IndexedDB des zweiten Geräts importiert.
- Web Share wird ausschließlich per Feature Detection verwendet. Fehlt Datei-Sharing, wird soweit möglich der Public-Link geteilt; fehlt auch URL-Sharing, bleibt der lokale Datei-Download als verständlicher Fallback.
- Ein Update darf einen aktiven Arbeitsablauf nicht unterbrechen. Eine neue Version wird im Hintergrund vorbereitet und erst nach Nutzerhinweis zu einem sicheren Zeitpunkt aktiviert.
- Cache-Namen, App-Version, Datenbankschema und Backupformat werden unabhängig, aber nachvollziehbar versioniert.

## 7. Datenhaltung

IndexedDB ist die verbindliche Hauptdatenbank. Einstellungen werden seit PERSIST-001a, Katalogdaten seit PERSIST-002, Kundenstammdaten seit PERSIST-003, abgeschlossene Belege einschließlich offener Zahlungen, Stornos, Gutschriften und Aktivitäten seit PERSIST-004 sowie Gutscheine einschließlich Restwerten, Referenzen, Snapshots und unveränderlich angehängter Historien seit PERSIST-005 darin gespeichert. BACKUP-001 kann diesen vollständigen mandantenbezogenen Stand verschlüsselt exportieren und nach Vollprüfung atomar wiederherstellen. EXPORT-001 liest denselben validierten Snapshot, projiziert ihn ausschließlich im Arbeitsspeicher und verändert keine gespeicherten Daten. QR-001 leitet aus stabilen Referenzen ausschließlich zur Laufzeit App-Link, QR-Matrix und SVG ab; QR-Grafiken gehören weder in IndexedDB noch in Backup oder Export. DOCUMENT-001 projiziert dieselben gespeicherten Geschäftsvorgänge im Arbeitsspeicher zu Bildschirm- und PDF-Dokumenten. COMM-001 / QR-002 erzeugt daraus eine eigenständig versionierte, datensparsame Public-Whitelist und hält sie ausschließlich im Arbeitsspeicher. Public-Payload, Share-Vorgang, Blob-URLs, QR-Matrizen und SVGs gehören nicht in IndexedDB oder Backup. PDF-Dateien werden nicht persistiert; sie entstehen nur zur Laufzeit für Ansicht, Teilen oder das ausdrücklich erzeugte Steuerberater-ZIP. Belegentwürfe folgen in einem getrennten, ausdrücklich beauftragten Persistenzblock.

MULTI-COMPANY-002 definiert Schema 9 ohne neuen Store. `settings.companies[]` ist die einzige persistierte Wahrheit für profilgebundene Einstellungen; die Produktoberfläche erzeugt und verwendet in dieser Phase weiterhin ausschließlich Profil 1. Geschäftsbereiche, Leistungsorte, Belege, Gutscheine, Rezepte und Behandlungsdatensätze referenzieren ihr Profil direkt. Kunden bleiben gemeinsam. Der strukturelle IndexedDB-Versionswechsel und die nachfolgende fachliche Sieben-Store-Migration sind technisch getrennte Transaktionen; bleibt der Prozess dazwischen stehen, erkennt jeder folgende Start den alten Settingsvertrag und wiederholt die vollständige, atomare Fachmigration. Ein inkonsistenter Bestand wird nicht teilweise geschrieben.

MULTI-COMPANY-003 behält Schema 9 bei und macht `companies[].receiptSettings.numbering` zur kanonischen Nummernkreisquelle. Je Profil, fachlichem Abschlussjahr und Typ werden getrennte nächste Sequenzen geführt. Neue, ausdrücklich konfigurierte Profile verwenden `<KÜRZEL>-JJJJ-NNNNNN`, `<KÜRZEL>-ST-JJJJ-NNNNNN` und `<KÜRZEL>-GS-JJJJ-NNNNNN`, jeweils standardmäßig ab `000001`. Profil 1 bleibt bis zur bewussten Kürzelwahl in MULTI-COMPANY-004 im kompatiblen bisherigen Format; kein Kürzel wird aus Namen oder Steuerdaten geraten. `yearPrefix` und `nextNumber` bleiben nur eine synchronisierte Kompatibilitätsprojektion für die bestehende Ein-Profil-Oberfläche. Nummer und Beleg werden in derselben IndexedDB-Readwrite-Transaktion gespeichert; Gutscheinverkaufsbelege teilen den normalen Profilkreis. Neue Korrekturen referenzieren ihren Ursprung primär über die stabile Receipt-ID und behalten die sichtbare Nummer zusätzlich für Anzeige und Export.

MULTI-COMPANY-004 behält Schema 9 bei. Die Unternehmensverwaltung arbeitet ausschließlich auf `companies[]`, `activeCompanyId` und den bereits profilgebundenen Bereichen und Orten. Ein neues Profil erhält opake IDs, ein bewusst eingegebenes Kürzel aus 2 bis 8 Großbuchstaben/Ziffern mit Buchstaben am Anfang, getrennte Zähler ab `000001` und eine eigene portable Lizenzreferenz ohne kopierte Autorität. Das bisherige Profil bleibt ohne erfundenes Kürzel im Legacy-Modus; eine spätere Kürzelwahl wirkt nur auf künftige Nummern. Profilwechsel sind bei Beleg-, Gutschein- oder Podologieentwürfen gesperrt. Settings und fachliche Ansichten bleiben auf das aktive Profil begrenzt; die gemeinsame Belegliste erhält in MULTI-COMPANY-005 einen unabhängigen Ansichtsfilter. Exporte behalten ihren bisherigen Vertrag; Kunden bleiben gemeinsam. Unternehmensprofile werden in V1 nicht physisch gelöscht. Die Architekturentscheidung steht in [ADR-0008](docs/adr/ADR-0008-unternehmensprofilverwaltung-und-aktivkontext.md).

MULTI-COMPANY-004B behält Schema 9, Lizenzreferenzen und `licenseRuntime` unverändert. Ein Zusatzprofil kann nur in den ausdrücklich erlaubten Builds `BETA-PREVIEW-002`, `BETA-PREVIEW-003`, `BETA-PREVIEW-004`, `BETA-PREVIEW-005`, `BETA-PREVIEW-006` und `BETA-PREVIEW-007` den lokalen Testzustand `betaProductiveTest` erhalten. Der echte Status bleibt `activation_required`; die zentrale Produktivprüfung akzeptiert ausschließlich `regularProductive` oder die Kombination aus gespeichertem Testzustand und erlaubter Buildkennung. Alle anderen Builds ignorieren das Flag. Tenant-Snapshot, Backup, Restore, Diagnose, Export, PDF und Public-QR erhalten es nicht. Deaktivierung sperrt nur künftige Mutationen und verändert weder Historie noch Nummernkreise. Die temporäre Entscheidung steht in [ADR-0009](docs/adr/ADR-0009-temporaere-beta-testfreigabe-fuer-zusatzprofile.md).

Der gerätelokale `licenseRuntime`-Store ist kein Geschäftsdatenstore. Er wird unabhängig von den sieben Tenant-Stores geführt und niemals in Tenant-Snapshot, Backup, Restore, Diagnose oder Export aufgenommen. Eine portable Lizenzreferenz kann keine Geräteautorisierung rekonstruieren.

Verbindliche Regeln:

- Ein vollständig neuer produktiver Mandant startet ohne Katalogpositionen, Kunden, Belege, offene Zahlungen, Korrekturen, Gutscheine, Umsätze und Logoassets. Technische Defaults, nur bewusst importierbare Onboarding-Vorlagen und eng begrenzte historische Reparaturquellen müssen im Laufzeitmodell getrennt bleiben. Persistierte Mandantendaten haben immer Vorrang und dürfen durch eine Änderung der Erststartdefaults weder gelöscht noch zurückgesetzt werden. Inventar und Übergabegate stehen in `docs/beta-handoff.md`.

- Geschäftsdaten bleiben ausschließlich lokal auf dem Endgerät, sofern der Nutzer nicht ausdrücklich Backup, Export, Teilen oder einen öffentlichen Kundenlink auslöst. FRECKA erhält dabei keine zentrale Kopie.
- Kundendaten werden niemals zentral bei FRECKA oder auf der Synology gespeichert.
- `localStorage` ist nicht für Geschäftsdaten zulässig. Es darf höchstens unkritische, leicht wiederherstellbare UI-Präferenzen enthalten.
- Datensätze besitzen stabile IDs, Erstellungs- und Änderungszeitpunkte sowie eine dokumentierte Schemaversion, soweit für Migration und Nachvollziehbarkeit erforderlich.
- Geldbeträge werden intern ohne Gleitkomma-Rundungsfehler gespeichert, vorzugsweise als ganzzahlige Cent-Beträge.
- Abgeschlossene Geschäftsvorgänge werden nicht unkontrolliert überschrieben. Korrekturen erfolgen über fachlich nachvollziehbare Folgeoperationen.
- Datenbankmigrationen müssen bestehende Daten erhalten, in Tests mit realistischen Altbeständen geprüft werden und bei Fehlern einen sicheren Wiederanlauf erlauben.
- Ein verschlüsseltes Backup umfasst Daten, Formatversion, Integritätsinformationen und die für einen kontrollierten Import nötigen Metadaten.
- Der optionale Cloudspeicher wird ausschließlich vom Kunden ausgewählt und kontrolliert. FRECKA besitzt dort kein zentrales Konto und keine eigene Kopie.
- Vor einem Import werden Entschlüsselung, Integrität, Formatversion und Kompatibilität geprüft. Ein Import darf den vorhandenen Bestand nicht ohne ausdrückliche Bestätigung ersetzen.
- Unverschlüsselte Fachexporte sind bewusste Nutzerdownloads. Kundendaten werden dabei nur für den Exporttyp „Datenexport (CSV)“ und nach ausdrücklicher Auswahl auf die im Filter referenzierten Kunden begrenzt.
- Öffentliche Fragmentlinks werden nicht als zweite Belegablage behandelt. Der Public Viewer liest sie zustandslos und darf weder Datensätze anlegen noch vorhandene Unternehmerdaten verändern.
- Die Public-Payload enthält ausschließlich den sichtbaren Dokumentinhalt. Interne IDs, Rohsnapshots, Historien, Notizen sowie nicht angezeigte Telefon- und E-Mail-Daten sind ausgeschlossen.
- Medizinische Kundendokumentangaben sind kontextgebunden: Nur das lokale Kunden-HTML/PDF eines normalen Belegs darf Rezeptdatum und Kundenpflegehinweis enthalten. Restriktive und Steuerberatermodelle, Public-Payload/Viewer, Diagnose, Logs und reguläre Exporte enthalten diese Angaben nicht; interne Behandlungsdokumentation wird niemals in ein Dokument projiziert.
- Integritätsdiagnosen verwenden ausschließlich die zentrale Snapshot-Validierung als Wahrheitsquelle. Sie lesen die sieben Tenant-Stores in einer Read-only-Transaktion und dürfen nur Prüfcode, konkrete Invariante sowie die dafür notwendigen technischen IDs, Referenzen, Belegnummern, Belegarten und Zeit-/Historienreferenzen ausgeben. Kunden-, Unternehmens-, Positions-, Betrags-, Kennwort- und Behandlungsinhalte bleiben ausgeschlossen; eine Ausgabe erfolgt erst nach bewusster Nutzeraktion.

## 8. Update-Strategie

Für die PWA dient die Synology ausschließlich als statischer Deployment- und Update-Server. Sie stellt Programmdateien und notwendige Update-Metadaten bereit; sie empfängt und speichert keine Geschäfts- oder Nutzungsdaten. Nach ADR-0003 darf dieselbe physische Synology zusätzlich technisch getrennte Mailrelay- und Lizenzdienste hosten. Auch diese Dienste dürfen keine zentrale Beleg-, Kunden- oder Katalogdatenbank bilden.

- Updates ersetzen ausschließlich Programmcode und statische Assets.
- Ein Update liest Geschäftsdaten nur lokal im Rahmen einer dokumentierten Schemamigration. Es überträgt sie nicht an den Update-Server.
- Releases sind unveränderlich, eindeutig versioniert und über ein geprüftes Manifest mit Integritätsinformationen auslieferbar. Die Herkunft und Integrität eines Updates müssen vor Aktivierung verifiziert werden.
- Die neue App-Shell wird vollständig geladen und geprüft, bevor sie aktiv wird. Unvollständige Downloads dürfen die zuletzt funktionsfähige Version nicht verdrängen.
- Der Nutzer erhält eine verständliche Information, wenn ein Update bereitsteht. Die Aktivierung erfolgt nicht mitten in einem offenen Beleg.
- Neben der automatischen Updatekarte darf eine manuelle Prüfung denselben zentralen Updatecontroller auslösen. Sie erzeugt weder einen zweiten Aktivierungspfad noch einen eigenen Reload.
- SERVICEWORKER-002 prüft bei einem Online-Start genau einmal auf einen neuen Worker und berücksichtigt bereits wartende Worker. UPDATE-001 behandelt zusätzlich einen bereits aktivierten Ersatzworker und begrenzt ausbleibende Aktivierungs- und Navigationsabschlüsse. UPDATE-001b prüft während des bewussten Aktivierungsversuchs zusätzlich den aktuellen Registration- und Controllerstand, sodass ein bereits vergangenes oder ausgebliebenes Lifecycle-Ereignis den Abschluss nicht blockiert. Alle Erfolgssignale teilen dieselbe Sperre und lösen gemeinsam höchstens einen Reload aus.
- Die ausdrücklich freigegebene automatische Aktivierung im SERVICEWORKER-002-Worker war eine einmalige Legacy-Brücke für ältere Clients ohne Update-UI. Die reale Übergangsabnahme mit 0.10.9 ist bestätigt; SERVICEWORKER-003 entfernt deshalb Konstante und Installations-Autoaktivierung in 0.10.10. Der automatisierte Release-Preflight bleibt als Regressionsschutz bestehen und verwirft jede künftige Wiedereinführung dieser Legacy-Konstante.
- Datenmigration und Codeaktivierung werden so entkoppelt, dass ein fehlgeschlagenes Update keine Geschäftsdaten löscht.
- Für jedes Release existieren Versionshinweise, ein getesteter Upgrade-Pfad und – soweit mit Datenmigrationen vereinbar – ein Wiederherstellungsplan.

## 9. Sicherheitsprinzipien

- **Datensparsamkeit:** Es werden nur Daten erhoben und gespeichert, die für den konkreten Geschäftszweck erforderlich sind.
- **Keine zentrale Datensammlung:** Kundendaten, Belege, Kataloge oder Nutzungsprofile werden nicht automatisch an FRECKA, die Synology oder Dritte übertragen. Nur eine ausdrückliche Nutzeraktion darf ausgewählte Dateien oder Links an ein vom Betriebssystem angebotenes Share-Ziel oder künftig an das getrennte Mailrelay übergeben. Das Relay darf sie ausschließlich zweckgebunden und vorübergehend für den Versand verarbeiten; FRECKA erhält keine zentrale Geschäftsdatenkopie.
- **Verschlüsselte Backups:** Backupdaten werden vor Verlassen der Anwendung mit einer etablierten, durch die Web Crypto API bereitgestellten authentifizierten Verschlüsselung geschützt. Schlüssel oder Passphrasen werden nicht gemeinsam mit dem Backup gespeichert oder an FRECKA übertragen.
- **Sichere Voreinstellungen:** Exporte, Netzwerkzugriffe und potenziell irreversible Aktionen benötigen eine klare Nutzerhandlung.
- **Integrität:** Backup- und Updateformate werden auf Manipulation, Vollständigkeit und unterstützte Versionen geprüft.
- **Public-Link-Integrität:** `FPD/v1` wird vor der Anzeige auf Format, Version, Größe, Wertebereiche und eine SHA-256-Prüfsumme geprüft. Diese Prüfsumme erkennt unbeabsichtigte Beschädigung, ist aber keine Signatur und beweist weder Herausgeber noch kryptografische Echtheit.
- **Bewusste Lesbarkeit:** Wer einen öffentlichen QR-Code oder Link besitzt, kann den darin transportierten sichtbaren Dokumentinhalt lesen und weitergeben. Diese Eigenschaft ist für den serverlosen Abruf technisch notwendig und wird nicht als Vertraulichkeit dargestellt.
- **Begrenzte Public-Payload:** `FPD/v1` erlaubt höchstens 25 Positionen, 16 KiB Rohdaten, 900 Transportbytes, 1.280 Zeichen im vollständigen Link und QR-Version 30 bei Fehlerkorrektur M. Bei Übergröße wird kein praktisch unzuverlässiger QR erzeugt; QR-loses PDF, dateibasiertes Teilen soweit möglich und lokaler Download bilden den sicheren Fallback.
- **Bewusstes Teilen:** Native Share-Aufrufe erfolgen nur aus einer echten Nutzeraktion und nach Feature Detection. FRECKA behauptet weder vorhandene Ziel-Apps noch einen erfolgreichen Versand, wenn das Betriebssystem nur den Teilen-Dialog übernommen hat.
- **Websicherheit:** Eingaben werden validiert, Ausgaben kontextgerecht kodiert und eine restriktive Content Security Policy wird angestrebt. Kein `eval`, keine dynamische Ausführung fremder Skripte und keine ungeprüften Drittinhalte.
- **Abhängigkeitssicherheit:** Externe Pakete werden sparsam eingesetzt, versioniert, geprüft und regelmäßig aktualisiert. Drittanbieter-CDNs dürfen für den Offline-Kernbetrieb nicht erforderlich sein.
- **Geheimnisse:** Zugangsdaten, Schlüssel und echte Kundendaten gehören weder in Quellcode noch in Git, Logs, Demo- oder Testdaten.
- **Löschung und Reset:** Destruktive Aktionen benennen Umfang und Folgen, verlangen Bestätigung und bieten, wo sinnvoll, vorher einen Backuphinweis.
- **Protokollierung:** Logs enthalten keine sensiblen Geschäftsdaten. Diagnosefunktionen sind lokal, begrenzt und transparent.

## 10. UX-Grundsätze

- **Mobile First:** Gestaltung und Implementierung beginnen beim Smartphone und skalieren anschließend auf größere Displays.
- Kunden werden im normalen Betrieb deaktiviert und wieder aktiviert, nicht endgültig gelöscht. Deaktivierte Kunden bleiben in historischen Belegen, Gutscheinen und Snapshots erhalten und werden für neue Vorgänge standardmäßig ausgeblendet.
- Die häufigsten Aufgaben benötigen möglichst wenige, eindeutige Schritte.
- Häufig genutzte Kernfunktionen eines Hauptmenüpunkts müssen in höchstens drei bewussten Interaktionen erreichbar sein, sofern keine fachlich oder rechtlich zwingenden Schritte entgegenstehen.
- FRECKA unterstützt bestehende Arbeitsabläufe des Betriebs, statt sie unnötig zu ersetzen.
- Primäre Aktionen sind gut erreichbar, konsistent benannt und visuell klar von sekundären oder destruktiven Aktionen getrennt.
- Die Anwendung zeigt jederzeit verständlich, ob Daten gespeichert, ein Vorgang offen, die Verbindung offline oder ein Update bereit ist.
- Teilen bietet auf unterstützten Geräten den nativen Systemdialog an. Fehlen Datei- oder Mehrfachdatei-Sharing, erklärt FRECKA den tatsächlichen Zustand und bietet Link beziehungsweise Download an, statt einzelne Ziel-Apps fest zu verdrahten oder einen Versand zu behaupten.
- Kein Kernablauf darf durch fehlendes Netz blockiert oder durch einen ungeplanten Reload verloren gehen.
- Formulare vermeiden unnötige Pflichtfelder, erhalten Eingaben bei Fehlern und verwenden passende mobile Eingabetypen.
- Touch-Ziele, Kontraste, Fokusführung, Tastaturbedienung, semantische Struktur und verständliche Beschriftungen orientieren sich mindestens an WCAG 2.2 AA.
- Sprache ist kurz, konkret und frei von technischem Jargon. Fehlermeldungen erklären Problem und nächsten sinnvollen Schritt.
- Leistungsfähigkeit ist Teil der UX: schneller Start, unmittelbares Feedback und flüssige Bedienung auch auf durchschnittlichen Geräten.
- Neue Funktionen müssen den bestehenden Hauptablauf vereinfachen oder einen nachgewiesenen Bedarf erfüllen. Zusätzliche Optionen dürfen den Standardfall nicht überladen.

## 11. Entwicklungsregeln

1. Vor der Umsetzung werden Ziel, Akzeptanzkriterien, Datenfolgen sowie Offline- und Fehlerverhalten geklärt.
2. Änderungen bleiben klein, fokussiert und leicht überprüfbar. Unabhängige Refactorings werden nicht mit Funktionsänderungen vermischt.
3. Wartbarkeit hat Vorrang vor schneller Entwicklung: klare Namen, kleine Verantwortungsbereiche, explizite Schnittstellen und möglichst wenig globale Zustände.
4. Geschäftslogik wird unabhängig von der UI implementiert und automatisiert getestet.
5. Für Persistenz, Migrationen, Backup/Restore, Updatewechsel und sicherheitskritische Pfade sind automatisierte Tests verpflichtend.
6. Jeder Fehlerfix erhält nach Möglichkeit einen Regressionstest.
7. Änderungen werden mindestens in aktuellen unterstützten mobilen Browsern geprüft; Offline-, Neustart- und Updatefälle gehören zur Abnahme relevanter Funktionen.
8. Barrierefreiheit, Ladezeit und Datensicherheit sind Definition-of-Done-Kriterien, keine nachgelagerten Aufgaben.
9. Neue Abhängigkeiten erfordern eine Begründung hinsichtlich Größe, Lizenz, Sicherheit, Offline-Fähigkeit und Wartungsstatus.
10. Öffentliche Datenstrukturen, Datenbankschemata, Backupformate und relevante Architekturentscheidungen werden dokumentiert.
11. Keine produktiven Kundendaten in Entwicklung, Tests, Screenshots oder Fehlerberichten. Testdaten sind eindeutig fiktiv.
12. Bestehende Daten werden niemals ohne geprüfte Migration verworfen. Vor riskanten Datenänderungen ist ein Wiederherstellungsweg nachzuweisen.
13. Code Reviews prüfen mindestens Korrektheit, Verständlichkeit, Tests, Offline-Verhalten, Migrationen, Sicherheit und UX-Auswirkungen.
14. Fertig bedeutet: Akzeptanzkriterien erfüllt, relevante Tests bestanden, keine bekannten Datenrisiken und Dokumentation aktualisiert.

## 12. Git-Workflow

- Die Hauptbranch bleibt jederzeit lauffähig und releasefähig.
- Arbeit erfolgt in kurzen, thematisch eindeutigen Branches. Empfohlenes Schema: `feature/<thema>`, `fix/<thema>`, `docs/<thema>` oder `chore/<thema>`.
- Commits sind klein, sicher und logisch abgeschlossen. Ein Commit verfolgt genau einen nachvollziehbaren Zweck.
- Commit-Nachrichten stehen im Imperativ und beschreiben die Wirkung, beispielsweise `Add encrypted backup format validation`.
- Keine generierten Artefakte, Zugangsdaten, lokalen Konfigurationen oder echten Geschäftsdaten committen.
- Vor dem Zusammenführen müssen relevante Tests und manuelle Kernprüfungen erfolgreich sein.
- Änderungen an Persistenz, Migration, Backup, Sicherheit oder Updateprozess benötigen ein besonders sorgfältiges Review und dokumentierte Rückwärtskompatibilität.
- Refactorings und Verhaltensänderungen werden möglichst getrennt eingecheckt.
- Releases erhalten eine eindeutige semantische Version, Versionshinweise und einen reproduzierbaren Stand. Kritische Fehler werden über einen kleinen Fix-Branch behoben, nicht durch ungeprüfte Direktänderungen.
- Nach einem vollständig geprüften, freigegebenen und zu `origin/main` gepushten Release-Commit ist `./scripts/release-beta.sh` der normale Beta-Releaseweg. Er darf Version, Fachcode, Release-Dokumentation oder Commit nicht selbst ändern und automatisiert weder Web Station noch Produktion oder Geräteabnahme.
- Die maschinenlesbare Release-Freigabe in `docs/releases/<version>.md`, der unvergebene lokale und entfernte Tag sowie die unvergebene lokale und Synology-Release-ID sind verbindliche No-Clobber-Gates. Ein bestehender Tag wird niemals verschoben, gelöscht oder mit Force aktualisiert.
- Force-Pushes auf gemeinsam genutzte oder geschützte Branches sowie das Umschreiben veröffentlichter Historie sind unzulässig.

## 13. Roadmap Version 1.0

Die Version 1.0 liefert einen kleinen, stabilen und vollständig offline nutzbaren Kern. Reihenfolge und Umfang werden an Risiken und Nutzerwert ausgerichtet.

### Fundament

- Produktnamen, unterstützte Browser und fachlichen Mindestumfang verbindlich festlegen;
- bestehende UX-Erkenntnisse konsolidieren und Zielarchitektur in klar getrennte Module überführen;
- installierbare PWA mit robuster App-Shell und kontrolliertem Service-Worker-Lebenszyklus;
- automatisierte Tests und Qualitätsprüfungen weiter ausbauen; der reproduzierbare lokale Beta-Releaseprozess ist mit RELEASE-AUTOMATION-001 etabliert, während Web-Station-Umschaltung, Geräteabnahme und Produktion manuelle Freigabegates bleiben.

### Lokale Datenbasis

- versioniertes IndexedDB-Schema und zentralen Persistenzadapter implementieren;
- Einstellungen, Geschäftsbereiche, Katalog, Kunden, Belegentwürfe und Belege dauerhaft lokal speichern;
- Transaktionen, Validierung, Datenmigrationen und Wiederanlauf nach Abbruch testen;
- sichere lokale Rücksetzung und transparente Speicherinformationen bereitstellen.

### Kernprodukt

- Belege mobil erfassen, zwischenspeichern, fortsetzen und abschließen;
- Leistungen, Produkte, Mengen, Preise, Rabatte, Steuern und Zahlungsarten nachvollziehbar behandeln;
- Kunden optional verwalten und Belegen zuordnen;
- Belegübersicht, Detailansicht und fachlich nachvollziehbare Korrekturen bereitstellen;
- die mit DOCUMENT-001 implementierte Beleg- und Gutscheinausgabe als lokale PDF auf realen Zielgeräten freigeben;
- Belege und Gutscheine über einen gemeinsamen, ausschließlich zur Laufzeit arbeitenden QR-Service zugänglich machen;
- interne Verwaltungslinks und die mit QR-002 implementierten öffentlichen `FPD/v1`-Kundenlinks über dieselbe QR-Engine ausgeben, ohne zentrale Belegablage;
- Beleg-, Gutschein- und Gutscheinverkaufsbeleg-PDFs über den zentralen Share-Service mit Web-Share-Feature-Detection und ehrlichen Link-/Download-Fallbacks bereitstellen;
- Gutschein-Grundfunktionen nur aufnehmen, wenn der vollständige und testbare v1-Ablauf klar definiert ist.

### Compliance und Betriebsmodell

- das unter `docs/compliance-v1.md` verbindlich abgegrenzte V1.0-Betriebsmodell beibehalten: lokale Beleg- und Zahlungsdokumentation, keine vollständige Kassenführung, kein Kassenbuch und kein Ersatz für Kassenbericht oder Kassensturz;
- die individuelle steuerberaterliche TSE-Einordnung ausschließlich auf diesen konkreten Einsatz beziehen; bei abweichender Nutzung oder erweitertem Funktionsumfang erneut fachlich prüfen;
- eine vollständige TSE-/DSFinV-K-Implementierung nicht automatisch als V1.0-Gate behandeln, die vorhandene neutrale Vorbereitung jedoch für einen späteren eigenständigen Produktblock erhalten;
- vor V1.0 Steuerstatus einschließlich Kleinunternehmern und steuerfreien Leistungen, Rechnungsfelder, Gutscheinsteuerlogik, Teilkorrekturen sowie GoBD-/Restore-/Aufbewahrungsgrenzen in COMPLIANCE-003 bis COMPLIANCE-006 klären;
- Lizenzierung sowie reale Geräte-, Release- und Betriebsgates weiterhin unabhängig erfüllen.

### Datensouveränität und Betrieb

- das mit BACKUP-001 implementierte versionierte, verschlüsselte Backupformat auf realen Zielgeräten freigeben;
- den mit BACKUP-001 implementierten kontrollierten Restore mit Integritäts- und Kompatibilitätsprüfung auf realen Zielgeräten abnehmen;
- vom Kunden kontrollierte Ablage ermöglichen, ohne zentralen FRECKA-Speicher;
- statische, integritätsgeprüfte Updates von der Synology mit sicherem Aktivierungszeitpunkt umsetzen;
- Offline-, Update-, Migrations-, Backup- und Restore-Szenarien auf realen Zielgeräten abnehmen.
- den für V1.0 vorgesehenen Lizenzdienst nach ADR-0004, der angenommenen ADR-0005 und dem LICENSE-004-Vertrag mit genau einem aktiven Gerät pro Lizenz, serverautorisierter Trial-/Kaufberechtigung, 24/72-Stunden-Grenzen im Trial, 30/180-Tage-Grenzen nach Kauf und kontrollierter Geräteübertragung umsetzen;
- das für V1.0 vorgesehene Mailrelay als getrennten, optionalen Versanddienst mit dem bestehenden Fallback „Teilen“ umsetzen;
- weder Lizenzdienst noch Mailrelay zur Voraussetzung für die erste statische Bereitstellung von Landingpage, Beta und App machen.

### Konsolidierte offene Produkt-/UX-Punkte aus dem Beta-Smoke-Test 0.9.1

Das Beta-GO bestätigt Stabilität und Offline-Fähigkeit des geprüften Releases. Die damals offenen Punkte Gesamtpaket, Beleg-PDFs und eindeutige Geschäftsbereichsausweisung sind inzwischen durch EXPORT-001 umgesetzt. Offen bleiben die folgenden Beobachtungen für eigene, fachlich abgegrenzte Entwicklungsblöcke; sie sind keine stillschweigende Erweiterung von `0.9.1`:
- Einzweck- und Mehrzweckgutscheine fachlich korrekt, für Kleinstunternehmen verständlich und ohne ungeprüfte Steuerautomatik erklären und abbilden. Die steuerliche Einordnung benötigt vor Umsetzung eine gesonderte fachliche Entscheidung.
- Einen direkten E-Mail-Versand für Belege und Gutscheine über die vorhandene Dokumentenprojektion und das getrennte Mailrelay vorsehen. Der lokale Teilen-/Speichern-Fallback bleibt erhalten; eine zentrale dauerhafte Belegablage entsteht nicht.
- Die Installation als Home-Screen-App ist mit ONBOARDING-001 verständlich und jederzeit auffindbar erklärt. Offen bleibt die weitergehende Verbindung mit der Ersteinrichtung: Online-Erststart, vollständig geladene App-Shell, Wiederaufnahme der Einrichtung und erkennbare Offline-Bereitschaft sollen später einen zusammenhängenden Ablauf bilden.
- Bereits dokumentierte offene UX- und Releasepunkte bleiben erhalten: Persistenz von Belegentwürfen, produktreife Manifest-/Installationsmetadaten einschließlich App-Identität und Icons, nutzergesteuerte Updateaktivierung sowie reale Zielgerätetests für Kamera-QR und native Share-Wege.

Diese Liste wird bei neuen Erkenntnissen erweitert, ohne erledigte und offene Punkte miteinander zu vermischen. Eine Priorisierung oder Zuordnung zu einer konkreten Version erfolgt erst in einem ausdrücklich freigegebenen Produktblock.

### Freigabekriterien für 1.0

Historischer Gerätenachweis: [Beta 0.11.15 – reale iPhone-/iPad-Tests](docs/releases/0.11.15.md#nachgelagerter-release--und-gerätenachweis--29-november-2026). Er gilt nicht als Abnahme der späteren COMPLIANCE-Änderungen. Die [konsolidierte Restplanung](docs/beta-handoff.md#v10-restplanung-nach-beta-01115) trennt implementierte Teilblöcke von offenen Abnahmen. Freigegebener anfänglicher V1-Plattformumfang ist iPhone/iPad; Android und direkter Mailversand folgen später. Teilen/Speichern bleibt. Android-Tests bleiben eingeplant und gelten nicht als bestanden. Keine Produktivfreigabe.

- Kernabläufe funktionieren nach Erstinstallation ohne Netzwerk;
- kein Kernablauf verliert Daten bei Reload, App-Wechsel oder kontrolliertem Update;
- Migrationen aus allen freigegebenen Vorversionen sind getestet;
- verschlüsseltes Backup und Restore sind erfolgreich auf Zielgeräten geprüft;
- die Synology empfängt keine Geschäftsdaten;
- Public Viewer und Share-Service erzeugen keine zentrale oder zusätzliche lokale Geschäftsdatenablage;
- Public-QRs innerhalb der freigegebenen Größengrenzen sowie PDF-, URL- und Download-Fallbacks sind mit realen iPhone-/iPad-Geräten geprüft; die entsprechenden Android-Gates gelten vor einer späteren Android-Freigabe;
- Kamera-Scans der maximal zugelassenen QR-Dichte und native Share-Abläufe sind auf realen Zielgeräten abgenommen; ein erfolgreicher Encoder- oder Browser-Smoke-Test allein genügt nicht;
- Sicherheits-, Datenschutz-, Barrierefreiheits- und Performanceprüfung sind abgeschlossen;
- Nutzer- und Wiederherstellungsdokumentation ist vorhanden.

## 14. Roadmap nach Version 1.0

Erweiterungen nach 1.0 werden anhand realer Nutzung priorisiert. Sie dürfen die Offline-Fähigkeit, Datenhoheit oder Einfachheit des Kernprodukts nicht aufweichen.

Mögliche Entwicklungsfelder:

- komfortablere lokale Auswertungen und Exporte;
- erweiterte Katalog-, Gutschein- und Kundenfunktionen;
- frühestens ab Version 2.x eine optionale, Ende-zu-Ende verschlüsselte Synchronisation zwischen Kundengeräten, ausschließlich mit kundeneigenem Speicher und ohne zentralen FRECKA-Datenbestand;
- verbesserte Wiederherstellung, Backuprotation und vom Kunden steuerbare Automatisierung;
- zusätzliche Ausgabe-, Druck- und Integrationswege mit klarer Einwilligung und lokaler Kontrolle;
- Mehrsprachigkeit und weitergehende Barrierefreiheit;
- branchenspezifische, modular aktivierbare Funktionen;
- weitergehende Diagnose- und Supportwerkzeuge ohne Übertragung sensibler Geschäftsdaten;
- AUTH-001 als eigener Architektur- und Produktblock für optionale Mehrbenutzernutzung, lokale Anmeldegeheimnisse, Rollen und Sitzungssperre, ohne COMM-001 nachträglich mit halber Authentifizierungslogik zu vermischen;
- eine kryptografisch signierte Echtheitsprüfung öffentlicher Dokumente nur als separater Sicherheitsblock mit geprüfter Schlüssel-, Signatur-, Rotations- und Wiederherstellungsarchitektur; SHA-256-Prüfsummen allein werden dafür niemals umgedeutet.

Für jede Erweiterung gelten vor Aufnahme in die Roadmap folgende Fragen:

1. Löst sie ein belegtes Problem der Zielgruppe?
2. Bleibt der Standardablauf einfach?
3. Funktioniert der relevante Kern weiterhin offline?
4. Bleiben Geschäftsdaten vollständig unter Kontrolle des Kunden?
5. Sind Datenmigration, Sicherheit, Wartung und Rückweg geklärt?

Eine spätere Online- oder Integrationsfunktion ist niemals Voraussetzung für den lokalen Kernbetrieb. Ein zentraler FRECKA-Kundendatenspeicher ist auch nach Version 1.0 nicht vorgesehen.
