# Lokale Settings-, Katalog-, Kunden-, Beleg- und Gutscheinpersistenz

**Stand:** MULTI-COMPANY-004D auf Basis MULTI-COMPANY-002/003/004/004B/004C, PODOLOGY-006, LICENSE-005, TSE-002, SETTINGS-002, USER-002, PERSISTENCE-007, BACKUP-001 und EXPORT-003
**Geltungsbereich:** Kanonische verwaltbare Unternehmensprofile mit aktivem Arbeitskontext, lokaler Produktivsperre für Zusatzprofile und eng begrenzter buildgebundener Beta-Testfreigabe, profilbezogene Belegnummernkreise, vollständige FRECKA-Einstellungen, lokaler Benutzer und portable Lizenzreferenz, gerätelokale Lizenzruntime, Katalog, gemeinsame Kundenstammdaten, abgeschlossene Belege, offene Zahlungen, Stornos, Gutschriften, Gutscheine, Rezepte und Behandlungsdokumentation
**Nicht enthalten:** Entwürfe, QR-Grafiken, E-Mail-, Kamera- und Druckstatus, PDF-Dateien sowie eine dauerhafte Ablage von Backup-Dateien

## COMPLIANCE-006 – generische Schreibpfade und produktive Reset-Sperren

`writeReceipts` und `writeVouchers` sind keine alternativen Geschäftsabschlüsse. Sie dürfen ausschließlich leere Bestände initialisieren oder unveränderte gespeicherte Einträge als No-op bestätigen. Neue Einträge, Entfernung, Umordnung und jede Änderung bestehender Einträge einschließlich Zahlungsstatus, Notizen, Restwert und zusätzlicher Historie werden abgewiesen. Bestehende Spezialfehler für Korrektur-, Steuer- und Gutscheinsnapshots bleiben erhalten. Ein No-op schreibt und normalisiert den gespeicherten Bestand nicht nachträglich und ändert keinen Zeitstempel. Einträge werden vor einer möglichen Normalisierung verglichen, damit Normalisierung keine Änderung verdeckt.

Die normalen dedizierten Abschluss-, Zahlungs-, Notiz-, Korrektur- und Gutscheintransaktionen sowie der kontrollierte Vollrestore, bestehende Migrationen und die enge PERSISTENCE-010-Demoreparatur bleiben die vorgesehenen Pfade. Es gibt keine Laufzeit-Ausnahme für Testdatenbanknamen und keinen neuen Admin-Override. Historische und bewusst inkonsistente Testfixtures werden ausschließlich im Testcode in eine abgesicherte, isolierte Testdatenbank geschrieben.

`deleteSettings`, `deleteReceipts` und `deleteVouchers` prüfen Beleg- und Gutscheinbestand innerhalb derselben Readwrite-Transaktion wie die Löschung. Sobald mindestens einer dieser Bestände Einträge enthält oder seine Bestandsliste nicht sicher lesbar ist, wird der Reset mit `BUSINESS_DATA_RESET_BLOCKED` ohne Änderung abgebrochen. Das schützt auch Unternehmensprofile, Nummernkontexte und das Logoasset-Register vor dem Settingsreset. Vorhandene Rezept-/Behandlungs-Resetsperren gelten weiterhin. Die Sperre gilt direkt in der API, auch bei einer zweiten Verbindung, veraltetem UI-Zustand und ohne Entwickler-URL. Die bestehende Oberfläche zeigt den Ablehnungsgrund; die erwartete Ablehnung wird nicht als technischer Konsolenfehler protokolliert.

Der Writer-/Reset-Teilblock selbst verändert keine Notiz-Fachlogik; die nachfolgend beschriebene Ergänzung führt die nachvollziehbare Notizhistorie ein. Langzeitaufbewahrung und Verfahrensdokumentation bleiben separate Aufgaben. Schutz innerhalb der App ist kein Schutz vor direkten Eingriffen des Geräteinhabers in Browserdaten und kein revisionssicheres Archiv. Kein neues Schema oder Release.

## COMPLIANCE-006 – nachvollziehbare interne Belegnotizen

Neue Notizen werden ausschließlich über `saveReceiptNote` an die vorhandenen `activities` des gespeicherten Belegs angehängt. Es gibt keinen neuen Store und keine separate Notizliste als fachliche Quelle. Ein Eintrag trägt `type: receipt_note`, `formatVersion: 1`, eine stabile `id`, den getrimmten `note`-Inhalt (1–2000 Zeichen), `occurredAt` und `userSnapshot` mit ID/Anzeigename des zum Speicherzeitpunkt aktiven lokalen Benutzers. Zeitpunkt, Benutzer und Aktivitätsbezeichnung stammen aus der Transaktion, nicht aus frei übergebenen UI-Metadaten. Die Reihenfolge ist die atomare Anfügereihenfolge, nicht eine nachträgliche Sortierung nach einer möglicherweise verstellten Geräteuhr.

Die bestehenden Freitextfelder `note`/`internalNote` werden nicht überschrieben oder rückwirkend in datierte Ereignisse umgewandelt. `receiptNoteEntries` ist ausschließlich eine abgeleitete Lesesicht für die interne Oberfläche. Identische Legacyfelder erscheinen einmal, unterschiedliche vorhandene Inhalte bleiben beide sichtbar. Frühere Aktivitäten ohne gespeicherten Notizinhalt erlauben weder die Rekonstruktion überschriebener Texte noch die verlässliche Zuordnung von Autor/Zeitpunkt. Deshalb kennzeichnet die Oberfläche diese Angaben beim Legacytext als nicht dokumentiert.

Neue Notizen können weder bearbeitet noch gelöscht werden. Berichtigungen sind neue Ergänzungen. Eine Request-ID macht Wiederholung derselben Aktion idempotent; anderer Inhalt unter derselben ID wird abgewiesen. Zwei Verbindungen lesen und ergänzen den aktuellen Bestand innerhalb derselben Beleg-/Settings-Transaktion. Ein fehlender gespeicherter Belegbestand darf dabei nicht aus einem UI-Seed neu angelegt werden. Neue Beleg-/Gutscheinabschlüsse weisen vorgefertigte Notizereignisse und nicht leere Legacy-Notizfelder im Entwurf vor der Nummernvergabe ab; ein idempotenter Retry eines bereits gespeicherten Belegs erhält dagegen dessen bestehende Notizen. Ungültige strukturierte Notizeinträge oder doppelte Notiz-IDs werden bei Normalisierung und Snapshotvalidierung abgewiesen. Der generische Writer bleibt gesperrt.

Die Oberfläche startet mit einem leeren Ergänzungsfeld, sperrt Doppelklicks und erhält Eingabe sowie Request-ID bei einem Schreibfehler für den erneuten Versuch. Erst nach Erfolg wird das Eingabefeld geleert. Historie, Zeilenumbrüche, Benutzer und deutsche Datumsdarstellung bleiben intern sichtbar; Inhalte werden als Text ausgegeben, nicht als HTML.

Vollsnapshot, verschlüsseltes Backup und Restore übernehmen dieselben Aktivitäten. Der vorhandene Restore-Präfixschutz verhindert Entfernung oder Änderung bereits bekannter Notizeinträge; eine ältere Sicherung kann sie nicht still zurücksetzen. Belegdokument, PDF, QR-Payload, Public Viewer, Steuerberater-ZIP und Datenexport (CSV) bleiben frei von internen Notiztexten. Schema 9 und die bestehenden Beleg-/Backupformatversionen bleiben unverändert; die Einträge sind eine optionale Erweiterung des vorhandenen Aktivitätsformats, keine Datenmigration.

Benutzername und Gerätezeit sind lokale Dokumentationsangaben, keine authentifizierte Identität und kein vertrauenswürdiger externer Zeitstempel. Der Notizverlauf ersetzt weder Verfahrensdokumentation noch Langzeitarchivierung oder eine vollständige rechtliche Freigabe.

## COMPLIANCE-006 – kontrollierter Vollrestore

`inspectRestoreSafety` prüft den Kandidaten read-only gegen den aktuellen persistierten Fachbestand. Der eigentliche Vollrestore liest vor sämtlichen Puts alle sieben Fachstore-Datensätze unter seiner bestehenden Readwrite-Sperre und wiederholt den Verlustschutz. Fehlende oder abweichende abgeschlossene Vorgänge, zurückgesetzte Gutscheinbewegungen, rückläufige Profil-/Typ-/Jahreszähler und inkonsistente aktuelle Fachbestände sperren den Vorgang ohne Schreibzugriff. Gültige fortgeführte Historien und zusätzliche neue Vorgänge bleiben zulässig; ein Merge oder eine automatische Datenreparatur findet nicht statt.

Bei vorhandenem konsistentem Fachbestand ist zusätzlich eine von `confirmRestoreSafetyBackup` erzeugte, nur im Arbeitsspeicher gültige Bestätigung der ausdrücklichen Sicherheitsbackup-Ausgabe erforderlich. Auch eingerichtete Unternehmensdaten ohne Belege gelten als Fachbestand; nur unveränderte neutrale Installationsdefaults sind ausgenommen. Die Bestätigung bindet den Restore an den tatsächlich vorbereiteten Datenstand, wird nach erfolgreichem Restore verbraucht und ist weder Store noch neues Backupfeld. Reminder-Ausgabezeitpunkte und ihr Settings-Zeitstempel dürfen nach der Ausgabe fortgeschrieben werden; andere Änderungen machen die Bestätigung unbrauchbar. Der Browser kann keine tatsächliche Dateispeicherung bestätigen. Leere Ziele bleiben wiederherstellbar; bereits bekannte Nummernstände werden auch ohne verbliebene Belege nicht zurückgesetzt. Lizenzruntime, Schema und alle Fachformate bleiben unverändert. Details und verbleibende Aufbewahrungsgrenzen: [Backup/Restore](backup-restore.md).

## COMPLIANCE-005 – ergänzender Korrekturvertrag

### Verkaufsstorno unbenutzter Gutscheine

`commitVoucherSaleCancellation` verwendet denselben atomaren Gutschein-Transaktionspfad wie Verkauf und Einlösung. Die Prüfung erfolgt gegen den aktuellen gespeicherten Bestand, nicht gegen veraltete UI-Seeds. Nur bekannte steuerliche Verkaufssnapshots, noch nie verwendete Gutscheine und ausdrücklich bestätigte vollständige Rückzahlungen sind zulässig. Unternehmens-/Produktivguard, gültiges tatsächliches Rückzahlungsdatum zwischen Verkauf und Bestätigung sowie aktiver normaler Zahlungsweg werden vor Nummernvergabe geprüft.

Der neue negative ST-Beleg besitzt `receiptKind: voucher-sale-cancellation` und `voucherSaleCancellationSnapshot` Version 1 mit Gutscheinreferenz, Verkaufsbeleg-ID, unverändertem `sourceTaxSnapshot` und `refund` (`confirmed`, `amountCents`, `date`, `method`, `paymentChoiceId`). Er besitzt keine kopierte ursprüngliche Zahlung und keinen neuen positiven Zahlungszeitpunkt. Der Gutschein verweist über `cancellationReceiptId` auf den Stornobeleg; seine unveränderte Verkaufshistorie erhält genau einen positiven `cancelled`-Abgang des vollen Gutscheinwerts mit Restwert null und Stornoreferenz. Es werden weder Gutschein noch Verkaufsbeleg gelöscht. Der ursprüngliche positive Verkaufsteuersnapshot wird nicht auf dem negativen Beleg wiederverwendet, sondern als unveränderliche Herkunft im besonderen Stornokontext referenziert.

