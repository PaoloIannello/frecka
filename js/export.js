(() => {
  "use strict";

  const constants = Object.freeze({
    exportFormat: "FRECKA_EXPORT",
    exportFormatVersion: 1,
    csvDelimiter: ";",
    csvLineEnding: "\r\n",
    csvBom: "\uFEFF",
    dateFormat: "TT.MM.JJJJ",
    timeFormat: "HH:mm",
    exportTypes: Object.freeze(["tax-advisor", "own-data"]),
    periodTypes: Object.freeze(["current-month", "last-month", "custom"])
  });

  const csvDefinitions = Object.freeze({
    receipts: Object.freeze({
      filename: "Belege.csv",
      columns: Object.freeze([
        ["Belegnummer", "receiptNumber"],
        ["Belegart", "receiptType"],
        ["Datum", "date"],
        ["Uhrzeit", "time"],
        ["Geschäftsbereich", "businessArea"],
        ["Leistungsort", "serviceLocation"],
        ["Leistungsort-Anschrift", "serviceLocationAddress"],
        ["Verwendete Steuernummer", "taxNumber"],
        ["Kunde", "customer"],
        ["Netto", "net"],
        ["Steuer", "tax"],
        ["Brutto", "gross"],
        ["Zahlungsstatus", "paymentStatus"],
        ["Zahlungsart", "paymentMethod"],
        ["Storno", "cancellation"],
        ["Gutschrift", "credit"],
        ["Rechnungsform", "invoiceKind"],
        ["Leistung von", "serviceFrom"],
        ["Leistung bis", "serviceTo"],
        ["Steuerereignis", "taxEvent"], ["Gutscheinart", "voucherType"],
        ["Steuerlich erfasstes Brutto", "taxableGross"],
        ["Bereits versteuerter Gutscheinanteil", "alreadyTaxedGross"],
        ["Nicht steuerbare Gutscheinausgabe", "nonTaxableIssue"],
        ["Gutscheinzahlung", "voucherAmount"], ["Zuzahlung", "remainderAmount"],
        ["Gutscheinverkaufsbeleg", "voucherSaleReceipt"]
      ])
    }),
    positions: Object.freeze({
      filename: "Belegpositionen.csv",
      columns: Object.freeze([
        ["Belegnummer", "receiptNumber"],
        ["Position", "position"],
        ["Bezeichnung", "name"],
        ["Typ", "type"],
        ["Menge", "quantity"],
        ["Einzelpreis", "unitPrice"],
        ["Rabatt", "discount"],
        ["Steuersatz", "taxRate"],
        ["Netto", "net"],
        ["Steuer", "tax"],
        ["Brutto", "gross"], ["Steuerereignis", "taxEvent"],
        ["Steuerlich erfasstes Brutto", "taxableGross"], ["Bereits versteuerter Gutscheinanteil", "alreadyTaxedGross"]
      ])
    }),
    summary: Object.freeze({
      filename: "Übersicht.csv",
      columns: Object.freeze([
        ["Zeilenart", "rowType"],
        ["Geschäftsbereich", "businessArea"],
        ["Steuersatz", "taxRate"],
        ["Anzahl Belege", "receiptCount"],
        ["Netto", "net"],
        ["Steuer", "tax"],
        ["Brutto", "gross"], ["Summenart", "category"]
      ])
    }),
    vouchers: Object.freeze({
      filename: "Gutscheine.csv",
      columns: Object.freeze([
        ["Code", "code"],
        ["Status", "status"],
        ["Ausstellungsdatum", "issuedDate"],
        ["Ursprungswert", "issuedValue"],
        ["Restwert", "balance"],
        ["Verkaufsbeleg", "saleReceipt"],
        ["Geschäftsbereich", "businessArea"],
        ["Kunde", "customer"], ["Gutscheinart", "voucherType"]
      ])
    }),
    voucherHistory: Object.freeze({
      filename: "Gutschein-Historie.csv",
      columns: Object.freeze([
        ["Code", "code"],
        ["Ereignis", "event"],
        ["Datum", "date"],
        ["Uhrzeit", "time"],
        ["Betrag", "amount"],
        ["Restwert danach", "balanceAfter"],
        ["Belegnummer", "receiptNumber"], ["Geschäftsbereich", "businessArea"], ["Steuerereignis", "taxEvent"]
      ])
    }),
    customers: Object.freeze({
      filename: "Kunden.csv",
      columns: Object.freeze([
        ["Kunden-ID", "id"],
        ["Status", "status"],
        ["Vorname", "firstName"],
        ["Nachname", "lastName"],
        ["Firma", "companyName"],
        ["Telefon", "phone"],
        ["Mobil", "mobile"],
        ["E-Mail", "email"],
        ["Straße", "street"],
        ["PLZ", "postalCode"],
        ["Ort", "city"],
        ["Erstellt", "createdAt"],
        ["Aktualisiert", "updatedAt"]
      ])
    })
  });

  class ExportError extends Error {
    constructor(code, message) {
      super(message);
      this.name = "ExportError";
      this.code = code;
      this.userMessage = message;
    }
  }

  const isPlainObject = value => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const text = value => value == null ? "" : String(value).trim();
  const finiteNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

  function snapshotCompanyIdentity(company) {
    const resolver = globalThis.FRECKA_PERSISTENCE?.companyIdentity;
    if (typeof resolver !== "function") {
      throw new ExportError("INVALID_SNAPSHOT", "Die Unternehmensdarstellung des FRECKA-Datensnapshots ist nicht verfügbar.");
    }
    return resolver(company);
  }

  function projectOwnCompany(company) {
    const identity = snapshotCompanyIdentity(company);
    return Object.freeze({
      name: identity.name,
      owner: identity.owner,
      contactPerson: text(company?.contactPerson),
      street: text(company?.street),
      houseNumber: text(company?.houseNumber),
      postalCode: text(company?.zip),
      city: text(company?.city),
      country: text(company?.country),
      phone: text(company?.phone),
      email: text(company?.email),
      website: text(company?.website),
      taxNumber: text(company?.taxNumber),
      vatId: text(company?.vatId),
      updatedAt: text(company?.updatedAt),
      logo: isPlainObject(company?.logo) ? Object.freeze({
        formatVersion: finiteNumber(company.logo.formatVersion, 1),
        assetId: text(company.logo.assetId),
        name: text(company.logo.name),
        mimeType: text(company.logo.mimeType),
        size: finiteNumber(company.logo.size),
        updatedAt: text(company.logo.updatedAt)
      }) : null
    });
  }

  function projectOwnOperatingSettings(settings) {
    const profile = activeCompanyProfile(settings);
    const activeAreas = (Array.isArray(settings?.businessAreas) ? settings.businessAreas : [])
      .filter(area => area?.companyId === profile.id && area?.active !== false);
    const defaultArea = activeAreas.find(area => area?.isDefault === true) || activeAreas[0] || null;
    const taxSettings = isPlainObject(profile?.taxSettings) ? profile.taxSettings : {};
    const receiptSettings = isPlainObject(profile?.receiptSettings) ? profile.receiptSettings : {};
    const backupInterval = new Set(["48-hours", "5-days", "weekly"]).has(settings?.backupReminder?.interval)
      ? settings.backupReminder.interval
      : "weekly";
    const paymentChoices = (Array.isArray(profile?.paymentChoices) ? profile.paymentChoices : []).map((choice, index) => Object.freeze({
      id: text(choice?.id),
      title: text(choice?.title),
      active: choice?.active !== false,
      order: index + 1
    }));
    return Object.freeze({
      logoAssets: Object.freeze((Array.isArray(settings?.logoAssets) ? settings.logoAssets : []).map(asset => Object.freeze({
        formatVersion: finiteNumber(asset?.formatVersion, 1),
        assetId: text(asset?.assetId),
        fileName: text(asset?.fileName),
        mimeType: text(asset?.mimeType),
        size: finiteNumber(asset?.size),
        createdAt: text(asset?.createdAt)
      }))),
      currency: text(receiptSettings.currency) || "EUR",
      language: text(receiptSettings.language) || "Deutsch",
      taxStatus: text(taxSettings.status),
      defaultTaxRate: finiteNumber(taxSettings.defaultRate),
      activeTaxRates: Object.freeze((Array.isArray(taxSettings.rates) ? taxSettings.rates : [])
        .filter(rate => rate?.active !== false)
        .map(rate => finiteNumber(rate?.rate))),
      defaultBusinessArea: defaultArea ? Object.freeze({ id: text(defaultArea.id), label: text(defaultArea.label) }) : null,
      businessAreas: Object.freeze(activeAreas.map(area => Object.freeze({
        id: text(area.id),
        label: text(area.label),
        visibleName: text(area.visibleName),
        logoMode: ["company", "custom", "none"].includes(area.logoMode) ? area.logoMode : "company",
        logo: isPlainObject(area.logo) ? Object.freeze({
          formatVersion: finiteNumber(area.logo.formatVersion, 1),
          assetId: text(area.logo.assetId),
          name: text(area.logo.name),
          mimeType: text(area.logo.mimeType),
          size: finiteNumber(area.logo.size),
          updatedAt: text(area.logo.updatedAt)
        }) : null
      }))),
      paymentChoices: Object.freeze(paymentChoices),
      receiptNumbering: Object.freeze({
        yearPrefix: text(receiptSettings.yearPrefix),
        nextNumber: Number.isInteger(receiptSettings.nextNumber) ? receiptSettings.nextNumber : null
      }),
      receiptTexts: Object.freeze({
        footerText: text(receiptSettings.footerText),
        thankYouText: text(receiptSettings.thankYouText)
      }),
      backupReminder: Object.freeze({ interval: backupInterval })
    });
  }

  function activeCompanyProfile(settings) {
    const resolver = globalThis.FRECKA_PERSISTENCE?.activeCompanyProfile;
    if (typeof resolver !== "function") {
      throw new ExportError("INVALID_SNAPSHOT", "Die zentrale Unternehmensprofilauflösung ist nicht verfügbar.");
    }
    return resolver(settings);
  }

  function projectActiveUser(settings, tenantId) {
    const users = Array.isArray(settings?.users) ? settings.users : [];
    const activeUser = users.find(user => text(user?.id) === text(settings?.activeUserId) && user?.active === true);
    if (users.length !== 1 || !activeUser || text(activeUser.tenantId) !== text(tenantId)) {
      throw new ExportError("INVALID_SNAPSHOT", "Der lokale Benutzer des FRECKA-Datensnapshots ist nicht eindeutig.");
    }
    return Object.freeze({
      formatVersion: finiteNumber(activeUser.formatVersion, 1),
      id: text(activeUser.id),
      tenantId: text(activeUser.tenantId),
      displayName: text(activeUser.displayName),
      active: true,
      createdAt: text(activeUser.createdAt),
      updatedAt: text(activeUser.updatedAt)
    });
  }

  function projectLocalLicense(settings, tenantId) {
    const license = activeCompanyProfile(settings)?.license;
    const validTimestamp = value => typeof value === "string" && Number.isFinite(Date.parse(value));
    if (!isPlainObject(license)
      || license.formatVersion !== 2
      || !text(license.licenseId)
      || text(license.localTenantId) !== text(tenantId)
      || (license.serverTenantId !== null && !text(license.serverTenantId))
      || text(license.productId) !== "frecka.core"
      || license.majorVersion !== 1
      || (license.linkedAt !== null && !validTimestamp(license.linkedAt))
      || Boolean(license.serverTenantId) !== Boolean(license.linkedAt)) {
      throw new ExportError("INVALID_SNAPSHOT", "Die lokale Lizenz des FRECKA-Datensnapshots ist nicht eindeutig.");
    }
    return Object.freeze({
      formatVersion: license.formatVersion,
      localTenantId: text(license.localTenantId),
      licenseId: text(license.licenseId),
      serverTenantId: license.serverTenantId,
      productId: license.productId,
      majorVersion: license.majorVersion,
      linkedAt: license.linkedAt
    });
  }

  function projectTseSettings(settings) {
    const tseSettings = activeCompanyProfile(settings)?.tseSettings;
    if (!isPlainObject(tseSettings)
      || tseSettings.formatVersion !== 1
      || text(tseSettings.provider) !== "fiskaly SIGN DE"
      || tseSettings.enabled !== false
      || text(tseSettings.setupStatus) !== "not-configured"
      || text(tseSettings.connectionStatus) !== "not-connected") {
      throw new ExportError("INVALID_SNAPSHOT", "Die lokale TSE-Vorbereitung des FRECKA-Datensnapshots ist nicht eindeutig.");
    }
    return Object.freeze({
      formatVersion: tseSettings.formatVersion,
      provider: tseSettings.provider,
      enabled: false,
      setupStatus: tseSettings.setupStatus,
      connectionStatus: tseSettings.connectionStatus
    });
  }

  function clone(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function assertSnapshot(snapshot) {
    if (!isPlainObject(snapshot) || !isPlainObject(snapshot.stores)) {
      throw new ExportError("INVALID_SNAPSHOT", "Der zentrale FRECKA-Datensnapshot ist nicht verfügbar.");
    }
    const required = ["settings", "customers", "receipts", "vouchers"];
    const missing = required.filter(store => !isPlainObject(snapshot.stores[store]));
    if (missing.length
      || !Array.isArray(snapshot.stores.settings.companies)
      || snapshot.stores.settings.companies.length < 1
      || !Array.isArray(snapshot.stores.settings.businessAreas)
      || !Array.isArray(snapshot.stores.customers.customers)
      || !Array.isArray(snapshot.stores.receipts.receipts)
      || !Array.isArray(snapshot.stores.vouchers.vouchers)) {
      throw new ExportError("INVALID_SNAPSHOT", "Der zentrale FRECKA-Datensnapshot ist unvollständig.");
    }
    const validateInvariant = globalThis.FRECKA_PERSISTENCE?.validateVoucherReceiptInvariant;
    if (typeof validateInvariant !== "function") {
      throw new ExportError("INVALID_SNAPSHOT", "Die Prüfung der Gutschein-Verkaufsbelege ist nicht verfügbar.");
    }
    try {
      validateInvariant(snapshot.stores.receipts, snapshot.stores.vouchers);
    } catch (error) {
      throw new ExportError(
        "VOUCHER_RECEIPT_INVARIANT_INVALID",
        error?.userMessage || "Die Gutschein-Verkaufsbelege sind unvollständig oder widersprüchlich. Der Export wurde nicht erstellt."
      );
    }
  }

  function dateKey(value) {
    const source = text(value);
    const iso = source.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    const german = source.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (german) return `${german[3]}-${german[2]}-${german[1]}`;
    return "";
  }

  function validDateKey(value) {
    const match = text(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const candidate = new Date(Date.UTC(year, month - 1, day));
    return candidate.getUTCFullYear() === year
      && candidate.getUTCMonth() === month - 1
      && candidate.getUTCDate() === day;
  }

  function formatDateKey(value) {
    const key = dateKey(value);
    if (!key) return "";
    const [year, month, day] = key.split("-");
    return `${day}.${month}.${year}`;
  }

  function formatTime(value, fallback = "") {
    const source = text(value);
    const isoTime = source.match(/T(\d{2}):(\d{2})/);
    if (isoTime) return `${isoTime[1]}:${isoTime[2]}`;
    const direct = source.match(/^(\d{1,2}):(\d{2})/);
    if (direct) return `${direct[1].padStart(2, "0")}:${direct[2]}`;
    const fallbackTime = text(fallback).match(/^(\d{1,2}):(\d{2})/);
    return fallbackTime ? `${fallbackTime[1].padStart(2, "0")}:${fallbackTime[2]}` : "";
  }

  function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function localDateTimeValue(date) {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${localDateKey(date)}T${hours}:${minutes}:${seconds}`;
  }

  function resolvePeriod(period, referenceDate = new Date()) {
    const type = text(period?.type || period);
    if (!constants.periodTypes.includes(type)) {
      throw new ExportError("INVALID_PERIOD", "Bitte einen gültigen Exportzeitraum auswählen.");
    }
    if (type === "custom") {
      const dateFrom = text(period?.dateFrom);
      const dateTo = text(period?.dateTo);
      if (!validDateKey(dateFrom) || !validDateKey(dateTo) || dateFrom > dateTo) {
        throw new ExportError("INVALID_PERIOD", "Bitte einen gültigen eigenen Zeitraum auswählen.");
      }
      return { type, dateFrom, dateTo };
    }
    const reference = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
    if (!Number.isFinite(reference.getTime())) {
      throw new ExportError("INVALID_PERIOD", "Das Referenzdatum für den Export ist ungültig.");
    }
    const monthOffset = type === "last-month" ? -1 : 0;
    const start = new Date(reference.getFullYear(), reference.getMonth() + monthOffset, 1);
    const end = new Date(reference.getFullYear(), reference.getMonth() + monthOffset + 1, 0);
    return { type, dateFrom: localDateKey(start), dateTo: localDateKey(end) };
  }

  function inRange(value, range) {
    const key = dateKey(value);
    return Boolean(key) && key >= range.dateFrom && key <= range.dateTo;
  }

  function cents(source, centsKey, decimalKey) {
    if (Number.isInteger(source?.[centsKey])) return source[centsKey];
    return Math.round(finiteNumber(source?.[decimalKey]) * 100);
  }

  function germanDecimal(value, digits = 2) {
    const number = finiteNumber(value);
    return number.toFixed(digits).replace(".", ",");
  }

  function moneyFromCents(value) {
    return germanDecimal(finiteNumber(value) / 100, 2);
  }

  function quantity(value) {
    const number = finiteNumber(value, 1);
    return Number.isInteger(number) ? String(number) : germanDecimal(number, 3).replace(/0+$/, "").replace(/,$/, "");
  }

  function customerLabel(customer) {
    if (!isPlainObject(customer)) return "";
    const direct = text(customer.name);
    if (direct) return direct;
    const personal = [text(customer.firstName), text(customer.lastName)].filter(Boolean).join(" ");
    return personal || text(customer.companyName) || text(customer.id);
  }

  function areaSnapshot(source) {
    return source?.businessAreaSnapshot || source?.contextSnapshot?.businessArea || null;
  }

  function locationSnapshot(source) {
    return source?.serviceLocationSnapshot || source?.contextSnapshot?.serviceLocation || null;
  }

  function locationStreetLine(location) {
    const streetName = text(location?.streetName);
    const houseNumber = text(location?.houseNumber);
    return streetName ? [streetName, houseNumber].filter(Boolean).join(" ") : text(location?.street);
  }

  function locationAddress(location) {
    if (!isPlainObject(location)) return "";
    const cityLine = [text(location.zip || location.postalCode), text(location.city)].filter(Boolean).join(" ");
    return [locationStreetLine(location), cityLine].filter(Boolean).join(", ");
  }

  function receiptTaxNumber(receipt) {
    const location = locationSnapshot(receipt);
    const company = receipt?.companySnapshot || receipt?.contextSnapshot?.company || null;
    return text(location?.effectiveTaxNumber) || text(company?.taxNumber);
  }

  function areaId(source) {
    return text(source?.businessAreaId) || text(areaSnapshot(source)?.id);
  }

  function areaLabel(source, settingsAreaById) {
    const snapshot = areaSnapshot(source);
    return text(snapshot?.visibleName) || text(snapshot?.label) || text(settingsAreaById.get(areaId(source))?.label) || areaId(source);
  }

  function matchesArea(source, selectedAreaId) {
    return selectedAreaId === "all" || areaId(source) === selectedAreaId;
  }

  function receiptDateValue(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return text(receipt.voucherSaleCancellationSnapshot.refund.date);
    return text(receipt.date) || text(receipt.completedAt) || text(receipt.createdAt) || text(receipt.sortKey);
  }

  function receiptTimeValue(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return "";
    return text(receipt.time) || text(receipt.completedAt) || text(receipt.createdAt) || text(receipt.sortKey);
  }

  function voucherDateValue(voucher) {
    return text(voucher.soldAt) || text(voucher.soldAtIso) || text(voucher.saleReceipt?.soldAt) || text(voucher.createdAt);
  }

  function voucherTimeValue(voucher) {
    return text(voucher.soldTime) || text(voucher.soldAtIso) || text(voucher.saleReceipt?.soldAt) || text(voucher.createdAt);
  }

  function receiptTypeLabel(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return "Gutschein-Verkaufsstorno";
    if (receipt.correctionSnapshot && (receipt.receiptType === "credit" || receipt.type === "credit")) return receipt.correctionSnapshot.kind === "partial" ? "Teilkorrektur" : "Rechnungskorrektur";
    if (receipt.receiptKind === "voucher-sale") return "Gutscheinverkauf";
    if (receipt.receiptType === "cancellation" || receipt.type === "cancellation") return "Stornobeleg";
    if (receipt.receiptType === "credit" || receipt.type === "credit") return "Gutschrift";
    return "Beleg";
  }

  function positionTypeLabel(type) {
    return ({ service: "Leistung", product: "Produkt", "voucher-sale": "Gutschein" })[type] || text(type) || "Position";
  }

  function paymentStatusLabel(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return "Rückzahlung bestätigt";
    if (receipt.correctionSnapshot) return receipt.correctionSnapshot.refundStatus === "not-recorded" ? "Rückzahlung nicht erfasst" : "Forderung gemindert";
    return receipt.paymentStatus === "open" ? "Offen" : "Bezahlt";
  }

  function paymentMethodLabel(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return text(receipt.voucherSaleCancellationSnapshot.refund.method);
    const method = text(receipt.paymentMethod) || text(receipt.payment);
    const labels = { cash: "Bar", card: "Karte", ec: "Karte", voucher: "Gutschein", later: "Später" };
    return labels[method.toLowerCase()] || method;
  }

  function cancellationLabel(receipt) {
    if (receipt.receiptType === "cancellation" || receipt.type === "cancellation") return "Stornobeleg";
    return receipt.status === "cancelled" ? "Storniert" : "Nein";
  }

  function creditLabel(receipt) {
    if (receipt.correctionSnapshot && (receipt.receiptType === "credit" || receipt.type === "credit")) return receiptTypeLabel(receipt);
    if (receipt.receiptType === "credit" || receipt.type === "credit") return "Gutschrift";
    if (receipt.status === "credited") return "Vollständig";
    if (receipt.status === "partially-credited") return "Teilweise";
    return "Nein";
  }

  function voucherStatusLabel(status) {
    return ({
      active: "Aktiv",
      partially_redeemed: "Teilweise eingelöst",
      redeemed: "Vollständig eingelöst",
      cancelled: "Storniert"
    })[status] || text(status);
  }

  function voucherEventLabel(type) {
    return ({
      sold: "Verkauft",
      partial_redemption: "Teilweise eingelöst",
      full_redemption: "Vollständig eingelöst",
      cancelled: "Storniert",
      credit: "Gutschrift"
    })[type] || text(type);
  }

  function sortByTimestamp(left, right) {
    const leftKey = `${dateKey(left.timestamp)}T${formatTime(left.timestamp, left.time)}`;
    const rightKey = `${dateKey(right.timestamp)}T${formatTime(right.timestamp, right.time)}`;
    return leftKey.localeCompare(rightKey, "de");
  }

  const summaryCategories = Object.freeze({
    taxable: "Steuerlich erfasste Beträge",
    issue: "Nicht steuerbare Mehrzweckausgaben",
    covered: "Bereits versteuerte Einzweckanteile",
    unknown: "Steuerliche Einordnung ungeklärt"
  });

  function receiptContext(receipts) {
    const byId = new Map(receipts.map(receipt => [text(receipt.id), receipt]));
    const byNumber = new Map(receipts.map(receipt => [JSON.stringify([receipt.companyId, text(receipt.number || receipt.receiptNumber)]), receipt]));
    const original = receipt => byId.get(text(receipt.references?.originalReceiptId || receipt.referenceId))
      || byNumber.get(JSON.stringify([receipt.companyId, text(receipt.references?.originalReceiptNumber || receipt.reference)]));
    const voucherRelated = receipt => {
      const visited = new Set();
      for (let current = receipt; current && !visited.has(current); current = original(current)) {
        visited.add(current);
        if (current.receiptKind === "voucher-sale" || current.voucherPayment || text(current.voucherReference)) return true;
      }
      return false;
    };
    return { byId, byNumber, voucherRelated };
  }

  function receiptTaxContext(receipt, context) {
    const cancellation = receipt.voucherSaleCancellationSnapshot;
    if (cancellation) {
      const single = cancellation.sourceTaxSnapshot.taxableAtSale;
      return { unknown: false, taxableGrossCents: single ? cents(receipt, "totalCents", "total") : 0, alreadyTaxedCents: 0,
        issueCents: single ? 0 : cents(receipt, "totalCents", "total"),
        taxEvent: single ? "Einzweckgutschein – Verkaufsstorno" : "Mehrzweckgutschein – Ausgaberückzahlung nicht steuerbar",
        voucherType: single ? "Einzweckgutschein" : "Mehrzweckgutschein", taxableGross: moneyFromCents(single ? receipt.totalCents : 0),
        alreadyTaxedGross: moneyFromCents(0), nonTaxableIssue: moneyFromCents(single ? 0 : receipt.totalCents),
        voucherAmount: "", remainderAmount: "", voucherSaleReceipt: text(context.byId.get(cancellation.saleReceiptId)?.number) };
    }
    const sale = receipt.voucherSaleTaxSnapshot;
    const redemption = receipt.voucherRedemptionTaxSnapshot;
    const unknown = !sale && !redemption && context.voucherRelated(receipt);
    const voucherType = sale?.treatment || redemption?.treatment;
    const typeLabel = voucherType === "single-purpose" ? "Einzweckgutschein"
      : voucherType === "multi-purpose" ? "Mehrzweckgutschein" : unknown ? summaryCategories.unknown : "";
    const taxableGrossCents = unknown ? null : sale?.taxableAtSale === false ? 0
      : redemption ? redemption.taxableGrossCents : cents(receipt, "totalCents", "total");
    const alreadyTaxedCents = redemption?.alreadyTaxedGrossCents || 0;
    const issueCents = sale?.taxableAtSale === false ? sale.valueCents : 0;
    return {
      unknown, taxableGrossCents, alreadyTaxedCents, issueCents,
      taxEvent: unknown ? summaryCategories.unknown : sale ? `${typeLabel} – ${sale.taxableAtSale ? "Verkauf versteuert" : "Ausgabe nicht steuerbar"}`
        : redemption ? `${typeLabel} – ${redemption.treatment === "single-purpose" ? "Einlösung; nur Zuzahlung neu versteuert" : "Leistung bei Einlösung versteuert"}` : "Leistung / Korrektur laut Beleg",
      voucherType: typeLabel,
      taxableGross: taxableGrossCents === null ? "" : moneyFromCents(taxableGrossCents),
      alreadyTaxedGross: unknown ? "" : moneyFromCents(alreadyTaxedCents),
      nonTaxableIssue: unknown ? "" : moneyFromCents(issueCents),
      voucherAmount: receipt.voucherPayment ? moneyFromCents(cents(receipt.voucherPayment, "amountCents", "amount")) : "",
      remainderAmount: receipt.remainderPayment ? moneyFromCents(cents(receipt.remainderPayment, "amountCents", "amount")) : "",
      voucherSaleReceipt: sale ? text(receipt.number || receipt.receiptNumber)
        : redemption ? text(context.byId.get(redemption.saleReceiptId)?.number || context.byId.get(redemption.saleReceiptId)?.receiptNumber) : ""
    };
  }

  function projectReceipts(receipts, range, selectedAreaId, settingsAreaById, context) {
    const selected = receipts
      .filter(receipt => matchesArea(receipt, selectedAreaId) && inRange(receiptDateValue(receipt), range))
      .map(receipt => ({ receipt, timestamp: receiptDateValue(receipt), time: receiptTimeValue(receipt) }))
      .sort(sortByTimestamp)
      .map(entry => entry.receipt);
    const rows = selected.map(receipt => ({
      receiptNumber: text(receipt.receiptNumber) || text(receipt.number),
      receiptType: receiptTypeLabel(receipt),
      date: formatDateKey(receiptDateValue(receipt)),
      time: formatTime(receiptTimeValue(receipt)),
      businessArea: areaLabel(receipt, settingsAreaById),
      serviceLocation: text(locationSnapshot(receipt)?.name),
      serviceLocationAddress: locationAddress(locationSnapshot(receipt)),
      taxNumber: receiptTaxNumber(receipt),
      customer: customerLabel(receipt.customerSnapshot || receipt.customer),
      net: moneyFromCents(cents(receipt, "netTotalCents", "netTotal")),
      tax: moneyFromCents(cents(receipt, "taxTotalCents", "taxTotal")),
      gross: moneyFromCents(cents(receipt, "totalCents", "total")),
      paymentStatus: paymentStatusLabel(receipt),
      paymentMethod: paymentMethodLabel(receipt),
      cancellation: cancellationLabel(receipt),
      credit: creditLabel(receipt),
      invoiceKind: receipt.invoiceSnapshot?.kind === "invoice" ? "Rechnung"
        : receipt.invoiceSnapshot?.kind === "small-amount" ? "Kleinbetragsrechnung" : "",
      serviceFrom: receipt.invoiceSnapshot?.serviceFrom ? formatDateKey(receipt.invoiceSnapshot.serviceFrom) : "",
      serviceTo: receipt.invoiceSnapshot?.serviceTo ? formatDateKey(receipt.invoiceSnapshot.serviceTo) : "",
      ...receiptTaxContext(receipt, context)
    }));
    const positionRows = selected.flatMap(receipt => {
      const positions = Array.isArray(receipt.positions) ? receipt.positions : Array.isArray(receipt.items) ? receipt.items : [];
      return positions.map((position, index) => ({
        receiptNumber: text(receipt.receiptNumber) || text(receipt.number),
        position: index + 1,
        name: text(position.name) || text(position.title),
        type: positionTypeLabel(position.type),
        quantity: quantity(position.quantity),
        unitPrice: moneyFromCents(cents(position, "unitPriceCents", "unitPrice")),
        discount: moneyFromCents(cents(position, "discountCents", "discountTotal")),
        taxRate: receipt.voucherSaleTaxSnapshot?.taxableAtSale === false || receipt.voucherSaleCancellationSnapshot?.sourceTaxSnapshot.taxableAtSale === false ? "" : germanDecimal(position.taxRate, 2),
        net: moneyFromCents(cents(position, "netCents", "netTotal")),
        tax: moneyFromCents(cents(position, "taxCents", "taxAmount")),
        gross: moneyFromCents(cents(position, "grossCents", "total")),
        taxEvent: receiptTaxContext(receipt, context).taxEvent,
        taxableGross: receiptTaxContext(receipt, context).unknown ? ""
          : moneyFromCents(receipt.voucherSaleTaxSnapshot?.taxableAtSale === false || receipt.voucherSaleCancellationSnapshot?.sourceTaxSnapshot.taxableAtSale === false ? 0
            : receipt.voucherRedemptionTaxSnapshot?.treatment === "single-purpose"
              ? cents(position, "netCents", "netTotal") + cents(position, "taxCents", "taxAmount") : cents(position, "grossCents", "total")),
        alreadyTaxedGross: receiptTaxContext(receipt, context).unknown ? ""
          : moneyFromCents(receipt.voucherRedemptionTaxSnapshot?.treatment === "single-purpose"
            ? cents(position, "grossCents", "total") - cents(position, "netCents", "netTotal") - cents(position, "taxCents", "taxAmount") : 0)
      }));
    });
    return { selected, rows, positionRows };
  }

  function storedMoneyGroup(source) {
    const netCents = cents(source, "netCents", "net");
    const taxCents = cents(source, "taxCents", "tax");
    const hasGross = Number.isInteger(source?.grossCents) || Number.isFinite(Number(source?.gross));
    return {
      netCents,
      taxCents,
      grossCents: hasGross ? cents(source, "grossCents", "gross") : netCents + taxCents
    };
  }

  function receiptStoredTotals(receipt) {
    return {
      netCents: cents(receipt, "netTotalCents", "netTotal"),
      taxCents: cents(receipt, "taxTotalCents", "taxTotal"),
      grossCents: cents(receipt, "totalCents", "total")
    };
  }

  function storedTaxGroups(receipt) {
    const sourceGroups = Array.isArray(receipt.taxBreakdown)
      ? receipt.taxBreakdown
      : Array.isArray(receipt.taxGroups) ? receipt.taxGroups : [];
    if (sourceGroups.length) {
      return sourceGroups.map(group => ({
        rate: Number.isFinite(Number(group?.rate)) ? Number(group.rate) : null,
        ...storedMoneyGroup(group)
      }));
    }

    const positions = Array.isArray(receipt.positions) ? receipt.positions : Array.isArray(receipt.items) ? receipt.items : [];
    const byRate = new Map();
    positions.forEach(position => {
      const rate = position?.taxRate === "" || position?.taxRate == null || !Number.isFinite(Number(position.taxRate))
        ? null
        : Number(position.taxRate);
      const key = rate == null ? "unreported" : `rate:${rate}`;
      const current = byRate.get(key) || { rate, netCents: 0, taxCents: 0, grossCents: 0 };
      const stored = {
        netCents: cents(position, "netCents", "netTotal"),
        taxCents: cents(position, "taxCents", "taxAmount"),
        grossCents: cents(position, "grossCents", "total")
      };
      current.netCents += stored.netCents;
      current.taxCents += stored.taxCents;
      current.grossCents += stored.grossCents;
      byRate.set(key, current);
    });
    const grouped = [...byRate.values()];
    const groupedTotals = grouped.reduce((sum, group) => ({
      netCents: sum.netCents + group.netCents,
      taxCents: sum.taxCents + group.taxCents,
      grossCents: sum.grossCents + group.grossCents
    }), { netCents: 0, taxCents: 0, grossCents: 0 });
    const receiptTotals = receiptStoredTotals(receipt);
    const positionsHaveStoredValues = Object.values(groupedTotals).some(value => value !== 0)
      || Object.values(receiptTotals).every(value => value === 0);
    return grouped.length && positionsHaveStoredValues
      ? grouped
      : [{ rate: null, ...receiptTotals }];
  }

  function createSummaryRows(receipts, settingsAreaById, context) {
    const categories = new Map();
    const add = (category, receipt) => {
      if (!categories.has(category)) categories.set(category, []);
      categories.get(category).push(receipt);
    };
    receipts.forEach(receipt => {
      const tax = receiptTaxContext(receipt, context);
      if (tax.unknown) { add(summaryCategories.unknown, receipt); return; }
      if (receipt.voucherSaleCancellationSnapshot?.sourceTaxSnapshot.taxableAtSale === false) { add(summaryCategories.issue, receipt); return; }
      if (receipt.voucherSaleTaxSnapshot?.taxableAtSale === false) { add(summaryCategories.issue, receipt); return; }
      if (tax.alreadyTaxedCents > 0) {
        add(summaryCategories.covered, { ...receipt, netTotalCents: 0, taxTotalCents: 0, totalCents: tax.alreadyTaxedCents });
        if (tax.taxableGrossCents === 0) return;
      }
      add(summaryCategories.taxable, { ...receipt, totalCents: tax.taxableGrossCents });
    });
    // No grand total across unlike events: issue, use and revenue are not additive.
    if (!receipts.length) return Object.freeze(createSummarySection([], settingsAreaById).map(row => Object.freeze({ ...row, category: summaryCategories.taxable })));
    return Object.freeze(Object.values(summaryCategories).flatMap(category => {
      const entries = categories.get(category);
      if (!entries?.length) return [];
      const nonTax = category === summaryCategories.issue || category === summaryCategories.covered;
      return createSummarySection(entries, settingsAreaById, nonTax).map(row => Object.freeze({ ...row,
        ...(nonTax ? { net: "", tax: "" } : {}), category }));
    }));
  }

  function createSummarySection(receipts, settingsAreaById, nonTax = false) {
    const areaTotals = new Map();
    const taxTotals = new Map();
    const grand = { receiptIds: new Set(), netCents: 0, taxCents: 0, grossCents: 0 };

    receipts.forEach((receipt, index) => {
      const receiptId = text(receipt.id) || text(receipt.receiptNumber) || text(receipt.number) || `receipt-${index + 1}`;
      const businessAreaId = areaId(receipt) || "unassigned";
      const businessArea = areaLabel(receipt, settingsAreaById) || "Nicht zugeordnet";
      const receiptTotals = receiptStoredTotals(receipt);
      const area = areaTotals.get(businessAreaId) || {
        businessAreaId,
        businessArea,
        receiptIds: new Set(),
        netCents: 0,
        taxCents: 0,
        grossCents: 0
      };
      area.receiptIds.add(receiptId);
      area.netCents += receiptTotals.netCents;
      area.taxCents += receiptTotals.taxCents;
      area.grossCents += receiptTotals.grossCents;
      areaTotals.set(businessAreaId, area);

      grand.receiptIds.add(receiptId);
      grand.netCents += receiptTotals.netCents;
      grand.taxCents += receiptTotals.taxCents;
      grand.grossCents += receiptTotals.grossCents;

      (nonTax ? [{ rate: null, ...receiptTotals }] : storedTaxGroups(receipt)).forEach(group => {
        const rateKey = group.rate == null ? "unreported" : `rate:${group.rate}`;
        const key = `${businessAreaId}\u0000${rateKey}`;
        const taxGroup = taxTotals.get(key) || {
          businessAreaId,
          businessArea,
          rate: group.rate,
          receiptIds: new Set(),
          netCents: 0,
          taxCents: 0,
          grossCents: 0
        };
        taxGroup.receiptIds.add(receiptId);
        taxGroup.netCents += group.netCents;
        taxGroup.taxCents += group.taxCents;
        taxGroup.grossCents += group.grossCents;
        taxTotals.set(key, taxGroup);
      });
    });

    const moneyRow = (rowType, businessArea, taxRate, totals) => Object.freeze({
      rowType,
      businessArea,
      taxRate,
      receiptCount: totals.receiptIds.size,
      net: moneyFromCents(totals.netCents),
      tax: moneyFromCents(totals.taxCents),
      gross: moneyFromCents(totals.grossCents)
    });
    const rows = [];
    [...areaTotals.values()]
      .sort((left, right) => left.businessArea.localeCompare(right.businessArea, "de"))
      .forEach(area => {
        [...taxTotals.values()]
          .filter(group => group.businessAreaId === area.businessAreaId)
          .sort((left, right) => {
            if (left.rate == null) return 1;
            if (right.rate == null) return -1;
            return left.rate - right.rate;
          })
          .forEach(group => rows.push(moneyRow(
            "Steuersatz",
            group.businessArea,
            nonTax ? "Nicht anwendbar" : group.rate == null ? "Nicht ausgewiesen" : germanDecimal(group.rate, 2),
            group
          )));
        rows.push(moneyRow("Geschäftsbereich gesamt", area.businessArea, "", area));
      });
    rows.push(moneyRow("Gesamtsumme", "Alle Geschäftsbereiche", "", grand));
    return Object.freeze(rows);
  }

  function projectVouchers(vouchers, range, selectedAreaId, settingsAreaById, context) {
    const areaVouchers = vouchers.filter(voucher => matchesArea(voucher, selectedAreaId));
    const selected = areaVouchers
      .filter(voucher => inRange(voucherDateValue(voucher), range))
      .map(voucher => ({ voucher, timestamp: voucherDateValue(voucher), time: voucherTimeValue(voucher) }))
      .sort(sortByTimestamp)
      .map(entry => entry.voucher);
    const rows = selected.map(voucher => ({
      code: text(voucher.code),
      status: voucherStatusLabel(voucher.status),
      issuedDate: formatDateKey(voucherDateValue(voucher)),
      issuedValue: moneyFromCents(cents(voucher, "issuedValueCents", "issuedValue")),
      balance: moneyFromCents(cents(voucher, "currentValueCents", "currentValue")),
      saleReceipt: text(voucher.saleReceipt?.number) || text(voucher.saleReceiptReference),
      businessArea: areaLabel(voucher, settingsAreaById),
      customer: customerLabel(voucher.customerSnapshot || voucher.customer),
      voucherType: context.byId.get(text(voucher.saleReceipt?.id))?.voucherSaleTaxSnapshot?.treatment === "single-purpose"
        ? "Einzweckgutschein" : context.byId.get(text(voucher.saleReceipt?.id))?.voucherSaleTaxSnapshot?.treatment === "multi-purpose"
          ? "Mehrzweckgutschein" : summaryCategories.unknown
    }));
    const historyEntries = vouchers.flatMap(voucher => (Array.isArray(voucher.history) ? voucher.history : []).map((history, index) => ({
      voucher,
      history,
      receipt: context.byId.get(text(history.receiptReference)) || context.byNumber.get(JSON.stringify([voucher.companyId, text(history.receiptNumber)])),
      index,
      timestamp: text(history.date) || text(history.occurredAt),
      time: text(history.time) || text(history.occurredAt)
    })));
    const selectedHistoryEntries = historyEntries
      .filter(entry => matchesArea(entry.receipt || entry.voucher, selectedAreaId) && inRange(entry.timestamp, range))
      .sort((left, right) => sortByTimestamp(left, right) || left.index - right.index);
    const historyRows = selectedHistoryEntries.map(({ voucher, history, receipt, timestamp, time }) => ({
      code: text(voucher.code),
      event: voucherEventLabel(history.type),
      date: formatDateKey(timestamp) || text(history.date),
      time: receipt?.voucherSaleCancellationSnapshot ? "" : formatTime(time),
      amount: moneyFromCents(cents(history, "amountCents", "amount")),
      balanceAfter: moneyFromCents(cents(history, "balanceAfterCents", "balanceAfter")),
      receiptNumber: text(history.receiptNumber) || text(history.receiptReference),
      businessArea: areaLabel(receipt || voucher, settingsAreaById),
      taxEvent: receipt ? receiptTaxContext(receipt, context).taxEvent : summaryCategories.unknown
    }));
    return { selected, rows, selectedHistoryEntries, historyRows };
  }

  function projectCustomers(customers, receiptSelection, voucherSelection, voucherHistorySelection) {
    const referencedIds = new Set();
    receiptSelection.forEach(receipt => {
      const id = text(receipt.customerId) || text(receipt.customerSnapshot?.id) || text(receipt.customer?.id);
      if (id) referencedIds.add(id);
    });
    [...voucherSelection, ...voucherHistorySelection.map(entry => entry.voucher)].forEach(voucher => {
      const id = text(voucher.customerId) || text(voucher.customerSnapshot?.id) || text(voucher.customer?.id);
      if (id) referencedIds.add(id);
    });
    return customers
      .filter(customer => referencedIds.has(text(customer.id)))
      .sort((left, right) => customerLabel(left).localeCompare(customerLabel(right), "de"))
      .map(customer => ({
        id: text(customer.id),
        status: customer.active === false ? "Deaktiviert" : "Aktiv",
        firstName: text(customer.firstName),
        lastName: text(customer.lastName),
        companyName: text(customer.companyName),
        phone: text(customer.phone),
        mobile: text(customer.mobile),
        email: text(customer.email),
        street: text(customer.street),
        postalCode: text(customer.postalCode) || text(customer.zip),
        city: text(customer.city),
        createdAt: formatDateKey(customer.createdAt),
        updatedAt: formatDateKey(customer.updatedAt)
      }));
  }

  function normalizeOptions(options = {}) {
    const exportType = text(options.exportType || options.type) || "tax-advisor";
    if (!constants.exportTypes.includes(exportType)) {
      throw new ExportError("INVALID_EXPORT_TYPE", "Bitte einen gültigen Exporttyp auswählen.");
    }
    const range = options.range?.dateFrom
      ? resolvePeriod({ type: "custom", dateFrom: options.range.dateFrom, dateTo: options.range.dateTo })
      : resolvePeriod({
        type: options.periodType || options.period || "current-month",
        dateFrom: options.dateFrom,
        dateTo: options.dateTo
      }, options.referenceDate || new Date());
    return {
      exportType,
      range,
      businessAreaId: text(options.businessAreaId) || "all",
      includeCustomers: exportType === "own-data" && options.includeCustomers === true,
      generatedAt: options.generatedAt || localDateTimeValue(new Date())
    };
  }

  function createExportProjection(snapshot, options = {}) {
    assertSnapshot(snapshot);
    const normalized = normalizeOptions(options);
    const settings = snapshot.stores.settings;
    const profile = activeCompanyProfile(settings);
    const companyReceipts = snapshot.stores.receipts.receipts.filter(receipt => text(receipt.companyId) === text(profile.id));
    const companyVouchers = snapshot.stores.vouchers.vouchers.filter(voucher => text(voucher.companyId) === text(profile.id));
    const context = receiptContext(companyReceipts);
    const settingsAreaById = new Map(settings.businessAreas
      .filter(area => text(area.companyId) === text(profile.id))
      .map(area => [text(area.id), area]));
    if (normalized.businessAreaId !== "all" && !settingsAreaById.has(normalized.businessAreaId)) {
      throw new ExportError("INVALID_BUSINESS_AREA", "Der ausgewählte Geschäftsbereich ist im Snapshot nicht vorhanden.");
    }
    const receipts = projectReceipts(
      companyReceipts,
      normalized.range,
      normalized.businessAreaId,
      settingsAreaById, context
    );
    const vouchers = projectVouchers(
      companyVouchers,
      normalized.range,
      normalized.businessAreaId,
      settingsAreaById, context
    );
    const customerRows = normalized.includeCustomers
      ? projectCustomers(snapshot.stores.customers.customers, receipts.selected, vouchers.selected, vouchers.selectedHistoryEntries)
      : [];
    const selectedArea = settingsAreaById.get(normalized.businessAreaId);
    const company = snapshotCompanyIdentity(profile.company);
    const activeUser = projectActiveUser(settings, snapshot.tenantId);
    const localLicense = projectLocalLicense(settings, snapshot.tenantId);
    const tseSettings = normalized.exportType === "own-data" ? projectTseSettings(settings) : null;
    const projection = {
      exportFormat: constants.exportFormat,
      exportFormatVersion: constants.exportFormatVersion,
      exportType: normalized.exportType,
      generatedAt: normalized.generatedAt,
      tenantId: text(snapshot.tenantId),
      appVersion: text(snapshot.app?.version) || "Unbekannt",
      companyName: company.name,
      companyOwner: company.owner,
      companyDisplayName: company.displayName,
      company: normalized.exportType === "own-data" ? projectOwnCompany(profile.company) : null,
      activeUser: normalized.exportType === "own-data" ? activeUser : null,
      license: normalized.exportType === "own-data" ? localLicense : null,
      tseSettings,
      operatingSettings: normalized.exportType === "own-data" ? projectOwnOperatingSettings(settings) : null,
      range: Object.freeze(clone(normalized.range)),
      businessAreaId: normalized.businessAreaId,
      businessAreasLabel: normalized.businessAreaId === "all" ? "Alle" : text(selectedArea?.label) || normalized.businessAreaId,
      includeCustomers: normalized.includeCustomers,
      receipts: Object.freeze(receipts.rows.map(row => Object.freeze(row))),
      receiptPositions: Object.freeze(receipts.positionRows.map(row => Object.freeze(row))),
      summary: createSummaryRows(receipts.selected, settingsAreaById, context),
      vouchers: Object.freeze(vouchers.rows.map(row => Object.freeze(row))),
      voucherHistory: Object.freeze(vouchers.historyRows.map(row => Object.freeze(row))),
      customers: Object.freeze(customerRows.map(row => Object.freeze(row)))
    };
    Object.defineProperties(projection, {
      receiptRecords: { value: Object.freeze([...receipts.selected]), enumerable: false },
      voucherRecords: { value: Object.freeze(companyVouchers.filter(voucher => vouchers.selected.includes(voucher)
        || receipts.selected.some(receipt => text(receipt.voucherReference) === text(voucher.reference)))), enumerable: false }
    });
    return Object.freeze(projection);
  }

  function protectCsvValue(value) {
    const source = value == null ? "" : String(value);
    if (/^-\d+(?:,\d+)?$/.test(source)) return source;
    return /^[\t\r\n ]*[=+\-@]/.test(source) || /^[\t\r\n]/.test(source) ? `'${source}` : source;
  }

  function escapeCsvValue(value) {
    return `"${protectCsvValue(value).replaceAll('"', '""')}"`;
  }

  function createCsv(rows, definition) {
    const lines = [definition.columns.map(([header]) => escapeCsvValue(header)).join(constants.csvDelimiter)];
    rows.forEach(row => {
      lines.push(definition.columns.map(([, key]) => escapeCsvValue(row[key])).join(constants.csvDelimiter));
    });
    return `${constants.csvBom}${lines.join(constants.csvLineEnding)}${constants.csvLineEnding}`;
  }

  function exportInfo(projection) {
    const taxStatusLabels = Object.freeze({
      vat: "Umsatzsteuer wird berechnet",
      "small-business": "Kleinunternehmerregelung",
      undecided: "Nicht festgelegt"
    });
    const backupIntervalLabels = Object.freeze({
      "48-hours": "Alle 48 Stunden",
      "5-days": "Alle 5 Tage",
      weekly: "Wöchentlich"
    });
    const lines = [
      "FRECKA-Export",
      "",
      `FRECKA-Version: ${projection.appVersion}`,
      ...(projection.companyName ? [`Geschäftsbezeichnung: ${projection.companyName}`] : []),
      `Unternehmer/in: ${projection.companyOwner}`,
      `Exportdatum: ${formatDateKey(projection.generatedAt)} • ${formatTime(projection.generatedAt)}`.trim(),
      `Zeitraum: ${formatDateKey(projection.range.dateFrom)} bis ${formatDateKey(projection.range.dateTo)}`,
      `Exporttyp: ${projection.exportType === "own-data" ? "Eigene Daten" : "Steuerberatung"}`,
      ...(projection.company ? [
        ...(projection.company.contactPerson ? [`Ansprechpartner: ${projection.company.contactPerson}`] : []),
        `Anschrift: ${[projection.company.street, projection.company.houseNumber].filter(Boolean).join(" ")}, ${[projection.company.postalCode, projection.company.city].filter(Boolean).join(" ")}`,
        `Land: ${projection.company.country}`,
        ...(projection.company.phone ? [`Telefon: ${projection.company.phone}`] : []),
        ...(projection.company.email ? [`E-Mail: ${projection.company.email}`] : []),
        ...(projection.company.website ? [`Website: ${projection.company.website}`] : []),
        ...(projection.company.taxNumber ? [`Steuernummer: ${projection.company.taxNumber}`] : []),
        ...(projection.company.vatId ? [`USt-IdNr.: ${projection.company.vatId}`] : []),
        ...(projection.company.updatedAt ? [`Unternehmensdaten geändert: ${formatDateKey(projection.company.updatedAt)} • ${formatTime(projection.company.updatedAt)}`] : []),
        ...(projection.company.logo ? [`Unternehmenslogo: ${projection.company.logo.name} (${projection.company.logo.mimeType}, ${projection.company.logo.size} Bytes)`] : [])
      ] : []),
      ...(projection.activeUser ? [`Aktiver Benutzer: ${projection.activeUser.displayName}`] : []),
      ...(projection.license ? [
        `Lizenz-ID: ${projection.license.licenseId}`,
        `Lizenzprodukt: ${projection.license.productId} · Version ${projection.license.majorVersion}`,
        ...(projection.license.linkedAt
          ? [`Lizenzreferenz verknüpft: ${formatDateKey(projection.license.linkedAt)} • ${formatTime(projection.license.linkedAt)}`]
          : ["Lizenzreferenz: Noch nicht mit dem Lizenzdienst verknüpft"])
      ] : []),
      ...(projection.tseSettings ? [
        `TSE-Anbieter: ${projection.tseSettings.provider}`,
        "TSE-Nutzung: Optional",
        "TSE-Anbindung: Nicht eingerichtet",
        "TSE-Status: Nicht verbunden"
      ] : []),
      ...(projection.operatingSettings ? [
        `Währung: ${projection.operatingSettings.currency}`,
        `Sprache: ${projection.operatingSettings.language}`,
        `Steuerstatus: ${taxStatusLabels[projection.operatingSettings.taxStatus] || "Nicht festgelegt"}`,
        `Standard-MwSt.: ${germanDecimal(projection.operatingSettings.defaultTaxRate)} %`,
        `Standard-Geschäftsbereich: ${projection.operatingSettings.defaultBusinessArea?.label || "Nicht festgelegt"}`,
        `Aktive Zahlungsarten: ${projection.operatingSettings.paymentChoices.filter(choice => choice.active).map(choice => choice.title).join(", ") || "Keine"}`,
        `Nächste Belegnummer: ${projection.operatingSettings.receiptNumbering.yearPrefix}-${String(projection.operatingSettings.receiptNumbering.nextNumber || 0).padStart(6, "0")}`,
        `Beleg-Fußtext: ${projection.operatingSettings.receiptTexts.footerText || "Nicht hinterlegt"}`,
        `Beleg-Dankestext: ${projection.operatingSettings.receiptTexts.thankYouText || "Nicht hinterlegt"}`,
        `Sicherungsintervall: ${backupIntervalLabels[projection.operatingSettings.backupReminder.interval] || backupIntervalLabels.weekly}`
      ] : []),
      `Anzahl Belege: ${projection.receipts.length}`,
      `Anzahl Gutscheine: ${projection.vouchers.length}`,
      `Geschäftsbereiche: ${projection.businessAreasLabel}`,
      "",
      `Datumsformat: ${constants.dateFormat}`,
      "Gutschein-Verkaufsstornos werden nach dem bestätigten tatsächlichen Rückzahlungsdatum gefiltert und ausgewiesen; ihre Belegausstellung kann später liegen. Eine Rückzahlungsuhrzeit wird nicht behauptet.",
      `Uhrzeitformat: ${constants.timeFormat}`,
      "CSV-Format: UTF-8 mit BOM, Semikolon als Trennzeichen, deutsche Dezimaldarstellung.",
      "COMPLIANCE-004F: Übersicht.csv trennt Summenarten; Gesamtsummen verschiedener Summenarten nicht addieren.",
      "Steuerlich erfasste Beträge: gespeicherte normale Belege/Korrekturen, Einzweckverkäufe, Mehrzweckeinlösungen und Einzweck-Zuzahlungen.",
      "Nicht steuerbare Mehrzweckausgaben und bereits versteuerte Einzweckanteile stehen separat; leere Steuerfelder bedeuten nicht 0 %.",
      "Steuerliche Einordnung ungeklärt: historische Gutscheinvorgänge unverändert und separat, nicht in den eindeutig zugeordneten steuerlichen Summen.",
      "Belege.csv/Belegpositionen.csv behalten gespeicherte Beträge. Bei Einzweckeinlösung enthält Brutto den bereits versteuerten Anteil; Netto und Steuer betreffen nur die Zuzahlung.",
      "Historische Beträge sind keine nachträgliche Steuerfreigabe. Gutscheine.csv enthält Ausstellungen im Zeitraum; Historie und Belege verwenden ihr jeweiliges Ereignisdatum und den Beleg-Geschäftsbereich.",
      projection.includeCustomers
        ? "Kunden.csv enthält ausschließlich Kundinnen und Kunden, die den gefilterten Belegen oder Gutscheinen zugeordnet sind."
        : "Kunden.csv: nicht enthalten.",
      "",
      "Dies ist ein FRECKA-Export.",
      "Keine bestätigte DATEV-Importschnittstelle."
    ];
    return `${lines.join("\r\n")}\r\n`;
  }

  function createExportFiles(snapshotOrProjection, options = {}) {
    const projection = snapshotOrProjection?.exportFormat === constants.exportFormat
      ? snapshotOrProjection
      : createExportProjection(snapshotOrProjection, options);
    const files = [
      { name: csvDefinitions.receipts.filename, mimeType: "text/csv;charset=utf-8", content: createCsv(projection.receipts, csvDefinitions.receipts) },
      { name: csvDefinitions.positions.filename, mimeType: "text/csv;charset=utf-8", content: createCsv(projection.receiptPositions, csvDefinitions.positions) },
      { name: csvDefinitions.vouchers.filename, mimeType: "text/csv;charset=utf-8", content: createCsv(projection.vouchers, csvDefinitions.vouchers) },
      { name: csvDefinitions.voucherHistory.filename, mimeType: "text/csv;charset=utf-8", content: createCsv(projection.voucherHistory, csvDefinitions.voucherHistory) }
    ];
    if (projection.includeCustomers) {
      files.push({ name: csvDefinitions.customers.filename, mimeType: "text/csv;charset=utf-8", content: createCsv(projection.customers, csvDefinitions.customers) });
    }
    files.push({ name: "Export-Info.txt", mimeType: "text/plain;charset=utf-8", content: exportInfo(projection) });
    return Object.freeze({
      projection,
      files: Object.freeze(files.map(file => Object.freeze(file)))
    });
  }

  function createSummaryFile(snapshotOrProjection, options = {}) {
    const projection = snapshotOrProjection?.exportFormat === constants.exportFormat
      ? snapshotOrProjection
      : createExportProjection(snapshotOrProjection, options);
    return Object.freeze({
      name: csvDefinitions.summary.filename,
      mimeType: "text/csv;charset=utf-8",
      content: createCsv(projection.summary, csvDefinitions.summary)
    });
  }

  globalThis.FRECKA_EXPORT = Object.freeze({
    constants,
    csvDefinitions,
    ExportError,
    resolvePeriod,
    createExportProjection,
    createExportFiles,
    createSummaryFile,
    protectCsvValue,
    escapeCsvValue,
    createCsv
  });
})();
