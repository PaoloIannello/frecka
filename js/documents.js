(() => {
  "use strict";

  const DOCUMENT_VERSION = "DOCUMENT-001";
  const RECEIPT_WIDTH = 226.77; // 80 mm
  const MAX_RECEIPT_HEIGHT = 841.89; // A4 height
  const VOUCHER_SIZE = Object.freeze([419.53, 595.28]); // A5 portrait
  const QUIET_ZONE_MODULES = 4;
  const PDF_IMAGE_LOGO_TEXT_GAP = 14;
  const PDF_IMAGE_LOGO_HEIGHT_RESERVE = 64;
  const RECEIPT_OUTPUT_MODES = Object.freeze({
    restricted: "restricted",
    customer: "customer",
    taxAdvisor: "tax-advisor"
  });
  const CUSTOMER_CARE_ADVICE_MAX_LENGTH = 300;

  class DocumentError extends Error {
    constructor(code, userMessage, cause = null) {
      super(userMessage, cause ? { cause } : undefined);
      this.name = "DocumentError";
      this.code = code;
      this.userMessage = userMessage;
    }
  }

  const stringValue = (value, fallback = "") => typeof value === "string" ? value : fallback;
  const trimmed = value => stringValue(value).trim();
  const numberValue = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const centsFrom = (cents, decimal = 0) => Number.isInteger(cents) ? cents : Math.round(numberValue(decimal) * 100);
  const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));

  function deepFreeze(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
    Object.values(value).forEach(deepFreeze);
    return Object.freeze(value);
  }

  function requireObject(value, code, message) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new DocumentError(code, message);
    return value;
  }

  function requireQrService(service) {
    if (!service?.create) throw new DocumentError("DOCUMENT_QR_UNAVAILABLE", "Der QR-Code für dieses Dokument ist momentan nicht verfügbar.");
    return service;
  }

  function requirePdfLibrary(library) {
    if (!library?.PDFDocument || !library?.StandardFonts || !library?.rgb) {
      throw new DocumentError("DOCUMENT_PDF_UNAVAILABLE", "Die PDF-Erzeugung ist momentan nicht verfügbar.");
    }
    return library;
  }

  function identityFallback(source = {}) {
    const rawName = trimmed(source?.name);
    const rawOwner = trimmed(source?.owner);
    const owner = rawOwner || rawName;
    const duplicatesOwner = rawName && owner && rawName.localeCompare(owner, "de-DE", { sensitivity: "base" }) === 0;
    const name = duplicatesOwner || !rawOwner ? "" : rawName;
    return Object.freeze({ name, owner, displayName: name || owner });
  }

  function companyIdentity(source, resolver) {
    const result = typeof resolver === "function" ? resolver(source || {}) : identityFallback(source || {});
    return {
      name: trimmed(result?.name),
      owner: trimmed(result?.owner),
      displayName: trimmed(result?.displayName || result?.name || result?.owner)
    };
  }

  function sameDisplayText(left, right) {
    return trimmed(left).localeCompare(trimmed(right), "de-DE", { sensitivity: "base" }) === 0;
  }

  function addressCityLine(address = {}) {
    const postalCode = trimmed(address.zip || address.postalCode);
    const city = trimmed(address.city);
    return postalCode && city.startsWith(`${postalCode} `) ? city : [postalCode, city].filter(Boolean).join(" ");
  }

  function normalizeCompany(source, identityResolver) {
    const company = source && typeof source === "object" ? source : {};
    const identity = companyIdentity(company, identityResolver);
    return {
      ...identity,
      street: trimmed(company.street),
      cityLine: addressCityLine(company),
      country: trimmed(company.country),
      phone: trimmed(company.phone),
      email: trimmed(company.email),
      taxNumber: trimmed(company.taxNumber),
      vatId: trimmed(company.vatId)
    };
  }

  function normalizeLocation(source) {
    const location = source && typeof source === "object" ? source : {};
    const streetName = trimmed(location.streetName);
    const houseNumber = trimmed(location.houseNumber);
    const street = streetName
      ? [streetName, houseNumber].filter(Boolean).join(" ")
      : trimmed(location.street);
    return {
      id: trimmed(location.id),
      name: trimmed(location.name),
      addressMode: location.addressMode === "company" ? "company" : "own",
      street,
      cityLine: addressCityLine(location),
      phone: trimmed(location.phone),
      voucherNote: trimmed(location.voucherNote),
      taxNumber: trimmed(location.taxNumber),
      effectiveTaxNumber: trimmed(location.effectiveTaxNumber),
      taxNumberSource: location.taxNumberSource === "service-location" ? "service-location" : "company"
    };
  }

  function locationMatchesIssuer(location, issuer) {
    if (!location?.name) return false;
    if (location.addressMode === "company") return true;
    return Boolean(location.street && location.cityLine && issuer.street && issuer.cityLine)
      && sameDisplayText(location.street, issuer.street)
      && sameDisplayText(location.cityLine, issuer.cityLine);
  }

  function normalizeResolvedLogoAsset(asset, expectedAssetId) {
    if (!asset || typeof asset !== "object") return null;
    const assetId = trimmed(asset.assetId);
    const mimeType = trimmed(asset.mimeType).toLowerCase();
    const dataUrl = typeof asset.dataUrl === "string" ? asset.dataUrl : "";
    const size = Number(asset.size);
    if (!assetId || assetId !== expectedAssetId
      || !["image/png", "image/jpeg"].includes(mimeType)
      || !Number.isInteger(size) || size < 1 || size > 1024 * 1024
      || !dataUrl.startsWith(`data:${mimeType};base64,`)) return null;
    try {
      const encoded = dataUrl.slice(dataUrl.indexOf(",") + 1);
      const binary = globalThis.atob(encoded);
      if (binary.length !== size) return null;
      const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      const isPng = bytes.length >= 20
        && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value)
        && [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82].every((value, index) => bytes[bytes.length - 8 + index] === value);
      const isJpeg = bytes.length >= 4
        && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
        && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
      if ((mimeType === "image/png" && !isPng) || (mimeType === "image/jpeg" && !isJpeg)) return null;
    } catch (error) {
      return null;
    }
    return {
      assetId,
      fileName: trimmed(asset.fileName),
      mimeType,
      size,
      dataUrl
    };
  }

  function normalizeBranding(source, issuer, resolveLogoAsset) {
    const branding = source && typeof source === "object" ? source : {};
    const visibleName = trimmed(branding.visibleName);
    const distinctVisibleName = visibleName
      && !sameDisplayText(visibleName, issuer.name)
      && !sameDisplayText(visibleName, issuer.owner)
      ? visibleName
      : "";
    const sourceLogo = branding.logo && typeof branding.logo === "object" ? branding.logo : null;
    const logoMode = ["company", "custom", "none"].includes(branding.logoMode) ? branding.logoMode : sourceLogo ? "company" : "none";
    const logo = logoMode === "none" ? null : sourceLogo;
    const assetId = trimmed(logo?.assetId || logo?.id);
    let image = null;
    if (assetId && typeof resolveLogoAsset === "function") {
      try {
        image = normalizeResolvedLogoAsset(resolveLogoAsset(assetId), assetId);
      } catch (error) {
        image = null;
      }
    }
    return {
      visibleName: distinctVisibleName,
      logoMode,
      logo: logo ? {
        assetId,
        label: trimmed(logo.label) || "Logo",
        source: trimmed(logo.source),
        simulated: logo.simulated !== false,
        initials: logo.source === "business-area" ? "GB" : "UN",
        image
      } : null
    };
  }

  function normalizeCustomer(source) {
    if (!source || typeof source !== "object") return null;
    const name = trimmed(source.name)
      || [trimmed(source.firstName), trimmed(source.lastName)].filter(Boolean).join(" ")
      || trimmed(source.companyName);
    if (!name && !trimmed(source.email) && !trimmed(source.street)) return null;
    return {
      id: trimmed(source.id),
      name: name || "Kunde",
      companyName: trimmed(source.companyName),
      street: [trimmed(source.street), trimmed(source.houseNumber)].filter(Boolean).join(" "),
      cityLine: addressCityLine(source),
      email: trimmed(source.email),
      phone: trimmed(source.mobile || source.phone)
    };
  }

  function formatGermanDate(value) {
    const source = trimmed(value);
    const german = source.match(/^(\d{2})\.(\d{2})\.(\d{4})$/u);
    if (german) return source;
    const dateOnly = source.match(/^(\d{4})-(\d{2})-(\d{2})$/u);
    if (dateOnly) return `${dateOnly[3]}.${dateOnly[2]}.${dateOnly[1]}`;
    const timestamp = Date.parse(source);
    return Number.isFinite(timestamp)
      ? new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(timestamp))
      : source;
  }

  function formatGermanTime(value) {
    const source = trimmed(value);
    const direct = source.match(/^(\d{1,2}):(\d{2})/u);
    if (direct) return `${direct[1].padStart(2, "0")}:${direct[2]}`;
    const timestamp = Date.parse(source);
    return Number.isFinite(timestamp)
      ? new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(timestamp))
      : "";
  }

  function formatGermanDateTime({ date = "", time = "", iso = "" } = {}) {
    return [formatGermanDate(date || iso), formatGermanTime(time || iso)].filter(Boolean).join(" • ");
  }

  function validSnapshotDate(value) {
    const source = trimmed(value);
    const match = source.match(/^(\d{4})-(\d{2})-(\d{2})$/u);
    if (!match) return "";
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
      ? source
      : "";
  }

  function receiptOutputMode(value) {
    const mode = value == null ? RECEIPT_OUTPUT_MODES.restricted : value;
    if (!Object.values(RECEIPT_OUTPUT_MODES).includes(mode)) {
      throw new DocumentError("DOCUMENT_OUTPUT_MODE_INVALID", "Der Ausgabemodus für dieses Dokument ist ungültig.");
    }
    return mode;
  }

  function customerDocumentFields(receipt, number, kind, options) {
    if (receiptOutputMode(options.outputMode) !== RECEIPT_OUTPUT_MODES.customer || kind.code !== "receipt") {
      return { prescriptionDate: "", customerCareAdvice: "" };
    }
    const prescribedOn = validSnapshotDate(receipt.prescriptionAssignment?.prescribedOn);
    const treatment = options.treatmentRecord;
    if (treatment == null) {
      return {
        prescriptionDate: prescribedOn ? formatGermanDate(prescribedOn) : "",
        customerCareAdvice: ""
      };
    }
    if (!treatment || typeof treatment !== "object" || Array.isArray(treatment)
      || trimmed(treatment.receiptId) !== trimmed(receipt.id)
      || trimmed(treatment.receiptNumber) !== number
      || typeof treatment.customerCareAdvice !== "string"
      || treatment.customerCareAdvice.length > CUSTOMER_CARE_ADVICE_MAX_LENGTH) {
      throw new DocumentError("DOCUMENT_TREATMENT_INVALID", "Der gespeicherte Pflegehinweis kann diesem Beleg nicht sicher zugeordnet werden.");
    }
    return {
      prescriptionDate: prescribedOn ? formatGermanDate(prescribedOn) : "",
      customerCareAdvice: treatment.customerCareAdvice.trim()
    };
  }

  function receiptKind(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return { code: "cancellation", label: "Gutschein-Verkaufsstorno", title: "Stornobeleg" };
    if (receipt.correctionSnapshot && (receipt.type === "credit" || receipt.receiptType === "credit")) {
      const label = receipt.correctionSnapshot.kind === "partial" ? "Teilkorrektur" : "Rechnungskorrektur";
      return { code: "credit", label, title: label };
    }
    if (receipt.receiptKind === "voucher-sale") return { code: "voucher-sale", label: "Gutscheinverkauf", title: "Verkaufsbeleg" };
    if (receipt.type === "credit" || receipt.receiptType === "credit") return { code: "credit", label: "Gutschrift", title: "Gutschrift" };
    if (receipt.type === "cancellation" || receipt.receiptType === "cancellation") return { code: "cancellation", label: "Stornobeleg", title: "Stornobeleg" };
    if (receipt.invoiceSnapshot?.kind === "invoice") return { code: "receipt", label: "Rechnung", title: "Rechnung" };
    if (receipt.invoiceSnapshot?.kind === "small-amount") return { code: "receipt", label: "Kleinbetragsrechnung", title: "Kleinbetragsrechnung" };
    return { code: "receipt", label: "Beleg", title: "Digitaler Beleg" };
  }

  function receiptStatus(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return "Rückzahlung bestätigt";
    if (receipt.correctionSnapshot) return receipt.correctionSnapshot.refundStatus === "not-recorded" ? "Rückzahlung nicht erfasst" : "Forderung gemindert";
    if (receipt.status === "cancelled") return "Storniert";
    if (receipt.status === "credited") return "Gutgeschrieben";
    if (receipt.status === "partially-credited") return "Teilgutschrift";
    return receipt.paymentStatus === "open" ? "Offen" : "Bezahlt";
  }

  function voucherStatus(voucher) {
    return ({
      active: "Aktiv",
      partially_redeemed: "Teilweise eingelöst",
      redeemed: "Vollständig eingelöst",
      cancelled: "Storniert"
    })[voucher.status] || "Aktiv";
  }

  function qrModel(kind, reference, options) {
    try {
      const qr = requireQrService(options.qrService || globalThis.FRECKA_QR).create(kind, reference, {
        baseUrl: options.baseUrl,
        label: kind === "receipt" ? "QR-Code zum digitalen Beleg" : "Gutschein-QR-Code"
      });
      return {
        kind: qr.kind,
        reference: qr.reference,
        appLink: qr.appLink,
        size: qr.size,
        matrix: qr.matrix.map(row => [...row]),
        svg: qr.svg
      };
    } catch (error) {
      if (error instanceof DocumentError) throw error;
      throw new DocumentError("DOCUMENT_QR_INVALID", error?.userMessage || "Der QR-Code für dieses Dokument konnte nicht erzeugt werden.", error);
    }
  }

  function createReceiptDocumentModel(receiptInput, options = {}) {
    const receipt = requireObject(receiptInput, "DOCUMENT_RECEIPT_INVALID", "Der Beleg kann nicht als Dokument dargestellt werden.");
    const number = trimmed(receipt.number || receipt.receiptNumber);
    const id = trimmed(receipt.id) || (number ? `receipt_${safeFilenamePart(number).replaceAll("-", "_")}` : "");
    if (!id || !number) throw new DocumentError("DOCUMENT_RECEIPT_INVALID", "Dem Beleg fehlt eine stabile Referenz oder Belegnummer.");
    const issuerSource = receipt.companySnapshot || receipt.contextSnapshot?.company || receipt.presentationSnapshot?.issuer || options.company;
    const baseIssuer = normalizeCompany(issuerSource, options.companyIdentity);
    const locationSource = receipt.serviceLocationSnapshot || receipt.contextSnapshot?.serviceLocation || null;
    const normalizedLocation = locationSource ? normalizeLocation(locationSource) : null;
    const effectiveTaxNumber = trimmed(locationSource?.effectiveTaxNumber);
    const issuer = {
      ...baseIssuer,
      taxNumber: effectiveTaxNumber || baseIssuer.taxNumber,
      taxNumberSource: effectiveTaxNumber
        ? normalizedLocation.taxNumberSource
        : "company"
    };
    if (!issuer.owner) throw new DocumentError("DOCUMENT_ISSUER_INVALID", "Für das Dokument fehlt die verpflichtende Unternehmerangabe.");
    const branding = normalizeBranding(
      receipt.brandingSnapshot || receipt.contextSnapshot?.branding || receipt.presentationSnapshot?.branding,
      issuer,
      options.resolveLogoAsset
    );
    const sourcePositions = Array.isArray(receipt.positions) ? receipt.positions : Array.isArray(receipt.items) ? receipt.items : [];
    if (!sourcePositions.length) throw new DocumentError("DOCUMENT_RECEIPT_EMPTY", "Der Beleg enthält keine darstellbaren Positionen.");
    const positions = sourcePositions.map((position, index) => ({
      index: index + 1,
      id: trimmed(position.id),
      title: trimmed(position.title || position.name) || `Position ${index + 1}`,
      type: trimmed(position.type) || "service",
      quantity: numberValue(position.quantity, 1),
      originalUnitCents: centsFrom(position.originalUnitPriceCents, position.originalUnitPrice ?? position.unitPrice),
      unitCents: centsFrom(position.unitPriceCents, position.unitPrice),
      discountCents: Math.abs(centsFrom(position.discountCents, position.discountTotal)),
      discountLabel: trimmed(position.discountLabel) || "Rabatt",
      totalCents: centsFrom(position.totalCents, position.total),
      netCents: centsFrom(position.netCents, position.netTotal),
      taxCents: centsFrom(position.taxCents, position.taxAmount),
      taxRate: numberValue(position.taxRate)
    }));
    if (receipt.taxSnapshot?.status === "small-business"
      && (centsFrom(receipt.taxTotalCents, receipt.taxTotal) !== 0 || positions.some(position => position.taxCents !== 0))) {
      throw new DocumentError("DOCUMENT_TAX_CONFLICT", "Der Kleinunternehmerbeleg enthält widersprüchliche Steuerbeträge.");
    }
    const sourceTaxes = receipt.taxSnapshot?.status === "small-business"
      ? []
      : Array.isArray(receipt.taxBreakdown) ? receipt.taxBreakdown : Array.isArray(receipt.taxGroups) ? receipt.taxGroups : [];
    const kind = receiptKind(receipt);
    const requiredTexts = [];
    const redemptionTax = receipt.voucherRedemptionTaxSnapshot;
    if (redemptionTax) {
      requiredTexts.push(redemptionTax.treatment === "single-purpose"
        ? `Einlösung Einzweckgutschein: ${formatMoney(redemptionTax.alreadyTaxedGrossCents)} bereits beim Verkauf versteuert; kein erneuter Umsatzsteuerausweis dafür. Nur Zuzahlung ${formatMoney(redemptionTax.remainderCents)}: Netto ${formatMoney(redemptionTax.netCents)}, Umsatzsteuer ${formatMoney(redemptionTax.taxCents)}. Gesamtbetrag umfasst auch den bereits versteuerten Gutscheinanteil.`
        : "Einlösung Mehrzweckgutschein: Umsatzsteuer auf die tatsächlichen Leistungen einschließlich des mit Gutschein bezahlten Anteils. Die Ausgabe des Gutscheins wurde nicht besteuert.");
    }
    const saleTax = receipt.voucherSaleTaxSnapshot;
    if (saleTax) {
      const configuration = options.linkedVoucher?.configurationSnapshot;
      if (!configuration || configuration.companyId !== receipt.companyId
        || configuration.configuration?.treatment !== saleTax.treatment) {
        throw new DocumentError("DOCUMENT_VOUCHER_CONTEXT_REQUIRED", "Der historische Gutschein-Kontext fehlt für den Verkaufsbeleg.");
      }
      requiredTexts.push(saleTax.taxableAtSale
        ? `Einzweckgutschein. Netto: ${formatMoney(saleTax.netCents)}. Umsatzsteuer ${saleTax.taxRate} %: ${formatMoney(saleTax.taxCents)}. Bei Ausgabe versteuert.`
        : "Mehrzweckgutschein. Die Ausgabe ist nicht umsatzsteuerbar. Die tatsächliche Leistung wird bei Einlösung steuerlich behandelt.");
      requiredTexts.push(`Einzulösen in: ${configuration.businessAreas.map(area => area.label).join(", ")}.`);
      requiredTexts.push(`Einlösebedingungen: ${configuration.configuration.redemptionTerms}`);
    }
    if (receipt.taxSnapshot?.status === "small-business") {
      requiredTexts.push(trimmed(receipt.taxSnapshot.notice) || "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.");
    }
    if (receipt.invoiceSnapshot) {
      const { serviceFrom, serviceTo } = receipt.invoiceSnapshot;
      if (!/^\d{4}-\d{2}-\d{2}$/u.test(serviceFrom || "") || !/^\d{4}-\d{2}-\d{2}$/u.test(serviceTo || "")) {
        throw new DocumentError("DOCUMENT_INVOICE_INVALID", "Die gespeicherten Leistungsangaben sind unvollständig.");
      }
      requiredTexts.push(serviceFrom === serviceTo
        ? `Leistungsdatum: ${formatGermanDate(serviceFrom)}`
        : `Leistungszeitraum: ${formatGermanDate(serviceFrom)} bis ${formatGermanDate(serviceTo)}`);
    }
    // Legacy text-only receipts are untouched. Early marked snapshots may already
    // contain these exact generated lines; do not emit them twice.
    const storedFooter = trimmed(receipt.receiptTextSnapshot?.footerText);
    const saleCancellation = receipt.voucherSaleCancellationSnapshot;
    if (saleCancellation) {
      requiredTexts.push(`Gutscheinverkauf ${trimmed(receipt.references?.originalReceiptNumber)} vollständig storniert.`);
      requiredTexts.push(`Rückzahlung ${formatMoney(saleCancellation.refund.amountCents)} am ${formatGermanDate(saleCancellation.refund.date)} per ${saleCancellation.refund.method} manuell bestätigt.`);
      requiredTexts.push(saleCancellation.sourceTaxSnapshot.taxableAtSale
        ? "Einzweckgutschein: Gegenbuchung der beim Verkauf erfassten Umsatzsteuer."
        : "Mehrzweckgutschein: Rückzahlung der nicht umsatzsteuerbaren Ausgabe; keine Umsatzsteuerkorrektur.");
    }
    if (receipt.correctionSnapshot) {
      requiredTexts.push(`Korrektur zu ${trimmed(receipt.references?.originalReceiptNumber || receipt.reference)}. ${trimmed(receipt.correctionSnapshot.reason)}`);
      requiredTexts.push(receipt.correctionSnapshot.refundStatus === "not-recorded"
        ? "Diese Rechnungskorrektur bestätigt keine Rückzahlung."
        : "Die offene Forderung wird um den Korrekturbetrag gemindert.");
    }
    const footer = requiredTexts.length
      ? [...requiredTexts, ...storedFooter.split(/\r?\n/u).filter(line => !requiredTexts.includes(line.trim()))].filter(Boolean).join(saleTax || redemptionTax || receipt.correctionSnapshot || saleCancellation ? " " : "\n")
      : storedFooter;
    const customerFields = customerDocumentFields(receipt, number, kind, options);
    const voucherPayment = receipt.voucherPayment && typeof receipt.voucherPayment === "object" ? {
      reference: trimmed(receipt.voucherPayment.reference),
      code: trimmed(receipt.voucherPayment.code),
      amountCents: centsFrom(receipt.voucherPayment.amountCents, receipt.voucherPayment.amount),
      balanceAfterCents: centsFrom(receipt.voucherPayment.balanceAfterCents, receipt.voucherPayment.balanceAfter)
    } : null;
    const remainderPayment = receipt.remainderPayment && typeof receipt.remainderPayment === "object" ? {
      method: trimmed(receipt.remainderPayment.method),
      amountCents: centsFrom(receipt.remainderPayment.amountCents, receipt.remainderPayment.amount)
    } : null;
    const model = {
      documentVersion: DOCUMENT_VERSION,
      type: "receipt",
      id,
      reference: id,
      number,
      filename: `FRECKA-Beleg-${safeFilenamePart(number)}.pdf`,
      kind: saleTax ? { ...kind, label: saleTax.taxableAtSale ? "Einzweckgutschein – Verkauf" : "Mehrzweckgutschein – Ausgabe",
        title: saleTax.taxableAtSale ? kind.title : "Ausgabebeleg" }
        : redemptionTax ? { ...kind, label: redemptionTax.treatment === "single-purpose" ? "Einzweckgutschein – Einlösung" : "Mehrzweckgutschein – Einlösung" } : kind,
      correctionKind: saleCancellation ? "voucher-sale-cancellation" : receipt.correctionSnapshot?.kind || null,
      taxPresentation: saleTax || redemptionTax ? {
        showTaxes: saleTax?.taxableAtSale === true || Boolean(redemptionTax),
        netLabel: redemptionTax?.treatment === "single-purpose" ? "Netto der Zuzahlung" : "Netto",
        totalLabel: redemptionTax?.treatment === "single-purpose" ? "Leistungswert gesamt" : saleTax ? "Gesamtbetrag" : "Gesamt brutto",
        groupNetLabel: redemptionTax?.treatment === "single-purpose" ? "Netto Zuzahlung zu" : "Netto zu"
      } : null,
      status: receiptStatus(receipt),
      paymentStatus: receipt.paymentStatus === "open" ? "open" : "paid",
      paymentStatusLabel: receipt.correctionSnapshot || saleCancellation ? receiptStatus(receipt) : receipt.paymentStatus === "open" ? "Offen" : "Bezahlt",
      paymentMethod: trimmed(receipt.paymentMethod || receipt.payment) || "Noch nicht erfasst",
      dateTime: formatGermanDateTime({ date: receipt.date, time: receipt.time, iso: receipt.completedAt || receipt.createdAt || receipt.sortKey }),
      issuer,
      branding,
      businessArea: clone(receipt.businessAreaSnapshot || receipt.contextSnapshot?.businessArea) || null,
      invoiceKind: trimmed(receipt.invoiceSnapshot?.kind),
      serviceLocation: normalizedLocation?.name && !locationMatchesIssuer(normalizedLocation, baseIssuer)
        ? normalizedLocation
        : null,
      customer: normalizeCustomer(receipt.customerSnapshot || receipt.customer),
      prescriptionDate: customerFields.prescriptionDate,
      customerCareAdvice: customerFields.customerCareAdvice,
      positions,
      totals: {
        subtotalCents: centsFrom(receipt.subtotalCents, receipt.originalTotal),
        discountCents: Math.abs(centsFrom(receipt.discountCents, receipt.discountTotal)),
        netCents: centsFrom(receipt.netTotalCents, receipt.netTotal),
        taxCents: centsFrom(receipt.taxTotalCents, receipt.taxTotal),
        grossCents: centsFrom(receipt.totalCents, receipt.total)
      },
      taxes: sourceTaxes.map(group => ({
        rate: numberValue(group?.rate),
        netCents: centsFrom(group?.netCents, group?.net),
        taxCents: centsFrom(group?.taxCents, group?.tax),
        grossCents: centsFrom(group?.grossCents, group?.gross)
      })),
      voucherPayment,
      remainderPayment,
      linkedVoucher: receipt.voucherReference ? {
        reference: trimmed(receipt.voucherReference),
        code: trimmed(options.linkedVoucher?.code)
      } : null,
      correctionReference: trimmed(receipt.reference || receipt.references?.originalReceiptNumber),
      texts: {
        thankYou: trimmed(receipt.receiptTextSnapshot?.thankYouText) || "Vielen Dank für Ihren Besuch.",
        footer
      },
      qr: qrModel("receipt", id, options)
    };
    return deepFreeze(model);
  }

  function createVoucherDocumentModel(voucherInput, options = {}) {
    const voucher = requireObject(voucherInput, "DOCUMENT_VOUCHER_INVALID", "Der Gutschein kann nicht als Dokument dargestellt werden.");
    const reference = trimmed(voucher.qrReference || voucher.reference || voucher.id);
    const code = trimmed(voucher.code);
    if (!reference || !code) throw new DocumentError("DOCUMENT_VOUCHER_INVALID", "Dem Gutschein fehlt eine stabile Referenz oder ein Gutscheincode.");
    const issuerSource = voucher.companySnapshot || voucher.presentationSnapshot?.issuer || voucher.contextSnapshot?.company || options.company;
    const issuer = normalizeCompany(issuerSource, options.companyIdentity);
    if (!issuer.owner) throw new DocumentError("DOCUMENT_ISSUER_INVALID", "Für das Dokument fehlt die verpflichtende Unternehmerangabe.");
    const locationSource = voucher.serviceLocationSnapshot || voucher.presentationSnapshot?.redemptionLocation || voucher.contextSnapshot?.serviceLocation;
    const redemptionLocation = normalizeLocation(locationSource);
    const branding = normalizeBranding(
      voucher.brandingSnapshot || voucher.presentationSnapshot?.branding || voucher.contextSnapshot?.branding,
      issuer,
      options.resolveLogoAsset
    );
    const issuedValueCents = centsFrom(voucher.issuedValueCents, voucher.issuedValue);
    const currentValueCents = centsFrom(voucher.currentValueCents, voucher.currentValue);
    if (issuedValueCents <= 0 || currentValueCents < 0 || currentValueCents > issuedValueCents) {
      throw new DocumentError("DOCUMENT_VOUCHER_VALUE_INVALID", "Die Gutscheinwerte sind für ein PDF nicht gültig.");
    }
    if (!redemptionLocation.name) {
      throw new DocumentError("DOCUMENT_LOCATION_INVALID", "Für den Gutschein fehlt der gespeicherte Einlöseort.");
    }
    const model = {
      documentVersion: DOCUMENT_VERSION,
      type: "voucher",
      id: trimmed(voucher.id),
      reference,
      code,
      filename: `FRECKA-Gutschein-${safeFilenamePart(code)}.pdf`,
      title: "Gutschein",
      status: trimmed(voucher.status) || "active",
      statusLabel: voucherStatus(voucher),
      issuedValueCents,
      currentValueCents,
      soldAt: formatGermanDateTime({ date: voucher.soldAt, time: voucher.soldTime, iso: voucher.soldAtIso || voucher.createdAt }),
      issuer,
      branding,
      businessArea: clone(voucher.businessAreaSnapshot || voucher.contextSnapshot?.businessArea) || null,
      redemptionLocation,
      customer: normalizeCustomer(voucher.customerSnapshot || voucher.customer),
      displayName: trimmed(voucher.displayName),
      saleReceipt: voucher.saleReceipt && typeof voucher.saleReceipt === "object" ? {
        id: trimmed(voucher.saleReceipt.id),
        number: trimmed(voucher.saleReceipt.number)
      } : null,
      qr: qrModel("voucher", reference, options)
    };
    return deepFreeze(model);
  }

  function safeFilenamePart(value) {
    return trimmed(value)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/gu, "")
      .replace(/[^A-Za-z0-9_-]+/gu, "-")
      .replace(/^-+|-+$/gu, "")
      .slice(0, 80) || "Dokument";
  }

  function formatMoney(cents) {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(numberValue(cents) / 100);
  }

  function wrapText(font, rawText, size, maxWidth) {
    const text = safePdfText(font, stringValue(rawText).replace(/\r\n?|\n/gu, " "));
    if (!text) return [];
    const words = text.split(/\s+/u);
    const lines = [];
    let current = "";
    const splitWord = word => {
      const chunks = [];
      let chunk = "";
      Array.from(word).forEach(character => {
        const candidate = `${chunk}${character}`;
        if (!chunk || font.widthOfTextAtSize(candidate, size) <= maxWidth) {
          chunk = candidate;
          return;
        }
        chunks.push(chunk);
        chunk = character;
      });
      if (chunk) chunks.push(chunk);
      return chunks;
    };
    words.forEach(word => {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
        return;
      }
      if (current) lines.push(current);
      const chunks = splitWord(word);
      lines.push(...chunks.slice(0, -1));
      current = chunks[chunks.length - 1] || "";
    });
    if (current) lines.push(current);
    return lines;
  }

  function safePdfText(font, value) {
    return Array.from(stringValue(value)).map(character => {
      try {
        font.encodeText(character);
        return character;
      } catch (error) {
        return "?";
      }
    }).join("");
  }

  function drawText(page, font, text, options) {
    page.drawText(safePdfText(font, text), { font, ...options });
  }

  function drawCentered(page, font, text, size, y, color, pageWidth) {
    const safe = safePdfText(font, text);
    drawText(page, font, safe, { x: Math.max(12, (pageWidth - font.widthOfTextAtSize(safe, size)) / 2), y, size, color });
  }

  function drawRight(page, font, text, size, right, y, color) {
    const safe = safePdfText(font, text);
    drawText(page, font, safe, { x: right - font.widthOfTextAtSize(safe, size), y, size, color });
  }

  function drawRule(page, left, right, y, color, thickness = 0.5) {
    page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness, color });
  }

  async function embedLogoImage(pdf, model) {
    const image = model.branding?.logo?.image;
    if (!image?.dataUrl || !["image/png", "image/jpeg"].includes(image.mimeType)) return null;
    try {
      const encoded = image.dataUrl.slice(image.dataUrl.indexOf(",") + 1);
      const bytes = Uint8Array.from(globalThis.atob(encoded), character => character.charCodeAt(0));
      return image.mimeType === "image/png" ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    } catch (error) {
      return null;
    }
  }

  function fitLogoDimensions(width, height, maxWidth, maxHeight) {
    const safeWidth = Number(width);
    const safeHeight = Number(height);
    const safeMaxWidth = Number(maxWidth);
    const safeMaxHeight = Number(maxHeight);
    if (![safeWidth, safeHeight, safeMaxWidth, safeMaxHeight].every(value => Number.isFinite(value) && value > 0)) return null;
    const scale = Math.min(safeMaxWidth / safeWidth, safeMaxHeight / safeHeight);
    return Object.freeze({ width: safeWidth * scale, height: safeHeight * scale });
  }

  function drawDocumentLogo(page, model, fonts, colors, centerX, y, embeddedImage, maxWidth, maxHeight) {
    if (!model.branding.logo || model.branding.logoMode === "none") return y;
    if (embeddedImage && embeddedImage.width > 0 && embeddedImage.height > 0) {
      const fitted = fitLogoDimensions(embeddedImage.width, embeddedImage.height, maxWidth, maxHeight);
      const { width, height } = fitted;
      page.drawImage(embeddedImage, {
        x: centerX - width / 2,
        y: y - height,
        width,
        height
      });
      return y - height - PDF_IMAGE_LOGO_TEXT_GAP;
    }
    page.drawRectangle({ x: centerX - 20, y: y - 40, width: 40, height: 40, borderColor: colors.ink, borderWidth: 1, color: colors.paper });
    drawCentered(page, fonts.bold, model.branding.logo.initials, 10, y - 22, colors.ink, centerX * 2);
    return y - maxHeight - 8;
  }

  function drawQrMatrix(page, qr, x, y, size, colors) {
    if (!qr?.matrix?.length) throw new DocumentError("DOCUMENT_QR_INVALID", "Der QR-Code für dieses Dokument ist ungültig.");
    page.drawRectangle({ x, y, width: size, height: size, color: colors.paper });
    const dimension = qr.matrix.length + QUIET_ZONE_MODULES * 2;
    const moduleSize = size / dimension;
    qr.matrix.forEach((row, rowIndex) => row.forEach((dark, columnIndex) => {
      if (!dark) return;
      page.drawRectangle({
        x: x + (columnIndex + QUIET_ZONE_MODULES) * moduleSize,
        y: y + (dimension - QUIET_ZONE_MODULES - rowIndex - 1) * moduleSize,
        width: moduleSize + 0.02,
        height: moduleSize + 0.02,
        color: colors.ink
      });
    }));
  }

  function estimateReceiptHeight(model, fonts, embeddedLogo) {
    const contentWidth = RECEIPT_WIDTH - 32;
    const logoHeightReserve = model.branding.logo && model.branding.logoMode !== "none"
      ? (embeddedLogo ? PDF_IMAGE_LOGO_HEIGHT_RESERVE : 58)
      : 0;
    let height = 32 + logoHeightReserve + 88;
    height += model.positions.reduce((sum, item) => sum + 30 + Math.max(0, wrapText(fonts.bold, item.title, 8.5, contentWidth - 62).length - 1) * 10, 0);
    if (model.customer) height += 45;
    if (model.serviceLocation) {
      height += 32;
      height += wrapText(fonts.bold, model.serviceLocation.name, 8, contentWidth).length * 10;
      height += [model.serviceLocation.street, model.serviceLocation.cityLine]
        .filter(Boolean)
        .reduce((sum, value) => sum + wrapText(fonts.regular, value, 7.5, contentWidth).length * 9, 0);
    }
    if (model.prescriptionDate) height += 20;
    if (model.customerCareAdvice) height += 14 + wrapText(fonts.regular, `Pflegehinweis: ${model.customerCareAdvice}`, 7.5, contentWidth).length * 9;
    if (model.invoiceKind) height += 16;
    if (model.invoiceKind === "invoice") height += model.taxes.length * 13;
    height += 65;
    if (model.taxes.length && (model.kind.code !== "voucher-sale" || model.taxPresentation?.showTaxes)) height += 28 + model.taxes.length * 13;
    if (model.voucherPayment) height += 24;
    if (model.remainderPayment) height += 18;
    if (model.correctionReference) height += 18;
    height += 76 + wrapText(fonts.regular, model.texts.thankYou, 8, contentWidth).length * 10;
    if (model.texts.footer) height += wrapText(fonts.regular, model.texts.footer, 7, contentWidth).length * 9;
    height += model.qr?.matrix?.length ? 270 : 34;
    return Math.max(500, Math.min(MAX_RECEIPT_HEIGHT, height));
  }

  async function pdfContext(library) {
    const pdfLib = requirePdfLibrary(library || globalThis.PDFLib);
    const pdf = await pdfLib.PDFDocument.create();
    const [regular, bold, oblique] = await Promise.all([
      pdf.embedFont(pdfLib.StandardFonts.Helvetica),
      pdf.embedFont(pdfLib.StandardFonts.HelveticaBold),
      pdf.embedFont(pdfLib.StandardFonts.HelveticaOblique)
    ]);
    return {
      pdfLib,
      pdf,
      fonts: { regular, bold, oblique },
      colors: {
        ink: pdfLib.rgb(0.08, 0.1, 0.12),
        muted: pdfLib.rgb(0.34, 0.37, 0.4),
        line: pdfLib.rgb(0.8, 0.82, 0.84),
        paper: pdfLib.rgb(1, 1, 1),
        soft: pdfLib.rgb(0.95, 0.96, 0.96)
      }
    };
  }

  function setMetadata(pdf, model) {
    pdf.setTitle(model.type === "receipt" ? `FRECKA Beleg ${model.number}` : `FRECKA Gutschein ${model.code}`);
    pdf.setSubject(model.type === "receipt" ? model.kind.label : "Gutschein");
    pdf.setAuthor(model.issuer.displayName || "FRECKA");
    pdf.setCreator("FRECKA");
    pdf.setProducer(`FRECKA ${DOCUMENT_VERSION}`);
    pdf.setKeywords(["FRECKA", model.type === "receipt" ? "Beleg" : "Gutschein"]);
  }

  async function renderReceiptPdf(model, library) {
    const context = await pdfContext(library);
    const { pdf, fonts, colors } = context;
    const embeddedLogo = await embedLogoImage(pdf, model);
    setMetadata(pdf, model);
    const margin = 16;
    const right = RECEIPT_WIDTH - margin;
    const contentWidth = right - margin;
    const initialHeight = estimateReceiptHeight(model, fonts, embeddedLogo);
    let page = pdf.addPage([RECEIPT_WIDTH, initialHeight]);
    let pageHeight = initialHeight;
    let y = pageHeight - 24;

    const newPage = () => {
      page = pdf.addPage([RECEIPT_WIDTH, MAX_RECEIPT_HEIGHT]);
      pageHeight = MAX_RECEIPT_HEIGHT;
      y = pageHeight - 28;
      drawCentered(page, fonts.regular, `${model.kind.title} ${model.number} · Fortsetzung`, 7, y, colors.muted, RECEIPT_WIDTH);
      y -= 20;
    };
    const ensure = height => { if (y - height < 20) newPage(); };
    const line = (label, value, { bold = false, size = 8, gap = 13 } = {}) => {
      ensure(gap + 3);
      drawText(page, fonts.regular, label, { x: margin, y, size, color: colors.muted });
      drawRight(page, bold ? fonts.bold : fonts.regular, value, size, right, y, colors.ink);
      y -= gap;
    };
    const paragraph = (text, { font = fonts.regular, size = 8, color = colors.ink, center = false, gap = 10 } = {}) => {
      const lines = wrapText(font, text, size, contentWidth);
      ensure(lines.length * gap + 2);
      lines.forEach(textLine => {
        if (center) drawCentered(page, font, textLine, size, y, color, RECEIPT_WIDTH);
        else drawText(page, font, textLine, { x: margin, y, size, color });
        y -= gap;
      });
    };

    y = drawDocumentLogo(page, model, fonts, colors, RECEIPT_WIDTH / 2, y, embeddedLogo, 124, 46);
    if (model.branding.visibleName) {
      drawCentered(page, fonts.oblique, model.branding.visibleName, 9, y, colors.ink, RECEIPT_WIDTH);
      y -= 14;
    }
    drawCentered(page, fonts.bold, model.issuer.name || model.issuer.owner, 11, y, colors.ink, RECEIPT_WIDTH);
    y -= 14;
    if (model.issuer.name && model.issuer.owner) {
      drawCentered(page, fonts.regular, model.issuer.owner, 8.5, y, colors.ink, RECEIPT_WIDTH);
      y -= 12;
    }
    [model.issuer.street, model.issuer.cityLine].filter(Boolean).forEach(value => {
      drawCentered(page, fonts.regular, value, 7.5, y, colors.muted, RECEIPT_WIDTH);
      y -= 10;
    });
    if (model.issuer.taxNumber) {
      drawCentered(page, fonts.regular, `Steuernummer: ${model.issuer.taxNumber}`, 7, y, colors.muted, RECEIPT_WIDTH);
      y -= 10;
    }
    if (model.issuer.vatId) {
      drawCentered(page, fonts.regular, `USt-IdNr.: ${model.issuer.vatId}`, 7, y, colors.muted, RECEIPT_WIDTH);
      y -= 10;
    }
    y -= 4;
    drawRule(page, margin, right, y, colors.line);
    y -= 17;
    if (model.invoiceKind) paragraph(model.kind.label, { font: fonts.bold, size: 8.5, gap: 12 });
    drawText(page, fonts.bold, `${model.invoiceKind ? "Nr." : model.kind.label} ${model.number}`, { x: margin, y, size: 8.5, color: colors.ink });
    drawRight(page, fonts.regular, model.dateTime, 7.5, right, y, colors.muted);
    y -= 18;

    if (model.serviceLocation) {
      paragraph("Leistungsort", { size: 7, color: colors.muted, gap: 9 });
      paragraph(model.serviceLocation.name, { font: fonts.bold, size: 8, gap: 10 });
      [model.serviceLocation.street, model.serviceLocation.cityLine].filter(Boolean).forEach(value => {
        paragraph(value, { size: 7.5, color: colors.muted, gap: 9 });
      });
      y -= 4;
      drawRule(page, margin, right, y, colors.line);
      y -= 14;
    }

    model.positions.forEach(item => {
      const titleLines = wrapText(fonts.bold, item.title, 8.5, contentWidth - 64);
      ensure(Math.max(30, titleLines.length * 10 + 18));
      titleLines.forEach((titleLine, index) => {
        drawText(page, fonts.bold, titleLine, { x: margin, y: y - index * 10, size: 8.5, color: colors.ink });
      });
      drawRight(page, fonts.bold, formatMoney(item.totalCents), 8.5, right, y, colors.ink);
      y -= titleLines.length * 10 + 2;
      drawText(page, fonts.regular, `${item.quantity} × ${formatMoney(item.originalUnitCents)}`, { x: margin, y, size: 7.5, color: colors.muted });
      y -= 11;
      if (item.discountCents > 0) {
        drawText(page, fonts.oblique, `${item.discountLabel}: -${formatMoney(item.discountCents)}`, { x: margin, y, size: 7, color: colors.muted });
        y -= 10;
      }
      y -= 3;
    });

    drawRule(page, margin, right, y, colors.line);
    y -= 16;
    if (model.customer) {
      paragraph("Kunde", { font: fonts.regular, size: 7, color: colors.muted, gap: 9 });
      paragraph(model.customer.name, { font: fonts.bold, size: 8, gap: 10 });
      [model.customer.street, model.customer.cityLine].filter(Boolean).forEach(value => paragraph(value, { size: 7.5, color: colors.muted, gap: 9 }));
      y -= 5;
    }
    if (model.prescriptionDate) {
      paragraph(`Rezept vom: ${model.prescriptionDate}`, { font: fonts.bold, size: 7.5, gap: 9 });
    }
    if (model.customerCareAdvice) {
      paragraph(`Pflegehinweis: ${model.customerCareAdvice}`, { size: 7.5, gap: 9 });
      y -= 3;
    }
    line("Zahlungsstatus", model.paymentStatusLabel, { bold: true });
    if (!model.correctionKind && model.paymentStatus !== "open") line("Zahlungsart", model.paymentMethod, { bold: true });
    if (model.voucherPayment) {
      line(`Gutschein ${model.voucherPayment.code || ""}`.trim(), formatMoney(model.voucherPayment.amountCents), { bold: true });
    }
    if (model.remainderPayment) line(`Restzahlung · ${model.remainderPayment.method}`, formatMoney(model.remainderPayment.amountCents), { bold: true });
    if (model.linkedVoucher?.code) line("Verknüpfter Gutschein", model.linkedVoucher.code, { size: 7.5 });
    if (model.correctionReference) line("Bezug", model.correctionReference, { size: 7.5 });

    if ((model.kind.code !== "voucher-sale" || model.taxPresentation?.showTaxes) && model.taxes.length) {
      y -= 2;
      drawRule(page, margin, right, y, colors.line);
      y -= 15;
      if (model.totals.discountCents > 0) {
        line("Zwischensumme", formatMoney(model.totals.subtotalCents));
        line("Rabatt gesamt", `-${formatMoney(model.totals.discountCents)}`);
      }
      line(model.taxPresentation?.netLabel || "Netto", formatMoney(model.totals.netCents));
      model.taxes.forEach(group => {
        const rate = new Intl.NumberFormat("de-DE").format(group.rate);
        if (model.invoiceKind === "invoice") line(`${model.taxPresentation?.groupNetLabel || "Netto zu"} ${rate} %`, formatMoney(group.netCents));
        line(`MwSt. ${rate} %`, formatMoney(group.taxCents));
      });
    }
    y -= 2;
    ensure(35);
    page.drawRectangle({ x: margin, y: y - 22, width: contentWidth, height: 29, color: colors.soft });
    drawText(page, fonts.bold, model.taxPresentation?.totalLabel || (model.kind.code === "voucher-sale" ? "Gesamtbetrag" : "Gesamt brutto"), { x: margin + 7, y: y - 11, size: 9.5, color: colors.ink });
    drawRight(page, fonts.bold, formatMoney(model.totals.grossCents), 11, right - 7, y - 12, colors.ink);
    y -= 36;
    paragraph(model.texts.thankYou, { center: true, size: 8, gap: 10 });
    if (model.texts.footer) paragraph(model.texts.footer, { center: true, size: 7, color: colors.muted, gap: 9 });
    y -= 8;

    if (model.qr?.matrix?.length) {
      const qrSize = contentWidth;
      ensure(qrSize + 28);
      drawQrMatrix(page, model.qr, (RECEIPT_WIDTH - qrSize) / 2, y - qrSize, qrSize, colors);
      y -= qrSize + 14;
      drawCentered(page, fonts.bold, "Digitaler Beleg", 8, y, colors.ink, RECEIPT_WIDTH);
    }
    return pdf.save();
  }

  async function renderVoucherPdf(model, library) {
    const context = await pdfContext(library);
    const { pdf, fonts, colors } = context;
    const embeddedLogo = await embedLogoImage(pdf, model);
    setMetadata(pdf, model);
    const [pageWidth, pageHeight] = VOUCHER_SIZE;
    const page = pdf.addPage([pageWidth, pageHeight]);
    const margin = 34;
    const right = pageWidth - margin;
    let y = pageHeight - 42;
    y = drawDocumentLogo(page, model, fonts, colors, pageWidth / 2, y, embeddedLogo, 160, 48);
    if (model.branding.logo && model.branding.logoMode !== "none") y -= 12;
    drawCentered(page, fonts.bold, "GUTSCHEIN", 20, y, colors.ink, pageWidth);
    y -= 28;
    if (model.branding.visibleName) {
      drawCentered(page, fonts.oblique, model.branding.visibleName, 11, y, colors.ink, pageWidth);
      y -= 17;
    }
    drawCentered(page, fonts.bold, model.issuer.name || model.issuer.owner, 12, y, colors.ink, pageWidth);
    y -= 16;
    if (model.issuer.name && model.issuer.owner) {
      drawCentered(page, fonts.regular, model.issuer.owner, 9, y, colors.ink, pageWidth);
      y -= 13;
    }
    [model.issuer.street, model.issuer.cityLine].filter(Boolean).forEach(value => {
      drawCentered(page, fonts.regular, value, 8, y, colors.muted, pageWidth);
      y -= 11;
    });
    y -= 8;
    drawRule(page, margin, right, y, colors.line);
    y -= 25;
    drawCentered(page, fonts.regular, "Gutscheinwert", 9, y, colors.muted, pageWidth);
    y -= 26;
    drawCentered(page, fonts.bold, formatMoney(model.issuedValueCents), 28, y, colors.ink, pageWidth);
    y -= 29;
    if (model.currentValueCents !== model.issuedValueCents || model.status !== "active") {
      drawCentered(page, fonts.bold, `Restwert: ${formatMoney(model.currentValueCents)} · ${model.statusLabel}`, 9, y, colors.ink, pageWidth);
      y -= 18;
    }
    if (model.displayName) {
      const recipient = /^für\b/iu.test(model.displayName) ? model.displayName : `Für ${model.displayName}`;
      drawCentered(page, fonts.regular, recipient, 10, y, colors.ink, pageWidth);
      y -= 18;
    }
    if (model.qr?.matrix?.length) {
      const qrSize = 125;
      drawQrMatrix(page, model.qr, (pageWidth - qrSize) / 2, y - qrSize, qrSize, colors);
      y -= qrSize + 15;
    }
    drawCentered(page, fonts.regular, "Gutscheincode", 8, y, colors.muted, pageWidth);
    y -= 15;
    drawCentered(page, fonts.bold, model.code, 14, y, colors.ink, pageWidth);
    y -= 20;
    drawRule(page, margin, right, y, colors.line);
    y -= 14;
    drawText(page, fonts.regular, "Einlösbar bei", { x: margin, y, size: 8, color: colors.muted });
    y -= 15;
    drawText(page, fonts.bold, model.redemptionLocation.name, { x: margin, y, size: 10, color: colors.ink });
    y -= 14;
    [model.redemptionLocation.street, model.redemptionLocation.cityLine, model.redemptionLocation.voucherNote].filter(Boolean).forEach(value => {
      drawText(page, fonts.regular, value, { x: margin, y, size: 8, color: colors.ink });
      y -= 11;
    });
    drawRight(page, fonts.regular, `Ausgestellt: ${model.soldAt}`, 7.5, right, Math.max(12, y - 2), colors.muted);
    return pdf.save();
  }

  async function createPdfBytes(modelInput, options = {}) {
    const model = requireObject(modelInput, "DOCUMENT_MODEL_INVALID", "Das Dokumentmodell ist ungültig.");
    try {
      if (model.documentVersion !== DOCUMENT_VERSION) throw new DocumentError("DOCUMENT_MODEL_VERSION_INVALID", "Das Dokumentmodell besitzt eine nicht unterstützte Version.");
      if (model.type === "receipt") return await renderReceiptPdf(model, options.pdfLibrary);
      if (model.type === "voucher") return await renderVoucherPdf(model, options.pdfLibrary);
      throw new DocumentError("DOCUMENT_TYPE_INVALID", "Dieser Dokumenttyp wird nicht unterstützt.");
    } catch (error) {
      if (error instanceof DocumentError) throw error;
      throw new DocumentError("DOCUMENT_PDF_FAILED", "Das PDF konnte nicht erstellt werden.", error);
    }
  }

  async function createPdfBlob(model, options = {}) {
    const bytes = await createPdfBytes(model, options);
    return new Blob([bytes], { type: "application/pdf" });
  }

  globalThis.FRECKA_DOCUMENTS = Object.freeze({
    DOCUMENT_VERSION,
    RECEIPT_OUTPUT_MODES,
    DocumentError,
    createReceiptDocumentModel,
    createVoucherDocumentModel,
    createPdfBytes,
    createPdfBlob,
    fitLogoDimensions,
    wrapText,
    formatGermanDateTime,
    formatMoney,
    safeFilenamePart
  });
})();