Beleg-/Gutschein-/Historien-Gegenreferenzen und die unveränderten Aussteller-/Kunden-/Steuersnapshots werden auch bei Snapshot, Backup/Restore und Export geprüft. Neue Stornobelege sind gegen generische nachträgliche Änderungen geschützt. Für den Schreibvorgang wird wie bei PERSISTENCE-007 nur das betroffene Gutscheinpaar geprüft; die globale strenge Bestandsprüfung für Backup/Restore und Export bleibt bestehen. Schema und Stores werden nicht erweitert; historische Datensätze erhalten keine automatische neue Klassifikation. Alte Anwendungsversionen sind nicht für die Verarbeitung des neuen Stornokontexts freigegeben.

### Normale Belege

Neue normale Storno-/Korrekturbelege enthalten optional `correctionSnapshot` Version 1: Ursprungs-ID, Art `full`/`partial`, Grund, positive Brutto-/Netto-/Steuer-Centwerte, Rückzahlungsabgrenzung und `allocations` mit stabiler 1-basierter Ursprungspositionsnummer und deren Centanteilen. Die Reihenfolge der abgeschlossenen Ursprungspositionen ist unveränderlich. Korrekturpositionen besitzen dieselbe `sourcePosition`, den ursprünglichen Steuersatz, Menge 1 und negative zugeordnete Beträge; sie behaupten keine Warenrückgabe oder Rezept-/Behandlungsrücknahme.

`commitReceiptCorrection` ermittelt die Restwerte aus dem aktuellen Transaktionsbestand, nicht aus einem möglicherweise veralteten UI-Seed. Netto-/Steuerreste werden kumulativ aus den gespeicherten Ursprungsanteilen abgeleitet. Nummernstand, neuer Korrekturbeleg und Lebenszyklus des Ursprungs werden weiterhin gemeinsam in der bestehenden Receipts-/Settings-Transaktion bestätigt. Bereits bestätigte Korrekturen dürfen durch den generischen Belegschreiber weder verändert noch entfernt werden. Der normale Abschluss akzeptiert keine neuen Korrekturbelege als Umgehung dieses Pfads.

Offene Forderungen werden ausschließlich aus Originalbetrag und referenzierten Korrekturen abgeleitet (`receiptOutstandingCents`), ohne zweite gespeicherte Forderungsstruktur. Der Zahlungsschreiber prüft den vollständigen verbleibenden Betrag. Korrekturen enthalten keine kopierten Zahlungsereignisse. `refundStatus` unterscheidet `not-recorded` für bereits bezahlte Ursprünge und `not-applicable` für die Minderung offener Forderungen; das ist keine Auszahlungsbuchung.

Für neue markierte Korrekturen bleibt `paymentRecordedAt` auch bei bezahltem Ursprung ausdrücklich `null`, einschließlich Normalisierung, Reload und Backup/Restore. Der Zahlungszeitpunkt des Ursprungs bleibt unverändert. Gespeicherte Steuergruppen müssen je ursprünglichem Steuersatz exakt den zugeordneten negativen Positionsanteilen entsprechen; abweichende Sätze oder Beträge sowie doppelte, fehlende oder zusätzliche Gruppen werden abgelehnt. Dabei wird keine Steuer neu aus dem Steuersatz berechnet, damit die kumulative Cent-Rundung von Teilkorrekturen erhalten bleibt. Diese Prüfungen werden nicht rückwirkend auf unmarkierte historische Belege angewendet.

Snapshot, Backup/Restore und Export transportieren das additive Objekt im bestehenden Belegdatensatz. Neue markierte Korrekturen werden gegen Beträge, Positionen, Originalsteuersätze und Ursprungsreferenz geprüft. Alte Backups ohne Marker bleiben lesbar. Historische Korrekturen ohne sichere Zuordnung werden nicht migriert; weitere Korrekturen ihres Ursprungs werden gesperrt. Schema 9 und alle Store-/Backupformatversionen bleiben unverändert. Vollstorno ohne vorherige Teilkorrektur behält die bestehende Rezeptverbrauchsfreigabe; Teil- und Restkorrekturen ändern keine Behandlungsdokumentation.

## Ausgangsfluss vor PERSIST-001a

Die einzige fachliche Laufzeitquelle ist `window.PROTOTYPE_DATA` aus `js/data.js`. `js/app.js` verwendet dafür den Alias `data`. Das Top-Level-Objekt ist nur flach eingefroren; die enthaltenen Einstellungsobjekte und Arrays werden direkt und gemeinsam mutiert.

Zentrale Einstellungsbereiche:

- `data.company`: optionale Geschäftsbezeichnung, verpflichtende rechtliche Person, optionaler Ansprechpartner, Unternehmensanschrift, Kontakt- und Steuerangaben, Website, aktive Unternehmenslogo-Referenz, eigener Änderungszeitpunkt und `useAsServiceLocation`;
- `data.logoAssets`: unveränderliches, versioniertes Register aller aktuellen und historisch referenzierten PNG-/JPEG-Logoversionen;
- `data.serviceLocations`: Liste aller Leistungsorte einschließlich n:m-Zuordnungen über `businessAreaIds`;
- `data.businessAreas`: Geschäftsbereiche einschließlich Aktivstatus, Standardbereich, `defaultServiceLocationId`, Logo-Modus und optionalem validiertem Bereichslogo;
- `data.taxSettings`: Steuerstatus, Steuersätze und Standardsteuersatz;
- `data.receiptSettings`: aktive profilinterne Nummernkreisprojektion, Belegtexte, Währung und Sprache;
- `data.paymentChoices`: Zahlungsarten, Aktivstatus und Reihenfolge;
- `data.users` und `data.userSettings.activeUserId`: genau ein aktiver mandantenbezogener Benutzer in V1.0;
- `data.license`: die portable, nicht autoritative Lizenzreferenz der Formatversion 2 des aktiven Profils; Gerätebindung und Schlüssel gehören ausschließlich in `licenseRuntime`;
- `data.tseSettings`: optionale, standardmäßig deaktivierte TSE-Vorbereitung für `fiskaly SIGN DE`, ohne Zugangsdaten oder Anbieterkommunikation;
- UI-State des Einrichtungsassistenten: bisher nicht dauerhaft gespeichert.

Die Mutationen erfolgen insbesondere über `applyCompanyForm`, `applyServiceLocationForm`, `applyBusinessAreaForm`, `saveSetupStep`, den Steuerformular-Handler sowie die Zahlungsarten-Toggle- und Sortieraktionen. Leser sind die Einstellungsansichten, der Header, der Beleg- und Gutscheinabschluss, die Dokument-Snapshot-Erzeugung sowie der Einrichtungsassistent.

Vor PERSIST-001a werden Demo-/Standardwerte aus `js/data.js` synchron geladen. Belegzähler und aktiver Geschäftsbereich werden daraus bereits vor dem ersten Rendern abgeleitet. Alle Erfolgsmeldungen erscheinen unmittelbar nach der In-Memory-Mutation; ein Reload verwirft Änderungen.

## Katalogfluss vor PERSIST-002

Die fachliche Katalogquelle besteht aus `data.categories`, den nach Geschäftsbereich gruppierten Arrays in `data.catalog` sowie `data.templateImportStatus`. `migratePrototypeCommerceModel` überführt die älteren Demo-Einträge beim Start in das zentrale UX-023/UX-024-Modell.

Kategorien und Einträge werden durch `applyCatalogCategoryForm` und `applyCatalogItemForm` angelegt oder bearbeitet. Die Katalogverwaltung aktiviert, deaktiviert und sortiert dieselben Objekte direkt. Favoriten, `needsReview`, Preis- und Steuersatzbestätigungen sind Eigenschaften der Katalogeinträge. `importBusinessTemplate` erzeugt aus Geschäftsbereich und Vorlagenschlüssel deterministische IDs und überspringt bereits vorhandene IDs; manuelle Änderungen werden dadurch nicht überschrieben. Vor PERSIST-002 gehen alle diese Änderungen bei einem Reload verloren.

## Kundenfluss vor PERSIST-003

Die einzige Kundenlaufzeitquelle ist `data.customers`. Neuanlage und Bearbeitung mutieren dieses Array beziehungsweise den darin enthaltenen Kunden direkt. Kunden werden im normalen Beleg und im Gutscheinverkauf über ihre stabile ID ausgewählt. Beim Abschluss werden Name, E-Mail und Adresse in ein neues Kunden-Snapshotobjekt kopiert; spätere Stammdatenänderungen verändern dieses Dokumentobjekt nicht.

Die bisherige Suche berücksichtigt Name, Telefon und E-Mail. PERSIST-003 ergänzt Firma und Mobilnummer sowie eine Trennzeichen-unabhängige Telefonnummernsuche, ohne einen Suchindex anzulegen. Der Kundenbelegverlauf wird weiterhin aus `data.receipts` über die Kunden-ID abgeleitet. Demo-Kennzahlen und die alten eingebetteten Demo-History-Arrays sind keine Kundenstammdaten und werden nicht persistiert.

## Belegfluss vor PERSIST-004

Normale Belege, offene Zahlungen, Stornos und Gutschriften liegen gemeinsam in `data.receipts`. Die Liste ist zugleich Laufzeitquelle für Belegübersicht, Detail, Kassenzettel, Filter, offene Zahlungen und den aus der Kunden-ID abgeleiteten Kundenverlauf. Aktivitäten liegen am jeweiligen Beleg; offene Zahlungen ergänzen `paymentEvents`. Es gibt keine Historienkopie im Kundenstore.

Vor PERSIST-004 erhöht `nextReceiptNumber` den Laufzeitzähler und `data.receiptSettings.nextNumber`, bevor ein Beleg dauerhaft gesichert ist. Normale Abschlüsse und Gutschein-Verkaufsbelege werden anschließend direkt in `data.receipts` eingefügt. Nachträgliche Zahlung und interne Notiz mutieren den Ursprungsbeleg. Storno und Gutschrift erzeugen Nummern aus der aktuellen Listenlänge, fügen ein Folgedokument hinzu und ändern Status sowie Aktivität des Ursprungs. Sämtliche Änderungen gehen bei Reload verloren; ein Schreibfehler besitzt keine fachliche Transaktionsgrenze.

Neue Belege bilden bereits `contextSnapshot` aus Unternehmen, Geschäftsbereich, Leistungsort und Branding sowie ein Kundensnapshot. Positionen enthalten Preis-, Rabatt- und Steuerinformationen. Gutscheinzahlungen referenzieren einen Gutschein über `voucherPayment.reference`; Gutscheinverkaufsbelege verwenden `voucherReference`. Vollständige Gutscheinobjekte gehören nicht zum Belegmodell.

## Gutscheinfluss vor PERSIST-005

