# FRECKA V1 – Betriebs- und Verfahrensvorlage

**Block:** COMPLIANCE-006
**Vorlagenversion:** 1
**Status:** Entwurf zur betriebsspezifischen Ergänzung und fachlichen Abnahme; keine Produktiv- oder GoBD-Freigabe.
**Änderungsnachweis:** Erstfassung; Beschreibung vorhandener Funktionen und vorgeschlagener Betriebsabläufe, keine Softwareänderung.

`OFFEN` bedeutet: nicht bekannt oder noch nicht bestätigt. Die Vorlage ist kein Nachweis dafür, dass die beschriebenen organisatorischen Maßnahmen bereits umgesetzt sind. Vor betrieblicher Freigabe müssen die tatsächlichen Abläufe eingetragen und geprüft werden. Keine Kennwörter, Geschäftsdaten oder Gesundheitsdaten in diese Vorlage oder das Git-Repository aufnehmen.

## 1. Betrieb und Verantwortlichkeit

| Betriebsangabe | Tatsächliche Festlegung |
| --- | --- |
| Unternehmen und betroffene Unternehmensprofile | OFFEN |
| Verantwortliche Person und Vertretung | OFFEN |
| Steuerliche/fachliche Ansprechperson | OFFEN |
| Produktivgerät, iOS-/iPadOS-Version und FRECKA-Origin | OFFEN |
| Eingesetztes Release: Version, Build, Release-ID; Einsatz ab/bis | OFFEN |
| Verantwortlichkeit für Geräteschutz und zulässigen Zugriff | OFFEN |
| Ablage und Verantwortlichkeit dieser ausgefüllten Dokumentation | OFFEN |
| Betriebliche Freigabe: Person, Datum, Nachweis | OFFEN |

V1 ist zunächst für iPhone/iPad vorgesehen. Android und direkter Mailversand sind spätere Schritte. Teilen und Speichern bleiben vorhandene Ausgabewege; eine Übergabe an einen Mailclient ist kein direkter Mailversand durch FRECKA. Das ist eine Scope-Festlegung, keine Geräte- oder Produktivabnahme.

FRECKA dokumentiert lokale Geschäftsvorgänge und Zahlungsarten. Es ersetzt weder Buchhaltung noch erforderliche Kassenaufzeichnungen. Die TSE-Einordnung bleibt einsatzbezogen; aus dieser Vorlage folgt keine allgemeine TSE-Befreiung. Maßgeblich ist das [bestehende Betriebsmodell](compliance-v1.md). Regulär gilt ein aktives produktives Gerät; technische Multi-Company-Beta-Freigaben sind keine Lizenz- oder Betriebsfreigabe.

## 2. Datenbestand und technische Grenzen

- Geschäftsdaten liegen lokal in IndexedDB. Die Synology liefert Programmcode aus und ist keine zentrale Geschäftsdatenablage. FRECKA synchronisiert keine Gerätebestände.
- Die Gesamtsicherung umfasst die sieben Fachbestände Einstellungen, Katalog, Kunden, Belege, Gutscheine, Rezepte und Behandlungsdokumentation einschließlich gespeicherter Snapshots und Historien. Sie umfasst alle enthaltenen Unternehmensprofile, nicht nur den aktuellen Ansichtsfilter.
- Lizenzruntime und Geräteschlüssel sind ausgeschlossen. Restore überträgt keine Geräteberechtigung und ersetzt keinen geregelten Gerätewechsel.
- PDF-Dateien und QR-Bilder werden nicht mitgesichert. PDFs entstehen zur Laufzeit. Steuerberater-ZIP, Datenexport (CSV) und öffentliche QR-Ansicht ersetzen weder Gesamtsicherung noch Aufbewahrungsverfahren. Exporte behalten ihre dokumentierten Unternehmens- und Filtergrenzen.
- Abgeschlossene Vorgänge sind gegen generische Überschreibung und produktive Resets geschützt. Korrekturen und ergänzende Notizen verwenden die vorhandenen nachvollziehbaren Fachpfade; keine nachträgliche Bearbeitung per Entwicklerwerkzeug. Lokal erfasster Benutzername und Gerätezeit sind keine externe Identitäts- oder Zeitbestätigung.
- Geräteschutz, Browserdatenlöschung und externe Ablage liegen außerhalb dieser Schutzmechanismen. Ein App-Update ist kein Backup. Die Sicherungsdatei darf aktuell höchstens 64 MiB groß sein; diese Grenze gilt bei Erstellung und Einlesen. Keine Altdaten löschen, um sie zu unterschreiten.

Technische Verträge: [Persistenz](persistence.md), [Backup/Restore](backup-restore.md), [Export](export.md), [Dokumente/PDF](documents-pdf.md), [Behandlungsdokumentation](treatment-documentation.md).

