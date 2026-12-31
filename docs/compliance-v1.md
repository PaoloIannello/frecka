# FRECKA V1.0 – Betriebsmodell und TSE-Abgrenzung

## Aktuelle Einordnung des lokalen Folgestands nach 0.11.15

Die nachstehenden Abschnitte halten die einzelnen Implementierungsschritte einschließlich ihrer damaligen Grenzen fest. Aussagen wie „folgt“, „offen“ oder „in diesem Block nicht umgesetzt“ sind auf den jeweils genannten Teilblock zu beziehen, nicht als pauschaler aktueller Implementierungsstatus. Der konsolidierte Stand steht in der [Restplanung](beta-handoff.md#v10-restplanung-nach-beta-01115): B2C-Rechnungs-/Steuerprüfung, Gutschein-Konfiguration und steuerliche Verkaufs-/Einlösungs-/Exportpfade, normale Korrekturen, bestätigte Verkaufsstornos unbenutzter Gutscheine, Restore-Verlustschutz, Writer-/Reset-Sperren und Notizhistorie sind implementiert. Das ersetzt keine fachliche oder reale Geräteabnahme.

Die [Betriebs- und Verfahrensvorlage](betriebsverfahren-v1.md) bleibt betriebsspezifisch auszufüllen und abzunehmen; Langzeitaufbewahrung und allgemeiner Änderungsnachweis sind nicht pauschal erledigt. Anfänglicher V1-Plattformumfang ist iPhone/iPad; Android und direkter Mailversand folgen später. Teilen/Speichern bleibt. Der lokale UI-Folgestand bezeichnet echte Zahlungsaufzeichnungen nicht mehr als Simulation und ersetzt pauschale TSE-Optionalitätszusagen durch einsatzbezogene Klärungshinweise. Keine TSE-Implementierung, Versionsänderung oder Produktivfreigabe.

## COMPLIANCE-006 – erster Teilblock: Restore-Verlustschutz

Vollrestore und Sicherheitsbackup sind gegen den Verlust bereits bekannter Geschäftsvorfälle und die Rücksetzung bekannter Nummernstände abgesichert. Ein inkonsistenter aktueller Fachbestand wird nicht still überschrieben. Vorhandene konsistente Fachdaten verlangen eine aktuelle ausdrücklich ausgegebene Sicherheitskopie; vorbereitet bedeutet weder ausgegeben noch nachweislich auf einem Datenträger gespeichert. Die Prüfung wird direkt vor dem Schreiben atomar wiederholt. Ein leerer Ersatzbestand enthält dagegen kein Wissen über nach dem Backup entstandene Vorgänge anderer Geräte; der erforderliche Abgleich vor Weiterarbeit und die Grenze gegenüber Synchronisation werden ausdrücklich erläutert.

Dies schließt COMPLIANCE-006 nicht insgesamt ab. Langzeitaufbewahrung, allgemeiner Änderungsnachweis und Verfahrensdokumentation bleiben offen. Kein revisionssicheres Archiv und keine pauschale GoBD- oder Produktivfreigabe. Technischer Vertrag: [Backup/Restore](backup-restore.md).

### Folgeteilblock: generische Writer und produktive Resets

Die generischen Beleg-/Gutscheinwriter erlauben keine neuen, geänderten oder entfernten abgeschlossenen Geschäftseinträge. Unveränderte Einträge sind No-ops ohne Änderung historischer Zeitstempel; leere Initialisierung bleibt möglich. Zulässige Folgevorgänge verwenden weiterhin ausschließlich ihre bestehenden dedizierten Transaktionen. Settings-, Beleg- und Gutscheinreset sind direkt in der Persistenz-API gesperrt, sobald Belege oder Gutscheine vorhanden sind; Prüfung und mögliche Löschung liegen in derselben Transaktion. Eine Entwickler-URL, Bestätigung im UI oder vermutete Demo-Herkunft umgeht die Sperre nicht. Vorhandene Rezept-/Behandlungssperren bleiben bestehen.

Keine Migration, kein neues Journal und keine Änderung bestehender Geschäftsdaten. Die inhaltliche Notizhistorie folgt im nachstehenden Teilblock. Geräteinhaber können Browserdaten außerhalb der App weiterhin verändern oder löschen; daraus folgt keine Manipulationssicherheitszusage. Vertrag und Prüfgrenzen: [Persistenz](persistence.md#compliance-006--generische-schreibpfade-und-produktive-reset-sperren).

### Folgeteilblock: nachvollziehbare Notizhistorie

Interne Belegnotizen sind nur noch ergänzbar. Neue Inhalte werden mit stabiler Notiz-/Request-ID, lokaler Speicherzeit und aktuellem Benutzer-Snapshot in der vorhandenen Belegaktivität gespeichert. Gespeicherte Einträge und Legacytexte werden nicht überschrieben; Berichtigungen erfolgen als neue Ergänzung. Wiederholung derselben Aktion ist idempotent, gleichzeitige Ergänzungen gehen nicht durch veraltete UI-Seeds verloren. Fehler erhalten den Eingabetext. Bestehende Legacytexte erhalten keine erfundenen Zeitpunkte oder Benutzer; zuvor überschriebene Inhalte können nicht rekonstruiert werden.

Backup und Restore erhalten die Historie, der bestehende Verlustschutz sperrt ihren Rückbau. PDF, QR, Public Viewer und reguläre Exporte enthalten weiterhin keine internen Notiztexte. Kein neuer Store und keine Migration. Lokaler Anzeigename und Gerätezeit sind keine Authentifizierung oder externe Zeitbestätigung. Langzeitaufbewahrung, allgemeiner Änderungsnachweis und Verfahrensdokumentation bleiben offen. Technischer Vertrag: [Notizhistorie](persistence.md#compliance-006--nachvollziehbare-interne-belegnotizen).

## COMPLIANCE-005 – bestätigte Rückzahlung eines unbenutzten Gutscheins

Dieser Folgestand öffnet ausschließlich das Verkaufsstorno eines noch nie eingelösten Gutscheins mit gespeichertem Einzweck-/Mehrzweck-Verkaufssnapshot. Der vollständige Ursprungswert muss unverbraucht vorhanden sein; frühere Einlösungen, Wertgutschriften und Korrekturen schließen diesen V1-Ablauf aus. Historische ungeklärte Verkäufe, Fehlbuchungen ohne tatsächlichen Geldfluss, Teilrückzahlungen und Einlösungsstornos bleiben gesperrt.

Der Unternehmer bestätigt die bereits vollständig erfolgte Rückzahlung ausdrücklich und gibt tatsächliches Rückzahlungsdatum sowie einen aktiven, normalen Zahlungsweg des Gutschein-Unternehmens an. FRECKA führt keine Auszahlung aus und prüft keinen Bankeingang. Betrag und Unternehmen werden aus dem gespeicherten Verkauf bestimmt. Neue ST-Nummer, Stornobeleg, Verkaufslifecycle, Gutscheinrestwert null, Gutscheinsperre und angehängte Historie werden atomar bestätigt. Originalbeträge, Steuer-, Kunden-, Unternehmens-, Branding- und Leistungsort-Snapshots bleiben unverändert. Identische Wiederholungen erzeugen weder eine zweite Rückzahlung noch einen weiteren Stornobeleg; abweichende Bestätigungen werden abgelehnt.

Beim Einzweckgutschein werden exakt die ursprünglichen Netto-/Steuerbeträge gegengebucht. Beim Mehrzweckgutschein bleibt die Ausgaberückzahlung außerhalb des steuerbaren Leistungsumsatzes. Export und Summen verwenden dafür das bestätigte tatsächliche Rückzahlungsdatum, nicht automatisch den gegebenenfalls späteren Tag der Belegausstellung. Das Dokument nennt beide Zusammenhänge; eine unbekannte Rückzahlungsuhrzeit wird nicht erfunden.

Bereits geteilte öffentliche Gutscheinlinks bleiben historische Momentaufnahmen und lassen sich ohne zentrale Datenhaltung nicht fernwiderrufen. Die Einlösesperre gilt für den aktuellen lokalen Datenbestand. Ein älterer Restore oder eine andere Gerätekopie ersetzt keine Synchronisierung und bleibt Gegenstand von COMPLIANCE-006. Neue Stornometadaten benötigen den aktualisierten App-/Viewerstand; ungeprüfte Downgrades sind keine freigegebene Kompatibilitätsstrategie. Kein Release- oder Produktiv-GO allein durch diesen Implementierungsblock.

## COMPLIANCE-005 – normale Rechnungskorrekturen (lokaler Folgestand)

Die freigegebenen V1-Regeln sind zunächst ausschließlich für normale Belege umgesetzt:

- Neue Dokumente heißen **Rechnungskorrektur** beziehungsweise **Teilkorrektur**. Historische Gutschriften, interne Typen und bestehende ST-/GS-Nummernkreise bleiben erhalten.
- Eine Teilkorrektur wählt eine Ursprungsposition und einen positiven Bruttobetrag innerhalb ihres verbleibenden Werts. Weitere Positionen können anschließend separat korrigiert werden. Freie, steuerlich nicht zugeordnete Kulanzpositionen werden nicht mehr erzeugt.
- Netto, Steuer und Brutto stammen aus dem unveränderlichen Ursprungsbeleg. Kumulative Cent-Rundung verbraucht beim letzten Rest exakt die ursprünglichen Steueranteile, auch bei gemischten Steuersätzen, Rabatten oder Kleinunternehmerbelegen. Heutige Steuereinstellungen werden nicht nachträglich angewendet.
- Vollstorno ist nur vor der ersten Korrektur möglich. Danach ist ausschließlich die Korrektur verbleibender Positionswerte erlaubt. Überkorrekturen und konkurrierende Überschreitungen werden im atomaren Schreibpfad vor dem Nummernverbrauch abgelehnt.
- Bestätigte Korrekturen mindern die offene Forderung. Eine nachträgliche Zahlung darf nur die noch offene Forderung vollständig ausgleichen. Ursprüngliche Belegbeträge werden nicht überschrieben.
- Bei bereits bezahlten Belegen lautet die Abgrenzung **Rückzahlung nicht erfasst**. Eine Korrektur kopiert keine ursprünglichen Zahlungsereignisse und bestätigt keine Auszahlung. Rückzahlungen werden in diesem Block weder ausgeführt noch als Geschäftsvorgang ergänzt. Der Korrekturbeleg allein bestätigt deshalb auch keine abschließende steuerliche Behandlung eines tatsächlichen Rückzahlungsfalls.
- Fehlt historischen Korrekturen eine verlässliche Positionszuordnung, bleibt ihr Bestand unverändert. Weitere Korrekturen dieses Ursprungs werden mit verständlicher Meldung gesperrt, statt alte Beträge automatisch zu verteilen.
- Gutscheinverkäufe und Gutscheineinlösungen bleiben im normalen Korrekturpfad gesperrt, einschließlich historischer Vorgänge mit vorhandener Gutscheinkennzeichnung. Besondere Gutschein-Korrekturen bleiben ein eigener Folgeblock.

Quelle für PDF, lokale Ansicht, Public Viewer und CSV ist derselbe gespeicherte Korrekturkontext. Keine Datenmigration, keine Schemaänderung und keine Gesamt-, Release- oder Produktivfreigabe. Ein unabhängiger Diff-Audit und reale Geräteabnahmen stehen noch aus.

**Stand:** 8. September 2026  
**Block:** COMPLIANCE-002  
**Status:** Verbindliche Produktentscheidung für das nachfolgend beschriebene V1.0-Betriebsmodell

## Entscheidungsgrundlage und Reichweite

Der vorgesehene Einsatz von FRECKA V1.0 wurde vom Nutzer mit seinem Steuerberater besprochen. Nach der mitgeteilten individuellen Einordnung benötigt FRECKA für genau diesen Einsatz keine TSE und wird darin nicht als Kasse eingeordnet. Als Begründung wurde insbesondere genannt, dass FRECKA keine Eingangsbelege als Teil einer Kassenführung ablegt und im vorgesehenen Modell lediglich der digitalen Dokumentation des Zahlungsverkehrs dient.

Diese Einordnung ist die fachliche Grundlage der V1.0-Produktentscheidung. Sie ist keine allgemeine Rechtsaussage und wird nicht auf andere Anwender, Betriebe oder Nutzungsweisen übertragen. FRECKA ersetzt keine individuelle steuerliche Prüfung. Bei einer abweichenden Nutzung, einer Funktionsänderung oder einer anderen betrieblichen Organisation ist die steuerliche Einordnung erneut mit Steuerberatung beziehungsweise Finanzverwaltung zu klären.

Die aktuelle [Orientierungshilfe des Bundesfinanzministeriums](https://www.bundesfinanzministerium.de/Content/DE/FAQ/FAQ-steuergerechtigkeit-belegpflicht.html) ist nicht rechtsverbindlich und verweist für die Entscheidung im Einzelfall auf das zuständige Finanzamt. COMPLIANCE-002 behauptet daher weder eine allgemeine TSE-Befreiung noch, dass FRECKA unabhängig von Funktionsumfang und tatsächlichem Einsatz niemals ein elektronisches Aufzeichnungssystem sein könne.

## Verbindliches V1.0-Betriebsmodell

FRECKA ist in diesem Modell:

- ein lokal arbeitendes digitales Beleg- und Dokumentationstool;
- ein Werkzeug zur strukturierten Dokumentation von Einnahmen und Zahlungsarten;
- kein Kassenbuch und keine vollständige Kassenführung;
- kein Ersatz für einen erforderlichen Kassenbericht, Kassensturz oder eine Bargeldzählung;
- kein Buchhaltungsprogramm und keine Steuerberatung;
- kein TSE-System und keine Fiskalkasse.

Die vorhandene Auswahl und Dokumentation von Zahlungsarten bleibt Teil des Produkts. COMPLIANCE-002 ändert weder Checkout, Belegabschluss noch Zahlungsarten. Die vorstehende Einordnung beschreibt ausschließlich den konkret mitgeteilten V1.0-Einsatz; aus dem vorhandenen Funktionsumfang wird keine allgemeingültige steuerliche Klassifikation abgeleitet.

## Grenze zur offenen Ladenkasse

Führt ein Anwender eine offene Ladenkasse, bleiben die dafür erforderlichen betrieblichen und steuerlichen Aufzeichnungen außerhalb von FRECKA in seiner Verantwortung. FRECKA übernimmt insbesondere nicht:

- die tatsächliche Bargeldzählung;
- den Kassensturz;
- Kassenbericht oder Kassenbuch;
- Anfangs- und Endbestand einer Bargeldkasse;
- Privatentnahmen oder Privateinlagen;
- Bargeldbewegungen außerhalb der in FRECKA dokumentierten Geschäftsvorfälle.

Die in FRECKA erzeugte Beleg- und Zahlungsdokumentation ersetzt diese getrennten Abläufe nicht. Der Anwender muss seine tatsächliche Kassenführung und die organisatorische Verbindung zu FRECKA betriebsspezifisch festlegen und dokumentieren.

## TSE-Status in V1.0

Die vorhandene TSE-002-Vorbereitung bleibt unverändert. In V1.0 gilt:

- TSE ist nicht aktiv, nicht eingerichtet und nicht verbunden;
- es findet keine Fiskalisierung statt;
- FRECKA erzeugt keine TSE-Transaktionen oder TSE-Signaturen;
- der Steuerberaterexport ist keine DSFinV-K-Ausgabe als Fiskalkassenschnittstelle;
- die sichtbare technische Vorbereitung sagt weder aus, dass jeder Betrieb eine TSE benötigt, noch dass jeder Betrieb ohne TSE arbeiten darf;
- eine spätere optionale TSE-/Fiskalfunktion ist ein eigenständiger Produkt- und Architekturblock.

Die technische Detailgrenze steht in [TSE-Vorbereitung](tse.md).

## Kurzer Produkt- und Nutzerhinweis

Für produktnahe Dokumentation gilt folgende Formulierung:

> FRECKA dokumentiert Geschäftsvorfälle und Zahlungsarten. Es ersetzt keine vollständige Kassenführung oder Buchhaltung. Welche steuerlichen Anforderungen gelten, hängt vom konkreten Betrieb und Einsatz ab und muss im Zweifel mit Steuerberatung oder Finanzverwaltung abgestimmt werden.

COMPLIANCE-002 führt daraus kein Warnbanner und keine neue Produktoberfläche ein.

## Weiterhin offene Compliance-Punkte

Die individuelle TSE-Einordnung erledigt keine der folgenden V1.0-Anforderungen:

1. **Steuerstatus:** Berechnung und Belegausgabe müssen insbesondere zur Kleinunternehmerregelung nach § 19 UStG passen.
2. **Steuerfreie Leistungen:** Steuerbefreiung und Befreiungsgrund sind noch nicht vollständig modelliert.
3. **Rechnungsangaben:** Vollständige Rechnung, Kleinbetragsrechnung und sonstiger Beleg müssen fachlich eindeutig unterschieden werden.
4. **Gutscheine:** Einzweck-/Mehrzweckgutschein und die zugehörigen steuerlichen Ereignisse sind offen.
5. **Teilkorrekturen:** Steuerliche Behandlung und Bezeichnung von Teilkorrektur beziehungsweise heutiger „Teilgutschrift“ sind offen. Eine UI-Umbenennung erfolgt nicht in diesem Block.
6. **GoBD, Restore und Aufbewahrung:** Änderungsnachweis, Restoregrenzen, Langzeitaufbewahrung und Verfahrensdokumentation bleiben eigenständige Themen.

## V1.0-Scope und Folgeblöcke

Eine vollständige TSE-/DSFinV-K-Implementierung ist für das hier definierte und individuell eingeordnete Betriebsmodell kein automatisches V1.0-Gate. Sie bleibt als späterer optionaler Entwicklungsstrang erhalten. V1.0-blockierend bleiben insbesondere korrekte Steuer-, Beleg-/Rechnungs-, Gutschein- und Teilkorrekturlogik, GoBD-/Restore-/Aufbewahrungsgrenzen, Lizenzierung sowie reale Geräte- und Releasegates.

Die nächsten Compliance-Blöcke sind:

1. **COMPLIANCE-003:** Steuerstatus, Kleinunternehmer, steuerfreie Leistungen und Rechnungsfelder.
2. **COMPLIANCE-004:** Gutscheinarten und steuerliche Behandlung.
3. **COMPLIANCE-005:** Korrekturrechnung, heutige Teilgutschrift und steuerlich korrekte Teilkorrekturen.
4. **COMPLIANCE-006:** GoBD-Änderungsnachweis, Restoregrenzen, Archivierung und Verfahrensdokumentation.

Diese Reihenfolge ist eine Dokumentationsentscheidung. Keiner der Folgeblöcke wird durch COMPLIANCE-002 implementiert oder als erledigt markiert.

## COMPLIANCE-004B – vorbereitete Gutschein-Konfiguration

Stand: 7. Dezember 2026, ausschließlich lokale technische Vorbereitung. Geplant sind Einzweck- und Mehrzweckabläufe; dieser Block aktiviert keinen davon und stellt keine steuerliche Freigabe dar.

- Optionale zentrale Quelle: `settings.companies[].voucherSettings` v1. Enthalten sind `treatment` (`unresolved`, `single-purpose`, `multi-purpose`), `taxRate`, feste `businessAreaIds`, `redemptionTerms` und `confirmedAt`. Einzweck erlaubt hier nur einen positiven bestätigten Satz; Mehrzweck und ungeklärt besitzen keinen pauschalen Satz. Keine automatische Ableitung aus Branche, Standardsteuersatz oder Steuernummer.
- Unternehmensfremde Geschäftsbereiche, unvollständige Bestätigungen und unbekannte Formatversionen werden abgewiesen. Fehlende alte Einstellungen werden nicht automatisch ergänzt oder gespeichert; der reine Resolver liefert dafür `unresolved`.
- Bei einem neuen Verkauf wird eine vorhandene bestätigte Konfiguration im bestehenden atomaren Abschluss als `voucher.configurationSnapshot` v1 festgehalten: Unternehmens-ID, Konfiguration, feste Bereichs-IDs/-Bezeichnungen und Aufzeichnungszeit. Die bestehenden Aussteller-/Steuernummern-/Orts-Snapshots bleiben die Quelle der übrigen historischen Daten. Nachträgliche Änderungen des Konfigurationssnapshots sind im Gutschein-Schreibweg gesperrt.
- Dieser Snapshot bedeutet nur `configuration-recorded`, nicht „steuerlich korrekt verarbeitet“. Ohne Snapshot lautet der ausschließlich abgeleitete Zustand `unclassified`; Altgutscheine erhalten kein neues Feld, keine Umklassifizierung und keine neue Einlösungssperre. Es gibt noch keine neue Oberfläche und keine Möglichkeit für Endnutzer, die vorbereitete Konfiguration zu aktivieren.
- Verkaufsteuer, Einlösungssteuer, Gültigkeitsdurchsetzung, Dokumenthinweise und Exporttrennung bleiben Folgeschritte. Insbesondere darf eine vorbereitete Einzweck-Konfiguration nicht als bereits funktionierender Einzweck-Steuerablauf produktiv freigegeben werden. Bestehende technische Gutscheinabläufe bleiben unverändert und erhalten dadurch keine fachliche Freigabe.
- Persistenz, vollständiger Tenant-Snapshot, Verschlüsselung und Restore transportieren die optionalen Felder über die bestehenden Wege. Kein neuer Store, keine Schemaänderung, keine automatische Migration. Keine zusätzlichen Spalten oder neue Berechnung im Export; die explizite Exportdarstellung folgt separat.

## COMPLIANCE-004C – Gutschein-Einrichtung in Einstellungen

Stand: 15. Dezember 2026, lokal vorbereitet. `Einstellungen → Gutscheine` macht ausschließlich die in 004B eingeführte Konfiguration des aktiven Unternehmens bearbeitbar. Es gibt keine zusätzliche Hauptnavigation und kein zweites Datenmodell.

- Auswahl: noch ungeklärt, Einzweck (Steuer beim Verkauf), Mehrzweck (Steuer bei Einlösung). Kein Steuersatz wird automatisch aus dem Unternehmensstandard übernommen. Nur Geschäftsbereiche desselben Unternehmens werden angeboten; Gültigkeit wird durch einzeln ausgewählte IDs festgelegt, nicht dynamisch auf zukünftige Bereiche erweitert.
- Für bestätigte Angaben sind Geschäftsbereiche, Einlösebedingungen und eine ausdrückliche fachliche Bestätigung nötig; bei Einzweck zusätzlich ein positiver Satz. Die Bestätigung ersetzt keine richtige Einordnung. Für ungeklärten Steuerstatus und Kleinunternehmer wird eine bestätigte Einrichtung dieses begrenzten Ablaufs noch nicht angeboten; der ungeklärte Zustand kann gespeichert werden.
- Speicherung erfolgt über den vorhandenen Settings-Schreibweg. Laufzeitdaten werden erst nach erfolgreichem Schreiben übernommen. Fehler erhalten Eingaben und Bestätigung; erneutes Speichern ist möglich. Während des Schreibens greifen die bestehenden Bedien-/Navigationssperren. Rücksetzen auf ungeklärt entfernt den Bestätigungszeitpunkt, nicht historische Gutschein-Snapshots.
- Die Seite kennzeichnet den Stand ausdrücklich als Vorbereitung ohne aktivierte steuerliche Verarbeitung. 004C führt weder eine Verkaufssperre bei ungeklärter Einrichtung noch neue Verkaufs-/Einlösungssteuer, Einlösebeschränkungen, Dokumentausgaben oder Exportberechnungen ein. Eine steuerliche Betriebsfreigabe folgt daraus nicht. Diese Folgeschritte müssen abgeschlossen sein, bevor die Einrichtung als nutzbarer steuerlicher Gutscheinablauf veröffentlicht wird.
- Bestehende Gutscheine, Belege und Nummern bleiben unverändert. Backup/Restore verwenden die bereits getestete zentrale Konfiguration. Keine neuen Stores, Schema-/Versions-/Service-Worker-Änderungen oder Abhängigkeiten.

## COMPLIANCE-004D – steuerlich getrennte Gutscheinverkäufe

Lokaler Zwischenstand, nicht veröffentlicht. Dieser Block ersetzt für neue Verkäufe die provisorische Steuerbehandlung; 004B/004C beschreiben die vorherigen Vorbereitungsstände.

- Ein neuer Verkauf benötigt eine gespeicherte, bestätigte Gutschein-Konfiguration des Unternehmens. Maßgeblich ist der innerhalb der Transaktion gelesene Stand, nicht ein alter Aufruferstand. Ungeklärt, nicht erlaubter Geschäftsbereich, ungeklärter Steuerstatus, Kleinunternehmer und ausländischer Unternehmenssitz werden ohne Nummernverbrauch abgewiesen. Die fachliche Einordnung bleibt eine bestätigte Eingabe, keine automatische rechtliche Prüfung.
- Begrenzter Umfang: regelbesteuerter inländischer Aussteller, Verkauf zum Nennwert, genau eine Gutscheinposition, vollständiger anfänglicher Restwert, abgeschlossene Zahlung; keine Rabatte, gemischten Belege oder Barauszahlungen. Einzweck verwendet den bestätigten positiven Satz und die bestehende Centberechnung. Mehrzweckausgabe ist nicht umsatzsteuerbar, nicht ein Leistungsumsatz mit 0 %.
- Der Verkaufsbeleg speichert `voucherSaleTaxSnapshot` v1 mit Gutscheinart, `taxableAtSale`, Wert, Satz und Centbeträgen. Bei Mehrzweck sind Satz und steuerliches Netto ausdrücklich `null`; die bestehenden numerischen Belegfelder enthalten technische Nullwerte für Netto/Steuer, aber keine Steuergruppe. Einzweck speichert reguläre Nettowerte, Steuer und Steuergruppe. Gutschein, Beleg, Historie und Nummern werden wie bisher atomar bestätigt. Persistierte Snapshot-/Betragswidersprüche werden abgewiesen; neue Steuerangaben werden nicht auf Altbelege übertragen.
- Einzweck-Verkaufsbelege verwenden die bestehende B2C-Pflichtangabenprüfung: Aussteller und Adresse, bei mehr als 250 EUR zusätzlich vollständiger Empfänger und Steuerkennung. Ausstellungs-/Übertragungsdatum wird festgehalten. Der gemeinsame Dokumentrenderer ergänzt für neue Verkaufsbelege Gutscheinart, Steuerbetrag beziehungsweise Nichtsteuerbarkeit sowie historische Einlösebedingungen und Bereichsbezeichnungen. Dafür ist der verknüpfte Gutschein-Kontext erforderlich. Keine neue PDF-/QR-Engine und keine Erweiterung des öffentlichen Payload-Formats; Größen-/Datenschutzgrenzen bleiben erhalten.
- Die Verkaufsoberfläche zeigt Einrichtung beziehungsweise Sperrgrund und eine Steuerzusammenfassung. Einrichtungshinweise aus 004C sind auf diesen Zwischenstand angepasst. Beträge und Gutscheinart werden im Writer berechnet, nicht aus UI-Steuerbeträgen übernommen.
- Schutz bis 004E: Einlösung neuer tatsächlich bei Ausgabe versteuerter Einzweckgutscheine ist ausdrücklich gesperrt, statt sie im bisherigen Ablauf ein zweites Mal zu besteuern. Neue steuerlich gekennzeichnete Gutscheine dürfen nicht außerhalb ihrer festgehaltenen Bereiche eingelöst werden. Gewöhnliches Storno/Gutschrift für neue steuerlich gekennzeichnete Gutscheinverkäufe ist bis zum besonderen Korrekturablauf ebenfalls gesperrt. Bestehende Altgutscheine ohne ausgeführten Verkaufsteuersnapshot behalten ihren bisherigen Ablauf; das ist keine nachträgliche steuerliche Freigabe.
- Offen bleiben 004E (vollständige Einlösung einschließlich Zuzahlung), 004F (vollständige Dokument-/Gutscheinausgabe und Exporttrennung), historische steuerliche Klärung und besondere Korrekturen. Der Steuerberaterexport ist noch nicht fachlich freigegeben: insbesondere müssen Mehrzweck-Geldzuflüsse von Leistungsumsätzen und deren Summen getrennt werden. Es gibt keine Gesamt-Betriebs-, Release- oder Produktivfreigabe dieses Zwischenstands. Kein neuer Store, keine Schemaänderung und keine Datenmigration.

Grundlage der Ereignistrennung: [§ 3 Abs. 14–15 UStG](https://www.gesetze-im-internet.de/ustg_1980/__3.html), ergänzend [Abschnitt 3.17 UStAE](https://ao.bundesfinanzministerium.de/usth/2024/A-Umsatzsteuergesetz/I-Steuergegenstand-und-Geltungsbereich/Paragraf-3/ae-3-17.html). Keine pauschale rechtliche Konformitätszusage für ein individuell eingerichtetes Angebot.

## COMPLIANCE-004E – Einlösung und Zuzahlung

Lokaler Zwischenstand, nicht veröffentlicht. Dieser Block ersetzt die Einlösungssperre aus 004D für neue, dort tatsächlich steuerlich verarbeitete Verkäufe; die übrigen Freigabegrenzen bleiben bestehen.

- Einzweck: Der zum Nennwert verkaufte und bereits versteuerte Gutscheinanteil erzeugt bei Einlösung keine zweite Umsatzsteuer. Nur die Zuzahlung wird neu berechnet. In diesem begrenzten Ablauf müssen sämtliche Leistungspositionen den historisch bestätigten positiven Satz des Gutscheins besitzen; andere Sätze werden abgewiesen, nicht automatisch angepasst. Keine Aussteller-/Einlöserketten, Auslandssonderfälle oder automatische Behandlung eines geänderten Unternehmenssteuerstatus.
- Mehrzweck: Die tatsächlichen Leistungspositionen werden vollständig nach ihren jeweiligen gespeicherten Sätzen besteuert, einschließlich des mit Gutschein bezahlten Anteils. Mehrere Sätze bleiben getrennt. 0 % ist weiterhin kein automatisch erkannter Befreiungsgrund.
- Die zentrale reine Einlösungsprojektion wird von Checkout und atomarem Writer verwendet. `voucherRedemptionTaxSnapshot` v1 hält Gutscheinart, Verkaufsbeleg-ID, historischen Satz, eingelösten Anteil, bereits versteuerten Bruttoanteil, neu steuerpflichtigen Bruttobetrag, Zuzahlung sowie Netto/Steuer fest. Der volle Leistungswert bleibt in `totalCents` und Positionsbrutto erhalten; bei Einzweck gilt ausdrücklich: steuerliches Netto + neue Steuer + bereits versteuerter Gutscheinanteil = voller Leistungswert. Einzige Gutscheinquelle bleiben die vorhandenen Gutscheinobjekte.
- Bei Einzweck wird die Gutscheinabdeckung für mehrere gleich besteuerte Positionen proportional mit kumulierter Cent-Rundung verteilt; die verbleibenden Positionsbeträge verwenden die gemeinsame Steuerberechnung. Vollständig gedeckte Positionen erzeugen keine neue Steuergruppe. Das ist keine nachträgliche Aufteilung oder Änderung der ursprünglichen Verkaufssteuer.
- Genau ein Gutschein; Einlösung bis zum kleineren Betrag aus Leistungswert und verfügbarem Restwert. Eine notwendige Zuzahlung muss vollständig mit genau einer aktiven regulären Zahlungsart des Unternehmens erfasst sein. Fehlende, zusätzliche oder widersprüchliche Restzahlungen sowie offene Zahlung werden abgewiesen. Die bestehenden Zahlungsarten werden nicht neu erfunden oder erweitert.
- Der normale Belegabschluss weist neue Entwürfe mit `voucherPayment` ohne atomaren Einlösungskontext vor der Nummernvergabe ab, auch wenn `voucherReference` fehlt. Bereits gespeicherte Belege bleiben über ihre stabile ID idempotent wiederholbar; der Guard klassifiziert keine Altbelege um. Regressionen prüfen beide Gutscheinarten, unveränderte Fachstores nach Abweisung und den weiterhin funktionierenden normalen beziehungsweise atomaren Abschluss.
- Historische Unternehmens-/Bereichszuordnung und Verkaufssnapshot bleiben maßgeblich, auch nach Rücksetzen der aktuellen Gutschein-Einrichtung. Steuerstatuswechsel, fremde Unternehmen, nicht erlaubte Bereiche und falsche Einzwecksätze führen zu einem Abbruch ohne Nummern-/Restwertverbrauch. Beleg, Restwert, Historie, Nummer und gegebenenfalls Behandlung bleiben in derselben vorhandenen Transaktion. Wiederholungen bleiben idempotent.
- Die gemeinsame Dokumentprojektion gibt nur die neu berechnete Steuer aus und ergänzt die ausdrückliche Abgrenzung des bereits versteuerten Anteils. PDF und öffentliche Belegansicht übernehmen den Hinweis ohne neues QR-Format oder zusätzliche öffentliche Daten. Bestehende Rechnungs-/Datenschutz- und Linkgrößengrenzen bleiben erhalten. Die bestehende konservative Empfängerprüfung orientiert sich weiterhin am gesamten Leistungswert.
- Backup/Restore transportieren und validieren den optionalen Snapshot und seine Verkaufs-/Gutschein-/Historienreferenzen über die bestehende Architektur. Kein neuer Store, keine Schemaänderung und keine Migration. Alte Gutscheine ohne tatsächlich ausgeführten Verkaufsteuersnapshot bleiben unverändert und erhalten dadurch keine nachträgliche steuerliche Freigabe.
- Gewöhnliche Korrekturen neuer steuerlich verarbeiteter Verkäufe **und Einlösungen** bleiben gesperrt, bis der besondere Gutschein-Korrekturablauf festgelegt ist; insbesondere gibt es keine automatische Wertgutschrift zurück auf den Gutschein. 004F muss die vollständige Dokument-/Exporttrennung abschließen: Bestehende Export-Gesamtsummen sind noch nicht steuerlich freigegeben und dürfen nicht als fachlich abgeschlossener Steuerberaterexport dieses Zwischenstands verwendet werden. Historische Einordnung, besondere Korrekturen und reale Geräteabnahmen bleiben offen. Keine Gesamt-, Release- oder Produktivfreigabe.

Grundlage: [§ 3 Abs. 14–15 UStG](https://www.gesetze-im-internet.de/ustg_1980/__3.html) und [Abschnitt 3.17 UStAE](https://ao.bundesfinanzministerium.de/usth/2024/A-Umsatzsteuergesetz/I-Steuergegenstand-und-Geltungsbereich/Paragraf-3/ae-3-17.html), insbesondere Einlösung/Zuzahlung beim Einzweckgutschein und Leistung bei Mehrzweckeinlösung. Keine pauschale rechtliche Freigabe individueller Einlösebedingungen.

## COMPLIANCE-004F – Dokument- und Exporttrennung

Lokaler Folgestand zu 004D/004E. Die Freigabe zur unveränderten separaten Darstellung historischer Gutscheinvorgänge ist ausdrücklich erteilt. Die [Exportdokumentation](export.md#compliance-004f--dokument--und-exporttrennung) definiert die zusätzlichen CSV-Spalten und getrennten Summenarten verbindlich.

- Steuerlich erfasste Beträge, nicht steuerbare Mehrzweckausgaben, bereits versteuerte Einzweckanteile und historisch ungeklärte Gutscheinvorgänge werden nicht mehr in einer vermischten Gesamtsumme ausgewiesen. Nur vorhandene Steuer-/Betragssnapshots werden projiziert; historische Vorgänge erhalten keine erfundene Einzweck-/Mehrzweck-Einordnung. Eindeutig auf Gutscheinbelege bezogene historische Korrekturen bleiben ebenfalls ungeklärt.
- Neue Verkaufs-/Einlösungsdokumente unterscheiden Art und Steuerereignis. Einzweck-Verkaufssteuer ist sichtbar, Mehrzweckausgabe ist kein Nullsatz, Einzweckeinlösung trennt `Leistungswert gesamt` und `Netto der Zuzahlung`. Alte Beleginhalte werden nicht umgeschrieben. Öffentliche Payload-/Datenschutzgrenzen bleiben unverändert; lange Hinweise unterliegen weiterhin den vorhandenen Linkgrößengrenzen.
- Filter gelten zum jeweiligen Ereignis und Beleg-Geschäftsbereich; ein benötigter historischer Gutschein-Kontext darf außerhalb des CSV-Ausstellungsfilters liegen, ohne zusätzliche Belegzeilen oder PDFs zu erzeugen. Eigene CSV, Steuerberater-CSV, Übersicht und ZIP verwenden dieselbe zentrale Snapshotprojektion. Keine neue Sammlung, Speicherung, Bibliothek, Migration oder Änderung der Einlösungs-/Verkaufsberechnung.
- Dieser Block erledigt die dokumentierte Exporttrennung, nicht die fachliche Aufarbeitung des historischen Bestands, besondere Gutschein-Korrekturen, COMPLIANCE-005/006 oder reale Gerätefreigaben. Keine Gesamt-, Release- oder Produktivfreigabe.

## COMPLIANCE-003 – erster Implementierungsschritt

Stand: 29. November 2026; lokal vorbereitet, nicht veröffentlicht. Dieser Schritt schließt COMPLIANCE-003 noch nicht ab und erteilt keine Rechnungs-/Produktivfreigabe.

- Der Unternehmer verantwortet den Positionssteuersatz. Der Standard in Betrieb/Assistent ist nur die Vorauswahl für neue Einträge; 0 % ist auswählbar. Eine Änderung schreibt keine bestehenden Katalogpositionen oder Belege um.
- Neue normale Belege verwenden eine gemeinsame Centberechnung. Bei Kleinunternehmerstatus bleibt der Endpreis erhalten, Netto entspricht dem Endpreis und der Steuerbetrag ist null. Der Beleg speichert den Status und den festen Hinweis „Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.“ im Steuersnapshot. Die gemeinsame Dokumentprojektion übernimmt daraus den Hinweis für PDF, Steuerberater-PDF und das bestehende Public-Format ohne neue Linkversion.
- Der Dokumentrenderer unterdrückt für diese neuen Kleinunternehmersnapshots den Umsatzsteuerausweis; er berechnet historische Beträge nicht neu. Widersprüchliche Kleinunternehmersnapshots mit positiven/negativen Steuerbeträgen werden bei der Dokumentprojektion abgewiesen. Die bisherige Centprojektion im CSV-Export bleibt unverändert und erhält die gespeicherten Nullsteuerbeträge; CSV weist noch keinen eigenen Befreiungsgrund aus.
- Ein ungeklärter Steuerstatus erlaubt die Einrichtung, verhindert aber den normalen Belegabschluss vor Nummernvergabe. Der getrennte Gutscheinverkauf bleibt in diesem Schritt unverändert und fachlich offen.
- Korrekturen übernehmen Steuer- und Belegtextsnapshot des Ursprungsbelegs unabhängig von späteren Einstellungen. Dieser Erhalt ersetzt nicht die offene fachliche Prüfung der Teilkorrekturberechnung.
- Keine Schemaänderung, automatische Datenmigration oder nachträgliche Berichtigung alter Belege. Die bestehenden portablen Snapshots transportieren das zusätzliche Belegfeld. Bereits erzeugte Releases bleiben unverändert.

Auf ausdrückliche Nutzerentscheidung wird eine manuelle Verwaltung sonstiger Befreiungsgründe erst in einer Folgeversion eingeführt. 0 % bedeutet nicht automatisch Steuerbefreiung; steuerfreie Leistungen ohne geeigneten Befreiungshinweis erhalten dadurch keine fachliche Freigabe. Grundlage des Kleinunternehmerhinweises: [§ 34a UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__34a.html).

Der nachfolgende zweite Teil ergänzt die Rechnungsangaben. Die pauschalen TSE- und Simulationstexte bleiben separate dokumentierte Prüfaufträge. Android bleibt ohne Termin offen.

## COMPLIANCE-003 – B2C-Rechnungsangaben

Produktentscheidung vom 29. November 2026: FRECKA wird durch Unternehmer für Rechnungen an Privatkunden verwendet; ein strukturiertes E-Rechnungsformat wird in diesem Umfang nicht eingeführt. Das ist keine allgemeine Aussage über B2B-/B2G-Rechnungen oder den Empfang von E-Rechnungen außerhalb FRECKA. [BMF: E-Rechnung](https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html).

Lokal vorbereiteter Standardpfad für abgeschlossene inländische B2C-Leistungen und Lieferungen, ohne Sonderfälle wie Grundstücksleistungen, Auslandsumsätze, Reverse Charge, Vorauszahlungen oder manuelle Steuerbefreiungen:

- Neue normale Belege erhalten einen unveränderlichen `invoiceSnapshot` v1: Zielgruppe `consumer`, Rechnungsform `small-amount`/`invoice`, Leistungsbeginn/-ende und Ausstellungsdatum. Kein neuer Store und keine Datenmigration.
- Bis einschließlich 250 EUR Gesamtbetrag wird standardmäßig eine Kleinbetragsrechnung vorbereitet; eine vollständige Rechnung kann bewusst gewählt werden. Über 250 EUR erzwingt der Produktpfad vollständige Empfängerangaben. Dies ist die konservative FRECKA-Abschlussregel für diesen Rechnungspfad, keine allgemeine Behauptung über jede Zahlungsquittung.
- Unternehmer/in und Unternehmensanschrift müssen vollständig sein. Für die vollständige Rechnung sind Kundenname, Straße, PLZ, Ort und eine wirksame Steuernummer oder USt-IdNr. erforderlich. Bereits vorhandene Felder/Snapshots werden wiederverwendet; es entsteht kein zweites Kundenmodell.
- „Heute“ setzt das tatsächliche lokale Datum beim Abschluss, nicht beim Öffnen des Entwurfs. Alternativ sind ein anderer Tag oder ein abgeschlossener Zeitraum wählbar. Ungültige Daten, vertauschte Grenzen und noch nicht abgeschlossene Leistungszeiträume verhindern den Abschluss. Empfänger-/Datumseingaben bleiben bei Navigation zur Kundenauswahl erhalten.
- Die Pflichtangabenprüfung läuft vor der Nummernvergabe; der Writer verlangt für jeden neuen normalen Beleg den Rechnungssnapshot und prüft Positionen, Summen und Steuergruppen gegen den maßgeblichen Unternehmenssteuerstatus. Fehlende oder widersprüchliche Angaben werden ohne Nummernverbrauch zurückgewiesen, auch bei Gutscheineinlösung. Gutscheinverkäufe behalten ihren eigenen Abschlussweg. Historische Wiederholungen werden nicht neu angelegt; Altbelege ohne diesen Snapshot werden weder umklassifiziert noch mit erfundenen Leistungsdaten ergänzt.
- Leistungsdatum/-zeitraum wird aus dem unveränderlichen Rechnungssnapshot in die gemeinsame Dokumentprojektion übernommen, unabhängig vom frei wählbaren Fußtext. PDF-Zeilenumbrüche werden ohne Fragezeichen ausgegeben. Kopieren und Verwerfen eines Entwurfs setzen die Rechnungsfelder zurück. Lokale Ansicht und PDF kennzeichnen die Rechnungsform; vollständige Rechnungen zeigen zusätzlich die Nettobeträge je Steuersatz. Korrekturen behalten den ursprünglichen Rechnungs-/Steuerkontext; ihre fachliche Teilkorrekturlogik bleibt Gegenstand von COMPLIANCE-005.
- Öffentliche QR-Belege bleiben frei von Steuerkennungen. Bei vollständigen Rechnungen tragen sie ausdrücklich den Hinweis auf eine gekürzte Belegansicht und die vollständige Rechnung als PDF vom Aussteller. `FPD/v1` und alte Links bleiben lesbar; neue mehrzeilige Rechnungsfußtexte werden für den Transport ohne Aufweichung der Kontrollzeichenvalidierung in eine Textzeile projiziert. Public-PDFs sind damit ebenfalls keine vollständigen Rechnungs-PDFs.
- `Belege.csv` ergänzt nach den bisherigen Spalten `Rechnungsform`, `Leistung von`, `Leistung bis`. Die Datumswerte sind `TT.MM.JJJJ`; Altbelege bleiben in diesen Spalten leer. Zeitraumfilter bleiben am bisherigen Belegdatum orientiert, nicht am Leistungsdatum. Bestehende Spalten und Dateisätze bleiben erhalten, aber Verbraucher mit strikt fester Spaltenanzahl müssen angepasst werden.

Grundlagen: [§ 14 UStG](https://www.gesetze-im-internet.de/ustg_1980/__14.html), [§ 33 UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__33.html), [§ 34a UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__34a.html). Es wird keine fachliche Steuerberatung, B2B-/B2G-Freigabe oder abschließende rechtliche Konformität behauptet. Unabhängiger Diff-Audit, reale Geräteprüfung und die übrigen V1.0-Gates bleiben erforderlich. Gutscheinverkaufsbelege sind nicht auf diesen normalen Rechnungspfad umgestellt.