Gutscheine und ihre Historien liegen in `data.vouchers`. Verkauf, Teil- und Voll-Einlösung, Restwert, Status, Belegreferenzen, QR-Grundlage und Dokument-Snapshots sind fachlich bereits Bestandteil dieser Laufzeitobjekte. Vor PERSIST-005 wird zwar der Verkaufs- beziehungsweise Einlösungsbeleg gespeichert, Gutschein und Historie werden danach jedoch getrennt nur im Arbeitsspeicher verändert. Ein Reload verliert den Gutscheinvorgang; ein Fehler zwischen Beleg- und Gutscheinmutation könnte einen halben fachlichen Zustand erzeugen.

## Datenfluss ab PERSIST-005

1. Die statische App-Shell zeigt einen kompakten Ladezustand.
2. `js/persistence.js` öffnet IndexedDB und liest den Settings-Datensatz.
3. Vorhandene Einstellungen werden versioniert normalisiert und in-place in die bestehenden zentralen Laufzeitobjekte übernommen; dadurch stehen die Geschäftsbereiche für die Katalogvalidierung bereit.
4. Der fachlich leere Standardkatalog wird einmal in das aktuelle Laufzeitformat überführt und als sichere Fallbackbasis erfasst. Branchenvorlagen bleiben davon getrennt und werden nur nach ausdrücklicher Auswahl importiert.
5. Der mandantenbezogene Katalogdatensatz wird gelesen, normalisiert und in-place in `data.categories`, `data.catalog` und `data.templateImportStatus` übernommen.
6. Danach wird der Kundendatensatz gelesen, normalisiert und in-place in `data.customers` übernommen.
7. Nach Bildung der sicheren Dokumentkontexte wird der Belegdatensatz gelesen, normalisiert und in-place in dasselbe `data.receipts` übernommen.
8. Danach wird der Gutscheindatensatz gelesen, normalisiert und in-place in dasselbe `data.vouchers` übernommen.
9. Fehlt ein Datensatz, bleiben für den jeweiligen Bereich die neutralen technischen beziehungsweise fachlich leeren Standardwerte aktiv. Es existiert kein Demo-Dokument, das eine produktive Nummer verbrauchen könnte.
10. Erst danach werden Belegzähler, aktiver Geschäftsbereich und UI-State abgeleitet und die Oberfläche gerendert.
11. Settings-, Katalog-, Kunden-, Beleg- und Gutscheinaktionen erzeugen jeweils eine enge Projektion ihrer bestehenden Laufzeitquelle und verwenden getrennte Stores über dieselbe serialisierte Persistenzschicht.
12. Eine Erfolgsmeldung erscheint erst nach erfolgreichem Transaktionsabschluss. Kann der Receipt- oder Voucher-Store beim Start nicht sicher gelesen werden, bleiben die betroffenen Gutscheinabschlüsse gesperrt.

UI- und Renderfunktionen greifen niemals direkt auf `indexedDB` zu. Nur `js/persistence.js` kennt die Browser-Datenbank-API.

Der Einrichtungsstart übernimmt `started` nur bei erfolgreichem Settings-Schreiben. Bei einem Schreibfehler werden der bestätigte Laufzeitstand sowie der bisherige UI-Schritt wiederhergestellt; die Ausgangsseite zeigt eine Fehlermeldung und ermöglicht den erneuten Versuch. Die Nummernvorschau im Assistenten und in seiner Zusammenfassung verwendet dieselbe rein lesende Kandidatenberechnung wie die tatsächliche Vergabe (`previewReceiptNumber`): fachliches Datum, Profil, Start-/Jahreszähler, höchste vorhandene Nummer und Kollisionen. Die Anzeige verwendet wie der normale Abschluss das lokale deutsche Tagesdatum. Nur der bestehende atomare Belegabschluss erhöht anschließend den Zähler; Vorschau und Testbeleg reservieren keine Nummer und ändern keine historischen Dokumente. Parallel oder nach der Vorschau abgeschlossene Belege können den späteren Kandidaten selbstverständlich verändern.

ONBOARDING-005A sichert die Geschäftsbereichsanlage einschließlich optionaler Branchenvorlage ab: Der vorhandene `writeSettings(record, catalogRecord)`-Pfad schreibt hierfür Settings und Katalog in derselben IndexedDB-Transaktion. Ein Fehler beim Settings- oder Katalog-Put bricht die gesamte Transaktion ab; es gibt keine nachträgliche kompensierende Schreiboperation. Die Oberfläche stellt Geschäftsbereiche, Leistungsorte, Katalogeinträge, Kategorien und Vorlagenstatus aus dem Zustand vor der Mutation wieder her und erhält den geöffneten Auswahldialog für einen erneuten Versuch. Andere Settings- und Katalogschreibpfade bleiben getrennt wie bisher. Schema 9 und die Backupformate ändern sich nicht.

Neue Unternehmensprofile verwenden für Belegtexte, Sprache/Währung, Zahlungsarten und Steuersatzkonfiguration ausschließlich die beim Laden von `js/persistence.js` gesicherten bestehenden Installationsdefaults aus `js/data.js`. Die Sicherung erfolgt vor der Umwandlung dieser Daten in die veränderliche App-Laufzeitprojektion. Individuelle Werte eines aktiven Unternehmens bestimmen damit keine neuen Profile. Bestehende Profile, Nummernkreise, Lizenzreferenzen und Beta-Grenzen bleiben unverändert; insbesondere wird keine nachträgliche Bereinigung bereits angelegter Profile durchgeführt.

MULTI-COMPANY-002 setzt vor dem fachlichen Laden eine zentrale Profilgrenze. Ein Schema-8-Datensatz wird beim ersten Schema-9-Start vollständig gelesen, zu genau einem Profil 1 migriert und in einer gemeinsamen Readwrite-Transaktion validiert. Erst danach werden die bestehenden Ein-Unternehmens-Laufzeitobjekte aus dem kanonischen Profil befüllt. Nicht enumerable Kompatibilitätszugriffe wie `settings.company` sind ausschließlich Laufzeitadapter für vorhandenen UI-Code; sie werden weder serialisiert noch als zweite persistierte Wahrheit gespeichert.

MULTI-COMPANY-004 lädt diese Laufzeitobjekte aus dem per `activeCompanyId` gewählten Profil. Beim Speichern werden nur dieses Profil sowie dessen Geschäftsbereiche, Leistungsorte und Vorlagen aktualisiert; fremde Profile und Zuordnungen bleiben erhalten. Neue Profile werden im selben Settings-Datensatz mit opaken IDs, explizitem sicherem Belegkürzel, eigenen Defaults und Nummernkreisen angelegt. Ein Zusatzprofil wird lokal als `activation_required` behandelt und kann bis zum späteren Lizenz-Multi-Binding nicht produktiv schreiben. Schema und Storestruktur bleiben unverändert.

MULTI-COMPANY-004C ergänzt darauf ausschließlich den schnellen Headerwechsel. Die UI verwendet für Unternehmen denselben persistierenden `activeCompanyId`-Wechsel wie die Einstellungen und für den Geschäftsbereich weiterhin den vorhandenen Laufzeitzustand. Angeboten werden nur aktive Bereiche des gewählten Profils. Overlayzustand, Fokus und geöffnete Auswahl werden nicht gespeichert; Backup-, Restore- und Exportformate bleiben unverändert.

MULTI-COMPANY-004B behält Schema 9 und alle Stores unverändert. Ein Zusatzprofil kann in den ausdrücklich erlaubten Builds `BETA-PREVIEW-002`, `BETA-PREVIEW-003`, `BETA-PREVIEW-004`, `BETA-PREVIEW-005`, `BETA-PREVIEW-006` und `BETA-PREVIEW-007` den lokalen Profilzustand `betaProductiveTest` Version 1 erhalten (`enabled`, `updatedAt`). Der zentrale Status bleibt `activation_required`; nur die kombinierte Prüfung aus gespeichertem Profilzustand und erlaubter kanonischer Buildkennung öffnet denselben bestehenden Write-Guard. Danach gelten ohne Sonderpfad alle atomaren Nummern-, Beleg-, Gutschein-, Korrektur- und Podologieprüfungen. Profil 1 verwendet den Zustand nicht. Alle anderen Builds ignorieren ihn. Die portable Snapshot-Projektion entfernt das Feld vor Backup, Restore, Diagnose und Export; dadurch bleibt es installationslokaler Testzustand und keine zweite Lizenzstruktur. Details: [ADR-0009](adr/ADR-0009-temporaere-beta-testfreigabe-fuer-zusatzprofile.md).

BETA-HANDOFF-001 trennt den produktiven Erststart zusätzlich von der historischen Reparaturquelle: aktive Laufzeitarrays enthalten keine Katalogpositionen, Kunden, Belege, offenen Zahlungen, Korrekturen, Gutscheine, Umsätze oder Logoassets. Genau ein neutraler Geschäftsbereich und Leistungsort halten nur die Settings-Invariante erfüllbar. Die vier kanonischen PERSISTENCE-010-Paare liegen in eigenen, inaktiven Feldern und werden von normalen Snapshot-, Backup- und Exportprojektionen nicht erfasst. Persistierte Mandantendaten haben unverändert Vorrang.

## Datenbankvertrag

MULTI-COMPANY-005 ergänzt ausschließlich `receiptCompanyFilter` im App-UI-State. Der Filter liest dieselbe gemeinsame `data.receipts`-Quelle und verändert keinen Store. `activeCompanyId`, aktiver Geschäftsbereich, Entwürfe, Schreibguards und profilbezogene Zähler bleiben unabhängig. Such-/Statusfilter und chronologische Sortierung gelten innerhalb der sichtbaren Menge; gleiche Nummern bleiben über stabile Receipt-IDs getrennt. Snapshotbasierte Ausstellerdaten bleiben historisch. Backup/Restore, Export und Public Viewer enthalten keinen Ansichtsfilter. Details: [ADR-0008](adr/ADR-0008-unternehmensprofilverwaltung-und-aktivkontext.md).

- Datenbankname: `frecka`
- Datenbankschema-Version: `9` (MULTI-COMPANY-002)
- Object Stores: `settings`, `catalog`, `customers`, `receipts`, `vouchers`, `prescriptions`, `treatmentRecords` und `licenseRuntime`
- Key Path der sieben Tenant-Stores: `tenantId`; Key Path von `licenseRuntime`: `localTenantId`
- Standardschlüssel/Instanz: `local-default`
- Einstellungsformat-Version: `2`; Unternehmensprofilformat-Version: `1`
- Katalogformat-Version: `1`
- Kundenformat-Version: `1`
- Belegformat-Version: `1`
- Gutscheinformat-Version: `1`
- Rezeptformat-Version: `1`
- Behandlungsdokumentationsformat-Version: `1`

PODOLOGY-001 ergänzt bei 6→7 ausschließlich den leeren `prescriptions`-Store samt leeren Datensätzen für bestehende Settings-Mandanten und die aktuelle Instanz. Die Versionchange-Transaktion verändert keine bisherigen Store-Datensätze; ein Abbruch rollt das Upgrade zurück. Die bestehende historische Settingsnormalisierung ergänzt anschließend je Geschäftsbereich die fehlende Capability mit `false`. Details, Datenschutz und Grenzen: [Rezeptverwaltung](prescriptions.md).