## 3. Sicherung und laufende Ausgabe

**Vorgeschlagener Mindestablauf – betriebliche Bestätigung noch OFFEN:**

1. Nach Geschäftstagen mit neuen Vorgängen eine verschlüsselte Gesamtsicherung erstellen; zusätzlich vor Updates, Wiederherstellungen und Gerätewechseln. Die App-Erinnerung ersetzt diese Betriebsregel nicht.
2. Unter `Einstellungen → Sicherung & Wiederherstellung` die Sicherung vorbereiten und anschließend ausdrücklich speichern oder teilen. Im gewählten Speicherort prüfen, ob die Datei tatsächlich vorhanden ist. Eine Übergabemeldung beweist weder Speicherung noch Wiederherstellbarkeit.
3. Eine geräteunabhängige Kopie und mehrere Generationen erhalten. Die einzige Sicherung darf nicht nur auf dem Produktivgerät liegen. Letzte nachweislich verwendbare Sicherungen nicht still überschreiben.
4. Ausgegebene Beleg-PDFs bis zur Abnahme der identischen Reproduktion zusätzlich über das vorhandene Speichern extern ablegen. Eindeutige Zuordnung über Unternehmen/Profil und Belegnummer; Ausgabeversionen nicht still ersetzen. Steuerberater-ZIP ergänzend für den gewählten Zeitraum und das betreffende Unternehmen ablegen; Filter prüfen.
5. Sicherungskennwort getrennt und geschützt verwahren; Wiederherstellungszugang für die verantwortliche Person sicherstellen. FRECKA kann das Kennwort nicht zurücksetzen. Das Vollbackup enthält besonders sensible Behandlungsdaten und ist nicht die reguläre Übergabe an die Steuerberatung.

| Noch einzutragende Betriebsregel | Festlegung |
| --- | --- |
| Bestätigter Sicherungsrhythmus und verantwortliche Person | OFFEN |
| Primärer externer Speicherort, Anbieter und tatsächlicher Speicherstandort | OFFEN |
| Zweite unabhängige Kopie, Aktualisierung und Zuständigkeit | OFFEN |
| Schutz vor Überschreiben/Löschen, Versionierung und Wiederherstellung externer Dateien | OFFEN |
| Generationen, periodische Aufbewahrungsstände und zulässige Löschung | OFFEN – nach Unterlagenart fachlich festlegen |
| Geschützte Kennwortverwahrung und Vertretungszugang, ohne Kennwort selbst | OFFEN |
| Ablage ausgegebener PDFs, Zuordnung und Vollständigkeitskontrolle | OFFEN |

Eine kundeneigene Cloud ist kein automatischer Aufbewahrungsnachweis. Anbieterbedingungen, Speicherstandort, Zugriff und Schutzmaßnahmen sind für den konkreten Betrieb zu prüfen. Aus der Dateiauswahl folgt keine automatische Cloudintegration durch FRECKA.

## 4. Wiederherstellung, Störungen und Gerätewechsel

- Restore ersetzt den Gesamtbestand atomar; es ist kein Merge. Alle enthaltenen Unternehmensprofile sowie Rezept- und Behandlungsdaten beachten. Bestehende Verlustsperren nicht umgehen.
- Vor einem Restore auf vorhandenem Bestand das verlangte aktuelle Sicherheitsbackup ausdrücklich ausgeben und dessen tatsächliche Ablage kontrollieren. Bei einer Sperre die Ursache klären; keine Browserdaten löschen, um den Schutz zu umgehen.
- Auf einem leeren Ersatzgerät kennt FRECKA keine späteren Vorgänge des verlorenen Geräts. Vor neuen Geschäftsvorgängen Belege, Zahlungen, Korrekturen, Gutscheinbewegungen und Nummern seit dem Sicherungszeitpunkt abgleichen. Fehlende Vorgänge nicht erfinden. Keine parallele produktive Weiterarbeit mit abweichenden Kopien.
- Bei fehlgeschlagener Sicherung, Integritätsfehlern, erreichtem Größenlimit oder unklarer Datenlücke letzte vorhandene Sicherungen bewahren, Fehler datensparsam dokumentieren und zuständige Person einschalten. Weiteres Vorgehen vor datenverlustgefährdenden Eingriffen klären. Keine eigenständige Altbestandsreparatur oder Entwickler-Resets.
- Wiederherstellungsproben nur in einer getrennten Testumgebung ohne produktiven Bestand durchführen. Zugriff auf reale sensible Testdaten begrenzen und deren anschließenden sicheren Umgang festlegen. Produktivdaten nicht zum Test überschreiben; Lizenzgrenzen bleiben bestehen.

