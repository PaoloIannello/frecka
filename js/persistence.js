(() => {
  "use strict";

  const backupReminderIntervals = Object.freeze({
    "48-hours": 48 * 60 * 60 * 1000,
    "5-days": 5 * 24 * 60 * 60 * 1000,
    weekly: 7 * 24 * 60 * 60 * 1000
  });

  const constants = Object.freeze({
    databaseName: "frecka",
    databaseVersion: 9,
    storeName: "settings",
    settingsStoreName: "settings",
    catalogStoreName: "catalog",
    customersStoreName: "customers",
    receiptsStoreName: "receipts",
    vouchersStoreName: "vouchers",
    prescriptionsStoreName: "prescriptions",
    treatmentRecordsStoreName: "treatmentRecords",
    prescriptionsFormatVersion: 1,
    treatmentRecordsFormatVersion: 1,
    treatmentTemplateFormatVersion: 1,
    prescriptionTextMaxLength: 200,
    prescriptionNoteMaxLength: 2000,
    receiptNoteMaxLength: 2000,
    treatmentDocumentationMaxLength: 4000,
    customerCareAdviceMaxLength: 300,
    treatmentTemplateTitleMaxLength: 80,
    licenseRuntimeStoreName: "licenseRuntime",
    tenantId: "local-default",
    formatVersion: 2,
    companyProfileFormatVersion: 1,
    betaProductiveTestFormatVersion: 1,
    betaProductiveTestBuilds: Object.freeze(["BETA-PREVIEW-002", "BETA-PREVIEW-003", "BETA-PREVIEW-004", "BETA-PREVIEW-005", "BETA-PREVIEW-006", "BETA-PREVIEW-007"]),
    receiptNumberingFormatVersion: 1,
    companyLogoFormatVersion: 1,
    logoAssetFormatVersion: 1,
    logoReferenceFormatVersion: 1,
    companyLogoMaxBytes: 1024 * 1024,
    userFormatVersion: 1,
    licenseFormatVersion: 2,
    licenseRuntimeFormatVersion: 1,
    licenseProductId: "frecka.core",
    licenseProductMajor: 1,
    tseSettingsFormatVersion: 1,
    backupReminderFormatVersion: 1,
    backupReminderDefaultInterval: "weekly",
    backupReminderIntervals,
    backupReminderDelayMs: backupReminderIntervals.weekly,
    backupReminderSnoozeMs: 24 * 60 * 60 * 1000,
    settingsFormatVersion: 2,
    catalogFormatVersion: 1,
    customersFormatVersion: 1,
    receiptsFormatVersion: 1,
    vouchersFormatVersion: 1
  });

  const forbiddenRootKeys = new Set([
    "catalog", "categories", "businessTemplates", "templateImportStatus",
    "customers", "customerChoices", "receipts", "vouchers", "prescriptions", "treatmentRecords", "histories",
    "openReceipt", "drafts", "cancellations", "credits", "licenseRuntime", "licenseRuntimeStatus"
  ]);
  const catalogForbiddenRootKeys = new Set([
    "company", "serviceLocations", "businessAreas", "taxSettings", "receiptSettings",
    "paymentChoices", "setup", "catalog", "businessTemplates", "templateImportStatus",
    "customers", "customerChoices", "receipts", "vouchers", "prescriptions", "treatmentRecords", "histories", "openReceipt",
    "drafts", "cancellations", "credits", "images", "logos", "license", "licenseRuntime", "licenseRuntimeStatus"
  ]);
  const customersForbiddenRootKeys = new Set([
    "company", "serviceLocations", "businessAreas", "taxSettings", "receiptSettings",
    "paymentChoices", "setup", "catalog", "categories", "businessTemplates",
    "templateImportStatus", "customerChoices", "receipts", "vouchers", "prescriptions", "treatmentRecords", "histories",
    "openReceipt", "drafts", "cancellations", "credits", "emailStatus", "license", "licenseRuntime", "licenseRuntimeStatus"
  ]);
  const customerForbiddenKeys = new Set([
    "history", "histories", "receipts", "vouchers", "openPayments", "drafts",
    "cancellations", "credits", "emailStatus", "receiptCount", "lastVisit", "totalTurnover",
    "zip", "note"
  ]);
  const receiptsForbiddenRootKeys = new Set([
    "company", "serviceLocations", "businessAreas", "taxSettings", "receiptSettings",
    "paymentChoices", "setup", "catalog", "categories", "businessTemplates",
    "templateImportStatus", "customers", "customerChoices", "vouchers", "prescriptions", "treatmentRecords", "histories",
    "openReceipt", "drafts", "cancellations", "credits", "images", "logos", "license", "licenseRuntime", "licenseRuntimeStatus"
  ]);
  const receiptForbiddenKeys = new Set([
    "voucher", "voucherObject", "voucherHistory", "emailStatus", "emailHistory",
    "pdf", "pdfFile", "qrData", "tse", "fiscalization"
  ]);
  const vouchersForbiddenRootKeys = new Set([
    "company", "serviceLocations", "businessAreas", "taxSettings", "receiptSettings",
    "paymentChoices", "setup", "catalog", "categories", "businessTemplates",
    "templateImportStatus", "customers", "customerChoices", "receipts", "prescriptions", "treatmentRecords", "histories",
    "openReceipt", "drafts", "cancellations", "credits", "images", "logos", "license", "licenseRuntime", "licenseRuntimeStatus"
  ]);
  const voucherForbiddenKeys = new Set([
    "pdf", "pdfFile", "qrImage", "qrGraphic", "qrCells", "mailStatus", "emailStatus",
    "cameraData", "scanData", "printStatus", "printedAt"
  ]);
  const userForbiddenKeys = new Set([
    "pin", "password", "passphrase", "login", "roles", "roleids", "permissions", "rights",
    "session", "sessions", "sessiontoken", "token", "accesstoken", "refreshtoken"
  ]);
  const legacyLicenseAllowedKeys = new Set([
    "formatVersion", "licenseId", "tenantId", "deviceId", "activatedAt", "lastValidation"
  ]);
  const licenseAllowedKeys = new Set([
    "formatVersion", "localTenantId", "licenseId", "serverTenantId", "productId", "majorVersion", "linkedAt"
  ]);
  const tseSettingsAllowedKeys = new Set([
    "formatVersion", "provider", "enabled", "setupStatus", "connectionStatus"
  ]);
  const logoAssetAllowedKeys = new Set([
    "formatVersion", "assetId", "mimeType", "fileName", "size", "createdAt", "dataUrl"
  ]);
  const logoReferenceAllowedKeys = new Set([
    "formatVersion", "assetId", "name", "mimeType", "size", "updatedAt"
  ]);
  const dangerousKeys = new Set(["__proto__", "prototype", "constructor"]);
  const sensitiveKeyPattern = /(password|passphrase|credential|secret|access.?token|refresh.?token|private.?key)/i;
  const setupStatuses = new Set(["not-started", "started", "completed"]);
  const tenantSnapshotConstants = Object.freeze({
    backupFormat: "FRECKA_TENANT_SNAPSHOT",
    backupFormatVersion: 1,
    appDataSchemaVersion: constants.databaseVersion,
    minimumReadableSchemaVersion: 5,
    appVersion: "BACKUP-001",
    storeKeys: Object.freeze(["settings", "catalog", "customers", "receipts", "vouchers", "prescriptions", "treatmentRecords"])
  });
  const integrityDiagnosticConstants = Object.freeze({
    format: "FRECKA_INTEGRITY_DIAGNOSTIC",
    formatVersion: 2
  });
  const historicalDemoVoucherReceiptRepairConstants = Object.freeze({
    format: "FRECKA_HISTORICAL_DEMO_VOUCHER_RECEIPT_REPAIR",
    formatVersion: 1,
    cases: Object.freeze([
      Object.freeze({ receiptId: "receipt_demo_2026_000118", receiptNumber: "2026-000118", voucherReference: "vch_6d2a84f9b3c1", voucherCode: "FRKA-5T9L-2H7C" }),
      Object.freeze({ receiptId: "receipt_demo_2026_000121", receiptNumber: "2026-000121", voucherReference: "vch_3c9f7a2e5b84", voucherCode: "FRKA-8D3K-4M7R" }),
      Object.freeze({ receiptId: "receipt_demo_2026_000124", receiptNumber: "2026-000124", voucherReference: "vch_8f4c2a91d7e6", voucherCode: "FRKA-7Q2M-9K4X" }),
      Object.freeze({ receiptId: "receipt_demo_2026_000131", receiptNumber: "2026-000131", voucherReference: "vch_1b7e93a4c5d8", voucherCode: "FRKA-3N8R-6W5P" })
    ])
  });

  class PersistenceError extends Error {
    constructor(code, userMessage, cause = null, diagnostic = null) {
      super(userMessage);
      this.name = "PersistenceError";
      this.code = code;
      this.userMessage = userMessage;
      if (cause) this.cause = cause;
      if (diagnostic) this.diagnostic = diagnostic;
    }
  }

  const isPlainObject = value => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  };

  function cloneSafe(value) {
    if (value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
    if (Array.isArray(value)) return value.map(cloneSafe).filter(entry => entry !== undefined);
    if (!isPlainObject(value)) return undefined;
    const result = {};
    Object.keys(value).forEach(key => {
      if (dangerousKeys.has(key) || sensitiveKeyPattern.test(key)) return;
      const cloned = cloneSafe(value[key]);
      if (cloned !== undefined) result[key] = cloned;
    });
    return result;
  }

  function cloneSerializable(value) {
    try {
      if (typeof structuredClone === "function") return structuredClone(value);
      return JSON.parse(JSON.stringify(value));
    } catch (cause) {
      throw new PersistenceError(
        "SERIALIZE_FAILED",
        "Die Daten konnten nicht für die lokale Speicherung vorbereitet werden.",
        cause
      );
    }
  }

  const stringValue = (value, fallback = "") => typeof value === "string" ? value : fallback;
  const trimmedString = (value, fallback = "") => stringValue(value, fallback).trim();
  const booleanValue = (value, fallback = false) => typeof value === "boolean" ? value : fallback;
  const finiteNumber = (value, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
  const nullableStringId = value => typeof value === "string" && value.trim() ? value : null;
  const uniqueStrings = values => [...new Set((Array.isArray(values) ? values : []).filter(value => typeof value === "string" && value.trim()))];
  const nonNegativeInteger = (value, fallback = 0) => Number.isInteger(value) && value >= 0 ? value : fallback;
  const validLogoMode = value => ["company", "custom", "none"].includes(value) ? value : "company";
  const validSetupStatus = value => setupStatuses.has(value) ? value : "not-started";
  const epochIso = "1970-01-01T00:00:00.000Z";

  function companyIdentity(source = {}) {
    const rawName = stringValue(source?.name).trim();
    const rawOwner = stringValue(source?.owner).trim();
    const owner = rawOwner || rawName;
    const duplicatesOwner = rawName
      && owner
      && rawName.localeCompare(owner, "de-DE", { sensitivity: "base" }) === 0;
    const name = duplicatesOwner || !rawOwner ? "" : rawName;
    return Object.freeze({ name, owner, displayName: name || owner });
  }

  function stableIso(value, fallback = epochIso) {
    if (typeof value === "string" && value.trim()) {
      const timestamp = Date.parse(value);
      if (Number.isFinite(timestamp)) return new Date(timestamp).toISOString();
    }
    const fallbackTimestamp = Date.parse(fallback);
    return Number.isFinite(fallbackTimestamp) ? new Date(fallbackTimestamp).toISOString() : epochIso;
  }

  function nullableIso(value) {
    if (value === null || value === undefined || value === "") return null;
    const normalized = stableIso(value, "");
    return normalized === epochIso ? null : normalized;
  }

  function normalizeBackupReminder(source, fallbackSource = null, initializedAt = new Date().toISOString()) {
    const fallback = isPlainObject(fallbackSource) ? fallbackSource : {};
    const candidate = isPlainObject(source) ? source : {};
    if (Number.isInteger(candidate.formatVersion) && candidate.formatVersion > constants.backupReminderFormatVersion) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Diese Sicherungserinnerung benötigt eine neuere FRECKA-Version und wurde nicht verändert.");
    }
    const baselineAt = nullableIso(candidate.baselineAt)
      || nullableIso(fallback.baselineAt)
      || stableIso(initializedAt, new Date().toISOString());
    const interval = Object.prototype.hasOwnProperty.call(constants.backupReminderIntervals, candidate.interval)
      ? candidate.interval
      : Object.prototype.hasOwnProperty.call(constants.backupReminderIntervals, fallback.interval)
        ? fallback.interval
        : constants.backupReminderDefaultInterval;
    return {
      formatVersion: constants.backupReminderFormatVersion,
      interval,
      baselineAt,
      lastSuccessfulAt: Object.prototype.hasOwnProperty.call(candidate, "lastSuccessfulAt")
        ? nullableIso(candidate.lastSuccessfulAt)
        : nullableIso(fallback.lastSuccessfulAt),
      snoozedUntil: Object.prototype.hasOwnProperty.call(candidate, "snoozedUntil")
        ? nullableIso(candidate.snoozedUntil)
        : nullableIso(fallback.snoozedUntil)
    };
  }

  function backupReminderIsDue(source, nowInput = Date.now()) {
    const reminder = normalizeBackupReminder(source, null, new Date(nowInput).toISOString());
    const now = nowInput instanceof Date ? nowInput.getTime() : Number(nowInput);
    const baseline = Date.parse(reminder.lastSuccessfulAt || reminder.baselineAt);
    const snoozedUntil = Date.parse(reminder.snoozedUntil || "");
    return Number.isFinite(now)
      && Number.isFinite(baseline)
      && now - baseline >= constants.backupReminderIntervals[reminder.interval]
      && (!Number.isFinite(snoozedUntil) || now >= snoozedUntil);
  }

  function setBackupReminderInterval(source, interval, initializedAt = new Date().toISOString()) {
    if (!Object.prototype.hasOwnProperty.call(constants.backupReminderIntervals, interval)) {
      throw new PersistenceError("INVALID_DATA", "Bitte wähle ein gültiges Sicherungsintervall.");
    }
    return {
      ...normalizeBackupReminder(source, null, initializedAt),
      interval
    };
  }

  function snoozeBackupReminder(source, nowInput = Date.now()) {
    const now = nowInput instanceof Date ? nowInput.getTime() : Number(nowInput);
    if (!Number.isFinite(now)) throw new PersistenceError("INVALID_DATA", "Der Zeitpunkt der Sicherungserinnerung ist ungültig.");
    return {
      ...normalizeBackupReminder(source, null, new Date(now).toISOString()),
      snoozedUntil: new Date(now + constants.backupReminderSnoozeMs).toISOString()
    };
  }

  function completeBackupReminder(source, nowInput = Date.now()) {
    const now = nowInput instanceof Date ? nowInput.getTime() : Number(nowInput);
    if (!Number.isFinite(now)) throw new PersistenceError("INVALID_DATA", "Der Zeitpunkt der erfolgreichen Sicherung ist ungültig.");
    return {
      ...normalizeBackupReminder(source, null, new Date(now).toISOString()),
      lastSuccessfulAt: new Date(now).toISOString(),
      snoozedUntil: null
    };
  }

  function decodeBase64Bytes(encoded, subject = "Logo") {
    if (typeof encoded !== "string"
      || !encoded.length
      || encoded.length % 4 !== 0
      || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
      throw new PersistenceError("INVALID_DATA", `Das gespeicherte ${subject} ist ungültig.`);
    }
    try {
      const binary = globalThis.atob(encoded);
      return Uint8Array.from(binary, character => character.charCodeAt(0));
    } catch (cause) {
      throw new PersistenceError("INVALID_DATA", `Das gespeicherte ${subject} ist ungültig.`, cause);
    }
  }

  function normalizeBrandLogo(source, subject = "Logo") {
    if (source === undefined || source === null || source?.simulated === true) return null;
    if (!isPlainObject(source)) {
      throw new PersistenceError("INVALID_DATA", `Das gespeicherte ${subject} ist ungültig.`);
    }
    if (!Number.isInteger(source.formatVersion) || source.formatVersion < 1) {
      throw new PersistenceError("INVALID_DATA", `Das gespeicherte ${subject} besitzt keine gültige Formatversion.`);
    }
    if (source.formatVersion > constants.companyLogoFormatVersion) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", `Dieses ${subject} benötigt eine neuere FRECKA-Version und wurde nicht verändert.`);
    }
    const mimeType = trimmedString(source.mimeType).toLowerCase();
    if (!new Set(["image/png", "image/jpeg"]).has(mimeType)) {
      throw new PersistenceError("INVALID_DATA", `Als ${subject} sind ausschließlich PNG- und JPEG-Dateien zulässig.`);
    }
    if (!Number.isInteger(source.size) || source.size < 1 || source.size > constants.companyLogoMaxBytes) {
      throw new PersistenceError("INVALID_DATA", `Das ${subject} darf maximal 1 MB groß sein.`);
    }
    const prefix = `data:${mimeType};base64,`;
    if (typeof source.dataUrl !== "string"
      || !source.dataUrl.startsWith(prefix)
      || source.dataUrl.length > prefix.length + Math.ceil(constants.companyLogoMaxBytes / 3) * 4) {
      throw new PersistenceError("INVALID_DATA", `Das gespeicherte ${subject} ist ungültig.`);
    }
    const bytes = decodeBase64Bytes(source.dataUrl.slice(prefix.length), subject);
    if (bytes.length !== source.size || bytes.length > constants.companyLogoMaxBytes) {
      throw new PersistenceError("INVALID_DATA", `Die Größe des gespeicherten ${subject} ist ungültig.`);
    }
    const isPng = bytes.length >= 20
      && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value)
      && [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82].every((value, index) => bytes[bytes.length - 8 + index] === value);
    const isJpeg = bytes.length >= 4
      && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
    if ((mimeType === "image/png" && !isPng) || (mimeType === "image/jpeg" && !isJpeg)) {
      throw new PersistenceError("INVALID_DATA", `Dateityp und Inhalt des ${subject} stimmen nicht überein.`);
    }
    const id = trimmedString(source.id);
    const name = trimmedString(source.name);
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(id) || !name || name.length > 120) {
      throw new PersistenceError("INVALID_DATA", `Die Angaben zum gespeicherten ${subject} sind ungültig.`);
    }
    const updatedAt = stableIso(source.updatedAt, "");
    if (updatedAt === epochIso) {
      throw new PersistenceError("INVALID_DATA", `Der Änderungszeitpunkt des ${subject} ist ungültig.`);
    }
    return {
      formatVersion: constants.companyLogoFormatVersion,
      id,
      name,
      mimeType,
      size: bytes.length,
      dataUrl: source.dataUrl,
      updatedAt
    };
  }

  function normalizeCompanyLogo(source) {
    return normalizeBrandLogo(source, "Unternehmenslogo");
  }

  function normalizeBusinessAreaLogo(source) {
    return normalizeBrandLogo(source, "Geschäftsbereichslogo");
  }

  function logoAssetFromBrandLogo(source, subject = "Logo") {
    const logo = normalizeBrandLogo(source, subject);
    if (!logo) return null;
    return {
      formatVersion: constants.logoAssetFormatVersion,
      assetId: logo.id,
      mimeType: logo.mimeType,
      fileName: logo.name,
      size: logo.size,
      createdAt: logo.updatedAt,
      dataUrl: logo.dataUrl
    };
  }

  function normalizeLogoAsset(source) {
    if (!isPlainObject(source)) {
      throw new PersistenceError("INVALID_DATA", "Ein gespeichertes Logoasset ist ungültig.");
    }
    if (!Number.isInteger(source.formatVersion) || source.formatVersion < 1) {
      throw new PersistenceError("INVALID_DATA", "Ein gespeichertes Logoasset besitzt keine gültige Formatversion.");
    }
    if (source.formatVersion > constants.logoAssetFormatVersion) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Dieses Logoasset benötigt eine neuere FRECKA-Version und wurde nicht verändert.");
    }
    return logoAssetFromBrandLogo({
      formatVersion: constants.companyLogoFormatVersion,
      id: source.assetId,
      name: source.fileName,
      mimeType: source.mimeType,
      size: source.size,
      dataUrl: source.dataUrl,
      updatedAt: source.createdAt
    }, "Logoasset");
  }

  function sameLogoAsset(left, right) {
    return left.assetId === right.assetId
      && left.mimeType === right.mimeType
      && left.fileName === right.fileName
      && left.size === right.size
      && left.createdAt === right.createdAt
      && left.dataUrl === right.dataUrl;
  }

  function logoReferenceFromAsset(asset) {
    if (!asset) return null;
    return {
      formatVersion: constants.logoReferenceFormatVersion,
      assetId: asset.assetId,
      name: asset.fileName,
      mimeType: asset.mimeType,
      size: asset.size,
      updatedAt: asset.createdAt
    };
  }

  function normalizeLogoAssetRegister(source, legacyLogos = []) {
    if (source !== undefined && source !== null && !Array.isArray(source)) {
      throw new PersistenceError("INVALID_DATA", "Das gespeicherte Logo-Asset-Register ist ungültig.");
    }
    const assets = [];
    const assetsById = new Map();
    const add = candidate => {
      if (!candidate) return;
      const existing = assetsById.get(candidate.assetId);
      if (existing) {
        if (!sameLogoAsset(existing, candidate)) {
          throw new PersistenceError("INVALID_DATA", "Eine Logo-Asset-ID ist mehrdeutig belegt.");
        }
        return;
      }
      assetsById.set(candidate.assetId, candidate);
      assets.push(candidate);
    };
    (source || []).forEach(entry => add(normalizeLogoAsset(entry)));
    (Array.isArray(legacyLogos) ? legacyLogos : []).forEach(entry => {
      if (isPlainObject(entry) && typeof entry.dataUrl === "string") {
        add(logoAssetFromBrandLogo(entry, "Logo"));
      }
    });
    return assets;
  }

  function normalizeLogoReference(source, logoAssets, subject = "Logo") {
    if (source === undefined || source === null || source?.simulated === true) return null;
    if (!isPlainObject(source)) {
      throw new PersistenceError("INVALID_DATA", `Die gespeicherte ${subject}-Zuordnung ist ungültig.`);
    }
    if (Number.isInteger(source.formatVersion) && source.formatVersion > constants.logoReferenceFormatVersion) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", `Diese ${subject}-Zuordnung benötigt eine neuere FRECKA-Version und wurde nicht verändert.`);
    }
    const assetId = nullableStringId(source.assetId) || nullableStringId(source.id);
    if (!assetId) {
      throw new PersistenceError("INVALID_DATA", `Die gespeicherte ${subject}-Zuordnung besitzt keine gültige Asset-ID.`);
    }
    const asset = (Array.isArray(logoAssets) ? logoAssets : []).find(entry => entry.assetId === assetId);
    return asset ? logoReferenceFromAsset(asset) : null;
  }

  function resolveLogoAsset(assetId, logoAssets = []) {
    const normalizedId = nullableStringId(assetId);
    if (!normalizedId || !Array.isArray(logoAssets)) return null;
    try {
      const source = logoAssets.find(entry => entry?.assetId === normalizedId);
      return source ? cloneSafe(normalizeLogoAsset(source)) : null;
    } catch (error) {
      return null;
    }
  }

  function registerLogoAsset(logoAssets, sourceLogo) {
    const assets = normalizeLogoAssetRegister(logoAssets);
    const candidate = logoAssetFromBrandLogo(sourceLogo, "Logo");
    if (!candidate) return { assets, asset: null, reference: null, added: false };
    const identical = assets.find(asset => (
      asset.mimeType === candidate.mimeType
      && asset.size === candidate.size
      && asset.dataUrl === candidate.dataUrl
    ));
    if (identical) {
      return { assets, asset: cloneSafe(identical), reference: logoReferenceFromAsset(identical), added: false };
    }
    const collision = assets.find(asset => asset.assetId === candidate.assetId);
    if (collision) {
      throw new PersistenceError("INVALID_DATA", "Die neue Logo-Asset-ID ist bereits vergeben.");
    }
    const nextAssets = [...assets, candidate];
    return { assets: nextAssets, asset: cloneSafe(candidate), reference: logoReferenceFromAsset(candidate), added: true };
  }

  const generatedLocalLicenses = new Map();

  function createOpaqueLocalId(prefix) {
    const webCrypto = globalThis.crypto;
    if (typeof webCrypto?.randomUUID === "function") return `${prefix}_${webCrypto.randomUUID()}`;
    if (typeof webCrypto?.getRandomValues === "function") {
      const bytes = webCrypto.getRandomValues(new Uint8Array(16));
      return `${prefix}_${[...bytes].map(value => value.toString(16).padStart(2, "0")).join("")}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
  }

  function primaryCompanyIdForTenant(expectedTenantId = constants.tenantId) {
    const tenant = nullableStringId(expectedTenantId) || constants.tenantId;
    let hash = 0x811c9dc5;
    for (let index = 0; index < tenant.length; index += 1) {
      hash ^= tenant.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return `company_${hash.toString(16).padStart(8, "0")}`;
  }

  function companyProfileById(settings, companyId) {
    const safeCompanyId = nullableStringId(companyId);
    if (!isPlainObject(settings) || !Array.isArray(settings.companies) || !safeCompanyId) return null;
    return settings.companies.find(profile => nullableStringId(profile?.id) === safeCompanyId) || null;
  }

  function activeCompanyProfile(settings) {
    if (!isPlainObject(settings) || !Array.isArray(settings.companies) || settings.companies.length < 1) {
      throw new PersistenceError("COMPANY_PROFILE_INVALID", "Es ist kein lokales Unternehmensprofil verfügbar.");
    }
    const activeCompanyId = nullableStringId(settings.activeCompanyId);
    const profile = companyProfileById(settings, activeCompanyId);
    if (!profile) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Das aktive Unternehmensprofil ist nicht verfügbar.");
    return profile;
  }

  const receiptNumberTypes = Object.freeze(["receipt", "cancellation", "credit"]);
  const receiptProfileCodePattern = /^[A-Z][A-Z0-9]{1,7}$/;

  function normalizeReceiptSequenceMap(source) {
    if (source != null && !isPlainObject(source)) {
      throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Der gespeicherte Nummernstand ist ungültig.");
    }
    const result = {};
    Object.entries(source || {}).forEach(([year, value]) => {
      if (!/^\d{4}$/.test(year) || !Number.isInteger(value) || value < 1 || value > 1000000) {
        throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Der gespeicherte Jahreszähler ist ungültig.");
      }
      result[year] = value;
    });
    return result;
  }

  function normalizeReceiptSettings(sourceInput, fallbackInput = {}) {
    const source = isPlainObject(sourceInput) ? sourceInput : {};
    const fallback = isPlainObject(fallbackInput) ? fallbackInput : {};
    const sourceDeclaresNumbering = Object.prototype.hasOwnProperty.call(source, "numbering") && source.numbering != null;
    if (sourceDeclaresNumbering && !isPlainObject(source.numbering)) {
      throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Der gespeicherte Nummernkreis ist ungültig.");
    }
    const rawNumbering = isPlainObject(source.numbering) ? source.numbering : null;
    const fallbackNumbering = isPlainObject(fallback.numbering) ? fallback.numbering : null;
    const hasLegacyNumberSource = /^\d{4}$/.test(trimmedString(source.yearPrefix))
      || (Number.isInteger(source.nextNumber) && source.nextNumber > 0);
    const legacyYear = /^\d{4}$/.test(trimmedString(source.yearPrefix))
      ? trimmedString(source.yearPrefix)
      : /^\d{4}$/.test(trimmedString(fallback.yearPrefix))
        ? trimmedString(fallback.yearPrefix)
        : String(new Date().getFullYear());
    const legacyNext = Number.isInteger(source.nextNumber) && source.nextNumber > 0
      ? source.nextNumber
      : Number.isInteger(fallback.nextNumber) && fallback.nextNumber > 0 ? fallback.nextNumber : 1;
    const candidate = rawNumbering || (!hasLegacyNumberSource ? fallbackNumbering : null) || {};
    const candidateHasNumberingModel = Boolean(rawNumbering || (!hasLegacyNumberSource && fallbackNumbering));
    if (Number.isInteger(candidate.formatVersion)
      && candidate.formatVersion > constants.receiptNumberingFormatVersion) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Dieser Nummernkreis benötigt eine neuere FRECKA-Version und wurde nicht verändert.");
    }
    if (candidateHasNumberingModel && candidate.formatVersion !== constants.receiptNumberingFormatVersion) {
      throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Der gespeicherte Nummernkreis besitzt keine gültige Formatversion.");
    }
    if (candidateHasNumberingModel && !["legacy", "profile"].includes(candidate.mode)) {
      throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Der gespeicherte Nummernkreismodus ist ungültig.");
    }
    if (candidateHasNumberingModel
      && (!isPlainObject(candidate.startSequences) || !isPlainObject(candidate.nextSequences))) {
      throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Der gespeicherte Nummernkreis ist unvollständig.");
    }
    if (candidateHasNumberingModel && !/^\d{4}$/.test(trimmedString(candidate.displayYear))) {
      throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Das Anzeigejahr des gespeicherten Nummernkreises ist ungültig.");
    }
    const mode = candidate.mode === "profile" ? "profile" : "legacy";
    const profileCode = mode === "profile" ? trimmedString(candidate.profileCode).toUpperCase() : null;
    if (mode === "profile" && !receiptProfileCodePattern.test(profileCode)) {
      throw new PersistenceError("RECEIPT_PROFILE_CODE_REQUIRED", "Für dieses Unternehmensprofil fehlt ein gültiges eindeutiges Profilkürzel.");
    }
    const displayYear = candidateHasNumberingModel ? trimmedString(candidate.displayYear) : legacyYear;
    const defaultStarts = mode === "profile"
      ? { receipt: 1, cancellation: 1, credit: 1 }
      : { receipt: 1, cancellation: 101, credit: 101 };
    const startSequences = {};
    const nextSequences = {};
    receiptNumberTypes.forEach(type => {
      const requestedStart = candidate.startSequences?.[type];
      if (candidateHasNumberingModel
        && (!Number.isInteger(requestedStart) || requestedStart < 1 || requestedStart > 999999)) {
        throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Die gespeicherte Startsequenz ist ungültig.");
      }
      startSequences[type] = Number.isInteger(requestedStart) && requestedStart > 0 && requestedStart <= 999999
        ? requestedStart
        : defaultStarts[type];
      if (candidateHasNumberingModel
        && !Object.prototype.hasOwnProperty.call(candidate.nextSequences, type)) {
        throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Der gespeicherte Jahreszähler ist unvollständig.");
      }
      nextSequences[type] = normalizeReceiptSequenceMap(candidate.nextSequences?.[type]);
    });
    // Alte Profile besitzen nur yearPrefix/nextNumber. Diese beiden Werte werden
    // einmalig in den profilinternen Normalbeleg-Zähler überführt. Sobald ein
    // versionierter Nummernkontext vorhanden ist, ist ausschließlich dieser
    // Kontext die kanonische Quelle.
    if (!rawNumbering && hasLegacyNumberSource) {
      nextSequences.receipt[legacyYear] = Math.max(
        startSequences.receipt,
        legacyNext,
        nextSequences.receipt[legacyYear] || 0
      );
    }
    if (!nextSequences.receipt[displayYear]) {
      nextSequences.receipt[displayYear] = startSequences.receipt;
    }
    const numbering = {
      formatVersion: constants.receiptNumberingFormatVersion,
      mode,
      profileCode,
      displayYear,
      startSequences,
      nextSequences
    };
    return {
      yearPrefix: displayYear,
      nextNumber: nextSequences.receipt[displayYear],
      numbering,
      footerText: stringValue(source.footerText, stringValue(fallback.footerText)),
      thankYouText: stringValue(source.thankYouText, stringValue(fallback.thankYouText)),
      currency: stringValue(source.currency, stringValue(fallback.currency, "EUR")),
      language: stringValue(source.language, stringValue(fallback.language, "Deutsch"))
    };
  }

  function syncReceiptSettingsProjection(receiptSettings) {
    const normalized = normalizeReceiptSettings(receiptSettings, receiptSettings);
    Object.keys(receiptSettings).forEach(key => { delete receiptSettings[key]; });
    Object.assign(receiptSettings, normalized);
    return receiptSettings;
  }

  function receiptNumberYear(timestamp, businessDate = "") {
    const germanDate = trimmedString(businessDate).match(/^\d{2}\.\d{2}\.(\d{4})$/);
    if (germanDate) return germanDate[1];
    const isoDate = trimmedString(businessDate).match(/^(\d{4})-\d{2}-\d{2}$/);
    if (isoDate) return isoDate[1];
    const iso = stableIso(timestamp, "");
    const year = iso.slice(0, 4);
    if (!/^\d{4}$/.test(year)) {
      throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Der fachliche Abschlusszeitpunkt besitzt kein gültiges Jahr.");
    }
    return year;
  }

  function receiptNumberPattern(numbering, type, year) {
    const typePart = type === "cancellation" ? "ST-" : type === "credit" ? "GS-" : "";
    const codePart = numbering.mode === "profile" ? `${numbering.profileCode}-` : "";
    return new RegExp(`^${codePart}${typePart}${year}-(\\d{6})$`);
  }

  function formatReceiptNumber(numbering, type, year, sequence) {
    if (!receiptNumberTypes.includes(type) || !/^\d{4}$/.test(year)
      || !Number.isInteger(sequence) || sequence < 1 || sequence > 999999) {
      throw new PersistenceError("RECEIPT_NUMBERING_INVALID", "Die Belegnummer kann nicht sicher gebildet werden.");
    }
    const typePart = type === "cancellation" ? "ST-" : type === "credit" ? "GS-" : "";
    const codePart = numbering.mode === "profile" ? `${numbering.profileCode}-` : "";
    return `${codePart}${typePart}${year}-${String(sequence).padStart(6, "0")}`;
  }

  // Shared, read-only candidate calculation. Only allocateReceiptNumber advances
  // counters, inside the existing receipt commit transaction.
  function previewReceiptNumber(settings, companyId, type, completedAt, currentReceipts, businessDate = "") {
    const profile = companyProfileById(settings, companyId);
    if (!profile) {
      throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Nummernkreis gehört zu einem unbekannten Unternehmensprofil.");
    }
    const numbering = normalizeReceiptSettings(profile.receiptSettings, profile.receiptSettings).numbering;
    if (numbering.mode === "profile" && !receiptProfileCodePattern.test(numbering.profileCode)) {
      throw new PersistenceError("RECEIPT_PROFILE_CODE_REQUIRED", "Vor dem Belegabschluss muss ein gültiges Profilkürzel festgelegt werden.");
    }
    const year = receiptNumberYear(completedAt, businessDate);
    const pattern = receiptNumberPattern(numbering, type, year);
    const highestPersisted = currentReceipts.receipts.reduce((highest, receipt) => {
      if (receipt.companyId !== companyId || receipt.receiptType !== type) return highest;
      const match = String(receipt.number || "").match(pattern);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    const configuredNext = numbering.nextSequences[type]?.[year] || numbering.startSequences[type];
    let sequence = Math.max(numbering.startSequences[type], configuredNext, highestPersisted + 1);
    const usedNumbers = new Set(currentReceipts.receipts.map(receipt => receipt.number));
    if (sequence > 999999) {
      throw new PersistenceError("RECEIPT_NUMBERING_EXHAUSTED", "Der Nummernkreis für dieses Jahr ist ausgeschöpft.");
    }
    let number = formatReceiptNumber(numbering, type, year, sequence);
    while (usedNumbers.has(number)) {
      sequence += 1;
      if (sequence > 999999) {
        throw new PersistenceError("RECEIPT_NUMBERING_EXHAUSTED", "Der Nummernkreis für dieses Jahr ist ausgeschöpft.");
      }
      number = formatReceiptNumber(numbering, type, year, sequence);
    }
    return { number, sequence, year };
  }

  function companyProfileForBusinessArea(settings, businessAreaId) {
    const areaId = nullableStringId(businessAreaId);
    const area = (Array.isArray(settings?.businessAreas) ? settings.businessAreas : [])
      .find(entry => nullableStringId(entry?.id) === areaId) || null;
    if (!area || !nullableStringId(area.companyId)) {
      throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Geschäftsbereich besitzt keine gültige Unternehmenszuordnung.");
    }
    const profile = companyProfileById(settings, area.companyId);
    if (!profile) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Geschäftsbereich verweist auf ein unbekanntes Unternehmensprofil.");
    return profile;
  }

  function companyProfileForServiceLocation(settings, serviceLocationId) {
    const locationId = nullableStringId(serviceLocationId);
    const location = (Array.isArray(settings?.serviceLocations) ? settings.serviceLocations : [])
      .find(entry => nullableStringId(entry?.id) === locationId) || null;
    if (!location || !nullableStringId(location.companyId)) {
      throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Leistungsort besitzt keine gültige Unternehmenszuordnung.");
    }
    const profile = companyProfileById(settings, location.companyId);
    if (!profile) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Leistungsort verweist auf ein unbekanntes Unternehmensprofil.");
    return profile;
  }

  function generatedLocalLicense(expectedTenantId) {
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    if (!generatedLocalLicenses.has(safeTenantId)) {
      generatedLocalLicenses.set(safeTenantId, Object.freeze({
        formatVersion: constants.licenseFormatVersion,
        licenseId: createOpaqueLocalId("license"),
        localTenantId: safeTenantId,
        serverTenantId: null,
        productId: constants.licenseProductId,
        majorVersion: constants.licenseProductMajor,
        linkedAt: null
      }));
    }
    return cloneSafe(generatedLocalLicenses.get(safeTenantId));
  }

  function hasLicenseModelFields(value) {
    return isPlainObject(value)
      && [...new Set([...legacyLicenseAllowedKeys, ...licenseAllowedKeys])].some(key => value[key] !== undefined);
  }

  const validLicenseId = value => typeof value === "string"
    && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
  const validSha256Thumbprint = value => typeof value === "string"
    && value.length === 43
    && /^[A-Za-z0-9_-]+$/u.test(value);

  function normalizeLegacyLicense(source, expectedTenantId) {
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    if (!isPlainObject(source)
      || source.formatVersion !== 1
      || Object.keys(source).some(key => !legacyLicenseAllowedKeys.has(key))) {
      throw new PersistenceError("INVALID_DATA", "Die lokale Lizenz ist unvollständig.");
    }
    if (!validLicenseId(source.licenseId) || !validLicenseId(source.deviceId)) {
      throw new PersistenceError("INVALID_DATA", "Die lokale Lizenz- oder Gerätekennung ist ungültig.");
    }
    if (nullableStringId(source.tenantId) !== safeTenantId) {
      throw new PersistenceError("INVALID_DATA", "Die lokale Lizenz gehört zu einem anderen Mandanten.");
    }
    const activatedAt = stableIso(source.activatedAt, "");
    const lastValidation = stableIso(source.lastValidation, "");
    if (activatedAt === epochIso || lastValidation === epochIso || Date.parse(lastValidation) < Date.parse(activatedAt)) {
      throw new PersistenceError("INVALID_DATA", "Die lokalen Lizenzzeitpunkte sind ungültig.");
    }
    return {
      formatVersion: 1,
      licenseId: source.licenseId,
      tenantId: safeTenantId,
      deviceId: source.deviceId,
      activatedAt,
      lastValidation
    };
  }

  function normalizeLicenseReference(source, expectedTenantId, fallbackSource = null) {
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    const sourceIsAbsent = source === undefined || source === null;
    const candidate = sourceIsAbsent
      ? hasLicenseModelFields(fallbackSource)
        ? fallbackSource
        : generatedLocalLicense(safeTenantId)
      : source;
    if (!isPlainObject(candidate)) {
      throw new PersistenceError("INVALID_DATA", "Die lokale Lizenzreferenz ist unvollständig.");
    }
    if (!Number.isInteger(candidate.formatVersion) || candidate.formatVersion < 1) {
      throw new PersistenceError("INVALID_DATA", "Die lokale Lizenzreferenz besitzt keine gültige Formatversion.");
    }
    if (candidate.formatVersion > constants.licenseFormatVersion) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Diese Lizenzdaten benötigen eine neuere FRECKA-Version und wurden nicht verändert.");
    }
    if (candidate.formatVersion === 1) {
      const legacy = normalizeLegacyLicense(candidate, safeTenantId);
      return {
        formatVersion: constants.licenseFormatVersion,
        localTenantId: safeTenantId,
        licenseId: legacy.licenseId,
        serverTenantId: null,
        productId: constants.licenseProductId,
        majorVersion: constants.licenseProductMajor,
        linkedAt: null
      };
    }
    if (Object.keys(candidate).some(key => !licenseAllowedKeys.has(key))
      || [...licenseAllowedKeys].some(key => !Object.prototype.hasOwnProperty.call(candidate, key))) {
      throw new PersistenceError("INVALID_DATA", "Die lokale Lizenzreferenz enthält nicht unterstützte Felder.");
    }
    if (!validLicenseId(candidate.licenseId)
      || nullableStringId(candidate.localTenantId) !== safeTenantId
      || candidate.productId !== constants.licenseProductId
      || candidate.majorVersion !== constants.licenseProductMajor) {
      throw new PersistenceError("INVALID_DATA", "Die lokale Lizenzreferenz ist ungültig oder gehört zu einem anderen Mandanten.");
    }
    const serverTenantId = nullableStringId(candidate.serverTenantId);
    if (serverTenantId && !validLicenseId(serverTenantId)) {
      throw new PersistenceError("INVALID_DATA", "Die serverseitige Mandantenreferenz ist ungültig.");
    }
    const linkedAt = nullableIso(candidate.linkedAt);
    if (Boolean(serverTenantId) !== Boolean(linkedAt)) {
      throw new PersistenceError("INVALID_DATA", "Die lokale Lizenzreferenz besitzt einen widersprüchlichen Verknüpfungsstand.");
    }
    return {
      formatVersion: constants.licenseFormatVersion,
      localTenantId: safeTenantId,
      licenseId: candidate.licenseId,
      serverTenantId,
      productId: constants.licenseProductId,
      majorVersion: constants.licenseProductMajor,
      linkedAt
    };
  }

  function legacyLicenseRuntimeHint(source, expectedTenantId = constants.tenantId) {
    if (!isPlainObject(source) || source.formatVersion !== 1) return null;
    const legacy = normalizeLegacyLicense(source, expectedTenantId);
    return Object.freeze({
      localTenantId: legacy.tenantId,
      licenseId: legacy.licenseId,
      deviceId: legacy.deviceId
    });
  }

  const licenseRuntimeAllowedKeys = new Set([
    "formatVersion", "localTenantId", "licenseId", "serverTenantId", "deviceId",
    "devicePrivateKey", "devicePublicKey", "devicePublicKeyThumbprint",
    "signedLicenseToken", "tokenVersion", "keyId", "lastServerValidationAt",
    "trustedServerTimeAnchor", "maxObservedLocalTime", "nextValidationAt",
    "offlineValidUntil", "bindingVersion", "cachedEntitlements", "lastValidationOutcome"
  ]);

  function licenseRuntimeModule() {
    const runtime = globalThis.FRECKA_LICENSE_RUNTIME;
    if (!runtime?.createDeviceIdentity || !runtime?.validateDeviceIdentity || !runtime?.inspectCompactJws) {
      throw new PersistenceError(
        "LICENSE_RUNTIME_UNAVAILABLE",
        "Die sichere lokale Gerätebindung ist in dieser FRECKA-Version nicht verfügbar."
      );
    }
    return runtime;
  }

  function cloneRuntimeRecord(value) {
    try {
      if (typeof structuredClone !== "function") throw new Error("Structured Clone fehlt");
      return structuredClone(value);
    } catch (cause) {
      throw new PersistenceError(
        "LICENSE_RUNTIME_CLONE_FAILED",
        "Die lokale Gerätebindung konnte nicht sicher verarbeitet werden.",
        cause
      );
    }
  }

  function runtimePersistenceError(error, code, message) {
    if (error instanceof PersistenceError) return error;
    if (typeof error?.code === "string" && typeof error?.userMessage === "string") {
      return new PersistenceError(error.code, error.userMessage, error);
    }
    return new PersistenceError(code, message, error);
  }

  function nullablePositiveInteger(value) {
    return value === null || value === undefined
      ? null
      : Number.isSafeInteger(value) && value > 0
        ? value
        : NaN;
  }

  function normalizeRuntimeTimeAnchor(value) {
    if (value === null || value === undefined) return null;
    if (!isPlainObject(value)
      || Object.keys(value).some(key => !new Set(["serverTime", "observedAt"]).has(key))) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Der lokale Lizenz-Zeitanker ist ungültig.");
    }
    const serverTime = nullableIso(value.serverTime);
    const observedAt = nullableIso(value.observedAt);
    if (!serverTime || !observedAt) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Der lokale Lizenz-Zeitanker ist ungültig.");
    }
    return { serverTime, observedAt };
  }

  function normalizeRuntimeIso(value, label) {
    if (value === null || value === undefined) return null;
    const normalized = nullableIso(value);
    if (!normalized) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Der lokale Lizenzzeitpunkt " + label + " ist ungültig.");
    }
    return normalized;
  }

  async function normalizeLicenseRuntimeRecord(record, licenseReference, expectedTenantId) {
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    const license = normalizeLicenseReference(licenseReference, safeTenantId);
    if (!isPlainObject(record)
      || record.formatVersion !== constants.licenseRuntimeFormatVersion
      || Object.keys(record).some(key => !licenseRuntimeAllowedKeys.has(key))
      || [...licenseRuntimeAllowedKeys].some(key => !Object.prototype.hasOwnProperty.call(record, key))) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Die lokale Gerätebindung besitzt kein unterstütztes Format.");
    }
    if (nullableStringId(record.localTenantId) !== safeTenantId) {
      throw new PersistenceError("LICENSE_RUNTIME_TENANT_MISMATCH", "Die lokale Gerätebindung gehört zu einem anderen Mandanten.");
    }
    if (!validLicenseId(record.licenseId)
      || record.licenseId !== license.licenseId
      || nullableStringId(record.serverTenantId) !== nullableStringId(license.serverTenantId)) {
      throw new PersistenceError("LICENSE_RUNTIME_REFERENCE_MISMATCH", "Die lokale Gerätebindung passt nicht zur portablen Lizenzreferenz.");
    }
    if (!validLicenseId(record.deviceId) || !validSha256Thumbprint(record.devicePublicKeyThumbprint)) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Die lokale Gerätebindung ist unvollständig.");
    }
    try {
      await licenseRuntimeModule().validateDeviceIdentity(
        record.devicePrivateKey,
        record.devicePublicKey,
        record.devicePublicKeyThumbprint
      );
    } catch (error) {
      throw runtimePersistenceError(error, "LICENSE_RUNTIME_KEY_INVALID", "Der lokale Geräteschlüssel ist ungültig.");
    }
    const signedLicenseToken = record.signedLicenseToken === null || record.signedLicenseToken === undefined
      ? null
      : typeof record.signedLicenseToken === "string" && record.signedLicenseToken.length <= 16384
        ? record.signedLicenseToken
        : undefined;
    if (signedLicenseToken === undefined) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Der lokale Lizenznachweis ist ungültig.");
    }
    const tokenVersion = nullablePositiveInteger(record.tokenVersion);
    const bindingVersion = nullablePositiveInteger(record.bindingVersion);
    if (Number.isNaN(tokenVersion) || Number.isNaN(bindingVersion)) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Die lokalen Lizenzversionen sind ungültig.");
    }
    const keyId = nullableStringId(record.keyId);
    if (keyId && !validLicenseId(keyId)) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Die lokale Prüfschlüsselreferenz ist ungültig.");
    }
    const cachedEntitlements = uniqueStrings(record.cachedEntitlements);
    if (cachedEntitlements.length !== (Array.isArray(record.cachedEntitlements) ? record.cachedEntitlements.length : 0)
      || cachedEntitlements.some(value => !validLicenseId(value))
      || cachedEntitlements.some((value, index) => index > 0 && cachedEntitlements[index - 1] >= value)) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Die lokale Berechtigungsprojektion ist ungültig.");
    }
    const lastValidationOutcome = nullableStringId(record.lastValidationOutcome);
    const allowedOutcomes = new Set(["activation_required", "token_unverified", "verified", "read_only"]);
    if (lastValidationOutcome && !allowedOutcomes.has(lastValidationOutcome)) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Der lokale Lizenzprüfstatus ist ungültig.");
    }
    if (signedLicenseToken) {
      try {
        licenseRuntimeModule().inspectCompactJws(signedLicenseToken);
      } catch (error) {
        throw runtimePersistenceError(error, "LICENSE_RUNTIME_TOKEN_INVALID", "Der lokale Lizenznachweis ist ungültig.");
      }
    }
    const normalized = {
      formatVersion: constants.licenseRuntimeFormatVersion,
      localTenantId: safeTenantId,
      licenseId: license.licenseId,
      serverTenantId: license.serverTenantId,
      deviceId: record.deviceId,
      devicePrivateKey: record.devicePrivateKey,
      devicePublicKey: record.devicePublicKey,
      devicePublicKeyThumbprint: record.devicePublicKeyThumbprint,
      signedLicenseToken,
      tokenVersion,
      keyId,
      lastServerValidationAt: normalizeRuntimeIso(record.lastServerValidationAt, "lastServerValidationAt"),
      trustedServerTimeAnchor: normalizeRuntimeTimeAnchor(record.trustedServerTimeAnchor),
      maxObservedLocalTime: normalizeRuntimeIso(record.maxObservedLocalTime, "maxObservedLocalTime"),
      nextValidationAt: normalizeRuntimeIso(record.nextValidationAt, "nextValidationAt"),
      offlineValidUntil: normalizeRuntimeIso(record.offlineValidUntil, "offlineValidUntil"),
      bindingVersion,
      cachedEntitlements,
      lastValidationOutcome: lastValidationOutcome || "activation_required"
    };
    if (!signedLicenseToken && [tokenVersion, keyId, normalized.lastServerValidationAt, normalized.trustedServerTimeAnchor,
      normalized.nextValidationAt, normalized.offlineValidUntil, bindingVersion].some(value => value !== null)) {
      throw new PersistenceError("LICENSE_RUNTIME_INVALID", "Die lokale Gerätebindung enthält Tokenmetadaten ohne Lizenznachweis.");
    }
    return normalized;
  }

  function safeLicenseRuntimeStatus(record, licenseReference, error = null) {
    if (error) {
      const allowedErrorCodes = new Set([
        "LICENSE_RUNTIME_UNAVAILABLE", "LICENSE_CRYPTO_UNAVAILABLE", "LICENSE_RUNTIME_REFERENCE_MISMATCH",
        "LICENSE_RUNTIME_TENANT_MISMATCH", "LICENSE_RUNTIME_KEY_INVALID", "LICENSE_DEVICE_KEY_INVALID",
        "LICENSE_DEVICE_KEY_MISMATCH", "LICENSE_DEVICE_KEY_EXTRACTABLE", "LICENSE_DEVICE_PUBLIC_KEY_UNAVAILABLE"
      ]);
      return Object.freeze({
        code: allowedErrorCodes.has(error.code) ? error.code : "LICENSE_RUNTIME_INVALID",
        keyStatus: "unavailable",
        keyValidationStatus: "unavailable",
        keyComparisonValue: null,
        tokenStatus: "unverified",
        accessMode: "not_enforced"
      });
    }
    const keyAvailable = Boolean(record?.devicePrivateKey && record?.devicePublicKey);
    const thumbprint = validSha256Thumbprint(record?.devicePublicKeyThumbprint)
      ? record.devicePublicKeyThumbprint
      : "";
    return Object.freeze({
      code: record?.signedLicenseToken ? "LICENSE_RUNTIME_TOKEN_UNVERIFIED" : "LICENSE_RUNTIME_READY_UNLINKED",
      keyStatus: keyAvailable ? "available" : "unavailable",
      keyValidationStatus: keyAvailable && thumbprint ? "verified" : "unavailable",
      keyComparisonValue: keyAvailable && thumbprint
        ? `P256-${thumbprint.slice(0, 8)}-${thumbprint.slice(-8)}`
        : null,
      tokenStatus: record?.signedLicenseToken ? "unverified" : "absent",
      referenceStatus: record?.licenseId === licenseReference?.licenseId ? "matched" : "mismatch",
      accessMode: "not_enforced"
    });
  }

  function defaultTseSettings() {
    return {
      formatVersion: constants.tseSettingsFormatVersion,
      provider: "fiskaly SIGN DE",
      enabled: false,
      setupStatus: "not-configured",
      connectionStatus: "not-connected"
    };
  }

  function normalizeTseSettings(source) {
    const candidate = isPlainObject(source) ? source : {};
    if (Number.isInteger(candidate.formatVersion) && candidate.formatVersion > constants.tseSettingsFormatVersion) {
      throw new PersistenceError(
        "UNSUPPORTED_FORMAT",
        "Diese TSE-Einstellungen benötigen eine neuere FRECKA-Version und wurden nicht verändert."
      );
    }
    return defaultTseSettings();
  }

  function normalizeV1User(source, expectedTenantId, fallbackDisplayName, fallbackTimestamp = epochIso) {
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    const candidate = isPlainObject(source) ? source : {};
    const createdAt = stableIso(candidate.createdAt, fallbackTimestamp);
    const normalized = cloneSafe(mergePreservingUnknown(candidate, {
      formatVersion: constants.userFormatVersion,
      id: nullableStringId(candidate.id) || "user-primary",
      tenantId: safeTenantId,
      displayName: trimmedString(candidate.displayName, trimmedString(fallbackDisplayName, "Benutzer/in")),
      active: true,
      createdAt,
      updatedAt: stableIso(candidate.updatedAt, createdAt)
    }));
    Object.keys(normalized).forEach(key => {
      if (userForbiddenKeys.has(key.toLowerCase())) delete normalized[key];
    });
    return normalized;
  }

  function settingsWithLegacyUserModel(record, expectedTenantId) {
    if (!isPlainObject(record) || record.users !== undefined || record.activeUserId !== undefined) return record;
    const migrated = cloneSafe(record);
    const identity = companyIdentity(migrated.company);
    const timestamp = stableIso(migrated.updatedAt, epochIso);
    const user = normalizeV1User(null, expectedTenantId, identity.owner, timestamp);
    migrated.users = [user];
    migrated.activeUserId = user.id;
    return migrated;
  }

  function settingsWithLegacyLicenseModel(record, expectedTenantId) {
    if (!isPlainObject(record)) return record;
    const migrated = cloneSafe(record);
    if (!Object.prototype.hasOwnProperty.call(record, "license")) {
      migrated.license = generatedLocalLicense(expectedTenantId);
      return migrated;
    }
    if (isPlainObject(record.license) && record.license.formatVersion === 1) {
      migrated.license = normalizeLicenseReference(record.license, expectedTenantId);
      return migrated;
    }
    return record;
  }

  function settingsWithLegacyTseSettingsModel(record) {
    if (!isPlainObject(record) || Object.prototype.hasOwnProperty.call(record, "tseSettings")) return record;
    const migrated = cloneSerializable(record);
    migrated.tseSettings = defaultTseSettings();
    return migrated;
  }

  function settingsWithLegacyLogoAssetRegister(record) {
    if (!isPlainObject(record)) return record;
    const companyLogo = record.company?.logo;
    const businessAreaLogos = Array.isArray(record.businessAreas)
      ? record.businessAreas.map(area => area?.logo)
      : [];
    const legacyLogos = [companyLogo, ...businessAreaLogos];
    const registerMissing = record.logoAssets === undefined;
    const containsInlineLogo = legacyLogos.some(logo => isPlainObject(logo) && typeof logo.dataUrl === "string");
    if (!registerMissing && !containsInlineLogo) return record;

    const migrated = cloneSerializable(record);
    const migratedCompanyLogo = migrated.company?.logo;
    const migratedAreaLogos = Array.isArray(migrated.businessAreas)
      ? migrated.businessAreas.map(area => area?.logo)
      : [];
    const logoAssets = normalizeLogoAssetRegister(
      Array.isArray(migrated.logoAssets) ? migrated.logoAssets : [],
      [migratedCompanyLogo, ...migratedAreaLogos]
    );
    migrated.logoAssets = logoAssets;
    if (isPlainObject(migrated.company)) {
      migrated.company.logo = normalizeLogoReference(migratedCompanyLogo, logoAssets, "Unternehmenslogo");
    }
    if (Array.isArray(migrated.businessAreas)) {
      migrated.businessAreas.forEach((area, index) => {
        if (!isPlainObject(area)) return;
        area.logo = normalizeLogoReference(migratedAreaLogos[index], logoAssets, "Geschäftsbereichslogo");
      });
    }
    return migrated;
  }

  function settingsWithLegacyCompanyIdentity(record) {
    if (!isPlainObject(record) || !isPlainObject(record.company)) return record;
    const rawName = trimmedString(record.company.name);
    const rawOwner = trimmedString(record.company.owner);
    const duplicatesOwner = rawName
      && rawOwner
      && rawName.localeCompare(rawOwner, "de-DE", { sensitivity: "base" }) === 0;
    if ((!rawOwner && !rawName) || (rawOwner && !duplicatesOwner)) return record;
    const migrated = cloneSerializable(record);
    migrated.company.owner = rawOwner || rawName;
    migrated.company.name = "";
    return migrated;
  }

  function settingsWithLegacyBackupReminder(record) {
    if (!isPlainObject(record)) return record;
    if (!Object.prototype.hasOwnProperty.call(record, "backupReminder")) {
      const migrated = cloneSerializable(record);
      migrated.backupReminder = normalizeBackupReminder(null, null, migrated.updatedAt || epochIso);
      return migrated;
    }
    if (!isPlainObject(record.backupReminder)
      || Object.prototype.hasOwnProperty.call(record.backupReminder, "interval")) return record;

    const legacyKeys = new Set(["formatVersion", "baselineAt", "lastSuccessfulAt", "snoozedUntil"]);
    if (Object.keys(record.backupReminder).some(key => !legacyKeys.has(key))) return record;
    const normalized = normalizeBackupReminder(record.backupReminder, null, record.updatedAt || epochIso);
    const legacyView = { ...normalized };
    delete legacyView.interval;
    if (!sameSerializableValue(record.backupReminder, legacyView)) return record;
    const migrated = cloneSerializable(record);
    migrated.backupReminder = normalized;
    return migrated;
  }

  function settingsWithLegacyTreatmentTemplates(record) {
    if (!isPlainObject(record) || Object.prototype.hasOwnProperty.call(record, "treatmentTemplates")) return record;
    const migrated = cloneSerializable(record);
    migrated.treatmentTemplates = [];
    return migrated;
  }

  function settingsWithReceiptNumberingModel(record) {
    if (!isPlainObject(record)) return record;
    const migrated = cloneSerializable(record);
    if (migrated.formatVersion === constants.settingsFormatVersion && Array.isArray(migrated.companies)) {
      migrated.companies.forEach(profile => {
        if (!isPlainObject(profile) || !isPlainObject(profile.receiptSettings)) return;
        profile.receiptSettings = normalizeReceiptSettings(profile.receiptSettings, profile.receiptSettings);
      });
      return migrated;
    }
    if (migrated.formatVersion === 1 && isPlainObject(migrated.receiptSettings)) {
      migrated.receiptSettings = normalizeReceiptSettings(migrated.receiptSettings, migrated.receiptSettings);
    }
    return migrated;
  }

  function addMissingKnownFields(source, normalizedShape) {
    if (Array.isArray(normalizedShape)) {
      if (!Array.isArray(source) || source.length !== normalizedShape.length) return cloneSafe(source);
      return source.map((entry, index) => addMissingKnownFields(entry, normalizedShape[index]));
    }
    if (!isPlainObject(normalizedShape) || !isPlainObject(source)) return cloneSafe(source);
    const completed = cloneSafe(source);
    Object.keys(normalizedShape).forEach(key => {
      if (!Object.prototype.hasOwnProperty.call(completed, key) || completed[key] === undefined) {
        completed[key] = cloneSafe(normalizedShape[key]);
        return;
      }
      if (Array.isArray(normalizedShape[key]) || isPlainObject(normalizedShape[key])) {
        completed[key] = addMissingKnownFields(completed[key], normalizedShape[key]);
      }
    });
    return completed;
  }

  function prepareHistoricalSettingsRecord(rawRecord, defaultsInput, expectedTenantId = constants.tenantId) {
    const original = rawRecord == null ? null : cloneSerializable(rawRecord);
    if (original === null) {
      const normalizedCurrent = normalizeSettingsRecord(null, defaultsInput, expectedTenantId);
      return Object.freeze({
        record: normalizedCurrent.record,
        repairs: normalizedCurrent.repairs,
        compatibilityCodes: Object.freeze([]),
        compatible: true,
        changed: true
      });
    }
    if (original.formatVersion === constants.settingsFormatVersion) {
      let normalizedCurrent;
      const preparedOriginal = settingsWithReceiptNumberingModel(original);
      try {
        normalizedCurrent = normalizeSettingsRecord(preparedOriginal, defaultsInput, expectedTenantId);
      } catch (error) {
        return Object.freeze({
          record: null,
          repairs: Object.freeze([]),
          compatibilityCodes: Object.freeze([]),
          compatible: false,
          changed: false,
          blockedCode: error?.code || "SETTINGS_NORMALIZATION_FAILED"
        });
      }
      return Object.freeze({
        record: normalizedCurrent.record,
        repairs: normalizedCurrent.repairs,
        compatibilityCodes: Object.freeze([]),
        compatible: normalizedCurrent.repairs.length === 0,
        changed: !sameSerializableValue(original, normalizedCurrent.record),
        ...(normalizedCurrent.repairs.length ? { blockedCode: "SETTINGS_REPAIR_NOT_UNAMBIGUOUS" } : {})
      });
    }
    if (original.formatVersion !== 1) {
      return Object.freeze({
        record: null,
        repairs: Object.freeze([]),
        compatibilityCodes: Object.freeze([]),
        compatible: false,
        changed: false,
        blockedCode: "SETTINGS_FORMAT_UNSUPPORTED"
      });
    }
    if (!sameSerializableValue(original, cloneSafe(original))) {
      return Object.freeze({
        record: null,
        repairs: Object.freeze([]),
        compatibilityCodes: Object.freeze([]),
        compatible: false,
        changed: false,
        blockedCode: "SETTINGS_EXCLUDED_DATA_PRESENT"
      });
    }

    let candidate = settingsWithLegacyUserModel(original, expectedTenantId);
    candidate = settingsWithLegacyLicenseModel(candidate, expectedTenantId);
    candidate = settingsWithLegacyTseSettingsModel(candidate);
    candidate = settingsWithLegacyLogoAssetRegister(candidate);
    candidate = settingsWithLegacyCompanyIdentity(candidate);
    candidate = settingsWithLegacyBackupReminder(candidate);
    candidate = settingsWithLegacyTreatmentTemplates(candidate);
    candidate = settingsWithReceiptNumberingModel(candidate);

    let normalizedCandidate;
    try {
      const legacyDefaults = defaultsInput?.formatVersion === constants.settingsFormatVersion
        ? legacySettingsView(defaultsInput)
        : defaultsInput?.formatVersion === 1
          ? defaultsInput
          : snapshotLegacySettings(defaultsInput, "not-started", expectedTenantId);
      normalizedCandidate = normalizeLegacySettingsRecord(candidate, legacyDefaults, expectedTenantId);
    } catch (error) {
      return Object.freeze({
        record: null,
        repairs: Object.freeze([]),
        compatibilityCodes: Object.freeze([]),
        compatible: false,
        changed: false,
        blockedCode: error?.code || "SETTINGS_NORMALIZATION_FAILED"
      });
    }
    if (normalizedCandidate.repairs.length) {
      return Object.freeze({
        record: null,
        repairs: Object.freeze(normalizedCandidate.repairs),
        compatibilityCodes: Object.freeze([]),
        compatible: false,
        changed: false,
        blockedCode: "SETTINGS_REPAIR_NOT_UNAMBIGUOUS"
      });
    }

    const completed = addMissingKnownFields(candidate, normalizedCandidate.record);
    const verified = normalizeLegacySettingsRecord(completed, completed, expectedTenantId);
    const sanitizedCompleted = stripExcludedData(completed);
    const compatible = verified.repairs.length === 0
      && sameSerializableValue(verified.record, projectKnownFields(completed, verified.record))
      && sameSerializableValue(completed, sanitizedCompleted);
    if (!compatible) {
      return Object.freeze({
        record: null,
        repairs: Object.freeze(verified.repairs),
        compatibilityCodes: Object.freeze([]),
        compatible: false,
        changed: false,
        blockedCode: "SETTINGS_COMPATIBILITY_VERIFICATION_FAILED"
      });
    }

    const compatibilityCodes = [];
    if (original.users === undefined && completed.users !== undefined) compatibilityCodes.push("USER_MODEL_ADDED");
    if (original.license === undefined && completed.license !== undefined) compatibilityCodes.push("LICENSE_MODEL_ADDED");
    if (original.license?.formatVersion === 1 && completed.license?.formatVersion === 2) {
      compatibilityCodes.push("LICENSE_REFERENCE_V2_MIGRATED");
    }
    if (original.tseSettings === undefined && completed.tseSettings !== undefined) compatibilityCodes.push("TSE_SETTINGS_ADDED");
    if (original.logoAssets === undefined && completed.logoAssets !== undefined) compatibilityCodes.push("LOGO_ASSET_REGISTER_ADDED");
    if (original.backupReminder === undefined) compatibilityCodes.push("BACKUP_REMINDER_ADDED");
    else if (original.backupReminder?.interval === undefined && completed.backupReminder?.interval) compatibilityCodes.push("BACKUP_REMINDER_INTERVAL_ADDED");
    if (trimmedString(original.company?.owner) !== trimmedString(completed.company?.owner)
      || trimmedString(original.company?.name) !== trimmedString(completed.company?.name)) {
      compatibilityCodes.push("COMPANY_IDENTITY_CONSOLIDATED");
    }
    if (original.treatmentTemplates === undefined) compatibilityCodes.push("TREATMENT_TEMPLATES_ADDED");
    if (!sameSerializableValue(candidate, completed)) compatibilityCodes.push("KNOWN_SETTINGS_FIELDS_ADDED");
    compatibilityCodes.push("SCHEMA_8_COMPANY_PROFILE_MIGRATED");

    const migrated = canonicalSettingsFromLegacy(
      completed,
      primaryCompanyIdForTenant(expectedTenantId),
      expectedTenantId
    );
    validateCompanySettingsReferences(migrated);

    return Object.freeze({
      record: attachLegacySettingsAliases(stripExcludedData(migrated)),
      repairs: Object.freeze([]),
      compatibilityCodes: Object.freeze(compatibilityCodes),
      compatible: true,
      changed: true
    });
  }

  const centsFrom = (centsValue, decimalValue = 0) => Number.isInteger(centsValue)
    ? centsValue
    : Math.round(finiteNumber(decimalValue) * 100);

  function customerMatchesSearch(customer, query) {
    if (!isPlainObject(customer)) return false;
    const normalizedQuery = trimmedString(query).toLocaleLowerCase("de-DE");
    if (!normalizedQuery) return true;
    const searchableText = [
      customer.firstName,
      customer.lastName,
      customer.companyName,
      customer.phone,
      customer.mobile,
      customer.email,
      customer.street,
      customer.postalCode,
      customer.zip,
      customer.city
    ].map(value => stringValue(value).toLocaleLowerCase("de-DE")).join(" ");
    if (searchableText.includes(normalizedQuery)) return true;
    const phoneQuery = normalizedQuery.replace(/[^0-9+]/g, "").replace(/(?!^)\+/g, "");
    if (!phoneQuery) return false;
    return [customer.phone, customer.mobile].some(value => (
      stringValue(value).replace(/[^0-9+]/g, "").replace(/(?!^)\+/g, "").includes(phoneQuery)
    ));
  }

  function snapshotLegacySettings(runtimeData, setupStatus = "not-started", tenantId = constants.tenantId) {
    if (!runtimeData || !isPlainObject(runtimeData.company)) {
      throw new PersistenceError("INVALID_DATA", "Die zentralen Einstellungen sind nicht verfügbar.");
    }

    const safeTenantId = nullableStringId(tenantId) || constants.tenantId;
    const company = runtimeData.company;
    const identity = companyIdentity(company);
    const runtimeUsers = Array.isArray(runtimeData.users) ? runtimeData.users : [];
    if (runtimeUsers.length > 1) {
      throw new PersistenceError("INVALID_DATA", "FRECKA V1.0 unterstützt genau einen lokalen Benutzer.");
    }
    const submittedUser = runtimeUsers[0] || null;
    if (Number.isInteger(submittedUser?.formatVersion) && submittedUser.formatVersion > constants.userFormatVersion) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Diese Benutzerdaten benötigen eine neuere FRECKA-Version und wurden nicht verändert.");
    }
    if (nullableStringId(submittedUser?.tenantId) && submittedUser.tenantId !== safeTenantId) {
      throw new PersistenceError("INVALID_DATA", "Der lokale Benutzer gehört zu einem anderen Mandanten.");
    }
    if (submittedUser?.active === false) {
      throw new PersistenceError("INVALID_DATA", "FRECKA V1.0 benötigt genau einen aktiven lokalen Benutzer.");
    }
    const user = normalizeV1User(submittedUser, safeTenantId, identity.owner);
    const runtimeActiveUserId = nullableStringId(runtimeData.userSettings?.activeUserId)
      || nullableStringId(runtimeData.activeUserId);
    if (runtimeActiveUserId && runtimeActiveUserId !== user.id) {
      throw new PersistenceError("INVALID_DATA", "Der aktive lokale Benutzer ist nicht eindeutig.");
    }
    const runtimeLicense = hasLicenseModelFields(runtimeData.license) ? runtimeData.license : null;
    const license = normalizeLicenseReference(runtimeLicense, safeTenantId);
    const tseSettings = normalizeTseSettings(runtimeData.tseSettings);
    const taxSettings = runtimeData.taxSettings || {};
    const receiptSettings = runtimeData.receiptSettings || {};
    const backupReminder = normalizeBackupReminder(runtimeData.backupReminder, null, new Date().toISOString());
    const runtimeBusinessAreas = Array.isArray(runtimeData.businessAreas) ? runtimeData.businessAreas : [];
    const logoAssets = normalizeLogoAssetRegister(runtimeData.logoAssets, [
      company.logo,
      ...runtimeBusinessAreas.map(area => area?.logo)
    ]);
    const snapshot = {
      formatVersion: 1,
      tenantId: safeTenantId,
      updatedAt: new Date().toISOString(),
      users: [user],
      activeUserId: user.id,
      license,
      tseSettings,
      logoAssets,
      company: {
        name: identity.name,
        owner: identity.owner,
        contactPerson: stringValue(company.contactPerson),
        street: stringValue(company.street),
        houseNumber: stringValue(company.houseNumber),
        zip: stringValue(company.zip),
        city: stringValue(company.city),
        country: stringValue(company.country, "Deutschland"),
        phone: stringValue(company.phone),
        email: stringValue(company.email),
        website: stringValue(company.website),
        taxNumber: stringValue(company.taxNumber),
        vatId: stringValue(company.vatId),
        logo: normalizeLogoReference(company.logo, logoAssets, "Unternehmenslogo"),
        updatedAt: stableIso(company.updatedAt, epochIso),
        defaultTaxRate: finiteNumber(company.defaultTaxRate, finiteNumber(taxSettings.defaultRate, 19)),
        useAsServiceLocation: company.useAsServiceLocation !== false
      },
      serviceLocations: (Array.isArray(runtimeData.serviceLocations) ? runtimeData.serviceLocations : []).map(location => ({
        id: location.id,
        name: stringValue(location.name),
        addressMode: location.addressMode === "own" ? "own" : "company",
        street: stringValue(location.street),
        houseNumber: stringValue(location.houseNumber),
        zip: stringValue(location.zip),
        city: stringValue(location.city),
        phone: stringValue(location.phone),
        voucherNote: stringValue(location.voucherNote),
        taxNumber: stringValue(location.taxNumber),
        active: location.active !== false,
        businessAreaIds: uniqueStrings(location.businessAreaIds)
      })).filter(location => nullableStringId(location.id)),
      taxSettings: {
        status: ["vat", "small-business", "undecided"].includes(taxSettings.status) ? taxSettings.status : "undecided",
        rates: (Array.isArray(taxSettings.rates) ? taxSettings.rates : []).map(rate => ({
          id: rate.id,
          rate: finiteNumber(rate.rate),
          active: rate.active !== false
        })).filter(rate => nullableStringId(rate.id)),
        defaultRate: finiteNumber(taxSettings.defaultRate, 19)
      },
      receiptSettings: normalizeReceiptSettings(receiptSettings),
      paymentChoices: (Array.isArray(runtimeData.paymentChoices) ? runtimeData.paymentChoices : []).map(choice => ({
        id: choice.id,
        title: stringValue(choice.title),
        icon: stringValue(choice.icon),
        active: choice.active !== false
      })).filter(choice => nullableStringId(choice.id)),
      businessAreas: runtimeBusinessAreas.map(area => ({
        id: area.id,
        features: businessAreaFeatures(area.features),
        label: stringValue(area.label, "Geschäftsbereich"),
        visibleName: stringValue(area.visibleName),
        logoMode: validLogoMode(area.logoMode),
        logo: normalizeLogoReference(area.logo, logoAssets, "Geschäftsbereichslogo"),
        active: area.active !== false,
        isDefault: area.isDefault === true,
        defaultServiceLocationId: nullableStringId(area.defaultServiceLocationId)
      })).filter(area => nullableStringId(area.id)),
      treatmentTemplates: normalizeTreatmentTemplates(
        Array.isArray(runtimeData.treatmentTemplates) ? runtimeData.treatmentTemplates : [],
        runtimeBusinessAreas
      ),
      backupReminder,
      setup: { status: validSetupStatus(typeof setupStatus === "string" ? setupStatus : setupStatus?.status) }
    };

    return cloneSafe(snapshot);
  }

  function snapshotCatalog(runtimeData, tenantId = constants.tenantId) {
    if (!runtimeData || !Array.isArray(runtimeData.categories) || !isPlainObject(runtimeData.catalog)) {
      throw new PersistenceError("INVALID_DATA", "Die zentralen Katalogdaten sind nicht verfügbar.");
    }

    const categories = runtimeData.categories.map(category => ({
      id: category.id,
      businessAreaId: category.businessAreaId,
      name: stringValue(category.name),
      type: ["service", "product"].includes(category.type) ? category.type : "service",
      active: category.active !== false,
      sortOrder: finiteNumber(category.sortOrder),
      source: category.source === "template" ? "template" : "manual",
      createdAt: stringValue(category.createdAt, epochIso),
      updatedAt: stringValue(category.updatedAt, stringValue(category.createdAt, epochIso))
    })).filter(category => nullableStringId(category.id) && nullableStringId(category.businessAreaId));

    const items = Object.entries(runtimeData.catalog).flatMap(([businessAreaId, entries]) => (
      Array.isArray(entries) ? entries : []
    ).filter(item => ["service", "product"].includes(item?.type)).map(item => {
      const type = item.type;
      const priceCents = nonNegativeInteger(item.priceCents, Math.max(0, Math.round(finiteNumber(item.price) * 100)));
      const record = {
        id: item.id,
        type,
        businessAreaId: nullableStringId(item.businessAreaId) || businessAreaId,
        categoryId: nullableStringId(item.categoryId),
        name: stringValue(item.name, stringValue(item.title, "Eintrag")),
        priceCents,
        taxRate: finiteNumber(item.taxRate),
        active: item.active !== false,
        favorite: item.favorite === true,
        sortOrder: finiteNumber(item.sortOrder),
        source: item.source === "template" ? "template" : "manual",
        needsReview: item.needsReview === true,
        priceConfirmed: item.priceConfirmed !== false,
        taxRateConfirmed: item.taxRateConfirmed !== false,
        description: stringValue(item.description),
        quantityAdjustable: type === "product" ? item.quantityAdjustable !== false : false,
        icon: stringValue(item.icon, type === "product" ? "▣" : "✦"),
        createdAt: stringValue(item.createdAt, epochIso),
        updatedAt: stringValue(item.updatedAt, stringValue(item.createdAt, epochIso))
      };
      if (type === "product") {
        record.sku = nullableStringId(item.sku);
        record.unit = stringValue(item.unit, "Stück");
      }
      return record;
    }).filter(item => nullableStringId(item.id) && nullableStringId(item.businessAreaId)));

    const templateImports = Object.entries(isPlainObject(runtimeData.templateImportStatus) ? runtimeData.templateImportStatus : {}).flatMap(([businessAreaId, status]) => {
      if (!isPlainObject(status) || !nullableStringId(status.templateKey) || !nullableStringId(businessAreaId)) return [];
      const categoryIds = uniqueStrings(status.categoryIds).length
        ? uniqueStrings(status.categoryIds)
        : categories.filter(category => category.businessAreaId === businessAreaId && category.source === "template").map(category => category.id);
      const itemIds = uniqueStrings(status.itemIds).length
        ? uniqueStrings(status.itemIds)
        : items.filter(item => item.businessAreaId === businessAreaId && item.source === "template").map(item => item.id);
      return [{
        templateId: status.templateKey,
        businessAreaId,
        importedAt: stringValue(status.importedAt, epochIso),
        lastCheckedAt: stringValue(status.lastCheckedAt, stringValue(status.importedAt, epochIso)),
        version: Number.isInteger(status.version) && status.version > 0 ? status.version : 1,
        status: status.status === "ready" ? "ready" : "needs-review",
        needsReviewCount: nonNegativeInteger(status.needsReviewCount),
        categoryIds,
        itemIds
      }];
    });

    return stripExcludedCatalogData({
      formatVersion: constants.catalogFormatVersion,
      tenantId: nullableStringId(tenantId) || constants.tenantId,
      updatedAt: new Date().toISOString(),
      categories,
      items,
      templateImports
    });
  }

  function snapshotCustomers(runtimeData, tenantId = constants.tenantId) {
    if (!runtimeData || !Array.isArray(runtimeData.customers)) {
      throw new PersistenceError("INVALID_DATA", "Die zentralen Kundendaten sind nicht verfügbar.");
    }

    const customers = runtimeData.customers.map(customer => ({
      id: customer.id,
      firstName: trimmedString(customer.firstName),
      lastName: trimmedString(customer.lastName),
      companyName: trimmedString(customer.companyName),
      street: trimmedString(customer.street),
      postalCode: trimmedString(customer.postalCode, trimmedString(customer.zip)),
      city: trimmedString(customer.city),
      phone: trimmedString(customer.phone),
      mobile: trimmedString(customer.mobile),
      email: trimmedString(customer.email),
      notes: trimmedString(customer.notes, trimmedString(customer.note)),
      active: customer.active !== false,
      createdAt: trimmedString(customer.createdAt, epochIso),
      updatedAt: trimmedString(customer.updatedAt, trimmedString(customer.createdAt, epochIso))
    })).filter(customer => nullableStringId(customer.id));

    return stripExcludedCustomersData({
      formatVersion: constants.customersFormatVersion,
      tenantId: nullableStringId(tenantId) || constants.tenantId,
      updatedAt: new Date().toISOString(),
      customers
    });
  }

  // PODOLOGY-001: strict, private aggregate. No usage, document or export projection.
  function prescriptionError(code, message) {
    return new PersistenceError(code, message, null, { invariant: code });
  }

  function businessAreaFeatures(source) {
    if (source !== undefined && (!isPlainObject(source)
      || (source.prescriptionDocumentation !== undefined && typeof source.prescriptionDocumentation !== "boolean"))) {
      throw prescriptionError("PRESCRIPTION_CAPABILITY_INVALID", "Die Einstellung zur Rezeptverwaltung ist ungültig.");
    }
    return { ...cloneSafe(source || {}), prescriptionDocumentation: source?.prescriptionDocumentation === true };
  }

  const treatmentTemplatePurposes = new Set(["internal-documentation", "customer-care"]);

  function normalizeTreatmentTemplates(input, businessAreas = []) {
    if (!Array.isArray(input)) {
      throw prescriptionError("TREATMENT_TEMPLATES_INVALID", "Die Vorlagen für Behandlungsdokumentation sind ungültig.");
    }
    const areaIds = new Set((businessAreas || []).map(area => area?.id).filter(Boolean));
    const seen = new Set();
    return input.map(entry => {
      const allowed = new Set(["formatVersion", "id", "businessAreaId", "purpose", "title", "text", "active", "createdAt", "updatedAt"]);
      if (!isPlainObject(entry) || entry.formatVersion !== constants.treatmentTemplateFormatVersion
        || Object.keys(entry).some(key => !allowed.has(key))) {
        throw prescriptionError("TREATMENT_TEMPLATE_FORMAT_INVALID", "Dieses Vorlagenformat wird nicht unterstützt.");
      }
      for (const key of ["id", "businessAreaId"]) {
        if (typeof entry[key] !== "string" || !entry[key].trim() || entry[key] !== entry[key].trim() || entry[key].length > 160) {
          throw prescriptionError("TREATMENT_TEMPLATE_REFERENCE_INVALID", "Eine Vorlagenreferenz ist ungültig.");
        }
      }
      if (seen.has(entry.id)) throw prescriptionError("TREATMENT_TEMPLATE_ID_DUPLICATE", "Eine Behandlungsvorlage ist doppelt vorhanden.");
      seen.add(entry.id);
      if (!areaIds.has(entry.businessAreaId)) {
        throw prescriptionError("TREATMENT_TEMPLATE_AREA_MISSING", "Zu einer Behandlungsvorlage fehlt der Geschäftsbereich.");
      }
      if (!treatmentTemplatePurposes.has(entry.purpose)) {
        throw prescriptionError("TREATMENT_TEMPLATE_PURPOSE_INVALID", "Der Zweck einer Behandlungsvorlage ist ungültig.");
      }
      const title = trimmedString(entry.title);
      const text = stringValue(entry.text).trim();
      const textLimit = entry.purpose === "customer-care"
        ? constants.customerCareAdviceMaxLength
        : constants.treatmentDocumentationMaxLength;
      if (!title || title.length > constants.treatmentTemplateTitleMaxLength || !text || text.length > textLimit) {
        throw prescriptionError("TREATMENT_TEMPLATE_CONTENT_INVALID", "Titel oder Text einer Behandlungsvorlage ist ungültig.");
      }
      if (typeof entry.active !== "boolean" || stableIso(entry.createdAt, "") !== entry.createdAt
        || stableIso(entry.updatedAt, "") !== entry.updatedAt || entry.updatedAt < entry.createdAt) {
        throw prescriptionError("TREATMENT_TEMPLATE_METADATA_INVALID", "Die Metadaten einer Behandlungsvorlage sind ungültig.");
      }
      return cloneSerializable({ ...entry, title, text });
    });
  }

  function emptyPrescriptionsRecord(tenantId = constants.tenantId) {
    return { formatVersion: constants.prescriptionsFormatVersion, tenantId, updatedAt: epochIso, prescriptions: [] };
  }

  function emptyTreatmentRecordsRecord(tenantId = constants.tenantId) {
    return {
      formatVersion: constants.treatmentRecordsFormatVersion,
      tenantId,
      updatedAt: epochIso,
      treatmentRecords: []
    };
  }

  function validateTreatmentRecord(entry, tenantId) {
    const allowed = new Set(["formatVersion", "id", "tenantId", "companyId", "customerId", "businessAreaId", "receiptId",
      "receiptNumber", "prescriptionId", "userId", "performedAt", "internalDocumentation", "customerCareAdvice",
      "customerSnapshot", "businessAreaSnapshot", "userSnapshot", "prescriptionSnapshot", "createdAt", "updatedAt"]);
    if (!isPlainObject(entry) || entry.formatVersion !== constants.treatmentRecordsFormatVersion
      || Object.keys(entry).some(key => !allowed.has(key))) {
      throw prescriptionError("TREATMENT_RECORD_FORMAT_INVALID", "Dieses Format der Behandlungsdokumentation wird nicht unterstützt.");
    }
    if (entry.tenantId !== tenantId) throw prescriptionError("TREATMENT_RECORD_TENANT_INVALID", "Die Behandlungsdokumentation gehört zu einem anderen Mandanten.");
    for (const key of ["id", "companyId", "customerId", "businessAreaId", "receiptId", "receiptNumber"]) {
      if (typeof entry[key] !== "string" || !entry[key].trim() || entry[key] !== entry[key].trim() || entry[key].length > 160) {
        throw prescriptionError("TREATMENT_RECORD_REFERENCE_INVALID", "Eine Referenz der Behandlungsdokumentation ist ungültig.");
      }
    }
    for (const key of ["prescriptionId", "userId"]) {
      if (entry[key] != null && (typeof entry[key] !== "string" || !entry[key].trim() || entry[key] !== entry[key].trim() || entry[key].length > 160)) {
        throw prescriptionError("TREATMENT_RECORD_REFERENCE_INVALID", "Eine optionale Referenz der Behandlungsdokumentation ist ungültig.");
      }
    }
    if (typeof entry.internalDocumentation !== "string"
      || entry.internalDocumentation.length > constants.treatmentDocumentationMaxLength
      || typeof entry.customerCareAdvice !== "string"
      || entry.customerCareAdvice.length > constants.customerCareAdviceMaxLength
      || (!entry.internalDocumentation.trim() && !entry.customerCareAdvice.trim())) {
      throw prescriptionError("TREATMENT_RECORD_CONTENT_INVALID", "Die Behandlungsdokumentation ist leer oder überschreitet die zulässige Länge.");
    }
    if (stableIso(entry.performedAt, "") !== entry.performedAt || stableIso(entry.createdAt, "") !== entry.createdAt
      || stableIso(entry.updatedAt, "") !== entry.updatedAt || entry.performedAt !== entry.createdAt
      || entry.updatedAt !== entry.createdAt || !isPlainObject(entry.customerSnapshot)
      || !isPlainObject(entry.businessAreaSnapshot) || (entry.userSnapshot != null && !isPlainObject(entry.userSnapshot))
      || (entry.prescriptionSnapshot != null && !isPlainObject(entry.prescriptionSnapshot))) {
      throw prescriptionError("TREATMENT_RECORD_METADATA_INVALID", "Die Metadaten der Behandlungsdokumentation sind ungültig.");
    }
    return entry;
  }

  function normalizeTreatmentRecordsRecord(input, expectedTenantId = constants.tenantId) {
    if (!isPlainObject(input) || input.formatVersion !== constants.treatmentRecordsFormatVersion
      || input.tenantId !== expectedTenantId || !Array.isArray(input.treatmentRecords)
      || stableIso(input.updatedAt, "") !== input.updatedAt
      || Object.keys(input).some(key => !["formatVersion", "tenantId", "updatedAt", "treatmentRecords"].includes(key))) {
      throw prescriptionError("TREATMENT_RECORDS_RECORD_INVALID", "Der lokale Bestand der Behandlungsdokumentation ist unvollständig oder ungültig.");
    }
    const ids = new Set();
    const receiptIds = new Set();
    input.treatmentRecords.forEach(entry => {
      validateTreatmentRecord(entry, expectedTenantId);
      if (ids.has(entry.id) || receiptIds.has(entry.receiptId)) {
        throw prescriptionError("TREATMENT_RECORD_DUPLICATE", "Die Behandlungsdokumentation enthält eine doppelte Referenz.");
      }
      ids.add(entry.id);
      receiptIds.add(entry.receiptId);
    });
    return { record: cloneSerializable(input), repairs: [] };
  }

  function validateTreatmentRecordReferences(record, settings, customers, receipts, prescriptions) {
    const customerIds = new Set(customers.map(entry => entry.id));
    const areaIds = new Set(settings.businessAreas.map(entry => entry.id));
    const userIds = new Set((settings.users || []).map(entry => entry.id));
    const prescriptionIds = new Set(prescriptions.map(entry => entry.id));
    const receiptById = new Map(receipts.map(entry => [entry.id, entry]));
    record.treatmentRecords.forEach(entry => {
      const receipt = receiptById.get(entry.receiptId);
      const area = settings.businessAreas.find(candidate => candidate.id === entry.businessAreaId);
      if (!customerIds.has(entry.customerId) || !areaIds.has(entry.businessAreaId) || !receipt
        || entry.companyId !== area?.companyId || entry.companyId !== receipt.companyId
        || !prescriptionOriginal(receipt) || !completedPrescriptionReceipt(receipt)
        || prescriptionReceiptNumber(receipt) !== entry.receiptNumber
        || prescriptionReceiptCustomer(receipt) !== entry.customerId
        || prescriptionReceiptArea(receipt) !== entry.businessAreaId
        || (entry.userId && !userIds.has(entry.userId))
        || (entry.prescriptionId && (!prescriptionIds.has(entry.prescriptionId)
          || receipt.prescriptionAssignment?.prescriptionId !== entry.prescriptionId))) {
        throw prescriptionError("TREATMENT_RECORD_REFERENCE_INVALID", "Eine Behandlungsdokumentation verweist auf unvollständige historische Daten.");
      }
    });
  }

  function validatePrescription(entry, tenantId) {
    const allowed = new Set(["id", "tenantId", "companyId", "customerId", "businessAreaId", "prescribedOn", "treatmentText",
      "catalogItemId", "prescribedUnits", "internalNote", "active", "createdAt", "updatedAt", "formatVersion"]);
    // Future used/revision fields must be understood explicitly before an older writer can edit them.
    if (!isPlainObject(entry) || entry.formatVersion !== constants.prescriptionsFormatVersion
      || Object.keys(entry).some(key => !allowed.has(key))) {
      throw prescriptionError("PRESCRIPTION_FORMAT_INVALID", "Dieses Rezeptformat wird nicht unterstützt. Die Daten wurden nicht verändert.");
    }
    if (entry.tenantId !== tenantId) throw prescriptionError("PRESCRIPTION_TENANT_INVALID", "Die Rezeptdaten gehören zu einem anderen Mandanten.");
    for (const key of ["id", "companyId", "customerId", "businessAreaId"]) {
      if (typeof entry[key] !== "string" || !entry[key].trim() || entry[key] !== entry[key].trim() || entry[key].length > 160) {
        throw prescriptionError("PRESCRIPTION_REFERENCE_INVALID", "Eine Rezeptreferenz ist ungültig.");
      }
    }
    const date = typeof entry.prescribedOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.prescribedOn)
      ? new Date(`${entry.prescribedOn}T12:00:00.000Z`) : null;
    if (!date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== entry.prescribedOn || entry.prescribedOn.startsWith("0000")) {
      throw prescriptionError("PRESCRIPTION_DATE_INVALID", "Bitte ein gültiges Rezeptdatum angeben.");
    }
    if (typeof entry.treatmentText !== "string" || !entry.treatmentText.trim()
      || entry.treatmentText.length > constants.prescriptionTextMaxLength) {
      throw prescriptionError("PRESCRIPTION_TEXT_INVALID", "Bitte eine Behandlung mit höchstens 200 Zeichen angeben.");
    }
    if (!Number.isSafeInteger(entry.prescribedUnits) || entry.prescribedUnits < 1) {
      throw prescriptionError("PRESCRIPTION_UNITS_INVALID", "Bitte eine ganze Anzahl von mindestens 1 angeben.");
    }
    if (entry.internalNote !== undefined && (typeof entry.internalNote !== "string" || entry.internalNote.length > constants.prescriptionNoteMaxLength)) {
      throw prescriptionError("PRESCRIPTION_NOTE_INVALID", "Die interne Rezeptnotiz darf höchstens 2000 Zeichen enthalten.");
    }
    if (entry.catalogItemId != null && (typeof entry.catalogItemId !== "string" || !entry.catalogItemId.trim() || entry.catalogItemId.length > 160)) {
      throw prescriptionError("PRESCRIPTION_CATALOG_INVALID", "Die Leistungsreferenz ist ungültig.");
    }
    if (typeof entry.active !== "boolean" || stableIso(entry.createdAt, "") !== entry.createdAt
      || stableIso(entry.updatedAt, "") !== entry.updatedAt || entry.updatedAt < entry.createdAt) {
      throw prescriptionError("PRESCRIPTION_METADATA_INVALID", "Die Rezeptmetadaten sind ungültig.");
    }
    return entry;
  }

  function normalizePrescriptionsRecord(input, expectedTenantId = constants.tenantId) {
    if (!isPlainObject(input) || input.formatVersion !== constants.prescriptionsFormatVersion
      || input.tenantId !== expectedTenantId || !Array.isArray(input.prescriptions)
      || stableIso(input.updatedAt, "") !== input.updatedAt
      || Object.keys(input).some(key => !["formatVersion", "tenantId", "updatedAt", "prescriptions"].includes(key))) {
      throw prescriptionError("PRESCRIPTIONS_RECORD_INVALID", "Der lokale Rezeptbestand ist unvollständig oder ungültig.");
    }
    const seen = new Set();
    input.prescriptions.forEach(entry => {
      validatePrescription(entry, expectedTenantId);
      if (seen.has(entry.id)) throw prescriptionError("PRESCRIPTION_ID_DUPLICATE", "Der Rezeptbestand enthält eine doppelte Referenz.");
      seen.add(entry.id);
    });
    return { record: cloneSerializable(input), repairs: [] };
  }

  function validatePrescriptionReferences(record, customers, businessAreas, catalogItems = []) {
    for (const entry of record.prescriptions) {
      if (!customers.some(customer => customer.id === entry.customerId)) {
        throw prescriptionError("PRESCRIPTION_CUSTOMER_MISSING", "Zu einem Rezept fehlt der zugehörige Kunde.");
      }
      const area = businessAreas.find(area => area.id === entry.businessAreaId);
      if (!area) {
        throw prescriptionError("PRESCRIPTION_AREA_MISSING", "Zu einem Rezept fehlt der zugehörige Geschäftsbereich.");
      }
      if (entry.companyId !== area.companyId) {
        throw prescriptionError("PRESCRIPTION_COMPANY_MISMATCH", "Das Rezept gehört nicht zum Unternehmensprofil des Geschäftsbereichs.");
      }
      const item = catalogItems.find(item => item.id === entry.catalogItemId);
      // A removed/deactivated catalogue item never invalidates the historical text.
      if (item && (item.businessAreaId !== entry.businessAreaId || item.type !== "service")) {
        throw prescriptionError("PRESCRIPTION_CATALOG_INVALID", "Die Leistungsreferenz passt nicht zum Geschäftsbereich.");
      }
    }
  }

  function snapshotPrescriptions(runtimeData, tenantId = constants.tenantId) {
    return normalizePrescriptionsRecord({
      formatVersion: constants.prescriptionsFormatVersion, tenantId,
      updatedAt: new Date().toISOString(), prescriptions: runtimeData?.prescriptions
    }, tenantId).record;
  }

  const prescriptionAssignmentKeys = ["formatVersion", "prescriptionId", "units", "prescribedOn", "treatmentText",
    "prescribedUnits", "businessAreaId", "customerId", "catalogItemId", "overrunConfirmed"];

  function validatePrescriptionAssignment(assignment) {
    if (!isPlainObject(assignment) || assignment.formatVersion !== 1 || assignment.units !== 1
      || typeof assignment.overrunConfirmed !== "boolean"
      || Object.keys(assignment).some(key => !prescriptionAssignmentKeys.includes(key))) {
      throw prescriptionError("PRESCRIPTION_ASSIGNMENT_INVALID", "Die Rezeptzuordnung eines Belegs ist ungültig. Es wurde nichts verändert.");
    }
    validatePrescription({ id: assignment.prescriptionId, tenantId: "assignment", companyId: "assignment-company", customerId: assignment.customerId,
      businessAreaId: assignment.businessAreaId, prescribedOn: assignment.prescribedOn, treatmentText: assignment.treatmentText,
      catalogItemId: assignment.catalogItemId, prescribedUnits: assignment.prescribedUnits, active: true,
      createdAt: epochIso, updatedAt: epochIso, formatVersion: 1 }, "assignment");
    return assignment;
  }

  const prescriptionReceiptType = receipt => receipt?.receiptType || receipt?.type;
  const prescriptionReceiptNumber = receipt => receipt?.receiptNumber || receipt?.number;
  const prescriptionReceiptArea = receipt => receipt?.businessAreaId || receipt?.businessAreaSnapshot?.id || receipt?.contextSnapshot?.businessArea?.id;
  const prescriptionReceiptCustomer = receipt => receipt?.customerId || receipt?.customerSnapshot?.id || receipt?.customer?.id;
  const prescriptionReceiptTotal = receipt => centsFrom(receipt?.totalCents, receipt?.total);
  const prescriptionOriginal = receipt => prescriptionReceiptType(receipt) === "receipt"
    && receipt.receiptKind !== "voucher-sale" && receipt.kind !== "voucher-sale" && receipt.documentKind !== "voucher-sale";
  const completedPrescriptionReceipt = receipt => Boolean(nullableStringId(receipt?.id) && nullableStringId(prescriptionReceiptNumber(receipt))
    && stableIso(receipt.completedAt, "") === receipt.completedAt && receipt.completedAt !== epochIso
    && ["completed", "cancelled", "credited", "partially-credited"].includes(receipt.status));

  function isFullPrescriptionCancellation(correction, original) {
    return prescriptionReceiptType(correction) === "cancellation" && completedPrescriptionReceipt(correction)
      && correction.status === "cancelled" && correction.id !== original.id
      && nullableStringId(correction.companyId) === nullableStringId(original.companyId)
      && (correction.references?.originalReceiptId
        ? correction.references.originalReceiptId === original.id
        : (correction.reference || correction.references?.originalReceiptNumber) === prescriptionReceiptNumber(original))
      && prescriptionReceiptArea(correction) === prescriptionReceiptArea(original)
      && prescriptionReceiptCustomer(correction) === prescriptionReceiptCustomer(original)
      && prescriptionReceiptTotal(correction) === -prescriptionReceiptTotal(original);
  }

  // Derived only from completed documents, never from a stored balance or a usage ledger.
  function prescriptionUsage(prescription, receipts) {
    const originals = new Map();
    for (const receipt of receipts || []) {
      if (!prescriptionOriginal(receipt) || !completedPrescriptionReceipt(receipt)) continue;
      const assignment = receipt.prescriptionAssignment;
      if (!assignment) continue;
      validatePrescriptionAssignment(assignment);
      if (assignment.prescriptionId !== prescription.id) continue;
      if (assignment.customerId !== prescription.customerId || assignment.businessAreaId !== prescription.businessAreaId
        || prescriptionReceiptCustomer(receipt) !== assignment.customerId || prescriptionReceiptArea(receipt) !== assignment.businessAreaId) {
        throw prescriptionError("PRESCRIPTION_ASSIGNMENT_REFERENCE_INVALID", "Eine Rezeptzuordnung passt nicht zum Kunden oder Geschäftsbereich.");
      }
      const previous = originals.get(receipt.id);
      if (previous && (prescriptionReceiptNumber(previous) !== prescriptionReceiptNumber(receipt)
        || !sameSerializableValue(previous.prescriptionAssignment, assignment))) {
        throw prescriptionError("PRESCRIPTION_USAGE_CONFLICT", "Der Belegbestand enthält widersprüchliche Rezeptzuordnungen.");
      }
      originals.set(receipt.id, receipt);
    }
    const usedReceiptIds = [];
    const cancelledReceiptIds = [];
    for (const receipt of originals.values()) {
      const cancelled = (receipts || []).some(correction => isFullPrescriptionCancellation(correction, receipt));
      if (receipt.status === "cancelled" && !cancelled) {
        throw prescriptionError("PRESCRIPTION_CANCELLATION_INVALID", "Zu einer stornierten Rezeptnutzung fehlt ein gültiger Vollstorno.");
      }
      (cancelled ? cancelledReceiptIds : usedReceiptIds).push(receipt.id);
    }
    const usedUnits = usedReceiptIds.length;
    return Object.freeze({ prescribedUnits: prescription.prescribedUnits, usedUnits,
      availableUnits: Math.max(0, prescription.prescribedUnits - usedUnits), historicallyUsed: originals.size > 0,
      status: prescription.active === false ? "archived" : usedUnits > prescription.prescribedUnits ? "overdrawn"
        : usedUnits === prescription.prescribedUnits ? "exhausted" : "open",
      usedReceiptIds: usedReceiptIds.sort(), cancelledReceiptIds: cancelledReceiptIds.sort() });
  }

  function validatePrescriptionAssignments(receipts, prescriptions) {
    const byId = new Map(prescriptions.map(entry => [entry.id, entry]));
    for (const receipt of receipts) {
      if (receipt.prescriptionAssignment == null) continue;
      const assignment = validatePrescriptionAssignment(receipt.prescriptionAssignment);
      const prescription = byId.get(assignment.prescriptionId);
      if (!prescriptionOriginal(receipt) || !completedPrescriptionReceipt(receipt) || !prescription
        || prescriptionReceiptCustomer(receipt) !== assignment.customerId || prescriptionReceiptArea(receipt) !== assignment.businessAreaId
        || prescription.customerId !== assignment.customerId || prescription.businessAreaId !== assignment.businessAreaId
        || prescription.companyId !== receipt.companyId) {
        throw prescriptionError("PRESCRIPTION_ASSIGNMENT_REFERENCE_INVALID", "Eine historische Rezeptzuordnung ist unvollständig oder widersprüchlich.");
      }
    }
    prescriptions.forEach(prescription => { prescriptionUsage(prescription, receipts); });
  }

  function prescriptionTreatmentMatches(prescription, positions) {
    const text = value => String(value || "").normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("de-DE");
    return (positions || []).some(position => position.type === "service" && Number(position.quantity) > 0
      && (prescription.catalogItemId ? (position.catalogItemId || position.id) === prescription.catalogItemId
        : text(position.title || position.name) === text(prescription.treatmentText)));
  }

  function prescriptionCheckoutReview(draft, input, settings, customers, prescriptionsRecord, receiptsRecord, tenantId) {
    if (!isPlainObject(input) || !nullableStringId(input.prescriptionId) || !prescriptionOriginal(draft)) {
      throw prescriptionError("PRESCRIPTION_SELECTION_INVALID", "Bitte eine gültige optionale Rezeptzuordnung wählen.");
    }
    const prescriptions = normalizePrescriptionsRecord(prescriptionsRecord, tenantId).record.prescriptions;
    validatePrescriptionAssignments(receiptsRecord.receipts, prescriptions);
    const prescription = prescriptions.find(entry => entry.id === input.prescriptionId);
    const areaId = prescriptionReceiptArea(draft);
    const customerId = prescriptionReceiptCustomer(draft);
    const area = settings?.businessAreas?.find(entry => entry.id === areaId);
    const customer = customers?.customers?.find(entry => entry.id === customerId);
    if (!prescription || prescription.active === false || prescription.businessAreaId !== areaId || prescription.customerId !== customerId
      || prescription.companyId !== area?.companyId
      || (nullableStringId(draft.companyId) && draft.companyId !== prescription.companyId)
      || !area || area.active === false || area.features?.prescriptionDocumentation !== true || !customer || customer.active === false) {
      throw prescriptionError("PRESCRIPTION_SELECTION_UNAVAILABLE", "Diese Rezeptzuordnung ist nicht mehr verfügbar. Bitte Kunde, Geschäftsbereich und Rezept erneut prüfen oder ohne Rezept fortfahren.");
    }
    const usage = prescriptionUsage(prescription, receiptsRecord.receipts);
    const positions = draft.positions || draft.items || [];
    const overrunRequired = usage.usedUnits >= prescription.prescribedUnits;
    const plausibilityRequired = !prescriptionTreatmentMatches(prescription, positions);
    // Ephemeral approval token, not a persisted counter or exported payload. No note content.
    const reviewToken = JSON.stringify([prescription.id, prescription.updatedAt, customerId, areaId,
      usage.usedReceiptIds, usage.cancelledReceiptIds,
      positions.map(position => [position.catalogItemId || position.id || null, position.type, position.title || position.name, position.quantity])]);
    const assignment = { formatVersion: 1, prescriptionId: prescription.id, units: 1, prescribedOn: prescription.prescribedOn,
      treatmentText: prescription.treatmentText, prescribedUnits: prescription.prescribedUnits, businessAreaId: areaId, customerId,
      catalogItemId: prescription.catalogItemId || null, overrunConfirmed: overrunRequired && input.overrunConfirmed === true };
    return { usage, overrunRequired, plausibilityRequired, reviewToken, assignment };
  }

  function applyPrescriptionAtCommit(draft, input, settings, customers, prescriptionsRecord, receiptsRecord, tenantId) {
    if (draft.prescriptionAssignment != null) throw prescriptionError("PRESCRIPTION_ASSIGNMENT_INPUT_INVALID", "Rezeptzuordnungen werden ausschließlich beim Abschluss aus dem aktuellen Rezept erstellt.");
    if (!input) return draft;
    const review = prescriptionCheckoutReview(draft, input, settings, customers, prescriptionsRecord, receiptsRecord, tenantId);
    if ((input.reviewToken && input.reviewToken !== review.reviewToken)
      || (review.overrunRequired && (input.reviewToken !== review.reviewToken || input.overrunConfirmed !== true))
      || (review.plausibilityRequired && (input.reviewToken !== review.reviewToken || input.plausibilityConfirmed !== true))) {
      throw prescriptionError("PRESCRIPTION_CONFIRMATION_REQUIRED", "Die Rezeptzuordnung muss vor dem Abschluss anhand des aktuellen Bestands bewusst bestätigt werden. Es wurde noch nichts gespeichert.");
    }
    return { ...draft, prescriptionAssignment: review.assignment };
  }

  function prepareTreatmentRecordAtCommit(input, receipt, settings, customersRecord, prescriptionsRecord, currentRecord, tenantId) {
    const aggregate = normalizeTreatmentRecordsRecord(currentRecord, tenantId).record;
    const existing = aggregate.treatmentRecords.find(entry => entry.receiptId === receipt?.id) || null;
    if (input == null) return { record: aggregate, treatmentRecord: existing, created: false };
    if (!isPlainObject(input) || Object.keys(input).some(key => !["internalDocumentation", "customerCareAdvice"].includes(key))) {
      throw prescriptionError("TREATMENT_INPUT_INVALID", "Die Behandlungsdokumentation konnte nicht sicher geprüft werden.");
    }
    const internalDocumentation = stringValue(input.internalDocumentation).trim();
    const customerCareAdvice = stringValue(input.customerCareAdvice).trim();
    if (!internalDocumentation && !customerCareAdvice) return { record: aggregate, treatmentRecord: existing, created: false };
    if (internalDocumentation.length > constants.treatmentDocumentationMaxLength
      || customerCareAdvice.length > constants.customerCareAdviceMaxLength) {
      throw prescriptionError("TREATMENT_RECORD_CONTENT_INVALID", "Die Behandlungsdokumentation überschreitet die zulässige Länge.");
    }
    if (existing) {
      if (existing.internalDocumentation === internalDocumentation && existing.customerCareAdvice === customerCareAdvice) {
        return { record: aggregate, treatmentRecord: existing, created: false };
      }
      throw prescriptionError("TREATMENT_RECORD_IMMUTABLE", "Eine abgeschlossene Behandlungsdokumentation kann nicht überschrieben werden.");
    }
    if (!prescriptionOriginal(receipt) || !completedPrescriptionReceipt(receipt)) {
      throw prescriptionError("TREATMENT_RECEIPT_INVALID", "Behandlungsdokumentation kann nur mit einem erfolgreich abgeschlossenen normalen Beleg gespeichert werden.");
    }
    const customerId = prescriptionReceiptCustomer(receipt);
    const businessAreaId = prescriptionReceiptArea(receipt);
    const customer = customersRecord?.customers?.find(entry => entry.id === customerId);
    const area = settings?.businessAreas?.find(entry => entry.id === businessAreaId);
    if (!customer || customer.active === false || !area || area.active === false
      || !nullableStringId(receipt.companyId) || receipt.companyId !== area.companyId
      || !businessAreaFeatures(area.features).prescriptionDocumentation) {
      throw prescriptionError("TREATMENT_DOCUMENTATION_DISABLED", "Behandlungsdokumentation ist für diesen Kunden oder Geschäftsbereich nicht verfügbar.");
    }
    const user = (settings.users || []).find(entry => entry.id === settings.activeUserId) || null;
    const prescriptionId = nullableStringId(receipt.prescriptionAssignment?.prescriptionId);
    if (prescriptionId && !prescriptionsRecord?.prescriptions?.some(entry => entry.id === prescriptionId)) {
      throw prescriptionError("TREATMENT_PRESCRIPTION_MISSING", "Die optionale Rezeptreferenz der Behandlung ist nicht verfügbar.");
    }
    const performedAt = receipt.completedAt;
    const treatmentRecord = {
      formatVersion: constants.treatmentRecordsFormatVersion,
      id: `treatment_${receipt.id}`,
      tenantId,
      companyId: receipt.companyId,
      customerId,
      businessAreaId,
      receiptId: receipt.id,
      receiptNumber: prescriptionReceiptNumber(receipt),
      prescriptionId,
      userId: nullableStringId(user?.id),
      performedAt,
      internalDocumentation,
      customerCareAdvice,
      customerSnapshot: cloneSafe(receipt.customerSnapshot || customer),
      businessAreaSnapshot: cloneSafe(receipt.businessAreaSnapshot || receipt.contextSnapshot?.businessArea || area),
      userSnapshot: user ? cloneSafe({ id: user.id, displayName: user.displayName }) : null,
      prescriptionSnapshot: prescriptionId ? cloneSafe(receipt.prescriptionAssignment) : null,
      createdAt: performedAt,
      updatedAt: performedAt
    };
    validateTreatmentRecord(treatmentRecord, tenantId);
    aggregate.treatmentRecords.push(treatmentRecord);
    aggregate.updatedAt = performedAt;
    normalizeTreatmentRecordsRecord(aggregate, tenantId);
    return { record: aggregate, treatmentRecord, created: true };
  }

  // Pure calculation for new receipts only; never reinterpret historical snapshots.
  function calculateReceiptTax(totalCents, rate, status) {
    if (!["vat", "small-business"].includes(status)) {
      throw new PersistenceError("TAX_STATUS_REQUIRED", "Bitte zuerst den Steuerstatus unter Einstellungen → Betrieb festlegen.");
    }
    if (!Number.isSafeInteger(totalCents) || totalCents < 0 || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      throw new PersistenceError("INVALID_TAX_INPUT", "Bitte Betrag und Steuersatz der Position prüfen.");
    }
    const taxRate = status === "small-business" ? 0 : rate;
    const netCents = Math.round(totalCents / (1 + taxRate / 100));
    return { taxRate, netCents, taxCents: totalCents - netCents };
  }

  function prepareB2cInvoice({ totalCents, fullInvoice = false, company, customer, serviceFrom, serviceTo, issuedOn }) {
    const validDate = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      && Number.isFinite(Date.parse(`${value}T12:00:00Z`))
      && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
    const required = value => typeof value === "string" && value.trim().length > 0;
    const failInvoice = message => { throw new PersistenceError("INVOICE_DETAILS_REQUIRED", message); };
    if (!Number.isSafeInteger(totalCents) || totalCents < 0) failInvoice("Bitte den Rechnungsbetrag prüfen.");
    if (!validDate(issuedOn) || !validDate(serviceFrom) || !validDate(serviceTo)
      || serviceFrom > serviceTo || serviceTo > issuedOn) {
      failInvoice("Bitte ein gültiges Leistungsdatum oder einen abgeschlossenen Leistungszeitraum angeben. Vorauszahlungen werden hier nicht unterstützt.");
    }
    if (![company?.owner, company?.street, company?.zip, company?.city].every(required)) {
      failInvoice("Bitte zuerst Unternehmer/in und vollständige Unternehmensanschrift in den Einstellungen ergänzen.");
    }
    const kind = totalCents > 25000 || fullInvoice ? "invoice" : "small-amount";
    if (kind === "invoice") {
      if (![customer?.name, customer?.street, customer?.postalCode || customer?.zip, customer?.city].every(required)) {
        failInvoice("Bitte für diese Rechnung einen Kunden mit vollständigem Namen und Anschrift auswählen oder ergänzen.");
      }
      if (!required(company?.taxNumber) && !required(company?.vatId)) {
        failInvoice("Bitte für diese Rechnung eine Steuernummer oder USt-IdNr. in den Einstellungen ergänzen.");
      }
    }
    return { formatVersion: 1, audience: "consumer", kind, serviceFrom, serviceTo, issuedOn };
  }

  function validateNewReceiptTax(receipt, status) {
    const conflict = () => { throw new PersistenceError("RECEIPT_TAX_CONFLICT", "Steuerstatus und gespeicherte Belegbeträge stimmen nicht überein. Es wurde kein Beleg gespeichert."); };
    if (!["vat", "small-business"].includes(status)) {
      throw new PersistenceError("TAX_STATUS_REQUIRED", "Bitte zuerst den Steuerstatus unter Einstellungen → Betrieb festlegen.");
    }
    if (!isPlainObject(receipt.taxSnapshot) || receipt.taxSnapshot.status !== status) conflict();
    const positions = receipt.positions;
    if (!positions.length) conflict();
    const sums = { gross: 0, net: 0, tax: 0 };
    const groups = new Map();
    positions.forEach(position => {
      const expected = calculateReceiptTax(position.totalCents, position.taxRate, status);
      if (position.taxRate !== expected.taxRate || position.netCents !== expected.netCents || position.taxCents !== expected.taxCents) conflict();
      sums.gross += position.totalCents;
      sums.net += position.netCents;
      sums.tax += position.taxCents;
      const group = groups.get(position.taxRate) || { gross: 0, net: 0, tax: 0 };
      group.gross += position.totalCents;
      group.net += position.netCents;
      group.tax += position.taxCents;
      groups.set(position.taxRate, group);
    });
    if (receipt.totalCents !== sums.gross || receipt.netTotalCents !== sums.net || receipt.taxTotalCents !== sums.tax) conflict();
    if (receipt.taxBreakdown.length !== groups.size) conflict();
    const seen = new Set();
    receipt.taxBreakdown.forEach(group => {
      const expected = groups.get(group.rate);
      if (!expected || seen.has(group.rate) || group.netCents !== expected.net || group.taxCents !== expected.tax || group.grossCents !== expected.gross) conflict();
      seen.add(group.rate);
    });
  }

  function normalizeReceiptPosition(position, fallbackTaxRate = 0) {
    const source = isPlainObject(position) ? position : {};
    const quantity = Math.max(0, finiteNumber(source.quantity, 1));
    const unitPriceCents = centsFrom(source.unitPriceCents, source.unitPrice);
    const originalUnitPriceCents = centsFrom(source.originalUnitPriceCents, source.originalUnitPrice ?? source.unitPrice);
    const totalCents = centsFrom(source.totalCents, source.total ?? (unitPriceCents * quantity) / 100);
    const originalTotalCents = centsFrom(source.originalTotalCents, source.originalTotal ?? (originalUnitPriceCents * quantity) / 100);
    const discountCents = Math.max(0, centsFrom(source.discountCents, source.discountTotal));
    const taxRate = finiteNumber(source.taxRate, fallbackTaxRate);
    const netCents = centsFrom(source.netCents, source.netTotal ?? totalCents / 100 / (1 + taxRate / 100));
    const taxCents = centsFrom(source.taxCents, source.taxAmount ?? (totalCents - netCents) / 100);
    const normalized = mergePreservingUnknown(source, {
      catalogItemId: nullableStringId(source.catalogItemId) || nullableStringId(source.id),
      type: ["service", "product", "voucher-sale"].includes(source.type) ? source.type : "service",
      name: stringValue(source.name, stringValue(source.title, "Position")),
      quantity,
      unitPriceCents,
      originalUnitPriceCents,
      totalCents,
      originalTotalCents,
      discountCents,
      discountLabel: stringValue(source.discountLabel),
      taxRate,
      netCents,
      taxCents,
      grossCents: totalCents,
      title: stringValue(source.title, stringValue(source.name, "Position")),
      unitPrice: unitPriceCents / 100,
      originalUnitPrice: originalUnitPriceCents / 100,
      total: totalCents / 100,
      originalTotal: originalTotalCents / 100,
      discountTotal: discountCents / 100,
      netTotal: netCents / 100,
      taxAmount: taxCents / 100
    });
    return cloneSafe(normalized);
  }

  function normalizeCompanySnapshot(source) {
    if (!isPlainObject(source)) return null;
    const identity = companyIdentity(source);
    return cloneSafe(mergePreservingUnknown(source, {
      name: identity.name,
      owner: identity.owner
    }));
  }

  // Corrections use immutable source positions, never the current catalogue or tax settings.
  function receiptCorrectionAvailability(source, receipts = []) {
    const fail = () => { throw new PersistenceError("CORRECTION_HISTORY_UNSUPPORTED", "Die Positionen oder bisherigen Korrekturen sind nicht eindeutig zuordenbar. Eine weitere Korrektur ist nicht möglich."); };
    const related = receipts.filter(entry => entry.companyId === source.companyId
      && ["credit", "cancellation"].includes(entry.receiptType || entry.type)
      && ((entry.references?.originalReceiptId || entry.referenceId)
        ? (entry.references?.originalReceiptId || entry.referenceId) === source.id
        : (entry.references?.originalReceiptNumber || entry.reference) === source.number));
    const positions = (source.positions || source.items || []).map((position, index) => {
      const grossCents = centsFrom(position.totalCents, position.total);
      const netCents = centsFrom(position.netCents, position.netTotal);
      const taxCents = centsFrom(position.taxCents, position.taxAmount);
      if (![grossCents, netCents, taxCents].every(Number.isSafeInteger) || grossCents < 0 || netCents < 0 || taxCents < 0
        || netCents + taxCents !== grossCents) fail();
      return { sourcePosition: index + 1, position, grossCents, netCents, taxCents, correctedGrossCents: 0, correctedTaxCents: 0 };
    });
    if (!positions.length || positions.reduce((sum, entry) => sum + entry.grossCents, 0) !== centsFrom(source.totalCents, source.total)
      || positions.reduce((sum, entry) => sum + entry.netCents, 0) !== centsFrom(source.netTotalCents, source.netTotal)
      || positions.reduce((sum, entry) => sum + entry.taxCents, 0) !== centsFrom(source.taxTotalCents, source.taxTotal)) fail();
    for (const correction of related) {
      const snapshot = correction.correctionSnapshot;
      if (snapshot?.formatVersion !== 1 || snapshot.originalReceiptId !== source.id || !Array.isArray(snapshot.allocations)) fail();
      let gross = 0, net = 0, tax = 0;
      const seen = new Set();
      for (const allocation of snapshot.allocations) {
        const entry = positions[allocation.sourcePosition - 1];
        const correctedPosition = (correction.positions || correction.items || []).find(position => position.sourcePosition === allocation.sourcePosition);
        if (!entry || seen.has(allocation.sourcePosition) || ![allocation.grossCents, allocation.netCents, allocation.taxCents].every(Number.isSafeInteger)
          || allocation.grossCents <= 0 || allocation.netCents < 0 || allocation.taxCents < 0
          || allocation.netCents + allocation.taxCents !== allocation.grossCents
          || !correctedPosition || correctedPosition.taxRate !== entry.position.taxRate) fail();
        seen.add(allocation.sourcePosition);
        entry.correctedGrossCents += allocation.grossCents;
        entry.correctedTaxCents += allocation.taxCents;
        gross += allocation.grossCents; net += allocation.netCents; tax += allocation.taxCents;
      }
      if (gross !== snapshot.amountCents || net !== snapshot.netCents || tax !== snapshot.taxCents
        || -gross !== correction.totalCents || -net !== correction.netTotalCents || -tax !== correction.taxTotalCents) fail();
    }
    positions.forEach(entry => {
      if (entry.correctedGrossCents > entry.grossCents || entry.correctedTaxCents > entry.taxCents
        || entry.correctedTaxCents !== (entry.grossCents ? Math.round(entry.taxCents * (entry.correctedGrossCents / entry.grossCents)) : 0)) fail();
      entry.remainingCents = entry.grossCents - entry.correctedGrossCents;
    });
    return { positions, related, remainingCents: positions.reduce((sum, entry) => sum + entry.remainingCents, 0) };
  }

  function receiptOutstandingCents(source, receipts = []) {
    if ((source.receiptType || source.type) !== "receipt" || source.paymentStatus !== "open" || ["cancelled", "credited"].includes(source.status)) return 0;
    const corrected = receipts.filter(entry => entry.companyId === source.companyId
      && ["credit", "cancellation"].includes(entry.receiptType || entry.type)
      && ((entry.references?.originalReceiptId || entry.referenceId)
        ? (entry.references?.originalReceiptId || entry.referenceId) === source.id
        : (entry.references?.originalReceiptNumber || entry.reference) === source.number))
      .reduce((sum, entry) => sum + Math.abs(centsFrom(entry.totalCents, entry.total)), 0);
    return Math.max(0, centsFrom(source.totalCents, source.total) - corrected);
  }

  function normalizeReceiptEntry(receipt, fallbackTimestamp = epochIso) {
    if (!isPlainObject(receipt)) return null;
    const number = trimmedString(receipt.receiptNumber, trimmedString(receipt.number));
    const receiptType = ["receipt", "cancellation", "credit"].includes(receipt.receiptType)
      ? receipt.receiptType
      : ["receipt", "cancellation", "credit"].includes(receipt.type) ? receipt.type : "receipt";
    const contextSnapshot = isPlainObject(receipt.contextSnapshot) ? cloneSafe(receipt.contextSnapshot) : {};
    const businessAreaSnapshot = isPlainObject(receipt.businessAreaSnapshot)
      ? cloneSafe(receipt.businessAreaSnapshot)
      : isPlainObject(contextSnapshot.businessArea) ? cloneSafe(contextSnapshot.businessArea) : null;
    const serviceLocationSnapshot = isPlainObject(receipt.serviceLocationSnapshot)
      ? cloneSafe(receipt.serviceLocationSnapshot)
      : isPlainObject(contextSnapshot.serviceLocation) ? cloneSafe(contextSnapshot.serviceLocation) : null;
    const companySnapshot = isPlainObject(receipt.companySnapshot)
      ? normalizeCompanySnapshot(receipt.companySnapshot)
      : isPlainObject(contextSnapshot.company) ? normalizeCompanySnapshot(contextSnapshot.company) : null;
    const brandingSnapshot = isPlainObject(receipt.brandingSnapshot)
      ? cloneSafe(receipt.brandingSnapshot)
      : isPlainObject(contextSnapshot.branding) ? cloneSafe(contextSnapshot.branding) : null;
    const customerSnapshot = isPlainObject(receipt.customerSnapshot)
      ? cloneSafe(receipt.customerSnapshot)
      : isPlainObject(receipt.customer) ? cloneSafe(receipt.customer) : null;
    const createdAt = stableIso(receipt.createdAt, stableIso(receipt.sortKey, fallbackTimestamp));
    const completedAt = stableIso(receipt.completedAt, createdAt);
    const updatedAt = stableIso(receipt.updatedAt, completedAt);
    const sourcePositions = Array.isArray(receipt.positions) ? receipt.positions : Array.isArray(receipt.items) ? receipt.items : [];
    const positions = sourcePositions.map(position => normalizeReceiptPosition(position)).filter(Boolean);
    const positionsSubtotalCents = positions.reduce((sum, position) => sum + position.originalTotalCents, 0);
    const positionsTotalCents = positions.reduce((sum, position) => sum + position.totalCents, 0);
    const positionsDiscountCents = positions.reduce((sum, position) => sum + position.discountCents, 0);
    const positionsNetCents = positions.reduce((sum, position) => sum + position.netCents, 0);
    const positionsTaxCents = positions.reduce((sum, position) => sum + position.taxCents, 0);
    const subtotalCents = centsFrom(receipt.subtotalCents, receipt.originalTotal ?? positionsSubtotalCents / 100);
    const totalCents = centsFrom(receipt.totalCents, receipt.total ?? positionsTotalCents / 100);
    const discountCents = Math.max(0, centsFrom(receipt.discountCents, receipt.discountTotal ?? positionsDiscountCents / 100));
    const netTotalCents = centsFrom(receipt.netTotalCents, receipt.netTotal ?? positionsNetCents / 100);
    const taxTotalCents = centsFrom(receipt.taxTotalCents, receipt.taxTotal ?? positionsTaxCents / 100);
    const sourceTaxBreakdown = Array.isArray(receipt.taxBreakdown) ? receipt.taxBreakdown : Array.isArray(receipt.taxGroups) ? receipt.taxGroups : [];
    const taxBreakdown = sourceTaxBreakdown.map(group => ({
      rate: finiteNumber(group?.rate),
      netCents: centsFrom(group?.netCents, group?.net),
      taxCents: centsFrom(group?.taxCents, group?.tax),
      grossCents: centsFrom(group?.grossCents, group?.gross)
    }));
    if (!taxBreakdown.length && positions.length && receipt.voucherSaleTaxSnapshot?.taxableAtSale !== false
      && receipt.voucherRedemptionTaxSnapshot?.treatment !== "single-purpose"
      && receipt.voucherSaleCancellationSnapshot?.sourceTaxSnapshot?.taxableAtSale !== false) {
      const groups = new Map();
      positions.forEach(position => {
        const key = String(position.taxRate);
        const group = groups.get(key) || { rate: position.taxRate, netCents: 0, taxCents: 0, grossCents: 0 };
        group.netCents += position.netCents;
        group.taxCents += position.taxCents;
        group.grossCents += position.totalCents;
        groups.set(key, group);
      });
      taxBreakdown.push(...groups.values());
    }
    const paymentEvents = (Array.isArray(receipt.paymentEvents) ? receipt.paymentEvents : []).filter(isPlainObject).map(event => ({
      ...cloneSafe(event),
      recordedAt: stableIso(event.recordedAt, completedAt),
      amountCents: centsFrom(event.amountCents, event.amount),
      amount: centsFrom(event.amountCents, event.amount) / 100
    }));
    const sourceActivities = Array.isArray(receipt.activities) ? receipt.activities : Array.isArray(receipt.activity) ? receipt.activity : [];
    const noteIds = new Set();
    sourceActivities.forEach(activity => {
      if (activity?.type !== "receipt_note") return;
      validateReceiptNoteActivity(activity);
      if (noteIds.has(activity.id)) throw new PersistenceError("RECEIPT_NOTE_CONFLICT", "Die interne Notizhistorie enthält eine doppelte Notiz-ID.");
      noteIds.add(activity.id);
    });
    const activities = sourceActivities.filter(isPlainObject).map(activity => ({
      ...cloneSafe(activity),
      occurredAt: stableIso(activity.occurredAt, updatedAt)
    }));
    const originalReceiptId = nullableStringId(receipt.references?.originalReceiptId)
      || nullableStringId(receipt.referenceId);
    const originalReceiptNumber = nullableStringId(receipt.references?.originalReceiptNumber)
      || nullableStringId(receipt.reference);
    const references = {
      ...(isPlainObject(receipt.references) ? cloneSafe(receipt.references) : {}),
      originalReceiptId,
      originalReceiptNumber,
      correctionIds: uniqueStrings(receipt.references?.correctionIds),
      correctionNumbers: uniqueStrings(receipt.references?.correctionNumbers)
    };
    const voucherReference = nullableStringId(receipt.voucherReference)
      || nullableStringId(receipt.voucherPayment?.reference);
    const voucherPayment = isPlainObject(receipt.voucherPayment) ? {
      reference: nullableStringId(receipt.voucherPayment.reference),
      code: stringValue(receipt.voucherPayment.code),
      amountCents: centsFrom(receipt.voucherPayment.amountCents, receipt.voucherPayment.amount),
      balanceBeforeCents: centsFrom(receipt.voucherPayment.balanceBeforeCents, receipt.voucherPayment.balanceBefore),
      balanceAfterCents: centsFrom(receipt.voucherPayment.balanceAfterCents, receipt.voucherPayment.balanceAfter),
      amount: centsFrom(receipt.voucherPayment.amountCents, receipt.voucherPayment.amount) / 100,
      balanceBefore: centsFrom(receipt.voucherPayment.balanceBeforeCents, receipt.voucherPayment.balanceBefore) / 100,
      balanceAfter: centsFrom(receipt.voucherPayment.balanceAfterCents, receipt.voucherPayment.balanceAfter) / 100
    } : null;
    const id = nullableStringId(receipt.id) || (number ? `receipt_${number.replace(/[^A-Za-z0-9]+/g, "_")}` : null);
    if (!id || !number) return null;

    const normalized = mergePreservingUnknown(receipt, {
      id,
      companyId: nullableStringId(receipt.companyId),
      receiptNumber: number,
      number,
      receiptType,
      type: receiptType,
      status: trimmedString(receipt.status, receiptType === "receipt" ? "completed" : receiptType === "cancellation" ? "cancelled" : "credited"),
      businessAreaId: nullableStringId(receipt.businessAreaId) || nullableStringId(businessAreaSnapshot?.id),
      businessAreaSnapshot,
      serviceLocationId: nullableStringId(receipt.serviceLocationId) || nullableStringId(serviceLocationSnapshot?.id),
      serviceLocationSnapshot,
      companySnapshot,
      brandingSnapshot,
      contextSnapshot: {
        ...contextSnapshot,
        company: companySnapshot,
        businessArea: businessAreaSnapshot,
        serviceLocation: serviceLocationSnapshot,
        branding: brandingSnapshot
      },
      customerId: nullableStringId(receipt.customerId) || nullableStringId(customerSnapshot?.id),
      customerSnapshot,
      customer: customerSnapshot,
      positions,
      items: positions,
      subtotalCents,
      discountCents,
      netTotalCents,
      taxTotalCents,
      totalCents,
      originalTotal: subtotalCents / 100,
      discountTotal: discountCents / 100,
      netTotal: netTotalCents / 100,
      taxTotal: taxTotalCents / 100,
      total: totalCents / 100,
      taxBreakdown,
      taxGroups: taxBreakdown.map(group => ({ rate: group.rate, net: group.netCents / 100, tax: group.taxCents / 100, gross: group.grossCents / 100 })),
      paymentStatus: receipt.paymentStatus === "open" ? "open" : "paid",
      paymentMethod: nullableStringId(receipt.paymentMethod) || nullableStringId(receipt.payment),
      payment: nullableStringId(receipt.paymentMethod) || nullableStringId(receipt.payment),
      paymentRecordedAt: receipt.correctionSnapshot !== undefined || receipt.voucherSaleCancellationSnapshot !== undefined || receipt.paymentStatus === "open"
        ? null : stableIso(receipt.paymentRecordedAt, completedAt),
      paymentEvents,
      activities,
      activity: activities,
      note: stringValue(receipt.note, stringValue(receipt.internalNote)),
      internalNote: stringValue(receipt.internalNote, stringValue(receipt.note)),
      createdAt,
      completedAt,
      updatedAt,
      references,
      referenceId: originalReceiptId,
      reference: originalReceiptNumber,
      voucherReference,
      voucherPayment
    });
    if (receipt.prescriptionAssignment != null) {
      normalized.prescriptionAssignment = cloneSafe(validatePrescriptionAssignment(receipt.prescriptionAssignment));
    } else {
      delete normalized.prescriptionAssignment;
    }
    receiptForbiddenKeys.forEach(key => { delete normalized[key]; });
    if (normalized.voucherSaleTaxSnapshot !== undefined) validateVoucherSaleTaxReceipt(normalized);
    if (normalized.voucherRedemptionTaxSnapshot !== undefined) validateVoucherRedemptionTaxReceipt(normalized);
    if (normalized.voucherSaleCancellationSnapshot !== undefined) validateVoucherSaleCancellationReceipt(normalized);
    if (normalized.correctionSnapshot !== undefined) {
      const marker = normalized.correctionSnapshot;
      const invalid = () => { throw new PersistenceError("CORRECTION_AMOUNT_INVALID", "Der gespeicherte Korrekturkontext ist widersprüchlich."); };
      if (!isPlainObject(marker) || marker.formatVersion !== 1 || !["credit", "cancellation"].includes(receiptType)
        || marker.originalReceiptId !== originalReceiptId || !["full", "partial"].includes(marker.kind)
        || !trimmedString(marker.reason) || marker.reason.length > 300
        || !["not-recorded", "not-applicable"].includes(marker.refundStatus)
        || !Array.isArray(marker.allocations) || marker.allocations.length !== positions.length || !positions.length) invalid();
      const seen = new Set();
      marker.allocations.forEach((entry, index) => {
        const position = positions[index];
        if (!Number.isInteger(entry.sourcePosition) || entry.sourcePosition < 1 || seen.has(entry.sourcePosition)
          || ![entry.grossCents, entry.netCents, entry.taxCents].every(Number.isSafeInteger)
          || entry.grossCents <= 0 || entry.netCents < 0 || entry.taxCents < 0 || entry.netCents + entry.taxCents !== entry.grossCents
          || position.sourcePosition !== entry.sourcePosition || position.totalCents !== -entry.grossCents
          || position.netCents !== -entry.netCents || position.taxCents !== -entry.taxCents) invalid();
        seen.add(entry.sourcePosition);
      });
      if (marker.amountCents !== -totalCents || marker.netCents !== -netTotalCents || marker.taxCents !== -taxTotalCents
        || positionsTotalCents !== totalCents || positionsNetCents !== netTotalCents || positionsTaxCents !== taxTotalCents
        || paymentEvents.length) invalid();
      // Check stored groups against allocated source shares, not a fresh tax
      // calculation: cumulative partial corrections may legitimately round by a cent.
      const expectedGroups = new Map();
      positions.forEach(position => {
        const group = expectedGroups.get(position.taxRate) || { netCents: 0, taxCents: 0, grossCents: 0 };
        group.netCents += position.netCents;
        group.taxCents += position.taxCents;
        group.grossCents += position.totalCents;
        expectedGroups.set(position.taxRate, group);
      });
      if (taxBreakdown.length !== expectedGroups.size) invalid();
      const groupRates = new Set();
      taxBreakdown.forEach(group => {
        const expected = expectedGroups.get(group.rate);
        if (!expected || groupRates.has(group.rate) || group.netCents !== expected.netCents
          || group.taxCents !== expected.taxCents || group.grossCents !== expected.grossCents) invalid();
        groupRates.add(group.rate);
      });
    }
    return cloneSafe(normalized);
  }

  function validateReceiptNoteActivity(entry) {
    if (!isPlainObject(entry) || entry.formatVersion !== 1 || entry.type !== "receipt_note"
      || typeof entry.id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(entry.id)
      || typeof entry.note !== "string" || !entry.note.trim() || entry.note !== entry.note.trim()
      || entry.note.length > constants.receiptNoteMaxLength
      || typeof entry.occurredAt !== "string" || !Number.isFinite(Date.parse(entry.occurredAt))
      || !isPlainObject(entry.userSnapshot)
      || !nullableStringId(entry.userSnapshot?.id) || !trimmedString(entry.userSnapshot?.displayName)) {
      throw new PersistenceError("RECEIPT_NOTE_INVALID", "Die interne Notizhistorie ist unvollständig oder ungültig. Es wurde nichts verändert.");
    }
  }

  // Read-only view of the existing legacy fields and appended activity entries.
  // The legacy text has no reliable content-bound author/time evidence.
  function receiptNoteEntries(receipt) {
    const legacy = uniqueStrings([stringValue(receipt?.internalNote), stringValue(receipt?.note)])
      .filter(note => note.trim()).map(note => ({ type: "legacy", note, occurredAt: null, userSnapshot: null }));
    const activities = Array.isArray(receipt?.activities) ? receipt.activities : Array.isArray(receipt?.activity) ? receipt.activity : [];
    return [...legacy, ...activities.filter(entry => entry?.type === "receipt_note").map(entry => {
      validateReceiptNoteActivity(entry);
      return cloneSafe(entry);
    })];
  }

  function snapshotReceipts(runtimeData, tenantId = constants.tenantId) {
    if (!runtimeData || !Array.isArray(runtimeData.receipts)) {
      throw new PersistenceError("INVALID_DATA", "Die zentralen Belegdaten sind nicht verfügbar.");
    }
    const now = new Date().toISOString();
    return stripExcludedReceiptsData({
      formatVersion: constants.receiptsFormatVersion,
      tenantId: nullableStringId(tenantId) || constants.tenantId,
      updatedAt: now,
      receipts: runtimeData.receipts.map(receipt => normalizeReceiptEntry(receipt, now)).filter(Boolean)
    });
  }

  function normalizeReceiptsRecord(rawRecord, defaultsInput, expectedTenantId = constants.tenantId) {
    if (!isPlainObject(defaultsInput)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Belegdaten sind nicht verfügbar.");
    }
    const defaults = Array.isArray(defaultsInput.receipts)
      ? cloneSafe(defaultsInput)
      : snapshotReceipts(defaultsInput, expectedTenantId);
    if (!Array.isArray(defaults?.receipts)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Belegdaten sind unvollständig.");
    }
    const raw = rawRecord == null ? defaults : rawRecord;
    if (!isPlainObject(raw)) {
      throw new PersistenceError("INVALID_DATA", "Der gespeicherte Belegdatensatz ist ungültig.");
    }
    const repairs = new Set();
    const diagnostics = [];
    if (rawRecord == null) repairs.add("RECEIPTS_DEFAULTED");
    const rawFormatVersion = raw.formatVersion == null ? constants.receiptsFormatVersion : raw.formatVersion;
    if (!Number.isInteger(rawFormatVersion) || rawFormatVersion < 1) {
      throw new PersistenceError("INVALID_DATA", "Die gespeicherten Belege besitzen keine gültige Formatversion.");
    }
    if (rawFormatVersion !== constants.receiptsFormatVersion) {
      throw new PersistenceError(
        "UNSUPPORTED_FORMAT",
        rawFormatVersion > constants.receiptsFormatVersion
          ? "Die gespeicherten Belege stammen aus einer neueren FRECKA-Version und wurden nicht verändert."
          : "Für diese ältere Belegformatversion ist noch keine Migration verfügbar."
      );
    }
    if (raw.formatVersion == null) repairs.add("FORMAT_VERSION_ADDED");
    const source = Array.isArray(raw.receipts) ? raw.receipts : defaults.receipts;
    if (!Array.isArray(raw.receipts)) repairs.add("RECEIPTS_DEFAULTED");
    const seenIds = new Map();
    const seenNumbers = new Map();
    const receipts = source.flatMap(entry => {
      const normalized = normalizeReceiptEntry(entry, raw.updatedAt || epochIso);
      if (!normalized) {
        repairs.add("RECEIPT_REMOVED");
        diagnostics.push({
          invariant: "RECEIPT_IDENTITY_INVALID",
          receipts: [diagnosticReceiptView(entry)]
        });
        return [];
      }
      const numberKey = JSON.stringify([normalized.companyId, normalized.number]);
      if (seenIds.has(normalized.id) || seenNumbers.has(numberKey)) {
        repairs.add("RECEIPT_DUPLICATE_REMOVED");
        diagnostics.push({
          invariant: "RECEIPT_ID_OR_NUMBER_DUPLICATE",
          duplicateFields: [
            ...(seenIds.has(normalized.id) ? ["id"] : []),
            ...(seenNumbers.has(numberKey) ? ["number"] : [])
          ],
          receipts: uniqueDiagnosticRecords([
            seenIds.get(normalized.id),
            seenNumbers.get(numberKey),
            normalized
          ], diagnosticReceiptView)
        });
        return [];
      }
      seenIds.set(normalized.id, normalized);
      seenNumbers.set(numberKey, normalized);
      return [normalized];
    });
    return {
      record: stripExcludedReceiptsData(mergePreservingUnknown(raw, {
        formatVersion: constants.receiptsFormatVersion,
        tenantId: nullableStringId(expectedTenantId) || constants.tenantId,
        updatedAt: stableIso(raw.updatedAt, epochIso),
        receipts
      })),
      repairs: [...repairs],
      diagnostics
    };
  }

  const voucherHistoryTypes = new Set(["sold", "partial_redemption", "full_redemption", "cancelled", "credit"]);
  const normalizedVoucherCode = value => trimmedString(value).toLocaleUpperCase("de-DE").replace(/[^A-Z0-9]/g, "");

  function germanDateTimeIso(date, time, fallback = epochIso) {
    const match = trimmedString(date).match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    const timeMatch = trimmedString(time).match(/^(\d{2}):(\d{2})$/);
    if (!match) return stableIso(fallback);
    const [, day, month, year] = match;
    const hour = timeMatch?.[1] || "00";
    const minute = timeMatch?.[2] || "00";
    return stableIso(`${year}-${month}-${day}T${hour}:${minute}:00.000Z`, fallback);
  }

  function assertVoucherValueRange(voucher, message = "Der Gutschein besitzt einen ungültigen Restwert.") {
    const issuedValueCents = centsFrom(voucher?.issuedValueCents, voucher?.issuedValue);
    const currentValueCents = centsFrom(voucher?.currentValueCents, voucher?.currentValue);
    if (!Number.isInteger(issuedValueCents) || issuedValueCents <= 0
      || !Number.isInteger(currentValueCents) || currentValueCents < 0
      || currentValueCents > issuedValueCents) {
      throw new PersistenceError("INVALID_VOUCHER_VALUE", message);
    }
    return { issuedValueCents, currentValueCents };
  }

  function assertUniqueVoucherSources(vouchers) {
    const seenIds = new Set();
    const seenReferences = new Set();
    const seenCodes = new Set();
    (Array.isArray(vouchers) ? vouchers : []).forEach(voucher => {
      const id = nullableStringId(voucher?.id);
      const reference = nullableStringId(voucher?.reference);
      const code = normalizedVoucherCode(voucher?.code);
      if (!reference || !code) throw new PersistenceError("INVALID_DATA", "Ein Gutschein besitzt keine stabile Referenz oder keinen sichtbaren Code.");
      if ((id && seenIds.has(id)) || seenReferences.has(reference) || seenCodes.has(code)) {
        throw new PersistenceError("VOUCHER_DUPLICATE", "Ein Gutschein mit derselben ID, Referenz oder demselben Code ist bereits vorhanden.");
      }
      if (id) seenIds.add(id);
      seenReferences.add(reference);
      seenCodes.add(code);
      assertVoucherValueRange(voucher);
    });
  }

  function normalizeVoucherHistoryEntry(entry, reference, index, issuedValueCents, previousOccurredAt, fallbackTimestamp) {
    if (!isPlainObject(entry)) return null;
    const type = voucherHistoryTypes.has(entry.type) ? entry.type : null;
    if (!type) return null;
    const parsedOccurredAt = stableIso(
      entry.occurredAt,
      germanDateTimeIso(entry.date, entry.time, fallbackTimestamp)
    );
    const occurredAt = Date.parse(parsedOccurredAt) < Date.parse(previousOccurredAt)
      ? previousOccurredAt
      : parsedOccurredAt;
    const amountCents = Math.max(0, centsFrom(entry.amountCents, entry.amount));
    const balanceAfterCents = Math.min(
      issuedValueCents,
      Math.max(0, centsFrom(entry.balanceAfterCents, entry.balanceAfter))
    );
    const safeReference = reference.replace(/[^A-Za-z0-9]+/g, "_");
    return cloneSafe(mergePreservingUnknown(entry, {
      id: nullableStringId(entry.id) || `voucher_history_${safeReference}_${index + 1}`,
      type,
      occurredAt,
      date: stringValue(entry.date),
      time: stringValue(entry.time),
      amountCents,
      amount: amountCents / 100,
      balanceAfterCents,
      balanceAfter: balanceAfterCents / 100,
      receiptReference: nullableStringId(entry.receiptReference) || nullableStringId(entry.receiptNumber),
      receiptNumber: trimmedString(entry.receiptNumber, trimmedString(entry.receiptReference))
    }));
  }

  // Tax event projections never infer the legal voucher classification.
  function calculateVoucherRedemptionTax(positions, saleTax, amountCents, saleReceiptId) {
    const fail = () => { throw new PersistenceError("VOUCHER_REDEMPTION_TAX_CONFLICT", "Gutschein und Leistungspositionen passen steuerlich nicht zusammen. Bitte Steuersatz und Einlösebedingungen prüfen."); };
    if (!Array.isArray(positions) || !positions.length || !["single-purpose", "multi-purpose"].includes(saleTax?.treatment)
      || !nullableStringId(saleReceiptId) || !Number.isSafeInteger(amountCents) || amountCents <= 0) fail();
    const total = positions.reduce((sum, p) => sum + p.totalCents, 0);
    if (!Number.isSafeInteger(total) || total < amountCents
      || positions.some(p => !Number.isSafeInteger(p.totalCents) || p.totalCents < 0)) fail();
    const single = saleTax.treatment === "single-purpose";
    if (single && (!Number.isFinite(saleTax.taxRate) || saleTax.taxRate <= 0
      || positions.some(p => p.taxRate !== saleTax.taxRate))) fail();
    let cumulativeGross = 0;
    let previousCovered = 0;
    const groups = new Map();
    const projected = positions.map(position => {
      cumulativeGross += position.totalCents;
      // Cumulative proportional allocation keeps every cent, including tiny positions.
      const coveredThrough = single ? Math.round(amountCents * (cumulativeGross / total)) : 0;
      const covered = coveredThrough - previousCovered;
      previousCovered = coveredThrough;
      const taxableGross = position.totalCents - covered;
      const tax = calculateReceiptTax(taxableGross, position.taxRate, "vat");
      if (taxableGross > 0) {
        const group = groups.get(tax.taxRate) || { rate: tax.taxRate, netCents: 0, taxCents: 0, grossCents: 0 };
        group.netCents += tax.netCents; group.taxCents += tax.taxCents; group.grossCents += taxableGross;
        groups.set(tax.taxRate, group);
      }
      return { ...position, netCents: tax.netCents, taxCents: tax.taxCents,
        netTotal: tax.netCents / 100, taxAmount: tax.taxCents / 100 };
    });
    const netCents = projected.reduce((sum, p) => sum + p.netCents, 0);
    const taxCents = projected.reduce((sum, p) => sum + p.taxCents, 0);
    return { positions: projected, taxBreakdown: [...groups.values()], netTotalCents: netCents, taxTotalCents: taxCents,
      voucherRedemptionTaxSnapshot: { formatVersion: 1, treatment: saleTax.treatment, saleReceiptId,
        taxRate: single ? saleTax.taxRate : null, redeemedCents: amountCents,
        alreadyTaxedGrossCents: single ? amountCents : 0, taxableGrossCents: single ? total - amountCents : total,
        remainderCents: total - amountCents, netCents, taxCents } };
  }

  function validateVoucherRedemptionTaxReceipt(receipt) {
    const fail = () => { throw new PersistenceError("VOUCHER_REDEMPTION_TAX_CONFLICT", "Die gespeicherten Steuerangaben der Gutscheineinlösung stimmen nicht überein."); };
    const snapshot = receipt.voucherRedemptionTaxSnapshot;
    if (!isPlainObject(snapshot) || snapshot.formatVersion !== 1 || receipt.receiptType !== "receipt"
      || receipt.receiptKind === "voucher-sale" || receipt.voucherSaleTaxSnapshot != null
      || receipt.taxSnapshot?.status !== "vat" || !receipt.voucherPayment || receipt.paymentStatus !== "paid") fail();
    const expected = calculateVoucherRedemptionTax(receipt.positions, snapshot, receipt.voucherPayment.amountCents, snapshot.saleReceiptId);
    if (!sameSerializableValue(snapshot, expected.voucherRedemptionTaxSnapshot)
      || receipt.netTotalCents !== expected.netTotalCents || receipt.taxTotalCents !== expected.taxTotalCents
      || !sameSerializableValue(receipt.taxBreakdown, expected.taxBreakdown)
      || receipt.positions.some((p, i) => p.netCents !== expected.positions[i].netCents || p.taxCents !== expected.positions[i].taxCents)
      || receipt.totalCents !== snapshot.taxableGrossCents + snapshot.alreadyTaxedGrossCents
      || receipt.voucherPayment.balanceBeforeCents - receipt.voucherPayment.balanceAfterCents !== snapshot.redeemedCents
      || (snapshot.remainderCents > 0
        ? !trimmedString(receipt.remainderPayment?.method) || centsFrom(receipt.remainderPayment?.amountCents, receipt.remainderPayment?.amount) !== snapshot.remainderCents
        : receipt.remainderPayment != null)) fail();
  }

  function calculateVoucherSaleTax(valueCents, configuration) {
    const config = normalizeVoucherSettings(configuration);
    if (config.treatment === "unresolved") throw new PersistenceError("VOUCHER_SETUP_REQUIRED", "Bitte zuerst die Gutschein-Einrichtung unter Einstellungen → Gutscheine fachlich klären und speichern.");
    if (!Number.isSafeInteger(valueCents) || valueCents <= 0) throw new PersistenceError("INVALID_VOUCHER_VALUE", "Bitte einen gültigen Gutscheinbetrag angeben.");
    const taxableAtSale = config.treatment === "single-purpose";
    const calculated = taxableAtSale ? calculateReceiptTax(valueCents, config.taxRate, "vat") : null;
    return { formatVersion: 1, treatment: config.treatment, taxableAtSale, valueCents,
      taxRate: taxableAtSale ? config.taxRate : null, netCents: calculated?.netCents ?? null, taxCents: calculated?.taxCents ?? 0 };
  }

  function validateVoucherSaleTaxReceipt(receipt) {
    const snapshot = receipt.voucherSaleTaxSnapshot;
    const invalid = () => { throw new PersistenceError("VOUCHER_TAX_CONFLICT", "Die gespeicherten Steuerangaben des Gutscheinverkaufs stimmen nicht überein."); };
    if (!isPlainObject(snapshot) || snapshot.formatVersion !== 1 || receipt.receiptKind !== "voucher-sale"
      || receipt.taxTreatment !== snapshot.treatment || receipt.taxSnapshot != null
      || !["single-purpose", "multi-purpose"].includes(snapshot.treatment)
      || snapshot.taxableAtSale !== (snapshot.treatment === "single-purpose")
      || !Number.isSafeInteger(snapshot.valueCents) || snapshot.valueCents <= 0
      || receipt.totalCents !== snapshot.valueCents || receipt.positions.length !== 1) invalid();
    if (snapshot.taxableAtSale) {
      const invoice = receipt.invoiceSnapshot;
      if (!isPlainObject(invoice) || invoice.formatVersion !== 1) invalid();
      try {
        const company = receipt.companySnapshot || receipt.contextSnapshot?.company;
        const expectedInvoice = prepareB2cInvoice({ totalCents: snapshot.valueCents, fullInvoice: invoice.kind === "invoice",
          company: { ...company, taxNumber: receipt.serviceLocationSnapshot?.effectiveTaxNumber || company?.taxNumber },
          customer: receipt.customerSnapshot || receipt.customer, serviceFrom: invoice.serviceFrom, serviceTo: invoice.serviceTo, issuedOn: invoice.issuedOn });
        if (!sameSerializableValue(invoice, expectedInvoice) || invoice.serviceFrom !== invoice.issuedOn || invoice.serviceTo !== invoice.issuedOn) invalid();
      } catch { invalid(); }
    } else if (receipt.invoiceSnapshot != null) invalid();
    const expected = snapshot.taxableAtSale ? calculateReceiptTax(snapshot.valueCents, snapshot.taxRate, "vat") : null;
    if (snapshot.taxableAtSale && (snapshot.taxRate <= 0 || !Number.isFinite(snapshot.taxRate))) invalid();
    if (!snapshot.taxableAtSale && (snapshot.taxRate !== null || snapshot.netCents !== null || receipt.taxBreakdown.length)) invalid();
    if (snapshot.netCents !== (expected?.netCents ?? null) || snapshot.taxCents !== (expected?.taxCents ?? 0)
      || receipt.netTotalCents !== (expected?.netCents ?? 0) || receipt.taxTotalCents !== (expected?.taxCents ?? 0)) invalid();
    const position = receipt.positions[0];
    if (position.type !== "voucher-sale" || position.quantity !== 1 || position.totalCents !== snapshot.valueCents
      || position.unitPriceCents !== snapshot.valueCents || receipt.discountCents !== 0
      || position.netCents !== receipt.netTotalCents || position.taxCents !== receipt.taxTotalCents
      || position.taxRate !== (expected?.taxRate ?? 0)) invalid();
    if (snapshot.taxableAtSale && (receipt.taxBreakdown.length !== 1
      || receipt.taxBreakdown[0].rate !== snapshot.taxRate || receipt.taxBreakdown[0].netCents !== snapshot.netCents
      || receipt.taxBreakdown[0].taxCents !== snapshot.taxCents || receipt.taxBreakdown[0].grossCents !== snapshot.valueCents)) invalid();
  }

  function localDateKey(timestamp) {
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function validateVoucherSaleCancellationReceipt(receipt) {
    const fail = () => { throw new PersistenceError("VOUCHER_CANCELLATION_INVALID", "Der Gutschein-Verkaufsstorno oder seine Rückzahlungsbestätigung ist widersprüchlich."); };
    const marker = receipt.voucherSaleCancellationSnapshot;
    const tax = marker?.sourceTaxSnapshot;
    const refund = marker?.refund;
    if (!isPlainObject(marker) || marker.formatVersion !== 1 || receipt.receiptType !== "cancellation"
      || receipt.receiptKind !== "voucher-sale-cancellation" || receipt.status !== "cancelled"
      || receipt.correctionSnapshot !== undefined || receipt.voucherSaleTaxSnapshot !== undefined || receipt.voucherRedemptionTaxSnapshot !== undefined
      || receipt.voucherPayment || receipt.taxSnapshot != null || receipt.paymentEvents.length || receipt.paymentRecordedAt !== null
      || !nullableStringId(marker.voucherReference) || receipt.voucherReference !== marker.voucherReference
      || !nullableStringId(marker.saleReceiptId) || receipt.references.originalReceiptId !== marker.saleReceiptId
      || tax?.formatVersion !== 1 || !["single-purpose", "multi-purpose"].includes(tax.treatment)
      || tax.taxableAtSale !== (tax.treatment === "single-purpose") || !Number.isSafeInteger(tax.valueCents) || tax.valueCents <= 0
      || refund?.confirmed !== true || refund.amountCents !== tax.valueCents || !trimmedString(refund.method) || !trimmedString(refund.paymentChoiceId)
      || typeof refund.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(refund.date)
      || !Number.isFinite(Date.parse(`${refund.date}T12:00:00Z`)) || new Date(`${refund.date}T12:00:00Z`).toISOString().slice(0, 10) !== refund.date
      || refund.date > localDateKey(receipt.completedAt) || receipt.totalCents !== -tax.valueCents || receipt.positions.length !== 1) fail();
    const expected = tax.taxableAtSale ? calculateReceiptTax(tax.valueCents, tax.taxRate, "vat") : null;
    if (tax.netCents !== (expected?.netCents ?? null) || tax.taxCents !== (expected?.taxCents ?? 0)
      || (expected ? tax.taxRate <= 0 : tax.taxRate !== null)
      || receipt.netTotalCents !== -(tax.netCents ?? 0) || receipt.taxTotalCents !== -tax.taxCents) fail();
    const position = receipt.positions[0];
    if (position.type !== "voucher-sale" || position.quantity !== 1 || position.totalCents !== receipt.totalCents
      || position.unitPriceCents !== receipt.totalCents || position.taxRate !== (expected?.taxRate ?? 0)
      || position.netCents !== receipt.netTotalCents || position.taxCents !== receipt.taxTotalCents || receipt.discountCents !== 0) fail();
    if (expected ? receipt.taxBreakdown.length !== 1 || receipt.taxBreakdown[0].rate !== tax.taxRate
      || receipt.taxBreakdown[0].netCents !== receipt.netTotalCents || receipt.taxBreakdown[0].taxCents !== receipt.taxTotalCents
      || receipt.taxBreakdown[0].grossCents !== receipt.totalCents : receipt.taxBreakdown.length !== 0) fail();
  }

  function normalizeVoucherSettings(input) {
    const invalid = () => { throw new PersistenceError("VOUCHER_SETTINGS_INVALID", "Bitte die Gutschein-Einrichtung und ihre fachliche Bestätigung prüfen."); };
    if (!isPlainObject(input) || input.formatVersion !== 1
      || !["unresolved", "single-purpose", "multi-purpose"].includes(input.treatment)
      || !Array.isArray(input.businessAreaIds)
      || input.businessAreaIds.some(id => typeof id !== "string" || !id.trim() || id !== id.trim())
      || new Set(input.businessAreaIds).size !== input.businessAreaIds.length
      || typeof input.redemptionTerms !== "string" || input.redemptionTerms.length > 2000) invalid();
    const resolved = input.treatment !== "unresolved";
    if (resolved && (!input.businessAreaIds.length || !input.redemptionTerms.trim()
      || stableIso(input.confirmedAt, "") !== input.confirmedAt)) invalid();
    if (!resolved && input.confirmedAt !== null) invalid();
    if (input.treatment === "single-purpose") {
      if (typeof input.taxRate !== "number" || !Number.isFinite(input.taxRate) || input.taxRate <= 0 || input.taxRate > 100) invalid();
    } else if (input.taxRate !== null) invalid();
    return {
      formatVersion: 1, treatment: input.treatment, taxRate: input.taxRate,
      businessAreaIds: [...input.businessAreaIds], redemptionTerms: input.redemptionTerms.trim(),
      confirmedAt: resolved ? input.confirmedAt : null
    };
  }

  function companyVoucherSettings(settings, companyId) {
    const profile = settings.companies?.find(entry => entry.id === companyId);
    if (!profile) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Das Unternehmen der Gutschein-Einrichtung ist nicht verfügbar.");
    return profile.voucherSettings === undefined
      ? { formatVersion: 1, treatment: "unresolved", taxRate: null, businessAreaIds: [], redemptionTerms: "", confirmedAt: null }
      : normalizeVoucherSettings(profile.voucherSettings);
  }

  function setCompanyVoucherSettings(settingsInput, companyId, input) {
    const next = normalizeSettingsRecord(settingsInput, settingsInput, settingsInput.tenantId).record;
    const profile = next.companies.find(entry => entry.id === companyId);
    if (!profile) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Das Unternehmen der Gutschein-Einrichtung ist nicht verfügbar.");
    profile.voucherSettings = normalizeVoucherSettings(input);
    validateCompanySettingsReferences(next);
    return next;
  }

  function createVoucherConfigurationSnapshot(settings, companyId, recordedAt) {
    const configuration = companyVoucherSettings(settings, companyId);
    if (configuration.treatment === "unresolved") return null;
    const businessAreas = configuration.businessAreaIds.map(id => {
      const area = settings.businessAreas.find(entry => entry.id === id && entry.companyId === companyId);
      if (!area) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Die Gutschein-Einrichtung enthält einen fremden Geschäftsbereich.");
      return { id: area.id, label: stringValue(area.label) };
    });
    const snapshot = { formatVersion: 1, companyId, configuration, businessAreas, recordedAt };
    validateVoucherConfigurationSnapshot(snapshot, companyId);
    return snapshot;
  }

  function validateVoucherConfigurationSnapshot(snapshot, companyId) {
    if (!isPlainObject(snapshot) || snapshot.formatVersion !== 1 || snapshot.companyId !== companyId
      || stableIso(snapshot.recordedAt, "") !== snapshot.recordedAt || !Array.isArray(snapshot.businessAreas)) {
      throw new PersistenceError("VOUCHER_SETTINGS_INVALID", "Der gespeicherte Gutschein-Einrichtungssnapshot ist ungültig.");
    }
    const configuration = normalizeVoucherSettings(snapshot.configuration);
    if (configuration.treatment === "unresolved" || configuration.confirmedAt > snapshot.recordedAt
      || snapshot.businessAreas.length !== configuration.businessAreaIds.length
      || snapshot.businessAreas.some((area, index) => !isPlainObject(area)
        || area.id !== configuration.businessAreaIds[index] || typeof area.label !== "string")) {
      throw new PersistenceError("VOUCHER_SETTINGS_INVALID", "Der gespeicherte Gutschein-Einrichtungssnapshot ist unvollständig.");
    }
  }

  function voucherConfigurationStatus(voucher) {
    if (voucher.configurationSnapshot === undefined) return "unclassified";
    validateVoucherConfigurationSnapshot(voucher.configurationSnapshot, voucher.companyId);
    // Recorded configuration is not proof of an executed tax event.
    return "configuration-recorded";
  }

  function normalizeVoucherEntry(voucher, fallbackTimestamp = epochIso) {
    if (!isPlainObject(voucher)) return null;
    if (voucher.configurationSnapshot !== undefined) validateVoucherConfigurationSnapshot(voucher.configurationSnapshot, voucher.companyId);
    const reference = nullableStringId(voucher.reference);
    const code = trimmedString(voucher.code);
    const normalizedCode = normalizedVoucherCode(code);
    if (!reference || !normalizedCode) return null;
    const issuedValueCents = centsFrom(voucher.issuedValueCents, voucher.issuedValue);
    if (!Number.isInteger(issuedValueCents) || issuedValueCents <= 0) return null;
    const requestedCurrentValueCents = centsFrom(voucher.currentValueCents, voucher.currentValue);
    const currentValueCents = Math.min(issuedValueCents, Math.max(0, requestedCurrentValueCents));
    const soldAtIso = stableIso(
      voucher.soldAtIso,
      stableIso(voucher.saleReceipt?.soldAt, germanDateTimeIso(voucher.soldAt, voucher.soldTime, fallbackTimestamp))
    );
    const customerSnapshot = isPlainObject(voucher.customerSnapshot)
      ? cloneSafe(voucher.customerSnapshot)
      : isPlainObject(voucher.customer) ? cloneSafe(voucher.customer) : null;
    const contextSnapshot = isPlainObject(voucher.contextSnapshot) ? cloneSafe(voucher.contextSnapshot) : {};
    const companySnapshot = isPlainObject(voucher.companySnapshot)
      ? normalizeCompanySnapshot(voucher.companySnapshot)
      : isPlainObject(contextSnapshot.company) ? normalizeCompanySnapshot(contextSnapshot.company) : null;
    const brandingSnapshot = isPlainObject(voucher.brandingSnapshot)
      ? cloneSafe(voucher.brandingSnapshot)
      : isPlainObject(contextSnapshot.branding) ? cloneSafe(contextSnapshot.branding) : null;
    const businessAreaSnapshot = isPlainObject(voucher.businessAreaSnapshot)
      ? cloneSafe(voucher.businessAreaSnapshot)
      : isPlainObject(contextSnapshot.businessArea) ? cloneSafe(contextSnapshot.businessArea) : null;
    const serviceLocationSnapshot = isPlainObject(voucher.serviceLocationSnapshot)
      ? cloneSafe(voucher.serviceLocationSnapshot)
      : isPlainObject(contextSnapshot.serviceLocation) ? cloneSafe(contextSnapshot.serviceLocation) : null;
    const history = [];
    let previousOccurredAt = epochIso;
    (Array.isArray(voucher.history) ? voucher.history : []).forEach((entry, index) => {
      const normalized = normalizeVoucherHistoryEntry(entry, reference, index, issuedValueCents, previousOccurredAt, soldAtIso);
      if (!normalized) return;
      history.push(normalized);
      previousOccurredAt = normalized.occurredAt;
    });
    const createdAt = stableIso(voucher.createdAt, soldAtIso);
    const updatedAt = stableIso(voucher.updatedAt, history.at(-1)?.occurredAt || createdAt);
    const derivedStatus = currentValueCents <= 0
      ? voucher.status === "cancelled" ? "cancelled" : "redeemed"
      : currentValueCents < issuedValueCents ? "partially_redeemed" : "active";
    const saleReceipt = isPlainObject(voucher.saleReceipt) ? cloneSafe(voucher.saleReceipt) : {};
    const redemptionReferences = uniqueStrings([
      ...(Array.isArray(voucher.redemptionReferences) ? voucher.redemptionReferences : []),
      ...history.filter(entry => entry.type !== "sold").map(entry => entry.receiptReference || entry.receiptNumber)
    ]);
    const id = nullableStringId(voucher.id) || `voucher_${reference.replace(/[^A-Za-z0-9]+/g, "_")}`;
    const normalized = mergePreservingUnknown(voucher, {
      id,
      companyId: nullableStringId(voucher.companyId),
      reference,
      code,
      normalizedCode,
      status: derivedStatus,
      issuedValueCents,
      issuedValue: issuedValueCents / 100,
      currentValueCents,
      currentValue: currentValueCents / 100,
      soldAt: stringValue(voucher.soldAt),
      soldTime: stringValue(voucher.soldTime),
      soldAtIso,
      saleReceipt: {
        ...saleReceipt,
        id: nullableStringId(saleReceipt.id),
        number: trimmedString(saleReceipt.number),
        reference: nullableStringId(saleReceipt.reference) || nullableStringId(saleReceipt.id) || nullableStringId(saleReceipt.number),
        soldAt: stableIso(saleReceipt.soldAt, soldAtIso),
        customerId: nullableStringId(saleReceipt.customerId) || nullableStringId(customerSnapshot?.id)
      },
      saleReceiptReference: nullableStringId(voucher.saleReceiptReference)
        || nullableStringId(saleReceipt.id)
        || nullableStringId(saleReceipt.number),
      redemptionReferences,
      history,
      companySnapshot,
      brandingSnapshot,
      businessAreaId: nullableStringId(voucher.businessAreaId) || nullableStringId(businessAreaSnapshot?.id),
      businessAreaSnapshot,
      serviceLocationId: nullableStringId(voucher.serviceLocationId) || nullableStringId(serviceLocationSnapshot?.id),
      serviceLocationSnapshot,
      contextSnapshot: {
        ...contextSnapshot,
        company: companySnapshot,
        branding: brandingSnapshot,
        businessArea: businessAreaSnapshot,
        serviceLocation: serviceLocationSnapshot
      },
      customerId: nullableStringId(voucher.customerId) || nullableStringId(customerSnapshot?.id),
      customerSnapshot,
      customer: customerSnapshot,
      qrReference: nullableStringId(voucher.qrReference) || reference,
      qrLink: trimmedString(voucher.qrLink, trimmedString(voucher.appLink)),
      createdAt,
      updatedAt
    });
    voucherForbiddenKeys.forEach(key => { delete normalized[key]; });
    return cloneSafe(normalized);
  }

  function snapshotVouchers(runtimeData, tenantId = constants.tenantId) {
    if (!runtimeData || !Array.isArray(runtimeData.vouchers)) {
      throw new PersistenceError("INVALID_DATA", "Die zentralen Gutscheindaten sind nicht verfügbar.");
    }
    assertUniqueVoucherSources(runtimeData.vouchers);
    const now = new Date().toISOString();
    return stripExcludedVouchersData({
      formatVersion: constants.vouchersFormatVersion,
      tenantId: nullableStringId(tenantId) || constants.tenantId,
      updatedAt: now,
      vouchers: runtimeData.vouchers.map(voucher => normalizeVoucherEntry(voucher, now)).filter(Boolean)
    });
  }

  function normalizeVouchersRecord(rawRecord, defaultsInput, expectedTenantId = constants.tenantId) {
    if (!isPlainObject(defaultsInput)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Gutscheindaten sind nicht verfügbar.");
    }
    const defaults = Array.isArray(defaultsInput.vouchers)
      ? cloneSafe(defaultsInput)
      : snapshotVouchers(defaultsInput, expectedTenantId);
    if (!Array.isArray(defaults?.vouchers)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Gutscheindaten sind unvollständig.");
    }
    const raw = rawRecord == null ? defaults : rawRecord;
    if (!isPlainObject(raw)) throw new PersistenceError("INVALID_DATA", "Der gespeicherte Gutscheindatensatz ist ungültig.");
    const rawFormatVersion = raw.formatVersion == null ? constants.vouchersFormatVersion : raw.formatVersion;
    if (!Number.isInteger(rawFormatVersion) || rawFormatVersion < 1) {
      throw new PersistenceError("INVALID_DATA", "Die gespeicherten Gutscheine besitzen keine gültige Formatversion.");
    }
    if (rawFormatVersion !== constants.vouchersFormatVersion) {
      throw new PersistenceError(
        "UNSUPPORTED_FORMAT",
        rawFormatVersion > constants.vouchersFormatVersion
          ? "Die gespeicherten Gutscheine stammen aus einer neueren FRECKA-Version und wurden nicht verändert."
          : "Für diese ältere Gutscheinformatversion ist noch keine Migration verfügbar."
      );
    }
    const repairs = new Set();
    const diagnostics = [];
    if (rawRecord == null) repairs.add("VOUCHERS_DEFAULTED");
    const source = Array.isArray(raw.vouchers) ? raw.vouchers : defaults.vouchers;
    if (!Array.isArray(raw.vouchers)) repairs.add("VOUCHERS_DEFAULTED");
    const seenIds = new Map();
    const seenReferences = new Map();
    const seenCodes = new Map();
    const vouchers = source.flatMap(entry => {
      const normalized = normalizeVoucherEntry(entry, raw.updatedAt || epochIso);
      if (!normalized) {
        repairs.add("VOUCHER_REMOVED");
        diagnostics.push({
          invariant: "VOUCHER_IDENTITY_INVALID",
          vouchers: [diagnosticVoucherView(entry)]
        });
        return [];
      }
      if (centsFrom(entry.currentValueCents, entry.currentValue) !== normalized.currentValueCents) repairs.add("VOUCHER_BALANCE_REPAIRED");
      if (seenIds.has(normalized.id) || seenReferences.has(normalized.reference) || seenCodes.has(normalized.normalizedCode)) {
        repairs.add("VOUCHER_DUPLICATE_REMOVED");
        diagnostics.push({
          invariant: "VOUCHER_ID_REFERENCE_OR_CODE_DUPLICATE",
          duplicateFields: [
            ...(seenIds.has(normalized.id) ? ["id"] : []),
            ...(seenReferences.has(normalized.reference) ? ["reference"] : []),
            ...(seenCodes.has(normalized.normalizedCode) ? ["code"] : [])
          ],
          vouchers: uniqueDiagnosticRecords([
            seenIds.get(normalized.id),
            seenReferences.get(normalized.reference),
            seenCodes.get(normalized.normalizedCode),
            normalized
          ], diagnosticVoucherView)
        });
        return [];
      }
      seenIds.set(normalized.id, normalized);
      seenReferences.set(normalized.reference, normalized);
      seenCodes.set(normalized.normalizedCode, normalized);
      return [normalized];
    });
    return {
      record: stripExcludedVouchersData(mergePreservingUnknown(raw, {
        formatVersion: constants.vouchersFormatVersion,
        tenantId: nullableStringId(expectedTenantId) || constants.tenantId,
        updatedAt: stableIso(raw.updatedAt, epochIso),
        vouchers
      })),
      repairs: [...repairs],
      diagnostics
    };
  }

  function diagnosticReceiptView(receipt) {
    return {
      id: nullableStringId(receipt?.id),
      number: trimmedString(receipt?.number || receipt?.receiptNumber),
      receiptKind: trimmedString(receipt?.receiptKind),
      voucherReference: nullableStringId(receipt?.voucherReference),
      createdAt: trimmedString(receipt?.createdAt),
      completedAt: trimmedString(receipt?.completedAt)
    };
  }

  function diagnosticHistoryView(entry) {
    return {
      id: nullableStringId(entry?.id),
      type: trimmedString(entry?.type),
      receiptReference: nullableStringId(entry?.receiptReference),
      receiptNumber: trimmedString(entry?.receiptNumber),
      occurredAt: trimmedString(entry?.occurredAt)
    };
  }

  function diagnosticVoucherView(voucher, includeHistory = false) {
    const saleReceipt = isPlainObject(voucher?.saleReceipt) ? voucher.saleReceipt : {};
    const history = Array.isArray(voucher?.history) ? voucher.history : [];
    return {
      id: nullableStringId(voucher?.id),
      reference: nullableStringId(voucher?.reference),
      code: trimmedString(voucher?.code),
      saleReceiptReference: nullableStringId(voucher?.saleReceiptReference),
      saleReceipt: {
        id: nullableStringId(saleReceipt.id),
        number: trimmedString(saleReceipt.number)
      },
      createdAt: trimmedString(voucher?.createdAt),
      soldAtIso: trimmedString(voucher?.soldAtIso),
      ...(includeHistory ? {
        historyReferences: history.slice(0, 50).map(diagnosticHistoryView),
        historyReferencesTruncated: Math.max(0, history.length - 50)
      } : {})
    };
  }

  function uniqueDiagnosticRecords(records, projector) {
    const seen = new Set();
    return (Array.isArray(records) ? records : []).filter(Boolean).flatMap(record => {
      const projected = projector(record);
      const key = JSON.stringify(projected);
      if (seen.has(key)) return [];
      seen.add(key);
      return [projected];
    });
  }

  function voucherReceiptDiagnostic(invariant, { vouchers = [], receipts = [], details = {} } = {}) {
    return {
      invariant,
      vouchers: uniqueDiagnosticRecords(vouchers, voucher => diagnosticVoucherView(voucher)),
      receipts: uniqueDiagnosticRecords(receipts, diagnosticReceiptView),
      ...cloneSafe(details)
    };
  }

  function voucherHistoryDiagnostic(invariant, voucher, entries = []) {
    return {
      invariant,
      vouchers: [diagnosticVoucherView(voucher, true)],
      historyEntries: uniqueDiagnosticRecords(entries, diagnosticHistoryView)
    };
  }

  function voucherReceiptInvariantError(message, invariant = "VOUCHER_RECEIPT_INVARIANT_INVALID", context = {}) {
    return new PersistenceError(
      "VOUCHER_RECEIPT_INVARIANT_INVALID",
      message,
      null,
      voucherReceiptDiagnostic(invariant, context)
    );
  }

  function voucherReceiptFinding(message, invariant, context = {}) {
    return Object.freeze({
      code: "VOUCHER_RECEIPT_INVARIANT_INVALID",
      userMessage: message,
      diagnostic: voucherReceiptDiagnostic(invariant, context)
    });
  }

  function inspectVoucherReceiptInvariant(receiptsInput, vouchersInput) {
    const receipts = Array.isArray(receiptsInput)
      ? receiptsInput
      : receiptsInput?.receipts;
    const vouchers = Array.isArray(vouchersInput)
      ? vouchersInput
      : vouchersInput?.vouchers;
    const findings = [];
    const addFinding = (message, invariant, context = {}) => {
      findings.push(voucherReceiptFinding(message, invariant, context));
    };
    if (!Array.isArray(receipts) || !Array.isArray(vouchers)) {
      addFinding(
        "Die Gutschein-Verkaufsbelege konnten nicht vollständig geprüft werden.",
        "VOUCHER_RECEIPT_INPUT_INCOMPLETE"
      );
      return Object.freeze({
        findings: Object.freeze(findings),
        summary: Object.freeze({ vouchersWithSaleReceipt: 0, voucherSaleReceipts: 0 })
      });
    }

    const receiptById = new Map();
    const receiptByNumber = new Map();
    receipts.forEach(receipt => {
      const id = nullableStringId(receipt?.id);
      const number = trimmedString(receipt?.number);
      if (!id || !number) {
        addFinding(
          "Ein Beleg besitzt keine eindeutige ID oder Belegnummer.",
          "RECEIPT_IDENTITY_MISSING",
          { receipts: [receipt] }
        );
        return;
      }
      if (receiptById.has(id) || receiptByNumber.has(JSON.stringify([receipt.companyId, number]))) {
        addFinding(
          `Die Beleg-ID oder Belegnummer ${number} ist mehrfach vorhanden.`,
          "RECEIPT_ID_OR_NUMBER_DUPLICATE",
          {
            receipts: [receiptById.get(id), receiptByNumber.get(JSON.stringify([receipt.companyId, number])), receipt],
            details: {
              duplicateFields: [
                ...(receiptById.has(id) ? ["id"] : []),
                ...(receiptByNumber.has(JSON.stringify([receipt.companyId, number])) ? ["number"] : [])
              ]
            }
          }
        );
        return;
      }
      receiptById.set(id, receipt);
      receiptByNumber.set(JSON.stringify([receipt.companyId, number]), receipt);
    });

    const voucherByReference = new Map();
    vouchers.forEach(voucher => {
      const reference = nullableStringId(voucher?.reference);
      if (!reference) {
        addFinding(
          "Ein Gutschein besitzt keine eindeutige Referenz.",
          "VOUCHER_REFERENCE_MISSING",
          { vouchers: [voucher] }
        );
        return;
      }
      if (voucherByReference.has(reference)) {
        addFinding(
          `Die Gutscheinreferenz ${reference} ist mehrfach vorhanden.`,
          "VOUCHER_REFERENCE_DUPLICATE",
          { vouchers: [voucherByReference.get(reference), voucher] }
        );
        return;
      }
      voucherByReference.set(reference, voucher);
    });

    const receiptOwnerById = new Map();
    const receiptOwnerByNumber = new Map();
    vouchers.forEach(voucher => {
      const reference = nullableStringId(voucher.reference);
      const code = trimmedString(voucher.code, reference);
      const saleReceipt = isPlainObject(voucher.saleReceipt) ? voucher.saleReceipt : {};
      const saleReceiptId = nullableStringId(saleReceipt.id);
      const saleReceiptNumber = trimmedString(saleReceipt.number);
      const canonicalReference = nullableStringId(voucher.saleReceiptReference);
      const hasSaleReceiptReference = Boolean(canonicalReference || saleReceiptId || saleReceiptNumber);
      if (!hasSaleReceiptReference) return;
      if (!saleReceiptId || !saleReceiptNumber) {
        addFinding(
          `Der Gutschein ${code} besitzt keine vollständige Verkaufsbeleg-ID und Belegnummer.`,
          "VOUCHER_SALE_RECEIPT_IDENTITY_INCOMPLETE",
          { vouchers: [voucher] }
        );
        return;
      }
      if (canonicalReference !== saleReceiptId) {
        addFinding(
          `Der Gutschein ${code} enthält eine widersprüchliche Verkaufsbelegreferenz.`,
          "VOUCHER_SALE_RECEIPT_REFERENCE_MISMATCH",
          { vouchers: [voucher] }
        );
        return;
      }

      const receiptByCanonicalId = receiptById.get(saleReceiptId);
      const receiptByCanonicalNumber = receiptByNumber.get(JSON.stringify([voucher.companyId, saleReceiptNumber]));
      if (!receiptByCanonicalId || !receiptByCanonicalNumber) {
        addFinding(
          `Der Gutschein ${code} verweist auf den nicht vollständig gespeicherten Verkaufsbeleg ${saleReceiptNumber || saleReceiptId}.`,
          "VOUCHER_SALE_RECEIPT_NOT_FOUND",
          {
            vouchers: [voucher],
            receipts: [receiptByCanonicalId, receiptByCanonicalNumber],
            details: {
              missingById: !receiptByCanonicalId,
              missingByNumber: !receiptByCanonicalNumber
            }
          }
        );
        return;
      }
      if (receiptByCanonicalId !== receiptByCanonicalNumber) {
        addFinding(
          `Beim Gutschein ${code} bezeichnen Verkaufsbeleg-ID und Belegnummer unterschiedliche Belege.`,
          "VOUCHER_SALE_RECEIPT_ID_NUMBER_MISMATCH",
          { vouchers: [voucher], receipts: [receiptByCanonicalId, receiptByCanonicalNumber] }
        );
        return;
      }
      if (receiptByCanonicalId.receiptKind !== "voucher-sale") {
        addFinding(
          `Der Verkaufsbeleg ${saleReceiptNumber} des Gutscheins ${code} besitzt nicht die Belegart Gutscheinverkauf.`,
          "VOUCHER_SALE_RECEIPT_KIND_INVALID",
          { vouchers: [voucher], receipts: [receiptByCanonicalId] }
        );
      }
      const saleTax = receiptByCanonicalId.voucherSaleTaxSnapshot;
      if (saleTax && (saleTax.valueCents !== voucher.issuedValueCents
        || saleTax.treatment !== voucher.configurationSnapshot?.configuration?.treatment
        || saleTax.taxRate !== voucher.configurationSnapshot?.configuration?.taxRate)) {
        addFinding("Gutschein und Verkaufsbeleg besitzen widersprüchliche Steuerkontexte.",
          "VOUCHER_SALE_TAX_MISMATCH", { vouchers: [voucher], receipts: [receiptByCanonicalId] });
      }
      if (nullableStringId(receiptByCanonicalId.voucherReference) !== reference) {
        addFinding(
          `Der Verkaufsbeleg ${saleReceiptNumber} enthält nicht die passende Gegenreferenz zum Gutschein ${code}.`,
          "VOUCHER_SALE_RECEIPT_COUNTER_REFERENCE_MISMATCH",
          { vouchers: [voucher], receipts: [receiptByCanonicalId] }
        );
      }
      if (receiptOwnerById.has(saleReceiptId) || receiptOwnerByNumber.has(JSON.stringify([voucher.companyId, saleReceiptNumber]))) {
        const previousReference = receiptOwnerById.get(saleReceiptId) || receiptOwnerByNumber.get(JSON.stringify([voucher.companyId, saleReceiptNumber]));
        addFinding(
          `Der Verkaufsbeleg ${saleReceiptNumber} ist mehr als einem Gutschein zugeordnet.`,
          "VOUCHER_SALE_RECEIPT_MULTIPLE_OWNERS",
          {
            vouchers: [voucherByReference.get(previousReference), voucher],
            receipts: [receiptByCanonicalId]
          }
        );
      }
      receiptOwnerById.set(saleReceiptId, reference);
      receiptOwnerByNumber.set(JSON.stringify([voucher.companyId, saleReceiptNumber]), reference);
    });

    receipts.filter(receipt => receipt.receiptKind === "voucher-sale").forEach(receipt => {
      const reference = nullableStringId(receipt.voucherReference);
      const number = trimmedString(receipt.number);
      const voucher = reference ? voucherByReference.get(reference) : null;
      if (!voucher) {
        addFinding(
          `Der Gutscheinverkaufsbeleg ${number} verweist auf keinen vorhandenen Gutschein.`,
          "VOUCHER_SALE_RECEIPT_ORPHANED",
          { receipts: [receipt] }
        );
        return;
      }
      const saleReceipt = isPlainObject(voucher.saleReceipt) ? voucher.saleReceipt : {};
      if (nullableStringId(voucher.saleReceiptReference) !== nullableStringId(receipt.id)
        || nullableStringId(saleReceipt.id) !== nullableStringId(receipt.id)
        || trimmedString(saleReceipt.number) !== number) {
        addFinding(
          `Der Gutscheinverkaufsbeleg ${number} ist im zugehörigen Gutschein nicht eindeutig gegengezeichnet.`,
          "VOUCHER_SALE_RECEIPT_NOT_COUNTERSIGNED",
          { vouchers: [voucher], receipts: [receipt] }
        );
      }
    });

    receipts.filter(receipt => receipt.voucherPayment || receipt.voucherRedemptionTaxSnapshot).forEach(receipt => {
      const snapshot = receipt.voucherRedemptionTaxSnapshot;
      const voucher = voucherByReference.get(receipt.voucherReference);
      const sale = voucher ? receipts.find(entry => entry.id === voucher.saleReceipt?.id) : null;
      if (!snapshot && !sale?.voucherSaleTaxSnapshot) return; // Do not reclassify legacy redemptions.
      if (!snapshot || !voucher || !sale?.voucherSaleTaxSnapshot || snapshot.saleReceiptId !== sale.id
        || snapshot.treatment !== sale.voucherSaleTaxSnapshot.treatment
        || snapshot.taxRate !== sale.voucherSaleTaxSnapshot.taxRate
        || !voucher.configurationSnapshot?.configuration?.businessAreaIds.includes(receipt.businessAreaId)) {
        addFinding("Die Gutscheineinlösung besitzt keinen passenden historischen Steuerkontext.",
          "VOUCHER_REDEMPTION_TAX_CONFLICT", { vouchers: voucher ? [voucher] : [], receipts: [receipt] });
      } else {
        try { validateVoucherCommitInvariant("redemption", receipt, voucher); }
        catch { addFinding("Die Gutscheineinlösung ist nicht vollständig gegengezeichnet.",
          "VOUCHER_REDEMPTION_TAX_CONFLICT", { vouchers: [voucher], receipts: [receipt] }); }
      }
    });
    const cancellations = receipts.filter(receipt => receipt.voucherSaleCancellationSnapshot !== undefined);
    cancellations.forEach(receipt => {
      const marker = receipt.voucherSaleCancellationSnapshot;
      const voucher = voucherByReference.get(marker?.voucherReference);
      const source = receiptById.get(marker?.saleReceiptId);
      const event = voucher?.history?.find(entry => entry.type === "cancelled" && entry.receiptReference === receipt.id && entry.receiptNumber === receipt.number);
      let valid = true;
      try { validateVoucherSaleCancellationReceipt(receipt); } catch { valid = false; }
      if (!valid || !source || !voucher || voucher.companyId !== receipt.companyId || source.companyId !== receipt.companyId
        || voucher.saleReceipt?.id !== source.id || source.receiptKind !== "voucher-sale" || source.status !== "cancelled"
        || receipt.references.originalReceiptNumber !== source.number
        || !sameSerializableValue(marker.sourceTaxSnapshot, source.voucherSaleTaxSnapshot)
        || marker.refund.date < localDateKey(source.completedAt)
        || voucher.cancellationReceiptId !== receipt.id || voucher.status !== "cancelled" || voucher.currentValueCents !== 0
        || voucher.history.length !== 2 || voucher.history[0].type !== "sold" || !event
        || event.amountCents !== voucher.issuedValueCents || event.balanceAfterCents !== 0 || event.date !== marker.refund.date
        || (voucher.redemptionReceipts || []).length || cancellations.filter(entry => entry.voucherReference === receipt.voucherReference).length !== 1
        || !source.references?.correctionIds?.includes(receipt.id)
        || !source.references?.correctionNumbers?.includes(receipt.number)
        || ["companySnapshot", "brandingSnapshot", "businessAreaSnapshot", "serviceLocationSnapshot", "customerSnapshot", "contextSnapshot",
          "invoiceSnapshot", "receiptTextSnapshot", "businessAreaId", "serviceLocationId", "customerId"].some(key => !sameSerializableValue(source[key], receipt[key]))) {
        addFinding("Gutschein, Verkaufsbeleg und Verkaufsstorno sind nicht vollständig und eindeutig verknüpft.", "VOUCHER_CANCELLATION_INVALID", { vouchers: voucher ? [voucher] : [], receipts: [receipt, source].filter(Boolean) });
      }
    });
    vouchers.filter(voucher => voucher.cancellationReceiptId).forEach(voucher => {
      if (!cancellations.some(receipt => receipt.id === voucher.cancellationReceiptId && receipt.voucherReference === voucher.reference)) {
        addFinding("Der Stornobeleg des Gutscheins fehlt.", "VOUCHER_CANCELLATION_INVALID", { vouchers: [voucher] });
      }
    });
    return Object.freeze({
      findings: Object.freeze(findings),
      summary: Object.freeze({
        vouchersWithSaleReceipt: receiptOwnerById.size,
        voucherSaleReceipts: receipts.filter(receipt => receipt.receiptKind === "voucher-sale").length
      })
    });
  }

  function validateVoucherReceiptInvariant(receiptsInput, vouchersInput) {
    const inspection = inspectVoucherReceiptInvariant(receiptsInput, vouchersInput);
    const finding = inspection.findings[0];
    if (finding) {
      throw new PersistenceError(finding.code, finding.userMessage, null, finding.diagnostic);
    }
    return inspection.summary;
  }

  function validateVoucherCommitInvariant(mode, receipt, voucher, relatedReceipts = []) {
    if (!nullableStringId(receipt?.companyId) || receipt.companyId !== voucher?.companyId) {
      throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Gutschein und Beleg gehören zu unterschiedlichen Unternehmensprofilen.");
    }
    if (mode === "sale") {
      const cancellation = relatedReceipts.find(entry => entry.id === voucher.cancellationReceiptId);
      return validateVoucherReceiptInvariant(cancellation ? [receipt, cancellation] : [receipt], [voucher]);
    }

    const historyEntry = voucher.history.find(entry => (
      nullableStringId(entry.receiptReference) === receipt.id
      && trimmedString(entry.receiptNumber) === receipt.number
    ));
    const redemptionReceipt = voucher.redemptionReceipts.find(entry => (
      nullableStringId(entry.id) === receipt.id
      && trimmedString(entry.number) === receipt.number
    ));
    if (receipt.receiptKind === "voucher-sale"
      || nullableStringId(receipt.voucherReference) !== voucher.reference
      || nullableStringId(receipt.voucherPayment?.reference) !== voucher.reference
      || !historyEntry
      || !redemptionReceipt
      || !voucher.redemptionReferences.includes(receipt.number)
      || (receipt.voucherRedemptionTaxSnapshot && (historyEntry.amountCents !== receipt.voucherPayment.amountCents
        || historyEntry.balanceAfterCents !== receipt.voucherPayment.balanceAfterCents
        || redemptionReceipt.amountCents !== receipt.voucherPayment.amountCents))) {
      throw voucherReceiptInvariantError(`Die Einlösung auf Beleg ${receipt.number} ist im Gutschein ${voucher.code} nicht eindeutig gegengezeichnet.`);
    }
    return Object.freeze({ redemptionReceiptId: receipt.id, voucherReference: voucher.reference });
  }

  function normalizeCustomersRecord(rawRecord, defaultsInput, expectedTenantId = constants.tenantId) {
    if (!isPlainObject(defaultsInput)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Kundendaten sind nicht verfügbar.");
    }
    const defaults = Array.isArray(defaultsInput.customers)
      ? cloneSafe(defaultsInput)
      : snapshotCustomers(defaultsInput, expectedTenantId);
    if (!Array.isArray(defaults?.customers)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Kundendaten sind unvollständig.");
    }
    const raw = rawRecord == null ? defaults : rawRecord;
    if (!isPlainObject(raw)) {
      throw new PersistenceError("INVALID_DATA", "Der gespeicherte Kundendatensatz ist ungültig.");
    }

    const repairs = new Set();
    if (rawRecord == null) repairs.add("CUSTOMERS_DEFAULTED");
    const hasFormatVersion = raw.formatVersion != null;
    if (hasFormatVersion && (typeof raw.formatVersion !== "number" || !Number.isInteger(raw.formatVersion) || raw.formatVersion < 1)) {
      throw new PersistenceError("INVALID_DATA", "Die gespeicherten Kundendaten besitzen keine gültige Formatversion.");
    }
    const rawFormatVersion = hasFormatVersion ? raw.formatVersion : constants.customersFormatVersion;
    if (rawFormatVersion !== constants.customersFormatVersion) {
      throw new PersistenceError(
        "UNSUPPORTED_FORMAT",
        rawFormatVersion > constants.customersFormatVersion
          ? "Die gespeicherten Kundendaten stammen aus einer neueren FRECKA-Version und wurden nicht verändert."
          : "Für diese ältere Kundenformatversion ist noch keine Migration verfügbar."
      );
    }
    if (!hasFormatVersion) repairs.add("FORMAT_VERSION_ADDED");

    const defaultById = new Map(defaults.customers.filter(customer => nullableStringId(customer.id)).map(customer => [customer.id, customer]));
    const source = Array.isArray(raw.customers) ? raw.customers : defaults.customers;
    if (!Array.isArray(raw.customers)) repairs.add("CUSTOMERS_DEFAULTED");
    const seenIds = new Set();
    const customers = source.flatMap(entry => {
      if (!isPlainObject(entry) || !nullableStringId(entry.id)) {
        repairs.add("CUSTOMER_REMOVED");
        return [];
      }
      if (seenIds.has(entry.id)) {
        repairs.add("CUSTOMER_DUPLICATE_REMOVED");
        return [];
      }
      seenIds.add(entry.id);
      const fallback = defaultById.get(entry.id) || {};
      const firstName = trimmedString(entry.firstName, trimmedString(fallback.firstName));
      const lastName = trimmedString(entry.lastName, trimmedString(fallback.lastName));
      if (!firstName || !lastName) repairs.add("CUSTOMER_NAME_REPAIRED");
      return [{
        id: entry.id,
        firstName: firstName || "Unbekannt",
        lastName: lastName || "Unbekannt",
        companyName: trimmedString(entry.companyName, trimmedString(fallback.companyName)),
        street: trimmedString(entry.street, trimmedString(fallback.street)),
        postalCode: trimmedString(entry.postalCode, trimmedString(entry.zip, trimmedString(fallback.postalCode, trimmedString(fallback.zip)))),
        city: trimmedString(entry.city, trimmedString(fallback.city)),
        phone: trimmedString(entry.phone, trimmedString(fallback.phone)),
        mobile: trimmedString(entry.mobile, trimmedString(fallback.mobile)),
        email: trimmedString(entry.email, trimmedString(fallback.email)),
        notes: trimmedString(entry.notes, trimmedString(entry.note, trimmedString(fallback.notes, trimmedString(fallback.note)))),
        active: booleanValue(entry.active, fallback.active !== false),
        createdAt: trimmedString(entry.createdAt, trimmedString(fallback.createdAt, epochIso)),
        updatedAt: trimmedString(entry.updatedAt, trimmedString(fallback.updatedAt, trimmedString(entry.createdAt, epochIso)))
      }];
    });

    const normalizedKnownFields = {
      formatVersion: constants.customersFormatVersion,
      tenantId: nullableStringId(expectedTenantId) || constants.tenantId,
      updatedAt: trimmedString(raw.updatedAt),
      customers
    };
    return {
      record: stripExcludedCustomersData(mergePreservingUnknown(raw, normalizedKnownFields)),
      repairs: [...repairs]
    };
  }

  function normalizeCatalogRecord(rawRecord, defaultsInput, businessAreasInput = [], expectedTenantId = constants.tenantId) {
    if (!isPlainObject(defaultsInput)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Katalogdaten sind nicht verfügbar.");
    }
    const defaults = Array.isArray(defaultsInput.categories) && Array.isArray(defaultsInput.items)
      ? cloneSafe(defaultsInput)
      : snapshotCatalog(defaultsInput, expectedTenantId);
    if (!Array.isArray(defaults?.categories) || !Array.isArray(defaults?.items) || !Array.isArray(defaults?.templateImports)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Katalogdaten sind unvollständig.");
    }
    const raw = rawRecord == null ? defaults : rawRecord;
    if (!isPlainObject(raw)) {
      throw new PersistenceError("INVALID_DATA", "Der gespeicherte Katalogdatensatz ist ungültig.");
    }

    const repairs = new Set();
    if (rawRecord == null) repairs.add("CATALOG_DEFAULTED");
    const hasFormatVersion = raw.formatVersion != null;
    if (hasFormatVersion && (typeof raw.formatVersion !== "number" || !Number.isInteger(raw.formatVersion) || raw.formatVersion < 1)) {
      throw new PersistenceError("INVALID_DATA", "Der gespeicherte Katalog besitzt keine gültige Formatversion.");
    }
    const rawFormatVersion = hasFormatVersion ? raw.formatVersion : constants.catalogFormatVersion;
    if (rawFormatVersion !== constants.catalogFormatVersion) {
      throw new PersistenceError(
        "UNSUPPORTED_FORMAT",
        rawFormatVersion > constants.catalogFormatVersion
          ? "Der gespeicherte Katalog stammt aus einer neueren FRECKA-Version und wurde nicht verändert."
          : "Für diese ältere Katalogformatversion ist noch keine Migration verfügbar."
      );
    }
    if (!hasFormatVersion) repairs.add("FORMAT_VERSION_ADDED");

    const businessAreaIds = new Set((Array.isArray(businessAreasInput) ? businessAreasInput : [])
      .map(area => typeof area === "string" ? area : area?.id)
      .filter(nullableStringId));
    const defaultCategoryByKey = new Map(defaults.categories.map(category => [`${category.businessAreaId}\u0000${category.id}`, category]));
    const categorySource = Array.isArray(raw.categories) ? raw.categories : defaults.categories;
    if (!Array.isArray(raw.categories)) repairs.add("CATEGORIES_DEFAULTED");
    const seenCategoryIds = new Set();
    const categories = categorySource.flatMap((entry, index) => {
      if (!isPlainObject(entry) || !nullableStringId(entry.id) || !nullableStringId(entry.businessAreaId)) {
        repairs.add("CATEGORY_REMOVED");
        return [];
      }
      const key = `${entry.businessAreaId}\u0000${entry.id}`;
      if (seenCategoryIds.has(entry.id)) {
        repairs.add("CATEGORY_DUPLICATE_REMOVED");
        return [];
      }
      seenCategoryIds.add(entry.id);
      const fallback = defaultCategoryByKey.get(key) || {};
      const areaExists = businessAreaIds.has(entry.businessAreaId);
      if (!areaExists) repairs.add("CATEGORY_BUSINESS_AREA_MISSING");
      return [{
        id: entry.id,
        businessAreaId: entry.businessAreaId,
        name: stringValue(entry.name, stringValue(fallback.name, "Kategorie")),
        type: ["service", "product"].includes(entry.type) ? entry.type : (["service", "product"].includes(fallback.type) ? fallback.type : "service"),
        active: areaExists && booleanValue(entry.active, fallback.active !== false),
        sortOrder: finiteNumber(entry.sortOrder, finiteNumber(fallback.sortOrder, (index + 1) * 10)),
        source: entry.source === "template" ? "template" : (fallback.source === "template" ? "template" : "manual"),
        createdAt: stringValue(entry.createdAt, stringValue(fallback.createdAt, epochIso)),
        updatedAt: stringValue(entry.updatedAt, stringValue(fallback.updatedAt, stringValue(entry.createdAt, epochIso)))
      }];
    });

    const categoryByKey = new Map(categories.map(category => [`${category.businessAreaId}\u0000${category.id}`, category]));
    const defaultItemByKey = new Map(defaults.items.map(item => [`${item.businessAreaId}\u0000${item.id}`, item]));
    const itemSource = Array.isArray(raw.items) ? raw.items : defaults.items;
    if (!Array.isArray(raw.items)) repairs.add("ITEMS_DEFAULTED");
    const seenItemKeys = new Set();
    const items = itemSource.flatMap((entry, index) => {
      if (!isPlainObject(entry) || !nullableStringId(entry.id) || !nullableStringId(entry.businessAreaId) || !["service", "product"].includes(entry.type)) {
        repairs.add("ITEM_REMOVED");
        return [];
      }
      const key = `${entry.businessAreaId}\u0000${entry.id}`;
      if (seenItemKeys.has(key)) {
        repairs.add("ITEM_DUPLICATE_REMOVED");
        return [];
      }
      seenItemKeys.add(key);
      const fallback = defaultItemByKey.get(key) || {};
      const areaExists = businessAreaIds.has(entry.businessAreaId);
      if (!areaExists) repairs.add("ITEM_BUSINESS_AREA_MISSING");
      let categoryId = nullableStringId(entry.categoryId);
      const category = categoryId ? categoryByKey.get(`${entry.businessAreaId}\u0000${categoryId}`) : null;
      if (categoryId && (!category || category.type !== entry.type)) {
        categoryId = null;
        repairs.add("ITEM_CATEGORY_REPAIRED");
      }
      const fallbackPrice = nonNegativeInteger(fallback.priceCents);
      const priceCents = nonNegativeInteger(entry.priceCents, fallbackPrice);
      if (priceCents !== entry.priceCents) repairs.add("ITEM_PRICE_REPAIRED");
      const fallbackTaxRate = finiteNumber(fallback.taxRate);
      const requestedTaxRate = finiteNumber(entry.taxRate, fallbackTaxRate);
      const taxRate = requestedTaxRate >= 0 && requestedTaxRate <= 100 ? requestedTaxRate : fallbackTaxRate;
      if (taxRate !== entry.taxRate) repairs.add("ITEM_TAX_RATE_REPAIRED");
      const item = {
        id: entry.id,
        type: entry.type,
        businessAreaId: entry.businessAreaId,
        categoryId,
        name: stringValue(entry.name, stringValue(fallback.name, "Eintrag")),
        priceCents,
        taxRate,
        active: areaExists && booleanValue(entry.active, fallback.active !== false),
        favorite: booleanValue(entry.favorite, fallback.favorite === true),
        sortOrder: finiteNumber(entry.sortOrder, finiteNumber(fallback.sortOrder, (index + 1) * 10)),
        source: entry.source === "template" ? "template" : (fallback.source === "template" ? "template" : "manual"),
        needsReview: booleanValue(entry.needsReview, fallback.needsReview === true),
        priceConfirmed: booleanValue(entry.priceConfirmed, fallback.priceConfirmed !== false),
        taxRateConfirmed: booleanValue(entry.taxRateConfirmed, fallback.taxRateConfirmed !== false),
        description: stringValue(entry.description, stringValue(fallback.description)),
        quantityAdjustable: entry.type === "product" && booleanValue(entry.quantityAdjustable, fallback.quantityAdjustable !== false),
        icon: stringValue(entry.icon, stringValue(fallback.icon, entry.type === "product" ? "▣" : "✦")),
        createdAt: stringValue(entry.createdAt, stringValue(fallback.createdAt, epochIso)),
        updatedAt: stringValue(entry.updatedAt, stringValue(fallback.updatedAt, stringValue(entry.createdAt, epochIso)))
      };
      if (entry.type === "product") {
        item.sku = nullableStringId(entry.sku);
        item.unit = stringValue(entry.unit, stringValue(fallback.unit, "Stück"));
      }
      return [item];
    });

    const itemByKey = new Map(items.map(item => [`${item.businessAreaId}\u0000${item.id}`, item]));
    const importSource = Array.isArray(raw.templateImports) ? raw.templateImports : defaults.templateImports;
    if (!Array.isArray(raw.templateImports)) repairs.add("TEMPLATE_IMPORTS_DEFAULTED");
    const seenImportAreas = new Set();
    const templateImports = importSource.flatMap(entry => {
      if (!isPlainObject(entry) || !nullableStringId(entry.templateId) || !nullableStringId(entry.businessAreaId)) {
        repairs.add("TEMPLATE_IMPORT_REMOVED");
        return [];
      }
      if (seenImportAreas.has(entry.businessAreaId)) {
        repairs.add("TEMPLATE_IMPORT_DUPLICATE_REMOVED");
        return [];
      }
      seenImportAreas.add(entry.businessAreaId);
      if (!businessAreaIds.has(entry.businessAreaId)) repairs.add("TEMPLATE_IMPORT_BUSINESS_AREA_MISSING");
      const categoryIds = uniqueStrings(entry.categoryIds).filter(id => categoryByKey.has(`${entry.businessAreaId}\u0000${id}`));
      const itemIds = uniqueStrings(entry.itemIds).filter(id => itemByKey.has(`${entry.businessAreaId}\u0000${id}`));
      const needsReviewCount = items.filter(item => item.businessAreaId === entry.businessAreaId && item.active && item.needsReview).length;
      return [{
        templateId: entry.templateId,
        businessAreaId: entry.businessAreaId,
        importedAt: stringValue(entry.importedAt, epochIso),
        lastCheckedAt: stringValue(entry.lastCheckedAt, stringValue(entry.importedAt, epochIso)),
        version: Number.isInteger(entry.version) && entry.version > 0 ? entry.version : 1,
        status: needsReviewCount ? "needs-review" : "ready",
        needsReviewCount,
        categoryIds,
        itemIds
      }];
    });

    const normalizedKnownFields = {
      formatVersion: constants.catalogFormatVersion,
      tenantId: nullableStringId(expectedTenantId) || constants.tenantId,
      updatedAt: stringValue(raw.updatedAt),
      categories,
      items,
      templateImports
    };
    return {
      record: stripExcludedCatalogData(mergePreservingUnknown(raw, normalizedKnownFields)),
      repairs: [...repairs]
    };
  }

  function normalizeLegacySettingsRecord(rawRecord, defaultsInput, expectedTenantId = constants.tenantId) {
    if (!isPlainObject(defaultsInput)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Einstellungen sind nicht verfügbar.");
    }
    const defaults = defaultsInput.formatVersion
      ? cloneSafe(defaultsInput)
      : snapshotLegacySettings(defaultsInput, "not-started", expectedTenantId);
    if (!isPlainObject(defaults?.company)
      || !Array.isArray(defaults?.businessAreas)
      || !defaults.businessAreas.some(area => isPlainObject(area) && nullableStringId(area.id))) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Einstellungen sind unvollständig.");
    }
    const raw = rawRecord == null ? {} : rawRecord;
    if (!isPlainObject(raw)) {
      throw new PersistenceError("INVALID_DATA", "Der gespeicherte Einstellungsdatensatz ist ungültig.");
    }

    const repairs = new Set();
    const hasFormatVersion = raw.formatVersion != null;
    if (hasFormatVersion && (typeof raw.formatVersion !== "number" || !Number.isInteger(raw.formatVersion) || raw.formatVersion < 1)) {
      throw new PersistenceError("INVALID_DATA", "Die gespeicherten Einstellungen besitzen keine gültige Formatversion.");
    }
    const rawFormatVersion = hasFormatVersion ? raw.formatVersion : 1;
    if (rawFormatVersion > 1) {
      throw new PersistenceError(
        "UNSUPPORTED_FORMAT",
        "Die gespeicherten Einstellungen stammen aus einer neueren FRECKA-Version und wurden nicht verändert."
      );
    }
    if (!hasFormatVersion) repairs.add("FORMAT_VERSION_ADDED");
    else if (rawFormatVersion !== 1) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Für diese ältere Einstellungsformatversion ist noch keine Migration verfügbar.");
    }

    const defaultCompany = defaults.company || {};
    const rawCompany = isPlainObject(raw.company) ? raw.company : {};
    if (!isPlainObject(raw.company)) repairs.add("COMPANY_DEFAULTED");
    const logoAreaSource = Array.isArray(raw.businessAreas) ? raw.businessAreas : defaults.businessAreas || [];
    const logoRegisterSource = Array.isArray(raw.logoAssets) ? raw.logoAssets : defaults.logoAssets || [];
    const logoAssets = normalizeLogoAssetRegister(logoRegisterSource, [
      Object.prototype.hasOwnProperty.call(rawCompany, "logo") ? rawCompany.logo : defaultCompany.logo,
      ...logoAreaSource.map(area => area?.logo)
    ]);
    if (!Array.isArray(raw.logoAssets)) repairs.add("LOGO_ASSET_REGISTER_DEFAULTED");
    if ([rawCompany.logo, ...logoAreaSource.map(area => area?.logo)].some(logo => isPlainObject(logo) && typeof logo.dataUrl === "string")) {
      repairs.add("LEGACY_LOGO_ASSET_REGISTERED");
    }
    const submittedCompanyName = stringValue(rawCompany.name, stringValue(defaultCompany.name)).trim();
    const submittedCompanyOwner = stringValue(rawCompany.owner).trim();
    const fallbackCompanyOwner = stringValue(defaultCompany.owner).trim();
    const identity = companyIdentity({
      name: submittedCompanyName,
      owner: submittedCompanyOwner || submittedCompanyName || fallbackCompanyOwner
    });
    if (!submittedCompanyOwner) repairs.add("COMPANY_OWNER_REPAIRED");
    if (submittedCompanyName && !identity.name) repairs.add("COMPANY_DUPLICATE_NAME_REMOVED");
    const company = {
      name: identity.name,
      owner: identity.owner,
      contactPerson: stringValue(rawCompany.contactPerson, stringValue(defaultCompany.contactPerson)),
      street: stringValue(rawCompany.street, stringValue(defaultCompany.street)),
      houseNumber: stringValue(rawCompany.houseNumber, stringValue(defaultCompany.houseNumber)),
      zip: stringValue(rawCompany.zip, stringValue(defaultCompany.zip)),
      city: stringValue(rawCompany.city, stringValue(defaultCompany.city)),
      country: stringValue(rawCompany.country, stringValue(defaultCompany.country, "Deutschland")),
      phone: stringValue(rawCompany.phone, stringValue(defaultCompany.phone)),
      email: stringValue(rawCompany.email, stringValue(defaultCompany.email)),
      website: stringValue(rawCompany.website, stringValue(defaultCompany.website)),
      taxNumber: stringValue(rawCompany.taxNumber, stringValue(defaultCompany.taxNumber)),
      vatId: stringValue(rawCompany.vatId, stringValue(defaultCompany.vatId)),
      logo: normalizeLogoReference(
        Object.prototype.hasOwnProperty.call(rawCompany, "logo") ? rawCompany.logo : defaultCompany.logo,
        logoAssets,
        "Unternehmenslogo"
      ),
      updatedAt: stableIso(rawCompany.updatedAt, raw.updatedAt || defaultCompany.updatedAt || defaults.updatedAt),
      defaultTaxRate: finiteNumber(rawCompany.defaultTaxRate, finiteNumber(defaultCompany.defaultTaxRate, 19)),
      useAsServiceLocation: booleanValue(rawCompany.useAsServiceLocation, defaultCompany.useAsServiceLocation !== false)
    };

    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    const defaultUserSource = Array.isArray(defaults.users) && defaults.users.length === 1
      ? defaults.users[0]
      : null;
    const defaultUser = normalizeV1User(defaultUserSource, safeTenantId, identity.owner, defaults.updatedAt);
    const rawUsers = Array.isArray(raw.users) ? raw.users : null;
    if (!rawUsers) repairs.add("USER_MODEL_DEFAULTED");
    else if (rawUsers.length > 1) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Diese Benutzerdaten benötigen eine neuere FRECKA-Version und wurden nicht verändert.");
    } else if (rawUsers.length !== 1) repairs.add("USER_COUNT_REPAIRED");
    const submittedUser = rawUsers?.length === 1 ? rawUsers[0] : null;
    if (Number.isInteger(submittedUser?.formatVersion) && submittedUser.formatVersion > constants.userFormatVersion) {
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Diese Benutzerdaten benötigen eine neuere FRECKA-Version und wurden nicht verändert.");
    }
    const user = normalizeV1User(submittedUser, safeTenantId, identity.owner, raw.updatedAt || defaultUser.createdAt);
    if (!isPlainObject(submittedUser)
      || submittedUser.formatVersion !== constants.userFormatVersion
      || nullableStringId(submittedUser.id) !== user.id
      || nullableStringId(submittedUser.tenantId) !== safeTenantId
      || trimmedString(submittedUser.displayName) !== user.displayName
      || submittedUser.active !== true
      || stableIso(submittedUser.createdAt, "") !== user.createdAt
      || stableIso(submittedUser.updatedAt, "") !== user.updatedAt) {
      repairs.add("USER_MODEL_REPAIRED");
    }
    const activeUserId = user.id;
    if (nullableStringId(raw.activeUserId) !== user.id) repairs.add("ACTIVE_USER_REPAIRED");

    const defaultLicense = normalizeLicenseReference(defaults.license, safeTenantId);
    const rawHasLicense = hasLicenseModelFields(raw.license);
    const license = normalizeLicenseReference(raw.license, safeTenantId, defaultLicense);
    if (!rawHasLicense) repairs.add("LICENSE_MODEL_DEFAULTED");
    else if (!sameSerializableValue(projectKnownFields(raw.license, license), license)) {
      repairs.add("LICENSE_MODEL_REPAIRED");
    }

    const tseSettings = normalizeTseSettings(raw.tseSettings);
    if (!isPlainObject(raw.tseSettings)) {
      repairs.add("TSE_SETTINGS_DEFAULTED");
    } else if (!sameSerializableValue(projectKnownFields(raw.tseSettings, tseSettings), tseSettings)
      || Object.keys(raw.tseSettings).some(key => !tseSettingsAllowedKeys.has(key))) {
      repairs.add("TSE_SETTINGS_REPAIRED");
    }

    const defaultAreaById = new Map((defaults.businessAreas || []).map(area => [area.id, area]));
    let areaSource = Array.isArray(raw.businessAreas) ? raw.businessAreas : defaults.businessAreas || [];
    if (!Array.isArray(raw.businessAreas)) repairs.add("BUSINESS_AREAS_DEFAULTED");
    const seenAreaIds = new Set();
    let businessAreas = areaSource.flatMap(entry => {
      if (!isPlainObject(entry) || !nullableStringId(entry.id) || seenAreaIds.has(entry.id)) {
        repairs.add("BUSINESS_AREA_REMOVED");
        return [];
      }
      seenAreaIds.add(entry.id);
      const fallback = defaultAreaById.get(entry.id) || {};
      return [{
        id: entry.id,
        features: businessAreaFeatures(entry.features),
        label: stringValue(entry.label, stringValue(fallback.label, "Geschäftsbereich")),
        visibleName: stringValue(entry.visibleName, stringValue(fallback.visibleName)),
        logoMode: ["company", "custom", "none"].includes(entry.logoMode) ? entry.logoMode : validLogoMode(fallback.logoMode),
        logo: normalizeLogoReference(
          Object.prototype.hasOwnProperty.call(entry, "logo") ? entry.logo : null,
          logoAssets,
          "Geschäftsbereichslogo"
        ),
        active: booleanValue(entry.active, fallback.active !== false),
        isDefault: booleanValue(entry.isDefault, fallback.isDefault === true),
        defaultServiceLocationId: nullableStringId(entry.defaultServiceLocationId)
      }];
    });
    if (!businessAreas.length) {
      repairs.add("BUSINESS_AREAS_RESTORED");
      businessAreas = cloneSafe(defaults.businessAreas || []);
    }
    if (!businessAreas.some(area => area.active)) {
      businessAreas[0].active = true;
      repairs.add("ACTIVE_BUSINESS_AREA_RESTORED");
    }
    const activeDefault = businessAreas.find(area => area.active && area.isDefault)
      || businessAreas.find(area => area.active && defaultAreaById.get(area.id)?.isDefault)
      || businessAreas.find(area => area.active);
    businessAreas.forEach(area => { area.isDefault = area.id === activeDefault?.id; });
    if (!areaSource.some(area => area?.active !== false && area?.isDefault === true) || areaSource.filter(area => area?.active !== false && area?.isDefault === true).length !== 1) {
      repairs.add("DEFAULT_BUSINESS_AREA_REPAIRED");
    }

    const treatmentTemplates = normalizeTreatmentTemplates(
      Array.isArray(raw.treatmentTemplates) ? raw.treatmentTemplates : [],
      businessAreas
    );

    const businessAreaIds = new Set(businessAreas.map(area => area.id));
    const defaultLocationById = new Map((defaults.serviceLocations || []).map(location => [location.id, location]));
    const locationSource = Array.isArray(raw.serviceLocations) ? raw.serviceLocations : defaults.serviceLocations || [];
    if (!Array.isArray(raw.serviceLocations)) repairs.add("SERVICE_LOCATIONS_DEFAULTED");
    const seenLocationIds = new Set();
    let serviceLocations = locationSource.flatMap(entry => {
      if (!isPlainObject(entry) || !nullableStringId(entry.id) || seenLocationIds.has(entry.id)) {
        repairs.add("SERVICE_LOCATION_REMOVED");
        return [];
      }
      seenLocationIds.add(entry.id);
      const fallback = defaultLocationById.get(entry.id) || {};
      const submittedAreaIds = Array.isArray(entry.businessAreaIds) ? entry.businessAreaIds : fallback.businessAreaIds || [];
      const normalizedAreaIds = uniqueStrings(submittedAreaIds).filter(id => businessAreaIds.has(id));
      if (normalizedAreaIds.length !== uniqueStrings(submittedAreaIds).length) repairs.add("SERVICE_LOCATION_ASSIGNMENTS_REPAIRED");
      return [{
        id: entry.id,
        name: stringValue(entry.name, stringValue(fallback.name, "Leistungsort")),
        addressMode: entry.addressMode === "own" || entry.addressMode === "company" ? entry.addressMode : (fallback.addressMode === "own" ? "own" : "company"),
        street: stringValue(entry.street, stringValue(fallback.street)),
        houseNumber: stringValue(entry.houseNumber, stringValue(fallback.houseNumber)),
        zip: stringValue(entry.zip, stringValue(fallback.zip)),
        city: stringValue(entry.city, stringValue(fallback.city)),
        phone: stringValue(entry.phone, stringValue(fallback.phone)),
        voucherNote: stringValue(entry.voucherNote, stringValue(fallback.voucherNote)),
        taxNumber: stringValue(entry.taxNumber, stringValue(fallback.taxNumber)),
        active: booleanValue(entry.active, fallback.active !== false),
        businessAreaIds: normalizedAreaIds
      }];
    });
    if (!serviceLocations.length && (defaults.serviceLocations || []).length) {
      repairs.add("SERVICE_LOCATIONS_RESTORED");
      serviceLocations = cloneSafe(defaults.serviceLocations).map(location => ({
        ...location,
        businessAreaIds: uniqueStrings(location.businessAreaIds).filter(id => businessAreaIds.has(id))
      }));
    }

    const usableLocationForArea = (location, areaId) => location.active !== false
      && location.businessAreaIds.includes(areaId)
      && (location.addressMode !== "company" || company.useAsServiceLocation !== false);
    businessAreas.forEach(area => {
      const currentDefault = serviceLocations.find(location => location.id === area.defaultServiceLocationId);
      if (currentDefault && usableLocationForArea(currentDefault, area.id)) return;
      const fallback = serviceLocations.find(location => usableLocationForArea(location, area.id)) || null;
      if (area.defaultServiceLocationId !== fallback?.id) repairs.add("DEFAULT_SERVICE_LOCATION_REPAIRED");
      area.defaultServiceLocationId = fallback?.id || null;
    });

    const defaultTaxSettings = defaults.taxSettings || {};
    const rawTaxSettings = isPlainObject(raw.taxSettings) ? raw.taxSettings : {};
    if (!isPlainObject(raw.taxSettings)) repairs.add("TAX_SETTINGS_DEFAULTED");
    const defaultRateById = new Map((defaultTaxSettings.rates || []).map(rate => [rate.id, rate]));
    const rawRates = Array.isArray(rawTaxSettings.rates) ? rawTaxSettings.rates : defaultTaxSettings.rates || [];
    const seenRateIds = new Set();
    let rates = rawRates.flatMap(entry => {
      if (!isPlainObject(entry) || !nullableStringId(entry.id) || seenRateIds.has(entry.id)) {
        repairs.add("TAX_RATE_REMOVED");
        return [];
      }
      const rate = finiteNumber(entry.rate, NaN);
      if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
        repairs.add("TAX_RATE_REMOVED");
        return [];
      }
      seenRateIds.add(entry.id);
      const fallback = defaultRateById.get(entry.id) || {};
      return [{ id: entry.id, rate, active: booleanValue(entry.active, fallback.active !== false) }];
    });
    if (!rates.length) {
      repairs.add("TAX_RATES_RESTORED");
      rates = cloneSafe(defaultTaxSettings.rates || [{ id: "tax-19", rate: 19, active: true }]);
    }
    if (!rates.some(rate => rate.active)) {
      rates[0].active = true;
      repairs.add("ACTIVE_TAX_RATE_RESTORED");
    }
    const requestedDefaultRate = finiteNumber(rawTaxSettings.defaultRate, finiteNumber(defaultTaxSettings.defaultRate, rates[0].rate));
    const defaultRate = rates.find(rate => rate.active && rate.rate === requestedDefaultRate)?.rate ?? rates.find(rate => rate.active).rate;
    if (defaultRate !== requestedDefaultRate) repairs.add("DEFAULT_TAX_RATE_REPAIRED");
    const taxSettings = {
      status: ["vat", "small-business", "undecided"].includes(rawTaxSettings.status) ? rawTaxSettings.status : stringValue(defaultTaxSettings.status, "undecided"),
      rates,
      defaultRate
    };
    company.defaultTaxRate = defaultRate;

    const defaultReceiptSettings = defaults.receiptSettings || {};
    const rawReceiptSettings = isPlainObject(raw.receiptSettings) ? raw.receiptSettings : {};
    if (!isPlainObject(raw.receiptSettings)) repairs.add("RECEIPT_SETTINGS_DEFAULTED");
    const receiptSettings = normalizeReceiptSettings(rawReceiptSettings, defaultReceiptSettings);

    const defaultPaymentById = new Map((defaults.paymentChoices || []).map(choice => [choice.id, choice]));
    const paymentSource = Array.isArray(raw.paymentChoices) ? raw.paymentChoices : defaults.paymentChoices || [];
    if (!Array.isArray(raw.paymentChoices)) repairs.add("PAYMENT_CHOICES_DEFAULTED");
    const seenPaymentIds = new Set();
    let paymentChoices = paymentSource.flatMap(entry => {
      if (!isPlainObject(entry) || !nullableStringId(entry.id) || seenPaymentIds.has(entry.id)) {
        repairs.add("PAYMENT_CHOICE_REMOVED");
        return [];
      }
      seenPaymentIds.add(entry.id);
      const fallback = defaultPaymentById.get(entry.id) || {};
      return [{
        id: entry.id,
        title: stringValue(entry.title, stringValue(fallback.title, entry.id)),
        icon: stringValue(entry.icon, stringValue(fallback.icon)),
        active: booleanValue(entry.active, fallback.active !== false)
      }];
    });
    if (!paymentChoices.length) {
      repairs.add("PAYMENT_CHOICES_RESTORED");
      paymentChoices = cloneSafe(defaults.paymentChoices || [{ id: "cash", title: "Bar", icon: "€", active: true }]);
    }
    if (!paymentChoices.some(choice => choice.id !== "voucher" && choice.active)) {
      let fallback = paymentChoices.find(choice => choice.id === "cash") || paymentChoices.find(choice => choice.id !== "voucher");
      if (!fallback) {
        const defaultNormalChoice = (defaults.paymentChoices || []).find(choice => choice.id !== "voucher");
        fallback = cloneSafe(defaultNormalChoice || { id: "cash", title: "Bar", icon: "€", active: true });
        fallback.active = true;
        paymentChoices.unshift(fallback);
      } else {
        fallback.active = true;
      }
      repairs.add("NORMAL_PAYMENT_CHOICE_RESTORED");
    }

    const rawSetupStatus = isPlainObject(raw.setup) ? raw.setup.status : null;
    const defaultSetupStatus = isPlainObject(defaults.setup) ? defaults.setup.status : "not-started";
    const setupStatus = setupStatuses.has(rawSetupStatus) ? rawSetupStatus : validSetupStatus(defaultSetupStatus);
    if (!setupStatuses.has(rawSetupStatus)) repairs.add("SETUP_STATUS_DEFAULTED");

    const defaultBackupReminder = normalizeBackupReminder(defaults.backupReminder, null, defaults.updatedAt || new Date().toISOString());
    const backupReminder = normalizeBackupReminder(raw.backupReminder, defaultBackupReminder, defaultBackupReminder.baselineAt);
    if (!isPlainObject(raw.backupReminder)) {
      repairs.add("BACKUP_REMINDER_DEFAULTED");
    } else if (!sameSerializableValue(raw.backupReminder, backupReminder)) {
      repairs.add("BACKUP_REMINDER_REPAIRED");
    }

    const normalizedKnownFields = {
        formatVersion: 1,
        tenantId: nullableStringId(expectedTenantId) || constants.tenantId,
        updatedAt: stringValue(raw.updatedAt),
        users: [user],
        activeUserId,
        license,
        tseSettings,
        logoAssets,
        company,
        serviceLocations,
        taxSettings,
        receiptSettings,
        paymentChoices,
        businessAreas,
        treatmentTemplates,
        backupReminder,
        setup: { status: setupStatus }
    };
    const mergedRecord = mergePreservingUnknown(raw, normalizedKnownFields);
    mergedRecord.license = license;
    return {
      record: stripExcludedData(mergedRecord),
      repairs: [...repairs]
    };
  }

  const legacyProfileRootKeys = new Set([
    "company", "taxSettings", "receiptSettings", "paymentChoices", "tseSettings", "license", "setup"
  ]);

  function canonicalSettingsFromLegacy(legacyInput, companyIdInput, expectedTenantId = constants.tenantId) {
    const legacy = cloneSafe(legacyInput);
    const companyId = nullableStringId(companyIdInput) || primaryCompanyIdForTenant(expectedTenantId);
    const profile = {
      formatVersion: constants.companyProfileFormatVersion,
      id: companyId,
      company: cloneSafe(legacy.company),
      taxSettings: cloneSafe(legacy.taxSettings),
      receiptSettings: cloneSafe(legacy.receiptSettings),
      paymentChoices: cloneSafe(legacy.paymentChoices),
      tseSettings: cloneSafe(legacy.tseSettings),
      license: cloneSafe(legacy.license),
      setup: cloneSafe(legacy.setup)
    };
    const result = {};
    Object.keys(legacy).forEach(key => {
      if (!legacyProfileRootKeys.has(key)) result[key] = cloneSafe(legacy[key]);
    });
    result.formatVersion = constants.settingsFormatVersion;
    result.tenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    result.companies = [profile];
    result.activeCompanyId = companyId;
    result.businessAreas = (Array.isArray(legacy.businessAreas) ? legacy.businessAreas : []).map(area => ({
      ...cloneSafe(area),
      companyId
    }));
    result.serviceLocations = (Array.isArray(legacy.serviceLocations) ? legacy.serviceLocations : []).map(location => ({
      ...cloneSafe(location),
      companyId
    }));
    return result;
  }

  function legacySettingsView(settingsInput) {
    const settings = cloneSafe(settingsInput);
    const profile = activeCompanyProfile(settings);
    const result = {};
    Object.keys(settings).forEach(key => {
      if (!["companies", "activeCompanyId"].includes(key)) result[key] = cloneSafe(settings[key]);
    });
    result.formatVersion = 1;
    legacyProfileRootKeys.forEach(key => { result[key] = cloneSafe(profile[key]); });
    return result;
  }

  function attachLegacySettingsAliases(settings) {
    if (!isPlainObject(settings) || settings.formatVersion !== constants.settingsFormatVersion) return settings;
    legacyProfileRootKeys.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(settings, key)) delete settings[key];
      Object.defineProperty(settings, key, {
        configurable: true,
        enumerable: false,
        get() { return activeCompanyProfile(settings)[key]; },
        set(value) { activeCompanyProfile(settings)[key] = value; }
      });
    });
    return settings;
  }

  function validateCompanySettingsReferences(settings) {
    if (!isPlainObject(settings) || settings.formatVersion !== constants.settingsFormatVersion) {
      throw new PersistenceError("COMPANY_PROFILE_INVALID", "Die Unternehmensprofile besitzen keine gültige Formatversion.");
    }
    if (!Array.isArray(settings.companies) || settings.companies.length < 1) {
      throw new PersistenceError("COMPANY_PROFILE_INVALID", "Es ist kein Unternehmensprofil verfügbar.");
    }
    const companyIds = new Set();
    const profileCodes = new Set();
    let legacyProfiles = 0;
    settings.companies.forEach((profile, index) => {
      const companyId = nullableStringId(profile?.id);
      if (!companyId || companyIds.has(companyId) || profile.formatVersion !== constants.companyProfileFormatVersion) {
        throw new PersistenceError("COMPANY_PROFILE_INVALID", "Ein Unternehmensprofil besitzt keine eindeutige stabile ID oder Formatversion.");
      }
      companyIds.add(companyId);
      if (profile.betaProductiveTest !== undefined) {
        const betaState = profile.betaProductiveTest;
        if (!isPlainObject(betaState)
          || betaState.formatVersion !== constants.betaProductiveTestFormatVersion
          || typeof betaState.enabled !== "boolean"
          || stableIso(betaState.updatedAt, "") !== betaState.updatedAt
          || Object.keys(betaState).some(key => !["formatVersion", "enabled", "updatedAt"].includes(key))) {
          throw new PersistenceError("COMPANY_BETA_TEST_STATE_INVALID", "Die lokale Beta-Testfreigabe ist ungültig und wurde nicht verwendet.");
        }
      }
      if (!isPlainObject(profile.company) || !isPlainObject(profile.taxSettings)
        || !isPlainObject(profile.receiptSettings) || !Array.isArray(profile.paymentChoices)
        || !isPlainObject(profile.tseSettings) || !isPlainObject(profile.license)
        || !isPlainObject(profile.setup)) {
        throw new PersistenceError("COMPANY_PROFILE_INVALID", "Ein Unternehmensprofil ist unvollständig.");
      }
      if (profile.voucherSettings !== undefined) {
        const configuration = normalizeVoucherSettings(profile.voucherSettings);
        if (configuration.businessAreaIds.some(id => !settings.businessAreas?.some(area => area.id === id && area.companyId === companyId))) {
          throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Die Gutschein-Einrichtung enthält einen fremden Geschäftsbereich.");
        }
      }
      const normalizedReceiptSettings = normalizeReceiptSettings(profile.receiptSettings, profile.receiptSettings);
      const numbering = normalizedReceiptSettings.numbering;
      if (numbering.mode === "legacy") {
        legacyProfiles += 1;
        if (index !== 0) {
          throw new PersistenceError("RECEIPT_PROFILE_CODE_REQUIRED", "Weitere Unternehmensprofile benötigen vor einem Belegabschluss ein explizites Profilkürzel.");
        }
      } else {
        if (profileCodes.has(numbering.profileCode)) {
          throw new PersistenceError("RECEIPT_PROFILE_CODE_DUPLICATE", "Das Profilkürzel wird bereits von einem anderen Unternehmensprofil verwendet.");
        }
        profileCodes.add(numbering.profileCode);
      }
    });
    if (legacyProfiles > 1) {
      throw new PersistenceError("RECEIPT_PROFILE_CODE_REQUIRED", "Nur das bestehende erste Unternehmensprofil darf den Übergangsmodus verwenden.");
    }
    if (!companyIds.has(settings.activeCompanyId)) {
      throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Das aktive Unternehmensprofil ist nicht eindeutig zugeordnet.");
    }
    const areas = Array.isArray(settings.businessAreas) ? settings.businessAreas : [];
    const locations = Array.isArray(settings.serviceLocations) ? settings.serviceLocations : [];
    const areaIds = new Set();
    areas.forEach(area => {
      if (!nullableStringId(area?.id) || areaIds.has(area.id) || !companyIds.has(area.companyId)) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Ein Geschäftsbereich besitzt eine ungültige Unternehmenszuordnung.");
      }
      areaIds.add(area.id);
    });
    const locationIds = new Set();
    locations.forEach(location => {
      if (!nullableStringId(location?.id) || locationIds.has(location.id) || !companyIds.has(location.companyId)) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Ein Leistungsort besitzt eine ungültige Unternehmenszuordnung.");
      }
      locationIds.add(location.id);
      uniqueStrings(location.businessAreaIds).forEach(areaId => {
        const area = areas.find(entry => entry.id === areaId);
        if (!area || area.companyId !== location.companyId) {
          throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Ein Leistungsort verweist auf einen profilfremden Geschäftsbereich.");
        }
      });
    });
    areas.forEach(area => {
      if (!area.defaultServiceLocationId) return;
      const location = locations.find(entry => entry.id === area.defaultServiceLocationId);
      if (!location || location.companyId !== area.companyId || !location.businessAreaIds.includes(area.id)) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Standard-Leistungsort gehört nicht zum Geschäftsbereichsprofil.");
      }
    });
    return settings;
  }

  function snapshotSettings(runtimeData, setupStatus = "not-started", tenantId = constants.tenantId) {
    const legacy = snapshotLegacySettings(runtimeData, setupStatus, tenantId);
    const declaredCompanyId = nullableStringId(runtimeData?.companySettings?.activeCompanyId)
      || nullableStringId(runtimeData?.activeCompanyId)
      || (Array.isArray(runtimeData?.companies) && runtimeData.companies.length === 1
        ? nullableStringId(runtimeData.companies[0]?.id) : null);
    const defaultCompanyId = primaryCompanyIdForTenant(tenantId);
    // PROTOTYPE_DATA carries the real installation's current profile ID. Test,
    // restore and migration callers can deliberately use another tenant
    // namespace; that namespace must never inherit local-default's ID.
    const runtimeCompanyId = tenantId === constants.tenantId
      ? declaredCompanyId || defaultCompanyId
      : defaultCompanyId;
    return attachLegacySettingsAliases(validateCompanySettingsReferences(stripExcludedData(
      canonicalSettingsFromLegacy(legacy, runtimeCompanyId, tenantId)
    )));
  }

  function normalizeSettingsRecord(rawRecord, defaultsInput, expectedTenantId = constants.tenantId) {
    if (!isPlainObject(defaultsInput)) {
      throw new PersistenceError("INVALID_DATA", "Die sicheren Standard-Einstellungen sind nicht verfügbar.");
    }
    const defaults = defaultsInput.formatVersion === constants.settingsFormatVersion
      ? stripExcludedData(cloneSafe(defaultsInput))
      : snapshotSettings(defaultsInput, "not-started", expectedTenantId);
    validateCompanySettingsReferences(defaults);
    const unsanitizedRaw = rawRecord == null ? defaults : cloneSafe(rawRecord);
    const raw = stripExcludedData(unsanitizedRaw);
    if (!isPlainObject(raw) || raw.formatVersion !== constants.settingsFormatVersion) {
      if (Number.isInteger(raw?.formatVersion) && raw.formatVersion > constants.settingsFormatVersion) {
        throw new PersistenceError("UNSUPPORTED_FORMAT", "Die gespeicherten Einstellungen stammen aus einer neueren FRECKA-Version und wurden nicht verändert.");
      }
      throw new PersistenceError("UNSUPPORTED_FORMAT", "Für diese ältere Einstellungsformatversion ist nur die kontrollierte Schema-8-Migration zulässig.");
    }
    validateCompanySettingsReferences(raw);
    if (raw.companies.length > 1) {
      const canonical = cloneSafe(raw);
      const defaultProfiles = new Map((defaults.companies || []).map(profile => [profile.id, profile]));
      canonical.companies = raw.companies.map(profile => {
        const fallbackProfile = defaultProfiles.get(profile.id) || profile;
        return mergePreservingUnknown(profile, {
          formatVersion: constants.companyProfileFormatVersion,
          id: profile.id,
          company: cloneSafe(profile.company),
          taxSettings: cloneSafe(profile.taxSettings),
          receiptSettings: normalizeReceiptSettings(profile.receiptSettings, fallbackProfile.receiptSettings),
          paymentChoices: cloneSafe(profile.paymentChoices),
          tseSettings: cloneSafe(profile.tseSettings),
          license: cloneSafe(profile.license),
          setup: cloneSafe(profile.setup)
        });
      });
      canonical.tenantId = nullableStringId(expectedTenantId) || constants.tenantId;
      const cleaned = stripExcludedData(canonical);
      validateCompanySettingsReferences(cleaned);
      return { record: attachLegacySettingsAliases(cleaned), repairs: [] };
    }
    const rawProfile = activeCompanyProfile(raw);
    const normalizedLegacy = normalizeLegacySettingsRecord(
      legacySettingsView(raw),
      legacySettingsView(defaults),
      expectedTenantId
    );
    const canonical = canonicalSettingsFromLegacy(normalizedLegacy.record, rawProfile.id, expectedTenantId);
    canonical.companies[0] = mergePreservingUnknown(rawProfile, canonical.companies[0]);
    canonical.companies[0].formatVersion = constants.companyProfileFormatVersion;
    canonical.companies[0].id = rawProfile.id;
    canonical.activeCompanyId = rawProfile.id;
    canonical.updatedAt = stringValue(raw.updatedAt, stringValue(defaults.updatedAt));
    const knownRootKeys = new Set(Object.keys(canonical));
    Object.keys(raw).forEach(key => {
      if (!knownRootKeys.has(key) && !legacyProfileRootKeys.has(key)) canonical[key] = cloneSafe(raw[key]);
    });
    const cleaned = stripExcludedData(canonical);
    validateCompanySettingsReferences(cleaned);
    const repairs = new Set(normalizedLegacy.repairs);
    const unsanitizedProfile = isPlainObject(unsanitizedRaw) && unsanitizedRaw.formatVersion === constants.settingsFormatVersion
      ? companyProfileById(unsanitizedRaw, unsanitizedRaw.activeCompanyId)
      : null;
    if (unsanitizedProfile && !sameSerializableValue(unsanitizedProfile.tseSettings, rawProfile.tseSettings)) {
      repairs.add("TSE_SETTINGS_REPAIRED");
    }
    return { record: attachLegacySettingsAliases(cleaned), repairs: [...repairs] };
  }

  function mergeActiveCompanySettings(settingsInput, runtimeData, setupStatus = "not-started", expectedTenantId = constants.tenantId) {
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    const current = normalizeSettingsRecord(settingsInput, settingsInput, safeTenantId).record;
    const activeId = current.activeCompanyId;
    const activeSnapshot = snapshotSettings(runtimeData, setupStatus, safeTenantId);
    const runtimeProfile = activeCompanyProfile(activeSnapshot);
    const next = stripExcludedData(cloneSafe(current));
    const profileIndex = next.companies.findIndex(profile => profile.id === activeId);
    if (profileIndex < 0) {
      throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Das aktive Unternehmensprofil ist nicht verfügbar.");
    }
    next.companies[profileIndex] = {
      ...cloneSafe(next.companies[profileIndex]),
      ...cloneSafe(runtimeProfile),
      id: activeId,
      formatVersion: constants.companyProfileFormatVersion
    };
    next.users = cloneSafe(activeSnapshot.users);
    next.activeUserId = activeSnapshot.activeUserId;
    next.logoAssets = normalizeLogoAssetRegister([
      ...(Array.isArray(current.logoAssets) ? current.logoAssets : []),
      ...(Array.isArray(activeSnapshot.logoAssets) ? activeSnapshot.logoAssets : [])
    ]);
    next.backupReminder = cloneSafe(activeSnapshot.backupReminder);
    next.businessAreas = [
      ...current.businessAreas.filter(area => area.companyId !== activeId).map(cloneSafe),
      ...activeSnapshot.businessAreas.map(area => ({ ...cloneSafe(area), companyId: activeId }))
    ];
    next.serviceLocations = [
      ...current.serviceLocations.filter(location => location.companyId !== activeId).map(cloneSafe),
      ...activeSnapshot.serviceLocations.map(location => ({ ...cloneSafe(location), companyId: activeId }))
    ];
    const previousActiveAreaIds = new Set(current.businessAreas
      .filter(area => area.companyId === activeId)
      .map(area => area.id));
    next.treatmentTemplates = [
      ...(Array.isArray(current.treatmentTemplates) ? current.treatmentTemplates : [])
        .filter(template => !previousActiveAreaIds.has(template.businessAreaId))
        .map(cloneSafe),
      ...(Array.isArray(activeSnapshot.treatmentTemplates) ? activeSnapshot.treatmentTemplates : []).map(cloneSafe)
    ];
    next.activeCompanyId = activeId;
    next.updatedAt = new Date().toISOString();
    return normalizeSettingsRecord(next, current, safeTenantId).record;
  }

  function normalizeReceiptProfileCode(value) {
    const code = trimmedString(value).toUpperCase();
    if (!receiptProfileCodePattern.test(code)) {
      throw new PersistenceError(
        "RECEIPT_PROFILE_CODE_REQUIRED",
        "Das Belegkürzel muss aus 2 bis 8 Großbuchstaben oder Ziffern bestehen und mit einem Buchstaben beginnen."
      );
    }
    return code;
  }

  function createCompanyProfileSettings(settingsInput, profileInput, expectedTenantId = constants.tenantId) {
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    const current = normalizeSettingsRecord(settingsInput, settingsInput, safeTenantId).record;
    const input = isPlainObject(profileInput) ? profileInput : {};
    const profileCode = normalizeReceiptProfileCode(input.profileCode);
    const existingCodes = new Set(current.companies.map(profile => profile.receiptSettings?.numbering?.profileCode).filter(Boolean));
    if (existingCodes.has(profileCode)) {
      throw new PersistenceError("RECEIPT_PROFILE_CODE_DUPLICATE", "Dieses Belegkürzel wird bereits von einem anderen Unternehmen verwendet.");
    }
    const installationDefaults = neutralCompanyDefaults;
    if (!installationDefaults?.receiptSettings || !installationDefaults?.paymentChoices || !installationDefaults?.taxSettings) {
      throw new PersistenceError("INVALID_DATA", "Die neutralen Unternehmensdefaults sind nicht verfügbar.");
    }
    const now = stableIso(input.createdAt, new Date().toISOString());
    const companyId = createOpaqueLocalId("company");
    const areaId = createOpaqueLocalId("area");
    const locationId = createOpaqueLocalId("location");
    const companyInput = isPlainObject(input.company) ? input.company : {};
    const owner = trimmedString(companyInput.owner);
    if (!owner) throw new PersistenceError("COMPANY_PROFILE_INVALID", "Bitte Unternehmer/in für das neue Unternehmen angeben.");
    const requiredAddress = [companyInput.street, companyInput.houseNumber, companyInput.zip, companyInput.city]
      .map(value => trimmedString(value));
    if (requiredAddress.some(value => !value)) {
      throw new PersistenceError("COMPANY_PROFILE_INVALID", "Bitte die vollständige Unternehmensanschrift angeben.");
    }
    const identity = companyIdentity({ name: trimmedString(companyInput.name), owner });
    const createdYear = now.slice(0, 4);
    const year = /^\d{4}$/.test(trimmedString(input.year))
      ? trimmedString(input.year)
      : /^\d{4}$/.test(createdYear) ? createdYear : String(new Date().getFullYear());
    const numbering = {
      formatVersion: constants.receiptNumberingFormatVersion,
      mode: "profile",
      profileCode,
      displayYear: year,
      startSequences: { receipt: 1, cancellation: 1, credit: 1 },
      nextSequences: { receipt: { [year]: 1 }, cancellation: {}, credit: {} }
    };
    const profile = {
      formatVersion: constants.companyProfileFormatVersion,
      id: companyId,
      company: {
        name: identity.name,
        owner: identity.owner,
        contactPerson: trimmedString(companyInput.contactPerson),
        street: requiredAddress[0],
        houseNumber: requiredAddress[1],
        zip: requiredAddress[2],
        city: requiredAddress[3],
        country: trimmedString(companyInput.country, "Deutschland"),
        phone: trimmedString(companyInput.phone),
        email: trimmedString(companyInput.email),
        website: trimmedString(companyInput.website),
        taxNumber: trimmedString(companyInput.taxNumber),
        vatId: trimmedString(companyInput.vatId),
        logo: null,
        updatedAt: now,
        defaultTaxRate: 19,
        useAsServiceLocation: true
      },
      taxSettings: {
        status: ["vat", "small-business", "undecided"].includes(input.taxStatus) ? input.taxStatus : "undecided",
        rates: cloneSafe(installationDefaults.taxSettings.rates),
        defaultRate: 19
      },
      receiptSettings: normalizeReceiptSettings({
        ...cloneSafe(installationDefaults.receiptSettings),
        yearPrefix: year,
        nextNumber: 1,
        numbering
      }, installationDefaults.receiptSettings),
      paymentChoices: cloneSafe(installationDefaults.paymentChoices),
      tseSettings: defaultTseSettings(),
      license: normalizeLicenseReference({
        formatVersion: constants.licenseFormatVersion,
        localTenantId: safeTenantId,
        licenseId: createOpaqueLocalId("license"),
        serverTenantId: null,
        productId: constants.licenseProductId,
        majorVersion: constants.licenseProductMajor,
        linkedAt: null
      }, safeTenantId),
      setup: { status: "not-started" }
    };
    const next = stripExcludedData(cloneSafe(current));
    next.companies.push(profile);
    next.activeCompanyId = companyId;
    next.businessAreas.push({
      id: areaId,
      companyId,
      label: "Geschäftsbereich",
      visibleName: "",
      logoMode: "company",
      logo: null,
      active: true,
      isDefault: true,
      defaultServiceLocationId: locationId,
      features: { prescriptionDocumentation: false }
    });
    next.serviceLocations.push({
      id: locationId,
      companyId,
      name: "Leistungsort",
      addressMode: "company",
      street: "",
      houseNumber: "",
      zip: "",
      city: "",
      phone: "",
      voucherNote: "",
      taxNumber: "",
      active: true,
      businessAreaIds: [areaId]
    });
    next.updatedAt = now;
    return normalizeSettingsRecord(next, current, safeTenantId).record;
  }

  function betaProductiveTestBuildAllowed(appBuildInput) {
    return constants.betaProductiveTestBuilds.includes(trimmedString(appBuildInput));
  }

  function companyProductiveStatus(settingsInput, companyIdInput, appBuildInput = "") {
    const companyId = nullableStringId(companyIdInput);
    const companies = Array.isArray(settingsInput?.companies) ? settingsInput.companies : [];
    const index = companies.findIndex(profile => profile?.id === companyId);
    const betaBuildAllowed = betaProductiveTestBuildAllowed(appBuildInput);
    if (index < 0) {
      return Object.freeze({
        code: "unknown",
        productive: false,
        regularProductive: false,
        betaProductiveTestAvailable: betaBuildAllowed,
        betaProductiveTestEnabled: false,
        betaProductiveTestEffective: false
      });
    }
    const primaryProfile = index === 0;
    const betaState = companies[index]?.betaProductiveTest;
    const betaEnabled = !primaryProfile
      && isPlainObject(betaState)
      && betaState.formatVersion === constants.betaProductiveTestFormatVersion
      && betaState.enabled === true;
    const betaEffective = betaEnabled && betaBuildAllowed;
    return Object.freeze({
      code: primaryProfile ? "primary_profile" : "activation_required",
      productive: primaryProfile || betaEffective,
      regularProductive: primaryProfile,
      betaProductiveTestAvailable: !primaryProfile && betaBuildAllowed,
      betaProductiveTestEnabled: betaEnabled,
      betaProductiveTestEffective: betaEffective
    });
  }

  function assertCompanyProductive(settingsInput, companyIdInput, appBuildInput = "") {
    const status = companyProductiveStatus(settingsInput, companyIdInput, appBuildInput);
    if (!status.productive) {
      throw new PersistenceError(
        "COMPANY_ACTIVATION_REQUIRED",
        "Für die produktive Nutzung dieses Unternehmens ist eine eigene Aktivierung erforderlich."
      );
    }
    return status;
  }

  function setCompanyBetaProductiveTest(settingsInput, companyIdInput, enabledInput, appBuildInput, updatedAtInput = new Date().toISOString()) {
    if (!betaProductiveTestBuildAllowed(appBuildInput)) {
      throw new PersistenceError(
        "COMPANY_BETA_TEST_BUILD_REQUIRED",
        "Die Beta-Testfreigabe ist in diesem FRECKA-Build nicht verfügbar."
      );
    }
    const safeTenantId = nullableStringId(settingsInput?.tenantId) || constants.tenantId;
    const current = normalizeSettingsRecord(settingsInput, settingsInput, safeTenantId).record;
    const companyId = nullableStringId(companyIdInput);
    const index = current.companies.findIndex(profile => profile.id === companyId);
    if (index <= 0) {
      throw new PersistenceError(
        "COMPANY_BETA_TEST_PROFILE_INVALID",
        "Die Beta-Testfreigabe ist ausschließlich für zusätzliche Unternehmensprofile vorgesehen."
      );
    }
    const updatedAt = stableIso(updatedAtInput, "");
    if (updatedAt === epochIso) {
      throw new PersistenceError("COMPANY_BETA_TEST_STATE_INVALID", "Der Zeitpunkt der Beta-Testfreigabe ist ungültig.");
    }
    const next = cloneSafe(current);
    next.companies[index].betaProductiveTest = {
      formatVersion: constants.betaProductiveTestFormatVersion,
      enabled: enabledInput === true,
      updatedAt
    };
    next.updatedAt = updatedAt;
    return normalizeSettingsRecord(next, current, safeTenantId).record;
  }

  function settingsWithoutBetaProductiveTest(settingsInput) {
    const settings = cloneSafe(settingsInput);
    if (Array.isArray(settings?.companies)) {
      settings.companies.forEach(profile => {
        if (isPlainObject(profile)) delete profile.betaProductiveTest;
      });
    }
    return settings;
  }

  function validateCompanyEntityReferences(settings, records) {
    validateCompanySettingsReferences(settings);
    const companyIds = new Set(settings.companies.map(profile => profile.id));
    const areaById = new Map(settings.businessAreas.map(area => [area.id, area]));
    const locationById = new Map(settings.serviceLocations.map(location => [location.id, location]));
    const receipts = Array.isArray(records.receipts?.receipts) ? records.receipts.receipts : [];
    const receiptById = new Map(receipts.map(receipt => [receipt.id, receipt]));
    const receiptsByNumber = new Map();
    receipts.forEach(receipt => {
      const number = receipt.number || receipt.receiptNumber;
      if (!receiptsByNumber.has(number)) receiptsByNumber.set(number, []);
      receiptsByNumber.get(number).push(receipt);
    });
    const resolveReceiptRelation = (referenceId, referenceNumber, companyId, label) => {
      const stableId = nullableStringId(referenceId);
      if (stableId) return receiptById.get(stableId) || null;
      const number = nullableStringId(referenceNumber);
      if (!number) return null;
      const matches = (receiptsByNumber.get(number) || []).filter(receipt => receipt.companyId === companyId);
      if (matches.length > 1) {
        throw new PersistenceError("RECEIPT_REFERENCE_AMBIGUOUS", `${label} ist innerhalb des Unternehmensprofils nicht eindeutig.`);
      }
      return matches[0] || null;
    };
    const assertEntity = (entity, kind) => {
      if (!companyIds.has(entity?.companyId)) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", `${kind} verweist auf ein unbekanntes Unternehmensprofil.`);
      }
      const areaId = nullableStringId(entity.businessAreaId)
        || nullableStringId(entity.businessAreaSnapshot?.id)
        || nullableStringId(entity.contextSnapshot?.businessArea?.id);
      if (areaId) {
        const area = areaById.get(areaId);
        if (area && area.companyId !== entity.companyId) {
          throw new PersistenceError("COMPANY_REFERENCE_INVALID", `${kind} verweist auf einen profilfremden Geschäftsbereich.`);
        }
      }
      const locationId = nullableStringId(entity.serviceLocationId)
        || nullableStringId(entity.serviceLocationSnapshot?.id)
        || nullableStringId(entity.contextSnapshot?.serviceLocation?.id);
      if (locationId) {
        const location = locationById.get(locationId);
        if (location && location.companyId !== entity.companyId) {
          throw new PersistenceError("COMPANY_REFERENCE_INVALID", `${kind} verweist auf einen profilfremden Leistungsort.`);
        }
      }
    };
    receipts.forEach(receipt => assertEntity(receipt, "Ein Beleg"));
    receipts.forEach(receipt => {
      const source = resolveReceiptRelation(
        receipt.references?.originalReceiptId || receipt.referenceId,
        receipt.references?.originalReceiptNumber || receipt.reference,
        receipt.companyId,
        "Die Ursprungsbelegreferenz"
      );
      if (source && source.companyId !== receipt.companyId) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Ein Korrekturbeleg gehört nicht zum Unternehmensprofil des Ursprungsbelegs.");
      }
      if (receipt.correctionSnapshot !== undefined) {
        if (!source || (source.receiptType || source.type) !== "receipt") {
          throw new PersistenceError("CORRECTION_HISTORY_UNSUPPORTED", "Der Ursprungsbeleg einer Rechnungskorrektur fehlt.");
        }
        receiptCorrectionAvailability(source, receipts);
      }
    });
    (records.vouchers?.vouchers || []).forEach(voucher => {
      assertEntity(voucher, "Ein Gutschein");
      const saleReference = nullableStringId(voucher.saleReceipt?.id)
        || nullableStringId(voucher.saleReceiptReference);
      const saleReceipt = resolveReceiptRelation(saleReference, voucher.saleReceipt?.number, voucher.companyId, "Die Gutschein-Verkaufsbelegreferenz");
      if (saleReceipt && saleReceipt.companyId !== voucher.companyId) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Ein Gutschein gehört nicht zum Unternehmensprofil seines Verkaufsbelegs.");
      }
      const redemptionReceiptIds = new Set((voucher.redemptionReceipts || []).map(entry => entry?.id).filter(Boolean));
      (voucher.redemptionReferences || []).forEach(reference => {
        const stable = redemptionReceiptIds.size === 1 ? [...redemptionReceiptIds][0] : null;
        const receipt = resolveReceiptRelation(stable, reference, voucher.companyId, "Die Gutschein-Einlösungsbelegreferenz");
        if (receipt && receipt.companyId !== voucher.companyId) {
          throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Eine Gutscheineinlösung gehört zu einem anderen Unternehmensprofil.");
        }
      });
    });
    (records.prescriptions?.prescriptions || []).forEach(entry => assertEntity(entry, "Ein Rezept"));
    (records.treatmentRecords?.treatmentRecords || []).forEach(entry => {
      assertEntity(entry, "Eine Behandlungsdokumentation");
      const receipt = receiptById.get(entry.receiptId);
      if (receipt && receipt.companyId !== entry.companyId) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Eine Behandlungsdokumentation gehört nicht zum Unternehmensprofil ihres Belegs.");
      }
    });
    return true;
  }

  function emptyStoreBundleRecord(name, tenantId, updatedAt = epochIso) {
    if (name === "catalog") return { formatVersion: constants.catalogFormatVersion, tenantId, updatedAt, categories: [], items: [], templateImports: [] };
    if (name === "customers") return { formatVersion: constants.customersFormatVersion, tenantId, updatedAt, customers: [] };
    if (name === "receipts") return { formatVersion: constants.receiptsFormatVersion, tenantId, updatedAt, receipts: [] };
    if (name === "vouchers") return { formatVersion: constants.vouchersFormatVersion, tenantId, updatedAt, vouchers: [] };
    if (name === "prescriptions") return emptyPrescriptionsRecord(tenantId);
    if (name === "treatmentRecords") return emptyTreatmentRecordsRecord(tenantId);
    return null;
  }

  function migrateSchema8StoreBundle(bundleInput, expectedTenantId = constants.tenantId, options = {}) {
    const bundle = cloneSerializable(bundleInput);
    const settingsInput = bundle.settings;
    if (!isPlainObject(settingsInput)) {
      throw new PersistenceError("SCHEMA_MIGRATION_INCOMPLETE", "Die Schema-8-Daten enthalten keine eindeutigen Einstellungen.");
    }
    const tenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    let settings;
    let changed = false;
    const migratesLegacySettings = settingsInput.formatVersion === 1;
    if (migratesLegacySettings) {
      const prepared = prepareHistoricalSettingsRecord(settingsInput, settingsInput, tenantId);
      if (!prepared.compatible || !prepared.record) {
        throw new PersistenceError("SCHEMA_MIGRATION_BLOCKED", "Der vorhandene Schema-8-Einstellungsstand kann nicht eindeutig migriert werden.");
      }
      settings = prepared.record;
      changed = true;
    } else {
      settings = normalizeSettingsRecord(settingsInput, settingsInput, tenantId).record;
    }
    const companyId = activeCompanyProfile(settings).id;
    const companyIds = new Set(settings.companies.map(profile => profile.id));
    const records = { settings };
    const missingStores = [];
    const mayInitializePreSchema8Stores = options.allowMissingLegacyStores === true;
    ["catalog", "customers", "receipts", "vouchers", "prescriptions", "treatmentRecords"].forEach(name => {
      if (!isPlainObject(bundle[name])) {
        if (migratesLegacySettings && !mayInitializePreSchema8Stores) {
          throw new PersistenceError(
            "SCHEMA_MIGRATION_INCOMPLETE",
            "Die lokale Schema-9-Migration wurde abgebrochen, weil der vorhandene Datenbestand unvollständig ist."
          );
        }
        records[name] = emptyStoreBundleRecord(name, tenantId, settings.updatedAt || epochIso);
        missingStores.push(name);
        if (migratesLegacySettings && mayInitializePreSchema8Stores) changed = true;
        return;
      }
      records[name] = cloneSerializable(bundle[name]);
    });
    const bind = (record, listKey) => {
      const list = Array.isArray(record[listKey]) ? record[listKey] : [];
      record[listKey] = list.map(entry => {
        if (!isPlainObject(entry)) throw new PersistenceError("SCHEMA_MIGRATION_BLOCKED", "Ein Fachdatensatz ist nicht eindeutig migrierbar.");
        if (nullableStringId(entry.companyId)) {
          if (!companyIds.has(entry.companyId)) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Ein vorhandener Fachdatensatz verweist auf ein anderes Unternehmensprofil.");
          return entry;
        }
        if (!migratesLegacySettings) {
          throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Ein Schema-9-Fachdatensatz besitzt keine Unternehmenszuordnung.");
        }
        changed = true;
        return { ...entry, companyId };
      });
    };
    bind(records.receipts, "receipts");
    bind(records.vouchers, "vouchers");
    bind(records.prescriptions, "prescriptions");
    bind(records.treatmentRecords, "treatmentRecords");
    validateCompanyEntityReferences(settings, records);
    return { records, changed, companyId, missingStores };
  }

  function migrateSchema8Snapshot(snapshotInput, expectedTenantId = constants.tenantId) {
    const snapshot = cloneSerializable(snapshotInput);
    if (!Number.isInteger(snapshot?.appDataSchemaVersion) || snapshot.appDataSchemaVersion > constants.databaseVersion) return snapshot;
    if (snapshot.appDataSchemaVersion === constants.databaseVersion) return snapshot;
    if (snapshot.appDataSchemaVersion < tenantSnapshotConstants.minimumReadableSchemaVersion) return snapshot;
    const migrated = migrateSchema8StoreBundle(snapshot.stores, expectedTenantId);
    snapshot.appDataSchemaVersion = constants.databaseVersion;
    snapshot.stores = migrated.records;
    return snapshot;
  }

  function mergePreservingUnknown(existing, next) {
    if (Array.isArray(next)) {
      if (!Array.isArray(existing)) return cloneSafe(next);
      const identity = entry => {
        if (!isPlainObject(entry)) return null;
        if (nullableStringId(entry.id)) return `${nullableStringId(entry.businessAreaId) || ""}\u0000${entry.id}`;
        if (nullableStringId(entry.templateId) && nullableStringId(entry.businessAreaId)) return `${entry.businessAreaId}\u0000${entry.templateId}`;
        return null;
      };
      const keyed = next.every(entry => identity(entry));
      if (!keyed) return cloneSafe(next);
      const existingById = new Map(existing.filter(entry => identity(entry)).map(entry => [identity(entry), entry]));
      return next.map(entry => mergePreservingUnknown(existingById.get(identity(entry)), entry));
    }
    if (!isPlainObject(next)) return cloneSafe(next);
    const result = isPlainObject(existing) ? cloneSafe(existing) : {};
    Object.keys(next).forEach(key => {
      if (dangerousKeys.has(key) || sensitiveKeyPattern.test(key)) return;
      result[key] = mergePreservingUnknown(isPlainObject(existing) || Array.isArray(existing) ? existing[key] : undefined, next[key]);
    });
    return result;
  }

  function sortedSerializable(value) {
    if (Array.isArray(value)) return value.map(sortedSerializable);
    if (!isPlainObject(value)) return value;
    return Object.keys(value).sort().reduce((result, key) => {
      result[key] = sortedSerializable(value[key]);
      return result;
    }, {});
  }

  function sameSerializableValue(left, right) {
    return JSON.stringify(sortedSerializable(left)) === JSON.stringify(sortedSerializable(right));
  }

  function projectKnownFields(source, shape) {
    if (Array.isArray(shape)) {
      const sourceArray = Array.isArray(source) ? source : [];
      if (sourceArray.length !== shape.length) return sourceArray;
      return shape.map((entry, index) => projectKnownFields(sourceArray[index], entry));
    }
    if (!isPlainObject(shape)) return source;
    const sourceObject = isPlainObject(source) ? source : {};
    return Object.keys(shape).reduce((result, key) => {
      result[key] = projectKnownFields(sourceObject[key], shape[key]);
      return result;
    }, {});
  }

  function catalogValidationView(record) {
    const view = cloneSafe(record);
    (view?.templateImports || []).forEach(entry => {
      delete entry.status;
      delete entry.needsReviewCount;
    });
    return view;
  }

  function assertSnapshotRecord(result, rawRecord, label, sanitizer, validationView = value => value) {
    const normalizedView = validationView(result.record);
    const rawView = validationView(rawRecord);
    const knownRawFields = projectKnownFields(rawView, normalizedView);
    const sanitizedRaw = sanitizer(rawRecord);
    if (result.repairs.length
      || !sameSerializableValue(normalizedView, knownRawFields)
      || !sameSerializableValue(rawRecord, sanitizedRaw)) {
      throw new PersistenceError(
        "BACKUP_VALIDATION_FAILED",
        `${label} sind unvollständig oder widersprüchlich. Die Sicherung wurde nicht eingespielt.`,
        null,
        {
          invariant: "SNAPSHOT_RECORD_NORMALIZATION_REQUIRED",
          store: label,
          repairs: [...result.repairs],
          findings: (cloneSafe(result.diagnostics) || []).slice(0, 20),
          findingsTruncated: Math.max(0, (Array.isArray(result.diagnostics) ? result.diagnostics.length : 0) - 20)
        }
      );
    }
    return sanitizer(mergePreservingUnknown(rawRecord, result.record));
  }

  function validateTenantSnapshot(snapshotInput, expectedTenantId = constants.tenantId) {
    let snapshot;
    try {
      snapshot = cloneSerializable(snapshotInput);
    } catch (cause) {
      throw new PersistenceError("BACKUP_VALIDATION_FAILED", "Die Sicherungsdaten konnten nicht gelesen werden.", cause);
    }
    if (!isPlainObject(snapshot)
      || snapshot.backupFormat !== tenantSnapshotConstants.backupFormat
      || snapshot.backupFormatVersion !== tenantSnapshotConstants.backupFormatVersion) {
      throw new PersistenceError("BACKUP_FORMAT_UNSUPPORTED", "Diese Sicherungsdatei besitzt kein unterstütztes FRECKA-Format.");
    }
    if (!Number.isInteger(snapshot.appDataSchemaVersion)
      || snapshot.appDataSchemaVersion < tenantSnapshotConstants.minimumReadableSchemaVersion
      || snapshot.appDataSchemaVersion > constants.databaseVersion) {
      throw new PersistenceError(
        "BACKUP_SCHEMA_UNSUPPORTED",
        snapshot.appDataSchemaVersion > constants.databaseVersion
          ? "Diese Sicherung stammt aus einer neueren FRECKA-Version. Bitte zuerst FRECKA aktualisieren."
          : "Für diese ältere Sicherung ist noch keine Datenmigration verfügbar."
      );
    }
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    if (nullableStringId(snapshot.tenantId) !== safeTenantId) {
      throw new PersistenceError("BACKUP_TENANT_MISMATCH", "Diese Sicherung gehört zu einer anderen FRECKA-Instanz.");
    }
    if (stableIso(snapshot.createdAt, "") !== snapshot.createdAt) {
      throw new PersistenceError("BACKUP_VALIDATION_FAILED", "Die Sicherung enthält keinen gültigen Erstellungszeitpunkt.");
    }
    // Only known pre-prescription schemas may omit this store. Never repair a partial schema-7 backup.
    if (snapshot.appDataSchemaVersion < 7 && isPlainObject(snapshot.stores)
      && !Object.prototype.hasOwnProperty.call(snapshot.stores, "prescriptions")) {
      snapshot.stores.prescriptions = emptyPrescriptionsRecord(safeTenantId);
    }
    // Schema 8 introduced a new, empty-by-definition treatment aggregate. Historical backups are never reconstructed.
    if (snapshot.appDataSchemaVersion < 8 && isPlainObject(snapshot.stores)
      && !Object.prototype.hasOwnProperty.call(snapshot.stores, "treatmentRecords")) {
      snapshot.stores.treatmentRecords = emptyTreatmentRecordsRecord(safeTenantId);
    }
    if (!isPlainObject(snapshot.stores)
      || tenantSnapshotConstants.storeKeys.some(key => !isPlainObject(snapshot.stores[key]))) {
      throw new PersistenceError("BACKUP_INCOMPLETE", "Die Sicherung ist unvollständig. Es fehlen lokale FRECKA-Daten.");
    }
    if (snapshot.appDataSchemaVersion < constants.databaseVersion) {
      snapshot = migrateSchema8Snapshot(snapshot, safeTenantId);
    }
    if (!isPlainObject(snapshot.stores)
      || tenantSnapshotConstants.storeKeys.some(key => !isPlainObject(snapshot.stores[key]))) {
      throw new PersistenceError("BACKUP_INCOMPLETE", "Die Sicherung ist unvollständig. Es fehlen lokale FRECKA-Daten.");
    }
    tenantSnapshotConstants.storeKeys.forEach(key => {
      if (nullableStringId(snapshot.stores[key].tenantId) !== safeTenantId) {
        throw new PersistenceError("BACKUP_TENANT_MISMATCH", "Die Sicherung enthält Daten einer anderen FRECKA-Instanz.");
      }
    });

    const preparedSettings = snapshot.stores.settings.formatVersion === constants.settingsFormatVersion
      ? null
      : prepareHistoricalSettingsRecord(snapshot.stores.settings, snapshot.stores.settings, safeTenantId);
    const settingsInput = settingsWithoutBetaProductiveTest(settingsWithReceiptNumberingModel(preparedSettings?.compatible
      ? preparedSettings.record
      : snapshot.stores.settings));
    const settings = assertSnapshotRecord(
      normalizeSettingsRecord(settingsInput, settingsInput, safeTenantId),
      settingsInput,
      "Die Einstellungen",
      stripExcludedData
    );
    attachLegacySettingsAliases(settings);
    const catalog = assertSnapshotRecord(
      normalizeCatalogRecord(snapshot.stores.catalog, snapshot.stores.catalog, settings.businessAreas, safeTenantId),
      snapshot.stores.catalog,
      "Die Katalogdaten",
      stripExcludedCatalogData,
      catalogValidationView
    );
    const customers = assertSnapshotRecord(
      normalizeCustomersRecord(snapshot.stores.customers, snapshot.stores.customers, safeTenantId),
      snapshot.stores.customers,
      "Die Kundendaten",
      stripExcludedCustomersData
    );
    const receipts = assertSnapshotRecord(
      normalizeReceiptsRecord(snapshot.stores.receipts, snapshot.stores.receipts, safeTenantId),
      snapshot.stores.receipts,
      "Die Belegdaten",
      stripExcludedReceiptsData
    );
    const vouchers = assertSnapshotRecord(
      normalizeVouchersRecord(snapshot.stores.vouchers, snapshot.stores.vouchers, safeTenantId),
      snapshot.stores.vouchers,
      "Die Gutscheindaten",
      stripExcludedVouchersData
    );

    const prescriptions = normalizePrescriptionsRecord(snapshot.stores.prescriptions, safeTenantId).record;
    validatePrescriptionReferences(prescriptions, customers.customers, settings.businessAreas, catalog.items);
    validatePrescriptionAssignments(receipts.receipts, prescriptions.prescriptions);
    const treatmentRecords = normalizeTreatmentRecordsRecord(snapshot.stores.treatmentRecords, safeTenantId).record;
    validateTreatmentRecordReferences(
      treatmentRecords,
      settings,
      customers.customers,
      receipts.receipts,
      prescriptions.prescriptions
    );
    validateCompanyEntityReferences(settings, { receipts, vouchers, prescriptions, treatmentRecords });

    assertUniqueVoucherSources(vouchers.vouchers);
    validateVoucherReceiptInvariant(receipts, vouchers);
    const receiptByNumber = new Map(receipts.receipts.map(receipt => [receipt.number, receipt]));
    const receiptById = new Map(receipts.receipts.map(receipt => [receipt.id, receipt]));
    const customerIds = new Set(customers.customers.map(customer => customer.id));
    const requireReceipt = (reference, message, receipt, invariant) => {
      if (reference && !receiptByNumber.has(reference) && !receiptById.has(reference)) {
        throw new PersistenceError("BACKUP_REFERENCE_INVALID", message, null, {
          invariant,
          receipts: [diagnosticReceiptView(receipt)],
          missingReference: reference
        });
      }
    };

    receipts.receipts.forEach(receipt => {
      requireReceipt(
        receipt.references?.originalReceiptId || receipt.reference,
        `Der Beleg ${receipt.number} verweist auf einen nicht enthaltenen Ursprungsbeleg.`,
        receipt,
        "RECEIPT_SOURCE_REFERENCE_ORPHANED"
      );
      (receipt.references?.correctionIds || []).forEach(reference => {
        requireReceipt(
          reference,
          `Der Beleg ${receipt.number} enthält eine ungültige stabile Korrekturreferenz.`,
          receipt,
          "RECEIPT_CORRECTION_REFERENCE_ORPHANED"
        );
      });
      (receipt.references?.correctionNumbers || []).forEach(reference => {
        requireReceipt(
          reference,
          `Der Beleg ${receipt.number} enthält eine ungültige Korrekturreferenz.`,
          receipt,
          "RECEIPT_CORRECTION_REFERENCE_ORPHANED"
        );
      });
      if (receipt.customerId && !customerIds.has(receipt.customerId) && !receipt.customerSnapshot) {
        throw new PersistenceError(
          "BACKUP_REFERENCE_INVALID",
          `Der Beleg ${receipt.number} enthält keine nachvollziehbaren Kundendaten.`,
          null,
          { invariant: "RECEIPT_CUSTOMER_REFERENCE_UNRESOLVED", receipts: [diagnosticReceiptView(receipt)] }
        );
      }
    });

    vouchers.vouchers.forEach(voucher => {
      if (voucher.customerId && !customerIds.has(voucher.customerId) && !voucher.customerSnapshot) {
        throw new PersistenceError(
          "BACKUP_REFERENCE_INVALID",
          `Der Gutschein ${voucher.code} enthält keine nachvollziehbaren Kundendaten.`,
          null,
          { invariant: "VOUCHER_CUSTOMER_REFERENCE_UNRESOLVED", vouchers: [diagnosticVoucherView(voucher)] }
        );
      }
      if (!voucher.history.length || voucher.history[0].type !== "sold") {
        throw new PersistenceError(
          "BACKUP_VOUCHER_HISTORY_INVALID",
          `Die Historie des Gutscheins ${voucher.code} beginnt nicht mit dem Verkauf.`,
          null,
          voucherHistoryDiagnostic("VOUCHER_HISTORY_SALE_ENTRY_MISSING", voucher, voucher.history.slice(0, 1))
        );
      }
      const historyIds = new Set();
      let expectedBalanceCents = voucher.issuedValueCents;
      voucher.history.forEach((entry, index) => {
        if (historyIds.has(entry.id)) {
          throw new PersistenceError(
            "BACKUP_VOUCHER_HISTORY_INVALID",
            `Die Historie des Gutscheins ${voucher.code} enthält einen doppelten Eintrag.`,
            null,
            voucherHistoryDiagnostic("VOUCHER_HISTORY_ENTRY_DUPLICATE", voucher, [entry])
          );
        }
        historyIds.add(entry.id);
        if (index === 0) {
          if (entry.amountCents !== voucher.issuedValueCents || entry.balanceAfterCents !== voucher.issuedValueCents) {
            throw new PersistenceError(
              "BACKUP_VOUCHER_HISTORY_INVALID",
              `Der Verkaufseintrag des Gutscheins ${voucher.code} besitzt widersprüchliche Werte.`,
              null,
              voucherHistoryDiagnostic("VOUCHER_HISTORY_SALE_VALUES_INVALID", voucher, [entry])
            );
          }
          return;
        }
        if (entry.type === "sold") {
          throw new PersistenceError(
            "BACKUP_VOUCHER_HISTORY_INVALID",
            `Die Historie des Gutscheins ${voucher.code} enthält mehr als einen Verkauf.`,
            null,
            voucherHistoryDiagnostic("VOUCHER_HISTORY_MULTIPLE_SALE_ENTRIES", voucher, [entry])
          );
        }
        if (["partial_redemption", "full_redemption", "cancelled"].includes(entry.type)) {
          expectedBalanceCents -= entry.amountCents;
        } else if (entry.type === "credit") {
          expectedBalanceCents += entry.amountCents;
        } else {
          expectedBalanceCents = entry.balanceAfterCents;
        }
        if (expectedBalanceCents < 0
          || expectedBalanceCents > voucher.issuedValueCents
          || entry.balanceAfterCents !== expectedBalanceCents
          || (entry.type === "partial_redemption" && expectedBalanceCents === 0)
          || (["full_redemption", "cancelled"].includes(entry.type) && expectedBalanceCents !== 0)) {
          throw new PersistenceError(
            "BACKUP_VOUCHER_HISTORY_INVALID",
            `Die Historie des Gutscheins ${voucher.code} enthält einen widersprüchlichen Restwert.`,
            null,
            voucherHistoryDiagnostic("VOUCHER_HISTORY_BALANCE_INVALID", voucher, [entry])
          );
        }
      });
      if (voucher.currentValueCents !== voucher.history.at(-1).balanceAfterCents) {
        throw new PersistenceError(
          "BACKUP_VOUCHER_HISTORY_INVALID",
          `Der Restwert des Gutscheins ${voucher.code} stimmt nicht mit seiner Historie überein.`,
          null,
          voucherHistoryDiagnostic("VOUCHER_CURRENT_BALANCE_HISTORY_MISMATCH", voucher, voucher.history.slice(-1))
        );
      }
    });

    settings.companies.forEach(profile => {
      const numbering = normalizeReceiptSettings(profile.receiptSettings, profile.receiptSettings).numbering;
      receiptNumberTypes.forEach(type => {
        const configured = numbering.nextSequences[type] || {};
        const years = new Set(Object.keys(configured));
        receipts.receipts.forEach(receipt => {
          if (receipt.companyId !== profile.id || receipt.receiptType !== type) return;
          const completedYear = receiptNumberYear(receipt.completedAt, receipt.date);
          if (receiptNumberPattern(numbering, type, completedYear).test(String(receipt.number || ""))) years.add(completedYear);
        });
        years.forEach(year => {
          const highestSequence = receipts.receipts.reduce((highest, receipt) => {
            if (receipt.companyId !== profile.id || receipt.receiptType !== type) return highest;
            const match = String(receipt.number || "").match(receiptNumberPattern(numbering, type, year));
            return match ? Math.max(highest, Number(match[1])) : highest;
          }, 0);
          const nextSequence = configured[year];
          // Historische ST-/GS-Nummern des Übergangsprofils besaßen bislang
          // keinen gespeicherten Zähler. Dort ist der profilgebundene Scan beim
          // ersten Folgeabschluss die sichere, abwärtskompatible Quelle.
          if (numbering.mode === "legacy" && type !== "receipt" && nextSequence == null) return;
          if (!Number.isInteger(nextSequence) || nextSequence <= highestSequence) {
            throw new PersistenceError(
              "BACKUP_NUMBER_SEQUENCE_INVALID",
              "Der Belegnummernstand der Sicherung würde eine Nummernkollision verursachen.",
              null,
              {
                invariant: "RECEIPT_NUMBER_SEQUENCE_COLLISION",
                companyId: profile.id,
                receiptType: type,
                yearPrefix: year,
                nextNumber: nextSequence ?? null,
                highestStoredSequence: highestSequence
              }
            );
          }
        });
      });
    });

    const profile = activeCompanyProfile(settings);

    const normalizedSnapshot = {
      backupFormat: tenantSnapshotConstants.backupFormat,
      backupFormatVersion: tenantSnapshotConstants.backupFormatVersion,
      appDataSchemaVersion: constants.databaseVersion,
      tenantId: safeTenantId,
      createdAt: snapshot.createdAt,
      app: {
        version: trimmedString(snapshot.app?.version, tenantSnapshotConstants.appVersion),
        build: trimmedString(snapshot.app?.build)
      },
      stores: { settings, catalog, customers, receipts, vouchers, prescriptions, treatmentRecords }
    };
    const identity = companyIdentity(profile.company);
    return {
      snapshot: normalizedSnapshot,
      summary: {
        createdAt: normalizedSnapshot.createdAt,
        companyProfiles: settings.companies.map(entry => companyIdentity(entry.company)),
        companyName: identity.name,
        companyOwner: identity.owner,
        businessAreas: settings.businessAreas.length,
        serviceLocations: settings.serviceLocations.length,
        categories: catalog.categories.length,
        catalogItems: catalog.items.length,
        customers: customers.customers.length,
        receipts: receipts.receipts.length,
        vouchers: vouchers.vouchers.length,
        prescriptions: prescriptions.prescriptions.length,
        treatmentRecords: treatmentRecords.treatmentRecords.length
      }
    };
  }

  function historicalRepairTechnicalFinding(code, invariant, details = {}) {
    return cloneSafe({ code, invariant, ...details });
  }

  function prepareHistoricalDemoVoucherReceiptRepair(snapshotInput, canonicalRecordsInput, expectedTenantId = constants.tenantId) {
    const safeTenantId = nullableStringId(expectedTenantId) || constants.tenantId;
    const candidate = cloneSerializable(snapshotInput);
    const canonicalRecords = isPlainObject(canonicalRecordsInput) ? canonicalRecordsInput : {};
    const rawReceipts = Array.isArray(candidate?.stores?.receipts?.receipts) ? candidate.stores.receipts.receipts : null;
    const rawVouchers = Array.isArray(candidate?.stores?.vouchers?.vouchers) ? candidate.stores.vouchers.vouchers : null;
    const canonicalReceipts = Array.isArray(canonicalRecords.receipts?.receipts) ? canonicalRecords.receipts.receipts : null;
    const canonicalVouchers = Array.isArray(canonicalRecords.vouchers?.vouchers) ? canonicalRecords.vouchers.vouchers : null;
    const cases = [];
    const blockedFindings = [];
    const additions = [];
    const inspection = inspectVoucherReceiptInvariant(rawReceipts, rawVouchers);
    const allowedByReceiptId = new Map(historicalDemoVoucherReceiptRepairConstants.cases.map(entry => [entry.receiptId, entry]));
    const allowedByReceiptNumber = new Map(historicalDemoVoucherReceiptRepairConstants.cases.map(entry => [entry.receiptNumber, entry]));

    if (!rawReceipts || !rawVouchers) {
      blockedFindings.push(historicalRepairTechnicalFinding(
        "HISTORICAL_DEMO_REPAIR_INPUT_INCOMPLETE",
        "TENANT_RECEIPT_OR_VOUCHER_STORE_INCOMPLETE"
      ));
    }
    if (!canonicalReceipts || !canonicalVouchers) {
      blockedFindings.push(historicalRepairTechnicalFinding(
        "HISTORICAL_DEMO_REPAIR_CANONICAL_INPUT_INCOMPLETE",
        "CANONICAL_DEMO_SOURCE_INCOMPLETE"
      ));
    }

    const receipts = rawReceipts || [];
    const vouchers = rawVouchers || [];
    const seedReceipts = canonicalReceipts || [];
    const seedVouchers = canonicalVouchers || [];
    const receiptMatchesById = value => receipts.filter(receipt => nullableStringId(receipt?.id) === value);
    const receiptMatchesByNumber = value => receipts.filter(receipt => trimmedString(receipt?.number) === value);
    const voucherMatchesByReference = value => vouchers.filter(voucher => nullableStringId(voucher?.reference) === value);
    const canonicalReceiptMatchesById = value => seedReceipts.filter(receipt => nullableStringId(receipt?.id) === value);
    const canonicalReceiptMatchesByNumber = value => seedReceipts.filter(receipt => trimmedString(receipt?.number) === value);
    const canonicalVoucherMatches = entry => seedVouchers.filter(voucher => (
      nullableStringId(voucher?.reference) === entry.voucherReference
      && trimmedString(voucher?.code) === entry.voucherCode
    ));

    const claims = new Map();
    vouchers.forEach(voucher => {
      const saleReceipt = isPlainObject(voucher?.saleReceipt) ? voucher.saleReceipt : {};
      [nullableStringId(saleReceipt.id), trimmedString(saleReceipt.number)].filter(Boolean).forEach(identity => {
        const claimList = claims.get(identity) || [];
        claimList.push(nullableStringId(voucher?.reference));
        claims.set(identity, claimList);
      });
    });

    historicalDemoVoucherReceiptRepairConstants.cases.forEach(entry => {
      const caseFindings = [];
      const canonicalById = canonicalReceiptMatchesById(entry.receiptId);
      const canonicalByNumber = canonicalReceiptMatchesByNumber(entry.receiptNumber);
      const canonicalVoucher = canonicalVoucherMatches(entry);
      const currentById = receiptMatchesById(entry.receiptId);
      const currentByNumber = receiptMatchesByNumber(entry.receiptNumber);
      const currentVouchers = voucherMatchesByReference(entry.voucherReference);
      const claimedReferences = new Set([
        ...(claims.get(entry.receiptId) || []),
        ...(claims.get(entry.receiptNumber) || [])
      ].filter(Boolean));
      let status = "blocked";

      if (canonicalById.length !== 1
        || canonicalByNumber.length !== 1
        || canonicalById[0] !== canonicalByNumber[0]
        || canonicalVoucher.length !== 1) {
        caseFindings.push("CANONICAL_DEMO_MAPPING_AMBIGUOUS");
      } else {
        const canonicalReceipt = canonicalById[0];
        const canonicalVoucherRecord = canonicalVoucher[0];
        const canonicalSaleReceipt = isPlainObject(canonicalVoucherRecord.saleReceipt) ? canonicalVoucherRecord.saleReceipt : {};
        if (canonicalReceipt.receiptKind !== "voucher-sale"
          || nullableStringId(canonicalReceipt.voucherReference) !== entry.voucherReference
          || nullableStringId(canonicalVoucherRecord.saleReceiptReference) !== entry.receiptId
          || nullableStringId(canonicalSaleReceipt.id) !== entry.receiptId
          || trimmedString(canonicalSaleReceipt.number) !== entry.receiptNumber) {
          caseFindings.push("CANONICAL_DEMO_MAPPING_INVALID");
        }
      }

      if (currentVouchers.length !== 1) {
        caseFindings.push(currentVouchers.length ? "VOUCHER_REFERENCE_DUPLICATE" : "VOUCHER_MISSING");
      } else {
        const voucher = currentVouchers[0];
        const saleReceipt = isPlainObject(voucher.saleReceipt) ? voucher.saleReceipt : {};
        if (trimmedString(voucher.code) !== entry.voucherCode
          || nullableStringId(voucher.saleReceiptReference) !== entry.receiptId
          || nullableStringId(saleReceipt.id) !== entry.receiptId
          || trimmedString(saleReceipt.number) !== entry.receiptNumber) {
          caseFindings.push("VOUCHER_CANONICAL_REFERENCE_MISMATCH");
        }
      }
      if (claimedReferences.size > 1) caseFindings.push("VOUCHER_RECEIPT_MULTIPLE_CLAIMS");

      if (currentById.length > 1) caseFindings.push("RECEIPT_ID_DUPLICATE");
      if (currentByNumber.length > 1) caseFindings.push("RECEIPT_NUMBER_DUPLICATE");
      if (!caseFindings.length) {
        if (!currentById.length && !currentByNumber.length) {
          status = "missing";
          additions.push(cloneSafe(canonicalById[0]));
        } else if (currentById.length !== 1 || currentByNumber.length !== 1 || currentById[0] !== currentByNumber[0]) {
          caseFindings.push("RECEIPT_ID_OR_NUMBER_COLLISION");
        } else if (!sameSerializableValue(currentById[0], canonicalById[0])) {
          caseFindings.push("RECEIPT_CANONICAL_DATA_MISMATCH");
        } else {
          status = "correct";
        }
      }

      caseFindings.forEach(invariant => {
        blockedFindings.push(historicalRepairTechnicalFinding(
          "HISTORICAL_DEMO_REPAIR_BLOCKED",
          invariant,
          { receiptId: entry.receiptId, receiptNumber: entry.receiptNumber, voucherReference: entry.voucherReference }
        ));
      });
      cases.push({
        receiptId: entry.receiptId,
        receiptNumber: entry.receiptNumber,
        voucherReference: entry.voucherReference,
        voucherCode: entry.voucherCode,
        status: caseFindings.length ? "blocked" : status,
        findings: caseFindings
      });
    });

    inspection.findings.forEach(finding => {
      const diagnostic = finding.diagnostic || {};
      const voucher = Array.isArray(diagnostic.vouchers) ? diagnostic.vouchers[0] : null;
      const saleReceiptId = nullableStringId(voucher?.saleReceipt?.id);
      const saleReceiptNumber = trimmedString(voucher?.saleReceipt?.number);
      const allowed = (saleReceiptId && allowedByReceiptId.get(saleReceiptId))
        || (saleReceiptNumber && allowedByReceiptNumber.get(saleReceiptNumber));
      const repairableMissing = diagnostic.invariant === "VOUCHER_SALE_RECEIPT_NOT_FOUND"
        && diagnostic.missingById === true
        && diagnostic.missingByNumber === true
        && allowed
        && allowed.receiptId === saleReceiptId
        && allowed.receiptNumber === saleReceiptNumber
        && allowed.voucherReference === nullableStringId(voucher?.reference);
      if (!repairableMissing) {
        blockedFindings.push(historicalRepairTechnicalFinding(
          finding.code,
          diagnostic.invariant,
          { vouchers: diagnostic.vouchers, receipts: diagnostic.receipts }
        ));
      }
    });

    const patchedCandidate = cloneSafe(candidate);
    if (patchedCandidate?.stores?.receipts?.receipts && additions.length) {
      patchedCandidate.stores.receipts.receipts = [
        ...additions.slice().sort((left, right) => right.number.localeCompare(left.number, "de-DE")),
        ...patchedCandidate.stores.receipts.receipts
      ];
    }

    let validatedCandidate = null;
    if (!blockedFindings.length) {
      try {
        validatedCandidate = validateTenantSnapshot(patchedCandidate, safeTenantId).snapshot;
      } catch (error) {
        if (!(error instanceof PersistenceError)) throw error;
        blockedFindings.push(historicalRepairTechnicalFinding(
          error.code,
          trimmedString(error.diagnostic?.invariant, error.code),
          { details: cloneSafe(error.diagnostic) }
        ));
      }
    }

    const status = blockedFindings.length ? "blocked" : additions.length ? "repairable" : "no-op";
    const beforeProfile = candidate?.stores?.settings?.formatVersion === constants.settingsFormatVersion
      ? activeCompanyProfile(candidate.stores.settings) : null;
    const afterProfile = patchedCandidate?.stores?.settings?.formatVersion === constants.settingsFormatVersion
      ? activeCompanyProfile(patchedCandidate.stores.settings) : null;
    const report = Object.freeze(cloneSafe({
      repairFormat: historicalDemoVoucherReceiptRepairConstants.format,
      repairFormatVersion: historicalDemoVoucherReceiptRepairConstants.formatVersion,
      status,
      canRepair: status === "repairable",
      noOp: status === "no-op",
      allowedReceiptIdentities: historicalDemoVoucherReceiptRepairConstants.cases.map(entry => ({
        receiptId: entry.receiptId,
        receiptNumber: entry.receiptNumber,
        voucherReference: entry.voucherReference
      })),
      cases,
      additions: additions.map(receipt => ({
        receiptId: receipt.id,
        receiptNumber: receipt.number,
        voucherReference: receipt.voucherReference
      })),
      findings: blockedFindings,
      invariantFindings: inspection.findings.map(finding => ({
        code: finding.code,
        invariant: finding.diagnostic?.invariant,
        vouchers: finding.diagnostic?.vouchers,
        receipts: finding.diagnostic?.receipts,
        missingById: finding.diagnostic?.missingById,
        missingByNumber: finding.diagnostic?.missingByNumber
      })),
      receiptSequence: {
        before: beforeProfile?.receiptSettings?.nextNumber ?? null,
        after: afterProfile?.receiptSettings?.nextNumber ?? null,
        changed: beforeProfile?.receiptSettings?.nextNumber !== afterProfile?.receiptSettings?.nextNumber
      },
      customerHistory: {
        action: "none",
        persisted: false,
        reason: "Kundenhistorien sind vom IndexedDB-Kundenformat ausgeschlossen; der frühere Demo-Eintrag ist im aktuellen Laufzeit-Seed bereits entfernt."
      }
    }));

    return { report, candidateSnapshot: validatedCandidate, additions: cloneSafe(additions) };
  }

  function planHistoricalDemoVoucherReceiptRepair(snapshotInput, canonicalRecordsInput, expectedTenantId = constants.tenantId) {
    return prepareHistoricalDemoVoucherReceiptRepair(snapshotInput, canonicalRecordsInput, expectedTenantId).report;
  }

  function safeDiagnosticCode(value, fallback = "UNKNOWN") {
    return typeof value === "string" && /^[A-Z][A-Z0-9_]{0,79}$/.test(value)
      ? value
      : fallback;
  }

  function safeDiagnosticStore(value) {
    const stores = new Map([
      ["Die Einstellungen", "SETTINGS"],
      ["Die Katalogdaten", "CATALOG"],
      ["Die Kundendaten", "CUSTOMERS"],
      ["Die Belegdaten", "RECEIPTS"],
      ["Die Gutscheindaten", "VOUCHERS"]
    ]);
    return stores.get(value) || null;
  }

  function safeDiagnosticDetails(error) {
    const diagnostic = isPlainObject(error?.diagnostic) ? error.diagnostic : {};
    const findings = Array.isArray(diagnostic.findings) ? diagnostic.findings : [];
    const codes = uniqueStrings([
      ...findings.map(finding => safeDiagnosticCode(finding?.code, "")),
      safeDiagnosticCode(diagnostic.code, "")
    ]).filter(Boolean).slice(0, 20);
    const invariants = uniqueStrings([
      safeDiagnosticCode(diagnostic.invariant, ""),
      ...findings.map(finding => safeDiagnosticCode(finding?.invariant, ""))
    ]).filter(Boolean).slice(0, 20);
    const repairs = uniqueStrings(Array.isArray(diagnostic.repairs) ? diagnostic.repairs : [])
      .map(code => safeDiagnosticCode(code, ""))
      .filter(Boolean)
      .slice(0, 20);
    const dataTypes = [];
    if (Array.isArray(diagnostic.receipts) || findings.some(finding => Array.isArray(finding?.receipts))) dataTypes.push("RECEIPT");
    if (Array.isArray(diagnostic.vouchers) || findings.some(finding => Array.isArray(finding?.vouchers))) dataTypes.push("VOUCHER");
    if (Array.isArray(diagnostic.customers) || findings.some(finding => Array.isArray(finding?.customers))) dataTypes.push("CUSTOMER");
    const store = safeDiagnosticStore(diagnostic.store);
    const result = {
      category: safeDiagnosticCode(error?.code, "PERSISTENCE_VALIDATION_FAILED")
    };
    if (store) result.store = store;
    if (repairs.length) result.repairs = repairs;
    if (codes.length) result.findingCodes = codes;
    if (invariants.length) result.invariants = invariants;
    if (dataTypes.length) result.dataTypes = dataTypes;
    const truncated = nonNegativeInteger(diagnostic.findingsTruncated, 0);
    if (truncated) result.findingsTruncated = truncated;
    return Object.freeze(cloneSafe(result));
  }

  function safeHistoricalDemoRepairSummary(report) {
    if (!isPlainObject(report)) return null;
    const findingCodes = uniqueStrings([
      ...(Array.isArray(report.findings) ? report.findings.map(finding => safeDiagnosticCode(finding?.code, "")) : []),
      ...(Array.isArray(report.invariantFindings) ? report.invariantFindings.map(finding => safeDiagnosticCode(finding?.code, "")) : [])
    ]).filter(Boolean).slice(0, 20);
    const invariants = uniqueStrings([
      ...(Array.isArray(report.findings) ? report.findings.map(finding => safeDiagnosticCode(finding?.invariant, "")) : []),
      ...(Array.isArray(report.invariantFindings) ? report.invariantFindings.map(finding => safeDiagnosticCode(finding?.invariant, "")) : [])
    ]).filter(Boolean).slice(0, 20);
    return Object.freeze(cloneSafe({
      category: "HISTORICAL_DEMO_VOUCHER_RECEIPT",
      status: ["repairable", "blocked", "no-op", "repaired"].includes(report.status) ? report.status : "blocked",
      canRepair: report.canRepair === true,
      noOp: report.noOp === true,
      findingCodes,
      invariants
    }));
  }

  function diagnoseTenantSnapshot(snapshotInput, expectedTenantId = constants.tenantId, options = {}) {
    const diagnosticCreatedAt = stableIso(options.createdAt, new Date().toISOString());
    const candidate = isPlainObject(snapshotInput) ? snapshotInput : {};
    const base = {
      diagnosticFormat: integrityDiagnosticConstants.format,
      diagnosticFormatVersion: integrityDiagnosticConstants.formatVersion,
      createdAt: diagnosticCreatedAt,
      app: {
        version: trimmedString(options.appVersion, trimmedString(candidate.app?.version)).slice(0, 80),
        build: trimmedString(options.appBuild, trimmedString(candidate.app?.build)).slice(0, 80)
      },
      appDataSchemaVersion: Number.isInteger(candidate.appDataSchemaVersion)
        ? candidate.appDataSchemaVersion
        : constants.databaseVersion,
      privacy: {
        dataAccess: "read-only",
        automaticRepair: false,
        serverTransfer: false,
        includedFields: "Nur technische Fehlercodes, Kategorien sowie gegebenenfalls Store und Datentyp. Keine Namen, Beträge, IDs, Steuer-, Bild- oder Zugangsdaten."
      },
      recordVersionAssessment: {
        status: "not-determinable",
        reason: "Belege und Gutscheine speichern keine erzeugende FRECKA-Version. Eine automatische Zuordnung zu vor oder nach 0.10.3 wäre daher nicht belastbar und wird deshalb nicht vorgenommen."
      }
    };
    const historicalDemoRepair = isPlainObject(options.canonicalRecords)
      ? safeHistoricalDemoRepairSummary(planHistoricalDemoVoucherReceiptRepair(snapshotInput, options.canonicalRecords, expectedTenantId))
      : null;

    try {
      validateTenantSnapshot(snapshotInput, expectedTenantId);
      return Object.freeze(cloneSafe({
        ...base,
        historicalDemoRepair,
        status: "consistent",
        validation: {
          code: "OK",
          invariant: "TENANT_SNAPSHOT_VALID",
          message: "Die zentrale FRECKA-Snapshotprüfung hat keine Integritätsverletzung festgestellt."
        },
        details: null
      }));
    } catch (error) {
      if (!(error instanceof PersistenceError)) throw error;
      const diagnostic = isPlainObject(error.diagnostic) ? error.diagnostic : {};
      const primaryFinding = Array.isArray(diagnostic.findings) ? diagnostic.findings[0] : null;
      return Object.freeze(cloneSafe({
        ...base,
        historicalDemoRepair,
        status: "inconsistent",
        validation: {
          code: safeDiagnosticCode(error.code, "PERSISTENCE_VALIDATION_FAILED"),
          invariant: safeDiagnosticCode(primaryFinding?.invariant || diagnostic.invariant || error.code, "PERSISTENCE_VALIDATION_FAILED"),
          message: "Die zentrale Snapshotprüfung hat eine Integritätsverletzung festgestellt."
        },
        details: safeDiagnosticDetails(error)
      }));
    }
  }

  function stripExcludedData(record) {
    const cleaned = cloneSafe(record) || {};
    forbiddenRootKeys.forEach(key => { delete cleaned[key]; });
    if (cleaned.formatVersion === constants.settingsFormatVersion && Array.isArray(cleaned.companies)) {
      cleaned.companies.forEach(profile => {
        if (!isPlainObject(profile)) return;
        if (isPlainObject(profile.company)) {
          Object.keys(profile.company).forEach(key => {
            if (key.toLowerCase().startsWith("logo") && key !== "logo") delete profile.company[key];
          });
          if (isPlainObject(profile.company.logo)) {
            Object.keys(profile.company.logo).forEach(key => {
              if (!logoReferenceAllowedKeys.has(key)) delete profile.company.logo[key];
            });
          } else if (profile.company.logo !== null) delete profile.company.logo;
        }
        if (isPlainObject(profile.license)) {
          Object.keys(profile.license).forEach(key => {
            if (!licenseAllowedKeys.has(key)) delete profile.license[key];
          });
        }
        if (isPlainObject(profile.tseSettings)) {
          Object.keys(profile.tseSettings).forEach(key => {
            if (!tseSettingsAllowedKeys.has(key)) delete profile.tseSettings[key];
          });
        }
      });
      legacyProfileRootKeys.forEach(key => { delete cleaned[key]; });
    }
    if (Array.isArray(cleaned.logoAssets)) {
      cleaned.logoAssets.forEach(asset => {
        if (!isPlainObject(asset)) return;
        Object.keys(asset).forEach(key => {
          if (!logoAssetAllowedKeys.has(key)) delete asset[key];
        });
      });
    } else {
      cleaned.logoAssets = [];
    }
    if (isPlainObject(cleaned.company)) {
      Object.keys(cleaned.company).forEach(key => {
        if (key.toLowerCase().startsWith("logo") && key !== "logo") delete cleaned.company[key];
      });
      if (isPlainObject(cleaned.company.logo)) {
        Object.keys(cleaned.company.logo).forEach(key => {
          if (!logoReferenceAllowedKeys.has(key)) delete cleaned.company.logo[key];
        });
      } else if (cleaned.company.logo !== null) delete cleaned.company.logo;
    }
    if (Array.isArray(cleaned.businessAreas)) {
      cleaned.businessAreas.forEach(area => {
        if (!isPlainObject(area)) return;
        Object.keys(area).forEach(key => {
          if (!new Set(["logo", "logoMode"]).has(key) && key.toLowerCase().startsWith("logo")) delete area[key];
        });
        if (isPlainObject(area.logo)) {
          Object.keys(area.logo).forEach(key => {
            if (!logoReferenceAllowedKeys.has(key)) delete area.logo[key];
          });
        } else if (area.logo !== null) delete area.logo;
      });
    }
    if (Array.isArray(cleaned.users)) {
      cleaned.users.forEach(user => {
        if (!isPlainObject(user)) return;
        Object.keys(user).forEach(key => {
          if (userForbiddenKeys.has(key.toLowerCase())) delete user[key];
        });
      });
    }
    if (isPlainObject(cleaned.license)) {
      Object.keys(cleaned.license).forEach(key => {
        if (!licenseAllowedKeys.has(key)) delete cleaned.license[key];
      });
    }
    if (isPlainObject(cleaned.tseSettings)) {
      Object.keys(cleaned.tseSettings).forEach(key => {
        if (!tseSettingsAllowedKeys.has(key)) delete cleaned.tseSettings[key];
      });
    }
    return cleaned;
  }

  function stripExcludedCatalogData(record) {
    const cleaned = cloneSafe(record) || {};
    catalogForbiddenRootKeys.forEach(key => { delete cleaned[key]; });
    [cleaned.categories, cleaned.items].forEach(entries => {
      if (!Array.isArray(entries)) return;
      entries.forEach(entry => {
        if (!isPlainObject(entry)) return;
        Object.keys(entry).forEach(key => {
          if (/^(image|logo)/i.test(key)) delete entry[key];
        });
      });
    });
    return cleaned;
  }

  function stripExcludedCustomersData(record) {
    const cleaned = cloneSafe(record) || {};
    customersForbiddenRootKeys.forEach(key => { delete cleaned[key]; });
    if (Array.isArray(cleaned.customers)) {
      cleaned.customers.forEach(customer => {
        if (!isPlainObject(customer)) return;
        customerForbiddenKeys.forEach(key => { delete customer[key]; });
      });
    }
    return cleaned;
  }

  function stripExcludedReceiptsData(record) {
    const cleaned = cloneSafe(record) || {};
    receiptsForbiddenRootKeys.forEach(key => { delete cleaned[key]; });
    if (Array.isArray(cleaned.receipts)) {
      cleaned.receipts.forEach(receipt => {
        if (!isPlainObject(receipt)) return;
        receiptForbiddenKeys.forEach(key => { delete receipt[key]; });
      });
    }
    return cleaned;
  }

  function stripExcludedVouchersData(record) {
    const cleaned = cloneSafe(record) || {};
    vouchersForbiddenRootKeys.forEach(key => { delete cleaned[key]; });
    if (Array.isArray(cleaned.vouchers)) {
      cleaned.vouchers.forEach(voucher => {
        if (!isPlainObject(voucher)) return;
        voucherForbiddenKeys.forEach(key => { delete voucher[key]; });
      });
    }
    return cleaned;
  }

  function createSettingsPersistence(options = {}) {
    const indexedDBFactory = Object.prototype.hasOwnProperty.call(options, "indexedDBFactory")
      ? options.indexedDBFactory
      : globalThis.indexedDB;
    const databaseName = options.databaseName || constants.databaseName;
    const databaseVersion = Number(options.databaseVersion || constants.databaseVersion);
    const storeName = options.storeName || constants.storeName;
    const catalogStoreName = options.catalogStoreName || constants.catalogStoreName;
    const customersStoreName = options.customersStoreName || constants.customersStoreName;
    const receiptsStoreName = options.receiptsStoreName || constants.receiptsStoreName;
    const vouchersStoreName = options.vouchersStoreName || constants.vouchersStoreName;
    const prescriptionsStoreName = options.prescriptionsStoreName || constants.prescriptionsStoreName;
    const treatmentRecordsStoreName = options.treatmentRecordsStoreName || constants.treatmentRecordsStoreName;
    const licenseRuntimeStoreName = options.licenseRuntimeStoreName || constants.licenseRuntimeStoreName;
    const tenantId = nullableStringId(options.tenantId) || constants.tenantId;
    const appBuild = trimmedString(options.appBuild, trimmedString(globalThis.PROTOTYPE_DATA?.build));
    let databasePromise = null;
    let writeQueue = Promise.resolve();
    // Session-local acknowledgements of an explicitly delivered safety backup.
    // They are not exported, persisted, or a claim that the OS saved a file.
    const restoreSafetyConfirmations = new WeakMap();

    const queued = operation => {
      const result = writeQueue.catch(() => {}).then(operation);
      writeQueue = result.catch(() => {});
      return result;
    };

    function ensureCompanySchema(database, upgradeFromVersion = null) {
      return new Promise((resolve, reject) => {
        const names = [storeName, catalogStoreName, customersStoreName, receiptsStoreName, vouchersStoreName,
          prescriptionsStoreName, treatmentRecordsStoreName];
        let transaction;
        let failure = null;
        try {
          transaction = database.transaction(names, "readwrite");
          const requests = names.map(name => transaction.objectStore(name).get(tenantId));
          let ready = 0;
          requests.forEach(request => {
            request.onerror = () => {
              failure = new PersistenceError("SCHEMA_MIGRATION_READ_FAILED", "Die lokale Schema-9-Migration konnte den Bestand nicht vollständig lesen.", request.error);
            };
            request.onsuccess = () => {
              ready += 1;
              if (ready !== requests.length || failure) return;
              try {
                const current = Object.fromEntries(names.map((name, index) => [
                  name === storeName ? "settings" : name,
                  requests[index].result || null
                ]));
                if (!current.settings) return;
                const migrated = migrateSchema8StoreBundle(current, tenantId, {
                  allowMissingLegacyStores: Number.isInteger(upgradeFromVersion)
                    && upgradeFromVersion > 0
                    && upgradeFromVersion < 8
                });
                if (!migrated.changed && current.settings.formatVersion === constants.settingsFormatVersion) {
                  validateCompanyEntityReferences(migrated.records.settings, migrated.records);
                  return;
                }
                transaction.objectStore(storeName).put(migrated.records.settings);
                transaction.objectStore(receiptsStoreName).put(migrated.records.receipts);
                transaction.objectStore(vouchersStoreName).put(migrated.records.vouchers);
                transaction.objectStore(prescriptionsStoreName).put(migrated.records.prescriptions);
                transaction.objectStore(treatmentRecordsStoreName).put(migrated.records.treatmentRecords);
                if (migrated.missingStores.includes("catalog")) transaction.objectStore(catalogStoreName).put(migrated.records.catalog);
                if (migrated.missingStores.includes("customers")) transaction.objectStore(customersStoreName).put(migrated.records.customers);
              } catch (error) {
                failure = error instanceof PersistenceError
                  ? error
                  : new PersistenceError("SCHEMA_MIGRATION_FAILED", "Die lokale Schema-9-Migration wurde sicher abgebrochen.", error);
                try { transaction.abort(); } catch (_error) { /* onabort reports the original failure */ }
              }
            };
          });
          transaction.oncomplete = () => resolve(database);
          transaction.onabort = () => reject(failure || new PersistenceError(
            "SCHEMA_MIGRATION_FAILED",
            "Die lokale Schema-9-Migration wurde sicher abgebrochen.",
            transaction.error
          ));
          transaction.onerror = () => {
            if (!failure) failure = new PersistenceError(
              "SCHEMA_MIGRATION_FAILED",
              "Die lokale Schema-9-Migration wurde sicher abgebrochen.",
              transaction.error
            );
          };
        } catch (cause) {
          reject(new PersistenceError("SCHEMA_MIGRATION_FAILED", "Die lokale Schema-9-Migration konnte nicht gestartet werden.", cause));
        }
      });
    }

    function openDatabase() {
      if (!indexedDBFactory || typeof indexedDBFactory.open !== "function") {
        return Promise.reject(new PersistenceError(
          "INDEXEDDB_UNAVAILABLE",
          "Lokale Speicherung wird von diesem Browser nicht bereitgestellt."
        ));
      }
      if (databasePromise) return databasePromise;
      const openingPromise = new Promise((resolve, reject) => {
        let settled = false;
        let upgradeFromVersion = null;
        let request;
        try {
          request = indexedDBFactory.open(databaseName, databaseVersion);
        } catch (cause) {
          reject(new PersistenceError("OPEN_FAILED", "Die lokale Datenbank konnte nicht geöffnet werden.", cause));
          return;
        }
        request.onupgradeneeded = event => {
          upgradeFromVersion = event.oldVersion;
          const database = request.result;
          if (!database.objectStoreNames.contains(storeName)) database.createObjectStore(storeName, { keyPath: "tenantId" });
          if (!database.objectStoreNames.contains(catalogStoreName)) database.createObjectStore(catalogStoreName, { keyPath: "tenantId" });
          if (!database.objectStoreNames.contains(customersStoreName)) database.createObjectStore(customersStoreName, { keyPath: "tenantId" });
          if (!database.objectStoreNames.contains(receiptsStoreName)) database.createObjectStore(receiptsStoreName, { keyPath: "tenantId" });
          if (!database.objectStoreNames.contains(vouchersStoreName)) database.createObjectStore(vouchersStoreName, { keyPath: "tenantId" });
          if (!database.objectStoreNames.contains(prescriptionsStoreName)) {
            const prescriptionsStore = database.createObjectStore(prescriptionsStoreName, { keyPath: "tenantId" });
            prescriptionsStore.put(emptyPrescriptionsRecord(tenantId));
            // Seed every existing tenant inside the versionchange transaction; other stores stay byte-for-byte untouched.
            const cursorRequest = request.transaction.objectStore(storeName).openCursor();
            cursorRequest.onsuccess = () => {
              const cursor = cursorRequest.result;
              if (!cursor) return;
              if (typeof cursor.key !== "string" || !cursor.key.trim()) { request.transaction.abort(); return; }
              prescriptionsStore.put(emptyPrescriptionsRecord(cursor.key));
              cursor.continue();
            };
          }
          if (!database.objectStoreNames.contains(treatmentRecordsStoreName)) {
            const treatmentStore = database.createObjectStore(treatmentRecordsStoreName, { keyPath: "tenantId" });
            treatmentStore.put(emptyTreatmentRecordsRecord(tenantId));
            const cursorRequest = request.transaction.objectStore(storeName).openCursor();
            cursorRequest.onsuccess = () => {
              const cursor = cursorRequest.result;
              if (!cursor) return;
              if (typeof cursor.key !== "string" || !cursor.key.trim()) { request.transaction.abort(); return; }
              treatmentStore.put(emptyTreatmentRecordsRecord(cursor.key));
              cursor.continue();
            };
          }
          if (!database.objectStoreNames.contains(licenseRuntimeStoreName)) {
            database.createObjectStore(licenseRuntimeStoreName, { keyPath: "localTenantId" });
          }
        };
        request.onsuccess = () => {
          const database = request.result;
          if (settled) {
            database.close();
            return;
          }
          if (!database.objectStoreNames.contains(storeName)
            || !database.objectStoreNames.contains(catalogStoreName)
            || !database.objectStoreNames.contains(customersStoreName)
            || !database.objectStoreNames.contains(receiptsStoreName)
            || !database.objectStoreNames.contains(vouchersStoreName)
            || !database.objectStoreNames.contains(prescriptionsStoreName)
            || !database.objectStoreNames.contains(treatmentRecordsStoreName)
            || !database.objectStoreNames.contains(licenseRuntimeStoreName)) {
            settled = true;
            database.close();
            reject(new PersistenceError("SCHEMA_MISSING", "Die lokale Datenbank besitzt nicht das erwartete FRECKA-Schema."));
            return;
          }
          database.onversionchange = () => {
            database.close();
            databasePromise = null;
          };
          ensureCompanySchema(database, upgradeFromVersion).then(() => {
            if (settled) return;
            settled = true;
            resolve(database);
          }).catch(error => {
            if (settled) return;
            settled = true;
            database.close();
            databasePromise = null;
            reject(error);
          });
        };
        request.onerror = () => {
          if (settled) return;
          settled = true;
          databasePromise = null;
          reject(new PersistenceError("OPEN_FAILED", "Die lokale Datenbank konnte nicht geöffnet werden.", request.error));
        };
        request.onblocked = () => {
          if (settled) return;
          settled = true;
          databasePromise = null;
          reject(new PersistenceError("DATABASE_BLOCKED", "Die lokale Datenbank ist noch in einem anderen FRECKA-Fenster geöffnet."));
        };
      });
      databasePromise = openingPromise;
      openingPromise.catch(() => {
        if (databasePromise === openingPromise) databasePromise = null;
      });
      return openingPromise;
    }

    async function readSettings() {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        let settled = false;
        let result = null;
        let transaction;
        try {
          transaction = database.transaction(storeName, "readonly");
          const request = transaction.objectStore(storeName).get(tenantId);
          request.onsuccess = () => { result = request.result || null; };
          request.onerror = () => {
            if (settled) return;
            settled = true;
            reject(new PersistenceError("READ_FAILED", "Gespeicherte Einstellungen konnten nicht gelesen werden.", request.error));
          };
        } catch (cause) {
          reject(new PersistenceError("READ_FAILED", "Gespeicherte Einstellungen konnten nicht gelesen werden.", cause));
          return;
        }
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(result ? attachLegacySettingsAliases(result) : null);
        };
        transaction.onabort = () => {
          if (settled) return;
          settled = true;
          reject(new PersistenceError("TRANSACTION_ABORTED", "Das Lesen der Einstellungen wurde abgebrochen.", transaction.error));
        };
        transaction.onerror = () => {};
      });
    }

    function writeSettings(record, catalogRecord = null) {
      let requestedSnapshot;
      let requestedCatalog = null;
      try {
        requestedSnapshot = stripExcludedData(cloneSerializable(record));
      } catch (error) {
        return Promise.reject(error);
      }
      if (!isPlainObject(requestedSnapshot) || requestedSnapshot.formatVersion !== constants.formatVersion) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Einstellungsdatensatz besitzt kein unterstütztes Format."));
      }
      if (nullableStringId(requestedSnapshot.tenantId) && requestedSnapshot.tenantId !== tenantId) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Einstellungsdatensatz gehört zu einer anderen Instanz."));
      }
      requestedSnapshot.tenantId = tenantId;
      try {
        requestedSnapshot = normalizeSettingsRecord(requestedSnapshot, requestedSnapshot, tenantId).record;
        if (catalogRecord !== null) {
          if (catalogRecord.tenantId !== tenantId || catalogRecord.formatVersion !== constants.catalogFormatVersion) {
            throw new PersistenceError("INVALID_DATA", "Der zugehörige Katalog besitzt kein gültiges Format oder gehört zu einer anderen Instanz.");
          }
          requestedCatalog = normalizeCatalogRecord(catalogRecord, catalogRecord, requestedSnapshot.businessAreas, tenantId).record;
        }
      } catch (error) {
        return Promise.reject(error);
      }

      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let writtenRecord = null;
          let transactionFailure = null;
          let transaction;
          try {
            // Business-area creation may include its catalog in the same commit.
            // Existing settings-only callers keep their previous transaction contract.
            const stores = [storeName, prescriptionsStoreName, treatmentRecordsStoreName];
            if (requestedCatalog) stores.push(catalogStoreName);
            transaction = database.transaction(stores, "readwrite");
            const store = transaction.objectStore(storeName);
            const readRequest = store.get(tenantId);
            readRequest.onerror = () => {
              transactionFailure = new PersistenceError("WRITE_FAILED", "Die Einstellungen konnten nicht lokal gespeichert werden.", readRequest.error);
            };
            readRequest.onsuccess = () => {
              try {
                let existing = readRequest.result;
                if (!existing) {
                  const prescriptionStore = transaction.objectStore(prescriptionsStoreName);
                  const prescriptionRequest = prescriptionStore.get(tenantId);
                  prescriptionRequest.onsuccess = () => {
                    if (!prescriptionRequest.result) prescriptionStore.put(emptyPrescriptionsRecord(tenantId));
                  };
                  const treatmentStore = transaction.objectStore(treatmentRecordsStoreName);
                  const treatmentRequest = treatmentStore.get(tenantId);
                  treatmentRequest.onsuccess = () => {
                    if (!treatmentRequest.result) treatmentStore.put(emptyTreatmentRecordsRecord(tenantId));
                  };
                }
                if (existing?.formatVersion != null
                  && (typeof existing.formatVersion !== "number" || !Number.isInteger(existing.formatVersion) || existing.formatVersion < 1)) {
                  throw new PersistenceError("INVALID_DATA", "Die gespeicherten Einstellungen besitzen keine gültige Formatversion.");
                }
                if (existing?.formatVersion > constants.formatVersion) {
                  throw new PersistenceError(
                    "UNSUPPORTED_FORMAT",
                    "Die gespeicherten Einstellungen stammen aus einer neueren FRECKA-Version und wurden nicht überschrieben."
                  );
                }
                if (existing?.formatVersion != null && existing.formatVersion < constants.formatVersion) {
                  const preparedExisting = prepareHistoricalSettingsRecord(existing, requestedSnapshot, tenantId);
                  if (!preparedExisting.compatible || !preparedExisting.record) {
                    throw new PersistenceError("SCHEMA_MIGRATION_BLOCKED", "Der ältere Einstellungsbestand kann nicht eindeutig in Schema 9 überführt werden.");
                  }
                  existing = preparedExisting.record;
                }
                if (existing?.formatVersion === constants.settingsFormatVersion) {
                  const requestedIds = requestedSnapshot.companies.map(profile => profile.id);
                  const existingIds = existing.companies.map(profile => profile.id);
                  if (existingIds.some((companyId, index) => requestedIds[index] !== companyId)) {
                    throw new PersistenceError("COMPANY_PROFILE_IMMUTABLE", "Bestehende Unternehmensprofile dürfen weder entfernt noch umsortiert werden.");
                  }
                }
                requestedSnapshot.logoAssets = normalizeLogoAssetRegister([
                  ...(Array.isArray(existing?.logoAssets) ? existing.logoAssets : []),
                  ...(Array.isArray(requestedSnapshot.logoAssets) ? requestedSnapshot.logoAssets : [])
                ]);
                writtenRecord = normalizeSettingsRecord(
                  stripExcludedData(mergePreservingUnknown(existing, requestedSnapshot)),
                  requestedSnapshot,
                  tenantId
                ).record;
                writtenRecord.updatedAt = new Date().toISOString();
                const putRequest = store.put(writtenRecord);
                putRequest.onerror = () => {
                  transactionFailure = new PersistenceError("WRITE_FAILED", "Die Einstellungen konnten nicht lokal gespeichert werden.", putRequest.error);
                };
                if (requestedCatalog) {
                  const catalogStore = transaction.objectStore(catalogStoreName);
                  const catalogRead = catalogStore.get(tenantId);
                  catalogRead.onerror = () => {
                    transactionFailure = new PersistenceError("CATALOG_WRITE_FAILED", "Der zugehörige Katalog konnte nicht gespeichert werden.", catalogRead.error);
                  };
                  catalogRead.onsuccess = () => {
                    try {
                      const existingCatalog = catalogRead.result;
                      if (existingCatalog && existingCatalog.formatVersion !== constants.catalogFormatVersion) {
                        throw new PersistenceError("UNSUPPORTED_FORMAT", "Der vorhandene Katalog wurde wegen eines nicht unterstützten Formats nicht überschrieben.");
                      }
                      const mergedCatalog = stripExcludedCatalogData(mergePreservingUnknown(existingCatalog, requestedCatalog));
                      mergedCatalog.updatedAt = writtenRecord.updatedAt;
                      const catalogPut = catalogStore.put(mergedCatalog);
                      catalogPut.onerror = () => {
                        transactionFailure = new PersistenceError("CATALOG_WRITE_FAILED", "Der zugehörige Katalog konnte nicht gespeichert werden.", catalogPut.error);
                      };
                    } catch (error) {
                      transactionFailure = error;
                      try { transaction.abort(); } catch (_abortError) { reject(transactionFailure); }
                    }
                  };
                }
              } catch (error) {
                if (settled) return;
                transactionFailure = error instanceof PersistenceError
                  ? error
                  : new PersistenceError("WRITE_FAILED", "Die Einstellungen konnten nicht lokal gespeichert werden.", error);
                try { transaction.abort(); } catch (abortError) {
                  settled = true;
                  reject(transactionFailure);
                }
              }
            };
          } catch (cause) {
            reject(new PersistenceError("WRITE_FAILED", "Die Einstellungen konnten nicht lokal gespeichert werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve(attachLegacySettingsAliases(cloneSafe(writtenRecord)));
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Speichern der Einstellungen wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("WRITE_FAILED", "Die Einstellungen konnten nicht lokal gespeichert werden.", transaction.error);
          };
        });
      });
    }

    function deleteSettings() {
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction([storeName, prescriptionsStoreName, treatmentRecordsStoreName, receiptsStoreName, vouchersStoreName], "readwrite");
            const prescriptionRequest = transaction.objectStore(prescriptionsStoreName).get(tenantId);
            const treatmentRequest = transaction.objectStore(treatmentRecordsStoreName).get(tenantId);
            const receiptsRequest = transaction.objectStore(receiptsStoreName).get(tenantId);
            const vouchersRequest = transaction.objectStore(vouchersStoreName).get(tenantId);
            let ready = 0;
            const completeCheck = () => {
              if (++ready !== 4) return;
              try {
                assertPrescriptionResetAllowed(prescriptionRequest.result);
                assertTreatmentResetAllowed(treatmentRequest.result);
                assertBusinessResetAllowed(receiptsRequest.result, vouchersRequest.result);
                transaction.objectStore(storeName).delete(tenantId);
              } catch (error) { transactionFailure = error; transaction.abort(); }
            };
            prescriptionRequest.onsuccess = completeCheck;
            treatmentRequest.onsuccess = completeCheck;
            receiptsRequest.onsuccess = completeCheck;
            vouchersRequest.onsuccess = completeCheck;
            prescriptionRequest.onerror = () => { transactionFailure = new PersistenceError("DELETE_FAILED", "Gespeicherte Einstellungen konnten nicht zurückgesetzt werden.", prescriptionRequest.error); };
            treatmentRequest.onerror = () => { transactionFailure = new PersistenceError("DELETE_FAILED", "Gespeicherte Einstellungen konnten nicht zurückgesetzt werden.", treatmentRequest.error); };
            receiptsRequest.onerror = vouchersRequest.onerror = () => {
              transactionFailure = new PersistenceError("DELETE_FAILED", "Der vorhandene Geschäftsbestand konnte nicht sicher geprüft werden.");
            };
          } catch (cause) {
            reject(new PersistenceError("DELETE_FAILED", "Gespeicherte Einstellungen konnten nicht zurückgesetzt werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve();
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Zurücksetzen der Einstellungen wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("DELETE_FAILED", "Gespeicherte Einstellungen konnten nicht zurückgesetzt werden.", transaction.error);
          };
        });
      });
    }

    async function readLicenseRuntime() {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        let settled = false;
        let result = null;
        let transaction;
        try {
          transaction = database.transaction(licenseRuntimeStoreName, "readonly");
          const request = transaction.objectStore(licenseRuntimeStoreName).get(tenantId);
          request.onsuccess = () => { result = request.result || null; };
          request.onerror = () => {
            if (settled) return;
            settled = true;
            reject(new PersistenceError(
              "LICENSE_RUNTIME_READ_FAILED",
              "Die lokale Gerätebindung konnte nicht gelesen werden.",
              request.error
            ));
          };
        } catch (cause) {
          reject(new PersistenceError(
            "LICENSE_RUNTIME_READ_FAILED",
            "Die lokale Gerätebindung konnte nicht gelesen werden.",
            cause
          ));
          return;
        }
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(result ? cloneRuntimeRecord(result) : null);
        };
        transaction.onabort = () => {
          if (settled) return;
          settled = true;
          reject(new PersistenceError(
            "LICENSE_RUNTIME_READ_FAILED",
            "Die lokale Gerätebindung konnte nicht gelesen werden.",
            transaction.error
          ));
        };
        transaction.onerror = () => {};
      });
    }

    async function putLicenseRuntime(record) {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        let settled = false;
        let failure = null;
        let transaction;
        try {
          transaction = database.transaction(licenseRuntimeStoreName, "readwrite");
          const request = transaction.objectStore(licenseRuntimeStoreName).put(cloneRuntimeRecord(record));
          request.onerror = () => {
            failure = new PersistenceError(
              "LICENSE_RUNTIME_WRITE_FAILED",
              "Die lokale Gerätebindung konnte nicht gespeichert werden.",
              request.error
            );
          };
        } catch (cause) {
          reject(new PersistenceError(
            "LICENSE_RUNTIME_WRITE_FAILED",
            "Die lokale Gerätebindung konnte nicht gespeichert werden.",
            cause
          ));
          return;
        }
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          if (failure) reject(failure);
          else resolve(cloneRuntimeRecord(record));
        };
        transaction.onabort = () => {
          if (settled) return;
          settled = true;
          reject(failure || new PersistenceError(
            "LICENSE_RUNTIME_WRITE_FAILED",
            "Die lokale Gerätebindung konnte nicht gespeichert werden.",
            transaction.error
          ));
        };
        transaction.onerror = () => {};
      });
    }

    function ensureLicenseRuntime(licenseReference, options = {}) {
      let portableLicense;
      let legacyHint;
      try {
        portableLicense = normalizeLicenseReference(licenseReference, tenantId);
        legacyHint = legacyLicenseRuntimeHint(options.legacyLicense, tenantId);
        if (legacyHint && legacyHint.licenseId !== portableLicense.licenseId) {
          throw new PersistenceError(
            "LICENSE_RUNTIME_REFERENCE_MISMATCH",
            "Die historische Gerätebindung passt nicht zur portablen Lizenzreferenz."
          );
        }
      } catch (error) {
        return Promise.reject(error);
      }
      return queued(async () => {
        const existing = await readLicenseRuntime();
        if (existing) {
          const normalized = await normalizeLicenseRuntimeRecord(existing, portableLicense, tenantId);
          return cloneRuntimeRecord(normalized);
        }
        let identity;
        try {
          identity = await licenseRuntimeModule().createDeviceIdentity();
        } catch (error) {
          throw runtimePersistenceError(
            error,
            "LICENSE_DEVICE_KEY_CREATE_FAILED",
            "Der lokale Geräteschlüssel konnte nicht erstellt werden."
          );
        }
        const initial = {
          formatVersion: constants.licenseRuntimeFormatVersion,
          localTenantId: tenantId,
          licenseId: portableLicense.licenseId,
          serverTenantId: portableLicense.serverTenantId,
          deviceId: legacyHint?.deviceId || createOpaqueLocalId("device"),
          devicePrivateKey: identity.privateKey,
          devicePublicKey: identity.publicKey,
          devicePublicKeyThumbprint: identity.publicKeyThumbprint,
          signedLicenseToken: null,
          tokenVersion: null,
          keyId: null,
          lastServerValidationAt: null,
          trustedServerTimeAnchor: null,
          maxObservedLocalTime: null,
          nextValidationAt: null,
          offlineValidUntil: null,
          bindingVersion: null,
          cachedEntitlements: [],
          lastValidationOutcome: "activation_required"
        };
        const normalized = await normalizeLicenseRuntimeRecord(initial, portableLicense, tenantId);
        return putLicenseRuntime(normalized);
      });
    }

    async function inspectLocalLicenseRuntime(licenseReference) {
      let record = null;
      try {
        const portableLicense = normalizeLicenseReference(licenseReference, tenantId);
        record = await readLicenseRuntime();
        if (!record) {
          return Object.freeze({
            code: "LICENSE_RUNTIME_MISSING",
            keyStatus: "unavailable",
            keyValidationStatus: "unavailable",
            keyComparisonValue: null,
            tokenStatus: "absent",
            referenceStatus: "missing",
            accessMode: "not_enforced"
          });
        }
        const normalized = await normalizeLicenseRuntimeRecord(record, portableLicense, tenantId);
        return safeLicenseRuntimeStatus(normalized, portableLicense);
      } catch (error) {
        return safeLicenseRuntimeStatus(record, licenseReference, error);
      }
    }

    async function readCatalog() {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        let settled = false;
        let result = null;
        let transaction;
        try {
          transaction = database.transaction(catalogStoreName, "readonly");
          const request = transaction.objectStore(catalogStoreName).get(tenantId);
          request.onsuccess = () => { result = request.result || null; };
          request.onerror = () => {
            if (settled) return;
            settled = true;
            reject(new PersistenceError("CATALOG_READ_FAILED", "Der gespeicherte Katalog konnte nicht gelesen werden.", request.error));
          };
        } catch (cause) {
          reject(new PersistenceError("CATALOG_READ_FAILED", "Der gespeicherte Katalog konnte nicht gelesen werden.", cause));
          return;
        }
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(result);
        };
        transaction.onabort = () => {
          if (settled) return;
          settled = true;
          reject(new PersistenceError("TRANSACTION_ABORTED", "Das Lesen des Katalogs wurde abgebrochen.", transaction.error));
        };
        transaction.onerror = () => {};
      });
    }

    function writeCatalog(record) {
      let requestedSnapshot;
      try {
        requestedSnapshot = stripExcludedCatalogData(cloneSerializable(record));
      } catch (error) {
        return Promise.reject(error);
      }
      if (!isPlainObject(requestedSnapshot) || requestedSnapshot.formatVersion !== constants.catalogFormatVersion) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Katalogdatensatz besitzt kein unterstütztes Format."));
      }
      if (nullableStringId(requestedSnapshot.tenantId) && requestedSnapshot.tenantId !== tenantId) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Katalogdatensatz gehört zu einer anderen Instanz."));
      }
      requestedSnapshot.tenantId = tenantId;

      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let writtenRecord = null;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction(catalogStoreName, "readwrite");
            const store = transaction.objectStore(catalogStoreName);
            const readRequest = store.get(tenantId);
            readRequest.onerror = () => {
              transactionFailure = new PersistenceError("CATALOG_WRITE_FAILED", "Der Katalog konnte nicht lokal gespeichert werden.", readRequest.error);
            };
            readRequest.onsuccess = () => {
              try {
                const existing = readRequest.result;
                if (existing?.formatVersion != null
                  && (typeof existing.formatVersion !== "number" || !Number.isInteger(existing.formatVersion) || existing.formatVersion < 1)) {
                  throw new PersistenceError("INVALID_DATA", "Der gespeicherte Katalog besitzt keine gültige Formatversion.");
                }
                if (existing?.formatVersion > constants.catalogFormatVersion) {
                  throw new PersistenceError(
                    "UNSUPPORTED_FORMAT",
                    "Der gespeicherte Katalog stammt aus einer neueren FRECKA-Version und wurde nicht überschrieben."
                  );
                }
                if (existing?.formatVersion != null && existing.formatVersion < constants.catalogFormatVersion) {
                  throw new PersistenceError("UNSUPPORTED_FORMAT", "Für diese ältere Katalogformatversion ist noch keine Migration verfügbar.");
                }
                writtenRecord = stripExcludedCatalogData(mergePreservingUnknown(existing, requestedSnapshot));
                writtenRecord.formatVersion = constants.catalogFormatVersion;
                writtenRecord.tenantId = tenantId;
                writtenRecord.updatedAt = new Date().toISOString();
                const putRequest = store.put(writtenRecord);
                putRequest.onerror = () => {
                  transactionFailure = new PersistenceError("CATALOG_WRITE_FAILED", "Der Katalog konnte nicht lokal gespeichert werden.", putRequest.error);
                };
              } catch (error) {
                if (settled) return;
                transactionFailure = error instanceof PersistenceError
                  ? error
                  : new PersistenceError("CATALOG_WRITE_FAILED", "Der Katalog konnte nicht lokal gespeichert werden.", error);
                try { transaction.abort(); } catch (abortError) {
                  settled = true;
                  reject(transactionFailure);
                }
              }
            };
          } catch (cause) {
            reject(new PersistenceError("CATALOG_WRITE_FAILED", "Der Katalog konnte nicht lokal gespeichert werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve(cloneSafe(writtenRecord));
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Speichern des Katalogs wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("CATALOG_WRITE_FAILED", "Der Katalog konnte nicht lokal gespeichert werden.", transaction.error);
          };
        });
      });
    }

    function deleteCatalog() {
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction(catalogStoreName, "readwrite");
            const request = transaction.objectStore(catalogStoreName).delete(tenantId);
            request.onerror = () => {
              transactionFailure = new PersistenceError("CATALOG_DELETE_FAILED", "Der gespeicherte Katalog konnte nicht zurückgesetzt werden.", request.error);
            };
          } catch (cause) {
            reject(new PersistenceError("CATALOG_DELETE_FAILED", "Der gespeicherte Katalog konnte nicht zurückgesetzt werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve();
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Zurücksetzen des Katalogs wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("CATALOG_DELETE_FAILED", "Der gespeicherte Katalog konnte nicht zurückgesetzt werden.", transaction.error);
          };
        });
      });
    }

    async function readCustomers() {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        let settled = false;
        let result = null;
        let transaction;
        try {
          transaction = database.transaction(customersStoreName, "readonly");
          const request = transaction.objectStore(customersStoreName).get(tenantId);
          request.onsuccess = () => { result = request.result || null; };
          request.onerror = () => {
            if (settled) return;
            settled = true;
            reject(new PersistenceError("CUSTOMERS_READ_FAILED", "Die gespeicherten Kundendaten konnten nicht gelesen werden.", request.error));
          };
        } catch (cause) {
          reject(new PersistenceError("CUSTOMERS_READ_FAILED", "Die gespeicherten Kundendaten konnten nicht gelesen werden.", cause));
          return;
        }
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(result);
        };
        transaction.onabort = () => {
          if (settled) return;
          settled = true;
          reject(new PersistenceError("TRANSACTION_ABORTED", "Das Lesen der Kundendaten wurde abgebrochen.", transaction.error));
        };
        transaction.onerror = () => {};
      });
    }

    function writeCustomers(record) {
      let requestedSnapshot;
      try {
        requestedSnapshot = stripExcludedCustomersData(cloneSerializable(record));
      } catch (error) {
        return Promise.reject(error);
      }
      if (!isPlainObject(requestedSnapshot) || requestedSnapshot.formatVersion !== constants.customersFormatVersion) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Kundendatensatz besitzt kein unterstütztes Format."));
      }
      if (nullableStringId(requestedSnapshot.tenantId) && requestedSnapshot.tenantId !== tenantId) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Kundendatensatz gehört zu einer anderen Instanz."));
      }
      requestedSnapshot.tenantId = tenantId;

      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let writtenRecord = null;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction(customersStoreName, "readwrite");
            const store = transaction.objectStore(customersStoreName);
            const readRequest = store.get(tenantId);
            readRequest.onerror = () => {
              transactionFailure = new PersistenceError("CUSTOMERS_WRITE_FAILED", "Die Kundendaten konnten nicht lokal gespeichert werden.", readRequest.error);
            };
            readRequest.onsuccess = () => {
              try {
                const existing = readRequest.result;
                if (existing?.formatVersion != null
                  && (typeof existing.formatVersion !== "number" || !Number.isInteger(existing.formatVersion) || existing.formatVersion < 1)) {
                  throw new PersistenceError("INVALID_DATA", "Die gespeicherten Kundendaten besitzen keine gültige Formatversion.");
                }
                if (existing?.formatVersion > constants.customersFormatVersion) {
                  throw new PersistenceError(
                    "UNSUPPORTED_FORMAT",
                    "Die gespeicherten Kundendaten stammen aus einer neueren FRECKA-Version und wurden nicht überschrieben."
                  );
                }
                if (existing?.formatVersion != null && existing.formatVersion < constants.customersFormatVersion) {
                  throw new PersistenceError("UNSUPPORTED_FORMAT", "Für diese ältere Kundenformatversion ist noch keine Migration verfügbar.");
                }
                writtenRecord = stripExcludedCustomersData(mergePreservingUnknown(existing, requestedSnapshot));
                writtenRecord.formatVersion = constants.customersFormatVersion;
                writtenRecord.tenantId = tenantId;
                writtenRecord.updatedAt = new Date().toISOString();
                const putRequest = store.put(writtenRecord);
                putRequest.onerror = () => {
                  transactionFailure = new PersistenceError("CUSTOMERS_WRITE_FAILED", "Die Kundendaten konnten nicht lokal gespeichert werden.", putRequest.error);
                };
              } catch (error) {
                if (settled) return;
                transactionFailure = error instanceof PersistenceError
                  ? error
                  : new PersistenceError("CUSTOMERS_WRITE_FAILED", "Die Kundendaten konnten nicht lokal gespeichert werden.", error);
                try { transaction.abort(); } catch (abortError) {
                  settled = true;
                  reject(transactionFailure);
                }
              }
            };
          } catch (cause) {
            reject(new PersistenceError("CUSTOMERS_WRITE_FAILED", "Die Kundendaten konnten nicht lokal gespeichert werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve(cloneSafe(writtenRecord));
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Speichern der Kundendaten wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("CUSTOMERS_WRITE_FAILED", "Die Kundendaten konnten nicht lokal gespeichert werden.", transaction.error);
          };
        });
      });
    }

    function deleteCustomers() {
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction([customersStoreName, prescriptionsStoreName, treatmentRecordsStoreName], "readwrite");
            const prescriptionRequest = transaction.objectStore(prescriptionsStoreName).get(tenantId);
            const treatmentRequest = transaction.objectStore(treatmentRecordsStoreName).get(tenantId);
            let ready = 0;
            const completeCheck = () => {
              if (++ready !== 2) return;
              try {
                assertPrescriptionResetAllowed(prescriptionRequest.result);
                assertTreatmentResetAllowed(treatmentRequest.result);
                transaction.objectStore(customersStoreName).delete(tenantId);
              } catch (error) { transactionFailure = error; transaction.abort(); }
            };
            prescriptionRequest.onsuccess = completeCheck;
            treatmentRequest.onsuccess = completeCheck;
            prescriptionRequest.onerror = () => { transactionFailure = new PersistenceError("CUSTOMERS_DELETE_FAILED", "Die gespeicherten Kundendaten konnten nicht zurückgesetzt werden.", prescriptionRequest.error); };
            treatmentRequest.onerror = () => { transactionFailure = new PersistenceError("CUSTOMERS_DELETE_FAILED", "Die gespeicherten Kundendaten konnten nicht zurückgesetzt werden.", treatmentRequest.error); };
          } catch (cause) {
            reject(new PersistenceError("CUSTOMERS_DELETE_FAILED", "Die gespeicherten Kundendaten konnten nicht zurückgesetzt werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve();
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Zurücksetzen der Kundendaten wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("CUSTOMERS_DELETE_FAILED", "Die gespeicherten Kundendaten konnten nicht zurückgesetzt werden.", transaction.error);
          };
        });
      });
    }

    function assertPrescriptionResetAllowed(record) {
      const validated = normalizePrescriptionsRecord(record, tenantId).record;
      if (validated.prescriptions.length) throw prescriptionError("PRESCRIPTION_RESET_BLOCKED",
        "Zurücksetzen nicht möglich: Vorhandene Rezepte benötigen die Kunden und Geschäftsbereiche. Es wurde nichts gelöscht.");
    }

    function assertTreatmentResetAllowed(record) {
      const validated = normalizeTreatmentRecordsRecord(record, tenantId).record;
      if (validated.treatmentRecords.length) throw prescriptionError("TREATMENT_RECORD_RESET_BLOCKED",
        "Zurücksetzen nicht möglich: Vorhandene Behandlungsdokumentation benötigt Kunden und Geschäftsbereiche. Es wurde nichts gelöscht.");
    }

    // Generic writers are not a second completion, payment or correction path.
    // All stored receipts/vouchers are finalized business records, not drafts.
    // Compare the supplied entries before normalization can hide a change.
    function assertGenericBusinessWriteAllowed(existing, requested, key, code) {
      if ((existing != null && !Array.isArray(existing[key]))
        || !sameSerializableValue(existing?.[key] || [], requested[key])) {
        throw new PersistenceError(code,
          "Abgeschlossene Geschäftsdaten dürfen nur über den vorgesehenen Geschäftsvorgang gespeichert werden. Es wurde nichts verändert.");
      }
    }

    function assertBusinessResetAllowed(receipts, vouchers) {
      if ([[receipts, "receipts", constants.receiptsFormatVersion], [vouchers, "vouchers", constants.vouchersFormatVersion]]
        .some(([record, key, formatVersion]) => record != null && (
          record.tenantId !== tenantId || record.formatVersion !== formatVersion
          || !Array.isArray(record[key]) || record[key].length > 0))) {
        throw new PersistenceError("BUSINESS_DATA_RESET_BLOCKED",
          "Zurücksetzen nicht möglich: Es sind abgeschlossene Geschäftsdaten vorhanden. Es wurde nichts gelöscht.");
      }
    }

    async function readPrescriptions() {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        const transaction = database.transaction([prescriptionsStoreName, customersStoreName, storeName, catalogStoreName], "readonly");
        const requests = [prescriptionsStoreName, customersStoreName, storeName, catalogStoreName].map(name => transaction.objectStore(name).get(tenantId));
        transaction.oncomplete = () => {
          try {
            const record = normalizePrescriptionsRecord(requests[0].result, tenantId).record;
            validatePrescriptionReferences(record, requests[1].result?.customers || [], requests[2].result?.businessAreas || [], requests[3].result?.items || []);
            resolve(record);
          } catch (error) { reject(error); }
        };
        transaction.onabort = () => reject(prescriptionError("PRESCRIPTIONS_READ_FAILED", "Die Rezepte konnten nicht sicher geladen werden."));
        transaction.onerror = () => {};
      });
    }

    // One entry mutation against the latest persisted aggregate; no stale whole-list overwrites.
    function savePrescription(input, expectedUpdatedAt = null) {
      let draft;
      try { draft = cloneSerializable(input); validatePrescription(draft, tenantId); }
      catch (error) { return Promise.reject(error); }
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          const transaction = database.transaction([prescriptionsStoreName, customersStoreName, storeName, catalogStoreName, receiptsStoreName], "readwrite");
          let failure = null;
          let result = null;
          const requests = [prescriptionsStoreName, customersStoreName, storeName, catalogStoreName, receiptsStoreName]
            .map(name => transaction.objectStore(name).get(tenantId));
          let ready = 0;
          requests.forEach(request => { request.onsuccess = () => {
            if (++ready !== requests.length) return;
            try {
              const record = normalizePrescriptionsRecord(requests[0].result, tenantId).record;
              const customers = requests[1].result?.customers || [];
              const settings = normalizeSettingsRecord(requests[2].result, requests[2].result, tenantId).record;
              const areas = settings.businessAreas || [];
              const items = requests[3].result?.items || [];
              const receipts = requests[4].result
                ? normalizeReceiptsRecord(requests[4].result, requests[4].result, tenantId).record.receipts
                : [];
              validatePrescriptionReferences(record, customers, areas, items);
              const existing = record.prescriptions.find(entry => entry.id === draft.id);
              if ((existing && expectedUpdatedAt !== existing.updatedAt) || (!existing && expectedUpdatedAt !== null)) {
                throw prescriptionError("PRESCRIPTION_EDIT_CONFLICT", "Das Rezept wurde inzwischen geändert. Bitte erneut öffnen; deine Eingaben wurden nicht gespeichert.");
              }
              if (existing && (existing.companyId !== draft.companyId || existing.customerId !== draft.customerId || existing.createdAt !== draft.createdAt)) {
                throw prescriptionError("PRESCRIPTION_IDENTITY_CHANGED", "Die feste Rezeptzuordnung darf nicht verändert werden.");
              }
              if (existing && prescriptionUsage(existing, receipts).historicallyUsed) {
                const protectedKeys = ["companyId", "customerId", "businessAreaId", "prescribedOn", "treatmentText", "catalogItemId", "prescribedUnits", "internalNote"];
                if (protectedKeys.some(key => !sameSerializableValue(existing[key], draft[key]))) {
                  throw prescriptionError("PRESCRIPTION_USED_READ_ONLY", "Ein bereits verwendetes Rezept kann inhaltlich nicht mehr bearbeitet werden. Es kann weiterhin archiviert werden.");
                }
              }
              const area = areas.find(area => area.id === draft.businessAreaId);
              const customer = customers.find(customer => customer.id === draft.customerId);
              if (!customer || customer.active === false || !area || area.active === false || draft.companyId !== area.companyId
                || !businessAreaFeatures(area.features).prescriptionDocumentation
                || (existing && !areas.some(previous => previous.id === existing.businessAreaId && previous.active !== false
                  && businessAreaFeatures(previous.features).prescriptionDocumentation))) {
                throw prescriptionError("PRESCRIPTION_EDIT_DISABLED", "Neue Eingaben sind nur für aktive Kunden und aktivierte Geschäftsbereiche möglich. Vorhandene Rezepte bleiben lesbar.");
              }
              assertCompanyProductive(settings, draft.companyId, appBuild);
              const linkedItem = items.find(item => item.id === draft.catalogItemId);
              if (draft.catalogItemId && draft.catalogItemId !== existing?.catalogItemId
                && (!linkedItem || linkedItem.active === false || linkedItem.type !== "service" || linkedItem.businessAreaId !== draft.businessAreaId)) {
                throw prescriptionError("PRESCRIPTION_CATALOG_INVALID", "Bitte eine aktive Leistung dieses Geschäftsbereichs wählen oder Freitext verwenden.");
              }
              const now = new Date(Math.max(Date.now(), existing ? Date.parse(existing.updatedAt) + 1 : 0)).toISOString();
              const saved = { ...draft, createdAt: existing?.createdAt || now, updatedAt: now };
              if (existing) record.prescriptions[record.prescriptions.indexOf(existing)] = saved;
              else record.prescriptions.push(saved);
              record.updatedAt = now;
              normalizePrescriptionsRecord(record, tenantId);
              validatePrescriptionReferences(record, customers, areas, items);
              transaction.objectStore(prescriptionsStoreName).put(record);
              result = { record, prescription: saved };
            } catch (error) { failure = error; transaction.abort(); }
          }; });
          transaction.oncomplete = () => resolve(cloneSerializable(result));
          transaction.onabort = () => reject(failure || prescriptionError("PRESCRIPTION_SAVE_FAILED", "Das Rezept konnte nicht lokal gespeichert werden. Bitte erneut versuchen."));
          transaction.onerror = () => {};
        });
      });
    }

    async function readTreatmentRecords() {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        const storeNames = [treatmentRecordsStoreName, storeName, customersStoreName, receiptsStoreName, prescriptionsStoreName];
        const transaction = database.transaction(storeNames, "readonly");
        const requests = storeNames.map(name => transaction.objectStore(name).get(tenantId));
        transaction.oncomplete = () => {
          try {
            const record = normalizeTreatmentRecordsRecord(requests[0].result, tenantId).record;
            validateTreatmentRecordReferences(
              record,
              requests[1].result,
              requests[2].result?.customers || [],
              requests[3].result?.receipts || [],
              requests[4].result?.prescriptions || []
            );
            resolve(record);
          } catch (error) { reject(error); }
        };
        transaction.onabort = () => reject(prescriptionError("TREATMENT_RECORDS_READ_FAILED", "Die Behandlungsdokumentation konnte nicht sicher geladen werden."));
        transaction.onerror = () => {};
      });
    }

    async function readReceipts() {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        let settled = false;
        let result = null;
        let transaction;
        try {
          transaction = database.transaction(receiptsStoreName, "readonly");
          const request = transaction.objectStore(receiptsStoreName).get(tenantId);
          request.onsuccess = () => { result = request.result || null; };
          request.onerror = () => {
            if (settled) return;
            settled = true;
            reject(new PersistenceError("RECEIPTS_READ_FAILED", "Die gespeicherten Belege konnten nicht gelesen werden.", request.error));
          };
        } catch (cause) {
          reject(new PersistenceError("RECEIPTS_READ_FAILED", "Die gespeicherten Belege konnten nicht gelesen werden.", cause));
          return;
        }
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(result);
        };
        transaction.onabort = () => {
          if (settled) return;
          settled = true;
          reject(new PersistenceError("TRANSACTION_ABORTED", "Das Lesen der Belege wurde abgebrochen.", transaction.error));
        };
        transaction.onerror = () => {};
      });
    }

    function prepareReceiptsRecord(record) {
      let requestedSnapshot;
      try {
        requestedSnapshot = stripExcludedReceiptsData(cloneSerializable(record));
      } catch (error) {
        throw error;
      }
      if (!isPlainObject(requestedSnapshot) || requestedSnapshot.formatVersion !== constants.receiptsFormatVersion || !Array.isArray(requestedSnapshot.receipts)) {
        throw new PersistenceError("INVALID_DATA", "Der Belegdatensatz besitzt kein unterstütztes Format.");
      }
      if (nullableStringId(requestedSnapshot.tenantId) && requestedSnapshot.tenantId !== tenantId) {
        throw new PersistenceError("INVALID_DATA", "Der Belegdatensatz gehört zu einer anderen Instanz.");
      }
      requestedSnapshot.tenantId = tenantId;
      return requestedSnapshot;
    }

    function writeReceipts(record) {
      let requestedSnapshot;
      try {
        requestedSnapshot = prepareReceiptsRecord(record);
      } catch (error) {
        return Promise.reject(error);
      }
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let writtenRecord = null;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction([receiptsStoreName, storeName], "readwrite");
            const store = transaction.objectStore(receiptsStoreName);
            const settingsStore = transaction.objectStore(storeName);
            const readRequest = store.get(tenantId);
            const settingsRequest = settingsStore.get(tenantId);
            let ready = 0;
            readRequest.onerror = () => {
              transactionFailure = new PersistenceError("RECEIPTS_WRITE_FAILED", "Die Belege konnten nicht lokal gespeichert werden.", readRequest.error);
            };
            settingsRequest.onerror = () => {
              transactionFailure = new PersistenceError("RECEIPTS_WRITE_FAILED", "Die Unternehmenszuordnung der Belege konnte nicht geprüft werden.", settingsRequest.error);
            };
            const writeWhenReady = () => {
              ready += 1;
              if (ready !== 2 || transactionFailure) return;
              try {
                const existing = readRequest.result;
                const settings = settingsRequest.result;
                if (!settings) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Belege können ohne kanonisches Unternehmensprofil nicht gespeichert werden.");
                if (existing?.formatVersion > constants.receiptsFormatVersion) {
                  throw new PersistenceError("UNSUPPORTED_FORMAT", "Die gespeicherten Belege stammen aus einer neueren FRECKA-Version und wurden nicht überschrieben.");
                }
                if (existing?.formatVersion != null && existing.formatVersion < constants.receiptsFormatVersion) {
                  throw new PersistenceError("UNSUPPORTED_FORMAT", "Für diese ältere Belegformatversion ist noch keine Migration verfügbar.");
                }
                writtenRecord = normalizeReceiptsRecord(requestedSnapshot, requestedSnapshot, tenantId).record;
                if (existing?.receipts?.some(previous => (previous.correctionSnapshot !== undefined || previous.voucherSaleCancellationSnapshot !== undefined)
                  && !writtenRecord.receipts.some(receipt => receipt.id === previous.id))) {
                  throw new PersistenceError("CORRECTION_IMMUTABLE", "Bestätigte Rechnungskorrekturen dürfen nicht entfernt werden.");
                }
                writtenRecord.receipts.forEach(receipt => {
                  const previous = existing?.receipts?.find(entry => entry.id === receipt.id);
                  if ((previous?.correctionSnapshot !== undefined || previous?.voucherSaleCancellationSnapshot !== undefined) && !sameSerializableValue(previous, receipt)) {
                    throw new PersistenceError("CORRECTION_IMMUTABLE", "Bestätigte Rechnungskorrekturen dürfen nicht verändert werden.");
                  }
                  if (!previous && (receipt.correctionSnapshot !== undefined || receipt.voucherSaleCancellationSnapshot !== undefined)) {
                    throw new PersistenceError("CORRECTION_IMMUTABLE", "Neue Korrekturen müssen über den Korrekturabschluss gespeichert werden.");
                  }
                  if (previous?.voucherRedemptionTaxSnapshot !== undefined
                    && !sameSerializableValue(previous.voucherRedemptionTaxSnapshot, receipt.voucherRedemptionTaxSnapshot)) {
                    throw new PersistenceError("VOUCHER_REDEMPTION_TAX_CONFLICT", "Der historische Steuerkontext einer Gutscheineinlösung darf nicht verändert oder entfernt werden.");
                  }
                });
                writtenRecord = stripExcludedReceiptsData(mergePreservingUnknown(existing, writtenRecord));
                validateCompanyEntityReferences(settings, {
                  receipts: writtenRecord,
                  vouchers: { vouchers: [] },
                  prescriptions: { prescriptions: [] },
                  treatmentRecords: { treatmentRecords: [] }
                });
                assertGenericBusinessWriteAllowed(existing, requestedSnapshot, "receipts", "RECEIPTS_IMMUTABLE");
                // An unchanged write must not normalize or retimestamp history.
                if (existing) { writtenRecord = cloneSafe(existing); return; }
                writtenRecord.updatedAt = new Date().toISOString();
                const putRequest = store.put(writtenRecord);
                putRequest.onerror = () => {
                  transactionFailure = new PersistenceError("RECEIPTS_WRITE_FAILED", "Die Belege konnten nicht lokal gespeichert werden.", putRequest.error);
                };
              } catch (error) {
                transactionFailure = error instanceof PersistenceError
                  ? error
                  : new PersistenceError("RECEIPTS_WRITE_FAILED", "Die Belege konnten nicht lokal gespeichert werden.", error);
                try { transaction.abort(); } catch (abortError) {
                  if (!settled) {
                    settled = true;
                    reject(transactionFailure);
                  }
                }
              }
            };
            readRequest.onsuccess = writeWhenReady;
            settingsRequest.onsuccess = writeWhenReady;
          } catch (cause) {
            reject(new PersistenceError("RECEIPTS_WRITE_FAILED", "Die Belege konnten nicht lokal gespeichert werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve(cloneSafe(writtenRecord));
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Speichern der Belege wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("RECEIPTS_WRITE_FAILED", "Die Belege konnten nicht lokal gespeichert werden.", transaction.error);
          };
        });
      });
    }

    function deleteReceipts() {
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction([receiptsStoreName, treatmentRecordsStoreName, vouchersStoreName], "readwrite");
            const treatmentRequest = transaction.objectStore(treatmentRecordsStoreName).get(tenantId);
            const receiptsRequest = transaction.objectStore(receiptsStoreName).get(tenantId);
            const vouchersRequest = transaction.objectStore(vouchersStoreName).get(tenantId);
            let ready = 0;
            const completeCheck = () => {
              if (++ready !== 3) return;
              try {
                assertTreatmentResetAllowed(treatmentRequest.result);
                assertBusinessResetAllowed(receiptsRequest.result, vouchersRequest.result);
                const request = transaction.objectStore(receiptsStoreName).delete(tenantId);
                request.onerror = () => {
                  transactionFailure = new PersistenceError("RECEIPTS_DELETE_FAILED", "Die gespeicherten Belege konnten nicht zurückgesetzt werden.", request.error);
                };
              } catch (error) { transactionFailure = error; transaction.abort(); }
            };
            treatmentRequest.onsuccess = receiptsRequest.onsuccess = vouchersRequest.onsuccess = completeCheck;
            receiptsRequest.onerror = vouchersRequest.onerror = () => {
              transactionFailure = new PersistenceError("RECEIPTS_DELETE_FAILED", "Der vorhandene Geschäftsbestand konnte nicht sicher geprüft werden.");
            };
            treatmentRequest.onerror = () => {
              transactionFailure = new PersistenceError("RECEIPTS_DELETE_FAILED", "Die gespeicherten Belege konnten nicht zurückgesetzt werden.", treatmentRequest.error);
            };
          } catch (cause) {
            reject(new PersistenceError("RECEIPTS_DELETE_FAILED", "Die gespeicherten Belege konnten nicht zurückgesetzt werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve();
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Zurücksetzen der Belege wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("RECEIPTS_DELETE_FAILED", "Die gespeicherten Belege konnten nicht zurückgesetzt werden.", transaction.error);
          };
        });
      });
    }

    async function readVouchers() {
      const database = await openDatabase();
      return new Promise((resolve, reject) => {
        let settled = false;
        let result = null;
        let transaction;
        try {
          transaction = database.transaction(vouchersStoreName, "readonly");
          const request = transaction.objectStore(vouchersStoreName).get(tenantId);
          request.onsuccess = () => { result = request.result || null; };
          request.onerror = () => {
            if (settled) return;
            settled = true;
            reject(new PersistenceError("VOUCHERS_READ_FAILED", "Die gespeicherten Gutscheine konnten nicht gelesen werden.", request.error));
          };
        } catch (cause) {
          reject(new PersistenceError("VOUCHERS_READ_FAILED", "Die gespeicherten Gutscheine konnten nicht gelesen werden.", cause));
          return;
        }
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          resolve(result);
        };
        transaction.onabort = () => {
          if (settled) return;
          settled = true;
          reject(new PersistenceError("TRANSACTION_ABORTED", "Das Lesen der Gutscheine wurde abgebrochen.", transaction.error));
        };
        transaction.onerror = () => {};
      });
    }

    function prepareVouchersRecord(record) {
      let requestedSnapshot;
      try {
        requestedSnapshot = stripExcludedVouchersData(cloneSerializable(record));
      } catch (error) {
        throw error;
      }
      if (!isPlainObject(requestedSnapshot)
        || requestedSnapshot.formatVersion !== constants.vouchersFormatVersion
        || !Array.isArray(requestedSnapshot.vouchers)) {
        throw new PersistenceError("INVALID_DATA", "Der Gutscheindatensatz besitzt kein unterstütztes Format.");
      }
      if (nullableStringId(requestedSnapshot.tenantId) && requestedSnapshot.tenantId !== tenantId) {
        throw new PersistenceError("INVALID_DATA", "Der Gutscheindatensatz gehört zu einer anderen Instanz.");
      }
      assertUniqueVoucherSources(requestedSnapshot.vouchers);
      requestedSnapshot.tenantId = tenantId;
      return normalizeVouchersRecord(requestedSnapshot, requestedSnapshot, tenantId).record;
    }

    function writeVouchers(record) {
      let requestedSnapshot;
      let requestedSource;
      try {
        requestedSource = stripExcludedVouchersData(cloneSerializable(record));
        requestedSnapshot = prepareVouchersRecord(record);
      } catch (error) {
        return Promise.reject(error);
      }
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let writtenRecord = null;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction([vouchersStoreName, storeName, receiptsStoreName], "readwrite");
            const store = transaction.objectStore(vouchersStoreName);
            const readRequest = store.get(tenantId);
            const settingsRequest = transaction.objectStore(storeName).get(tenantId);
            const receiptsRequest = transaction.objectStore(receiptsStoreName).get(tenantId);
            let ready = 0;
            readRequest.onerror = () => {
              transactionFailure = new PersistenceError("VOUCHERS_WRITE_FAILED", "Die Gutscheine konnten nicht lokal gespeichert werden.", readRequest.error);
            };
            settingsRequest.onerror = () => {
              transactionFailure = new PersistenceError("VOUCHERS_WRITE_FAILED", "Die Unternehmenszuordnung der Gutscheine konnte nicht geprüft werden.", settingsRequest.error);
            };
            receiptsRequest.onerror = () => {
              transactionFailure = new PersistenceError("VOUCHERS_WRITE_FAILED", "Die Belegreferenzen der Gutscheine konnten nicht geprüft werden.", receiptsRequest.error);
            };
            const writeWhenReady = () => {
              ready += 1;
              if (ready !== 3 || transactionFailure) return;
              try {
                const existing = readRequest.result;
                const settings = settingsRequest.result;
                if (!settings) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Gutscheine können ohne kanonisches Unternehmensprofil nicht gespeichert werden.");
                if (existing?.formatVersion > constants.vouchersFormatVersion) {
                  throw new PersistenceError("UNSUPPORTED_FORMAT", "Die gespeicherten Gutscheine stammen aus einer neueren FRECKA-Version und wurden nicht überschrieben.");
                }
                const existingRecord = existing
                  ? normalizeVouchersRecord(existing, requestedSnapshot, tenantId).record
                  : null;
                if (existingRecord) {
                  requestedSnapshot.vouchers.forEach(nextVoucher => {
                    const previous = existingRecord.vouchers.find(voucher => voucher.id === nextVoucher.id);
                    if (!previous) return;
                    const immutableFields = [
                      "id", "companyId", "reference", "code", "issuedValueCents", "createdAt", "saleReceipt",
                      "businessAreaId", "serviceLocationId",
                      "companySnapshot", "brandingSnapshot", "businessAreaSnapshot", "serviceLocationSnapshot",
                      "customerSnapshot", "contextSnapshot", "presentationSnapshot", "configurationSnapshot", "cancellationReceiptId"
                    ];
                    if (immutableFields.some(field => JSON.stringify(previous[field]) !== JSON.stringify(nextVoucher[field]))) {
                      throw new PersistenceError("VOUCHER_SNAPSHOT_IMMUTABLE", "Gutscheinstammdaten und Verkaufssnapshots dürfen nach dem Verkauf nicht verändert werden.");
                    }
                    if (nextVoucher.history.length < previous.history.length
                      || previous.history.some((entry, index) => JSON.stringify(entry) !== JSON.stringify(nextVoucher.history[index]))) {
                      throw new PersistenceError("VOUCHER_HISTORY_IMMUTABLE", "Die bestehende Gutscheinhistorie darf nicht verändert oder gekürzt werden.");
                    }
                  });
                }
                writtenRecord = stripExcludedVouchersData(mergePreservingUnknown(existing, requestedSnapshot));
                writtenRecord.formatVersion = constants.vouchersFormatVersion;
                writtenRecord.tenantId = tenantId;
                validateCompanyEntityReferences(settings, {
                  receipts: receiptsRequest.result || { receipts: [] },
                  vouchers: writtenRecord,
                  prescriptions: { prescriptions: [] },
                  treatmentRecords: { treatmentRecords: [] }
                });
                assertGenericBusinessWriteAllowed(existing, requestedSource, "vouchers", "VOUCHERS_IMMUTABLE");
                if (existing) { writtenRecord = cloneSafe(existing); return; }
                writtenRecord.updatedAt = new Date().toISOString();
                const putRequest = store.put(writtenRecord);
                putRequest.onerror = () => {
                  transactionFailure = new PersistenceError("VOUCHERS_WRITE_FAILED", "Die Gutscheine konnten nicht lokal gespeichert werden.", putRequest.error);
                };
              } catch (error) {
                transactionFailure = error instanceof PersistenceError
                  ? error
                  : new PersistenceError("VOUCHERS_WRITE_FAILED", "Die Gutscheine konnten nicht lokal gespeichert werden.", error);
                try { transaction.abort(); } catch (abortError) {
                  if (!settled) {
                    settled = true;
                    reject(transactionFailure);
                  }
                }
              }
            };
            readRequest.onsuccess = writeWhenReady;
            settingsRequest.onsuccess = writeWhenReady;
            receiptsRequest.onsuccess = writeWhenReady;
          } catch (cause) {
            reject(new PersistenceError("VOUCHERS_WRITE_FAILED", "Die Gutscheine konnten nicht lokal gespeichert werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve(cloneSafe(writtenRecord));
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Speichern der Gutscheine wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("VOUCHERS_WRITE_FAILED", "Die Gutscheine konnten nicht lokal gespeichert werden.", transaction.error);
          };
        });
      });
    }

    function deleteVouchers() {
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let transaction;
          try {
            transaction = database.transaction([vouchersStoreName, receiptsStoreName], "readwrite");
            const vouchersRequest = transaction.objectStore(vouchersStoreName).get(tenantId);
            const receiptsRequest = transaction.objectStore(receiptsStoreName).get(tenantId);
            let ready = 0;
            const completeCheck = () => {
              if (++ready !== 2) return;
              try {
                assertBusinessResetAllowed(receiptsRequest.result, vouchersRequest.result);
                const request = transaction.objectStore(vouchersStoreName).delete(tenantId);
                request.onerror = () => {
                  transactionFailure = new PersistenceError("VOUCHERS_DELETE_FAILED", "Die gespeicherten Gutscheine konnten nicht zurückgesetzt werden.", request.error);
                };
              } catch (error) { transactionFailure = error; transaction.abort(); }
            };
            vouchersRequest.onsuccess = receiptsRequest.onsuccess = completeCheck;
            vouchersRequest.onerror = receiptsRequest.onerror = () => {
              transactionFailure = new PersistenceError("VOUCHERS_DELETE_FAILED", "Der vorhandene Geschäftsbestand konnte nicht sicher geprüft werden.");
            };
          } catch (cause) {
            reject(new PersistenceError("VOUCHERS_DELETE_FAILED", "Die gespeicherten Gutscheine konnten nicht zurückgesetzt werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve();
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Das Zurücksetzen der Gutscheine wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("VOUCHERS_DELETE_FAILED", "Die gespeicherten Gutscheine konnten nicht zurückgesetzt werden.", transaction.error);
          };
        });
      });
    }

    function prepareSettingsForReceiptCommit(existingSettings, requestedSettings) {
      if (existingSettings?.formatVersion > constants.settingsFormatVersion) {
        throw new PersistenceError("UNSUPPORTED_FORMAT", "Die gespeicherten Einstellungen stammen aus einer neueren FRECKA-Version.");
      }
      const normalizedRequested = normalizeSettingsRecord(requestedSettings, requestedSettings, tenantId).record;
      const normalizedExisting = existingSettings
        ? normalizeSettingsRecord(existingSettings, normalizedRequested, tenantId).record
        : normalizedRequested;
      const mergedInput = stripExcludedData(mergePreservingUnknown(normalizedExisting, normalizedRequested));
      const requestedById = new Map(normalizedRequested.companies.map(profile => [profile.id, profile]));
      const existingById = new Map(normalizedExisting.companies.map(profile => [profile.id, profile]));
      const companyIds = uniqueStrings([
        ...normalizedExisting.companies.map(profile => profile.id),
        ...normalizedRequested.companies.map(profile => profile.id)
      ]);
      mergedInput.companies = companyIds.map(companyId => {
        const existingProfile = existingById.get(companyId);
        const requestedProfile = requestedById.get(companyId);
        const baseProfile = mergePreservingUnknown(existingProfile || requestedProfile, requestedProfile || existingProfile);
        // Receipt completion must not edit voucher configuration. Use the
        // profile read inside this transaction, including an explicit reset
        // or the absence of configuration on a historical profile.
        if (existingProfile) {
          if (existingProfile.voucherSettings === undefined) delete baseProfile.voucherSettings;
          else baseProfile.voucherSettings = cloneSafe(existingProfile.voucherSettings);
        }
        const existingReceiptSettings = normalizeReceiptSettings(existingProfile?.receiptSettings, existingProfile?.receiptSettings);
        const requestedReceiptSettings = normalizeReceiptSettings(requestedProfile?.receiptSettings, requestedProfile?.receiptSettings);
        const authoritative = existingProfile ? existingReceiptSettings : requestedReceiptSettings;
        const numbering = cloneSafe(authoritative.numbering);
        receiptNumberTypes.forEach(type => {
          const existingMap = existingReceiptSettings.numbering.nextSequences[type] || {};
          const requestedMap = requestedReceiptSettings.numbering.nextSequences[type] || {};
          numbering.nextSequences[type] = {};
          uniqueStrings([...Object.keys(existingMap), ...Object.keys(requestedMap)]).forEach(year => {
            numbering.nextSequences[type][year] = Math.max(
              authoritative.startSequences?.[type] || 1,
              existingMap[year] || 0,
              requestedMap[year] || 0
            );
          });
        });
        const displayYear = authoritative.numbering.displayYear;
        return mergePreservingUnknown(baseProfile, {
          receiptSettings: normalizeReceiptSettings({
            ...baseProfile.receiptSettings,
            yearPrefix: displayYear,
            nextNumber: numbering.nextSequences.receipt[displayYear] || numbering.startSequences.receipt,
            numbering
          }, authoritative)
        });
      });
      const mergedSettings = normalizeSettingsRecord(mergedInput, normalizedRequested, tenantId).record;
      mergedSettings.updatedAt = new Date().toISOString();
      return mergedSettings;
    }

    function allocateReceiptNumber(settings, companyId, type, completedAt, currentReceipts, businessDate = "") {
      const candidate = previewReceiptNumber(settings, companyId, type, completedAt, currentReceipts, businessDate);
      const profile = companyProfileById(settings, companyId);
      profile.receiptSettings = normalizeReceiptSettings(profile.receiptSettings, profile.receiptSettings);
      const numbering = profile.receiptSettings.numbering;
      const { number: receiptNumber, sequence, year } = candidate;
      numbering.nextSequences[type][year] = sequence + 1;
      numbering.displayYear = year;
      profile.receiptSettings.yearPrefix = year;
      profile.receiptSettings.nextNumber = numbering.nextSequences.receipt[year] || numbering.startSequences.receipt;
      syncReceiptSettingsProjection(profile.receiptSettings);
      return { number: receiptNumber, sequence, year, profile };
    }

    function prepareReceiptCommit(draft, existingSettings, requestedSettings, currentReceipts, voucherSale = null, redemption = null) {
      const mergedSettings = prepareSettingsForReceiptCommit(existingSettings, requestedSettings);
      const existingById = currentReceipts.receipts.find(receipt => receipt.id === draft.id);
      if (existingById) {
        return { created: false, receipt: existingById, receiptsRecord: currentReceipts, settingsRecord: mergedSettings };
      }
      if (trimmedString(draft.note) || trimmedString(draft.internalNote)
        || [draft.activities, draft.activity].some(entries => Array.isArray(entries)
          && entries.some(entry => entry?.type === "receipt_note"))) {
        throw new PersistenceError("RECEIPT_NOTE_INVALID", "Interne Notizen können erst am gespeicherten Beleg ergänzt werden.");
      }
      if (draft.correctionSnapshot !== undefined || draft.voucherSaleCancellationSnapshot !== undefined || ["credit", "cancellation"].includes(draft.receiptType || draft.type)) {
        throw new PersistenceError("CORRECTION_IMMUTABLE", "Korrekturen müssen über den Korrekturabschluss gespeichert werden.");
      }
      if (!redemption && draft.voucherPayment != null) {
        throw new PersistenceError("VOUCHER_REDEMPTION_TAX_CONFLICT", "Eine Gutscheinzahlung muss über den atomaren Gutscheinabschluss gespeichert werden. Es wurde kein Beleg abgeschlossen.");
      }
      if (draft.voucherRedemptionTaxSnapshot !== undefined) {
        throw new PersistenceError("VOUCHER_REDEMPTION_TAX_CONFLICT", "Einlösungssteuer wird ausschließlich beim atomaren Gutscheinabschluss berechnet.");
      }
      const completedAt = stableIso(draft.completedAt, stableIso(draft.createdAt, new Date().toISOString()));
      const businessAreaId = nullableStringId(draft.businessAreaId)
        || nullableStringId(draft.businessAreaSnapshot?.id)
        || nullableStringId(draft.contextSnapshot?.businessArea?.id);
      const companyProfile = companyProfileForBusinessArea(mergedSettings, businessAreaId);
      assertCompanyProductive(mergedSettings, companyProfile.id, appBuild);
      const draftCompanyId = nullableStringId(draft.companyId);
      if (mergedSettings.companies.length > 1 && !draftCompanyId) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Belegentwurf besitzt keine eindeutige Unternehmenszuordnung.");
      }
      const serviceLocationId = nullableStringId(draft.serviceLocationId)
        || nullableStringId(draft.serviceLocationSnapshot?.id)
        || nullableStringId(draft.contextSnapshot?.serviceLocation?.id);
      if (serviceLocationId && companyProfileForServiceLocation(mergedSettings, serviceLocationId).id !== companyProfile.id) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Belegkontext enthält einen profilfremden Leistungsort.");
      }
      if (draftCompanyId && draftCompanyId !== companyProfile.id) {
        throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Belegentwurf gehört zu einem anderen Unternehmensprofil.");
      }
      if (voucherSale) {
        const authoritativeProfile = existingSettings?.companies?.find(profile => profile.id === companyProfile.id) || companyProfile;
        if (authoritativeProfile.taxSettings.status !== "vat" || companyProfile.taxSettings.status !== "vat"
          || !["de", "deu", "deutschland"].includes(trimmedString(authoritativeProfile.company.country).toLocaleLowerCase("de-DE"))) {
          throw new PersistenceError("VOUCHER_TAX_STATUS_UNSUPPORTED", "Dieser Gutscheinverkauf unterstützt nur fachlich eingerichtete regelbesteuerte Unternehmen in Deutschland. Bitte Einstellungen prüfen.");
        }
        const configuration = companyVoucherSettings(mergedSettings, companyProfile.id);
        const valueCents = centsFrom(voucherSale.issuedValueCents, voucherSale.issuedValue);
        const tax = calculateVoucherSaleTax(valueCents, configuration);
        if (centsFrom(voucherSale.currentValueCents, voucherSale.currentValue ?? valueCents / 100) !== valueCents
          || (voucherSale.status !== undefined && voucherSale.status !== "active")) {
          throw new PersistenceError("VOUCHER_SALE_VALUE_INVALID", "Ein neuer Gutschein muss mit seinem vollständigen Ursprungswert beginnen.");
        }
        if (Array.isArray(voucherSale.history) && voucherSale.history.length
          && (voucherSale.history.length !== 1 || voucherSale.history[0].type !== "sold"
            || centsFrom(voucherSale.history[0].amountCents, voucherSale.history[0].amount) !== valueCents
            || centsFrom(voucherSale.history[0].balanceAfterCents, voucherSale.history[0].balanceAfter) !== valueCents)) {
          throw new PersistenceError("VOUCHER_SALE_VALUE_INVALID", "Die initiale Verkaufshistorie stimmt nicht mit dem Gutscheinwert überein.");
        }
        if (!configuration.businessAreaIds.includes(businessAreaId)) throw new PersistenceError("VOUCHER_AREA_NOT_ALLOWED", "Für diesen Geschäftsbereich ist der Gutscheinverkauf nicht eingerichtet.");
        const sourcePositions = draft.positions || draft.items;
        if (draft.receiptKind !== "voucher-sale" || centsFrom(draft.totalCents, draft.total) !== valueCents
          || draft.paymentStatus !== "paid"
          || centsFrom(draft.discountCents, draft.discountTotal) !== 0 || !Array.isArray(sourcePositions) || sourcePositions.length !== 1
          || sourcePositions[0].type !== "voucher-sale" || Number(sourcePositions[0].quantity) !== 1
          || centsFrom(sourcePositions[0].unitPriceCents, sourcePositions[0].unitPrice) !== valueCents
          || centsFrom(sourcePositions[0].totalCents, sourcePositions[0].total) !== valueCents
          || centsFrom(sourcePositions[0].discountCents, sourcePositions[0].discountTotal) !== 0
          || centsFrom(sourcePositions[0].originalUnitPriceCents, sourcePositions[0].originalUnitPrice ?? valueCents / 100) !== valueCents
          || centsFrom(sourcePositions[0].originalTotalCents, sourcePositions[0].originalTotal ?? valueCents / 100) !== valueCents
          || (draft.originalTotal !== undefined && centsFrom(draft.subtotalCents, draft.originalTotal) !== valueCents)) {
          throw new PersistenceError("VOUCHER_SALE_VALUE_INVALID", "Gutscheinwert und Verkaufspreis müssen übereinstimmen. Rabatte und gemischte Verkaufsbelege werden nicht unterstützt.");
        }
        const company = draft.companySnapshot || draft.contextSnapshot?.company || companyProfile.company;
        const location = draft.serviceLocationSnapshot || draft.contextSnapshot?.serviceLocation;
        const day = new Intl.DateTimeFormat("sv-SE").format(new Date(completedAt));
        const invoice = prepareB2cInvoice({ totalCents: tax.taxableAtSale ? valueCents : 0,
          company: { ...company, taxNumber: location?.effectiveTaxNumber || company.taxNumber },
          customer: draft.customerSnapshot || draft.customer, serviceFrom: day, serviceTo: day, issuedOn: day });
        draft = { ...draft, companySnapshot: cloneSafe(company), voucherSaleTaxSnapshot: tax, taxTreatment: tax.treatment,
          invoiceSnapshot: tax.taxableAtSale ? invoice : null, taxSnapshot: null,
          totalCents: valueCents, total: valueCents / 100, netTotalCents: tax.netCents ?? 0, netTotal: (tax.netCents ?? 0) / 100,
          taxTotalCents: tax.taxCents, taxTotal: tax.taxCents / 100,
          taxBreakdown: tax.taxableAtSale ? [{ rate: tax.taxRate, netCents: tax.netCents, taxCents: tax.taxCents, grossCents: valueCents }] : [],
          positions: [{ ...sourcePositions[0], taxRate: tax.taxRate ?? 0, totalCents: valueCents,
            netCents: tax.netCents ?? 0, taxCents: tax.taxCents, netTotal: (tax.netCents ?? 0) / 100, taxAmount: tax.taxCents / 100 }]
        };
      } else {
        if (draft.receiptKind === "voucher-sale" || !isPlainObject(draft.invoiceSnapshot)) {
          throw new PersistenceError("INVOICE_DETAILS_REQUIRED", "Für einen neuen normalen Beleg fehlen die Rechnungsangaben.");
        }
        const company = draft.companySnapshot || draft.contextSnapshot?.company || companyProfile.company;
        const location = draft.serviceLocationSnapshot || draft.contextSnapshot?.serviceLocation;
        draft.invoiceSnapshot = prepareB2cInvoice({
          totalCents: centsFrom(draft.totalCents, draft.total),
          fullInvoice: draft.invoiceSnapshot.kind === "invoice",
          company: { ...company, taxNumber: location?.effectiveTaxNumber || company.taxNumber },
          customer: draft.customerSnapshot || draft.customer,
          serviceFrom: draft.invoiceSnapshot.serviceFrom,
          serviceTo: draft.invoiceSnapshot.serviceTo,
          issuedOn: draft.invoiceSnapshot.issuedOn
        });
        const pending = normalizeReceiptEntry({ ...draft, number: "pending", receiptNumber: "pending", companyId: companyProfile.id }, completedAt);
        validateNewReceiptTax(pending, companyProfile.taxSettings.status);
        draft.taxSnapshot = {
          status: companyProfile.taxSettings.status,
          notice: companyProfile.taxSettings.status === "small-business" ? "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG." : ""
        };
        if (redemption?.sale?.voucherSaleTaxSnapshot) {
          if (companyProfile.taxSettings.status !== "vat") throw new PersistenceError("VOUCHER_TAX_STATUS_UNSUPPORTED", "Der Steuerstatus hat sich geändert. Diese Gutscheineinlösung muss fachlich geklärt werden.");
          const projection = calculateVoucherRedemptionTax(pending.positions, redemption.sale.voucherSaleTaxSnapshot, redemption.amountCents, redemption.sale.id);
          draft = { ...draft, ...projection, netTotal: projection.netTotalCents / 100, taxTotal: projection.taxTotalCents / 100 };
        }
      }
      const allocated = allocateReceiptNumber(mergedSettings, companyProfile.id, "receipt", completedAt, currentReceipts, draft.date);
      const receipt = normalizeReceiptEntry({
        ...draft,
        companyId: companyProfile.id,
        number: allocated.number,
        receiptNumber: allocated.number,
        createdAt: stableIso(draft.createdAt, completedAt),
        completedAt,
        updatedAt: completedAt
      }, completedAt);
      if (!receipt) throw new PersistenceError("INVALID_DATA", "Der Beleg konnte nicht in das persistente Format überführt werden.");
      currentReceipts.receipts.unshift(receipt);
      currentReceipts.updatedAt = new Date().toISOString();
      return { created: true, receipt, receiptsRecord: currentReceipts, settingsRecord: mergedSettings };
    }

    function reviewPrescriptionAssignment(receiptDraft, prescriptionInput, seedReceiptsRecord) {
      let draft;
      let input;
      let seedRecord;
      try {
        draft = cloneSerializable(receiptDraft);
        input = cloneSerializable(prescriptionInput);
        seedRecord = prepareReceiptsRecord(seedReceiptsRecord);
      } catch (error) {
        return Promise.reject(error);
      }
      return openDatabase().then(database => new Promise((resolve, reject) => {
        let transaction;
        try {
          transaction = database.transaction([storeName, customersStoreName, prescriptionsStoreName, receiptsStoreName], "readonly");
          const settingsRequest = transaction.objectStore(storeName).get(tenantId);
          const customersRequest = transaction.objectStore(customersStoreName).get(tenantId);
          const prescriptionsRequest = transaction.objectStore(prescriptionsStoreName).get(tenantId);
          const receiptsRequest = transaction.objectStore(receiptsStoreName).get(tenantId);
          transaction.oncomplete = () => {
            try {
              const currentReceipts = receiptsRequest.result
                ? normalizeReceiptsRecord(receiptsRequest.result, seedRecord, tenantId).record
                : normalizeReceiptsRecord(seedRecord, seedRecord, tenantId).record;
              const review = prescriptionCheckoutReview(draft, input, settingsRequest.result, customersRequest.result,
                prescriptionsRequest.result, currentReceipts, tenantId);
              resolve(cloneSerializable(review));
            } catch (error) { reject(error); }
          };
          transaction.onabort = () => reject(prescriptionError("PRESCRIPTION_REVIEW_FAILED", "Die Rezeptzuordnung konnte nicht sicher geprüft werden."));
          transaction.onerror = () => {};
        } catch (error) { reject(error); }
      }));
    }

    function commitReceipt(receiptDraft, settingsRecord, seedReceiptsRecord, prescriptionInput = null, treatmentInput = null) {
      let draft;
      let requestedSettings;
      let seedRecord;
      let prescriptionSelection;
      let treatmentDraft;
      try {
        draft = cloneSerializable(receiptDraft);
        requestedSettings = stripExcludedData(cloneSerializable(settingsRecord));
        seedRecord = prepareReceiptsRecord(seedReceiptsRecord);
        prescriptionSelection = prescriptionInput == null ? null : cloneSerializable(prescriptionInput);
        treatmentDraft = treatmentInput == null ? null : cloneSerializable(treatmentInput);
      } catch (error) {
        return Promise.reject(error);
      }
      if (!isPlainObject(draft) || !nullableStringId(draft.id)) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der abzuschließende Beleg besitzt keine stabile ID."));
      }
      if (!isPlainObject(requestedSettings)
        || requestedSettings.formatVersion !== constants.settingsFormatVersion
        || !isPlainObject(activeCompanyProfile(requestedSettings).receiptSettings)) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Nummernstand für den Belegabschluss ist nicht verfügbar."));
      }
      if (nullableStringId(requestedSettings.tenantId) && requestedSettings.tenantId !== tenantId) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Die Einstellungen gehören zu einer anderen Instanz."));
      }
      requestedSettings.tenantId = tenantId;

      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let committedResult = null;
          let transaction;
          try {
            transaction = database.transaction([storeName, customersStoreName, prescriptionsStoreName, receiptsStoreName, treatmentRecordsStoreName], "readwrite");
            const settingsStore = transaction.objectStore(storeName);
            const customersStore = transaction.objectStore(customersStoreName);
            const prescriptionsStore = transaction.objectStore(prescriptionsStoreName);
            const receiptsStore = transaction.objectStore(receiptsStoreName);
            const treatmentStore = transaction.objectStore(treatmentRecordsStoreName);
            const settingsRequest = settingsStore.get(tenantId);
            const customersRequest = customersStore.get(tenantId);
            const prescriptionsRequest = prescriptionsStore.get(tenantId);
            const receiptsRequest = receiptsStore.get(tenantId);
            const treatmentRequest = treatmentStore.get(tenantId);
            let settingsReady = false;
            let customersReady = false;
            let prescriptionsReady = false;
            let receiptsReady = false;
            let treatmentReady = false;

            const fail = (code, message, cause) => {
              if (!transactionFailure) transactionFailure = new PersistenceError(code, message, cause);
            };
            const commitWhenReady = () => {
              if (!settingsReady || !customersReady || !prescriptionsReady || !receiptsReady || !treatmentReady || transactionFailure) return;
              try {
                const currentReceipts = receiptsRequest.result
                  ? normalizeReceiptsRecord(receiptsRequest.result, seedRecord, tenantId).record
                  : normalizeReceiptsRecord(seedRecord, seedRecord, tenantId).record;
                const existing = currentReceipts.receipts.find(receipt => receipt.id === draft.id);
                const commitDraft = existing ? draft : applyPrescriptionAtCommit(draft, prescriptionSelection, settingsRequest.result,
                  customersRequest.result, prescriptionsRequest.result, currentReceipts, tenantId);
                const prepared = prepareReceiptCommit(commitDraft, settingsRequest.result, requestedSettings, currentReceipts);
                const preparedTreatment = prepareTreatmentRecordAtCommit(
                  treatmentDraft,
                  prepared.receipt,
                  prepared.settingsRecord,
                  customersRequest.result,
                  prescriptionsRequest.result,
                  treatmentRequest.result || (settingsRequest.result ? null : emptyTreatmentRecordsRecord(tenantId)),
                  tenantId
                );
                if (!prepared.created && preparedTreatment.created) {
                  throw prescriptionError("TREATMENT_ATOMIC_CONFLICT", "Der Beleg ist bereits ohne passende Behandlungsdokumentation vorhanden. Es wurde nichts verändert.");
                }
                committedResult = {
                  ...prepared,
                  receipt: cloneSafe(prepared.receipt),
                  receiptsRecord: cloneSafe(prepared.receiptsRecord),
                  settingsRecord: attachLegacySettingsAliases(cloneSafe(prepared.settingsRecord)),
                  treatmentRecord: cloneSafe(preparedTreatment.treatmentRecord),
                  treatmentRecordsRecord: cloneSafe(preparedTreatment.record)
                };
                if (!prepared.created) return;
                const settingsPut = settingsStore.put(prepared.settingsRecord);
                const receiptsPut = receiptsStore.put(stripExcludedReceiptsData(prepared.receiptsRecord));
                const treatmentPut = preparedTreatment.created || (!treatmentRequest.result && !settingsRequest.result)
                  ? treatmentStore.put(preparedTreatment.record)
                  : null;
                settingsPut.onerror = () => fail("RECEIPT_COMMIT_FAILED", "Der Belegabschluss konnte nicht lokal gespeichert werden.", settingsPut.error);
                receiptsPut.onerror = () => fail("RECEIPT_COMMIT_FAILED", "Der Belegabschluss konnte nicht lokal gespeichert werden.", receiptsPut.error);
                if (treatmentPut) treatmentPut.onerror = () => fail("RECEIPT_COMMIT_FAILED", "Die Behandlungsdokumentation konnte nicht lokal gespeichert werden.", treatmentPut.error);
              } catch (error) {
                transactionFailure = error instanceof PersistenceError
                  ? error
                  : new PersistenceError("RECEIPT_COMMIT_FAILED", "Der Belegabschluss konnte nicht lokal gespeichert werden.", error);
                try { transaction.abort(); } catch (abortError) {
                  if (!settled) {
                    settled = true;
                    reject(transactionFailure);
                  }
                }
              }
            };

            settingsRequest.onerror = () => fail("RECEIPT_COMMIT_FAILED", "Der Nummernstand konnte nicht gelesen werden.", settingsRequest.error);
            customersRequest.onerror = () => fail("RECEIPT_COMMIT_FAILED", "Der Kunde der Rezeptzuordnung konnte nicht gelesen werden.", customersRequest.error);
            prescriptionsRequest.onerror = () => fail("RECEIPT_COMMIT_FAILED", "Das Rezept konnte nicht gelesen werden.", prescriptionsRequest.error);
            receiptsRequest.onerror = () => fail("RECEIPT_COMMIT_FAILED", "Die vorhandenen Belege konnten nicht gelesen werden.", receiptsRequest.error);
            treatmentRequest.onerror = () => fail("RECEIPT_COMMIT_FAILED", "Die Behandlungsdokumentation konnte nicht gelesen werden.", treatmentRequest.error);
            settingsRequest.onsuccess = () => { settingsReady = true; commitWhenReady(); };
            customersRequest.onsuccess = () => { customersReady = true; commitWhenReady(); };
            prescriptionsRequest.onsuccess = () => { prescriptionsReady = true; commitWhenReady(); };
            receiptsRequest.onsuccess = () => { receiptsReady = true; commitWhenReady(); };
            treatmentRequest.onsuccess = () => { treatmentReady = true; commitWhenReady(); };
          } catch (cause) {
            reject(new PersistenceError("RECEIPT_COMMIT_FAILED", "Der Belegabschluss konnte nicht lokal gespeichert werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else if (!committedResult) reject(new PersistenceError("RECEIPT_COMMIT_FAILED", "Der Belegabschluss wurde nicht bestätigt."));
            else resolve(committedResult);
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Der Belegabschluss wurde abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("RECEIPT_COMMIT_FAILED", "Der Belegabschluss konnte nicht lokal gespeichert werden.", transaction.error);
          };
        });
      });
    }

    function commitVoucherReceiptTransaction(mode, receiptDraft, voucherInput, settingsRecord, seedReceiptsRecord, seedVouchersRecord, prescriptionInput = null, treatmentInput = null) {
      let draft;
      let input;
      let prescriptionSelection;
      let treatmentDraft;
      let requestedSettings;
      let seedReceipts;
      let seedVouchers;
      try {
        draft = cloneSerializable(receiptDraft);
        input = cloneSerializable(voucherInput);
        prescriptionSelection = prescriptionInput == null ? null : cloneSerializable(prescriptionInput);
        treatmentDraft = treatmentInput == null ? null : cloneSerializable(treatmentInput);
        requestedSettings = stripExcludedData(cloneSerializable(settingsRecord));
        seedReceipts = prepareReceiptsRecord(seedReceiptsRecord);
        seedVouchers = prepareVouchersRecord(seedVouchersRecord);
      } catch (error) {
        return Promise.reject(error);
      }
      if (!isPlainObject(draft) || !nullableStringId(draft.id)) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der verknüpfte Beleg besitzt keine stabile ID."));
      }
      if (!isPlainObject(requestedSettings)
        || requestedSettings.formatVersion !== constants.settingsFormatVersion
        || !isPlainObject(activeCompanyProfile(requestedSettings).receiptSettings)) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Nummernstand für den Belegabschluss ist nicht verfügbar."));
      }
      if (nullableStringId(requestedSettings.tenantId) && requestedSettings.tenantId !== tenantId) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Die Einstellungen gehören zu einer anderen Instanz."));
      }
      requestedSettings.tenantId = tenantId;
      if (mode === "sale") {
        try {
          assertVoucherValueRange(input, "Der neue Gutschein besitzt einen ungültigen Ursprungs- oder Restwert.");
        } catch (error) {
          return Promise.reject(error);
        }
        if (!nullableStringId(input?.id) || !nullableStringId(input?.reference) || !normalizedVoucherCode(input?.code)) {
          return Promise.reject(new PersistenceError("INVALID_DATA", "Der neue Gutschein besitzt keine stabile ID, Referenz oder keinen sichtbaren Code."));
        }
      } else if (mode === "sale-cancellation") {
        if (!nullableStringId(input?.voucherReference) || input.reason !== "confirmed-refund") {
          return Promise.reject(new PersistenceError("VOUCHER_REFUND_REQUIRED", "Nur eine vollständig bestätigte Rückzahlung ist freigegeben. Fehlbuchungen ohne Geldfluss sind hier gesperrt."));
        }
      } else if (mode === "redemption") {
        if (!nullableStringId(input?.voucherReference) || !Number.isInteger(input?.amountCents) || input.amountCents <= 0) {
          return Promise.reject(new PersistenceError("INVALID_DATA", "Die Gutscheineinlösung besitzt keine gültige Referenz oder keinen gültigen Betrag."));
        }
      } else {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Gutscheinvorgang wird nicht unterstützt."));
      }

      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let committedResult = null;
          let transaction;
          try {
            transaction = database.transaction([storeName, customersStoreName, prescriptionsStoreName, receiptsStoreName, vouchersStoreName, treatmentRecordsStoreName], "readwrite");
            const settingsStore = transaction.objectStore(storeName);
            const customersStore = transaction.objectStore(customersStoreName);
            const prescriptionsStore = transaction.objectStore(prescriptionsStoreName);
            const receiptsStore = transaction.objectStore(receiptsStoreName);
            const vouchersStore = transaction.objectStore(vouchersStoreName);
            const treatmentStore = transaction.objectStore(treatmentRecordsStoreName);
            const settingsRequest = settingsStore.get(tenantId);
            const customersRequest = customersStore.get(tenantId);
            const prescriptionsRequest = prescriptionsStore.get(tenantId);
            const receiptsRequest = receiptsStore.get(tenantId);
            const vouchersRequest = vouchersStore.get(tenantId);
            const treatmentRequest = treatmentStore.get(tenantId);
            let settingsReady = false;
            let customersReady = false;
            let prescriptionsReady = false;
            let receiptsReady = false;
            let vouchersReady = false;
            let treatmentReady = false;
            const fail = (code, message, cause) => {
              if (!transactionFailure) transactionFailure = new PersistenceError(code, message, cause);
            };
            const abortWith = error => {
              transactionFailure = error instanceof PersistenceError
                ? error
                : new PersistenceError("VOUCHER_COMMIT_FAILED", "Der Gutscheinvorgang konnte nicht lokal gespeichert werden.", error);
              try { transaction.abort(); } catch (abortError) {
                if (!settled) {
                  settled = true;
                  reject(transactionFailure);
                }
              }
            };
            const commitWhenReady = () => {
              if (!settingsReady || !customersReady || !prescriptionsReady || !receiptsReady || !vouchersReady || !treatmentReady || transactionFailure) return;
              try {
                const currentReceipts = receiptsRequest.result
                  ? normalizeReceiptsRecord(receiptsRequest.result, seedReceipts, tenantId).record
                  : normalizeReceiptsRecord(seedReceipts, seedReceipts, tenantId).record;
                const currentVouchers = vouchersRequest.result
                  ? normalizeVouchersRecord(vouchersRequest.result, seedVouchers, tenantId).record
                  : normalizeVouchersRecord(seedVouchers, seedVouchers, tenantId).record;
                const existingReceipt = currentReceipts.receipts.find(receipt => receipt.id === draft.id);
                let voucher;

                if (mode === "sale-cancellation") {
                  if (!settingsRequest.result) throw new PersistenceError("VOUCHER_CANCELLATION_INVALID", "Der gespeicherte Gutscheinbestand fehlt.");
                  const settings = normalizeSettingsRecord(settingsRequest.result, settingsRequest.result, tenantId).record;
                  voucher = currentVouchers.vouchers.find(entry => entry.reference === input.voucherReference);
                  if (!voucher) throw new PersistenceError("VOUCHER_NOT_FOUND", "Der Gutschein wurde nicht gefunden.");
                  const source = currentReceipts.receipts.find(entry => entry.id === voucher.saleReceipt?.id);
                  if (!source || !source.voucherSaleTaxSnapshot) throw new PersistenceError("VOUCHER_CANCELLATION_INVALID", "Die steuerliche Einordnung des historischen Gutscheinverkaufs ist ungeklärt. Ein Verkaufsstorno ist hier nicht möglich.");
                  assertCompanyProductive(settings, source.companyId, appBuild);
                  if (input.companyId !== source.companyId || voucher.companyId !== source.companyId) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Gutschein gehört nicht zum gewählten Unternehmen.");
                  const refund = { confirmed: input.refund?.confirmed, amountCents: input.refund?.amountCents,
                    date: input.refund?.date, method: input.refund?.method, paymentChoiceId: input.refund?.paymentChoiceId };
                  const existingCancellation = currentReceipts.receipts.find(entry => entry.id === voucher.cancellationReceiptId);
                  if (existingCancellation) {
                    validateVoucherReceiptInvariant([source, existingCancellation], [voucher]);
                    if (!sameSerializableValue(refund, existingCancellation.voucherSaleCancellationSnapshot.refund)
                      || (existingReceipt && existingReceipt.id !== existingCancellation.id)) throw new PersistenceError("VOUCHER_CANCELLATION_INVALID", "Dieser Gutschein wurde bereits mit einer anderen Rückzahlungsbestätigung storniert.");
                    committedResult = { created: false, receipt: existingCancellation, voucher, receiptsRecord: currentReceipts, vouchersRecord: currentVouchers, settingsRecord: attachLegacySettingsAliases(settings) };
                    return;
                  }
                  if (existingReceipt || source.status !== "completed" || source.receiptType !== "receipt" || source.paymentStatus !== "paid"
                    || voucher.status !== "active" || voucher.currentValueCents !== voucher.issuedValueCents
                    || voucher.history.length !== 1 || voucher.history[0].type !== "sold"
                    || voucher.redemptionReferences.length || (voucher.redemptionReceipts || []).length
                    || source.references.correctionIds.length || source.references.correctionNumbers.length
                    || currentReceipts.receipts.some(entry => entry.voucherPayment?.reference === voucher.reference
                      || entry.companyId === source.companyId && (entry.references?.originalReceiptId === source.id
                        || !entry.references?.originalReceiptId && entry.references?.originalReceiptNumber === source.number))) {
                    throw new PersistenceError("VOUCHER_NOT_UNUSED", "Nur ein noch nie eingelöster, ungekürzter Gutschein kann vollständig storniert werden.");
                  }
                  validateVoucherCommitInvariant("sale", source, voucher);
                  const profile = companyProfileById(settings, source.companyId);
                  if (refund?.confirmed !== true || refund.amountCents !== voucher.issuedValueCents
                    || !profile.paymentChoices.some(choice => choice.active && choice.id !== "voucher" && choice.id === refund.paymentChoiceId && choice.title === refund.method)) {
                    throw new PersistenceError("VOUCHER_REFUND_REQUIRED", "Bitte die vollständige Rückzahlung und ihren tatsächlichen Zahlungsweg bestätigen.");
                  }
                  const completedAt = new Date().toISOString();
                  if (typeof refund.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(refund.date)
                    || !Number.isFinite(Date.parse(`${refund.date}T12:00:00Z`)) || new Date(`${refund.date}T12:00:00Z`).toISOString().slice(0, 10) !== refund.date
                    || refund.date < localDateKey(source.completedAt) || refund.date > localDateKey(completedAt)) {
                    throw new PersistenceError("VOUCHER_REFUND_REQUIRED", "Bitte das tatsächliche Rückzahlungsdatum zwischen Verkauf und heute angeben.");
                  }
                  const tax = source.voucherSaleTaxSnapshot;
                  const allocated = allocateReceiptNumber(settings, source.companyId, "cancellation", completedAt, currentReceipts);
                  const position = normalizeReceiptPosition({ ...source.positions[0], unitPriceCents: -tax.valueCents, originalUnitPriceCents: -tax.valueCents,
                    totalCents: -tax.valueCents, originalTotalCents: -tax.valueCents, netCents: -(tax.netCents ?? 0), taxCents: -tax.taxCents });
                  const correction = normalizeReceiptEntry({ id: draft.id, companyId: source.companyId, number: allocated.number,
                    receiptType: "cancellation", status: "cancelled", receiptKind: "voucher-sale-cancellation", voucherReference: voucher.reference,
                    voucherSaleCancellationSnapshot: { formatVersion: 1, voucherReference: voucher.reference, saleReceiptId: source.id, sourceTaxSnapshot: cloneSafe(tax), refund },
                    references: { originalReceiptId: source.id, originalReceiptNumber: source.number, correctionIds: [], correctionNumbers: [] },
                    businessAreaId: source.businessAreaId, businessAreaSnapshot: source.businessAreaSnapshot,
                    serviceLocationId: source.serviceLocationId, serviceLocationSnapshot: source.serviceLocationSnapshot,
                    companySnapshot: source.companySnapshot, brandingSnapshot: source.brandingSnapshot, contextSnapshot: source.contextSnapshot,
                    customerId: source.customerId, customerSnapshot: source.customerSnapshot, taxSnapshot: null,
                    invoiceSnapshot: cloneSafe(source.invoiceSnapshot), receiptTextSnapshot: cloneSafe(source.receiptTextSnapshot),
                    positions: [position], totalCents: -tax.valueCents, subtotalCents: -tax.valueCents,
                    netTotalCents: -(tax.netCents ?? 0), taxTotalCents: -tax.taxCents, taxBreakdown: tax.taxableAtSale
                      ? [{ rate: tax.taxRate, netCents: -tax.netCents, taxCents: -tax.taxCents, grossCents: -tax.valueCents }] : [],
                    paymentStatus: "paid", paymentMethod: null, paymentRecordedAt: null, paymentEvents: [],
                    date: new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(completedAt)), time: new Intl.DateTimeFormat("de-DE", { timeStyle: "short" }).format(new Date(completedAt)),
                    createdAt: completedAt, completedAt, updatedAt: completedAt,
                    activities: [{ label: "Gutscheinverkauf storniert; vollständige Rückzahlung bestätigt", occurredAt: completedAt }]
                  }, completedAt);
                  currentReceipts.receipts.unshift(correction);
                  source.status = "cancelled";
                  source.references.correctionIds = uniqueStrings([...(source.references.correctionIds || []), correction.id]);
                  source.references.correctionNumbers = uniqueStrings([...(source.references.correctionNumbers || []), correction.number]);
                  source.activities.push({ label: `Gutscheinverkauf storniert durch ${correction.number}`, occurredAt: completedAt });
                  source.activity = source.activities; source.updatedAt = completedAt;
                  voucher = normalizeVoucherEntry({ ...voucher, currentValueCents: 0, currentValue: 0, status: "cancelled", cancellationReceiptId: correction.id,
                    history: [...voucher.history, { id: `voucher_cancel_${correction.id}`, type: "cancelled", occurredAt: completedAt,
                      date: refund.date, time: "", amountCents: tax.valueCents, balanceAfterCents: 0, receiptReference: correction.id, receiptNumber: correction.number }], updatedAt: completedAt }, completedAt);
                  currentVouchers.vouchers.splice(currentVouchers.vouchers.findIndex(entry => entry.reference === voucher.reference), 1, voucher);
                  validateVoucherReceiptInvariant([source, correction], [voucher]);
                  validateCompanyEntityReferences(settings, { receipts: currentReceipts, vouchers: currentVouchers });
                  currentReceipts.updatedAt = completedAt; currentVouchers.updatedAt = completedAt; settings.updatedAt = completedAt;
                  committedResult = { created: true, receipt: correction, voucher, receiptsRecord: currentReceipts, vouchersRecord: currentVouchers, settingsRecord: attachLegacySettingsAliases(settings) };
                } else if (mode === "sale") {
                  const duplicate = currentVouchers.vouchers.find(entry => (
                    entry.id === input.id
                    || entry.reference === input.reference
                    || entry.normalizedCode === normalizedVoucherCode(input.code)
                  ));
                  if (existingReceipt || duplicate) {
                    if (existingReceipt && duplicate
                      && existingReceipt.voucherReference === duplicate.reference
                      && duplicate.saleReceipt?.id === existingReceipt.id) {
                      validateVoucherCommitInvariant("sale", existingReceipt, duplicate, currentReceipts.receipts);
                      const mergedSettings = prepareSettingsForReceiptCommit(settingsRequest.result, requestedSettings);
                      committedResult = {
                        created: false,
                        receipt: cloneSafe(existingReceipt),
                        voucher: cloneSafe(duplicate),
                        receiptsRecord: cloneSafe(currentReceipts),
                        vouchersRecord: cloneSafe(currentVouchers),
                        settingsRecord: attachLegacySettingsAliases(cloneSafe(mergedSettings))
                      };
                      return;
                    }
                    throw new PersistenceError(
                      duplicate ? "VOUCHER_DUPLICATE" : "VOUCHER_ATOMIC_CONFLICT",
                      duplicate
                        ? "Ein Gutschein mit derselben ID, Referenz oder demselben Code ist bereits vorhanden."
                        : "Der Verkaufsbeleg ist bereits ohne passenden Gutschein vorhanden. Der Vorgang wurde nicht verändert."
                    );
                  }
                  const preparedReceipt = prepareReceiptCommit(draft, settingsRequest.result, requestedSettings, currentReceipts, input);
                  const soldHistory = Array.isArray(input.history) && input.history.length
                    ? input.history.map(entry => ({ ...entry }))
                    : [{ type: "sold", amountCents: centsFrom(input.issuedValueCents, input.issuedValue), balanceAfterCents: centsFrom(input.issuedValueCents, input.issuedValue) }];
                  const soldIndex = Math.max(0, soldHistory.findIndex(entry => entry.type === "sold"));
                  soldHistory[soldIndex] = {
                    ...soldHistory[soldIndex],
                    receiptReference: preparedReceipt.receipt.id,
                    receiptNumber: preparedReceipt.receipt.number,
                    occurredAt: stableIso(soldHistory[soldIndex]?.occurredAt, preparedReceipt.receipt.completedAt)
                  };
                  if (nullableStringId(input.companyId) && input.companyId !== preparedReceipt.receipt.companyId) {
                    throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Gutschein und Verkaufsbeleg gehören zu unterschiedlichen Unternehmensprofilen.");
                  }
                  const configurationSnapshot = createVoucherConfigurationSnapshot(
                    preparedReceipt.settingsRecord, preparedReceipt.receipt.companyId, preparedReceipt.receipt.completedAt
                  );
                  if (input.configurationSnapshot !== undefined) {
                    validateVoucherConfigurationSnapshot(input.configurationSnapshot, preparedReceipt.receipt.companyId);
                    if (!sameSerializableValue(input.configurationSnapshot, configurationSnapshot)) {
                      throw new PersistenceError("VOUCHER_SETTINGS_INVALID", "Der Verkaufssnapshot stimmt nicht mit der Gutschein-Einrichtung überein.");
                    }
                  }
                  voucher = normalizeVoucherEntry({
                    ...input,
                    configurationSnapshot: configurationSnapshot || undefined,
                    companyId: preparedReceipt.receipt.companyId,
                    saleReceipt: {
                      ...(isPlainObject(input.saleReceipt) ? input.saleReceipt : {}),
                      id: preparedReceipt.receipt.id,
                      reference: preparedReceipt.receipt.id,
                      number: preparedReceipt.receipt.number,
                      soldAt: preparedReceipt.receipt.completedAt
                    },
                    saleReceiptReference: preparedReceipt.receipt.id,
                    history: soldHistory,
                    qrReference: nullableStringId(input.qrReference) || input.reference,
                    createdAt: stableIso(input.createdAt, preparedReceipt.receipt.completedAt),
                    updatedAt: preparedReceipt.receipt.completedAt
                  }, preparedReceipt.receipt.completedAt);
                  assertVoucherValueRange(voucher);
                  validateVoucherCommitInvariant("sale", preparedReceipt.receipt, voucher);
                  currentVouchers.vouchers.unshift(voucher);
                  currentVouchers.updatedAt = new Date().toISOString();
                  committedResult = {
                    ...preparedReceipt,
                    voucher,
                    vouchersRecord: currentVouchers
                  };
                } else {
                  voucher = currentVouchers.vouchers.find(entry => entry.reference === input.voucherReference) || null;
                  if (!voucher) throw new PersistenceError("VOUCHER_NOT_FOUND", "Gutschein wurde nicht gefunden.");
                  if (existingReceipt) {
                    const existingEvent = voucher.history.find(entry => entry.receiptNumber === existingReceipt.number);
                    if (!existingEvent || existingReceipt.voucherReference !== voucher.reference) {
                      throw new PersistenceError("VOUCHER_ATOMIC_CONFLICT", "Der Einlösungsbeleg ist bereits ohne passende Gutscheinbuchung vorhanden.");
                    }
                    validateVoucherCommitInvariant("redemption", existingReceipt, voucher);
                    const mergedSettings = prepareSettingsForReceiptCommit(settingsRequest.result, requestedSettings);
                    const preparedExistingTreatment = prepareTreatmentRecordAtCommit(
                      treatmentDraft,
                      existingReceipt,
                      mergedSettings,
                      customersRequest.result,
                      prescriptionsRequest.result,
                      treatmentRequest.result || (settingsRequest.result ? null : emptyTreatmentRecordsRecord(tenantId)),
                      tenantId
                    );
                    if (preparedExistingTreatment.created) {
                      throw prescriptionError("TREATMENT_ATOMIC_CONFLICT", "Der Beleg ist bereits ohne passende Behandlungsdokumentation vorhanden. Es wurde nichts verändert.");
                    }
                    committedResult = {
                      created: false,
                      receipt: cloneSafe(existingReceipt),
                      voucher: cloneSafe(voucher),
                      receiptsRecord: cloneSafe(currentReceipts),
                      vouchersRecord: cloneSafe(currentVouchers),
                      settingsRecord: attachLegacySettingsAliases(cloneSafe(mergedSettings)),
                      treatmentRecord: cloneSafe(preparedExistingTreatment.treatmentRecord),
                      treatmentRecordsRecord: cloneSafe(preparedExistingTreatment.record)
                    };
                    return;
                  }
                  const sale = currentReceipts.receipts.find(receipt => receipt.id === voucher.saleReceipt?.id);
                  if (voucher.status === "cancelled") throw new PersistenceError("VOUCHER_CANCELLED", "Dieser Gutschein wurde storniert.");
                  const redemptionAreaId = nullableStringId(draft.businessAreaId) || nullableStringId(draft.businessAreaSnapshot?.id) || nullableStringId(draft.contextSnapshot?.businessArea?.id);
                  if (sale?.voucherSaleTaxSnapshot && (companyProfileForBusinessArea(settingsRequest.result || requestedSettings, redemptionAreaId).id !== voucher.companyId
                    || (nullableStringId(draft.companyId) && draft.companyId !== voucher.companyId))) {
                    throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Gutschein und Einlösungsbeleg gehören zu unterschiedlichen Unternehmensprofilen.");
                  }
                  if (sale?.voucherSaleTaxSnapshot && !voucher.configurationSnapshot.configuration.businessAreaIds.includes(
                    redemptionAreaId
                  )) throw new PersistenceError("VOUCHER_AREA_NOT_ALLOWED", "Dieser Gutschein ist in diesem Geschäftsbereich nicht gültig.");
                  if (sale?.voucherSaleTaxSnapshot) {
                    validateVoucherCommitInvariant("sale", sale, voucher);
                    const total = centsFrom(draft.totalCents, draft.total);
                    const remainder = total - input.amountCents;
                    const profile = companyProfileForBusinessArea(settingsRequest.result || requestedSettings, redemptionAreaId);
                    if (profile.taxSettings.status !== "vat"
                      || !["de", "deu", "deutschland"].includes(trimmedString(profile.company.country).toLocaleLowerCase("de-DE"))) {
                      throw new PersistenceError("VOUCHER_TAX_STATUS_UNSUPPORTED", "Steuerstatus oder Unternehmenssitz haben sich geändert. Diese Gutscheineinlösung muss fachlich geklärt werden.");
                    }
                    const payment = draft.remainderPayment;
                    if (draft.paymentStatus !== "paid" || input.amountCents !== Math.min(total, voucher.currentValueCents)
                      || (remainder > 0 ? !isPlainObject(payment)
                        || centsFrom(payment.amountCents, payment.amount) !== remainder
                        || !profile.paymentChoices.some(choice => choice.active && choice.id !== "voucher" && choice.title === payment.method)
                        : payment != null)) {
                      throw new PersistenceError("VOUCHER_PAYMENT_CONFLICT", "Bitte den Gutscheinbetrag und genau eine aktive Zahlungsart für die vollständige Restzahlung prüfen.");
                    }
                  }
                  if (voucher.status === "cancelled") throw new PersistenceError("VOUCHER_CANCELLED", "Dieser Gutschein wurde storniert.");
                  if (!["active", "partially_redeemed"].includes(voucher.status) || voucher.currentValueCents <= 0) {
                    throw new PersistenceError("VOUCHER_REDEEMED", "Dieser Gutschein wurde bereits vollständig eingelöst.");
                  }
                  if (input.amountCents > voucher.currentValueCents) {
                    throw new PersistenceError("INVALID_VOUCHER_VALUE", "Der Einlösungsbetrag ist größer als der verfügbare Restwert.");
                  }
                  const balanceBeforeCents = voucher.currentValueCents;
                  const balanceAfterCents = balanceBeforeCents - input.amountCents;
                  const redemptionDraft = {
                    ...draft,
                    voucherReference: voucher.reference,
                    voucherPayment: {
                      ...(isPlainObject(draft.voucherPayment) ? draft.voucherPayment : {}),
                      reference: voucher.reference,
                      code: voucher.code,
                      amountCents: input.amountCents,
                      balanceBeforeCents,
                      balanceAfterCents,
                      amount: input.amountCents / 100,
                      balanceBefore: balanceBeforeCents / 100,
                      balanceAfter: balanceAfterCents / 100
                    }
                  };
                  const prescriptionDraft = applyPrescriptionAtCommit(redemptionDraft, prescriptionSelection, settingsRequest.result,
                    customersRequest.result, prescriptionsRequest.result, currentReceipts, tenantId);
                  const preparedReceipt = prepareReceiptCommit(prescriptionDraft, settingsRequest.result, requestedSettings, currentReceipts, null, { sale, amountCents: input.amountCents });
                  if (voucher.companyId !== preparedReceipt.receipt.companyId) {
                    throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Gutschein und Einlösungsbeleg gehören zu unterschiedlichen Unternehmensprofilen.");
                  }
                  const preparedTreatment = prepareTreatmentRecordAtCommit(
                    treatmentDraft,
                    preparedReceipt.receipt,
                    preparedReceipt.settingsRecord,
                    customersRequest.result,
                    prescriptionsRequest.result,
                    treatmentRequest.result || (settingsRequest.result ? null : emptyTreatmentRecordsRecord(tenantId)),
                    tenantId
                  );
                  const occurredAt = stableIso(input.occurredAt, preparedReceipt.receipt.completedAt);
                  const historyEntry = {
                    id: `voucher_history_${voucher.reference.replace(/[^A-Za-z0-9]+/g, "_")}_${preparedReceipt.receipt.id.replace(/[^A-Za-z0-9]+/g, "_")}`,
                    type: balanceAfterCents === 0 ? "full_redemption" : "partial_redemption",
                    occurredAt,
                    date: stringValue(input.date, preparedReceipt.receipt.date),
                    time: stringValue(input.time, preparedReceipt.receipt.time),
                    amountCents: input.amountCents,
                    amount: input.amountCents / 100,
                    balanceAfterCents,
                    balanceAfter: balanceAfterCents / 100,
                    receiptReference: preparedReceipt.receipt.id,
                    receiptNumber: preparedReceipt.receipt.number
                  };
                  voucher = normalizeVoucherEntry({
                    ...voucher,
                    currentValueCents: balanceAfterCents,
                    currentValue: balanceAfterCents / 100,
                    status: balanceAfterCents === 0 ? "redeemed" : "partially_redeemed",
                    redemptionReferences: [...voucher.redemptionReferences, preparedReceipt.receipt.number],
                    redemptionReceipts: [
                      ...(Array.isArray(voucher.redemptionReceipts) ? voucher.redemptionReceipts : []),
                      { id: preparedReceipt.receipt.id, number: preparedReceipt.receipt.number, amountCents: input.amountCents, occurredAt }
                    ],
                    history: [...voucher.history, historyEntry],
                    updatedAt: occurredAt
                  }, occurredAt);
                  validateVoucherCommitInvariant("redemption", preparedReceipt.receipt, voucher);
                  const voucherIndex = currentVouchers.vouchers.findIndex(entry => entry.reference === voucher.reference);
                  currentVouchers.vouchers.splice(voucherIndex, 1, voucher);
                  currentVouchers.updatedAt = new Date().toISOString();
                  committedResult = {
                    ...preparedReceipt,
                    voucher,
                    vouchersRecord: currentVouchers,
                    treatmentRecord: preparedTreatment.treatmentRecord,
                    treatmentRecordsRecord: preparedTreatment.record,
                    treatmentRecordCreated: preparedTreatment.created
                  };
                }

                const settingsPut = settingsStore.put(committedResult.settingsRecord);
                const receiptsPut = receiptsStore.put(stripExcludedReceiptsData(committedResult.receiptsRecord));
                const vouchersPut = vouchersStore.put(stripExcludedVouchersData(committedResult.vouchersRecord));
                const treatmentPut = committedResult.treatmentRecordCreated || (!treatmentRequest.result && !settingsRequest.result)
                  ? treatmentStore.put(committedResult.treatmentRecordsRecord || emptyTreatmentRecordsRecord(tenantId))
                  : null;
                settingsPut.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Der Nummernstand des Gutscheinvorgangs konnte nicht gespeichert werden.", settingsPut.error);
                receiptsPut.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Der verknüpfte Beleg konnte nicht gespeichert werden.", receiptsPut.error);
                vouchersPut.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Der Gutschein und seine Historie konnten nicht gespeichert werden.", vouchersPut.error);
                if (treatmentPut) treatmentPut.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Die Behandlungsdokumentation konnte nicht gespeichert werden.", treatmentPut.error);
              } catch (error) {
                abortWith(error);
              }
            };
            settingsRequest.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Der Nummernstand konnte nicht gelesen werden.", settingsRequest.error);
            customersRequest.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Der Kunde der Rezeptzuordnung konnte nicht gelesen werden.", customersRequest.error);
            prescriptionsRequest.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Das Rezept konnte nicht gelesen werden.", prescriptionsRequest.error);
            receiptsRequest.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Die vorhandenen Belege konnten nicht gelesen werden.", receiptsRequest.error);
            vouchersRequest.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Die vorhandenen Gutscheine konnten nicht gelesen werden.", vouchersRequest.error);
            treatmentRequest.onerror = () => fail("VOUCHER_COMMIT_FAILED", "Die Behandlungsdokumentation konnte nicht gelesen werden.", treatmentRequest.error);
            settingsRequest.onsuccess = () => { settingsReady = true; commitWhenReady(); };
            customersRequest.onsuccess = () => { customersReady = true; commitWhenReady(); };
            prescriptionsRequest.onsuccess = () => { prescriptionsReady = true; commitWhenReady(); };
            receiptsRequest.onsuccess = () => { receiptsReady = true; commitWhenReady(); };
            vouchersRequest.onsuccess = () => { vouchersReady = true; commitWhenReady(); };
            treatmentRequest.onsuccess = () => { treatmentReady = true; commitWhenReady(); };
          } catch (cause) {
            reject(new PersistenceError("VOUCHER_COMMIT_FAILED", "Der Gutscheinvorgang konnte nicht lokal gespeichert werden.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else if (!committedResult) reject(new PersistenceError("VOUCHER_COMMIT_FAILED", "Der Gutscheinvorgang wurde nicht bestätigt."));
            else resolve({
              ...committedResult,
              receipt: cloneSafe(committedResult.receipt),
              voucher: cloneSafe(committedResult.voucher),
              receiptsRecord: cloneSafe(committedResult.receiptsRecord),
              vouchersRecord: cloneSafe(committedResult.vouchersRecord),
              settingsRecord: attachLegacySettingsAliases(cloneSafe(committedResult.settingsRecord)),
              treatmentRecord: cloneSafe(committedResult.treatmentRecord),
              treatmentRecordsRecord: cloneSafe(committedResult.treatmentRecordsRecord)
            });
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", "Der Gutscheinvorgang wurde vollständig abgebrochen.", transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError("VOUCHER_COMMIT_FAILED", "Der Gutscheinvorgang konnte nicht lokal gespeichert werden.", transaction.error);
          };
        });
      });
    }

    function commitVoucherSale(receiptDraft, voucherDraft, settingsRecord, seedReceiptsRecord, seedVouchersRecord) {
      return commitVoucherReceiptTransaction("sale", receiptDraft, voucherDraft, settingsRecord, seedReceiptsRecord, seedVouchersRecord);
    }

    function commitVoucherSaleCancellation(input, settingsRecord, seedReceiptsRecord, seedVouchersRecord) {
      return commitVoucherReceiptTransaction("sale-cancellation", { id: input?.id }, input, settingsRecord, seedReceiptsRecord, seedVouchersRecord);
    }

    function commitVoucherRedemption(receiptDraft, redemptionInput, settingsRecord, seedReceiptsRecord, seedVouchersRecord, prescriptionInput = null, treatmentInput = null) {
      return commitVoucherReceiptTransaction("redemption", receiptDraft, redemptionInput, settingsRecord, seedReceiptsRecord, seedVouchersRecord, prescriptionInput, treatmentInput);
    }

    function mutateReceipts(seedReceiptsRecord, operation, failureCode, failureMessage) {
      let seedRecord;
      try {
        seedRecord = prepareReceiptsRecord(seedReceiptsRecord);
      } catch (error) {
        return Promise.reject(error);
      }
      return queued(async () => {
        const database = await openDatabase();
        return new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let operationResult = null;
          let transaction;
          try {
            transaction = database.transaction([receiptsStoreName, storeName], "readwrite");
            const store = transaction.objectStore(receiptsStoreName);
            const settingsStore = transaction.objectStore(storeName);
            const readRequest = store.get(tenantId);
            const settingsRequest = settingsStore.get(tenantId);
            let ready = 0;
            readRequest.onerror = () => {
              transactionFailure = new PersistenceError(failureCode, failureMessage, readRequest.error);
            };
            settingsRequest.onerror = () => {
              transactionFailure = new PersistenceError(failureCode, failureMessage, settingsRequest.error);
            };
            const mutateWhenReady = () => {
              ready += 1;
              if (ready !== 2 || transactionFailure) return;
              try {
                if (!settingsRequest.result) throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Belegbestand besitzt kein kanonisches Unternehmensprofil.");
                const record = readRequest.result
                  ? normalizeReceiptsRecord(readRequest.result, seedRecord, tenantId).record
                  : normalizeReceiptsRecord(seedRecord, seedRecord, tenantId).record;
                const settings = normalizeSettingsRecord(settingsRequest.result, settingsRequest.result, tenantId).record;
                const outcome = operation(record, settings, Boolean(readRequest.result)) || {};
                validateCompanyEntityReferences(settings, {
                  receipts: record,
                  vouchers: { vouchers: [] },
                  prescriptions: { prescriptions: [] },
                  treatmentRecords: { treatmentRecords: [] }
                });
                if (outcome.changed !== false) record.updatedAt = new Date().toISOString();
                operationResult = {
                  ...cloneSafe(outcome),
                  record: cloneSafe(record),
                  settingsRecord: attachLegacySettingsAliases(cloneSafe(settings))
                };
                if (outcome.changed === false) return;
                const putRequest = store.put(stripExcludedReceiptsData(record));
                putRequest.onerror = () => {
                  if (!transactionFailure) transactionFailure = new PersistenceError(failureCode, failureMessage, putRequest.error);
                };
                if (outcome.settingsChanged === true) {
                  settings.updatedAt = new Date().toISOString();
                  const settingsPutRequest = settingsStore.put(stripExcludedData(settings));
                  settingsPutRequest.onerror = () => {
                    if (!transactionFailure) transactionFailure = new PersistenceError(failureCode, failureMessage, settingsPutRequest.error);
                  };
                }
              } catch (error) {
                transactionFailure = error instanceof PersistenceError
                  ? error
                  : new PersistenceError(failureCode, failureMessage, error);
                try { transaction.abort(); } catch (abortError) {
                  if (!settled) {
                    settled = true;
                    reject(transactionFailure);
                  }
                }
              }
            };
            readRequest.onsuccess = mutateWhenReady;
            settingsRequest.onsuccess = mutateWhenReady;
          } catch (cause) {
            reject(new PersistenceError(failureCode, failureMessage, cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else resolve(operationResult);
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError("TRANSACTION_ABORTED", failureMessage, transaction.error));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError(failureCode, failureMessage, transaction.error);
          };
        });
      });
    }

    function recordReceiptPayment(receiptId, paymentInput, seedReceiptsRecord) {
      let payment;
      try {
        payment = cloneSerializable(paymentInput);
      } catch (error) {
        return Promise.reject(error);
      }
      return mutateReceipts(seedReceiptsRecord, (record, settings) => {
        const receipt = record.receipts.find(entry => entry.id === receiptId);
        if (!receipt) throw new PersistenceError("RECEIPT_NOT_FOUND", "Der Beleg wurde nicht gefunden.");
        assertCompanyProductive(settings, receipt.companyId, appBuild);
        if (receipt.receiptType !== "receipt" || receipt.status === "cancelled") {
          throw new PersistenceError("RECEIPT_NOT_PAYABLE", "Für diesen Beleg kann keine Zahlung erfasst werden.");
        }
        if (receipt.paymentStatus !== "open") return { changed: false, receipt, recorded: false };
        const recordedAt = stableIso(payment.recordedAt, new Date().toISOString());
        const outstandingCents = receiptOutstandingCents(receipt, record.receipts);
        const amountCents = centsFrom(payment.amountCents, payment.amount ?? outstandingCents / 100);
        if (outstandingCents <= 0 || amountCents !== outstandingCents) {
          throw new PersistenceError("RECEIPT_NOT_PAYABLE", "Bitte ausschließlich die noch offene Forderung als Zahlung erfassen.");
        }
        const paymentMethod = trimmedString(payment.paymentMethod);
        if (!paymentMethod) throw new PersistenceError("INVALID_DATA", "Bitte eine gültige Zahlungsart auswählen.");
        const profile = companyProfileById(settings, receipt.companyId);
        if (!profile.paymentChoices.some(choice => choice.active !== false && choice.id !== "voucher"
          && choice.title === paymentMethod && (!payment.paymentChoiceId || choice.id === payment.paymentChoiceId))) {
          throw new PersistenceError("INVALID_DATA", "Diese Zahlungsart ist für das Unternehmen des Belegs nicht verfügbar.");
        }
        const event = {
          type: "payment_recorded",
          recordedAt,
          date: stringValue(payment.date),
          time: stringValue(payment.time),
          paymentMethod,
          amountCents,
          amount: amountCents / 100
        };
        receipt.paymentStatus = "paid";
        receipt.paymentMethod = paymentMethod;
        receipt.payment = paymentMethod;
        receipt.paymentRecordedAt = recordedAt;
        receipt.paymentEvents = Array.isArray(receipt.paymentEvents) ? receipt.paymentEvents : [];
        receipt.paymentEvents.push(event);
        receipt.activities = Array.isArray(receipt.activities) ? receipt.activities : [];
        receipt.activities.push({
          label: "Zahlung erfasst",
          date: stringValue(payment.displayDate, [payment.date, payment.time].filter(Boolean).join(" · ")),
          detail: stringValue(payment.detail),
          occurredAt: recordedAt
        });
        receipt.activity = receipt.activities;
        receipt.updatedAt = recordedAt;
        return { changed: true, receipt, recorded: true };
      }, "RECEIPT_PAYMENT_FAILED", "Die Zahlung konnte nicht lokal gespeichert werden.");
    }

    function saveReceiptNote(receiptId, note, activityInput, seedReceiptsRecord) {
      const safeNote = stringValue(note).trim();
      const requestId = activityInput?.id === undefined ? createOpaqueLocalId("receipt_note") : activityInput.id;
      if (!safeNote || safeNote.length > constants.receiptNoteMaxLength
        || typeof requestId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(requestId)) {
        return Promise.reject(new PersistenceError("RECEIPT_NOTE_INVALID",
          `Bitte eine Notiz mit 1 bis ${constants.receiptNoteMaxLength} Zeichen eingeben.`));
      }
      return mutateReceipts(seedReceiptsRecord, (record, settings, hasStoredRecord) => {
        if (!hasStoredRecord) throw new PersistenceError("RECEIPT_NOT_FOUND", "Der gespeicherte Beleg wurde nicht gefunden.");
        const receipt = record.receipts.find(entry => entry.id === receiptId);
        if (!receipt) throw new PersistenceError("RECEIPT_NOT_FOUND", "Der Beleg wurde nicht gefunden.");
        assertCompanyProductive(settings, receipt.companyId, appBuild);
        const user = settings.users.find(entry => entry.id === settings.activeUserId && entry.active === true);
        if (!user || user.tenantId !== tenantId) throw new PersistenceError("RECEIPT_NOTE_INVALID", "Der aktive lokale Benutzer konnte nicht sicher zugeordnet werden.");
        receipt.activities = Array.isArray(receipt.activities) ? receipt.activities : [];
        const existing = receipt.activities.find(entry => entry.id === requestId);
        if (existing) {
          if (existing.type !== "receipt_note" || existing.note !== safeNote || existing.userSnapshot?.id !== user.id) {
            throw new PersistenceError("RECEIPT_NOTE_CONFLICT", "Diese Notiz wurde bereits mit anderem Inhalt gespeichert. Bitte den Beleg erneut öffnen.");
          }
          return { changed: false, receipt, created: false };
        }
        const occurredAt = new Date().toISOString();
        receipt.activities.push({
          formatVersion: 1,
          type: "receipt_note",
          id: requestId,
          label: "Interne Notiz ergänzt",
          note: safeNote,
          occurredAt,
          userSnapshot: { id: user.id, displayName: user.displayName }
        });
        receipt.activity = receipt.activities;
        receipt.updatedAt = occurredAt;
        return { changed: true, receipt, created: true };
      }, "RECEIPT_NOTE_FAILED", "Die interne Notiz konnte nicht lokal gespeichert werden.");
    }

    function commitReceiptCorrection(sourceReceiptReference, correctionDraft, seedReceiptsRecord) {
      let draft;
      try {
        draft = cloneSerializable(correctionDraft);
      } catch (error) {
        return Promise.reject(error);
      }
      if (!isPlainObject(draft) || !nullableStringId(draft.id) || !["cancellation", "credit"].includes(draft.type)) {
        return Promise.reject(new PersistenceError("INVALID_DATA", "Der Korrekturvorgang ist unvollständig."));
      }
      return mutateReceipts(seedReceiptsRecord, (record, settings) => {
        const source = record.receipts.find(receipt => receipt.id === sourceReceiptReference) || null;
        if (!source || source.receiptType !== "receipt") {
          throw new PersistenceError("RECEIPT_NOT_FOUND", "Der Ursprungsbeleg wurde nicht gefunden.");
        }
        if (source.receiptKind === "voucher-sale" || source.voucherPayment || source.voucherReference || source.voucherSaleTaxSnapshot || source.voucherRedemptionTaxSnapshot) throw new PersistenceError("VOUCHER_CORRECTION_NOT_READY", "Für diesen Gutscheinvorgang ist der besondere Korrekturablauf noch nicht freigegeben.");
        assertCompanyProductive(settings, source.companyId, appBuild);
        if (nullableStringId(draft.companyId) && draft.companyId !== source.companyId) {
          throw new PersistenceError("COMPANY_REFERENCE_INVALID", "Der Korrekturbeleg gehört nicht zum Unternehmensprofil des Ursprungsbelegs.");
        }
        const existingById = record.receipts.find(receipt => receipt.id === draft.id);
        if (existingById) {
          if (existingById.companyId !== source.companyId || existingById.references?.originalReceiptId !== source.id
            || existingById.receiptType !== draft.type) {
            throw new PersistenceError("RECEIPT_REFERENCE_AMBIGUOUS", "Die Korrektur-ID gehört nicht zu diesem Ursprungsbeleg.");
          }
          return { changed: false, created: false, receipt: existingById };
        }
        const related = record.receipts.filter(receipt => receipt.companyId === source.companyId && (
          receipt.references?.originalReceiptId === source.id
          || (!receipt.references?.originalReceiptId
            && receipt.companyId === source.companyId
            && (receipt.reference === source.number || receipt.references?.originalReceiptNumber === source.number))
        ));
        if (draft.type === "cancellation") {
          const existingCancellation = related.find(receipt => receipt.receiptType === "cancellation");
          if (existingCancellation || source.status === "cancelled") {
            return { changed: false, created: false, receipt: existingCancellation || null, sourceReceipt: source };
          }
        }
        if (source.status === "credited" || source.status === "cancelled") {
          throw new PersistenceError("RECEIPT_NOT_CORRECTABLE", "Für diesen Beleg ist keine weitere Korrektur möglich.");
        }

        const available = receiptCorrectionAvailability(source, record.receipts);
        if (draft.type === "cancellation" && available.related.length) {
          throw new PersistenceError("RECEIPT_NOT_CORRECTABLE", "Nach einer Teilkorrektur kann nur der verbleibende Rest korrigiert werden.");
        }
        const full = draft.type === "cancellation" || draft.isFull === true;
        const selections = full ? available.positions.filter(entry => entry.remainingCents > 0)
          .map(entry => ({ sourcePosition: entry.sourcePosition, amountCents: entry.remainingCents })) : draft.correctionPositions;
        const invalid = () => { throw new PersistenceError("CORRECTION_AMOUNT_INVALID", "Bitte gültige Ursprungspositionen und einen Betrag innerhalb des verbleibenden Positionswerts wählen."); };
        if (!Array.isArray(selections) || !selections.length) invalid();
        const seen = new Set();
        const allocations = selections.map(selection => {
          const entry = available.positions[selection.sourcePosition - 1];
          const amount = selection.amountCents;
          if (!Number.isInteger(selection.sourcePosition) || !entry || seen.has(selection.sourcePosition)
            || !Number.isSafeInteger(amount) || amount <= 0 || amount > entry.remainingCents) invalid();
          seen.add(selection.sourcePosition);
          // Cumulative rounding consumes the original tax exactly on the last cent.
          const taxCents = Math.round(entry.taxCents * ((entry.correctedGrossCents + amount) / entry.grossCents)) - entry.correctedTaxCents;
          if (taxCents < 0 || taxCents > amount) invalid();
          return { sourcePosition: selection.sourcePosition, grossCents: amount, netCents: amount - taxCents, taxCents };
        });
        const total = allocations.reduce((sum, entry) => sum + entry.grossCents, 0);
        if (!Number.isSafeInteger(total) || total <= 0 || (draft.totalCents !== undefined || draft.total !== undefined)
          && Math.abs(centsFrom(draft.totalCents, draft.total)) !== total) invalid();
        const correctionSnapshot = {
          formatVersion: 1, originalReceiptId: source.id, kind: full ? "full" : "partial",
          reason: trimmedString(draft.reason, full ? "Vollständige Korrektur des Restbetrags" : ""),
          amountCents: total, netCents: allocations.reduce((sum, entry) => sum + entry.netCents, 0),
          taxCents: allocations.reduce((sum, entry) => sum + entry.taxCents, 0), allocations,
          refundStatus: source.paymentStatus === "paid" ? "not-recorded" : "not-applicable"
        };
        if (!correctionSnapshot.reason || correctionSnapshot.reason.length > 300 || /[\u0000-\u001f\u007f]/u.test(correctionSnapshot.reason)) invalid();
        const positions = allocations.map(allocation => {
          const original = available.positions[allocation.sourcePosition - 1].position;
          return normalizeReceiptPosition({ ...original, sourcePosition: allocation.sourcePosition, quantity: 1,
            unitPriceCents: -allocation.grossCents, originalUnitPriceCents: -allocation.grossCents,
            totalCents: -allocation.grossCents, originalTotalCents: -allocation.grossCents,
            discountCents: 0, discountLabel: "", netCents: -allocation.netCents, taxCents: -allocation.taxCents });
        });
        const completedAt = stableIso(draft.completedAt, new Date().toISOString());
        const allocated = allocateReceiptNumber(settings, source.companyId, draft.type, completedAt, record, draft.date);
        const amountCents = -total;
        const correction = normalizeReceiptEntry({
          id: draft.id,
          date: stringValue(draft.date), time: stringValue(draft.time), sortKey: completedAt,
          isFull: full,
          activities: [{ label: draft.type === "cancellation" ? "Stornobeleg erstellt" : full ? "Rechnungskorrektur erstellt" : "Teilkorrektur erstellt",
            date: stringValue(draft.sourceActivityDate), occurredAt: completedAt }],
          correctionSnapshot,
          positions, items: positions, taxBreakdown: [], taxGroups: [],
          subtotalCents: amountCents, originalTotal: amountCents / 100, discountCents: 0, discountTotal: 0,
          netTotalCents: -correctionSnapshot.netCents, netTotal: -correctionSnapshot.netCents / 100,
          taxTotalCents: -correctionSnapshot.taxCents, taxTotal: -correctionSnapshot.taxCents / 100,
          companyId: source.companyId,
          number: allocated.number,
          receiptNumber: allocated.number,
          receiptType: draft.type,
          status: draft.type === "cancellation" ? "cancelled" : "credited",
          referenceId: source.id,
          reference: source.number,
          references: {
            originalReceiptId: source.id,
            originalReceiptNumber: source.number,
            correctionIds: [],
            correctionNumbers: []
          },
          businessAreaId: source.businessAreaId,
          businessAreaSnapshot: source.businessAreaSnapshot,
          serviceLocationId: source.serviceLocationId,
          serviceLocationSnapshot: source.serviceLocationSnapshot,
          companySnapshot: source.companySnapshot,
          brandingSnapshot: source.brandingSnapshot,
          contextSnapshot: source.contextSnapshot,
          customerId: source.customerId,
          customerSnapshot: source.customerSnapshot,
          customer: source.customerSnapshot,
          taxSnapshot: cloneSafe(source.taxSnapshot || null),
          invoiceSnapshot: cloneSafe(source.invoiceSnapshot || null),
          receiptTextSnapshot: cloneSafe(source.receiptTextSnapshot || null),
          paymentStatus: source.paymentStatus,
          paymentMethod: null,
          payment: null,
          paymentRecordedAt: null,
          paymentEvents: [],
          totalCents: amountCents,
          total: amountCents / 100,
          createdAt: completedAt,
          completedAt,
          updatedAt: completedAt
        }, completedAt);
        if (!correction) throw new PersistenceError("INVALID_DATA", "Der Korrekturbeleg konnte nicht erstellt werden.");

        record.receipts.unshift(correction);
        const sourceReferences = isPlainObject(source.references) ? source.references : {};
        source.references = {
          ...sourceReferences,
          originalReceiptId: nullableStringId(sourceReferences.originalReceiptId),
          originalReceiptNumber: nullableStringId(sourceReferences.originalReceiptNumber),
          correctionIds: uniqueStrings([...(sourceReferences.correctionIds || []), correction.id]),
          correctionNumbers: uniqueStrings([...(sourceReferences.correctionNumbers || []), correction.number])
        };
        source.activities = Array.isArray(source.activities) ? source.activities : [];
        source.activities.push({
          label: draft.type === "cancellation"
            ? `Storniert durch ${correction.number}`
            : full ? "Rechnungskorrektur erstellt" : `Teilkorrektur ${Math.abs(amountCents / 100).toFixed(2).replace(".", ",")} €`,
          date: stringValue(draft.sourceActivityDate),
          occurredAt: completedAt
        });
        source.activity = source.activities;
        source.updatedAt = completedAt;
        if (draft.type === "cancellation") {
          source.status = "cancelled";
        } else {
          const creditedCents = record.receipts
            .filter(receipt => receipt.companyId === source.companyId && receipt.receiptType === "credit" && (
              receipt.references?.originalReceiptId === source.id
              || (!receipt.references?.originalReceiptId && receipt.companyId === source.companyId && receipt.reference === source.number)
            ))
            .reduce((sum, receipt) => sum + Math.abs(centsFrom(receipt.totalCents, receipt.total)), 0);
          source.status = creditedCents >= Math.abs(centsFrom(source.totalCents, source.total)) ? "credited" : "partially-credited";
        }
        return { changed: true, settingsChanged: true, created: true, receipt: correction, sourceReceipt: source };
      }, "RECEIPT_CORRECTION_FAILED", "Die Korrektur konnte nicht lokal gespeichert werden.");
    }

    function closeDatabase() {
      if (!databasePromise) return;
      databasePromise.then(database => database.close()).catch(() => {});
      databasePromise = null;
    }

    async function readTenantSnapshotCandidate(options = {}) {
      const fallbackRecords = isPlainObject(options.fallbackRecords) ? options.fallbackRecords : {};
      const database = await openDatabase();
      const storeNames = [storeName, catalogStoreName, customersStoreName, receiptsStoreName, vouchersStoreName, prescriptionsStoreName, treatmentRecordsStoreName];
      const recordKeys = tenantSnapshotConstants.storeKeys;
      const records = {};
      let persistedSettings = false;
      await new Promise((resolve, reject) => {
        let settled = false;
        let failure = null;
        let transaction;
        try {
          transaction = database.transaction(storeNames, "readonly");
          storeNames.forEach((currentStoreName, index) => {
            const request = transaction.objectStore(currentStoreName).get(tenantId);
            request.onsuccess = () => {
              if (recordKeys[index] === "settings") persistedSettings = Boolean(request.result);
              const privateStore = ["prescriptions", "treatmentRecords"].includes(recordKeys[index]);
              records[recordKeys[index]] = request.result || (privateStore ? null : cloneSafe(fallbackRecords[recordKeys[index]])) || null;
            };
            request.onerror = () => {
              failure = new PersistenceError("BACKUP_READ_FAILED", "Die lokalen Daten konnten nicht vollständig für die Sicherung gelesen werden.", request.error);
            };
          });
        } catch (cause) {
          reject(new PersistenceError("BACKUP_READ_FAILED", "Die lokalen Daten konnten nicht für die Sicherung gelesen werden.", cause));
          return;
        }
        transaction.oncomplete = () => {
          if (settled) return;
          settled = true;
          if (failure) reject(failure);
          else resolve();
        };
        transaction.onabort = () => {
          if (settled) return;
          settled = true;
          reject(failure || new PersistenceError("TRANSACTION_ABORTED", "Das Erstellen der Sicherung wurde abgebrochen.", transaction.error));
        };
        transaction.onerror = () => {
          if (!failure) failure = new PersistenceError("BACKUP_READ_FAILED", "Die lokalen Daten konnten nicht vollständig für die Sicherung gelesen werden.", transaction.error);
        };
      });
      if (!records.prescriptions && !persistedSettings) records.prescriptions = emptyPrescriptionsRecord(tenantId);
      if (!records.treatmentRecords && !persistedSettings) records.treatmentRecords = emptyTreatmentRecordsRecord(tenantId);
      return {
        backupFormat: tenantSnapshotConstants.backupFormat,
        backupFormatVersion: tenantSnapshotConstants.backupFormatVersion,
        appDataSchemaVersion: constants.databaseVersion,
        tenantId,
        createdAt: new Date().toISOString(),
        app: {
          version: trimmedString(options.appVersion, tenantSnapshotConstants.appVersion),
          build: trimmedString(options.appBuild)
        },
        stores: records
      };
    }

    function repairHistoricalDemoVoucherReceipts(options = {}) {
      const canonicalRecords = isPlainObject(options.canonicalRecords) ? options.canonicalRecords : null;
      if (!canonicalRecords) {
        return Promise.reject(new PersistenceError(
          "HISTORICAL_DEMO_REPAIR_CANONICAL_INPUT_INCOMPLETE",
          "Die freigegebenen historischen Testdaten stehen für die Reparatur nicht eindeutig zur Verfügung. Es wurden keine Daten verändert."
        ));
      }
      const fallbackRecords = isPlainObject(options.fallbackRecords) ? options.fallbackRecords : {};
      const allowTestFailure = databaseName.startsWith("frecka-test-")
        || databaseName.startsWith("frecka-backup-test-")
        || databaseName.startsWith("frecka-persist-smoke-");
      const simulateFailureAfterWrite = allowTestFailure && options.simulateFailureAfterWrite === true;

      return queued(async () => {
        const database = await openDatabase();
        const storeNames = [storeName, catalogStoreName, customersStoreName, receiptsStoreName, vouchersStoreName, prescriptionsStoreName, treatmentRecordsStoreName];
        const recordKeys = tenantSnapshotConstants.storeKeys;
        let preflightReport = null;
        let changed = false;

        await new Promise((resolve, reject) => {
          let settled = false;
          let transactionFailure = null;
          let requestsReady = 0;
          let transaction;
          const records = {};
          try {
            transaction = database.transaction(storeNames, "readwrite");
            const requests = storeNames.map((currentStoreName, index) => {
              const request = transaction.objectStore(currentStoreName).get(tenantId);
              request.onsuccess = () => {
                const privateStore = ["prescriptions", "treatmentRecords"].includes(recordKeys[index]);
                records[recordKeys[index]] = request.result || (privateStore ? null : cloneSafe(fallbackRecords[recordKeys[index]])) || null;
                requestsReady += 1;
                if (requestsReady !== storeNames.length || transactionFailure) return;
                try {
                  const candidate = {
                    backupFormat: tenantSnapshotConstants.backupFormat,
                    backupFormatVersion: tenantSnapshotConstants.backupFormatVersion,
                    appDataSchemaVersion: constants.databaseVersion,
                    tenantId,
                    createdAt: new Date().toISOString(),
                    app: {
                      version: trimmedString(options.appVersion, tenantSnapshotConstants.appVersion),
                      build: trimmedString(options.appBuild)
                    },
                    stores: records
                  };
                  const prepared = prepareHistoricalDemoVoucherReceiptRepair(candidate, canonicalRecords, tenantId);
                  preflightReport = prepared.report;
                  if (prepared.report.status === "blocked") {
                    transactionFailure = new PersistenceError(
                      "HISTORICAL_DEMO_REPAIR_BLOCKED",
                      "Die historischen Testdaten können nicht automatisch repariert werden. Es wurden keine Daten verändert.",
                      null,
                      { repair: prepared.report }
                    );
                    return;
                  }
                  if (prepared.report.status === "no-op") return;
                  const putRequest = transaction.objectStore(receiptsStoreName).put(
                    stripExcludedReceiptsData(prepared.candidateSnapshot.stores.receipts)
                  );
                  putRequest.onerror = () => {
                    transactionFailure = new PersistenceError(
                      "HISTORICAL_DEMO_REPAIR_WRITE_FAILED",
                      "Die historischen Testdaten konnten nicht sicher repariert werden. Es wurden keine Teiländerungen übernommen.",
                      putRequest.error
                    );
                  };
                  putRequest.onsuccess = () => {
                    if (simulateFailureAfterWrite) {
                      transactionFailure = new PersistenceError(
                        "HISTORICAL_DEMO_REPAIR_TEST_ABORT",
                        "Simulierter Abbruch der historischen Testdatenreparatur."
                      );
                      transaction.abort();
                      return;
                    }
                    changed = true;
                  };
                } catch (error) {
                  transactionFailure = error instanceof PersistenceError
                    ? error
                    : new PersistenceError(
                      "HISTORICAL_DEMO_REPAIR_PREFLIGHT_FAILED",
                      "Die historischen Testdaten konnten nicht eindeutig geprüft werden. Es wurden keine Daten verändert.",
                      error
                    );
                }
              };
              request.onerror = () => {
                transactionFailure = new PersistenceError(
                  "HISTORICAL_DEMO_REPAIR_READ_FAILED",
                  "Die lokalen Daten konnten nicht vollständig geprüft werden. Es wurden keine Daten verändert.",
                  request.error
                );
              };
              return request;
            });
            void requests;
          } catch (cause) {
            reject(new PersistenceError(
              "HISTORICAL_DEMO_REPAIR_READ_FAILED",
              "Die lokale Reparaturprüfung konnte nicht gestartet werden. Es wurden keine Daten verändert.",
              cause
            ));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (transactionFailure) reject(transactionFailure);
            else if (!preflightReport) reject(new PersistenceError(
              "HISTORICAL_DEMO_REPAIR_PREFLIGHT_FAILED",
              "Die historischen Testdaten konnten nicht vollständig geprüft werden. Es wurden keine Daten verändert."
            ));
            else resolve();
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(transactionFailure || new PersistenceError(
              "HISTORICAL_DEMO_REPAIR_WRITE_FAILED",
              "Die historischen Testdaten konnten nicht sicher repariert werden. Es wurden keine Teiländerungen übernommen.",
              transaction.error
            ));
          };
          transaction.onerror = () => {
            if (!transactionFailure) transactionFailure = new PersistenceError(
              "HISTORICAL_DEMO_REPAIR_WRITE_FAILED",
              "Die historischen Testdaten konnten nicht sicher repariert werden. Es wurden keine Teiländerungen übernommen.",
              transaction.error
            );
          };
        });

        const postCandidate = await readTenantSnapshotCandidate(options);
        const postValidation = validateTenantSnapshot(postCandidate, tenantId);
        const postPlan = prepareHistoricalDemoVoucherReceiptRepair(postValidation.snapshot, canonicalRecords, tenantId);
        if (postPlan.report.status !== "no-op") {
          throw new PersistenceError(
            "HISTORICAL_DEMO_REPAIR_POST_VALIDATION_FAILED",
            "Die lokale Reparatur konnte nicht als vollständig konsistent bestätigt werden.",
            null,
            { repair: postPlan.report }
          );
        }
        return {
          changed,
          report: Object.freeze(cloneSafe({
            ...preflightReport,
            status: changed ? "repaired" : "no-op",
            canRepair: false,
            noOp: !changed,
            postValidation: "consistent"
          })),
          records: cloneSafe(postValidation.snapshot.stores),
          summary: cloneSafe(postValidation.summary)
        };
      });
    }

    function exportTenantSnapshot(options = {}) {
      return queued(async () => {
        const candidate = await readTenantSnapshotCandidate(options);
        return validateTenantSnapshot(candidate, tenantId).snapshot;
      });
    }

    function diagnoseTenantIntegrity(options = {}) {
      return queued(async () => {
        const candidate = await readTenantSnapshotCandidate(options);
        return diagnoseTenantSnapshot(candidate, tenantId, {
          createdAt: candidate.createdAt,
          appVersion: options.appVersion,
          appBuild: options.appBuild,
          canonicalRecords: options.canonicalRecords
        });
      });
    }

    function restoreHasBusinessData(records) {
      const settings = records.settings;
      if (settings != null) {
        // Only the unchanged neutral install configuration counts as an empty
        // target. A configured company is valuable data even before its first sale.
        const profile = settings.companies?.[0];
        const withoutCompanyId = entries => Array.isArray(entries)
          ? entries.map(({ companyId, ...entry }) => entry) : null;
        if (!neutralCompanyDefaults || settings.formatVersion !== constants.settingsFormatVersion
          || settings.companies?.length !== 1 || profile?.setup?.status !== "not-started"
          || !sameSerializableValue(profile.company, neutralCompanyDefaults.company)
          || !sameSerializableValue(profile.taxSettings, neutralCompanyDefaults.taxSettings)
          || !sameSerializableValue(profile.paymentChoices, neutralCompanyDefaults.paymentChoices)
          || !sameSerializableValue(profile.tseSettings, defaultTseSettings())
          || profile.voucherSettings !== undefined || profile.license?.serverTenantId || profile.license?.linkedAt
          || !sameSerializableValue(withoutCompanyId(settings.businessAreas), withoutCompanyId(neutralCompanyDefaults.businessAreas))
          || !sameSerializableValue(withoutCompanyId(settings.serviceLocations), withoutCompanyId(neutralCompanyDefaults.serviceLocations))
          || settings.logoAssets?.length !== 0 || settings.treatmentTemplates?.length !== 0
          || settings.users?.length !== 1 || settings.users[0].displayName !== neutralCompanyDefaults.userDisplayName
          || settings.backupReminder?.interval !== "weekly"
          || profile.receiptSettings?.numbering?.mode !== "legacy" || profile.receiptSettings.numbering.profileCode !== null
          || !sameSerializableValue(profile.receiptSettings.numbering.startSequences, neutralCompanyDefaults.receiptSettings.numbering.startSequences)
          || receiptNumberTypes.some(type => Object.values(profile.receiptSettings.numbering.nextSequences[type] || {})
            .some(sequence => sequence !== profile.receiptSettings.numbering.startSequences[type]))
          || ["footerText", "thankYouText", "currency", "language"].some(key => profile.receiptSettings?.[key] !== neutralCompanyDefaults.receiptSettings[key])) return true;
      }
      const collections = [["catalog", "items"], ["catalog", "categories"], ["customers", "customers"],
        ["receipts", "receipts"], ["vouchers", "vouchers"], ["prescriptions", "prescriptions"],
        ["treatmentRecords", "treatmentRecords"]];
      return collections.some(([store, key]) => records[store] != null
        && (!Array.isArray(records[store][key]) || records[store][key].length > 0));
    }

    function restoreCurrentSnapshot(records) {
      if (!restoreHasBusinessData(records)) return null;
      try {
        return validateTenantSnapshot({ backupFormat: tenantSnapshotConstants.backupFormat,
          backupFormatVersion: tenantSnapshotConstants.backupFormatVersion, appDataSchemaVersion: constants.databaseVersion,
          tenantId, createdAt: new Date().toISOString(), stores: records }, tenantId).snapshot;
      } catch (cause) {
        throw new PersistenceError("RESTORE_CURRENT_INVALID", "Der aktuelle Datenbestand kann nicht vollständig gesichert werden. Eine Wiederherstellung darüber ist gesperrt. Bitte prüfe die lokale Datenintegrität oder verwende ein leeres Zielgerät.", cause);
      }
    }

    function restoreSafetyContents(snapshot) {
      const stores = cloneSafe(snapshot.stores);
      delete stores.settings.updatedAt;
      if (stores.settings.backupReminder) {
        for (const key of ["baselineAt", "lastSuccessfulAt", "snoozedUntil"]) delete stores.settings.backupReminder[key];
      }
      return stores;
    }

    function confirmRestoreSafetyBackup(snapshotInput) {
      const snapshot = validateTenantSnapshot(snapshotInput, tenantId).snapshot;
      const confirmation = Object.freeze({});
      restoreSafetyConfirmations.set(confirmation, restoreSafetyContents(snapshot));
      return confirmation;
    }

    function assertRestorePreservesBusiness(current, target, persistedSettings = null) {
      const fail = () => { throw new PersistenceError("RESTORE_DATA_LOSS", "Diese Sicherung würde vorhandene Geschäftsvorfälle verändern oder entfernen oder Nummernstände zurücksetzen. Die Wiederherstellung ist gesperrt. Es wurden keine Daten verändert."); };
      const profiles = current?.stores.settings.companies || (persistedSettings?.companies || []).filter(profile => {
        const numbering = profile.receiptSettings?.numbering;
        return receiptNumberTypes.some(type => Object.values(numbering?.nextSequences?.[type] || {})
          .some(sequence => sequence > (numbering?.startSequences?.[type] || 1)));
      });
      profiles.forEach(profile => {
        const next = target.stores.settings.companies.find(entry => entry.id === profile.id);
        if (!next) fail();
        const numbering = profile.receiptSettings.numbering;
        const nextNumbering = next.receiptSettings.numbering;
        if (numbering.mode !== nextNumbering.mode || numbering.profileCode !== nextNumbering.profileCode) fail();
        receiptNumberTypes.forEach(type => {
          Object.entries(numbering.nextSequences[type]).forEach(([year, sequence]) => {
            if ((nextNumbering.nextSequences[type]?.[year] || 0) < sequence) fail();
          });
        });
      });
      if (!current) return;
      const without = (entry, keys) => {
        const copy = cloneSafe(entry);
        keys.forEach(key => { delete copy[key]; });
        return copy;
      };
      const prefix = (before = [], after = []) => before.length <= after.length
        && before.every((entry, index) => sameSerializableValue(entry, after[index]));
      const contains = (before = [], after = []) => before.every(entry => after.some(next => sameSerializableValue(entry, next)));
      current.stores.receipts.receipts.forEach(receipt => {
        const next = target.stores.receipts.receipts.find(entry => entry.id === receipt.id);
        const mutable = ["updatedAt", "status", "paymentStatus", "paymentMethod", "payment", "paymentRecordedAt",
          "paymentEvents", "activities", "activity", "references"];
        if (!next || !sameSerializableValue(without(receipt, mutable), without(next, mutable))
          || !prefix(receipt.activities, next.activities) || !prefix(receipt.paymentEvents, next.paymentEvents)
          || receipt.references.originalReceiptId !== next.references.originalReceiptId
          || receipt.references.originalReceiptNumber !== next.references.originalReceiptNumber
          || !contains(receipt.references.correctionIds, next.references.correctionIds)
          || !contains(receipt.references.correctionNumbers, next.references.correctionNumbers)
          || (receipt.paymentStatus === "paid" && (next.paymentStatus !== "paid" || receipt.paymentMethod !== next.paymentMethod
            || receipt.paymentRecordedAt !== next.paymentRecordedAt))
          || !({ completed: ["completed", "partially-credited", "credited", "cancelled"], "partially-credited": ["partially-credited", "credited", "cancelled"],
            credited: ["credited"], cancelled: ["cancelled"] }[receipt.status] || [receipt.status]).includes(next.status)) fail();
      });
      current.stores.vouchers.vouchers.forEach(voucher => {
        const next = target.stores.vouchers.vouchers.find(entry => entry.id === voucher.id);
        const mutable = ["updatedAt", "history", "status", "currentValue", "currentValueCents", "redemptionReferences", "redemptionReceipts", "cancellationReceiptId"];
        if (!next || !sameSerializableValue(without(voucher, mutable), without(next, mutable))
          || !prefix(voucher.history, next.history) || !contains(voucher.redemptionReferences, next.redemptionReferences)
          || !contains(voucher.redemptionReceipts, next.redemptionReceipts)
          || voucher.cancellationReceiptId && voucher.cancellationReceiptId !== next.cancellationReceiptId
          || voucher.status === "cancelled" && next.status !== "cancelled") fail();
      });
      for (const [store, key] of [["prescriptions", "prescriptions"], ["treatmentRecords", "treatmentRecords"]]) {
        current.stores[store][key].forEach(entry => {
          const next = target.stores[store][key].find(candidate => candidate.id === entry.id);
          if (!next || !sameSerializableValue(without(entry, ["updatedAt"]), without(next, ["updatedAt"]))) fail();
        });
      }
    }

    function inspectRestoreSafety(snapshotInput) {
      const target = validateTenantSnapshot(snapshotInput, tenantId).snapshot;
      return queued(async () => {
        const candidate = await readTenantSnapshotCandidate();
        const current = restoreCurrentSnapshot(candidate.stores);
        assertRestorePreservesBusiness(current, target, candidate.stores.settings);
        return { requiresSafetyBackup: Boolean(current) };
      });
    }

    function restoreTenantSnapshot(snapshotInput, options = {}) {
      const validated = validateTenantSnapshot(snapshotInput, tenantId);
      return queued(async () => {
        const database = await openDatabase();
        const storeNames = [storeName, catalogStoreName, customersStoreName, receiptsStoreName, vouchersStoreName, prescriptionsStoreName, treatmentRecordsStoreName];
        const recordKeys = tenantSnapshotConstants.storeKeys;
        const allowTestFailure = databaseName.startsWith("frecka-test-")
          || databaseName.startsWith("frecka-backup-test-")
          || databaseName.startsWith("frecka-persist-smoke-");
        const simulatedFailureAfterStore = allowTestFailure && Number.isInteger(options.simulateFailureAfterStore)
          ? options.simulateFailureAfterStore
          : null;
        const restoredRecords = cloneSafe(validated.snapshot.stores);
        await new Promise((resolve, reject) => {
          let settled = false;
          let failure = null;
          let transaction;
          try {
            transaction = database.transaction(storeNames, "readwrite");
            const writeStore = (currentStoreName, index, record) => {
              const request = transaction.objectStore(currentStoreName).put(cloneSafe(record));
              request.onerror = () => {
                if (!failure) failure = new PersistenceError("BACKUP_RESTORE_FAILED", "Die Wiederherstellung ist fehlgeschlagen. Der bisherige Datenstand bleibt erhalten.", request.error);
              };
              if (simulatedFailureAfterStore === index) {
                request.onsuccess = () => {
                  failure = new PersistenceError("BACKUP_RESTORE_TEST_ABORT", "Simulierter Abbruch der Wiederherstellung.");
                  transaction.abort();
                };
              }
            };
            const currentRecords = {};
            let ready = 0;
            storeNames.forEach((currentStoreName, index) => {
              const request = transaction.objectStore(currentStoreName).get(tenantId);
              request.onerror = () => {
                if (!failure) failure = new PersistenceError("BACKUP_RESTORE_FAILED", "Der aktuelle Datenbestand konnte vor der Wiederherstellung nicht vollständig geprüft werden.", request.error);
                try { transaction.abort(); } catch {}
              };
              request.onsuccess = () => {
                currentRecords[recordKeys[index]] = request.result || null;
                if (++ready !== storeNames.length) return;
                try {
                  // Recheck under the same write lock as all seven puts: no preview/restore race.
                  const current = restoreCurrentSnapshot(currentRecords);
                  assertRestorePreservesBusiness(current, validated.snapshot, currentRecords.settings);
                  if (current && !sameSerializableValue(restoreSafetyConfirmations.get(options.safetyConfirmation), restoreSafetyContents(current))) {
                    throw new PersistenceError("RESTORE_SAFETY_REQUIRED", "Bitte erstelle das Sicherheitsbackup des aktuellen Datenstands und gib es ausdrücklich zum Speichern oder Teilen aus. Nach zwischenzeitlichen Änderungen ist eine neue Sicherung erforderlich.");
                  }
                  const currentReminder = normalizeBackupReminder(
                    currentRecords.settings?.backupReminder,
                    null,
                    new Date().toISOString()
                  );
                  const restoredReminder = normalizeBackupReminder(
                    restoredRecords.settings.backupReminder,
                    currentReminder,
                    currentReminder.baselineAt
                  );
                  restoredRecords.settings.backupReminder = {
                    ...currentReminder,
                    interval: restoredReminder.interval
                  };
                  storeNames.forEach((name, storeIndex) => writeStore(name, storeIndex, restoredRecords[recordKeys[storeIndex]]));
                } catch (error) {
                  failure = error instanceof PersistenceError
                    ? error
                    : new PersistenceError("BACKUP_RESTORE_FAILED", "Der lokale Sicherungsstatus konnte nicht erhalten werden.", error);
                  transaction.abort();
                }
              };
            });
          } catch (cause) {
            reject(new PersistenceError("BACKUP_RESTORE_FAILED", "Die Wiederherstellung konnte nicht gestartet werden. Der bisherige Datenstand bleibt erhalten.", cause));
            return;
          }
          transaction.oncomplete = () => {
            if (settled) return;
            settled = true;
            if (failure) reject(failure);
            else resolve();
          };
          transaction.onabort = () => {
            if (settled) return;
            settled = true;
            reject(failure || new PersistenceError("BACKUP_RESTORE_FAILED", "Die Wiederherstellung ist fehlgeschlagen. Der bisherige Datenstand bleibt erhalten.", transaction.error));
          };
          transaction.onerror = () => {
            if (!failure) failure = new PersistenceError("BACKUP_RESTORE_FAILED", "Die Wiederherstellung ist fehlgeschlagen. Der bisherige Datenstand bleibt erhalten.", transaction.error);
          };
        });
        const resultRecords = cloneSafe(restoredRecords);
        if (options.safetyConfirmation) restoreSafetyConfirmations.delete(options.safetyConfirmation);
        const resultSnapshot = cloneSafe({ ...validated.snapshot, stores: restoredRecords });
        attachLegacySettingsAliases(resultRecords.settings);
        attachLegacySettingsAliases(resultSnapshot.stores.settings);
        return {
          snapshot: resultSnapshot,
          records: resultRecords,
          summary: cloneSafe(validated.summary)
        };
      });
    }

    return Object.freeze({
      openDatabase,
      readSettings,
      writeSettings,
      deleteSettings,
      readLicenseRuntime,
      ensureLicenseRuntime,
      inspectLocalLicenseRuntime,
      readCatalog,
      writeCatalog,
      deleteCatalog,
      readCustomers,
      writeCustomers,
      deleteCustomers,
      readPrescriptions,
      savePrescription,
      reviewPrescriptionAssignment,
      readTreatmentRecords,
      readReceipts,
      writeReceipts,
      deleteReceipts,
      readVouchers,
      writeVouchers,
      deleteVouchers,
      commitReceipt,
      commitVoucherSale,
      commitVoucherSaleCancellation,
      commitVoucherRedemption,
      recordReceiptPayment,
      saveReceiptNote,
      commitReceiptCorrection,
      exportTenantSnapshot,
      diagnoseTenantIntegrity,
      repairHistoricalDemoVoucherReceipts,
      validateTenantSnapshot: snapshot => validateTenantSnapshot(snapshot, tenantId),
      diagnoseTenantSnapshot: snapshot => diagnoseTenantSnapshot(snapshot, tenantId),
      validateVoucherReceiptInvariant,
      inspectVoucherReceiptInvariant,
      restoreTenantSnapshot,
      inspectRestoreSafety,
      confirmRestoreSafetyBackup,
      closeDatabase,
      tenantId
    });
  }

  // Capture the existing install defaults before app.js turns PROTOTYPE_DATA
  // into its mutable runtime projection. Never seed a new profile from it later.
  const neutralCompanyDefaults = globalThis.PROTOTYPE_DATA ? cloneSafe({
    company: globalThis.PROTOTYPE_DATA.company,
    businessAreas: globalThis.PROTOTYPE_DATA.businessAreas,
    serviceLocations: globalThis.PROTOTYPE_DATA.serviceLocations,
    userDisplayName: globalThis.PROTOTYPE_DATA.users?.[0]?.displayName,
    receiptSettings: globalThis.PROTOTYPE_DATA.receiptSettings,
    paymentChoices: globalThis.PROTOTYPE_DATA.paymentChoices,
    taxSettings: globalThis.PROTOTYPE_DATA.taxSettings
  }) : null;
  const defaultPersistence = createSettingsPersistence();
  globalThis.FRECKA_PERSISTENCE = Object.freeze({
    ...defaultPersistence,
    createSettingsPersistence,
    snapshotSettings,
    normalizeSettingsRecord,
    normalizeVoucherSettings,
    calculateVoucherSaleTax,
    calculateVoucherRedemptionTax,
    companyVoucherSettings,
    setCompanyVoucherSettings,
    createVoucherConfigurationSnapshot,
    voucherConfigurationStatus,
    mergeActiveCompanySettings,
    createCompanyProfileSettings,
    normalizeReceiptProfileCode,
    previewReceiptNumber,
    companyProductiveStatus,
    assertCompanyProductive,
    betaProductiveTestBuildAllowed,
    setCompanyBetaProductiveTest,
    settingsWithoutBetaProductiveTest,
    prepareHistoricalSettingsRecord,
    normalizeLicenseReference,
    legacyLicenseRuntimeHint,
    normalizeLicenseRuntimeRecord,
    safeLicenseRuntimeStatus,
    normalizeTseSettings,
    normalizeBackupReminder,
    backupReminderIsDue,
    setBackupReminderInterval,
    snoozeBackupReminder,
    completeBackupReminder,
    normalizeCompanyLogo,
    normalizeBusinessAreaLogo,
    normalizeLogoAsset,
    normalizeLogoAssetRegister,
    normalizeLogoReference,
    registerLogoAsset,
    resolveLogoAsset,
    companyIdentity,
    primaryCompanyIdForTenant,
    companyProfileById,
    activeCompanyProfile,
    companyProfileForBusinessArea,
    companyProfileForServiceLocation,
    validateCompanySettingsReferences,
    legacySettingsView,
    validateCompanyEntityReferences,
    migrateSchema8StoreBundle,
    migrateSchema8Snapshot,
    snapshotCatalog,
    normalizeCatalogRecord,
    snapshotCustomers,
    normalizeCustomersRecord,
    businessAreaFeatures,
    normalizeTreatmentTemplates,
    emptyPrescriptionsRecord,
    snapshotPrescriptions,
    normalizePrescriptionsRecord,
    validatePrescriptionReferences,
    validatePrescriptionAssignment,
    validatePrescriptionAssignments,
    prescriptionUsage,
    prescriptionTreatmentMatches,
    emptyTreatmentRecordsRecord,
    normalizeTreatmentRecordsRecord,
    validateTreatmentRecordReferences,
    snapshotReceipts,
    receiptNoteEntries,
    createReceiptNoteRequestId: () => createOpaqueLocalId("receipt_note"),
    calculateReceiptTax,
    prepareB2cInvoice,
    normalizeReceiptsRecord,
    receiptCorrectionAvailability,
    receiptOutstandingCents,
    snapshotVouchers,
    normalizeVouchersRecord,
    validateVoucherReceiptInvariant,
    inspectVoucherReceiptInvariant,
    validateTenantSnapshot,
    diagnoseTenantSnapshot,
    planHistoricalDemoVoucherReceiptRepair,
    tenantSnapshotConstants,
    integrityDiagnosticConstants,
    historicalDemoVoucherReceiptRepairConstants,
    customerMatchesSearch,
    PersistenceError,
    constants
  });
})();