PODOLOGY-002 erhöht weder Schema noch Rezept- oder Belegformat. Ein optionaler, strikt validierter `prescriptionAssignment`-Snapshot liegt ausschließlich am abgeschlossenen normalen Ursprungsbeleg. Der verwendete Receipt-Writer liest Settings, Kunde, Rezept und aktuellen Belegbestand in derselben Readwrite-Transaktion erneut und schreibt weiterhin nur Settings/Nummernstand und das Receipt-Aggregat. Verfügbarkeit und Status werden aus den stabilen Ursprungsbelegen sowie eindeutig referenzierten Vollstornos abgeleitet; es gibt keinen persistierten Zähler und kein Nutzungsjournal. Alte Belege ohne Zuordnung bleiben gültig.

PODOLOGY-003 hebt das Schema von 7 auf 8 und ergänzt ausschließlich den mandantenbezogenen Store `treatmentRecords`. Die Migration legt für die aktuelle Instanz und jeden vorhandenen Settings-Mandanten einen leeren Datensatz an; die sieben bisher vorhandenen Stores einschließlich `licenseRuntime` bleiben bytegleich. Ein Behandlungsdatensatz referenziert genau einen normalen Ursprungsbeleg, Kunden, Geschäftsbereich und aktiven Benutzer sowie optional das zugeordnete Rezept. Er enthält unveränderliche Kunden-, Geschäftsbereichs-, Benutzer- und optionale Rezept-Snapshots. Pro Beleg ist höchstens ein Datensatz zulässig.

Der bestehende Receipt-Writer liest und schreibt Settings/Nummernstand, Belege, Rezepte und Behandlungsdokumentation in derselben Readwrite-Transaktion. Das gilt auch für einen normalen Beleg mit Gutscheinzahlung. Nur wenn interne Dokumentation oder Kundenpflegehinweis nach dem Trimmen Inhalt besitzen, wird ein Datensatz erzeugt; ein Gutscheinverkaufsbeleg erzeugt niemals einen. Fehler, veraltete Referenzen, doppelte Belegzuordnungen oder ein beschädigter Store brechen die gesamte Transaktion einschließlich Belegnummer ab. Vorlagen für beide Textarten sind Teil des zentralen Settings-Datensatzes und keine zweite Fachstruktur. Details: [Behandlungsdokumentation](treatment-documentation.md).

Das Upgrade von Schema-Version 4 auf 5 legt ausschließlich den neuen `vouchers`-Store an. LICENSE-005 hebt anschließend von 5 auf 6 an und ergänzt ausschließlich `licenseRuntime` mit `localTenantId` als Schlüssel; alle fünf bisherigen Stores und Datensätze bleiben unverändert. Die älteren Upgradepfade ergänzen weiterhin alle später hinzugekommenen Stores. Es werden dabei keine Demo-Geschäftsdaten ungefragt geschrieben. Datenbankschema- und Datenformatversionen werden unabhängig versioniert.

MULTI-COMPANY-002 hebt 8→9 ohne neuen Store an. `companies[]` wird im Settings-Datensatz kanonisch; MULTI-COMPANY-004 verwaltet mehrere vollständig referenzierte Profile in der Produktoberfläche. `activeCompanyId` muss immer auf genau einen vorhandenen Eintrag zeigen und wird persistent als zentraler Arbeitskontext verwendet. Die stabile Profil-1-ID wird für den vorhandenen lokalen Namespace deterministisch als opake Referenz erzeugt. Unternehmensidentität, Anschrift/Kontakt, Brandingreferenz, `taxSettings`, `receiptSettings` samt Nummernstand, `paymentChoices`, `tseSettings`, portable `license`-Referenz und `setup` liegen ausschließlich im Profil. Benutzer, Logo-Asset-Register, Behandlungsvorlagen und Backup-Erinnerung bleiben auf Installationsebene; Geschäftsbereiche und Leistungsorte liegen ebenfalls im gemeinsamen Settings-Datensatz, tragen aber zwingend eine direkte `companyId` und werden nur im aktiven Profil bearbeitet.

Die IndexedDB-`versionchange`-Transaktion und die fachliche Datenmigration sind technisch zwei Transaktionen. Deshalb ist der Zwischenzustand „IDB-Version 9 mit Settingsformat 1“ ausdrücklich wiederanlauffähig: Jeder Datenbankstart prüft ihn erneut. Die Fachmigration liest alle sieben Tenant-Stores und schreibt Settings, Belege, Gutscheine, Rezepte und Behandlungen ausschließlich in einer gemeinsamen Readwrite-Transaktion. Kunden, Katalog und `licenseRuntime` bleiben bytegleich. Abbruch oder Browserende vor `transaction.oncomplete` hinterlassen keine Teilmigration; inkonsistente oder mehrdeutige Referenzen stoppen `fail closed`. Ein kanonischer Schema-9-Datensatz ohne gültige `companyId` erhält keinen Profil-1-Fallback.

Die zentrale Persistenzschicht verwendet `exportTenantSnapshot`, `validateTenantSnapshot` und `restoreTenantSnapshot`. Seit PODOLOGY-003 lesen Snapshot und Integritätsdiagnose alle sieben Fachstores konsistent; Restore ersetzt sie nach vollständiger Vorabprüfung in einer einzigen Readwrite-Transaktion. Auch der Kandidat der historischen Vierer-Reparatur enthält Rezept- und Behandlungsstore, schreibt aber weiterhin ausschließlich zulässige historische Receipts. `licenseRuntime` bleibt ausgeschlossen. Das verschlüsselte Dateiformat und der Ablauf sind in [Backup/Restore](backup-restore.md) beschrieben.

EXPORT-001 verändert das Datenbankschema ebenfalls nicht. Der fachliche Export ruft dieselbe Funktion `exportTenantSnapshot` auf und übergibt den validierten Snapshot an die reine Projektion in `js/export.js`. Das Exportmodul öffnet keine Datenbank, liest keine UI-Listen und schreibt keine Daten. Der CSV-Vertrag und die Datenschutzgrenzen sind in `docs/export.md` dokumentiert.

QR-001 verändert das Datenbankschema ebenfalls nicht. Beleg-IDs und Gutschein-QR-Referenzen werden aus den vorhandenen Laufzeitobjekten gelesen; `js/qr.js` leitet daraus ausschließlich zur Laufzeit App-Link, QR-Matrix und SVG ab. Der QR-Service öffnet keine Datenbank und schreibt weder Bilddaten noch eine zweite Referenzstruktur. Der QR-Vertrag steht in `docs/qr.md`.

Der Settings-Datensatz enthält ausschließlich:

- `formatVersion`, `tenantId`, `updatedAt`;
- `users` mit genau einem aktiven, versionierten und mandantenbezogenen Benutzer sowie `activeUserId` als stabile Referenz;
- `logoAssets` als gemeinsames unveränderliches Asset-Register;
- `companies` mit mindestens einem vollständig referenzierten Profil aus `id`, `formatVersion`, `company`, `taxSettings`, `receiptSettings`, `paymentChoices`, `tseSettings`, portabler `license`-Referenz und `setup` sowie eine passende `activeCompanyId`; die Produktoberfläche kann weitere Profile mit eigenem Kürzel anlegen und kontrolliert wechseln. Ausschließlich im Beta-Build darf ein Zusatzprofil zusätzlich den lokalen, nicht portablen Testzustand `betaProductiveTest` tragen;
- `serviceLocations` als Liste mit direkter `companyId`;
- `businessAreas` einschließlich direkter `companyId`, Aktivstatus, Standardbereich und Standard-Leistungsort;
- `treatmentTemplates` als über den Geschäftsbereich eindeutig ableitbare gemeinsame Vorlagen;
- `backupReminder` mit Formatversion, genau einer Intervallwahl (`48-hours`, `5-days` oder `weekly`), lokalem Fristbeginn, Zeitpunkt der letzten bestätigten Sicherung und optionalem 24-Stunden-Snooze;
- keine zweite globale Kopie der im Profil liegenden Einstellungen.

Der Datensatz im Store `licenseRuntime` besitzt Formatversion 1 und enthält ausschließlich die gerätelokale Lizenzruntime gemäß LICENSE-004: lokale Tenant- und Lizenzreferenz, optionale Serverreferenz, opake Geräte-ID, privater und öffentlicher P-256-`CryptoKey`, Public-Key-Thumbprint sowie optionale signierte Token-, Validierungs-, Zeitanker-, Bindungs- und Entitlementprojektionen. Der Initialzustand enthält weder Token noch Trial-/Active-Status oder wirksame Entitlements und meldet intern höchstens `activation_required`. Private Schlüssel sind nicht exportierbar. Dieser Store wird niemals in den Sieben-Fachstore-Tenant-Snapshot, Backup, Restore, Export oder die lokale Integritätsdiagnose aufgenommen. MULTI-COMPANY-002 verschiebt nur die portable Lizenzreferenz in Profil 1; MULTI-COMPANY-004 erzeugt für Zusatzprofile lediglich eine eigene portable Referenz und sperrt deren produktive Mutationen lokal. MULTI-COMPANY-004B verändert diesen Store nicht und wertet die Testfreigabe ausdrücklich nicht als Runtime-Binding oder Autorität. Mehrere Runtime-Bindings entstehen dadurch nicht.

BACKUP-003 verändert weder Datenbankschema noch Settings-Formatversion. Fehlen die Reminder-Metadaten bei Erstinstallation oder historischem Bestand, wird lokal der Zeitpunkt der ersten kompatiblen Initialisierung als Fristbeginn gespeichert; dadurch erscheint keine sofortige Erinnerung. Der Status enthält keine personenbezogenen Daten. Beim atomaren Restore werden Unternehmen und alle fachlichen Stores aus der Sicherung übernommen, `backupReminder` bleibt jedoch vom aktuellen Gerät erhalten. Eine alte Sicherungsdatei kann damit weder die Wochenfrist fälschlich zurücksetzen noch einen lokalen Snooze überschreiben.

BACKUP-004 ergänzt dasselbe Objekt additiv um `interval`; fehlende oder ungültige historische Werte normalisieren auf `weekly`. Ein Wechsel verändert weder `baselineAt` noch `lastSuccessfulAt` oder `snoozedUntil`. Beim Restore wird die gesicherte Intervallwahl als Einstellung übernommen, während diese drei operativen Zeitfelder vom aktuellen Gerät erhalten bleiben. Restore gilt dadurch weiterhin nicht als erfolgreiche Sicherung und kann einen laufenden Snooze nicht umgehen.

SETTINGS-001 speichert genau ein optionales Unternehmenslogo im bestehenden Settings-Datensatz. BRANDING-001 verwendet dieselbe Validierung zusätzlich für optionale Geschäftsbereichslogos. BRANDING-002 normalisiert die vollständigen Bilddaten zu `logoAssets[]` mit `formatVersion`, stabiler opaker `assetId`, MIME-Type, Dateiname, Bytegröße, Erstellzeitpunkt und Data-URL. Zulässig sind weiterhin ausschließlich anhand MIME-Type und Dateisignatur geprüfte PNG- und JPEG-Daten bis 1 MiB. Unternehmens- und Geschäftsbereichseinstellung zeigen nur über eine versionierte Metadatenreferenz auf `assetId`. Ein identischer Bildinhalt verwendet nach Möglichkeit das vorhandene Asset; neuer Inhalt erhält eine neue ID. Gewöhnliche Settings-Schreibvorgänge vereinigen das vorhandene Register mit neuen Assets und lehnen eine abweichende Neubelegung derselben ID ab. Entfernen betrifft nur die aktive Zuordnung; es gibt keine automatische Löschung historischer oder unreferenzierter Assets.