**Prüfprotokoll je Probe:** Datum, prüfende Person, Sicherungsdatei und deren Zeitpunkt, Quell-/Zielversion, getestete Umgebung, Ergebnis und Abweichungen. Mindestens Unternehmensprofile, Bestandszahlen, ausgewählte Beleg-IDs/-nummern, Nummernstände, Zahlungen, Gutscheinrestwerte/-historien, Notizen sowie Rezept-/Behandlungszuordnungen vergleichen. PDF/CSV-Stichproben auf Inhalt und Zuordnung prüfen. Ein bestandener Einzeltest belegt keine unbegrenzte Zukunftskompatibilität.

**Prüfintervall, verantwortliche Person, letzte Probe und Störungskontakt:** OFFEN.

## 5. Aufbewahrung, Lesbarkeit und Verfahrensänderungen

Rechnungen und Buchungsbelege unterliegen grundsätzlich achtjährigen Aufbewahrungsfristen; für bestimmte Bücher/Aufzeichnungen gelten zehn, für andere erfasste Unterlagen sechs Jahre. Fristbeginn und Verlängerungen sind unterlagenbezogen zu beachten. Das ist keine pauschale Löschfreigabe für Gesamtbackups. Rechtsgrundlagen: [§ 147 AO](https://www.gesetze-im-internet.de/ao_1977/__147.html), [§ 14b UStG](https://www.gesetze-im-internet.de/ustg_1980/__14b.html).

Die betriebsspezifische Zuordnung einschließlich Rezept-/Behandlungsdaten und datenschutzgerechter Löschung ist **OFFEN**. Steuerliche Fristen nicht ungeprüft auf Gesundheitsdaten übertragen. Gesetzliche oder verfahrensbedingte Aufbewahrungshindernisse vor einer Löschung prüfen lassen. FRECKA implementiert keine automatische Fristenlöschung.

Die gespeicherten Daten müssen langfristig zugänglich, lesbar und soweit erforderlich maschinell auswertbar bleiben. Die tatsächliche Verfahrensweise und ihre Änderungen sind nachvollziehbar zu dokumentieren; Umfang und Ausgestaltung richten sich nach dem Betrieb. Maßstab: [BMF – GoBD, insbesondere Aufbewahrung und Verfahrensdokumentation](https://ao.bundesfinanzministerium.de/ao/2026/Anhaenge/BMF-Schreiben-und-gleichlautende-Laendererlasse/Anhang-33/inhalt.html).

Dafür verwendete Softwarestände anhand unveränderlicher Releases, Version/Build und zugehöriger Dokumentation nachvollziehbar erhalten oder einen geprüften Kompatibilitäts-/Überführungsweg nachweisen. Nur ein Release-Archiv garantiert keine künftige Ausführbarkeit auf iOS. Ein ungeprüftes Downgrade über neueren Geschäftsdaten ist kein Wiederherstellungsverfahren.

**Noch nicht nachgewiesen:** inhaltlich identische Reproduktion ursprünglich ausgegebener Dokumente nach späteren Zustands- und Rendereränderungen. Die zusätzliche Ablage der tatsächlich ausgegebenen PDFs ist die hier vorgeschlagene konservative Zwischenmaßnahme, keine Behauptung einer generellen gesetzlichen Pflicht zu einer neuen PDF-Archivengine. Abnahme und langfristiger Umgang mit strukturierten Daten bleiben erforderlich.

| Freigabegate | Status/Nachweis |
| --- | --- |
| Betriebsangaben und tatsächlich praktizierte Sicherungs-/Ablageschritte vollständig | OFFEN |
| Fristen, Speicherbedingungen und Schutz-/Löschverfahren fachlich geprüft | OFFEN |
| Reale Wiederherstellungsprobe einschließlich sensibler Bestände und Größenreserve | OFFEN |
| Aufbewahrung ausgegebener Dokumente und langfristige Reproduktion/Lesbarkeit abgenommen | OFFEN |
| Verfahren für prüfungsgeeignete Datenbereitstellung einschließlich Struktur-/Feldbeschreibung abgestimmt | OFFEN; bestehender Steuerberaterexport ist keine bestätigte DATEV- oder umfassende Prüfungsschnittstelle |
| Reale iPhone-/iPad-Abnahme des einzusetzenden Softwarestands | OFFEN; frühere Beta-Tests ersetzen keine Abnahme späterer Änderungen |
| Fachliche und betriebliche Gesamtfreigabe | OFFEN |

Jede Änderung dieser ausgefüllten Verfahrensbeschreibung mit Version, Gültigkeitsbeginn, verantwortlicher Person und Anlass festhalten; Vorgängerstände erhalten, soweit sie zum Verständnis aufbewahrter Vorgänge erforderlich sind. Weder diese Vorlage noch bestandene Softwaretests erklären FRECKA oder den konkreten Betrieb pauschal für revisionssicher, GoBD-konform oder produktiv freigegeben.
