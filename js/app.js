(async () => {
  "use strict";
  const publicViewer = globalThis.FRECKA_PUBLIC_VIEWER;
  const publicViewerRequested = publicViewer?.isRequested?.(window.location.href)
    || window.location.hash === "#/p"
    || window.location.hash.startsWith("#/p/");
  const pwaUpdateController = globalThis.FRECKA_PWA_UPDATES?.createUpdateController?.({
    enabled: globalThis.FRECKA_DISABLE_SERVICE_WORKER !== true
  }) || null;
  globalThis.FRECKA_PWA_UPDATE_CONTROLLER = pwaUpdateController;
  globalThis.FRECKA_APP_SHELL_READY = pwaUpdateController
    ? pwaUpdateController.start({ scriptUrl: "./service-worker.js", scope: "./" })
    : Promise.resolve(null);
  if (publicViewerRequested) {
    if (publicViewer?.mount) {
      await publicViewer.mount(window.location.href);
    } else {
      document.body.classList.add("public-document-mode");
      document.querySelector(".app-header")?.setAttribute("hidden", "");
      document.getElementById("bottomNav")?.setAttribute("hidden", "");
      const main = document.getElementById("mainContent");
      if (main) main.innerHTML = '<section class="public-viewer-error" role="alert"><span aria-hidden="true">!</span><h1>Dokument nicht verfügbar</h1><p>Diese FRECKA-Version kann den digitalen Link nicht öffnen.</p></section>';
    }
    return;
  }
  const data = window.PROTOTYPE_DATA;
  const persistence = globalThis.FRECKA_PERSISTENCE;
  const backup = globalThis.FRECKA_BACKUP;
  const exportApi = globalThis.FRECKA_EXPORT;
  const exportPackageApi = globalThis.FRECKA_EXPORT_PACKAGE;
  const qrService = globalThis.FRECKA_QR;
  const documentService = globalThis.FRECKA_DOCUMENTS;
  const publicDocumentService = globalThis.FRECKA_PUBLIC_DOCUMENTS;
  const shareService = globalThis.FRECKA_SHARING;
  const documentView = globalThis.FRECKA_DOCUMENT_VIEW;
  const developerModeEnabled = new URLSearchParams(window.location.search).get("developer") === "1";
  const defaultSettingsRecord = persistence?.snapshotSettings
    ? persistence.snapshotSettings(data, "not-started")
    : null;
  let defaultCatalogRecord = null;
  let defaultCustomersRecord = null;
  let defaultReceiptsRecord = null;
  let defaultVouchersRecord = null;
  let currentSettingsRecord = defaultSettingsRecord ? cloneSettingsValue(defaultSettingsRecord) : null;
  const state = {
    route: "home",
    activeBusinessArea: null,
    activeCategory: "favorites",
    search: "",
    cart: [],
    cartExpanded: false,
    customerChoice: "none",
    paymentChoice: "cash",
    checkoutVoucherCode: "",
    checkoutVoucherReference: null,
    checkoutVoucherError: "",
    checkoutVoucherPickerOpen: false,
    checkoutVoucherRemainderPayment: "cash",
    checkoutPrescriptionId: null,
    checkoutPrescriptionReview: null,
    checkoutPrescriptionError: "",
    checkoutPrescriptionOverrunConfirmed: false,
    checkoutPrescriptionPlausibilityConfirmed: false,
    checkoutInternalDocumentation: "",
    checkoutCustomerCareAdvice: "",
    checkoutInternalTemplateId: "",
    checkoutCustomerCareTemplateId: "",
    checkoutInternalTemplateText: "",
    checkoutCustomerCareTemplateText: "",
    checkoutTreatmentError: "",
    checkoutReceiptId: null,
    checkoutInvoiceMode: "auto",
    checkoutServiceMode: "today",
    checkoutServiceFrom: "",
    checkoutServiceTo: "",
    checkoutSubmitting: false,
    checkoutOpenPaymentConfirm: false,
    priceEditorId: null,
    customerSearch: "",
    customerFilter: "active",
    selectedCustomerId: null,
    customerDetailId: null,
    customerHistoryExpanded: false,
    customerHistoryOpenNumber: null,
    customerNotice: "",
    customerNoticeIsError: false,
    prescriptionsReady: false,
    treatmentRecordsReady: false,
    treatmentTemplateDraft: null,
    prescriptionDraft: null,
    prescriptionDetailId: null,
    prescriptionNotice: "",
    prescriptionNoticeIsError: false,
    receiptInternalNote: "",
    pendingDialogAction: null,
    editingCustomerId: null,
    receiptFilter: "all",
    receiptCompanyFilter: null, // View-state only; never a productive company context.
    receiptSearch: "",
    receiptDetailId: null,
    receiptPreviewId: null,
    receiptPreviewReturnRoute: "receipt-success",
    receiptCounter: 0,
    creditMode: "full",
    creditAmount: "",
    creditPosition: 1,
    creditText: "Korrektur / Kulanz",
    finishedReceipt: null,
    successNotice: "",
    qrLookupError: "",
    qrLookupReference: "",
    voucherSearch: "",
    voucherFilter: "open",
    voucherDetailReference: null,
    voucherNotice: "",
    voucherSaleAmountChoice: null,
    voucherSaleCustomAmount: "",
    voucherSalePaymentChoice: "cash",
    voucherSaleCustomerId: null,
    voucherSaleDisplayName: "",
    voucherSaleReturnRoute: "vouchers",
    customerPickerContext: "receipt",
    voucherSaleError: "",
    voucherSaleSubmitting: false,
    voucherSaleCreatedReference: null,
    settingsNotice: "",
    settingsNoticeIsError: false,
    companyCreateOpen: false,
    companySwitchNotice: "",
    companySwitchNoticeIsError: false,
    userSettingsNotice: "",
    userSettingsNoticeIsError: false,
    serviceLocationNotice: "",
    serviceLocationEditingId: null,
    taxSettingsNotice: "",
    paymentSettingsNotice: "",
    businessAreaSettingsNotice: "",
    paymentCaptureReceiptId: null,
    catalogManagerAreaId: null,
    catalogManagerView: "items",
    catalogManagerSearch: "",
    catalogManagerStatus: "all",
    catalogManagerCategory: "all",
    catalogEditingItemId: null,
    catalogEditingCategoryId: null,
    catalogSettingsNotice: "",
    catalogManagerReturnRoute: "settings",
    setupStep: 1,
    setupNotice: "",
    setupFirstStartVisible: true,
    setup: { status: "not-started" },
    setupTestPreviewVisible: false,
    onboardingCompanyMode: "single",
    pendingBusinessTemplate: "",
    settingsReady: false,
    licenseRuntimeStatus: {
      code: "LICENSE_RUNTIME_NOT_CHECKED",
      keyStatus: "unavailable",
      keyValidationStatus: "unavailable",
      keyComparisonValue: null,
      tokenStatus: "absent",
      accessMode: "not_enforced"
    },
    receiptsReadyForWrites: false,
    vouchersReadyForWrites: false,
    settingsStorageNotice: "",
    settingsStorageNoticeIsError: false,
    pwaUpdateState: pwaUpdateController?.getState?.() || { status: "idle", hasUpdate: false, message: "", checkedAt: "" },
    backupStage: "select",
    backupNotice: "",
    backupNoticeIsError: false,
    backupBusy: false,
    backupRestoreFilename: "",
    backupRestoreSummary: null,
    backupSafetyCreated: false,
    backupRestoreRequiresSafety: false,
    integrityDiagnostic: null,
    integrityDiagnosticBusy: false,
    integrityRepairBusy: false,
    integrityDiagnosticNotice: "",
    integrityDiagnosticNoticeIsError: false,
    exportType: "tax-advisor",
    exportPeriodType: "current-month",
    exportDateFrom: "",
    exportDateTo: "",
    exportBusinessAreaId: "all",
    exportIncludeCustomers: false,
    exportBusy: false,
    exportNotice: "",
    exportNoticeIsError: false,
    exportResult: null,
    exportResultView: ""
  };

  let pendingRestoreFile = null;
  let pendingRestoreSnapshot = null;
  let pendingBackupOutput = null;
  let pendingBackupOutputForm = null;
  let pendingRestoreSafetyConfirmation = null;
  let backupCreationEpoch = 0;
  const publicDocumentCache = new Map();
  const documentPdfFileCache = new Map();
  let receiptPreviewRenderToken = 0;
  let voucherPreviewRenderToken = 0;
  let installationPlatformChoice = null;

  const mainContent = document.getElementById("mainContent");
  const companyName = document.getElementById("companyName");
  const switcherWrap = document.getElementById("businessSwitcherWrap");
  const switcher = document.getElementById("businessSwitcher");
  const contextSwitcher = document.getElementById("contextSwitcher");
  const contextCompanyLabel = document.getElementById("contextCompanyLabel");
  const contextBusinessAreaLabel = document.getElementById("contextBusinessAreaLabel");
  const bottomNav = document.getElementById("bottomNav");
  const dialogBackdrop = document.getElementById("dialogBackdrop");
  const cancelDiscard = document.getElementById("cancelDiscard");
  const confirmDiscard = document.getElementById("confirmDiscard");
  const dialogTitle = document.getElementById("dialogTitle");
  const dialogText = document.getElementById("dialogText");
  const bottomSheetBackdrop = document.getElementById("bottomSheetBackdrop");
  const bottomSheet = document.getElementById("bottomSheet");
  const bottomSheetTitle = document.getElementById("bottomSheetTitle");
  const bottomSheetContent = document.getElementById("bottomSheetContent");
  const bottomSheetClose = document.getElementById("bottomSheetClose");
  const qrFullscreen = document.getElementById("qrFullscreen");
  const qrFullscreenCode = document.getElementById("qrFullscreenCode");
  const qrFullscreenClose = document.getElementById("qrFullscreenClose");
  const appUpdateNotice = document.getElementById("appUpdateNotice");
  const appUpdateTitle = document.getElementById("appUpdateTitle");
  const appUpdateNotes = document.getElementById("appUpdateNotes");
  const appUpdateMessage = document.getElementById("appUpdateMessage");
  const appUpdateLater = document.getElementById("appUpdateLater");
  const appUpdateAction = document.getElementById("appUpdateAction");
  const flowRoutes = new Set(["catalog", "edit-cart", "checkout", "customer-picker", "customer-new", "customer-edit", "customer-detail", "receipt-success", "receipt-preview", "receipt-detail", "receipt-credit", "voucher-detail", "voucher-preview", "voucher-sale", "voucher-sale-success", "qr-not-found", "settings-company", "settings-user", "settings-license", "settings-location", "settings-operations", "settings-taxes", "settings-payments", "settings-vouchers", "settings-business-areas", "settings-catalog", "settings-help", "settings-backup", "settings-export", "settings-update", "settings-tse", "setup-wizard"]);
  const validRoutes = new Set(["home", "receipts", "customers", "vouchers", "settings", ...flowRoutes]);

  const escapeHtml = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
  const formatCurrency = value => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(value);
  const addressCityLine = address => {
    const zip = String(address?.zip || "").trim();
    const city = String(address?.city || "").trim();
    return zip && city.startsWith(`${zip} `) ? city : [zip, city].filter(Boolean).join(" ");
  };
  const companyIdentityValue = company => persistence?.companyIdentity?.(company) ?? {
    name: String(company?.name || "").trim(),
    owner: String(company?.owner || company?.name || "").trim(),
    displayName: String(company?.name || company?.owner || "").trim()
  };
  const companyDisplayName = company => companyIdentityValue(company).displayName || "FRECKA";
  const companyStreetLine = company => [
    String(company?.street || "").trim(),
    String(company?.houseNumber || "").trim()
  ].filter(Boolean).join(" ");
  const sameDisplayText = (left, right) => String(left || "").trim().localeCompare(String(right || "").trim(), "de-DE", { sensitivity: "base" }) === 0;
  const distinctBrandingName = (branding, company) => {
    const visibleName = String(branding?.visibleName || "").trim();
    const identity = companyIdentityValue(company);
    return visibleName && !sameDisplayText(visibleName, identity.name) && !sameDisplayText(visibleName, identity.owner)
      ? visibleName
      : "";
  };

  function companyIdentityMarkup(company, ownerTag = "span") {
    const identity = companyIdentityValue(company);
    const primary = identity.name || identity.owner || "Unternehmen";
    const owner = identity.name ? identity.owner : "";
    return `<strong class="company-identity-name">${escapeHtml(primary)}</strong>${owner ? `<${ownerTag} class="company-identity-owner">${escapeHtml(owner)}</${ownerTag}>` : ""}`;
  }

  function formatGermanDate(value) {
    const source = String(value || "").trim();
    const german = source.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (german) return source;
    const dateOnly = source.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) return `${dateOnly[3]}.${dateOnly[2]}.${dateOnly[1]}`;
    const timestamp = Date.parse(source);
    return Number.isFinite(timestamp)
      ? new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(timestamp))
      : source;
  }

  function formatGermanTime(value) {
    const source = String(value || "").trim();
    const direct = source.match(/^(\d{1,2}):(\d{2})/);
    if (direct) return `${direct[1].padStart(2, "0")}:${direct[2]}`;
    const timestamp = Date.parse(source);
    return Number.isFinite(timestamp)
      ? new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(timestamp))
      : "";
  }

  function formatGermanDateTime({ date = "", time = "", iso = "" } = {}) {
    const dateText = formatGermanDate(date || iso);
    const timeText = formatGermanTime(time || iso);
    return [dateText, timeText].filter(Boolean).join(" • ");
  }

  function formatStoredDateTime(value, fallbackIso = "") {
    const source = String(value || "").trim();
    const displayMatch = source.match(/^(\d{2}\.\d{2}\.\d{4})(?:\s*[•·,]\s*(\d{1,2}:\d{2}))?$/);
    if (displayMatch) return formatGermanDateTime({ date: displayMatch[1], time: displayMatch[2] || "" });
    if (Number.isFinite(Date.parse(source || fallbackIso))) return formatGermanDateTime({ iso: source || fallbackIso });
    return source;
  }
  const getAreaLabel = () => data.businessAreas.find(area => area.id === state.activeBusinessArea)?.label ?? "Geschäftsbereich";
  const cartTotal = () => state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = () => state.cart.reduce((sum, item) => sum + item.quantity, 0);

  const activeBusinessAreas = () => data.businessAreas.filter(area => area.active !== false);
  const defaultBusinessArea = () => activeBusinessAreas().find(area => area.isDefault) ?? activeBusinessAreas()[0] ?? null;

  const validSetupStatuses = new Set(["not-started", "started", "completed"]);
  let pendingSettingsWrites = 0;
  let currentHistoryIndex = Number.isInteger(history.state?.freckaIndex) ? history.state.freckaIndex : 0;
  let qrFullscreenReturnFocus = null;
  let qrNativeFullscreenOwned = false;
  let bottomSheetReturnFocus = null;
  let setupFormBaseline = null;
  let setupLeaveAction = null;
  let setupSaving = false;
  let setupHistoryRestore = null;
  let setupLocationReturn = null;

  function updateActivationPermission() {
    if (state.cart.length || state.checkoutSubmitting) {
      return { allowed: false, message: "Schließe oder verwirf zuerst den offenen Belegentwurf." };
    }
    if (state.voucherSaleSubmitting || pendingSettingsWrites) {
      return { allowed: false, message: "Warte bitte, bis der laufende Speichervorgang abgeschlossen ist." };
    }
    return { allowed: true };
  }

  function renderPwaUpdateState(updateState) {
    if (!appUpdateNotice || !appUpdateTitle || !appUpdateNotes || !appUpdateMessage || !appUpdateLater || !appUpdateAction) return;
    appUpdateNotice.hidden = !updateState.hasUpdate;
    if (!updateState.hasUpdate) return;
    const failed = updateState.status === "error";
    const activating = updateState.status === "activating";
    appUpdateNotice.setAttribute("role", failed ? "alert" : "status");
    appUpdateNotice.setAttribute("aria-live", failed ? "assertive" : "polite");
    appUpdateTitle.textContent = failed
      ? "Aktualisierung nicht abgeschlossen"
      : "Neue FRECKA-Version verfügbar.";
    appUpdateNotes.textContent = updateState.releaseNote || "Enthält Verbesserungen für Stabilität und Bedienung.";
    appUpdateNotes.hidden = failed || activating;
    appUpdateMessage.textContent = updateState.message || "Deine lokalen Daten bleiben erhalten.";
    appUpdateNotice.classList.toggle("is-activating", activating);
    appUpdateNotice.classList.toggle("is-error", failed);
    appUpdateLater.hidden = activating;
    appUpdateLater.textContent = failed ? "Später" : "Später erinnern";
    appUpdateAction.disabled = activating;
    appUpdateAction.setAttribute("aria-busy", activating ? "true" : "false");
    appUpdateAction.textContent = failed
      ? "Erneut versuchen"
      : activating ? "Wird aktualisiert …" : "Jetzt aktualisieren";
  }

  pwaUpdateController?.subscribe(updateState => {
    state.pwaUpdateState = updateState;
    renderPwaUpdateState(updateState);
    if (state.settingsReady && state.route === "settings-update") updateSettingsUpdatePanel();
  });
  appUpdateAction?.addEventListener("click", () => {
    pwaUpdateController?.activate(updateActivationPermission);
  });
  appUpdateLater?.addEventListener("click", () => {
    pwaUpdateController?.defer();
  });

  function voucherQrReference(voucher) {
    return voucher?.qrReference || voucher?.id || voucher?.reference || "";
  }

  function qrAppLink(kind, reference) {
    return qrService?.buildAppLink(kind, reference) || "";
  }

  function qrModelMarkup(qr, { variant = "inline", caption = "", label = "QR-Code anzeigen", publicKey = "" } = {}) {
    if (!qr?.svg || !qr?.kind || !qr?.reference) {
      return `<div class="frecka-qr-error" role="alert">Der QR-Code konnte nicht erzeugt werden.</div>`;
    }
    const target = publicKey
      ? `data-public-qr-key="${escapeHtml(publicKey)}"`
      : `data-qr-open-kind="${escapeHtml(qr.kind)}" data-qr-open-reference="${escapeHtml(qr.reference)}"`;
    return `<button class="frecka-qr frecka-qr-${escapeHtml(variant)}" type="button" ${target} aria-label="${escapeHtml(label)}">${qr.svg}${caption ? `<span>${escapeHtml(caption)}</span>` : ""}</button>`;
  }

  function treatmentRecordForReceipt(receipt) {
    if (!receipt?.id) return null;
    return data.treatmentRecords.find(entry => entry.receiptId === receipt.id
      && (!receipt.companyId || entry.companyId === receipt.companyId)) || null;
  }

  function receiptDocumentModel(receipt) {
    if (!documentService?.createReceiptDocumentModel) {
      throw Object.assign(new Error("Document service unavailable"), {
        userMessage: "Die Dokumentenansicht ist momentan nicht verfügbar."
      });
    }
    const linkedVoucher = receipt?.receiptKind === "voucher-sale"
      ? voucherByReference(receipt.voucherReference)
      : receipt?.voucherPayment ? voucherByReference(receipt.voucherPayment.reference) : null;
    return documentService.createReceiptDocumentModel(receipt, {
      qrService,
      companyIdentity: persistence?.companyIdentity,
      company: { ...data.company, street: companyStreetLine(data.company) },
      resolveLogoAsset,
      linkedVoucher,
      outputMode: "customer",
      treatmentRecord: treatmentRecordForReceipt(receipt)
    });
  }

  function voucherDocumentModel(voucher) {
    if (!documentService?.createVoucherDocumentModel) {
      throw Object.assign(new Error("Document service unavailable"), {
        userMessage: "Die Dokumentenansicht ist momentan nicht verfügbar."
      });
    }
    return documentService.createVoucherDocumentModel(voucher, {
      qrService,
      companyIdentity: persistence?.companyIdentity,
      company: { ...data.company, street: companyStreetLine(data.company) },
      resolveLogoAsset
    });
  }

  function publicDocumentRecord(kind, reference) {
    if (kind === "receipt") return receiptById(reference) || receiptByNumber(reference);
    if (kind === "voucher") return voucherByReference(reference) || voucherByQrReference(reference);
    return null;
  }

  function publicDocumentKey(kind, record) {
    const reference = kind === "receipt" ? record?.id || record?.number : record?.reference || voucherQrReference(record);
    const treatmentStamp = kind === "receipt" ? treatmentRecordForReceipt(record)?.updatedAt : null;
    const stamp = [record?.updatedAt, record?.status, record?.currentValueCents, record?.currentValue, treatmentStamp].filter(value => value !== undefined && value !== null).join("|");
    return `${kind}:${reference}:${stamp}`;
  }

  function baseDocumentModel(kind, record) {
    return kind === "receipt" ? receiptDocumentModel(record) : voucherDocumentModel(record);
  }

  function publicDocumentEntry(kind, reference) {
    const record = publicDocumentRecord(kind, reference);
    if (!record) {
      throw Object.assign(new Error("Document record missing"), {
        code: "DOCUMENT_NOT_FOUND",
        userMessage: kind === "receipt" ? "Der Beleg wurde nicht gefunden." : "Der Gutschein wurde nicht gefunden."
      });
    }
    const key = publicDocumentKey(kind, record);
    let entry = publicDocumentCache.get(key);
    if (!entry) {
      entry = { key, kind, record, bundle: null, model: null, error: null, promise: null };
      entry.promise = Promise.resolve()
        .then(() => {
          if (!publicDocumentService?.createPublicBundle) {
            throw Object.assign(new Error("Public document service unavailable"), { userMessage: "Der öffentliche Dokumentlink ist momentan nicht verfügbar." });
          }
          const localModel = baseDocumentModel(kind, record);
          return publicDocumentService.createPublicBundle(localModel, { qrService })
            .then(bundle => ({
              bundle,
              model: Object.freeze({ ...localModel, qr: bundle.model.qr })
            }));
        })
        .then(result => {
          entry.bundle = result.bundle;
          entry.model = result.model;
          return result;
        })
        .catch(error => { entry.error = error; throw error; });
      publicDocumentCache.set(key, entry);
    }
    return entry;
  }

  async function ensurePublicDocument(kind, reference) {
    const entry = publicDocumentEntry(kind, reference);
    const prepared = entry.model ? { bundle: entry.bundle, model: entry.model } : await entry.promise;
    return { key: entry.key, bundle: prepared.bundle, model: prepared.model, record: entry.record };
  }

  function modelWithoutCustomerQr(kind, record) {
    const model = baseDocumentModel(kind, record);
    return Object.freeze({ ...model, qr: null });
  }

  async function documentPdfSource(kind, reference) {
    const entry = publicDocumentEntry(kind, reference);
    try {
      const prepared = entry.model ? { bundle: entry.bundle, model: entry.model } : await entry.promise;
      return { key: entry.key, model: prepared.model, bundle: prepared.bundle };
    } catch (error) {
      return { key: `${entry.key}:no-public-qr`, model: modelWithoutCustomerQr(kind, entry.record), bundle: null, publicError: error };
    }
  }

  async function createDocumentPdfFile(model, cacheKey = "") {
    const key = cacheKey || `${model.type}:${model.reference || model.number || model.code}:${model.qr?.appLink || "no-qr"}`;
    if (documentPdfFileCache.has(key)) return documentPdfFileCache.get(key);
    const pending = Promise.resolve().then(async () => {
      if (!documentService?.createPdfBlob) throw new Error("Document sharing unavailable");
      const blob = await documentService.createPdfBlob(model);
      if (shareService?.createFile) {
        try { return shareService.createFile(blob, { name: model.filename, type: "application/pdf" }); } catch (error) { /* Blob-Fallback folgt. */ }
      }
      Object.defineProperty(blob, "name", { value: model.filename, configurable: true });
      return blob;
    }).catch(error => {
      documentPdfFileCache.delete(key);
      throw error;
    });
    documentPdfFileCache.set(key, pending);
    return pending;
  }

  function prewarmDocumentOutput(kind, reference) {
    let entry;
    try { entry = publicDocumentEntry(kind, reference); } catch (error) { return; }
    entry.promise
      .then(prepared => createDocumentPdfFile(prepared.model, entry.key))
      .catch(() => createDocumentPdfFile(modelWithoutCustomerQr(kind, entry.record), `${entry.key}:no-public-qr`).catch(() => {}));
  }

  function documentOutputActionsMarkup(kind, reference, { variant = "buttons" } = {}) {
    const escapedKind = escapeHtml(kind);
    const escapedReference = escapeHtml(reference);
    const actions = [
      ["pdf", "▤", "PDF anzeigen", "PDF lokal erzeugen"],
      ["save", "⇩", "PDF speichern", "PDF auf dem Gerät speichern"],
      ["qr", "▦", "QR-Code anzeigen", "Auf einem zweiten Gerät öffnen"],
      ["share", "↗", "Teilen", "Nativen Teilen-Dialog öffnen"]
    ];
    if (variant === "cards") {
      return actions.map(([action, icon, label, hint]) => `<button class="success-action-card" type="button" data-document-output-action="${action}" data-document-kind="${escapedKind}" data-document-reference="${escapedReference}"><span aria-hidden="true">${icon}</span><strong>${label}</strong><small>${hint}</small></button>`).join("");
    }
    return `<div class="document-output-actions" aria-label="Dokument ausgeben">${actions.map(([action, icon, label]) => `<button class="button ${action === "share" ? "button-primary" : "button-secondary"}" type="button" data-document-output-action="${action}" data-document-kind="${escapedKind}" data-document-reference="${escapedReference}"><span aria-hidden="true">${icon}</span>${label}</button>`).join("")}</div>`;
  }

  function publicQrSlotMarkup(kind, reference, { variant = "inline", caption = "", label = "QR-Code anzeigen" } = {}) {
    return `<div class="public-qr-slot" data-public-qr-slot-kind="${escapeHtml(kind)}" data-public-qr-slot-reference="${escapeHtml(reference)}" data-public-qr-slot-variant="${escapeHtml(variant)}" data-public-qr-slot-caption="${escapeHtml(caption)}" data-public-qr-slot-label="${escapeHtml(label)}"><span class="persistence-loading-spinner" aria-hidden="true"></span><small>QR wird vorbereitet …</small></div>`;
  }

  function hydratePublicQrSlots(root = mainContent) {
    root.querySelectorAll("[data-public-qr-slot-kind][data-public-qr-slot-reference]").forEach(slot => {
      const { publicQrSlotKind: kind, publicQrSlotReference: reference } = slot.dataset;
      ensurePublicDocument(kind, reference)
        .then(({ key, bundle }) => {
          if (!slot.isConnected) return;
          slot.outerHTML = qrModelMarkup(bundle.model.qr, {
            variant: slot.dataset.publicQrSlotVariant || "inline",
            caption: slot.dataset.publicQrSlotCaption || "",
            label: slot.dataset.publicQrSlotLabel || "QR-Code anzeigen",
            publicKey: key
          });
        })
        .catch(error => {
          if (!slot.isConnected) return;
          slot.innerHTML = `<div class="frecka-qr-error" role="alert">${escapeHtml(error?.userMessage || "Der öffentliche QR-Code konnte nicht erzeugt werden.")}</div>`;
        });
    });
  }

  function refreshDocumentRoute() {
    if (state.route === "receipt-success") renderReceiptSuccess();
    else if (state.route === "receipt-preview") renderReceiptPreview();
    else if (state.route === "receipt-detail") renderReceiptDetail();
    else if (state.route === "voucher-sale-success") renderVoucherSaleSuccess();
    else if (state.route === "voucher-preview") renderVoucherPreview();
    else if (state.route === "voucher-detail") renderVoucherDetail();
  }

  function setDocumentOutputNotice(kind, message) {
    if (!message) return;
    if (kind === "voucher") state.voucherNotice = message;
    else state.successNotice = message;
    refreshDocumentRoute();
  }

  const activeDocumentShares = new Set();
  async function handleDocumentOutputAction(action, kind, reference) {
    const operationKey = `${action}:${kind}:${reference}`;
    if (activeDocumentShares.has(operationKey)) return;
    activeDocumentShares.add(operationKey);
    try {
      if (action === "qr") {
        const { bundle } = await ensurePublicDocument(kind, reference);
        openPublicQrFullscreen(bundle.model.qr);
        return;
      }
      const source = await documentPdfSource(kind, reference);
      if (action === "save") {
        const file = await createDocumentPdfFile(source.model, source.key);
        shareService.downloadFallback(file);
        setDocumentOutputNotice(kind, "Das PDF wurde zum Speichern auf diesem Gerät bereitgestellt.");
        return;
      }
      if (action === "pdf") {
        const opened = await openDocumentPdf(source.model, source.key);
        if (opened && source.publicError) setDocumentOutputNotice(kind, source.publicError.userMessage || "Der öffentliche QR-Code ist für dieses umfangreiche Dokument nicht verfügbar.");
        return;
      }
      if (action === "share") {
        const file = await createDocumentPdfFile(source.model, source.key);
        const recordLabel = source.model.type === "receipt" ? source.model.number : source.model.code;
        const result = await shareService.shareFiles([file], {
          title: `${source.model.type === "receipt" ? source.model.kind.title : "Gutschein"} ${recordLabel}`,
          text: source.model.type === "receipt" ? "Digitaler FRECKA-Beleg" : "Digitaler FRECKA-Gutschein"
        });
        if (result.status === "shared") setDocumentOutputNotice(kind, "Der Teilen-Dialog wurde an das Betriebssystem übergeben.");
        else if (result.status === "cancelled") setDocumentOutputNotice(kind, "Teilen wurde abgebrochen. Das PDF bleibt verfügbar.");
        else if (result.status === "unsupported") setDocumentOutputNotice(kind, "Direktes Teilen ist auf diesem Gerät nicht verfügbar. Du kannst das PDF stattdessen speichern.");
        else if (result.status === "fallback-required") setDocumentOutputNotice(kind, `${result.userMessage} Du kannst das PDF stattdessen speichern.`);
      }
    } catch (error) {
      setDocumentOutputNotice(kind, error?.userMessage || "Die Dokumentausgabe konnte nicht vorbereitet werden.");
    } finally {
      activeDocumentShares.delete(operationKey);
    }
  }

  function openPendingPdfWindow() {
    let previewWindow = null;
    try {
      previewWindow = window.open("about:blank", "_blank");
      if (previewWindow) {
        previewWindow.opener = null;
        previewWindow.document.title = "FRECKA PDF wird erstellt";
        previewWindow.document.body.textContent = "FRECKA erstellt das PDF lokal auf diesem Gerät …";
        previewWindow.document.body.style.cssText = "margin:0;padding:2rem;font:16px system-ui,sans-serif;color:#17202a;background:#f5f7f6";
      }
    } catch (error) {
      previewWindow = null;
    }
    return previewWindow;
  }

  async function openDocumentPdf(model, cacheKey = "") {
    const previewWindow = openPendingPdfWindow();
    try {
      const namedFile = await createDocumentPdfFile(model, cacheKey);
      const objectUrl = URL.createObjectURL(namedFile);
      if (previewWindow && !previewWindow.closed) {
        previewWindow.location.replace(objectUrl);
      } else {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = model.filename;
        link.target = "_blank";
        link.rel = "noopener";
        document.body.append(link);
        link.click();
        link.remove();
      }
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 300000);
      return true;
    } catch (error) {
      try { previewWindow?.close(); } catch (closeError) { /* Fenster ist möglicherweise bereits geschlossen. */ }
      const message = error?.userMessage || "Das PDF konnte nicht erstellt werden.";
      if (model.type === "voucher") state.voucherNotice = message;
      else state.successNotice = message;
      if (model.type === "voucher") {
        if (state.route === "voucher-preview") renderVoucherPreview();
        else if (state.route === "voucher-sale-success") renderVoucherSaleSuccess();
        else renderVoucherDetail();
      } else if (state.route === "receipt-preview") renderReceiptPreview();
      else if (state.route === "receipt-success") renderReceiptSuccess();
      else renderReceiptDetail();
      return false;
    }
  }

  function exitNativeQrFullscreen() {
    try {
      const request = document.exitFullscreen?.();
      request?.catch?.(() => {});
    } catch (error) {
      // Die feste PWA-Vollbildfläche bleibt der sichere Fallback.
    }
  }

  function showQrFullscreen(qrFactory) {
    qrFullscreenReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    try {
      const qr = qrFactory();
      if (!qr?.svg) throw new Error("QR service unavailable");
      qrFullscreenCode.innerHTML = qr.svg;
    } catch (error) {
      qrFullscreenCode.innerHTML = `<p class="qr-fullscreen-error" role="alert">${escapeHtml(error?.userMessage || "Der QR-Code konnte nicht erzeugt werden.")}</p>`;
    }
    qrFullscreen.hidden = false;
    document.getElementById("app")?.setAttribute("inert", "");
    document.getElementById("app")?.setAttribute("aria-hidden", "true");
    document.body.classList.add("qr-fullscreen-open");
    qrFullscreenClose.focus({ preventScroll: true });
    if (!document.fullscreenElement && typeof document.documentElement.requestFullscreen === "function") {
      const expectedViewport = { width: window.innerWidth, height: window.innerHeight };
      try {
        Promise.resolve(document.documentElement.requestFullscreen())
          .then(() => {
            qrNativeFullscreenOwned = document.fullscreenElement === document.documentElement;
            const fullscreenBounds = qrFullscreen.getBoundingClientRect();
            const fullscreenIsUsable = fullscreenBounds.width >= expectedViewport.width * 0.8
              && fullscreenBounds.height >= expectedViewport.height * 0.8;
            if (qrNativeFullscreenOwned && !fullscreenIsUsable) {
              qrNativeFullscreenOwned = false;
              exitNativeQrFullscreen();
              return;
            }
            if (qrFullscreen.hidden && qrNativeFullscreenOwned) {
              qrNativeFullscreenOwned = false;
              exitNativeQrFullscreen();
            }
          })
          .catch(() => { qrNativeFullscreenOwned = false; });
      } catch (error) {
        qrNativeFullscreenOwned = false;
      }
    }
  }

  function openQrFullscreen(kind, reference) {
    showQrFullscreen(() => {
      if (!qrService?.create) throw new Error("QR service unavailable");
      return qrService.create(kind, reference, { label: "FRECKA QR-Code" });
    });
  }

  function openPublicQrFullscreen(qr) {
    showQrFullscreen(() => qr);
  }

  function closeQrFullscreen(exitNativeFullscreen = true) {
    if (qrFullscreen.hidden) return;
    const shouldExitNative = exitNativeFullscreen && qrNativeFullscreenOwned && Boolean(document.fullscreenElement);
    qrNativeFullscreenOwned = false;
    qrFullscreen.hidden = true;
    qrFullscreenCode.innerHTML = "";
    document.getElementById("app")?.removeAttribute("inert");
    document.getElementById("app")?.removeAttribute("aria-hidden");
    document.body.classList.remove("qr-fullscreen-open");
    qrFullscreenReturnFocus?.focus?.({ preventScroll: true });
    qrFullscreenReturnFocus = null;
    if (shouldExitNative) exitNativeQrFullscreen();
  }

  function cloneSettingsValue(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function replaceSettingsArray(target, source) {
    target.splice(0, target.length, ...source.map(entry => cloneSettingsValue(entry)));
  }

  function settingsCompanyProfile(record) {
    if (!persistence?.activeCompanyProfile) throw new Error("Die zentrale Unternehmensprofilauflösung ist nicht verfügbar.");
    return persistence.activeCompanyProfile(record);
  }

  function activeCompanyId() {
    return data.companySettings.activeCompanyId;
  }

  function allCompanyBusinessAreas() {
    return Array.isArray(currentSettingsRecord?.businessAreas)
      ? currentSettingsRecord.businessAreas
      : data.businessAreas;
  }

  function activeCompanyProductiveStatus() {
    return persistence?.companyProductiveStatus?.(currentSettingsRecord, activeCompanyId(), data.build)
      || { code: "primary_profile", productive: true };
  }

  function activeCompanyIsProductive() {
    return activeCompanyProductiveStatus().productive === true;
  }

  function currentSettingsSnapshot() {
    if (!currentSettingsRecord || !persistence?.mergeActiveCompanySettings) {
      return persistence.snapshotSettings(data, state.setup.status, persistence.tenantId);
    }
    return persistence.mergeActiveCompanySettings(
      currentSettingsRecord,
      data,
      state.setup.status,
      persistence.tenantId
    );
  }

  function resetSetupTransientState() {
    setupLocationReturn = null;
    setupFormBaseline = null;
    state.setupStep = 1;
    state.setupNotice = "";
    state.setupTestPreviewVisible = false;
    state.onboardingCompanyMode = "single";
  }

  function applySettingsRecord(record) {
    const profile = settingsCompanyProfile(record);
    // Same-profile writes retain the current step; a different context never does.
    if (!currentSettingsRecord || currentSettingsRecord.activeCompanyId !== profile.id) {
      resetSetupTransientState();
    }
    currentSettingsRecord = cloneSettingsValue(record);
    data.companySettings.activeCompanyId = profile.id;
    replaceSettingsArray(data.users, record.users);
    data.userSettings.activeUserId = record.activeUserId;
    Object.keys(data.license).forEach(key => { delete data.license[key]; });
    Object.assign(data.license, cloneSettingsValue(profile.license));
    Object.keys(data.tseSettings).forEach(key => { delete data.tseSettings[key]; });
    Object.assign(data.tseSettings, cloneSettingsValue(profile.tseSettings));
    replaceSettingsArray(data.logoAssets, record.logoAssets || []);
    Object.assign(data.company, cloneSettingsValue(profile.company));
    const activeAreas = record.businessAreas.filter(area => area.companyId === profile.id);
    const activeAreaIds = new Set(activeAreas.map(area => area.id));
    replaceSettingsArray(data.serviceLocations, record.serviceLocations.filter(location => location.companyId === profile.id));
    replaceSettingsArray(data.businessAreas, activeAreas);
    replaceSettingsArray(data.treatmentTemplates, (record.treatmentTemplates || []).filter(template => activeAreaIds.has(template.businessAreaId)));
    data.businessAreas.forEach(area => {
      if (!Array.isArray(data.catalog[area.id])) data.catalog[area.id] = [];
    });
    Object.assign(data.taxSettings, {
      status: profile.taxSettings.status,
      defaultRate: profile.taxSettings.defaultRate
    });
    replaceSettingsArray(data.taxSettings.rates, profile.taxSettings.rates);
    Object.assign(data.receiptSettings, cloneSettingsValue(profile.receiptSettings));
    replaceSettingsArray(data.paymentChoices, profile.paymentChoices);
    Object.keys(data.backupReminder).forEach(key => { delete data.backupReminder[key]; });
    Object.assign(data.backupReminder, cloneSettingsValue(record.backupReminder));
    state.setup.status = validSetupStatuses.has(profile.setup?.status) ? profile.setup.status : "not-started";
  }

  function applyCatalogRecord(record) {
    const vouchersByArea = new Map(Object.entries(data.catalog).map(([areaId, entries]) => [
      areaId,
      (Array.isArray(entries) ? entries : []).filter(item => item.type === "voucher").map(item => cloneSettingsValue(item))
    ]));
    replaceSettingsArray(data.categories, record.categories);
    const areaIds = new Set([
      ...Object.keys(data.catalog),
      ...data.businessAreas.map(area => area.id),
      ...record.items.map(item => item.businessAreaId),
      ...record.templateImports.map(entry => entry.businessAreaId)
    ]);
    areaIds.forEach(areaId => {
      if (!Array.isArray(data.catalog[areaId])) data.catalog[areaId] = [];
      const items = record.items.filter(item => item.businessAreaId === areaId).map(item => ({
        ...cloneSettingsValue(item),
        title: item.name,
        price: Number(item.priceCents || 0) / 100,
        sku: item.type === "product" ? item.sku || "" : undefined,
        unit: item.type === "product" ? item.unit || "Stück" : undefined
      }));
      replaceSettingsArray(data.catalog[areaId], [...items, ...(vouchersByArea.get(areaId) || [])]);
    });
    Object.keys(data.templateImportStatus).forEach(areaId => { delete data.templateImportStatus[areaId]; });
    record.templateImports.forEach(entry => {
      data.templateImportStatus[entry.businessAreaId] = {
        templateKey: entry.templateId,
        importedAt: entry.importedAt,
        lastCheckedAt: entry.lastCheckedAt,
        version: entry.version,
        status: entry.status,
        needsReviewCount: entry.needsReviewCount,
        categoryIds: [...entry.categoryIds],
        itemIds: [...entry.itemIds]
      };
    });
  }

  function applyCustomersRecord(record) {
    const runtimeMetadataById = new Map(data.customers.map(customer => [customer.id, {
      history: Array.isArray(customer.history) ? cloneSettingsValue(customer.history) : undefined,
      receiptCount: Number.isFinite(Number(customer.receiptCount)) ? Number(customer.receiptCount) : undefined,
      lastVisit: typeof customer.lastVisit === "string" ? customer.lastVisit : undefined,
      totalTurnover: Number.isFinite(Number(customer.totalTurnover)) ? Number(customer.totalTurnover) : undefined
    }]));
    const customers = record.customers.map(customer => {
      const metadata = runtimeMetadataById.get(customer.id) || {};
      return {
        ...cloneSettingsValue(customer),
        zip: customer.postalCode || "",
        note: customer.notes || "",
        ...(metadata.history ? { history: metadata.history } : {}),
        ...(metadata.receiptCount !== undefined ? { receiptCount: metadata.receiptCount } : {}),
        ...(metadata.lastVisit !== undefined ? { lastVisit: metadata.lastVisit } : {}),
        ...(metadata.totalTurnover !== undefined ? { totalTurnover: metadata.totalTurnover } : {})
      };
    });
    replaceSettingsArray(data.customers, customers);
  }

  function applyReceiptsRecord(record) {
    replaceSettingsArray(data.receipts, Array.isArray(record?.receipts) ? record.receipts : []);
    publicDocumentCache.clear();
    documentPdfFileCache.clear();
  }

  function applyPrescriptionsRecord(record) {
    replaceSettingsArray(data.prescriptions, record.prescriptions);
    state.prescriptionsReady = true;
  }

  function applyTreatmentRecordsRecord(record) {
    replaceSettingsArray(data.treatmentRecords, record.treatmentRecords);
    state.treatmentRecordsReady = true;
  }

  function applyVouchersRecord(record) {
    replaceSettingsArray(data.vouchers, Array.isArray(record?.vouchers) ? record.vouchers : []);
    publicDocumentCache.clear();
    documentPdfFileCache.clear();
  }

  function calculateReceiptCounter() {
    const prefix = String(data.receiptSettings?.yearPrefix || new Date().getFullYear());
    return [...data.receipts, ...data.vouchers.map(voucher => ({ number: voucher.saleReceipt?.number }))].reduce((highest, receipt) => {
      const [receiptPrefix, sequence] = String(receipt.number || "").split("-");
      const match = receiptPrefix === prefix && /^\d{6}$/.test(sequence || "") ? Number(sequence) : null;
      return match !== null ? Math.max(highest, match) : highest;
    }, Math.max(0, Number(data.receiptSettings?.nextNumber || 1) - 1));
  }

  function refreshSettingsDerivedState() {
    state.receiptCounter = calculateReceiptCounter();
    state.activeBusinessArea = defaultBusinessArea()?.id ?? null;
    state.catalogManagerAreaId = state.activeBusinessArea;
    state.paymentChoice = preferredNormalPaymentId() || activePaymentChoices()[0]?.id || "cash";
    state.checkoutVoucherRemainderPayment = preferredNormalPaymentId() || "cash";
    state.voucherSalePaymentChoice = preferredNormalPaymentId() || "cash";
    state.setupFirstStartVisible = state.setup.status !== "completed";
    if (state.setup.status === "completed") state.setupStep = setupSteps.length;
  }

  function settingsWriteControls() {
    return [...document.querySelectorAll([
      ".settings-form button", ".settings-form input", ".settings-form select", ".settings-form textarea",
      "[data-payment-toggle]", "[data-payment-move]", "[data-setup-back]", "[data-setup-cancel]",
      "[data-action='business-area-add']", "[data-template-choice]", "[data-action='template-use']",
      "[data-action='template-empty']", "[data-action='settings-reset']", "[data-action='catalog-reset']",
      "[data-action='customers-reset']", "[data-action='receipts-reset']", "[data-action='vouchers-reset']", ".customer-form button", ".customer-form input", ".customer-form textarea",
      "[data-toggle-customer-active]", "#prescriptionForm select",
      "[data-catalog-toggle-item]", "[data-catalog-toggle-category]", "[data-catalog-move-item]",
      "[data-catalog-move-category]", "[data-route]",
      "#businessSwitcher", "#contextSwitcher", "[data-context-company-id]", "[data-context-business-area-id]",
      "#bottomSheetClose", "#cancelDiscard", "#confirmDiscard"
    ].join(","))];
  }

  function setSettingsWritePending(pending) {
    settingsWriteControls().forEach(control => {
      if (pending) {
        if (!control.hasAttribute("data-settings-disabled-before-write")) {
          control.dataset.settingsDisabledBeforeWrite = control.disabled ? "true" : "false";
        }
        control.disabled = true;
        control.setAttribute("aria-busy", "true");
        return;
      }
      if (!control.hasAttribute("data-settings-disabled-before-write")) return;
      control.disabled = control.dataset.settingsDisabledBeforeWrite === "true";
      delete control.dataset.settingsDisabledBeforeWrite;
      control.removeAttribute("aria-busy");
    });
  }

  document.addEventListener("click", event => {
    if (!pendingSettingsWrites) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  function persistenceErrorMessage(error, fallback = "Die Einstellungen konnten nicht lokal gespeichert werden.") {
    return typeof error?.userMessage === "string" && error.userMessage ? error.userMessage : fallback;
  }

  function logPersistenceError(operation, error) {
    // Expected refusal of a destructive developer action, not a storage fault.
    // The existing reset workflow still displays the userMessage as an alert.
    if (error?.code === "BUSINESS_DATA_RESET_BLOCKED") return;
    console.error(`[FRECKA] ${operation}: ${error?.code || error?.name || "UNKNOWN"}`);
  }

  async function persistCurrentSettings(includeCatalog = false, preparedSettings = null) {
    if (!persistence?.snapshotSettings || !persistence?.normalizeSettingsRecord || !persistence?.writeSettings || !defaultSettingsRecord) {
      const error = new Error("Lokale Speicherung ist derzeit nicht verfügbar.");
      error.name = "PersistenceUnavailableError";
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Lokale Speicherung ist derzeit nicht verfügbar. Deine Eingaben bleiben bis zum Schließen der App erhalten.";
      throw error;
    }
    pendingSettingsWrites += 1;
    setSettingsWritePending(true);
    try {
      const snapshot = preparedSettings || currentSettingsSnapshot();
      const normalizedRecord = persistence.normalizeSettingsRecord(snapshot, defaultSettingsRecord, persistence.tenantId).record;
      const catalogRecord = includeCatalog ? persistence.normalizeCatalogRecord(
        persistence.snapshotCatalog(data, persistence.tenantId), defaultCatalogRecord,
        normalizedRecord.businessAreas, persistence.tenantId
      ).record : null;
      const writtenRecord = await persistence.writeSettings(normalizedRecord, catalogRecord);
      applySettingsRecord(writtenRecord);
      if (catalogRecord) applyCatalogRecord(catalogRecord);
      state.settingsStorageNotice = "";
      state.settingsStorageNoticeIsError = false;
      return writtenRecord;
    } catch (error) {
      logPersistenceError("Einstellungen speichern fehlgeschlagen", error);
      throw error;
    } finally {
      pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
      if (!pendingSettingsWrites) setSettingsWritePending(false);
    }
  }

  async function persistCurrentCatalog() {
    if (!persistence?.snapshotCatalog || !persistence?.normalizeCatalogRecord || !persistence?.writeCatalog || !defaultCatalogRecord) {
      const error = new Error("Lokale Katalogspeicherung ist derzeit nicht verfügbar.");
      error.name = "PersistenceUnavailableError";
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Der Katalog kann derzeit nicht lokal gespeichert werden. Deine Änderungen bleiben bis zum Schließen der App erhalten.";
      throw error;
    }
    pendingSettingsWrites += 1;
    setSettingsWritePending(true);
    try {
      const snapshot = persistence.snapshotCatalog(data, persistence.tenantId);
      const normalizedRecord = persistence.normalizeCatalogRecord(snapshot, defaultCatalogRecord, allCompanyBusinessAreas(), persistence.tenantId).record;
      const writtenRecord = await persistence.writeCatalog(normalizedRecord);
      applyCatalogRecord(normalizedRecord);
      return writtenRecord;
    } catch (error) {
      logPersistenceError("Katalog speichern fehlgeschlagen", error);
      throw error;
    } finally {
      pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
      if (!pendingSettingsWrites) setSettingsWritePending(false);
    }
  }

  async function persistCatalogMutation(successMessage) {
    try {
      await persistCurrentCatalog();
      state.catalogSettingsNotice = successMessage;
      return true;
    } catch (error) {
      state.catalogSettingsNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error, "Der Katalog konnte nicht lokal gespeichert werden.")}`;
      return false;
    }
  }

  async function persistCurrentCustomers() {
    if (!persistence?.snapshotCustomers || !persistence?.normalizeCustomersRecord || !persistence?.writeCustomers || !defaultCustomersRecord) {
      const error = new Error("Lokale Kundenspeicherung ist derzeit nicht verfügbar.");
      error.name = "PersistenceUnavailableError";
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Die Kundendaten können derzeit nicht lokal gespeichert werden. Deine Eingaben bleiben bis zum Schließen der App erhalten.";
      throw error;
    }
    pendingSettingsWrites += 1;
    setSettingsWritePending(true);
    try {
      const snapshot = persistence.snapshotCustomers(data, persistence.tenantId);
      const normalizedRecord = persistence.normalizeCustomersRecord(snapshot, defaultCustomersRecord, persistence.tenantId).record;
      const writtenRecord = await persistence.writeCustomers(normalizedRecord);
      applyCustomersRecord(normalizedRecord);
      return writtenRecord;
    } catch (error) {
      logPersistenceError("Kundendaten speichern fehlgeschlagen", error);
      throw error;
    } finally {
      pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
      if (!pendingSettingsWrites) setSettingsWritePending(false);
    }
  }

  async function persistCustomerMutation(successMessage) {
    try {
      await persistCurrentCustomers();
      state.customerNotice = successMessage;
      state.customerNoticeIsError = false;
      return true;
    } catch (error) {
      state.customerNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error, "Die Kundendaten konnten nicht lokal gespeichert werden.")}`;
      state.customerNoticeIsError = true;
      return false;
    }
  }

  function renderSettingsLoading() {
    mainContent.setAttribute("aria-busy", "true");
    bottomNav.setAttribute("aria-busy", "true");
    bottomNav.querySelectorAll("button").forEach(button => { button.disabled = true; });
    mainContent.innerHTML = `<section class="persistence-loading" role="status" aria-live="polite" aria-busy="true"><span class="persistence-loading-spinner" aria-hidden="true"></span><div><strong>FRECKA wird vorbereitet</strong><p>Lokale Einstellungen, Katalog-, Kunden-, Beleg- und Gutscheindaten werden geladen …</p></div></section>`;
  }

  async function loadSettingsForStart() {
    if (!persistence?.openDatabase || !persistence?.readSettings || !persistence?.normalizeSettingsRecord || !defaultSettingsRecord) {
      const error = new Error("Die Persistenzschicht wurde nicht geladen.");
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Lokale Einstellungen konnten nicht geladen werden. FRECKA verwendet sichere Standardwerte.";
      throw error;
    }
    await persistence.openDatabase();
    const savedRecord = await persistence.readSettings();
    const prepared = persistence.prepareHistoricalSettingsRecord
      ? persistence.prepareHistoricalSettingsRecord(savedRecord, defaultSettingsRecord, persistence.tenantId)
      : {
          ...persistence.normalizeSettingsRecord(savedRecord, defaultSettingsRecord, persistence.tenantId),
          compatible: false,
          changed: savedRecord === null
        };
    if (savedRecord === null || (prepared.compatible && prepared.changed)) {
      await persistence.writeSettings(prepared.record);
    }
    applySettingsRecord(prepared.record);
    if (persistence.ensureLicenseRuntime && persistence.inspectLocalLicenseRuntime) {
      const profile = settingsCompanyProfile(prepared.record);
      const productiveStatus = persistence.companyProductiveStatus?.(prepared.record, profile.id, data.build)
        || { productive: true };
      if (productiveStatus.regularProductive !== false) {
        try {
          await persistence.ensureLicenseRuntime(profile.license, { legacyLicense: savedRecord?.license });
        } catch (error) {
          // LICENSE-005 bereitet nur die lokale Bindung für Profil 1 vor. Ein
          // Runtime-Fehler darf die bestehende Beta-Nutzung bis zur späteren
          // Lizenzaktivierung nicht sperren. Zusatzprofile werden hier bewusst
          // nicht an dieselbe Runtime gebunden.
        }
      }
      state.licenseRuntimeStatus = await persistence.inspectLocalLicenseRuntime(profile.license);
    }
    return { firstStart: savedRecord === null, repairs: prepared.repairs };
  }

  async function loadCatalogForStart() {
    if (!persistence?.readCatalog || !persistence?.normalizeCatalogRecord || !defaultCatalogRecord) {
      const error = new Error("Die Katalogpersistenz wurde nicht geladen.");
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Der lokale Katalog konnte nicht geladen werden. FRECKA verwendet sichere Standarddaten.";
      throw error;
    }
    const savedRecord = await persistence.readCatalog();
    if (savedRecord === null) return { firstStart: true, repairs: [] };
    const normalized = persistence.normalizeCatalogRecord(savedRecord, defaultCatalogRecord, allCompanyBusinessAreas(), persistence.tenantId);
    applyCatalogRecord(normalized.record);
    return { firstStart: false, repairs: normalized.repairs };
  }

  async function loadCustomersForStart() {
    if (!persistence?.readCustomers || !persistence?.normalizeCustomersRecord || !defaultCustomersRecord) {
      const error = new Error("Die Kundenpersistenz wurde nicht geladen.");
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Die lokalen Kundendaten konnten nicht geladen werden. FRECKA verwendet einen leeren Standardbestand.";
      throw error;
    }
    const savedRecord = await persistence.readCustomers();
    if (savedRecord === null) return { firstStart: true, repairs: [] };
    const normalized = persistence.normalizeCustomersRecord(savedRecord, defaultCustomersRecord, persistence.tenantId);
    applyCustomersRecord(normalized.record);
    return { firstStart: false, repairs: normalized.repairs };
  }

  async function loadReceiptsForStart() {
    if (!persistence?.readReceipts || !persistence?.normalizeReceiptsRecord || !defaultReceiptsRecord) {
      const error = new Error("Die Belegpersistenz wurde nicht geladen.");
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Die lokalen Belege konnten nicht geladen werden. FRECKA zeigt einen leeren Standardbestand; neue Nummern werden bis zur Klärung nicht vergeben.";
      throw error;
    }
    const savedRecord = await persistence.readReceipts();
    if (savedRecord === null) return { firstStart: true, repairs: [] };
    const normalized = persistence.normalizeReceiptsRecord(savedRecord, defaultReceiptsRecord, persistence.tenantId);
    applyReceiptsRecord(normalized.record);
    return { firstStart: false, repairs: normalized.repairs };
  }

  async function loadVouchersForStart() {
    if (!persistence?.readVouchers || !persistence?.normalizeVouchersRecord || !defaultVouchersRecord) {
      const error = new Error("Die Gutscheinpersistenz wurde nicht geladen.");
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Die lokalen Gutscheine konnten nicht geladen werden. FRECKA zeigt einen leeren Standardbestand; Gutscheinverkäufe und -einlösungen bleiben bis zur Klärung gesperrt.";
      throw error;
    }
    const savedRecord = await persistence.readVouchers();
    if (savedRecord === null) return { firstStart: true, repairs: [] };
    const normalized = persistence.normalizeVouchersRecord(savedRecord, defaultVouchersRecord, persistence.tenantId);
    applyVouchersRecord(normalized.record);
    return { firstStart: false, repairs: normalized.repairs };
  }

  async function loadTreatmentRecordsForStart() {
    if (!persistence?.readTreatmentRecords) {
      throw Object.assign(new Error("Die Persistenz für Behandlungsdokumentation wurde nicht geladen."), {
        code: "PERSISTENCE_UNAVAILABLE",
        userMessage: "Die lokale Behandlungsdokumentation konnte nicht geladen werden. Neue Belegabschlüsse bleiben bis zur Klärung gesperrt."
      });
    }
    applyTreatmentRecordsRecord(await persistence.readTreatmentRecords());
  }

  const catalogCategories = (areaId, activeOnly = false) => data.categories
    .filter(category => category.businessAreaId === areaId && (!activeOnly || category.active !== false))
    .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  const categoryById = id => data.categories.find(category => category.id === id) ?? null;
  const catalogEntries = areaId => data.catalog[areaId] ?? [];
  const catalogItemPrice = item => Number(item.priceCents || 0) / 100;
  const catalogItemName = item => item.name || item.title || "Eintrag";

  function initialCatalogCategoryId(areaId, item) {
    if (areaId === "hair") {
      if (item.type === "product") return "hair-products";
      const categoryByItemId = {
        "wash-cut": "hair-cuts", "dry-cut": "hair-cuts", "mens-cut": "hair-cuts", "child-cut": "hair-cuts", beard: "hair-cuts",
        color: "hair-color", highlights: "hair-color", balayage: "hair-color", toning: "hair-color", "root-color": "hair-color", "full-color": "hair-color", glossing: "hair-color", eyebrows: "hair-color", lashes: "hair-color", consultation: "hair-color",
        "blow-dry": "hair-styling", perm: "hair-styling", updo: "hair-styling", bridal: "hair-styling", styling: "hair-styling",
        "head-massage": "hair-care", care: "hair-care"
      };
      return categoryByItemId[item.id] || "hair-cuts";
    }
    if (areaId === "podiatry") return item.type === "product" ? "podiatry-products" : "podiatry-services";
    return catalogCategories(areaId).find(category => category.type === item.type)?.id || null;
  }

  function migratePrototypeCommerceModel() {
    data.receipts.forEach(receipt => {
      const isOpen = receipt.paymentStatus === "open" || (receipt.type === "receipt" && receipt.payment == null);
      receipt.paymentStatus = isOpen ? "open" : "paid";
      receipt.paymentMethod = isOpen ? null : (receipt.paymentMethod || receipt.payment || null);
      receipt.paymentRecordedAt = isOpen ? null : (receipt.paymentRecordedAt || receipt.sortKey || null);
      receipt.paymentEvents = Array.isArray(receipt.paymentEvents) ? receipt.paymentEvents : [];
      receipt.payment = receipt.paymentMethod;
    });

    Object.entries(data.catalog).forEach(([areaId, entries]) => {
      entries.forEach((item, index) => {
        const legacyCategory = String(item.category || "");
        item.businessAreaId = areaId;
        item.name = item.name || item.title || "Eintrag";
        item.title = item.name;
        item.priceCents = Number.isInteger(item.priceCents) ? item.priceCents : Math.round(Number(item.price || 0) * 100);
        item.price = catalogItemPrice(item);
        item.taxRate = Number(item.taxRate ?? data.taxSettings.defaultRate ?? 19);
        item.active = item.active !== false;
        item.favorite = item.favorite === true || legacyCategory === "Favoriten";
        item.categoryId = item.categoryId ?? (item.type === "voucher" ? null : initialCatalogCategoryId(areaId, item));
        delete item.category;
        item.sortOrder = Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : (index + 1) * 10;
        item.source = item.source || "manual";
        item.needsReview = item.needsReview === true;
        item.priceConfirmed = item.priceConfirmed !== false;
        item.taxRateConfirmed = item.taxRateConfirmed !== false;
        item.createdAt = item.createdAt || "2026-08-06T08:00:00.000Z";
        item.updatedAt = item.updatedAt || item.createdAt;
        if (item.type === "product") {
          item.sku = item.sku || "";
          item.unit = item.unit || "Stück";
        }
      });
    });
  }

  function companyProfiles() {
    return Array.isArray(currentSettingsRecord?.companies) ? currentSettingsRecord.companies : [];
  }

  function contextCompanyShortLabel(profile) {
    return String(profile?.receiptSettings?.numbering?.profileCode || "").trim()
      || companyDisplayName(profile?.company);
  }

  function contextCompanyStatus(profile) {
    const status = persistence.companyProductiveStatus(currentSettingsRecord, profile.id, data.build);
    if (status.betaProductiveTestEffective) return { label: "Beta-Testmodus", className: "is-beta-test" };
    if (status.regularProductive) return { label: "Aktiv", className: "is-active" };
    return { label: "Aktivierung erforderlich", className: "needs-activation" };
  }

  function contextBusinessAreas(companyId = activeCompanyId()) {
    return allCompanyBusinessAreas().filter(area => area.companyId === companyId && area.active !== false);
  }

  function contextSwitcherSheetMarkup() {
    const profiles = companyProfiles();
    const areas = contextBusinessAreas();
    const notice = state.companySwitchNotice
      ? `<div class="context-switcher-notice ${state.companySwitchNoticeIsError ? "is-error" : ""}" role="${state.companySwitchNoticeIsError ? "alert" : "status"}" tabindex="-1">${escapeHtml(state.companySwitchNotice)}</div>`
      : "";
    return `<div class="context-switcher-sheet-content">
      ${notice}
      <section aria-labelledby="contextCompaniesTitle">
        <h3 id="contextCompaniesTitle">Unternehmen</h3>
        <div class="context-option-list">${profiles.map(profile => {
          const selected = profile.id === activeCompanyId();
          const status = contextCompanyStatus(profile);
          const code = String(profile.receiptSettings?.numbering?.profileCode || "").trim();
          return `<button class="context-option ${selected ? "is-selected" : ""}" type="button" data-context-company-id="${escapeHtml(profile.id)}" ${selected ? 'aria-current="true"' : ""}>
            <span><strong>${escapeHtml(companyDisplayName(profile.company))}</strong><small>${code ? `Kürzel ${escapeHtml(code)} · ` : ""}<em class="context-status ${status.className}">${escapeHtml(status.label)}</em></small></span>
            <span class="context-option-check" aria-hidden="true">${selected ? "✓" : ""}</span>
          </button>`;
        }).join("")}</div>
      </section>
      <section aria-labelledby="contextBusinessAreasTitle">
        <h3 id="contextBusinessAreasTitle">Geschäftsbereich</h3>
        <div class="context-option-list">${areas.map(area => {
          const selected = area.id === state.activeBusinessArea;
          return `<button class="context-option ${selected ? "is-selected" : ""}" type="button" data-context-business-area-id="${escapeHtml(area.id)}" ${selected ? 'aria-current="true"' : ""}>
            <span><strong>${escapeHtml(area.label)}</strong></span><span class="context-option-check" aria-hidden="true">${selected ? "✓" : ""}</span>
          </button>`;
        }).join("")}</div>
      </section>
    </div>`;
  }

  function openContextSwitcher(preserveNotice = false) {
    if (!preserveNotice) {
      state.companySwitchNotice = "";
      state.companySwitchNoticeIsError = false;
    }
    openBottomSheet("Kontext wechseln", contextSwitcherSheetMarkup(), "context-switcher-sheet", contextSwitcher);
    contextSwitcher.setAttribute("aria-expanded", "true");
  }

  function switchActiveBusinessArea(areaId) {
    if (guardSetupDeparture(() => commitActiveBusinessAreaSwitch(areaId))) return false;
    return commitActiveBusinessAreaSwitch(areaId);
  }

  function commitActiveBusinessAreaSwitch(areaId) {
    if (pendingSettingsWrites) return false;
    const area = contextBusinessAreas().find(entry => entry.id === areaId);
    if (!area) return false;
    state.activeBusinessArea = area.id;
    resetCheckoutInvoice();
    resetCheckoutPrescription();
    resetCheckoutTreatmentDocumentation();
    state.activeCategory = "favorites";
    state.cart = [];
    state.search = "";
    refreshBusinessSwitcher();
    renderRoute(false);
    return true;
  }

  function refreshBusinessSwitcher() {
    companyName.textContent = companyDisplayName(data.company);
    const areas = activeBusinessAreas();
    if (!areas.some(area => area.id === state.activeBusinessArea)) state.activeBusinessArea = defaultBusinessArea()?.id ?? null;
    const multiCompany = companyProfiles().length > 1;
    switcherWrap.hidden = !multiCompany && areas.length <= 1;
    switcher.hidden = multiCompany;
    switcher.nextElementSibling.hidden = multiCompany;
    contextSwitcher.hidden = !multiCompany;
    switcher.innerHTML = areas.map(area => `<option value="${escapeHtml(area.id)}">${escapeHtml(area.label)}</option>`).join("");
    switcher.value = state.activeBusinessArea || "";
    if (multiCompany) {
      const profile = settingsCompanyProfile(currentSettingsRecord);
      const companyLabel = contextCompanyShortLabel(profile);
      const areaLabel = getAreaLabel();
      contextCompanyLabel.textContent = companyLabel;
      contextBusinessAreaLabel.textContent = areaLabel;
      contextSwitcher.setAttribute("aria-label", `Kontext wechseln. Unternehmen ${companyDisplayName(profile.company)}, Geschäftsbereich ${areaLabel}`);
    } else {
      contextSwitcher.setAttribute("aria-expanded", "false");
    }
  }

  function initHeader() {
    refreshBusinessSwitcher();
    switcher.addEventListener("change", event => {
      if (!switchActiveBusinessArea(event.target.value)) event.target.value = state.activeBusinessArea || "";
    });
    contextSwitcher.addEventListener("click", () => {
      if (pendingSettingsWrites) return;
      openContextSwitcher();
    });
  }

  function backupReminderIsDue(now = Date.now()) {
    return persistence?.backupReminderIsDue?.(data.backupReminder, now) === true;
  }

  const backupIntervalOptions = Object.freeze([
    Object.freeze({ value: "48-hours", label: "Alle 48 Stunden", dueText: "48 Stunden", afterText: "48 Stunden" }),
    Object.freeze({ value: "5-days", label: "Alle 5 Tage", dueText: "5 Tage", afterText: "5 Tagen" }),
    Object.freeze({ value: "weekly", label: "Wöchentlich", dueText: "eine Woche", afterText: "einer Woche" })
  ]);

  function selectedBackupInterval() {
    const selected = backupIntervalOptions.find(option => option.value === data.backupReminder?.interval);
    return selected || backupIntervalOptions.find(option => option.value === "weekly");
  }

  function backupReminderMarkup() {
    if (!backupReminderIsDue()) return "";
    const lastSuccessful = Date.parse(data.backupReminder?.lastSuccessfulAt || "");
    const interval = selectedBackupInterval();
    const detail = Number.isFinite(lastSuccessful)
      ? `Deine letzte Sicherung liegt mindestens ${interval.dueText} zurück.`
      : "Seit der Einrichtung wurde noch keine aktuelle Sicherung erstellt.";
    return `<section class="backup-reminder" aria-labelledby="backupReminderTitle">
      <span class="backup-reminder-icon" aria-hidden="true">↥</span>
      <div><strong id="backupReminderTitle">Zeit für eine Sicherung</strong><p>${detail} Erstelle jetzt eine aktuelle Sicherung deiner FRECKA-Daten.</p></div>
      <div class="backup-reminder-actions"><button class="button button-primary" type="button" data-action="backup-reminder-now">Jetzt sichern</button><button class="button button-ghost" type="button" data-action="backup-reminder-later">Später erinnern</button></div>
    </section>`;
  }

  function renderHome() {
    const draftCount = cartCount();
    const hasDraft = draftCount > 0;
    const draftCustomer = selectedCustomer()?.name || "Ohne Kundenzuordnung";
    const openReceipt = hasDraft ? `<section class="open-receipt" aria-labelledby="openReceiptTitle">
      <div class="open-receipt-header"><h2 id="openReceiptTitle">Belegentwurf</h2><span class="status-pill">Entwurf</span></div>
      <p>${draftCount} ${draftCount === 1 ? "Position" : "Positionen"} · ${formatCurrency(cartTotal())} · ${escapeHtml(draftCustomer)}</p>
      <div class="open-receipt-actions"><button class="button button-secondary" type="button" data-action="resume-receipt">Weiter bearbeiten</button><button class="button button-ghost" type="button" data-action="discard-receipt">Verwerfen</button></div>
    </section>` : "";
    const productiveStatus = activeCompanyProductiveStatus();
    const productive = productiveStatus.productive === true;
    const betaTestNotice = productiveStatus.betaProductiveTestEffective
      ? '<div class="company-beta-test-notice" role="status"><strong>Beta-Testmodus aktiv</strong><span>Dieses Unternehmensprofil ist nicht regulär aktiviert. Produktive Vorgänge sind auf diesem Gerät nur für den Betatest freigegeben.</span></div>'
      : "";
    mainContent.innerHTML = `<div class="home-layout ${hasDraft ? "has-draft" : "has-no-draft"} page-enter">${state.settingsStorageNotice ? `<div class="settings-save-notice ${state.settingsStorageNoticeIsError ? "is-error" : ""}" role="${state.settingsStorageNoticeIsError ? "alert" : "status"}">${escapeHtml(state.settingsStorageNotice)}</div>` : ""}${state.setupFirstStartVisible ? setupStartHint() : ""}${backupReminderMarkup()}${betaTestNotice}${productive ? "" : '<div class="company-activation-notice" role="status"><strong>Konfigurationsmodus</strong><span>Für die produktive Nutzung dieses Unternehmens ist eine eigene Aktivierung erforderlich.</span></div>'}<section class="hero-card"><p class="eyebrow">${escapeHtml(getAreaLabel())}</p><h1>Was möchtest du erfassen?</h1><p class="hero-copy">Leistungen und Produkte direkt auswählen.</p><button class="button button-primary" type="button" data-action="new-receipt" ${productive ? "" : "disabled"}><span aria-hidden="true">＋</span><span>Neuer Beleg</span></button></section>${openReceipt}</div>`;
  }

  function catalogItems() {
    const entries = catalogEntries(state.activeBusinessArea).filter(item => {
      if (item.active === false) return false;
      if (item.type === "voucher" || !item.categoryId) return true;
      return categoryById(item.categoryId)?.active !== false;
    });
    const query = state.search.trim().toLowerCase();
    return entries
      .filter(item => {
        if (query) return catalogItemName(item).toLocaleLowerCase("de-DE").includes(query);
        if (state.activeCategory === "favorites") return item.favorite === true;
        if (state.activeCategory === "vouchers") return item.type === "voucher";
        if (state.activeCategory === "uncategorized") return !item.categoryId && item.type !== "voucher";
        return item.categoryId === state.activeCategory;
      })
      .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  }

  function quantityFor(id) { return state.cart.find(item => item.id === id)?.quantity ?? 0; }

  function renderCartRows() {
    if (!state.cart.length) return "";
    return `<div class="quick-cart-list">${state.cart.map(item => `<div class="quick-cart-row">
      <div class="quick-cart-name"><strong>${escapeHtml(item.title)}</strong><span>${formatCurrency(item.price)}</span></div>
      <div class="quantity-control" aria-label="Menge für ${escapeHtml(item.title)}">
        <button type="button" data-decrease-item="${escapeHtml(item.id)}" aria-label="Menge verringern">−</button>
        <strong>${item.quantity}</strong>
        <button type="button" data-increase-item="${escapeHtml(item.id)}" aria-label="Menge erhöhen">＋</button>
      </div>
      <button class="remove-item" type="button" data-remove-item="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.title)} entfernen">Entfernen</button>
    </div>`).join("")}</div>`;
  }

  function renderCatalog() {
    const items = catalogItems();
    const count = cartCount();
    const total = cartTotal();
    const areaLabel = getAreaLabel();
    const tabs = [
      { id: "favorites", name: "Favoriten" },
      ...catalogCategories(state.activeBusinessArea, true).map(category => ({ id: category.id, name: category.name })),
      ...(catalogEntries(state.activeBusinessArea).some(item => item.active !== false && !item.categoryId && item.type !== "voucher") ? [{ id: "uncategorized", name: "Ohne Kategorie" }] : []),
      ...(catalogEntries(state.activeBusinessArea).some(item => item.type === "voucher" && item.active !== false) ? [{ id: "vouchers", name: "Gutscheine" }] : [])
    ];
    if (!tabs.some(tab => tab.id === state.activeCategory)) state.activeCategory = tabs[0]?.id || "favorites";

    mainContent.innerHTML = `<section class="flow-page catalog-page">
      <header class="catalog-work-header">
        <div class="catalog-title-row">
          <button class="catalog-back" type="button" data-route="home" aria-label="Zur Startseite">
            <span aria-hidden="true">←</span>
            <span>Zurück</span>
          </button>
          <span class="catalog-area">${escapeHtml(areaLabel)}</span>
        </div>

        <div class="catalog-heading-line">
          <div>
            <p class="catalog-eyebrow">Neuer Beleg</p>
            <h1>Positionen</h1>
          </div>
          <p>Leistungen und Produkte auswählen.</p>
        </div>

        <label class="search-field catalog-search-field">
          <span aria-hidden="true">⌕</span>
          <input id="catalogSearch" type="search" placeholder="Leistung oder Produkt suchen" value="${escapeHtml(state.search)}">
        </label>

        <div class="category-tabs catalog-category-tabs" role="tablist" aria-label="Kategorien">
          ${tabs.map(category => `<button class="category-tab ${state.activeCategory === category.id && !state.search ? "is-active" : ""}" type="button" data-category="${escapeHtml(category.id)}">${escapeHtml(category.name)}</button>`).join("")}
        </div>
      </header>

      <div class="product-grid catalog-product-grid">
        ${items.length ? items.map(item => `<button class="product-tile ${quantityFor(item.id) ? "is-in-cart" : ""}" type="button" data-toggle-item="${escapeHtml(item.id)}" aria-pressed="${quantityFor(item.id) ? "true" : "false"}">
          <span class="product-icon" aria-hidden="true">${escapeHtml(item.icon)}</span>
          ${quantityFor(item.id) ? `<span class="tile-selected" aria-hidden="true">✓</span>` : ""}
          <span class="product-title">${escapeHtml(catalogItemName(item))}</span>
          <span class="product-price">${formatCurrency(catalogItemPrice(item))}</span>
          ${item.needsReview ? `<small class="product-review-flag">Preis / Steuer prüfen</small>` : ""}
        </button>`).join("") : `<div class="empty-state">Keine passenden Einträge gefunden.</div>`}
      </div>
    </section>

    <section class="compact-cart ${count ? "has-items" : "is-empty"} ${state.cartExpanded ? "is-expanded" : ""}" aria-label="Aktueller Beleg">
      ${state.cartExpanded && count ? `<div class="compact-cart-expanded">
        <div>
          <span>Aktueller Beleg</span>
          <strong>${count} ${count === 1 ? "Position" : "Positionen"} · ${formatCurrency(total)}</strong>
        </div>
        <button type="button" data-route="edit-cart">Positionen bearbeiten</button>
      </div>` : ""}

      <div class="compact-cart-row">
        <button class="compact-cart-summary" type="button" data-action="toggle-cart-expanded" ${count ? "" : "disabled"} aria-expanded="${state.cartExpanded ? "true" : "false"}">
          <span>${count} ${count === 1 ? "Position" : "Positionen"}</span>
          <strong>${formatCurrency(total)}</strong>
          ${count ? `<span class="compact-cart-chevron" aria-hidden="true">${state.cartExpanded ? "⌄" : "⌃"}</span>` : ""}
        </button>
        <button class="compact-cart-next" type="button" data-route="checkout" ${count ? "" : "disabled"}>Weiter</button>
      </div>
    </section>`;

    document.getElementById("catalogSearch")?.addEventListener("input", event => {
      state.search = event.target.value;
      renderCatalog();
      const input = document.getElementById("catalogSearch");
      input?.focus();
      input?.setSelectionRange(state.search.length, state.search.length);
    });
  }


  function itemTypeLabel(item) {
    if (item.type === "product") return "Produkt";
    if (item.type === "voucher") return "Gutschein";
    return "Dienstleistung";
  }

  function priceDetail(item) {
    const base = item.basePrice ?? item.price;
    if (item.discountType === "fixed" && item.discountAmount > 0) {
      return `${formatCurrency(base)} · ${formatCurrency(item.discountAmount)} Rabatt`;
    }
    if (item.discountType === "percent" && item.discountPercent > 0) {
      return `${formatCurrency(base)} · ${item.discountPercent}% Rabatt`;
    }
    if (item.priceOverride !== null && item.priceOverride !== undefined) {
      return `Standard ${formatCurrency(base)} · Preis manuell geändert`;
    }
    return `${formatCurrency(base)} regulär`;
  }

  function renderPriceEditor(item) {
    if (state.priceEditorId !== item.id) return "";
    const base = item.basePrice ?? item.price;
    const discountType = item.discountType || "percent";
    const discountValue = discountType === "fixed" ? (item.discountAmount || "") : (item.discountPercent || "");

    return `<form class="price-editor" data-price-form="${escapeHtml(item.id)}">
      <p class="price-editor-title">Preis oder Rabatt anpassen</p>

      <label class="price-mode-label">
        <span>Manueller Einzelpreis</span>
        <div class="money-input">
          <input name="manualPrice" type="number" inputmode="decimal" min="0" step="0.01"
            value="${item.priceOverride !== null && item.priceOverride !== undefined ? item.priceOverride.toFixed(2) : ""}"
            placeholder="${base.toFixed(2)}">
          <span>€</span>
        </div>
      </label>

      <div class="discount-block">
        <span class="discount-label">Rabatt</span>
        <div class="discount-switch" role="group" aria-label="Rabattart">
          <button type="button" class="${discountType === "percent" ? "is-active" : ""}" data-discount-type="percent" data-item-id="${escapeHtml(item.id)}">%</button>
          <button type="button" class="${discountType === "fixed" ? "is-active" : ""}" data-discount-type="fixed" data-item-id="${escapeHtml(item.id)}">€</button>
        </div>
        <div class="money-input">
          <input name="discountValue" type="number" inputmode="decimal" min="0"
            max="${discountType === "percent" ? "100" : base.toFixed(2)}"
            step="${discountType === "percent" ? "1" : "0.01"}"
            value="${discountValue}"
            placeholder="0">
          <span>${discountType === "percent" ? "%" : "€"}</span>
        </div>
      </div>

      <p class="price-editor-note">Manueller Preis und Rabatt schließen sich gegenseitig aus.</p>
      <div class="price-editor-actions">
        <button class="button button-secondary" type="button" data-price-reset="${escapeHtml(item.id)}">Zurücksetzen</button>
        <button class="button button-primary" type="submit">Übernehmen</button>
      </div>
    </form>`;
  }

  function renderCartEditor() {
    if (!state.cart.length) {
      navigate("catalog", false);
      return;
    }

    mainContent.innerHTML = `<section class="flow-page cart-editor-page page-enter">
      <div class="flow-head compact-work-head">
        <button class="button button-back" type="button" data-route="catalog"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Neuer Beleg</p>
        <h1 class="flow-title">Positionen bearbeiten</h1>
        <p class="page-copy">Preis, Rabatt oder Produktmenge anpassen.</p>
      </div>

      <section class="editor-list" aria-label="Positionen im aktuellen Beleg">
        ${state.cart.map(item => `<article class="editor-item">
          <div class="editor-item-main">
            <div>
              <span class="item-type">${itemTypeLabel(item)}</span>
              <strong>${escapeHtml(item.title)}</strong>
              <span>${priceDetail(item)}</span>
            </div>
            <strong class="editor-line-total">${formatCurrency(item.price * item.quantity)}</strong>
          </div>

          <div class="editor-item-actions ${item.quantityAdjustable ? "" : "no-quantity"}">
            ${item.quantityAdjustable ? `<div class="editor-quantity" aria-label="Menge für ${escapeHtml(item.title)}">
              <button type="button" data-edit-decrease="${escapeHtml(item.id)}" aria-label="Menge verringern">−</button>
              <strong>${item.quantity}</strong>
              <button type="button" data-edit-increase="${escapeHtml(item.id)}" aria-label="Menge erhöhen">＋</button>
            </div>` : `<span class="fixed-quantity">1 ×</span>`}
            <button class="editor-price" type="button" data-edit-price="${escapeHtml(item.id)}">${state.priceEditorId === item.id ? "Schließen" : (item.type === "product" ? "Menge / Preis" : "Preis anpassen")}</button>
            <button class="editor-remove" type="button" data-edit-remove="${escapeHtml(item.id)}">Entfernen</button>
          </div>
          ${renderPriceEditor(item)}
        </article>`).join("")}
      </section>

      <section class="editor-total">
        <span>Gesamt</span>
        <strong>${formatCurrency(cartTotal())}</strong>
      </section>

      <div class="editor-actions">
        <button class="button button-secondary" type="button" data-route="catalog">Weitere Positionen</button>
        <button class="button button-primary" type="button" data-route="checkout">Weiter</button>
      </div>
    </section>`;
  }


  function selectedCustomer() {
    return data.customers.find(customer => customer.id === state.selectedCustomerId && customer.active !== false) ?? null;
  }

  const activePaymentChoices = () => data.paymentChoices.filter(choice => choice.active !== false);
  const isNormalPaymentChoice = choice => choice.id !== "voucher";
  const activeNormalPaymentChoices = () => activePaymentChoices().filter(isNormalPaymentChoice);
  const preferredNormalPaymentId = () => activeNormalPaymentChoices()[0]?.id ?? null;

  function receiptPaymentChoices(receipt) {
    const profile = persistence?.companyProfileById(currentSettingsRecord, receipt?.companyId);
    return (profile?.paymentChoices || []).filter(choice => choice.active !== false && isNormalPaymentChoice(choice));
  }

  function paymentLabel() {
    return data.paymentChoices.find(choice => choice.id === state.paymentChoice)?.title ?? "Nicht angegeben";
  }

  const normalizeVoucherCode = value => String(value || "").trim().toLocaleUpperCase("de-DE").replaceAll("-", "").replaceAll(" ", "");
  const eligibleCheckoutVouchers = () => data.vouchers.filter(voucher => voucher.companyId === activeCompanyId() && isVoucherOpen(voucher));
  const selectedCheckoutVoucher = () => voucherByReference(state.checkoutVoucherReference);

  function resetCheckoutVoucher() {
    state.checkoutVoucherCode = "";
    state.checkoutVoucherReference = null;
    state.checkoutVoucherError = "";
    state.checkoutVoucherPickerOpen = false;
    state.checkoutVoucherRemainderPayment = preferredNormalPaymentId() || "cash";
  }

  function resetCheckoutPrescription() {
    state.checkoutPrescriptionId = null;
    state.checkoutPrescriptionReview = null;
    state.checkoutPrescriptionError = "";
    state.checkoutPrescriptionOverrunConfirmed = false;
    state.checkoutPrescriptionPlausibilityConfirmed = false;
  }

  function resetCheckoutInvoice() {
    state.checkoutInvoiceMode = "auto";
    state.checkoutServiceMode = "today";
    state.checkoutServiceFrom = "";
    state.checkoutServiceTo = "";
  }

  function resetCheckoutTreatmentDocumentation() {
    state.checkoutInternalDocumentation = "";
    state.checkoutCustomerCareAdvice = "";
    state.checkoutInternalTemplateId = "";
    state.checkoutCustomerCareTemplateId = "";
    state.checkoutInternalTemplateText = "";
    state.checkoutCustomerCareTemplateText = "";
    state.checkoutTreatmentError = "";
  }

  function treatmentDocumentationAvailable(customer = selectedCustomer()) {
    const area = data.businessAreas.find(entry => entry.id === state.activeBusinessArea);
    return Boolean(customer && customer.active !== false && area?.active !== false
      && area?.features?.prescriptionDocumentation === true && state.treatmentRecordsReady);
  }

  function treatmentTemplatesForCheckout(purpose) {
    return data.treatmentTemplates.filter(entry => entry.active !== false
      && entry.businessAreaId === state.activeBusinessArea && entry.purpose === purpose)
      .sort((a, b) => a.title.localeCompare(b.title, "de-DE"));
  }

  function checkoutTreatmentTemplateSelectMarkup(templates, purpose, selectedId) {
    if (!templates.length) return "";
    const isCare = purpose === "customer-care";
    return `<label class="treatment-template-select"><span>Vorlage</span><select data-checkout-treatment-template="${purpose}" aria-label="${isCare ? "Vorlage für Pflegehinweis" : "Vorlage für interne Dokumentation"}" ${state.treatmentRecordsReady ? "" : "disabled"}>
      <option value="">Vorlage auswählen …</option>
      ${templates.map(template => `<option value="${escapeHtml(template.id)}" ${template.id === selectedId ? "selected" : ""}>${escapeHtml(template.title)}</option>`).join("")}
    </select></label>`;
  }

  function applyCheckoutTreatmentTemplate(purpose, templateId) {
    if (!treatmentDocumentationAvailable()) return;
    const isCare = purpose === "customer-care";
    const templates = treatmentTemplatesForCheckout(purpose);
    const template = templates.find(entry => entry.id === templateId);
    const currentText = isCare ? state.checkoutCustomerCareAdvice : state.checkoutInternalDocumentation;
    const previousTemplateText = isCare ? state.checkoutCustomerCareTemplateText : state.checkoutInternalTemplateText;
    if (!template) {
      if (isCare) state.checkoutCustomerCareTemplateId = "";
      else state.checkoutInternalTemplateId = "";
      return;
    }
    if (currentText.trim() && currentText !== previousTemplateText) {
      state.checkoutTreatmentError = "Der Text wurde bereits bearbeitet. Leere das Feld, bevor du eine andere Vorlage auswählst.";
      return;
    }
    if (isCare) {
      state.checkoutCustomerCareAdvice = template.text;
      state.checkoutCustomerCareTemplateId = template.id;
      state.checkoutCustomerCareTemplateText = template.text;
    } else {
      state.checkoutInternalDocumentation = template.text;
      state.checkoutInternalTemplateId = template.id;
      state.checkoutInternalTemplateText = template.text;
    }
    state.checkoutTreatmentError = "";
  }

  function prescriptionUsageFor(entry) {
    try {
      return persistence?.prescriptionUsage
        ? persistence.prescriptionUsage(entry, data.receipts.filter(receipt => receipt.companyId === entry.companyId))
        : { prescribedUnits: entry.prescribedUnits, usedUnits: 0, availableUnits: entry.prescribedUnits,
          historicallyUsed: false, status: entry.active === false ? "archived" : "open" };
    } catch (error) {
      logPersistenceError("Rezeptverbrauch konnte nicht ermittelt werden", error);
      return null;
    }
  }

  const prescriptionUsageStatusLabel = status => ({
    open: "Offen", exhausted: "Ausgeschöpft", overdrawn: "Überzogen", archived: "Archiviert"
  }[status] || "Nicht verfügbar");

  function eligibleCheckoutPrescriptions(customer = selectedCustomer()) {
    if (!customer || !state.prescriptionsReady) return [];
    const area = data.businessAreas.find(entry => entry.id === state.activeBusinessArea);
    if (!area || area.active === false || area.features?.prescriptionDocumentation !== true) return [];
    return data.prescriptions.filter(entry => entry.active !== false && entry.customerId === customer.id
      && entry.businessAreaId === area.id && prescriptionUsageFor(entry));
  }

  function validateCheckoutPrescriptionSelection(customer = selectedCustomer()) {
    if (!state.checkoutPrescriptionId) return;
    if (!eligibleCheckoutPrescriptions(customer).some(entry => entry.id === state.checkoutPrescriptionId)) {
      resetCheckoutPrescription();
      state.checkoutPrescriptionError = "Die bisherige Rezeptzuordnung ist nicht mehr verfügbar und wurde entfernt.";
    }
  }

  function chooseCheckoutVoucher(voucher) {
    if (!voucher) return false;
    const sale = data.receipts.find(receipt => receipt.id === voucher.saleReceipt?.id);
    if (sale?.voucherSaleTaxSnapshot && !voucher.configurationSnapshot.configuration.businessAreaIds.includes(state.activeBusinessArea)) {
      state.checkoutVoucherError = "Dieser Gutschein ist in diesem Geschäftsbereich nicht gültig.";
      return false;
    }
    if (sale?.voucherSaleTaxSnapshot) {
      try { checkoutVoucherTaxProjection(voucher); }
      catch (error) { state.checkoutVoucherError = error.userMessage; return false; }
    }
    if (voucher.status === "cancelled") {
      state.checkoutVoucherError = "Dieser Gutschein wurde storniert.";
      return false;
    }
    if (voucher.status === "redeemed" || Number(voucher.currentValue) <= 0) {
      state.checkoutVoucherError = "Dieser Gutschein wurde bereits vollständig eingelöst.";
      return false;
    }
    if (!isVoucherOpen(voucher)) {
      state.checkoutVoucherError = "Dieser Gutschein kann nicht eingelöst werden.";
      return false;
    }
    state.checkoutVoucherReference = voucher.reference;
    state.checkoutVoucherCode = voucher.code;
    state.checkoutVoucherError = "";
    state.checkoutVoucherPickerOpen = false;
    return true;
  }

  function chooseCheckoutVoucherByCode() {
    const query = normalizeVoucherCode(state.checkoutVoucherCode);
    if (!query) {
      state.checkoutVoucherError = "Bitte einen Gutscheincode eingeben.";
      return false;
    }
    const matches = data.vouchers.filter(voucher => voucher.companyId === activeCompanyId() && normalizeVoucherCode(voucher.code).includes(query));
    if (!matches.length) {
      state.checkoutVoucherError = "Gutschein wurde nicht gefunden.";
      return false;
    }
    if (matches.length > 1) {
      state.checkoutVoucherError = "Mehrere Gutscheine passen. Bitte den Code genauer eingeben.";
      return false;
    }
    return chooseCheckoutVoucher(matches[0]);
  }

  function checkoutVoucherAmounts(voucher = selectedCheckoutVoucher()) {
    const total = Math.round(cartTotal() * 100) / 100;
    const balanceBefore = Math.max(0, Number(voucher?.currentValue || 0));
    const voucherAmount = Math.min(total, balanceBefore);
    return {
      total,
      balanceBefore,
      voucherAmount: Math.round(voucherAmount * 100) / 100,
      balanceAfter: Math.round((balanceBefore - voucherAmount) * 100) / 100,
      remainder: Math.round((total - voucherAmount) * 100) / 100
    };
  }

  function checkoutVoucherTaxProjection(voucher) {
    const sale = data.receipts.find(receipt => receipt.id === voucher?.saleReceipt?.id);
    if (!sale?.voucherSaleTaxSnapshot) return null;
    return persistence.calculateVoucherRedemptionTax(state.cart.map(item => ({
      totalCents: Math.round(Number(item.price || 0) * Number(item.quantity || 1) * 100),
      taxRate: Number(item.taxRate ?? data.taxSettings.defaultRate ?? 19)
    })), sale.voucherSaleTaxSnapshot, Math.round(checkoutVoucherAmounts(voucher).voucherAmount * 100), sale.id);
  }

  function checkoutVoucherTaxNote(voucher) {
    try {
      const projection = checkoutVoucherTaxProjection(voucher);
      const tax = projection?.voucherRedemptionTaxSnapshot;
      if (!tax) return "";
      return `<p class="settings-neutral-note">${tax.treatment === "single-purpose"
        ? `Einzweckgutschein: ${formatCurrency(tax.alreadyTaxedGrossCents / 100)} bereits beim Verkauf versteuert. ${tax.remainderCents > 0 ? `Nur die Zuzahlung wird jetzt versteuert: enthaltene Umsatzsteuer ${formatCurrency(tax.taxCents / 100)}.` : "Keine erneute Umsatzsteuer bei dieser Einlösung."}`
        : `Mehrzweckgutschein: Umsatzsteuer auf die tatsächlichen Leistungen insgesamt ${formatCurrency(tax.taxCents / 100)}; der Gutschein ist ein Zahlungsmittel.`}</p>`;
    } catch (error) { return `<p role="alert" class="settings-save-notice is-error">${escapeHtml(error.userMessage)}</p>`; }
  }

  async function finishReceipt(leavePaymentOpen = false) {
    if (state.checkoutSubmitting) return;
    if (!["vat", "small-business"].includes(data.taxSettings.status)) {
      state.checkoutVoucherError = "Bitte zuerst den Steuerstatus unter Einstellungen → Betrieb festlegen. Es wurde kein Beleg abgeschlossen.";
      renderCheckout();
      return;
    }
    if (!activeCompanyIsProductive()) {
      state.checkoutVoucherError = "Für die produktive Nutzung dieses Unternehmens ist eine eigene Aktivierung erforderlich.";
      renderCheckout();
      return;
    }
    if (!state.receiptsReadyForWrites) {
      state.checkoutVoucherError = "Der lokale Belegspeicher ist noch nicht sicher verfügbar. Es wurde kein Beleg abgeschlossen und keine Nummer vergeben.";
      renderCheckout();
      return;
    }
    const customer = selectedCustomer();
    const now = new Date();
    const issuedOn = new Intl.DateTimeFormat("sv-SE").format(now);
    const serviceFrom = state.checkoutServiceMode === "today" ? issuedOn : state.checkoutServiceFrom;
    const serviceTo = state.checkoutServiceMode === "period" ? state.checkoutServiceTo : serviceFrom;
    let invoiceSnapshot;
    try {
      const location = serviceLocationContextSnapshot(serviceLocationForBusinessArea(state.activeBusinessArea));
      invoiceSnapshot = persistence.prepareB2cInvoice({
        totalCents: Math.round(cartTotal() * 100),
        fullInvoice: state.checkoutInvoiceMode === "full",
        company: { ...data.company, taxNumber: location?.effectiveTaxNumber || data.company.taxNumber },
        customer: customer ? { ...customer, name: customerName(customer) } : null,
        serviceFrom, serviceTo, issuedOn
      });
    } catch (error) {
      state.checkoutVoucherError = error.userMessage || "Bitte die Rechnungsangaben prüfen.";
      renderCheckout();
      return;
    }
    const treatmentCapabilityActive = Boolean(customer
      && data.businessAreas.find(area => area.id === state.activeBusinessArea)?.features?.prescriptionDocumentation === true);
    if (treatmentCapabilityActive && !state.treatmentRecordsReady) {
      state.checkoutTreatmentError = "Die lokale Behandlungsdokumentation ist noch nicht sicher verfügbar. Es wurde kein Beleg abgeschlossen.";
      renderCheckout();
      return;
    }
    if (state.checkoutInternalDocumentation.length > 4000 || state.checkoutCustomerCareAdvice.length > 300) {
      state.checkoutTreatmentError = "Bitte die zulässige Textlänge der Behandlungsdokumentation einhalten.";
      renderCheckout();
      return;
    }
    if (!leavePaymentOpen && !activePaymentChoices().some(choice => choice.id === state.paymentChoice)) {
      state.paymentChoice = preferredNormalPaymentId() || activePaymentChoices()[0]?.id || "cash";
      renderCheckout();
      return;
    }
    if (!serviceLocationForBusinessArea(state.activeBusinessArea)) {
      state.checkoutVoucherError = "Bitte zuerst einen Standard-Leistungsort für den gewählten Geschäftsbereich festlegen.";
      renderCheckout();
      return;
    }
    const voucher = !leavePaymentOpen && state.paymentChoice === "voucher" ? selectedCheckoutVoucher() : null;
    if (voucher && !state.vouchersReadyForWrites) {
      state.checkoutVoucherError = "Der lokale Gutscheinspeicher ist noch nicht sicher verfügbar. Es wurde kein Beleg abgeschlossen und kein Restwert verändert.";
      renderCheckout();
      return;
    }
    if (!leavePaymentOpen && state.paymentChoice === "voucher" && (!voucher || !isVoucherOpen(voucher))) {
      state.checkoutVoucherError = voucher?.status === "cancelled"
        ? "Dieser Gutschein wurde storniert."
        : voucher?.status === "redeemed" || Number(voucher?.currentValue || 0) <= 0
          ? "Dieser Gutschein wurde bereits vollständig eingelöst."
          : "Bitte einen gültigen Gutschein auswählen.";
      renderCheckout();
      return;
    }
    const voucherAmounts = voucher ? checkoutVoucherAmounts(voucher) : null;
    if (voucherAmounts?.remainder > 0 && !activeNormalPaymentChoices().some(choice => choice.id === state.checkoutVoucherRemainderPayment)) {
      state.checkoutVoucherError = "Bitte eine aktive Zahlungsart für die Restzahlung auswählen.";
      renderCheckout();
      return;
    }
    const defaultTaxRate = Number(data.taxSettings.defaultRate ?? data.company.defaultTaxRate ?? 19);
    try {
      for (const item of state.cart) {
        globalThis.FRECKA_PERSISTENCE.calculateReceiptTax(
          Math.round(Number(item.price || 0) * Number(item.quantity || 1) * 100),
          Number(item.taxRate ?? defaultTaxRate), data.taxSettings.status
        );
      }
    } catch (error) {
      state.checkoutVoucherError = error.userMessage || "Bitte Betrag und Steuersatz der Positionen prüfen.";
      renderCheckout();
      return;
    }
    state.checkoutSubmitting = true;
    const taxSnapshot = {
      status: data.taxSettings.status,
      notice: data.taxSettings.status === "small-business"
        ? "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG."
        : ""
    };

    const items = state.cart.map(item => {
      const quantity = Number(item.quantity || 1);
      const originalUnitPrice = Number(item.basePrice ?? item.price ?? 0);
      const unitPrice = Number(item.price || 0);
      const originalTotal = Math.round(originalUnitPrice * quantity * 100) / 100;
      const total = Math.round(unitPrice * quantity * 100) / 100;
      const discountTotal = Math.max(0, Math.round((originalTotal - total) * 100) / 100);
      const tax = globalThis.FRECKA_PERSISTENCE.calculateReceiptTax(Math.round(total * 100), Number(item.taxRate ?? defaultTaxRate), taxSnapshot.status);
      const taxRate = tax.taxRate;
      const netTotal = tax.netCents / 100;
      const taxAmount = tax.taxCents / 100;

      let discountLabel = "";
      if (item.discountType === "percent" && Number(item.discountPercent || 0) > 0) {
        discountLabel = `${item.discountPercent}% Rabatt`;
      } else if (item.discountType === "fixed" && Number(item.discountAmount || 0) > 0) {
        discountLabel = `${formatCurrency(item.discountAmount)} Rabatt je Position`;
      } else if (item.priceOverride !== null && item.priceOverride !== undefined && unitPrice !== originalUnitPrice) {
        discountLabel = `Preis manuell geändert`;
      }

      return {
        catalogItemId: item.id || null,
        type: ["service", "product"].includes(item.type) ? item.type : "service",
        title: item.title,
        quantity,
        originalUnitPrice,
        unitPrice,
        originalTotal,
        total,
        discountTotal,
        discountLabel,
        taxRate,
        netTotal,
        taxAmount
      };
    });

    const total = Math.round(items.reduce((sum, item) => sum + item.total, 0) * 100) / 100;
    const originalTotal = Math.round(items.reduce((sum, item) => sum + item.originalTotal, 0) * 100) / 100;
    const discountTotal = Math.max(0, Math.round((originalTotal - total) * 100) / 100);
    const netTotal = Math.round(items.reduce((sum, item) => sum + item.netTotal, 0) * 100) / 100;
    const taxTotal = Math.round(items.reduce((sum, item) => sum + item.taxAmount, 0) * 100) / 100;

    const taxGroups = taxSnapshot.status === "small-business" ? [] : Object.values(items.reduce((groups, item) => {
      const key = String(item.taxRate);
      if (!groups[key]) groups[key] = { rate: item.taxRate, net: 0, tax: 0, gross: 0 };
      groups[key].net += item.netTotal;
      groups[key].tax += item.taxAmount;
      groups[key].gross += item.total;
      return groups;
    }, {})).map(group => ({
      rate: group.rate,
      net: Math.round(group.net * 100) / 100,
      tax: Math.round(group.tax * 100) / 100,
      gross: Math.round(group.gross * 100) / 100
    }));

    const receiptDate = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(now);
    const receiptTime = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" }).format(now);
    const remainderPayment = voucherAmounts?.remainder > 0
      ? data.paymentChoices.find(choice => choice.id === state.checkoutVoucherRemainderPayment)?.title || "Bar"
      : null;
    const receiptPaymentMethod = leavePaymentOpen ? null : voucher
      ? voucherAmounts.remainder > 0 ? `Gutschein + ${remainderPayment}` : "Gutschein"
      : paymentLabel();
    const paymentStatus = leavePaymentOpen ? "open" : "paid";
    const paymentRecordedAt = leavePaymentOpen ? null : now.toISOString();
    const customerSnapshot = customer ? {
      id: customer.id,
      name: customerName(customer),
      firstName: customer.firstName || "",
      lastName: customer.lastName || "",
      companyName: customer.companyName || "",
      email: customer.email || "",
      phone: customer.phone || "",
      mobile: customer.mobile || "",
      street: customer.street || "",
      postalCode: customer.postalCode || customer.zip || "",
      zip: customer.postalCode || customer.zip || "",
      city: customer.city || ""
    } : null;
    const contextSnapshot = buildContextSnapshot(state.activeBusinessArea);
    const receipt = {
      id: state.checkoutReceiptId || (state.checkoutReceiptId = `receipt_${crypto.randomUUID?.() || Date.now()}`),
      companyId: companyIdForBusinessArea(state.activeBusinessArea),
      number: "",
      type: "receipt",
      status: "completed",
      date: receiptDate,
      time: receiptTime,
      sortKey: now.toISOString(),
      total,
      originalTotal,
      discountTotal,
      netTotal,
      taxTotal,
      taxGroups,
      taxSnapshot,
      invoiceSnapshot,
      payment: receiptPaymentMethod,
      paymentStatus,
      paymentMethod: receiptPaymentMethod,
      paymentRecordedAt,
      paymentEvents: leavePaymentOpen ? [] : [{
        type: "payment_recorded",
        recordedAt: paymentRecordedAt,
        date: receiptDate,
        time: receiptTime,
        paymentMethod: receiptPaymentMethod,
        amount: total
      }],
      customer: customerSnapshot,
      contextSnapshot,
      customerEmail: customer?.email || "",
      createdAt: now.toISOString(),
      completedAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items,
      voucherPayment: voucher ? {
        reference: voucher.reference,
        code: voucher.code,
        amount: voucherAmounts.voucherAmount,
        balanceBefore: voucherAmounts.balanceBefore,
        balanceAfter: voucherAmounts.balanceAfter
      } : null,
      remainderPayment: voucherAmounts?.remainder > 0 ? { method: remainderPayment, amount: voucherAmounts.remainder } : null,
      activity: [
        { label: "Beleg erstellt", date: `${receiptDate} • ${receiptTime}` },
        ...(leavePaymentOpen
          ? [{ label: "Zahlung offen gelassen", date: `${receiptDate} • ${receiptTime}` }]
          : voucher
            ? [{ label: `Mit Gutschein ${voucher.code} bezahlt`, date: `${receiptDate} • ${receiptTime}` }]
            : [{ label: "Zahlung erfasst", date: `${receiptDate} • ${receiptTime}`, detail: `${receiptPaymentMethod} · ${formatCurrency(total)}` }])
      ],
      receiptTextSnapshot: {
        footerText: data.receiptSettings.footerText || "",
        thankYouText: data.receiptSettings.thankYouText ?? "Vielen Dank für Ihren Besuch."
      }
    };
    try {
      if (!persistence?.snapshotSettings || !persistence?.snapshotReceipts || !persistence?.commitReceipt
        || (voucher && (!persistence?.snapshotVouchers || !persistence?.commitVoucherRedemption))) {
        const unavailableError = new Error("Die Belegpersistenz ist nicht verfügbar.");
        unavailableError.code = "PERSISTENCE_UNAVAILABLE";
        unavailableError.userMessage = "Der Beleg konnte nicht sicher lokal gespeichert werden.";
        throw unavailableError;
      }
      const settingsSnapshot = currentSettingsSnapshot();
      const seedReceiptsRecord = persistence.snapshotReceipts(data, persistence.tenantId);
      let prescriptionInput = null;
      if (state.checkoutPrescriptionId) {
        if (!persistence?.reviewPrescriptionAssignment) {
          throw Object.assign(new Error("Die Rezeptzuordnung ist nicht verfügbar."), {
            code: "PRESCRIPTION_REVIEW_UNAVAILABLE",
            userMessage: "Die Rezeptzuordnung konnte nicht sicher geprüft werden. Es wurde kein Beleg abgeschlossen."
          });
        }
        const review = await persistence.reviewPrescriptionAssignment(receipt, {
          prescriptionId: state.checkoutPrescriptionId,
          overrunConfirmed: false,
          plausibilityConfirmed: false
        }, seedReceiptsRecord);
        const previousToken = state.checkoutPrescriptionReview?.reviewToken || null;
        if (previousToken !== review.reviewToken) {
          state.checkoutPrescriptionReview = review;
          state.checkoutPrescriptionOverrunConfirmed = false;
          state.checkoutPrescriptionPlausibilityConfirmed = false;
        }
        if ((review.overrunRequired && !state.checkoutPrescriptionOverrunConfirmed)
          || (review.plausibilityRequired && !state.checkoutPrescriptionPlausibilityConfirmed)) {
          state.checkoutSubmitting = false;
          state.checkoutPrescriptionError = "Bitte die Hinweise zur Rezeptzuordnung bewusst bestätigen. Der Beleg wurde noch nicht abgeschlossen.";
          renderCheckout();
          return;
        }
        prescriptionInput = {
          prescriptionId: state.checkoutPrescriptionId,
          reviewToken: review.reviewToken,
          overrunConfirmed: state.checkoutPrescriptionOverrunConfirmed,
          plausibilityConfirmed: state.checkoutPrescriptionPlausibilityConfirmed
        };
      }
      const treatmentInput = treatmentCapabilityActive
        && (state.checkoutInternalDocumentation.trim() || state.checkoutCustomerCareAdvice.trim())
        ? {
          internalDocumentation: state.checkoutInternalDocumentation,
          customerCareAdvice: state.checkoutCustomerCareAdvice
        }
        : null;
      const committed = voucher
        ? await persistence.commitVoucherRedemption(
          receipt,
          {
            voucherReference: voucher.reference,
            amountCents: Math.round(voucherAmounts.voucherAmount * 100),
            occurredAt: now.toISOString(),
            date: receiptDate,
            time: receiptTime
          },
          settingsSnapshot,
          seedReceiptsRecord,
          persistence.snapshotVouchers(data, persistence.tenantId),
          prescriptionInput,
          treatmentInput
        )
        : await persistence.commitReceipt(receipt, settingsSnapshot, seedReceiptsRecord, prescriptionInput, treatmentInput);
      applyReceiptsRecord(committed.receiptsRecord);
      if (committed.treatmentRecordsRecord) applyTreatmentRecordsRecord(committed.treatmentRecordsRecord);
      if (voucher) applyVouchersRecord(committed.vouchersRecord);
      applySettingsRecord(committed.settingsRecord);
      state.receiptCounter = Math.max(0, data.receiptSettings.nextNumber - 1);
      const storedReceipt = data.receipts.find(entry => entry.id === committed.receipt.id) || committed.receipt;
      state.finishedReceipt = storedReceipt;
    } catch (error) {
      if (!["VOUCHER_REDEMPTION_TAX_CONFLICT", "VOUCHER_PAYMENT_CONFLICT", "VOUCHER_TAX_STATUS_UNSUPPORTED", "VOUCHER_AREA_NOT_ALLOWED"].includes(error.code)) {
        logPersistenceError("Belegabschluss fehlgeschlagen", error);
      }
      state.checkoutSubmitting = false;
      if (String(error?.code || "").startsWith("PRESCRIPTION_")) {
        state.checkoutPrescriptionReview = null;
        state.checkoutPrescriptionOverrunConfirmed = false;
        state.checkoutPrescriptionPlausibilityConfirmed = false;
        state.checkoutPrescriptionError = `${persistenceErrorMessage(error, "Die Rezeptzuordnung konnte nicht sicher abgeschlossen werden.")} Warenkorb und Nummernstand blieben unverändert.`;
      } else if (String(error?.code || "").startsWith("TREATMENT_")) {
        state.checkoutTreatmentError = `${persistenceErrorMessage(error, "Die Behandlungsdokumentation konnte nicht sicher abgeschlossen werden.")} Warenkorb, Eingaben und Nummernstand blieben unverändert.`;
      } else {
        state.checkoutVoucherError = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error, "Der Beleg konnte nicht sicher abgeschlossen werden.")} Warenkorb und Nummernstand blieben unverändert.`;
      }
      renderCheckout();
      return;
    }
    state.checkoutSubmitting = false;
    state.checkoutOpenPaymentConfirm = false;
    state.successNotice = "";
    state.cart = [];
    resetCheckoutPrescription();
    resetCheckoutTreatmentDocumentation();
    state.checkoutReceiptId = null;
    navigate("receipt-success");
  }

  function renderReceiptSuccess() {
    const receipt = state.finishedReceipt;
    if (!receipt) {
      navigate("home", false);
      return;
    }
    const paidVoucher = receipt.voucherPayment ? voucherByReference(receipt.voucherPayment.reference) : null;

    mainContent.innerHTML = `<section class="flow-page receipt-success-page page-enter">
      <div class="success-hero">
        <div class="success-mark" aria-hidden="true">✓</div>
        <p class="eyebrow">Beleg abgeschlossen</p>
        <h1>Beleg erfolgreich erstellt</h1>
        <p>Der Beleg wurde sicher lokal auf diesem Gerät gespeichert.</p>
      </div>

      <section class="receipt-success-summary">
        <div><span>Belegnummer</span><strong>${escapeHtml(receipt.number)}</strong></div>
        <div><span>Gesamt</span><strong>${formatCurrency(receipt.total)}</strong></div>
        ${receipt.customer ? `<div><span>Kunde</span><strong>${escapeHtml(receipt.customer.name)}</strong>${customerAddressLines(receipt.customer).map(line => `<small>${escapeHtml(line)}</small>`).join("")}</div>` : ""}
        <div><span>Zahlungsstatus</span><strong>${receipt.paymentStatus === "open" ? "Offen" : "Bezahlt"}</strong></div>
        ${receipt.paymentStatus === "open" ? "" : `<div><span>Zahlungsart</span><strong>${escapeHtml(receiptPaymentMethodLabel(receipt))}</strong></div>`}
        ${receipt.voucherPayment ? `<div><span>Mit Gutschein bezahlt</span><strong>${formatCurrency(receipt.voucherPayment.amount)}</strong><small>${escapeHtml(receipt.voucherPayment.code)}</small></div>` : ""}
        ${receipt.remainderPayment ? `<div><span>Restzahlung</span><strong>${formatCurrency(receipt.remainderPayment.amount)}</strong><small>${escapeHtml(receipt.remainderPayment.method)}</small></div>` : ""}
      </section>

      ${state.successNotice ? `<div class="success-notice" role="status">${escapeHtml(state.successNotice)}</div>` : ""}

      <section class="success-actions" aria-label="Aktionen nach dem Belegabschluss">
        ${paidVoucher ? `<button class="success-action-card" type="button" data-open-linked-voucher="${escapeHtml(paidVoucher.reference)}"><span aria-hidden="true">◇</span><strong>Gutschein öffnen</strong><small>${escapeHtml(maskVoucherCode(paidVoucher.code))}</small></button>` : ""}
        ${documentOutputActionsMarkup("receipt", receipt.id || receipt.number, { variant: "cards" })}
        <button class="success-action-card primary" type="button" data-action="new-after-finish">
          <span aria-hidden="true">＋</span><strong>Neuen Beleg erstellen</strong><small>Direkt weiterarbeiten</small>
        </button>
      </section>

      <div class="success-secondary-actions">
        <button class="button button-secondary" type="button" data-route="receipts">Belegliste öffnen</button>
        <button class="button button-ghost" type="button" data-action="home-after-finish">Zur Startseite</button>
      </div>
    </section>`;
    prewarmDocumentOutput("receipt", receipt.id || receipt.number);
  }

  async function renderReceiptPreview() {
    const receipt = state.receiptPreviewId ? receiptById(state.receiptPreviewId) : state.finishedReceipt;
    if (!receipt) {
      navigate(state.receiptPreviewId ? "receipts" : "home", false);
      return;
    }
    const renderToken = ++receiptPreviewRenderToken;
    const expectedId = receipt.id;
    const previewIsCurrent = () => renderToken === receiptPreviewRenderToken
      && state.route === "receipt-preview"
      && (state.receiptPreviewId ? state.receiptPreviewId === expectedId : state.finishedReceipt === receipt);
    mainContent.innerHTML = `<section class="document-preparing" aria-live="polite"><span class="persistence-loading-spinner" aria-hidden="true"></span><strong>Digitaler Beleg wird vorbereitet …</strong></section>`;
    let model;
    let publicKey = "";
    let publicPreviewNotice = "";
    try {
      const prepared = await ensurePublicDocument("receipt", receipt.id || receipt.number);
      if (!previewIsCurrent()) return;
      model = prepared.model;
      publicKey = prepared.key;
    } catch (error) {
      if (!previewIsCurrent()) return;
      try {
        model = modelWithoutCustomerQr("receipt", receipt);
        publicPreviewNotice = error?.userMessage || "Der öffentliche QR-Code ist für dieses Dokument nicht verfügbar. PDF und Teilen bleiben möglich.";
      } catch (modelError) {
        if (!previewIsCurrent()) return;
        mainContent.innerHTML = `<section class="flow-page page-enter"><div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-route="${escapeHtml(state.receiptPreviewReturnRoute)}"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">Dokument</p><h1 class="flow-title">Beleg nicht darstellbar</h1><p class="page-copy" role="alert">${escapeHtml(modelError?.userMessage || "Die Belegvorschau konnte nicht erstellt werden.")}</p></div></section>`;
        return;
      }
    }
    if (!previewIsCurrent()) return;
    mainContent.innerHTML = `<section class="flow-page receipt-preview-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="${escapeHtml(state.receiptPreviewReturnRoute)}"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Dokumentvorschau</p>
        <h1 class="flow-title">${escapeHtml(model.kind.title)}</h1>
        <p class="page-copy">Diese Darstellung ist die gemeinsame Grundlage für Bildschirmansicht und PDF.</p>
      </div>

      ${documentView.renderReceipt(model, { qrKey: publicKey })}

      ${publicPreviewNotice ? `<div class="success-notice" role="status">${escapeHtml(publicPreviewNotice)}</div>` : ""}
      ${state.successNotice ? `<div class="success-notice" role="status">${escapeHtml(state.successNotice)}</div>` : ""}
      ${documentOutputActionsMarkup("receipt", receipt.id || receipt.number)}
    </section>`;
    prewarmDocumentOutput("receipt", receipt.id || receipt.number);
  }

  function resolveQrDeepLink(value) {
    let target;
    try {
      target = qrService?.parseAppLink?.(value) ?? null;
    } catch (error) {
      state.qrLookupError = error?.userMessage || "Der FRECKA-Link ist ungültig.";
      state.qrLookupReference = "";
      return "qr-not-found";
    }
    if (!target) return null;
    state.qrLookupReference = target.reference;
    if (target.kind === "receipt") {
      const receipt = receiptById(target.reference);
      if (receipt) {
        state.receiptDetailId = receipt.id;
        state.qrLookupError = "";
        return "receipt-detail";
      }
      state.qrLookupError = "Der verknüpfte Beleg ist auf diesem Gerät nicht vorhanden.";
      return "qr-not-found";
    }
    const voucher = voucherByQrReference(target.reference);
    if (voucher) {
      state.voucherDetailReference = voucher.reference;
      state.qrLookupError = "";
      return "voucher-detail";
    }
    state.qrLookupError = "Der verknüpfte Gutschein ist auf diesem Gerät nicht vorhanden.";
    return "qr-not-found";
  }

  function renderQrNotFound() {
    mainContent.innerHTML = `<section class="flow-page qr-not-found-page page-enter">
      <div class="qr-not-found-symbol" aria-hidden="true">!</div>
      <p class="eyebrow">FRECKA-Link</p>
      <h1>Link nicht verfügbar</h1>
      <p>${escapeHtml(state.qrLookupError || "Die QR-Referenz konnte nicht geöffnet werden.")}</p>
      <button class="button button-primary" type="button" data-route="home">Zur Startseite</button>
    </section>`;
  }

  function renderCheckout() {
    const checkoutCustomer = selectedCustomer();
    validateCheckoutPrescriptionSelection(checkoutCustomer);
    const checkoutPrescriptions = eligibleCheckoutPrescriptions(checkoutCustomer);
    const checkoutPrescription = checkoutPrescriptions.find(entry => entry.id === state.checkoutPrescriptionId) || null;
    const checkoutPrescriptionUsage = checkoutPrescription ? prescriptionUsageFor(checkoutPrescription) : null;
    const checkoutPrescriptionMatches = checkoutPrescription
      ? (persistence?.prescriptionTreatmentMatches?.(checkoutPrescription, state.cart) ?? true)
      : true;
    const treatmentCapabilityActive = Boolean(checkoutCustomer
      && data.businessAreas.find(area => area.id === state.activeBusinessArea)?.features?.prescriptionDocumentation === true);
    const internalTemplates = treatmentTemplatesForCheckout("internal-documentation");
    const careTemplates = treatmentTemplatesForCheckout("customer-care");
    const checkoutVoucher = selectedCheckoutVoucher();
    const voucherAmounts = checkoutVoucher ? checkoutVoucherAmounts(checkoutVoucher) : null;
    const voucherQuery = normalizeVoucherCode(state.checkoutVoucherCode);
    const selectableVouchers = eligibleCheckoutVouchers().filter(voucher => !voucherQuery || normalizeVoucherCode(voucher.code).includes(voucherQuery));
    const customerCards = checkoutCustomer
      ? `<div class="selected-customer"><div><strong>${escapeHtml(customerName(checkoutCustomer))}</strong>${customerAddressLines(checkoutCustomer).map(line => `<small>${escapeHtml(line)}</small>`).join("")}<small>${escapeHtml(checkoutCustomer.phone || checkoutCustomer.email || "Kunde ausgewählt")}</small></div><div class="selected-customer-actions"><button class="text-action" type="button" data-edit-customer="${checkoutCustomer.id}">Bearbeiten</button><button class="text-action" type="button" data-route="customer-picker">Ändern</button></div></div>`
      : `<button class="mini-choice ${state.customerChoice === "none" ? "is-selected" : ""}" type="button" data-select-no-customer><span class="mini-choice-icon" aria-hidden="true">→</span><span><strong>Ohne Kunde</strong><small>Keine persönlichen Daten</small></span></button><button class="mini-choice" type="button" data-route="customer-picker"><span class="mini-choice-icon" aria-hidden="true">◎</span><span><strong>Kunde auswählen</strong><small>Suchen oder neu anlegen</small></span></button>`;
    const paymentCards = activePaymentChoices().map(choice => `<button class="payment-choice ${state.paymentChoice === choice.id ? "is-selected" : ""}" type="button" data-payment-choice="${choice.id}"><span aria-hidden="true">${choice.icon}</span><strong>${escapeHtml(choice.title)}</strong></button>`).join("");
    mainContent.innerHTML = `<section class="flow-page checkout-page page-enter">
      <div class="flow-head compact-work-head"><button class="button button-back" type="button" data-route="catalog"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">Neuer Beleg</p><h1 class="flow-title">Beleg abschließen</h1><p class="page-copy">Beleg prüfen, Kundendaten ergänzen und Zahlungsart wählen.</p></div>
      <section class="checkout-section"><div class="section-title-row"><h2>Positionen</h2><button class="text-action" type="button" data-route="edit-cart">Bearbeiten</button></div><div class="checkout-items">${state.cart.map(item => `<div class="checkout-item"><span><strong>${escapeHtml(item.title)}</strong><small>${item.quantity} × ${formatCurrency(item.price)}</small></span><strong>${formatCurrency(item.price * item.quantity)}</strong></div>`).join("")}</div></section>
      <section class="checkout-section"><h2>Rechnungsangaben</h2>
        <p class="page-copy">Für Privatkunden. Bis 250 € ist eine Kleinbetragsrechnung möglich. Darüber sind vollständige Empfängerangaben erforderlich. Keine B2B-, Auslands- oder Vorauszahlungsrechnungen.</p>
        <label class="setting-field"><span>Dokument</span><select id="checkoutInvoiceMode"><option value="auto" ${state.checkoutInvoiceMode === "auto" ? "selected" : ""}>${cartTotal() > 250 ? "Rechnung mit Empfängerangaben" : "Kleinbetragsrechnung"}</option><option value="full" ${state.checkoutInvoiceMode === "full" ? "selected" : ""}>Vollständige Rechnung mit Empfängerangaben</option></select></label>
        <label class="setting-field"><span>Leistung erbracht</span><select id="checkoutServiceMode">${[["today", "Heute"], ["date", "An einem anderen Tag"], ["period", "In einem Zeitraum"]].map(([value, label]) => `<option value="${value}" ${state.checkoutServiceMode === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
        ${state.checkoutServiceMode === "today" ? '<p class="page-copy">Das heutige Datum wird beim Abschluss als Leistungsdatum gespeichert.</p>' : `<label class="setting-field"><span>${state.checkoutServiceMode === "period" ? "Von" : "Leistungsdatum"}</span><input id="checkoutServiceFrom" type="date" value="${escapeHtml(state.checkoutServiceFrom)}"></label>${state.checkoutServiceMode === "period" ? `<label class="setting-field"><span>Bis</span><input id="checkoutServiceTo" type="date" value="${escapeHtml(state.checkoutServiceTo)}"></label>` : ""}`}
      </section>
      <section class="checkout-section"><h2>Kunde <span>${cartTotal() > 250 || state.checkoutInvoiceMode === "full" ? "Name und Anschrift erforderlich" : "optional"}</span></h2><div class="mini-choice-grid">${customerCards}</div></section>
      ${checkoutCustomer && data.businessAreas.find(area => area.id === state.activeBusinessArea)?.features?.prescriptionDocumentation === true ? `<section class="checkout-section checkout-prescription-section" aria-labelledby="checkoutPrescriptionTitle">
        <div class="section-title-row"><h2 id="checkoutPrescriptionTitle">Rezept <span>optional</span></h2>${checkoutPrescription ? '<button class="text-action" type="button" data-clear-checkout-prescription>Ohne Rezept</button>' : ""}</div>
        ${checkoutPrescriptions.length ? `<div class="checkout-prescription-list">${checkoutPrescriptions.map(entry => {
          const usage = prescriptionUsageFor(entry);
          return `<button type="button" class="checkout-prescription-choice ${entry.id === state.checkoutPrescriptionId ? "is-selected" : ""}" data-select-checkout-prescription="${escapeHtml(entry.id)}" aria-pressed="${entry.id === state.checkoutPrescriptionId}"><span><strong>${escapeHtml(entry.treatmentText)}</strong><small>Rezept vom ${escapeHtml(formatGermanDate(entry.prescribedOn))}</small></span><span><strong>${usage.usedUnits} von ${usage.prescribedUnits} genutzt</strong><small>${usage.availableUnits} verfügbar · ${escapeHtml(prescriptionUsageStatusLabel(usage.status))}</small></span></button>`;
        }).join("")}</div>` : '<p class="page-copy">Für diesen Kunden und Geschäftsbereich ist kein aktives Rezept hinterlegt.</p>'}
        ${checkoutPrescription && checkoutPrescriptionUsage?.usedUnits >= checkoutPrescriptionUsage?.prescribedUnits ? `<p class="checkout-prescription-warning">Dieses Rezept ist bereits ausgeschöpft. Eine weitere Zuordnung ist möglich, muss beim Abschluss aber ausdrücklich bestätigt werden.</p>` : ""}
        ${checkoutPrescription && !checkoutPrescriptionMatches ? '<p class="checkout-prescription-warning">Die Belegpositionen passen nicht eindeutig zur hinterlegten Behandlung. Bitte prüfe die Zuordnung vor dem Abschluss.</p>' : ""}
        ${state.checkoutPrescriptionReview?.overrunRequired ? `<label class="checkout-prescription-confirm"><input type="checkbox" data-confirm-prescription-overrun ${state.checkoutPrescriptionOverrunConfirmed ? "checked" : ""}><span>Ich möchte diesen Beleg trotz ausgeschöpftem Rezept zuordnen.</span></label>` : ""}
        ${state.checkoutPrescriptionReview?.plausibilityRequired ? `<label class="checkout-prescription-confirm"><input type="checkbox" data-confirm-prescription-plausibility ${state.checkoutPrescriptionPlausibilityConfirmed ? "checked" : ""}><span>Ich habe die abweichende Behandlung geprüft und bestätige die Zuordnung.</span></label>` : ""}
        ${state.checkoutPrescriptionError ? `<p class="checkout-prescription-error" role="alert">${escapeHtml(state.checkoutPrescriptionError)}</p>` : ""}
      </section>` : ""}
      ${treatmentCapabilityActive ? `<section class="checkout-section checkout-treatment-section" aria-labelledby="checkoutTreatmentTitle">
        <div class="section-title-row"><h2 id="checkoutTreatmentTitle">Behandlungsdokumentation</h2><span>optional</span></div>
        <div class="checkout-treatment-field"><span id="checkoutInternalDocumentationLabel"><strong>Dokumentation (intern)</strong><small>Nur intern – erscheint nicht auf Beleg, PDF, QR-Code oder Export.</small></span>
          ${checkoutTreatmentTemplateSelectMarkup(internalTemplates, "internal-documentation", state.checkoutInternalTemplateId)}
          <textarea id="checkoutInternalDocumentation" aria-labelledby="checkoutInternalDocumentationLabel" rows="4" maxlength="4000" ${state.treatmentRecordsReady ? "" : "disabled"}>${escapeHtml(state.checkoutInternalDocumentation)}</textarea>
          <small>${state.checkoutInternalDocumentation.length} / 4000 Zeichen</small>
        </div>
        <div class="checkout-treatment-field"><span id="checkoutCustomerCareAdviceLabel"><strong>Pflegehinweis für Kundin/Kunden</strong><small>Erscheint auf dem Kundenbeleg und PDF.</small></span>
          ${checkoutTreatmentTemplateSelectMarkup(careTemplates, "customer-care", state.checkoutCustomerCareTemplateId)}
          <textarea id="checkoutCustomerCareAdvice" aria-labelledby="checkoutCustomerCareAdviceLabel" rows="3" maxlength="300" ${state.treatmentRecordsReady ? "" : "disabled"}>${escapeHtml(state.checkoutCustomerCareAdvice)}</textarea>
          <small>${state.checkoutCustomerCareAdvice.length} / 300 Zeichen</small>
        </div>
        ${state.checkoutTreatmentError ? `<p class="checkout-prescription-error" role="alert">${escapeHtml(state.checkoutTreatmentError)}</p>` : ""}
      </section>` : ""}
      <section class="checkout-section"><h2>Zahlungsart</h2><div class="payment-grid">${paymentCards}</div></section>
      ${state.checkoutVoucherError && state.paymentChoice !== "voucher" ? `<p class="checkout-voucher-error" role="alert">${escapeHtml(state.checkoutVoucherError)}</p>` : ""}
      ${state.paymentChoice === "voucher" ? `<section class="checkout-section checkout-voucher-section" aria-labelledby="checkoutVoucherTitle">
        <div class="section-title-row"><h2 id="checkoutVoucherTitle">Gutschein einlösen</h2><span>1 Gutschein pro Beleg</span></div>
        <div class="checkout-voucher-code-row">
          <label><span>Gutscheincode</span><input id="checkoutVoucherCode" type="search" autocomplete="off" placeholder="FRKA-XXXX-XXXX" value="${escapeHtml(state.checkoutVoucherCode)}"></label>
          <button class="button button-secondary" type="button" data-action="checkout-voucher-code">Code anwenden</button>
        </div>
        <div class="checkout-voucher-entry-actions">
          <button class="button button-secondary" type="button" data-action="checkout-voucher-qr">QR-Code scannen <small>Simulation</small></button>
          <button class="button button-secondary" type="button" data-action="checkout-voucher-picker">Gutschein auswählen</button>
        </div>
        ${state.checkoutVoucherError ? `<p class="checkout-voucher-error" role="alert">${escapeHtml(state.checkoutVoucherError)}</p>` : ""}
        ${state.checkoutVoucherPickerOpen ? `<div class="checkout-voucher-picker" aria-label="Einlösbare Gutscheine">
          <p>Nur aktive Gutscheine mit Restwert.</p>
          ${selectableVouchers.length ? selectableVouchers.map(voucher => `<button type="button" data-select-checkout-voucher="${escapeHtml(voucher.reference)}"><span><strong>${escapeHtml(voucher.code)}</strong><small>${escapeHtml(voucherStatusLabel(voucher))}</small></span><span><small>Restwert</small><strong>${formatCurrency(voucher.currentValue)}</strong></span></button>`).join("") : `<div class="empty-state">Keine einlösbaren Gutscheine zu diesem Code.</div>`}
        </div>` : ""}
        ${checkoutVoucher ? `<div class="checkout-voucher-selected">
          <div class="checkout-voucher-selected-head"><span><small>Ausgewählter Gutschein</small><strong>${escapeHtml(checkoutVoucher.code)}</strong></span><button class="text-action" type="button" data-action="checkout-voucher-change">Ändern</button></div>
          <dl>
            <div><dt>Aktueller Restwert</dt><dd>${formatCurrency(checkoutVoucher.currentValue)}</dd></div>
            <div><dt>Verkauft am</dt><dd>${escapeHtml(formatGermanDateTime({ date: checkoutVoucher.soldAt, time: checkoutVoucher.soldTime, iso: checkoutVoucher.soldAtIso || checkoutVoucher.createdAt }))}</dd></div>
            ${checkoutVoucher.customer ? `<div><dt>Zugeordneter Kunde</dt><dd>${escapeHtml(checkoutVoucher.customer.name)}</dd></div>` : ""}
          </dl>
          <div class="checkout-voucher-calculation">
            <div><span>Mit Gutschein bezahlt</span><strong>${formatCurrency(voucherAmounts.voucherAmount)}</strong></div>
            <div><span>Restwert danach</span><strong>${formatCurrency(voucherAmounts.balanceAfter)}</strong></div>
            ${voucherAmounts.balanceAfter <= 0 ? `<div><span>Status danach</span><strong>Vollständig eingelöst</strong></div>` : ""}
            ${voucherAmounts.remainder > 0 ? `<div class="checkout-voucher-remainder"><span>Restzahlung</span><strong>${formatCurrency(voucherAmounts.remainder)}</strong></div>` : ""}
          </div>
          ${checkoutVoucherTaxNote(checkoutVoucher)}
          ${voucherAmounts.remainder > 0 ? `<div class="checkout-remainder-payment"><span>Restzahlung mit</span><div role="group" aria-label="Zahlungsart für Restzahlung">${activeNormalPaymentChoices().map(choice => `<button class="${state.checkoutVoucherRemainderPayment === choice.id ? "is-selected" : ""}" type="button" data-voucher-remainder-payment="${choice.id}" aria-pressed="${state.checkoutVoucherRemainderPayment === choice.id}"><span aria-hidden="true">${choice.icon}</span><strong>${choice.title}</strong></button>`).join("")}</div></div>` : ""}
        </div>` : ""}
      </section>` : ""}
      <section class="checkout-total"><span>Gesamt</span><strong>${formatCurrency(cartTotal())}</strong></section>
      <section class="checkout-open-payment ${state.checkoutOpenPaymentConfirm ? "is-confirming" : ""}">
        <div><strong>Zahlung offen lassen</strong><small>Nur verwenden, wenn der Kunde später bezahlt.</small></div>
        ${state.checkoutOpenPaymentConfirm ? `<div class="checkout-open-confirm"><p>Beleg abschließen und Zahlung als offen markieren?</p><button class="button button-secondary" type="button" data-action="open-payment-cancel">Zurück</button><button class="button button-primary" type="button" data-action="open-payment-confirm">Als offen abschließen</button></div>` : `<button class="button button-secondary" type="button" data-action="open-payment-request">Zahlung offen lassen</button>`}
      </section>
      <p class="prototype-note">Zahlungsanbieter, QR-Scan, Steuerautomatik und Fiskalisierung sind nicht verbunden. Der abgeschlossene Beleg wird lokal gespeichert.</p>
      <div class="checkout-action"><button class="button button-primary" type="button" data-action="finish-demo" ${state.checkoutSubmitting ? "disabled" : ""}>${state.checkoutSubmitting ? "Wird abgeschlossen …" : "Beleg abschließen"}</button></div>
    </section>`;

    for (const [id, key] of [["checkoutInvoiceMode", "checkoutInvoiceMode"], ["checkoutServiceMode", "checkoutServiceMode"]]) {
      document.getElementById(id)?.addEventListener("change", event => {
        state[key] = event.target.value;
        state.checkoutVoucherError = "";
        renderCheckout();
      });
    }
    for (const [id, key] of [["checkoutServiceFrom", "checkoutServiceFrom"], ["checkoutServiceTo", "checkoutServiceTo"]]) {
      document.getElementById(id)?.addEventListener("input", event => { state[key] = event.target.value; });
    }
    document.getElementById("checkoutVoucherCode")?.addEventListener("input", event => {
      state.checkoutVoucherCode = event.target.value;
      state.checkoutVoucherError = "";
      if (state.checkoutVoucherPickerOpen) {
        renderCheckout();
        const input = document.getElementById("checkoutVoucherCode");
        input?.focus();
        input?.setSelectionRange(state.checkoutVoucherCode.length, state.checkoutVoucherCode.length);
      }
    });
    if (data.businessAreas.find(area => area.id === state.activeBusinessArea)?.features?.prescriptionDocumentation !== true) {
      resetCheckoutPrescription();
      resetCheckoutTreatmentDocumentation();
    }
    document.getElementById("checkoutInternalDocumentation")?.addEventListener("input", event => {
      state.checkoutInternalDocumentation = event.target.value;
      if (!event.target.value) {
        state.checkoutInternalTemplateId = "";
        state.checkoutInternalTemplateText = "";
      }
      state.checkoutTreatmentError = "";
    });
    document.getElementById("checkoutCustomerCareAdvice")?.addEventListener("input", event => {
      state.checkoutCustomerCareAdvice = event.target.value;
      if (!event.target.value) {
        state.checkoutCustomerCareTemplateId = "";
        state.checkoutCustomerCareTemplateText = "";
      }
      state.checkoutTreatmentError = "";
    });
    document.querySelectorAll("[data-checkout-treatment-template]").forEach(select => select.addEventListener("change", event => {
      applyCheckoutTreatmentTemplate(event.target.dataset.checkoutTreatmentTemplate, event.target.value);
      renderCheckout();
    }));
  }


  const customerName = customer => `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || customer.companyName || "Unbekannter Kunde";
  const customerInitials = customer => `${customer.firstName?.[0] || ""}${customer.lastName?.[0] || ""}` || customer.companyName?.[0] || "?";
  const customerAddressLines = customer => [
    customer.street || "",
    [customer.zip || "", customer.city || ""].filter(Boolean).join(" ")
  ].filter(Boolean);
  const customerNoticeMarkup = () => state.customerNotice
    ? `<div class="settings-save-notice ${state.customerNoticeIsError ? "is-error" : ""}" role="${state.customerNoticeIsError ? "alert" : "status"}">${escapeHtml(state.customerNotice)}</div>`
    : "";
  const createCustomerId = () => globalThis.crypto?.randomUUID
    ? `c-${globalThis.crypto.randomUUID()}`
    : `c-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  function showCustomerFormPersistenceNotice(form) {
    const page = form.closest(".customer-form-page");
    page?.querySelectorAll(":scope > .settings-save-notice").forEach(notice => notice.remove());
    const notice = document.createElement("div");
    notice.className = `settings-save-notice ${state.customerNoticeIsError ? "is-error" : ""}`;
    notice.setAttribute("role", state.customerNoticeIsError ? "alert" : "status");
    notice.textContent = state.customerNotice;
    form.before(notice);
  }
  const normalizePhoneSearch = value => String(value || "").replace(/[^0-9+]/g, "").replace(/(?!^)\+/g, "");
  function filteredCustomers(selectable = false) {
    const q = state.customerSearch.trim().toLowerCase();
    const statusFiltered = data.customers.filter(customer => {
      if (selectable) return customer.active !== false;
      if (state.customerFilter === "disabled") return customer.active === false;
      if (state.customerFilter === "active") return customer.active !== false;
      return true;
    });
    if (!q) return statusFiltered;
    return statusFiltered.filter(c => {
      if (persistence?.customerMatchesSearch) return persistence.customerMatchesSearch(c, q);
      const phoneQuery = normalizePhoneSearch(q);
      const textMatch = [customerName(c), c.companyName, c.phone, c.mobile, c.email].join(" ").toLowerCase().includes(q);
      const phoneMatch = phoneQuery && [c.phone, c.mobile].some(value => normalizePhoneSearch(value).includes(phoneQuery));
      return textMatch || phoneMatch;
    });
  }
  function customerCard(c, selectable=false, selectedId=state.selectedCustomerId) {
    const receiptHistory = customerReceipts(c).filter(receipt => receipt.type === "receipt");
    const receiptCount = receiptHistory.length || Number(c.receiptCount || 0);
    const lastVisit = receiptHistory[0]?.date || c.lastVisit || "Noch kein Besuch";
    const isActive = c.active !== false;
    return `<article class="customer-card ${selectedId===c.id?"is-selected":""} ${isActive ? "" : "is-disabled"}">
      <button type="button" class="customer-card-main" ${selectable?`data-select-customer="${c.id}"`:`data-open-customer="${c.id}"`}>
        <span class="customer-avatar" aria-hidden="true">${escapeHtml(customerInitials(c))}</span>
        <span class="customer-card-text"><span class="customer-name-line"><strong>${escapeHtml(customerName(c))}</strong>${selectable ? "" : `<em class="customer-status ${isActive ? "is-active" : "is-disabled"}">${isActive ? "Aktiv" : "Deaktiviert"}</em>`}</span>${c.companyName ? `<small>${escapeHtml(c.companyName)}</small>` : ""}<small>${escapeHtml(c.phone || c.mobile || "Keine Telefonnummer")}</small><small>${escapeHtml(c.email || "Keine E-Mail")}</small></span>
        <span class="customer-card-meta">${receiptCount} Belege<br>${escapeHtml(lastVisit)}</span>
      </button>
      ${selectable ? "" : `<button class="customer-card-edit" type="button" data-edit-customer="${c.id}">Bearbeiten</button>`}
    </article>`;
  }
  function renderCustomers(selectable=false) {
    const list=filteredCustomers(selectable);
    const voucherSelection=selectable && state.customerPickerContext === "voucher";
    const selectedId=voucherSelection ? state.voucherSaleCustomerId : state.selectedCustomerId;
    const title=selectable?"Kunde auswählen":"Kunden";
    const back=selectable?(voucherSelection?'voucher-sale':'checkout'):'home';
    mainContent.innerHTML=`<section class="flow-page customer-page page-enter">
      ${customerNoticeMarkup()}
      <div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-route="${back}"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">${selectable?(voucherSelection?'Gutscheinverkauf':'Neuer Beleg'):'Verwaltung'}</p><h1 class="flow-title">${title}</h1><p class="page-copy">Nach Name, Firma, Telefon, E-Mail oder Adresse suchen.</p></div>
      <div class="customer-toolbar ${voucherSelection ? "is-picker-only" : ""}"><label class="search-field"><span aria-hidden="true">⌕</span><input id="customerSearch" type="search" placeholder="Kunde suchen" value="${escapeHtml(state.customerSearch)}"></label>${voucherSelection ? "" : `<button class="button button-primary customer-new-button" type="button" data-route="customer-new">＋ Neuer Kunde</button>`}</div>
      ${selectable ? "" : `<div class="customer-filter-tabs" role="tablist" aria-label="Kundenstatus">${[
        ["all", "Alle"], ["active", "Aktiv"], ["disabled", "Deaktiviert"]
      ].map(([id, label]) => `<button type="button" role="tab" aria-selected="${state.customerFilter === id}" class="${state.customerFilter === id ? "is-active" : ""}" data-customer-filter="${id}">${label}</button>`).join("")}</div>`}
      ${selectable?'<button class="customer-none" type="button" data-select-no-customer>Ohne Kunde fortfahren</button>':''}
      <div class="customer-list">${list.length?list.map(c=>customerCard(c,selectable,selectedId)).join(''):'<div class="empty-state">Keine passenden Kunden gefunden.</div>'}</div>
    </section>`;
    document.getElementById('customerSearch')?.addEventListener('input',e=>{state.customerSearch=e.target.value;renderCustomers(selectable);const i=document.getElementById('customerSearch');i?.focus();i?.setSelectionRange(state.customerSearch.length,state.customerSearch.length);});
  }
  function customerFormMarkup(customer=null) {
    const isEdit = Boolean(customer);
    return `<section class="flow-page customer-form-page page-enter">
      <div class="flow-head compact-work-head">
        <button class="button button-back" type="button" data-route="${isEdit ? "customer-detail" : (state.cart.length ? "customer-picker" : "customers")}"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Kunden</p>
        <h1 class="flow-title">${isEdit ? "Kunde bearbeiten" : "Neuer Kunde"}</h1>
        <p class="page-copy">${isEdit ? "Kontaktdaten aktualisieren." : "Nur Vor- und Nachname sind erforderlich."}</p>
      </div>
      ${customerNoticeMarkup()}
      <form class="customer-form" id="customerForm" data-mode="${isEdit ? "edit" : "new"}">
        <div class="form-grid">
          <label><span>Vorname *</span><input name="firstName" required autocomplete="given-name" value="${escapeHtml(customer?.firstName || "")}"></label>
          <label><span>Nachname *</span><input name="lastName" required autocomplete="family-name" value="${escapeHtml(customer?.lastName || "")}"></label>
          <label class="full"><span>Firma <small>optional</small></span><input name="companyName" autocomplete="organization" value="${escapeHtml(customer?.companyName || "")}"></label>
          <label><span>Telefon</span><input name="phone" type="tel" inputmode="tel" value="${escapeHtml(customer?.phone || "")}"></label>
          <label><span>Mobil</span><input name="mobile" type="tel" inputmode="tel" value="${escapeHtml(customer?.mobile || "")}"></label>
          <label><span>E-Mail</span><input name="email" type="email" inputmode="email" value="${escapeHtml(customer?.email || "")}"></label>
          <label class="full"><span>Straße</span><input name="street" value="${escapeHtml(customer?.street || "")}"></label>
          <label><span>PLZ</span><input name="zip" inputmode="numeric" value="${escapeHtml(customer?.zip || "")}"></label>
          <label><span>Ort</span><input name="city" value="${escapeHtml(customer?.city || "")}"></label>
          <label class="full"><span>Notiz</span><textarea name="note" rows="3">${escapeHtml(customer?.note || "")}</textarea></label>
        </div>
        <button class="button button-primary form-submit" type="submit">${isEdit ? "Änderungen speichern" : "Kunde übernehmen"}</button>
      </form>
    </section>`;
  }

  function renderCustomerNew() {
    mainContent.innerHTML = customerFormMarkup();
  }

  function renderCustomerEdit() {
    const customer = data.customers.find(c => c.id === state.editingCustomerId);
    if (!customer) { navigate("customers", false); return; }
    mainContent.innerHTML = customerFormMarkup(customer);
  }

  function customerReceipts(customer) {
    const customerId = customer?.id;
    if (!customerId) return [];

    return data.receipts
      .filter(receipt => receipt.companyId === activeCompanyId() && receipt.customer?.id === customerId)
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }

  function receiptEconomicAmount(receipt) {
    return Number(receipt.total || 0);
  }

  function customerEconomicTurnover(customer) {
    return customerReceipts(customer).reduce((sum, receipt) => sum + receiptEconomicAmount(receipt), 0);
  }

  function relatedCustomerCorrections(receipt) {
    return data.receipts
      .filter(item => item.companyId === receipt.companyId && item.reference === receipt.number)
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }

  function customerHistoryStatus(receipt) {
    if (receipt.correctionSnapshot) return { label: receiptKindLabel(receipt), className: receipt.type === "cancellation" ? "is-cancelled" : "is-credit" };
    if (receipt.type === "credit") return { label: "Gutschrift", className: "is-credit" };
    if (receipt.type === "cancellation") return { label: "Stornobeleg", className: "is-cancelled" };
    if (receipt.status === "cancelled") return { label: "Storniert", className: "is-cancelled" };
    if (receipt.status === "credited") return { label: "Vollständig gutgeschrieben", className: "is-credit" };
    if (receipt.status === "partially-credited") return { label: "Teilgutschrift", className: "is-partial" };
    if (receipt.paymentStatus === "open") return { label: "Offen", className: "is-open" };
    return { label: "Bezahlt", className: "is-paid" };
  }

  function prescriptionAreas() {
    return data.businessAreas.filter(area => area.active !== false && area.features?.prescriptionDocumentation === true);
  }

  function prescriptionCanEdit(entry, customer) {
    return activeCompanyIsProductive() && state.prescriptionsReady && customer.active !== false
      && entry.companyId === activeCompanyId()
      && prescriptionAreas().some(area => area.id === entry.businessAreaId);
  }

  function prescriptionNoticeMarkup() {
    return state.prescriptionNotice ? `<p class="settings-save-notice ${state.prescriptionNoticeIsError ? "is-error" : ""}" role="${state.prescriptionNoticeIsError ? "alert" : "status"}">${escapeHtml(state.prescriptionNotice)}</p>` : "";
  }

  function customerPrescriptionsMarkup(customer) {
    const entries = data.prescriptions.filter(entry => entry.companyId === activeCompanyId() && entry.customerId === customer.id)
      .sort((a, b) => b.prescribedOn.localeCompare(a.prescribedOn) || b.createdAt.localeCompare(a.createdAt));
    if (!prescriptionAreas().length && !entries.length && !state.prescriptionNotice) return "";
    return `<section class="customer-prescriptions" aria-labelledby="customerPrescriptionsTitle">
      <div class="section-title-row"><h2 id="customerPrescriptionsTitle">Rezepte</h2></div>
      ${prescriptionNoticeMarkup()}
      <div class="prescription-list">${entries.map(entry => {
        const usage = prescriptionUsageFor(entry);
        return `<button type="button" class="prescription-list-item" data-open-prescription="${escapeHtml(entry.id)}">
          <span><strong>${escapeHtml(entry.treatmentText)}</strong><small>${escapeHtml(formatGermanDate(entry.prescribedOn))} · ${usage ? `${usage.usedUnits} von ${usage.prescribedUnits} genutzt · ${usage.availableUnits} verfügbar` : "Verbrauch nicht verfügbar"}</small><small>${escapeHtml(data.businessAreas.find(area => area.id === entry.businessAreaId)?.label || "Geschäftsbereich nicht verfügbar")}</small></span><em>${escapeHtml(prescriptionUsageStatusLabel(usage?.status))}</em>
        </button>`;
      }).join("") || '<p class="page-copy">Noch keine Rezepte hinterlegt.</p>'}</div>
      ${activeCompanyIsProductive() && customer.active !== false && prescriptionAreas().length && state.prescriptionsReady ? '<button class="button button-secondary" type="button" data-prescription-new>Rezept anlegen</button>' : `<p class="page-copy">${activeCompanyIsProductive() ? "Vorhandene Rezepte bleiben hier lesbar. Neue Eingaben benötigen einen aktiven Kunden und einen aktivierten Geschäftsbereich." : "Vorhandene Rezepte bleiben hier lesbar. Für neue Einträge ist eine eigene Aktivierung dieses Unternehmens erforderlich."}</p>`}
    </section>`;
  }

  function customerTreatmentHistoryMarkup(customer) {
    const records = data.treatmentRecords.filter(entry => entry.companyId === activeCompanyId() && entry.customerId === customer.id)
      .sort((a, b) => b.performedAt.localeCompare(a.performedAt));
    if (!records.length && !prescriptionAreas().length) return "";
    return `<section class="customer-treatment-history" aria-labelledby="customerTreatmentHistoryTitle">
      <div class="section-title-row"><h2 id="customerTreatmentHistoryTitle">Behandlungsverlauf (intern)</h2></div>
      <p class="page-copy">Nur intern – erscheint nicht auf Beleg, PDF, QR-Code oder Export.</p>
      <div class="treatment-history-list">${records.map((entry, index) => {
        const areaLabel = entry.businessAreaSnapshot?.label
          || data.businessAreas.find(area => area.id === entry.businessAreaId)?.label
          || "Geschäftsbereich nicht verfügbar";
        const toggleId = `customer-treatment-toggle-${index}`;
        const panelId = `customer-treatment-panel-${index}`;
        return `<article class="treatment-history-item">
          <h3 class="treatment-history-heading"><button class="treatment-history-toggle" type="button" id="${toggleId}" data-toggle-treatment-history aria-expanded="false" aria-controls="${panelId}">
            <span class="treatment-history-summary">
              <span class="treatment-history-head"><strong>${escapeHtml(formatGermanDateTime({ iso: entry.performedAt }))}</strong><span class="receipt-status is-paid">Abgeschlossen</span></span>
              <span class="treatment-history-context">${escapeHtml(areaLabel)} · Beleg ${escapeHtml(entry.receiptNumber)}</span>
              <span class="treatment-history-meta">${entry.prescriptionId ? "Mit Rezeptzuordnung" : "Ohne Rezeptzuordnung"}</span>
            </span>
            <span class="customer-history-chevron" aria-hidden="true">⌄</span>
          </button></h3>
          <div class="treatment-history-detail" id="${panelId}" aria-labelledby="${toggleId}" hidden>
            ${entry.internalDocumentation?.trim() ? `<div><strong>Dokumentation (intern)</strong><p>${escapeHtml(entry.internalDocumentation)}</p></div>` : ""}
            ${entry.customerCareAdvice?.trim() ? `<div><strong>Pflegehinweis</strong><p>${escapeHtml(entry.customerCareAdvice)}</p></div>` : ""}
            <p class="treatment-history-meta">${entry.prescriptionId ? "Mit Rezeptzuordnung" : "Ohne Rezeptzuordnung"}${entry.userSnapshot?.displayName ? ` · ${escapeHtml(entry.userSnapshot.displayName)}` : ""}</p>
            <button class="button button-secondary" type="button" data-open-receipt="${escapeHtml(entry.receiptId)}">Beleg öffnen</button>
          </div>
        </article>`;
      }).join("") || '<p class="page-copy">Noch keine abgeschlossene Behandlungsdokumentation vorhanden.</p>'}</div>
    </section>`;
  }

  function prescriptionPageHead(customer, title) {
    return `<div class="flow-head compact-work-head"><button class="button button-back" type="button" data-prescription-back>← Zurück</button><p class="eyebrow">${escapeHtml(customerName(customer))}</p><h1 class="flow-title">${title}</h1></div>${prescriptionNoticeMarkup()}`;
  }

  function renderPrescriptionDetail(customer) {
    const entry = data.prescriptions.find(entry => entry.id === state.prescriptionDetailId
      && entry.companyId === activeCompanyId() && entry.customerId === customer.id);
    if (!entry) { state.prescriptionDetailId = null; renderCustomerDetail(); return; }
    const usage = prescriptionUsageFor(entry);
    const canManage = prescriptionCanEdit(entry, customer);
    mainContent.innerHTML = `<section class="flow-page prescription-page page-enter">${prescriptionPageHead(customer, "Rezept")}
      <dl class="prescription-details">
        <div><dt>Geschäftsbereich</dt><dd>${escapeHtml(data.businessAreas.find(area => area.id === entry.businessAreaId)?.label || "Nicht verfügbar")}</dd></div>
        <div><dt>Rezept vom</dt><dd>${escapeHtml(formatGermanDate(entry.prescribedOn))}</dd></div>
        <div><dt>Behandlung</dt><dd>${escapeHtml(entry.treatmentText)}</dd></div>
        <div><dt>Verordnet</dt><dd>${entry.prescribedUnits} ${entry.prescribedUnits === 1 ? "Behandlung" : "Behandlungen"}</dd></div>
        <div><dt>Genutzt</dt><dd>${usage ? `${usage.usedUnits} von ${usage.prescribedUnits}` : "Nicht verfügbar"}</dd></div>
        <div><dt>Verfügbar</dt><dd>${usage ? usage.availableUnits : "–"}</dd></div>
        <div><dt>Status</dt><dd>${escapeHtml(prescriptionUsageStatusLabel(usage?.status))}</dd></div>
        ${entry.internalNote ? `<div><dt>Interne Rezeptnotiz</dt><dd class="prescription-note">${escapeHtml(entry.internalNote)}</dd></div>` : ""}
      </dl>
      <p class="page-copy">Nur lokal gespeichert und in der verschlüsselten Sicherung enthalten. Keine Ausgabe auf Belegen oder in regulären Exporten.</p>
      ${usage?.historicallyUsed ? '<p class="page-copy">Dieses Rezept wurde bereits einem Beleg zugeordnet. Stammdaten und interne Notiz sind deshalb unveränderlich; Archivieren bleibt möglich.</p>' : ""}
      ${canManage ? `<div class="prescription-actions">${usage?.historicallyUsed ? "" : '<button class="button button-primary" type="button" data-prescription-edit>Rezept bearbeiten</button>'}<button class="button button-secondary" type="button" data-prescription-archive>${entry.active ? "Archivieren" : "Aktivieren"}</button></div>` : '<p class="page-copy">Dieses Rezept ist derzeit nur lesbar. Der Kunde oder die Funktion im Geschäftsbereich ist deaktiviert.</p>'}
    </section>`;
  }

  function renderPrescriptionEditor(customer) {
    const draft = state.prescriptionDraft;
    if (!draft || draft.customerId !== customer.id) { state.prescriptionDraft = null; renderCustomerDetail(); return; }
    const existing = data.prescriptions.find(entry => entry.id === draft.id && entry.companyId === activeCompanyId());
    if (!prescriptionCanEdit(existing || draft, customer)) {
      state.prescriptionDraft = null;
      state.prescriptionNotice = "Die Rezeptverwaltung ist für diesen Kunden oder Geschäftsbereich nicht verfügbar.";
      state.prescriptionNoticeIsError = true;
      renderCustomerDetail(); return;
    }
    const items = (data.catalog[draft.businessAreaId] || []).filter(item => item.type === "service" && item.active !== false);
    mainContent.innerHTML = `<section class="flow-page prescription-page page-enter">${prescriptionPageHead(customer, existing ? "Rezept bearbeiten" : "Rezept anlegen")}
      <form id="prescriptionForm" class="customer-form">
        <div class="form-grid">
          <label class="full"><span>Geschäftsbereich</span><select name="businessAreaId" required>${prescriptionAreas().map(area => `<option value="${escapeHtml(area.id)}" ${area.id === draft.businessAreaId ? "selected" : ""}>${escapeHtml(area.label)}</option>`).join("")}</select></label>
          <label><span>Rezeptdatum *</span><input type="date" name="prescribedOn" required value="${escapeHtml(draft.prescribedOn)}"></label>
          <label><span>Anzahl Behandlungen *</span><input type="number" name="prescribedUnits" min="1" step="1" inputmode="numeric" required value="${escapeHtml(draft.prescribedUnits)}"></label>
          <label class="full"><span>Aus Katalog übernehmen <small>optional</small></span><select name="catalogItemId"><option value="">Freitext verwenden</option>${draft.catalogItemId && !items.some(item => item.id === draft.catalogItemId) ? `<option value="${escapeHtml(draft.catalogItemId)}" selected>Gespeicherte Leistungsreferenz (nicht mehr verfügbar)</option>` : ""}${items.map(item => `<option value="${escapeHtml(item.id)}" ${item.id === draft.catalogItemId ? "selected" : ""}>${escapeHtml(item.title || item.name)}</option>`).join("")}</select></label>
          <label class="full"><span>Behandlung *</span><textarea name="treatmentText" rows="2" maxlength="200" required>${escapeHtml(draft.treatmentText)}</textarea></label>
          <label class="full"><span>Interne Rezeptnotiz <small>optional · nicht auf dem Beleg</small></span><textarea name="internalNote" rows="3" maxlength="2000">${escapeHtml(draft.internalNote || "")}</textarea></label>
        </div>
        <p class="page-copy">Behandlungstext bleibt auch bei späteren Katalogänderungen erhalten. Eingaben werden erst mit „Rezept speichern“ gesichert.</p>
        <button class="button button-primary form-submit" type="submit">Rezept speichern</button>
      </form>
    </section>`;
    const form = document.getElementById("prescriptionForm");
    form.addEventListener("input", () => {
      const fields = new FormData(form);
      Object.assign(draft, { prescribedOn: String(fields.get("prescribedOn")), prescribedUnits: String(fields.get("prescribedUnits")), treatmentText: String(fields.get("treatmentText")), internalNote: String(fields.get("internalNote")) });
    });
    form.addEventListener("change", event => {
      if (event.target.name === "businessAreaId") { draft.businessAreaId = event.target.value; draft.catalogItemId = null; renderPrescriptionEditor(customer); }
      if (event.target.name === "catalogItemId") {
        draft.catalogItemId = event.target.value || null;
        const item = items.find(item => item.id === draft.catalogItemId);
        if (item) draft.treatmentText = item.title || item.name;
        renderPrescriptionEditor(customer);
      }
    });
  }

  async function persistPrescriptionDraft(draft, expectedUpdatedAt) {
    pendingSettingsWrites += 1;
    setSettingsWritePending(true);
    try {
      const result = await persistence.savePrescription(draft, expectedUpdatedAt);
      applyPrescriptionsRecord(result.record);
      state.prescriptionDetailId = result.prescription.id;
      state.prescriptionDraft = null;
      state.prescriptionNotice = "Rezept gespeichert.";
      state.prescriptionNoticeIsError = false;
    } catch (error) {
      logPersistenceError("Rezept speichern fehlgeschlagen", error);
      state.prescriptionNotice = persistenceErrorMessage(error, "Das Rezept konnte nicht gespeichert werden. Deine Eingaben bleiben erhalten.");
      state.prescriptionNoticeIsError = true;
    } finally {
      pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
      if (!pendingSettingsWrites) setSettingsWritePending(false);
    }
    renderCustomerDetail();
  }

  function renderCustomerDetail() {
    const c = data.customers.find(x => x.id === state.customerDetailId);
    if (!c) { navigate("customers", false); return; }
    if (state.prescriptionDraft) { renderPrescriptionEditor(c); return; }
    if (state.prescriptionDetailId) { renderPrescriptionDetail(c); return; }

    const address = customerAddressLines(c);
    const allHistory = customerReceipts(c);
    const visibleHistory = allHistory.slice(0, 8);
    const turnover = customerEconomicTurnover(c);
    const latestOriginal = allHistory.find(receipt => receipt.type === "receipt");
    const lastVisit = latestOriginal?.date || c.lastVisit
      ? formatGermanDate(latestOriginal?.date || c.lastVisit)
      : "Noch kein Besuch";
    const originalReceiptCount = allHistory.filter(receipt => receipt.type === "receipt").length || Number(c.receiptCount || 0);
    const isActive = c.active !== false;

    const historyMarkup = allHistory.length
      ? `<section class="customer-history customer-history-accordion ${state.customerHistoryExpanded ? "is-expanded" : ""}">
          <button class="customer-history-toggle" type="button" data-toggle-customer-history-section aria-expanded="${state.customerHistoryExpanded ? "true" : "false"}">
            <span>
              <strong>Belegverlauf</strong>
              <small>${allHistory.length} Vorgänge inklusive Korrekturen</small>
            </span>
            <span class="customer-history-chevron" aria-hidden="true">${state.customerHistoryExpanded ? "⌃" : "⌄"}</span>
          </button>

          ${state.customerHistoryExpanded ? `<div class="customer-history-panel">
            <div class="customer-history-list">
              ${visibleHistory.map(receipt => {
                const isOpen = state.customerHistoryOpenNumber === receipt.number;
                const status = customerHistoryStatus(receipt);
                const related = receipt.type === "receipt" ? relatedCustomerCorrections(receipt) : [];
                return `<article class="customer-history-item ${isOpen ? "is-open" : ""}">
                  <button type="button" data-toggle-customer-history="${escapeHtml(receipt.number)}" aria-expanded="${isOpen ? "true" : "false"}">
                    <span>
                      <strong>${escapeHtml(formatGermanDate(receipt.date || receipt.completedAt || receipt.createdAt))}</strong>
                      <small>${escapeHtml(receipt.number)}</small>
                    </span>
                    <span class="customer-history-right">
                      <strong>${formatCurrency(receipt.total)}</strong>
                      <small class="receipt-status ${status.className}">${escapeHtml(status.label)}</small>
                    </span>
                  </button>
                  ${isOpen ? `<div class="customer-history-detail">
                    ${receipt.items.map(item => `<span>${escapeHtml(item.title || item)}</span>`).join("")}
                    ${related.length ? `<div class="customer-history-related">
                      <strong>Verknüpfte Korrekturen</strong>
                      ${related.map(item => {
                        const relatedStatus = customerHistoryStatus(item);
                        return `<button type="button" data-open-receipt="${escapeHtml(item.id)}">
                          <span>${escapeHtml(item.number)}</span>
                          <span class="receipt-status ${relatedStatus.className}">${escapeHtml(relatedStatus.label)}</span>
                          <strong>${formatCurrency(item.total)}</strong>
                        </button>`;
                      }).join("")}
                    </div>` : ""}
                    <button class="customer-history-open-receipt" type="button" data-open-receipt="${escapeHtml(receipt.id)}">Vorgang öffnen</button>
                  </div>` : ""}
                </article>`;
              }).join("")}
            </div>
            ${allHistory.length > visibleHistory.length ? `<p class="customer-history-more">${allHistory.length - visibleHistory.length} ältere Vorgänge werden später über „Alle anzeigen“ erreichbar.</p>` : ""}
          </div>` : ""}
        </section>`
      : "";

    mainContent.innerHTML = `<section class="flow-page customer-detail-page page-enter">
      ${customerNoticeMarkup()}
      <div class="flow-head compact-work-head">
        <button class="button button-back" type="button" data-route="customers"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Kunde</p>
        <h1 class="flow-title">${escapeHtml(customerName(c))}</h1>
        <span class="customer-status ${isActive ? "is-active" : "is-disabled"}">${isActive ? "Aktiv" : "Deaktiviert"}</span>
      </div>

      <section class="customer-detail-card">
        <div class="customer-avatar large">${escapeHtml(customerInitials(c))}</div>
        <div>
          <strong>${escapeHtml(customerName(c))}</strong>
          ${c.companyName ? `<p>${escapeHtml(c.companyName)}</p>` : ""}
          ${address.map(line => `<p>${escapeHtml(line)}</p>`).join("")}
          <p>${escapeHtml(c.phone || "Keine Telefonnummer")}</p>
          <p>${escapeHtml(c.email || "Keine E-Mail")}</p>
        </div>
      </section>

      <section class="customer-facts">
        <div><span>Letzter Besuch</span><strong>${escapeHtml(lastVisit)}</strong></div>
        <div><span>Belege</span><strong>${originalReceiptCount}</strong></div>
        <div class="customer-turnover"><span>Gültiger Umsatz</span><strong>${formatCurrency(turnover)}</strong></div>
      </section>

      ${historyMarkup}
      ${customerPrescriptionsMarkup(c)}
      ${customerTreatmentHistoryMarkup(c)}

      ${c.note ? `<section class="customer-note"><h2>Notiz</h2><p>${escapeHtml(c.note)}</p></section>` : ""}

      <div class="customer-detail-actions">
        <button class="button button-secondary" type="button" data-edit-customer="${c.id}">Kunde bearbeiten</button>
        <button class="button ${isActive ? "button-ghost" : "button-primary"}" type="button" data-toggle-customer-active="${c.id}">${isActive ? "Deaktivieren" : "Aktivieren"}</button>
        ${isActive ? `<button class="button button-primary" type="button" data-start-customer-receipt="${c.id}">Neuen Beleg erstellen</button>` : ""}
      </div>
    </section>`;
  }

  function receiptStatusLabel(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return "Rückzahlung bestätigt";
    if (receipt.correctionSnapshot) return receipt.correctionSnapshot.refundStatus === "not-recorded" ? "Rückzahlung nicht erfasst" : "Forderung gemindert";
    if (receipt.status === "cancelled") return "Storniert";
    if (receipt.status === "credited") return "Gutgeschrieben";
    if (receipt.status === "partially-credited") return "Teilgutschrift";
    if (receipt.type === "credit") return "Gutschrift";
    return receipt.paymentStatus === "open" ? "Offen" : "Bezahlt";
  }

  function receiptStatusClass(receipt) {
    if (receipt.status === "cancelled") return "is-cancelled";
    if (receipt.status === "credited" || receipt.type === "credit") return "is-credit";
    if (receipt.status === "partially-credited") return "is-partial";
    if (receipt.paymentStatus === "open") return "is-open";
    return "is-paid";
  }

  function receiptPaymentMethodLabel(receipt) {
    return receipt.paymentMethod || receipt.payment || "Noch nicht erfasst";
  }

  function receiptCustomerLabel(receipt) {
    return receipt.customer?.name || "Ohne Kundenzuordnung";
  }

  function receiptByNumber(number) {
    const matches = data.receipts.filter(receipt => receipt.companyId === activeCompanyId() && receipt.number === number);
    return matches.length === 1 ? matches[0] : null;
  }

  function receiptById(id) {
    return data.receipts.find(receipt => receipt.id === id) || null;
  }

  function receiptCorrections(receipt) {
    const uniqueLegacyOrigin = data.receipts.filter(origin =>
      origin.companyId === receipt.companyId && origin.number === receipt.number).length === 1;
    return data.receipts.filter(item => {
      if (item.companyId !== receipt.companyId) return false;
      const originalId = item.references?.originalReceiptId || item.referenceId;
      if (originalId) return originalId === receipt.id;
      // Legacy reference: never infer an origin across companies or ambiguity.
      const number = item.references?.originalReceiptNumber || item.reference;
      return number === receipt.number && uniqueLegacyOrigin;
    });
  }

  function receiptKindLabel(receipt) {
    if (receipt.voucherSaleCancellationSnapshot) return "Gutschein-Verkaufsstorno";
    if (receipt.correctionSnapshot && receipt.type === "credit") return receipt.correctionSnapshot.kind === "partial" ? "Teilkorrektur" : "Rechnungskorrektur";
    if (receipt.receiptKind === "voucher-sale") return "Gutscheinverkauf";
    if (receipt.type === "credit") return "Gutschrift";
    if (receipt.type === "cancellation") return "Stornobeleg";
    return "Beleg";
  }

  function visibleReceipts() {
    const search = state.receiptSearch.trim().toLowerCase();
    const companyFilter = state.receiptCompanyFilter ?? activeCompanyId();
    return data.receipts
      .filter(receipt => companyFilter === "all" || receipt.companyId === companyFilter)
      .filter(receipt => {
        if (state.receiptFilter === "completed") return receipt.type !== "credit" && receipt.status !== "cancelled" && receipt.paymentStatus !== "open";
        if (state.receiptFilter === "cancelled") return receipt.status === "cancelled";
        if (state.receiptFilter === "credits") return receipt.type === "credit";
        if (state.receiptFilter === "open") return persistence.receiptOutstandingCents(receipt, data.receipts) > 0;
        return true;
      })
      .filter(receipt => {
        if (!search) return true;
        return [
          receipt.number,
          receiptKindLabel(receipt),
          receiptCustomerLabel(receipt),
          receipt.date,
          String(receipt.total).replace(".", ",")
        ].some(value => String(value).toLowerCase().includes(search));
      })
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }

  function renderReceipts() {
    const profiles = companyProfiles();
    if (state.receiptCompanyFilter === null || (state.receiptCompanyFilter !== "all"
      && !profiles.some(profile => profile.id === state.receiptCompanyFilter))) {
      state.receiptCompanyFilter = activeCompanyId();
    }
    const companyMarker = receipt => state.receiptCompanyFilter === "all"
      ? `<span class="receipt-company-marker">${escapeHtml(
        profiles.find(profile => profile.id === receipt.companyId)?.receiptSettings?.numbering?.profileCode
        || companyDisplayName(receipt.companySnapshot || receipt.contextSnapshot?.company)
      )}</span>` : "";
    const receipts = visibleReceipts();
    const total = receipts.reduce((sum, receipt) => sum + (state.receiptFilter === "open"
      ? persistence.receiptOutstandingCents(receipt, data.receipts) / 100 : Number(receipt.total || 0)), 0);
    mainContent.innerHTML = `<section class="receipts-page page-enter">
      <header class="receipt-list-head">
        <p class="eyebrow">Belegverwaltung</p>
        <h1>Belege</h1>
        <p>Alle Belege, Stornos und Gutschriften.</p>
        ${profiles.length > 1 ? `<div class="receipt-company-filter">
          <label for="receiptCompanyFilter">Belege filtern · Unternehmen</label>
          <select id="receiptCompanyFilter" aria-describedby="receiptCompanyFilterHelp">
            <option value="all" ${state.receiptCompanyFilter === "all" ? "selected" : ""}>Alle Unternehmen</option>
            ${profiles.map(profile => `<option value="${escapeHtml(profile.id)}" ${state.receiptCompanyFilter === profile.id ? "selected" : ""}>${escapeHtml(contextCompanyShortLabel(profile))}${profile.id === activeCompanyId() ? " · aktives Unternehmen" : ""}</option>`).join("")}
          </select>
          <small id="receiptCompanyFilterHelp">Ändert nur die Liste, nicht dein aktives Unternehmen.</small>
        </div>` : ""}
        <label class="search-field receipt-search">
          <span aria-hidden="true">⌕</span>
          <input id="receiptSearch" type="search" placeholder="Beleg, Kunde, Betrag oder Datum" value="${escapeHtml(state.receiptSearch)}">
        </label>
        <div class="receipt-filter-tabs" role="tablist" aria-label="Belegstatus">
          ${[
            ["all", "Alle"],
            ["completed", "Abgeschlossen"],
            ["open", "Offene Zahlungen"],
            ["cancelled", "Storniert"],
            ["credits", "Gutschriften"]
          ].map(([key, label]) => `<button type="button" data-receipt-filter="${key}" class="${state.receiptFilter === key ? "is-active" : ""}">${label}</button>`).join("")}
        </div>
      </header>

      ${state.receiptFilter === "open" ? `<section class="open-payments-help"><div><strong>Offene Zahlungen</strong><p>Nur für Ausnahmefälle, wenn ein Kunde später bezahlt.</p></div>${helpButton("openPayments", "Offene Zahlungen")}</section>` : ""}

      <div class="receipt-list-summary">
        <span>${receipts.length} ${receipts.length === 1 ? "Eintrag" : "Einträge"}</span>
        <strong>${formatCurrency(total)}</strong>
      </div>

      <div class="receipt-admin-list">
        ${receipts.length ? receipts.map(receipt => state.receiptFilter === "open" ? `<article class="open-payment-card">
          <button class="open-payment-card-main" type="button" data-open-receipt="${escapeHtml(receipt.id)}">
            <span>${companyMarker(receipt)}<small>${escapeHtml(receipt.number)} · ${escapeHtml(formatGermanDate(receipt.date || receipt.completedAt || receipt.createdAt))}</small><strong>${escapeHtml(receiptCustomerLabel(receipt))}</strong><em>${escapeHtml(receipt.contextSnapshot?.businessArea?.label || "Geschäftsbereich")}</em>${persistence.receiptNoteEntries(receipt).length ? `<span>${escapeHtml(persistence.receiptNoteEntries(receipt).at(-1).note)}</span>` : ""}</span>
            <strong>${formatCurrency(persistence.receiptOutstandingCents(receipt, data.receipts) / 100)}</strong>
          </button>
          <button class="button button-primary" type="button" data-record-payment="${escapeHtml(receipt.id)}">Zahlung erfassen</button>
        </article>` : `<button class="receipt-admin-card" type="button" data-open-receipt="${escapeHtml(receipt.id)}">
          <span class="receipt-card-main">
            ${companyMarker(receipt)}
            <span class="receipt-card-number">${escapeHtml(receipt.number)}</span>
            ${receipt.receiptKind === "voucher-sale" ? `<span class="receipt-card-kind">Gutscheinverkauf</span>` : ""}
            <strong>${escapeHtml(receiptCustomerLabel(receipt))}</strong>
            <small>${escapeHtml(formatGermanDateTime({ date: receipt.date, time: receipt.time, iso: receipt.completedAt || receipt.createdAt || receipt.sortKey }))} · ${escapeHtml(receiptPaymentMethodLabel(receipt))}</small>
          </span>
          <span class="receipt-card-side">
            <strong>${formatCurrency(receipt.total)}</strong>
            <span class="receipt-status ${receiptStatusClass(receipt)}">${escapeHtml(receiptStatusLabel(receipt))}</span>
          </span>
        </button>`).join("") : `<div class="empty-state receipt-empty">${state.receiptFilter === "open" ? "Keine offenen Zahlungen vorhanden." : "Keine Belege gefunden."}</div>`}
      </div>
    </section>`;

    document.getElementById("receiptCompanyFilter")?.addEventListener("change", event => {
      const value = event.target.value;
      if (value !== "all" && !companyProfiles().some(profile => profile.id === value)) return;
      state.receiptCompanyFilter = value;
      renderReceipts();
      document.getElementById("receiptCompanyFilter")?.focus();
    });
    const input = document.getElementById("receiptSearch");
    input?.addEventListener("input", event => {
      state.receiptSearch = event.target.value;
      renderReceipts();
      const current = document.getElementById("receiptSearch");
      current?.focus();
      current?.setSelectionRange(state.receiptSearch.length, state.receiptSearch.length);
    });
  }

  function renderReceiptDetail() {
    const receipt = receiptById(state.receiptDetailId);
    if (!receipt) { navigate("receipts", false); return; }
    const noteEntries = persistence.receiptNoteEntries(receipt);
    const paidVoucher = receipt.voucherPayment ? voucherByReference(receipt.voucherPayment.reference) : null;
    const originalId = receipt.references?.originalReceiptId || receipt.referenceId;
    const originalMatches = data.receipts.filter(item => item.companyId === receipt.companyId
      && (originalId ? item.id === originalId : item.number === receipt.reference));
    const original = originalMatches.length === 1 ? originalMatches[0] : null;
    const related = [...receiptCorrections(receipt), ...(original ? [original] : [])];
    const relatedCreditsTotal = receiptCorrections(receipt)
      .filter(item => item.type === "credit")
      .reduce((sum, item) => sum + Math.abs(Number(item.total || 0)), 0);
    const remainingCredit = Math.max(0, Number(receipt.total || 0) - relatedCreditsTotal);
    const hasCancellation = receiptCorrections(receipt).some(item => item.type === "cancellation");
    const outstandingCents = persistence.receiptOutstandingCents(receipt, data.receipts);
    const canRecordPayment = outstandingCents > 0;
    const canCorrect = receipt.type === "receipt"
      && receipt.receiptKind !== "voucher-sale"
      && !receipt.voucherPayment
      && !hasCancellation
      && receipt.status !== "cancelled"
      && receipt.status !== "credited"
      && remainingCredit > 0.009;
    mainContent.innerHTML = `<section class="flow-page receipt-detail-page page-enter">
      <div class="flow-head compact-work-head">
        <button class="button button-back" type="button" data-route="receipts"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">${escapeHtml(receiptKindLabel(receipt))}</p>
        <h1 class="flow-title">${escapeHtml(receipt.number)}</h1>
        <p class="page-copy">${escapeHtml(formatGermanDateTime({ date: receipt.date, time: receipt.time, iso: receipt.completedAt || receipt.createdAt || receipt.sortKey }))}</p>
      </div>

      <section class="receipt-detail-status">
        <span class="receipt-status ${receiptStatusClass(receipt)}">${escapeHtml(receiptStatusLabel(receipt))}</span>
        <strong>${formatCurrency(receipt.total)}</strong>
      </section>

      <section class="receipt-detail-card">
        <div class="receipt-detail-row"><span>Belegart</span><strong>${escapeHtml(receiptKindLabel(receipt))}</strong></div>
        ${receipt.contextSnapshot?.businessArea ? `<div class="receipt-detail-row"><span>Geschäftsbereich</span><strong>${escapeHtml(receipt.contextSnapshot.businessArea.label)}</strong></div>` : ""}
        <div class="receipt-detail-row"><span>Kunde</span><strong>${escapeHtml(receiptCustomerLabel(receipt))}</strong></div>
        <div class="receipt-detail-row"><span>Zahlungsstatus</span><strong>${receipt.correctionSnapshot || receipt.voucherSaleCancellationSnapshot ? escapeHtml(receiptStatusLabel(receipt)) : receipt.paymentStatus === "open" ? "Offen" : "Bezahlt"}</strong></div>
        ${receipt.voucherSaleCancellationSnapshot ? `<div class="receipt-detail-row"><span>Rückzahlungsweg</span><strong>${escapeHtml(receipt.voucherSaleCancellationSnapshot.refund.method)}</strong></div><div class="receipt-detail-row"><span>Rückzahlungsdatum</span><strong>${escapeHtml(formatGermanDate(receipt.voucherSaleCancellationSnapshot.refund.date))}</strong></div>` : receipt.paymentStatus === "open" ? "" : `<div class="receipt-detail-row"><span>Zahlungsart</span><strong>${escapeHtml(receiptPaymentMethodLabel(receipt))}</strong></div>`}
        ${receipt.voucherPayment ? `<div class="receipt-detail-row"><span>Bezahlt mit Gutschein</span><strong>${formatCurrency(receipt.voucherPayment.amount)}</strong></div><div class="receipt-detail-row"><span>Gutscheincode</span><strong>${escapeHtml(receipt.voucherPayment.code)}</strong></div>` : ""}
        ${receipt.remainderPayment ? `<div class="receipt-detail-row"><span>Restzahlung · ${escapeHtml(receipt.remainderPayment.method)}</span><strong>${formatCurrency(receipt.remainderPayment.amount)}</strong></div>` : ""}
        ${receipt.reference ? `<div class="receipt-detail-row"><span>Bezug</span>${original ? `<button type="button" data-open-receipt="${escapeHtml(original.id)}">${escapeHtml(receipt.reference)}</button>` : `<strong>${escapeHtml(receipt.reference)}</strong>`}</div>` : ""}
      </section>

      ${paidVoucher ? `<section class="receipt-detail-card voucher-receipt-link"><div class="receipt-section-title"><h2>Verwendeter Gutschein</h2></div><p>Dieser Gutschein wurde für die Bezahlung des Belegs verwendet.</p><button class="button button-primary" type="button" data-open-linked-voucher="${escapeHtml(paidVoucher.reference)}">Gutschein öffnen</button></section>` : ""}

      ${receipt.receiptKind === "voucher-sale" ? `<section class="receipt-detail-card voucher-receipt-link">
        <div class="receipt-section-title"><h2>Verknüpfter Gutschein</h2></div>
        <p>Dieser Beleg und der Gutschein wurden gemeinsam in einem Verkauf erzeugt.</p>
        <button class="button button-primary" type="button" data-open-linked-voucher="${escapeHtml(receipt.voucherReference || "")}">Gutschein öffnen</button>
      </section>
      <p class="prototype-note">${receipt.voucherSaleTaxSnapshot ? receipt.voucherSaleTaxSnapshot.taxableAtSale
        ? "Einzweckgutschein: beim Verkauf versteuert." : "Mehrzweckgutschein: Ausgabe nicht umsatzsteuerbar."
        : "Historischer Gutscheinverkauf: Steuerliche Einordnung ungeklärt. Gespeicherte Beträge bleiben unverändert."}</p>` : ""}

      <section class="receipt-detail-card">
        <div class="receipt-section-title"><h2>Positionen</h2><span>${receipt.items.length}</span></div>
        <div class="receipt-detail-items">
          ${receipt.items.map(item => `<div>
            <span><strong>${escapeHtml(item.title)}</strong><small>${item.quantity} × ${formatCurrency(item.unitPrice)}</small></span>
            <strong>${formatCurrency(item.total)}</strong>
          </div>`).join("")}
        </div>
        <div class="receipt-detail-total"><span>Gesamt</span><strong>${formatCurrency(receipt.total)}</strong></div>
      </section>

      ${related.length ? `<section class="receipt-detail-card">
        <div class="receipt-section-title"><h2>Verknüpfte Vorgänge</h2></div>
        ${related.map(item => `<button class="related-receipt" type="button" data-open-receipt="${escapeHtml(item.id)}">
          <span><strong>${escapeHtml(item.number)}</strong><small>${escapeHtml(receiptStatusLabel(item))}</small></span>
          <strong>${formatCurrency(item.total)}</strong>
        </button>`).join("")}
      </section>` : ""}

      <section class="receipt-detail-card activity-log">
        <div class="receipt-section-title"><h2>Aktivität</h2></div>
        ${(receipt.activity || []).map(entry => `<div><span>${escapeHtml(entry.label)}${entry.detail ? `<em>${escapeHtml(entry.detail)}</em>` : ""}</span><small>${escapeHtml(formatStoredDateTime(entry.date, entry.occurredAt))}</small></div>`).join("")}
      </section>

      ${canRecordPayment ? `<section class="receipt-open-payment-action"><div><strong>Noch offen: ${formatCurrency(outstandingCents / 100)}</strong><p>Erfasse die tatsächliche Zahlungsart, sobald die verbleibende Forderung bezahlt wurde.</p></div><button class="button button-primary" type="button" data-record-payment="${escapeHtml(receipt.id)}">Zahlung erfassen</button></section>` : ""}
      ${receipt.correctionSnapshot ? `<p>${receipt.correctionSnapshot.refundStatus === "not-recorded" ? "Rückzahlung nicht erfasst. Diese Rechnungskorrektur bestätigt keine Auszahlung." : "Die offene Forderung wurde gemindert."}</p>` : ""}

      <section class="receipt-detail-card receipt-internal-notes">
        <div class="receipt-section-title"><h2>Interne Notizen</h2></div>
        ${noteEntries.length ? `<ol class="receipt-note-history">${noteEntries.map(entry => `<li>
          <p>${escapeHtml(entry.note)}</p>
          <small>${entry.type === "legacy" ? "Vorhandene Notiz · Zeitpunkt und Benutzer nicht dokumentiert" : `${escapeHtml(formatStoredDateTime("", entry.occurredAt))} · ${escapeHtml(entry.userSnapshot.displayName)}`}</small>
        </li>`).join("")}</ol>` : ""}
        <p id="receiptNoteHint">Nur intern. Gespeicherte Notizen bleiben erhalten. Korrekturen bitte als neue Notiz ergänzen.</p>
        <label for="receiptInternalNote">Neue Notiz ergänzen</label>
        <textarea id="receiptInternalNote" rows="3" maxlength="${persistence.constants.receiptNoteMaxLength}" aria-describedby="receiptNoteHint receiptNoteNotice" placeholder="Zum Beispiel: Kunde reklamierte Farbe."></textarea>
        <p id="receiptNoteNotice" role="alert" hidden></p>
        <button class="button button-secondary" type="button" data-action="save-receipt-note">Notiz ergänzen</button>
      </section>

      <section class="receipt-primary-actions">
        <button class="button button-secondary" type="button" data-preview-receipt="${escapeHtml(receipt.id)}">${receipt.receiptKind === "voucher-sale" ? "Kassenbon anzeigen" : "Beleg anzeigen"}</button>
        ${documentOutputActionsMarkup("receipt", receipt.id || receipt.number)}
        ${receipt.receiptKind === "voucher-sale" || receipt.receiptKind === "voucher-sale-cancellation" || receipt.voucherSaleCancellationSnapshot || receipt.companyId !== activeCompanyId() ? "" : `<button class="button button-secondary" type="button" data-action="copy-receipt">Duplizieren</button>`}
      </section>

      ${canCorrect ? `<section class="receipt-correction-card">
        <p class="eyebrow">Korrekturen</p>
        <h2>Beleg korrigieren</h2>
        <p>Der ursprüngliche Beleg bleibt unverändert und nachvollziehbar.${receipt.status === "partially-credited" ? ` Noch gutschreibbar: ${formatCurrency(remainingCredit)}.` : ""}</p>
        ${receiptCorrections(receipt).length ? "" : `<button class="button button-danger-outline" type="button" data-action="cancel-receipt">Gesamten Beleg stornieren</button>`}
        <button class="button button-primary" type="button" data-route="receipt-credit">Rechnungskorrektur erstellen</button>
      </section>` : ""}

      ${state.successNotice ? `<div class="success-notice receipt-action-notice" role="status">${escapeHtml(state.successNotice)}</div>` : ""}
    </section>`;
    document.getElementById("receiptInternalNote")?.addEventListener("input", event => {
      delete event.currentTarget.dataset.noteRequestId;
      const notice = document.getElementById("receiptNoteNotice");
      if (notice) notice.hidden = true;
    });
    prewarmDocumentOutput("receipt", receipt.id || receipt.number);
  }

  function renderReceiptCredit() {
    const receipt = receiptById(state.receiptDetailId);
    if (!receipt) { navigate("receipts", false); return; }
    let available;
    try {
      if (receipt.receiptKind === "voucher-sale" || receipt.voucherPayment || receipt.voucherReference) throw new Error("Gutschein-Korrekturen sind noch nicht freigegeben.");
      available = persistence.receiptCorrectionAvailability(receipt, data.receipts);
    } catch (error) {
      state.successNotice = error.userMessage || error.message;
      navigate("receipt-detail", false);
      return;
    }
    const maximumCredit = available.remainingCents / 100;
    const choices = available.positions.filter(entry => entry.remainingCents > 0);
    const selected = choices.find(entry => entry.sourcePosition === state.creditPosition) || choices[0];
    if (selected) state.creditPosition = selected.sourcePosition;
    if (maximumCredit <= 0.009 || receipt.status === "cancelled" || receipt.status === "credited") {
      state.successNotice = "Für diesen Beleg ist keine weitere Gutschrift möglich.";
      navigate("receipt-detail", false);
      return;
    }
    const proposed = state.creditMode === "full" ? maximumCredit : Math.max(0, Number(String(state.creditAmount).replace(",", ".")) || 0);
    mainContent.innerHTML = `<section class="flow-page receipt-credit-page page-enter">
      <div class="flow-head compact-work-head">
        <button class="button button-back" type="button" data-route="receipt-detail"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Korrektur</p>
        <h1 class="flow-title">Rechnungskorrektur</h1>
        <p class="page-copy">Zu ${escapeHtml(receipt.number)}</p>
      </div>

      <section class="credit-mode-card">
        <button type="button" data-credit-mode="full" class="${state.creditMode === "full" ? "is-active" : ""}">
          <strong>Verbleibenden Rest korrigieren</strong>
          <span>${formatCurrency(maximumCredit)}</span>
        </button>
        <button type="button" data-credit-mode="partial" class="${state.creditMode === "partial" ? "is-active" : ""}">
          <strong>Position teilweise korrigieren</strong>
          <span>Ursprünglicher Steuersatz bleibt erhalten</span>
        </button>
      </section>

      ${state.creditMode === "partial" ? `<form id="creditForm" class="credit-form">
        <label><span>Ursprungsposition</span><select name="creditPosition" id="creditPosition">${choices.map(entry => `<option value="${entry.sourcePosition}" ${entry.sourcePosition === state.creditPosition ? "selected" : ""}>${escapeHtml(entry.position.name || entry.position.title)} · ${formatCurrency(entry.remainingCents / 100)}</option>`).join("")}</select></label>
        <label><span>Grund der Korrektur</span><input name="creditText" maxlength="300" value="${escapeHtml(state.creditText)}" placeholder="Grund der Korrektur" required></label>
        <label><span>Korrekturbetrag</span><div class="money-input"><input name="creditAmount" type="number" min="0.01" max="${(selected?.remainingCents || 0) / 100}" step="0.01" inputmode="decimal" value="${escapeHtml(state.creditAmount)}" placeholder="0,00" required><strong>€</strong></div></label>
        <p>Maximal ${formatCurrency((selected?.remainingCents || 0) / 100)} für diese Position.</p>
        <button class="button button-primary" type="submit">Teilkorrektur erstellen</button>
      </form>` : `<section class="credit-full-summary">
        <p>Nur die noch nicht korrigierten Positionswerte werden mit ihren ursprünglichen Steuerbeträgen übernommen. Eine Rückzahlung wird dadurch nicht erfasst.</p>
        <strong>−${formatCurrency(proposed)}</strong>
        <button class="button button-primary" type="button" data-action="create-full-credit">Rest korrigieren</button>
      </section>`}
    </section>`;
    document.getElementById("creditPosition")?.addEventListener("change", event => {
      state.creditPosition = Number(event.target.value);
      state.creditText = document.querySelector('[name="creditText"]')?.value || "";
      state.creditAmount = "";
      renderReceiptCredit();
    });
  }

  async function createCredit(receipt, amount, text, isFull) {
    if (!receipt || pendingSettingsWrites) return false;
    const now = new Date();
    const receiptDate = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(now);
    const receiptTime = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" }).format(now);
    const credit = {
      id: `credit_${crypto.randomUUID?.() || Date.now()}`,
      companyId: receipt.companyId,
      type: "credit",
      status: "credited",
      date: receiptDate,
      time: receiptTime,
      sortKey: now.toISOString(),
      completedAt: now.toISOString(),
      sourceActivityDate: `${receiptDate} • ${receiptTime}`,
      isFull,
      reason: text,
      correctionPositions: isFull ? undefined : [{ sourcePosition: state.creditPosition, amountCents: Math.round(amount * 100) }],
      total: -Math.abs(amount),
      activity: [
        { label: isFull ? "Rechnungskorrektur erstellt" : "Teilkorrektur erstellt", date: `${receiptDate} • ${receiptTime}`, occurredAt: now.toISOString() },
        { label: `Bezug auf ${receipt.number}`, date: receipt.date }
      ]
    };
    pendingSettingsWrites += 1;
    setSettingsWritePending(true);
    let saved = false;
    try {
      if (!state.receiptsReadyForWrites || !persistence?.commitReceiptCorrection || !persistence?.snapshotReceipts) {
        throw Object.assign(new Error("Die Belegpersistenz ist nicht verfügbar."), {
          code: "PERSISTENCE_UNAVAILABLE",
          userMessage: "Die Gutschrift konnte nicht sicher lokal gespeichert werden."
        });
      }
      const result = await persistence.commitReceiptCorrection(
        receipt.id,
        credit,
        persistence.snapshotReceipts(data, persistence.tenantId)
      );
      applyReceiptsRecord(result.record);
      applySettingsRecord(result.settingsRecord);
      if (!result.receipt) throw new Error("Die Gutschrift wurde nicht bestätigt.");
      state.receiptDetailId = result.receipt.id;
      state.successNotice = `${isFull ? "Rechnungskorrektur" : "Teilkorrektur"} ${result.receipt.number} wurde lokal gespeichert.`;
      saved = true;
    } catch (error) {
      logPersistenceError("Gutschrift speichern fehlgeschlagen", error);
      state.receiptDetailId = receipt.id;
      state.successNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error, "Die Gutschrift konnte nicht gespeichert werden.")}`;
    } finally {
      pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
      if (!pendingSettingsWrites) setSettingsWritePending(false);
    }
    navigate("receipt-detail", saved);
    return saved;
  }

  const voucherByReference = reference => data.vouchers.find(voucher => (
    voucher.reference === reference && voucher.companyId === activeCompanyId()
  )) ?? null;
  const voucherByQrReference = reference => data.vouchers.find(voucher => [
    voucher.qrReference,
    voucher.id,
    voucher.reference
  ].includes(reference)) ?? null;
  const linkedVoucherSaleReceipt = voucher => data.receipts.find(receipt =>
    receipt.companyId === voucher.companyId
      && receipt.id === voucher.saleReceipt?.id
      && receipt.number === voucher.saleReceipt?.number
      && receipt.voucherReference === voucher.reference
  ) ?? null;
  const voucherStatusLabel = voucher => {
    if (voucher.status === "redeemed") return "Vollständig eingelöst";
    if (voucher.status === "cancelled") return "Storniert";
    if (voucher.status === "partially_redeemed") return "Teilweise eingelöst";
    return "Aktiv";
  };
  const voucherStatusClass = voucher => {
    if (voucher.status === "redeemed") return "is-redeemed";
    if (voucher.status === "cancelled") return "is-cancelled";
    if (voucher.status === "partially_redeemed") return "is-partial";
    return "is-active";
  };
  const isVoucherOpen = voucher => ["active", "partially_redeemed"].includes(voucher.status) && Number(voucher.currentValue) > 0;
  const maskVoucherCode = code => {
    const parts = String(code).split("-");
    if (parts.length < 3) return code;
    return [parts[0], "••••", parts.at(-1)].join("-");
  };

  function logoAssetId(logo) {
    return String(logo?.assetId || logo?.id || "").trim();
  }

  function resolveLogoAsset(assetId) {
    return persistence?.resolveLogoAsset?.(assetId, data.logoAssets) || null;
  }

  function resolvedLogoForReference(logo) {
    return resolveLogoAsset(logoAssetId(logo));
  }

  function brandLogoSnapshotReference(logo, source) {
    const assetId = logoAssetId(logo);
    if (!assetId) return null;
    return {
      assetId,
      name: logo.name || "",
      mimeType: logo.mimeType || "",
      size: Number.isInteger(logo.size) ? logo.size : 0,
      updatedAt: logo.updatedAt || "",
      source,
      label: source === "business-area" ? "Geschäftsbereichslogo" : "Unternehmenslogo",
      simulated: false
    };
  }

  function companyContextSnapshot() {
    const identity = companyIdentityValue(data.company);
    return {
      name: identity.name,
      owner: identity.owner,
      street: companyStreetLine(data.company),
      streetName: data.company.street || "",
      houseNumber: data.company.houseNumber || "",
      zip: data.company.zip || "",
      city: data.company.city || "",
      country: data.company.country || "",
      phone: data.company.phone || "",
      email: data.company.email || "",
      taxNumber: data.company.taxNumber || "",
      vatId: data.company.vatId || "",
      logo: brandLogoSnapshotReference(data.company.logo, "company")
    };
  }

  function serviceLocationAvailable(location) {
    return Boolean(location)
      && location.active !== false
      && (location.addressMode !== "company" || data.company.useAsServiceLocation !== false);
  }

  function uncoveredBusinessAreaForCompanyLocationChoice(useCompanyAddress) {
    return activeBusinessAreas().find(area => !data.serviceLocations.some(location =>
      Array.isArray(location.businessAreaIds)
      && location.businessAreaIds.includes(area.id)
      && location.active !== false
      && (location.addressMode !== "company" || useCompanyAddress)
    ));
  }

  function serviceLocationsForBusinessArea(areaId, activeOnly = true) {
    const area = data.businessAreas.find(entry => entry.id === areaId);
    return data.serviceLocations.filter(location =>
      area && location.companyId === area.companyId
      &&
      Array.isArray(location.businessAreaIds)
      && location.businessAreaIds.includes(areaId)
      && (!activeOnly || serviceLocationAvailable(location))
    );
  }

  function serviceLocationForBusinessArea(areaId = state.activeBusinessArea) {
    const area = data.businessAreas.find(entry => entry.id === areaId) ?? defaultBusinessArea();
    const eligible = serviceLocationsForBusinessArea(area?.id);
    return eligible.find(location => location.id === area?.defaultServiceLocationId)
      ?? eligible[0]
      ?? null;
  }

  function currentServiceLocation(areaId = state.activeBusinessArea) {
    return serviceLocationForBusinessArea(areaId)
      ?? { id: "location-missing", name: "Kein Leistungsort", addressMode: "own", street: "", houseNumber: "", zip: "", city: "", active: false, businessAreaIds: [] };
  }

  function serviceLocationContextSnapshot(location = currentServiceLocation()) {
    const usesCompanyAddress = location.addressMode === "company";
    const streetName = usesCompanyAddress ? data.company.street || "" : location.street || "";
    const houseNumber = usesCompanyAddress ? data.company.houseNumber || "" : location.houseNumber || "";
    const locationTaxNumber = String(location.taxNumber || "").trim();
    const companyTaxNumber = String(data.company.taxNumber || "").trim();
    return {
      id: location.id || "",
      name: location.name || (usesCompanyAddress ? companyDisplayName(data.company) : "Leistungsort"),
      addressMode: usesCompanyAddress ? "company" : "own",
      street: [streetName, houseNumber].filter(Boolean).join(" "),
      streetName,
      houseNumber,
      zip: usesCompanyAddress ? data.company.zip || "" : location.zip || "",
      city: usesCompanyAddress ? data.company.city || "" : location.city || "",
      phone: location.phone || (usesCompanyAddress ? data.company.phone || "" : ""),
      voucherNote: location.voucherNote || "",
      taxNumber: locationTaxNumber,
      effectiveTaxNumber: locationTaxNumber || companyTaxNumber,
      taxNumberSource: locationTaxNumber ? "service-location" : "company"
    };
  }

  function businessAreaContextSnapshot(areaId = state.activeBusinessArea) {
    const area = data.businessAreas.find(entry => entry.id === areaId) ?? defaultBusinessArea();
    return {
      id: area?.id || "",
      label: area?.label || "Geschäftsbereich",
      visibleName: area?.visibleName || "",
      logoMode: ["company", "custom", "none"].includes(area?.logoMode) ? area.logoMode : "company",
      logo: brandLogoSnapshotReference(area?.logo, "business-area")
    };
  }

  function brandingContextSnapshot(areaId = state.activeBusinessArea) {
    const businessArea = businessAreaContextSnapshot(areaId);
    const areaLogoAvailable = Boolean(resolvedLogoForReference(businessArea.logo));
    const companyLogoAvailable = Boolean(resolvedLogoForReference(data.company.logo));
    const effectiveLogo = businessArea.logoMode === "none"
      ? null
      : businessArea.logoMode === "custom" && businessArea.logo && areaLogoAvailable
        ? businessArea.logo
        : companyLogoAvailable ? data.company.logo : null;
    const logoSource = effectiveLogo === businessArea.logo ? "business-area" : effectiveLogo ? "company" : null;
    return {
      visibleName: businessArea.visibleName,
      logoMode: businessArea.logoMode,
      logo: logoSource ? brandLogoSnapshotReference(effectiveLogo, logoSource) : null
    };
  }

  function buildContextSnapshot(areaId = state.activeBusinessArea) {
    return {
      company: companyContextSnapshot(),
      businessArea: businessAreaContextSnapshot(areaId),
      serviceLocation: serviceLocationContextSnapshot(serviceLocationForBusinessArea(areaId) ?? currentServiceLocation(areaId)),
      branding: brandingContextSnapshot(areaId)
    };
  }

  function companyIdForBusinessArea(areaId = state.activeBusinessArea) {
    const settings = {
      companies: [{ id: data.companySettings.activeCompanyId }],
      activeCompanyId: data.companySettings.activeCompanyId,
      businessAreas: data.businessAreas,
      serviceLocations: data.serviceLocations
    };
    const profile = persistence.companyProfileForBusinessArea(settings, areaId);
    const location = serviceLocationForBusinessArea(areaId);
    if (location && persistence.companyProfileForServiceLocation(settings, location.id).id !== profile.id) {
      throw new Error("Der Leistungsort gehört zu einem anderen Unternehmensprofil.");
    }
    return profile.id;
  }

  function brandingLogoMarkup(branding, compact = false) {
    if (!branding?.logo) return "";
    const image = resolveLogoAsset(logoAssetId(branding.logo));
    if (image?.dataUrl) {
      return `<span class="document-brand-logo has-image ${compact ? "is-compact" : ""}"><img src="${escapeHtml(image.dataUrl)}" alt="${escapeHtml(branding.logo.label || "Logo")}"></span>`;
    }
    const isAreaLogo = branding.logo.source === "business-area";
    return `<span class="document-brand-logo ${compact ? "is-compact" : ""}" aria-label="${escapeHtml(branding.logo.label || "Logo")}"><strong>${isAreaLogo ? "GB" : "UN"}</strong><small>${isAreaLogo ? "Bereich" : "Firma"}</small></span>`;
  }

  function cloneContextSnapshot(snapshot) {
    return snapshot ? JSON.parse(JSON.stringify(snapshot)) : null;
  }

  function repairBusinessAreaLocationDefaults() {
    data.businessAreas.forEach(area => {
      const eligible = serviceLocationsForBusinessArea(area.id);
      if (!eligible.some(location => location.id === area.defaultServiceLocationId)) {
        area.defaultServiceLocationId = eligible[0]?.id ?? null;
      }
    });
  }

  function migratePrototypeContextSnapshots() {
    data.company.useAsServiceLocation = data.company.useAsServiceLocation !== false;
    data.businessAreas.forEach(area => {
      if (area.visibleName === undefined) area.visibleName = "";
      if (!["company", "custom", "none"].includes(area.logoMode)) area.logoMode = "company";
      if (area.logo === undefined) area.logo = null;
    });
    const allAreaIds = data.businessAreas.map(area => area.id);
    data.serviceLocations.forEach((location, index) => {
      if (!location.addressMode) location.addressMode = location.mode === "alternate" ? "own" : "company";
      if (!location.name) location.name = location.addressMode === "company" ? companyDisplayName(data.company) : `Leistungsort ${index + 1}`;
      if (location.houseNumber === undefined) location.houseNumber = "";
      if (location.street === undefined) location.street = "";
      if (location.zip === undefined) location.zip = "";
      if (location.city === undefined) location.city = "";
      if (location.phone === undefined) location.phone = "";
      if (location.voucherNote === undefined) location.voucherNote = "";
      if (location.taxNumber === undefined) location.taxNumber = "";
      if (location.active === undefined) location.active = true;
      if (!Array.isArray(location.businessAreaIds)) location.businessAreaIds = [...allAreaIds];
      delete location.mode;
    });
    repairBusinessAreaLocationDefaults();

    data.receipts.forEach(receipt => {
      if (receipt.contextSnapshot) return;
      const issuer = receipt.presentationSnapshot?.issuer;
      const redemption = receipt.presentationSnapshot?.redemptionLocation;
      const inferredAreaId = String(redemption?.name || "").toLocaleLowerCase("de-DE").includes("podolog") ? "podiatry" : defaultBusinessArea()?.id;
      const context = buildContextSnapshot(inferredAreaId);
      // Alte Demo-Dokumente erhalten nur ihre bereits bekannten Angaben. Branding
      // wird ausschließlich bei neu abgeschlossenen Dokumenten eingefroren.
      delete context.branding;
      if (issuer) context.company = { ...context.company, ...issuer };
      if (redemption) context.serviceLocation = redemption.mode === "issuer"
        ? serviceLocationContextSnapshot(serviceLocationForBusinessArea(inferredAreaId))
        : { ...context.serviceLocation, ...redemption };
      receipt.contextSnapshot = context;
    });
    data.vouchers.forEach(voucher => {
      if (!voucher.qrReference) voucher.qrReference = voucher.reference;
      if (!voucher.qrLink) voucher.qrLink = voucherAppLink(voucher.reference);
      if (voucher.contextSnapshot) return;
      const redemption = voucher.presentationSnapshot?.redemptionLocation;
      const inferredAreaId = String(redemption?.name || "").toLocaleLowerCase("de-DE").includes("podolog") ? "podiatry" : defaultBusinessArea()?.id;
      const context = buildContextSnapshot(inferredAreaId);
      delete context.branding;
      if (voucher.presentationSnapshot?.issuer) context.company = { ...context.company, ...voucher.presentationSnapshot.issuer };
      if (redemption) context.serviceLocation = redemption.mode === "issuer"
        ? serviceLocationContextSnapshot(serviceLocationForBusinessArea(inferredAreaId))
        : { ...context.serviceLocation, ...redemption };
      voucher.contextSnapshot = context;
    });
  }

  function currentVoucherPresentationSnapshot(areaId = state.activeBusinessArea) {
    const context = buildContextSnapshot(areaId);
    const issuer = context.company;
    const location = context.serviceLocation;
    return {
      issuer,
      branding: context.branding,
      redemptionLocation: {
        mode: "service-location",
        id: location.id,
        name: location.name || "Leistungsort",
        street: location.street || "",
        zip: location.zip || "",
        city: location.city || "",
        phone: location.phone || "",
        voucherNote: location.voucherNote || ""
      }
    };
  }

  function voucherPresentation(voucher) {
    const current = currentVoucherPresentationSnapshot(voucher?.businessAreaId || voucher?.contextSnapshot?.businessArea?.id);
    const snapshot = voucher?.presentationSnapshot ?? {};
    return {
      ...snapshot,
      issuer: snapshot.issuer ?? voucher?.contextSnapshot?.company ?? current.issuer,
      branding: snapshot.branding ?? voucher?.contextSnapshot?.branding ?? current.branding,
      redemptionLocation: {
        ...current.redemptionLocation,
        ...(voucher?.contextSnapshot?.serviceLocation ?? {}),
        ...(snapshot.redemptionLocation ?? {})
      }
    };
  }

  const voucherHistoryLabel = type => ({
    sold: "Verkauft",
    partial_redemption: "Teilweise eingelöst",
    full_redemption: "Vollständig eingelöst",
    cancelled: "Storniert"
  })[type] ?? "Gutschein aktualisiert";

  function renderVoucherHistory(voucher) {
    const events = Array.isArray(voucher.history) ? voucher.history : [];
    const linkedReceipt = linkedVoucherSaleReceipt(voucher);
    return `<section class="voucher-history" aria-labelledby="voucherHistoryTitle">
      <div class="voucher-section-title"><h2 id="voucherHistoryTitle">Historie</h2><span>${events.length}</span></div>
      <div class="voucher-history-list">
        ${events.length ? events.map(event => {
          const eventReceipt = event.type === "sold"
            ? (linkedReceipt && event.receiptNumber === linkedReceipt.number ? linkedReceipt : null)
            : data.receipts.find(receipt => receipt.companyId === voucher.companyId
              && receipt.number === event.receiptNumber && (receipt.voucherPayment?.reference === voucher.reference
                || receipt.voucherSaleCancellationSnapshot?.voucherReference === voucher.reference)) ?? null;
          return `<article class="voucher-history-item voucher-history-${escapeHtml(event.type)}">
          <span class="voucher-history-marker" aria-hidden="true"></span>
          <div class="voucher-history-main">
            <div><strong>${escapeHtml(voucherHistoryLabel(event.type))}</strong><time>${escapeHtml(eventReceipt?.voucherSaleCancellationSnapshot ? formatGermanDate(eventReceipt.voucherSaleCancellationSnapshot.refund.date) : formatGermanDateTime({ date: event.date, time: event.time, iso: event.occurredAt }))}</time></div>
            <dl>
              <div><dt>Betrag</dt><dd>${formatCurrency(event.amount)}</dd></div>
              <div><dt>Restwert danach</dt><dd>${formatCurrency(event.balanceAfter)}</dd></div>
              ${event.receiptNumber ? `<div><dt>Beleg</dt><dd>${escapeHtml(event.receiptNumber)}</dd></div>` : ""}
            </dl>
            ${eventReceipt ? `<button class="voucher-history-receipt-link" type="button" data-open-receipt="${escapeHtml(eventReceipt.id)}">${event.type === "sold" ? "Verkaufsbeleg" : "Beleg"} öffnen</button>` : ""}
          </div>
        </article>`;
        }).join("") : `<p class="voucher-history-empty">Noch keine historischen Vorgänge vorhanden.</p>`}
      </div>
    </section>`;
  }

  function voucherAppLink(reference) {
    return qrAppLink("voucher", reference);
  }

  function filteredVouchers() {
    const normalize = value => String(value || "").toLocaleLowerCase("de-DE").replaceAll("-", "").replaceAll(" ", "");
    const query = normalize(state.voucherSearch.trim());
    if (query) {
      return data.vouchers.filter(voucher => voucher.companyId === activeCompanyId() && [
        voucher.code,
        voucher.customer?.name,
        voucher.displayName,
        voucher.saleReceipt?.number
      ].some(value => normalize(value).includes(query)));
    }
    if (state.voucherFilter === "redeemed") return data.vouchers.filter(voucher => voucher.companyId === activeCompanyId() && voucher.status === "redeemed");
    if (state.voucherFilter === "cancelled") return data.vouchers.filter(voucher => voucher.companyId === activeCompanyId() && voucher.status === "cancelled");
    if (state.voucherFilter === "all") return data.vouchers.filter(voucher => voucher.companyId === activeCompanyId());
    return data.vouchers.filter(voucher => voucher.companyId === activeCompanyId() && isVoucherOpen(voucher));
  }

  function renderVouchers() {
    const vouchers = filteredVouchers();
    mainContent.innerHTML = `<section class="voucher-overview page-enter">
      <header class="voucher-overview-head">
        <p class="eyebrow">Verwaltung</p>
        <h1>Gutscheine</h1>
        <p>Gutscheine verkaufen und vorhandene Gutscheine nachsehen.</p>
      </header>

      <button class="button button-primary voucher-sell-button" type="button" data-action="voucher-sell" ${activeCompanyIsProductive() ? "" : "disabled"}>＋ Gutschein verkaufen</button>
      ${activeCompanyIsProductive() ? "" : '<p class="company-activation-inline">Für die produktive Nutzung dieses Unternehmens ist eine eigene Aktivierung erforderlich.</p>'}
      ${state.voucherNotice ? `<div class="voucher-notice" role="status">${escapeHtml(state.voucherNotice)}</div>` : ""}

      <div class="voucher-filters" role="group" aria-label="Gutscheine filtern">
        ${[
          ["open", "Offen"],
          ["redeemed", "Eingelöst"],
          ["cancelled", "Storniert"],
          ["all", "Alle"]
        ].map(([id, label]) => `<button class="voucher-filter ${state.voucherFilter === id ? "is-active" : ""}" type="button" data-voucher-filter="${id}" aria-pressed="${state.voucherFilter === id}">${label}</button>`).join("")}
      </div>

      <label class="search-field voucher-search-field">
        <span aria-hidden="true">⌕</span>
        <input id="voucherSearch" type="search" inputmode="search" autocomplete="off" placeholder="Code, Kunde, Name oder Beleg" value="${escapeHtml(state.voucherSearch)}">
      </label>
      ${state.voucherSearch.trim() ? `<p class="voucher-search-note">Die Suche umfasst alle Gutscheine – unabhängig vom gewählten Filter.</p>` : ""}

      <div class="voucher-list" aria-label="Gutscheine">
        ${vouchers.length ? vouchers.map(voucher => `<button class="voucher-list-item" type="button" data-open-voucher="${escapeHtml(voucher.reference)}">
          <span class="voucher-list-symbol" aria-hidden="true">◇</span>
          <span class="voucher-list-main">
            <strong>${escapeHtml(maskVoucherCode(voucher.code))}</strong>
            <small class="voucher-status ${voucherStatusClass(voucher)}">${escapeHtml(voucherStatusLabel(voucher))}</small>
          </span>
          <span class="voucher-list-value ${isVoucherOpen(voucher) ? "" : "is-unavailable"}"><small>Restwert</small><strong>${formatCurrency(voucher.currentValue)}</strong></span>
          <span class="voucher-list-arrow" aria-hidden="true">›</span>
        </button>`).join("") : `<div class="empty-state">${state.voucherSearch.trim() ? "Keine passenden Gutscheine gefunden." : "Keine Gutscheine in diesem Filter."}</div>`}
      </div>

      <p class="prototype-note">Gutscheine, Restwerte und Historien werden ausschließlich lokal auf diesem Gerät gespeichert.</p>
    </section>`;

    document.getElementById("voucherSearch")?.addEventListener("input", event => {
      state.voucherSearch = event.target.value;
      renderVouchers();
      const input = document.getElementById("voucherSearch");
      input?.focus();
      input?.setSelectionRange(state.voucherSearch.length, state.voucherSearch.length);
    });
  }

  const VOUCHER_SALE_MAX_AMOUNT = 1000;
  const VOUCHER_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

  function resetVoucherSaleDraft() {
    state.voucherSaleAmountChoice = null;
    state.voucherSaleCustomAmount = "";
    state.voucherSalePaymentChoice = preferredNormalPaymentId() || "cash";
    state.voucherSaleCustomerId = null;
    state.voucherSaleDisplayName = "";
    state.voucherSaleError = "";
    state.voucherSaleSubmitting = false;
    state.voucherSaleCreatedReference = null;
    state.voucherNotice = "";
  }

  function startVoucherSale(returnRoute = "vouchers", amount = null) {
    if (!activeCompanyIsProductive()) {
      state.voucherNotice = "Für die produktive Nutzung dieses Unternehmens ist eine eigene Aktivierung erforderlich.";
      if (state.route !== "vouchers") navigate("vouchers");
      else renderVouchers();
      return;
    }
    resetVoucherSaleDraft();
    state.voucherSaleReturnRoute = returnRoute;
    if (amount !== null) {
      const normalizedAmount = String(Number(amount));
      if (["25", "50", "100"].includes(normalizedAmount)) state.voucherSaleAmountChoice = normalizedAmount;
      else {
        state.voucherSaleAmountChoice = "custom";
        state.voucherSaleCustomAmount = normalizedAmount;
      }
    }
    navigate("voucher-sale");
  }

  function voucherSaleAmount() {
    if (["25", "50", "100"].includes(state.voucherSaleAmountChoice)) return Number(state.voucherSaleAmountChoice);
    if (state.voucherSaleAmountChoice !== "custom") return null;
    const normalized = state.voucherSaleCustomAmount.trim().replace(",", ".");
    if (!normalized) return null;
    const amount = Number(normalized);
    return Number.isFinite(amount) ? amount : null;
  }

  function validateVoucherSaleAmount() {
    if (!serviceLocationForBusinessArea(state.activeBusinessArea)) return "Bitte zuerst einen Standard-Leistungsort für den gewählten Geschäftsbereich festlegen.";
    if (!state.voucherSaleAmountChoice) return "Bitte einen Gutscheinwert auswählen.";
    const amount = voucherSaleAmount();
    if (amount === null) return "Bitte einen gültigen Betrag eingeben.";
    if (amount <= 0) return "Der Gutscheinwert muss größer als 0 € sein.";
    if (amount > VOUCHER_SALE_MAX_AMOUNT) return `Im Prototyp sind höchstens ${formatCurrency(VOUCHER_SALE_MAX_AMOUNT)} möglich. Diese Grenze ist noch keine endgültige Produktregel.`;
    if (Math.abs(amount * 100 - Math.round(amount * 100)) > 0.0001) return "Bitte höchstens zwei Nachkommastellen eingeben.";
    return "";
  }

  function voucherSalePaymentLabel() {
    return activeNormalPaymentChoices().find(choice => choice.id === state.voucherSalePaymentChoice)?.title ?? activeNormalPaymentChoices()[0]?.title ?? "Nicht angegeben";
  }

  function randomHex(byteCount) {
    const bytes = new Uint8Array(byteCount);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
  }

  function randomVoucherCodePart(length = 4) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, value => VOUCHER_CODE_ALPHABET[value % VOUCHER_CODE_ALPHABET.length]).join("");
  }

  function createPrototypeVoucherSale(amount) {
    let code;
    do {
      code = `FRKA-${randomVoucherCodePart()}-${randomVoucherCodePart()}`;
    } while (data.vouchers.some(voucher => voucher.code === code));

    let reference;
    do {
      reference = `vch_${randomHex(8)}`;
    } while (data.vouchers.some(voucher => voucher.reference === reference));

    const now = new Date();
    const issuedValue = Math.round(amount * 100) / 100;
    const soldAt = new Intl.DateTimeFormat("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(now);
    const soldTime = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" }).format(now);
    const customer = data.customers.find(entry => entry.id === state.voucherSaleCustomerId && entry.active !== false) ?? null;
    const saleReceiptId = `receipt_${randomHex(12)}`;
    const contextSnapshot = buildContextSnapshot(state.activeBusinessArea);
    const presentationSnapshot = currentVoucherPresentationSnapshot(state.activeBusinessArea);
    const customerSnapshot = customer ? {
      id: customer.id,
      name: customerName(customer),
      firstName: customer.firstName || "",
      lastName: customer.lastName || "",
      companyName: customer.companyName || "",
      email: customer.email || "",
      phone: customer.phone || "",
      mobile: customer.mobile || "",
      street: customer.street || "",
      postalCode: customer.postalCode || customer.zip || "",
      zip: customer.postalCode || customer.zip || "",
      city: customer.city || ""
    } : null;
    const voucher = {
      id: `voucher_${randomHex(12)}`,
      companyId: companyIdForBusinessArea(state.activeBusinessArea),
      reference,
      code,
      status: "active",
      issuedValue,
      currentValue: issuedValue,
      soldAt,
      soldTime,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      payment: voucherSalePaymentLabel(),
      customer: customerSnapshot ? { id: customerSnapshot.id, name: customerSnapshot.name } : null,
      customerId: customerSnapshot?.id ?? null,
      customerSnapshot,
      displayName: state.voucherSaleDisplayName.trim(),
      saleReceipt: {
        id: saleReceiptId,
        number: "",
        soldAt: now.toISOString(),
        payment: voucherSalePaymentLabel(),
        customerId: customer?.id ?? null
      },
      contextSnapshot: cloneContextSnapshot(contextSnapshot),
      presentationSnapshot: cloneContextSnapshot(presentationSnapshot),
      qrReference: reference,
      qrLink: voucherAppLink(reference),
      history: [
        { type: "sold", date: soldAt, time: soldTime, amount: issuedValue, balanceAfter: issuedValue, receiptNumber: "" }
      ]
    };
    const receipt = {
      id: saleReceiptId,
      companyId: voucher.companyId,
      number: "",
      type: "receipt",
      receiptKind: "voucher-sale",
      status: "completed",
      date: soldAt,
      time: soldTime,
      sortKey: now.toISOString(),
      createdAt: now.toISOString(),
      completedAt: now.toISOString(),
      updatedAt: now.toISOString(),
      payment: voucherSalePaymentLabel(),
      paymentStatus: "paid",
      paymentMethod: voucherSalePaymentLabel(),
      paymentRecordedAt: now.toISOString(),
      paymentEvents: [{ type: "payment_recorded", recordedAt: now.toISOString(), date: soldAt, time: soldTime, paymentMethod: voucherSalePaymentLabel(), amount: issuedValue }],
      customer: customerSnapshot,
      contextSnapshot: cloneContextSnapshot(contextSnapshot),
      voucherReference: voucher.reference,
      presentationSnapshot: cloneContextSnapshot(presentationSnapshot),
      items: [{ title: "Gutschein", type: "voucher-sale", quantity: 1, unitPrice: issuedValue, total: issuedValue }],
      total: issuedValue,
      activity: [
        { label: "Gutscheinverkauf abgeschlossen", date: `${soldAt} • ${soldTime}` },
        { label: `Gutschein ${voucher.code} verknüpft`, date: `${soldAt} • ${soldTime}` }
      ]
    };
    return { voucher, receipt };
  }

  async function commitPrototypeVoucherSale(amount) {
    const sale = createPrototypeVoucherSale(amount);
    if (!state.receiptsReadyForWrites || !state.vouchersReadyForWrites
      || !persistence?.snapshotSettings || !persistence?.snapshotReceipts
      || !persistence?.snapshotVouchers || !persistence?.commitVoucherSale) {
      const error = new Error("Die Gutscheinpersistenz ist nicht verfügbar.");
      error.code = "PERSISTENCE_UNAVAILABLE";
      error.userMessage = "Gutschein und Verkaufsbeleg konnten nicht sicher gemeinsam lokal gespeichert werden.";
      throw error;
    }
    const committed = await persistence.commitVoucherSale(
      sale.receipt,
      sale.voucher,
      currentSettingsSnapshot(),
      persistence.snapshotReceipts(data, persistence.tenantId),
      persistence.snapshotVouchers(data, persistence.tenantId)
    );
    applyReceiptsRecord(committed.receiptsRecord);
    applyVouchersRecord(committed.vouchersRecord);
    applySettingsRecord(committed.settingsRecord);
    state.receiptCounter = Math.max(0, data.receiptSettings.nextNumber - 1);
    sale.receipt = data.receipts.find(receipt => receipt.id === committed.receipt.id) || committed.receipt;
    sale.voucher = data.vouchers.find(voucher => voucher.reference === committed.voucher.reference) || committed.voucher;
    return sale;
  }

  function updateVoucherSaleSummary() {
    const amount = voucherSaleAmount();
    const validAmount = amount !== null && amount > 0 && amount <= VOUCHER_SALE_MAX_AMOUNT && Math.abs(amount * 100 - Math.round(amount * 100)) <= 0.0001;
    const amountOutput = document.getElementById("voucherSaleSummaryAmount");
    if (amountOutput) amountOutput.textContent = validAmount ? formatCurrency(amount) : "Noch nicht festgelegt";
    const taxOutput = document.getElementById("voucherSaleTaxSummary");
    if (taxOutput) {
      try {
        const tax = persistence.calculateVoucherSaleTax(Math.round(amount * 100), persistence.companyVoucherSettings(currentSettingsRecord, activeCompanyId()));
        taxOutput.textContent = validAmount ? (tax.taxableAtSale
          ? `Enthaltene Umsatzsteuer ${tax.taxRate} %: ${formatCurrency(tax.taxCents / 100)} · Netto: ${formatCurrency(tax.netCents / 100)}`
          : "Ausgabe nicht umsatzsteuerbar. Kein 0-%-Leistungsumsatz.") : "";
      } catch { taxOutput.textContent = ""; }
    }
    const customerHint = document.querySelector("#voucherCustomerTitle span");
    if (customerHint) customerHint.textContent = validAmount && amount > 250
      && persistence.companyVoucherSettings(currentSettingsRecord, activeCompanyId()).treatment === "single-purpose"
      ? "Name und Anschrift erforderlich" : "optional";
  }

  function renderVoucherSale() {
    const amount = voucherSaleAmount();
    const completedVoucher = voucherByReference(state.voucherSaleCreatedReference);
    const saleCustomer = data.customers.find(customer => customer.id === state.voucherSaleCustomerId && customer.active !== false) ?? null;
    const paymentChoices = activeNormalPaymentChoices();
    const saleArea = businessAreaContextSnapshot(state.activeBusinessArea);
    const saleLocation = serviceLocationForBusinessArea(state.activeBusinessArea);
    const configuration = persistence.companyVoucherSettings(currentSettingsRecord, activeCompanyId());
    const setupReady = configuration.treatment !== "unresolved" && data.taxSettings.status === "vat"
      && configuration.businessAreaIds.includes(state.activeBusinessArea);
    mainContent.innerHTML = `<section class="flow-page voucher-sale-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-action="voucher-sale-cancel"><span aria-hidden="true">←</span> Abbrechen</button>
        <p class="eyebrow">Gutscheinverkauf</p>
        <h1 class="flow-title">Gutschein verkaufen</h1>
        <p class="page-copy">Wert und Zahlungsart wählen. Bei Einzweckgutscheinen über 250 € ist ein Kunde mit vollständiger Anschrift erforderlich.</p>
      </div>
      ${setupReady ? `<p class="settings-neutral-note">${configuration.treatment === "single-purpose" ? `Einzweckgutschein · Umsatzsteuer beim Verkauf: ${escapeHtml(configuration.taxRate)} %. Bei Einlösung wird nur eine mögliche Zuzahlung neu versteuert.` : "Mehrzweckgutschein · Ausgabe nicht umsatzsteuerbar; steuerliche Behandlung der Leistung bei Einlösung."}</p>` : '<div class="settings-save-notice is-error" role="alert">Für diesen Geschäftsbereich ist der Gutscheinverkauf noch nicht fachlich eingerichtet. Bitte unter Einstellungen → Gutscheine klären und speichern.</div><button class="button button-secondary" type="button" data-route="settings-vouchers">Gutschein-Einrichtung öffnen</button>'}

      ${completedVoucher ? `<div class="voucher-notice" role="status">Dieser Verkauf wurde bereits abgeschlossen. Eine erneute Bestätigung erzeugt weder Gutschein noch Beleg.</div>` : ""}

      <form id="voucherSaleForm" class="voucher-sale-form" novalidate>
        <section class="voucher-sale-section" aria-labelledby="voucherAmountTitle">
          <h2 id="voucherAmountTitle">1. Gutscheinwert</h2>
          <div class="voucher-amount-grid">
            ${[25, 50, 100].map(value => `<button class="voucher-amount-choice ${state.voucherSaleAmountChoice === String(value) ? "is-selected" : ""}" type="button" data-voucher-sale-amount="${value}" aria-pressed="${state.voucherSaleAmountChoice === String(value)}" ${completedVoucher ? "disabled" : ""}>${formatCurrency(value)}</button>`).join("")}
            <button class="voucher-amount-choice ${state.voucherSaleAmountChoice === "custom" ? "is-selected" : ""}" type="button" data-voucher-sale-amount="custom" aria-pressed="${state.voucherSaleAmountChoice === "custom"}" ${completedVoucher ? "disabled" : ""}>Anderer Betrag</button>
          </div>
          ${state.voucherSaleAmountChoice === "custom" ? `<label class="voucher-custom-amount"><span>Eigener Gutscheinwert</span><div class="money-input"><input id="voucherCustomAmount" name="voucherCustomAmount" type="number" inputmode="decimal" min="0.01" max="${VOUCHER_SALE_MAX_AMOUNT}" step="0.01" placeholder="0,00" value="${escapeHtml(state.voucherSaleCustomAmount)}" ${completedVoucher ? "disabled" : ""}><strong>€</strong></div><small>Vorläufige UI-Grenze: ${formatCurrency(VOUCHER_SALE_MAX_AMOUNT)}</small></label>` : ""}
        </section>

        <section class="voucher-sale-section" aria-labelledby="voucherPaymentTitle">
          <h2 id="voucherPaymentTitle">2. Zahlungsart</h2>
          <div class="voucher-payment-grid">
            ${paymentChoices.map(choice => `<button class="voucher-payment-choice ${state.voucherSalePaymentChoice === choice.id ? "is-selected" : ""}" type="button" data-voucher-sale-payment="${escapeHtml(choice.id)}" aria-pressed="${state.voucherSalePaymentChoice === choice.id}" ${completedVoucher ? "disabled" : ""}><span aria-hidden="true">${escapeHtml(choice.icon)}</span><strong>${escapeHtml(choice.title)}</strong></button>`).join("")}
          </div>
        </section>

        <section class="voucher-sale-section" aria-labelledby="voucherCustomerTitle">
          <h2 id="voucherCustomerTitle">3. Kunde <span>optional</span></h2>
          ${saleCustomer ? `<div class="voucher-sale-customer"><div><strong>${escapeHtml(customerName(saleCustomer))}</strong><small>Bestehender Kunde zugeordnet</small></div><div><button class="text-action" type="button" data-action="voucher-customer-pick">Ändern</button><button class="text-action" type="button" data-action="voucher-customer-remove">Entfernen</button></div></div>` : `<button class="voucher-customer-choice" type="button" data-action="voucher-customer-pick"><span aria-hidden="true">◎</span><span><strong>Kunde auswählen</strong><small>Optional aus bestehenden Kunden</small></span><span aria-hidden="true">›</span></button>`}
        </section>

        <section class="voucher-sale-section" aria-labelledby="voucherNameTitle">
          <h2 id="voucherNameTitle">4. Name auf dem Gutschein <span>optional</span></h2>
          <label class="voucher-display-name"><span>Freier kurzer Text</span><input id="voucherDisplayName" name="voucherDisplayName" maxlength="60" autocomplete="off" placeholder="z. B. Für Maria" value="${escapeHtml(state.voucherSaleDisplayName)}" ${completedVoucher ? "disabled" : ""}><small>Wird nur auf Gutschein und Detailansicht gezeigt. Es wird kein Kunde angelegt.</small></label>
        </section>

        <section class="voucher-sale-summary" aria-labelledby="voucherSummaryTitle">
          <h2 id="voucherSummaryTitle">Zusammenfassung</h2>
          <div><span>Gutscheinwert</span><strong id="voucherSaleSummaryAmount">${amount !== null && !validateVoucherSaleAmount() ? formatCurrency(amount) : "Noch nicht festgelegt"}</strong></div>
          <p id="voucherSaleTaxSummary"></p>
          <div><span>Zahlungsart</span><strong>${escapeHtml(voucherSalePaymentLabel())}</strong></div>
          <div><span>Kunde</span><strong>${saleCustomer ? escapeHtml(customerName(saleCustomer)) : "Ohne Kundenzuordnung"}</strong></div>
          <div><span>Geschäftsbereich</span><strong>${escapeHtml(saleArea.label)}</strong></div>
          <div><span>Leistungsort</span><strong>${escapeHtml(saleLocation?.name || "Nicht festgelegt")}</strong></div>
          ${state.voucherSaleDisplayName.trim() ? `<div><span>Name auf Gutschein</span><strong>${escapeHtml(state.voucherSaleDisplayName.trim())}</strong></div>` : ""}
          <p>Eine Bestätigung erzeugt gemeinsam den Verkaufsbeleg, den Gutscheincode und die QR-Vorschau.</p>
        </section>

        ${state.voucherSaleError ? `<div class="voucher-sale-error" role="alert">${escapeHtml(state.voucherSaleError)}</div>` : ""}

        <button class="button button-primary voucher-sale-submit" type="submit" ${state.voucherSaleSubmitting || completedVoucher || !setupReady ? "disabled" : ""}>${state.voucherSaleSubmitting ? "Gutschein wird erstellt …" : completedVoucher ? "Gutschein bereits erstellt" : "Gutschein jetzt verkaufen"}</button>
        ${completedVoucher ? `<button class="button button-secondary voucher-sale-completed-link" type="button" data-route="voucher-sale-success">Zum verkauften Gutschein</button>` : ""}
        <p class="prototype-note">Gutschein, Historie, Verkaufsbeleg und Nummernstand werden gemeinsam lokal gespeichert.</p>
      </form>
    </section>`;

    document.getElementById("voucherCustomAmount")?.addEventListener("input", event => {
      state.voucherSaleCustomAmount = event.target.value;
      state.voucherSaleError = "";
      document.querySelector(".voucher-sale-error")?.remove();
      updateVoucherSaleSummary();
    });
    document.getElementById("voucherDisplayName")?.addEventListener("input", event => {
      state.voucherSaleDisplayName = event.target.value;
    });
    updateVoucherSaleSummary();
  }

  function renderVoucherSaleSuccess() {
    const voucher = voucherByReference(state.voucherSaleCreatedReference);
    if (!voucher) {
      navigate("vouchers", false);
      return;
    }
    const saleReceipt = linkedVoucherSaleReceipt(voucher);
    mainContent.innerHTML = `<section class="flow-page voucher-sale-success-page page-enter">
      <div class="voucher-sale-success-hero">
        <div class="success-mark" aria-hidden="true">✓</div>
        <p class="eyebrow">Verkauf abgeschlossen</p>
        <h1>Gutschein verkauft</h1>
        <p>Gutschein und Verkaufsbeleg wurden gemeinsam lokal gespeichert.</p>
      </div>

      ${state.voucherNotice ? `<div class="voucher-notice" role="status">${escapeHtml(state.voucherNotice)}</div>` : ""}

      <section class="voucher-sale-result">
        <div class="voucher-sale-result-value"><span>Gutscheinwert</span><strong>${formatCurrency(voucher.issuedValue)}</strong></div>
        <div class="voucher-code-block"><span>Gutscheincode</span><strong>${escapeHtml(voucher.code)}</strong><small>Zum Abschreiben auf einen eigenen vorgedruckten Gutschein</small></div>
        <div class="voucher-qr-block">
          ${publicQrSlotMarkup("voucher", voucher.reference, { variant: "voucher", label: "Gutschein-QR-Code im Vollbild anzeigen" })}
          <div><strong>QR-Code</strong><small>Öffnet diesen Gutschein auf einem zweiten Gerät.</small></div>
        </div>
        <div class="voucher-sale-result-meta"><span>Status</span><strong class="voucher-status is-active">Aktiv</strong></div>
        <div class="voucher-sale-result-meta"><span>Verkaufsbeleg</span><strong>${escapeHtml(saleReceipt?.number || "Belegbezug fehlt")}</strong></div>
        ${voucher.customer ? `<div class="voucher-sale-result-meta"><span>Kunde</span><strong>${escapeHtml(voucher.customer.name)}</strong></div>` : ""}
        ${voucher.displayName ? `<div class="voucher-sale-result-meta"><span>Name auf Gutschein</span><strong>${escapeHtml(voucher.displayName)}</strong></div>` : ""}
      </section>

      <section class="voucher-sale-success-actions" aria-label="Aktionen nach dem Gutscheinverkauf">
        <button class="button button-primary" type="button" data-route="voucher-preview">Gutschein anzeigen</button>
        ${saleReceipt ? `<button class="button button-secondary" type="button" data-preview-receipt="${escapeHtml(saleReceipt.number)}">Verkaufsbeleg anzeigen</button>` : ""}
        <div class="document-output-group"><h2>Gutschein ausgeben</h2>${documentOutputActionsMarkup("voucher", voucher.reference)}</div>
        ${saleReceipt ? `<div class="document-output-group"><h2>Verkaufsbeleg ausgeben</h2>${documentOutputActionsMarkup("receipt", saleReceipt.id || saleReceipt.number)}</div>` : ""}
        <button class="button button-ghost" type="button" data-route="vouchers">Zur Gutscheinübersicht</button>
      </section>
    </section>`;
    hydratePublicQrSlots();
    prewarmDocumentOutput("voucher", voucher.reference);
    if (saleReceipt) prewarmDocumentOutput("receipt", saleReceipt.id || saleReceipt.number);
  }

  function renderVoucherDetail() {
    const voucher = voucherByReference(state.voucherDetailReference);
    if (!voucher) {
      navigate("vouchers", false);
      return;
    }
    const presentation = voucherPresentation(voucher);
    const saleReceipt = linkedVoucherSaleReceipt(voucher);
    const canCancelSale = saleReceipt?.voucherSaleTaxSnapshot && saleReceipt.status === "completed" && voucher.status === "active"
      && voucher.currentValue === voucher.issuedValue && voucher.history?.length === 1 && voucher.history[0].type === "sold"
      && !receiptCorrections(saleReceipt).length && !saleReceipt.references?.correctionIds?.length
      && persistence?.companyProductiveStatus(currentSettingsRecord, voucher.companyId, data.build).productive;
    const today = new Date().toLocaleDateString("sv-SE");
    const voucherBrandingName = distinctBrandingName(presentation.branding, presentation.issuer);
    mainContent.innerHTML = `<section class="flow-page voucher-detail-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="vouchers"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Gutschein</p>
        <h1 class="flow-title">Gutscheindetails</h1>
      </div>

      ${state.voucherNotice ? `<div class="voucher-notice" role="status">${escapeHtml(state.voucherNotice)}</div>` : ""}

      <section class="voucher-identity-card">
        <div class="voucher-code-block"><span>Gutscheincode</span><strong>${escapeHtml(voucher.code)}</strong><small>Zum Übertragen auf einen vorhandenen Papiergutschein</small></div>
        <div class="voucher-qr-block">
          ${publicQrSlotMarkup("voucher", voucher.reference, { variant: "voucher", label: "Gutschein-QR-Code im Vollbild anzeigen" })}
          <div><strong>QR-Code</strong><small>Öffnet den sichtbaren Gutschein auf einem zweiten Gerät.</small></div>
        </div>
        <p class="voucher-local-note">Der Kundenlink trägt ausschließlich die sichtbaren, datensparsamen Gutscheininhalte im QR. Er lädt keine lokalen Verwaltungsdaten.</p>
      </section>

      <section class="voucher-facts">
        <div><span>Status</span><strong class="voucher-status ${voucherStatusClass(voucher)}">${escapeHtml(voucherStatusLabel(voucher))}</strong></div>
        <div class="voucher-balance ${isVoucherOpen(voucher) ? "" : "is-unavailable"}"><span>Aktueller Restwert</span><strong>${formatCurrency(voucher.currentValue)}</strong></div>
        <div><span>Ursprünglicher Wert</span><strong>${formatCurrency(voucher.issuedValue)}</strong></div>
        <div><span>Verkauft am</span><strong>${escapeHtml(formatGermanDateTime({ date: voucher.soldAt, time: voucher.soldTime, iso: voucher.soldAtIso || voucher.createdAt }))}</strong></div>
        <div><span>Zahlungsart beim Verkauf</span><strong>${escapeHtml(voucher.payment || "Nicht angegeben")}</strong></div>
        ${voucher.contextSnapshot?.businessArea ? `<div><span>Geschäftsbereich beim Verkauf</span><strong>${escapeHtml(voucher.contextSnapshot.businessArea.label)}</strong></div>` : ""}
        ${voucher.saleReceipt?.number ? `<div><span>Verkaufsbeleg</span>${saleReceipt ? `<button type="button" data-open-receipt="${escapeHtml(saleReceipt.id)}">${escapeHtml(saleReceipt.number)} · Verkaufsbeleg öffnen</button>` : `<strong>${escapeHtml(voucher.saleReceipt.number)}</strong>`}</div>` : ""}
        ${voucher.customer ? `<div><span>Zugeordneter Kunde</span><strong>${escapeHtml(voucher.customer.name)}</strong></div>` : ""}
        ${voucher.displayName ? `<div><span>Name auf dem Gutschein</span><strong>${escapeHtml(voucher.displayName)}</strong></div>` : ""}
      </section>

      <section class="voucher-parties" aria-labelledby="voucherPartiesTitle">
        <div class="voucher-section-title"><h2 id="voucherPartiesTitle">Ausstellung und Einlöseort</h2><span>Stand bei Verkauf</span></div>
        <div class="voucher-party-card">
          <span>Aussteller</span>
          ${voucherBrandingName ? `<em class="document-visible-name">${escapeHtml(voucherBrandingName)}</em>` : ""}
          ${companyIdentityMarkup(presentation.issuer, "small")}
          <small>${escapeHtml(presentation.issuer.street)}</small>
          <small>${escapeHtml(addressCityLine(presentation.issuer))}</small>
        </div>
        <div class="voucher-party-card is-redemption-location">
          <span>Einlösbar bei</span>
          <strong>${escapeHtml(presentation.redemptionLocation.name || "Leistungsort")}</strong>
          <small>${escapeHtml(presentation.redemptionLocation.street)}</small>
          <small>${escapeHtml(addressCityLine(presentation.redemptionLocation))}</small>
          ${presentation.redemptionLocation.voucherNote ? `<small>${escapeHtml(presentation.redemptionLocation.voucherNote)}</small>` : ""}
        </div>
      </section>

      ${renderVoucherHistory(voucher)}

      ${canCancelSale ? `<details class="settings-form-card"><summary>Unbenutzten Gutscheinverkauf stornieren</summary>
        <form id="voucherSaleCancellationForm" data-reference="${escapeHtml(voucher.reference)}" data-operation-id="voucher_cancel_${crypto.randomUUID()}">
          <p>Vollständige Rückzahlung: <strong>${formatCurrency(voucher.issuedValue)}</strong>. FRECKA führt keine Auszahlung aus. Fehlbuchungen ohne Geldfluss können hier nicht bearbeitet werden.</p>
          <label class="setting-field"><span>Tatsächliches Rückzahlungsdatum</span><input name="refundDate" type="date" min="${escapeHtml(new Date(saleReceipt.completedAt).toLocaleDateString("sv-SE"))}" max="${today}" value="${today}" required></label>
          <label class="setting-field"><span>Tatsächlicher Zahlungsweg der Rückzahlung</span><select name="refundMethod" required><option value="">Bitte auswählen</option>${receiptPaymentChoices(saleReceipt).map(choice => `<option value="${escapeHtml(choice.id)}">${escapeHtml(choice.title)}</option>`).join("")}</select></label>
          <label class="company-location-toggle"><input name="refundConfirmed" type="checkbox" required><span>Der vollständige Betrag wurde bereits tatsächlich zurückgezahlt.</span></label>
          <p data-cancellation-error role="alert" hidden></p>
          <button class="button button-danger-outline" type="submit">Rückzahlung bestätigen und Verkauf stornieren</button>
        </form></details>` : ""}

      <section class="voucher-detail-actions" aria-label="Gutscheinaktionen">
        <button class="button button-primary" type="button" data-route="voucher-preview">Gutschein anzeigen</button>
        ${documentOutputActionsMarkup("voucher", voucher.reference)}
      </section>
    </section>`;
    hydratePublicQrSlots();
    prewarmDocumentOutput("voucher", voucher.reference);
  }

  async function renderVoucherPreview() {
    const voucher = voucherByReference(state.voucherDetailReference);
    if (!voucher) {
      navigate("vouchers", false);
      return;
    }
    const renderToken = ++voucherPreviewRenderToken;
    const expectedReference = voucher.reference;
    const previewIsCurrent = () => renderToken === voucherPreviewRenderToken
      && state.route === "voucher-preview"
      && state.voucherDetailReference === expectedReference;
    mainContent.innerHTML = `<section class="document-preparing" aria-live="polite"><span class="persistence-loading-spinner" aria-hidden="true"></span><strong>Gutschein wird vorbereitet …</strong></section>`;
    let model;
    let publicKey = "";
    let publicPreviewNotice = "";
    try {
      const prepared = await ensurePublicDocument("voucher", voucher.reference);
      if (!previewIsCurrent()) return;
      model = prepared.model;
      publicKey = prepared.key;
    } catch (error) {
      if (!previewIsCurrent()) return;
      try {
        model = modelWithoutCustomerQr("voucher", voucher);
        publicPreviewNotice = error?.userMessage || "Der öffentliche QR-Code ist für diesen Gutschein nicht verfügbar. PDF und Teilen bleiben möglich.";
      } catch (modelError) {
        if (!previewIsCurrent()) return;
        mainContent.innerHTML = `<section class="flow-page page-enter"><div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-route="voucher-detail"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">Dokument</p><h1 class="flow-title">Gutschein nicht darstellbar</h1><p class="page-copy" role="alert">${escapeHtml(modelError?.userMessage || "Die Gutscheinvorschau konnte nicht erstellt werden.")}</p></div></section>`;
        return;
      }
    }
    if (!previewIsCurrent()) return;
    mainContent.innerHTML = `<section class="flow-page voucher-preview-page page-enter">
      <div class="flow-head compact-flow-head voucher-preview-controls">
        <button class="button button-back" type="button" data-route="voucher-detail"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Dokumentvorschau · Version 1.0</p>
        <h1 class="flow-title">Gutschein anzeigen</h1>
        <p class="page-copy">Diese Darstellung ist die gemeinsame Grundlage für Bildschirmansicht und PDF.</p>
      </div>

      ${state.voucherNotice ? `<div class="voucher-notice voucher-preview-controls" role="status">${escapeHtml(state.voucherNotice)}</div>` : ""}
      ${publicPreviewNotice ? `<div class="voucher-notice voucher-preview-controls" role="status">${escapeHtml(publicPreviewNotice)}</div>` : ""}

      ${documentView.renderVoucher(model, { qrKey: publicKey })}

      <p class="prototype-note voucher-preview-controls">Der QR-Code trägt ausschließlich den sichtbaren Gutscheininhalt im Linkfragment und funktioniert ohne zentrale Belegablage.</p>
      ${documentOutputActionsMarkup("voucher", voucher.reference)}
    </section>`;
    prewarmDocumentOutput("voucher", voucher.reference);
  }

  const helpTopics = {
    company: ["Unternehmensdaten", ["Diese Angaben erscheinen auf neuen Belegen und Gutscheinen.", "Pflichtangaben sollten vor dem ersten echten Beleg vollständig geprüft werden.", "Änderungen werden lokal auf diesem Gerät gespeichert."]],
    location: ["Leistungsorte", ["Leistungsorte beschreiben, wo deine Leistungen tatsächlich erbracht werden.", "Die Unternehmensanschrift bleibt unabhängig davon bestehen."]],
    taxes: ["Steuerstatus", ["Wähle den Status, der für dein Unternehmen fachlich bestätigt wurde.", "FRECKA nimmt keine steuerliche Bewertung vor.", "Unsichere Angaben solltest du mit Steuerberatung oder Finanzamt klären."]],
    business: ["Geschäftsbereiche", ["Geschäftsbereiche trennen unterschiedliche Angebote innerhalb derselben Instanz.", "Mindestens ein Bereich muss aktiv und als Standard gewählt sein.", "Sie sind keine Filialen und besitzen keine eigene Rechteverwaltung."]],
    payments: ["Zahlungsarten", ["Aktive Zahlungsarten erscheinen beim Belegabschluss.", "Mindestens eine normale Zahlungsart muss aktiv bleiben.", "Es besteht keine Verbindung zu Zahlungsanbietern."]],
    openPayments: ["Offene Zahlungen", ["Offene Zahlungen sind nur für Ausnahmefälle gedacht, wenn ein Kunde später bezahlt.", "FRECKA ersetzt keine Buchhaltung und überwacht keine Bankkonten.", "Teilzahlungen und Mahnungen werden nicht verwaltet."]],
    receiptTexts: ["Belegtexte", ["Dankes- und Fußtext sind freiwillig.", "Sie werden als Momentaufnahme in neue Belege übernommen.", "Bereits erstellte Belege ändern sich nicht rückwirkend."]],
    backup: ["Sicherung & Wiederherstellung", ["Die Sicherungsdatei enthält alle lokalen FRECKA-Daten dieses Betriebs.", "Sie wird vor dem Speichern mit deinem Sicherungskennwort verschlüsselt.", "Ohne dieses Kennwort kann die Sicherung nicht wiederhergestellt werden.", "FRECKA speichert weder Datei noch Sicherungskennwort zentral."]],
    export: ["Export", ["Der Datenexport (CSV) enthält Daten des aktuell ausgewählten Unternehmens für den gewählten Zeitraum und Geschäftsbereich.", "Zugeordnete Kundendaten können optional einbezogen werden.", "Er ist kein Backup und kein installationsweiter Gesamtexport.", "Die Dateien werden auf diesem Gerät erstellt und nicht an FRECKA übertragen."]],
    update: ["Update", ["Updates ersetzen ausschließlich Programmcode.", "Geschäftsdaten bleiben lokal auf dem Endgerät.", "Die Synology ist nur als späterer Update-Server vorgesehen."]],
    tse: ["TSE", ["Eine TSE ist derzeit nicht eingerichtet oder verbunden.", "Ob dein Betrieb eine TSE benötigt, hängt vom konkreten Einsatz ab.", "Kläre die Anforderungen mit deiner Steuerberatung oder dem Finanzamt.", "Als vorgesehener Anbieter ist fiskaly SIGN DE hinterlegt; FRECKA stellt noch keine Verbindung her."]]
  };

  const businessTemplateEntries = () => Object.entries(data.businessTemplates);

  function helpButton(topic, label) {
    return `<button class="context-help" type="button" data-help="${escapeHtml(topic)}" aria-label="Hilfe zu ${escapeHtml(label)}">ⓘ</button>`;
  }

  function cardTitle(title, helpTopic) {
    return `<div class="settings-card-title"><h2>${escapeHtml(title)}</h2>${helpButton(helpTopic, title)}</div>`;
  }

  function openBottomSheet(title, content, modifier = "", returnFocus = document.activeElement) {
    bottomSheetReturnFocus = returnFocus instanceof HTMLElement ? returnFocus : null;
    bottomSheetTitle.textContent = title;
    bottomSheetContent.innerHTML = content;
    bottomSheet.className = `bottom-sheet ${modifier}`.trim();
    bottomSheetBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    bottomSheetClose.focus();
  }

  function closeBottomSheet() {
    setupLeaveAction = null;
    const returnFocus = bottomSheetReturnFocus;
    bottomSheetBackdrop.hidden = true;
    bottomSheet.className = "bottom-sheet";
    bottomSheetContent.innerHTML = "";
    document.body.style.overflow = "";
    contextSwitcher?.setAttribute("aria-expanded", "false");
    bottomSheetReturnFocus = null;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }

  function openContextHelp(topic) {
    const [title, sentences] = helpTopics[topic] || ["Hilfe", ["Für diesen Bereich ist noch keine Hilfe hinterlegt."]];
    openBottomSheet(title, `<div class="context-help-copy">${sentences.slice(0, 5).map(sentence => `<p>${escapeHtml(sentence)}</p>`).join("")}</div>`);
  }

  function openPaymentCapture(receipt) {
    if (!receipt || persistence.receiptOutstandingCents(receipt, data.receipts) <= 0) return;
    state.paymentCaptureReceiptId = receipt.id;
    openBottomSheet("Zahlung erfassen", `<div class="payment-capture-sheet">
      <p><strong>${escapeHtml(receipt.number)}</strong><span>${escapeHtml(receiptCustomerLabel(receipt))} · ${formatCurrency(persistence.receiptOutstandingCents(receipt, data.receipts) / 100)}</span></p>
      <div role="group" aria-label="Tatsächliche Zahlungsart">
        ${receiptPaymentChoices(receipt).map(choice => `<button type="button" data-payment-capture-method="${escapeHtml(choice.id)}"><span aria-hidden="true">${escapeHtml(choice.icon)}</span><strong>${escapeHtml(choice.title)}</strong></button>`).join("")}
      </div>
      <small>Der vollständige Betrag wird als bezahlt markiert. Teilzahlungen und automatische Bankprüfungen sind nicht enthalten.</small>
    </div>`);
  }

  async function recordOpenPayment(methodId) {
    const receipt = receiptById(state.paymentCaptureReceiptId);
    const method = receiptPaymentChoices(receipt).find(choice => choice.id === methodId);
    if (!receipt || receipt.type !== "receipt" || receipt.paymentStatus !== "open" || !method) return false;
    const now = new Date();
    const date = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(now);
    const time = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" }).format(now);
    pendingSettingsWrites += 1;
    setSettingsWritePending(true);
    try {
      if (!state.receiptsReadyForWrites || !persistence?.recordReceiptPayment || !persistence?.snapshotReceipts) {
        throw Object.assign(new Error("Die Belegpersistenz ist nicht verfügbar."), {
          code: "PERSISTENCE_UNAVAILABLE",
          userMessage: "Die Zahlung konnte nicht sicher lokal gespeichert werden."
        });
      }
      const result = await persistence.recordReceiptPayment(receipt.id, {
        paymentChoiceId: method.id,
        recordedAt: now.toISOString(),
        date,
        time,
        displayDate: `${date} · ${time}`,
        paymentMethod: method.title,
        amountCents: persistence.receiptOutstandingCents(receipt, data.receipts),
        detail: `${method.title} · ${formatCurrency(persistence.receiptOutstandingCents(receipt, data.receipts) / 100)}`
      }, persistence.snapshotReceipts(data, persistence.tenantId));
      applyReceiptsRecord(result.record);
      return result.recorded === true;
    } catch (error) {
      logPersistenceError("Offene Zahlung speichern fehlgeschlagen", error);
      state.successNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error, "Die Zahlung konnte nicht lokal gespeichert werden.")}`;
      return false;
    } finally {
      pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
      if (!pendingSettingsWrites) setSettingsWritePending(false);
    }
  }

  function openBusinessTemplatePicker() {
    openBottomSheet("Welchen Geschäftsbereich möchtest du anlegen?", `<div class="template-choice-list">
      <button type="button" data-template-choice="custom"><strong>Eigenen Geschäftsbereich erstellen</strong><small>Mit einem leeren Bereich beginnen</small></button>
      ${businessTemplateEntries().map(([key, template]) => `<button type="button" data-template-choice="${escapeHtml(key)}"><strong>${escapeHtml(template.label)}</strong><small>Starterdaten vor Verwendung ansehen</small></button>`).join("")}
    </div>`, "business-template-sheet");
  }

  function openBusinessTemplateConfirmation(templateKey, previewVisible = false) {
    const template = data.businessTemplates[templateKey];
    if (!template) return;
    state.pendingBusinessTemplate = templateKey;
    openBottomSheet(template.label, `<div class="template-confirmation">
      <p>Für diesen Geschäftsbereich stehen vorbereitete Kategorien und Leistungen bereit.</p>
      ${previewVisible ? `<div class="template-data-preview">
        <section><strong>Kategorien</strong><p>${template.categories.map(([, name]) => escapeHtml(name)).join(" · ")}</p></section>
        <section><strong>Leistungen</strong><p>${template.services.map(([, name]) => escapeHtml(name)).join(" · ")}</p></section>
        <section><strong>Produkte</strong><p>${template.products.length ? template.products.map(([, name]) => escapeHtml(name)).join(" · ") : "Keine Starterprodukte"}</p></section>
        <small>Bitte nach dem Import Preise und vorgeschlagene Steuersätze prüfen. Alle Einträge bleiben bearbeitbar und deaktivierbar.</small>
      </div>` : ""}
      ${previewVisible ? "" : `<button class="button button-secondary" type="button" data-action="template-preview">Vorlage ansehen</button>`}
      <button class="button button-primary" type="button" data-action="template-use">Vorlage verwenden</button>
      <button class="button button-ghost" type="button" data-action="template-empty">Ohne Vorlage starten</button>
    </div>`, "business-template-sheet");
  }

  function importBusinessTemplate(areaId, templateKey) {
    const template = data.businessTemplates[templateKey];
    if (!template) return { categoriesAdded: 0, itemsAdded: 0 };
    const now = new Date().toISOString();
    let categoriesAdded = 0;
    let itemsAdded = 0;
    const categoryIds = new Map();
    template.categories.forEach(([key, name, type], index) => {
      const id = `tpl-${areaId}-cat-${key}`;
      categoryIds.set(key, id);
      if (data.categories.some(category => category.id === id)) return;
      data.categories.push({ id, businessAreaId: areaId, name, type, active: true, sortOrder: (index + 1) * 10, source: "template", createdAt: now, updatedAt: now });
      categoriesAdded += 1;
    });
    const entries = catalogEntries(areaId);
    const importItems = (items, type, offset) => items.forEach(([key, name, categoryKey], index) => {
      const id = `tpl-${areaId}-${type}-${key}`;
      if (entries.some(item => item.id === id)) return;
      entries.push({
        id,
        type,
        businessAreaId: areaId,
        categoryId: categoryIds.get(categoryKey) || null,
        name,
        title: name,
        priceCents: 0,
        price: 0,
        taxRate: Number(data.taxSettings.defaultRate ?? 19),
        active: true,
        favorite: index < 2,
        sortOrder: offset + (index + 1) * 10,
        source: "template",
        needsReview: true,
        priceConfirmed: false,
        taxRateConfirmed: false,
        description: "",
        sku: type === "product" ? "" : undefined,
        unit: type === "product" ? "Stück" : undefined,
        quantityAdjustable: type === "product",
        icon: type === "product" ? "▣" : "✦",
        createdAt: now,
        updatedAt: now
      });
      itemsAdded += 1;
    });
    importItems(template.services, "service", 0);
    importItems(template.products, "product", 1000);
    data.templateImportStatus[areaId] = {
      templateKey,
      importedAt: data.templateImportStatus[areaId]?.importedAt || now,
      lastCheckedAt: now,
      version: data.templateImportStatus[areaId]?.version || 1,
      status: "needs-review"
    };
    syncTemplateImportStatus(areaId);
    return { categoriesAdded, itemsAdded };
  }

  function catalogReviewCount(areaId) {
    return catalogEntries(areaId).filter(item => ["service", "product"].includes(item.type) && item.active !== false && item.needsReview).length;
  }

  function syncTemplateImportStatus(areaId) {
    const status = data.templateImportStatus[areaId];
    if (!status) return;
    status.needsReviewCount = catalogReviewCount(areaId);
    status.status = status.needsReviewCount ? "needs-review" : "ready";
    status.lastCheckedAt = new Date().toISOString();
    status.version = Number.isInteger(status.version) && status.version > 0 ? status.version : 1;
    status.categoryIds = data.categories.filter(category => category.businessAreaId === areaId && category.source === "template").map(category => category.id);
    status.itemIds = catalogEntries(areaId).filter(item => ["service", "product"].includes(item.type) && item.source === "template").map(item => item.id);
  }

  function openTemplateImportSuccess(areaId) {
    const fromSetup = state.route === "setup-wizard";
    state.catalogManagerAreaId = areaId;
    state.catalogManagerReturnRoute = fromSetup ? "setup-wizard" : "settings-business-areas";
    const message = fromSetup
      ? "Die Vorlage wurde übernommen. Bitte prüfe anschließend Leistungen, Produkte, Preise und Steuersätze."
      : "Vorlage wurde angelegt. Bitte prüfe jetzt Leistungen, Produkte, Preise und Steuersätze.";
    openBottomSheet("Vorlage angelegt", `<div class="template-import-success"><p>${escapeHtml(message)}</p><button class="button button-primary" type="button" data-action="template-edit-catalog">Leistungen und Preise prüfen</button><button class="button button-secondary" type="button" data-action="template-later">Später</button></div>`);
  }

  async function addBusinessArea(label, templateKey = null) {
    if (pendingSettingsWrites) return false;
    const previousSettings = cloneSettingsValue(currentSettingsRecord);
    const previousCatalog = cloneSettingsValue({
      catalog: data.catalog, categories: data.categories,
      templateImportStatus: data.templateImportStatus
    });
    const previousArea = state.activeBusinessArea;
    const id = `area-${crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
    const initialLocation = data.serviceLocations.find(serviceLocationAvailable) ?? null;
    if (initialLocation && !initialLocation.businessAreaIds.includes(id)) initialLocation.businessAreaIds.push(id);
    data.businessAreas.push({ id, companyId: data.companySettings.activeCompanyId, label, visibleName: "", logoMode: "company", logo: null, active: true, isDefault: false, defaultServiceLocationId: initialLocation?.id ?? null, features: { prescriptionDocumentation: false } });
    data.catalog[id] = [];
    const importResult = templateKey ? importBusinessTemplate(id, templateKey) : null;
    const message = importResult
      ? `${label} wurde mit ${importResult.itemsAdded} Startereinträgen angelegt. Preise und Steuersätze müssen noch geprüft werden.`
      : `${label} wurde ohne Vorlage angelegt. Name und Standard können jetzt angepasst werden.`;
    try {
      // Both records commit together; a catalog failure aborts settings as well.
      await persistCurrentSettings(true);
    } catch (error) {
      applySettingsRecord(previousSettings);
      replaceSettingsArray(data.categories, previousCatalog.categories);
      Object.keys(data.catalog).forEach(key => { delete data.catalog[key]; });
      Object.assign(data.catalog, previousCatalog.catalog);
      Object.keys(data.templateImportStatus).forEach(key => { delete data.templateImportStatus[key]; });
      Object.assign(data.templateImportStatus, previousCatalog.templateImportStatus);
      state.activeBusinessArea = previousArea;
      const errorMessage = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)}`;
      state.setupNotice = state.route === "setup-wizard" ? errorMessage : state.setupNotice;
      state.businessAreaSettingsNotice = errorMessage;
      if (!bottomSheetBackdrop.hidden) {
        let notice = bottomSheetContent.querySelector(".settings-save-notice");
        if (!notice) {
          notice = document.createElement("p");
          notice.className = "settings-save-notice is-error";
          notice.setAttribute("role", "alert");
          bottomSheetContent.prepend(notice);
        }
        notice.textContent = errorMessage;
      } else if (state.route === "setup-wizard") {
        renderSetupWizard();
      } else {
        renderBusinessAreaSettings();
      }
      return false;
    }
    if (state.route === "setup-wizard") {
      state.setupNotice = "";
      state.businessAreaSettingsNotice = message;
      if (templateKey) openTemplateImportSuccess(id);
      else { closeBottomSheet(); renderSetupWizard(); }
    } else {
      state.businessAreaSettingsNotice = message;
      if (templateKey) openTemplateImportSuccess(id);
      else { closeBottomSheet(); renderBusinessAreaSettings(); }
    }
    return true;
  }

  const settingsSections = [
    { id: "settings-company", icon: "▣", title: "Unternehmen", note: "Rechtliche Angaben, Kontakt und Logo", available: true },
    { id: "settings-user", icon: "◎", title: "Benutzer", note: "Benutzerprofil und Grundeinstellungen verwalten", available: true },
    { id: "settings-license", icon: "✓", title: "Lizenz & Gerät", note: "Lizenz und aktuell zugeordnetes Gerät", available: true },
    { id: "settings-location", icon: "⌖", title: "Leistungsorte", note: "Orte, Zuordnungen und Standards", available: true },
    { id: "settings-operations", icon: "%", title: "Betrieb", note: "Zahlungsarten, Steuern und Belegvorgaben", available: true },
    { id: "settings-vouchers", icon: "◇", title: "Gutscheine", note: "Gültigkeit und steuerliche Einrichtung vorbereiten", available: true },
    { id: "settings-business-areas", icon: "◇", title: "Geschäftsbereiche", note: "Fachbereiche, Branding und Leistungsorte", available: true },
    { id: "settings-catalog", icon: "≡", title: "Leistungen & Produkte", note: "Katalog je Geschäftsbereich verwalten", available: true },
    { id: "settings-help", icon: "?", title: "Hilfe & Lernen", note: "Erste Schritte und häufige Fragen", available: true },
    { id: "settings-backup", icon: "↥", title: "Sicherung & Wiederherstellung", note: "Verschlüsselte Gesamtsicherung erstellen oder einspielen", available: true },
    { id: "settings-export", icon: "⇥", title: "Export", note: "Steuerberater-ZIP und Datenexport (CSV)", available: true },
    { id: "settings-update", icon: "↻", title: "Update", note: "Version prüfen und kontrolliert installieren", available: true },
    { id: "settings-tse", icon: "T", title: "TSE-Vorbereitung", note: "Optional · fiskaly SIGN DE · nicht verbunden", available: true }
  ];

  const setupSteps = [
    "Willkommen", "Unternehmensdaten", "Leistungsort", "Steuerstatus", "Belegnummer",
    "Zahlungsarten", "Geschäftsbereich", "Belegtexte", "TSE-Hinweis", "Zusammenfassung",
    "Testbeleg", "Fertig"
  ];

  function setupStartHint() {
    return `<section class="setup-start-hint"><span class="setup-start-icon" aria-hidden="true">✓</span><div><strong>In etwa fünf Minuten ist FRECKA einsatzbereit.</strong><p>Wir richten gemeinsam alles ein. Du kannst jederzeit unterbrechen und später weitermachen.</p></div><button class="button button-primary" type="button" data-action="setup-start">Jetzt einrichten</button><button class="button button-ghost" type="button" data-action="setup-later">Später</button></section>`;
  }

  const companyFieldLimits = Object.freeze({
    name: 160, owner: 160, contactPerson: 160, street: 160, houseNumber: 24,
    zip: 16, city: 100, country: 80, phone: 50, email: 254, website: 2048,
    taxNumber: 50, vatId: 32
  });
  const companyFieldLabels = Object.freeze({
    name: "die Geschäftsbezeichnung", owner: "Unternehmer/in", contactPerson: "den Ansprechpartner",
    street: "die Straße", houseNumber: "die Hausnummer", zip: "die PLZ", city: "den Ort",
    country: "das Land", phone: "die Telefonnummer", email: "die E-Mail-Adresse",
    website: "die Website-Adresse", taxNumber: "die Steuernummer", vatId: "die USt-IdNr."
  });

  function companyFormValue(formData, name, fallback = "") {
    return formData.has(name) ? String(formData.get(name) || "").trim() : String(fallback || "").trim();
  }

  function normalizeCompanyWebsite(value) {
    const submitted = String(value || "").trim();
    if (!submitted) return { value: "" };
    try {
      const parsed = new URL(/^[a-z][a-z0-9+.-]*:/i.test(submitted) ? submitted : `https://${submitted}`);
      if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || !parsed.hostname) {
        return { error: "Bitte eine gültige Website-Adresse angeben." };
      }
      return { value: parsed.href };
    } catch (error) {
      return { error: "Bitte eine gültige Website-Adresse angeben." };
    }
  }

  function normalizeSubmittedProfileCode(value) {
    try {
      return { value: persistence.normalizeReceiptProfileCode(value) };
    } catch (error) {
      return { error: persistenceErrorMessage(error, "Bitte ein gültiges Belegkürzel angeben.") };
    }
  }

  function activeProfileRecord() {
    return currentSettingsRecord
      ? persistence.companyProfileById(currentSettingsRecord, activeCompanyId())
      : null;
  }

  function applyCompanyForm(formData) {
    const candidate = {
      name: companyFormValue(formData, "name", data.company.name),
      owner: companyFormValue(formData, "owner", data.company.owner),
      contactPerson: companyFormValue(formData, "contactPerson", data.company.contactPerson),
      street: companyFormValue(formData, "street", data.company.street),
      houseNumber: companyFormValue(formData, "houseNumber", data.company.houseNumber),
      zip: companyFormValue(formData, "zip", data.company.zip),
      city: companyFormValue(formData, "city", data.company.city),
      country: companyFormValue(formData, "country", data.company.country || "Deutschland") || "Deutschland",
      phone: companyFormValue(formData, "phone", data.company.phone),
      email: companyFormValue(formData, "email", data.company.email),
      website: companyFormValue(formData, "website", data.company.website),
      taxNumber: companyFormValue(formData, "taxNumber", data.company.taxNumber),
      vatId: companyFormValue(formData, "vatId", data.company.vatId)
    };
    if (!candidate.owner) return { error: "Bitte Unternehmer/in angeben.", changed: false };
    if (!candidate.street || !candidate.zip || !candidate.city || !candidate.country) {
      return { error: "Bitte die vollständige Unternehmensanschrift angeben.", changed: false };
    }
    const legacyCombinedStreetUnchanged = !String(data.company.houseNumber || "").trim()
      && candidate.street === String(data.company.street || "").trim();
    if (!candidate.houseNumber && !legacyCombinedStreetUnchanged) {
      return { error: "Bitte die Hausnummer separat angeben.", changed: false };
    }
    const oversizedField = Object.entries(companyFieldLimits).find(([name, limit]) => candidate[name].length > limit);
    if (oversizedField) return { error: `Bitte ${companyFieldLabels[oversizedField[0]]} auf maximal ${oversizedField[1]} Zeichen kürzen.`, changed: false };
    if (candidate.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate.email)) {
      return { error: "Bitte eine gültige E-Mail-Adresse angeben.", changed: false };
    }
    const website = normalizeCompanyWebsite(candidate.website);
    if (website.error) return { error: website.error, changed: false };
    candidate.website = website.value;
    const requestedCompanyLocationUse = formData.has("_companySettingsForm")
      ? formData.get("useAsServiceLocation") === "on"
      : formData.has("useAsServiceLocation")
        ? true
        : data.company.useAsServiceLocation !== false;
    const uncoveredArea = uncoveredBusinessAreaForCompanyLocationChoice(requestedCompanyLocationUse);
    if (!requestedCompanyLocationUse && uncoveredArea) {
      return { error: `Bitte zuerst einen eigenen aktiven Leistungsort für ${uncoveredArea.label} zuordnen.`, changed: false };
    }
    const identity = companyIdentityValue(candidate);
    candidate.name = identity.name;
    candidate.owner = identity.owner;
    candidate.useAsServiceLocation = requestedCompanyLocationUse;
    const profile = activeProfileRecord();
    const submittedCode = formData.has("profileCode") ? String(formData.get("profileCode") || "").trim() : "";
    let normalizedCode = profile?.receiptSettings?.numbering?.profileCode || null;
    if (formData.has("profileCode") && (submittedCode || profile?.receiptSettings?.numbering?.mode === "profile")) {
      const codeResult = normalizeSubmittedProfileCode(submittedCode);
      if (codeResult.error) return { error: codeResult.error, changed: false };
      normalizedCode = codeResult.value;
      const duplicate = currentSettingsRecord?.companies?.some(entry => (
        entry.id !== activeCompanyId() && entry.receiptSettings?.numbering?.profileCode === normalizedCode
      ));
      if (duplicate) return { error: "Dieses Belegkürzel wird bereits von einem anderen Unternehmen verwendet.", changed: false };
    }
    const codeChanged = Boolean(profile) && (
      profile.receiptSettings.numbering.mode !== (normalizedCode ? "profile" : "legacy")
      || profile.receiptSettings.numbering.profileCode !== normalizedCode
    );
    const changed = codeChanged || Object.entries(candidate).some(([key, value]) => data.company[key] !== value);
    if (!changed) return { error: "", changed: false };
    Object.assign(data.company, candidate, { updatedAt: new Date().toISOString() });
    if (codeChanged) {
      data.receiptSettings.numbering.mode = "profile";
      data.receiptSettings.numbering.profileCode = normalizedCode;
    }
    repairBusinessAreaLocationDefaults();
    companyName.textContent = companyDisplayName(data.company);
    return { error: "", changed: true };
  }

  function applyServiceLocationForm(formData, validate = true) {
    const existingId = String(formData.get("locationId") || state.serviceLocationEditingId || "");
    const existing = existingId === "new"
      ? { id: "new", name: "", addressMode: data.company.useAsServiceLocation !== false ? "company" : "own", street: "", houseNumber: "", zip: "", city: "", phone: "", voucherNote: "", taxNumber: "", active: true, businessAreaIds: [state.activeBusinessArea].filter(Boolean) }
      : data.serviceLocations.find(location => location.id === existingId) ?? currentServiceLocation();
    const editorForm = formData.get("_locationEditor") === "true";
    const rawMode = String(formData.get("addressMode") || formData.get("mode") || existing.addressMode || "company");
    const addressMode = rawMode === "own" || rawMode === "alternate" ? "own" : "company";
    const submittedAreaIds = formData.getAll("businessAreaIds").map(String);
    const businessAreaIds = editorForm ? submittedAreaIds : (submittedAreaIds.length ? submittedAreaIds : [...(existing.businessAreaIds || [])]);
    const activeAreaIds = new Set(data.businessAreas.map(area => area.id));
    if (existing.companyId && existing.companyId !== activeCompanyId()) return "Der Leistungsort gehört zu einem anderen Unternehmensprofil.";
    if (businessAreaIds.some(areaId => !activeAreaIds.has(areaId))) return "Ein Leistungsort darf nur Geschäftsbereichen desselben Unternehmens zugeordnet werden.";
    const location = {
      id: existingId && existingId !== "new" ? existingId : `location-${Date.now()}`,
      companyId: activeCompanyId(),
      name: String(formData.get("name") || existing.name || "").trim(),
      addressMode,
      street: addressMode === "own" ? String(formData.get("street") || "").trim() : "",
      houseNumber: addressMode === "own" ? String(formData.get("houseNumber") || "").trim() : "",
      zip: addressMode === "own" ? String(formData.get("zip") || "").trim() : "",
      city: addressMode === "own" ? String(formData.get("city") || "").trim() : "",
      phone: String(formData.get("phone") || "").trim(),
      voucherNote: String(formData.get("voucherNote") || "").trim(),
      taxNumber: String(formData.has("taxNumber") ? formData.get("taxNumber") || "" : existing.taxNumber || "").trim(),
      active: editorForm ? formData.get("active") === "on" : existing.active !== false,
      businessAreaIds
    };
    if (validate && !location.name) return "Bitte eine Bezeichnung für den Leistungsort eingeben.";
    if (validate && addressMode === "company" && data.company.useAsServiceLocation === false) return "Bitte die Nutzung der Unternehmensanschrift aktivieren oder eine eigene Adresse eingeben.";
    if (validate && addressMode === "own" && [location.street, location.houseNumber, location.zip, location.city].some(value => !value)) return "Bitte die eigene Adresse vollständig eingeben.";
    if (validate && location.taxNumber.length > 50) return "Bitte die abweichende Steuernummer auf höchstens 50 Zeichen kürzen.";
    if (validate && !businessAreaIds.length) return "Bitte mindestens einen Geschäftsbereich zuordnen.";

    const nextLocations = data.serviceLocations.filter(entry => entry.id !== location.id);
    nextLocations.push(location);
    const uncoveredArea = activeBusinessAreas().find(area => !nextLocations.some(entry =>
      entry.businessAreaIds.includes(area.id)
      && entry.active !== false
      && (entry.addressMode !== "company" || data.company.useAsServiceLocation !== false)
    ));
    if (validate && uncoveredArea) return `Für ${uncoveredArea.label} muss mindestens ein aktiver Leistungsort verfügbar bleiben.`;

    const locationIndex = data.serviceLocations.findIndex(entry => entry.id === location.id);
    if (locationIndex >= 0) data.serviceLocations.splice(locationIndex, 1, location);
    else data.serviceLocations.push(location);
    repairBusinessAreaLocationDefaults();
    return "";
  }

  function applyBusinessAreaForm(formData) {
    const activeIds = formData.getAll("activeBusinessArea").map(String);
    const submittedDefaultId = formData.has("defaultBusinessArea") ? String(formData.get("defaultBusinessArea") || "") : "";
    const currentDefaultId = defaultBusinessArea()?.id || "";
    const defaultId = submittedDefaultId || (activeIds.includes(currentDefaultId) ? currentDefaultId : activeIds[0] || "");
    const labels = new Map(data.businessAreas.map(area => [area.id, String(formData.get(`areaLabel:${area.id}`) || "").trim()]));
    if ([...labels.values()].some(label => !label)) return "Bitte für jeden Geschäftsbereich einen Namen eingeben.";
    if (!activeIds.length) return "Mindestens ein Geschäftsbereich muss aktiv bleiben.";
    if (!activeIds.includes(defaultId)) return "Bitte einen aktiven Geschäftsbereich als Standard festlegen.";
    const locationDefaults = new Map(data.businessAreas.map(area => {
      const fieldName = `defaultServiceLocation:${area.id}`;
      return [area.id, formData.has(fieldName) ? String(formData.get(fieldName) || "") : String(area.defaultServiceLocationId || "")];
    }));
    const invalidLocationArea = data.businessAreas.find(area => {
      if (!activeIds.includes(area.id)) return false;
      return !serviceLocationsForBusinessArea(area.id).some(location => location.id === locationDefaults.get(area.id));
    });
    if (invalidLocationArea) return `Bitte für ${labels.get(invalidLocationArea.id) || invalidLocationArea.label} einen zugeordneten Standard-Leistungsort wählen.`;
    data.businessAreas.forEach(area => {
      area.label = labels.get(area.id);
      area.active = activeIds.includes(area.id);
      area.isDefault = area.id === defaultId;
      area.defaultServiceLocationId = locationDefaults.get(area.id) || area.defaultServiceLocationId || null;
      if (formData.has("prescriptionFeaturesForm")) {
        area.features = { ...area.features, prescriptionDocumentation: formData.has(`prescriptions:${area.id}`) };
      }
      const visibleNameField = `areaVisibleName:${area.id}`;
      const logoModeField = `areaLogoMode:${area.id}`;
      if (formData.has(visibleNameField)) area.visibleName = String(formData.get(visibleNameField) || "").trim();
      if (formData.has(logoModeField)) {
        const logoMode = String(formData.get(logoModeField) || "company");
        area.logoMode = ["company", "custom", "none"].includes(logoMode) ? logoMode : "company";
      }
    });
    if (!state.cart.length || !activeIds.includes(state.activeBusinessArea)) state.activeBusinessArea = defaultId;
    refreshBusinessSwitcher();
    return "";
  }

  function setupActions(nextLabel = "Weiter") {
    return `<div class="setup-actions">
      ${state.setupStep > 1 ? `<button class="button button-secondary" type="button" data-setup-back>Zurück</button>` : ""}
      <button class="button button-primary" type="submit">${escapeHtml(nextLabel)}</button>
      <button class="setup-cancel" type="button" data-setup-cancel>Speichern &amp; unterbrechen</button>
    </div>`;
  }

  function setupBusinessAreaRows() {
    return data.businessAreas.map(area => {
      const status = catalogStatusSummary(area.id);
      const importedNeedsReview = data.templateImportStatus[area.id]?.status === "needs-review";
      return `<section class="business-area-row">
      <label class="setting-field"><span>Name</span><input name="areaLabel:${escapeHtml(area.id)}" value="${escapeHtml(area.label)}" required></label>
      <div class="business-area-controls">
        <label><input type="checkbox" name="activeBusinessArea" value="${escapeHtml(area.id)}" ${area.active !== false ? "checked" : ""}><span>Aktiv</span></label>
        <label><input type="radio" name="defaultBusinessArea" value="${escapeHtml(area.id)}" ${area.isDefault ? "checked" : ""}><span>Standard</span></label>
      </div>
      ${businessAreaServiceLocationField(area)}
      <div class="business-area-catalog-status ${status.ready ? "is-ready" : "needs-review"}"><strong>${status.ready ? "✓ Leistungen vollständig" : importedNeedsReview ? "⚠ Vorlage angelegt – Preise noch prüfen" : "⚠ Leistungen noch prüfen"}</strong><small>${status.reviewCount ? `${status.reviewCount} Preise oder Steuersätze sind unbestätigt.` : `${status.active} aktive Einträge im zentralen Katalog.`}</small><button type="button" data-setup-edit-catalog="${escapeHtml(area.id)}">Leistungen & Preise</button></div>
      ${importedNeedsReview ? `<p class="setup-template-guidance">Die Vorlage wurde übernommen.<br>Bitte prüfe anschließend Leistungen, Produkte, Preise und Steuersätze.</p>` : ""}
    </section>`;
    }).join("");
  }

  function businessAreaServiceLocationField(area) {
    const locations = serviceLocationsForBusinessArea(area.id);
    return `<label class="setting-field business-area-location-field"><span>Standard-Leistungsort</span><select name="defaultServiceLocation:${escapeHtml(area.id)}" ${area.active !== false ? "required" : ""}>
      ${locations.length ? locations.map(location => `<option value="${escapeHtml(location.id)}" ${area.defaultServiceLocationId === location.id ? "selected" : ""}>${escapeHtml(location.name)}</option>`).join("") : `<option value="">Kein zugeordneter Leistungsort</option>`}
    </select><small>Nur diesem Geschäftsbereich zugeordnete aktive Orte.</small></label>`;
  }

  function businessAreaBrandingFields(area) {
    const branding = brandingContextSnapshot(area.id);
    const location = serviceLocationForBusinessArea(area.id);
    const logoSource = branding.logo?.source || "none";
    const areaLogo = resolvedLogoForReference(area.logo);
    const brandingName = distinctBrandingName(branding, data.company);
    return `<section class="business-branding-card" data-business-branding="${escapeHtml(area.id)}">
      <div class="business-branding-title"><div><h3>Branding auf Dokumenten</h3><p>Gilt für neue Belege und Gutscheine dieses Geschäftsbereichs.</p></div><span>Live-Vorschau</span></div>
      <label class="setting-field full"><span>Sichtbare Geschäftsbezeichnung <small>optional</small></span><input name="areaVisibleName:${escapeHtml(area.id)}" maxlength="100" value="${escapeHtml(area.visibleName || "")}" placeholder="z. B. ${escapeHtml(area.label)} im Studio"></label>
      <fieldset class="business-logo-options"><legend>Logo</legend>
        <label><input type="radio" name="areaLogoMode:${escapeHtml(area.id)}" value="company" ${area.logoMode === "company" ? "checked" : ""}><span><strong>Unternehmenslogo verwenden</strong><small>Standard für diesen Geschäftsbereich</small></span></label>
        <label><input type="radio" name="areaLogoMode:${escapeHtml(area.id)}" value="custom" ${area.logoMode === "custom" ? "checked" : ""}><span><strong>Eigenes Logo verwenden</strong><small>Überschreibt das Unternehmenslogo</small></span></label>
        <label><input type="radio" name="areaLogoMode:${escapeHtml(area.id)}" value="none" ${area.logoMode === "none" ? "checked" : ""}><span><strong>Kein Logo anzeigen</strong><small>Dokumente bleiben ohne Logo</small></span></label>
      </fieldset>
      <div class="business-logo-upload" data-business-logo-upload ${area.logoMode === "custom" ? "" : "hidden"}>
        <div class="business-logo-thumbnail" data-business-logo-thumbnail>${areaLogo ? `<img src="${escapeHtml(areaLogo.dataUrl)}" alt="Aktuelles Logo für ${escapeHtml(area.label)}">` : `<span aria-hidden="true">Logo</span>`}</div>
        <div class="business-logo-upload-copy">
          <div class="business-logo-actions">
            <button class="button button-secondary" type="button" data-business-logo-select>${areaLogo ? "Logo ersetzen" : "Logo auswählen"}</button>
            <input class="logo-file-input" type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" data-business-logo-input aria-label="Logo für ${escapeHtml(area.label)} auswählen">
            <button class="button button-ghost" type="button" data-business-logo-remove ${areaLogo ? "" : "hidden"}>Logo entfernen</button>
          </div>
          <small data-business-logo-status>${areaLogo ? `${escapeHtml(areaLogo.fileName)} · ${Math.max(1, Math.round(areaLogo.size / 1024))} KB` : resolvedLogoForReference(data.company.logo) ? "Kein eigenes Logo hinterlegt. Das Unternehmenslogo wird verwendet." : "Kein eigenes Logo hinterlegt. Dokumente verwenden die textbasierte Unternehmensdarstellung."}</small>
          <small>PNG oder JPEG, max. 1 MB</small>
        </div>
      </div>
      <article class="branding-live-preview" data-branding-preview="${escapeHtml(area.id)}" aria-label="Dokumentvorschau für ${escapeHtml(area.label)}">
        <span class="branding-preview-label">Dokumentvorschau</span>
        <div class="branding-preview-head">
          <span class="document-brand-logo is-compact" data-preview-logo ${logoSource === "none" ? "hidden" : ""}><strong>${logoSource === "business-area" ? "GB" : "UN"}</strong><small>${logoSource === "business-area" ? "Bereich" : "Firma"}</small></span>
          <div><em class="document-visible-name" data-preview-visible-name ${brandingName ? "" : "hidden"}>${escapeHtml(brandingName)}</em>${companyIdentityMarkup(data.company, "small")}<small>${escapeHtml(companyStreetLine(data.company))}</small><small>${escapeHtml(addressCityLine(data.company))}</small></div>
        </div>
        <footer><span>Geschäftsbereich</span><strong data-preview-area>${escapeHtml(area.label)}</strong><span>Gutschein · Einlösbar bei</span><strong data-preview-location>${escapeHtml(location?.name || "Noch nicht festgelegt")}</strong></footer>
      </article>
    </section>`;
  }

  function attachBusinessBrandingBehavior() {
    mainContent.querySelectorAll("[data-business-branding]").forEach(card => {
      const areaId = card.dataset.businessBranding;
      const visibleName = card.querySelector('input[name^="areaVisibleName:"]');
      const areaName = card.closest(".business-area-row")?.querySelector('input[name^="areaLabel:"]');
      const serviceLocation = card.closest(".business-area-row")?.querySelector('select[name^="defaultServiceLocation:"]');
      const logoOptions = [...card.querySelectorAll('input[name^="areaLogoMode:"]')];
      const upload = card.querySelector("[data-business-logo-upload]");
      const previewLogo = card.querySelector("[data-preview-logo]");
      const previewVisibleName = card.querySelector("[data-preview-visible-name]");
      const previewArea = card.querySelector("[data-preview-area]");
      const previewLocation = card.querySelector("[data-preview-location]");
      const uploadStatus = card.querySelector("[data-business-logo-status]");
      const uploadInput = card.querySelector("[data-business-logo-input]");
      const selectLogo = card.querySelector("[data-business-logo-select]");
      const removeLogo = card.querySelector("[data-business-logo-remove]");
      const logoThumbnail = card.querySelector("[data-business-logo-thumbnail]");
      const update = () => {
        const logoMode = logoOptions.find(option => option.checked)?.value || "company";
        const area = data.businessAreas.find(entry => entry.id === areaId);
        const resolvedAreaLogo = resolvedLogoForReference(area?.logo);
        const resolvedCompanyLogo = resolvedLogoForReference(data.company.logo);
        const effectiveLogoSource = logoMode === "none"
          ? "none"
          : logoMode === "custom" && resolvedAreaLogo
            ? "business-area"
            : resolvedCompanyLogo
              ? "company"
              : "none";
        if (upload) upload.hidden = logoMode !== "custom";
        if (uploadStatus) uploadStatus.textContent = resolvedAreaLogo
          ? `${resolvedAreaLogo.fileName} · ${Math.max(1, Math.round(resolvedAreaLogo.size / 1024))} KB`
          : resolvedCompanyLogo
            ? "Kein eigenes Logo hinterlegt. Das Unternehmenslogo wird verwendet."
            : "Kein eigenes Logo hinterlegt. Dokumente verwenden die textbasierte Unternehmensdarstellung.";
        if (selectLogo) selectLogo.textContent = resolvedAreaLogo ? "Logo ersetzen" : "Logo auswählen";
        if (removeLogo) removeLogo.hidden = !resolvedAreaLogo;
        if (logoThumbnail) {
          logoThumbnail.innerHTML = resolvedAreaLogo?.dataUrl
            ? `<img src="${escapeHtml(resolvedAreaLogo.dataUrl)}" alt="Aktuelles Logo für ${escapeHtml(area.label)}">`
            : `<span aria-hidden="true">Logo</span>`;
        }
        if (previewLogo) {
          previewLogo.hidden = effectiveLogoSource === "none";
          const isCustom = effectiveLogoSource === "business-area";
          const shortLabel = previewLogo.querySelector("strong");
          const sourceLabel = previewLogo.querySelector("small");
          if (shortLabel) shortLabel.textContent = isCustom ? "GB" : "UN";
          if (sourceLabel) sourceLabel.textContent = isCustom ? "Bereich" : "Firma";
        }
        if (previewVisibleName) {
          const requestedName = visibleName?.value.trim() || "";
          previewVisibleName.textContent = distinctBrandingName({ visibleName: requestedName }, data.company);
          previewVisibleName.hidden = !previewVisibleName.textContent;
        }
        if (previewArea) previewArea.textContent = areaName?.value.trim() || "Geschäftsbereich";
        if (previewLocation) previewLocation.textContent = serviceLocation?.selectedOptions[0]?.textContent || "Noch nicht festgelegt";
      };
      visibleName?.addEventListener("input", update);
      areaName?.addEventListener("input", update);
      serviceLocation?.addEventListener("change", update);
      logoOptions.forEach(option => option.addEventListener("change", update));
      selectLogo?.addEventListener("click", () => uploadInput?.click());
      uploadInput?.addEventListener("change", async () => {
        const file = uploadInput.files?.[0];
        if (!file) return;
        uploadInput.disabled = true;
        try {
          const currentArea = data.businessAreas.find(entry => entry.id === areaId);
          if (!currentArea) throw new Error("Business area unavailable");
          const logo = await prepareBusinessAreaLogo(file);
          const saved = await saveBusinessAreaLogo(currentArea, logo);
          if (saved) {
            logoOptions.find(option => option.value === "custom")?.click();
            update();
          }
        } catch (error) {
          showBusinessAreaSettingsNotice(error?.userMessage || "Das Geschäftsbereichslogo konnte nicht verarbeitet werden.", true);
        } finally {
          uploadInput.disabled = false;
          uploadInput.value = "";
        }
      });
      removeLogo?.addEventListener("click", async () => {
        const currentArea = data.businessAreas.find(entry => entry.id === areaId);
        if (!currentArea?.logo) return;
        const saved = await saveBusinessAreaLogo(currentArea, null);
        if (saved) {
          logoOptions.find(option => option.value === "company")?.click();
          update();
        }
      });
      card.addEventListener("branding-preview-change", update);
      update();
    });
  }

  function setupSummary() {
    const defaultArea = defaultBusinessArea();
    const defaultLocation = serviceLocationForBusinessArea(defaultArea?.id);
    const availableLocationCount = data.serviceLocations.filter(serviceLocationAvailable).length;
    const taxLabels = { vat: "Umsatzsteuer", "small-business": "Kleinunternehmen", undecided: "Noch nicht festgelegt" };
    const companyAddressComplete = [data.company.street, data.company.zip, data.company.city].every(Boolean);
    const companyIdentity = companyIdentityValue(data.company);
    const companyComplete = Boolean(companyIdentity.owner) && companyAddressComplete;
    const locationComplete = activeBusinessAreas().every(area => Boolean(serviceLocationForBusinessArea(area.id)));
    const taxComplete = data.taxSettings.status !== "undecided" && (data.taxSettings.status !== "vat" || [7, 19].includes(Number(data.taxSettings.defaultRate)));
    const numberComplete = /^\d{4}$/.test(String(data.receiptSettings.yearPrefix)) && Number.isInteger(Number(data.receiptSettings.nextNumber)) && Number(data.receiptSettings.nextNumber) > 0;
    const paymentComplete = activeNormalPaymentChoices().length > 0;
    const businessComplete = Boolean(defaultBusinessArea()) && activeBusinessAreas().some(area => area.id === defaultBusinessArea()?.id);
    const catalogReviewTotal = activeBusinessAreas().reduce((sum, area) => sum + catalogReviewCount(area.id), 0);
    const catalogHasEntries = activeBusinessAreas().every(area => catalogEntries(area.id).some(item => ["service", "product"].includes(item.type) && item.active !== false));
    const catalogComplete = catalogHasEntries && catalogReviewTotal === 0;
    const summary = [
      [2, "Unternehmen", [companyIdentity.name, companyIdentity.owner].filter(Boolean).join(" · ") || "Nicht angegeben", companyComplete, companyComplete ? "Pflichtangaben vorhanden" : "Pflichtangaben prüfen"],
      [3, "Leistungsorte", defaultLocation?.name || "Kein Standard-Leistungsort", locationComplete, locationComplete ? `${availableLocationCount} aktive Orte · jeder Bereich hat einen Standard` : "Zuordnung und Standard prüfen"],
      [4, "Steuern", taxLabels[data.taxSettings.status] || taxLabels.undecided, taxComplete, taxComplete ? (data.taxSettings.status === "vat" ? `${data.taxSettings.defaultRate} % Standard` : "Status gewählt") : "Steuerstatus fachlich klären"],
      [5, "Belegnummer", setupReceiptNumberPreview(), numberComplete, numberComplete ? "Nummernkreis vorbereitet" : "Nummernkreis prüfen"],
      [6, "Zahlungsarten", activePaymentChoices().map(choice => choice.title).join(", "), paymentComplete, paymentComplete ? "Normale Zahlungsart aktiv" : "Zahlungsart aktivieren"],
      [7, "Geschäftsbereiche", activeBusinessAreas().map(area => area.label).join(", "), businessComplete, businessComplete ? `Standard: ${defaultBusinessArea()?.label || "–"}` : "Standardbereich auswählen"],
      [7, "Leistungen & Preise", catalogComplete ? "Katalog geprüft" : `${catalogReviewTotal} Einträge zu prüfen`, catalogComplete, catalogComplete ? "Aktive Leistungen für jeden Bereich vorhanden" : catalogHasEntries ? "Preise und Steuersätze bestätigen" : "Mindestens einen aktiven Eintrag je Bereich anlegen"],
      [8, "Belegtexte", data.receiptSettings.thankYouText || data.receiptSettings.footerText ? "Vorhanden" : "Nicht hinterlegt", true, "Optional – kann leer bleiben"],
      [9, "TSE", "Noch nicht eingerichtet", false, "Vor produktiver Nutzung fachlich prüfen"]
    ];
    return `<div class="setup-summary">${summary.map(([step, title, value, complete, note]) => `<article class="${complete ? "is-complete" : "is-incomplete"}">
      <div><span>${escapeHtml(title)}</span><strong>${escapeHtml(value || "–")}</strong><em>${complete ? "✓ vollständig" : "⚠ noch unvollständig"}</em>${note ? `<small>${escapeHtml(note)}</small>` : ""}</div>
      <button type="button" data-setup-jump="${step}">Ändern</button>
    </article>`).join("")}</div>`;
  }

  function setupTestReceipt() {
    const defaultArea = defaultBusinessArea();
    const branding = brandingContextSnapshot(defaultArea?.id);
    const payment = activeNormalPaymentChoices()[0]?.title || "Zahlungsart";
    const catalogItem = catalogEntries(defaultArea?.id).find(item => ["service", "product"].includes(item.type) && item.active !== false && item.needsReview !== true);
    const taxRate = Number(catalogItem?.taxRate ?? data.taxSettings.defaultRate ?? 19);
    const testItemName = catalogItem ? catalogItemName(catalogItem) : "Testleistung";
    const testItemPrice = catalogItem ? catalogItemPrice(catalogItem) : 10;
    const brandingName = distinctBrandingName(branding, data.company);
    return `<article class="setup-test-receipt" aria-label="Testbeleg Vorschau">
      <strong class="setup-test-label">TESTBELEG · VORSCHAU</strong>
      ${brandingLogoMarkup(branding, true)}
      ${brandingName ? `<em class="document-visible-name">${escapeHtml(brandingName)}</em>` : ""}
      <h3>${companyIdentityMarkup(data.company, "small")}</h3>
      <p>${escapeHtml(companyStreetLine(data.company))}<br>${escapeHtml(addressCityLine(data.company))}</p>
      <p>Geschäftsbereich: ${escapeHtml(defaultArea?.label || "Geschäftsbereich")}</p>
      <div class="setup-test-line"><span>${escapeHtml(testItemName)}</span><strong>${formatCurrency(testItemPrice)}</strong></div>
      <div class="setup-test-line total"><span>Gesamt</span><strong>${formatCurrency(testItemPrice)}</strong></div>
      ${catalogItem ? "" : `<p class="setup-test-warning">Noch kein vollständig geprüfter Katalogeintrag – deshalb wird eine neutrale Testleistung verwendet.</p>`}
      <p>${data.taxSettings.status === "vat" ? `Enthaltene USt.: ${escapeHtml(taxRate)} %` : escapeHtml(data.taxSettings.status === "small-business" ? "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG." : "Steuerstatus: noch nicht festgelegt")}</p>
      <p>Zahlungsart: ${escapeHtml(payment)}</p>
      ${data.receiptSettings.footerText ? `<p>${escapeHtml(data.receiptSettings.footerText)}</p>` : ""}
      ${data.receiptSettings.thankYouText ? `<p>${escapeHtml(data.receiptSettings.thankYouText)}</p>` : ""}
      <strong>Keine produktive Belegnummer · keine TSE · keine Fiskalisierung</strong>
    </article>`;
  }

  function setupReceiptNumberPreview() {
    try {
      const now = new Date();
      const businessDate = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(now);
      return persistence.previewReceiptNumber(currentSettingsSnapshot(), activeCompanyId(), "receipt",
        now.toISOString(), { receipts: data.receipts }, businessDate).number;
    } catch (error) {
      return error.userMessage || "Die nächste Belegnummer kann derzeit nicht angezeigt werden.";
    }
  }

  function setupStepContent() {
    const company = data.company;
    const receipt = data.receiptSettings;
    const receiptNumberPreview = setupReceiptNumberPreview();
    switch (state.setupStep) {
      case 1: return `<div class="setup-welcome"><div class="setup-welcome-symbol" aria-hidden="true">✓</div><h2>In etwa fünf Minuten ist FRECKA einsatzbereit.</h2><p>Wir richten gemeinsam alles ein.<br>Du kannst jederzeit unterbrechen und später weitermachen.</p><fieldset class="settings-option-list onboarding-company-choice"><legend>Wie möchtest du FRECKA nutzen?</legend><label><input type="radio" name="companyMode" value="single" ${state.onboardingCompanyMode !== "multiple" ? "checked" : ""}><span><strong>Ich arbeite mit einem Unternehmen</strong><small>Eine Unternehmenseinheit – auch mit mehreren Geschäftsbereichen oder Leistungsorten.</small></span></label><label><input type="radio" name="companyMode" value="multiple" ${state.onboardingCompanyMode === "multiple" ? "checked" : ""}><span><strong>Ich verwalte mehrere eigenständige Unternehmen</strong><small>Zum Beispiel Unternehmen mit getrennten Unternehmens- oder Steuerdaten. Weitere Profile legst du danach in den Einstellungen an.</small></span></label></fieldset><p class="settings-neutral-note">Diese Auswahl erklärt nur die Datenstruktur und ersetzt keine rechtliche oder steuerliche Beratung.</p></div>${setupActions("Einrichtung starten")}`;
      case 2: return `<section class="settings-form-card"><h2>Unternehmen</h2>
        <label class="setting-field full"><span>Geschäftsbezeichnung <small>optional</small></span><input name="name" autocomplete="organization" maxlength="160" value="${escapeHtml(company.name || "")}"></label>
        <label class="setting-field full"><span>Unternehmer/in</span><input name="owner" autocomplete="name" maxlength="160" required value="${escapeHtml(company.owner || "")}"></label>
        <label class="setting-field full"><span>Straße</span><input name="street" autocomplete="address-line1" maxlength="160" required value="${escapeHtml(company.street || "")}"></label>
        <label class="setting-field"><span>Hausnummer</span><input name="houseNumber" autocomplete="address-line2" maxlength="24" ${company.houseNumber ? "required" : ""} value="${escapeHtml(company.houseNumber || "")}"></label>
        <label class="setting-field"><span>PLZ</span><input name="zip" inputmode="text" autocomplete="postal-code" maxlength="16" required value="${escapeHtml(company.zip || "")}"></label>
        <label class="setting-field"><span>Ort</span><input name="city" autocomplete="address-level2" maxlength="100" required value="${escapeHtml(company.city || "")}"></label>
        <label class="setting-field"><span>E-Mail <small>optional</small></span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" value="${escapeHtml(company.email || "")}"></label>
        <label class="setting-field"><span>Telefon <small>optional</small></span><input name="phone" type="tel" autocomplete="tel" maxlength="50" value="${escapeHtml(company.phone || "")}"></label>
        <input type="hidden" name="country" value="${escapeHtml(company.country || "Deutschland")}"></section>${setupActions()}`;
      case 3: return `<section class="settings-form-card settings-single-column">${cardTitle("Leistungsorte", "location")}<p class="settings-neutral-note">Leistungsorte beschreiben, wo deine Leistungen tatsächlich erbracht werden. Die Unternehmensanschrift bleibt unabhängig davon bestehen.</p><label class="company-location-toggle"><input type="checkbox" name="useAsServiceLocation" ${data.company.useAsServiceLocation !== false ? "checked" : ""}><span><strong>Unternehmensanschrift gleichzeitig als Leistungsort verwenden</strong><small>Du kannst weitere Orte später zentral ergänzen.</small></span></label></section><div class="setup-location-overview">${data.serviceLocations.map(entry => { const snapshot = serviceLocationContextSnapshot(entry); return `<article><strong>${escapeHtml(entry.name)}</strong><small>${escapeHtml(snapshot.street)} · ${escapeHtml(addressCityLine(snapshot))}</small><span>${entry.businessAreaIds.map(id => data.businessAreas.find(area => area.id === id)?.label).filter(Boolean).map(escapeHtml).join(", ")}</span></article>`; }).join("")}</div>${setupActions()}`;
      case 4: return `<section class="settings-form-card settings-single-column"><fieldset class="settings-option-list"><legend>Wie ist dein Steuerstatus?</legend>
        ${[["vat","Umsatzsteuer wird berechnet","Neue Belege zeigen den gewählten Standardsteuersatz."],["small-business","Kleinunternehmerregelung","Belege werden ohne ausgewiesene Umsatzsteuer vorbereitet."],["undecided","Noch nicht sicher","Du kannst fortfahren und die Auswahl später klären."]].map(([value,label,note]) => `<label><input type="radio" name="taxStatus" value="${value}" ${data.taxSettings.status === value ? "checked" : ""}><span><strong>${label}</strong><small>${note}</small></span></label>`).join("")}</fieldset>
        <div class="setup-tax-rate" ${data.taxSettings.status === "vat" ? "" : "hidden"}><span>Standard-Steuersatz</span><div class="setup-choice-row">${[19, 7, 0].map(rate => `<label><input type="radio" name="defaultTaxRate" value="${rate}" ${data.taxSettings.defaultRate === rate ? "checked" : ""}><span>${rate} %</span></label>`).join("")}</div></div>
        <p class="settings-neutral-note">Bitte kläre Unsicherheiten mit deiner Steuerberatung. FRECKA trifft keine rechtliche Entscheidung.</p></section>${setupActions()}`;
      case 5: return `<section class="settings-form-card settings-single-column"><h2>Belegnummern</h2><div class="receipt-number-preview full"><span>Nächster automatisch vergebener Stand</span><strong>${escapeHtml(receiptNumberPreview)}</strong><small>Normale Belege und Gutscheinverkäufe verwenden denselben geschützten Nummernkreis.</small></div><p class="settings-neutral-note">Der Nummernkreis ist nach seiner Verwendung nur lesbar. Bereits vergebene Nummern werden weder zurückgesetzt noch neu vergeben.</p></section>${setupActions()}`;
      case 6: return `<div class="payment-settings-list">${data.paymentChoices.map(choice => `<article class="payment-setting-row"><span class="payment-setting-icon" aria-hidden="true">${escapeHtml(choice.icon)}</span><span class="payment-setting-name"><strong>${escapeHtml(choice.title)}</strong><small>${choice.id === "voucher" ? "Gutscheinsystem" : "Normale Zahlungsart"}</small></span><label class="payment-setting-toggle"><input type="checkbox" data-payment-toggle="${escapeHtml(choice.id)}" ${choice.active !== false ? "checked" : ""}><span>${choice.active !== false ? "Aktiv" : "Deaktiviert"}</span></label></article>`).join("")}</div><p class="prototype-note">Mindestens eine normale Zahlungsart muss aktiv bleiben. Offene Zahlungen werden getrennt im Checkout erfasst.</p>${setupActions()}`;
      case 7: return `<div class="business-model-note"><strong>Geschäftsbereiche gehören zum aktiven Unternehmen.</strong><span>Lege hier fachliche Bereiche desselben Unternehmens an. Eigenständige Unternehmen verwaltest du getrennt in den Einstellungen.</span></div><div class="business-area-list">${setupBusinessAreaRows()}</div><button class="button button-secondary business-area-add" type="button" data-action="business-area-add">＋ Geschäftsbereich</button>${setupActions()}`;
      case 8: return `<section class="settings-form-card settings-single-column"><h2>Optionale Belegtexte</h2><label class="setting-field full"><span>Dankestext <small>optional</small></span><input name="thankYouText" maxlength="120" placeholder="z. B. Vielen Dank für deinen Besuch." value="${escapeHtml(receipt.thankYouText || "")}"></label><label class="setting-field full"><span>Fußtext <small>optional</small></span><textarea name="footerText" rows="3" maxlength="240" placeholder="z. B. Termine bitte 24 Stunden vorher absagen.">${escapeHtml(receipt.footerText || "")}</textarea></label></section>${setupActions("Weiter oder überspringen")}`;
      case 9: return `<div class="setup-info-card"><div class="setup-info-symbol" aria-hidden="true">T</div><h2>TSE-Anforderungen klären</h2><p>Ob dein Betrieb eine TSE benötigt, hängt vom konkreten Einsatz ab. Kläre die Anforderungen vor dem produktiven Einsatz mit deiner Steuerberatung oder dem Finanzamt.</p><p>Eine TSE ist derzeit nicht eingerichtet oder verbunden. Als vorgesehener Anbieter ist fiskaly SIGN DE hinterlegt; eine Verbindung oder Aktivierung findet noch nicht statt. Den Vorbereitungsstatus findest du in den Einstellungen.</p><button class="button button-primary" type="button" data-setup-tse>Verstanden</button><button class="button button-secondary" type="button" data-setup-tse>Später in Einstellungen prüfen</button></div><div class="setup-actions"><button class="button button-secondary" type="button" data-setup-back>Zurück</button><button class="setup-cancel" type="button" data-setup-cancel>Speichern &amp; unterbrechen</button></div>`;
      case 10: return `${setupSummary()}${setupActions("Weiter zum Testbeleg")}`;
      case 11: return `<div class="setup-info-card"><h2>Jetzt einen Testbeleg erstellen</h2><p>Die Vorschau verwendet deine aktuellen Angaben, erzeugt aber keinen echten Beleg.</p><button class="button button-secondary" type="button" data-setup-test>${state.setupTestPreviewVisible ? "Vorschau aktualisieren" : "Testbeleg-Vorschau anzeigen"}</button></div>${state.setupTestPreviewVisible ? setupTestReceipt() : ""}${setupActions(state.setupTestPreviewVisible ? "Einrichtung abschließen" : "Testbeleg überspringen")}`;
      case 12: return activeCompanyIsProductive()
        ? `<div class="setup-finished"><div class="setup-welcome-symbol" aria-hidden="true">✓</div><h2>FRECKA ist startklar.</h2><p>Du kannst jetzt direkt deinen ersten Beleg erstellen.</p><small>Deine Einstellungen sind lokal auf diesem Gerät gespeichert.</small><button class="button button-primary" type="button" data-action="new-receipt">Jetzt ersten Beleg erstellen</button><button class="button button-secondary" type="button" data-route="settings">Einstellungen öffnen</button></div>`
        : `<div class="setup-finished"><div class="setup-welcome-symbol" aria-hidden="true">✓</div><h2>Unternehmensprofil ist eingerichtet.</h2><p>Du kannst die Einstellungen dieses Unternehmens weiter bearbeiten.</p><small>Für produktive Belege ist eine eigene Aktivierung erforderlich.</small><button class="button button-primary" type="button" data-route="settings">Einstellungen öffnen</button></div>`;
      default: return "";
    }
  }

  function attachSetupStepBehavior() {
    const form = document.getElementById("setupWizardForm");
    if (state.setupStep === 3) {
      form.querySelector(".setup-actions").insertAdjacentHTML("beforebegin", `<button class="button button-secondary" type="button" data-setup-manage-locations>Leistungsorte verwalten</button><p class="settings-neutral-note">Deine Auswahl bleibt bei der Rückkehr erhalten. Gespeichert wird sie erst mit Weiter, Zurück oder Speichern &amp; unterbrechen.</p>`);
    }
    form?.querySelectorAll("[data-payment-toggle]").forEach(input => {
      input.name = "setupPaymentChoice";
      input.value = input.dataset.paymentToggle;
    });
    form?.querySelectorAll('input[name="taxStatus"]').forEach(input => input.addEventListener("change", () => {
      const rates = form.querySelector(".setup-tax-rate");
      if (rates) rates.hidden = input.value !== "vat";
    }));
    const updateNumber = () => {
      const prefix = String(document.getElementById("setupReceiptPrefix")?.value || "–").trim() || "–";
      const number = Math.max(1, Number(document.getElementById("setupReceiptNext")?.value || 1));
      const preview = document.getElementById("setupReceiptPreview");
      if (preview) preview.textContent = `${prefix}-${String(Math.trunc(number)).padStart(6, "0")}`;
    };
    document.getElementById("setupReceiptPrefix")?.addEventListener("input", updateNumber);
    document.getElementById("setupReceiptNext")?.addEventListener("input", updateNumber);
  }

  function renderSetupWizard() {
    const progress = Math.round((state.setupStep / setupSteps.length) * 100);
    mainContent.innerHTML = `<section class="flow-page setup-page page-enter">
      <header class="setup-head"><div><p class="eyebrow">Ersteinrichtung</p><span>Schritt ${state.setupStep} von ${setupSteps.length}</span></div><div class="setup-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${setupSteps.length}" aria-valuenow="${state.setupStep}"><span style="width:${progress}%"></span></div><h1>${escapeHtml(setupSteps[state.setupStep - 1])}</h1></header>
      ${state.setupNotice ? `<div class="settings-save-notice is-error" role="alert">${escapeHtml(state.setupNotice)}</div>` : ""}
      <form id="setupWizardForm" class="settings-form setup-form" data-setup-step="${state.setupStep}">${setupStepContent()}</form>
    </section>`;
    attachSetupStepBehavior();
    setupFormBaseline = setupFormSignature();
    if (state.setupStep === 3 && setupLocationReturn?.companyId === activeCompanyId()) {
      document.querySelector('[name="useAsServiceLocation"]').checked = setupLocationReturn.useAsServiceLocation;
      setupLocationReturn = null;
    }
    const heading = mainContent.querySelector(".setup-head h1");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function setupFormSignature() {
    const form = document.getElementById("setupWizardForm");
    return form ? JSON.stringify([activeCompanyId(), state.setupStep, [...new FormData(form).entries()]]) : null;
  }

  function setupHasUnconfirmedInputs() {
    return state.route === "setup-wizard" && setupFormBaseline !== null && setupFormSignature() !== setupFormBaseline;
  }

  function showSetupError(message, field = null) {
    state.setupNotice = message;
    let notice = document.querySelector(".setup-page > .settings-save-notice");
    if (!notice) {
      notice = document.createElement("div");
      notice.className = "settings-save-notice is-error";
      notice.setAttribute("role", "alert");
      document.getElementById("setupWizardForm")?.before(notice);
    }
    notice.textContent = message;
    notice.id = "setupSaveError";
    notice.tabIndex = -1;
    if (field?.isConnected) {
      field.setAttribute("aria-describedby", notice.id);
      field.focus({ preventScroll: true });
    } else notice.focus({ preventScroll: true });
  }

  async function saveSetupAndContinue(continuation, completed = false) {
    if (setupSaving || pendingSettingsWrites) return false;
    const form = document.getElementById("setupWizardForm");
    if (!form) return false;
    if (!form.reportValidity()) {
      const invalid = form.querySelector(":invalid");
      showSetupError(invalid?.validationMessage || "Bitte die Eingaben prüfen.", invalid);
      return false;
    }
    const previous = cloneSettingsValue(currentSettingsRecord);
    const previousMode = state.onboardingCompanyMode;
    const previousArea = state.activeBusinessArea;
    const previousStep = state.setupStep;
    setupSaving = true;
    try {
      const error = saveSetupStep(new FormData(form));
      if (error) {
        const empty = [...form.querySelectorAll("input[required], [name^='areaLabel:']")]
          .find(input => !input.value.trim());
        const field = empty || (error.includes("Hausnummer") ? form.elements.namedItem("houseNumber") : null);
        throw Object.assign(new Error(error), { userMessage: error, field });
      }
      if (state.setup.status !== "completed") state.setup.status = completed ? "completed" : "started";
      await persistCurrentSettings();
      if (previousStep === 6) refreshPaymentSelections();
      state.setupNotice = "";
      setupFormBaseline = setupFormSignature();
    } catch (error) {
      // Restore confirmed runtime settings without replacing the user's DOM inputs.
      applySettingsRecord(previous);
      state.setupStep = previousStep;
      state.onboardingCompanyMode = previousMode;
      state.activeBusinessArea = previousArea;
      refreshBusinessSwitcher();
      showSetupError(error.userMessage || `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)}`, error.field);
      return false;
    } finally {
      setupSaving = false;
    }
    await continuation();
    return true;
  }

  function refreshPaymentSelections() {
    if (!activePaymentChoices().some(entry => entry.id === state.paymentChoice)) state.paymentChoice = preferredNormalPaymentId() || activePaymentChoices()[0]?.id || "cash";
    if (!activeNormalPaymentChoices().some(entry => entry.id === state.checkoutVoucherRemainderPayment)) state.checkoutVoucherRemainderPayment = preferredNormalPaymentId() || "cash";
    if (!activeNormalPaymentChoices().some(entry => entry.id === state.voucherSalePaymentChoice)) state.voucherSalePaymentChoice = preferredNormalPaymentId() || "cash";
  }

  function guardSetupDeparture(action) {
    if (setupLeaveAction) return true;
    if (!setupHasUnconfirmedInputs()) return false;
    openBottomSheet("Ungespeicherte Eingaben", `<p>Deine Eingaben in diesem Schritt sind noch nicht gespeichert.</p>
      <button class="button button-primary" type="button" data-setup-leave="save">Speichern und wechseln</button>
      <button class="button button-secondary" type="button" data-setup-leave="stay">Im Assistenten bleiben</button>
      <button class="button button-ghost" type="button" data-setup-leave="discard">Änderungen verwerfen</button>`);
    setupLeaveAction = action;
    return true;
  }

  function saveSetupStep(formData) {
    if (state.setupStep === 1) {
      state.onboardingCompanyMode = formData.get("companyMode") === "multiple" ? "multiple" : "single";
    }
    if (state.setupStep === 2) {
      const required = ["owner", "street", "zip", "city"];
      if (required.some(name => !String(formData.get(name) || "").trim())) return "Bitte alle Pflichtangaben zum Unternehmen ausfüllen.";
      const result = applyCompanyForm(formData);
      if (result.error) return result.error;
    }
    if (state.setupStep === 3) {
      const requestedCompanyLocationUse = formData.get("useAsServiceLocation") === "on";
      const uncoveredArea = uncoveredBusinessAreaForCompanyLocationChoice(requestedCompanyLocationUse);
      if (uncoveredArea) return `Bitte zuerst einen eigenen aktiven Leistungsort für ${uncoveredArea.label} zuordnen.`;
      if (data.company.useAsServiceLocation !== requestedCompanyLocationUse) {
        data.company.useAsServiceLocation = requestedCompanyLocationUse;
        data.company.updatedAt = new Date().toISOString();
      }
      repairBusinessAreaLocationDefaults();
    }
    if (state.setupStep === 4) {
      const status = String(formData.get("taxStatus") || "undecided");
      const defaultRate = Number(formData.get("defaultTaxRate"));
      if (status === "vat" && ![0, 7, 19].includes(defaultRate)) return "Bitte einen Standard-Steuersatz auswählen.";
      data.taxSettings.status = ["vat", "small-business", "undecided"].includes(status) ? status : "undecided";
      if (status === "vat") {
        if (defaultRate === 0 && !data.taxSettings.rates.some(rate => rate.rate === 0)) {
          data.taxSettings.rates.push({ id: "tax-0", rate: 0, active: true });
        }
        data.taxSettings.defaultRate = defaultRate;
        if (data.company.defaultTaxRate !== defaultRate) {
          data.company.defaultTaxRate = defaultRate;
          data.company.updatedAt = new Date().toISOString();
        }
        data.taxSettings.rates.forEach(rate => { rate.active = rate.rate === defaultRate || rate.active; });
      }
    }
    if (state.setupStep === 6) {
      const activeIds = formData.getAll("setupPaymentChoice").map(String);
      if (!data.paymentChoices.some(choice => activeIds.includes(choice.id) && isNormalPaymentChoice(choice))) {
        return "Mindestens eine normale Zahlungsart muss aktiv bleiben.";
      }
      data.paymentChoices.forEach(choice => { choice.active = activeIds.includes(choice.id); });
    }
    if (state.setupStep === 7) {
      const error = applyBusinessAreaForm(formData);
      if (error) return error;
    }
    if (state.setupStep === 8) {
      data.receiptSettings.footerText = String(formData.get("footerText") || "").trim();
      data.receiptSettings.thankYouText = String(formData.get("thankYouText") || "").trim();
    }
    return "";
  }

  function appVersionMarkup() {
    return `<footer class="app-version" aria-label="Versionsinformation"><strong>FRECKA</strong><span>Version ${escapeHtml(data.version || "–")}</span><small>Build ${escapeHtml(data.build || "Entwicklungsstand")}</small></footer>`;
  }

  function developerToolsMarkup() {
    if (!developerModeEnabled) return "";
    return `<details class="development-tools">
      <summary>Entwicklerbereich · nicht für den Betrieb</summary>
      <div class="development-tools-warning"><strong>Nur für Entwicklung und Tests</strong><span>Diese Aktionen setzen jeweils genau einen lokalen Datenspeicher dieses Mandanten zurück.</span></div>
      <details class="development-reset-group">
        <summary>Lokale Datenspeicher zurücksetzen</summary>
        <section class="settings-reset-card"><h2>Lokale Einstellungen</h2><p>Unternehmensdaten, Leistungsorte, Steuern, Zahlungsarten und Geschäftsbereiche werden ausschließlich auf diesem Gerät gespeichert.</p><button class="button button-danger" type="button" data-action="settings-reset">Gespeicherte Einstellungen zurücksetzen</button><small>Katalog, Kunden, Belege und Gutscheine werden dadurch nicht gelöscht.</small></section>
        <section class="settings-reset-card"><h2>Lokaler Katalog</h2><p>Kategorien, Leistungen, Produkte und Vorlagenimporte werden getrennt von den Einstellungen auf diesem Gerät gespeichert.</p><button class="button button-danger" type="button" data-action="catalog-reset">Gespeicherten Katalog zurücksetzen</button><small>Einstellungen, Kunden, Belege und Gutscheine werden dadurch nicht gelöscht.</small></section>
        <section class="settings-reset-card"><h2>Lokale Kunden</h2><p>Kundenstammdaten werden getrennt von Einstellungen und Katalog ausschließlich auf diesem Gerät gespeichert.</p><button class="button button-danger" type="button" data-action="customers-reset">Gespeicherte Kunden zurücksetzen</button><small>Einstellungen, Katalog, Belege und Gutscheine werden dadurch nicht gelöscht.</small></section>
        <section class="settings-reset-card"><h2>Lokale Belege</h2><p>Belege, offene Zahlungen, Stornos, Gutschriften und ihre Aktivitäten werden getrennt gespeichert.</p><button class="button button-danger" type="button" data-action="receipts-reset">Gespeicherte Belege zurücksetzen</button><small>Einstellungen und ihr Nummernstand, Katalog, Kunden und Gutscheine bleiben unverändert. Dadurch entstehen keine Nummernkollisionen.</small></section>
        <section class="settings-reset-card"><h2>Lokale Gutscheine</h2><p>Gutscheinstammdaten, Restwerte, Snapshots und Historien werden im eigenen mandantenbezogenen Store gespeichert.</p><button class="button button-danger" type="button" data-action="vouchers-reset">Gespeicherte Gutscheine zurücksetzen</button><small>Einstellungen, Nummernstand, Katalog, Kunden und Belege bleiben unverändert.</small></section>
      </details>
    </details>`;
  }

  function renderSettings() {
    mainContent.innerHTML = `<section class="settings-overview page-enter">
      <header class="settings-head">
        <p class="eyebrow">Verwaltung</p>
        <h1>Einstellungen</h1>
        <p>Grunddaten des Betriebs zentral verwalten.</p>
      </header>
      ${state.settingsStorageNotice ? `<div class="settings-save-notice ${state.settingsStorageNoticeIsError ? "is-error" : ""}" role="${state.settingsStorageNoticeIsError ? "alert" : "status"}">${escapeHtml(state.settingsStorageNotice)}</div>` : ""}
      ${state.setupFirstStartVisible ? setupStartHint() : ""}
      <button class="button button-secondary setup-restart" type="button" data-action="${state.setup.status === "completed" ? "setup-restart" : "setup-start"}">${state.setup.status === "completed" ? "Ersteinrichtung erneut starten" : state.setup.status === "started" ? "Ersteinrichtung fortsetzen" : "Ersteinrichtung starten"}</button>
      <div class="settings-list" aria-label="Einstellungsbereiche">
        ${settingsSections.map(section => section.available ? `<button class="settings-entry" type="button" data-route="${escapeHtml(section.id)}">
          <span class="settings-entry-icon" aria-hidden="true">${escapeHtml(section.icon)}</span>
          <span><strong>${escapeHtml(section.title)}</strong><small>${escapeHtml(section.note)}</small></span>
          <span class="settings-entry-arrow" aria-hidden="true">›</span>
        </button>` : `<article class="settings-entry is-pending" aria-label="${escapeHtml(section.title)} – noch nicht verfügbar">
          <span class="settings-entry-icon" aria-hidden="true">${escapeHtml(section.icon)}</span>
          <span><strong>${escapeHtml(section.title)}</strong><small>${escapeHtml(section.note)}</small></span>
          <span class="settings-entry-tools">${section.help ? helpButton(section.help, section.title) : ""}<span class="settings-pending-badge">Geplant</span></span>
        </article>`).join("")}
      </div>
      ${developerToolsMarkup()}
      <p class="prototype-note">Einstellungen, Katalog, Kunden, Belege und Gutscheine werden lokal und mandantenbezogen gespeichert.</p>
      ${appVersionMarkup()}
    </section>`;
  }

  function settingsUpdatePanelMarkup() {
    const updateState = state.pwaUpdateState || {};
    const checking = updateState.status === "checking";
    const activating = updateState.status === "activating";
    const available = updateState.hasUpdate === true;
    const checkFailed = updateState.status === "check-error";
    const activationFailed = updateState.status === "error";
    const failed = checkFailed || activationFailed;
    const current = updateState.status === "current";
    const statusTitle = checking
      ? "Update wird geprüft"
      : checkFailed
        ? "Prüfung fehlgeschlagen"
        : activationFailed
          ? "Aktualisierung fehlgeschlagen"
          : available
            ? "Update verfügbar"
            : current
              ? "FRECKA ist aktuell"
              : "Noch nicht manuell geprüft";
    const statusMessage = updateState.message || (current
      ? "Auf diesem Gerät ist derzeit keine neuere Version verfügbar."
      : "Du kannst jederzeit selbst nach einer neuen FRECKA-Version suchen.");
    const checkedAt = updateState.checkedAt
      ? `Letzte manuelle Prüfung: ${formatStoredDateTime(updateState.checkedAt)}`
      : "In dieser Sitzung wurde noch keine manuelle Prüfung ausgeführt.";
    return `<section id="settingsUpdatePanel" class="settings-update-card ${failed ? "is-error" : available ? "is-available" : current ? "is-current" : ""}">
      <div class="settings-update-status"><span aria-hidden="true">${failed ? "!" : available ? "↻" : current ? "✓" : "○"}</span><div><strong>${escapeHtml(statusTitle)}</strong><p>${escapeHtml(statusMessage)}</p><small>${escapeHtml(checkedAt)}</small></div></div>
      <button class="button button-secondary" type="button" data-action="update-check" ${checking || activating ? "disabled" : ""}>${checking ? "Wird geprüft …" : "Nach Updates suchen"}</button>
      ${available ? `<div class="settings-update-actions"><button class="button button-primary" type="button" data-action="update-install" ${activating ? "disabled" : ""}>${activating ? "Wird aktualisiert …" : failed ? "Erneut versuchen" : "Jetzt aktualisieren"}</button><button class="button button-ghost" type="button" data-action="update-later" ${activating ? "disabled" : ""}>Später erinnern</button></div>` : ""}
    </section>`;
  }

  function updateSettingsUpdatePanel() {
    const panel = document.getElementById("settingsUpdatePanel");
    if (panel) panel.outerHTML = settingsUpdatePanelMarkup();
  }

  function renderSettingsUpdate() {
    mainContent.innerHTML = `<section class="flow-page settings-form-page settings-update-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Update</h1>
        <p class="page-copy">FRECKA prüft neue Programmversionen kontrolliert. Deine lokalen Geschäftsdaten bleiben davon getrennt.</p>
      </div>
      <section class="settings-update-version"><div><span>Aktuelle Version</span><strong>${escapeHtml(data.version || "–")}</strong></div><div><span>Build</span><strong>${escapeHtml(data.build || "–")}</strong></div></section>
      ${settingsUpdatePanelMarkup()}
      <p class="prototype-note">Die automatische Updatekarte bleibt der primäre Hinweis. Installiert wird weiterhin erst nach deiner bewussten Bestätigung.</p>
    </section>`;
  }

  const userDisplayNameMaxLength = 80;

  function activeUser() {
    const activeUserId = String(data.userSettings?.activeUserId || "");
    return data.users.find(user => user.id === activeUserId && user.active === true) || null;
  }

  function validateUserDisplayName(value) {
    const displayName = String(value || "").trim();
    if (!displayName) return { error: "Bitte einen Anzeigenamen angeben.", value: "" };
    if (displayName.length > userDisplayNameMaxLength) {
      return { error: `Der Anzeigename darf höchstens ${userDisplayNameMaxLength} Zeichen lang sein.`, value: displayName };
    }
    return { error: "", value: displayName };
  }

  function renderUserSettings() {
    const user = activeUser();
    const notice = state.userSettingsNotice
      ? `<div class="settings-save-notice ${state.userSettingsNoticeIsError ? "is-error" : ""}" role="${state.userSettingsNoticeIsError ? "alert" : "status"}">${escapeHtml(state.userSettingsNotice)}</div>`
      : "";
    const content = user ? `<form id="userSettingsForm" class="settings-form" novalidate>
        <section class="settings-form-card settings-single-column">
          <h2>Persönliche Angabe</h2>
          <label class="setting-field full"><span>Anzeigename</span><input name="displayName" autocomplete="name" required maxlength="${userDisplayNameMaxLength}" aria-describedby="userDisplayNameHint" value="${escapeHtml(user.displayName)}"></label>
          <p id="userDisplayNameHint" class="settings-neutral-note">Dieser Name kennzeichnet den aktiven lokalen Benutzer. Maximal ${userDisplayNameMaxLength} Zeichen.</p>
        </section>
        <section class="settings-form-card settings-single-column">
          <h2>Lokale Benutzerangaben</h2>
          <div class="settings-fixed-values user-fixed-values">
            <div><span>Benutzer-ID</span><strong>${escapeHtml(user.id)}</strong></div>
            <div><span>Mandant</span><strong>${escapeHtml(user.tenantId)}</strong></div>
            <div><span>Status</span><strong>Aktiv</strong></div>
            <div><span>Erstellt am</span><strong>${escapeHtml(formatGermanDateTime({ iso: user.createdAt }))}</strong></div>
            <div><span>Geändert am</span><strong>${escapeHtml(formatGermanDateTime({ iso: user.updatedAt }))}</strong></div>
          </div>
          <p class="settings-neutral-note">Benutzer-ID, Mandant, Status und Zeitstempel werden von FRECKA verwaltet und können hier nicht bearbeitet werden.</p>
        </section>
        <button class="button button-primary settings-save" type="submit">Anzeigename speichern</button>
      </form>` : `<div class="settings-save-notice is-error" role="alert">Der aktive lokale Benutzer ist nicht verfügbar. Die Einstellungen wurden nicht verändert.</div>`;
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Benutzer</h1>
        <p class="page-copy">FRECKA V1.0 verwendet genau einen aktiven lokalen Benutzer.</p>
      </div>
      ${notice}
      ${content}
    </section>`;
  }

  function renderVoucherSettings() {
    const companyId = activeCompanyId();
    const configuration = persistence.companyVoucherSettings(currentSettingsRecord, companyId);
    const areas = data.businessAreas.filter(area => area.companyId === companyId);
    const rates = [...new Set([
      ...data.taxSettings.rates.filter(rate => rate.active !== false).map(rate => Number(rate.rate)),
      configuration.taxRate
    ].filter(rate => Number.isFinite(rate) && rate > 0 && rate <= 100))];
    const single = configuration.treatment === "single-purpose";
    const resolved = configuration.treatment !== "unresolved";
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p><h1 class="flow-title">Gutscheine</h1>
        <p class="page-copy">Nur für ${escapeHtml(companyDisplayName(data.company))}. Keine Gültigkeit in anderen Unternehmensprofilen.</p>
      </div>
      <p class="settings-save-notice" id="voucherSettingsStage">Zwischenstand: Neue Gutscheinverkäufe und Einlösungen verwenden den festgehaltenen Steuerkontext. Exporttrennung und besondere Korrekturen werden gesondert fertiggestellt. Noch keine vollständige steuerliche Betriebsfreigabe.</p>
      <div id="voucherSettingsNotice" class="settings-save-notice" role="status" tabindex="-1" hidden></div>
      <form id="voucherSettingsForm" class="settings-form" data-company-id="${escapeHtml(companyId)}" novalidate>
        <section class="settings-form-card settings-single-column">
          <h2>Wo gelten deine Gutscheine?</h2>
          <fieldset class="settings-option-list"><legend>Geschäftsbereiche dieses Unternehmens</legend>
            ${areas.map(area => `<label><input type="checkbox" name="businessAreaIds" value="${escapeHtml(area.id)}" ${configuration.businessAreaIds.includes(area.id) ? "checked" : ""}><span>${escapeHtml(area.label)}${area.active === false ? " · Deaktiviert" : ""}</span></label>`).join("")}
          </fieldset>
          <p class="settings-neutral-note">Wähle die erlaubten Bereiche einzeln. Neue Geschäftsbereiche werden nicht automatisch ergänzt. Bestehende Gutscheine ändern sich nicht.</p>
        </section>
        <section class="settings-form-card settings-single-column">
          <h2>Steuerliche Einrichtung</h2>
          <label class="setting-field full"><span>Welche Behandlung wurde fachlich geklärt?</span><select name="treatment" id="voucherTreatment">
            <option value="unresolved" ${!resolved ? "selected" : ""}>Noch nicht fachlich geklärt</option>
            <option value="single-purpose" ${single ? "selected" : ""}>Beim Verkauf versteuern – Einzweckgutschein</option>
            <option value="multi-purpose" ${configuration.treatment === "multi-purpose" ? "selected" : ""}>Bei Einlösung versteuern – Mehrzweckgutschein</option>
          </select></label>
          <p class="settings-neutral-note">Einzweck: Leistungsort und geschuldete Steuer stehen bei Ausstellung fest. Mehrzweck: Die geschuldete Steuer steht erst bei Einlösung fest. Die Auswahl muss zu den tatsächlichen Einlösebedingungen passen; ein Geldbetrag oder der Standardsteuersatz allein entscheidet das nicht. Kläre Unsicherheiten mit deiner Steuerberatung.</p>
          <label class="setting-field full" data-voucher-rate ${single ? "" : "hidden"}><span>Fachlich bestätigter Steuersatz</span><select name="taxRate" ${single ? "" : "disabled"}><option value="">Bitte auswählen</option>${rates.map(rate => `<option value="${rate}" ${configuration.taxRate === rate ? "selected" : ""}>${escapeHtml(rate)} %</option>`).join("")}</select><small>Keine automatische Übernahme des Unternehmens-Standardsteuersatzes. Dieser vorbereitete Einzweckumfang unterstützt nur einen positiven Steuersatz.</small></label>
          <label class="setting-field full"><span>Einlösebedingungen</span><textarea name="redemptionTerms" rows="4" maxlength="2000" placeholder="Welche Leistungen oder Produkte sind einlösbar?">${escapeHtml(configuration.redemptionTerms)}</textarea><small>Für eine fachlich bestätigte Einrichtung erforderlich. Nicht automatisch aus dem Katalog abgeleitet.</small></label>
          <label class="company-location-toggle" data-voucher-confirmation ${resolved ? "" : "hidden"}><input type="checkbox" name="confirmConfiguration" ${resolved ? "" : "disabled"}><span>Ich habe die Gutscheinart, die Einlösebedingungen und gegebenenfalls den Steuersatz für dieses Unternehmen fachlich geklärt.</span></label>
          <p class="settings-neutral-note" id="voucherSettingsStatus">Gespeicherter Stand: ${resolved ? "Bestätigte Konfiguration für neue Verkäufe." : "Noch ungeklärt. Neue Verkäufe sind gesperrt."}${configuration.confirmedAt ? ` Bestätigt am ${escapeHtml(formatGermanDateTime({ iso: configuration.confirmedAt }))}.` : ""}</p>
        </section>
        <button class="button button-primary settings-save" type="submit">Einrichtung speichern</button>
      </form>
    </section>`;
    const form = document.getElementById("voucherSettingsForm");
    form.elements.treatment.addEventListener("change", () => {
      const treatment = form.elements.treatment.value;
      form.querySelector("[data-voucher-rate]").hidden = treatment !== "single-purpose";
      form.elements.taxRate.disabled = treatment !== "single-purpose";
      form.querySelector("[data-voucher-confirmation]").hidden = treatment === "unresolved";
      form.elements.confirmConfiguration.disabled = treatment === "unresolved";
      form.elements.confirmConfiguration.checked = false;
    });
    form.addEventListener("input", event => {
      if (event.target.name !== "confirmConfiguration") form.elements.confirmConfiguration.checked = false;
    });
  }

  async function saveVoucherSettingsForm(form) {
    if (pendingSettingsWrites) return;
    const companyId = form.dataset.companyId;
    const notice = document.getElementById("voucherSettingsNotice");
    const showNotice = (message, isError) => {
      if (!form.isConnected || activeCompanyId() !== companyId) return;
      notice.hidden = false;
      notice.classList.toggle("is-error", isError);
      notice.setAttribute("role", isError ? "alert" : "status");
      notice.textContent = message;
      if (isError) notice.focus({ preventScroll: true });
    };
    try {
      if (companyId !== activeCompanyId()) throw new Error("Unternehmenskontext geändert");
      const values = new FormData(form);
      const treatment = String(values.get("treatment"));
      const resolved = treatment !== "unresolved";
      if (resolved && !values.getAll("businessAreaIds").length) { showNotice("Bitte mindestens einen Geschäftsbereich auswählen.", true); return; }
      if (resolved && !String(values.get("redemptionTerms") || "").trim()) { showNotice("Bitte die fachlich geklärten Einlösebedingungen angeben.", true); return; }
      if (resolved && data.taxSettings.status !== "vat") { showNotice("Für deinen Steuerstatus ist dieser vorbereitete Gutscheinablauf noch nicht freigegeben. Du kannst die Einrichtung als ungeklärt speichern.", true); return; }
      if (treatment === "single-purpose" && !values.get("taxRate")) { showNotice("Bitte den fachlich bestätigten Steuersatz auswählen.", true); return; }
      if (resolved && !values.has("confirmConfiguration")) { showNotice("Bitte die fachliche Klärung ausdrücklich bestätigen.", true); return; }
      const prepared = persistence.setCompanyVoucherSettings(currentSettingsSnapshot(), companyId, {
        formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? Number(values.get("taxRate")) : null,
        businessAreaIds: values.getAll("businessAreaIds"), redemptionTerms: String(values.get("redemptionTerms") || ""),
        confirmedAt: resolved ? new Date().toISOString() : null
      });
      await persistCurrentSettings(false, prepared);
      if (!form.isConnected || activeCompanyId() !== companyId) return;
      const saved = persistence.companyVoucherSettings(currentSettingsRecord, companyId);
      form.elements.redemptionTerms.value = saved.redemptionTerms;
      form.elements.confirmConfiguration.checked = false;
      document.getElementById("voucherSettingsStatus").textContent = saved.treatment === "unresolved"
        ? "Gespeicherter Stand: Noch ungeklärt. Neue Verkäufe sind gesperrt."
        : `Gespeicherter Stand: Konfiguration für neue Verkäufe gespeichert. Bestätigt am ${formatGermanDateTime({ iso: saved.confirmedAt })}.`;
      showNotice("Die Gutschein-Einrichtung wurde lokal gespeichert. Sie gilt für neue Verkäufe. Bestehende Gutscheine bleiben unverändert.", false);
    } catch (error) {
      showNotice(persistenceErrorMessage(error, "Die Gutschein-Einrichtung konnte nicht gespeichert werden. Deine Eingaben bleiben erhalten."), true);
    }
  }

  function renderLicenseSettings() {
    const license = data.license;
    const runtimeStatus = state.licenseRuntimeStatus || {};
    const available = license
      && license.formatVersion === 2
      && String(license.licenseId || "").trim()
      && String(license.localTenantId || "").trim();
    const content = available ? `<div class="settings-form">
        <section class="settings-form-card settings-single-column">
          <h2>Lizenz & Gerät</h2>
          <div class="settings-fixed-values user-fixed-values">
            <div><span>Lizenz-ID</span><strong>${escapeHtml(license.licenseId)}</strong></div>
            <div><span>Lokaler Mandant</span><strong>${escapeHtml(license.localTenantId)}</strong></div>
            <div><span>Lizenzdienst-Mandant</span><strong>${escapeHtml(license.serverTenantId || "Noch nicht zugeordnet")}</strong></div>
            <div><span>Produkt</span><strong>${escapeHtml(license.productId)} · Version ${escapeHtml(license.majorVersion)}</strong></div>
            <div><span>Verknüpfung</span><strong>${escapeHtml(license.linkedAt ? formatGermanDateTime({ iso: license.linkedAt }) : "Noch nicht mit dem Lizenzdienst verknüpft")}</strong></div>
            <div><span>Geräteschlüssel</span><strong>${runtimeStatus.keyStatus === "available" ? "Lokal vorbereitet" : "Nicht verfügbar"}</strong></div>
            <div><span>Schlüsselprüfung</span><strong>${runtimeStatus.keyValidationStatus === "verified" ? "Erfolgreich" : "Nicht verfügbar"}</strong></div>
            <div><span>Sicherer Vergleichswert</span><strong>${escapeHtml(runtimeStatus.keyComparisonValue || "Nicht verfügbar")}</strong></div>
            <div><span>Lizenznachweis</span><strong>${runtimeStatus.tokenStatus === "absent" ? "Noch nicht vorhanden" : "Noch nicht serverseitig bestätigt"}</strong></div>
          </div>
          <p class="settings-neutral-note">Die lokale Vorbereitung ist kein Aktivierungs-, Trial- oder Kaufnachweis. FRECKA schränkt die bestehende Beta-Nutzung dadurch noch nicht ein.</p>
          <p class="settings-neutral-note"><small>Technischer Status: ${escapeHtml(runtimeStatus.code || "LICENSE_RUNTIME_NOT_CHECKED")}</small></p>
        </section>
      </div>` : `<div class="settings-save-notice is-error" role="alert">Die Lizenz- und Geräteinformationen sind derzeit nicht verfügbar.</div>`;
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Lizenz & Gerät</h1>
        <p class="page-copy">Hier siehst du die portable Lizenzreferenz und den lokalen technischen Vorbereitungsstand.</p>
      </div>
      ${content}
    </section>`;
  }

  function renderTseSettings() {
    const tseSettings = data.tseSettings || {};
    const configured = tseSettings.setupStatus === "configured";
    const connected = tseSettings.connectionStatus === "connected";
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">TSE-Vorbereitung</h1>
        <p class="page-copy">Ob dein Betrieb eine TSE benötigt, hängt vom konkreten Einsatz ab. Kläre die Anforderungen mit deiner Steuerberatung oder dem Finanzamt. Eine TSE-Anbindung ist in diesem Stand nicht aktiv.</p>
      </div>
      <div class="settings-form">
        <section class="settings-form-card settings-single-column">
          ${cardTitle("TSE-Status", "tse")}
          <div class="settings-fixed-values user-fixed-values">
            <div><span>TSE-Anbindung</span><strong>${configured ? "Eingerichtet" : "Nicht eingerichtet"}</strong></div>
            <div><span>Anbieter</span><strong>${escapeHtml(tseSettings.provider || "fiskaly SIGN DE")}</strong></div>
            <div><span>Nutzung</span><strong>Nicht aktiv</strong></div>
            <div><span>Status</span><strong>${connected ? "Verbunden" : "Nicht verbunden"}</strong></div>
          </div>
          <p class="settings-neutral-note">In diesem Stand werden keine Zugangsdaten gespeichert, keine Verbindung zu fiskaly hergestellt und keine TSE-Transaktionen erzeugt.</p>
        </section>
      </div>
    </section>`;
  }

  function backupFallbackRecords() {
    if (!persistence?.snapshotSettings || !persistence?.snapshotCatalog || !persistence?.snapshotCustomers
      || !persistence?.snapshotReceipts || !persistence?.snapshotVouchers) {
      throw Object.assign(new Error("Die Sicherungsfunktionen wurden nicht geladen."), {
        code: "BACKUP_UNAVAILABLE",
        userMessage: "Die lokalen Daten können in diesem Browser derzeit nicht gesichert werden."
      });
    }
    return {
      settings: currentSettingsSnapshot(),
      catalog: persistence.snapshotCatalog(data, persistence.tenantId),
      customers: persistence.snapshotCustomers(data, persistence.tenantId),
      receipts: persistence.snapshotReceipts(data, persistence.tenantId),
      vouchers: persistence.snapshotVouchers(data, persistence.tenantId),
      prescriptions: persistence.snapshotPrescriptions(data, persistence.tenantId),
      treatmentRecords: state.treatmentRecordsReady
        ? { formatVersion: 1, tenantId: persistence.tenantId, updatedAt: new Date().toISOString(), treatmentRecords: cloneSettingsValue(data.treatmentRecords) }
        : persistence.emptyTreatmentRecordsRecord(persistence.tenantId)
    };
  }

  function historicalDemoRepairCanonicalRecords() {
    const allowedCases = persistence?.historicalDemoVoucherReceiptRepairConstants?.cases || [];
    const receiptIds = new Set(allowedCases.map(entry => entry.receiptId));
    const voucherReferences = new Set(allowedCases.map(entry => entry.voucherReference));
    const receipts = (Array.isArray(data.historicalDemoRepairReceipts) ? data.historicalDemoRepairReceipts : [])
      .filter(receipt => receiptIds.has(receipt?.id))
      .map(receipt => ({ ...receipt, companyId: data.companySettings.activeCompanyId }));
    const vouchers = (Array.isArray(data.historicalDemoRepairVouchers) ? data.historicalDemoRepairVouchers : [])
      .filter(voucher => voucherReferences.has(voucher?.reference))
      .map(voucher => ({ ...voucher, companyId: data.companySettings.activeCompanyId }));
    if (allowedCases.length !== 4 || receipts.length !== 4 || vouchers.length !== 4) {
      throw Object.assign(new Error("Die kanonischen historischen Testdaten wurden nicht geladen."), {
        code: "HISTORICAL_DEMO_REPAIR_CANONICAL_INPUT_INCOMPLETE",
        userMessage: "Die historischen Testdaten können derzeit nicht eindeutig geprüft werden. Es wurden keine Daten verändert."
      });
    }
    return {
      receipts: persistence.snapshotReceipts({ receipts }, persistence.tenantId),
      vouchers: persistence.snapshotVouchers({ vouchers }, persistence.tenantId)
    };
  }

  function integrityOperationOptions() {
    return {
      fallbackRecords: backupFallbackRecords(),
      canonicalRecords: historicalDemoRepairCanonicalRecords(),
      appVersion: data.version || "",
      appBuild: data.build || ""
    };
  }

  async function currentTenantSnapshot() {
    if (!persistence?.exportTenantSnapshot) {
      throw Object.assign(new Error("Die Sicherungsfunktionen wurden nicht geladen."), {
        code: "BACKUP_UNAVAILABLE",
        userMessage: "Die lokalen Daten können in diesem Browser derzeit nicht gesichert werden."
      });
    }
    return persistence.exportTenantSnapshot({
      fallbackRecords: backupFallbackRecords(),
      appVersion: data.version || "BACKUP-001",
      appBuild: data.build || ""
    });
  }

  function resetRestoreFlow(keepNotice = false) {
    pendingRestoreFile = null;
    pendingRestoreSnapshot = null;
    discardPendingBackupOutput();
    state.backupBusy = false;
    state.backupStage = "select";
    state.backupRestoreFilename = "";
    state.backupRestoreSummary = null;
    state.backupSafetyCreated = false;
    pendingRestoreSafetyConfirmation = null;
    state.backupRestoreRequiresSafety = false;
    state.integrityDiagnostic = null;
    state.integrityDiagnosticBusy = false;
    state.integrityRepairBusy = false;
    state.integrityDiagnosticNotice = "";
    state.integrityDiagnosticNoticeIsError = false;
    if (!keepNotice) {
      state.backupNotice = "";
      state.backupNoticeIsError = false;
    }
  }

  function localBackupDate(value) {
    return Number.isFinite(Date.parse(value)) ? formatGermanDateTime({ iso: value }) : "Unbekannt";
  }

  function backupNoticeMarkup() {
    if (!state.backupNotice) return "";
    return `<div class="settings-save-notice ${state.backupNoticeIsError ? "is-error" : ""}" role="${state.backupNoticeIsError ? "alert" : "status"}">${escapeHtml(state.backupNotice)}</div>`;
  }

  function backupErrorCode(error) {
    return typeof error?.code === "string" && /^[A-Z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : typeof error?.name === "string" && /^[A-Za-z0-9]+(?:Error)?$/.test(error.name)
        ? error.name
        : "UNKNOWN";
  }

  function recordBackupFailure(stage, error) {
    const safeStage = stage === "output" ? "Ausgabe" : "Vorbereitung";
    console.info(`[FRECKA] Sicherung ${safeStage} fehlgeschlagen: ${backupErrorCode(error)}`);
  }

  function backupPreparationErrorMessage(error) {
    if (error?.code === "VOUCHER_RECEIPT_INVARIANT_INVALID") {
      return "Die Sicherung kann derzeit nicht erstellt werden, weil der vorhandene Datenbestand Inkonsistenzen enthält. Neue Belege können weiterhin erstellt werden. Bitte bereinige den Datenbestand, bevor eine Sicherung erstellt wird.";
    }
    if (["BACKUP_VALIDATION_FAILED", "BACKUP_INCOMPLETE", "BACKUP_NUMBER_SEQUENCE_INVALID", "BACKUP_VOUCHER_HISTORY_INVALID"].includes(error?.code)) {
      return "Die Sicherung kann derzeit nicht erstellt werden, weil der vorhandene Datenbestand nicht vollständig konsistent ist. Deine Daten wurden nicht verändert.";
    }
    if (["PASSPHRASE_TOO_SHORT", "PASSPHRASE_TOO_LONG"].includes(error?.code)) {
      return error.userMessage;
    }
    if (error?.code === "CRYPTO_UNAVAILABLE") {
      return "Die sichere Verschlüsselung ist auf diesem Gerät derzeit nicht verfügbar.";
    }
    if (error?.code === "BACKUP_FILE_TOO_LARGE") {
      return "Die vollständige Sicherung ist für eine einzelne Datei zu groß. Es wurden keine Daten ausgelassen oder verändert.";
    }
    if (error?.code === "BACKUP_ENCRYPT_FAILED") {
      return "Die Sicherung konnte auf diesem Gerät nicht verschlüsselt werden. Bitte schließe andere Apps und versuche es erneut.";
    }
    return "Die Sicherung konnte aufgrund eines technischen Fehlers nicht erstellt werden.";
  }

  function backupOutputErrorMessage(error) {
    if (["SHARE_FILE_INVALID", "SHARE_DATA_INVALID", "BACKUP_SHARE_UNAVAILABLE"].includes(error?.code)) {
      return "Die vorbereitete Sicherungsdatei konnte auf diesem Gerät nicht geteilt werden.";
    }
    if (["SHARE_NOT_ALLOWED", "SHARE_INVALID_STATE"].includes(error?.code)) {
      return error.userMessage || "Der Teilen-Dialog konnte nicht geöffnet werden.";
    }
    return "Die vorbereitete Sicherungsdatei konnte aufgrund eines technischen Fehlers nicht ausgegeben werden.";
  }

  async function recordSuccessfulBackup() {
    const previous = cloneSettingsValue(data.backupReminder);
    const completed = persistence?.completeBackupReminder?.(data.backupReminder, Date.now());
    if (!completed) return false;
    Object.assign(data.backupReminder, completed);
    try {
      await persistCurrentSettings();
      return true;
    } catch (error) {
      Object.keys(data.backupReminder).forEach(key => { delete data.backupReminder[key]; });
      Object.assign(data.backupReminder, previous);
      return false;
    }
  }

  function discardPendingBackupOutput() {
    pendingBackupOutput = null;
    pendingBackupOutputForm = null;
    for (const id of ["backupCreateForm", "backupSafetyForm"]) {
      const form = document.getElementById(id);
      if (form) removeBackupOutputActions(form);
    }
    backupCreationEpoch += 1;
  }

  function isCurrentBackupCreation(epoch, form) {
    return epoch === backupCreationEpoch
      && state.route === "settings-backup"
      && form?.isConnected === true;
  }

  function setBackupCreateFormBusy(form, busy) {
    Array.from(form?.elements || []).forEach(control => { control.disabled = busy; });
    const submit = form?.querySelector('button[type="submit"]');
    if (submit) submit.textContent = busy ? "Sicherung wird erstellt …" : form.id === "backupSafetyForm" ? "Sicherheitsbackup vorbereiten" : "Sicherung erstellen";
  }

  function showBackupCreateNotice(form, message, isError) {
    state.backupNotice = message;
    state.backupNoticeIsError = isError;
    let notice = mainContent.querySelector(".backup-page .settings-save-notice");
    if (!notice) {
      notice = document.createElement("div");
      form.before(notice);
    } else if (notice.nextElementSibling !== form) {
      form.before(notice);
    }
    notice.className = `settings-save-notice ${isError ? "is-error" : ""}`;
    notice.setAttribute("role", isError ? "alert" : "status");
    notice.textContent = message;
    notice.scrollIntoView({ block: "nearest" });
  }

  function removeBackupOutputActions(form) {
    form.querySelectorAll('[data-action="backup-output-ready"], [data-action="backup-output-save"]').forEach(button => button.remove());
  }

  function showBackupShareAction(form, { saveOnly = false } = {}) {
    removeBackupOutputActions(form);
    const actions = [["backup-output-save", "Auf Gerät speichern"]];
    if (!saveOnly) actions.push(["backup-output-ready", "Sicherung speichern oder teilen"]);
    for (const [action, label] of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-secondary";
      button.dataset.action = action;
      button.textContent = label;
      form.append(button);
    }
  }

  function attachBackupCreateBehavior() {
    for (const id of ["backupCreateForm", "backupSafetyForm"]) {
      const form = document.getElementById(id);
      form?.addEventListener("input", () => {
        const hadPreparedOutput = Boolean(pendingBackupOutput);
        // Auch während eines Systemdialogs machen neue Eingaben dessen Ergebnis ungültig.
        discardPendingBackupOutput();
        if (id === "backupSafetyForm") {
          pendingRestoreSafetyConfirmation = null;
          state.backupSafetyCreated = false;
        }
        removeBackupOutputActions(form);
        if (hadPreparedOutput) showBackupCreateNotice(form, "Das Sicherungskennwort wurde geändert. Bitte erstelle die Sicherung erneut.", false);
      });
    }
  }

  function backupIntervalSettingsMarkup() {
    const selected = selectedBackupInterval().value;
    return `<section class="backup-card backup-interval-card" aria-labelledby="backupIntervalTitle">
      <div class="backup-interval-heading"><h2 id="backupIntervalTitle">Sicherungserinnerung</h2><p>Wähle, wann FRECKA dich nach der letzten erfolgreichen Sicherung wieder erinnert.</p></div>
      <fieldset class="backup-interval-options" data-backup-interval-settings><legend>Sicherungsintervall</legend>
        ${backupIntervalOptions.map(option => `<label class="backup-interval-option"><input type="radio" name="backupInterval" value="${option.value}" ${option.value === selected ? "checked" : ""}><span><strong>${option.label}</strong><small>Erinnerung nach ${option.afterText}</small></span></label>`).join("")}
      </fieldset>
      <p class="backup-interval-status" data-backup-interval-status role="status" aria-live="polite"></p>
    </section>`;
  }

  function backupStorageHelpMarkup() {
    return `<details class="backup-storage-help">
      <summary>Wo soll ich meine Sicherung speichern?</summary>
      <div>
        <p>Auf iPhone und iPad speicherst du die Datei über „Dateien“. Auf Android wählst du einen verfügbaren Datei- oder Speicherort.</p>
        <p>Empfehlenswert ist ein persönlicher Cloud-Ordner, zum Beispiel iCloud Drive, Google Drive oder OneDrive. Dann liegt die Sicherung nicht nur auf diesem Gerät und ist bei Verlust, Defekt oder Gerätewechsel leichter verfügbar.</p>
        <p>FRECKA selbst erhält keinen Zugriff auf deinen Cloudspeicher. Den Speicherort wählst ausschließlich du über dein Gerät.</p>
      </div>
    </details>`;
  }

  function attachBackupReminderSettingsBehavior() {
    const fieldset = document.querySelector("[data-backup-interval-settings]");
    const status = document.querySelector("[data-backup-interval-status]");
    fieldset?.addEventListener("change", async event => {
      const input = event.target.closest('input[name="backupInterval"]');
      if (!input || !input.checked) return;
      const previous = cloneSettingsValue(data.backupReminder);
      try {
        const updated = persistence?.setBackupReminderInterval?.(data.backupReminder, input.value);
        if (!updated) throw new Error("Backup interval unavailable");
        Object.keys(data.backupReminder).forEach(key => { delete data.backupReminder[key]; });
        Object.assign(data.backupReminder, updated);
        if (status) {
          status.classList.remove("is-error");
          status.textContent = "Sicherungsintervall wird gespeichert …";
        }
        await persistCurrentSettings();
        if (status) status.textContent = "Sicherungsintervall gespeichert.";
      } catch (error) {
        Object.keys(data.backupReminder).forEach(key => { delete data.backupReminder[key]; });
        Object.assign(data.backupReminder, previous);
        fieldset.querySelectorAll('input[name="backupInterval"]').forEach(control => {
          control.checked = control.value === selectedBackupInterval().value;
        });
        if (status) {
          status.classList.add("is-error");
          status.textContent = `Das Sicherungsintervall konnte nicht gespeichert werden: ${persistenceErrorMessage(error)}`;
        }
      }
    });
  }

  function restoreStepMarkup() {
    if (state.backupStage === "unlock") {
      return `<div class="backup-selected-file"><span aria-hidden="true">✓</span><div><strong>${escapeHtml(state.backupRestoreFilename)}</strong><small>Datei ausgewählt</small></div><button type="button" data-action="backup-restore-cancel">Ändern</button></div>
        <form id="backupUnlockForm" class="backup-inline-form">
          <label class="setting-field full"><span>Kennwort für deine Sicherung</span><input name="passphrase" type="password" autocomplete="current-password" minlength="${backup?.constants?.minimumPassphraseLength || 12}" maxlength="1024" required></label>
          <button class="button button-primary" type="submit" ${state.backupBusy ? "disabled" : ""}>${state.backupBusy ? "Wird geprüft …" : "Sicherung prüfen"}</button>
        </form>`;
    }
    if (state.backupStage === "preview" && state.backupRestoreSummary) {
      const summary = state.backupRestoreSummary;
      const backupCompany = companyIdentityValue({ name: summary.companyName, owner: summary.companyOwner });
      return `<article class="backup-preview" aria-label="Inhalt der geprüften Sicherung">
          <div class="backup-preview-head"><span aria-hidden="true">✓</span><div><strong>Sicherung vollständig geprüft</strong><small>${escapeHtml(state.backupRestoreFilename)}</small></div></div>
          <dl>
            <div><dt>Alle enthaltenen Unternehmen</dt><dd class="backup-company-identity">${(summary.companyProfiles || [{ name: backupCompany.name, owner: backupCompany.owner }]).map(company => `<strong>${escapeHtml(company.name || company.owner || "Nicht angegeben")}</strong>${company.name ? `<small>${escapeHtml(company.owner)}</small>` : ""}`).join("")}</dd></div>
            <div><dt>Erstellungsdatum</dt><dd>${escapeHtml(localBackupDate(summary.createdAt))}</dd></div>
            <div><dt>Geschäftsbereiche</dt><dd>${summary.businessAreas}</dd></div>
            <div><dt>Kunden</dt><dd>${summary.customers}</dd></div>
            <div><dt>Belege</dt><dd>${summary.receipts}</dd></div>
            <div><dt>Gutscheine</dt><dd>${summary.vouchers}</dd></div>
            <div><dt>Rezepte</dt><dd>${summary.prescriptions}</dd></div>
            <div><dt>Behandlungsdokumentationen</dt><dd>${summary.treatmentRecords}</dd></div>
          </dl>
        </article>
        ${state.backupRestoreRequiresSafety ? `<section class="backup-safety-card">
          <div><strong>${state.backupSafetyCreated ? "✓ Sicherheitsbackup zum Speichern oder Teilen übergeben" : "Aktuellen Stand zuerst sichern"}</strong><p>Vor der Wiederherstellung ist ein Sicherheitsbackup erforderlich. FRECKA kann nicht prüfen, ob dein Gerät die Datei tatsächlich gespeichert hat. Bewahre sie außerhalb von FRECKA auf.</p></div>
          ${state.backupSafetyCreated ? "" : `<form id="backupSafetyForm" class="backup-inline-form">
            <label class="setting-field full"><span>Neues Sicherungskennwort</span><input name="passphrase" type="password" autocomplete="new-password" minlength="${backup?.constants?.minimumPassphraseLength || 12}" maxlength="1024" required></label>
            <label class="setting-field full"><span>Sicherungskennwort wiederholen</span><input name="passphraseConfirm" type="password" autocomplete="new-password" minlength="${backup?.constants?.minimumPassphraseLength || 12}" maxlength="1024" required></label>
            <button class="button button-secondary" type="submit" ${state.backupBusy ? "disabled" : ""}>Sicherheitsbackup vorbereiten</button>
          </form>`}
        </section>` : `<p>Auf diesem Ziel sind keine gespeicherten Geschäftsvorfälle vorhanden. Wiederhergestellt wird nur der Sicherungsstand. Gleiche mögliche spätere Belege, Zahlungen und Gutscheinbewegungen vor der Weiterarbeit mit deinen übrigen Unterlagen ab. Verwende nicht parallel einen abweichenden Datenstand auf einem anderen Gerät.</p>`}
        <form id="backupRestoreConfirmForm" class="backup-restore-confirm">
          <div class="backup-destructive-warning"><strong>Lokale Daten aller Unternehmen werden vollständig ersetzt</strong><p>Einstellungen, Katalog, Kunden, Belege, Gutscheine, Rezepte und Behandlungsdokumentation werden gemeinsam überschrieben. Es erfolgt keine Zusammenführung. Vorhandene Geschäftsvorfälle und Nummernstände dürfen nicht zurückgesetzt werden. Bei einem Fehler bleibt der bisherige Stand unverändert.</p></div>
          <label><input name="restoreConfirmed" type="checkbox" required><span>Ich möchte die geprüfte Sicherung jetzt vollständig wiederherstellen.</span></label>
          <button class="button button-danger" type="submit" ${state.backupBusy || state.backupRestoreRequiresSafety && !state.backupSafetyCreated ? "disabled" : ""}>${state.backupBusy ? "Wird wiederhergestellt …" : "Sicherung wiederherstellen"}</button>
          <button class="button button-ghost" type="button" data-action="backup-restore-cancel">Abbrechen</button>
        </form>`;
    }
    return `<label class="backup-file-picker">
        <input id="backupRestoreFile" type="file">
        <span aria-hidden="true">↥</span><strong>Sicherungsdatei auswählen</strong><small>Auf iPhone und iPad über „Dateien“ auswählen. Der Dateiinhalt wird anschließend sicher geprüft.</small>
      </label>`;
  }

  function attachBackupFileBehavior() {
    document.getElementById("backupRestoreFile")?.addEventListener("change", event => {
      const file = event.target.files?.[0] || null;
      if (!file) return;
      discardPendingBackupOutput();
      pendingRestoreFile = file;
      pendingRestoreSnapshot = null;
      state.backupStage = "unlock";
      state.backupRestoreFilename = file.name;
      state.backupRestoreSummary = null;
      state.backupSafetyCreated = false;
      pendingRestoreSafetyConfirmation = null;
      state.backupNotice = "";
      state.backupNoticeIsError = false;
      renderSettingsBackup();
    });
  }

  function integrityDiagnosticText(report) {
    if (!report) return "";
    const status = report.status === "consistent" ? "KONSISTENT" : "INKONSISTENT";
    const details = report.details ? JSON.stringify(report.details, null, 2) : "Keine betroffenen technischen Datensätze.";
    const repair = report.historicalDemoRepair;
    const repairDetails = repair ? JSON.stringify(repair, null, 2) : "Keine historische Testdatenprüfung verfügbar.";
    return [
      "FRECKA – Lokale Datenintegritätsdiagnose",
      `Format: ${report.diagnosticFormat || "–"} v${report.diagnosticFormatVersion || "–"}`,
      `Erstellt: ${report.createdAt || "–"}`,
      `App: ${report.app?.version || "–"} / ${report.app?.build || "–"}`,
      `Datenbankschema: ${report.appDataSchemaVersion ?? "–"}`,
      "",
      `Ergebnis: ${status}`,
      `Prüfcode: ${report.validation?.code || "–"}`,
      `Invariante: ${report.validation?.invariant || "–"}`,
      `Beschreibung: ${report.validation?.message || "–"}`,
      "",
      "Technische Fehlerkategorien:",
      details,
      "",
      "Historische Demo-Gutscheinverkaufsbelege:",
      repairDetails,
      "",
      `Versionszuordnung: ${report.recordVersionAssessment?.status || "–"}`,
      report.recordVersionAssessment?.reason || "",
      "",
      "Datenschutzgrenze:",
      "Nur lokale Read-only-Prüfung. Keine automatische Reparatur. Keine Serverübertragung.",
      report.privacy?.includedFields || ""
    ].filter((line, index, lines) => line !== "" || lines[index - 1] !== "").join("\n");
  }

  function integrityDiagnosticFilename(report) {
    const parsed = new Date(report?.createdAt || Date.now());
    const stamp = Number.isFinite(parsed.getTime())
      ? parsed.toISOString().slice(0, 16).replace("T", "-").replace(":", "")
      : "unbekannt";
    return `FRECKA-Diagnose-${stamp}.txt`;
  }

  function integrityDiagnosticMarkup() {
    const report = state.integrityDiagnostic;
    const notice = state.integrityDiagnosticNotice
      ? `<div class="settings-save-notice ${state.integrityDiagnosticNoticeIsError ? "is-error" : ""}" role="${state.integrityDiagnosticNoticeIsError ? "alert" : "status"}">${escapeHtml(state.integrityDiagnosticNotice)}</div>`
      : "";
    const repair = report?.historicalDemoRepair;
    const repairAction = repair?.status === "repairable"
      ? `<div class="integrity-repair-action">
          <strong>Alte FRECKA-Testdaten können sicher ergänzt werden</strong>
          <p>Betroffen sind ausschließlich bekannte historische Demo-Gutscheinverkaufsbelege. Neue Belege und echte Geschäftsdaten werden nicht verändert. Die Reparatur erfolgt lokal und ohne Serverübertragung.</p>
          <button class="button button-primary" type="button" data-action="integrity-demo-repair" ${state.integrityRepairBusy ? "disabled" : ""}>${state.integrityRepairBusy ? "Testdaten werden geprüft …" : "Historische Testdaten reparieren"}</button>
        </div>`
      : repair?.status === "blocked"
      ? `<div class="integrity-repair-action is-blocked"><strong>Keine automatische Reparatur möglich</strong><p>Dieser Datenbestand erfüllt die eng begrenzten Sicherheitsbedingungen nicht. Es wurden keine Daten verändert. Die technischen Gründe stehen im Diagnosebericht.</p></div>`
      : "";
    const result = report ? `<div class="integrity-diagnostic-result ${report.status === "consistent" ? "is-consistent" : "is-inconsistent"}">
      <strong>${report.status === "consistent" ? "Keine Integritätsverletzung gefunden" : "Integritätsverletzung gefunden"}</strong>
      <span>${escapeHtml(report.validation?.invariant || report.validation?.code || "Unbekannte Prüfung")}</span>
      <pre>${escapeHtml(integrityDiagnosticText(report))}</pre>
      <button class="button button-secondary" type="button" data-action="integrity-diagnostic-share">Diagnose teilen oder speichern</button>
      ${repairAction}
    </div>` : "";
    return `<section id="integrityDiagnosticPanel" class="backup-card integrity-diagnostic-card">
      <h2>Lokale Datenintegrität prüfen</h2>
      <p class="backup-card-copy">Diese technische Diagnose liest den aktuellen Datenbestand ausschließlich lokal. Sie verändert und repariert keine Daten und überträgt nichts an einen Server.</p>
      ${notice}
      <button class="button button-secondary" type="button" data-action="integrity-diagnostic-run" ${state.integrityDiagnosticBusy ? "disabled" : ""}>${state.integrityDiagnosticBusy ? "Daten werden geprüft …" : "Diagnose erstellen"}</button>
      ${result}
    </section>`;
  }

  function updateIntegrityDiagnosticPanel() {
    const panel = document.getElementById("integrityDiagnosticPanel");
    if (panel) panel.outerHTML = integrityDiagnosticMarkup();
  }

  function renderSettingsBackup() {
    mainContent.innerHTML = `<section class="flow-page settings-form-page backup-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Sicherung & Wiederherstellung</h1>
        <p class="page-copy">Alle lokalen FRECKA-Daten dieses Betriebs in einer verschlüsselten Datei sichern.</p>
      </div>
      ${backupNoticeMarkup()}
      <section class="backup-intro"><span aria-hidden="true">⌂</span><div><strong>Deine Daten bleiben bei dir</strong><p>Die Datei wird auf diesem Gerät verschlüsselt und nur an den von dir gewählten Speicherort übergeben. Es findet keine Serverübertragung statt.</p></div></section>
      ${backupIntervalSettingsMarkup()}
      ${backupStorageHelpMarkup()}
      <form id="backupCreateForm" class="settings-form backup-card">
        ${cardTitle("Neue Sicherung erstellen", "backup")}
        <p class="backup-card-copy">Die Sicherung enthält Einstellungen, Katalog, Kunden, Belege und Gutscheine einschließlich ihrer Historien.</p>
        <label class="setting-field full"><span>Sicherungskennwort</span><input name="passphrase" type="password" autocomplete="new-password" minlength="${backup?.constants?.minimumPassphraseLength || 12}" maxlength="1024" required><small>Mindestens ${backup?.constants?.minimumPassphraseLength || 12} Zeichen. FRECKA speichert dieses Kennwort nicht.</small></label>
        <label class="setting-field full"><span>Sicherungskennwort wiederholen</span><input name="passphraseConfirm" type="password" autocomplete="new-password" minlength="${backup?.constants?.minimumPassphraseLength || 12}" maxlength="1024" required></label>
        <div class="backup-passphrase-warning"><strong>Sicherungskennwort sicher aufbewahren</strong><p>Bewahre dieses Sicherungskennwort an einem sicheren Ort auf. Ohne dieses Kennwort kann FRECKA deine Sicherung nicht wiederherstellen.</p></div>
        <button class="button button-primary" type="submit" ${state.backupBusy ? "disabled" : ""}>${state.backupBusy ? "Sicherung wird erstellt …" : "Sicherung erstellen"}</button>
      </form>
      <section class="backup-card backup-restore-card">
        ${cardTitle("Sicherung wiederherstellen", "backup")}
        <p class="backup-card-copy">FRECKA entschlüsselt und prüft die gesamte Datei, bevor lokale Daten verändert werden.</p>
        ${restoreStepMarkup()}
      </section>
      ${integrityDiagnosticMarkup()}
      <p class="prototype-note">Die Sicherung wird ausschließlich lokal verarbeitet. Sicherungskennwörter werden weder protokolliert noch gespeichert.</p>
    </section>`;
    attachBackupReminderSettingsBehavior();
    attachBackupCreateBehavior();
    attachBackupFileBehavior();
  }

  function resetExportFlow() {
    state.exportBusy = false;
    state.exportNotice = "";
    state.exportNoticeIsError = false;
    state.exportResult = null;
    state.exportResultView = "";
  }

  function exportNoticeMarkup() {
    if (!state.exportNotice) return "";
    return `<div class="settings-save-notice ${state.exportNoticeIsError ? "is-error" : ""}" role="${state.exportNoticeIsError ? "alert" : "status"}">${escapeHtml(state.exportNotice)}</div>`;
  }

  function exportFileContent(fileOrContent) {
    return fileOrContent && typeof fileOrContent === "object" && "content" in fileOrContent
      ? fileOrContent.content
      : fileOrContent;
  }

  function formatExportFileSize(fileOrContent) {
    const content = exportFileContent(fileOrContent);
    const bytes = Number.isFinite(Number(fileOrContent?.size))
      ? Number(fileOrContent.size)
      : content instanceof Blob ? content.size : new Blob([content ?? ""]).size;
    if (bytes < 1024) return `${bytes} Byte`;
    if (bytes < 1024 * 1024) return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(bytes / 1024)} KB`;
    return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(bytes / (1024 * 1024))} MB`;
  }

  function downloadExportFile(file) {
    if (!file?.name) return;
    const content = exportFileContent(file);
    if (content == null) return;
    const blob = content instanceof Blob ? content : new Blob([content], { type: file.mimeType || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const defaultExportShareFiles = new Set(["Belege.csv", "Belegpositionen.csv", "Gutscheine.csv", "Gutschein-Historie.csv", "Export-Info.txt"]);

  function exportShareSelectionMarkup() {
    const files = state.exportResult?.files || [];
    return `<form id="exportShareForm" class="export-share-form">
      <p>Wähle die Dateien. FRECKA versendet nichts automatisch; das Ziel bestimmst du anschließend im Teilen-Dialog deines Geräts.</p>
      <fieldset><legend>Dateien auswählen</legend>
        ${files.map(file => `<label class="export-share-file"><input type="checkbox" name="exportShareFile" value="${escapeHtml(file.name)}" ${defaultExportShareFiles.has(file.name) ? "checked" : ""}><span><strong>${escapeHtml(file.name)}</strong><small>${escapeHtml(formatExportFileSize(file))}</small></span></label>`).join("")}
      </fieldset>
      ${files.some(file => file.name === "Kunden.csv") ? `<p class="export-share-privacy">Kunden.csv bleibt bewusst abgewählt, bis du die Datei ausdrücklich auswählst.</p>` : ""}
      <div id="exportShareNotice" class="export-share-notice" hidden></div>
      <button class="button button-primary" type="button" data-export-share-selected>Ausgewählte Dateien teilen</button>
    </form>`;
  }

  function exportFileForSharing(file) {
    const mimeType = String(file.mimeType || (file.name.endsWith(".csv") ? "text/csv" : "text/plain")).split(";")[0];
    return shareService.createFile(exportFileContent(file), { name: file.name, type: mimeType });
  }

  function showExportShareFallback(message) {
    if (bottomSheetBackdrop.hidden) openBottomSheet("Export auf Gerät speichern", "");
    bottomSheetContent.innerHTML = `<div class="export-share-fallback" role="status"><span aria-hidden="true">⇩</span><strong>Gemeinsames Teilen ist hier nicht verfügbar</strong><p>${escapeHtml(message)}</p><button class="button button-primary" type="button" data-export-share-save>Auf Gerät speichern</button></div>`;
  }

  function exportResultMarkup() {
    const result = state.exportResult;
    if (!result) return "";
    const projection = result.projection;
    const isPackage = Boolean(result.packageFile);
    const exportCompany = companyIdentityValue({ name: projection.companyName, owner: projection.companyOwner });
    const saveFiles = !isPackage && state.exportResultView === "save" ? `<section class="export-result-panel" aria-labelledby="exportSaveTitle">
      <div><h3 id="exportSaveTitle">Auf Gerät speichern</h3><p>Wähle die Dateien aus, die du lokal speichern möchtest.</p></div>
      <div class="export-file-list" aria-label="Exportdateien speichern">
        ${result.files.map(file => `<button class="export-file" type="button" data-export-download="${escapeHtml(file.name)}"><span aria-hidden="true">⇩</span><span><strong>${escapeHtml(file.name)}</strong><small>${escapeHtml(formatExportFileSize(file))}</small></span><em>Speichern</em></button>`).join("")}
      </div>
      <p class="export-download-note">Die Dateien werden einzeln gespeichert. So vermeidet FRECKA blockierte Mehrfachdownloads und benötigt keine zusätzliche ZIP-Bibliothek.</p>
    </section>` : "";
    const inspectFiles = state.exportResultView === "view" ? `<section class="export-result-panel" aria-labelledby="exportViewTitle">
      <div><h3 id="exportViewTitle">Dateien ansehen</h3><p>Die Vorschau bleibt lokal auf diesem Gerät.</p></div>
      <div class="export-preview-list">
        ${result.files.map(file => `<details class="export-file-preview"><summary><span aria-hidden="true">≡</span><span><strong>${escapeHtml(file.name)}</strong><small>${escapeHtml(formatExportFileSize(file))}</small></span><em>Ansehen</em></summary><pre tabindex="0">${escapeHtml(file.content.length > 4000 ? `${file.content.slice(0, 4000)}\n…` : file.content)}</pre></details>`).join("")}
        ${isPackage ? `<section class="export-package-pdf-list"><h4>Belegdokumente</h4>${result.entries.filter(entry => entry.kind === "receipt-pdf").map(entry => `<div><span aria-hidden="true">PDF</span><strong>${escapeHtml(entry.name)}</strong><small>${escapeHtml(formatExportFileSize(entry))}</small></div>`).join("") || `<p>Keine Belege im gewählten Zeitraum.</p>`}</section>` : ""}
      </div>
    </section>` : "";
    return `<section class="export-result" aria-labelledby="exportResultTitle">
      <div class="export-result-head"><span aria-hidden="true">✓</span><div><h2 id="exportResultTitle">${isPackage ? "Exportpaket ist vorbereitet" : "Export ist vorbereitet"}</h2><p>${escapeHtml([exportCompany.name, exportCompany.owner].filter(Boolean).join(" · "))} · ${escapeHtml(formatGermanDateTime({ iso: projection.generatedAt }))}</p><small>${projection.receipts.length} ${projection.receipts.length === 1 ? "Beleg" : "Belege"} · ${projection.receiptPositions.length} ${projection.receiptPositions.length === 1 ? "Position" : "Positionen"} · ${projection.vouchers.length} ${projection.vouchers.length === 1 ? "Gutschein" : "Gutscheine"} · ${projection.voucherHistory.length} ${projection.voucherHistory.length === 1 ? "Historieneintrag" : "Historieneinträge"}${isPackage ? ` · ${result.pdfCount} PDF` : ""}</small></div></div>
      ${isPackage ? `<p class="export-package-file"><strong>${escapeHtml(result.packageFile.name)}</strong><small>${escapeHtml(formatExportFileSize(result.packageFile))} · vollständig lokal erzeugt</small></p>` : ""}
      <div class="export-result-actions" aria-label="Export verwenden">
        <button class="export-result-action is-primary" type="button" data-export-result-action="save" ${isPackage ? "" : `aria-expanded="${state.exportResultView === "save" ? "true" : "false"}"`}><span aria-hidden="true">⇩</span><span><strong>Auf Gerät speichern</strong><small>${isPackage ? "Ein ZIP-Gesamtpaket speichern" : "Exportdateien lokal ablegen"}</small></span></button>
        <button class="export-result-action" type="button" data-export-result-action="send"><span aria-hidden="true">↗</span><span><strong>An Steuerberatung senden</strong><small>${isPackage ? "ZIP-Paket über das Gerät teilen" : "Dateien auswählen und teilen"}</small></span></button>
        <button class="export-result-action" type="button" data-export-result-action="view" aria-expanded="${state.exportResultView === "view" ? "true" : "false"}"><span aria-hidden="true">≡</span><span><strong>Dateien ansehen</strong><small>Inhalt lokal prüfen</small></span></button>
      </div>
      ${saveFiles}${inspectFiles}
    </section>`;
  }

  function attachExportFormBehavior() {
    const form = document.getElementById("exportForm");
    form?.addEventListener("change", () => {
      const formData = new FormData(form);
      const nextType = String(formData.get("exportType") || "tax-advisor");
      state.exportType = nextType;
      state.exportPeriodType = String(formData.get("periodType") || "current-month");
      state.exportBusinessAreaId = String(formData.get("businessAreaId") || "all");
      if (nextType === "own-data") state.exportIncludeCustomers = formData.has("includeCustomers");
      state.exportDateFrom = String(formData.get("dateFrom") || state.exportDateFrom || "");
      state.exportDateTo = String(formData.get("dateTo") || state.exportDateTo || "");
      if (state.exportPeriodType === "custom" && (!state.exportDateFrom || !state.exportDateTo)) {
        const fallbackRange = exportApi?.resolvePeriod?.("current-month");
        state.exportDateFrom = fallbackRange?.dateFrom || "";
        state.exportDateTo = fallbackRange?.dateTo || "";
      }
      state.exportResult = null;
      state.exportResultView = "";
      state.exportNotice = "";
      state.exportNoticeIsError = false;
      renderSettingsExport();
    });
  }

  function renderSettingsExport() {
    const customDates = state.exportPeriodType === "custom";
    const includeCustomers = state.exportType === "own-data";
    mainContent.innerHTML = `<section class="flow-page settings-form-page export-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Export</h1>
        <p class="page-copy">Steuerberatung als vollständiges ZIP-Paket oder Datenexport (CSV) als Einzeldateien ausgeben.</p>
      </div>
      ${exportNoticeMarkup()}
      <section class="export-privacy"><span aria-hidden="true">⌂</span><div><strong>Bleibt vollständig auf diesem Gerät</strong><p>FRECKA liest einmal den zentralen, geprüften Datensnapshot. Der Export verändert keine Geschäftsdaten und wird an keinen Server übertragen.</p></div></section>
      <form id="exportForm" class="settings-form export-form">
        ${cardTitle("Export zusammenstellen", "export")}
        <fieldset class="export-choice-group"><legend>Wofür brauchst du den Export?</legend>
          <label class="export-choice"><input type="radio" name="exportType" value="tax-advisor" ${state.exportType === "tax-advisor" ? "checked" : ""}><span><strong>Steuerberatung</strong><small>Ein ZIP-Paket mit Übersicht, CSV-Daten und allen gefilterten Beleg-PDFs – ohne Kundenstammdatendatei</small></span></label>
          <label class="export-choice"><input type="radio" name="exportType" value="own-data" ${state.exportType === "own-data" ? "checked" : ""}><span><strong>Datenexport (CSV)</strong><small>Daten des aktuell ausgewählten Unternehmens für den gewählten Zeitraum und Geschäftsbereich. Zugeordnete Kundendaten können optional einbezogen werden. Kein Backup und kein installationsweiter Gesamtexport.</small></span></label>
        </fieldset>
        <div class="export-filter-grid">
          <label class="setting-field"><span>Zeitraum</span><select name="periodType"><option value="current-month" ${state.exportPeriodType === "current-month" ? "selected" : ""}>Aktueller Monat</option><option value="last-month" ${state.exportPeriodType === "last-month" ? "selected" : ""}>Letzter Monat</option><option value="custom" ${customDates ? "selected" : ""}>Eigenes Datum</option></select></label>
          <label class="setting-field"><span>Geschäftsbereich</span><select name="businessAreaId"><option value="all">Alle Geschäftsbereiche</option>${data.businessAreas.map(area => `<option value="${escapeHtml(area.id)}" ${state.exportBusinessAreaId === area.id ? "selected" : ""}>${escapeHtml(area.label)}</option>`).join("")}</select></label>
          ${customDates ? `<label class="setting-field"><span>Von</span><input type="date" name="dateFrom" value="${escapeHtml(state.exportDateFrom)}" required></label><label class="setting-field"><span>Bis</span><input type="date" name="dateTo" value="${escapeHtml(state.exportDateTo)}" required></label>` : ""}
        </div>
        ${includeCustomers ? `<label class="export-customer-option"><input type="checkbox" name="includeCustomers" ${state.exportIncludeCustomers ? "checked" : ""}><span><strong>Zugeordnete Kunden einschließen</strong><small>Es werden nur Kunden exportiert, die in den gefilterten Belegen oder Gutscheinen vorkommen.</small></span></label>` : ""}
        <div class="export-format-note"><strong>${state.exportType === "tax-advisor" ? "ZIP-Paket mit dokumentierten CSV-Dateien" : "CSV-Standard in FRECKA"}</strong><p>UTF-8, Semikolon, deutsche Dezimaldarstellung und Schutz vor Tabellenformeln. Datum: TT.MM.JJJJ, Uhrzeit: HH:mm.${state.exportType === "tax-advisor" ? " Beleg-PDFs entstehen aus der zentralen Dokumentenengine." : ""}</p></div>
        <button class="button button-primary" type="submit" ${state.exportBusy ? "disabled" : ""}>${state.exportBusy ? "Export wird erstellt …" : state.exportType === "tax-advisor" ? "Exportpaket erstellen" : "Export vorbereiten"}</button>
      </form>
      ${exportResultMarkup()}
      <p class="prototype-note">Keine DATEV-Importschnittstelle. Keine automatische E-Mail, keine Serverübertragung und keine neue steuerliche Bewertung von Gutscheinen.</p>
    </section>`;
    attachExportFormBehavior();
  }

  function applyRestoredTenantRecords(records) {
    // Restore also replaces the data context when the active profile ID is unchanged.
    resetCheckoutInvoice();
    resetSetupTransientState();
    applySettingsRecord(records.settings);
    applyCatalogRecord(records.catalog);
    applyCustomersRecord(records.customers);
    applyReceiptsRecord(records.receipts);
    applyVouchersRecord(records.vouchers);
    applyPrescriptionsRecord(records.prescriptions);
    applyTreatmentRecordsRecord(records.treatmentRecords);
    state.prescriptionDraft = null;
    state.prescriptionDetailId = null;
    state.prescriptionNotice = "";
    state.cart = [];
    state.customerFilter = "active";
    state.customerSearch = "";
    state.selectedCustomerId = null;
    state.customerChoice = "none";
    resetCheckoutTreatmentDocumentation();
    state.finishedReceipt = null;
    state.receiptDetailId = null;
    state.voucherDetailReference = null;
    state.receiptsReadyForWrites = true;
    state.vouchersReadyForWrites = true;
    refreshSettingsDerivedState();
    refreshBusinessSwitcher();
  }

  function companyLogoCardMarkup() {
    const logo = resolvedLogoForReference(data.company.logo);
    return `<section class="settings-form-card settings-logo-card" data-company-logo-card>
      <div class="settings-logo-placeholder">${logo ? `<img src="${escapeHtml(logo.dataUrl)}" alt="Aktuelles Unternehmenslogo">` : `<span aria-hidden="true">Logo</span>`}</div>
      <div class="settings-logo-copy"><h2>Unternehmenslogo</h2><p>${logo ? `${escapeHtml(logo.fileName)} · ${Math.max(1, Math.round(logo.size / 1024))} KB` : "Kein Logo hinterlegt"}</p>
        <div class="settings-logo-actions">
          <button class="button button-secondary" type="button" data-company-logo-select>${logo ? "Logo ersetzen" : "Logo auswählen"}</button>
          <input class="logo-file-input" type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" data-company-logo-input aria-label="Unternehmenslogo auswählen">
          ${logo ? `<button class="button button-ghost" type="button" data-action="company-logo-remove">Logo entfernen</button>` : ""}
        </div>
      </div>
      <div class="logo-recommendations"><strong>Zulässige Formate</strong><span>PNG · JPEG</span><strong>Maximale Dateigröße</strong><span>1 MB</span><small>Quadratisch und mindestens 600 × 600 Pixel empfohlen. Ein transparenter PNG-Hintergrund ist häufig am flexibelsten.</small></div>
      <p class="company-logo-default-note">Dieses Logo wird lokal gespeichert. Die echte Logoausgabe in PDFs und im öffentlichen QR-Viewer folgt in einem eigenen Produktblock.</p>
    </section>`;
  }

  function showCompanySettingsNotice(message, isError = false) {
    state.settingsNotice = message;
    state.settingsNoticeIsError = isError;
    const notice = document.getElementById("companySettingsNotice");
    if (!notice) return;
    notice.hidden = !message;
    notice.classList.toggle("is-error", isError);
    notice.setAttribute("role", isError ? "alert" : "status");
    notice.textContent = message;
  }

  function detectBrandLogoMime(bytes) {
    const isPng = bytes.length >= 20
      && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value)
      && [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82].every((value, index) => bytes[bytes.length - 8 + index] === value);
    if (isPng) return "image/png";
    const isJpeg = bytes.length >= 4
      && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
    return isJpeg ? "image/jpeg" : "";
  }

  function logoBytesDataUrl(bytes, mimeType) {
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 32768) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
    }
    return `data:${mimeType};base64,${btoa(binary)}`;
  }

  function readLogoFileBytes(file) {
    if (typeof file?.arrayBuffer === "function") {
      return file.arrayBuffer().then(buffer => new Uint8Array(buffer));
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => resolve(new Uint8Array(reader.result)));
      reader.addEventListener("error", () => reject(reader.error || new Error("Logo file read failed")));
      reader.readAsArrayBuffer(file);
    });
  }

  function createBrandLogoId(prefix) {
    const suffix = crypto.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    return `${prefix}-${suffix}`.slice(0, 128);
  }

  async function prepareBrandLogo(file, { subject, idPrefix, fallbackName }) {
    const maxBytes = persistence?.constants?.companyLogoMaxBytes || 1024 * 1024;
    if (!file || typeof file.size !== "number" || file.size < 1) {
      throw Object.assign(new Error("Empty logo file"), { userMessage: "Bitte eine PNG- oder JPEG-Datei auswählen." });
    }
    if (file.size > maxBytes) {
      throw Object.assign(new Error("Logo file too large"), { userMessage: `Das ${subject} darf maximal 1 MB groß sein.` });
    }
    const declaredType = String(file.type || "").toLowerCase();
    if (!["image/png", "image/jpeg"].includes(declaredType)) {
      throw Object.assign(new Error("Unsupported logo MIME type"), { userMessage: `Als ${subject} sind ausschließlich PNG- und JPEG-Dateien zulässig.` });
    }
    const bytes = await readLogoFileBytes(file);
    const mimeType = detectBrandLogoMime(bytes);
    if (!mimeType || declaredType !== mimeType) {
      throw Object.assign(new Error("Logo signature mismatch"), { userMessage: "Die ausgewählte Datei ist kein gültiges PNG- oder JPEG-Bild." });
    }
    const updatedAt = new Date().toISOString();
    return {
      formatVersion: persistence?.constants?.companyLogoFormatVersion || 1,
      id: createBrandLogoId(idPrefix),
      name: String(file.name || `${fallbackName}.${mimeType === "image/png" ? "png" : "jpg"}`).trim().slice(0, 120),
      mimeType,
      size: bytes.length,
      dataUrl: logoBytesDataUrl(bytes, mimeType),
      updatedAt
    };
  }

  function prepareCompanyLogo(file) {
    return prepareBrandLogo(file, {
      subject: "Unternehmenslogo",
      idPrefix: "company-logo",
      fallbackName: "Unternehmenslogo"
    });
  }

  function prepareBusinessAreaLogo(file) {
    return prepareBrandLogo(file, {
      subject: "Geschäftsbereichslogo",
      idPrefix: "business-logo",
      fallbackName: "Geschäftsbereichslogo"
    });
  }

  async function saveCompanyLogo(nextLogo) {
    const previousCompany = cloneSettingsValue(data.company);
    const previousLogoAssets = cloneSettingsValue(data.logoAssets);
    const registration = nextLogo
      ? persistence.registerLogoAsset(data.logoAssets, nextLogo)
      : { assets: data.logoAssets, reference: null };
    const assignmentChanged = logoAssetId(previousCompany.logo) !== logoAssetId(registration.reference);
    const changedAt = assignmentChanged
      ? registration.reference?.updatedAt || new Date().toISOString()
      : previousCompany.updatedAt;
    replaceSettingsArray(data.logoAssets, registration.assets);
    data.company.logo = registration.reference;
    data.company.updatedAt = changedAt;
    try {
      await persistCurrentSettings();
      showCompanySettingsNotice(nextLogo ? "Unternehmenslogo wurde lokal gespeichert." : "Unternehmenslogo wurde entfernt.");
    } catch (error) {
      Object.keys(data.company).forEach(key => { delete data.company[key]; });
      Object.assign(data.company, previousCompany);
      replaceSettingsArray(data.logoAssets, previousLogoAssets);
      showCompanySettingsNotice(`Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)}`, true);
    }
    const card = mainContent.querySelector("[data-company-logo-card]");
    if (card) {
      card.outerHTML = companyLogoCardMarkup();
      attachCompanyLogoBehavior();
    }
  }

  function showBusinessAreaSettingsNotice(message, isError = false) {
    state.businessAreaSettingsNotice = message;
    const notice = document.getElementById("businessAreaSettingsNotice");
    if (!notice) return;
    notice.hidden = !message;
    notice.classList.toggle("is-error", isError);
    notice.setAttribute("role", isError ? "alert" : "status");
    notice.textContent = message;
  }

  async function saveBusinessAreaLogo(area, nextLogo) {
    const previousLogo = cloneSettingsValue(area.logo);
    const previousMode = area.logoMode;
    const previousLogoAssets = cloneSettingsValue(data.logoAssets);
    const registration = nextLogo
      ? persistence.registerLogoAsset(data.logoAssets, nextLogo)
      : { assets: data.logoAssets, reference: null };
    replaceSettingsArray(data.logoAssets, registration.assets);
    area.logo = registration.reference;
    area.logoMode = nextLogo ? "custom" : "company";
    try {
      await persistCurrentSettings();
      showBusinessAreaSettingsNotice(nextLogo
        ? `Das Logo für ${area.label} wurde lokal gespeichert.`
        : data.company.logo
          ? `Das eigene Logo für ${area.label} wurde entfernt. Das Unternehmenslogo wird verwendet.`
          : `Das eigene Logo für ${area.label} wurde entfernt. Dokumente verwenden die textbasierte Unternehmensdarstellung.`);
      return true;
    } catch (error) {
      const currentArea = data.businessAreas.find(entry => entry.id === area.id);
      if (currentArea) {
        currentArea.logo = previousLogo;
        currentArea.logoMode = previousMode;
      }
      replaceSettingsArray(data.logoAssets, previousLogoAssets);
      showBusinessAreaSettingsNotice(`Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)}`, true);
      return false;
    }
  }

  function attachCompanyLogoBehavior() {
    const input = mainContent.querySelector("[data-company-logo-input]");
    const selectButton = mainContent.querySelector("[data-company-logo-select]");
    selectButton?.addEventListener("click", () => input?.click());
    input?.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      input.disabled = true;
      try {
        await saveCompanyLogo(await prepareCompanyLogo(file));
      } catch (error) {
        showCompanySettingsNotice(error?.userMessage || "Das Unternehmenslogo konnte nicht verarbeitet werden.", true);
        input.disabled = false;
        input.value = "";
      }
    });
  }

  function renderCompanySettings() {
    const company = data.company;
    const activeProfile = activeProfileRecord();
    const profiles = currentSettingsRecord?.companies || [];
    const numbering = activeProfile?.receiptSettings?.numbering || data.receiptSettings.numbering;
    const activeStatus = activeCompanyProductiveStatus();
    const activeStatusLabel = activeStatus.betaProductiveTestEffective
      ? "Beta-Testmodus"
      : activeStatus.productive ? "Produktiv" : "Aktivierung erforderlich";
    const activeStatusClass = activeStatus.betaProductiveTestEffective
      ? "is-beta-test"
      : activeStatus.productive ? "is-productive" : "needs-activation";
    const betaTestCard = activeStatus.code === "activation_required" && activeStatus.betaProductiveTestAvailable
      ? `<section class="company-beta-test-card" aria-labelledby="companyBetaTestTitle">
          <div><p class="eyebrow">Temporäre Testfunktion</p><h2 id="companyBetaTestTitle">Beta-Testfreigabe</h2></div>
          <p>Dieses Unternehmensprofil ist nicht regulär aktiviert. Für den Betatest kann die produktive Nutzung auf diesem Gerät vorübergehend freigegeben werden.</p>
          <div class="company-beta-test-state ${activeStatus.betaProductiveTestEffective ? "is-active" : ""}"><strong>${activeStatus.betaProductiveTestEffective ? "Beta-Testmodus aktiv" : "Aktivierung erforderlich"}</strong><span>${activeStatus.betaProductiveTestEffective ? "Dies ist keine reguläre Lizenz. Die Freigabe gilt nur lokal in diesem Beta-Build." : "Ohne Beta-Testfreigabe bleiben neue produktive Vorgänge gesperrt."}</span></div>
          <button class="button ${activeStatus.betaProductiveTestEffective ? "button-secondary" : "button-primary"}" type="button" data-company-beta-test="${activeStatus.betaProductiveTestEffective ? "disable" : "enable"}">${activeStatus.betaProductiveTestEffective ? "Beta-Testfreigabe deaktivieren" : "Für Betatest freigeben"}</button>
          <small>Die Freigabe ist installations- und buildgebunden, wird nicht als Lizenz gespeichert und nicht in Sicherungen übertragen.</small>
        </section>`
      : "";
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Unternehmen</h1>
        <p class="page-copy">Unternehmensprofile auf dieser Installation verwalten.</p>
      </div>
      <section class="company-profile-manager" aria-labelledby="companyProfilesTitle">
        <div class="company-profile-manager-head"><div><p class="eyebrow">Aktiver Kontext</p><h2 id="companyProfilesTitle">${escapeHtml(companyDisplayName(company))}</h2></div><span class="company-profile-status ${activeStatusClass}">${activeStatusLabel}</span></div>
        <p>${activeStatus.betaProductiveTestEffective ? "Neue Geschäftsvorgänge sind vorübergehend für den Betatest freigegeben. Eine eigene reguläre Aktivierung ist weiterhin erforderlich." : activeStatus.productive ? "Neue Geschäftsvorgänge werden diesem Unternehmen zugeordnet." : "Dieses Unternehmen kann konfiguriert werden. Für die produktive Nutzung ist eine eigene Aktivierung erforderlich."}</p>
        <div class="company-profile-list" role="list">${profiles.map(profile => {
          const selected = profile.id === activeCompanyId();
          const status = persistence.companyProductiveStatus(currentSettingsRecord, profile.id, data.build);
          const statusText = status.betaProductiveTestEffective
            ? "Aktivierung erforderlich · Beta-Testfreigabe aktiv"
            : status.productive ? "produktiv" : "Aktivierung erforderlich";
          return `<article class="company-profile-item ${selected ? "is-active" : ""}" role="listitem"><div><strong>${escapeHtml(companyDisplayName(profile.company))}</strong><small>${profile.receiptSettings?.numbering?.profileCode ? `Kürzel ${escapeHtml(profile.receiptSettings.numbering.profileCode)}` : "Bestehender Nummernmodus"} · ${statusText}</small></div>${selected ? '<span aria-label="Aktiv">✓ Aktiv</span>' : `<button class="button button-secondary" type="button" data-company-switch="${escapeHtml(profile.id)}">Auswählen</button>`}</article>`;
        }).join("")}</div>
        <button class="button button-secondary" type="button" data-action="company-create-open">+ Weiteres Unternehmen anlegen</button>
      </section>
      ${betaTestCard}
      ${state.companySwitchNotice ? `<div class="settings-save-notice ${state.companySwitchNoticeIsError ? "is-error" : ""}" role="${state.companySwitchNoticeIsError ? "alert" : "status"}">${escapeHtml(state.companySwitchNotice)}</div>` : ""}
      <div id="companySettingsNotice" class="settings-save-notice ${state.settingsNoticeIsError ? "is-error" : ""}" role="${state.settingsNoticeIsError ? "alert" : "status"}" ${state.settingsNotice ? "" : "hidden"}>${escapeHtml(state.settingsNotice)}</div>
      ${state.companyCreateOpen ? `<form id="companyCreateForm" class="settings-form company-create-form">
        <section class="settings-form-card"><h2>Weiteres Unternehmen anlegen</h2><p class="settings-neutral-note">Ein eigenes Profil ist für eine rechtlich oder steuerlich getrennte Unternehmenseinheit gedacht. Mehrere Geschäftsbereiche oder Leistungsorte desselben Unternehmens benötigen kein weiteres Profil.</p>
          <label class="setting-field full"><span>Geschäftsbezeichnung <small>optional</small></span><input name="name" maxlength="160" autocomplete="organization"></label>
          <label class="setting-field full"><span>Unternehmer/in</span><input name="owner" maxlength="160" autocomplete="name" required></label>
          <label class="setting-field"><span>Straße</span><input name="street" maxlength="160" required></label>
          <label class="setting-field"><span>Hausnummer</span><input name="houseNumber" maxlength="24" required></label>
          <label class="setting-field"><span>PLZ</span><input name="zip" maxlength="16" required></label>
          <label class="setting-field"><span>Ort</span><input name="city" maxlength="100" required></label>
          <label class="setting-field"><span>Steuernummer <small>optional</small></span><input name="taxNumber" maxlength="50"></label>
          <label class="setting-field"><span>USt-IdNr. <small>optional</small></span><input name="vatId" maxlength="32"></label>
          <label class="setting-field full"><span>Belegkürzel</span><input name="profileCode" maxlength="8" autocapitalize="characters" pattern="[A-Za-z][A-Za-z0-9]{1,7}" placeholder="z. B. POD" required><small>2 bis 8 Zeichen, beginnt mit einem Buchstaben. Wird für neue Belege verwendet.</small></label>
        </section>
        <div class="company-create-actions"><button class="button button-secondary" type="button" data-action="company-create-cancel">Abbrechen</button><button class="button button-primary" type="submit">Unternehmen anlegen</button></div>
      </form>` : `<form id="companySettingsForm" class="settings-form">
        <input type="hidden" name="_companySettingsForm" value="true">
        <section class="settings-form-card">
          ${cardTitle("Rechtliche Angaben", "company")}
          <label class="setting-field full"><span>Geschäftsbezeichnung (Firmenname) <small>optional</small></span><input name="name" autocomplete="organization" maxlength="160" value="${escapeHtml(company.name || "")}"></label>
          <label class="setting-field full"><span>Unternehmer/in</span><input name="owner" autocomplete="name" maxlength="160" required value="${escapeHtml(company.owner || "")}"></label>
          <label class="setting-field full"><span>Ansprechpartner <small>optional</small></span><input name="contactPerson" autocomplete="name" maxlength="160" value="${escapeHtml(company.contactPerson || "")}"></label>
          <label class="setting-field"><span>Straße</span><input name="street" autocomplete="address-line1" maxlength="160" required value="${escapeHtml(company.street || "")}"></label>
          <label class="setting-field"><span>Hausnummer</span><input name="houseNumber" autocomplete="address-line2" maxlength="24" ${company.houseNumber ? "required" : ""} value="${escapeHtml(company.houseNumber || "")}"></label>
          ${company.street && !company.houseNumber ? `<p class="settings-legacy-address-note full">Bestehende kombinierte Straßenangabe erkannt. Sie bleibt unverändert erhalten. Beim Ändern bitte die Hausnummer separat ergänzen.</p>` : ""}
          <label class="setting-field"><span>PLZ</span><input name="zip" inputmode="text" autocomplete="postal-code" maxlength="16" required value="${escapeHtml(company.zip || "")}"></label>
          <label class="setting-field"><span>Ort</span><input name="city" autocomplete="address-level2" maxlength="100" required value="${escapeHtml(company.city || "")}"></label>
          <label class="setting-field full"><span>Land</span><input name="country" autocomplete="country-name" maxlength="80" required value="${escapeHtml(company.country || "Deutschland")}"></label>
          <label class="company-location-toggle full"><input type="checkbox" name="useAsServiceLocation" ${company.useAsServiceLocation !== false ? "checked" : ""}><span><strong>Unternehmensanschrift gleichzeitig als Leistungsort verwenden</strong><small>Wenn deaktiviert, bleibt sie ausschließlich Unternehmensanschrift.</small></span></label>
        </section>
        <section class="settings-form-card">
          <h2>Kontakt und Belegangaben</h2>
          <label class="setting-field"><span>Telefon <small>optional</small></span><input name="phone" type="tel" autocomplete="tel" maxlength="50" value="${escapeHtml(company.phone || "")}"></label>
          <label class="setting-field"><span>E-Mail <small>optional</small></span><input name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" value="${escapeHtml(company.email || "")}"></label>
          <label class="setting-field full"><span>Website <small>optional</small></span><input name="website" type="text" inputmode="url" autocomplete="url" maxlength="2048" placeholder="https://example.de" value="${escapeHtml(company.website || "")}"></label>
          <label class="setting-field"><span>Steuernummer <small>optional</small></span><input name="taxNumber" autocomplete="off" maxlength="50" value="${escapeHtml(company.taxNumber || "")}"></label>
          <label class="setting-field"><span>USt-IdNr. <small>optional</small></span><input name="vatId" autocomplete="off" maxlength="32" value="${escapeHtml(company.vatId || "")}"></label>
          <label class="setting-field full"><span>Belegkürzel ${numbering?.mode === "legacy" ? "<small>optional für das bestehende Profil</small>" : ""}</span><input name="profileCode" maxlength="8" autocapitalize="characters" pattern="[A-Za-z][A-Za-z0-9]{1,7}" value="${escapeHtml(numbering?.profileCode || "")}" ${numbering?.mode === "profile" ? "required" : ""}><small>${numbering?.mode === "legacy" ? "Historische Nummern bleiben unverändert. Nach einer bewussten Vergabe gilt das Kürzel nur für künftige Belege." : "Dieses Kürzel gilt für künftige Belegnummern."}</small></label>
        </section>
        ${companyLogoCardMarkup()}
        <p class="prototype-note">Unternehmensdaten und Logo werden ausschließlich lokal auf diesem Gerät gespeichert und in verschlüsselte Sicherungen aufgenommen.</p>
        <button class="button button-primary settings-save" type="submit">Änderungen speichern</button>
      </form>`}
    </section>`;
    if (!state.companyCreateOpen) attachCompanyLogoBehavior();
  }

  function hasUnsavedCompanyScopedDraft() {
    const voucherDraftStarted = state.voucherSaleAmountChoice !== null
      || Boolean(String(state.voucherSaleCustomAmount || "").trim())
      || Boolean(state.voucherSaleCustomerId)
      || Boolean(String(state.voucherSaleDisplayName || "").trim());
    return state.cart.length > 0
      || state.checkoutSubmitting
      || Boolean(state.prescriptionDraft)
      || state.voucherSaleSubmitting
      || voucherDraftStarted;
  }

  async function updateActiveCompanyBetaProductiveTest(enabled) {
    if (!currentSettingsRecord || !persistence?.setCompanyBetaProductiveTest) return false;
    const previous = cloneSettingsValue(currentSettingsRecord);
    try {
      const requested = persistence.setCompanyBetaProductiveTest(
        currentSettingsRecord,
        activeCompanyId(),
        enabled,
        data.build
      );
      const written = await persistence.writeSettings(requested);
      applySettingsRecord(written);
      state.companySwitchNotice = enabled
        ? "Beta-Testfreigabe aktiviert. Dieses Unternehmensprofil besitzt weiterhin keine reguläre Aktivierung."
        : "Beta-Testfreigabe deaktiviert. Neue produktive Vorgänge sind wieder gesperrt.";
      state.companySwitchNoticeIsError = false;
      refreshSettingsDerivedState();
      refreshBusinessSwitcher();
      return true;
    } catch (error) {
      currentSettingsRecord = previous;
      state.companySwitchNotice = `Beta-Testfreigabe konnte nicht gespeichert werden: ${persistenceErrorMessage(error)}`;
      state.companySwitchNoticeIsError = true;
      return false;
    }
  }

  async function switchActiveCompany(companyId) {
    if (companyId !== activeCompanyId() && hasUnsavedCompanyScopedDraft()) {
      return commitActiveCompanySwitch(companyId);
    }
    if (guardSetupDeparture(async () => {
      if (await commitActiveCompanySwitch(companyId)) renderRoute(false);
      openContextSwitcher(true);
    })) return false;
    return commitActiveCompanySwitch(companyId);
  }

  async function commitActiveCompanySwitch(companyId) {
    if (!currentSettingsRecord || companyId === activeCompanyId()) return true;
    if (!persistence.companyProfileById(currentSettingsRecord, companyId)) {
      state.companySwitchNotice = "Das ausgewählte Unternehmensprofil ist nicht verfügbar.";
      state.companySwitchNoticeIsError = true;
      return false;
    }
    if (hasUnsavedCompanyScopedDraft()) {
      state.companySwitchNotice = "Bitte schließe oder verwirf zuerst den offenen Entwurf. Er wird nicht automatisch einem anderen Unternehmen zugeordnet.";
      state.companySwitchNoticeIsError = true;
      return false;
    }
    const previous = cloneSettingsValue(currentSettingsRecord);
    const requested = cloneSettingsValue(currentSettingsRecord);
    requested.activeCompanyId = companyId;
    try {
      const written = await persistence.writeSettings(requested);
      applySettingsRecord(written);
      state.licenseRuntimeStatus = await persistence.inspectLocalLicenseRuntime(settingsCompanyProfile(written).license);
      state.companyCreateOpen = false;
      const productiveStatus = activeCompanyProductiveStatus();
      state.companySwitchNotice = productiveStatus.betaProductiveTestEffective
        ? "Unternehmen ausgewählt. Beta-Testmodus aktiv; eine reguläre Aktivierung ist weiterhin erforderlich."
        : productiveStatus.productive
          ? "Aktives Unternehmen wurde gewechselt."
          : "Unternehmen ausgewählt. Für die produktive Nutzung ist eine eigene Aktivierung erforderlich.";
      state.companySwitchNoticeIsError = false;
      resetCheckoutVoucher();
      resetCheckoutPrescription();
      resetCheckoutTreatmentDocumentation();
      resetCheckoutInvoice();
      state.prescriptionDraft = null;
      state.prescriptionDetailId = null;
      state.treatmentTemplateDraft = null;
      state.voucherSaleCustomerId = null;
      state.receiptDetailId = null;
      state.voucherDetailReference = null;
      refreshSettingsDerivedState();
      refreshBusinessSwitcher();
      return true;
    } catch (error) {
      currentSettingsRecord = previous;
      state.companySwitchNotice = `Unternehmenswechsel fehlgeschlagen: ${persistenceErrorMessage(error)}`;
      state.companySwitchNoticeIsError = true;
      return false;
    }
  }

  function renderServiceLocationSettings() {
    if (state.serviceLocationEditingId) {
      renderServiceLocationEditor();
      return;
    }
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head">
        ${setupLocationReturn?.companyId === activeCompanyId()
          ? `<button class="button button-back" type="button" data-setup-location-return>Zurück zum Einrichtungsassistenten</button>`
          : `<button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>`}
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Leistungsorte</h1>
        <p class="page-copy">Orte verwalten und den passenden Geschäftsbereichen zuordnen.</p>
      </div>
      ${state.serviceLocationNotice ? `<div class="settings-save-notice ${state.serviceLocationNotice.startsWith("Lokales") ? "is-error" : ""}" role="status">${escapeHtml(state.serviceLocationNotice)}</div>` : ""}
      <section class="service-location-explanation">${cardTitle("Leistungsorte", "location")}<p>Leistungsorte beschreiben, wo deine Leistungen tatsächlich erbracht werden. Die Unternehmensanschrift bleibt unabhängig davon bestehen.</p></section>
      <div class="company-location-state ${data.company.useAsServiceLocation !== false ? "is-active" : "is-inactive"}"><strong>${data.company.useAsServiceLocation !== false ? "✓ Unternehmensanschrift kann als Leistungsort verwendet werden" : "Unternehmensanschrift wird nur als Unternehmensanschrift verwendet"}</strong><button type="button" data-route="settings-company">Ändern</button></div>
      <div class="service-location-list">${data.serviceLocations.map(location => {
        const snapshot = serviceLocationContextSnapshot(location);
        const assignedAreas = data.businessAreas.filter(area => location.businessAreaIds.includes(area.id));
        const unavailableCompany = location.addressMode === "company" && data.company.useAsServiceLocation === false;
        return `<article class="service-location-card ${serviceLocationAvailable(location) ? "is-active" : "is-inactive"}">
          <div class="service-location-card-head"><div><span>${serviceLocationAvailable(location) ? "Aktiv" : unavailableCompany ? "Unternehmensanschrift deaktiviert" : "Deaktiviert"}</span><h2>${escapeHtml(location.name)}</h2></div><button type="button" data-edit-service-location="${escapeHtml(location.id)}">Bearbeiten</button></div>
          <p>${escapeHtml(snapshot.street || "Keine Straße angegeben")}<br>${escapeHtml(addressCityLine(snapshot))}</p>
          <div class="service-location-area-tags">${assignedAreas.length ? assignedAreas.map(area => `<span>${escapeHtml(area.label)}</span>`).join("") : `<em>Kein Geschäftsbereich</em>`}</div>
        </article>`;
      }).join("")}</div>
      <button class="button button-primary service-location-add" type="button" data-action="service-location-add">＋ Leistungsort anlegen</button>
      <p class="prototype-note">Keine Karten, GPS-Daten, Standortberechtigungen oder Filialverwaltung. Leistungsorte werden lokal auf diesem Gerät gespeichert.</p>
    </section>`;
  }

  function renderServiceLocationEditor() {
    const isNew = state.serviceLocationEditingId === "new";
    const location = isNew ? {
      id: "new", name: "", addressMode: data.company.useAsServiceLocation !== false ? "company" : "own", street: "", houseNumber: "", zip: "", city: "", phone: "", voucherNote: "", taxNumber: "", active: true, businessAreaIds: [state.activeBusinessArea].filter(Boolean)
    } : data.serviceLocations.find(entry => entry.id === state.serviceLocationEditingId);
    if (!location) {
      state.serviceLocationEditingId = null;
      renderServiceLocationSettings();
      return;
    }
    const ownAddress = location.addressMode === "own";
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-action="service-location-editor-cancel"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">Leistungsorte</p><h1 class="flow-title">${isNew ? "Leistungsort anlegen" : "Leistungsort bearbeiten"}</h1><p class="page-copy">Adresse und Geschäftsbereiche zentral festlegen.</p></div>
      ${state.serviceLocationNotice ? `<div class="settings-save-notice ${state.serviceLocationNotice.startsWith("Bitte") || state.serviceLocationNotice.startsWith("Für") || state.serviceLocationNotice.startsWith("Lokales") ? "is-error" : ""}" role="status">${escapeHtml(state.serviceLocationNotice)}</div>` : ""}
      <form id="serviceLocationForm" class="settings-form">
        <input type="hidden" name="_locationEditor" value="true"><input type="hidden" name="locationId" value="${escapeHtml(location.id)}">
        <section class="settings-form-card settings-single-column">${cardTitle("Adresse", "location")}
          <label class="setting-field full"><span>Bezeichnung</span><input name="name" required placeholder="z. B. Salon Innenstadt" value="${escapeHtml(location.name)}"></label>
          <fieldset class="settings-location-choice"><legend>Soll dieser Leistungsort die Unternehmensanschrift verwenden?</legend>
            <label class="${data.company.useAsServiceLocation === false ? "is-disabled" : ""}"><input type="radio" name="addressMode" value="company" ${ownAddress ? "" : "checked"} ${data.company.useAsServiceLocation === false ? "disabled" : ""}><span><strong>Unternehmensanschrift verwenden</strong><small>Keine zweite Adresse speichern.</small></span></label>
            <label><input type="radio" name="addressMode" value="own" ${ownAddress ? "checked" : ""}><span><strong>Eigene Adresse verwenden</strong><small>Dieser Leistungsort erhält eine eigene Anschrift.</small></span></label>
          </fieldset>
        </section>
        <fieldset class="settings-form-card settings-location-fields" ${ownAddress ? "" : "hidden"}><legend>Eigene Adresse</legend>
          <label class="setting-field"><span>Straße</span><input name="street" value="${escapeHtml(location.street)}"></label><label class="setting-field"><span>Hausnummer</span><input name="houseNumber" value="${escapeHtml(location.houseNumber)}"></label>
          <label class="setting-field"><span>PLZ</span><input name="zip" inputmode="numeric" value="${escapeHtml(location.zip)}"></label><label class="setting-field"><span>Ort</span><input name="city" value="${escapeHtml(location.city)}"></label>
        </fieldset>
        <section class="settings-form-card"><h2>Kontakt, Steuer und Gutschein</h2><label class="setting-field full"><span>Telefon <small>optional</small></span><input name="phone" type="tel" value="${escapeHtml(location.phone)}"></label><label class="setting-field full"><span>Abweichende Steuernummer <small>optional</small></span><input name="taxNumber" autocomplete="off" maxlength="50" value="${escapeHtml(location.taxNumber || "")}"><small>Leer lassen, wenn die Steuernummer des Unternehmens gilt.</small></label><label class="setting-field full"><span>Hinweis für Gutscheine <small>optional</small></span><textarea name="voucherNote" rows="3" placeholder="z. B. Einlösbar nach Terminvereinbarung">${escapeHtml(location.voucherNote)}</textarea></label></section>
        <section class="settings-form-card settings-single-column"><h2>Gilt für folgende Geschäftsbereiche</h2><div class="service-location-area-options">${activeBusinessAreas().map(area => `<label><input type="checkbox" name="businessAreaIds" value="${escapeHtml(area.id)}" ${location.businessAreaIds.includes(area.id) ? "checked" : ""}><span>${escapeHtml(area.label)}</span></label>`).join("")}</div><p class="settings-neutral-note">Mindestens ein Geschäftsbereich muss gewählt sein.</p></section>
        <label class="service-location-active-toggle"><input type="checkbox" name="active" ${location.active !== false ? "checked" : ""}><span><strong>Leistungsort aktiv</strong><small>Deaktivierte Orte werden nicht als Standard angeboten.</small></span></label>
        <button class="button button-primary settings-save" type="submit">Leistungsort speichern</button>
      </form>
    </section>`;
    const form = document.getElementById("serviceLocationForm");
    form?.querySelectorAll('input[name="addressMode"]').forEach(input => input.addEventListener("change", () => {
      const showAlternate = form.querySelector('input[name="addressMode"]:checked')?.value === "own";
      form.querySelector(".settings-location-fields").hidden = !showAlternate;
    }));
  }

  function renderOperatingSettings() {
    const settings = data.taxSettings;
    const receiptSettings = data.receiptSettings;
    const previewNumber = `${receiptSettings.yearPrefix}-${String(receiptSettings.nextNumber).padStart(6, "0")}`;
    const activeAreas = activeBusinessAreas();
    const defaultArea = defaultBusinessArea();
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Betrieb</h1>
        <p class="page-copy">Zentrale Vorgaben für neue Vorgänge. Bestehende Belege und gespeicherte Positionen bleiben unverändert.</p>
      </div>
      ${state.taxSettingsNotice ? `<div class="settings-save-notice ${state.taxSettingsNotice.startsWith("Bitte") || state.taxSettingsNotice.startsWith("Lokales") ? "is-error" : ""}" role="status">${escapeHtml(state.taxSettingsNotice)}</div>` : ""}
      <form id="operatingSettingsForm" class="settings-form">
        <section class="settings-form-card settings-single-column">
          ${cardTitle("Steuerstatus", "taxes")}
          <fieldset class="settings-option-list">
            <legend class="sr-only">Steuerstatus</legend>
            ${[
              ["vat", "Umsatzsteuer wird berechnet"],
              ["small-business", "Kleinunternehmerregelung"],
              ["undecided", "Noch nicht festgelegt / mit Steuerberatung klären"]
            ].map(([value, label]) => `<label><input type="radio" name="taxStatus" value="${value}" ${settings.status === value ? "checked" : ""}><span>${label}</span></label>`).join("")}
          </fieldset>
          <p class="settings-neutral-note">Bitte die Auswahl mit der Steuerberatung abstimmen. FRECKA trifft keine rechtliche Entscheidung.</p>
        </section>

        <section class="settings-form-card settings-single-column">
          <h2>Standard-MwSt.</h2>
          <div class="tax-rate-list">
            ${(settings.rates.some(rate => rate.rate === 0) ? settings.rates : [...settings.rates, { id: "tax-0", rate: 0, active: false }]).map(rate => `<div class="tax-rate-row">
              <label><input type="checkbox" name="activeTaxRate" value="${rate.rate}" ${rate.active ? "checked" : ""}><span>${rate.rate} % aktiv</span></label>
              <label><input type="radio" name="defaultTaxRate" value="${rate.rate}" ${settings.defaultRate === rate.rate ? "checked" : ""}><span>Standard</span></label>
            </div>`).join("")}
          </div>
          <p class="settings-neutral-note">Der Standard gilt nur als Vorauswahl für neue Katalogeinträge. Vorhandene Leistungen, Produkte und Belege behalten ihren gespeicherten Steuersatz. Gutscheinverkäufe bleiben steuerlich offen.</p>
        </section>

        <section class="settings-form-card settings-single-column">
          <h2>Standard-Geschäftsbereich</h2>
          <label class="setting-field full"><span>Vorauswahl</span><select name="defaultBusinessArea" required>${activeAreas.map(area => `<option value="${escapeHtml(area.id)}" ${area.id === defaultArea?.id ? "selected" : ""}>${escapeHtml(area.label)}</option>`).join("")}</select><small>Wird beim nächsten App-Start vorausgewählt. Ein bereits begonnener Beleg wird nicht umgestellt.</small></label>
        </section>

        <section class="settings-form-card settings-single-column">
          ${cardTitle("Belegtexte", "receiptTexts")}
          <label class="setting-field full"><span>Fußtext <small>optional</small></span><textarea name="footerText" rows="3" maxlength="240" placeholder="Kurzer Hinweis am Belegende">${escapeHtml(receiptSettings.footerText || "")}</textarea></label>
          <label class="setting-field full"><span>Dankestext <small>optional</small></span><input name="thankYouText" maxlength="120" value="${escapeHtml(receiptSettings.thankYouText || "")}"></label>
          <p class="settings-neutral-note">Die Texte werden als Momentaufnahme nur in neue Belege übernommen. FRECKA ergänzt keine rechtlichen Pflichttexte.</p>
        </section>

        <section class="settings-fixed-values">
          <div><span>Währung</span><strong>EUR</strong></div>
          <div><span>Sprache</span><strong>Deutsch</strong></div>
        </section>
        <button class="button button-primary settings-save" type="submit">Betriebliche Vorgaben speichern</button>
      </form>
      <section class="operating-settings-section" aria-labelledby="operating-payment-title">
        <div class="settings-standalone-title" id="operating-payment-title">${cardTitle("Zahlungsarten", "payments")}</div>
        ${state.paymentSettingsNotice ? `<div class="settings-save-notice ${state.paymentSettingsNotice.startsWith("Mindestens") || state.paymentSettingsNotice.startsWith("Lokales") ? "is-error" : ""}" role="status">${escapeHtml(state.paymentSettingsNotice)}</div>` : ""}
      <div class="payment-settings-list" aria-label="Zahlungsarten und Reihenfolge">
        ${data.paymentChoices.map((choice, index) => `<article class="payment-setting-row">
          <span class="payment-setting-icon" aria-hidden="true">${escapeHtml(choice.icon)}</span>
          <span class="payment-setting-name"><strong>${escapeHtml(choice.title)}</strong>${choice.id === "voucher" ? `<small>Gutschein aus dem Gutscheinsystem</small>` : `<small>Normale Zahlungsart</small>`}</span>
          <label class="payment-setting-toggle"><input type="checkbox" data-payment-toggle="${escapeHtml(choice.id)}" ${choice.active !== false ? "checked" : ""}><span>${choice.active !== false ? "Aktiv" : "Deaktiviert"}</span></label>
          <span class="payment-order-actions">
            <button type="button" data-payment-move="${escapeHtml(choice.id)}" data-direction="up" aria-label="${escapeHtml(choice.title)} nach oben" ${index === 0 ? "disabled" : ""}>↑</button>
            <button type="button" data-payment-move="${escapeHtml(choice.id)}" data-direction="down" aria-label="${escapeHtml(choice.title)} nach unten" ${index === data.paymentChoices.length - 1 ? "disabled" : ""}>↓</button>
          </span>
        </article>`).join("")}
      </div>
        <p class="prototype-note">Mindestens eine normale Zahlungsart bleibt aktiv. Die bestehende Reihenfolge wird nur über die Pfeile verändert. Offene Zahlungen sind ein getrennter Ausnahmefall.</p>
      </section>
      <section class="settings-form-card settings-single-column operating-number-ranges" aria-labelledby="operating-number-title">
        <h2 id="operating-number-title">Nummernkreise</h2>
        <div class="operating-number-list">
          <div><span>Belege und Gutscheinverkäufe</span><strong>${escapeHtml(previewNumber)}</strong><small>Nächster automatisch vergebener Stand</small></div>
          <div><span>Stornobelege</span><strong>ST-${escapeHtml(receiptSettings.yearPrefix)}-000101 …</strong><small>Automatisch aus vorhandenen Stornos fortgeführt</small></div>
          <div><span>Gutschriften</span><strong>GS-${escapeHtml(receiptSettings.yearPrefix)}-000101 …</strong><small>Automatisch aus vorhandenen Gutschriften fortgeführt</small></div>
        </div>
        <p class="settings-neutral-note">Nummernkreise sind hier bewusst nur lesbar. Bereits verwendete Nummern werden weder zurückgesetzt noch neu vergeben.</p>
      </section>
      <div class="settings-tse-note">Einstellungen werden lokal gespeichert. Keine Steuerautomatik, Fiskalisierung, Zahlungsanbieter- oder TSE-Verbindung.</div>
    </section>`;
  }

  function treatmentTemplateGroupMarkup(area, purpose, title) {
    const templates = data.treatmentTemplates.filter(entry => entry.businessAreaId === area.id && entry.purpose === purpose)
      .sort((a, b) => Number(b.active) - Number(a.active) || a.title.localeCompare(b.title, "de-DE"));
    const enabled = area.active !== false && area.features?.prescriptionDocumentation === true;
    return `<section class="treatment-template-group"><div class="section-title-row"><h3>${escapeHtml(title)}</h3><button class="text-action" type="button" data-new-treatment-template="${escapeHtml(area.id)}" data-treatment-template-purpose="${purpose}" ${enabled ? "" : "disabled"}>＋ Vorlage</button></div>
      ${templates.length ? `<div class="treatment-template-list">${templates.map(template => `<article class="treatment-template-item ${template.active ? "" : "is-disabled"}"><span><strong>${escapeHtml(template.title)}</strong><small>${template.active ? "Aktiv" : "Archiviert"}</small></span><div><button class="text-action" type="button" data-edit-treatment-template="${escapeHtml(template.id)}" ${enabled ? "" : "disabled"}>Bearbeiten</button><button class="text-action" type="button" data-toggle-treatment-template="${escapeHtml(template.id)}" ${enabled ? "" : "disabled"}>${template.active ? "Archivieren" : "Aktivieren"}</button></div></article>`).join("")}</div>` : '<p class="page-copy">Noch keine Vorlagen.</p>'}
    </section>`;
  }

  function treatmentTemplateEditorMarkup() {
    const draft = state.treatmentTemplateDraft;
    if (!draft) return "";
    const area = data.businessAreas.find(entry => entry.id === draft.businessAreaId);
    if (!area) return "";
    const isCare = draft.purpose === "customer-care";
    return `<section class="settings-form-card treatment-template-editor" aria-labelledby="treatmentTemplateEditorTitle">
      <p class="eyebrow">${escapeHtml(area.label)}</p><h2 id="treatmentTemplateEditorTitle">${draft.existing ? "Vorlage bearbeiten" : "Vorlage anlegen"}</h2>
      <p class="page-copy">${isCare ? "Pflegehinweis für Kundin/Kunden" : "Interne Behandlungsdokumentation"}</p>
      <label class="setting-field full"><span>Titel</span><input id="treatmentTemplateTitle" maxlength="80" value="${escapeHtml(draft.title)}" required></label>
      <label class="setting-field full"><span>Text</span><textarea id="treatmentTemplateText" rows="${isCare ? 4 : 6}" maxlength="${isCare ? 300 : 4000}" required>${escapeHtml(draft.text)}</textarea><small>Maximal ${isCare ? 300 : 4000} Zeichen. Die Vorlage wird beim Verwenden in den bearbeitbaren Belegentwurf kopiert.</small></label>
      <div class="catalog-editor-actions"><button class="button button-secondary" type="button" data-action="treatment-template-cancel">Abbrechen</button><button class="button button-primary" type="button" data-action="treatment-template-save">Vorlage speichern</button></div>
    </section>`;
  }

  function renderBusinessAreaSettings() {
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head">
        <button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button>
        <p class="eyebrow">Einstellungen</p>
        <h1 class="flow-title">Geschäftsbereiche</h1>
        <p class="page-copy">Fachliche Bereiche innerhalb dieser gebuchten Instanz verwalten.</p>
      </div>
      <div id="businessAreaSettingsNotice" class="settings-save-notice ${state.businessAreaSettingsNotice.startsWith("Bitte") || state.businessAreaSettingsNotice.startsWith("Mindestens") || state.businessAreaSettingsNotice.startsWith("Lokales") ? "is-error" : ""}" role="${state.businessAreaSettingsNotice.startsWith("Bitte") || state.businessAreaSettingsNotice.startsWith("Mindestens") || state.businessAreaSettingsNotice.startsWith("Lokales") ? "alert" : "status"}" ${state.businessAreaSettingsNotice ? "" : "hidden"}>${escapeHtml(state.businessAreaSettingsNotice)}</div>
      <div class="settings-standalone-title">${cardTitle("Geschäftsbereiche", "business")}</div>
      <div class="business-model-note"><strong>Eine Instanz entspricht einer Filiale.</strong><span>Friseur, Podologie oder weitere Angebote sind Geschäftsbereiche – keine Filialen.</span></div>
      <form id="businessAreaSettingsForm" class="settings-form">
        <input type="hidden" name="prescriptionFeaturesForm" value="1">
        <div class="business-area-list">
          ${data.businessAreas.map(area => `<section class="business-area-row" data-business-area-id="${escapeHtml(area.id)}">
            <label class="setting-field"><span>Name</span><input name="areaLabel:${escapeHtml(area.id)}" value="${escapeHtml(area.label)}" required></label>
            <div class="business-area-controls">
              <label><input type="checkbox" name="activeBusinessArea" value="${escapeHtml(area.id)}" ${area.active !== false ? "checked" : ""}><span>Aktiv</span></label>
            </div>
            ${businessAreaServiceLocationField(area)}
            ${businessAreaBrandingFields(area)}
            <label class="prescription-capability"><input type="checkbox" name="prescriptions:${escapeHtml(area.id)}" ${area.features?.prescriptionDocumentation ? "checked" : ""}><span><strong>Rezept- &amp; Behandlungsdokumentation verwenden</strong><small>Aktiviert Rezepte, interne Behandlungsdokumentation und gespeicherte Pflegehinweise.</small></span></label>
            <div class="treatment-template-settings"><h3>Vorlagen</h3>${treatmentTemplateGroupMarkup(area, "internal-documentation", "Dokumentation (intern)")}${treatmentTemplateGroupMarkup(area, "customer-care", "Pflegehinweise")}${area.active !== false && area.features?.prescriptionDocumentation === true ? "" : '<p class="treatment-template-capability-note">Vorhandene Vorlagen bleiben erhalten. Neue Vorlagen können nach Aktivierung der Rezept- &amp; Behandlungsdokumentation verwendet werden.</p>'}</div>
          </section>`).join("")}
        </div>
        <button class="button button-secondary business-area-add" type="button" data-action="business-area-add">＋ Geschäftsbereich</button>
        <p class="prototype-note">Leistungen, Produkte und vorhandene Belege bleiben ihrem bisherigen Bereich zugeordnet. Den Standard-Geschäftsbereich legst du unter Betrieb fest.</p>
        <button class="button button-primary settings-save" type="submit">Geschäftsbereiche speichern</button>
      </form>
      ${treatmentTemplateEditorMarkup()}
    </section>`;
    attachBusinessBrandingBehavior();
  }

  function catalogManagerArea() {
    const areas = activeBusinessAreas();
    if (!areas.some(area => area.id === state.catalogManagerAreaId)) {
      state.catalogManagerAreaId = (areas.find(area => area.id === state.activeBusinessArea) || defaultBusinessArea() || areas[0])?.id || null;
    }
    return areas.find(area => area.id === state.catalogManagerAreaId) || null;
  }

  function catalogManagerItems(areaId) {
    const query = state.catalogManagerSearch.trim().toLocaleLowerCase("de-DE");
    return catalogEntries(areaId)
      .filter(item => ["service", "product"].includes(item.type))
      .filter(item => !query || catalogItemName(item).toLocaleLowerCase("de-DE").includes(query))
      .filter(item => {
        if (state.catalogManagerStatus === "active") return item.active !== false;
        if (state.catalogManagerStatus === "inactive") return item.active === false;
        return true;
      })
      .filter(item => {
        if (state.catalogManagerCategory === "all") return true;
        if (state.catalogManagerCategory === "uncategorized") return !item.categoryId;
        return item.categoryId === state.catalogManagerCategory;
      })
      .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  }

  function catalogStatusSummary(areaId) {
    const entries = catalogEntries(areaId).filter(item => ["service", "product"].includes(item.type));
    const reviewCount = catalogReviewCount(areaId);
    return {
      total: entries.length,
      active: entries.filter(item => item.active !== false).length,
      reviewCount,
      ready: entries.length > 0 && reviewCount === 0
    };
  }

  function renderCatalogItemEditor(area, itemId) {
    const isNew = itemId === "new-service" || itemId === "new-product";
    const item = isNew ? null : catalogEntries(area.id).find(entry => entry.id === itemId);
    const type = isNew ? itemId.replace("new-", "") : item?.type;
    if (!type || !["service", "product"].includes(type)) {
      state.catalogEditingItemId = null;
      renderCatalogSettings();
      return;
    }
    const categories = catalogCategories(area.id).filter(category => category.type === type);
    const selectedCategoryId = item
      ? item.categoryId || ""
      : categories.find(category => category.active !== false)?.id || "";
    const taxRates = data.taxSettings.rates.filter(rate => rate.active !== false || rate.rate === 0);
    if (!taxRates.some(rate => rate.rate === 0)) taxRates.push({ id: "tax-0", rate: 0 });
    const price = item ? (Number(item.priceCents || 0) / 100).toFixed(2).replace(".", ",") : "";
    const requiresPriceConfirmation = item?.needsReview === true && item.priceConfirmed === false;
    const requiresTaxConfirmation = item?.needsReview === true && item.taxRateConfirmed === false;
    mainContent.innerHTML = `<section class="flow-page settings-form-page catalog-editor-page page-enter">
      <div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-action="catalog-editor-cancel"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">${escapeHtml(area.label)}</p><h1 class="flow-title">${item ? escapeHtml(catalogItemName(item)) : type === "product" ? "Produkt anlegen" : "Leistung anlegen"}</h1><p class="page-copy">${type === "product" ? "Produktdaten" : "Leistungsdaten"} zentral für diesen Geschäftsbereich bearbeiten.</p></div>
      ${state.catalogSettingsNotice ? `<div class="settings-save-notice is-error" role="alert">${escapeHtml(state.catalogSettingsNotice)}</div>` : ""}
      <form id="catalogItemForm" class="settings-form catalog-item-form" data-item-type="${type}">
        <label class="setting-field full"><span>Name</span><input name="name" required maxlength="100" value="${escapeHtml(item ? catalogItemName(item) : "")}"></label>
        <label class="setting-field"><span>Kategorie <small>optional</small></span><select name="categoryId"><option value="" ${selectedCategoryId ? "" : "selected"}>Ohne Kategorie</option>${categories.map(category => `<option value="${escapeHtml(category.id)}" ${selectedCategoryId === category.id ? "selected" : ""}>${escapeHtml(category.name)}${category.active === false ? " · deaktiviert" : ""}</option>`).join("")}</select><small>Neue Einträge starten mit einer passenden aktiven Kategorie. Genau eine Kategorie ist möglich.</small></label>
        <label class="setting-field"><span>Preis in Euro</span><input name="price" inputmode="decimal" required placeholder="0,00" value="${escapeHtml(price)}"></label>
        <label class="setting-field"><span>Steuersatz</span><select name="taxRate" required>${taxRates.map(rate => `<option value="${rate.rate}" ${Number(item?.taxRate ?? data.taxSettings.defaultRate) === Number(rate.rate) ? "selected" : ""}>${rate.rate} %</option>`).join("")}</select><small>Aktive Steuersätze sowie 0 %. Bitte fachlich prüfen; 0 % ist kein automatischer Steuerbefreiungshinweis.</small></label>
        ${type === "product" ? `<label class="setting-field"><span>Artikelnummer <small>optional</small></span><input name="sku" maxlength="60" value="${escapeHtml(item?.sku || "")}"></label><label class="setting-field"><span>Einheit</span><input value="Stück" disabled><input type="hidden" name="unit" value="Stück"></label>` : ""}
        <label class="setting-field full"><span>Beschreibung <small>optional</small></span><textarea name="description" rows="3" maxlength="500">${escapeHtml(item?.description || "")}</textarea></label>
        <div class="catalog-check-list full">
          <label><input type="checkbox" name="active" ${item?.active !== false ? "checked" : ""}><span>Aktiv und im Beleg auswählbar</span></label>
          <label><input type="checkbox" name="favorite" ${item?.favorite ? "checked" : ""}><span>Als Favorit anzeigen</span></label>
          ${requiresPriceConfirmation ? `<label class="is-review"><input type="checkbox" name="confirmPrice"><span>Preis geprüft – 0,00 € ist beabsichtigt oder wird jetzt geändert</span></label>` : `<label class="zero-price-confirm" hidden><input type="checkbox" name="confirmPrice"><span>Preis 0,00 € ausdrücklich bestätigen</span></label>`}
          ${requiresTaxConfirmation ? `<label class="is-review"><input type="checkbox" name="confirmTaxRate"><span>Vorgeschlagenen Steuersatz fachlich geprüft</span></label>` : ""}
        </div>
        <p class="prototype-note full">Änderungen gelten für neue Belege. Bereits abgeschlossene Belege bleiben als Snapshot unverändert.</p>
        <div class="catalog-editor-actions full"><button class="button button-secondary" type="button" data-action="catalog-editor-cancel">Abbrechen</button><button class="button button-primary" type="submit">${item ? "Änderungen übernehmen" : "Eintrag anlegen"}</button></div>
      </form>
    </section>`;
    const priceField = document.querySelector("#catalogItemForm [name='price']");
    const zeroConfirmation = document.querySelector("#catalogItemForm .zero-price-confirm");
    const updateZeroConfirmation = () => {
      if (!zeroConfirmation || !priceField) return;
      const cents = parseEuroCents(priceField.value);
      zeroConfirmation.hidden = cents !== 0;
      if (cents !== 0) zeroConfirmation.querySelector("input").checked = false;
    };
    priceField?.addEventListener("input", updateZeroConfirmation);
    updateZeroConfirmation();
  }

  function renderCatalogCategoryEditor(area, categoryId) {
    const isNew = categoryId === "new";
    const category = isNew ? null : categoryById(categoryId);
    if (!isNew && (!category || category.businessAreaId !== area.id)) {
      state.catalogEditingCategoryId = null;
      renderCatalogSettings();
      return;
    }
    mainContent.innerHTML = `<section class="flow-page settings-form-page catalog-editor-page page-enter">
      <div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-action="catalog-editor-cancel"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">${escapeHtml(area.label)}</p><h1 class="flow-title">${category ? "Kategorie bearbeiten" : "Kategorie anlegen"}</h1><p class="page-copy">Kategorien strukturieren die Auswahl im normalen Beleg.</p></div>
      ${state.catalogSettingsNotice ? `<div class="settings-save-notice is-error" role="alert">${escapeHtml(state.catalogSettingsNotice)}</div>` : ""}
      <form id="catalogCategoryForm" class="settings-form">
        <label class="setting-field full"><span>Name</span><input name="name" required maxlength="80" value="${escapeHtml(category?.name || "")}"></label>
        <fieldset class="settings-option-list full"><legend>Typ</legend><label><input type="radio" name="type" value="service" ${category?.type !== "product" ? "checked" : ""}><span><strong>Leistung</strong><small>Für Dienstleistungen</small></span></label><label><input type="radio" name="type" value="product" ${category?.type === "product" ? "checked" : ""}><span><strong>Produkt</strong><small>Für Verkaufsartikel</small></span></label></fieldset>
        <div class="catalog-check-list full"><label><input type="checkbox" name="active" ${category?.active !== false ? "checked" : ""}><span>Aktiv und im Beleg sichtbar</span></label></div>
        <p class="prototype-note full">Eine deaktivierte Kategorie blendet ihre Einträge im Beleg aus. Die Einträge selbst werden nicht gelöscht.</p>
        <div class="catalog-editor-actions full"><button class="button button-secondary" type="button" data-action="catalog-editor-cancel">Abbrechen</button><button class="button button-primary" type="submit">${category ? "Änderungen übernehmen" : "Kategorie anlegen"}</button></div>
      </form>
    </section>`;
  }

  function renderCatalogSettings() {
    const area = catalogManagerArea();
    if (!area) {
      mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter"><div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button><h1 class="flow-title">Leistungen & Produkte</h1></div><p class="empty-state">Bitte zuerst einen aktiven Geschäftsbereich anlegen.</p></section>`;
      return;
    }
    if (state.catalogEditingItemId) return renderCatalogItemEditor(area, state.catalogEditingItemId);
    if (state.catalogEditingCategoryId) return renderCatalogCategoryEditor(area, state.catalogEditingCategoryId);
    const items = catalogManagerItems(area.id);
    const categories = catalogCategories(area.id);
    const summary = catalogStatusSummary(area.id);
    mainContent.innerHTML = `<section class="flow-page settings-form-page catalog-manager-page page-enter">
      <div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-action="catalog-settings-back"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">Einstellungen</p><h1 class="flow-title">Leistungen & Produkte</h1><p class="page-copy">Zentraler Katalog je Geschäftsbereich. Änderungen erscheinen direkt bei neuen Belegen.</p></div>
      ${state.catalogSettingsNotice ? `<div class="settings-save-notice ${/^(Bitte|Lokales Speichern fehlgeschlagen)/.test(state.catalogSettingsNotice) ? "is-error" : ""}" role="${state.catalogSettingsNotice.startsWith("Lokales Speichern fehlgeschlagen") ? "alert" : "status"}">${escapeHtml(state.catalogSettingsNotice)}</div>` : ""}
      <label class="setting-field catalog-area-picker"><span>Geschäftsbereich</span><select id="catalogManagerArea">${activeBusinessAreas().map(entry => `<option value="${escapeHtml(entry.id)}" ${entry.id === area.id ? "selected" : ""}>${escapeHtml(entry.label)}</option>`).join("")}</select></label>
      <div class="catalog-readiness ${summary.total === 0 ? "is-empty" : summary.ready ? "is-ready" : "needs-review"}"><strong>${summary.total === 0 ? "Katalog noch leer" : summary.ready ? "✓ Katalog vollständig eingerichtet" : `⚠ ${summary.reviewCount} Prüfungen offen`}</strong><span>${summary.total} Leistungen und Produkte · ${summary.total === 0 ? "Ersten Eintrag anlegen" : summary.ready ? "Keine offenen Prüfungen" : "Preise oder Steuersätze noch prüfen"}</span></div>
      <div class="catalog-manager-tabs" role="tablist"><button type="button" data-catalog-manager-view="items" class="${state.catalogManagerView === "items" ? "is-active" : ""}">Leistungen & Produkte</button><button type="button" data-catalog-manager-view="categories" class="${state.catalogManagerView === "categories" ? "is-active" : ""}">Kategorien</button></div>
      ${state.catalogManagerView === "categories" ? `<div class="catalog-manager-toolbar"><div><h2>Kategorien</h2><p>Kategorien beschreiben Tätigkeiten oder Angebotsarten – keine Zielgruppen.</p></div><button class="button button-primary" type="button" data-action="catalog-new-category">＋ Kategorie</button></div><div class="catalog-admin-list">${categories.length ? categories.map((category, index) => `<article class="catalog-admin-row"><div class="catalog-admin-main"><strong>${escapeHtml(category.name)}</strong><span>${category.type === "product" ? "Produkt" : "Leistung"} · ${category.active === false ? "Deaktiviert" : "Aktiv"}</span></div><div class="catalog-row-actions"><button type="button" data-catalog-toggle-category="${escapeHtml(category.id)}">${category.active === false ? "Aktivieren" : "Deaktivieren"}</button><button type="button" data-catalog-edit-category="${escapeHtml(category.id)}">Bearbeiten</button><span><button type="button" data-catalog-move-category="${escapeHtml(category.id)}" data-direction="up" aria-label="${escapeHtml(category.name)} nach oben" ${index === 0 ? "disabled" : ""}>↑</button><button type="button" data-catalog-move-category="${escapeHtml(category.id)}" data-direction="down" aria-label="${escapeHtml(category.name)} nach unten" ${index === categories.length - 1 ? "disabled" : ""}>↓</button></span></div></article>`).join("") : `<p class="empty-state">Noch keine Kategorien vorhanden.</p>`}</div>` : `<div class="catalog-manager-toolbar"><div><h2>Einträge</h2><p>Leistungen und Produkte bearbeiten.</p></div><div class="catalog-create-actions"><button class="button button-secondary" type="button" data-catalog-new-item="service">＋ Leistung</button><button class="button button-secondary" type="button" data-catalog-new-item="product">＋ Produkt</button></div></div>
        <div class="catalog-manager-filters"><label class="search-field"><span aria-hidden="true">⌕</span><input id="catalogManagerSearch" type="search" placeholder="Name suchen" value="${escapeHtml(state.catalogManagerSearch)}"></label><label><span>Status</span><select id="catalogManagerStatus"><option value="all" ${state.catalogManagerStatus === "all" ? "selected" : ""}>Alle</option><option value="active" ${state.catalogManagerStatus === "active" ? "selected" : ""}>Aktiv</option><option value="inactive" ${state.catalogManagerStatus === "inactive" ? "selected" : ""}>Deaktiviert</option></select></label><label><span>Kategorie</span><select id="catalogManagerCategory"><option value="all">Alle</option><option value="uncategorized" ${state.catalogManagerCategory === "uncategorized" ? "selected" : ""}>Ohne Kategorie</option>${categories.map(category => `<option value="${escapeHtml(category.id)}" ${state.catalogManagerCategory === category.id ? "selected" : ""}>${escapeHtml(category.name)}</option>`).join("")}</select></label></div>
        <div class="catalog-admin-list">${items.length ? items.map((item, index) => { const category = categoryById(item.categoryId); return `<article class="catalog-admin-row ${item.needsReview ? "needs-review" : ""}"><div class="catalog-admin-main"><strong>${escapeHtml(catalogItemName(item))}</strong><span>${item.type === "product" ? "Produkt" : "Leistung"} · ${category ? escapeHtml(category.name) : "Ohne Kategorie"} · ${formatCurrency(catalogItemPrice(item))}</span>${item.needsReview ? `<em>⚠ Preis und Steuersatz prüfen</em>` : ""}</div><div class="catalog-row-actions"><button type="button" data-catalog-toggle-item="${escapeHtml(item.id)}">${item.active === false ? "Aktivieren" : "Deaktivieren"}</button><button type="button" data-catalog-edit-item="${escapeHtml(item.id)}">Bearbeiten</button><span><button type="button" data-catalog-move-item="${escapeHtml(item.id)}" data-direction="up" aria-label="${escapeHtml(catalogItemName(item))} nach oben" ${index === 0 ? "disabled" : ""}>↑</button><button type="button" data-catalog-move-item="${escapeHtml(item.id)}" data-direction="down" aria-label="${escapeHtml(catalogItemName(item))} nach unten" ${index === items.length - 1 ? "disabled" : ""}>↓</button></span></div></article>`; }).join("") : `<p class="empty-state">Für diesen Filter wurden keine Einträge gefunden.</p>`}</div>`}
      <p class="prototype-note">Kategorien, Leistungen, Produkte und Vorlagenstatus werden ausschließlich lokal auf diesem Gerät gespeichert.</p>
    </section>`;
    document.getElementById("catalogManagerArea")?.addEventListener("change", event => {
      state.catalogManagerAreaId = event.target.value;
      state.catalogManagerCategory = "all";
      state.catalogManagerSearch = "";
      state.catalogSettingsNotice = "";
      renderCatalogSettings();
    });
    document.getElementById("catalogManagerSearch")?.addEventListener("input", event => {
      state.catalogManagerSearch = event.target.value;
      renderCatalogSettings();
      const input = document.getElementById("catalogManagerSearch");
      input?.focus();
      input?.setSelectionRange(state.catalogManagerSearch.length, state.catalogManagerSearch.length);
    });
    document.getElementById("catalogManagerStatus")?.addEventListener("change", event => { state.catalogManagerStatus = event.target.value; renderCatalogSettings(); });
    document.getElementById("catalogManagerCategory")?.addEventListener("change", event => { state.catalogManagerCategory = event.target.value; renderCatalogSettings(); });
  }

  function parseEuroCents(value) {
    let normalized = String(value || "").trim().replace(/\s/g, "");
    if (!normalized) return null;
    if (normalized.includes(",")) normalized = normalized.replaceAll(".", "").replace(",", ".");
    const amount = Number(normalized);
    return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : null;
  }

  function applyCatalogItemForm(formData, type) {
    const area = catalogManagerArea();
    if (!area || !["service", "product"].includes(type)) return "Bitte einen gültigen Geschäftsbereich wählen.";
    const existing = ["new-service", "new-product"].includes(state.catalogEditingItemId) ? null : catalogEntries(area.id).find(item => item.id === state.catalogEditingItemId);
    const name = String(formData.get("name") || "").trim();
    const priceCents = parseEuroCents(formData.get("price"));
    const taxRate = Number(formData.get("taxRate"));
    const categoryId = String(formData.get("categoryId") || "");
    const category = categoryId ? categoryById(categoryId) : null;
    if (!name) return "Bitte einen Namen eingeben.";
    if (priceCents === null) return "Bitte einen gültigen Preis ab 0,00 € eingeben.";
    if (priceCents === 0 && !formData.has("confirmPrice")) return "Bitte den Preis 0,00 € ausdrücklich bestätigen.";
    if (taxRate !== 0 && !data.taxSettings.rates.some(rate => rate.active !== false && Number(rate.rate) === taxRate)) return "Bitte einen aktiven Steuersatz wählen.";
    if (category && (category.businessAreaId !== area.id || category.type !== type)) return "Bitte eine passende Kategorie wählen.";
    if (existing?.source === "template" && existing.taxRateConfirmed === false && !formData.has("confirmTaxRate")) return "Bitte den vorgeschlagenen Steuersatz fachlich prüfen und bestätigen.";
    const now = new Date().toISOString();
    const entries = catalogEntries(area.id);
    const priceConfirmed = priceCents > 0 || formData.has("confirmPrice");
    const taxRateConfirmed = existing?.source === "template" && existing.taxRateConfirmed === false ? formData.has("confirmTaxRate") : true;
    const values = {
      id: existing?.id || `item-${area.id}-${Date.now()}`,
      businessAreaId: area.id,
      type,
      name,
      title: name,
      categoryId: category?.id || null,
      priceCents,
      price: priceCents / 100,
      taxRate,
      active: formData.has("active"),
      favorite: formData.has("favorite"),
      description: String(formData.get("description") || "").trim(),
      sku: type === "product" ? String(formData.get("sku") || "").trim() : undefined,
      unit: type === "product" ? "Stück" : undefined,
      quantityAdjustable: type === "product",
      icon: existing?.icon || (type === "product" ? "▣" : "✦"),
      sortOrder: existing?.sortOrder ?? ((entries.filter(item => item.type === type).length + 1) * 10),
      source: existing?.source || "manual",
      priceConfirmed,
      taxRateConfirmed,
      needsReview: !(priceConfirmed && taxRateConfirmed),
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };
    if (existing) Object.assign(existing, values);
    else {
      entries.push(values);
      state.catalogEditingItemId = values.id;
    }
    syncTemplateImportStatus(area.id);
    return "";
  }

  function applyCatalogCategoryForm(formData) {
    const area = catalogManagerArea();
    if (!area) return "Bitte einen gültigen Geschäftsbereich wählen.";
    const existing = state.catalogEditingCategoryId === "new" ? null : categoryById(state.catalogEditingCategoryId);
    const name = String(formData.get("name") || "").trim();
    const type = String(formData.get("type") || "");
    if (!name) return "Bitte einen Kategorienamen eingeben.";
    if (!["service", "product"].includes(type)) return "Bitte einen gültigen Kategorietyp wählen.";
    if (data.categories.some(category => category.businessAreaId === area.id && category.id !== existing?.id && category.name.toLocaleLowerCase("de-DE") === name.toLocaleLowerCase("de-DE"))) return "Bitte einen eindeutigen Kategorienamen wählen.";
    if (existing && existing.type !== type && catalogEntries(area.id).some(item => item.categoryId === existing.id)) return "Bitte zuerst alle Einträge aus dieser Kategorie verschieben, bevor der Typ geändert wird.";
    const now = new Date().toISOString();
    const values = {
      id: existing?.id || `category-${area.id}-${Date.now()}`,
      businessAreaId: area.id,
      name,
      type,
      active: formData.has("active"),
      sortOrder: existing?.sortOrder ?? ((catalogCategories(area.id).length + 1) * 10),
      source: existing?.source || "manual",
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };
    if (existing) Object.assign(existing, values);
    else {
      data.categories.push(values);
      state.catalogEditingCategoryId = values.id;
    }
    return "";
  }

  function showCatalogEditorError(form, message) {
    state.catalogSettingsNotice = message;
    let notice = mainContent.querySelector(".catalog-editor-page > .settings-save-notice");
    if (!notice) {
      notice = document.createElement("div");
      notice.className = "settings-save-notice is-error";
      notice.setAttribute("role", "alert");
      form.before(notice);
    }
    notice.textContent = message;
    notice.scrollIntoView({ block: "nearest" });
  }

  function moveCatalogEntry(entries, id, direction) {
    const ordered = [...entries].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
    const index = ordered.findIndex(entry => entry.id === id);
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || targetIndex < 0 || targetIndex >= ordered.length) return;
    const currentOrder = Number(ordered[index].sortOrder || (index + 1) * 10);
    ordered[index].sortOrder = Number(ordered[targetIndex].sortOrder || (targetIndex + 1) * 10);
    ordered[targetIndex].sortOrder = currentOrder;
    ordered[index].updatedAt = new Date().toISOString();
    ordered[targetIndex].updatedAt = ordered[index].updatedAt;
  }

  const installationGuides = Object.freeze({
    apple: Object.freeze([
      Object.freeze({ icon: "browser-apple", title: "Safari verwenden", copy: "Öffne auf deinem iPhone oder iPad den Browser Safari." }),
      Object.freeze({ icon: "app", title: "FRECKA öffnen", copy: "Rufe die FRECKA-Adresse in Safari auf und warte, bis die App vollständig geladen ist." }),
      Object.freeze({ icon: "share", title: "Teilen öffnen", copy: "Tippe in Safari auf das Teilen-Symbol: ein Quadrat mit Pfeil nach oben." }),
      Object.freeze({ icon: "home", title: "Zum Home-Bildschirm", copy: "Wähle in der Liste „Zum Home-Bildschirm“." }),
      Object.freeze({ icon: "confirm", title: "Hinzufügen", copy: "Bestätige oben rechts mit „Hinzufügen“." }),
      Object.freeze({ icon: "app", title: "Als App starten", copy: "Öffne FRECKA danach über das neue Symbol auf deinem Home-Bildschirm." })
    ]),
    android: Object.freeze([
      Object.freeze({ icon: "browser-android", title: "Chrome verwenden", copy: "Öffne auf deinem Android-Gerät den Browser Chrome." }),
      Object.freeze({ icon: "app", title: "FRECKA öffnen", copy: "Rufe die FRECKA-Adresse in Chrome auf und warte, bis die App vollständig geladen ist." }),
      Object.freeze({ icon: "menu", title: "Menü oder Installationssymbol öffnen", copy: "Tippe auf das Chrome-Menü oder auf ein sichtbares Installationssymbol." }),
      Object.freeze({ icon: "home", title: "Installation auswählen", copy: "Wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“." }),
      Object.freeze({ icon: "confirm", title: "Bestätigen", copy: "Bestätige die Installation im angezeigten Hinweis." }),
      Object.freeze({ icon: "app", title: "Als App starten", copy: "Öffne FRECKA danach über das neue Symbol auf deinem Startbildschirm." })
    ])
  });

  function detectInstallationContext(navigatorValue = navigator, matchDisplayMode = query => window.matchMedia?.(query)) {
    const reportedPlatform = String(navigatorValue?.userAgentData?.platform || navigatorValue?.platform || "");
    const userAgent = String(navigatorValue?.userAgent || "");
    const touchPoints = Number(navigatorValue?.maxTouchPoints || 0);
    const appleMobile = /iPhone|iPad|iPod/i.test(`${reportedPlatform} ${userAgent}`)
      || (/Mac/i.test(reportedPlatform) && touchPoints > 1);
    const android = !appleMobile && /Android/i.test(`${reportedPlatform} ${userAgent}`);
    let displayModeStandalone = false;
    try {
      displayModeStandalone = matchDisplayMode?.("(display-mode: standalone)")?.matches === true;
    } catch {}
    return Object.freeze({
      platform: appleMobile ? "apple" : android ? "android" : "other",
      standalone: navigatorValue?.standalone === true || displayModeStandalone
    });
  }

  function installationPictogramMarkup(type) {
    const allowed = new Set(["browser-apple", "browser-android", "share", "menu", "home", "confirm", "app"]);
    const safeType = allowed.has(type) ? type : "app";
    const letter = safeType === "browser-apple" ? "S" : safeType === "browser-android" ? "C" : safeType === "app" ? "F" : "";
    return `<span class="installation-pictogram is-${safeType}" aria-hidden="true">${letter ? `<span>${letter}</span>` : ""}</span>`;
  }

  function installationStepsMarkup(platform) {
    return `<ol class="installation-steps" role="list" aria-label="Installationsschritte für ${platform === "apple" ? "iPhone und iPad" : "Android"}">${installationGuides[platform].map((step, index) => `<li>
      <span class="installation-step-number" aria-hidden="true">${index + 1}</span>
      ${installationPictogramMarkup(step.icon)}
      <div><strong>${escapeHtml(step.title)}</strong><p>${escapeHtml(step.copy)}</p></div>
    </li>`).join("")}</ol>`;
  }

  function installationHelpMarkup(context, selectedPlatform) {
    const installedStatus = context.standalone
      ? `<div class="installation-status is-installed"><span aria-hidden="true">✓</span><div><strong>Bereits installiert</strong><p>FRECKA ist auf diesem Gerät bereits als App geöffnet.</p></div></div>`
      : `<div class="installation-status"><span aria-hidden="true">⌂</span><div><strong>FRECKA als App installieren</strong><p>Für schnellen Zugriff und die vorgesehene Offline-Nutzung.</p></div></div>`;
    return `<section class="installation-help" aria-labelledby="installationHelpTitle">
      <header><p class="eyebrow">Erste Schritte</p><h2 id="installationHelpTitle">FRECKA installieren</h2><p>Installiert verhält sich FRECKA wie eine normale App und ist direkt über den Home- oder Startbildschirm erreichbar.</p></header>
      ${installedStatus}
      <div class="installation-platform-tabs" role="tablist" aria-label="Gerät auswählen">
        <button id="installationAppleTab" type="button" role="tab" aria-selected="${selectedPlatform === "apple"}" aria-controls="installationApplePanel" tabindex="${selectedPlatform === "apple" ? "0" : "-1"}" data-installation-platform="apple"><span aria-hidden="true">S</span><strong>iPhone / iPad</strong><small>Safari</small></button>
        <button id="installationAndroidTab" type="button" role="tab" aria-selected="${selectedPlatform === "android"}" aria-controls="installationAndroidPanel" tabindex="${selectedPlatform === "android" ? "0" : "-1"}" data-installation-platform="android"><span aria-hidden="true">C</span><strong>Android</strong><small>Chrome</small></button>
      </div>
      <section id="installationApplePanel" class="installation-platform-panel" role="tabpanel" aria-labelledby="installationAppleTab" ${selectedPlatform === "apple" ? "" : "hidden"}>
        ${installationStepsMarkup("apple")}
      </section>
      <section id="installationAndroidPanel" class="installation-platform-panel" role="tabpanel" aria-labelledby="installationAndroidTab" ${selectedPlatform === "android" ? "" : "hidden"}>
        <p class="installation-android-note"><strong>Je nach Gerät und Chrome-Version</strong><span>Bezeichnung und Position können abweichen. Suche nach „App installieren“ oder „Zum Startbildschirm hinzufügen“.</span></p>
        ${installationStepsMarkup("android")}
      </section>
      <p class="installation-privacy-note">Die Erkennung erfolgt nur lokal, wird nicht gespeichert und nicht an FRECKA übertragen. Beide Anleitungen bleiben jederzeit auswählbar.</p>
    </section>`;
  }

  function selectInstallationPlatform(platform, focusTab = false) {
    if (!new Set(["apple", "android"]).has(platform)) return;
    installationPlatformChoice = platform;
    document.querySelectorAll("[data-installation-platform]").forEach(tab => {
      const selected = tab.dataset.installationPlatform === platform;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) tab.focus();
    });
    const applePanel = document.getElementById("installationApplePanel");
    const androidPanel = document.getElementById("installationAndroidPanel");
    if (applePanel) applePanel.hidden = platform !== "apple";
    if (androidPanel) androidPanel.hidden = platform !== "android";
  }

  function attachInstallationHelpBehavior() {
    const tabs = Array.from(document.querySelectorAll("[data-installation-platform]"));
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectInstallationPlatform(tab.dataset.installationPlatform));
      tab.addEventListener("keydown", event => {
        const keyOffsets = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        let nextIndex = index;
        if (Object.prototype.hasOwnProperty.call(keyOffsets, event.key)) {
          nextIndex = (index + keyOffsets[event.key] + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = tabs.length - 1;
        } else {
          return;
        }
        event.preventDefault();
        selectInstallationPlatform(tabs[nextIndex].dataset.installationPlatform, true);
      });
    });
  }

  function renderHelpLearning() {
    const installationContext = detectInstallationContext();
    const selectedPlatform = installationPlatformChoice
      || (installationContext.platform === "android" ? "android" : "apple");
    const items = [
      ["?", "Häufige Fragen", "Antworten werden noch ergänzt."],
      ["↥", "Datensicherung", "Anleitung zur verschlüsselten Sicherung folgt."],
      ["T", "TSE", "Fachliche Vorbereitung und Einrichtung folgen."],
      ["✉", "Kontakt", "Kontaktmöglichkeiten werden später ergänzt."]
    ];
    mainContent.innerHTML = `<section class="flow-page settings-form-page page-enter">
      <div class="flow-head compact-flow-head"><button class="button button-back" type="button" data-route="settings"><span aria-hidden="true">←</span> Zurück</button><p class="eyebrow">Einstellungen</p><h1 class="flow-title">Hilfe & Lernen</h1><p class="page-copy">Installationshilfe und weitere Themen direkt in FRECKA.</p></div>
      ${installationHelpMarkup(installationContext, selectedPlatform)}
      <div class="help-learning-list" aria-label="Weitere Hilfethemen">${items.map(([icon, title, note]) => `<article><span aria-hidden="true">${escapeHtml(icon)}</span><div><strong>${escapeHtml(title)}</strong><small>${escapeHtml(note)}</small></div><em>Demnächst</em></article>`).join("")}</div>
      <p class="prototype-note">Weitere Hilfeinhalte folgen. Es gibt keine Videos oder externe Hilfe.</p>
      ${appVersionMarkup()}
    </section>`;
    attachInstallationHelpBehavior();
  }

  function renderPlaceholder(routeKey) {
    const page = data.placeholders[routeKey];
    mainContent.innerHTML = `<div class="placeholder-page page-enter"><section class="placeholder-card"><div class="placeholder-icon" aria-hidden="true">${page.icon}</div><p class="eyebrow">In Vorbereitung</p><h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.note)}</p>${appVersionMarkup()}</section></div>`;
  }

  function renderRoute(pushHistory = true) {
    document.body.classList.toggle("catalog-mode", state.route === "catalog");
    document.body.classList.toggle("receipt-preview-mode", state.route === "receipt-preview");
    document.body.classList.toggle("work-mode", [
      "catalog",
      "edit-cart",
      "checkout",
      "customer-picker",
      "customer-new",
      "customer-edit",
      "customer-detail",
      "receipt-preview",
      "voucher-detail",
      "voucher-preview",
      "voucher-sale",
      "voucher-sale-success",
      "qr-not-found",
      "settings-company",
      "settings-user",
      "settings-vouchers",
      "settings-license",
      "settings-location",
      "settings-operations",
      "settings-taxes",
      "settings-payments",
      "settings-business-areas",
      "settings-catalog",
      "settings-help",
      "settings-backup",
      "settings-export",
      "settings-update",
      "settings-tse",
      "setup-wizard"
    ].includes(state.route));
    if (state.route === "home") renderHome();
    else if (state.route === "receipts") renderReceipts();
    else if (state.route === "receipt-detail") renderReceiptDetail();
    else if (state.route === "receipt-credit") renderReceiptCredit();
    else if (state.route === "catalog") renderCatalog();
    else if (state.route === "edit-cart") renderCartEditor();
    else if (state.route === "checkout") renderCheckout();
    else if (state.route === "customers") renderCustomers(false);
    else if (state.route === "customer-picker") renderCustomers(true);
    else if (state.route === "customer-new") renderCustomerNew();
    else if (state.route === "customer-edit") renderCustomerEdit();
    else if (state.route === "customer-detail") renderCustomerDetail();
    else if (state.route === "receipt-success") renderReceiptSuccess();
    else if (state.route === "receipt-preview") renderReceiptPreview();
    else if (state.route === "vouchers") renderVouchers();
    else if (state.route === "voucher-detail") renderVoucherDetail();
    else if (state.route === "voucher-preview") renderVoucherPreview();
    else if (state.route === "voucher-sale") renderVoucherSale();
    else if (state.route === "voucher-sale-success") renderVoucherSaleSuccess();
    else if (state.route === "qr-not-found") renderQrNotFound();
    else if (state.route === "settings") renderSettings();
    else if (state.route === "settings-company") renderCompanySettings();
    else if (state.route === "settings-user") renderUserSettings();
    else if (state.route === "settings-vouchers") renderVoucherSettings();
    else if (state.route === "settings-license") renderLicenseSettings();
    else if (state.route === "settings-location") renderServiceLocationSettings();
    else if (["settings-operations", "settings-taxes", "settings-payments"].includes(state.route)) renderOperatingSettings();
    else if (state.route === "settings-business-areas") renderBusinessAreaSettings();
    else if (state.route === "settings-catalog") renderCatalogSettings();
    else if (state.route === "settings-help") renderHelpLearning();
    else if (state.route === "settings-backup") renderSettingsBackup();
    else if (state.route === "settings-export") renderSettingsExport();
    else if (state.route === "settings-update") renderSettingsUpdate();
    else if (state.route === "settings-tse") renderTseSettings();
    else if (state.route === "setup-wizard") renderSetupWizard();
    else renderPlaceholder(state.route);
    if (state.settingsStorageNotice && !["home", "settings"].includes(state.route)) {
      mainContent.insertAdjacentHTML("afterbegin", `<div class="settings-save-notice ${state.settingsStorageNoticeIsError ? "is-error" : ""}" role="${state.settingsStorageNoticeIsError ? "alert" : "status"}">${escapeHtml(state.settingsStorageNotice)}</div>`);
    }
    const isFlow = flowRoutes.has(state.route);
    bottomNav.hidden = isFlow;
    document.querySelector(".app-shell").style.paddingBottom = isFlow ? "calc(24px + var(--safe-bottom))" : "calc(88px + var(--safe-bottom))";
    document.querySelectorAll(".nav-item").forEach(button => {
      const active = button.dataset.route === state.route;
      button.classList.toggle("is-active", active);
      active ? button.setAttribute("aria-current", "page") : button.removeAttribute("aria-current");
    });
    (state.route === "setup-wizard" ? mainContent.querySelector(".setup-head h1") : mainContent).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "auto" });
    if (pushHistory) {
      const hash = `#/${state.route}`;
      if (window.location.hash !== hash) {
        currentHistoryIndex += 1;
        history.pushState({ route: state.route, freckaIndex: currentHistoryIndex }, "", hash);
      }
    }
  }

  function navigate(route, pushHistory = true) {
    if (pendingSettingsWrites) return false;
    if (guardSetupDeparture(() => commitNavigation(route, pushHistory))) return false;
    return commitNavigation(route, pushHistory);
  }

  function commitNavigation(route, pushHistory = true) {
    const nextRoute = validRoutes.has(route) ? route : "home";
    // Return from receipt actions preserves the view; normal list entry starts active.
    if (nextRoute === "receipts" && !["receipts", "receipt-detail", "receipt-credit", "receipt-preview"].includes(state.route)) {
      state.receiptCompanyFilter = activeCompanyId();
    }
    if (state.route !== nextRoute && (state.route === "settings-backup" || nextRoute === "settings-backup")) {
      resetRestoreFlow();
    }
    state.route = nextRoute;
    renderRoute(pushHistory);
    return true;
  }
  function startNewReceipt() {
    resetCheckoutInvoice();
    if (!activeCompanyIsProductive()) {
      state.settingsStorageNotice = "Für die produktive Nutzung dieses Unternehmens ist eine eigene Aktivierung erforderlich.";
      state.settingsStorageNoticeIsError = true;
      renderHome();
      return;
    }
    state.cart = [];
    state.customerChoice = "none";
    state.selectedCustomerId = null;
    state.paymentChoice = preferredNormalPaymentId() || activePaymentChoices()[0]?.id || "cash";
    resetCheckoutVoucher();
    resetCheckoutPrescription();
    resetCheckoutTreatmentDocumentation();
    state.checkoutReceiptId = null;
    state.checkoutSubmitting = false;
    state.checkoutOpenPaymentConfirm = false;
    state.activeCategory = "favorites";
    state.search = "";
    state.cartExpanded = false;
    navigate("catalog");
  }
  function toggleItem(id) {
    const product = (data.catalog[state.activeBusinessArea] ?? []).find(item => item.id === id);
    if (!product) return;
    if (product.type === "voucher") {
      startVoucherSale("catalog", product.price);
      return;
    }
    const existing = state.cart.find(item => item.id === id);
    if (existing) {
      state.cart = state.cart.filter(item => item.id !== id);
      if (!state.cart.length) state.cartExpanded = false;
      renderCatalog();
      return;
    }
    state.cart.push({
      ...product,
      quantity: 1,
      basePrice: product.price,
      priceOverride: null,
      discountType: "percent",
      discountPercent: 0,
      discountAmount: 0
    });
    renderCatalog();
  }
  function changeQuantity(id, delta) {
    const item = state.cart.find(entry => entry.id === id);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) state.cart = state.cart.filter(entry => entry.id !== id);
    if (!state.cart.length) state.cartExpanded = false;
    renderCatalog();
  }
  function removeItem(id) {
    state.cart = state.cart.filter(entry => entry.id !== id);
    if (!state.cart.length) state.cartExpanded = false;
    renderCatalog();
  }
  function openConfirmDialog({ title, text, confirmLabel, action, danger = true }) {
    state.pendingDialogAction = action;
    dialogTitle.textContent = title;
    dialogText.textContent = text;
    confirmDiscard.textContent = confirmLabel;
    confirmDiscard.className = `button ${danger ? "button-danger" : "button-primary"}`;
    dialogBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    cancelDiscard.focus();
  }

  function openDiscardDialog() {
    const draftCount = cartCount();
    openConfirmDialog({
      title: "Belegentwurf verwerfen?",
      text: `Dieser Entwurf mit ${draftCount} ${draftCount === 1 ? "Position" : "Positionen"} wird verworfen. Abgeschlossene Belege und offene Zahlungen bleiben unverändert.`,
      confirmLabel: "Entwurf verwerfen",
      action: "discard-open-receipt",
      danger: true
    });
  }

  function closeDiscardDialog() {
    state.pendingDialogAction = null;
    dialogBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  document.addEventListener("click", async event => {
    if (event.target.closest("[data-setup-manage-locations]") && state.route === "setup-wizard" && state.setupStep === 3) {
      if (pendingSettingsWrites || setupSaving) return;
      // This single step's pending choice stays in memory, never in an incomplete settings write.
      setupLocationReturn = { companyId: activeCompanyId(), useAsServiceLocation: document.querySelector('[name="useAsServiceLocation"]').checked };
      state.serviceLocationEditingId = null;
      state.serviceLocationNotice = "";
      commitNavigation("settings-location");
      return;
    }
    if (event.target.closest("[data-setup-location-return]") && setupLocationReturn?.companyId === activeCompanyId()) {
      state.setupStep = 3;
      state.setupNotice = "";
      commitNavigation("setup-wizard");
      return;
    }
    const setupLeave = event.target.closest("[data-setup-leave]");
    if (setupLeave && setupLeaveAction) {
      const action = setupLeaveAction;
      const choice = setupLeave.dataset.setupLeave;
      closeBottomSheet();
      if (choice === "save") await saveSetupAndContinue(action);
      else if (choice === "discard") {
        renderSetupWizard();
        await action();
      }
      return;
    }
    if (!state.settingsReady) return;
    const publicQrOpen = event.target.closest("[data-public-qr-key]");
    if (publicQrOpen) {
      const entry = publicDocumentCache.get(publicQrOpen.dataset.publicQrKey);
      try {
        const bundle = entry?.bundle || await entry?.promise;
        if (!bundle?.model?.qr) throw new Error("Public QR missing");
        openPublicQrFullscreen(bundle.model.qr);
      } catch (error) {
        setDocumentOutputNotice(entry?.kind || "receipt", error?.userMessage || "Der öffentliche QR-Code konnte nicht geöffnet werden.");
      }
      return;
    }
    const documentOutputAction = event.target.closest("[data-document-output-action][data-document-kind][data-document-reference]");
    if (documentOutputAction) {
      await handleDocumentOutputAction(
        documentOutputAction.dataset.documentOutputAction,
        documentOutputAction.dataset.documentKind,
        documentOutputAction.dataset.documentReference
      );
      return;
    }
    const qrOpen = event.target.closest("[data-qr-open-kind][data-qr-open-reference]");
    if (qrOpen) {
      openQrFullscreen(qrOpen.dataset.qrOpenKind, qrOpen.dataset.qrOpenReference);
      return;
    }
    if (event.target.closest("[data-export-share-save]")) {
      closeBottomSheet();
      if (state.exportResult?.packageFile) {
        downloadExportFile(state.exportResult.packageFile);
        state.exportNotice = "Das ZIP-Gesamtpaket wurde an den Browser zum Speichern übergeben.";
        state.exportNoticeIsError = false;
        renderSettingsExport();
        return;
      }
      state.exportResultView = "save";
      renderSettingsExport();
      return;
    }
    const exportShareSelected = event.target.closest("[data-export-share-selected]");
    if (exportShareSelected && state.exportResult) {
      const form = document.getElementById("exportShareForm");
      const notice = document.getElementById("exportShareNotice");
      const selectedNames = form ? new FormData(form).getAll("exportShareFile").map(String) : [];
      if (!selectedNames.length) {
        if (notice) { notice.hidden = false; notice.classList.add("is-error"); notice.textContent = "Wähle mindestens eine Datei aus."; }
        return;
      }
      exportShareSelected.disabled = true;
      try {
        const files = selectedNames
          .map(name => state.exportResult.files.find(file => file.name === name))
          .filter(Boolean)
          .map(exportFileForSharing);
        if (!shareService.canShareFiles(files)) {
          showExportShareFallback("Dein Browser kann diese Dateiauswahl nicht gemeinsam an den nativen Teilen-Dialog übergeben. Du kannst alle Dateien stattdessen einzeln speichern.");
          return;
        }
        const result = await shareService.shareFiles(files, { title: "FRECKA-Export für die Steuerberatung", text: "FRECKA-Exportdateien" });
        if (result.status === "shared") {
          closeBottomSheet();
          state.exportNotice = "Der Teilen-Dialog wurde an das Betriebssystem übergeben.";
          state.exportNoticeIsError = false;
          renderSettingsExport();
        } else if (result.status === "cancelled" && notice) {
          notice.hidden = false;
          notice.classList.remove("is-error");
          notice.textContent = "Teilen wurde abgebrochen. Deine Auswahl bleibt erhalten.";
        } else {
          const message = result.status === "fallback-required"
            ? `${result.userMessage} Du kannst alle Dateien stattdessen einzeln speichern.`
            : "Diese Dateiauswahl kann auf diesem Gerät nicht direkt geteilt werden. Du kannst alle Dateien stattdessen einzeln speichern.";
          showExportShareFallback(message);
        }
      } catch (error) {
        if (error?.code === "SHARE_FILE_UNAVAILABLE" || !shareService?.canShareFiles) {
          showExportShareFallback("Dein Browser stellt Exportdateien nicht als gemeinsam teilbare Dateien bereit. Du kannst alle Dateien stattdessen einzeln speichern.");
          return;
        }
        if (notice) {
          notice.hidden = false;
          notice.classList.add("is-error");
          notice.textContent = error?.userMessage || "Der Teilen-Dialog konnte nicht geöffnet werden.";
        }
      } finally {
        exportShareSelected.disabled = false;
      }
      return;
    }
    const exportResultAction = event.target.closest("[data-export-result-action]");
    if (exportResultAction && state.exportResult) {
      const action = exportResultAction.dataset.exportResultAction;
      if (state.exportResult.packageFile && action === "save") {
        downloadExportFile(state.exportResult.packageFile);
        state.exportNotice = "Das ZIP-Gesamtpaket wurde an den Browser zum Speichern übergeben.";
        state.exportNoticeIsError = false;
        renderSettingsExport();
        return;
      }
      if (state.exportResult.packageFile && action === "send") {
        exportResultAction.disabled = true;
        try {
          const file = exportFileForSharing(state.exportResult.packageFile);
          if (!shareService.canShareFiles([file])) {
            showExportShareFallback("Dein Browser kann das ZIP-Gesamtpaket nicht an den nativen Teilen-Dialog übergeben. Du kannst es stattdessen auf dem Gerät speichern.");
            return;
          }
          const result = await shareService.shareFiles([file], {
            title: "FRECKA-Export für die Steuerberatung",
            text: "FRECKA-Steuerberaterpaket"
          });
          if (result.status === "shared") {
            state.exportNotice = "Der Teilen-Dialog wurde mit dem ZIP-Gesamtpaket an das Betriebssystem übergeben.";
            state.exportNoticeIsError = false;
            renderSettingsExport();
          } else if (result.status === "cancelled") {
            state.exportNotice = "Teilen wurde abgebrochen. Das ZIP-Gesamtpaket bleibt vorbereitet.";
            state.exportNoticeIsError = false;
            renderSettingsExport();
          } else {
            const message = result.status === "fallback-required"
              ? `${result.userMessage} Du kannst das ZIP-Gesamtpaket stattdessen auf dem Gerät speichern.`
              : "Das ZIP-Gesamtpaket kann auf diesem Gerät nicht direkt geteilt werden. Du kannst es stattdessen auf dem Gerät speichern.";
            showExportShareFallback(message);
          }
        } catch (error) {
          if (error?.code === "SHARE_FILE_UNAVAILABLE" || !shareService?.canShareFiles) {
            showExportShareFallback("Dein Browser stellt das ZIP-Gesamtpaket nicht als teilbare Datei bereit. Du kannst es stattdessen auf dem Gerät speichern.");
            return;
          }
          state.exportNotice = error?.userMessage || "Der Teilen-Dialog konnte nicht geöffnet werden.";
          state.exportNoticeIsError = true;
          renderSettingsExport();
        } finally {
          exportResultAction.disabled = false;
        }
        return;
      }
      if (action === "send") {
        openBottomSheet("An Steuerberatung senden", exportShareSelectionMarkup());
        return;
      }
      state.exportResultView = state.exportResultView === action ? "" : action;
      renderSettingsExport();
      return;
    }
    const exportDownload = event.target.closest("[data-export-download]");
    if (exportDownload) {
      const file = state.exportResult?.files?.find(entry => entry.name === exportDownload.dataset.exportDownload);
      if (file) downloadExportFile(file);
      return;
    }
    const catalogView = event.target.closest("[data-catalog-manager-view]");
    if (catalogView) {
      state.catalogManagerView = catalogView.dataset.catalogManagerView;
      state.catalogSettingsNotice = "";
      renderCatalogSettings();
      return;
    }
    const setupEditCatalog = event.target.closest("[data-setup-edit-catalog]");
    if (setupEditCatalog) {
      await saveSetupAndContinue(() => {
        state.catalogManagerAreaId = setupEditCatalog.dataset.setupEditCatalog;
        state.catalogManagerReturnRoute = "setup-wizard";
        state.catalogManagerView = "items";
        state.catalogSettingsNotice = "";
        commitNavigation("settings-catalog");
      });
      return;
    }
    const newTreatmentTemplate = event.target.closest("[data-new-treatment-template]");
    if (newTreatmentTemplate) {
      const area = data.businessAreas.find(entry => entry.id === newTreatmentTemplate.dataset.newTreatmentTemplate);
      const purpose = newTreatmentTemplate.dataset.treatmentTemplatePurpose;
      if (!area || area.active === false || area.features?.prescriptionDocumentation !== true
        || !["internal-documentation", "customer-care"].includes(purpose)) return;
      state.treatmentTemplateDraft = {
        existing: false,
        id: `treatment_template_${crypto.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`}`,
        businessAreaId: area.id,
        purpose,
        title: "",
        text: ""
      };
      state.businessAreaSettingsNotice = "";
      renderBusinessAreaSettings();
      document.getElementById("treatmentTemplateTitle")?.focus();
      return;
    }
    const editTreatmentTemplate = event.target.closest("[data-edit-treatment-template]");
    if (editTreatmentTemplate) {
      const template = data.treatmentTemplates.find(entry => entry.id === editTreatmentTemplate.dataset.editTreatmentTemplate);
      const area = data.businessAreas.find(entry => entry.id === template?.businessAreaId);
      if (!template || !area || area.active === false || area.features?.prescriptionDocumentation !== true) return;
      state.treatmentTemplateDraft = { ...cloneSettingsValue(template), existing: true };
      state.businessAreaSettingsNotice = "";
      renderBusinessAreaSettings();
      document.getElementById("treatmentTemplateTitle")?.focus();
      return;
    }
    const toggleTreatmentTemplate = event.target.closest("[data-toggle-treatment-template]");
    if (toggleTreatmentTemplate) {
      const template = data.treatmentTemplates.find(entry => entry.id === toggleTreatmentTemplate.dataset.toggleTreatmentTemplate);
      const area = data.businessAreas.find(entry => entry.id === template?.businessAreaId);
      if (!template || !area || area.active === false || area.features?.prescriptionDocumentation !== true) return;
      const previousTemplates = cloneSettingsValue(data.treatmentTemplates);
      template.active = !template.active;
      template.updatedAt = new Date(Math.max(Date.now(), Date.parse(template.updatedAt) + 1)).toISOString();
      try {
        await persistCurrentSettings();
        state.businessAreaSettingsNotice = `Vorlage wurde ${template.active ? "aktiviert" : "archiviert"}.`;
      } catch (error) {
        replaceSettingsArray(data.treatmentTemplates, previousTemplates);
        state.businessAreaSettingsNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)}`;
      }
      renderBusinessAreaSettings();
      return;
    }
    const newCatalogItem = event.target.closest("[data-catalog-new-item]");
    if (newCatalogItem) {
      state.catalogEditingItemId = `new-${newCatalogItem.dataset.catalogNewItem}`;
      state.catalogSettingsNotice = "";
      renderCatalogSettings();
      return;
    }
    const editCatalogItem = event.target.closest("[data-catalog-edit-item]");
    if (editCatalogItem) {
      state.catalogEditingItemId = editCatalogItem.dataset.catalogEditItem;
      state.catalogSettingsNotice = "";
      renderCatalogSettings();
      return;
    }
    const editCatalogCategory = event.target.closest("[data-catalog-edit-category]");
    if (editCatalogCategory) {
      state.catalogEditingCategoryId = editCatalogCategory.dataset.catalogEditCategory;
      state.catalogSettingsNotice = "";
      renderCatalogSettings();
      return;
    }
    const toggleCatalogItem = event.target.closest("[data-catalog-toggle-item]");
    if (toggleCatalogItem) {
      const area = catalogManagerArea();
      const item = catalogEntries(area?.id).find(entry => entry.id === toggleCatalogItem.dataset.catalogToggleItem);
      if (item) {
        item.active = item.active === false;
        item.updatedAt = new Date().toISOString();
        syncTemplateImportStatus(area.id);
        await persistCatalogMutation(`${catalogItemName(item)} wurde lokal als ${item.active ? "aktiv" : "deaktiviert"} gespeichert.`);
      }
      renderCatalogSettings();
      return;
    }
    const toggleCatalogCategory = event.target.closest("[data-catalog-toggle-category]");
    if (toggleCatalogCategory) {
      const category = categoryById(toggleCatalogCategory.dataset.catalogToggleCategory);
      if (category) {
        category.active = category.active === false;
        category.updatedAt = new Date().toISOString();
        await persistCatalogMutation(`${category.name} wurde lokal als ${category.active ? "aktiv" : "deaktiviert"} gespeichert.`);
      }
      renderCatalogSettings();
      return;
    }
    const moveCatalogItemButton = event.target.closest("[data-catalog-move-item]");
    if (moveCatalogItemButton) {
      const area = catalogManagerArea();
      const current = catalogEntries(area?.id).find(item => item.id === moveCatalogItemButton.dataset.catalogMoveItem);
      moveCatalogEntry(catalogManagerItems(area?.id).filter(item => item.type === current?.type), moveCatalogItemButton.dataset.catalogMoveItem, moveCatalogItemButton.dataset.direction);
      await persistCatalogMutation("Reihenfolge der Einträge wurde lokal gespeichert.");
      renderCatalogSettings();
      return;
    }
    const moveCatalogCategoryButton = event.target.closest("[data-catalog-move-category]");
    if (moveCatalogCategoryButton) {
      const area = catalogManagerArea();
      moveCatalogEntry(catalogCategories(area?.id), moveCatalogCategoryButton.dataset.catalogMoveCategory, moveCatalogCategoryButton.dataset.direction);
      await persistCatalogMutation("Reihenfolge der Kategorien wurde lokal gespeichert.");
      renderCatalogSettings();
      return;
    }
    const paymentCaptureMethod = event.target.closest("[data-payment-capture-method]");
    if (paymentCaptureMethod) {
      const recorded = await recordOpenPayment(paymentCaptureMethod.dataset.paymentCaptureMethod);
      const receiptId = state.paymentCaptureReceiptId;
      state.paymentCaptureReceiptId = null;
      closeBottomSheet();
      if (!recorded) {
        if (state.route === "receipt-detail") renderReceiptDetail();
        else {
          state.settingsStorageNotice = state.successNotice;
          state.settingsStorageNoticeIsError = true;
          renderRoute(false);
        }
        return;
      }
      if (state.route === "receipt-detail") {
        state.receiptDetailId = receiptId;
        state.successNotice = "Zahlung wurde vollständig erfasst.";
        renderReceiptDetail();
      } else {
        renderReceipts();
      }
      return;
    }
    const contextHelp = event.target.closest("[data-help]");
    if (contextHelp) {
      openContextHelp(contextHelp.dataset.help);
      return;
    }
    const templateChoice = event.target.closest("[data-template-choice]");
    if (templateChoice) {
      const choice = templateChoice.dataset.templateChoice;
      if (choice === "custom") await addBusinessArea("Neuer Geschäftsbereich");
      else openBusinessTemplateConfirmation(choice);
      return;
    }
    const sheetAction = event.target.closest("[data-action]")?.dataset.action;
    if (sheetAction === "template-preview") {
      openBusinessTemplateConfirmation(state.pendingBusinessTemplate, true);
      return;
    }
    if (sheetAction === "template-use") {
      const template = data.businessTemplates[state.pendingBusinessTemplate];
      await addBusinessArea(template?.label || "Neuer Geschäftsbereich", state.pendingBusinessTemplate || null);
      return;
    }
    if (sheetAction === "template-empty") {
      const template = data.businessTemplates[state.pendingBusinessTemplate];
      await addBusinessArea(template?.label || "Neuer Geschäftsbereich");
      return;
    }
    if (sheetAction === "template-edit-catalog") {
      closeBottomSheet();
      state.catalogManagerView = "items";
      state.catalogManagerSearch = "";
      state.catalogManagerStatus = "all";
      state.catalogManagerCategory = "all";
      state.catalogEditingItemId = null;
      state.catalogEditingCategoryId = null;
      state.catalogSettingsNotice = "Vorlage angelegt – Preise und Steuersätze bitte prüfen.";
      navigate("settings-catalog");
      return;
    }
    if (sheetAction === "template-later") {
      closeBottomSheet();
      if (state.route === "setup-wizard") renderSetupWizard();
      else renderBusinessAreaSettings();
      return;
    }
    if (sheetAction === "company-logo-remove") {
      if (logoAssetId(data.company.logo)) await saveCompanyLogo(null);
      return;
    }
    const companyBetaTest = event.target.closest("[data-company-beta-test]");
    if (companyBetaTest) {
      await updateActiveCompanyBetaProductiveTest(companyBetaTest.dataset.companyBetaTest === "enable");
      renderCompanySettings();
      return;
    }
    const contextCompanySwitch = event.target.closest("[data-context-company-id]");
    if (contextCompanySwitch) {
      const switched = await switchActiveCompany(contextCompanySwitch.dataset.contextCompanyId);
      if (setupLeaveAction) return;
      if (switched) renderRoute(false);
      openContextSwitcher(true);
      const focusTarget = switched
        ? bottomSheetContent.querySelector('[data-context-company-id][aria-current="true"]')
        : bottomSheetContent.querySelector(".context-switcher-notice");
      focusTarget?.focus({ preventScroll: true });
      return;
    }
    const contextBusinessAreaSwitch = event.target.closest("[data-context-business-area-id]");
    if (contextBusinessAreaSwitch) {
      if (switchActiveBusinessArea(contextBusinessAreaSwitch.dataset.contextBusinessAreaId)) closeBottomSheet();
      return;
    }
    const companySwitch = event.target.closest("[data-company-switch]");
    if (companySwitch) {
      await switchActiveCompany(companySwitch.dataset.companySwitch);
      if (setupLeaveAction) return;
      renderCompanySettings();
      return;
    }
    const category = event.target.closest("[data-category]");
    if (category) { state.activeCategory = category.dataset.category; state.search = ""; renderCatalog(); return; }
    const toggle = event.target.closest("[data-toggle-item]");
    if (toggle) { toggleItem(toggle.dataset.toggleItem); return; }
    const increase = event.target.closest("[data-increase-item]");
    if (increase) { changeQuantity(increase.dataset.increaseItem, 1); return; }
    const decrease = event.target.closest("[data-decrease-item]");
    if (decrease) { changeQuantity(decrease.dataset.decreaseItem, -1); return; }
    const remove = event.target.closest("[data-remove-item]");
    if (remove) { removeItem(remove.dataset.removeItem); return; }
    const selectCheckoutPrescription = event.target.closest("[data-select-checkout-prescription]");
    if (selectCheckoutPrescription) {
      const prescription = eligibleCheckoutPrescriptions().find(entry => entry.id === selectCheckoutPrescription.dataset.selectCheckoutPrescription);
      if (!prescription) return;
      state.checkoutPrescriptionId = prescription.id;
      state.checkoutPrescriptionReview = null;
      state.checkoutPrescriptionError = "";
      state.checkoutPrescriptionOverrunConfirmed = false;
      state.checkoutPrescriptionPlausibilityConfirmed = false;
      renderCheckout();
      return;
    }
    if (event.target.closest("[data-clear-checkout-prescription]")) {
      resetCheckoutPrescription();
      renderCheckout();
      return;
    }
    const confirmPrescriptionOverrun = event.target.closest("[data-confirm-prescription-overrun]");
    if (confirmPrescriptionOverrun) {
      state.checkoutPrescriptionOverrunConfirmed = confirmPrescriptionOverrun.checked;
      state.checkoutPrescriptionError = "";
      return;
    }
    const confirmPrescriptionPlausibility = event.target.closest("[data-confirm-prescription-plausibility]");
    if (confirmPrescriptionPlausibility) {
      state.checkoutPrescriptionPlausibilityConfirmed = confirmPrescriptionPlausibility.checked;
      state.checkoutPrescriptionError = "";
      return;
    }
    const customerFilter = event.target.closest("[data-customer-filter]");
    if (customerFilter) {
      state.customerFilter = ["all", "active", "disabled"].includes(customerFilter.dataset.customerFilter)
        ? customerFilter.dataset.customerFilter
        : "active";
      renderCustomers(false);
      return;
    }
    const toggleCustomerActive = event.target.closest("[data-toggle-customer-active]");
    if (toggleCustomerActive) {
      const customer = data.customers.find(entry => entry.id === toggleCustomerActive.dataset.toggleCustomerActive);
      if (!customer) return;
      const previousActive = customer.active !== false;
      const previousUpdatedAt = customer.updatedAt;
      const previousSelectedCustomerId = state.selectedCustomerId;
      const previousCustomerChoice = state.customerChoice;
      const previousVoucherSaleCustomerId = state.voucherSaleCustomerId;
      customer.active = !previousActive;
      customer.updatedAt = new Date().toISOString();
      if (!customer.active) {
        if (state.selectedCustomerId === customer.id) {
          resetCheckoutTreatmentDocumentation();
          state.selectedCustomerId = null;
          state.customerChoice = "none";
        }
        if (state.voucherSaleCustomerId === customer.id) state.voucherSaleCustomerId = null;
      }
      const saved = await persistCustomerMutation(customer.active
        ? "Der Kunde wurde aktiviert und kann wieder ausgewählt werden."
        : "Der Kunde wurde deaktiviert. Belege, Gutscheine und Historien bleiben unverändert.");
      if (!saved) {
        customer.active = previousActive;
        customer.updatedAt = previousUpdatedAt;
        state.selectedCustomerId = previousSelectedCustomerId;
        state.customerChoice = previousCustomerChoice;
        state.voucherSaleCustomerId = previousVoucherSaleCustomerId;
      }
      renderCustomerDetail();
      return;
    }
    const editCustomer = event.target.closest("[data-edit-customer]");
    if (editCustomer) {
      state.customerNotice = "";
      state.customerNoticeIsError = false;
      state.editingCustomerId = editCustomer.dataset.editCustomer;
      state.customerDetailId = editCustomer.dataset.editCustomer;
      navigate("customer-edit");
      return;
    }
    const openCustomer = event.target.closest("[data-open-customer]");
    if (openCustomer) {
      state.prescriptionDraft = null;
      state.prescriptionDetailId = null;
      if (state.prescriptionsReady) state.prescriptionNotice = "";
      state.customerNotice = "";
      state.customerNoticeIsError = false;
      state.customerDetailId = openCustomer.dataset.openCustomer;
      state.customerHistoryExpanded = false;
      state.customerHistoryOpenNumber = null;
      navigate("customer-detail");
      return;
    }
    if (event.target.closest("[data-prescription-back]")) {
      if (state.prescriptionDraft) {
        openConfirmDialog({ title: "Rezeptentwurf verwerfen?", text: "Die ungespeicherten Eingaben werden verworfen. Gespeicherte Rezepte bleiben unverändert.", confirmLabel: "Entwurf verwerfen", action: "discard-prescription", danger: false });
      } else { state.prescriptionDetailId = null; state.prescriptionNotice = ""; renderCustomerDetail(); }
      return;
    }
    const openPrescription = event.target.closest("[data-open-prescription]");
    if (openPrescription) {
      state.prescriptionDetailId = openPrescription.dataset.openPrescription;
      state.prescriptionNotice = "";
      renderCustomerDetail(); return;
    }
    if (event.target.closest("[data-prescription-new]")) {
      const customer = data.customers.find(customer => customer.id === state.customerDetailId);
      const area = prescriptionAreas().find(area => area.id === state.activeBusinessArea) || prescriptionAreas()[0];
      if (!activeCompanyIsProductive() || !customer || customer.active === false || !area || !state.prescriptionsReady) return;
      const now = new Date().toISOString();
      state.prescriptionDetailId = null;
      state.prescriptionNotice = "";
      state.prescriptionDraft = { formatVersion: 1, id: `prescription_${crypto.randomUUID()}`, tenantId: persistence.tenantId,
        companyId: area.companyId, customerId: customer.id, businessAreaId: area.id, prescribedOn: "", treatmentText: "", prescribedUnits: 1,
        catalogItemId: null, internalNote: "", active: true, createdAt: now, updatedAt: now };
      renderCustomerDetail(); return;
    }
    if (event.target.closest("[data-prescription-edit], [data-prescription-archive]")) {
      const entry = data.prescriptions.find(entry => entry.id === state.prescriptionDetailId
        && entry.companyId === activeCompanyId() && entry.customerId === state.customerDetailId);
      const customer = data.customers.find(customer => customer.id === state.customerDetailId);
      if (!entry || !customer || !prescriptionCanEdit(entry, customer)) return;
      state.prescriptionNotice = "";
      if (event.target.closest("[data-prescription-edit]")) {
        if (prescriptionUsageFor(entry)?.historicallyUsed) return;
        state.prescriptionDraft = cloneSettingsValue(entry); renderCustomerDetail();
      }
      else await persistPrescriptionDraft({ ...entry, active: !entry.active }, entry.updatedAt);
      return;
    }
    const selectCustomer = event.target.closest("[data-select-customer]");
    if (selectCustomer) {
      const selectableCustomer = data.customers.find(entry => entry.id === selectCustomer.dataset.selectCustomer && entry.active !== false);
      if (!selectableCustomer) return;
      if (state.customerPickerContext === "voucher") {
        state.voucherSaleCustomerId = selectableCustomer.id;
        state.customerSearch = "";
        navigate("voucher-sale");
      } else {
        if (state.selectedCustomerId !== selectableCustomer.id) resetCheckoutTreatmentDocumentation();
        state.selectedCustomerId = selectableCustomer.id;
        state.customerChoice = "existing";
        navigate("checkout");
      }
      return;
    }
    if (event.target.closest("[data-select-no-customer]")) {
      if (state.customerPickerContext === "voucher") {
        state.voucherSaleCustomerId = null;
        state.customerSearch = "";
        navigate("voucher-sale");
      } else {
        resetCheckoutTreatmentDocumentation();
        state.selectedCustomerId = null;
        state.customerChoice = "none";
        if(state.cart.length) navigate("checkout"); else renderCustomers(false);
      }
      return;
    }
    const receiptFilter = event.target.closest("[data-receipt-filter]");
    if (receiptFilter) {
      state.receiptFilter = receiptFilter.dataset.receiptFilter;
      renderReceipts();
      return;
    }
    const recordPayment = event.target.closest("[data-record-payment]");
    if (recordPayment) {
      openPaymentCapture(receiptById(recordPayment.dataset.recordPayment));
      return;
    }
    const openLinkedVoucher = event.target.closest("[data-open-linked-voucher]");
    if (openLinkedVoucher) {
      const voucher = voucherByReference(openLinkedVoucher.dataset.openLinkedVoucher);
      if (!voucher) return;
      state.voucherDetailReference = voucher.reference;
      state.voucherNotice = "";
      navigate("voucher-detail");
      return;
    }
    const previewReceipt = event.target.closest("[data-preview-receipt]");
    if (previewReceipt) {
      const receipt = receiptById(previewReceipt.dataset.previewReceipt);
      if (!receipt) return;
      state.receiptDetailId = receipt.id;
      state.receiptPreviewId = receipt.id;
      state.receiptPreviewReturnRoute = "receipt-detail";
      navigate("receipt-preview");
      return;
    }
    const openReceipt = event.target.closest("[data-open-receipt]");
    if (openReceipt) {
      const receipt = receiptById(openReceipt.dataset.openReceipt) || receiptByNumber(openReceipt.dataset.openReceipt);
      if (!receipt) return;
      state.receiptDetailId = receipt.id;
      state.successNotice = "";
      navigate("receipt-detail");
      return;
    }
    const creditMode = event.target.closest("[data-credit-mode]");
    if (creditMode) {
      state.creditMode = creditMode.dataset.creditMode;
      renderReceiptCredit();
      return;
    }
    const treatmentToggle = event.target.closest("[data-toggle-treatment-history]");
    if (treatmentToggle) {
      const panel = document.getElementById(treatmentToggle.getAttribute("aria-controls"));
      if (!panel) return;
      const isOpen = treatmentToggle.getAttribute("aria-expanded") === "true";
      // Disclosure state belongs only to this rendered profile; no rerender or persistence.
      treatmentToggle.setAttribute("aria-expanded", String(!isOpen));
      panel.hidden = isOpen;
      return;
    }
    if (event.target.closest("[data-toggle-customer-history-section]")) {
      state.customerHistoryExpanded = !state.customerHistoryExpanded;
      if (!state.customerHistoryExpanded) state.customerHistoryOpenNumber = null;
      renderCustomerDetail();
      return;
    }
    const historyToggle = event.target.closest("[data-toggle-customer-history]");
    if (historyToggle) {
      const number = historyToggle.dataset.toggleCustomerHistory;
      state.customerHistoryOpenNumber = state.customerHistoryOpenNumber === number ? null : number;
      renderCustomerDetail();
      return;
    }
    const startCustomerReceipt = event.target.closest("[data-start-customer-receipt]");
    if (startCustomerReceipt) {
      const customer = data.customers.find(entry => entry.id === startCustomerReceipt.dataset.startCustomerReceipt && entry.active !== false);
      if (!customer) return;
      startNewReceipt();
      state.selectedCustomerId = customer.id;
      state.customerChoice="existing";
      return;
    }
    const customer = event.target.closest("[data-customer-choice]");
    if (customer) { state.customerChoice = customer.dataset.customerChoice; renderCheckout(); return; }
    const payment = event.target.closest("[data-payment-choice]");
    if (payment) {
      state.paymentChoice = payment.dataset.paymentChoice;
      if (state.paymentChoice !== "voucher") resetCheckoutVoucher();
      renderCheckout();
      return;
    }
    const checkoutVoucher = event.target.closest("[data-select-checkout-voucher]");
    if (checkoutVoucher) {
      chooseCheckoutVoucher(voucherByReference(checkoutVoucher.dataset.selectCheckoutVoucher));
      renderCheckout();
      return;
    }
    const remainderPayment = event.target.closest("[data-voucher-remainder-payment]");
    if (remainderPayment) {
      state.checkoutVoucherRemainderPayment = remainderPayment.dataset.voucherRemainderPayment;
      renderCheckout();
      return;
    }
    const editIncrease = event.target.closest("[data-edit-increase]");
    if (editIncrease) {
      const item = state.cart.find(entry => entry.id === editIncrease.dataset.editIncrease);
      if (item && item.quantityAdjustable) item.quantity += 1;
      renderCartEditor();
      return;
    }
    const editDecrease = event.target.closest("[data-edit-decrease]");
    if (editDecrease) {
      const item = state.cart.find(entry => entry.id === editDecrease.dataset.editDecrease);
      if (item && item.quantityAdjustable && item.quantity > 1) item.quantity -= 1;
      renderCartEditor();
      return;
    }
    const discountTypeButton = event.target.closest("[data-discount-type]");
    if (discountTypeButton) {
      const item = state.cart.find(entry => entry.id === discountTypeButton.dataset.itemId);
      if (item) {
        item.discountType = discountTypeButton.dataset.discountType;
        if (item.discountType === "percent") item.discountAmount = 0;
        else item.discountPercent = 0;
      }
      renderCartEditor();
      return;
    }

    const editPrice = event.target.closest("[data-edit-price]");
    if (editPrice) {
      state.priceEditorId = state.priceEditorId === editPrice.dataset.editPrice ? null : editPrice.dataset.editPrice;
      renderCartEditor();
      return;
    }
    const priceReset = event.target.closest("[data-price-reset]");
    if (priceReset) {
      const item = state.cart.find(entry => entry.id === priceReset.dataset.priceReset);
      if (item) {
        item.price = item.basePrice;
        item.priceOverride = null;
        item.discountPercent = 0;
      }
      state.priceEditorId = null;
      renderCartEditor();
      return;
    }
    const editRemove = event.target.closest("[data-edit-remove]");
    if (editRemove) {
      state.cart = state.cart.filter(entry => entry.id !== editRemove.dataset.editRemove);
      if (state.priceEditorId === editRemove.dataset.editRemove) state.priceEditorId = null;
      if (state.cart.length) renderCartEditor();
      else navigate("catalog");
      return;
    }
    const voucherSaleAmountButton = event.target.closest("[data-voucher-sale-amount]");
    if (voucherSaleAmountButton) {
      state.voucherSaleAmountChoice = voucherSaleAmountButton.dataset.voucherSaleAmount;
      state.voucherSaleError = "";
      if (state.voucherSaleAmountChoice !== "custom") state.voucherSaleCustomAmount = "";
      renderVoucherSale();
      if (state.voucherSaleAmountChoice === "custom") document.getElementById("voucherCustomAmount")?.focus();
      return;
    }
    const voucherSalePaymentButton = event.target.closest("[data-voucher-sale-payment]");
    if (voucherSalePaymentButton) {
      state.voucherSalePaymentChoice = voucherSalePaymentButton.dataset.voucherSalePayment;
      state.voucherSaleError = "";
      renderVoucherSale();
      return;
    }
    const voucherFilter = event.target.closest("[data-voucher-filter]");
    if (voucherFilter) {
      state.voucherFilter = voucherFilter.dataset.voucherFilter;
      renderVouchers();
      return;
    }
    const openVoucher = event.target.closest("[data-open-voucher]");
    if (openVoucher) {
      state.voucherDetailReference = openVoucher.dataset.openVoucher;
      state.voucherNotice = "";
      navigate("voucher-detail");
      return;
    }
    const editServiceLocation = event.target.closest("[data-edit-service-location]");
    if (editServiceLocation) {
      state.serviceLocationEditingId = editServiceLocation.dataset.editServiceLocation;
      state.serviceLocationNotice = "";
      renderServiceLocationSettings();
      return;
    }
    const setupBack = event.target.closest("[data-setup-back]");
    if (setupBack) {
      await saveSetupAndContinue(() => {
        state.setupStep = Math.max(1, state.setupStep - 1);
        renderSetupWizard();
      });
      return;
    }
    const setupCancel = event.target.closest("[data-setup-cancel]");
    if (setupCancel) {
      await saveSetupAndContinue(() => commitNavigation("settings"));
      return;
    }
    const setupJump = event.target.closest("[data-setup-jump]");
    if (setupJump) {
      state.setupStep = Math.min(setupSteps.length, Math.max(1, Number(setupJump.dataset.setupJump)));
      state.setupNotice = "";
      renderSetupWizard();
      return;
    }
    if (event.target.closest("[data-setup-tse]")) {
      await saveSetupAndContinue(() => {
        state.setupStep = 10;
        renderSetupWizard();
      });
      return;
    }
    if (event.target.closest("[data-setup-test]")) {
      state.setupTestPreviewVisible = true;
      renderSetupWizard();
      return;
    }
    const paymentToggle = event.target.closest("[data-payment-toggle]");
    if (paymentToggle) {
      if (state.route === "setup-wizard") {
        const label = paymentToggle.closest("label")?.querySelector("span");
        if (label) label.textContent = paymentToggle.checked ? "Aktiv" : "Deaktiviert";
        return;
      }
      const choice = data.paymentChoices.find(entry => entry.id === paymentToggle.dataset.paymentToggle);
      if (!choice) return;
      const showPaymentNotice = (message, isError = false) => {
        if (state.route === "setup-wizard") state.setupNotice = isError ? message : "";
        else state.paymentSettingsNotice = message;
        let notice = document.querySelector(".settings-save-notice");
        if (!notice) {
          notice = document.createElement("div");
          notice.className = "settings-save-notice";
          notice.setAttribute("role", "status");
          document.querySelector(".payment-settings-list")?.before(notice);
        }
        notice.classList.toggle("is-error", isError);
        notice.textContent = message;
      };
      const wantsActive = paymentToggle.checked;
      const remainingNormal = data.paymentChoices.filter(entry => entry.id !== choice.id && entry.active !== false && isNormalPaymentChoice(entry));
      if (!wantsActive && isNormalPaymentChoice(choice) && remainingNormal.length === 0) {
        paymentToggle.checked = true;
        showPaymentNotice("Mindestens eine normale Zahlungsart muss aktiv bleiben.", true);
        return;
      }
      const previousActive = choice.active !== false;
      const previousPaymentChoice = state.paymentChoice;
      const previousRemainderPayment = state.checkoutVoucherRemainderPayment;
      const previousVoucherSalePayment = state.voucherSalePaymentChoice;
      choice.active = wantsActive;
      refreshPaymentSelections();
      const label = paymentToggle.closest("label")?.querySelector("span");
      if (label) label.textContent = wantsActive ? "Aktiv" : "Deaktiviert";
      try {
        await persistCurrentSettings();
        showPaymentNotice(`${choice.title} wurde lokal als ${wantsActive ? "aktiv" : "deaktiviert"} gespeichert.`);
      } catch (error) {
        choice.active = previousActive;
        state.paymentChoice = previousPaymentChoice;
        state.checkoutVoucherRemainderPayment = previousRemainderPayment;
        state.voucherSalePaymentChoice = previousVoucherSalePayment;
        paymentToggle.checked = previousActive;
        if (label) label.textContent = previousActive ? "Aktiv" : "Deaktiviert";
        showPaymentNotice(`Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)}`, true);
      }
      return;
    }
    const paymentMove = event.target.closest("[data-payment-move]");
    if (paymentMove) {
      const index = data.paymentChoices.findIndex(choice => choice.id === paymentMove.dataset.paymentMove);
      const targetIndex = paymentMove.dataset.direction === "up" ? index - 1 : index + 1;
      if (index < 0 || targetIndex < 0 || targetIndex >= data.paymentChoices.length) return;
      const previousOrder = [...data.paymentChoices];
      const [choice] = data.paymentChoices.splice(index, 1);
      data.paymentChoices.splice(targetIndex, 0, choice);
      try {
        await persistCurrentSettings();
        state.paymentSettingsNotice = "Reihenfolge wurde lokal gespeichert.";
      } catch (error) {
        replaceSettingsArray(data.paymentChoices, previousOrder);
        state.paymentSettingsNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)}`;
      }
      renderOperatingSettings();
      return;
    }
    const route = event.target.closest("[data-route]");
    if (route) {
      if ((route.dataset.route === "checkout" || route.dataset.route === "edit-cart") && !cartCount()) return;
      if (route.dataset.route === "receipt-preview" && state.route === "receipt-success") {
        state.receiptPreviewId = null;
        state.receiptPreviewReturnRoute = "receipt-success";
      }
      if (route.dataset.route === "customer-picker") {
        state.customerPickerContext = state.route === "voucher-sale" ? "voucher" : "receipt";
        state.customerSearch = "";
      }
      if (["customers", "customer-new"].includes(route.dataset.route) && state.route !== route.dataset.route) {
        state.customerNotice = "";
        state.customerNoticeIsError = false;
      }
      if (route.dataset.route === "settings-company" && state.route !== "settings-company") {
        state.settingsNotice = "";
        state.settingsNoticeIsError = false;
      }
      if (route.dataset.route === "settings-location" && state.route !== "settings-location") {
        state.serviceLocationNotice = "";
        state.serviceLocationEditingId = null;
      }
      if (["settings-operations", "settings-taxes", "settings-payments"].includes(route.dataset.route)
        && !["settings-operations", "settings-taxes", "settings-payments"].includes(state.route)) {
        state.taxSettingsNotice = "";
        state.paymentSettingsNotice = "";
      }
      if (route.dataset.route === "settings-business-areas" && state.route !== "settings-business-areas") {
        state.businessAreaSettingsNotice = "";
        state.treatmentTemplateDraft = null;
      }
      if (route.dataset.route === "settings-catalog" && state.route !== "settings-catalog") {
        state.catalogManagerReturnRoute = "settings";
        state.catalogManagerAreaId = state.activeBusinessArea;
        state.catalogEditingItemId = null;
        state.catalogEditingCategoryId = null;
        state.catalogSettingsNotice = "";
      }
      if (route.dataset.route === "settings-export" && state.route !== "settings-export") resetExportFlow();
      if (state.route === "settings-export" && route.dataset.route !== "settings-export") resetExportFlow();
      if (["vouchers", "voucher-detail", "voucher-preview"].includes(route.dataset.route)) state.voucherNotice = "";
      navigate(route.dataset.route);
      return;
    }
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "treatment-template-cancel") {
      state.treatmentTemplateDraft = null;
      state.businessAreaSettingsNotice = "";
      renderBusinessAreaSettings();
      return;
    }
    if (action === "treatment-template-save") {
      const draft = state.treatmentTemplateDraft;
      const area = data.businessAreas.find(entry => entry.id === draft?.businessAreaId);
      if (!draft || !area || area.active === false || area.features?.prescriptionDocumentation !== true) return;
      draft.title = String(document.getElementById("treatmentTemplateTitle")?.value || "").trim();
      draft.text = String(document.getElementById("treatmentTemplateText")?.value || "").trim();
      const textLimit = draft.purpose === "customer-care" ? 300 : 4000;
      if (!draft.title || draft.title.length > 80 || !draft.text || draft.text.length > textLimit) {
        state.businessAreaSettingsNotice = `Bitte Titel und Text vollständig eingeben. Der Text darf höchstens ${textLimit} Zeichen enthalten.`;
        renderBusinessAreaSettings();
        return;
      }
      const previousTemplates = cloneSettingsValue(data.treatmentTemplates);
      const existing = data.treatmentTemplates.find(entry => entry.id === draft.id);
      const now = new Date(Math.max(Date.now(), existing ? Date.parse(existing.updatedAt) + 1 : 0)).toISOString();
      const saved = {
        formatVersion: 1,
        id: draft.id,
        businessAreaId: draft.businessAreaId,
        purpose: draft.purpose,
        title: draft.title,
        text: draft.text,
        active: existing?.active !== false,
        createdAt: existing?.createdAt || now,
        updatedAt: now
      };
      if (existing) data.treatmentTemplates.splice(data.treatmentTemplates.indexOf(existing), 1, saved);
      else data.treatmentTemplates.push(saved);
      try {
        await persistCurrentSettings();
        state.treatmentTemplateDraft = null;
        state.businessAreaSettingsNotice = "Vorlage wurde lokal gespeichert.";
      } catch (error) {
        replaceSettingsArray(data.treatmentTemplates, previousTemplates);
        state.businessAreaSettingsNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)} Deine Eingaben bleiben erhalten.`;
      }
      renderBusinessAreaSettings();
      return;
    }
    if (action === "update-check") {
      await pwaUpdateController?.check?.();
      return;
    }
    if (action === "update-install") {
      pwaUpdateController?.activate(updateActivationPermission);
      return;
    }
    if (action === "update-later") {
      pwaUpdateController?.defer();
      return;
    }
    if (action === "backup-reminder-now") {
      navigate("settings-backup");
      return;
    }
    if (action === "backup-reminder-later") {
      const previous = cloneSettingsValue(data.backupReminder);
      try {
        Object.assign(data.backupReminder, persistence.snoozeBackupReminder(data.backupReminder, Date.now()));
        await persistCurrentSettings();
        state.settingsStorageNotice = "Du wirst in 24 Stunden erneut an die Sicherung erinnert.";
        state.settingsStorageNoticeIsError = false;
      } catch (error) {
        Object.keys(data.backupReminder).forEach(key => { delete data.backupReminder[key]; });
        Object.assign(data.backupReminder, previous);
        state.settingsStorageNotice = `Die Erinnerung konnte nicht lokal gespeichert werden: ${persistenceErrorMessage(error)}`;
        state.settingsStorageNoticeIsError = true;
      }
      renderHome();
      return;
    }
    if (action === "integrity-demo-repair") {
      if (state.integrityRepairBusy || state.integrityDiagnostic?.historicalDemoRepair?.status !== "repairable") return;
      openConfirmDialog({
        title: "Historische Testdaten reparieren?",
        text: "FRECKA ergänzt ausschließlich eindeutig bekannte alte Demo-Gutscheinverkaufsbelege. Neue Belege, echte Geschäftsdaten und die nächste Belegnummer bleiben unverändert. Die Reparatur erfolgt nur lokal und ohne Serverübertragung.",
        confirmLabel: "Testdaten reparieren",
        action: "repair-historical-demo-voucher-receipts",
        danger: false
      });
      return;
    }
    if (action === "integrity-diagnostic-run") {
      if (state.integrityDiagnosticBusy) return;
      state.integrityDiagnosticBusy = true;
      state.integrityDiagnosticNotice = "";
      state.integrityDiagnosticNoticeIsError = false;
      updateIntegrityDiagnosticPanel();
      try {
        if (!persistence?.diagnoseTenantIntegrity) throw new Error("Integrity diagnosis unavailable");
        state.integrityDiagnostic = await persistence.diagnoseTenantIntegrity(integrityOperationOptions());
        state.integrityDiagnosticNotice = state.integrityDiagnostic.status === "consistent"
          ? "Die zentrale Prüfung hat keine Integritätsverletzung festgestellt."
          : "Die Ursache wurde lokal eingegrenzt. Die technischen Details können jetzt angesehen oder geteilt werden.";
      } catch (error) {
        state.integrityDiagnostic = null;
        state.integrityDiagnosticNotice = "Die lokale Diagnose konnte aufgrund eines technischen Fehlers nicht erstellt werden.";
        state.integrityDiagnosticNoticeIsError = true;
      } finally {
        state.integrityDiagnosticBusy = false;
        updateIntegrityDiagnosticPanel();
      }
      return;
    }
    if (action === "integrity-diagnostic-share") {
      const report = state.integrityDiagnostic;
      if (!report) return;
      const button = event.target.closest('[data-action="integrity-diagnostic-share"]');
      if (button) button.disabled = true;
      try {
        if (!shareService?.createFile || !shareService?.sharePreferred) throw new Error("Share service unavailable");
        const file = shareService.createFile(integrityDiagnosticText(report), {
          name: integrityDiagnosticFilename(report),
          type: "text/plain"
        });
        const result = await shareService.sharePreferred({
          files: [file],
          downloadFile: file,
          metadata: {
            title: "FRECKA Datenintegritätsdiagnose",
            text: "Lokal erzeugte technische Diagnose ohne automatische Serverübertragung."
          }
        });
        state.integrityDiagnosticNotice = result.status === "cancelled"
          ? "Das Teilen wurde abgebrochen. Die Diagnose bleibt auf dieser Seite sichtbar."
          : result.status === "shared"
          ? "Die Diagnose wurde an den Teilen-Dialog des Geräts übergeben."
          : result.status === "downloaded"
          ? "Die Diagnose wurde zum lokalen Speichern bereitgestellt."
          : "Dieses Gerät kann die Diagnose derzeit weder teilen noch speichern.";
        state.integrityDiagnosticNoticeIsError = result.status === "unsupported";
      } catch (error) {
        state.integrityDiagnosticNotice = "Die Diagnose konnte aufgrund eines technischen Fehlers nicht geteilt oder gespeichert werden.";
        state.integrityDiagnosticNoticeIsError = true;
      } finally {
        if (button?.isConnected) button.disabled = false;
        updateIntegrityDiagnosticPanel();
      }
      return;
    }
    if (action === "backup-output-ready" || action === "backup-output-save") {
      const button = event.target.closest('[data-action="backup-output-ready"], [data-action="backup-output-save"]');
      const form = button?.form;
      if (!form?.isConnected || form !== pendingBackupOutputForm || !pendingBackupOutput) return;
      const prepared = pendingBackupOutput;
      discardPendingBackupOutput();
      const outputEpoch = backupCreationEpoch;
      button.disabled = true;
      removeBackupOutputActions(form);
      try {
        if (!backup?.deliverBackup) throw new Error("Backup output unavailable");
        const result = action === "backup-output-save"
          ? backup.downloadBackup(prepared.serializedBackup, prepared.filename)
          : await backup.deliverBackup(prepared.serializedBackup, prepared.filename);
        if (!isCurrentBackupCreation(outputEpoch, form)) return;
        if (result.status === "cancelled") {
          pendingBackupOutput = prepared;
          pendingBackupOutputForm = form;
          showBackupShareAction(form);
          showBackupCreateNotice(form, "Das Teilen wurde abgebrochen. Es wurde keine Sicherungsdatei gespeichert.", false);
          return;
        }
        if (result.status === "fallback-required" || result.status === "unsupported") {
          recordBackupFailure("output", result);
          pendingBackupOutput = prepared;
          pendingBackupOutputForm = form;
          showBackupShareAction(form, { saveOnly: true });
          showBackupCreateNotice(form, "Die vorbereitete Sicherung konnte nicht direkt geteilt werden. Tippe auf „Auf Gerät speichern“, um sie stattdessen herunterzuladen.", false);
          return;
        }
        if (!["shared", "downloaded"].includes(result.status)) throw new Error("Backup output failed");
        const reminderRecorded = await recordSuccessfulBackup();
        if (!isCurrentBackupCreation(outputEpoch, form)) return;
        if (prepared.purpose === "restore-safety") {
          pendingRestoreSafetyConfirmation = persistence.confirmRestoreSafetyBackup(prepared.sourceSnapshot);
          state.backupSafetyCreated = true;
        }
        state.backupNotice = result.status === "shared"
          ? "Die verschlüsselte Gesamtsicherung wurde an den Teilen-Dialog übergeben."
          : "Die verschlüsselte Gesamtsicherung wurde zum Speichern bereitgestellt.";
        if (!reminderRecorded) state.backupNotice += " Der neue Sicherungszeitpunkt konnte lokal nicht gespeichert werden.";
        state.backupNoticeIsError = false;
        renderSettingsBackup();
      } catch (error) {
        recordBackupFailure("output", error);
        if (isCurrentBackupCreation(outputEpoch, form)) {
          pendingBackupOutput = prepared;
          pendingBackupOutputForm = form;
          showBackupShareAction(form, { saveOnly: true });
          const saving = action === "backup-output-save"
            || error?.code?.startsWith("SHARE_DOWNLOAD_")
            || error?.code === "BACKUP_DOWNLOAD_UNAVAILABLE";
          showBackupCreateNotice(form, saving
            ? backupOutputErrorMessage(error)
            : "Die vorbereitete Sicherung konnte nicht geteilt werden. Du kannst sie stattdessen über „Auf Gerät speichern“ herunterladen.", saving);
        }
      } finally {
        if (button.isConnected) button.disabled = false;
      }
      return;
    }
    if (action === "backup-restore-cancel") {
      resetRestoreFlow();
      renderSettingsBackup();
      return;
    }
    if (action === "settings-reset") {
      openConfirmDialog({
        title: "Gespeicherte Einstellungen zurücksetzen?",
        text: "Unternehmensdaten, Leistungsorte, Steuern, Zahlungsarten, Geschäftsbereiche und der Einrichtungsstatus werden auf sichere Standardwerte zurückgesetzt. Kunden, Belege, Gutscheine und Kataloge bleiben unverändert.",
        confirmLabel: "Einstellungen zurücksetzen",
        action: "reset-saved-settings"
      });
      return;
    }
    if (action === "catalog-reset") {
      openConfirmDialog({
        title: "Gespeicherten Katalog zurücksetzen?",
        text: "Kategorien, Leistungen, Produkte und Vorlagenimportstatus werden auf einen leeren Standardbestand zurückgesetzt. Einstellungen, Kunden, Belege und Gutscheine bleiben unverändert.",
        confirmLabel: "Katalog zurücksetzen",
        action: "reset-saved-catalog"
      });
      return;
    }
    if (action === "customers-reset") {
      openConfirmDialog({
        title: "Gespeicherte Kunden zurücksetzen?",
        text: "Kundenstammdaten werden auf einen leeren Standardbestand zurückgesetzt. Einstellungen, Katalog, Belege und Gutscheine bleiben unverändert.",
        confirmLabel: "Kunden zurücksetzen",
        action: "reset-saved-customers"
      });
      return;
    }
    if (action === "receipts-reset") {
      openConfirmDialog({
        title: "Gespeicherte Belege zurücksetzen?",
        text: "Nur der lokale Receipt-Store dieses Mandanten wird gelöscht. Der Nummernstand in den Einstellungen bleibt aus Sicherheitsgründen erhalten; Einstellungen, Katalog, Kunden und Gutscheine werden nicht verändert.",
        confirmLabel: "Belege zurücksetzen",
        action: "reset-saved-receipts"
      });
      return;
    }
    if (action === "vouchers-reset") {
      openConfirmDialog({
        title: "Gespeicherte Gutscheine zurücksetzen?",
        text: "Nur der lokale Voucher-Store dieses Mandanten wird gelöscht. Einstellungen, Nummernstand, Katalog, Kunden und Belege bleiben unverändert; der Gutscheinbestand ist danach leer.",
        confirmLabel: "Gutscheine zurücksetzen",
        action: "reset-saved-vouchers"
      });
      return;
    }
    if (action === "catalog-settings-back") {
      state.catalogEditingItemId = null;
      state.catalogEditingCategoryId = null;
      state.catalogSettingsNotice = "";
      navigate(state.catalogManagerReturnRoute || "settings");
      return;
    }
    if (action === "catalog-editor-cancel") {
      state.catalogEditingItemId = null;
      state.catalogEditingCategoryId = null;
      state.catalogSettingsNotice = "";
      renderCatalogSettings();
      return;
    }
    if (action === "catalog-new-category") {
      state.catalogEditingCategoryId = "new";
      state.catalogSettingsNotice = "";
      renderCatalogSettings();
      return;
    }
    if (action === "open-payment-request") {
      state.checkoutOpenPaymentConfirm = true;
      renderCheckout();
      return;
    }
    if (action === "open-payment-cancel") {
      state.checkoutOpenPaymentConfirm = false;
      renderCheckout();
      return;
    }
    if (action === "open-payment-confirm") {
      finishReceipt(true);
      return;
    }
    if (action === "service-location-add") {
      state.serviceLocationEditingId = "new";
      state.serviceLocationNotice = "";
      renderServiceLocationSettings();
      return;
    }
    if (action === "company-create-open") {
      if (hasUnsavedCompanyScopedDraft()) {
        state.companySwitchNotice = "Bitte schließe oder verwirf zuerst den offenen Entwurf, bevor du ein weiteres Unternehmen anlegst.";
        state.companySwitchNoticeIsError = true;
      } else {
        state.companyCreateOpen = true;
        state.companySwitchNotice = "";
        state.companySwitchNoticeIsError = false;
      }
      renderCompanySettings();
      return;
    }
    if (action === "company-create-cancel") {
      state.companyCreateOpen = false;
      state.companySwitchNotice = "";
      renderCompanySettings();
      return;
    }
    if (action === "service-location-editor-cancel") {
      state.serviceLocationEditingId = null;
      state.serviceLocationNotice = "";
      renderServiceLocationSettings();
      return;
    }
    if (action === "setup-start") {
      if (pendingSettingsWrites || setupSaving) return;
      const previousSettings = cloneSettingsValue(currentSettingsRecord);
      const previousSetup = {
        setupStep: state.setupStep,
        setupNotice: state.setupNotice,
        setupTestPreviewVisible: state.setupTestPreviewVisible,
        setupFirstStartVisible: state.setupFirstStartVisible
      };
      if (state.setup.status !== "started") state.setupStep = 1;
      state.setup.status = "started";
      state.setupNotice = "";
      state.setupTestPreviewVisible = false;
      state.setupFirstStartVisible = false;
      try {
        await persistCurrentSettings();
      } catch (error) {
        applySettingsRecord(previousSettings);
        Object.assign(state, previousSetup);
        state.settingsStorageNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error)}`;
        state.settingsStorageNoticeIsError = true;
        renderRoute(false);
        const notice = mainContent.querySelector(".settings-save-notice.is-error");
        notice?.setAttribute("tabindex", "-1");
        notice?.focus({ preventScroll: true });
        return;
      }
      navigate("setup-wizard");
      return;
    }
    if (action === "setup-restart") {
      if (state.setup.status !== "completed") return;
      resetSetupTransientState();
      state.setupFirstStartVisible = false;
      navigate("setup-wizard");
      return;
    }
    if (action === "setup-later") {
      state.setupFirstStartVisible = false;
      state.route === "home" ? renderHome() : renderSettings();
      return;
    }
    if (action === "business-area-add") {
      if (state.route === "setup-wizard") {
        await saveSetupAndContinue(openBusinessTemplatePicker);
        return;
      }
      openBusinessTemplatePicker();
      return;
    }
    if (action === "checkout-voucher-code") {
      chooseCheckoutVoucherByCode();
      renderCheckout();
    }
    if (action === "checkout-voucher-qr") {
      const query = normalizeVoucherCode(state.checkoutVoucherCode);
      const matches = eligibleCheckoutVouchers().filter(voucher => !query || normalizeVoucherCode(voucher.code).includes(query));
      if (matches.length) chooseCheckoutVoucher(matches[0]);
      else state.checkoutVoucherError = "Gutschein wurde nicht gefunden.";
      renderCheckout();
    }
    if (action === "checkout-voucher-picker") {
      state.checkoutVoucherPickerOpen = !state.checkoutVoucherPickerOpen;
      state.checkoutVoucherError = "";
      renderCheckout();
    }
    if (action === "checkout-voucher-change") {
      state.checkoutVoucherReference = null;
      state.checkoutVoucherPickerOpen = true;
      state.checkoutVoucherError = "";
      renderCheckout();
    }
    if (action === "voucher-sell") {
      startVoucherSale("vouchers");
    }
    if (action === "voucher-sale-cancel") {
      const returnRoute = state.voucherSaleReturnRoute;
      resetVoucherSaleDraft();
      navigate(returnRoute);
    }
    if (action === "voucher-customer-pick") {
      state.customerPickerContext = "voucher";
      state.customerSearch = "";
      navigate("customer-picker");
    }
    if (action === "voucher-customer-remove") {
      state.voucherSaleCustomerId = null;
      renderVoucherSale();
    }
    if (action === "new-receipt") startNewReceipt();
    if (action === "resume-receipt") {
      if (!state.cart.length) {
        renderHome();
        return;
      }
      state.cartExpanded = true;
      navigate("catalog");
    }
    if (action === "discard-receipt") openDiscardDialog();
    if (action === "toggle-cart-expanded") {
      if (state.cart.length) {
        state.cartExpanded = !state.cartExpanded;
        renderCatalog();
      }
    }
    if (action === "save-receipt-note") {
      const receipt = receiptById(state.receiptDetailId);
      const field = document.getElementById("receiptInternalNote");
      const button = document.querySelector('[data-action="save-receipt-note"]');
      const notice = document.getElementById("receiptNoteNotice");
      if (receipt && field && button && !button.disabled) {
        const note = field.value.trim();
        const showError = message => {
          if (notice?.isConnected) { notice.textContent = message; notice.hidden = false; }
        };
        if (!note || note.length > persistence.constants.receiptNoteMaxLength) {
          showError(`Bitte eine Notiz mit 1 bis ${persistence.constants.receiptNoteMaxLength} Zeichen eingeben.`);
          field.focus();
          return;
        }
        button.disabled = true;
        field.readOnly = true;
        let saved = false;
        pendingSettingsWrites += 1;
        setSettingsWritePending(true);
        try {
          if (!state.receiptsReadyForWrites || !persistence?.saveReceiptNote || !persistence?.snapshotReceipts) {
            throw Object.assign(new Error("Die Belegpersistenz ist nicht verfügbar."), {
              code: "PERSISTENCE_UNAVAILABLE",
              userMessage: "Die interne Notiz konnte nicht sicher lokal gespeichert werden."
            });
          }
          field.dataset.noteRequestId ||= persistence.createReceiptNoteRequestId();
          const result = await persistence.saveReceiptNote(receipt.id, note, {
            id: field.dataset.noteRequestId
          }, persistence.snapshotReceipts(data, persistence.tenantId));
          applyReceiptsRecord(result.record);
          saved = true;
          if (field.isConnected && state.receiptDetailId === receipt.id) state.successNotice = "Interne Notiz wurde ergänzt und lokal gespeichert.";
        } catch (error) {
          if (!["RECEIPT_NOTE_INVALID", "RECEIPT_NOTE_CONFLICT"].includes(error?.code)) logPersistenceError("Belegnotiz speichern fehlgeschlagen", error);
          showError(persistenceErrorMessage(error, "Die interne Notiz konnte nicht gespeichert werden. Deine Eingabe bleibt erhalten."));
        } finally {
          button.disabled = false;
          field.readOnly = false;
          pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
          if (!pendingSettingsWrites) setSettingsWritePending(false);
        }
        if (saved && field.isConnected && state.receiptDetailId === receipt.id) renderReceiptDetail();
      }
      return;
    }
    if (action === "copy-receipt") {
      const receipt = receiptById(state.receiptDetailId);
      if (receipt && receipt.companyId === activeCompanyId() && receipt.receiptKind !== "voucher-sale"
        && receipt.receiptKind !== "voucher-sale-cancellation" && !receipt.voucherSaleCancellationSnapshot) {
        resetCheckoutInvoice();
        resetCheckoutPrescription();
        resetCheckoutTreatmentDocumentation();
        state.checkoutReceiptId = null;
        state.cart = receipt.items.map((item, index) => ({
          id: `copy-${Date.now()}-${index}`,
          title: item.title,
          price: Math.abs(item.unitPrice),
          basePrice: Math.abs(item.unitPrice),
          quantity: item.quantity,
          type: "service",
          quantityAdjustable: item.quantity > 1,
          icon: "▤",
          category: "Favoriten",
          discountType: "percent",
          discountPercent: 0,
          discountAmount: 0,
          priceOverride: null
        }));
        state.selectedCustomerId = receipt.customer?.id || null;
        state.customerChoice = receipt.customer ? "existing" : "none";
        state.paymentChoice = "cash";
        navigate("edit-cart");
      }
    }
    if (action === "cancel-receipt") {
      const receipt = receiptById(state.receiptDetailId);
      if (!receipt || receipt.status === "cancelled") return;
      openConfirmDialog({
        title: "Gesamten Beleg stornieren?",
        text: `Für ${receipt.number} wird ein eigener Stornobeleg über ${formatCurrency(receipt.total)} erstellt. Der ursprüngliche Beleg bleibt unverändert nachvollziehbar.`,
        confirmLabel: "Jetzt stornieren",
        action: "cancel-current-receipt",
        danger: true
      });
    }
    if (action === "create-full-credit") {
      const receipt = receiptById(state.receiptDetailId);
      if (!receipt) return;
      const alreadyCredited = receiptCorrections(receipt)
        .filter(item => item.type === "credit")
        .reduce((sum, item) => sum + Math.abs(Number(item.total || 0)), 0);
      const maximumCredit = Math.max(0, Number(receipt.total || 0) - alreadyCredited);
      if (maximumCredit <= 0.009) return;
      openConfirmDialog({
        title: "Verbleibenden Rest korrigieren?",
        text: `Es wird eine Rechnungskorrektur über ${formatCurrency(maximumCredit)} zu ${receipt.number} erstellt. Eine Rückzahlung wird nicht erfasst.`,
        confirmLabel: "Rechnungskorrektur erstellen",
        action: "credit-current-receipt",
        danger: false
      });
    }
    if (action === "finish-demo") finishReceipt();
    if (action === "new-after-finish") {
      state.finishedReceipt = null;
      startNewReceipt();
    }
    if (action === "home-after-finish") {
      state.finishedReceipt = null;
      state.cart = [];
      state.selectedCustomerId = null;
      state.customerChoice = "none";
      navigate("home");
    }
  });

  document.addEventListener("submit", async event => {
    if (!state.settingsReady || pendingSettingsWrites) {
      event.preventDefault();
      return;
    }
    const prescriptionForm = event.target.closest("#prescriptionForm");
    if (prescriptionForm) {
      event.preventDefault();
      if (!state.prescriptionDraft || !state.prescriptionsReady) return;
      const fields = new FormData(prescriptionForm);
      const draft = { ...state.prescriptionDraft, businessAreaId: String(fields.get("businessAreaId")),
        prescribedOn: String(fields.get("prescribedOn")), prescribedUnits: Number(fields.get("prescribedUnits")),
        treatmentText: String(fields.get("treatmentText") || "").trim(), internalNote: String(fields.get("internalNote") || "").trim(),
        catalogItemId: String(fields.get("catalogItemId") || "") || null };
      const existing = data.prescriptions.find(entry => entry.id === draft.id);
      await persistPrescriptionDraft(draft, existing ? state.prescriptionDraft.updatedAt : null);
      return;
    }
    const exportForm = event.target.closest("#exportForm");
    if (exportForm) {
      event.preventDefault();
      const formData = new FormData(exportForm);
      state.exportType = String(formData.get("exportType") || "tax-advisor");
      state.exportPeriodType = String(formData.get("periodType") || "current-month");
      state.exportBusinessAreaId = String(formData.get("businessAreaId") || "all");
      state.exportIncludeCustomers = state.exportType === "own-data" && formData.has("includeCustomers");
      state.exportDateFrom = String(formData.get("dateFrom") || state.exportDateFrom || "");
      state.exportDateTo = String(formData.get("dateTo") || state.exportDateTo || "");
      state.exportBusy = true;
      state.exportNotice = "";
      state.exportNoticeIsError = false;
      state.exportResult = null;
      state.exportResultView = "";
      renderSettingsExport();
      try {
        if (!exportApi?.createExportFiles) throw new Error("Export module unavailable");
        const snapshot = await currentTenantSnapshot();
        const options = {
          exportType: state.exportType,
          periodType: state.exportPeriodType,
          dateFrom: state.exportDateFrom,
          dateTo: state.exportDateTo,
          businessAreaId: state.exportBusinessAreaId,
          includeCustomers: state.exportIncludeCustomers
        };
        if (state.exportType === "tax-advisor") {
          if (!exportPackageApi?.createTaxAdvisorPackage) throw new Error("Export package module unavailable");
          state.exportResult = await exportPackageApi.createTaxAdvisorPackage(snapshot, options);
          state.exportNotice = `Ein ZIP-Gesamtpaket mit ${state.exportResult.pdfCount} Beleg-PDF${state.exportResult.pdfCount === 1 ? "" : "s"} wurde lokal vorbereitet.`;
        } else {
          state.exportResult = exportApi.createExportFiles(snapshot, options);
          state.exportNotice = `${state.exportResult.files.length} Exportdateien wurden lokal vorbereitet.`;
        }
        state.exportNoticeIsError = false;
      } catch (error) {
        logPersistenceError("Export erstellen fehlgeschlagen", error);
        state.exportNotice = error?.userMessage || "Der Export konnte nicht erstellt werden.";
        state.exportNoticeIsError = true;
      } finally {
        state.exportBusy = false;
      }
      renderSettingsExport();
      return;
    }
    const backupCreateForm = event.target.closest("#backupCreateForm, #backupSafetyForm");
    if (backupCreateForm) {
      event.preventDefault();
      if (backupCreateForm.id === "backupSafetyForm") {
        pendingRestoreSafetyConfirmation = null;
        state.backupSafetyCreated = false;
      }
      discardPendingBackupOutput();
      const creationEpoch = backupCreationEpoch;
      const formData = new FormData(backupCreateForm);
      const passphrase = String(formData.get("passphrase") || "");
      const confirmation = String(formData.get("passphraseConfirm") || "");
      if (passphrase !== confirmation) {
        showBackupCreateNotice(backupCreateForm, "Die beiden Sicherungskennwörter stimmen nicht überein.", true);
        return;
      }
      state.backupBusy = true;
      state.backupNotice = "";
      removeBackupOutputActions(backupCreateForm);
      mainContent.querySelector(".backup-page > .settings-save-notice")?.remove();
      setBackupCreateFormBusy(backupCreateForm, true);
      try {
        if (!backup?.createBackup) throw new Error("Backup module unavailable");
        let sourceSnapshot;
        const safety = backupCreateForm.id === "backupSafetyForm";
        const prepared = await backup.createBackup({
          passphrase,
          createSnapshot: async () => { sourceSnapshot = await currentTenantSnapshot(); return sourceSnapshot; }
        });
        if (!isCurrentBackupCreation(creationEpoch, backupCreateForm)) return;
        pendingBackupOutput = safety ? { ...prepared, purpose: "restore-safety", sourceSnapshot,
          filename: backup.backupFilename(sourceSnapshot.createdAt, "vor-wiederherstellung") } : prepared;
        pendingBackupOutputForm = backupCreateForm;
        showBackupCreateNotice(backupCreateForm, "Die Sicherung ist verschlüsselt vorbereitet. Wähle „Auf Gerät speichern“ oder „Sicherung speichern oder teilen“.", false);
        showBackupShareAction(backupCreateForm);
      } catch (error) {
        if (!isCurrentBackupCreation(creationEpoch, backupCreateForm)) return;
        recordBackupFailure("preparation", error);
        state.backupBusy = false;
        setBackupCreateFormBusy(backupCreateForm, false);
        discardPendingBackupOutput();
        showBackupCreateNotice(backupCreateForm, backupPreparationErrorMessage(error), true);
      } finally {
        if (isCurrentBackupCreation(creationEpoch, backupCreateForm)) {
          state.backupBusy = false;
          setBackupCreateFormBusy(backupCreateForm, false);
        }
      }
      return;
    }

    const backupUnlockForm = event.target.closest("#backupUnlockForm");
    if (backupUnlockForm) {
      event.preventDefault();
      const passphrase = String(new FormData(backupUnlockForm).get("passphrase") || "");
      if (!pendingRestoreFile) {
        resetRestoreFlow();
        state.backupNotice = "Bitte zuerst eine Sicherungsdatei auswählen.";
        state.backupNoticeIsError = true;
        renderSettingsBackup();
        return;
      }
      state.backupBusy = true;
      state.backupNotice = "";
      const unlockEpoch = backupCreationEpoch;
      const unlockFile = pendingRestoreFile;
      renderSettingsBackup();
      try {
        if (!backup?.decryptTenantSnapshot || !persistence?.validateTenantSnapshot) throw new Error("Restore module unavailable");
        const decryptedSnapshot = await backup.decryptTenantSnapshot(unlockFile, passphrase);
        const validated = persistence.validateTenantSnapshot(decryptedSnapshot);
        const safety = await persistence.inspectRestoreSafety(validated.snapshot);
        if (unlockEpoch !== backupCreationEpoch || pendingRestoreFile !== unlockFile || state.route !== "settings-backup") return;
        pendingRestoreSnapshot = validated.snapshot;
        state.backupRestoreRequiresSafety = safety.requiresSafetyBackup;
        state.backupRestoreSummary = validated.summary;
        state.backupStage = "preview";
        state.backupNotice = "Die Datei wurde entschlüsselt und vollständig geprüft. Noch wurden keine lokalen Daten verändert.";
        state.backupNoticeIsError = false;
      } catch (error) {
        if (unlockEpoch !== backupCreationEpoch || pendingRestoreFile !== unlockFile || state.route !== "settings-backup") return;
        pendingRestoreSnapshot = null;
        state.backupRestoreSummary = null;
        state.backupStage = "unlock";
        logPersistenceError("Sicherung prüfen fehlgeschlagen", error);
        state.backupNotice = persistenceErrorMessage(error, "Die Sicherung konnte nicht geprüft werden.");
        state.backupNoticeIsError = true;
      } finally {
        if (unlockEpoch === backupCreationEpoch) state.backupBusy = false;
      }
      if (unlockEpoch === backupCreationEpoch && state.route === "settings-backup") renderSettingsBackup();
      return;
    }

    const backupRestoreConfirmForm = event.target.closest("#backupRestoreConfirmForm");
    if (backupRestoreConfirmForm) {
      event.preventDefault();
      if (!new FormData(backupRestoreConfirmForm).has("restoreConfirmed") || !pendingRestoreSnapshot) {
        state.backupNotice = "Bitte die Wiederherstellung ausdrücklich bestätigen.";
        state.backupNoticeIsError = true;
        renderSettingsBackup();
        return;
      }
      state.backupBusy = true;
      state.backupNotice = "";
      const restoreEpoch = backupCreationEpoch;
      const restoreSnapshot = pendingRestoreSnapshot;
      renderSettingsBackup();
      try {
        const restored = await persistence.restoreTenantSnapshot(restoreSnapshot, { safetyConfirmation: pendingRestoreSafetyConfirmation });
        applyRestoredTenantRecords(restored.records);
        pendingRestoreFile = null;
        pendingRestoreSnapshot = null;
        state.backupStage = "select";
        state.backupRestoreFilename = "";
        state.backupRestoreSummary = null;
        state.backupSafetyCreated = false;
        pendingRestoreSafetyConfirmation = null;
        state.backupNotice = "Die Sicherung wurde vollständig wiederhergestellt. FRECKA verwendet jetzt den wiederhergestellten Datenstand.";
        state.backupNoticeIsError = false;
      } catch (error) {
        if (restoreEpoch !== backupCreationEpoch || state.route !== "settings-backup") return;
        if (!["RESTORE_SAFETY_REQUIRED", "RESTORE_DATA_LOSS", "RESTORE_CURRENT_INVALID"].includes(error?.code)) {
          logPersistenceError("Sicherung wiederherstellen fehlgeschlagen", error);
        }
        let visibleError = error;
        if (error?.code === "RESTORE_SAFETY_REQUIRED") {
          state.backupSafetyCreated = false;
          pendingRestoreSafetyConfirmation = null;
          try {
            const safety = await persistence.inspectRestoreSafety(restoreSnapshot);
            if (restoreEpoch !== backupCreationEpoch || state.route !== "settings-backup" || pendingRestoreSnapshot !== restoreSnapshot) return;
            state.backupRestoreRequiresSafety = safety.requiresSafetyBackup;
          } catch (refreshError) {
            if (restoreEpoch !== backupCreationEpoch || state.route !== "settings-backup") return;
            visibleError = refreshError;
            pendingRestoreSnapshot = null;
            state.backupRestoreSummary = null;
            state.backupStage = "unlock";
          }
        }
        state.backupNotice = persistenceErrorMessage(visibleError, "Die Wiederherstellung ist fehlgeschlagen. Der bisherige Datenstand bleibt erhalten.");
        state.backupNoticeIsError = true;
      } finally {
        if (restoreEpoch === backupCreationEpoch) state.backupBusy = false;
      }
      if (restoreEpoch === backupCreationEpoch && state.route === "settings-backup") renderSettingsBackup();
      return;
    }

    const setupWizardForm = event.target.closest("#setupWizardForm");
    if (setupWizardForm) {
      event.preventDefault();
      if (state.setupStep >= setupSteps.length) return;
      const nextSetupStep = state.setupStep + 1;
      await saveSetupAndContinue(() => {
        state.setupStep = nextSetupStep;
        state.setupFirstStartVisible = state.setup.status !== "completed";
        renderSetupWizard();
      }, nextSetupStep === setupSteps.length);
      return;
    }

    const companyCreateForm = event.target.closest("#companyCreateForm");
    if (companyCreateForm) {
      event.preventDefault();
      const formData = new FormData(companyCreateForm);
      try {
        if (hasUnsavedCompanyScopedDraft()) {
          throw Object.assign(new Error("Open draft"), {
            userMessage: "Bitte schließe oder verwirf zuerst den offenen Entwurf."
          });
        }
        const created = persistence.createCompanyProfileSettings(currentSettingsSnapshot(), {
          profileCode: String(formData.get("profileCode") || ""),
          company: {
            name: String(formData.get("name") || "").trim(),
            owner: String(formData.get("owner") || "").trim(),
            street: String(formData.get("street") || "").trim(),
            houseNumber: String(formData.get("houseNumber") || "").trim(),
            zip: String(formData.get("zip") || "").trim(),
            city: String(formData.get("city") || "").trim(),
            country: "Deutschland",
            taxNumber: String(formData.get("taxNumber") || "").trim(),
            vatId: String(formData.get("vatId") || "").trim()
          }
        }, persistence.tenantId);
        const written = await persistence.writeSettings(created);
        applySettingsRecord(written);
        state.licenseRuntimeStatus = await persistence.inspectLocalLicenseRuntime(settingsCompanyProfile(written).license);
        state.companyCreateOpen = false;
        state.companySwitchNotice = "Unternehmen wurde lokal angelegt. Für die produktive Nutzung ist eine eigene Aktivierung erforderlich.";
        state.companySwitchNoticeIsError = false;
        refreshSettingsDerivedState();
        refreshBusinessSwitcher();
      } catch (error) {
        state.companySwitchNotice = persistenceErrorMessage(error, "Das Unternehmen konnte nicht sicher angelegt werden.");
        state.companySwitchNoticeIsError = true;
      }
      renderCompanySettings();
      return;
    }

    const companySettingsForm = event.target.closest("#companySettingsForm");
    if (companySettingsForm) {
      event.preventDefault();
      const previousCompany = cloneSettingsValue(data.company);
      const previousLocations = cloneSettingsValue(data.serviceLocations);
      const previousAreas = cloneSettingsValue(data.businessAreas);
      const formData = new FormData(companySettingsForm);
      const companyResult = applyCompanyForm(formData);
      if (companyResult.error) {
        state.settingsNotice = companyResult.error;
        state.settingsNoticeIsError = true;
        renderCompanySettings();
        return;
      }
      if (!companyResult.changed) {
        state.settingsNotice = "Unternehmensdaten sind bereits aktuell.";
        state.settingsNoticeIsError = false;
        renderCompanySettings();
        return;
      }
      try {
        await persistCurrentSettings();
        state.settingsNotice = "Änderungen wurden lokal auf diesem Gerät gespeichert.";
        state.settingsNoticeIsError = false;
      } catch (persistenceError) {
        Object.keys(data.company).forEach(key => { delete data.company[key]; });
        Object.assign(data.company, previousCompany);
        replaceSettingsArray(data.serviceLocations, previousLocations);
        replaceSettingsArray(data.businessAreas, previousAreas);
        companyName.textContent = companyDisplayName(data.company);
        state.settingsNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(persistenceError)}`;
        state.settingsNoticeIsError = true;
      }
      renderCompanySettings();
      return;
    }

    const saleCancellationForm = event.target.closest("#voucherSaleCancellationForm");
    if (saleCancellationForm) {
      event.preventDefault();
      if (pendingSettingsWrites) return;
      const voucher = voucherByReference(saleCancellationForm.dataset.reference);
      const source = voucher && linkedVoucherSaleReceipt(voucher);
      const fields = new FormData(saleCancellationForm);
      const method = source && receiptPaymentChoices(source).find(choice => choice.id === fields.get("refundMethod"));
      const errorElement = saleCancellationForm.querySelector("[data-cancellation-error]");
      if (!voucher || !source || !method || fields.get("refundConfirmed") !== "on") return;
      pendingSettingsWrites += 1; setSettingsWritePending(true);
      try {
        if (!state.receiptsReadyForWrites || !state.vouchersReadyForWrites) throw new Error("Die lokalen Daten sind noch nicht schreibbereit.");
        const result = await persistence.commitVoucherSaleCancellation({ id: saleCancellationForm.dataset.operationId,
          voucherReference: voucher.reference, companyId: voucher.companyId, reason: "confirmed-refund",
          refund: { confirmed: true, amountCents: voucher.issuedValueCents, date: String(fields.get("refundDate")), method: method.title, paymentChoiceId: method.id }
        }, currentSettingsSnapshot(), persistence.snapshotReceipts(data, persistence.tenantId), persistence.snapshotVouchers(data, persistence.tenantId));
        applySettingsRecord(result.settingsRecord); applyReceiptsRecord(result.receiptsRecord); applyVouchersRecord(result.vouchersRecord);
        state.voucherNotice = `Gutscheinverkauf storniert. Rückzahlung bestätigt. Stornobeleg ${result.receipt.number}.`;
        renderVoucherDetail();
      } catch (error) {
        errorElement.textContent = persistenceErrorMessage(error, "Das Verkaufsstorno konnte nicht gespeichert werden.");
        errorElement.hidden = false;
      } finally {
        pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
        if (!pendingSettingsWrites) setSettingsWritePending(false);
      }
      return;
    }

    const voucherSettingsForm = event.target.closest("#voucherSettingsForm");
    if (voucherSettingsForm) {
      event.preventDefault();
      await saveVoucherSettingsForm(voucherSettingsForm);
      return;
    }

    const userSettingsForm = event.target.closest("#userSettingsForm");
    if (userSettingsForm) {
      event.preventDefault();
      const user = activeUser();
      if (!user) {
        state.userSettingsNotice = "Der aktive lokale Benutzer ist nicht verfügbar. Die Einstellungen wurden nicht verändert.";
        state.userSettingsNoticeIsError = true;
        renderUserSettings();
        return;
      }
      const validated = validateUserDisplayName(new FormData(userSettingsForm).get("displayName"));
      if (validated.error) {
        state.userSettingsNotice = validated.error;
        state.userSettingsNoticeIsError = true;
        renderUserSettings();
        return;
      }
      if (validated.value === user.displayName) {
        state.userSettingsNotice = "Der Anzeigename ist bereits aktuell.";
        state.userSettingsNoticeIsError = false;
        renderUserSettings();
        return;
      }
      const previousDisplayName = user.displayName;
      const previousUpdatedAt = user.updatedAt;
      user.displayName = validated.value;
      user.updatedAt = new Date().toISOString();
      try {
        await persistCurrentSettings();
        state.userSettingsNotice = "Der Anzeigename wurde lokal gespeichert.";
        state.userSettingsNoticeIsError = false;
      } catch (persistenceError) {
        user.displayName = previousDisplayName;
        user.updatedAt = previousUpdatedAt;
        state.userSettingsNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(persistenceError)}`;
        state.userSettingsNoticeIsError = true;
      }
      renderUserSettings();
      return;
    }

    const serviceLocationForm = event.target.closest("#serviceLocationForm");
    if (serviceLocationForm) {
      event.preventDefault();
      const previous = cloneSettingsValue(currentSettingsRecord);
      const formData = new FormData(serviceLocationForm);
      const locationError = applyServiceLocationForm(formData);
      if (locationError) {
        state.serviceLocationNotice = locationError;
        let notice = mainContent.querySelector(".settings-save-notice");
        if (!notice) {
          notice = document.createElement("div");
          notice.className = "settings-save-notice is-error";
          serviceLocationForm.before(notice);
        }
        notice.setAttribute("role", "alert");
        notice.textContent = locationError;
        notice.tabIndex = -1;
        notice.focus({ preventScroll: true });
        return;
      }
      try {
        await persistCurrentSettings();
        state.serviceLocationEditingId = null;
        state.serviceLocationNotice = "Leistungsort und Geschäftsbereichszuordnung wurden lokal gespeichert.";
      } catch (persistenceError) {
        applySettingsRecord(previous);
        state.serviceLocationNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(persistenceError)}`;
        let notice = mainContent.querySelector(".settings-save-notice");
        if (!notice) {
          notice = document.createElement("div");
          notice.className = "settings-save-notice is-error";
          serviceLocationForm.before(notice);
        }
        notice.setAttribute("role", "alert");
        notice.textContent = state.serviceLocationNotice;
        notice.tabIndex = -1;
        notice.focus({ preventScroll: true });
        return;
      }
      renderServiceLocationSettings();
      return;
    }

    const operatingSettingsForm = event.target.closest("#operatingSettingsForm");
    if (operatingSettingsForm) {
      event.preventDefault();
      const formData = new FormData(operatingSettingsForm);
      const activeRates = formData.getAll("activeTaxRate").map(Number);
      const defaultRate = Number(formData.get("defaultTaxRate"));
      const defaultAreaId = String(formData.get("defaultBusinessArea") || "");
      const footerText = String(formData.get("footerText") || "").trim();
      const thankYouText = String(formData.get("thankYouText") || "").trim();
      if (!activeRates.length || !activeRates.includes(defaultRate)) {
        state.taxSettingsNotice = "Bitte mindestens einen aktiven Steuersatz wählen und diesen als Standard festlegen.";
        renderOperatingSettings();
        return;
      }
      if (!activeBusinessAreas().some(area => area.id === defaultAreaId)) {
        state.taxSettingsNotice = "Bitte einen aktiven Geschäftsbereich als Standard auswählen.";
        renderOperatingSettings();
        return;
      }
      if (footerText.length > 240 || thankYouText.length > 120) {
        state.taxSettingsNotice = "Bitte die maximale Länge der Belegtexte beachten.";
        renderOperatingSettings();
        return;
      }
      const previousTaxSettings = cloneSettingsValue(data.taxSettings);
      const previousReceiptSettings = cloneSettingsValue(data.receiptSettings);
      const previousBusinessAreas = cloneSettingsValue(data.businessAreas);
      const previousCompanyTaxRate = data.company.defaultTaxRate;
      const previousCompanyUpdatedAt = data.company.updatedAt;
      data.taxSettings.status = ["vat", "small-business", "undecided"].includes(formData.get("taxStatus")) ? formData.get("taxStatus") : "undecided";
      if (activeRates.includes(0) && !data.taxSettings.rates.some(rate => rate.rate === 0)) {
        data.taxSettings.rates.push({ id: "tax-0", rate: 0, active: true });
      }
      data.taxSettings.rates.forEach(rate => { rate.active = activeRates.includes(rate.rate); });
      data.taxSettings.defaultRate = defaultRate;
      if (data.company.defaultTaxRate !== defaultRate) {
        data.company.defaultTaxRate = defaultRate;
        data.company.updatedAt = new Date().toISOString();
      }
      data.businessAreas.forEach(area => { area.isDefault = area.id === defaultAreaId; });
      Object.assign(data.receiptSettings, {
        footerText,
        thankYouText,
        currency: "EUR",
        language: "Deutsch"
      });
      try {
        await persistCurrentSettings();
        state.taxSettingsNotice = "Betriebliche Vorgaben wurden lokal gespeichert. Bestehende Belege bleiben unverändert.";
      } catch (persistenceError) {
        Object.keys(data.taxSettings).forEach(key => { delete data.taxSettings[key]; });
        Object.assign(data.taxSettings, previousTaxSettings);
        Object.keys(data.receiptSettings).forEach(key => { delete data.receiptSettings[key]; });
        Object.assign(data.receiptSettings, previousReceiptSettings);
        replaceSettingsArray(data.businessAreas, previousBusinessAreas);
        data.company.defaultTaxRate = previousCompanyTaxRate;
        data.company.updatedAt = previousCompanyUpdatedAt;
        state.taxSettingsNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(persistenceError)}`;
      }
      renderOperatingSettings();
      return;
    }

    const businessAreaSettingsForm = event.target.closest("#businessAreaSettingsForm");
    if (businessAreaSettingsForm) {
      event.preventDefault();
      const formData = new FormData(businessAreaSettingsForm);
      const previousBusinessAreas = cloneSettingsValue(data.businessAreas);
      const businessError = applyBusinessAreaForm(formData);
      if (businessError) {
        state.businessAreaSettingsNotice = businessError;
        renderBusinessAreaSettings();
        return;
      }
      try {
        await persistCurrentSettings();
        state.businessAreaSettingsNotice = "Geschäftsbereiche wurden lokal gespeichert. Leistungen und Belege wurden nicht verschoben.";
      } catch (persistenceError) {
        replaceSettingsArray(data.businessAreas, previousBusinessAreas);
        state.businessAreaSettingsNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(persistenceError)}`;
      }
      renderBusinessAreaSettings();
      return;
    }

    const catalogItemForm = event.target.closest("#catalogItemForm");
    if (catalogItemForm) {
      event.preventDefault();
      const error = applyCatalogItemForm(new FormData(catalogItemForm), catalogItemForm.dataset.itemType);
      if (error) {
        showCatalogEditorError(catalogItemForm, error);
        return;
      }
      const saved = await persistCatalogMutation("Eintrag wurde lokal im zentralen Katalog gespeichert.");
      if (saved) state.catalogEditingItemId = null;
      renderCatalogSettings();
      return;
    }

    const catalogCategoryForm = event.target.closest("#catalogCategoryForm");
    if (catalogCategoryForm) {
      event.preventDefault();
      const error = applyCatalogCategoryForm(new FormData(catalogCategoryForm));
      if (error) {
        showCatalogEditorError(catalogCategoryForm, error);
        return;
      }
      const saved = await persistCatalogMutation("Kategorie wurde lokal im zentralen Katalog gespeichert.");
      if (saved) state.catalogEditingCategoryId = null;
      renderCatalogSettings();
      return;
    }

    const voucherSaleForm = event.target.closest("#voucherSaleForm");
    if (voucherSaleForm) {
      event.preventDefault();
      if (state.voucherSaleSubmitting || state.voucherSaleCreatedReference) return;

      state.voucherSaleError = validateVoucherSaleAmount();
      if (state.voucherSaleError) {
        renderVoucherSale();
        if (state.voucherSaleAmountChoice === "custom") document.getElementById("voucherCustomAmount")?.focus();
        return;
      }

      const amount = voucherSaleAmount();
      if (amount === null) return;
      state.voucherSaleSubmitting = true;
      const submitButton = voucherSaleForm.querySelector(".voucher-sale-submit");
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Gutschein wird erstellt …";
      }

      let sale;
      try {
        sale = await commitPrototypeVoucherSale(amount);
      } catch (error) {
        if (!["VOUCHER_SETUP_REQUIRED", "VOUCHER_TAX_STATUS_UNSUPPORTED", "VOUCHER_AREA_NOT_ALLOWED", "VOUCHER_SALE_VALUE_INVALID", "INVOICE_DETAILS_REQUIRED", "VOUCHER_SETTINGS_INVALID"].includes(error.code)) {
          logPersistenceError("Gutschein-Verkaufsbeleg speichern fehlgeschlagen", error);
        }
        state.voucherSaleSubmitting = false;
        state.voucherSaleError = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error, "Der Verkaufsbeleg konnte nicht sicher abgeschlossen werden.")} Es wurde kein Gutscheinverkauf bestätigt.`;
        renderVoucherSale();
        return;
      }
      state.voucherSaleCreatedReference = sale.voucher.reference;
      state.voucherDetailReference = sale.voucher.reference;
      state.voucherSaleSubmitting = false;
      state.voucherNotice = "";
      navigate("voucher-sale-success");
      return;
    }

    const customerForm = event.target.closest("#customerForm");
    if (customerForm) {
      event.preventDefault();
      const fd = new FormData(customerForm);
      const values = {
        firstName: String(fd.get("firstName")||"").trim(),
        lastName: String(fd.get("lastName")||"").trim(),
        companyName: String(fd.get("companyName")||"").trim(),
        phone: String(fd.get("phone")||"").trim(),
        mobile: String(fd.get("mobile")||"").trim(),
        email: String(fd.get("email")||"").trim(),
        street: String(fd.get("street")||"").trim(),
        zip: String(fd.get("zip")||"").trim(),
        postalCode: String(fd.get("zip")||"").trim(),
        city: String(fd.get("city")||"").trim(),
        note: String(fd.get("note")||"").trim(),
        notes: String(fd.get("note")||"").trim()
      };
      if (!values.firstName || !values.lastName) return;

      const isEditMode = customerForm.dataset.mode === "edit";
      const existingId = isEditMode ? state.editingCustomerId : customerForm.dataset.customerId;
      const existing = existingId ? data.customers.find(c => c.id === existingId) : null;
      const now = new Date().toISOString();
      if (isEditMode || existing) {
        if (!existing) return;
        Object.assign(existing, values, {
          active: existing.active !== false,
          createdAt: existing.createdAt || now,
          updatedAt: now
        });
        state.customerDetailId = existing.id;
      } else {
        const c = { id: createCustomerId(), ...values, active: true, createdAt: now, updatedAt: now };
        data.customers.unshift(c);
        customerForm.dataset.customerId = c.id;
        resetCheckoutTreatmentDocumentation();
        state.selectedCustomerId = c.id;
        state.customerChoice = "new";
        state.customerDetailId = c.id;
      }

      const saved = await persistCustomerMutation(isEditMode ? "Kundendaten wurden lokal gespeichert." : "Kunde wurde lokal gespeichert.");
      if (!saved) {
        showCustomerFormPersistenceNotice(customerForm);
        return;
      }
      if (isEditMode) {
        const savedId = state.editingCustomerId;
        state.editingCustomerId = null;
        navigate(state.cart.length && state.selectedCustomerId === savedId ? "checkout" : "customer-detail");
      } else {
        navigate(state.cart.length ? "checkout" : "customers");
      }
      return;
    }
    const creditForm = event.target.closest("#creditForm");
    if (creditForm) {
      event.preventDefault();
      const receipt = receiptById(state.receiptDetailId);
      if (!receipt) return;
      const fd = new FormData(creditForm);
      const amount = Number(String(fd.get("creditAmount") || "").replace(",", "."));
      const text = String(fd.get("creditText") || "").trim();
      state.creditPosition = Number(fd.get("creditPosition"));
      if (!Number.isFinite(amount) || amount <= 0 || !text) return;
      state.creditAmount = String(amount);
      state.creditText = text;
      await createCredit(receipt, amount, text, false);
      return;
    }
    const form = event.target.closest("[data-price-form]");
    if (!form) return;
    event.preventDefault();

    const item = state.cart.find(entry => entry.id === form.dataset.priceForm);
    if (!item) return;

    const formData = new FormData(form);
    const manualRaw = String(formData.get("manualPrice") ?? "").replace(",", ".").trim();
    const discountRaw = String(formData.get("discountValue") ?? "").replace(",", ".").trim();
    const manualPrice = manualRaw === "" ? null : Number(manualRaw);
    const discountValue = discountRaw === "" ? 0 : Number(discountRaw);
    const base = item.basePrice ?? item.price;

    if (manualPrice !== null && Number.isFinite(manualPrice) && manualPrice >= 0) {
      item.priceOverride = Math.round(manualPrice * 100) / 100;
      item.discountPercent = 0;
      item.discountAmount = 0;
      item.price = item.priceOverride;
    } else if (Number.isFinite(discountValue) && discountValue >= 0) {
      item.priceOverride = null;

      if ((item.discountType || "percent") === "fixed") {
        const safeAmount = Math.min(discountValue, base);
        item.discountAmount = Math.round(safeAmount * 100) / 100;
        item.discountPercent = 0;
        item.price = Math.max(0, Math.round((base - item.discountAmount) * 100) / 100);
      } else {
        const safePercent = Math.min(discountValue, 100);
        item.discountPercent = Math.round(safePercent * 100) / 100;
        item.discountAmount = 0;
        item.price = Math.max(0, Math.round(base * (1 - item.discountPercent / 100) * 100) / 100);
      }
    }

    state.priceEditorId = null;
    renderCartEditor();
  });

  cancelDiscard.addEventListener("click", closeDiscardDialog);
  confirmDiscard.addEventListener("click", async () => {
    const pendingAction = state.pendingDialogAction;

    if (pendingAction === "repair-historical-demo-voucher-receipts") {
      closeDiscardDialog();
      state.integrityRepairBusy = true;
      state.integrityDiagnosticNotice = "";
      state.integrityDiagnosticNoticeIsError = false;
      pendingSettingsWrites += 1;
      setSettingsWritePending(true);
      updateIntegrityDiagnosticPanel();
      try {
        if (!persistence?.repairHistoricalDemoVoucherReceipts || !persistence?.diagnoseTenantIntegrity) {
          throw Object.assign(new Error("Die lokale Reparaturfunktion wurde nicht geladen."), {
            code: "HISTORICAL_DEMO_REPAIR_UNAVAILABLE",
            userMessage: "Die historischen Testdaten können derzeit nicht sicher repariert werden. Es wurden keine Daten verändert."
          });
        }
        const result = await persistence.repairHistoricalDemoVoucherReceipts(integrityOperationOptions());
        if (result.records?.receipts) applyReceiptsRecord(result.records.receipts);
        const diagnostic = await persistence.diagnoseTenantIntegrity(integrityOperationOptions());
        if (diagnostic.status !== "consistent") {
          throw Object.assign(new Error("Die Integritätsprüfung nach der Reparatur ist fehlgeschlagen."), {
            code: "HISTORICAL_DEMO_REPAIR_POST_VALIDATION_FAILED",
            userMessage: "Die lokale Reparatur konnte nicht als vollständig konsistent bestätigt werden."
          });
        }
        state.integrityDiagnostic = diagnostic;
        state.integrityDiagnosticNotice = result.changed
          ? `${result.report.additions.length} historische ${result.report.additions.length === 1 ? "Demo-Gutscheinverkaufsbeleg wurde" : "Demo-Gutscheinverkaufsbelege wurden"} lokal ergänzt. Die vollständige Integritätsprüfung ist jetzt erfolgreich.`
          : "Die historischen Demo-Gutscheinverkaufsbelege waren bereits vollständig. Es wurden keine Daten verändert.";
        state.integrityDiagnosticNoticeIsError = false;
      } catch (error) {
        logPersistenceError("Historische Testdaten reparieren fehlgeschlagen", error);
        state.integrityDiagnosticNotice = persistenceErrorMessage(
          error,
          "Die historischen Testdaten konnten nicht sicher repariert werden. Es wurden keine Teiländerungen übernommen."
        );
        state.integrityDiagnosticNoticeIsError = true;
      } finally {
        state.integrityRepairBusy = false;
        pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
        if (!pendingSettingsWrites) setSettingsWritePending(false);
        updateIntegrityDiagnosticPanel();
      }
      return;
    }

    if (pendingAction === "reset-saved-vouchers") {
      pendingSettingsWrites += 1;
      setSettingsWritePending(true);
      try {
        if (!persistence?.deleteVouchers || !persistence?.normalizeVouchersRecord || !defaultVouchersRecord) {
          const unavailableError = new Error("Lokale Gutscheinpersistenz ist derzeit nicht verfügbar.");
          unavailableError.code = "PERSISTENCE_UNAVAILABLE";
          unavailableError.userMessage = "Gespeicherte Gutscheine konnten nicht zurückgesetzt werden, weil die lokale Speicherung nicht verfügbar ist.";
          throw unavailableError;
        }
        await persistence.deleteVouchers();
        const normalizedDefaults = persistence.normalizeVouchersRecord(defaultVouchersRecord, defaultVouchersRecord, persistence.tenantId);
        applyVouchersRecord(normalizedDefaults.record);
        state.checkoutVoucherReference = null;
        state.voucherDetailReference = null;
        state.voucherSaleCreatedReference = null;
        state.voucherSearch = "";
        state.vouchersReadyForWrites = true;
        closeDiscardDialog();
        state.settingsStorageNotice = "Gespeicherte Gutscheine wurden zurückgesetzt. Der Gutscheinbestand ist jetzt leer; alle anderen Stores blieben unverändert.";
        state.settingsStorageNoticeIsError = false;
        renderSettings();
      } catch (error) {
        logPersistenceError("Gutscheine zurücksetzen fehlgeschlagen", error);
        closeDiscardDialog();
        state.settingsStorageNotice = persistenceErrorMessage(error, "Die gespeicherten Gutscheine konnten nicht zurückgesetzt werden.");
        state.settingsStorageNoticeIsError = true;
        renderSettings();
      } finally {
        pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
        if (!pendingSettingsWrites) setSettingsWritePending(false);
      }
      return;
    }

    if (pendingAction === "reset-saved-receipts") {
      pendingSettingsWrites += 1;
      setSettingsWritePending(true);
      try {
        if (!persistence?.deleteReceipts || !persistence?.normalizeReceiptsRecord || !defaultReceiptsRecord) {
          const unavailableError = new Error("Lokale Belegspeicherung ist derzeit nicht verfügbar.");
          unavailableError.code = "PERSISTENCE_UNAVAILABLE";
          unavailableError.userMessage = "Gespeicherte Belege konnten nicht zurückgesetzt werden, weil die lokale Speicherung nicht verfügbar ist.";
          throw unavailableError;
        }
        await persistence.deleteReceipts();
        const normalizedDefaults = persistence.normalizeReceiptsRecord(defaultReceiptsRecord, defaultReceiptsRecord, persistence.tenantId);
        applyReceiptsRecord(normalizedDefaults.record);
        state.receiptDetailId = null;
        state.receiptPreviewId = null;
        state.finishedReceipt = null;
        state.receiptsReadyForWrites = true;
        refreshSettingsDerivedState();
        closeDiscardDialog();
        state.settingsStorageNotice = "Gespeicherte Belege wurden zurückgesetzt. Der Belegbestand ist jetzt leer; der Nummernstand blieb unverändert.";
        state.settingsStorageNoticeIsError = false;
        renderSettings();
      } catch (error) {
        logPersistenceError("Belege zurücksetzen fehlgeschlagen", error);
        closeDiscardDialog();
        state.settingsStorageNotice = persistenceErrorMessage(error, "Die gespeicherten Belege konnten nicht zurückgesetzt werden.");
        state.settingsStorageNoticeIsError = true;
        renderSettings();
      } finally {
        pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
        if (!pendingSettingsWrites) setSettingsWritePending(false);
      }
      return;
    }

    if (pendingAction === "reset-saved-customers") {
      pendingSettingsWrites += 1;
      setSettingsWritePending(true);
      try {
        if (!persistence?.deleteCustomers || !persistence?.normalizeCustomersRecord || !defaultCustomersRecord) {
          const unavailableError = new Error("Lokale Kundenspeicherung ist derzeit nicht verfügbar.");
          unavailableError.code = "PERSISTENCE_UNAVAILABLE";
          unavailableError.userMessage = "Die gespeicherten Kundendaten konnten nicht zurückgesetzt werden, weil die lokale Speicherung nicht verfügbar ist.";
          throw unavailableError;
        }
        await persistence.deleteCustomers();
        const normalizedDefaults = persistence.normalizeCustomersRecord(defaultCustomersRecord, defaultCustomersRecord, persistence.tenantId);
        applyCustomersRecord(normalizedDefaults.record);
        state.selectedCustomerId = null;
        state.voucherSaleCustomerId = null;
        state.customerDetailId = null;
        state.editingCustomerId = null;
        state.customerSearch = "";
        state.customerFilter = "active";
        state.customerNotice = "";
        state.customerNoticeIsError = false;
        closeDiscardDialog();
        state.settingsStorageNotice = "Die gespeicherten Kundendaten wurden zurückgesetzt. Der Kundenbestand ist jetzt leer.";
        state.settingsStorageNoticeIsError = false;
        renderSettings();
      } catch (error) {
        logPersistenceError("Kundendaten zurücksetzen fehlgeschlagen", error);
        closeDiscardDialog();
        state.settingsStorageNotice = persistenceErrorMessage(error, "Die gespeicherten Kundendaten konnten nicht zurückgesetzt werden.");
        state.settingsStorageNoticeIsError = true;
        renderSettings();
      } finally {
        pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
        if (!pendingSettingsWrites) setSettingsWritePending(false);
      }
      return;
    }

    if (pendingAction === "reset-saved-catalog") {
      pendingSettingsWrites += 1;
      setSettingsWritePending(true);
      try {
        if (!persistence?.deleteCatalog || !persistence?.normalizeCatalogRecord || !defaultCatalogRecord) {
          const unavailableError = new Error("Lokale Katalogspeicherung ist derzeit nicht verfügbar.");
          unavailableError.code = "PERSISTENCE_UNAVAILABLE";
          unavailableError.userMessage = "Der gespeicherte Katalog konnte nicht zurückgesetzt werden, weil die lokale Speicherung nicht verfügbar ist.";
          throw unavailableError;
        }
        await persistence.deleteCatalog();
        const normalizedDefaults = persistence.normalizeCatalogRecord(defaultCatalogRecord, defaultCatalogRecord, allCompanyBusinessAreas(), persistence.tenantId);
        applyCatalogRecord(normalizedDefaults.record);
        state.catalogEditingItemId = null;
        state.catalogEditingCategoryId = null;
        state.catalogSettingsNotice = "";
        closeDiscardDialog();
        state.settingsStorageNotice = "Der gespeicherte Katalog wurde zurückgesetzt. Der Katalogbestand ist jetzt leer.";
        state.settingsStorageNoticeIsError = false;
        renderSettings();
      } catch (error) {
        logPersistenceError("Katalog zurücksetzen fehlgeschlagen", error);
        closeDiscardDialog();
        state.settingsStorageNotice = persistenceErrorMessage(error, "Der gespeicherte Katalog konnte nicht zurückgesetzt werden.");
        state.settingsStorageNoticeIsError = true;
        renderSettings();
      } finally {
        pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
        if (!pendingSettingsWrites) setSettingsWritePending(false);
      }
      return;
    }

    if (pendingAction === "reset-saved-settings") {
      pendingSettingsWrites += 1;
      setSettingsWritePending(true);
      try {
        if (!persistence?.deleteSettings || !persistence?.normalizeSettingsRecord || !defaultSettingsRecord) {
          const unavailableError = new Error("Lokale Speicherung ist derzeit nicht verfügbar.");
          unavailableError.code = "PERSISTENCE_UNAVAILABLE";
          unavailableError.userMessage = "Gespeicherte Einstellungen konnten nicht zurückgesetzt werden, weil die lokale Speicherung nicht verfügbar ist.";
          throw unavailableError;
        }
        await persistence.deleteSettings();
        const normalizedDefaults = persistence.normalizeSettingsRecord(defaultSettingsRecord, defaultSettingsRecord, persistence.tenantId);
        applySettingsRecord(normalizedDefaults.record);
        state.setupStep = 1;
        state.setupTestPreviewVisible = false;
        state.setupNotice = "";
        state.settingsNotice = "";
        state.settingsNoticeIsError = false;
        state.serviceLocationNotice = "";
        state.taxSettingsNotice = "";
        state.paymentSettingsNotice = "";
        state.businessAreaSettingsNotice = "";
        refreshSettingsDerivedState();
        refreshBusinessSwitcher();
        closeDiscardDialog();
        state.settingsStorageNotice = "Gespeicherte Einstellungen wurden zurückgesetzt. Sichere Standardwerte sind jetzt aktiv.";
        state.settingsStorageNoticeIsError = false;
        renderSettings();
      } catch (error) {
        logPersistenceError("Einstellungen zurücksetzen fehlgeschlagen", error);
        closeDiscardDialog();
        state.settingsStorageNotice = persistenceErrorMessage(error, "Gespeicherte Einstellungen konnten nicht zurückgesetzt werden.");
        state.settingsStorageNoticeIsError = true;
        renderSettings();
      } finally {
        pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
        if (!pendingSettingsWrites) setSettingsWritePending(false);
      }
      return;
    }

    if (pendingAction === "discard-prescription") {
      state.prescriptionDraft = null;
      state.prescriptionDetailId = null;
      state.prescriptionNotice = "";
      closeDiscardDialog();
      renderCustomerDetail();
      return;
    }
    if (pendingAction === "discard-open-receipt") {
      resetCheckoutInvoice();
      state.cart = [];
      state.cartExpanded = false;
      state.selectedCustomerId = null;
      state.customerChoice = "none";
      resetCheckoutPrescription();
      resetCheckoutTreatmentDocumentation();
      state.checkoutReceiptId = null;
      closeDiscardDialog();
      renderHome();
      return;
    }

    if (pendingAction === "cancel-current-receipt") {
      const receipt = receiptById(state.receiptDetailId);
      if (!receipt || receipt.status === "cancelled") {
        closeDiscardDialog();
        return;
      }
      const now = new Date();
      const date = new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(now);
      const time = new Intl.DateTimeFormat("de-DE", { timeStyle: "short" }).format(now);
      const cancellation = {
        id: `cancellation_${crypto.randomUUID?.() || Date.now()}`,
        companyId: receipt.companyId,
        type: "cancellation",
        status: "cancelled",
        date,
        time,
        sortKey: now.toISOString(),
        completedAt: now.toISOString(),
        sourceActivityDate: `${date} • ${time}`,
        reason: "Vollstorno des Ursprungsbelegs",
        total: -Math.abs(Number(receipt.total || 0)),
        activity: [
          { label: "Stornobeleg erstellt", date: `${date} • ${time}`, occurredAt: now.toISOString() },
          { label: `Bezug auf ${receipt.number}`, date: receipt.date }
        ]
      };
      closeDiscardDialog();
      pendingSettingsWrites += 1;
      setSettingsWritePending(true);
      try {
        if (!state.receiptsReadyForWrites || !persistence?.commitReceiptCorrection || !persistence?.snapshotReceipts) {
          throw Object.assign(new Error("Die Belegpersistenz ist nicht verfügbar."), {
            code: "PERSISTENCE_UNAVAILABLE",
            userMessage: "Der Stornobeleg konnte nicht sicher lokal gespeichert werden."
          });
        }
        const result = await persistence.commitReceiptCorrection(
          receipt.id,
          cancellation,
          persistence.snapshotReceipts(data, persistence.tenantId)
        );
        applyReceiptsRecord(result.record);
        applySettingsRecord(result.settingsRecord);
        state.successNotice = result.receipt
          ? `Stornobeleg ${result.receipt.number} wurde lokal gespeichert.`
          : "Dieser Beleg war bereits storniert. Es wurde kein Duplikat erzeugt.";
      } catch (error) {
        logPersistenceError("Storno speichern fehlgeschlagen", error);
        state.successNotice = `Lokales Speichern fehlgeschlagen: ${persistenceErrorMessage(error, "Der Stornobeleg konnte nicht gespeichert werden.")}`;
      } finally {
        pendingSettingsWrites = Math.max(0, pendingSettingsWrites - 1);
        if (!pendingSettingsWrites) setSettingsWritePending(false);
      }
      renderReceiptDetail();
      return;
    }

    if (pendingAction === "credit-current-receipt") {
      const receipt = receiptById(state.receiptDetailId);
      if (!receipt) {
        closeDiscardDialog();
        return;
      }

      const alreadyCredited = receiptCorrections(receipt)
        .filter(item => item.type === "credit")
        .reduce((sum, item) => sum + Math.abs(Number(item.total || 0)), 0);
      const maximumCredit = Math.max(0, Number(receipt.total || 0) - alreadyCredited);

      closeDiscardDialog();
      if (maximumCredit > 0.009) {
        await createCredit(receipt, maximumCredit, "Vollständige Korrektur des Restbetrags", true);
      }
      return;
    }

    closeDiscardDialog();
  });

  dialogBackdrop.addEventListener("click", event => {
    if (event.target === dialogBackdrop) closeDiscardDialog();
  });
  bottomSheetClose.addEventListener("click", closeBottomSheet);
  bottomSheetBackdrop.addEventListener("click", event => {
    if (event.target === bottomSheetBackdrop) closeBottomSheet();
  });
  document.addEventListener("keydown", event => {
    if (bottomSheetBackdrop.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeBottomSheet();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...bottomSheet.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter(element => !element.hidden);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  qrFullscreenClose.addEventListener("click", closeQrFullscreen);
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && qrNativeFullscreenOwned && !qrFullscreen.hidden) {
      qrNativeFullscreenOwned = false;
      qrFullscreenClose.focus({ preventScroll: true });
    }
  });
  document.addEventListener("keydown", event => {
    if (qrFullscreen.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeQrFullscreen();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      qrFullscreenClose.focus({ preventScroll: true });
    }
  });
  window.addEventListener("popstate", event => {
    if (!state.settingsReady) return;
    const targetHistoryIndex = Number.isInteger(event.state?.freckaIndex) ? event.state.freckaIndex : null;
    if (setupHistoryRestore?.resolve) {
      setupHistoryRestore.resolve();
      setupHistoryRestore = null;
      return;
    }
    if (pendingSettingsWrites) {
      if (targetHistoryIndex === null) {
        history.pushState({ route: state.route, freckaIndex: currentHistoryIndex }, "", `#/${state.route}`);
      } else {
        const correction = currentHistoryIndex - targetHistoryIndex;
        if (correction) history.go(correction);
      }
      return;
    }
    if (setupHasUnconfirmedInputs()) {
      const targetHash = window.location.hash;
      const targetRoute = event.state?.route;
      let restored = Promise.resolve();
      const correction = targetHistoryIndex === null ? 0 : currentHistoryIndex - targetHistoryIndex;
      if (correction) {
        restored = new Promise(resolve => { setupHistoryRestore = { resolve }; });
        history.go(correction);
      } else {
        history.pushState({ route: state.route, freckaIndex: currentHistoryIndex }, "", `#/${state.route}`);
      }
      guardSetupDeparture(async () => {
        await restored;
        // Re-enter through the router; accepting the guard creates a fresh history entry.
        const deepLinkRoute = targetRoute ? null : resolveQrDeepLink(targetHash);
        commitNavigation(targetRoute ?? deepLinkRoute ?? (targetHash.replace("#/", "") || "home"));
      });
      return;
    }
    if (targetHistoryIndex !== null) currentHistoryIndex = targetHistoryIndex;
    const deepLinkRoute = event.state?.route ? null : resolveQrDeepLink(window.location.hash);
    navigate(event.state?.route ?? deepLinkRoute ?? (window.location.hash.replace("#/", "") || "home"), false);
  });

  window.addEventListener("beforeunload", event => {
    if (!setupHasUnconfirmedInputs()) return;
    event.preventDefault();
    event.returnValue = "";
  });

  function updateBrowserBottomOffset() {
    const viewport = window.visualViewport;
    if (!viewport) {
      document.documentElement.style.setProperty("--browser-bottom-offset", "0px");
      return;
    }

    const layoutHeight = document.documentElement.clientHeight;
    const visibleBottom = viewport.offsetTop + viewport.height;
    const coveredBottom = Math.max(0, Math.round(layoutHeight - visibleBottom));
    document.documentElement.style.setProperty("--browser-bottom-offset", `${coveredBottom}px`);
  }

  updateBrowserBottomOffset();
  window.addEventListener("resize", updateBrowserBottomOffset, { passive: true });
  window.addEventListener("orientationchange", updateBrowserBottomOffset, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updateBrowserBottomOffset, { passive: true });
    window.visualViewport.addEventListener("scroll", updateBrowserBottomOffset, { passive: true });
  }

  renderSettingsLoading();
  try {
    await loadSettingsForStart();
  } catch (error) {
    logPersistenceError("Einstellungen laden fehlgeschlagen", error);
    if (persistence?.normalizeSettingsRecord && defaultSettingsRecord) {
      const normalizedDefaults = persistence.normalizeSettingsRecord(defaultSettingsRecord, defaultSettingsRecord, persistence.tenantId);
      applySettingsRecord(normalizedDefaults.record);
    }
    state.settingsStorageNotice = persistenceErrorMessage(error, "Lokale Einstellungen konnten nicht geladen werden. FRECKA verwendet sichere Standardwerte.");
    state.settingsStorageNoticeIsError = true;
  }
  migratePrototypeCommerceModel();
  try {
    if (!persistence?.snapshotCatalog) throw new Error("Die Katalogpersistenz wurde nicht geladen.");
    defaultCatalogRecord = persistence.snapshotCatalog(data, persistence.tenantId);
    await loadCatalogForStart();
  } catch (error) {
    logPersistenceError("Katalog laden fehlgeschlagen", error);
    const message = persistenceErrorMessage(error, "Der lokale Katalog konnte nicht geladen werden. FRECKA verwendet sichere Standarddaten.");
    state.settingsStorageNotice = state.settingsStorageNotice ? `${state.settingsStorageNotice} ${message}` : message;
    state.settingsStorageNoticeIsError = true;
  }
  try {
    if (!persistence?.snapshotCustomers) throw new Error("Die Kundenpersistenz wurde nicht geladen.");
    defaultCustomersRecord = persistence.snapshotCustomers(data, persistence.tenantId);
    await loadCustomersForStart();
  } catch (error) {
    logPersistenceError("Kundendaten laden fehlgeschlagen", error);
    const message = persistenceErrorMessage(error, "Die lokalen Kundendaten konnten nicht geladen werden. FRECKA verwendet einen leeren Standardbestand.");
    state.settingsStorageNotice = state.settingsStorageNotice ? `${state.settingsStorageNotice} ${message}` : message;
    state.settingsStorageNoticeIsError = true;
  }
  migratePrototypeContextSnapshots();
  try {
    applyPrescriptionsRecord(await persistence.readPrescriptions());
  } catch (error) {
    logPersistenceError("Rezepte laden fehlgeschlagen", error);
    state.prescriptionsReady = false;
    state.prescriptionNotice = "Die Rezepte konnten nicht sicher geladen werden. Neue Rezepte bleiben gesperrt; vorhandene Daten wurden nicht verändert.";
    state.prescriptionNoticeIsError = true;
    state.settingsStorageNotice = [state.settingsStorageNotice, state.prescriptionNotice].filter(Boolean).join(" ");
    state.settingsStorageNoticeIsError = true;
  }
  try {
    if (!persistence?.snapshotReceipts) throw new Error("Die Belegpersistenz wurde nicht geladen.");
    defaultReceiptsRecord = persistence.snapshotReceipts(data, persistence.tenantId);
    await loadReceiptsForStart();
    state.receiptsReadyForWrites = true;
  } catch (error) {
    logPersistenceError("Belegdaten laden fehlgeschlagen", error);
    const message = persistenceErrorMessage(error, "Die lokalen Belege konnten nicht geladen werden. Neue Belegabschlüsse bleiben gesperrt, damit keine Nummernkollision entsteht.");
    state.settingsStorageNotice = state.settingsStorageNotice ? `${state.settingsStorageNotice} ${message}` : message;
    state.settingsStorageNoticeIsError = true;
    state.receiptsReadyForWrites = false;
  }
  if (state.receiptsReadyForWrites) {
    try {
      await loadTreatmentRecordsForStart();
    } catch (error) {
      logPersistenceError("Behandlungsdokumentation laden fehlgeschlagen", error);
      state.treatmentRecordsReady = false;
      state.receiptsReadyForWrites = false;
      const message = persistenceErrorMessage(error, "Die lokale Behandlungsdokumentation konnte nicht geladen werden. Neue Belegabschlüsse bleiben gesperrt; vorhandene Daten wurden nicht verändert.");
      state.settingsStorageNotice = [state.settingsStorageNotice, message].filter(Boolean).join(" ");
      state.settingsStorageNoticeIsError = true;
    }
  }
  try {
    if (!persistence?.snapshotVouchers) throw new Error("Die Gutscheinpersistenz wurde nicht geladen.");
    defaultVouchersRecord = persistence.snapshotVouchers(data, persistence.tenantId);
    await loadVouchersForStart();
    state.vouchersReadyForWrites = true;
  } catch (error) {
    logPersistenceError("Gutscheindaten laden fehlgeschlagen", error);
    const message = persistenceErrorMessage(error, "Die lokalen Gutscheine konnten nicht geladen werden. Gutscheinverkäufe und -einlösungen bleiben gesperrt, damit keine inkonsistenten Restwerte entstehen.");
    state.settingsStorageNotice = state.settingsStorageNotice ? `${state.settingsStorageNotice} ${message}` : message;
    state.settingsStorageNoticeIsError = true;
    state.vouchersReadyForWrites = false;
  }
  if (state.receiptsReadyForWrites && state.vouchersReadyForWrites) {
    try {
      if (!persistence?.validateVoucherReceiptInvariant) throw new Error("Die Prüfung der Gutschein-Verkaufsbelege wurde nicht geladen.");
      persistence.validateVoucherReceiptInvariant(
        persistence.snapshotReceipts(data, persistence.tenantId),
        persistence.snapshotVouchers(data, persistence.tenantId)
      );
    } catch (error) {
      logPersistenceError("Gutschein-Verkaufsbelege prüfen fehlgeschlagen", error);
      const message = persistenceErrorMessage(
        error,
        "Die lokalen Gutschein-Verkaufsbelege sind unvollständig oder widersprüchlich. Neue, in sich konsistente Belege und Gutscheinvorgänge bleiben möglich. Sicherungen und Exporte dieses Bestands bleiben bis zur Klärung gesperrt; inkonsistente Wiederherstellungen werden weiterhin abgelehnt."
      );
      state.settingsStorageNotice = state.settingsStorageNotice ? `${state.settingsStorageNotice} ${message}` : message;
      state.settingsStorageNoticeIsError = true;
    }
  }
  refreshSettingsDerivedState();
  state.settingsReady = true;
  mainContent.removeAttribute("aria-busy");
  bottomNav.removeAttribute("aria-busy");
  bottomNav.querySelectorAll("button").forEach(button => { button.disabled = false; });
  bottomNav.hidden = false;
  initHeader();
  const requestedRoute = window.location.hash.startsWith("#/") ? window.location.hash.slice(2) : "";
  const deepLinkRoute = resolveQrDeepLink(window.location.hash);
  const initialRoute = deepLinkRoute || (validRoutes.has(requestedRoute) ? requestedRoute : "home");
  const initialUrl = deepLinkRoute
    ? window.location.href
    : requestedRoute && validRoutes.has(requestedRoute)
    ? `#/${requestedRoute}`
    : `${window.location.origin}${window.location.pathname}${window.location.search}`;
  history.replaceState({ route: initialRoute, freckaIndex: currentHistoryIndex }, "", initialUrl);
  navigate(initialRoute, false);
})();