Der zentrale Resolver `resolveLogoAsset(assetId)` prüft das gefundene Asset erneut und liefert eine isolierte Kopie. Fehlende oder beschädigte Einträge liefern `null` und damit den bestehenden Textfallback. Geschäftsvorgänge enthalten weiterhin ausschließlich Asset-ID, Quelle und neutrale Metadaten, niemals die Data-URL. Vor BRANDING-002 erzeugte Dokumente ohne rekonstruierbare Asset-ID werden nicht migriert und nicht mit einem aktuellen Logo nachgerüstet.

SETTINGS-002 führt keinen neuen Store ein. Die Seite **Betrieb** bearbeitet die profilgebundenen `taxSettings`, `receiptSettings` und `paymentChoices` sowie den eindeutigen Eintrag `businessAreas[].isDefault`. EUR und Deutsch bleiben feste V1.0-Werte. `receiptSettings.yearPrefix` und `receiptSettings.nextNumber` werden nur als geschützte Ein-Profil-Projektion angezeigt; die seit MULTI-COMPANY-003 kanonischen Storno-/Gutschriftzähler sind dort ebenfalls nicht bearbeitbar. Auch ein erneut gestarteter Einrichtungsassistent darf keinen Nummernkontext zurücksetzen. Bei einem fehlgeschlagenen Speichervorgang werden die in der Betriebsseite versuchten Laufzeitänderungen auf den zuletzt bestätigten Stand zurückgesetzt.

Geschäftsbezeichnung und `Unternehmer/in` bleiben getrennte Felder. Ein Ansprechpartner ist optional. Bestehende kombinierte Werte in `company.street` werden beim Laden nicht automatisch zerlegt; `houseNumber` bleibt dann leer. Neue oder bearbeitete Anschriften können beide Werte getrennt führen, während Dokument-Snapshots weiterhin eine verlustfreie kombinierte Straßenzeile erhalten. `company.updatedAt` ändert sich nur zusammen mit einer tatsächlichen Änderung dieser Unternehmensdaten oder des Logos; der allgemeine Settings-Zeitpunkt bleibt davon unabhängig.

USER-001 verändert weder Datenbankschema noch Store- oder Settings-Formatversion. Das Listenmodell bereitet spätere Mehrbenutzerfähigkeit vor, ohne sie in V1.0 freizuschalten. Historische Settings ohne Benutzer werden deterministisch aus `Unternehmer/in` und der aktuellen `tenantId` ergänzt; mehrere oder neuere Benutzerdaten werden von V1.0 nicht reduziert. Der vollständige Vertrag steht in `docs/users.md`.

LICENSE-005 migriert die historische LICENSE-001-Referenz deterministisch zu Formatversion 2 und erhöht das Datenbankschema auf 6. Die alte Lizenz-ID bleibt ab Schema 9 in `settings.companies[0].license`, die alte Geräte-ID wird nur beim eindeutigen Upgrade in den separaten Runtime-Store übernommen. Dieser speichert ein nicht exportierbares P-256-Privatkey, den exportierbaren Public Key und dessen Thumbprint sowie ausschließlich die im Lizenzvertrag vorgesehenen optionalen Token- und Zeitmetadaten. Runtime und Schlüssel sind kein Geschäftsmodell und stehen in keiner Tenant-Snapshot-Allowlist. Der vollständige Vertrag steht in `docs/licensing.md`.

TSE-002 verändert weder Storeanzahl noch Beleg- oder Gutscheinformat. Das ab Schema 9 im Unternehmensprofil liegende, erlaubnislistenbasierte Objekt `tseSettings` enthält ausschließlich `formatVersion`, `provider`, `enabled`, `setupStatus` und `connectionStatus`. Historische Settings ohne dieses Objekt erhalten den sicheren Standard „nicht eingerichtet / nicht aktiviert / nicht verbunden“. Teilweise, widersprüchliche, zukünftige oder um Zugangsdaten erweiterte TSE-Daten gelten in Backups nicht als kompatible Konfiguration. Beleg- und Gutscheinmodelle bleiben unverändert frei von TSE-Platzhaltern. Der Vertrag steht in `docs/tse.md`.

Der Datensatz im Store `catalog` enthält ausschließlich:

- `formatVersion`, `tenantId`, `updatedAt`;
- `categories` mit Geschäftsbereich, Typ, Aktivstatus, Sortierung und Zeitstempeln;
- `items` für Leistungen und Produkte mit Kategorie, Centbetrag, Steuersatz, Aktivstatus, Favorit, Sortierung, Quelle und Prüfstatus;
- bei Produkten zusätzlich Artikelnummer und Einheit;
- `templateImports` mit Vorlage, Geschäftsbereich, Importzeitpunkt, Version und den nachvollziehbaren stabilen IDs.

Gutscheinkacheln, Geschäftsvorgänge, Bilder, Logos und Vorlagendefinitionen werden nicht im Katalogstore gespeichert.

Der Datensatz im Store `customers` enthält ausschließlich:

- `formatVersion`, `tenantId`, `updatedAt`;
- `customers` mit stabiler ID, Vorname, Nachname, optionaler Firma, Anschrift, Telefon, Mobilnummer, E-Mail und Notiz;
- Aktivstatus sowie Erstellungs- und Änderungszeitpunkt.

Telefonnummern bleiben Text. E-Mail-Adressen werden an den Rändern bereinigt, ihre eingegebene Groß-/Kleinschreibung wird aber nicht unnötig verändert. Belege, Gutscheine, Historien, Umsatz- und Besuchskennzahlen sowie Versandstatus werden nicht im Kundenstore gespeichert.

Der Datensatz im Store `receipts` enthält:

- `formatVersion`, `tenantId`, `updatedAt` und die Liste `receipts`;
- je Beleg eine direkte, gültige `companyId`;
- je Dokument stabile ID, Belegnummer, Typ, Status und ISO-Zeitstempel;
- IDs und unveränderliche Snapshots für Unternehmen, Geschäftsbereich, Leistungsort, Branding und optional Kunde;
- Positionssnapshots mit optionaler Katalog-ID, Typ, Name, Menge, Preis, Rabatt, Steuersatz sowie Netto-, Steuer- und Bruttocentwerten;
- Summen und Steueraufschlüsselung als Integer-Centwerte;
- Zahlungsstatus, Zahlungsart, Zahlungszeitpunkt und `paymentEvents`;
- Aktivitäten, interne Notiz sowie Referenzen zwischen Ursprung, Storno und Gutschrift;
- optional ausschließlich eine schmale Gutscheinreferenz beziehungsweise Zahlungsreferenz, niemals das vollständige Gutscheinobjekt oder seine Historie.

Die bestehenden UI-Aliasfelder wie `number`, `type`, `items`, `total` und `activity` bleiben innerhalb desselben Belegobjekts erhalten. Das persistente Format ergänzt die kanonischen Felder `receiptNumber`, `receiptType`, `positions`, `totalCents` und `activities`; es entsteht keine zweite Belegliste.

Der Datensatz im Store `vouchers` enthält:

- `formatVersion`, `tenantId`, `updatedAt` und die Liste `vouchers`;
- je Gutschein eine direkte, gültige `companyId`;
- stabile Gutschein-ID, opake `reference`, normalisierten sowie sichtbaren Code und Status;
- Ursprungs- und Restwert als Integer-Centwerte sowie die bestehenden UI-Aliasfelder;
- Verkaufszeitpunkt, Verkaufsbelegreferenz, Einlösungsreferenzen und Zeitstempel;
- unveränderliche Snapshots von Unternehmen, Branding, Geschäftsbereich, Leistungsort und optional Kunde;
- Kundenreferenz, QR-Referenz und App-Link, aber keine QR-Grafik;
- die chronologisch angehängte Historie mit stabiler ID, Typ, Zeitpunkt, Betrag, Restwert danach und Belegreferenz.

PDF-Dateien, QR-Bilder, Mail-, Kamera- und Druckstatus werden entfernt. `data.vouchers` bleibt die einzige fachliche Gutscheinlaufzeitquelle; Centfelder und Aliasfelder liegen im selben Objekt und bilden keine zweite Gutscheinstruktur.

## Kundenmodell, Suche und Referenzen

`data.customers` bleibt die einzige fachliche Kundenquelle. Das gespeicherte Format verwendet `postalCode` und `notes`; beim Übernehmen in das bestehende Laufzeitmodell werden zusätzlich die vorhandenen Aliasfelder `zip` und `note` gesetzt. Dies ist eine Formatabbildung innerhalb desselben Kundenobjekts, kein paralleles Modell.

Fehlende optionale Felder werden als leere Strings ergänzt. Doppelte IDs werden beim Laden deterministisch auf einen Eintrag reduziert. Kundenidentität wird niemals aus Name, Telefon oder E-Mail abgeleitet. Ein `active`-Feld wird versioniert erhalten; der aktuelle UX-Prototyp besitzt weiterhin keine eigenständige Archivierungsoberfläche.

Die eine Kundensuche arbeitet direkt auf den geladenen Kundenobjekten und umfasst Vorname, Nachname, Firma, Telefon, Mobilnummer, E-Mail, Straße, Postleitzahl und Ort. Für Telefonnummern werden bei der Suche Leerzeichen, Schrägstriche, Bindestriche und Klammern ignoriert. Es gibt keine zusätzliche Suchdatenbank, keinen separaten Index und keine weiteren Suchfelder.

Neue Belege und Gutscheine referenzieren weiterhin die stabile Kunden-ID und erzeugen beim Abschluss ein separates Kundensnapshot. Kundenänderungen mutieren weder bestehende Beleg- noch Gutscheinsnapshots. Der Kundenbelegverlauf wird aus den persistierten Belegen und der Gutscheinverlauf aus dem jeweiligen Voucher-Objekt abgeleitet. Keine Historie wird in den Kundenstore kopiert.

## Belegmodell, Nummernvergabe und Atomarität

MULTI-COMPANY-004D härtet bestehende Belegmutationen: `recordReceiptPayment`, `saveReceiptNote` und `commitReceiptCorrection` erhalten die stabile Receipt-ID, keine sichtbare Nummer. Detail- und Zahlungszustand halten nur diese ID. Das Zielprofil und dessen zentraler Produktivguard werden aus `receipt.companyId` aufgelöst; nachträgliche Zahlungsarten werden aus diesem Profil angeboten und beim Schreiben erneut validiert. Der aktive Arbeitskontext und offene Entwürfe bleiben unverändert. Gleiche sichtbare Nummern in verschiedenen Unternehmen bleiben getrennte Receipts, auch nach Normalisierung und Reload. Historische Korrektursummen verwenden stabile Referenzen beziehungsweise ausschließlich eindeutige profilgebundene Legacy-Bezüge. Es entstehen weder Store, Migration, Schemaänderung noch gemeinsame Belegübersicht. Siehe [ADR-0007](adr/ADR-0007-profilbezogene-belegnummernkreise.md).

`data.receipts` bleibt die einzige fachliche Beleglaufzeitquelle. Der Receipt-Store speichert eine versionierte Projektion genau dieser Liste. Laden und Speichern ersetzen beziehungsweise normalisieren Einträge in-place; Belegübersicht, Detail, Kassenzettel, Filter und Kundenverlauf lesen weiterhin dieselben Objekte.

Der kanonische Nummernstand liegt ausschließlich unter `settings.companies[].receiptSettings.numbering` (Formatversion 1). Er enthält Modus, optionales Profilkürzel, konfigurierbare Startsequenzen sowie getrennte nächste Sequenzen für `receipt`, `cancellation` und `credit`, jeweils nach vierstelligem fachlichem Abschlussjahr. Im Receipt-Store wird kein paralleler Zähler geführt. Die bisherigen Felder `yearPrefix` und `nextNumber` sind eine synchronisierte Kompatibilitätsprojektion für die noch unveränderte Ein-Profil-Oberfläche, nicht eine zweite Wahrheit.

Explizit konfigurierte Profile verwenden `FR-2030-000001`, `FR-ST-2030-000001` und `FR-GS-2030-000001`. Profilkürzel sind installationsweit eindeutig, großgeschrieben und vor produktivem Abschluss jedes weiteren Profils verpflichtend. Neue Profile starten standardmäßig je Typ und Jahr bei 1; ein expliziter anderer Startwert ist strukturell möglich. Profil 1 bleibt ohne geratenes Kürzel im Übergangsmodus und führt normale Nummern im bisherigen `JJJJ-NNNNNN`-Format fort. Historische `ST-/GS-`-Nummern bleiben unverändert; beim ersten Folgeabschluss wird ihr bisheriger Höchststand profilgebunden eingelesen. Das fachliche Jahr stammt vorrangig aus dem beim Abschluss gespeicherten lokalen Belegdatum und sonst aus `completedAt`, niemals aus Render- oder Exportzeit. So bleibt auch ein lokaler Jahreswechsel trotz UTC-Zeitstempel korrekt.

`commitReceipt` öffnet eine gemeinsame Readwrite-Transaktion über `settings` und `receipts`, löst Profil über `companyId`, Geschäftsbereich und Leistungsort auf, vergibt die nächste kollisionsfreie Nummer, schreibt den vollständigen Beleg und erhöht den betroffenen Profil-/Typ-/Jahreszähler. Storno und Gutschrift aktualisieren Settings, Ursprungsbeleg und Korrekturbeleg ebenfalls in einer gemeinsamen Transaktion. Erst `transaction.oncomplete` bestätigt den Vorgang. Bei Abbruch bleibt der Zähler unverändert; parallele Transaktionen werden durch IndexedDB plus vorhandene Schreibqueue serialisiert. Eine stabile Beleg-ID macht die Wiederholung desselben Abschlusses idempotent.

Neue Korrekturen speichern `originalReceiptId`/`correctionIds` als primäre interne Beziehungen und zusätzlich die unveränderten sichtbaren Nummern für Anzeige und Export. Der Legacy-Fallback über eine sichtbare Nummer ist auf dasselbe Profil begrenzt; eine mehrdeutige Referenz wird abgewiesen. Profil und alle historischen Snapshots einer Korrektur stammen ausschließlich vom Ursprungsbeleg, niemals vom aktiven UI-Kontext.

Storno- und Gutschriftsnummern verwenden ihren jeweils eigenen profil-/jahresbezogenen Zähler. Im Profilmodus lauten sie `<KÜRZEL>-ST-<Jahr>-<Sequenz>` und `<KÜRZEL>-GS-<Jahr>-<Sequenz>`; Profil 1 behält im Übergang das historische Format ohne Kürzel. Der vorhandene Receipt-Bestand ist zusätzlich eine Kollisionssicherung, aber keine konkurrierende Zählerquelle. Ursprungsbeleg, Folgedokument und betroffener Nummernkontext werden atomar aktualisiert. Die Dokument-Snapshots des Ursprungs bleiben unverändert; nur Lebenszyklusfelder wie Status, stabile Korrekturreferenzen, Aktivität und `updatedAt` werden ergänzt. Ein zweiter Stornoklick erzeugt kein Duplikat.

Offene Belege werden mit `paymentStatus: "open"`, ohne Zahlungsart und ohne Zahlungszeitpunkt gespeichert. Die Aktivität „Zahlung offen gelassen“ gehört zum Beleg. Eine spätere vollständige Zahlung wird vor der UI-Bestätigung zusammen mit Zahlungsart, Zeitpunkt, Betrag, `paymentEvent` und Aktivität in den Receipt-Store geschrieben. Teilzahlungen, Mahnungen, Bankabgleich und Zahlungsanbieter sind nicht enthalten.

## Gutscheinmodell, Historie und Atomarität

`data.vouchers` bleibt die einzige fachliche Gutscheinlaufzeitquelle. Beim Laden ersetzt die normalisierte Store-Projektion die Einträge dieses Arrays in-place. Status, Restwert, Detail, Historie und Belegnavigation lesen weiterhin dasselbe Gutscheinobjekt.

`commitVoucherSale` und `commitVoucherRedemption` verwenden dieselbe profilbezogene Normalbelegvergabe wie `commitReceipt`; Gutscheincodes bleiben davon unabhängig. Beide öffnen genau eine Readwrite-Transaktion über `settings`, `receipts` und `vouchers`. Ein Verkauf bestätigt deshalb Profilzähler, Verkaufsbeleg, Gutschein und ersten Historieneintrag gemeinsam. Eine Einlösung bestätigt Profilzähler, Einlösungsbeleg, Zahlungsstatus, neuen Restwert, Status, Einlösungsreferenz und Historieneintrag gemeinsam. Schlägt ein Teil fehl, wird die gesamte Transaktion abgebrochen; es gibt weder halbe Datensätze noch eine Nummernlücke.

Gutschein-ID, opake Referenz und normalisierter sichtbarer Code sind eindeutig. Eine stabile Beleg-ID macht wiederholte identische Abschlüsse idempotent. Negative Restwerte, Restwerte über dem Ursprungswert und Einlösungsbeträge über dem verfügbaren Restwert werden abgewiesen. Bestehende Historieneinträge dürfen weder geändert noch gekürzt werden; neue Einträge werden ausschließlich chronologisch angehängt. Unterstützte Typen sind `sold`, `partial_redemption`, `full_redemption`, `cancelled` und `credit`.

Für jeden Gutschein mit Verkaufsbelegreferenz gilt zusätzlich eine zentrale, bidirektionale Invariante: `saleReceiptReference` entspricht der stabilen Receipt-ID; `saleReceipt.id` und `saleReceipt.number` müssen denselben vorhandenen Beleg bezeichnen; dieser Beleg besitzt `receiptKind: "voucher-sale"` und verweist mit `voucherReference` exakt auf die Gutscheinreferenz zurück. Eine Receipt-ID oder Belegnummer darf keinem zweiten Gutscheinverkauf gehören. Umgekehrt darf kein Gutscheinverkaufsbeleg ohne vorhandenen, eindeutig gegengezeichneten Gutschein existieren. Dieselbe reine Prüfung wird beim Laufzeitstart, bei vollständigen Tenant-Snapshots, vor Restore und im Export verwendet. Sie rekonstruiert und schreibt keine Daten. Ihr Ergebnis beschreibt die globale Export- und Sicherungsfähigkeit, nicht die technische Verfügbarkeit der getrennten Stores.

PERSISTENCE-007 trennt deshalb die globale Bestandsinvariante von den Writer-Gates. Ein sicher geladener Receipt-Store darf weiterhin unabhängige neue Belege atomar speichern, auch wenn ein historischer Gutschein auf einen fehlenden alten Verkaufsbeleg verweist. Gutscheinverkauf und -einlösung prüfen unmittelbar vor dem gemeinsamen Schreiben ausschließlich das neu erzeugte beziehungsweise konkret betroffene Beleg-/Gutscheinpaar. Fehlerhafte Gegenreferenzen, Kollisionen und unvollständige Einlösungsverknüpfungen brechen weiterhin die gesamte Transaktion ab. Die historische Abweichung bleibt unverändert sichtbar und wird weder migriert noch repariert.

### Eng begrenzte Reparatur historischer Demo-Gutscheinverkaufsbelege

PERSISTENCE-010 ergänzt keine allgemeine Migration. Es behebt ausschließlich die vor EXPORT-003 mögliche historische Demo-/Seed-Abweichung für diese vier fest freigegebenen Paare:

- `receipt_demo_2026_000118` / `2026-000118` / `vch_6d2a84f9b3c1`;
- `receipt_demo_2026_000121` / `2026-000121` / `vch_3c9f7a2e5b84`;
- `receipt_demo_2026_000124` / `2026-000124` / `vch_8f4c2a91d7e6`;
- `receipt_demo_2026_000131` / `2026-000131` / `vch_1b7e93a4c5d8`.

Die kanonischen Receipt-Daten stammen ausschließlich aus einer getrennten Reparaturquelle mit exakt diesen vier Beleg-/Gutscheinpaaren. Sie gehören nicht zum aktiven Erststart-Seed. Vor jedem Schreibzugriff liest die Reparatur alle sieben Tenant-Stores innerhalb einer gemeinsamen Readwrite-Transaktion, sammelt sämtliche Gutschein-/Verkaufsbelegverletzungen und erzeugt zunächst einen vollständig validierten Kandidaten im Arbeitsspeicher. Geschrieben wird ausschließlich der Receipt-Store und nur dann, wenn nach dem Ergänzen aller fehlenden zulässigen Demo-Receipts der vollständige Tenant-Snapshot gültig ist. Einstellungen, profilbezogene Belegnummernfolgen, Katalog, Kunden, Gutscheine, vorhandene Receipts und neuere Gutscheinverkäufe werden nicht verändert.

Harte Stop-Bedingungen sind insbesondere ID- oder Nummernkollisionen, abweichende Voucher-Referenzen oder Gutscheincodes, falsche Belegart beziehungsweise Gegenreferenz, vom kanonischen Demo-Receipt abweichende vorhandene Daten, doppelte Voucher-Ansprüche, fehlende oder mehrdeutige kanonische Quellen und jede weitere Snapshotverletzung, die nach der Ergänzung fortbestünde. Bei einem Stopp gibt es keinen `put`; bei einem simulierten oder realen Schreibfehler rollt IndexedDB die gesamte Transaktion zurück. Ein zweiter erfolgreicher Aufruf erkennt alle vier Paare als vollständig und bleibt ein No-op.

Die Reparatur läuft niemals beim App-Start. Sie wird unter **Einstellungen → Sicherung & Wiederherstellung → Lokale Datenintegrität prüfen** ausschließlich angeboten, wenn die Read-only-Vorprüfung nur die bekannten vollständig reparierbaren Demo-Fälle findet. Die Aktion benötigt eine eigene bewusste Bestätigung, arbeitet lokal ohne Serverübertragung und führt anschließend erneut die vollständige Tenant-Validierung aus. Erst deren Erfolg hebt die durch den Altbestand verursachte Backup- und Exportsperre auf.

Der frühere Sabine-Keller-Demoeintrag `2026-000124`, 59,00 Euro, „Strähnen“ wird nicht aus IndexedDB entfernt: Kundenhistorien sind ausdrücklich vom gespeicherten Kundenformat ausgeschlossen und werden aus Belegen abgeleitet beziehungsweise als nicht persistierte Laufzeitmetadaten behandelt. Der widersprüchliche Eintrag wurde bereits im aktuellen Seed entfernt; PERSISTENCE-010 erfindet keine Ersatznummer und verändert keinen Kunden.

Unternehmens-, Branding-, Geschäftsbereichs-, Leistungsort- und Kundensnapshot werden beim Verkauf in den Gutschein kopiert. Branding-Snapshots enthalten nur die zum Abschlusszeitpunkt wirksame Logo-ID, Quelle und neutrale Metadaten, keine Bild-Data-URL. Spätere Änderungen an Einstellungen, Logos oder Kundenstammdaten verändern diese Snapshots nicht. Persistiert werden nur QR-Referenz und App-Link; die dargestellte QR-Grafik wird jederzeit aus der Referenz erzeugt.

## Katalogmodell und Normalisierung

Kategorien und Katalogeinträge behalten ihre bestehenden stabilen IDs. `priceCents` wird ausschließlich als nicht negative Ganzzahl gespeichert; `taxRate` bleibt eine Zahl. Jeder Eintrag gehört zu genau einem Geschäftsbereich und höchstens einer Kategorie. Fehlende, bereichsfremde oder typfremde Kategoriereferenzen werden beim Laden auf `null` gesetzt.

Kategorien und Einträge, deren Geschäftsbereich nicht mehr vorhanden ist, werden nicht automatisch gelöscht. Sie bleiben im zentralen Katalog erhalten, werden sicher deaktiviert und sind dadurch in den aktiven Ansichten ausgeblendet. So führt ein vorübergehend fehlender oder zurückgesetzter Geschäftsbereich nicht stillschweigend zum Verlust des Katalogbestands.

Vorlagen verwenden deterministische IDs aus Geschäftsbereich, Typ und Vorlagenschlüssel. Ein erneuter Import überspringt vorhandene Kategorien und Einträge. Persistierter Importstatus verhindert dadurch zusammen mit der ID-Deduplizierung Duplikate nach Reload; vorhandene manuelle Änderungen werden nicht überschrieben. Neue Vorlagenversionen werden nicht automatisch eingespielt.

## Leistungsortmodell

Die Unternehmensanschrift bleibt ausschließlich Bestandteil von `company`. `company.useAsServiceLocation` bestimmt, ob ein Leistungsort mit `addressMode: "company"` diese Anschrift verwenden darf.

Leistungsorte bleiben eine Liste. Jeder Ort besitzt eine stabile String-ID und enthält seine Zuordnungen zu Geschäftsbereichen als `businessAreaIds`. Damit bleibt die n:m-Beziehung erhalten. Der Standard-Leistungsort liegt nicht global, sondern je Geschäftsbereich in `businessAreas[].defaultServiceLocationId`. DOCUMENT-002 ergänzt am selben Objekt ausschließlich `taxNumber` als optionale abweichende Steuernummer. Ein leerer Wert verwendet weiterhin die zentrale Unternehmens-Steuernummer; daraus entsteht weder ein zweites Unternehmen noch ein weiterer Mandant.

Beim Abschluss fixiert der bestehende Leistungsortsnapshot neben ID, Name und Anschrift auch `effectiveTaxNumber` sowie `taxNumberSource` (`company` oder `service-location`). Neue Belege lassen sich dadurch unabhängig von späteren Änderungen vollständig reproduzieren. Bestandsbelege ohne diese Felder bleiben gültig und verwenden ausschließlich ihre bereits gespeicherte Unternehmens-Steuernummer; aktuelle Leistungsort-Stammdaten werden niemals rückwirkend ergänzt. Das additive Feld benötigt weder einen neuen Store noch einen IndexedDB-Schema-Bump.

Beim Laden werden verwaiste Zuordnungen entfernt. Ein Standardort ist nur gültig, wenn er existiert, aktiv, dem Geschäftsbereich zugeordnet und bei Verwendung der Unternehmensanschrift verfügbar ist. Andernfalls wird der erste geeignete zugeordnete Ort verwendet oder der Standard sicher auf `null` gesetzt. Es wird keine fachliche Zuordnung erfunden.

## Fehler- und Fallbackverhalten

- Ein fehlender Datensatz ist ein normaler Erststart und verwendet sichere Standardwerte.
- Nicht unterstützte neuere Formatversionen werden nicht überschrieben.
- Beschädigte oder ältere Formatversionen ohne definierten Migrationspfad werden nicht stillschweigend als aktuelle Version umetikettiert.
- Ladefehler führen zu sicheren In-Memory-Standardwerten und einem verständlichen Hinweis.
- Schreibfehler lassen die aktuelle Eingabe im Arbeitsspeicher bestehen, zeigen aber keine Erfolgsmeldung.
- Schreib- und Resetvorgänge werden serialisiert; ein Fehler blockiert spätere Versuche nicht.
- Settings-, Katalog-, Kunden-, Beleg- und Gutscheinschreibvorgänge verwenden getrennte Stores und überschreiben sich nicht gegenseitig. Normale Belegabschlüsse umfassen `settings` und `receipts`; Gutscheinverkauf und -einlösung umfassen fachlich atomar `settings`, `receipts` und `vouchers`.
- Konsolenmeldungen enthalten nur Operation und Fehlercode, niemals vollständige Datensätze, Namen, E-Mail-Adressen, Telefonnummern oder Anschriften.
- Unbekannte harmlose Felder bestehender Datensätze werden beim erneuten Schreiben soweit möglich erhalten.
- Ein Katalogschreibfehler lässt die bereits geänderten zentralen Laufzeitobjekte bestehen, zeigt keine Erfolgsmeldung und ermöglicht einen erneuten Speicherversuch.
- Ein Kundenschreibfehler lässt Formularwerte und die geänderten zentralen Kundenobjekte bestehen. Das Formular bleibt geöffnet, ein erneuter Versuch verwendet dieselbe stabile ID und erzeugt kein Duplikat.
- Ein Belegabschlussfehler zeigt weder Erfolgsansicht noch vergebene Nummer und leert den Warenkorb nicht. Nachträgliche Zahlung, Notiz, Storno und Gutschrift melden einen Fehler, ohne einen isolierten oder halb aktualisierten Folgezustand zu speichern.
- Ein Gutscheinfehler verändert weder Restwert noch Historie, Belegbestand oder Nummernstand in der Laufzeit. Der Nutzer erhält eine verständliche Fehlermeldung; es gibt keine stille Erfolgsmeldung.
- Kann der Belegbestand beim Start nicht gelesen werden, werden keine neuen Nummern vergeben. Kann der Gutscheinbestand nicht gelesen werden, bleiben Verkauf und Einlösung gesperrt. Die übrigen sicher geladenen Bereiche bleiben bedienbar.
- Verletzt der gemeinsam geladene Beleg-/Gutscheinbestand die Verkaufsbeleg-Invariante, meldet FRECKA weiterhin die konkrete betroffene Referenz und führt keine automatische Reparatur aus. Vollständige Sicherungen und Exporte bleiben gesperrt; inkonsistente Restore-Kandidaten werden weiterhin vor jeder Schreibtransaktion abgelehnt. Unabhängige neue Belege und lokal vollständig gegengeprüfte Gutscheintransaktionen bleiben möglich, sofern beide benötigten Stores selbst sicher geladen wurden.
- Historische Settings werden nur dann dauerhaft ergänzt, wenn ausschließlich bekannte additive Felder oder vollständig fehlende Vorgängermodelle betroffen sind und der fertige Datensatz anschließend ohne weiteren Reparaturcode vollständig validiert. Die atomare Settings-Transaktion verändert keinen anderen Store. Mehrdeutige Normalisierungen bleiben gesperrt.
- Die Reihenfolge von Objekteigenschaften ist keine Dateninvariante. Insbesondere wird ein inhaltlich identischer BACKUP-004-Reminder nach dem erhaltenden Settings-Merge mit dem kanonischen Wertvergleich geprüft und nicht mehr allein wegen einer abweichenden Schlüsselreihenfolge als reparaturbedürftig eingestuft.

## Automatisierter Browser-Smoke-Test

MULTI-COMPANY-005 ergänzt die gemeinsame Liste mit aktivem Standardfilter, Einzelprofil/Alle, kollidierenden sichtbaren Nummern, chronologischer Sortierung, sichtbarer Summe, historischen Unternehmensmarkern und fremden Detail-/Dokument-/QR-Aktionen bei 320, 390 und 1280 px. Integration aus der gemeinsamen Liste prüft B-Notiz, B-Zahlung mit B-Zahlungsarten, B-Storno und B-Gutschrift bei unveränderten A-Belegen, A-Zählern und aktivem A-Kontext. Single-Company, offener Entwurf, Guard, Exportgrenze und Ausschluss des UI-Filters aus dem Snapshot sind regressionsgesichert. Der Gesamtlauf umfasst 290 Fälle; reale iPhone-/Android-Abnahme bleibt ein getrenntes Gate.

MULTI-COMPANY-004D ergänzt Kollisionsfälle in beiden Richtungen mit identischen sichtbaren Nummern, verschiedenen Receipt-IDs, fremdem aktivem Profil, profilbezogenen Zahlungsarten, gesperrten Zielprofilen, getrennten Korrekturkreisen und unverändertem Fremdbeleg. Die Receipt-ID-Detail-/Zahlungs-/Gutschriftsansicht wird bei 320 und 390 px geprüft. Sichtbare Nummern werden als Mutationsschlüssel abgewiesen; Reload und Tenant-Snapshot erhalten beide Belege. Der aktuelle Gesamtlauf umfasst 289 Fälle.

`tests/persistence-smoke.html` führt ohne zusätzliche Bibliothek native IndexedDB- und Web-Crypto-Prüfungen aus. Die Seite muss über HTTP oder HTTPS geöffnet werden und startet automatisch. Jeder Lauf verwendet einen zufälligen Datenbanknamen mit dem Präfix `frecka-persist-smoke-`, zeigt jeden Fall als PASS oder FAIL und löscht anschließend ausschließlich diese Testdatenbank. Ein Guard schützt die Produktionsdatenbank `frecka`.

Geprüft werden weiterhin alle Fälle aus PERSIST-001a bis PERSIST-004. PERSIST-005 ergänzt das Upgrade 4 → 5, Voucher-Roundtrip, Centwerte, QR- und Belegreferenzen, unveränderliche Snapshots und Historien, atomaren Verkauf, Teil- und Voll-Einlösung, idempotente Wiederholung, Duplikat- und Restwertschutz, Transaktionsfehler ohne halbe Datensätze oder Nummernverbrauch, erweiterte Kundensuche sowie den tenant- und storeisolierten Voucher-Reset. BACKUP-001 ergänzt Snapshot-, Verschlüsselungs-, Manipulations-, Export-, Restore- und Rollbackprüfungen einschließlich des Einspielens in einen leeren Mandanten. HARDEN-001 ergänzt den reversiblen Kundenstatus sowie Dateinamen- und Downloadtypprüfungen. EXPORT-001 ergänzt Zeitraum- und Geschäftsbereichsfilter, offene Zahlung, Storno, Gutschrift, Gutscheinverkaufsbeleg, Gutscheinhistorie, CSV-Regeln, Injection-Schutz, Steuerberater-ZIP, PDF-Einträge, Datenschutz und Snapshot-Unveränderlichkeit. EXPORT-003 ergänzt die positiven Demo- und End-to-End-Fälle sowie Negativfälle für fehlende Belege, falsche ID-/Nummernpaarung, falsche Belegart, falsche Gegenreferenz, verwaiste Verkaufsbelege, Restore und Export-Stopp. PERSISTENCE-007 ergänzt Schreibtests gegen einen unverändert inkonsistenten Altbestand, lokale Gegenreferenzprüfungen sowie den fortbestehenden Backup-, Export- und Restore-Stopp. PERSISTENCE-008 ergänzt die lokale Read-only-Diagnose. PERSISTENCE-010 ergänzt Vorprüfung aller vier bekannten Demo-Fälle, No-op, Teil- und Vollreparatur, ID-/Nummern-/Daten-/Referenz-/Mehrfachanspruch-Stopps, atomaren Rollback, Reload-Idempotenz, unveränderte Nummernfolge und Stores sowie erfolgreiche Snapshot-, Backup- und Steuerberaterexportpfade nach der Reparatur. SETTINGS-001 ergänzt Unternehmensfelder, Legacy-Anschrift, getrennten Änderungszeitpunkt, Logoformat und -Reload, Backup/Restore, Eigene-Daten-Export sowie die Public-QR-Datenschutzgrenze. SETTINGS-002 ergänzt die gebündelte Betriebsseite, den Nummernkreisschutz, die unveränderten Zahlungs-/Steuer-/Standardbereichsmodelle sowie die Abgrenzung des Eigene-Daten-Exports. TSE-002 ergänzt das deaktivierte Erlaubnislistenmodell, Legacy-Settings und -Backups, Restore, getrennte Exporttypen, Belegschutz und die rein lesende Einstellungsseite. BRANDING-002 ergänzt Registermigration, Deduplizierung, unveränderliche historische Versionen, zentrale Auflösung, PNG/JPEG-PDFs, Fallback, Backup/Restore und Exportdatenschutz. BETA-HANDOFF-001 ergänzt frische Erststartprojektionen, getrennte Reparaturquellen, erste Nummern und den Vorrang vorhandener Mandantendaten. BACKUP-006 ergänzt acht historische Settingsprofile, Kombination mit PERSISTENCE-010, Reihenfolgeregression, atomare Startpersistenz, AES-GCM-/Restore-Roundtrip, Idempotenz, `fail closed` und die Diagnose-Datenschutzgrenze. LICENSE-005 ergänzt V1→V2-Migration, Schema 5→6, Runtime-Isolation, P-256-Schlüsselreload, strikte JWS-Grenze sowie Backup-/Restore-/Exportausschlüsse. MULTI-COMPANY-003 ergänzt getrennte Profil-/Typ-/Jahreszähler, Übergangsmodus, Parallelität, Jahreswechsel, stabile Korrektur-IDs und Restore-Fortsetzung. QR-001 ergänzt zentrale Service-, App-Link-, Matrix-, SVG-, Suchmuster- und Fehlerfallprüfungen. Der aktuelle native Browserlauf umfasst 269 Fälle.

Die unmittelbar vorausgehende Zählung von 269 Fällen bezeichnet den Stand vor MULTI-COMPANY-004. Der aktuelle native Browserlauf umfasst 277 Fälle. MULTI-COMPANY-004 ergänzt Profilanlage und -wechsel, Kürzelvalidierung und Profil-1-Fortsetzung, lokale Produktsperre, aktive Exportbegrenzung, Mehrprofil-Backup/Restore, globale Kunden sowie den dauerhaft deaktivierten Unternehmensanschrift-Leistungsort-Schalter.

BACKUP-005 ergänzt die zuvor fehlende dauerhafte BRANDING-002-Startmigration: Ein vorhandener BRANDING-001-Settingssatz ohne `logoAssets` beziehungsweise mit Inline-Logo wird in das bestehende Asset-Register normalisiert und anschließend im selben Settings-Store gespeichert. Die Snapshotkompatibilität führt dieselbe verlustfreie Projektion vor Backup/Restore aus, sodass ein noch nicht migrierter Altsatz nicht mehr allein wegen der vorgesehenen Logo-Normalisierung an `BACKUP_VALIDATION_FAILED` scheitert. Ungültige, mehrdeutige oder zu große Logos werden dadurch nicht akzeptiert; die bestehenden Validierungsgrenzen bleiben bestehen. Der BACKUP-005-Browserlauf umfasst 195 Fälle.

## Reset

„Gespeicherte Einstellungen zurücksetzen“ ist bei vorhandenen Belegen oder Gutscheinen gesperrt. Nur ohne solche Geschäftsdaten und ohne vorhandene Rezept-/Behandlungsabhängigkeiten wird ausschließlich der Settings-Datensatz der aktuellen `tenantId` gelöscht. Kunden und Katalog bleiben erhalten. Anschließend werden die unveränderten sicheren Start-Einstellungen in die zentrale Laufzeitquelle übernommen.

„Gespeicherten Katalog zurücksetzen“ löscht ausschließlich den Katalogdatensatz der aktuellen `tenantId`. Settings, Kunden, Belege und Gutscheine bleiben unverändert. Anschließend ist die zentrale Katalogquelle leer; Vorlagen werden nicht automatisch importiert. Alle Resetaktionen sind getrennt bestätigt und führen keine versteckte Löschung aus.

„Gespeicherte Kunden zurücksetzen“ löscht ausschließlich den Kundendatensatz der aktuellen `tenantId`. Settings, Katalog, Belege und Gutscheine bleiben unverändert. Anschließend ist die zentrale Kundenquelle leer. Die Aktion besitzt eine eigene Bestätigung und löscht keine Datensätze anderer Mandanten.

„Gespeicherte Belege zurücksetzen“ ist bei vorhandenem Beleg- oder Gutscheinbestand sowie bei Behandlungsabhängigkeiten gesperrt. Andernfalls wird nur der leere Receipt-Datensatz der aktuellen `tenantId` entfernt. Andere Stores und der Nummernstand bleiben unverändert.

„Gespeicherte Gutscheine zurücksetzen“ ist ebenfalls bei vorhandenem Beleg- oder Gutscheinbestand gesperrt. Andernfalls wird nur der leere Voucher-Datensatz der aktuellen `tenantId` entfernt. Andere Stores und der Nummernstand bleiben unverändert.

Alle fünf feingranularen Resetaktionen sind Entwicklungswerkzeuge. Sie liegen zweistufig eingeklappt im deutlich gekennzeichneten „Entwicklerbereich · nicht für den Betrieb“ und sind nicht Bestandteil einer produktiven Datenverwaltung. Eine allgemeine Funktion „Alle Daten löschen“ ist nicht umgesetzt.

Receipt-/Voucher-Reset sind kein Reparaturweg für vorhandene Betriebs- oder Demodaten; auch eine vermutete Demo-Herkunft hebt die Sperre nicht auf. Die gezielte PERSISTENCE-010-Reparatur bleibt auf ihre vier freigegebenen historischen Identitäten begrenzt. Tests, die absichtlich fehlende Gegenobjekte benötigen, erzeugen diesen Zustand ausschließlich als Fixture in einer isolierten Testdatenbank.

## ADR-Status

ADR-0002 dokumentiert IndexedDB als verbindliche lokale Persistenztechnologie. BACKUP-001 folgt dieser Entscheidung, ergänzt aber ein langfristig kompatibles Dateiformat, konkrete Kryptoparameter und die Restore-Semantik. Dafür wird ein eigenes ADR empfohlen; entsprechend der Aufgabenbegrenzung wurde es in diesem Block nicht angelegt.

## Manueller Safari-/iPhone-Smoke-Test

Der Test erfolgt über ein HTTPS-Testdeployment oder einen lokalen HTTP-Server, nicht über `file://`.

1. Ausschließlich in einer leeren Testinstallation ohne Geschäftsdaten Einstellungen zurücksetzen und Standardwerte prüfen.
2. Unternehmensnamen ändern und speichern.
3. Zwei Leistungsorte mit Mehrfachzuordnung anlegen und je Geschäftsbereich einen gültigen Standard-Leistungsort wählen.
4. Eine Kategorie, eine Leistung und ein Produkt anlegen; Favorit, Aktivstatus, Reihenfolge, Preis und Steuersatz ändern.
5. Eine Branchenvorlage importieren, einen importierten Eintrag manuell bearbeiten und offene Prüfungen bestätigen.
6. Einen eindeutig fiktiven Kunden mit Firma, Telefon, Mobilnummer, E-Mail, Anschrift und Notiz anlegen und anschließend bearbeiten.
7. Die eine Kundensuche nacheinander mit Name, Firma, Telefon, Mobil, E-Mail, Straße, PLZ und Ort prüfen.
8. Mit diesem Kunden einen normalen Beleg und einen Gutscheinverkauf abschließen und die jeweiligen Kundensnapshots öffnen.
9. Seite neu laden, Safari vollständig schließen und erneut öffnen.
10. Einstellungen, Katalogänderungen, Kundenstammdaten, Beleg, Gutschein, Verkaufsbeleg, QR-Referenz und Historie prüfen; die konkrete Hash-Route muss beim Reload erhalten bleiben.
11. Kundenadresse ändern und prüfen, dass zuvor erzeugte Beleg- und Gutscheinsnapshots unverändert bleiben.
12. Einen Beleg als offene Zahlung abschließen, neu laden, Zahlung vollständig erfassen und nach erneutem Reload Zahlungsart, Zeitpunkt und Aktivität prüfen.
13. Einen vollständigen Storno sowie eine Teil- und Restgutschrift an geeigneten Belegen erstellen; Ursprung, Folgedokumente und Navigation in beide Richtungen nach Reload prüfen.
14. Eine Teil-Einlösung, eine Voll-Einlösung und eine Einlösung mit Bar- beziehungsweise Kartenrestzahlung durchführen. Nach jedem Reload Restwert, Status, Historie, Belegreferenz und Zahlungsstatus prüfen.
15. Bei bereits geladener App das Netz deaktivieren und erneut Settings, Katalog, Kunden, Beleg und Gutschein speichern.
16. Den zweistufig eingeklappten Entwicklerbereich öffnen. Bei vorhandenem Beleg-/Gutscheinbestand Settings-, Receipt- und Voucher-Reset bestätigen: verständliche Sperrmeldung, alle Stores und Nummern unverändert. Erfolgreiche leere Resets nur in einer getrennten leeren Testinstallation prüfen.
17. Grundadresse ohne Hash öffnen und „Start“ prüfen; anschließend eine konkrete gültige Hash-Route neu laden und den Routenerhalt prüfen.
18. Optional im privaten Modus prüfen, ob Speicherung funktioniert oder der Fallbackhinweis verständlich erscheint.

Der kalte Offline-Neustart der App-Shell wurde anschließend getrennt mit OFFLINE-001 umgesetzt. Der reale iPhone-Beta-Smoke-Test des Releases `0.9.1-26dc63f` bestätigt, dass die installierte Home-Screen-PWA im Flugmodus startet, bestehende IndexedDB-Daten verfügbar bleiben und ein vollständig offline erzeugter Beleg nach erneutem Online-Start weiterhin vorhanden ist. PDF-, QR- und Belegansicht waren erfolgreich; Backup und Wiederherstellung waren bereits im vorherigen realen Smoke-Test erfolgreich.
