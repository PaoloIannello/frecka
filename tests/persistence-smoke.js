(() => {
  "use strict";

  const resultsElement = document.getElementById("results");
  const summaryElement = document.getElementById("summary");
  const databaseNameElement = document.getElementById("databaseName");
  const cleanupNoteElement = document.getElementById("cleanupNote");
  const runButton = document.getElementById("runTests");
  const api = globalThis.FRECKA_PERSISTENCE;
  const licenseRuntimeApi = globalThis.FRECKA_LICENSE_RUNTIME;
  const backupApi = globalThis.FRECKA_BACKUP;
  const exportApi = globalThis.FRECKA_EXPORT;
  const exportPackageApi = globalThis.FRECKA_EXPORT_PACKAGE;
  const qrApi = globalThis.FRECKA_QR;
  const documentApi = globalThis.FRECKA_DOCUMENTS;
  const publicDocumentApi = globalThis.FRECKA_PUBLIC_DOCUMENTS;
  const sharingApi = globalThis.FRECKA_SHARING;
  const documentViewApi = globalThis.FRECKA_DOCUMENT_VIEW;
  const testDatabasePrefix = "frecka-persist-smoke-";
  let running = false;

  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const attachSettingsAliasesForTest = value => {
    if (!value || typeof value !== "object") return value;
    if (value.formatVersion === 2 && Array.isArray(value.companies) && value.companies.length === 1) {
      const profile = value.companies[0];
      ["company", "taxSettings", "receiptSettings", "paymentChoices", "tseSettings", "license", "setup"].forEach(key => {
        Object.defineProperty(value, key, { configurable: true, enumerable: false,
          get() { return profile[key]; }, set(next) { profile[key] = next; } });
      });
    }
    Object.values(value).forEach(attachSettingsAliasesForTest);
    return value;
  };
  const clone = value => attachSettingsAliasesForTest(JSON.parse(JSON.stringify(value)));
  const tinyPngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAA6ADAAQAAAABAAAAAgAAAABqvnfpAAAAGUlEQVQIHWOULEq2VdU8fOc6EwMQMDICCQA2ZAP112/IsQAAAABJRU5ErkJggg==";
  const alternatePngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAABKADAAQAAAABAAAAAgAAAABKLAuiAAAAHUlEQVQIHWPkz4lxUNdhYGA4cPMqC5BiYAQRQAAARMsD33P5iogAAAAASUVORK5CYII=";
  const tinyJpegBase64 = "/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAA6ADAAQAAAABAAAAAgAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAAgADAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4ODw8PDw8PDw8PD//bAEMBAgICBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAf/aAAwDAQACEQMRAD8A+bda/wCPyP8A69rX/wBER1k1r61/x+R/9e1r/wCiErIr3D+U6vxM/9k=";

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let index = 0; index < bytes.length; index += 1) {
      crc ^= bytes[index];
      for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function realisticPngBase64(targetBytes, seed = 1) {
    const original = Uint8Array.from(atob(tinyPngBase64), character => character.charCodeAt(0));
    const iendBytes = 12;
    const chunkOverhead = 12;
    const dataLength = targetBytes - original.length - chunkOverhead;
    if (dataLength < 16) throw new Error("Realistische PNG-Testgröße ist zu klein");
    const type = Uint8Array.from([0x74, 0x45, 0x58, 0x74]);
    const data = new Uint8Array(dataLength);
    Uint8Array.from([0x46, 0x52, 0x45, 0x43, 0x4b, 0x41, 0x00]).forEach((value, index) => { data[index] = value; });
    for (let index = 7; index < data.length; index += 1) data[index] = 32 + ((index + seed) % 90);
    const crcInput = new Uint8Array(type.length + data.length);
    crcInput.set(type);
    crcInput.set(data, type.length);
    const checksum = crc32(crcInput);
    const chunk = new Uint8Array(chunkOverhead + data.length);
    new DataView(chunk.buffer).setUint32(0, data.length);
    chunk.set(type, 4);
    chunk.set(data, 8);
    new DataView(chunk.buffer).setUint32(8 + data.length, checksum);
    const result = new Uint8Array(targetBytes);
    const iendOffset = original.length - iendBytes;
    result.set(original.subarray(0, iendOffset));
    result.set(chunk, iendOffset);
    result.set(original.subarray(iendOffset), iendOffset + chunk.length);
    let binary = "";
    for (let offset = 0; offset < result.length; offset += 0x4000) {
      binary += String.fromCharCode(...result.subarray(offset, Math.min(result.length, offset + 0x4000)));
    }
    return btoa(binary);
  }

  function realisticLogoAssetFixture(assetId, targetBytes, createdAt, seed = 1) {
    const base64 = realisticPngBase64(targetBytes, seed);
    return {
      formatVersion: 1,
      assetId,
      mimeType: "image/png",
      fileName: `${assetId}.png`,
      size: atob(base64).length,
      createdAt,
      dataUrl: `data:image/png;base64,${base64}`
    };
  }

  function companyLogoFixture(overrides = {}) {
    return {
      formatVersion: 1,
      id: "company-logo",
      name: "Testlogo.png",
      mimeType: "image/png",
      size: atob(tinyPngBase64).length,
      dataUrl: `data:image/png;base64,${tinyPngBase64}`,
      updatedAt: "2030-01-02T10:00:00.000Z",
      ...overrides
    };
  }

  function businessAreaLogoFixture(overrides = {}) {
    return {
      formatVersion: 1,
      id: "business-logo-hair",
      name: "Bereichslogo.jpg",
      mimeType: "image/jpeg",
      size: atob(tinyJpegBase64).length,
      dataUrl: `data:image/jpeg;base64,${tinyJpegBase64}`,
      updatedAt: "2030-01-03T10:00:00.000Z",
      ...overrides
    };
  }

  function logoAssetFixture(logo = companyLogoFixture(), overrides = {}) {
    return {
      formatVersion: 1,
      assetId: logo.id,
      mimeType: logo.mimeType,
      fileName: logo.name,
      size: logo.size,
      createdAt: logo.updatedAt,
      dataUrl: logo.dataUrl,
      ...overrides
    };
  }

  function logoReferenceFixture(logo = companyLogoFixture(), overrides = {}) {
    return {
      formatVersion: 1,
      assetId: logo.id,
      name: logo.name,
      mimeType: logo.mimeType,
      size: logo.size,
      updatedAt: logo.updatedAt,
      ...overrides
    };
  }

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(`${message} (erwartet: ${JSON.stringify(expected)}, erhalten: ${JSON.stringify(actual)})`);
    }
  }

  function assertDeepEqual(actual, expected, message) {
    const actualJson = JSON.stringify(actual);
    const expectedJson = JSON.stringify(expected);
    if (actualJson !== expectedJson) {
      throw new Error(`${message} (erwartet: ${expectedJson}, erhalten: ${actualJson})`);
    }
  }

  function sortedSerializable(value) {
    if (Array.isArray(value)) return value.map(sortedSerializable);
    if (!value || typeof value !== "object") return value;
    return Object.keys(value).sort().reduce((result, key) => {
      result[key] = sortedSerializable(value[key]);
      return result;
    }, {});
  }

  function assertEquivalent(actual, expected, message) {
    assertDeepEqual(sortedSerializable(actual), sortedSerializable(expected), message);
  }

  async function assertRejects(operation, expectedCode, message) {
    try {
      await operation();
    } catch (error) {
      assertEqual(error?.code, expectedCode, `${message}: falscher Fehlercode`);
      assert(typeof error?.userMessage === "string" && error.userMessage.length > 0, `${message}: verständliche Meldung fehlt`);
      return;
    }
    throw new Error(`${message}: Promise wurde nicht abgelehnt`);
  }

  async function assertRejectsOneOf(operation, expectedCodes, message) {
    try {
      await operation();
    } catch (error) {
      assert(expectedCodes.includes(error?.code), `${message}: falscher Fehlercode ${error?.code}`);
      assert(typeof error?.userMessage === "string" && error.userMessage.length > 0, `${message}: verständliche Meldung fehlt`);
      return;
    }
    throw new Error(`${message}: Promise wurde nicht abgelehnt`);
  }

  function assertThrows(operation, expectedCode, message) {
    try {
      operation();
    } catch (error) {
      assertEqual(error?.code, expectedCode, `${message}: falscher Fehlercode`);
      assert(typeof error?.userMessage === "string" && error.userMessage.length > 0, `${message}: verständliche Meldung fehlt`);
      return;
    }
    throw new Error(`${message}: Fehler wurde nicht ausgelöst`);
  }

  function runtimeFixture() {
    return {
      company: {
        name: "Teststudio Nord",
        owner: "Testperson",
        contactPerson: "Test Kontakt",
        street: "Testweg 10",
        houseNumber: "",
        zip: "12345",
        city: "Teststadt",
        country: "Deutschland",
        phone: "0123 456789",
        email: "test@example.invalid",
        website: "https://test.example.invalid/",
        taxNumber: "TEST-100",
        vatId: "",
        defaultTaxRate: 19,
        useAsServiceLocation: true,
        updatedAt: "2030-01-02T10:00:00.000Z",
        logo: companyLogoFixture()
      },
      serviceLocations: [
        {
          id: "location-company",
          name: "Hauptstudio",
          addressMode: "company",
          street: "",
          houseNumber: "",
          zip: "",
          city: "",
          phone: "0123 456789",
          voucherNote: "Nur nach Termin",
          taxNumber: "",
          active: true,
          businessAreaIds: ["hair", "coaching"]
        },
        {
          id: "location-mobile",
          name: "Mobiler Raum",
          addressMode: "own",
          street: "Nebenstraße",
          houseNumber: "7",
          zip: "54321",
          city: "Nebenstadt",
          phone: "",
          voucherNote: "",
          taxNumber: "LOCATION-200",
          active: true,
          businessAreaIds: ["hair", "coaching"]
        }
      ],
      taxSettings: {
        status: "vat",
        rates: [
          { id: "tax-19", rate: 19, active: true },
          { id: "tax-7", rate: 7, active: true }
        ],
        defaultRate: 19
      },
      receiptSettings: {
        yearPrefix: "2030",
        nextNumber: 77,
        footerText: "Test-Fußtext",
        thankYouText: "Danke für den Test.",
        currency: "EUR",
        language: "Deutsch"
      },
      paymentChoices: [
        { id: "cash", title: "Bar", icon: "€", active: true },
        { id: "ec", title: "EC", icon: "K", active: true },
        { id: "voucher", title: "Gutschein", icon: "G", active: true }
      ],
      businessAreas: [
        {
          id: "hair",
          label: "Friseur",
          visibleName: "Test-Haarstudio",
          logoMode: "custom",
          logo: businessAreaLogoFixture(),
          active: true,
          isDefault: true,
          defaultServiceLocationId: "location-company"
        },
        {
          id: "coaching",
          label: "Coaching",
          visibleName: "Test-Coaching",
          logoMode: "custom",
          logo: businessAreaLogoFixture({
            id: "business-logo-coaching",
            name: "Coachinglogo.png",
            mimeType: "image/png",
            size: atob(tinyPngBase64).length,
            dataUrl: `data:image/png;base64,${tinyPngBase64}`
          }),
          active: true,
          isDefault: false,
          defaultServiceLocationId: "location-mobile"
        }
      ]
    };
  }

  function recordFixture(tenantId, setupStatus = "started") {
    return api.snapshotSettings(runtimeFixture(), setupStatus, tenantId);
  }

  async function configuredVoucherSaleFixture(client, settings) {
    const next = clone(settings);
    api.activeCompanyProfile(next).taxSettings.status = "vat";
    const companyId = next.activeCompanyId;
    return client.writeSettings(api.setCompanyVoucherSettings(next, companyId, {
      formatVersion: 1, treatment: "multi-purpose", taxRate: null,
      businessAreaIds: next.businessAreas.filter(area => area.companyId === companyId).map(area => area.id),
      redemptionTerms: "Fachlich bestätigtes Testangebot mit unterschiedlichen Steuerbehandlungen.",
      confirmedAt: "2020-01-01T10:00:00.000Z"
    }));
  }

  function voucherRedemptionDraftFixture(id, grossCents, rate = 19, balanceCents = 10000) {
    const tax = api.calculateReceiptTax(grossCents, rate, "vat");
    const remainder = Math.max(0, grossCents - balanceCents);
    return receiptDraftFixture(id, {
      total: grossCents / 100, originalTotal: grossCents / 100, netTotal: tax.netCents / 100, taxTotal: tax.taxCents / 100,
      items: [{ type: "service", title: "Eingelöste Testleistung", quantity: 1, unitPrice: grossCents / 100,
        total: grossCents / 100, taxRate: rate, netTotal: tax.netCents / 100, taxAmount: tax.taxCents / 100 }],
      taxGroups: [{ rate, gross: grossCents / 100, net: tax.netCents / 100, tax: tax.taxCents / 100 }],
      paymentMethod: remainder ? "Gutschein + Bar" : "Gutschein",
      remainderPayment: remainder ? { method: "Bar", amount: remainder / 100 } : null
    });
  }

  function legacyLicenseFixture(tenantId, overrides = {}) {
    return {
      formatVersion: 1,
      licenseId: "license_legacy_001",
      tenantId,
      deviceId: "device_legacy_001",
      activatedAt: "2030-01-01T10:00:00.000Z",
      lastValidation: "2030-01-01T10:00:00.000Z",
      ...overrides
    };
  }

  function freshRuntimeFixture(tenantId = "local-default") {
    const runtime = clone(globalThis.PROTOTYPE_DATA);
    runtime.users.forEach(user => { user.tenantId = tenantId; });
    return runtime;
  }

  function catalogRuntimeFixture() {
    return {
      businessAreas: runtimeFixture().businessAreas,
      categories: [
        { id: "hair-services", businessAreaId: "hair", name: "Haarschnitt", type: "service", active: true, sortOrder: 20, source: "manual", createdAt: "2030-01-01T10:00:00.000Z", updatedAt: "2030-01-01T10:00:00.000Z" },
        { id: "hair-products", businessAreaId: "hair", name: "Produkte", type: "product", active: false, sortOrder: 10, source: "template", createdAt: "2030-01-01T10:00:00.000Z", updatedAt: "2030-01-02T10:00:00.000Z" }
      ],
      catalog: {
        hair: [
          {
            id: "service-cut", type: "service", businessAreaId: "hair", categoryId: "hair-services",
            name: "Testhaarschnitt", title: "Testhaarschnitt", priceCents: 3900, price: 39, taxRate: 19,
            active: true, favorite: true, sortOrder: 20, source: "manual", needsReview: false,
            priceConfirmed: true, taxRateConfirmed: true, description: "Testleistung", quantityAdjustable: false,
            icon: "✦", createdAt: "2030-01-01T10:00:00.000Z", updatedAt: "2030-01-01T10:00:00.000Z"
          },
          {
            id: "product-care", type: "product", businessAreaId: "hair", categoryId: "hair-products",
            name: "Testpflege", title: "Testpflege", priceCents: 1490, price: 14.9, taxRate: 7,
            active: false, favorite: false, sortOrder: 10, source: "template", needsReview: true,
            priceConfirmed: false, taxRateConfirmed: false, description: "Testprodukt", sku: "SKU-TEST",
            unit: "Stück", quantityAdjustable: true, icon: "▣", createdAt: "2030-01-01T10:00:00.000Z",
            updatedAt: "2030-01-02T10:00:00.000Z"
          },
          { id: "voucher-not-persisted", type: "voucher", title: "Gutschein", price: 25 }
        ],
        coaching: []
      },
      templateImportStatus: {
        hair: {
          templateKey: "hair",
          importedAt: "2030-01-01T10:00:00.000Z",
          lastCheckedAt: "2030-01-02T10:00:00.000Z",
          version: 1,
          status: "needs-review",
          needsReviewCount: 1
        }
      }
    };
  }

  function catalogRecordFixture(tenantId) {
    return api.snapshotCatalog(catalogRuntimeFixture(), tenantId);
  }

  function customersRuntimeFixture() {
    return {
      customers: [
        {
          id: "customer-anna", firstName: "Anna", lastName: "Muster", companyName: "Muster Studio GmbH",
          street: "Teststraße 12", zip: "93047", city: "Regensburg", phone: "+49 941 12-34",
          mobile: "0176 / 123 45 67", email: "Anna.Muster@example.invalid", note: "Nur fiktive Testdaten.",
          active: true, createdAt: "2030-01-01T10:00:00.000Z", updatedAt: "2030-01-02T10:00:00.000Z",
          receiptCount: 12, lastVisit: "01.01.2030", totalTurnover: 100,
          history: [{ number: "FORBIDDEN-HISTORY" }]
        },
        {
          id: "customer-bert", firstName: "Bert", lastName: "Beispiel", companyName: "",
          street: "", zip: "", city: "", phone: "00123", mobile: "", email: "", note: "",
          active: false, createdAt: "2030-01-03T10:00:00.000Z", updatedAt: "2030-01-03T10:00:00.000Z"
        }
      ]
    };
  }

  function customersRecordFixture(tenantId) {
    return api.snapshotCustomers(customersRuntimeFixture(), tenantId);
  }

  function receiptDraftFixture(id = "receipt-test-draft", overrides = {}) {
    const completedAt = overrides.completedAt || "2030-01-05T12:00:00.000Z";
    return {
      id,
      type: "receipt",
      status: "completed",
      date: "05.01.2030",
      time: "13:00",
      sortKey: completedAt,
      businessAreaId: "hair",
      businessAreaSnapshot: { id: "hair", label: "Friseur", visibleName: "Snapshot Studio" },
      serviceLocationId: "location-company",
      serviceLocationSnapshot: { id: "location-company", name: "Hauptstudio", addressMode: "company", street: "Testweg 10", zip: "12345", city: "Teststadt", taxNumber: "", effectiveTaxNumber: "TEST-100", taxNumberSource: "company" },
      companySnapshot: { name: "Teststudio Nord", owner: "Testperson", street: "Testweg 10", zip: "12345", city: "Teststadt", taxNumber: "TEST-100" },
      brandingSnapshot: { logoMode: "none", visibleName: "Snapshot Studio", logo: null },
      customerId: "customer-anna",
      customerSnapshot: { id: "customer-anna", name: "Anna Muster", email: "anna@example.invalid", street: "Altstraße 1", zip: "93047", city: "Regensburg" },
      items: [{ id: "service-cut", type: "service", title: "Testhaarschnitt", quantity: 1, unitPrice: 39, originalUnitPrice: 39, total: 39, originalTotal: 39, discountTotal: 0, taxRate: 19, netTotal: 32.77, taxAmount: 6.23 }],
      total: 39,
      originalTotal: 39,
      discountTotal: 0,
      netTotal: 32.77,
      taxTotal: 6.23,
      taxGroups: [{ rate: 19, net: 32.77, tax: 6.23, gross: 39 }],
      taxSnapshot: { status: "vat", notice: "" },
      invoiceSnapshot: { formatVersion: 1, audience: "consumer", kind: "small-amount", serviceFrom: "2030-01-05", serviceTo: "2030-01-05", issuedOn: "2030-01-05" },
      paymentStatus: "paid",
      paymentMethod: "Bar",
      paymentRecordedAt: completedAt,
      paymentEvents: [{ type: "payment_recorded", recordedAt: completedAt, paymentMethod: "Bar", amount: 39 }],
      activity: [{ label: "Beleg erstellt", date: "05.01.2030 · 13:00", occurredAt: completedAt }],
      receiptTextSnapshot: { footerText: "Snapshot-Fußtext", thankYouText: "Snapshot-Danke" },
      createdAt: completedAt,
      completedAt,
      updatedAt: completedAt,
      ...overrides
    };
  }

  function receiptsRuntimeFixture() {
    return { receipts: [{ ...receiptDraftFixture("receipt-existing", { invoiceSnapshot: null, taxSnapshot: null }), number: "2030-000076" }] };
  }

  function receiptsRecordFixture(tenantId) {
    const runtime = receiptsRuntimeFixture();
    runtime.receipts.forEach(receipt => { receipt.companyId = api.primaryCompanyIdForTenant(tenantId); });
    return api.snapshotReceipts(runtime, tenantId);
  }

  function voucherDraftFixture(id = "voucher-test-new", overrides = {}) {
    const createdAt = overrides.createdAt || "2030-01-05T12:00:00.000Z";
    const reference = overrides.reference || `vch_${id.replace(/[^a-z0-9]+/gi, "_")}`;
    const code = overrides.code || "FRKA-TEST-0001";
    const issuedValue = overrides.issuedValue ?? 100;
    const currentValue = overrides.currentValue ?? issuedValue;
    return {
      id,
      reference,
      code,
      status: currentValue === 0 ? "redeemed" : currentValue < issuedValue ? "partially_redeemed" : "active",
      issuedValue,
      currentValue,
      soldAt: "05.01.2030",
      soldTime: "13:00",
      createdAt,
      updatedAt: createdAt,
      payment: "Bar",
      customer: { id: "customer-anna", name: "Anna Muster" },
      customerId: "customer-anna",
      customerSnapshot: { id: "customer-anna", name: "Anna Muster", street: "Altstraße 1", postalCode: "93047", city: "Regensburg", phone: "0123", mobile: "0176", email: "anna@example.invalid" },
      saleReceipt: { id: `receipt-sale-${id}`, number: "", soldAt: createdAt, payment: "Bar", customerId: "customer-anna" },
      contextSnapshot: {
        company: { name: "Teststudio Nord", owner: "Testperson", street: "Testweg 10", zip: "12345", city: "Teststadt" },
        branding: { logoMode: "none", visibleName: "Snapshot Studio", logo: null },
        businessArea: { id: "hair", label: "Friseur", visibleName: "Snapshot Studio" },
        serviceLocation: { id: "location-company", name: "Hauptstudio", street: "Testweg 10", zip: "12345", city: "Teststadt" }
      },
      presentationSnapshot: { issuer: { name: "Teststudio Nord", owner: "Testperson" }, redemptionLocation: { id: "location-company", name: "Hauptstudio" } },
      qrReference: reference,
      qrLink: `https://example.invalid/app#/voucher/${reference}`,
      history: [{ type: "sold", occurredAt: createdAt, date: "05.01.2030", time: "13:00", amount: issuedValue, balanceAfter: issuedValue, receiptNumber: "" }],
      ...overrides
    };
  }

  function vouchersRuntimeFixture() {
    return { vouchers: [voucherDraftFixture("voucher-existing", { reference: "vch_existing", code: "FRKA-EXST-0001", saleReceipt: { id: "receipt-voucher-existing", number: "2030-000075", soldAt: "2030-01-01T09:00:00.000Z", payment: "Bar", customerId: "customer-anna" }, history: [{ type: "sold", occurredAt: "2030-01-01T09:00:00.000Z", date: "01.01.2030", time: "10:00", amount: 100, balanceAfter: 100, receiptNumber: "2030-000075" }] })] };
  }

  function vouchersRecordFixture(tenantId) {
    const runtime = vouchersRuntimeFixture();
    runtime.vouchers.forEach(voucher => { voucher.companyId = api.primaryCompanyIdForTenant(tenantId); });
    return api.snapshotVouchers(runtime, tenantId);
  }

  function completeTenantSnapshotFixture(tenantId, options = {}) {
    const settings = recordFixture(tenantId, "completed");
    settings.company.name = options.companyName || "Backup Teststudio";
    settings.receiptSettings.nextNumber = 77;
    const catalog = catalogRecordFixture(tenantId);
    const customers = customersRecordFixture(tenantId);
    const voucher = voucherDraftFixture("voucher-backup", {
      companyId: settings.activeCompanyId,
      reference: "vch_backup",
      code: "FRKA-BACK-UP01",
      saleReceipt: {
        id: "receipt-sale-voucher-backup",
        number: "2030-000075",
        soldAt: "2030-01-01T09:00:00.000Z",
        payment: "Bar",
        customerId: "customer-anna"
      },
      history: [{
        type: "sold",
        occurredAt: "2030-01-01T09:00:00.000Z",
        date: "01.01.2030",
        time: "10:00",
        amount: 100,
        balanceAfter: 100,
        receiptNumber: "2030-000075"
      }]
    });
    const saleReceipt = voucherSaleReceiptFixture(voucher, "receipt-sale-voucher-backup");
    saleReceipt.companyId = settings.activeCompanyId;
    saleReceipt.number = "2030-000075";
    saleReceipt.voucherReference = voucher.reference;
    const normalReceipt = receiptDraftFixture("receipt-existing", { number: "2030-000076" });
    normalReceipt.companyId = settings.activeCompanyId;
    const receipts = api.snapshotReceipts({ receipts: [saleReceipt, normalReceipt] }, tenantId);
    const vouchers = api.snapshotVouchers({ vouchers: [voucher] }, tenantId);
    return {
      backupFormat: api.tenantSnapshotConstants.backupFormat,
      backupFormatVersion: api.tenantSnapshotConstants.backupFormatVersion,
      appDataSchemaVersion: api.constants.databaseVersion,
      tenantId,
      createdAt: options.createdAt || "2030-02-01T12:00:00.000Z",
      app: { version: "BACKUP-001", build: "test" },
      stores: { settings, catalog, customers, receipts, vouchers, prescriptions: api.emptyPrescriptionsRecord(tenantId), treatmentRecords: api.emptyTreatmentRecordsRecord(tenantId) }
    };
  }

  function historicallyInconsistentSnapshotFixture(tenantId) {
    const snapshot = completeTenantSnapshotFixture(tenantId);
    const historicalVoucher = snapshot.stores.vouchers.vouchers[0];
    snapshot.stores.receipts.receipts = snapshot.stores.receipts.receipts.filter(receipt => (
      receipt.id !== historicalVoucher.saleReceipt.id
    ));
    return snapshot;
  }

  function schema8SnapshotFixture(snapshotInput) {
    const snapshot = clone(snapshotInput);
    snapshot.appDataSchemaVersion = 8;
    snapshot.stores.settings = api.legacySettingsView(snapshot.stores.settings);
    delete snapshot.stores.settings.receiptSettings.numbering;
    snapshot.stores.settings.businessAreas.forEach(area => { delete area.companyId; });
    snapshot.stores.settings.serviceLocations.forEach(location => { delete location.companyId; });
    ["receipts", "vouchers", "prescriptions", "treatmentRecords"].forEach(storeKey => {
      const entries = snapshot.stores[storeKey]?.[storeKey];
      if (Array.isArray(entries)) entries.forEach(entry => { delete entry.companyId; });
    });
    return snapshot;
  }

  function historicalSettingsSnapshotFixture(tenantId, variant) {
    const snapshot = schema8SnapshotFixture(completeTenantSnapshotFixture(tenantId));
    const settings = snapshot.stores.settings;
    const mutations = {
      "0.9.x": () => {
        delete settings.users;
        delete settings.activeUserId;
        delete settings.license;
        delete settings.tseSettings;
        delete settings.logoAssets;
        delete settings.backupReminder;
        delete settings.company.contactPerson;
        delete settings.company.houseNumber;
        delete settings.company.country;
        delete settings.company.website;
        delete settings.company.updatedAt;
        settings.businessAreas.forEach(area => {
          delete area.visibleName;
          delete area.logoMode;
          delete area.logo;
        });
        settings.serviceLocations.forEach(location => { delete location.houseNumber; });
      },
      "pre-USER-001": () => {
        delete settings.users;
        delete settings.activeUserId;
      },
      "pre-LICENSE-001": () => { delete settings.license; },
      "pre-SETTINGS-001-002": () => {
        settings.company.name = settings.company.owner;
        delete settings.company.owner;
        delete settings.company.contactPerson;
        delete settings.company.houseNumber;
        delete settings.company.country;
        delete settings.company.website;
        delete settings.company.updatedAt;
      },
      "pre-BRANDING-001-002": () => {
        delete settings.logoAssets;
        settings.company.logo = companyLogoFixture();
        settings.businessAreas[0].logoMode = "custom";
        settings.businessAreas[0].logo = businessAreaLogoFixture();
      },
      "pre-BACKUP-004": () => { delete settings.backupReminder.interval; },
      "pre-TSE-002": () => { delete settings.tseSettings; },
      combination: () => {
        mutations["0.9.x"]();
        settings.company.name = settings.company.owner;
        delete settings.company.owner;
        settings.company.logo = companyLogoFixture();
        settings.businessAreas[0].logoMode = "custom";
        settings.businessAreas[0].logo = businessAreaLogoFixture();
      }
    };
    const mutate = mutations[variant];
    if (!mutate) throw new Error(`Unbekannte historische Settingsfixture: ${variant}`);
    mutate();
    return snapshot;
  }

  function historicalDemoRepairSeed() {
    const seed = clone(globalThis.PROTOTYPE_DATA);
    const cases = api.historicalDemoVoucherReceiptRepairConstants?.cases || [];
    const receiptNumbers = new Set(cases.map(entry => entry.receiptNumber));
    const voucherReferences = new Set(cases.map(entry => entry.voucherReference));
    seed.receipts = (seed.historicalDemoRepairReceipts || []).filter(receipt => receiptNumbers.has(receipt.number));
    seed.vouchers = (seed.historicalDemoRepairVouchers || []).filter(voucher => voucherReferences.has(voucher.reference));
    assertEqual(cases.length, 4, "Historische Reparatur-Allowlist ist nicht exakt begrenzt");
    assertEqual(seed.receipts.length, 4, "Historische Reparaturquelle enthält nicht exakt vier Belege");
    assertEqual(seed.vouchers.length, 4, "Historische Reparaturquelle enthält nicht exakt vier Gutscheine");
    return seed;
  }

  function historicalDemoRepairCanonicalRecords(tenantId) {
    const seed = historicalDemoRepairSeed();
    const companyId = api.primaryCompanyIdForTenant(tenantId);
    seed.receipts = seed.receipts.map(receipt => ({ ...receipt, companyId }));
    seed.vouchers = seed.vouchers.map(voucher => ({ ...voucher, companyId }));
    return {
      receipts: api.snapshotReceipts(seed, tenantId),
      vouchers: api.snapshotVouchers(seed, tenantId)
    };
  }

  function historicalDemoRepairSnapshotFixture(tenantId, missingNumbers = []) {
    const seed = historicalDemoRepairSeed();
    seed.users.forEach(user => { user.tenantId = tenantId; });
    // Die Reparaturfixture bildet ausschließlich den bekannten historischen
    // Beta-Bestand ab. Der produktive Erststart bleibt bei aktuellem Jahr/1.
    seed.company.owner = "Angel Luzolo";
    seed.receiptSettings.yearPrefix = "2026";
    seed.receiptSettings.nextNumber = 132;
    delete seed.receiptSettings.numbering;
    const settings = api.snapshotSettings(seed, "completed", tenantId);
    seed.receipts = seed.receipts.map(receipt => ({ ...receipt, companyId: settings.activeCompanyId }));
    seed.vouchers = seed.vouchers.map(voucher => ({ ...voucher, companyId: settings.activeCompanyId }));
    const catalog = api.snapshotCatalog(seed, tenantId);
    const customers = api.snapshotCustomers(seed, tenantId);
    const receipts = api.snapshotReceipts(seed, tenantId);
    const vouchers = api.snapshotVouchers(seed, tenantId);
    const missing = new Set(missingNumbers);
    receipts.receipts = receipts.receipts.filter(receipt => !missing.has(receipt.number));
    return {
      backupFormat: api.tenantSnapshotConstants.backupFormat,
      backupFormatVersion: api.tenantSnapshotConstants.backupFormatVersion,
      appDataSchemaVersion: api.constants.databaseVersion,
      tenantId,
      createdAt: "2030-02-01T12:00:00.000Z",
      app: { version: "0.10.7", build: "PERSISTENCE-010-TEST" },
      stores: { settings, catalog, customers, receipts, vouchers, prescriptions: api.emptyPrescriptionsRecord(tenantId), treatmentRecords: api.emptyTreatmentRecordsRecord(tenantId) }
    };
  }

  // Fixture setup only: the production generic writers no longer insert or
  // rewrite finalized business records. Deliberately corrupt historical data
  // must be seeded here, never through an exemption in the production API.
  async function seedBusinessRecordForTest(persistence, key, record) {
    const database = await persistence.openDatabase();
    if (database.name === api.constants.databaseName || !database.name.startsWith(testDatabasePrefix)
      || !["receipts", "vouchers"].includes(key)) throw new Error("Unsichere Geschäftsdaten-Testfixture");
    const storeName = key === "receipts" ? api.constants.receiptsStoreName : api.constants.vouchersStoreName;
    const normalized = record == null ? null : (key === "receipts"
      ? api.normalizeReceiptsRecord(record, record, persistence.tenantId).record
      : api.normalizeVouchersRecord(record, record, persistence.tenantId).record);
    if (normalized && normalized.tenantId !== persistence.tenantId) throw new Error("Profilfremde Testfixture");
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      if (normalized) store.put(clone(normalized));
      else store.delete(persistence.tenantId);
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error || new Error("Geschäftsdaten-Testfixture fehlgeschlagen"));
      transaction.onerror = () => {};
    });
    return clone(normalized);
  }

  async function writeHistoricalDemoRepairSnapshot(persistence, snapshot) {
    await persistence.writeSettings(snapshot.stores.settings);
    await persistence.writeCatalog(snapshot.stores.catalog);
    await persistence.writeCustomers(snapshot.stores.customers);
    await seedBusinessRecordForTest(persistence, "receipts", snapshot.stores.receipts);
    await seedBusinessRecordForTest(persistence, "vouchers", snapshot.stores.vouchers);
  }

  async function writeRawSettingsRecord(persistence, settings) {
    const database = await persistence.openDatabase();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction([api.constants.storeName, api.constants.prescriptionsStoreName, api.constants.treatmentRecordsStoreName], "readwrite");
      transaction.objectStore(api.constants.storeName).put(clone(settings));
      // This helper seeds a historical tenant in an already upgraded test DB.
      const store = transaction.objectStore(api.constants.prescriptionsStoreName);
      const request = store.get(persistence.tenantId);
      request.onsuccess = () => { if (!request.result) store.put(api.emptyPrescriptionsRecord(persistence.tenantId)); };
      const treatmentStore = transaction.objectStore(api.constants.treatmentRecordsStoreName);
      const treatmentRequest = treatmentStore.get(persistence.tenantId);
      treatmentRequest.onsuccess = () => { if (!treatmentRequest.result) treatmentStore.put(api.emptyTreatmentRecordsRecord(persistence.tenantId)); };
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error || new Error("Historische Settingsfixture konnte nicht geschrieben werden"));
      transaction.onerror = () => reject(transaction.error || new Error("Historische Settingsfixture konnte nicht geschrieben werden"));
    });
  }

  function historicalDemoRepairOptions(snapshot) {
    return {
      fallbackRecords: snapshot.stores,
      canonicalRecords: historicalDemoRepairCanonicalRecords(snapshot.tenantId),
      appVersion: "0.10.7",
      appBuild: "PERSISTENCE-010-TEST"
    };
  }

  function completeExportSnapshotFixture(tenantId) {
    const snapshot = completeTenantSnapshotFixture(tenantId, {
      companyName: "Frisör Änne & Söhne",
      createdAt: "2030-02-01T12:00:00.000Z"
    });
    snapshot.app = { version: "EXPORT-001", build: "test" };
    const paid = receiptDraftFixture("receipt-export-paid", {
      number: "2030-000101",
      completedAt: "2030-01-05T09:15:00.000Z",
      createdAt: "2030-01-05T09:15:00.000Z",
      updatedAt: "2030-01-05T09:15:00.000Z",
      date: "05.01.2030",
      time: "09:15",
      items: [{
        id: "service-injection", type: "service", title: "=SUM(1+1); \"Ölpflege\"", quantity: 1,
        unitPrice: 65.43, originalUnitPrice: 70, total: 65.43, originalTotal: 70,
        discountTotal: 4.57, taxRate: 19, netTotal: 54.98, taxAmount: 10.45
      }],
      total: 65.43,
      originalTotal: 70,
      discountTotal: 4.57,
      netTotal: 54.98,
      taxTotal: 10.45,
      taxGroups: [{ rate: 19, net: 54.98, tax: 10.45, gross: 65.43 }],
      paymentMethod: "Bar"
    });
    const open = receiptDraftFixture("receipt-export-open", {
      number: "2030-000102",
      completedAt: "2030-01-10T10:30:00.000Z",
      createdAt: "2030-01-10T10:30:00.000Z",
      updatedAt: "2030-01-10T10:30:00.000Z",
      date: "10.01.2030",
      time: "10:30",
      paymentStatus: "open",
      paymentMethod: "later",
      paymentRecordedAt: null
    });
    const cancellation = receiptDraftFixture("receipt-export-cancellation", {
      number: "2030-000103",
      type: "cancellation",
      receiptType: "cancellation",
      status: "cancelled",
      reference: "2030-000101",
      completedAt: "2030-01-12T11:00:00.000Z",
      createdAt: "2030-01-12T11:00:00.000Z",
      updatedAt: "2030-01-12T11:00:00.000Z",
      date: "12.01.2030",
      time: "11:00",
      items: [{ title: "Storno Testhaarschnitt", type: "service", quantity: 1, unitPrice: -39, total: -39, taxRate: 19, netTotal: -32.77, taxAmount: -6.23 }],
      total: -39,
      originalTotal: -39,
      netTotal: -32.77,
      taxTotal: -6.23,
      taxGroups: [{ rate: 19, net: -32.77, tax: -6.23, gross: -39 }]
    });
    const coachingCredit = receiptDraftFixture("receipt-export-credit", {
      number: "2030-000104",
      type: "credit",
      receiptType: "credit",
      status: "credited",
      reference: "2030-000099",
      businessAreaId: "coaching",
      businessAreaSnapshot: { id: "coaching", label: "Coaching", visibleName: "Test-Coaching" },
      completedAt: "2030-01-15T12:00:00.000Z",
      createdAt: "2030-01-15T12:00:00.000Z",
      updatedAt: "2030-01-15T12:00:00.000Z",
      date: "15.01.2030",
      time: "12:00",
      items: [{ title: "Kulanz", type: "service", quantity: 1, unitPrice: -10, total: -10, taxRate: 19, netTotal: -8.4, taxAmount: -1.6 }],
      total: -10,
      originalTotal: -10,
      netTotal: -8.4,
      taxTotal: -1.6,
      taxGroups: [{ rate: 19, net: -8.4, tax: -1.6, gross: -10 }]
    });
    const february = receiptDraftFixture("receipt-export-february", {
      number: "2030-000105",
      completedAt: "2030-02-02T08:00:00.000Z",
      createdAt: "2030-02-02T08:00:00.000Z",
      updatedAt: "2030-02-02T08:00:00.000Z",
      date: "02.02.2030",
      time: "08:00"
    });
    const decemberVoucher = voucherDraftFixture("voucher-export-december", {
      reference: "vch_export_december",
      code: "FRKA-DEC0-0001",
      soldAt: "20.12.2029",
      soldTime: "09:00",
      createdAt: "2029-12-20T09:00:00.000Z",
      updatedAt: "2030-01-08T10:00:00.000Z",
      currentValue: 80,
      saleReceipt: { id: "receipt-voucher-december", number: "2029-000099", soldAt: "2029-12-20T09:00:00.000Z", payment: "Bar", customerId: "customer-anna" },
      history: [
        { type: "sold", occurredAt: "2029-12-20T09:00:00.000Z", amount: 100, balanceAfter: 100, receiptNumber: "2029-000099" },
        { type: "partial_redemption", occurredAt: "2030-01-08T10:00:00.000Z", amount: 20, balanceAfter: 80, receiptNumber: "2030-000100" }
      ]
    });
    const januaryVoucher = voucherDraftFixture("voucher-export-january", {
      reference: "vch_export_january",
      code: "FRKA-JAN0-0001",
      soldAt: "10.01.2030",
      soldTime: "09:00",
      createdAt: "2030-01-10T09:00:00.000Z",
      updatedAt: "2030-01-25T15:00:00.000Z",
      currentValue: 0,
      saleReceipt: { id: "receipt-voucher-january", number: "2030-000106", soldAt: "2030-01-10T09:00:00.000Z", payment: "Karte", customerId: "customer-anna" },
      history: [
        { type: "sold", occurredAt: "2030-01-10T09:00:00.000Z", amount: 100, balanceAfter: 100, receiptNumber: "2030-000106" },
        { type: "partial_redemption", occurredAt: "2030-01-20T14:00:00.000Z", amount: 40, balanceAfter: 60, receiptNumber: "2030-000107" },
        { type: "full_redemption", occurredAt: "2030-01-25T15:00:00.000Z", amount: 60, balanceAfter: 0, receiptNumber: "2030-000108" }
      ]
    });
    const coachingVoucher = voucherDraftFixture("voucher-export-coaching", {
      reference: "vch_export_coaching",
      code: "FRKA-COAC-0001",
      businessAreaId: "coaching",
      soldAt: "18.01.2030",
      soldTime: "09:00",
      createdAt: "2030-01-18T09:00:00.000Z",
      saleReceipt: { id: "receipt-voucher-coaching", number: "2030-000109", soldAt: "2030-01-18T09:00:00.000Z", payment: "Bar", customerId: "customer-anna" },
      contextSnapshot: {
        company: { name: "Frisör Änne & Söhne" },
        branding: { logoMode: "none", visibleName: "Test-Coaching", logo: null },
        businessArea: { id: "coaching", label: "Coaching", visibleName: "Test-Coaching" },
        serviceLocation: { id: "location-mobile", name: "Mobiler Raum" }
      },
      history: [{ type: "sold", occurredAt: "2030-01-18T09:00:00.000Z", amount: 100, balanceAfter: 100, receiptNumber: "2030-000109" }]
    });
    [decemberVoucher, januaryVoucher, coachingVoucher].forEach(voucher => { voucher.companyId = snapshot.stores.settings.activeCompanyId; });
    [paid, open, cancellation, coachingCredit, february].forEach(receipt => { receipt.companyId = snapshot.stores.settings.activeCompanyId; });
    snapshot.stores.vouchers = api.snapshotVouchers({ vouchers: [decemberVoucher, januaryVoucher, coachingVoucher] }, tenantId);
    snapshot.stores.receipts = api.snapshotReceipts({
      receipts: [
        paid,
        open,
        cancellation,
        coachingCredit,
        february,
        exportVoucherSaleReceiptFixture(decemberVoucher),
        exportVoucherSaleReceiptFixture(januaryVoucher),
        exportVoucherSaleReceiptFixture(coachingVoucher)
      ]
    }, tenantId);
    return snapshot;
  }

  function voucherSaleReceiptFixture(voucher, id = `receipt-sale-${voucher.id}`) {
    return receiptDraftFixture(id, {
      invoiceSnapshot: null,
      taxSnapshot: null,
      companyId: voucher.companyId,
      receiptKind: "voucher-sale",
      voucherReference: voucher.reference,
      items: [{ type: "voucher-sale", title: "Gutschein", quantity: 1, unitPrice: voucher.issuedValue, total: voucher.issuedValue }],
      total: voucher.issuedValue,
      originalTotal: voucher.issuedValue,
      netTotal: 0,
      taxTotal: 0,
      taxGroups: [],
      completedAt: voucher.createdAt,
      createdAt: voucher.createdAt,
      updatedAt: voucher.createdAt
    });
  }

  function exportVoucherSaleReceiptFixture(voucher) {
    const receipt = voucherSaleReceiptFixture(voucher, voucher.saleReceipt.id);
    receipt.number = voucher.saleReceipt.number;
    receipt.date = voucher.soldAt;
    receipt.time = voucher.soldTime;
    receipt.sortKey = voucher.saleReceipt.soldAt;
    receipt.payment = voucher.saleReceipt.payment;
    receipt.paymentMethod = voucher.saleReceipt.payment;
    receipt.paymentRecordedAt = voucher.saleReceipt.soldAt;
    receipt.paymentEvents = [{
      type: "payment_recorded",
      recordedAt: voucher.saleReceipt.soldAt,
      paymentMethod: voucher.saleReceipt.payment,
      amount: voucher.issuedValue
    }];
    receipt.contextSnapshot = clone(voucher.contextSnapshot);
    receipt.companySnapshot = clone(voucher.contextSnapshot.company);
    receipt.brandingSnapshot = clone(voucher.contextSnapshot.branding);
    receipt.businessAreaId = voucher.contextSnapshot.businessArea.id;
    receipt.businessAreaSnapshot = clone(voucher.contextSnapshot.businessArea);
    receipt.serviceLocationId = voucher.contextSnapshot.serviceLocation.id;
    receipt.serviceLocationSnapshot = clone(voucher.contextSnapshot.serviceLocation);
    return receipt;
  }

  const documentLogoAssets = () => [
    logoAssetFixture(),
    logoAssetFixture(businessAreaLogoFixture())
  ];

  const documentOptions = (logoAssets = documentLogoAssets()) => ({
    qrService: qrApi,
    companyIdentity: api.companyIdentity,
    resolveLogoAsset: assetId => api.resolveLogoAsset(assetId, logoAssets),
    baseUrl: "https://app.example.invalid/frecka/"
  });

  function receiptDocumentFixture(overrides = {}) {
    return receiptDraftFixture(overrides.id || "receipt-document-test", {
      number: "2030-000099",
      invoiceSnapshot: null,
      taxSnapshot: null,
      ...overrides
    });
  }

  function pdfHeader(bytes) {
    return new TextDecoder("ascii").decode(bytes.slice(0, 8));
  }

  function visiblePdfText(pdf) {
    const hexText = [];
    pdf.getPages().forEach(page => {
      const contents = page.node.Contents();
      const references = contents?.asArray ? contents.asArray() : contents ? [contents] : [];
      references.forEach(reference => {
        const stream = pdf.context.lookup(reference);
        const decoded = globalThis.PDFLib.decodePDFRawStream(stream).decode();
        const source = new TextDecoder("latin1").decode(decoded);
        source.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/gu).forEach(match => {
          let text = "";
          for (let index = 0; index < match[1].length; index += 2) {
            text += String.fromCharCode(Number.parseInt(match[1].slice(index, index + 2), 16));
          }
          hexText.push(text);
        });
      });
    });
    return hexText.join(" ");
  }

  function resultMarkup(name, passed, error = null) {
    const item = document.createElement("li");
    item.className = `result ${passed ? "is-pass" : "is-fail"}`;
    const title = document.createElement("strong");
    title.textContent = `${passed ? "PASS" : "FAIL"} · ${name}`;
    item.append(title);
    if (error) {
      const details = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = "Fehlerdetails";
      const output = document.createElement("pre");
      output.textContent = `${error.name || "Error"}: ${error.message || String(error)}`;
      details.append(summary, output);
      item.append(details);
    }
    return item;
  }

  function createDatabaseName() {
    const randomPart = globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID()
      : `${Math.random().toString(36).slice(2)}-${Date.now()}`;
    return `${testDatabasePrefix}${randomPart}`;
  }

  function deleteTestDatabase(databaseName) {
    if (!databaseName.startsWith(testDatabasePrefix) || databaseName === api.constants.databaseName) {
      return Promise.reject(new Error("Unsicherer Datenbankname: Cleanup wurde verweigert."));
    }
    return new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.deleteDatabase(databaseName);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error || new Error("Testdatenbank konnte nicht gelöscht werden."));
      request.onblocked = () => reject(new Error("Testdatenbank wird noch von einer Verbindung blockiert."));
    });
  }

  function createLegacySettingsDatabase(databaseName, record) {
    return new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(api.constants.storeName)) {
          request.result.createObjectStore(api.constants.storeName, { keyPath: "tenantId" });
        }
      };
      request.onerror = () => reject(request.error || new Error("Legacy-Testdatenbank konnte nicht geöffnet werden."));
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction(api.constants.storeName, "readwrite");
        transaction.objectStore(api.constants.storeName).put(record);
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error || new Error("Legacy-Einstellungen konnten nicht geschrieben werden."));
        };
      };
    });
  }

  function createLegacyV2Database(databaseName, settingsRecord, catalogRecord) {
    return new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(databaseName, 2);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(api.constants.storeName)) {
          request.result.createObjectStore(api.constants.storeName, { keyPath: "tenantId" });
        }
        if (!request.result.objectStoreNames.contains(api.constants.catalogStoreName)) {
          request.result.createObjectStore(api.constants.catalogStoreName, { keyPath: "tenantId" });
        }
      };
      request.onerror = () => reject(request.error || new Error("Legacy-v2-Testdatenbank konnte nicht geöffnet werden."));
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction([api.constants.storeName, api.constants.catalogStoreName], "readwrite");
        transaction.objectStore(api.constants.storeName).put(settingsRecord);
        transaction.objectStore(api.constants.catalogStoreName).put(catalogRecord);
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error || new Error("Legacy-v2-Daten konnten nicht geschrieben werden."));
        };
      };
    });
  }

  function createLegacyV3Database(databaseName, settingsRecord, catalogRecord, customersRecord) {
    return new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(databaseName, 3);
      request.onupgradeneeded = () => {
        [api.constants.storeName, api.constants.catalogStoreName, api.constants.customersStoreName].forEach(storeName => {
          if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: "tenantId" });
        });
      };
      request.onerror = () => reject(request.error || new Error("Legacy-v3-Testdatenbank konnte nicht geöffnet werden."));
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction([api.constants.storeName, api.constants.catalogStoreName, api.constants.customersStoreName], "readwrite");
        transaction.objectStore(api.constants.storeName).put(settingsRecord);
        transaction.objectStore(api.constants.catalogStoreName).put(catalogRecord);
        transaction.objectStore(api.constants.customersStoreName).put(customersRecord);
        transaction.oncomplete = () => {
          database.close();
          resolve();
        };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error || new Error("Legacy-v3-Daten konnten nicht geschrieben werden."));
        };
      };
    });
  }

  function createLegacyV4Database(databaseName, settingsRecord, catalogRecord, customersRecord, receiptsRecord) {
    return new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(databaseName, 4);
      request.onupgradeneeded = () => {
        [api.constants.storeName, api.constants.catalogStoreName, api.constants.customersStoreName, api.constants.receiptsStoreName].forEach(storeName => {
          if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: "tenantId" });
        });
      };
      request.onerror = () => reject(request.error || new Error("Legacy-v4-Testdatenbank konnte nicht geöffnet werden."));
      request.onsuccess = () => {
        const database = request.result;
        const stores = [api.constants.storeName, api.constants.catalogStoreName, api.constants.customersStoreName, api.constants.receiptsStoreName];
        const transaction = database.transaction(stores, "readwrite");
        transaction.objectStore(api.constants.storeName).put(settingsRecord);
        transaction.objectStore(api.constants.catalogStoreName).put(catalogRecord);
        transaction.objectStore(api.constants.customersStoreName).put(customersRecord);
        transaction.objectStore(api.constants.receiptsStoreName).put(receiptsRecord);
        transaction.oncomplete = () => { database.close(); resolve(); };
        transaction.onabort = () => { database.close(); reject(transaction.error || new Error("Legacy-v4-Daten konnten nicht geschrieben werden.")); };
      };
    });
  }

  function createLegacyV5Database(databaseName, records) {
    return new Promise((resolve, reject) => {
      const storeNames = [
        api.constants.storeName,
        api.constants.catalogStoreName,
        api.constants.customersStoreName,
        api.constants.receiptsStoreName,
        api.constants.vouchersStoreName
      ];
      const recordKeys = ["settings", "catalog", "customers", "receipts", "vouchers"];
      const request = globalThis.indexedDB.open(databaseName, 5);
      request.onupgradeneeded = () => {
        storeNames.forEach(storeName => {
          if (!request.result.objectStoreNames.contains(storeName)) {
            request.result.createObjectStore(storeName, { keyPath: "tenantId" });
          }
        });
      };
      request.onerror = () => reject(request.error || new Error("Legacy-v5-Testdatenbank konnte nicht geöffnet werden."));
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction(storeNames, "readwrite");
        storeNames.forEach((storeName, index) => {
          transaction.objectStore(storeName).put(records[recordKeys[index]]);
        });
        transaction.oncomplete = () => { database.close(); resolve(); };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error || new Error("Legacy-v5-Daten konnten nicht geschrieben werden."));
        };
      };
    });
  }

  function createLegacyV7Database(databaseName, records, licenseRuntimeRecord) {
    return new Promise((resolve, reject) => {
      const tenantStores = [
        api.constants.storeName,
        api.constants.catalogStoreName,
        api.constants.customersStoreName,
        api.constants.receiptsStoreName,
        api.constants.vouchersStoreName,
        api.constants.prescriptionsStoreName
      ];
      const recordKeys = ["settings", "catalog", "customers", "receipts", "vouchers", "prescriptions"];
      const request = globalThis.indexedDB.open(databaseName, 7);
      request.onupgradeneeded = () => {
        tenantStores.forEach(storeName => request.result.createObjectStore(storeName, { keyPath: "tenantId" }));
        request.result.createObjectStore(api.constants.licenseRuntimeStoreName, { keyPath: "localTenantId" });
      };
      request.onerror = () => reject(request.error || new Error("Legacy-v7-Testdatenbank konnte nicht geöffnet werden."));
      request.onsuccess = () => {
        const database = request.result;
        const storeNames = [...tenantStores, api.constants.licenseRuntimeStoreName];
        const transaction = database.transaction(storeNames, "readwrite");
        tenantStores.forEach((storeName, index) => transaction.objectStore(storeName).put(records[recordKeys[index]]));
        transaction.objectStore(api.constants.licenseRuntimeStoreName).put(licenseRuntimeRecord);
        transaction.oncomplete = () => { database.close(); resolve(); };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error || new Error("Legacy-v7-Daten konnten nicht geschrieben werden."));
        };
      };
    });
  }

  function createCompleteSchemaDatabase(databaseName, version, records, licenseRuntimeRecord) {
    return new Promise((resolve, reject) => {
      const tenantStores = [
        api.constants.storeName,
        api.constants.catalogStoreName,
        api.constants.customersStoreName,
        api.constants.receiptsStoreName,
        api.constants.vouchersStoreName,
        api.constants.prescriptionsStoreName,
        api.constants.treatmentRecordsStoreName
      ];
      const recordKeys = ["settings", "catalog", "customers", "receipts", "vouchers", "prescriptions", "treatmentRecords"];
      const request = globalThis.indexedDB.open(databaseName, version);
      request.onupgradeneeded = () => {
        tenantStores.forEach(storeName => request.result.createObjectStore(storeName, { keyPath: "tenantId" }));
        request.result.createObjectStore(api.constants.licenseRuntimeStoreName, { keyPath: "localTenantId" });
      };
      request.onerror = () => reject(request.error || new Error(`Schema-${version}-Testdatenbank konnte nicht geöffnet werden.`));
      request.onsuccess = () => {
        const database = request.result;
        const storeNames = [...tenantStores, api.constants.licenseRuntimeStoreName];
        const transaction = database.transaction(storeNames, "readwrite");
        tenantStores.forEach((storeName, index) => transaction.objectStore(storeName).put(records[recordKeys[index]]));
        transaction.objectStore(api.constants.licenseRuntimeStoreName).put(licenseRuntimeRecord);
        transaction.oncomplete = () => { database.close(); resolve(); };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error || new Error(`Schema-${version}-Testdaten konnten nicht geschrieben werden.`));
        };
      };
    });
  }

  function createLegacyV8Database(databaseName, records, licenseRuntimeRecord) {
    return createCompleteSchemaDatabase(databaseName, 8, records, licenseRuntimeRecord);
  }

  function createInterruptedSchema9Database(databaseName, records, licenseRuntimeRecord) {
    // Bildet den crash-sicheren Wiederanlauf ab: Die strukturelle IDB-Version 9
    // ist bereits committed, die fachliche Ein-Profil-Migration aber noch nicht.
    return createCompleteSchemaDatabase(databaseName, 9, records, licenseRuntimeRecord);
  }

  function readCompleteSchemaDatabase(databaseName, tenantId) {
    return new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(databaseName);
      request.onerror = () => reject(request.error || new Error("Testdatenbank konnte nicht gelesen werden."));
      request.onsuccess = () => {
        const database = request.result;
        const storeNames = [
          api.constants.storeName,
          api.constants.catalogStoreName,
          api.constants.customersStoreName,
          api.constants.receiptsStoreName,
          api.constants.vouchersStoreName,
          api.constants.prescriptionsStoreName,
          api.constants.treatmentRecordsStoreName,
          api.constants.licenseRuntimeStoreName
        ];
        const transaction = database.transaction(storeNames, "readonly");
        const requests = storeNames.map(storeName => transaction.objectStore(storeName).get(tenantId));
        transaction.oncomplete = () => {
          database.close();
          resolve({
            version: database.version,
            records: {
              settings: requests[0].result,
              catalog: requests[1].result,
              customers: requests[2].result,
              receipts: requests[3].result,
              vouchers: requests[4].result,
              prescriptions: requests[5].result,
              treatmentRecords: requests[6].result,
              licenseRuntime: requests[7].result
            }
          });
        };
        transaction.onabort = () => { database.close(); reject(transaction.error || new Error("Testdatenbank-Lesen wurde abgebrochen.")); };
        transaction.onerror = () => {};
      };
    });
  }

  function prescriptionFixture(tenantId, overrides = {}) {
    return { id: "prescription-one", tenantId, companyId: api.primaryCompanyIdForTenant(tenantId), customerId: "customer-anna", businessAreaId: "hair",
      prescribedOn: "2026-08-31", treatmentText: "PRIVATE-TREATMENT-ÄÖÜ", catalogItemId: null,
      prescribedUnits: 6, internalNote: "PRIVATE-NOTE-<script>vertraulich</script>", active: true,
      createdAt: "2026-08-31T10:00:00.000Z", updatedAt: "2026-08-31T10:00:00.000Z", formatVersion: 1, ...overrides };
  }

  function prescriptionSnapshot(tenantId, entries = [prescriptionFixture(tenantId)]) {
    const snapshot = completeTenantSnapshotFixture(tenantId);
    snapshot.stores.settings.businessAreas[0].features = { prescriptionDocumentation: true };
    snapshot.stores.prescriptions = api.snapshotPrescriptions({ prescriptions: entries }, tenantId);
    return snapshot;
  }

  async function writeRawPrescriptionRecord(client, record) {
    const database = await client.openDatabase();
    await new Promise((resolve, reject) => {
      const tx = database.transaction("prescriptions", "readwrite");
      tx.objectStore("prescriptions").put(record);
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
  }

  function treatmentTemplateFixture(overrides = {}) {
    return {
      formatVersion: 1,
      id: "treatment-template-internal",
      businessAreaId: "hair",
      purpose: "internal-documentation",
      title: "Standarddokumentation",
      text: "PRIVATE-TEMPLATE-INTERNAL-ÄÖÜ",
      active: true,
      createdAt: "2030-01-01T10:00:00.000Z",
      updatedAt: "2030-01-01T10:00:00.000Z",
      ...overrides
    };
  }

  function treatmentSnapshot(tenantId, options = {}) {
    const snapshot = prescriptionSnapshot(tenantId, options.prescriptions || []);
    snapshot.stores.receipts = api.snapshotReceipts({ receipts: options.receipts || [] }, tenantId);
    snapshot.stores.vouchers = api.snapshotVouchers({ vouchers: [] }, tenantId);
    snapshot.stores.settings.receiptSettings.nextNumber = options.nextNumber || 1;
    snapshot.stores.settings.treatmentTemplates = clone(options.templates || []);
    snapshot.stores.treatmentRecords = options.treatmentRecords || api.emptyTreatmentRecordsRecord(tenantId);
    return snapshot;
  }

  async function writeRawTreatmentRecord(client, record) {
    const database = await client.openDatabase();
    await new Promise((resolve, reject) => {
      const tx = database.transaction(api.constants.treatmentRecordsStoreName, "readwrite");
      tx.objectStore(api.constants.treatmentRecordsStoreName).put(record);
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
  }

  function buildPrescriptionTests(context) {
    return [
      { name: "PODOLOGY-001: Capability ist optional, unabhängig vom Namen und historisch standardmäßig aus", run: async () => {
        const defaults = recordFixture("test-capability");
        assert(defaults.businessAreas.every(area => area.features.prescriptionDocumentation === false), "Default ist nicht aus");
        const legacy = clone(defaults);
        legacy.businessAreas.forEach(area => { delete area.features; area.label = "Podologie"; });
        const prepared = api.prepareHistoricalSettingsRecord(legacy, defaults, legacy.tenantId);
        assert(prepared.compatible && prepared.changed, "Additive Kompatibilität fehlt");
        assert(prepared.record.businessAreas.every(area => !area.features.prescriptionDocumentation), "Branchenname aktivierte Capability");
        const enabled = clone(prepared.record);
        enabled.businessAreas[0].features.prescriptionDocumentation = true;
        assert(api.normalizeSettingsRecord(enabled, defaults, legacy.tenantId).record.businessAreas[0].features.prescriptionDocumentation, "Aktivierung geht verloren");
        assert(!api.prepareHistoricalSettingsRecord(prepared.record, defaults, legacy.tenantId).changed, "Nicht idempotent");
        enabled.businessAreas[0].features.prescriptionDocumentation = "true";
        assertThrows(() => api.normalizeSettingsRecord(enabled, defaults, legacy.tenantId), "PRESCRIPTION_CAPABILITY_INVALID", "Nicht boolesche Capability");
      } },
      { name: "MULTI-COMPANY-002: Schema 7→9 ergänzt Behandlungsstore und migriert den Ein-Profil-Bestand", run: async () => {
        const name = createDatabaseName();
        const snapshot = completeTenantSnapshotFixture("test-prescription-upgrade");
        snapshot.stores.settings = api.legacySettingsView(snapshot.stores.settings);
        delete snapshot.stores.settings.businessAreas[0].features;
        delete snapshot.stores.settings.treatmentTemplates;
        ["receipts", "vouchers", "prescriptions"].forEach(storeKey => {
          const listKey = storeKey === "prescriptions" ? "prescriptions" : storeKey;
          snapshot.stores[storeKey][listKey].forEach(entry => { delete entry.companyId; });
        });
        const runtime = { localTenantId: snapshot.tenantId, marker: "UNCHANGED-LOCAL-RUNTIME" };
        await createLegacyV7Database(name, snapshot.stores, runtime);
        const client = api.createSettingsPersistence({ databaseName: name, tenantId: snapshot.tenantId });
        try {
          const database = await client.openDatabase();
          assertEqual(database.version, 9, "Upgrade fehlt");
          assertEqual(database.objectStoreNames.length, 8, "Zusätzlicher Store angelegt");
          const readRaw = key => new Promise((resolve, reject) => {
            const request = database.transaction(key).objectStore(key).get(snapshot.tenantId);
            request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
          });
          assertDeepEqual(await readRaw("catalog"), snapshot.stores.catalog, "Upgrade veränderte den globalen Katalog");
          assertDeepEqual(await readRaw("customers"), snapshot.stores.customers, "Upgrade veränderte die globalen Kunden");
          assertDeepEqual(await readRaw("licenseRuntime"), runtime, "Upgrade veränderte die Lizenzruntime");
          const migratedSettings = await client.readSettings();
          const companyId = migratedSettings.activeCompanyId;
          assertEqual(migratedSettings.companies.length, 1, "Profil 1 wurde nicht eindeutig angelegt");
          [migratedSettings.businessAreas, migratedSettings.serviceLocations].flat().forEach(entry => {
            assertEqual(entry.companyId, companyId, "Settingsreferenz wurde nicht Profil 1 zugeordnet");
          });
          for (const storeKey of ["receipts", "vouchers", "prescriptions"]) {
            const record = await readRaw(storeKey);
            record[storeKey].forEach(entry => assertEqual(entry.companyId, companyId, `${storeKey} wurde nicht Profil 1 zugeordnet`));
          }
          assertDeepEqual(await client.readPrescriptions(), api.emptyPrescriptionsRecord(snapshot.tenantId), "Initialisierung ist nicht leer");
          assertDeepEqual(await client.readTreatmentRecords(), api.emptyTreatmentRecordsRecord(snapshot.tenantId), "Behandlungsstore ist nicht leer initialisiert");
        } finally { client.closeDatabase(); await deleteTestDatabase(name); }
      } },
      { name: "PODOLOGY-003: Abgebrochenes Schema-7→8-Upgrade hinterlässt weder Schema 8 noch halbe Daten", run: async () => {
        const name = createDatabaseName();
        const before = completeTenantSnapshotFixture("test-prescription-upgrade-abort");
        delete before.stores.settings.treatmentTemplates;
        await createLegacyV7Database(name, before.stores, { localTenantId: before.tenantId, marker: "UNCHANGED" });
        const factory = { open(db, version) {
          const request = indexedDB.open(db, version);
          return new Proxy(request, {
            get(target, key) { const value = Reflect.get(target, key, target); return typeof value === "function" ? value.bind(target) : value; },
            set(target, key, value) {
              target[key] = key === "onupgradeneeded" ? event => { value(event); target.transaction.abort(); } : value;
              return true;
            }
          });
        } };
        const client = api.createSettingsPersistence({ databaseName: name, tenantId: before.tenantId, indexedDBFactory: factory });
        try {
          await assertRejects(() => client.openDatabase(), "OPEN_FAILED", "Upgrade-Abbruch");
          await new Promise((resolve, reject) => {
            const request = indexedDB.open(name, 7);
            request.onsuccess = () => {
              const database = request.result;
              try { assert(!database.objectStoreNames.contains("treatmentRecords"), "Abgebrochenes Upgrade behielt neuen Store"); }
              catch (error) { database.close(); reject(error); return; }
              const tx = database.transaction("settings"); const read = tx.objectStore("settings").get(before.tenantId);
              tx.oncomplete = () => { database.close(); try { assertDeepEqual(read.result, before.stores.settings, "Upgrade-Abbruch veränderte Settings"); resolve(); } catch (error) { reject(error); } };
              tx.onabort = () => { database.close(); reject(tx.error); };
            };
            request.onerror = () => reject(request.error);
          });
        } finally { client.closeDatabase(); await deleteTestDatabase(name); }
      } },
      { name: "PODOLOGY-001: Mehrere Rezepte speichern, neu laden, bearbeiten und archivieren ohne Fremddatenänderung", run: async () => {
        const client = context.makeClient("prescription-crud");
        const snapshot = prescriptionSnapshot(client.tenantId, []);
        await client.restoreTenantSnapshot(snapshot);
        const before = await client.exportTenantSnapshot();
        const first = (await client.savePrescription(prescriptionFixture(client.tenantId))).prescription;
        await client.savePrescription(prescriptionFixture(client.tenantId, { id: "prescription-two" }));
        const secondCustomer = snapshot.stores.customers.customers[1];
        const customers = await client.readCustomers(); customers.customers[1].active = true;
        await client.writeCustomers(customers);
        const beforeCustomers = await client.readCustomers();
        await client.savePrescription(prescriptionFixture(client.tenantId, { id: "other-customer", customerId: secondCustomer.id, prescribedUnits: 1 }));
        client.closeDatabase();
        assertEqual((await client.readPrescriptions()).prescriptions.length, 3, "Reload verlor ein Rezept");
        const edited = (await client.savePrescription({ ...first, treatmentText: "Geändert", prescribedUnits: 8 }, first.updatedAt)).prescription;
        assertEqual(edited.createdAt, first.createdAt, "createdAt verändert");
        assert(edited.updatedAt > first.updatedAt, "updatedAt nicht fortgeschrieben");
        await client.savePrescription({ ...edited, active: false }, edited.updatedAt);
        const stored = await client.exportTenantSnapshot();
        assertEqual(stored.stores.prescriptions.prescriptions.length, 3, "Archivierung löschte Rezept");
        assertEqual(stored.stores.prescriptions.prescriptions[0].active, false, "Archivierung fehlt");
        for (const key of ["settings", "catalog", "receipts", "vouchers"]) assertDeepEqual(stored.stores[key], before.stores[key], `Rezeptschreiben veränderte ${key}`);
        assertDeepEqual(stored.stores.customers, beforeCustomers, "Rezeptschreiben veränderte Kunden");
      } },
      { name: "PODOLOGY-001: Datum, Einheiten, Texte, Mandant, Metadaten und zukünftige Formate werden strikt validiert", run: async () => {
        const client = context.makeClient("prescription-validation");
        await client.restoreTenantSnapshot(prescriptionSnapshot(client.tenantId, []));
        const cases = [
          [{ prescribedOn: "2026-02-30" }, "PRESCRIPTION_DATE_INVALID"],
          [{ prescribedOn: "" }, "PRESCRIPTION_DATE_INVALID"],
          [{ prescribedUnits: 0 }, "PRESCRIPTION_UNITS_INVALID"],
          [{ prescribedUnits: -1 }, "PRESCRIPTION_UNITS_INVALID"],
          [{ prescribedUnits: 1.5 }, "PRESCRIPTION_UNITS_INVALID"],
          [{ prescribedUnits: Number.MAX_SAFE_INTEGER + 1 }, "PRESCRIPTION_UNITS_INVALID"],
          [{ treatmentText: "  " }, "PRESCRIPTION_TEXT_INVALID"],
          [{ treatmentText: "x".repeat(201) }, "PRESCRIPTION_TEXT_INVALID"],
          [{ internalNote: "x".repeat(2001) }, "PRESCRIPTION_NOTE_INVALID"],
          [{ tenantId: "foreign" }, "PRESCRIPTION_TENANT_INVALID"],
          [{ active: "true" }, "PRESCRIPTION_METADATA_INVALID"],
          [{ usedUnits: 1 }, "PRESCRIPTION_FORMAT_INVALID"],
          [{ formatVersion: 2 }, "PRESCRIPTION_FORMAT_INVALID"]
        ];
        for (const [overrides, code] of cases) await assertRejects(() => client.savePrescription(prescriptionFixture(client.tenantId, overrides)), code, code);
        assertEqual((await client.readPrescriptions()).prescriptions.length, 0, "Fehlerhafte Eingabe wurde gespeichert");
      } },
      { name: "PODOLOGY-001: Doppelte IDs und konkurrierende Bearbeitung werden ohne Überschreiben abgewiesen", run: async () => {
        const client = context.makeClient("prescription-concurrency");
        await client.restoreTenantSnapshot(prescriptionSnapshot(client.tenantId, []));
        const saved = (await client.savePrescription(prescriptionFixture(client.tenantId))).prescription;
        await assertRejects(() => client.savePrescription(saved), "PRESCRIPTION_EDIT_CONFLICT", "Doppeltes Anlegen");
        const newer = await client.savePrescription({ ...saved, internalNote: "Neu" }, saved.updatedAt);
        await assertRejects(() => client.savePrescription(saved, saved.updatedAt), "PRESCRIPTION_EDIT_CONFLICT", "Veralteter Stand");
        assertDeepEqual(await client.readPrescriptions(), newer.record, "Konflikt veränderte Bestand");
      } },
      { name: "PODOLOGY-001: Fehlende Referenzen, doppelte IDs und beschädigte Stores bleiben fail closed", run: async () => {
        const tenantId = "test-prescription-integrity";
        for (const [field, code] of [["customerId", "PRESCRIPTION_CUSTOMER_MISSING"], ["businessAreaId", "PRESCRIPTION_AREA_MISSING"]]) {
          const snapshot = prescriptionSnapshot(tenantId, [prescriptionFixture(tenantId, { [field]: "missing" })]);
          assertThrows(() => api.validateTenantSnapshot(snapshot, tenantId), code, field);
        }
        const duplicate = prescriptionSnapshot(tenantId);
        duplicate.stores.prescriptions.prescriptions.push(clone(duplicate.stores.prescriptions.prescriptions[0]));
        assertThrows(() => api.validateTenantSnapshot(duplicate, tenantId), "PRESCRIPTION_ID_DUPLICATE", "Duplikat");
        const incomplete = prescriptionSnapshot(tenantId);
        delete incomplete.stores.prescriptions;
        assertThrows(() => api.validateTenantSnapshot(incomplete, tenantId), "BACKUP_INCOMPLETE", "Schema 8 ohne Rezeptstore");
        const invalid = prescriptionSnapshot(tenantId);
        invalid.stores.prescriptions.prescriptions = "bad";
        assertThrows(() => api.validateTenantSnapshot(invalid, tenantId), "PRESCRIPTIONS_RECORD_INVALID", "Beschädigter Store");
      } },
      { name: "PODOLOGY-001: Capability/Kunde deaktiviert lässt Bestand lesbar, aber nicht bearbeitbar", run: async () => {
        const client = context.makeClient("prescription-disabled");
        for (const mode of ["capability", "customer", "area"]) {
          const snapshot = prescriptionSnapshot(client.tenantId);
          if (mode === "capability") snapshot.stores.settings.businessAreas[0].features.prescriptionDocumentation = false;
          if (mode === "customer") snapshot.stores.customers.customers[0].active = false;
          if (mode === "area") {
            snapshot.stores.settings.businessAreas[0].active = false;
            snapshot.stores.settings.businessAreas[0].isDefault = false;
            snapshot.stores.settings.businessAreas[1].active = true;
            snapshot.stores.settings.businessAreas[1].isDefault = true;
          }
          await client.restoreTenantSnapshot(snapshot);
          const entry = (await client.readPrescriptions()).prescriptions[0];
          await assertRejects(() => client.savePrescription({ ...entry, internalNote: "Nicht speichern" }, entry.updatedAt), "PRESCRIPTION_EDIT_DISABLED", mode);
          await assertRejects(() => client.savePrescription({ ...entry, id: "new" }), "PRESCRIPTION_EDIT_DISABLED", `${mode}: Anlegen`);
          assertDeepEqual((await client.readPrescriptions()).prescriptions[0], entry, "Readonly änderte Bestand");
        }
      } },
      { name: "PODOLOGY-001: Rezeptzuordnung und Aktivierung bleiben je Geschäftsbereich getrennt", run: async () => {
        const client = context.makeClient("prescription-areas");
        const snapshot = prescriptionSnapshot(client.tenantId, []);
        snapshot.stores.settings.businessAreas[1].features.prescriptionDocumentation = true;
        await client.restoreTenantSnapshot(snapshot);
        await client.savePrescription(prescriptionFixture(client.tenantId));
        const other = (await client.savePrescription(prescriptionFixture(client.tenantId, { id: "other-area", businessAreaId: "coaching" }))).prescription;
        const settings = await client.readSettings(); settings.businessAreas[0].features.prescriptionDocumentation = false;
        await client.writeSettings(settings);
        await client.savePrescription({ ...other, prescribedUnits: 1 }, other.updatedAt);
        const entries = (await client.readPrescriptions()).prescriptions;
        assertEqual(entries.length, 2, "Deaktivierung entfernte Daten");
        assertEqual(entries[0].businessAreaId, "hair", "Erste Zuordnung verloren");
        assertEqual(entries[1].businessAreaId, "coaching", "Zweite Zuordnung verloren");
        assertEqual(entries[1].prescribedUnits, 1, "Fremde Deaktivierung sperrte aktiven Bereich");
      } },
      { name: "PODOLOGY-001: Optionale Katalogleistung und historische fehlende Leistung erhalten den Rezepttext", run: async () => {
        const client = context.makeClient("prescription-catalog");
        await client.restoreTenantSnapshot(prescriptionSnapshot(client.tenantId, []));
        const saved = (await client.savePrescription(prescriptionFixture(client.tenantId, { catalogItemId: "service-cut" }))).prescription;
        const catalog = await client.readCatalog();
        catalog.items = catalog.items.filter(item => item.id !== "service-cut");
        await client.writeCatalog(catalog);
        assertEqual((await client.readPrescriptions()).prescriptions[0].treatmentText, saved.treatmentText, "Katalog beeinflusst gespeicherten Text");
        await client.savePrescription({ ...saved, internalNote: "Trotz historischer Referenz" }, saved.updatedAt);
        await assertRejects(() => client.savePrescription(prescriptionFixture(client.tenantId, { id: "new", catalogItemId: "missing" })), "PRESCRIPTION_CATALOG_INVALID", "Neue fehlende Katalogreferenz");
        api.validateTenantSnapshot(await client.exportTenantSnapshot(), client.tenantId);
      } },
      { name: "PODOLOGY-001: Verschlüsseltes Backup/Restore erhält Rezepte und archivierte Stände vollständig", run: async () => {
        const client = context.makeClient("prescription-backup");
        const snapshot = prescriptionSnapshot(client.tenantId, [prescriptionFixture(client.tenantId), prescriptionFixture(client.tenantId, { id: "archived", active: false })]);
        await client.restoreTenantSnapshot(snapshot);
        const exported = await client.exportTenantSnapshot();
        const encrypted = await backupApi.encryptTenantSnapshot(exported, "Langer sicherer Rezept Testsatz 2026");
        assert(!encrypted.includes("PRIVATE-"), "Backupdatei enthält Klartext");
        const restored = await backupApi.decryptTenantSnapshot(encrypted, "Langer sicherer Rezept Testsatz 2026");
        await client.restoreTenantSnapshot(restored);
        assertDeepEqual(await client.readPrescriptions(), exported.stores.prescriptions, "Backup/Restore verlor Rezeptdaten");
        for (const schema of [5, 6]) {
          const old = clone(snapshot); old.appDataSchemaVersion = schema; delete old.stores.prescriptions;
          old.stores.settings.businessAreas.forEach(area => { delete area.features; });
          await assertRejects(() => client.restoreTenantSnapshot(old), "RESTORE_DATA_LOSS", "Alter Restore darf vorhandene Rezepte nicht entfernen");
          const databaseName = createDatabaseName();
          const empty = api.createSettingsPersistence({ databaseName, tenantId: client.tenantId });
          try {
            await empty.restoreTenantSnapshot(old);
            assertEqual((await empty.readPrescriptions()).prescriptions.length, 0, "Alter Vollrestore auf leerem Ziel erfand Rezepte");
            assert(!(await empty.readSettings()).businessAreas[0].features.prescriptionDocumentation, "Alter Restore aktiviert Capability");
          } finally { empty.closeDatabase(); await deleteTestDatabase(databaseName); }
        }
      } },
      { name: "PODOLOGY-001/003: Restore-Abbruch nach Behandlungsstore rollt alle sieben Fachstores zurück", run: async () => {
        const client = context.makeClient("prescription-rollback");
        const before = prescriptionSnapshot(client.tenantId);
        await client.restoreTenantSnapshot(before);
        const stored = await client.exportTenantSnapshot();
        const after = clone(before);
        after.stores.prescriptions.prescriptions.push(prescriptionFixture(client.tenantId, { id: "never-commit", internalNote: "NEVER-COMMIT" }));
        after.stores.settings.company.name = "NEVER-COMMIT";
        await assertRejects(() => client.restoreTenantSnapshot(after, { simulateFailureAfterStore: 6 }), "BACKUP_RESTORE_TEST_ABORT", "Abbruch nach siebtem Store");
        assertDeepEqual((await client.exportTenantSnapshot()).stores, stored.stores, "Abbruch hinterließ Teilrestore");
      } },
      { name: "PODOLOGY-001/002: Diagnose, Exporte, PDF-Modelle und Public-QR enthalten weder Rezept- noch Zuordnungsdaten", run: async () => {
        const snapshot = prescriptionSnapshot("test-prescription-privacy");
        const assignedReceipt = snapshot.stores.receipts.receipts.find(receipt => receipt.receiptKind !== "voucher-sale");
        assignedReceipt.prescriptionAssignment = {
          formatVersion: 1, prescriptionId: "prescription-one", units: 1, prescribedOn: "2026-08-31",
          treatmentText: "PRIVATE-TREATMENT-ÄÖÜ", prescribedUnits: 6, businessAreaId: "hair",
          customerId: "customer-anna", catalogItemId: null, overrunConfirmed: false
        };
        const before = clone(snapshot);
        const diagnostic = api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId);
        assertEqual(diagnostic.status, "consistent", "Konsistenter Bestand abgelehnt");
        assert(!JSON.stringify(diagnostic).includes("PRIVATE-"), "Diagnose verrät Rezepttext");
        snapshot.stores.prescriptions.prescriptions[0].customerId = "missing";
        assert(!JSON.stringify(api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId)).includes("PRIVATE-"), "Fehlerdiagnose verrät Rezepttext");
        snapshot.stores.prescriptions = before.stores.prescriptions;
        for (const exportType of ["own-data", "tax-advisor"]) {
          const exported = exportApi.createExportFiles(snapshot, { exportType, includeCustomers: true, periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "all" });
          assert(!JSON.stringify(exported).includes("PRIVATE-"), `${exportType} verrät Rezepttext`);
          assert(!exported.files.some(file => /Rezept|prescription/i.test(file.name)), "Medizinischer Export erzeugt");
        }
        const packageResult = await exportPackageApi.createTaxAdvisorPackage(snapshot, {
          periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31",
          businessAreaId: "all", generatedAt: "2030-02-01T12:34:00.000Z"
        });
        const archive = await globalThis.JSZip.loadAsync(await packageResult.packageFile.content.arrayBuffer(), { checkCRC32: true });
        for (const [path, file] of Object.entries(archive.files)) {
          assert(!/PRIVATE-|Rezept|prescription/i.test(path), "ZIP-Metadaten verraten Rezeptdaten");
          if (!file.dir) {
            const bytes = await file.async("uint8array");
            assert(!new TextDecoder().decode(bytes).includes("PRIVATE-"), `ZIP-Eintrag ${path} verrät Rezepttext`);
          }
        }
        for (const receipt of snapshot.stores.receipts.receipts) {
          const model = documentApi.createReceiptDocumentModel(receipt, documentOptions());
          assert(!JSON.stringify(model).includes("PRIVATE-"), "Dokumentmodell enthält Rezepttext");
          const pdf = await documentApi.createPdfBytes(model);
          assert(!new TextDecoder().decode(pdf).includes("PRIVATE-"), "PDF enthält Klartext-Rezeptmarker");
          const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/", qrService: qrApi });
          const decoded = await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi });
          assert(!JSON.stringify(decoded).includes("PRIVATE-"), "Public-QR enthält Rezeptmarker");
        }
        assertDeepEqual(snapshot, before, "Projektion veränderte Daten");
      } },
      { name: "PODOLOGY-001: Kunden-/Settingsreset sperrt auch archivierte Rezepte ohne Datenverlust", run: async () => {
        const client = context.makeClient("prescription-reset");
        await client.restoreTenantSnapshot(prescriptionSnapshot(client.tenantId, [prescriptionFixture(client.tenantId, { active: false })]));
        const before = await client.exportTenantSnapshot();
        await assertRejects(() => client.deleteCustomers(), "PRESCRIPTION_RESET_BLOCKED", "Kundenreset");
        await assertRejects(() => client.deleteSettings(), "PRESCRIPTION_RESET_BLOCKED", "Settingsreset");
        assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Reset veränderte Daten");
      } },
      { name: "PODOLOGY-001: Beschädigter Rezeptbestand wird nicht durch einen leeren Laufzeit-Fallback ersetzt", run: async () => {
        const client = context.makeClient("prescription-corrupt");
        const snapshot = prescriptionSnapshot(client.tenantId);
        await client.restoreTenantSnapshot(snapshot);
        await writeRawPrescriptionRecord(client, { ...snapshot.stores.prescriptions, prescriptions: null });
        await assertRejects(() => client.readPrescriptions(), "PRESCRIPTIONS_RECORD_INVALID", "Startlesepfad");
        await assertRejects(() => client.exportTenantSnapshot({ fallbackRecords: snapshot.stores }), "PRESCRIPTIONS_RECORD_INVALID", "Snapshot-Fallback");
        await assertRejects(() => client.savePrescription(prescriptionFixture(client.tenantId, { id: "new" })), "PRESCRIPTIONS_RECORD_INVALID", "Schreiben in defekten Store");
      } },
      { name: "PODOLOGY-002: Verbrauch 0→1→2→3→4 bleibt nach Rezept, Kunde und Geschäftsbereich getrennt", run: async () => {
        const tenantId = "test-prescription-derived-usage";
        const main = prescriptionFixture(tenantId, { prescribedUnits: 3, internalNote: "" });
        const otherPrescription = prescriptionFixture(tenantId, { id: "prescription-other", prescribedUnits: 2, internalNote: "" });
        const otherCustomer = prescriptionFixture(tenantId, { id: "prescription-customer-bert", customerId: "customer-bert", prescribedUnits: 2, internalNote: "" });
        const otherArea = prescriptionFixture(tenantId, { id: "prescription-coaching", businessAreaId: "coaching", prescribedUnits: 2, internalNote: "" });
        const assignedReceipt = (prescription, id, minute) => receiptDraftFixture(id, {
          number: `2030-${String(900 + minute).padStart(6, "0")}`,
          completedAt: `2030-01-05T12:${String(minute).padStart(2, "0")}:00.000Z`,
          sortKey: `2030-01-05T12:${String(minute).padStart(2, "0")}:00.000Z`,
          customerId: prescription.customerId,
          customerSnapshot: { id: prescription.customerId, name: "Historischer Kunde" },
          businessAreaId: prescription.businessAreaId,
          businessAreaSnapshot: { id: prescription.businessAreaId, label: "Historischer Bereich" },
          prescriptionAssignment: {
            formatVersion: 1, prescriptionId: prescription.id, units: 1,
            prescribedOn: prescription.prescribedOn, treatmentText: prescription.treatmentText,
            prescribedUnits: prescription.prescribedUnits, businessAreaId: prescription.businessAreaId,
            customerId: prescription.customerId, catalogItemId: prescription.catalogItemId,
            overrunConfirmed: minute > prescription.prescribedUnits
          }
        });
        const receipts = [];
        assertEqual(api.prescriptionUsage(main, receipts).usedUnits, 0, "Leerer Bestand startet nicht bei 0/3");
        for (let index = 1; index <= 3; index += 1) {
          receipts.push(assignedReceipt(main, `prescription-main-${index}`, index));
          const usage = api.prescriptionUsage(main, receipts);
          assertEqual(usage.usedUnits, index, `Verbrauch erreichte nicht ${index}/3`);
          assertEqual(usage.availableUnits, 3 - index, `Verfügbarkeit nach ${index}/3 ist falsch`);
        }
        receipts.push({ ...receiptDraftFixture("prescription-unassigned"), number: "2030-000904" });
        assertEqual(api.prescriptionUsage(main, receipts).usedUnits, 3, "Beleg ohne Rezept verbrauchte eine Einheit");
        receipts.push(assignedReceipt(otherPrescription, "prescription-other-one", 5));
        receipts.push(assignedReceipt(otherCustomer, "prescription-customer-one", 6));
        receipts.push(assignedReceipt(otherArea, "prescription-area-one", 7));
        assertEqual(api.prescriptionUsage(main, receipts).usedUnits, 3, "Fremdes Rezept, Kunde oder Bereich veränderte den Hauptverbrauch");
        assertEqual(api.prescriptionUsage(otherPrescription, receipts).usedUnits, 1, "Getrenntes Rezept wurde nicht getrennt gezählt");
        assertEqual(api.prescriptionUsage(otherCustomer, receipts).usedUnits, 1, "Getrennter Kunde wurde nicht getrennt gezählt");
        assertEqual(api.prescriptionUsage(otherArea, receipts).usedUnits, 1, "Getrennter Geschäftsbereich wurde nicht getrennt gezählt");
        receipts.push(assignedReceipt(main, "prescription-main-four", 8));
        const overdrawn = api.prescriptionUsage(main, receipts);
        assertEqual(overdrawn.usedUnits, 4, "Bestätigte vierte Nutzung wurde nicht als 4/3 abgeleitet");
        assertEqual(overdrawn.availableUnits, 0, "Überzogene Verfügbarkeit wurde nicht auf 0 begrenzt");
        assertEqual(overdrawn.status, "overdrawn", "4/3 wurde nicht als überzogen markiert");
        assertEqual(api.prescriptionUsage({ ...main, active: false }, receipts).status, "archived", "Archivstatus wird nicht abgeleitet");
      } },
      { name: "PODOLOGY-002: Zuordnung verbraucht genau eine Einheit, ist idempotent und speichert nur den unveränderlichen Snapshot", run: async () => {
        const client = context.makeClient("prescription-use");
        const snapshot = prescriptionSnapshot(client.tenantId, [prescriptionFixture(client.tenantId, {
          treatmentText: "Testhaarschnitt", catalogItemId: "service-cut", prescribedUnits: 2
        })]);
        snapshot.stores.receipts.receipts = [];
        snapshot.stores.vouchers = api.snapshotVouchers({ vouchers: [] }, client.tenantId);
        snapshot.stores.settings.receiptSettings.nextNumber = 1;
        await client.restoreTenantSnapshot(snapshot);
        const settings = await client.readSettings();
        const seed = await client.readReceipts();
        const draft = receiptDraftFixture("prescription-use-one");
        const review = await client.reviewPrescriptionAssignment(draft, { prescriptionId: "prescription-one" }, seed);
        assertEqual(review.usage.usedUnits, 0, "Vorprüfung meldet einen erfundenen Verbrauch");
        assert(!review.overrunRequired && !review.plausibilityRequired, "Passende offene Zuordnung verlangt Bestätigung");
        const committed = await client.commitReceipt(draft, settings, seed, {
          prescriptionId: "prescription-one", reviewToken: review.reviewToken,
          overrunConfirmed: false, plausibilityConfirmed: false
        });
        assertEqual(committed.receipt.prescriptionAssignment.units, 1, "Zuordnung verbraucht nicht exakt eine Einheit");
        assertEqual(committed.receipt.prescriptionAssignment.treatmentText, "Testhaarschnitt", "Behandlungssnapshot fehlt");
        assert(!hasOwn(committed.receipt.prescriptionAssignment, "internalNote"), "Interne Notiz gelangte in den Belegsnapshot");
        const repeated = await client.commitReceipt(draft, settings, seed, {
          prescriptionId: "prescription-one", reviewToken: review.reviewToken,
          overrunConfirmed: false, plausibilityConfirmed: false
        });
        assertEqual(repeated.created, false, "Wiederholung erzeugte einen zweiten Beleg");
        const prescription = (await client.readPrescriptions()).prescriptions[0];
        assertEqual(api.prescriptionUsage(prescription, (await client.readReceipts()).receipts).usedUnits, 1, "Idempotente Wiederholung verbrauchte doppelt");
        assert(!JSON.stringify(await client.exportTenantSnapshot()).includes('"usedUnits"'), "Abgeleiteter Verbrauch wurde persistiert");
      } },
      { name: "PODOLOGY-002: Ausschöpfung, Überziehung und Plausibilitätswarnung erfordern eine aktuelle bewusste Bestätigung", run: async () => {
        const client = context.makeClient("prescription-overrun");
        const snapshot = prescriptionSnapshot(client.tenantId, [prescriptionFixture(client.tenantId, {
          treatmentText: "Testhaarschnitt", catalogItemId: "service-cut", prescribedUnits: 1
        })]);
        snapshot.stores.receipts.receipts = [];
        snapshot.stores.vouchers = api.snapshotVouchers({ vouchers: [] }, client.tenantId);
        await client.restoreTenantSnapshot(snapshot);
        const settings = await client.readSettings();
        const seed = await client.readReceipts();
        const firstDraft = receiptDraftFixture("prescription-overrun-first");
        const firstReview = await client.reviewPrescriptionAssignment(firstDraft, { prescriptionId: "prescription-one" }, seed);
        await client.commitReceipt(firstDraft, settings, seed, { prescriptionId: "prescription-one", reviewToken: firstReview.reviewToken,
          overrunConfirmed: false, plausibilityConfirmed: false });
        const overrunDraft = receiptDraftFixture("prescription-overrun-second", { completedAt: "2030-01-05T12:05:00.000Z" });
        const overrunReview = await client.reviewPrescriptionAssignment(overrunDraft, { prescriptionId: "prescription-one" }, seed);
        assert(overrunReview.overrunRequired, "Ausgeschöpftes Rezept verlangt keine Bestätigung");
        await assertRejects(() => client.commitReceipt(overrunDraft, settings, seed, { prescriptionId: "prescription-one",
          reviewToken: overrunReview.reviewToken, overrunConfirmed: false, plausibilityConfirmed: false }),
        "PRESCRIPTION_CONFIRMATION_REQUIRED", "Überziehung ohne Bestätigung");
        await client.commitReceipt(overrunDraft, settings, seed, { prescriptionId: "prescription-one",
          reviewToken: overrunReview.reviewToken, overrunConfirmed: true, plausibilityConfirmed: false });
        const prescription = (await client.readPrescriptions()).prescriptions[0];
        const usage = api.prescriptionUsage(prescription, (await client.readReceipts()).receipts);
        assertEqual(usage.usedUnits, 2, "Überziehung wurde fälschlich gekappt");
        assertEqual(usage.availableUnits, 0, "Verfügbarkeit darf nicht negativ dargestellt werden");
        assertEqual(usage.status, "overdrawn", "Überzogener Status fehlt");

        const mismatchDraft = receiptDraftFixture("prescription-mismatch", { items: [{ ...receiptDraftFixture().items[0], id: "other", catalogItemId: "other", title: "Andere Leistung" }] });
        const mismatchReview = await client.reviewPrescriptionAssignment(mismatchDraft, { prescriptionId: "prescription-one" }, seed);
        assert(mismatchReview.plausibilityRequired && mismatchReview.overrunRequired, "Abweichende Behandlung wurde nicht gewarnt");
        await assertRejects(() => client.commitReceipt(mismatchDraft, settings, seed, { prescriptionId: "prescription-one",
          reviewToken: mismatchReview.reviewToken, overrunConfirmed: true, plausibilityConfirmed: false }),
        "PRESCRIPTION_CONFIRMATION_REQUIRED", "Plausibilitätswarnung ohne Bestätigung");
      } },
      { name: "PODOLOGY-002: Vollstorno gibt genau eine Nutzung frei, Gutschriften verändern den Verbrauch nicht", run: async () => {
        const client = context.makeClient("prescription-corrections");
        const snapshot = prescriptionSnapshot(client.tenantId, [prescriptionFixture(client.tenantId, {
          treatmentText: "Testhaarschnitt", catalogItemId: "service-cut", prescribedUnits: 2
        })]);
        snapshot.stores.receipts.receipts = [];
        snapshot.stores.vouchers = api.snapshotVouchers({ vouchers: [] }, client.tenantId);
        await client.restoreTenantSnapshot(snapshot);
        const settings = await client.readSettings();
        const seed = await client.readReceipts();
        const draft = receiptDraftFixture("prescription-cancel-source");
        const review = await client.reviewPrescriptionAssignment(draft, { prescriptionId: "prescription-one" }, seed);
        const original = await client.commitReceipt(draft, settings, seed, { prescriptionId: "prescription-one", reviewToken: review.reviewToken,
          overrunConfirmed: false, plausibilityConfirmed: false });
        const credit = await client.commitReceiptCorrection(original.receipt.id, {
          id: "prescription-credit", type: "credit", total: -10,
          reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }],
          items: [{ title: "Kulanz", quantity: 1, unitPrice: -10, total: -10 }],
          completedAt: "2030-01-06T09:00:00.000Z", isFull: false
        }, original.receiptsRecord);
        const prescription = (await client.readPrescriptions()).prescriptions[0];
        assertEqual(api.prescriptionUsage(prescription, credit.record.receipts).usedUnits, 1, "Gutschrift gab eine Rezeptnutzung frei");
        const ignoredCorrections = [
          receiptDraftFixture("prescription-full-credit", {
            type: "credit", receiptType: "credit", status: "credited", number: "GS-2030-000998",
            reference: original.receipt.number, total: -39, totalCents: -3900,
            completedAt: "2030-01-06T09:10:00.000Z"
          }),
          receiptDraftFixture("prescription-product-credit", {
            type: "credit", receiptType: "credit", status: "credited", number: "GS-2030-000999",
            reference: original.receipt.number, total: -5, totalCents: -500,
            items: [{ id: "product-care", type: "product", title: "Pflegeprodukt", quantity: 1, unitPrice: -5, total: -5 }],
            completedAt: "2030-01-06T09:20:00.000Z"
          }),
          receiptDraftFixture("prescription-no-assignment-source", {
            number: "2030-000997", completedAt: "2030-01-06T09:30:00.000Z"
          }),
          receiptDraftFixture("prescription-no-assignment-cancellation", {
            type: "cancellation", receiptType: "cancellation", status: "cancelled", number: "ST-2030-000997",
            reference: "2030-000997", total: -39, totalCents: -3900,
            completedAt: "2030-01-06T09:40:00.000Z"
          })
        ];
        assertEqual(api.prescriptionUsage(prescription, [...credit.record.receipts, ...ignoredCorrections]).usedUnits, 1,
          "Gesamt-, Produktgutschrift oder Storno ohne Rezept veränderten den Verbrauch");
        await assertRejects(() => client.commitReceiptCorrection(original.receipt.id, {
          id: "prescription-cancellation", type: "cancellation", total: -39,
          items: original.receipt.items.map(item => ({ ...item, unitPrice: -39, total: -39 })),
          completedAt: "2030-01-06T10:00:00.000Z"
        }, credit.record), "RECEIPT_NOT_CORRECTABLE", "Vollstorno nach Teilkorrektur");
        const secondDraft = receiptDraftFixture("prescription-second-cancel-source");
        const secondReview = await client.reviewPrescriptionAssignment(secondDraft, { prescriptionId: "prescription-one" }, credit.record);
        const second = await client.commitReceipt(secondDraft, await client.readSettings(), credit.record, {
          prescriptionId: "prescription-one", reviewToken: secondReview.reviewToken, overrunConfirmed: false, plausibilityConfirmed: false
        });
        const cancelled = await client.commitReceiptCorrection(second.receipt.id, {
          id: "prescription-clean-cancellation", type: "cancellation", total: -39, completedAt: "2030-01-06T10:00:00.000Z"
        }, second.receiptsRecord);
        assertEqual(api.prescriptionUsage(prescription, cancelled.record.receipts).usedUnits, 1, "Vollstorno gab nicht genau eine Nutzung frei");
        const repeated = await client.commitReceiptCorrection(second.receipt.id, {
          id: "prescription-cancellation-repeat", type: "cancellation", total: -39,
          items: original.receipt.items, completedAt: "2030-01-06T10:01:00.000Z"
        }, cancelled.record);
        assertEqual(api.prescriptionUsage(prescription, repeated.record.receipts).usedUnits, 1, "Wiederholter Storno veränderte Verbrauch erneut");
      } },
      { name: "PODOLOGY-002: Verwendete Stammdaten und interne Notiz sind gesperrt, Archivierung bleibt möglich", run: async () => {
        const client = context.makeClient("prescription-readonly-used");
        const snapshot = prescriptionSnapshot(client.tenantId, [prescriptionFixture(client.tenantId, {
          treatmentText: "Testhaarschnitt", catalogItemId: "service-cut"
        })]);
        snapshot.stores.receipts.receipts = [];
        snapshot.stores.vouchers = api.snapshotVouchers({ vouchers: [] }, client.tenantId);
        await client.restoreTenantSnapshot(snapshot);
        const prescription = (await client.readPrescriptions()).prescriptions[0];
        const draft = receiptDraftFixture("prescription-lock-source");
        const review = await client.reviewPrescriptionAssignment(draft, { prescriptionId: prescription.id }, await client.readReceipts());
        await client.commitReceipt(draft, await client.readSettings(), await client.readReceipts(), { prescriptionId: prescription.id,
          reviewToken: review.reviewToken, overrunConfirmed: false, plausibilityConfirmed: false });
        const used = (await client.readPrescriptions()).prescriptions[0];
        const historicalAssignment = clone((await client.readReceipts()).receipts[0].prescriptionAssignment);
        for (const mutation of [{ treatmentText: "Geändert" }, { prescribedUnits: 99 }, { internalNote: "Neue vertrauliche Notiz" }]) {
          await assertRejects(() => client.savePrescription({ ...used, ...mutation }, used.updatedAt), "PRESCRIPTION_USED_READ_ONLY", "Verwendetes Rezept bearbeitet");
        }
        const catalog = await client.readCatalog();
        const service = catalog.items.find(item => item.id === "service-cut");
        service.title = "Später umbenannte Katalogleistung";
        await client.writeCatalog(catalog);
        assertDeepEqual((await client.readReceipts()).receipts[0].prescriptionAssignment, historicalAssignment,
          "Katalogänderung veränderte den historischen Rezept-Snapshot");
        const archived = (await client.savePrescription({ ...used, active: false }, used.updatedAt)).prescription;
        assertEqual(archived.active, false, "Verwendetes Rezept konnte nicht archiviert werden");
        await assertRejects(async () => client.reviewPrescriptionAssignment(receiptDraftFixture("prescription-archived-reuse"),
          { prescriptionId: archived.id }, await client.readReceipts()), "PRESCRIPTION_SELECTION_UNAVAILABLE", "Archiviertes Rezept neu ausgewählt");
        const customers = await client.readCustomers();
        customers.customers.find(customer => customer.id === archived.customerId).active = false;
        await client.writeCustomers(customers);
        const settings = await client.readSettings();
        settings.businessAreas.find(area => area.id === archived.businessAreaId).features.prescriptionDocumentation = false;
        await client.writeSettings(settings);
        assertDeepEqual((await client.readReceipts()).receipts[0].prescriptionAssignment, historicalAssignment,
          "Archivierung, Kundendeaktivierung oder Capability-Änderung veränderte den historischen Rezept-Snapshot");
      } },
      { name: "PODOLOGY-002: Zwei parallele Abschlüsse lesen atomar neu und verbrauchen nicht unbestätigt über das Limit", run: async () => {
        const first = context.makeClient("prescription-race");
        const second = api.createSettingsPersistence({ databaseName: context.databaseName, tenantId: first.tenantId });
        const snapshot = prescriptionSnapshot(first.tenantId, [prescriptionFixture(first.tenantId, {
          treatmentText: "Testhaarschnitt", catalogItemId: "service-cut", prescribedUnits: 1
        })]);
        snapshot.stores.receipts.receipts = [];
        snapshot.stores.vouchers = api.snapshotVouchers({ vouchers: [] }, first.tenantId);
        await first.restoreTenantSnapshot(snapshot);
        const settings = await first.readSettings();
        const seed = await first.readReceipts();
        const draftA = receiptDraftFixture("prescription-race-a");
        const draftB = receiptDraftFixture("prescription-race-b", { completedAt: "2030-01-05T12:00:01.000Z" });
        const [reviewA, reviewB] = await Promise.all([
          first.reviewPrescriptionAssignment(draftA, { prescriptionId: "prescription-one" }, seed),
          second.reviewPrescriptionAssignment(draftB, { prescriptionId: "prescription-one" }, seed)
        ]);
        const results = await Promise.allSettled([
          first.commitReceipt(draftA, settings, seed, { prescriptionId: "prescription-one", reviewToken: reviewA.reviewToken, overrunConfirmed: false, plausibilityConfirmed: false }),
          second.commitReceipt(draftB, settings, seed, { prescriptionId: "prescription-one", reviewToken: reviewB.reviewToken, overrunConfirmed: false, plausibilityConfirmed: false })
        ]);
        assertEqual(results.filter(result => result.status === "fulfilled").length, 1, "Parallele Abschlüsse wurden beide unbestätigt gespeichert");
        assertEqual(results.find(result => result.status === "rejected")?.reason?.code, "PRESCRIPTION_CONFIRMATION_REQUIRED", "Race wurde nicht als neue Bestätigung erkannt");
        assertEqual(api.prescriptionUsage((await first.readPrescriptions()).prescriptions[0], (await first.readReceipts()).receipts).usedUnits, 1, "Race verbrauchte mehr als eine Einheit");
        second.closeDatabase();
      } },
      { name: "PODOLOGY-002: Fehlgeschlagener atomarer Abschluss hinterlässt weder Beleg, Nummer noch Verbrauch", run: async () => {
        const client = context.makeClient("prescription-write-failure");
        const snapshot = prescriptionSnapshot(client.tenantId, [prescriptionFixture(client.tenantId, {
          treatmentText: "Testhaarschnitt", catalogItemId: "service-cut"
        })]);
        snapshot.stores.receipts.receipts = [];
        snapshot.stores.vouchers = api.snapshotVouchers({ vouchers: [] }, client.tenantId);
        await client.restoreTenantSnapshot(snapshot);
        const settings = await client.readSettings();
        const seed = await client.readReceipts();
        const draft = receiptDraftFixture("prescription-failed");
        const review = await client.reviewPrescriptionAssignment(draft, { prescriptionId: "prescription-one" }, seed);
        (await client.openDatabase()).close();
        await assertRejects(() => client.commitReceipt(draft, settings, seed, { prescriptionId: "prescription-one",
          reviewToken: review.reviewToken, overrunConfirmed: false, plausibilityConfirmed: false }), "RECEIPT_COMMIT_FAILED", "Atomarer Schreibabbruch");
        client.closeDatabase();
        assertEqual((await client.readReceipts()).receipts.length, 0, "Fehlgeschlagener Abschluss hinterließ einen Beleg");
        assertEqual((await client.readSettings()).receiptSettings.nextNumber, settings.receiptSettings.nextNumber, "Fehlgeschlagener Abschluss verbrauchte eine Nummer");
        assertEqual(api.prescriptionUsage((await client.readPrescriptions()).prescriptions[0], []).usedUnits, 0, "Fehlgeschlagener Abschluss verbrauchte ein Rezept");
      } },
      { name: "PODOLOGY-001: Kunden- und Geschäftsbereichsoberfläche bei 320/390/411 px, Reload und Readonly", run: async () => {
        const index = await (await fetch("../index.html", { cache: "no-store" })).text();
        const waitFor = async predicate => {
          for (let i = 0; i < 160; i += 1) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); }
          throw new Error(`Rezeptoberfläche wurde nicht rechtzeitig bereit: ${predicate.toString()}`);
        };
        for (const width of [320, 390, 411]) {
          const client = context.makeClient(`prescription-ui-${width}`);
          const initial = prescriptionSnapshot(client.tenantId, []);
          initial.stores.settings.businessAreas[0].features.prescriptionDocumentation = false;
          await client.restoreTenantSnapshot(initial);
          const frame = document.createElement("iframe");
          frame.title = `Rezeptverwaltung ${width} px`;
          frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
          setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "customers", context.databaseName));
          document.body.append(frame);
          try {
            const doc = () => frame.contentDocument;
            const click = selector => { const element = doc().querySelector(selector); assert(element, `UI fehlt: ${selector}`); element.click(); };
            const fill = (name, value) => { const element = doc().querySelector(`[name="${name}"]`); assert(element, `Feld fehlt: ${name}`); element.value = value; element.dispatchEvent(new frame.contentWindow.Event("input", { bubbles: true })); };
            const noOverflow = () => assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, `Horizontaler Überlauf bei ${width} px`);
            await waitFor(() => doc()?.querySelector('[data-open-customer="customer-anna"]'));
            click('[data-open-customer="customer-anna"]');
            assert(!doc().querySelector(".customer-prescriptions"), "Funktion bei Capability aus sichtbar");
            frame.contentWindow.location.hash = "#/settings-business-areas";
            await waitFor(() => doc().querySelector('[name="prescriptions:hair"]'));
            noOverflow();
            const checkbox = doc().querySelector('[name="prescriptions:hair"]'); checkbox.checked = true;
            checkbox.closest("form").requestSubmit();
            await waitFor(() => !doc().querySelector('button[type="submit"]:disabled'));
            // Wait for the committed capability, not merely a changed DOM checkbox.
            for (let attempt = 0; attempt < 160; attempt += 1) {
              if ((await client.readSettings()).businessAreas[0].features.prescriptionDocumentation) break;
              await new Promise(resolve => setTimeout(resolve, 50));
            }
            frame.contentWindow.location.hash = "#/customers";
            await waitFor(() => doc().querySelector('[data-open-customer="customer-anna"]'));
            click('[data-open-customer="customer-anna"]');
            assert(doc().body.textContent.includes("Noch keine Rezepte hinterlegt"), "Aktiver Kunde ohne Rezept erhält keinen klaren Leerzustand");
            click("[data-prescription-new]");
            noOverflow();
            fill("prescribedOn", "2026-08-31"); fill("prescribedUnits", "6");
            const catalogSelect = doc().querySelector('[name="catalogItemId"]'); catalogSelect.value = "service-cut";
            catalogSelect.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
            assertEqual(doc().querySelector('[name="treatmentText"]').value, "Testhaarschnitt", "Katalogübernahme fehlt");
            const longTreatment = "ÄÖÜ-Lange-Behandlungsbezeichnung-".repeat(6);
            fill("treatmentText", `  ${longTreatment}  `); fill("internalNote", "PRIVATE-NOTE-<b>kein HTML</b>");
            doc().querySelector("#prescriptionForm").requestSubmit();
            await waitFor(() => doc().querySelector("[data-prescription-edit]"));
            noOverflow();
            assert(!doc().querySelector(".prescription-details b"), "Notiz wurde als HTML ausgegeben");
            const stored = (await client.readPrescriptions()).prescriptions[0];
            assertEqual(stored.treatmentText, longTreatment, "UI-Trim fehlt");
            click("[data-prescription-edit]"); fill("prescribedUnits", "8");
            doc().querySelector("#prescriptionForm").requestSubmit();
            await waitFor(() => doc().querySelector("[data-prescription-archive]"));
            click("[data-prescription-archive]");
            await waitFor(() => doc().querySelector(".prescription-details")?.textContent.includes("Archiviert"));
            const archived = (await client.readPrescriptions()).prescriptions[0];
            assertEqual(archived.active, false, "UI archivierte nicht");
            assertEqual(archived.prescribedUnits, 8, "UI-Änderung fehlt");
            // A second recipe must remain independently reachable in the same profile.
            click("[data-prescription-back]"); click("[data-prescription-new]");
            fill("prescribedOn", "2026-08-30"); fill("prescribedUnits", "1"); fill("treatmentText", "Zweites Rezept");
            doc().querySelector("#prescriptionForm").requestSubmit();
            await waitFor(() => doc().querySelector("[data-prescription-edit]"));
            click("[data-prescription-back]");
            assertEqual(doc().querySelectorAll("[data-open-prescription]").length, 2, "Zweites Rezept fehlt im Profil");
            noOverflow();
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "UI-Laufzeitfehler vor Reload");
            const settings = await client.readSettings(); settings.businessAreas[0].features.prescriptionDocumentation = false;
            await client.writeSettings(settings);
            frame.contentWindow.FRECKA_PERSISTENCE.closeDatabase();
            setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "customers", context.databaseName));
            await waitFor(() => doc()?.querySelector('[data-open-customer="customer-anna"]'));
            click('[data-open-customer="customer-anna"]');
            assert(doc().querySelector(".customer-prescriptions"), "Vorhandene Rezepte nach Deaktivierung versteckt");
            assert(!doc().querySelector("[data-prescription-new]"), "Anlegen nach Deaktivierung möglich");
            click("[data-open-prescription]");
            assert(!doc().querySelector("[data-prescription-edit]"), "Readonly-Bearbeitung sichtbar");
            noOverflow();
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "UI-Laufzeitfehler");
          } finally { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); frame.remove(); }
        }
      } },
      { name: "PODOLOGY-002/003/005: Checkout, Vorlagenauswahl, Fehlererhalt und mobile Einhandansicht funktionieren bei 320/360/390/411 px", run: async () => {
        const index = await (await fetch("../index.html", { cache: "no-store" })).text();
        const waitFor = async predicate => {
          for (let i = 0; i < 200; i += 1) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); }
          throw new Error(`PODOLOGY-002-Checkout wurde nicht rechtzeitig bereit: ${predicate.toString()}`);
        };
        for (const width of [320, 360, 390, 411]) {
          const client = context.makeClient(`prescription-checkout-ui-${width}`);
          const initial = prescriptionSnapshot(client.tenantId, [prescriptionFixture(client.tenantId, {
            treatmentText: "Testhaarschnitt", catalogItemId: "service-cut", prescribedUnits: 1, internalNote: "PRIVATE-CHECKOUT-NOTE"
          })]);
          initial.stores.receipts.receipts = [];
          initial.stores.vouchers = api.snapshotVouchers({ vouchers: [] }, client.tenantId);
          initial.stores.settings.receiptSettings.nextNumber = 1;
          initial.stores.settings.treatmentTemplates = [
            treatmentTemplateFixture(),
            treatmentTemplateFixture({ id: "checkout-internal-second", title: "Zweite Dokumentation", text: "PRIVATE-UI-INTERNAL-SECOND" }),
            treatmentTemplateFixture({ id: "checkout-care-template", purpose: "customer-care", title: "Pflege zuhause", text: "PRIVATE-UI-CARE" }),
            treatmentTemplateFixture({ id: "checkout-archived-template", title: "Archivierte Vorlage", text: "PRIVATE-ARCHIVED", active: false }),
            treatmentTemplateFixture({ id: "checkout-wrong-area-template", businessAreaId: "coaching", title: "Falscher Bereich", text: "PRIVATE-WRONG-AREA" })
          ];
          await client.restoreTenantSnapshot(initial);
          const originalTemplates = clone((await client.readSettings()).treatmentTemplates);
          const frame = document.createElement("iframe");
          frame.title = `Rezeptcheckout ${width} px`;
          frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
          setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "catalog", context.databaseName));
          document.body.append(frame);
          try {
            const doc = () => frame.contentDocument;
            const click = selector => { const element = doc().querySelector(selector); assert(element, `Checkout-UI fehlt: ${selector}`); element.click(); };
            const choose = (selector, value) => {
              const element = doc().querySelector(selector); assert(element, `Checkout-Auswahl fehlt: ${selector}`);
              element.value = value; element.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
            };
            const noOverflow = () => assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, `Checkout hat horizontalen Überlauf bei ${width} px`);
            const prepareCheckout = async () => {
              await waitFor(() => doc()?.querySelector('[data-toggle-item="service-cut"]'));
              click('[data-toggle-item="service-cut"]'); click('[data-route="checkout"]');
              click('[data-route="customer-picker"]');
              await waitFor(() => doc().querySelector('[data-select-customer="customer-anna"]'));
              click('[data-select-customer="customer-anna"]');
              await waitFor(() => doc().querySelector('[data-select-checkout-prescription="prescription-one"]'));
              noOverflow();
              click('[data-select-checkout-prescription="prescription-one"]');
              assert(doc().querySelector("#checkoutInternalDocumentation") && doc().querySelector("#checkoutCustomerCareAdvice"), "Behandlungsfelder fehlen");
              assert(!doc().body.textContent.includes("PRIVATE-CHECKOUT-NOTE"), "Interne Rezeptnotiz wurde im Checkout ausgegeben");
              noOverflow();
            };
            await prepareCheckout();
            const internalSelect = doc().querySelector('[data-checkout-treatment-template="internal-documentation"]');
            const careSelect = doc().querySelector('[data-checkout-treatment-template="customer-care"]');
            assert(internalSelect && careSelect, "Zweckgetrennte native Vorlagenauswahl fehlt");
            assertEqual(internalSelect.value, "", "Interne Einzel-/Mehrfachauswahl wurde automatisch vorbelegt");
            assertEqual(careSelect.value, "", "Einzelne Pflegevorlage wurde automatisch vorbelegt");
            assertEqual(internalSelect.options.length, 3, "Interne Auswahl enthält falsche, archivierte oder bereichsfremde Vorlagen");
            assertEqual(careSelect.options.length, 2, "Pflegeauswahl enthält nicht genau Platzhalter und aktive Pflegevorlage");
            assert(!doc().body.textContent.includes("Archivierte Vorlage") && !doc().body.textContent.includes("Falscher Bereich"), "Checkout zeigt archivierte oder bereichsfremde Vorlagen");
            assert(doc().body.textContent.includes("Erscheint auf dem Kundenbeleg und PDF."), "Korrekte Pflegehinweis-Ausgabehilfe fehlt");
            assert(doc().body.textContent.includes("Nur intern – erscheint nicht auf Beleg, PDF, QR-Code oder Export."), "Interner Datenschutzhinweis fehlt");
            choose('[data-checkout-treatment-template="internal-documentation"]', "treatment-template-internal");
            choose('[data-checkout-treatment-template="customer-care"]', "checkout-care-template");
            assertEqual(doc().querySelector("#checkoutInternalDocumentation").value, "PRIVATE-TEMPLATE-INTERNAL-ÄÖÜ", "Interne Vorlage wurde nicht in den Entwurf kopiert");
            assertEqual(doc().querySelector("#checkoutCustomerCareAdvice").value, "PRIVATE-UI-CARE", "Pflegevorlage wurde nicht in den Entwurf kopiert");
            const internalField = doc().querySelector("#checkoutInternalDocumentation");
            internalField.value = "PRIVATE-MANUELL-BEARBEITET";
            internalField.dispatchEvent(new frame.contentWindow.Event("input", { bubbles: true }));
            choose('[data-checkout-treatment-template="internal-documentation"]', "checkout-internal-second");
            assertEqual(doc().querySelector("#checkoutInternalDocumentation").value, "PRIVATE-MANUELL-BEARBEITET", "Vorlagenwechsel überschrieb manuell bearbeiteten Text");
            assert(doc().querySelector('[role="alert"]')?.textContent.includes("Leere das Feld"), "Überschreibschutz erklärt den nächsten Schritt nicht");
            const protectedField = doc().querySelector("#checkoutInternalDocumentation");
            protectedField.value = "";
            protectedField.dispatchEvent(new frame.contentWindow.Event("input", { bubbles: true }));
            choose('[data-checkout-treatment-template="internal-documentation"]', "checkout-internal-second");
            assertEqual(doc().querySelector("#checkoutInternalDocumentation").value, "PRIVATE-UI-INTERNAL-SECOND", "Vorlage ließ sich nach bewusstem Leeren nicht übernehmen");
            choose('[data-checkout-treatment-template="internal-documentation"]', "treatment-template-internal");
            assertEqual(doc().querySelector("#checkoutInternalDocumentation").value, "PRIVATE-TEMPLATE-INTERNAL-ÄÖÜ", "Unveränderte Vorlagenkopie ließ sich nicht sicher wechseln");
            assertDeepEqual((await client.readSettings()).treatmentTemplates, originalTemplates, "Vorlagenauswahl veränderte die gespeicherten Vorlagen");
            click('[data-action="finish-demo"]');
            await waitFor(() => frame.contentWindow.location.hash === "#/receipt-success");
            let receipts = await client.readReceipts();
            assertEqual(receipts.receipts.length, 1, "Erste UI-Zuordnung erzeugte keinen Beleg");
            assertEqual(receipts.receipts[0].prescriptionAssignment?.prescriptionId, "prescription-one", "UI-Zuordnung fehlt im Beleg");
            let treatmentRecords = await client.readTreatmentRecords();
            assertEqual(treatmentRecords.treatmentRecords.length, 1, "UI-Abschluss erzeugte keine Behandlungsdokumentation");
            assertEqual(treatmentRecords.treatmentRecords[0].internalDocumentation, "PRIVATE-TEMPLATE-INTERNAL-ÄÖÜ", "Gespeichert wurde nicht der tatsächlich bestätigte interne Text");
            assertEqual(treatmentRecords.treatmentRecords[0].customerCareAdvice, "PRIVATE-UI-CARE", "Gespeichert wurde nicht der tatsächlich bestätigte Pflegehinweis");
            click('[data-route="receipts"]');
            await waitFor(() => doc().querySelector(`[data-open-receipt="${receipts.receipts[0].id}"]`));
            click(`[data-open-receipt="${receipts.receipts[0].id}"]`);
            await waitFor(() => doc().querySelector(`[data-preview-receipt="${receipts.receipts[0].id}"]`));
            click(`[data-preview-receipt="${receipts.receipts[0].id}"]`);
            await waitFor(() => doc().querySelector(".receipt-paper-customer-supplements"));
            const customerDocument = doc().querySelector(".receipt-paper").textContent;
            assert(customerDocument.includes("Rezept vom:") && customerDocument.includes("31.08.2026"), "App-Belegvorschau enthält das historische Rezeptdatum nicht");
            assert(customerDocument.includes("Pflegehinweis:") && customerDocument.includes("PRIVATE-UI-CARE"), "App-Belegvorschau enthält den Pflegehinweis nicht");
            assert(!customerDocument.includes("PRIVATE-TEMPLATE-INTERNAL-ÄÖÜ"), "App-Belegvorschau enthält interne Behandlungsdokumentation");
            noOverflow();
            frame.contentWindow.location.hash = "#/catalog";
            await prepareCheckout();
            choose('[data-checkout-treatment-template="internal-documentation"]', "treatment-template-internal");
            const careField = doc().querySelector("#checkoutCustomerCareAdvice");
            careField.value = "PRIVATE-UI-RETRY";
            careField.dispatchEvent(new frame.contentWindow.Event("input", { bubbles: true }));
            assert(doc().body.textContent.includes("bereits ausgeschöpft"), "Ausgeschöpfter Status fehlt im Checkout");
            click('[data-action="finish-demo"]');
            await waitFor(() => doc().querySelector("[data-confirm-prescription-overrun]"));
            assert(frame.contentWindow.location.hash === "#/checkout", "Unbestätigte Überziehung schloss den Beleg ab");
            assertEqual(doc().querySelector("#checkoutInternalDocumentation").value, "PRIVATE-TEMPLATE-INTERNAL-ÄÖÜ", "Fehler löschte interne Dokumentation");
            assertEqual(doc().querySelector("#checkoutCustomerCareAdvice").value, "PRIVATE-UI-RETRY", "Fehler löschte Pflegehinweis");
            click("[data-confirm-prescription-overrun]");
            click('[data-action="finish-demo"]');
            await waitFor(() => frame.contentWindow.location.hash === "#/receipt-success");
            receipts = await client.readReceipts();
            treatmentRecords = await client.readTreatmentRecords();
            assertEqual(treatmentRecords.treatmentRecords.length, 2, "Bestätigter zweiter Abschluss verlor Behandlungsdaten");
            const usage = api.prescriptionUsage((await client.readPrescriptions()).prescriptions[0], receipts.receipts);
            assertEqual(usage.usedUnits, 2, "Bestätigte UI-Überziehung wurde nicht real gezählt");
            assertEqual(usage.status, "overdrawn", "UI-Überziehung erhielt falschen Status");
            if (width === 390) {
              frame.contentWindow.location.hash = "#/customers";
              await waitFor(() => doc().querySelector('[data-open-customer="customer-anna"]'));
              click('[data-open-customer="customer-anna"]');
              await waitFor(() => doc().querySelector(".customer-treatment-history"));
              assert(!doc().querySelector(".customer-treatment-history").innerText.includes("PRIVATE-UI-RETRY"),
                "Geschlossene Behandlung zeigt medizinischen Freitext");
              doc().querySelectorAll("[data-toggle-treatment-history]").forEach(button => button.click());
              assert(doc().querySelector(".customer-treatment-history").textContent.includes("PRIVATE-TEMPLATE-INTERNAL-ÄÖÜ"),
                "Interner Behandlungsverlauf fehlt im Kundenprofil");
              assert(doc().querySelector(".customer-treatment-history").textContent.includes("PRIVATE-UI-RETRY"),
                "Pflegehinweis fehlt im Kundenprofil");
              noOverflow();
              const customers = await client.readCustomers();
              customers.customers.find(customer => customer.id === "customer-anna").active = false;
              await client.writeCustomers(customers);
              frame.contentWindow.FRECKA_PERSISTENCE.closeDatabase();
              setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "customers", context.databaseName));
              await waitFor(() => doc()?.querySelector('[data-customer-filter="all"]'));
              click('[data-customer-filter="all"]');
              await waitFor(() => doc()?.querySelector('[data-open-customer="customer-anna"]'));
              click('[data-open-customer="customer-anna"]');
              await waitFor(() => doc().querySelector(".customer-treatment-history"));
              doc().querySelectorAll("[data-toggle-treatment-history]").forEach(button => button.click());
              assert(doc().querySelector(".customer-treatment-history").innerText.includes("PRIVATE-UI-RETRY"),
                "Deaktivierter Kunde verlor lesbare Behandlungshistorie");
              noOverflow();
            }
            if (width === 320) {
              const duplicatedSource = receipts.receipts[0];
              click('[data-route="receipts"]');
              await waitFor(() => doc().querySelector(`[data-open-receipt="${duplicatedSource.id}"]`));
              click(`[data-open-receipt="${duplicatedSource.id}"]`);
              await waitFor(() => doc().querySelector('[data-action="copy-receipt"]'));
              click('[data-action="copy-receipt"]');
              await waitFor(() => frame.contentWindow.location.hash === "#/edit-cart");
              click('[data-route="checkout"]');
              await waitFor(() => doc().querySelector('[data-select-checkout-prescription="prescription-one"]'));
              assert(!doc().querySelector(".checkout-prescription-choice.is-selected"), "Duplizierter Beleg übernahm die Rezeptzuordnung");
              assertEqual(doc().querySelector("#checkoutInternalDocumentation").value, "", "Duplizierter Beleg übernahm interne Dokumentation");
              assertEqual(doc().querySelector("#checkoutCustomerCareAdvice").value, "", "Duplizierter Beleg übernahm Pflegehinweis");
            }
            noOverflow();
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "PODOLOGY-002-UI-Laufzeitfehler");
          } finally { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); frame.remove(); }
        }
      } },
      { name: "PODOLOGY-005: Checkout bleibt ohne aktive Vorlagen auf 360 px und großer Ansicht kompakt", run: async () => {
        const index = await (await fetch("../index.html", { cache: "no-store" })).text();
        const waitFor = async predicate => {
          for (let i = 0; i < 160; i += 1) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); }
          throw new Error(`Vorlagen-Leerzustand wurde nicht rechtzeitig bereit: ${predicate.toString()}`);
        };
        for (const width of [360, 768]) {
          const client = context.makeClient(`treatment-template-empty-ui-${width}`);
          const initial = treatmentSnapshot(client.tenantId, { templates: [] });
          await client.restoreTenantSnapshot(initial);
          const frame = document.createElement("iframe");
          frame.title = `Behandlungsvorlagen-Leerzustand ${width} px`;
          frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
          setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "catalog", context.databaseName));
          document.body.append(frame);
          try {
            const doc = () => frame.contentDocument;
            const click = selector => { const element = doc().querySelector(selector); assert(element, `Leerzustands-UI fehlt: ${selector}`); element.click(); };
            await waitFor(() => doc()?.querySelector('[data-toggle-item="service-cut"]'));
            click('[data-toggle-item="service-cut"]'); click('[data-route="checkout"]'); click('[data-route="customer-picker"]');
            await waitFor(() => doc().querySelector('[data-select-customer="customer-anna"]'));
            click('[data-select-customer="customer-anna"]');
            await waitFor(() => doc().querySelector("#checkoutInternalDocumentation"));
            assertEqual(doc().querySelectorAll("[data-checkout-treatment-template]").length, 0, "Leerer Vorlagenbestand erzeugt unnötige Auswahlfelder");
            assertEqual(doc().querySelectorAll(".treatment-template-actions").length, 0, "Alte große Vorlagenleiste blieb im Checkout");
            assert(doc().querySelector("#checkoutInternalDocumentation") && doc().querySelector("#checkoutCustomerCareAdvice"), "Freie Texteingabe fehlt ohne Vorlagen");
            assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, `Vorlagen-Leerzustand läuft bei ${width} px horizontal über`);
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "PODOLOGY-005-Leerzustand-Laufzeitfehler");
          } finally { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); frame.remove(); }
        }
      } }
    ];
  }

  function buildTreatmentTests(context) {
    async function commitTreatment(client, id, treatmentInput, prescription = null, overrides = {}) {
      const settings = await client.readSettings();
      const receipts = await client.readReceipts();
      const draft = receiptDraftFixture(id, overrides);
      let prescriptionInput = null;
      if (prescription) {
        const review = await client.reviewPrescriptionAssignment(draft, { prescriptionId: prescription.id }, receipts);
        prescriptionInput = {
          prescriptionId: prescription.id,
          reviewToken: review.reviewToken,
          overrunConfirmed: review.overrunRequired,
          plausibilityConfirmed: review.plausibilityRequired
        };
      }
      return client.commitReceipt(draft, settings, receipts, prescriptionInput, treatmentInput);
    }

    return [
      { name: "PODOLOGY-003: Interne Dokumentation und Pflegehinweis werden atomar mit dem normalen Originalbeleg gespeichert", run: async () => {
        const client = context.makeClient("treatment-atomic");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        const result = await commitTreatment(client, "treatment-atomic-receipt", {
          internalDocumentation: "  PRIVATE-INTERNAL-ÄÖÜ  ",
          customerCareAdvice: "  PRIVATE-CARE-Hinweis  "
        });
        assert(result.created && result.treatmentRecord, "Atomarer Abschluss erzeugte keine Behandlungsdokumentation");
        assertEqual(result.treatmentRecord.internalDocumentation, "PRIVATE-INTERNAL-ÄÖÜ", "Interner Text wurde nicht getrimmt");
        assertEqual(result.treatmentRecord.customerCareAdvice, "PRIVATE-CARE-Hinweis", "Pflegehinweis wurde nicht getrimmt");
        assertEqual(result.treatmentRecord.receiptId, result.receipt.id, "Belegreferenz fehlt");
        assertEqual(result.treatmentRecord.receiptNumber, result.receipt.number, "Belegnummernsnapshot fehlt");
        assertEqual(result.treatmentRecord.customerId, "customer-anna", "Kundenreferenz fehlt");
        assertEqual(result.treatmentRecord.businessAreaId, "hair", "Geschäftsbereichsreferenz fehlt");
        assertEqual(result.treatmentRecord.performedAt, result.receipt.completedAt, "Behandlungszeitpunkt weicht vom Belegabschluss ab");
        assertDeepEqual(result.treatmentRecord.customerSnapshot, result.receipt.customerSnapshot, "Kundensnapshot stammt nicht aus dem Beleg");
        assertDeepEqual(result.treatmentRecord.businessAreaSnapshot, result.receipt.businessAreaSnapshot, "Bereichssnapshot stammt nicht aus dem Beleg");
        assert(!JSON.stringify(result.receipt).includes("PRIVATE-INTERNAL") && !JSON.stringify(result.receipt).includes("PRIVATE-CARE"), "Interne Texte gelangten in den Beleg");
        client.closeDatabase();
        const reloaded = await client.readTreatmentRecords();
        assertEqual(reloaded.treatmentRecords.length, 1, "Reload verlor die Behandlungsdokumentation");
        assertDeepEqual(reloaded.treatmentRecords[0], result.treatmentRecord, "Reload veränderte den historischen Snapshot");
      } },
      { name: "PODOLOGY-003: Dokumentation und Pflegehinweis funktionieren getrennt bis zu ihren exakten Grenzen", run: async () => {
        const client = context.makeClient("treatment-separate-fields");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        const internalText = `PRIVATE-INTERNAL-LIMIT-${"i".repeat(3977)}`;
        const careText = `PRIVATE-CARE-LIMIT-${"p".repeat(281)}`;
        assertEqual(internalText.length, 4000, "Interner Grenztest besitzt falsche Länge");
        assertEqual(careText.length, 300, "Pflegehinweis-Grenztest besitzt falsche Länge");
        const internalOnly = await commitTreatment(client, "treatment-internal-only", {
          internalDocumentation: internalText,
          customerCareAdvice: ""
        });
        const careOnly = await commitTreatment(client, "treatment-care-only", {
          internalDocumentation: "",
          customerCareAdvice: careText
        });
        assertEqual(internalOnly.treatmentRecord.internalDocumentation.length, 4000, "Interner Text wurde gekürzt");
        assertEqual(internalOnly.treatmentRecord.customerCareAdvice, "", "Interner Datensatz erhielt einen Pflegehinweis");
        assertEqual(careOnly.treatmentRecord.internalDocumentation, "", "Pflegedatensatz erhielt interne Dokumentation");
        assertEqual(careOnly.treatmentRecord.customerCareAdvice.length, 300, "Pflegehinweis wurde gekürzt");
        assertEqual((await client.readTreatmentRecords()).treatmentRecords.length, 2, "Getrennte Eingaben erzeugten nicht genau zwei Datensätze");
      } },
      { name: "PODOLOGY-003: Dokumentation mit Rezept speichert nur die optionale Referenz und den unveränderlichen Zuordnungssnapshot", run: async () => {
        const client = context.makeClient("treatment-prescription");
        const prescription = prescriptionFixture(client.tenantId, {
          treatmentText: "Testhaarschnitt", catalogItemId: "service-cut", prescribedUnits: 2
        });
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId, { prescriptions: [prescription] }));
        const result = await commitTreatment(client, "treatment-prescription-receipt", {
          internalDocumentation: "PRIVATE-WITH-PRESCRIPTION",
          customerCareAdvice: ""
        }, prescription);
        assertEqual(result.treatmentRecord.prescriptionId, prescription.id, "Rezeptreferenz fehlt");
        assertDeepEqual(result.treatmentRecord.prescriptionSnapshot, result.receipt.prescriptionAssignment, "Rezeptsnapshot ist nicht identisch zur Belegzuordnung");
        assert(!hasOwn(result.treatmentRecord.prescriptionSnapshot, "internalNote"), "Interne Rezeptnotiz gelangte in den Behandlungssnapshot");
        assertEqual(api.prescriptionUsage((await client.readPrescriptions()).prescriptions[0], (await client.readReceipts()).receipts).usedUnits, 1,
          "Atomarer Abschluss verbrauchte nicht genau eine Rezepteinheit");
      } },
      { name: "PODOLOGY-003: Ein normaler Gutschein-Einlösungsbeleg schreibt die Behandlung im selben atomaren Abschluss", run: async () => {
        const client = context.makeClient("treatment-voucher-redemption");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        await seedBusinessRecordForTest(client, "receipts", receiptsRecordFixture(client.tenantId));
        await seedBusinessRecordForTest(client, "vouchers", vouchersRecordFixture(client.tenantId));
        const settings = await client.readSettings();
        const receipts = await client.readReceipts();
        const vouchers = await client.readVouchers();
        const receipt = receiptDraftFixture("treatment-voucher-receipt", {
          voucherReference: "vch_existing", total: 30, originalTotal: 30, paymentMethod: "Gutschein",
          items: [{ title: "Testleistung", quantity: 1, unitPrice: 30, total: 30, taxRate: 19, netTotal: 25.21, taxAmount: 4.79 }],
          netTotal: 25.21, taxTotal: 4.79, taxGroups: [{ rate: 19, net: 25.21, tax: 4.79, gross: 30 }]
        });
        const result = await client.commitVoucherRedemption(receipt, {
          voucherReference: "vch_existing", amountCents: 3000, occurredAt: "2030-01-06T10:00:00.000Z",
          date: "06.01.2030", time: "11:00"
        }, settings, receipts, vouchers, null, {
          internalDocumentation: "PRIVATE-VOUCHER-TREATMENT", customerCareAdvice: "PRIVATE-VOUCHER-CARE"
        });
        assert(result.created && result.treatmentRecord, "Gutscheineinlösung erzeugte keinen atomaren Behandlungsdatensatz");
        assertEqual(result.treatmentRecord.receiptId, result.receipt.id, "Gutscheinbeleg und Behandlung sind nicht verknüpft");
        assertEqual((await client.readTreatmentRecords()).treatmentRecords.length, 1, "Gutscheineinlösung erzeugte nicht genau einen Datensatz");
      } },
      { name: "PODOLOGY-003: Leere Eingaben erzeugen keinen Datensatz; Grenzen, Kunde und Capability werden fail closed geprüft", run: async () => {
        const client = context.makeClient("treatment-validation");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        const empty = await commitTreatment(client, "treatment-empty", { internalDocumentation: "  ", customerCareAdvice: "\n" });
        assertEqual(empty.treatmentRecord, null, "Leere Eingabe erzeugte Behandlungsdaten");
        assertEqual((await client.readTreatmentRecords()).treatmentRecords.length, 0, "Leere Eingabe wurde persistiert");

        for (const [id, input] of [
          ["treatment-internal-too-long", { internalDocumentation: "x".repeat(4001), customerCareAdvice: "" }],
          ["treatment-care-too-long", { internalDocumentation: "", customerCareAdvice: "x".repeat(301) }]
        ]) {
          const beforeSettings = await client.readSettings();
          const beforeReceipts = await client.readReceipts();
          await assertRejects(() => client.commitReceipt(receiptDraftFixture(id), beforeSettings, beforeReceipts, null, input),
            "TREATMENT_RECORD_CONTENT_INVALID", id);
          assertEqual((await client.readReceipts()).receipts.length, 1, "Ungültige Behandlung erzeugte einen Beleg");
          assertEqual((await client.readSettings()).receiptSettings.nextNumber, beforeSettings.receiptSettings.nextNumber,
            "Ungültige Behandlung verbrauchte eine Belegnummer");
        }

        const noCustomerDraft = receiptDraftFixture("treatment-no-customer", { customerId: null, customerSnapshot: null });
        const currentSettings = await client.readSettings();
        const currentReceipts = await client.readReceipts();
        await assertRejects(() => client.commitReceipt(noCustomerDraft, currentSettings, currentReceipts, null,
          { internalDocumentation: "Nicht speichern", customerCareAdvice: "" }), "TREATMENT_DOCUMENTATION_DISABLED", "Behandlung ohne Kunde");
        const inactiveCustomers = await client.readCustomers();
        inactiveCustomers.customers.find(customer => customer.id === "customer-anna").active = false;
        await client.writeCustomers(inactiveCustomers);
        const inactiveCustomerSettings = await client.readSettings();
        const inactiveCustomerReceipts = await client.readReceipts();
        await assertRejects(() => client.commitReceipt(receiptDraftFixture("treatment-inactive-customer"), inactiveCustomerSettings, inactiveCustomerReceipts, null,
          { internalDocumentation: "Nicht speichern", customerCareAdvice: "" }), "TREATMENT_DOCUMENTATION_DISABLED", "Behandlung bei deaktiviertem Kunden");
        inactiveCustomers.customers.find(customer => customer.id === "customer-anna").active = true;
        await client.writeCustomers(inactiveCustomers);
        const disabledSettings = await client.readSettings();
        disabledSettings.businessAreas[0].features.prescriptionDocumentation = false;
        await client.writeSettings(disabledSettings);
        const settingsAfterDisable = await client.readSettings();
        const receiptsAfterDisable = await client.readReceipts();
        await assertRejects(() => client.commitReceipt(receiptDraftFixture("treatment-disabled"), settingsAfterDisable, receiptsAfterDisable, null,
          { internalDocumentation: "Nicht speichern", customerCareAdvice: "" }), "TREATMENT_DOCUMENTATION_DISABLED", "Behandlung bei deaktivierter Capability");
        assertEqual((await client.readTreatmentRecords()).treatmentRecords.length, 0, "Abgewiesene Eingaben wurden gespeichert");
      } },
      { name: "PODOLOGY-003: Mehrfachaufruf ist idempotent, abgeschlossene Dokumentation unveränderlich", run: async () => {
        const client = context.makeClient("treatment-idempotent");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        const settings = await client.readSettings();
        const seed = await client.readReceipts();
        const draft = receiptDraftFixture("treatment-idempotent-receipt");
        const input = { internalDocumentation: "PRIVATE-IDEMPOTENT", customerCareAdvice: "Pflege" };
        const first = await client.commitReceipt(draft, settings, seed, null, input);
        const repeated = await client.commitReceipt(draft, settings, seed, null, input);
        assertEqual(repeated.created, false, "Mehrfachaufruf erzeugte einen zweiten Beleg");
        assertEqual((await client.readTreatmentRecords()).treatmentRecords.length, 1, "Mehrfachaufruf erzeugte eine zweite Dokumentation");
        await assertRejects(() => client.commitReceipt(draft, settings, seed, null,
          { ...input, internalDocumentation: "PRIVATE-CHANGED" }), "TREATMENT_RECORD_IMMUTABLE", "Nachträgliches Überschreiben");
        assertDeepEqual((await client.readTreatmentRecords()).treatmentRecords[0], first.treatmentRecord, "Fehlversuch veränderte die Dokumentation");
      } },
      { name: "PODOLOGY-003: Defekter Behandlungsstore bricht den gesamten Abschluss ohne Beleg, Nummer oder Teilstand ab", run: async () => {
        const client = context.makeClient("treatment-write-failure");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        const settings = await client.readSettings();
        const receipts = await client.readReceipts();
        await writeRawTreatmentRecord(client, { ...api.emptyTreatmentRecordsRecord(client.tenantId), treatmentRecords: null });
        await assertRejects(() => client.commitReceipt(receiptDraftFixture("treatment-failed"), settings, receipts, null,
          { internalDocumentation: "PRIVATE-FAIL", customerCareAdvice: "" }), "TREATMENT_RECORDS_RECORD_INVALID", "Defekter Store");
        assertEqual((await client.readReceipts()).receipts.length, 0, "Abbruch hinterließ einen Beleg");
        assertEqual((await client.readSettings()).receiptSettings.nextNumber, settings.receiptSettings.nextNumber, "Abbruch verbrauchte eine Nummer");
      } },
      { name: "PODOLOGY-003: Storno, Gutschrift, Kunden- und Capability-Deaktivierung lassen den historischen Datensatz lesbar und bytegleich", run: async () => {
        const client = context.makeClient("treatment-lifecycle");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        const committed = await commitTreatment(client, "treatment-lifecycle-receipt", {
          internalDocumentation: "PRIVATE-LIFECYCLE", customerCareAdvice: "Pflegehinweis"
        });
        const historical = clone(committed.treatmentRecord);
        const credit = await client.commitReceiptCorrection(committed.receipt.id, {
          id: "treatment-credit", type: "credit", total: -10,
          reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }],
          items: [{ title: "Kulanz", quantity: 1, unitPrice: -10, total: -10 }],
          completedAt: "2030-01-06T09:00:00.000Z", isFull: false
        }, committed.receiptsRecord);
        assertDeepEqual((await client.readTreatmentRecords()).treatmentRecords[0], historical, "Gutschrift veränderte Behandlungssnapshot");
        await assertRejects(() => client.commitReceiptCorrection(committed.receipt.id, {
          id: "treatment-cancellation", type: "cancellation", total: -39,
          items: committed.receipt.items.map(item => ({ ...item, unitPrice: -39, total: -39 })),
          completedAt: "2030-01-06T10:00:00.000Z"
        }, credit.record), "RECEIPT_NOT_CORRECTABLE", "Vollstorno nach Teilkorrektur darf keine Behandlung verändern");
        const customers = await client.readCustomers();
        customers.customers.find(customer => customer.id === historical.customerId).active = false;
        await client.writeCustomers(customers);
        const settings = await client.readSettings();
        const historicalArea = settings.businessAreas.find(area => area.id === historical.businessAreaId);
        historicalArea.features.prescriptionDocumentation = false;
        historicalArea.active = false;
        historicalArea.isDefault = false;
        settings.businessAreas.find(area => area.id === "coaching").isDefault = true;
        await client.writeSettings(settings);
        assertDeepEqual((await client.readTreatmentRecords()).treatmentRecords[0], historical,
          "Lebenszyklus oder Deaktivierung veränderte bzw. versteckte die Historie");
      } },
      { name: "PODOLOGY-003: Bereichsvorlagen bleiben nach Zweck getrennt, archiviert erhalten und strikt validiert", run: async () => {
        const client = context.makeClient("treatment-templates");
        const templates = [
          treatmentTemplateFixture(),
          treatmentTemplateFixture({ id: "treatment-template-care", purpose: "customer-care", title: "Pflege zuhause", text: "PRIVATE-TEMPLATE-CARE" }),
          treatmentTemplateFixture({ id: "treatment-template-archived", active: false, title: "Archiviert", text: "PRIVATE-TEMPLATE-ARCHIVE" })
        ];
        const snapshot = treatmentSnapshot(client.tenantId, { templates });
        await client.restoreTenantSnapshot(snapshot);
        let stored = await client.readSettings();
        assertDeepEqual(stored.treatmentTemplates, templates, "Vorlagen wurden nicht vollständig gespeichert");
        const historical = (await commitTreatment(client, "treatment-template-snapshot", {
          internalDocumentation: "PRIVATE-TEMPLATE-CUSTOMIZED", customerCareAdvice: ""
        })).treatmentRecord;
        stored = await client.readSettings();
        stored.treatmentTemplates[0].text = "PRIVATE-TEMPLATE-LATER-CHANGED";
        stored.treatmentTemplates[0].updatedAt = "2030-02-01T10:00:00.000Z";
        await client.writeSettings(stored);
        assertDeepEqual((await client.readTreatmentRecords()).treatmentRecords[0], historical,
          "Spätere Vorlagenänderung veränderte den tatsächlich gespeicherten Textsnapshot");
        stored = await client.readSettings();
        const templatesAfterEdit = clone(stored.treatmentTemplates);
        stored.businessAreas[0].features.prescriptionDocumentation = false;
        await client.writeSettings(stored);
        assertDeepEqual((await client.readSettings()).treatmentTemplates, templatesAfterEdit, "Deaktivierung löschte bestehende Vorlagen");
        for (const [overrides, code] of [
          [{ purpose: "diagnosis" }, "TREATMENT_TEMPLATE_PURPOSE_INVALID"],
          [{ businessAreaId: "missing" }, "TREATMENT_TEMPLATE_AREA_MISSING"],
          [{ title: "" }, "TREATMENT_TEMPLATE_CONTENT_INVALID"],
          [{ text: "x".repeat(4001) }, "TREATMENT_TEMPLATE_CONTENT_INVALID"],
          [{ purpose: "customer-care", text: "x".repeat(301) }, "TREATMENT_TEMPLATE_CONTENT_INVALID"]
        ]) assertThrows(() => api.normalizeTreatmentTemplates([treatmentTemplateFixture(overrides)], snapshot.stores.settings.businessAreas), code, code);
        assertThrows(() => api.normalizeTreatmentTemplates([templates[0], clone(templates[0])], snapshot.stores.settings.businessAreas),
          "TREATMENT_TEMPLATE_ID_DUPLICATE", "Doppelte Vorlagen-ID");
      } },
      { name: "PODOLOGY-003: Vollbackup, Restore, Altbackup-Kompatibilität und atomarer Sieben-Store-Rollback sind deterministisch", run: async () => {
        const client = context.makeClient("treatment-backup");
        const templates = [treatmentTemplateFixture(), treatmentTemplateFixture({ id: "care", purpose: "customer-care", title: "Pflege", text: "PRIVATE-BACKUP-CARE" })];
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId, { templates }));
        await commitTreatment(client, "treatment-backup-receipt", { internalDocumentation: "PRIVATE-BACKUP-INTERNAL", customerCareAdvice: "PRIVATE-BACKUP-ADVICE" });
        const exported = await client.exportTenantSnapshot();
        const encrypted = await backupApi.encryptTenantSnapshot(exported, "Sicherer Behandlungsbackup Testsatz 2030");
        assert(!encrypted.includes("PRIVATE-BACKUP"), "Verschlüsseltes Backup enthält Klartext");
        const decrypted = await backupApi.decryptTenantSnapshot(encrypted, "Sicherer Behandlungsbackup Testsatz 2030");
        await client.restoreTenantSnapshot(decrypted);
        assertDeepEqual(await client.readTreatmentRecords(), exported.stores.treatmentRecords, "Backup/Restore verlor Behandlungsdaten");
        assertDeepEqual((await client.readSettings()).treatmentTemplates, templates, "Backup/Restore verlor Vorlagen");

        const legacy = clone(exported);
        legacy.appDataSchemaVersion = 7;
        delete legacy.stores.treatmentRecords;
        await assertRejects(() => client.restoreTenantSnapshot(legacy), "RESTORE_DATA_LOSS", "Schema-7-Restore entfernte vorhandene Behandlungsdaten");
        const legacyDatabase = createDatabaseName();
        const empty = api.createSettingsPersistence({ databaseName: legacyDatabase, tenantId: client.tenantId });
        try {
          await empty.restoreTenantSnapshot(legacy);
          assertEqual((await empty.readTreatmentRecords()).treatmentRecords.length, 0, "Schema-7-Restore auf leerem Ziel erfand Behandlungsdaten");
        } finally { empty.closeDatabase(); await deleteTestDatabase(legacyDatabase); }
        const incomplete = clone(exported);
        delete incomplete.stores.treatmentRecords;
        assertThrows(() => api.validateTenantSnapshot(incomplete, client.tenantId), "BACKUP_INCOMPLETE", "Schema 8 ohne Behandlungstore");

        await client.restoreTenantSnapshot(exported);
        const before = await client.exportTenantSnapshot();
        const changed = clone(before);
        changed.stores.settings.company.name = "NEVER-COMMIT";
        changed.stores.customers.customers[0].lastName = "NEVER-COMMIT";
        await assertRejects(() => client.restoreTenantSnapshot(changed, { simulateFailureAfterStore: 6 }),
          "BACKUP_RESTORE_TEST_ABORT", "Abbruch nach siebtem Store");
        assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Abbruch hinterließ Teilrestore");
      } },
      { name: "PODOLOGY-003: Referenzen und Eindeutigkeit werden im Backup vor jedem Restore fail closed validiert", run: async () => {
        const client = context.makeClient("treatment-references");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId, { prescriptions: [prescriptionFixture(client.tenantId, {
          treatmentText: "Testhaarschnitt", catalogItemId: "service-cut"
        })] }));
        const prescription = (await client.readPrescriptions()).prescriptions[0];
        await commitTreatment(client, "treatment-reference-receipt", { internalDocumentation: "PRIVATE-REF", customerCareAdvice: "" }, prescription);
        const valid = await client.exportTenantSnapshot();
        for (const [field, value] of [["customerId", "missing"], ["businessAreaId", "missing"], ["receiptId", "missing"], ["userId", "missing"], ["prescriptionId", "missing"]]) {
          const invalid = clone(valid);
          invalid.stores.treatmentRecords.treatmentRecords[0][field] = value;
          assertThrows(() => api.validateTenantSnapshot(invalid, client.tenantId), "TREATMENT_RECORD_REFERENCE_INVALID", field);
        }
        const duplicate = clone(valid);
        duplicate.stores.treatmentRecords.treatmentRecords.push({ ...clone(duplicate.stores.treatmentRecords.treatmentRecords[0]), id: "treatment-duplicate" });
        assertThrows(() => api.validateTenantSnapshot(duplicate, client.tenantId), "TREATMENT_RECORD_DUPLICATE", "Doppelte Belegreferenz");
      } },
      { name: "PODOLOGY-004: Kundendokumentprojektion gibt ausschließlich historisches Rezeptdatum und Pflegehinweis frei", run: async () => {
        const receipt = receiptDocumentFixture({
          id: "receipt-podology-document",
          number: "2030-000151",
          prescriptionAssignment: {
            formatVersion: 1,
            prescriptionId: "prescription-document-private",
            prescribedOn: "2026-08-31",
            treatmentText: "PRIVATE-PRESCRIPTION-TEXT",
            units: 1,
            prescribedUnits: 3,
            overrunConfirmed: false
          }
        });
        const treatment = {
          receiptId: receipt.id,
          receiptNumber: receipt.number,
          customerCareAdvice: "Zweimal wöchentlich Fußbad und Zehenzwischenräume trocken halten.",
          internalDocumentation: "PRIVATE-INTERNAL-DOCUMENTATION"
        };
        const customerModel = documentApi.createReceiptDocumentModel(receipt, {
          ...documentOptions(), outputMode: "customer", treatmentRecord: treatment
        });
        assertEqual(customerModel.prescriptionDate, "31.08.2026", "Historisches Rezeptdatum fehlt oder ist nicht deutsch formatiert");
        assertEqual(customerModel.customerCareAdvice, treatment.customerCareAdvice, "Historischer Pflegehinweis fehlt");
        const customerJson = JSON.stringify(customerModel);
        ["PRIVATE-INTERNAL-DOCUMENTATION", "PRIVATE-PRESCRIPTION-TEXT", "prescription-document-private", "prescribedUnits", "overrunConfirmed"].forEach(secret => {
          assert(!customerJson.includes(secret), `Nicht freigegebenes Rezept-/Behandlungsfeld gelangte ins Kundendokument: ${secret}`);
        });
        const markup = documentViewApi.renderReceipt(customerModel, { interactiveQr: false });
        assert(markup.includes("Rezept vom:") && markup.includes("31.08.2026"), "Rezeptdatum fehlt in der internen Belegansicht");
        assert(markup.includes("Pflegehinweis:") && markup.includes("Zweimal wöchentlich"), "Pflegehinweis fehlt in der internen Belegansicht");
        assert(!markup.includes("PRIVATE-"), "Interne Dokumentation gelangte in die interne Kundenbelegansicht");

        const pdf = await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(customerModel));
        const pdfText = visiblePdfText(pdf);
        assert(pdfText.includes("Rezept vom: 31.08.2026"), "Rezeptdatum fehlt im tatsächlich erzeugten Kunden-PDF");
        assert(pdfText.includes("Pflegehinweis:"), "Pflegehinweis fehlt im tatsächlich erzeugten Kunden-PDF");
        assert(!pdfText.includes("PRIVATE-INTERNAL") && !pdfText.includes("PRIVATE-PRESCRIPTION"), "Internes Feld gelangte ins Kunden-PDF");

        const careOnlyReceipt = receiptDocumentFixture({ id: "receipt-care-only", number: "2030-000152" });
        const careOnly = documentApi.createReceiptDocumentModel(careOnlyReceipt, {
          ...documentOptions(), outputMode: "customer",
          treatmentRecord: { receiptId: careOnlyReceipt.id, receiptNumber: careOnlyReceipt.number, customerCareAdvice: "Nur Pflegehinweis", internalDocumentation: "PRIVATE-ONLY" }
        });
        assertEqual(careOnly.prescriptionDate, "", "Beleg ohne Rezept erhielt ein Rezeptdatum");
        assertEqual(careOnly.customerCareAdvice, "Nur Pflegehinweis", "Pflegehinweis ohne Rezept wurde unterdrückt");

        const internalOnly = documentApi.createReceiptDocumentModel(careOnlyReceipt, {
          ...documentOptions(), outputMode: "customer",
          treatmentRecord: { receiptId: careOnlyReceipt.id, receiptNumber: careOnlyReceipt.number, customerCareAdvice: "", internalDocumentation: "PRIVATE-ONLY" }
        });
        assertEqual(internalOnly.customerCareAdvice, "", "Nur interne Dokumentation erzeugte eine Kundenausgabe");

        const restricted = documentApi.createReceiptDocumentModel(receipt, { ...documentOptions(), outputMode: "restricted", treatmentRecord: treatment });
        const taxAdvisor = documentApi.createReceiptDocumentModel(receipt, { ...documentOptions(), outputMode: "tax-advisor", treatmentRecord: treatment });
        for (const model of [restricted, taxAdvisor]) {
          assertEqual(model.prescriptionDate, "", "Eingeschränkter Dokumentmodus enthält ein Rezeptdatum");
          assertEqual(model.customerCareAdvice, "", "Eingeschränkter Dokumentmodus enthält einen Pflegehinweis");
        }

        const correction = documentApi.createReceiptDocumentModel({ ...receipt, id: "credit-podology-document", number: "GS-2030-000151", type: "credit" }, {
          ...documentOptions(), outputMode: "customer",
          treatmentRecord: { ...treatment, receiptId: "credit-podology-document", receiptNumber: "GS-2030-000151" }
        });
        assertEqual(correction.prescriptionDate, "", "Gutschrift wiederholt das Rezeptdatum");
        assertEqual(correction.customerCareAdvice, "", "Gutschrift wiederholt den Pflegehinweis");

        const brokenDate = documentApi.createReceiptDocumentModel({ ...receipt, prescriptionAssignment: { ...receipt.prescriptionAssignment, prescribedOn: "2026-02-31" } }, {
          ...documentOptions(), outputMode: "customer", treatmentRecord: treatment
        });
        assertEqual(brokenDate.prescriptionDate, "", "Ungültiges Snapshotdatum wurde erfunden oder ausgegeben");
        assertThrows(() => documentApi.createReceiptDocumentModel(receipt, { ...documentOptions(), outputMode: "public" }), "DOCUMENT_OUTPUT_MODE_INVALID", "Unbekannter Dokumentmodus");
        assertThrows(() => documentApi.createReceiptDocumentModel(receipt, {
          ...documentOptions(), outputMode: "customer", treatmentRecord: { ...treatment, receiptId: "wrong-receipt" }
        }), "DOCUMENT_TREATMENT_INVALID", "Falsch zugeordneter Pflegehinweis");
      } },
      { name: "PODOLOGY-004: Zentraler PDF-Textumbruch zerlegt auch das erste überlange Einzelwort verlustfrei", run: async () => {
        const font = {
          encodeText() { return {}; },
          widthOfTextAtSize(value, size) { return Array.from(value).length * size; }
        };
        const cases = [
          "Kurzer Pflegehinweis mit mehreren Sätzen. Alles bleibt lesbar.",
          "x".repeat(300),
          "SehrLangesErstesEinzelwortOhneTrennmoeglichkeitUndOhneLeerzeichen",
          "https://beispiel.invalid/pflege/hinweis?abschnitt=sehr-langer-wert",
          "Hornhaut-Pflege-Zehenzwischenräume-trocken-halten",
          "ÄÖÜ äöü ß Fußpflege Übergröße",
          "Zehenpflege 👣 Unicode bleibt deterministisch",
          "Erster Satz. Zweiter kurzer Satz. Dritter kurzer Satz."
        ];
        cases.forEach((source, index) => {
          const lines = documentApi.wrapText(font, source, 1, 20);
          assert(lines.length > 0, `Textfall ${index + 1} erzeugte keine Zeile`);
          assert(lines.every(line => font.widthOfTextAtSize(line, 1) <= 20), `Textfall ${index + 1} überschreitet die PDF-Breite`);
          assertEqual(lines.join("").replace(/\s/gu, ""), source.replace(/\s/gu, ""), `Textfall ${index + 1} wurde gekürzt oder verändert`);
        });
        assert(documentApi.wrapText(font, cases[2], 1, 20).length > 1, "Überlanges erstes Einzelwort wurde nicht umgebrochen");
      } },
      { name: "PODOLOGY-004: 300-Zeichen-Pflegehinweis bleibt in HTML und mehrseitigem 80-mm-PDF vollständig", run: async () => {
        const customerCareAdvice = `START ${"x".repeat(289)} ENDE`;
        assertEqual(customerCareAdvice.length, 300, "Layoutfixture besitzt nicht exakt 300 Zeichen");
        const items = Array.from({ length: 35 }, (_, index) => ({
          id: `podology-layout-${index}`,
          title: `Ausführliche Fußpflege mit Umlaut ÄÖÜ Nummer ${index + 1}`,
          type: "service",
          quantity: 1,
          originalUnitPrice: 10,
          unitPrice: 10,
          total: 10,
          netTotal: 8.4,
          taxAmount: 1.6,
          taxRate: 19
        }));
        const receipt = receiptDocumentFixture({
          id: "receipt-podology-layout",
          number: "2030-000153",
          customerSnapshot: {
            id: "customer-anna",
            name: "Anna Maria Mustermann mit einem ungewöhnlich langen Kundennamen",
            street: "Sehr lange Beispielstraße 123",
            zip: "93047",
            city: "Regensburg"
          },
          brandingSnapshot: { logoMode: "custom", visibleName: "Podologie Änne", logo: { assetId: "business-logo-hair", source: "business-area", label: "Bereichslogo" } },
          prescriptionAssignment: { prescriptionId: "prescription-layout", prescribedOn: "2026-08-31" },
          items,
          originalTotal: 350,
          netTotal: 294,
          taxTotal: 56,
          total: 350,
          taxGroups: [{ rate: 19, net: 294, tax: 56, gross: 350 }]
        });
        const model = documentApi.createReceiptDocumentModel(receipt, {
          ...documentOptions(), outputMode: "customer",
          treatmentRecord: { receiptId: receipt.id, receiptNumber: receipt.number, customerCareAdvice, internalDocumentation: "LAYOUT-INTERNAL-SECRET" }
        });
        const markup = documentViewApi.renderReceipt(model, { interactiveQr: false });
        assert(markup.includes(customerCareAdvice), "HTML kürzt den 300-Zeichen-Pflegehinweis");
        assert(!markup.includes("LAYOUT-INTERNAL-SECRET"), "HTML enthält interne Dokumentation");

        const measure = width => new Promise((resolve, reject) => {
          const frame = document.createElement("iframe");
          const timeout = window.setTimeout(() => { frame.remove(); reject(new Error(`PODOLOGY-004-Layout ${width}px Timeout`)); }, 8000);
          frame.title = `PODOLOGY-004 Kundendokument ${width} Pixel`;
          frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:900px;border:0`;
          frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../styles.css"><style>body{margin:0;padding:8px;background:#eef3f1}</style></head><body>${markup}</body></html>`;
          frame.addEventListener("load", () => window.requestAnimationFrame(() => {
            try {
              const root = frame.contentDocument.documentElement;
              const supplement = frame.contentDocument.querySelector(".receipt-paper-customer-supplements");
              const result = {
                viewportWidth: frame.contentWindow.innerWidth,
                scrollWidth: root.scrollWidth,
                clientWidth: root.clientWidth,
                overflowWrap: frame.contentWindow.getComputedStyle(supplement).overflowWrap,
                text: supplement.textContent
              };
              window.clearTimeout(timeout);
              frame.remove();
              resolve(result);
            } catch (error) {
              window.clearTimeout(timeout);
              frame.remove();
              reject(error);
            }
          }), { once: true });
          document.body.append(frame);
        });
        for (const width of [320, 360, 390, 411]) {
          const layout = await measure(width);
          assertEqual(layout.viewportWidth, width, `Falscher Dokumentviewport bei ${width} px`);
          assert(layout.scrollWidth <= layout.clientWidth, `Kundendokument läuft bei ${width} px horizontal über`);
          assertEqual(layout.overflowWrap, "anywhere", `Pflegehinweis wird bei ${width} px nicht robust umgebrochen`);
          assert(layout.text.includes("START") && layout.text.includes("ENDE"), `Pflegehinweis ist bei ${width} px unvollständig`);
        }

        const pdf = await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(model));
        assert(pdf.getPageCount() > 1, "Langer 80-mm-Kundenbeleg wurde nicht sauber umgebrochen");
        pdf.getPages().forEach(page => assert(Math.abs(page.getWidth() - 226.77) < 0.02, "PDF-Seite besitzt nicht 80-mm-Breite"));
        const text = visiblePdfText(pdf);
        assert(text.includes("Rezept vom: 31.08.2026"), "Mehrseitiges PDF verlor das Rezeptdatum");
        assert(text.includes("Pflegehinweis: START") && text.includes("ENDE"), "Mehrseitiges PDF verlor den Pflegehinweis");
        assert(text.includes("Digitaler Beleg"), "Mehrseitiges PDF verlor den QR-Abschluss");
        assert(!text.includes("LAYOUT-INTERNAL-SECRET"), "Mehrseitiges PDF enthält interne Dokumentation");
      } },
      { name: "PODOLOGY-004: Public-Projektion und Steuerberater-PDF bleiben medizinisch restriktiv", run: async () => {
        const client = context.makeClient("podology-document-privacy");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId, { prescriptions: [prescriptionFixture(client.tenantId)] }));
        const prescription = (await client.readPrescriptions()).prescriptions[0];
        const committed = await commitTreatment(client, "podology-document-private-receipt", {
          internalDocumentation: "PODOLOGY004-INTERNAL-MARKER",
          customerCareAdvice: "PODOLOGY004-CARE-MARKER"
        }, prescription);
        const exportedSnapshot = await client.exportTenantSnapshot();
        const receipt = committed.receipt;
        const customerModel = documentApi.createReceiptDocumentModel(receipt, {
          ...documentOptions(), outputMode: "customer", treatmentRecord: committed.treatmentRecord
        });
        const publicProjection = JSON.stringify(publicDocumentApi.projectDocument(customerModel));
        const publicBundle = await publicDocumentApi.createPublicBundle(customerModel, { baseUrl: "https://app.example.invalid/", qrService: qrApi });
        const publicDecoded = JSON.stringify(await publicDocumentApi.decodePublicLink(publicBundle.link, { qrService: qrApi }));
        ["31.08.2026", "PODOLOGY004-CARE-MARKER", "PODOLOGY004-INTERNAL-MARKER", "prescription-one", "prescriptionDate", "customerCareAdvice"].forEach(secret => {
          assert(!publicProjection.includes(secret), `Public-Projektion enthält medizinischen Marker: ${secret}`);
          assert(!publicDecoded.includes(secret), `Public-Link/Public Viewer enthält medizinischen Marker: ${secret}`);
          assert(!publicBundle.link.includes(secret), `QR-Link enthält medizinischen Klartext: ${secret}`);
        });

        const packageResult = await exportPackageApi.createTaxAdvisorPackage(exportedSnapshot, {
          periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "all",
          generatedAt: "2030-02-01T12:34:00.000Z"
        });
        const archive = await globalThis.JSZip.loadAsync(await packageResult.packageFile.content.arrayBuffer(), { checkCRC32: true });
        for (const [path, file] of Object.entries(archive.files)) {
          if (file.dir) continue;
          const bytes = await file.async("uint8array");
          if (path.endsWith(".pdf")) {
            const text = visiblePdfText(await globalThis.PDFLib.PDFDocument.load(bytes));
            assert(!text.includes("Rezept vom:") && !text.includes("Pflegehinweis:"), `Steuerberater-PDF ${path} enthält medizinische Zusatzfelder`);
          } else {
            const text = new TextDecoder().decode(bytes);
            ["PODOLOGY004-CARE-MARKER", "PODOLOGY004-INTERNAL-MARKER", "31.08.2026"].forEach(secret => {
              assert(!text.includes(secret), `Steuerberaterdatei ${path} enthält medizinischen Marker: ${secret}`);
            });
          }
        }
        for (const exportType of ["own-data", "tax-advisor"]) {
          const exported = exportApi.createExportFiles(exportedSnapshot, {
            exportType, includeCustomers: true, periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "all"
          });
          const serialized = JSON.stringify(exported);
          assert(!serialized.includes("PODOLOGY004-CARE-MARKER") && !serialized.includes("PODOLOGY004-INTERNAL-MARKER"), `${exportType} enthält Behandlungsmarker`);
        }
        assert(!JSON.stringify(api.diagnoseTenantSnapshot(exportedSnapshot, client.tenantId)).includes("PODOLOGY004-"), "Diagnose enthält Behandlungsmarker");
      } },
      { name: "PODOLOGY-004: Backup/Restore rekonstruiert dasselbe historische Kundendokument ohne Liveauflösung", run: async () => {
        const client = context.makeClient("podology-document-restore");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId, {
          prescriptions: [prescriptionFixture(client.tenantId)],
          templates: [treatmentTemplateFixture({ id: "care-restore", purpose: "customer-care", title: "Pflege", text: "Ursprüngliche Vorlage" })]
        }));
        const prescription = (await client.readPrescriptions()).prescriptions[0];
        const committed = await commitTreatment(client, "podology-document-restore-receipt", {
          internalDocumentation: "RESTORE-INTERNAL-MARKER",
          customerCareAdvice: "Historischer Pflegehinweis nach Restore"
        }, prescription);
        const beforeModel = documentApi.createReceiptDocumentModel(committed.receipt, {
          ...documentOptions(), outputMode: "customer", treatmentRecord: committed.treatmentRecord
        });
        const encrypted = await backupApi.encryptTenantSnapshot(await client.exportTenantSnapshot(), "Sicherer PODOLOGY-004 Restore Testsatz");
        const restoredSnapshot = await backupApi.decryptTenantSnapshot(encrypted, "Sicherer PODOLOGY-004 Restore Testsatz");
        await client.restoreTenantSnapshot(restoredSnapshot);
        const storedPrescription = (await client.readPrescriptions()).prescriptions[0];
        await client.savePrescription({ ...storedPrescription, active: false }, storedPrescription.updatedAt);
        const settings = await client.readSettings();
        settings.treatmentTemplates[0].text = "SPÄTERE-VORLAGE";
        settings.treatmentTemplates[0].updatedAt = "2031-01-01T10:00:00.000Z";
        settings.businessAreas[0].active = false;
        await client.writeSettings(settings);
        const customers = await client.readCustomers();
        customers.customers[0].active = false;
        await client.writeCustomers(customers);
        const restoredReceipt = (await client.readReceipts()).receipts.find(entry => entry.id === committed.receipt.id);
        const restoredTreatment = (await client.readTreatmentRecords()).treatmentRecords.find(entry => entry.receiptId === committed.receipt.id);
        const afterModel = documentApi.createReceiptDocumentModel(restoredReceipt, {
          ...documentOptions(), outputMode: "customer", treatmentRecord: restoredTreatment
        });
        assertEqual(afterModel.prescriptionDate, beforeModel.prescriptionDate, "Restore/Archivierung änderte das historische Rezeptdatum");
        assertEqual(afterModel.customerCareAdvice, beforeModel.customerCareAdvice, "Restore/Vorlagenänderung änderte den historischen Pflegehinweis");
        assert(!JSON.stringify(afterModel).includes("RESTORE-INTERNAL-MARKER"), "Interne Dokumentation gelangte nach Restore ins Kundendokument");
      } },
      { name: "PODOLOGY-003: Diagnose, Steuer-/Eigene-Daten-Export, ZIP, PDF und Public Viewer geben keine Behandlungsdaten aus", run: async () => {
        const client = context.makeClient("treatment-privacy");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        await commitTreatment(client, "treatment-privacy-receipt", {
          internalDocumentation: "PRIVATE-TREATMENT-EXPORT-ÄÖÜ",
          customerCareAdvice: "PRIVATE-CARE-EXPORT"
        });
        const snapshot = await client.exportTenantSnapshot();
        const before = clone(snapshot);
        const diagnostic = api.diagnoseTenantSnapshot(snapshot, client.tenantId);
        assertEqual(diagnostic.status, "consistent", "Konsistenter Bestand abgelehnt");
        assert(!JSON.stringify(diagnostic).includes("PRIVATE-"), "Diagnose verrät Behandlungsdaten");
        for (const exportType of ["own-data", "tax-advisor"]) {
          const exported = exportApi.createExportFiles(snapshot, {
            exportType, includeCustomers: true, periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "all"
          });
          assert(!JSON.stringify(exported).includes("PRIVATE-"), `${exportType} verrät Behandlungsdaten`);
          assert(!exported.files.some(file => /Behandlung|Pflege|treatment/i.test(file.name)), "Export erzeugte interne Fachdatei");
        }
        const packageResult = await exportPackageApi.createTaxAdvisorPackage(snapshot, {
          periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "all",
          generatedAt: "2030-02-01T12:34:00.000Z"
        });
        const archive = await globalThis.JSZip.loadAsync(await packageResult.packageFile.content.arrayBuffer(), { checkCRC32: true });
        for (const [path, file] of Object.entries(archive.files)) {
          assert(!/Behandlung|Pflege|treatment/i.test(path), "ZIP-Pfad verrät Behandlungsdaten");
          if (!file.dir) assert(!new TextDecoder().decode(await file.async("uint8array")).includes("PRIVATE-"), `ZIP-Eintrag ${path} verrät Behandlungsdaten`);
        }
        for (const receipt of snapshot.stores.receipts.receipts) {
          const model = documentApi.createReceiptDocumentModel(receipt, documentOptions());
          assert(!JSON.stringify(model).includes("PRIVATE-"), "Dokumentmodell enthält Behandlungsdaten");
          assert(!new TextDecoder().decode(await documentApi.createPdfBytes(model)).includes("PRIVATE-"), "PDF enthält Behandlungsdaten");
          const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/", qrService: qrApi });
          assert(!JSON.stringify(await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi })).includes("PRIVATE-"), "Public Viewer enthält Behandlungsdaten");
        }
        assertDeepEqual(snapshot, before, "Projektion veränderte den Snapshot");
      } },
      { name: "PODOLOGY-003: Vorlagen-UI legt getrennte Zwecke an, bearbeitet, archiviert und reaktiviert ohne horizontalen Überlauf", run: async () => {
        const index = await (await fetch("../index.html", { cache: "no-store" })).text();
        const client = context.makeClient("treatment-template-ui");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        const frame = document.createElement("iframe");
        frame.title = "Behandlungsvorlagen 320 px";
        frame.style.cssText = "position:fixed;left:-2000px;top:0;width:320px;height:807px;border:0";
        setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "settings-business-areas", context.databaseName));
        document.body.append(frame);
        const waitFor = async predicate => {
          for (let index = 0; index < 200; index += 1) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); }
          throw new Error(`Vorlagenoberfläche wurde nicht rechtzeitig bereit: ${predicate.toString()}`);
        };
        try {
          const doc = () => frame.contentDocument;
          const click = selector => { const element = doc().querySelector(selector); assert(element, `Vorlagen-UI fehlt: ${selector}`); element.click(); };
          const fill = (selector, value) => {
            const element = doc().querySelector(selector); assert(element, `Vorlagenfeld fehlt: ${selector}`);
            element.value = value; element.dispatchEvent(new frame.contentWindow.Event("input", { bubbles: true }));
          };
          const noOverflow = () => assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, "Vorlagen-UI hat horizontalen Überlauf bei 320 px");
          await waitFor(() => {
            const button = doc()?.querySelector('[data-new-treatment-template="hair"][data-treatment-template-purpose="internal-documentation"]');
            return button && !button.disabled;
          });
          const activeTemplateBox = doc().querySelector('[data-business-area-id="hair"] .treatment-template-settings');
          const disabledTemplateBox = doc().querySelector('[data-business-area-id="coaching"] .treatment-template-settings');
          assert(activeTemplateBox && disabledTemplateBox, "Vorlagenboxen der Geschäftsbereiche fehlen");
          assertEqual(activeTemplateBox.querySelectorAll(".treatment-template-capability-note").length, 0, "Aktive Capability zeigt einen unnötigen Sperrhinweis");
          assertEqual(disabledTemplateBox.querySelectorAll(".treatment-template-capability-note").length, 1, "Deaktivierte Capability zeigt den gemeinsamen Hinweis nicht genau einmal");
          assert(disabledTemplateBox.querySelector(".treatment-template-capability-note").textContent.includes("Vorhandene Vorlagen bleiben erhalten"), "Gemeinsamer Capability-Hinweis ist unvollständig");
          assert(!doc().body.textContent.includes("Vorlagen bleiben gespeichert und lesbar"), "Alter widersprüchlicher Capability-Hinweis ist noch sichtbar");
          await new Promise(resolve => setTimeout(resolve, 1000));
          const newInternalButton = doc().querySelector('[data-new-treatment-template="hair"][data-treatment-template-purpose="internal-documentation"]');
          let clickObserved = false;
          doc().addEventListener("click", () => { clickObserved = true; }, { once: true });
          newInternalButton.click();
          try {
            await waitFor(() => doc().querySelector("#treatmentTemplateTitle"));
          } catch (error) {
            throw new Error(`Vorlageneditor blieb geschlossen (click=${clickObserved}, disabled=${newInternalButton.disabled}, purpose=${newInternalButton.dataset.treatmentTemplatePurpose}, errors=${JSON.stringify(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS)})`);
          }
          fill("#treatmentTemplateTitle", "Interner Standard");
          fill("#treatmentTemplateText", "PRIVATE-UI-TEMPLATE-INTERNAL");
          click('[data-action="treatment-template-save"]');
          await waitFor(() => doc().querySelector('[data-edit-treatment-template]'));
          let stored = await client.readSettings();
          assertEqual(stored.treatmentTemplates.length, 1, "Interne Vorlage wurde nicht gespeichert");
          assertEqual(stored.treatmentTemplates[0].purpose, "internal-documentation", "Interne Vorlage erhielt falschen Zweck");
          click('[data-edit-treatment-template]');
          await waitFor(() => doc().querySelector("#treatmentTemplateTitle"));
          fill("#treatmentTemplateTitle", "Interner Standard geändert");
          click('[data-action="treatment-template-save"]');
          await waitFor(() => doc().querySelector(".treatment-template-list")?.textContent.includes("geändert"));
          click('[data-toggle-treatment-template]');
          await waitFor(() => doc().querySelector(".treatment-template-list")?.textContent.includes("Archiviert"));
          assertEqual((await client.readSettings()).treatmentTemplates[0].active, false, "Archivierung fehlt");
          click('[data-toggle-treatment-template]');
          for (let attempt = 0; attempt < 160; attempt += 1) {
            if ((await client.readSettings()).treatmentTemplates[0]?.active === true) break;
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          assertEqual((await client.readSettings()).treatmentTemplates[0].active, true, "Reaktivierung fehlt");
          click('[data-new-treatment-template="hair"][data-treatment-template-purpose="customer-care"]');
          try {
            await waitFor(() => doc().querySelector("#treatmentTemplateTitle"));
          } catch (error) {
            throw new Error("Pflegevorlageneditor blieb nach der Reaktivierung geschlossen");
          }
          fill("#treatmentTemplateTitle", "Pflege zuhause");
          fill("#treatmentTemplateText", "PRIVATE-UI-TEMPLATE-CARE");
          click('[data-action="treatment-template-save"]');
          for (let attempt = 0; attempt < 160; attempt += 1) {
            stored = await client.readSettings();
            if (stored.treatmentTemplates.length === 2) break;
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          assertEqual(stored.treatmentTemplates.length, 2, "Pflegevorlage wurde nicht gespeichert");
          assertEqual(stored.treatmentTemplates.filter(entry => entry.purpose === "customer-care").length, 1, "Pflegezweck wurde vermischt");
          noOverflow();
          assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "PODOLOGY-003-Vorlagen-UI-Laufzeitfehler");
        } finally { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); frame.remove(); }
      } },
      { name: "PODOLOGY-005: Vorlagenverwaltung bleibt bei 320/360/390/411 px und großer Ansicht kompakt", run: async () => {
        const index = await (await fetch("../index.html", { cache: "no-store" })).text();
        const waitFor = async predicate => {
          for (let attempt = 0; attempt < 160; attempt += 1) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); }
          throw new Error(`Responsive Vorlagenverwaltung wurde nicht rechtzeitig bereit: ${predicate.toString()}`);
        };
        for (const width of [320, 360, 390, 411, 768]) {
          const client = context.makeClient(`treatment-template-responsive-${width}`);
          await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId, { templates: [
            treatmentTemplateFixture(),
            treatmentTemplateFixture({ id: "responsive-care", purpose: "customer-care", title: "Pflege zuhause", text: "Pflegehinweis" }),
            treatmentTemplateFixture({ id: "responsive-archived", title: "Archivierte Dokumentation", active: false })
          ] }));
          const frame = document.createElement("iframe");
          frame.title = `Vorlagenverwaltung ${width} px`;
          frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
          setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "settings-business-areas", context.databaseName));
          document.body.append(frame);
          try {
            const doc = () => frame.contentDocument;
            await waitFor(() => doc()?.querySelector('[data-business-area-id="hair"] .treatment-template-item'));
            const activeBox = doc().querySelector('[data-business-area-id="hair"] .treatment-template-settings');
            const disabledBox = doc().querySelector('[data-business-area-id="coaching"] .treatment-template-settings');
            assertEqual(activeBox.querySelectorAll(".treatment-template-item").length, 3, "Kompakte Vorlagenkarten fehlen");
            assertEqual(activeBox.querySelectorAll(".treatment-template-capability-note").length, 0, "Aktive Vorlagenbox zeigt Sperrhinweis");
            assertEqual(disabledBox.querySelectorAll(".treatment-template-capability-note").length, 1, "Deaktivierte Vorlagenbox zeigt nicht genau einen gemeinsamen Hinweis");
            assert([...activeBox.querySelectorAll("button")].every(button => button.getBoundingClientRect().height >= 44), "Vorlagenaktionen unterschreiten das Touch-Ziel");
            assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, `Vorlagenverwaltung läuft bei ${width} px horizontal über`);
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "PODOLOGY-005-Vorlagenverwaltung-Laufzeitfehler");
          } finally { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); frame.remove(); }
        }
      } },
      { name: "PODOLOGY-006: 0/1/10/20 Behandlungen bleiben bei 320/360/390/411/768/1280 px kompakt, unabhängig aufklappbar und unverändert", run: async () => {
        const index = await (await fetch("../index.html", { cache: "no-store" })).text();
        const waitFor = async predicate => {
          for (let attempt = 0; attempt < 160; attempt += 1) { if (predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); }
          throw new Error(`Behandlungsverlauf wurde nicht rechtzeitig bereit: ${predicate.toString()}`);
        };
        for (const count of [0, 1, 10, 20]) {
          const client = context.makeClient(`treatment-disclosure-${count}`);
          const prescription = prescriptionFixture(client.tenantId, { prescribedUnits: 30, catalogItemId: "service-cut", treatmentText: "Testhaarschnitt" });
          await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId, { prescriptions: [prescription] }));
          for (let number = 0; number < count; number += 1) {
            await commitTreatment(client, `treatment-disclosure-receipt-${number}`, {
              internalDocumentation: number % 3 === 0 ? "" : `PRIVATE-INTERNAL-${number}\n${"Lange Dokumentation ÄÖÜ <b>nur Text</b> ".repeat(75)}`,
              customerCareAdvice: number % 3 === 1 ? "" : `PRIVATE-CARE-${number} ${"LangerPflegehinweisOhneTrennzeichen".repeat(7)}`
            }, number % 2 === 0 ? prescription : null, {
              completedAt: new Date(Date.UTC(2030, 0, number + 1, 10, 16)).toISOString(),
              businessAreaSnapshot: { id: "hair", label: "Podologie und unterstützende Fußbehandlungen im historischen Geschäftsbereich", visibleName: "Teststudio" }
            });
          }
          const before = (await client.exportTenantSnapshot()).stores;
          const expected = [...before.treatmentRecords.treatmentRecords].sort((a, b) => b.performedAt.localeCompare(a.performedAt));
          for (const width of [320, 360, 390, 411, 768, 1280]) {
            const frame = document.createElement("iframe");
            frame.title = `Behandlungsverlauf ${count} Einträge ${width} px`;
            frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
            setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "customers", context.databaseName));
            document.body.append(frame);
            try {
              const doc = () => frame.contentDocument;
              const click = selector => { const element = doc().querySelector(selector); assert(element, `Behandlungs-UI fehlt: ${selector}`); element.click(); };
              const noOverflow = () => assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, `Behandlungsverlauf läuft bei ${width} px über`);
              const openCustomer = async () => {
                frame.contentWindow.location.hash = "#/customers";
                await waitFor(() => doc()?.querySelector('[data-open-customer="customer-anna"]'));
                click('[data-open-customer="customer-anna"]');
                await waitFor(() => doc()?.querySelector(".customer-treatment-history"));
              };
              await openCustomer();
              const list = doc().querySelector(".treatment-history-list");
              const toggles = [...list.querySelectorAll("[data-toggle-treatment-history]")];
              assertEqual(toggles.length, count, "Behandlungen fehlen im Verlauf");
              if (count === 0) {
                assert(list.innerText.includes("Noch keine abgeschlossene Behandlungsdokumentation vorhanden."), "Leerer Behandlungsverlauf ist nicht erklärt");
                assert(!list.querySelector(".treatment-history-item, [data-open-receipt]"), "Leerer Verlauf zeigt eine Behandlung oder Belegaktion");
                assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Leerer Behandlungsverlauf-Laufzeitfehler");
                noOverflow();
                continue;
              }
              assertEqual(new Set(toggles.map(toggle => toggle.id)).size, count, "Disclosure-IDs sind nicht eindeutig");
              toggles.forEach((toggle, position) => {
                const panel = doc().getElementById(toggle.getAttribute("aria-controls"));
                assert(toggle.tagName === "BUTTON" && toggle.type === "button" && toggle.tabIndex === 0, "Header ist kein nativer Tastaturbutton");
                assert(toggle.getBoundingClientRect().height >= 44, "Disclosure-Touchfläche ist kleiner als 44 px");
                assertEqual(toggle.getAttribute("aria-expanded"), "false", "Eintrag startet geöffnet");
                assert(panel?.hidden && frame.contentWindow.getComputedStyle(panel).display === "none", "Detailbereich ist nicht verborgen");
                assertEqual(panel.getAttribute("aria-labelledby"), toggle.id, "Zuordnung des Detailbereichs fehlt");
                assert(toggle.innerText.includes(expected[position].receiptNumber), "Chronologie oder Belegreferenz geändert");
                assert(toggle.innerText.includes(expected[position].businessAreaSnapshot.label), "Historischer Geschäftsbereich fehlt");
                assert(toggle.innerText.includes(expected[position].prescriptionId ? "Mit Rezeptzuordnung" : "Ohne Rezeptzuordnung"), "Rezeptstatus fehlt");
                assert(toggle.innerText.includes("Abgeschlossen"), "Abschlussstatus fehlt");
                assert(!toggle.innerText.includes("PRIVATE-") && !toggle.innerText.includes("prescription-one"), "Header zeigt medizinischen Text oder interne ID");
                assert(!toggle.querySelector("[data-open-receipt]"), "Belegaktion steht im geschlossenen Header");
                assert(toggle.querySelector('[aria-hidden="true"]'), "Dekorativer Chevron fehlt");
              });
              assert(!list.innerText.includes("PRIVATE-") && !list.innerText.includes("Beleg öffnen"), "Geschlossener Verlauf zeigt Details");
              const closedHeight = list.getBoundingClientRect().height;
              noOverflow();
              // No rerender: focus, existing DOM nodes and the clicked header position survive.
              toggles[0].focus();
              toggles[0].scrollIntoView({ block: "start" });
              await new Promise(resolve => frame.contentWindow.requestAnimationFrame(resolve));
              const topBefore = toggles[0].getBoundingClientRect().top;
              toggles[0].click();
              assertEqual(doc().activeElement, toggles[0], "Aufklappen verliert Tastaturfokus");
              assertEqual(toggles[0].getAttribute("aria-expanded"), "true", "Öffnungszustand fehlt");
              assert(Math.abs(toggles[0].getBoundingClientRect().top - topBefore) < 2, "Aufklappen verschiebt den angeklickten Header");
              assert(parseFloat(frame.contentWindow.getComputedStyle(toggles[0]).outlineWidth) >= 3, "Sichtbarer Tastaturfokus fehlt");
              if (count > 1) {
                toggles[1].click();
                assertEqual(list.querySelectorAll('[aria-expanded="true"]').length, 2, "Vergleich zweier Behandlungen ist nicht möglich");
                toggles[0].click();
                assertEqual(toggles[1].getAttribute("aria-expanded"), "true", "Schließen verändert einen anderen Eintrag");
              }
              toggles.forEach(toggle => { if (toggle.getAttribute("aria-expanded") === "false") toggle.click(); });
              toggles.forEach((toggle, position) => {
                const panel = doc().getElementById(toggle.getAttribute("aria-controls"));
                const record = expected[position];
                assert(!panel.hidden, "Geöffneter Detailbereich bleibt verborgen");
                const headings = [...panel.querySelectorAll("div > strong")].map(element => element.textContent);
                assertEqual(headings.includes("Dokumentation (intern)"), Boolean(record.internalDocumentation), "Interner Leerblock oder fehlende Überschrift");
                assertEqual(headings.includes("Pflegehinweis"), Boolean(record.customerCareAdvice), "Pflege-Leerblock oder fehlende Überschrift");
                if (record.internalDocumentation) assert(panel.innerText.includes(record.internalDocumentation), "Interne Dokumentation wurde verändert oder gekürzt");
                if (record.customerCareAdvice) assert(panel.innerText.includes(record.customerCareAdvice), "Pflegehinweis wurde verändert oder gekürzt");
                assert(!panel.querySelector("b"), "Gespeicherter Text wird als HTML interpretiert");
                assertEqual(panel.querySelector("[data-open-receipt]").dataset.openReceipt, record.receiptId, "Belegaktion ist falsch zugeordnet");
              });
              assert(closedHeight < list.getBoundingClientRect().height * .6, "Zusammenklappen spart nicht mindestens 40 Prozent Listenhöhe");
              noOverflow();
              const started = performance.now();
              toggles.forEach(toggle => { toggle.click(); toggle.click(); toggle.click(); });
              assert(performance.now() - started < 1500, "Disclosure-Wechsel ist ungewöhnlich langsam");
              assertEqual(list.querySelectorAll('[aria-expanded="true"]').length, 0, "Erneutes Schließen ist unvollständig");
              assertEqual(doc().querySelector(".treatment-history-list"), list, "Disclosure ersetzte das Profil-DOM");
              // The first and last item must continue to open their own stored receipt.
              for (const position of [0, count - 1]) {
                const current = doc().querySelectorAll("[data-toggle-treatment-history]")[position];
                current.click();
                doc().getElementById(current.getAttribute("aria-controls")).querySelector("[data-open-receipt]").click();
                await waitFor(() => frame.contentWindow.location.hash === "#/receipt-detail");
                assert(doc().body.innerText.includes(expected[position].receiptNumber), "Falscher Beleg wurde geöffnet");
                await openCustomer();
                assertEqual(doc().querySelectorAll('[data-toggle-treatment-history][aria-expanded="true"]').length, 0, "Erneutes Profilöffnen behält Disclosure-Zustände");
              }
              if (width === 390) {
                click("[data-toggle-customer-history-section]");
                assert(doc().querySelector(".customer-history-panel"), "Belegverlauf regressiert");
                click('[data-edit-customer="customer-anna"]');
                assert(doc().querySelector("#customerForm"), "Kundenbearbeitung regressiert");
                await openCustomer();
                click('[data-open-prescription="prescription-one"]');
                assert(doc().querySelector(".prescription-details"), "Rezeptübersicht regressiert");
                click("[data-prescription-back]");
                click("[data-prescription-new]");
                assert(doc().querySelector("#prescriptionForm"), "Rezept anlegen regressiert");
              }
              assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Behandlungsverlauf-Laufzeitfehler");
            } finally { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); frame.remove(); }
          }
          assertDeepEqual((await client.exportTenantSnapshot()).stores, before, "Disclosure oder Profilnavigation veränderte gespeicherte Daten");
        }
      } },
      { name: "PODOLOGY-006: Leere Teilinhalte, lange Belegnummern und deaktivierte Kontexte bleiben rein lesbar", run: async () => {
        const index = await (await fetch("../index.html", { cache: "no-store" })).text();
        for (const mode of ["active", "customer", "area", "capability"]) {
          const client = context.makeClient(`treatment-disclosure-readonly-${mode}`);
          await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
          for (let number = 0; number < 4; number += 1) await commitTreatment(client, `readonly-${mode}-${number}`, {
            internalDocumentation: number === 2 ? "" : "PRIVATE-INTERNAL-EDGE",
            customerCareAdvice: number === 1 ? "" : "PRIVATE-CARE-EDGE"
          }, null, { completedAt: new Date(Date.UTC(2030, 0, number + 1)).toISOString() });
          if (mode === "customer") {
            const customers = await client.readCustomers();
            customers.customers.find(customer => customer.id === "customer-anna").active = false;
            await client.writeCustomers(customers);
          }
          if (mode === "area" || mode === "capability") {
            const settings = await client.readSettings();
            const area = settings.businessAreas.find(entry => entry.id === "hair");
            if (mode === "area") { area.active = false; area.isDefault = false; settings.businessAreas.find(entry => entry.id === "coaching").isDefault = true; }
            else area.features.prescriptionDocumentation = false;
            await client.writeSettings(settings);
          }
          const before = (await client.exportTenantSnapshot()).stores;
          // Read-only UI edge fixture: empty/whitespace texts and an overlong reference are
          // never written to IndexedDB and do not weaken the real writer/validation rules.
          const fixture = `<script>
            const readHistoryForTest = window.FRECKA_PERSISTENCE.readTreatmentRecords;
            window.FRECKA_PERSISTENCE = Object.freeze({ ...window.FRECKA_PERSISTENCE, readTreatmentRecords: async () => {
              const record = await readHistoryForTest();
              record.treatmentRecords[3].internalDocumentation = '   ';
              record.treatmentRecords[3].customerCareAdvice = '';
              record.treatmentRecords[3].receiptNumber = 'TEST-VERY-LONG-RECEIPT-REFERENCE-2030-000000000000000000000000000001';
              return record;
            }});
          <\/script>`;
          const marker = `<script src="${new URL("../js/app.js", window.location.href).href}`;
          const markup = isolatedAppMarkup(index, client, "customers", context.databaseName);
          assert(markup.includes(marker), "UI-Test-Injection findet App-Skript nicht");
          const frame = document.createElement("iframe");
          frame.title = `Behandlungsverlauf Teilinhalte ${mode}`;
          frame.style.cssText = "position:fixed;left:-2000px;top:0;width:320px;height:807px;border:0";
          setIsolatedAppFrame(frame, markup.replace(marker, fixture + marker));
          document.body.append(frame);
          try {
            const doc = () => frame.contentDocument;
            for (let attempt = 0; attempt < 160 && !doc()?.querySelector('[data-customer-filter="all"]'); attempt += 1) await new Promise(resolve => setTimeout(resolve, 50));
            doc().querySelector('[data-customer-filter="all"]').click();
            doc().querySelector('[data-open-customer="customer-anna"]').click();
            const items = [...doc().querySelectorAll(".treatment-history-item")];
            assertEqual(items.length, 4, "Historische Behandlungen sind nicht lesbar");
            assert(!doc().querySelector(".treatment-history-list").innerText.includes("PRIVATE-"), "Geschlossener Readonly-Verlauf zeigt Freitext");
            items.forEach(item => item.querySelector("[data-toggle-treatment-history]").click());
            assertEqual(items[0].querySelectorAll(".treatment-history-detail > div").length, 0, "Leere Texte erzeugen Überschriften");
            assertEqual(items[1].querySelectorAll(".treatment-history-detail > div").length, 1, "Nur Pflegehinweis erzeugt falsche Blöcke");
            assertEqual(items[2].querySelectorAll(".treatment-history-detail > div").length, 1, "Nur Dokumentation erzeugt falsche Blöcke");
            assertEqual(items[3].querySelectorAll(".treatment-history-detail > div").length, 2, "Vollständige Texte fehlen");
            assert(items[0].innerText.includes("TEST-VERY-LONG-RECEIPT-REFERENCE"), "Lange Referenz fehlt");
            assertEqual(Boolean(doc().querySelector("[data-prescription-new]")), mode === "active", "Bearbeitungsfreigabe hat sich geändert");
            assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, "Teilinhalt oder lange Referenz läuft horizontal über");
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Readonly-Verlauf-Laufzeitfehler");
          } finally { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); frame.remove(); }
          assertDeepEqual((await client.exportTenantSnapshot()).stores, before, "UI-Grenzfall hat gespeicherte Daten verändert");
        }
      } },
      { name: "PODOLOGY-003: Kunden-, Beleg- und Settingsreset sind bei historischer Behandlungsdokumentation gesperrt", run: async () => {
        const client = context.makeClient("treatment-reset");
        await client.restoreTenantSnapshot(treatmentSnapshot(client.tenantId));
        await commitTreatment(client, "treatment-reset-receipt", { internalDocumentation: "PRIVATE-RESET", customerCareAdvice: "" });
        const before = await client.exportTenantSnapshot();
        await assertRejects(() => client.deleteCustomers(), "TREATMENT_RECORD_RESET_BLOCKED", "Kundenreset");
        await assertRejects(() => client.deleteReceipts(), "TREATMENT_RECORD_RESET_BLOCKED", "Belegreset");
        await assertRejects(() => client.deleteSettings(), "TREATMENT_RECORD_RESET_BLOCKED", "Settingsreset");
        assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Resetversuch veränderte Daten");
      } }
    ];
  }

  function isolatedAppMarkup(index, client, route, databaseName, options = {}) {
    // Test-only wiring: production source and DOM, isolated tenant/DB, no Service Worker.
    assert(databaseName?.startsWith(testDatabasePrefix), "UI-Test benötigt eine isolierte Testdatenbank");
    const base = new URL("../", window.location.href).href;
    const persistenceOptions = {
      databaseName,
      tenantId: client.tenantId,
      ...(options.appBuild ? { appBuild: options.appBuild } : {})
    };
    const setup = `<script>
      window.FRECKA_DISABLE_SERVICE_WORKER = true;
      window.FRECKA_PRESCRIPTION_UI_ERRORS = [];
      addEventListener('error', () => window.FRECKA_PRESCRIPTION_UI_ERRORS.push('error'));
      addEventListener('unhandledrejection', () => window.FRECKA_PRESCRIPTION_UI_ERRORS.push('rejection'));
      const testSnapshotSettings = window.FRECKA_PERSISTENCE.snapshotSettings;
      window.FRECKA_PERSISTENCE = Object.freeze({ ...window.FRECKA_PERSISTENCE,
        ...window.FRECKA_PERSISTENCE.createSettingsPersistence(${JSON.stringify(persistenceOptions)}),
        snapshotSettings: (data, status, tenant = ${JSON.stringify(client.tenantId)}) => testSnapshotSettings(data, status, tenant)
      });
      window.PROTOTYPE_DATA.users.forEach(user => { user.tenantId = ${JSON.stringify(client.tenantId)}; });
      location.hash = ${JSON.stringify(`#/` + route)};
      ${options.beforeApp || ""}
    <\/script>`;
    return index.replace('<script src="js/app.js', `${setup}<script src="js/app.js`)
      .replace(/\b(src|href)="(?!#|https?:|data:)([^"]+)"/g, (_, attribute, path) => `${attribute}="${new URL(path, base).href}"`);
  }

  function setIsolatedAppFrame(frame, markup) {
    frame.addEventListener("load", () => {
      frame.contentDocument.open();
      frame.contentDocument.write(markup);
      frame.contentDocument.close();
    }, { once: true });
    frame.src = new URL(`app-frame.html?run=${crypto.randomUUID()}`, window.location.href).href;
  }

  function buildMultiCompanyTests(context) {
    const withoutCompanyId = value => {
      const result = clone(value);
      delete result.companyId;
      return result;
    };

    async function realisticSchema8Snapshot(label) {
      const source = context.makeClient(`multi-company-source-${label}`);
      const initial = prescriptionSnapshot(source.tenantId, [prescriptionFixture(source.tenantId)]);
      await source.restoreTenantSnapshot(initial);
      const settings = await source.readSettings();
      const receipts = await source.readReceipts();
      const draft = receiptDraftFixture(`multi-company-treatment-${label}`);
      const review = await source.reviewPrescriptionAssignment(draft, { prescriptionId: "prescription-one" }, receipts);
      await source.commitReceipt(draft, settings, receipts, {
        prescriptionId: "prescription-one",
        reviewToken: review.reviewToken,
        overrunConfirmed: review.overrunRequired,
        plausibilityConfirmed: review.plausibilityRequired
      }, {
        internalDocumentation: "Historische interne Dokumentation",
        customerCareAdvice: "Historischer Pflegehinweis"
      });
      return schema8SnapshotFixture(await source.exportTenantSnapshot());
    }

    return [
      {
        name: "MULTI-COMPANY-002: Frische Einstellungen besitzen genau ein stabiles opakes Profil ohne konkurrierende Root-Settings",
        run: async () => {
          const tenantId = "test-multi-company-fresh";
          const first = api.snapshotSettings(freshRuntimeFixture(tenantId), "not-started", tenantId);
          const second = api.snapshotSettings(freshRuntimeFixture(tenantId), "not-started", tenantId);
          assertEqual(first.formatVersion, 2, "Kanonisches Settingsformat fehlt");
          assertEqual(first.companies.length, 1, "Frische Installation besitzt nicht genau Profil 1");
          assertEqual(first.activeCompanyId, first.companies[0].id, "Aktives Profil ist nicht eindeutig");
          assertEqual(first.companies[0].id, second.companies[0].id, "Profil-ID ist nicht stabil");
          assert(/^company_[0-9a-f]{8}$/.test(first.companies[0].id), "Profil-ID ist nicht opak");
          ["company", "taxSettings", "receiptSettings", "paymentChoices", "tseSettings", "license", "setup"].forEach(key => {
            assert(!Object.keys(first).includes(key), `Profilsetting blieb als konkurrierende Root-Wahrheit erhalten: ${key}`);
            assert(Object.prototype.hasOwnProperty.call(first.companies[0], key), `Profilsetting fehlt: ${key}`);
          });
          first.businessAreas.forEach(area => assertEqual(area.companyId, first.activeCompanyId, "Geschäftsbereich ist nicht Profil 1 zugeordnet"));
          first.serviceLocations.forEach(location => assertEqual(location.companyId, first.activeCompanyId, "Leistungsort ist nicht Profil 1 zugeordnet"));
          assertEqual(api.activeCompanyProfile(first).id, first.activeCompanyId, "Zentraler Aktivprofil-Resolver ist inkonsistent");
          assertEqual(api.companyProfileForBusinessArea(first, first.businessAreas[0].id).id, first.activeCompanyId, "Geschäftsbereichsresolver ist inkonsistent");
          assertEqual(api.companyProfileForServiceLocation(first, first.serviceLocations[0].id).id, first.activeCompanyId, "Leistungsortresolver ist inkonsistent");
          first.users.forEach(user => assert(!hasOwn(user, "companyId"), "V1-Benutzer wurde fälschlich profilgebunden"));
          first.logoAssets.forEach(asset => assert(!hasOwn(asset, "companyId"), "Logo-Asset-Register wurde fälschlich profilgebunden"));
        }
      },
      {
        name: "MULTI-COMPANY-002: Realistischer Schema-8-Bestand migriert verlustfrei und idempotent auf Profil 1",
        run: async () => {
          const legacy = await realisticSchema8Snapshot("realistic");
          const tenantId = legacy.tenantId;
          const databaseName = createDatabaseName();
          const runtime = { localTenantId: tenantId, marker: "LICENSE-RUNTIME-UNCHANGED", cachedEntitlements: { core: true } };
          const before = clone(legacy.stores);
          await createLegacyV8Database(databaseName, legacy.stores, runtime);
          const client = api.createSettingsPersistence({ databaseName, tenantId });
          try {
            const database = await client.openDatabase();
            assertEqual(database.version, 9, "IndexedDB wurde nicht auf Schema 9 angehoben");
            const migrated = await readCompleteSchemaDatabase(databaseName, tenantId);
            const settings = migrated.records.settings;
            const companyId = settings.activeCompanyId;
            assertEqual(settings.companies.length, 1, "Schema-8-Unternehmen wurde nicht genau Profil 1");
            assertEqual(companyId, api.primaryCompanyIdForTenant(tenantId), "Profil-1-ID ist nicht deterministisch");
            assertDeepEqual(settings.companies[0].company, before.settings.company, "Unternehmensdaten gingen bei der Profilbildung verloren");
            assertDeepEqual(settings.companies[0].taxSettings, before.settings.taxSettings, "Steuereinstellungen gingen bei der Profilbildung verloren");
            const migratedReceiptSettings = settings.companies[0].receiptSettings;
            const legacyReceiptProjection = Object.fromEntries(
              Object.keys(before.settings.receiptSettings).map(key => [key, migratedReceiptSettings[key]])
            );
            assertDeepEqual(legacyReceiptProjection, before.settings.receiptSettings, "Nummernstand ging bei der Profilbildung verloren");
            assertEqual(migratedReceiptSettings.numbering.mode, "legacy", "Profil 1 erhielt bei der Migration ein geratenes Kürzel");
            assertEqual(migratedReceiptSettings.numbering.nextSequences.receipt[before.settings.receiptSettings.yearPrefix],
              before.settings.receiptSettings.nextNumber, "Profil-1-Nummernstand wurde nicht in den kanonischen Jahreszähler übernommen");
            assertDeepEqual(settings.companies[0].paymentChoices, before.settings.paymentChoices, "Zahlungsarten gingen bei der Profilbildung verloren");
            assertDeepEqual(settings.companies[0].tseSettings, before.settings.tseSettings, "TSE-Vorbereitung ging bei der Profilbildung verloren");
            assertDeepEqual(settings.companies[0].license, before.settings.license, "Portable Lizenzreferenz ging bei der Profilbildung verloren");
            assertDeepEqual(settings.companies[0].setup, before.settings.setup, "Einrichtungsstatus ging bei der Profilbildung verloren");
            assert(!Object.keys(settings).some(key => ["company", "taxSettings", "receiptSettings", "paymentChoices", "tseSettings", "license", "setup"].includes(key)), "Legacy-Profilsettings blieben kanonisch am Root");
            settings.businessAreas.forEach((area, index) => {
              assertEqual(area.companyId, companyId, "Geschäftsbereich wurde nicht Profil 1 zugeordnet");
              assertDeepEqual(withoutCompanyId(area), before.settings.businessAreas[index], "Geschäftsbereich wurde außer companyId verändert");
            });
            settings.serviceLocations.forEach((location, index) => {
              assertEqual(location.companyId, companyId, "Leistungsort wurde nicht Profil 1 zugeordnet");
              assertDeepEqual(withoutCompanyId(location), before.settings.serviceLocations[index], "Leistungsort wurde außer companyId verändert");
            });
            for (const storeKey of ["receipts", "vouchers", "prescriptions", "treatmentRecords"]) {
              const entries = migrated.records[storeKey][storeKey];
              assert(entries.length > 0, `${storeKey} enthält keine realistische Testentität`);
              entries.forEach((entry, index) => {
                assertEqual(entry.companyId, companyId, `${storeKey} wurde nicht Profil 1 zugeordnet`);
                assertDeepEqual(withoutCompanyId(entry), before[storeKey][storeKey][index], `${storeKey} wurde außer companyId verändert`);
              });
            }
            assertDeepEqual(migrated.records.customers, before.customers, "Gemeinsame Kunden wurden verändert");
            assertDeepEqual(migrated.records.catalog, before.catalog, "Abgeleiteter globaler Katalog wurde verändert");
            migrated.records.customers.customers.forEach(customer => assert(!hasOwn(customer, "companyId"), "Kunde erhielt unzulässige companyId"));
            migrated.records.vouchers.vouchers.flatMap(voucher => voucher.history).forEach(entry => assert(!hasOwn(entry, "companyId"), "Gutscheinhistorie erhielt unzulässige companyId"));
            assertDeepEqual(migrated.records.licenseRuntime, runtime, "Lizenzruntime wurde durch die Fachmigration verändert");
            client.closeDatabase();
            const beforeReopen = await readCompleteSchemaDatabase(databaseName, tenantId);
            await client.openDatabase();
            client.closeDatabase();
            const afterReopen = await readCompleteSchemaDatabase(databaseName, tenantId);
            assertDeepEqual(afterReopen, beforeReopen, "Wiederholter Schema-9-Start veränderte den bereits migrierten Bestand");
          } finally {
            client.closeDatabase();
            await deleteTestDatabase(databaseName);
          }
        }
      },
      {
        name: "MULTI-COMPANY-002: Fachmigration läuft nach strukturellem Schema-9-Abbruch sicher erneut an",
        run: async () => {
          const legacy = await realisticSchema8Snapshot("retry");
          const tenantId = legacy.tenantId;
          const databaseName = createDatabaseName();
          const runtime = { localTenantId: tenantId, marker: "RUNTIME-AFTER-INTERRUPTION" };
          await createInterruptedSchema9Database(databaseName, legacy.stores, runtime);
          const before = await readCompleteSchemaDatabase(databaseName, tenantId);
          assertEqual(before.version, 9, "Unterbrochene Testdatenbank besitzt nicht die strukturelle Version 9");
          assertEqual(before.records.settings.formatVersion, 1, "Unterbrochene Testdatenbank ist nicht fachlich Schema 8");
          const client = api.createSettingsPersistence({ databaseName, tenantId });
          try {
            await client.openDatabase();
            const after = await readCompleteSchemaDatabase(databaseName, tenantId);
            assertEqual(after.records.settings.formatVersion, 2, "Wiederanlauf führte die Fachmigration nicht aus");
            assertEqual(after.records.settings.companies.length, 1, "Wiederanlauf erzeugte kein eindeutiges Profil 1");
            assertDeepEqual(after.records.customers, before.records.customers, "Wiederanlauf veränderte gemeinsame Kunden");
            assertDeepEqual(after.records.licenseRuntime, runtime, "Wiederanlauf veränderte die Lizenzruntime");
          } finally {
            client.closeDatabase();
            await deleteTestDatabase(databaseName);
          }
        }
      },
      {
        name: "MULTI-COMPANY-002: Inkonsistente Schema-8-Zuordnung bricht atomar ohne Teilmigration ab",
        run: async () => {
          const legacy = await realisticSchema8Snapshot("abort");
          const tenantId = legacy.tenantId;
          const databaseName = createDatabaseName();
          const runtime = { localTenantId: tenantId, marker: "RUNTIME-BEFORE-ABORT" };
          const incomplete = clone(legacy.stores);
          delete incomplete.customers;
          assertThrows(
            () => api.migrateSchema8StoreBundle(incomplete, tenantId),
            "SCHEMA_MIGRATION_INCOMPLETE",
            "Unvollständiger Schema-8-Bestand"
          );
          legacy.stores.receipts.receipts[0].companyId = "company_foreign";
          await createInterruptedSchema9Database(databaseName, legacy.stores, runtime);
          const before = await readCompleteSchemaDatabase(databaseName, tenantId);
          const client = api.createSettingsPersistence({ databaseName, tenantId });
          try {
            await assertRejects(() => client.openDatabase(), "COMPANY_REFERENCE_INVALID", "Inkonsistente Profilreferenz");
            const after = await readCompleteSchemaDatabase(databaseName, tenantId);
            assertDeepEqual(after, before, "Abgebrochene Fachmigration hinterließ Teiländerungen");
          } finally {
            client.closeDatabase();
            await deleteTestDatabase(databaseName);
          }
        }
      },
      {
        name: "MULTI-COMPANY-002: Schema-9-Schreibpfade lehnen fehlende und fremde Profilreferenzen hart ab",
        run: async () => {
          const client = context.makeClient("multi-company-reference-guards");
          const snapshot = prescriptionSnapshot(client.tenantId, []);
          await client.restoreTenantSnapshot(snapshot);
          const badSettings = clone(snapshot.stores.settings);
          badSettings.businessAreas[0].companyId = "company_foreign";
          assertThrows(() => api.validateCompanySettingsReferences(badSettings), "COMPANY_REFERENCE_INVALID", "Fremder Geschäftsbereich");
          const badLocation = clone(snapshot.stores.settings);
          badLocation.serviceLocations[0].businessAreaIds = ["missing-area"];
          assertThrows(() => api.validateCompanySettingsReferences(badLocation), "COMPANY_REFERENCE_INVALID", "Fremde Leistungsortzuordnung");
          const receipts = clone(snapshot.stores.receipts);
          receipts.receipts[0].companyId = "company_foreign";
          await assertRejects(() => client.writeReceipts(receipts), "COMPANY_REFERENCE_INVALID", "Fremder Beleg");
          const vouchers = clone(snapshot.stores.vouchers);
          vouchers.vouchers = [voucherDraftFixture("voucher-foreign-company", {
            companyId: "company_foreign", reference: "vch_foreign_company", code: "FRKA-FRGN-0001"
          })];
          await assertRejects(() => client.writeVouchers(vouchers), "COMPANY_REFERENCE_INVALID", "Fremder Gutschein");
          await assertRejects(() => client.savePrescription(prescriptionFixture(client.tenantId, { companyId: "company_foreign" })), "PRESCRIPTION_EDIT_DISABLED", "Fremdes Rezept");
          const malformed = clone(snapshot);
          malformed.stores.treatmentRecords = {
            formatVersion: 1,
            tenantId: client.tenantId,
            updatedAt: "2030-01-05T12:00:00.000Z",
            treatmentRecords: [{
              formatVersion: 1, id: "treatment_foreign", tenantId: client.tenantId, companyId: "company_foreign",
              customerId: "customer-anna", businessAreaId: "hair", receiptId: "receipt-existing", receiptNumber: "2030-000076",
              prescriptionId: null, userId: null, performedAt: "2030-01-05T12:00:00.000Z",
              internalDocumentation: "Fremdprofil", customerCareAdvice: "", customerSnapshot: { id: "customer-anna" },
              businessAreaSnapshot: { id: "hair" }, userSnapshot: null, prescriptionSnapshot: null,
              createdAt: "2030-01-05T12:00:00.000Z", updatedAt: "2030-01-05T12:00:00.000Z"
            }]
          };
          assertThrows(() => api.validateTenantSnapshot(malformed, client.tenantId), "TREATMENT_RECORD_REFERENCE_INVALID", "Fremde Behandlungsdokumentation");
        }
      },
      {
        name: "MULTI-COMPANY-002: Neue Belege, Gutscheine, Rezepte, Behandlungen und Korrekturen tragen Profil 1",
        run: async () => {
          const client = context.makeClient("multi-company-new-entities");
          const initial = prescriptionSnapshot(client.tenantId, []);
          await client.restoreTenantSnapshot(initial);
          const settings = await client.readSettings();
          const companyId = settings.activeCompanyId;
          const prescription = (await client.savePrescription(prescriptionFixture(client.tenantId))).prescription;
          assertEqual(prescription.companyId, companyId, "Neues Rezept trägt nicht Profil 1");
          const receipts = await client.readReceipts();
          const receiptDraft = receiptDraftFixture("multi-company-new-receipt");
          const committed = await client.commitReceipt(receiptDraft, settings, receipts, null, {
            internalDocumentation: "Neue Behandlungsdokumentation",
            customerCareAdvice: "Pflegehinweis"
          });
          assertEqual(committed.receipt.companyId, companyId, "Neuer Beleg trägt nicht Profil 1");
          assertEqual(committed.treatmentRecord.companyId, companyId, "Neue Behandlung trägt nicht Profil 1");
          const voucher = voucherDraftFixture("multi-company-new-voucher", { reference: "vch_multi_company_new", code: "FRKA-MULT-0001" });
          const voucherSale = await client.commitVoucherSale(
            voucherSaleReceiptFixture(voucher), voucher, await configuredVoucherSaleFixture(client, committed.settingsRecord), committed.receiptsRecord, await client.readVouchers()
          );
          assertEqual(voucherSale.receipt.companyId, companyId, "Gutscheinverkaufsbeleg trägt nicht Profil 1");
          assertEqual(voucherSale.voucher.companyId, companyId, "Neuer Gutschein trägt nicht Profil 1");
          const correction = await client.commitReceiptCorrection(committed.receipt.id, {
            id: "multi-company-new-correction", type: "cancellation", completedAt: "2030-01-05T13:00:00.000Z",
            total: -committed.receipt.total
          }, voucherSale.receiptsRecord);
          assertEqual(correction.receipt.companyId, companyId, "Korrektur übernahm companyId nicht");
          assertDeepEqual(correction.receipt.companySnapshot, committed.receipt.companySnapshot, "Korrektur veränderte Unternehmenssnapshot");
          assertDeepEqual(correction.receipt.businessAreaSnapshot, committed.receipt.businessAreaSnapshot, "Korrektur veränderte Geschäftsbereichssnapshot");
          assertDeepEqual(correction.receipt.serviceLocationSnapshot, committed.receipt.serviceLocationSnapshot, "Korrektur veränderte Leistungsortsnapshot");
        }
      },
      {
        name: "MULTI-COMPANY-002: Schema-8-Backup wird vor Restore kontrolliert auf Schema 9 migriert",
        run: async () => {
          const legacy = await realisticSchema8Snapshot("backup-restore");
          const client = context.makeClient("multi-company-schema8-restore");
          const tenantLegacy = clone(legacy);
          tenantLegacy.tenantId = client.tenantId;
          Object.values(tenantLegacy.stores).forEach(record => { record.tenantId = client.tenantId; });
          tenantLegacy.stores.settings.users.forEach(user => { user.tenantId = client.tenantId; });
          tenantLegacy.stores.settings.license.localTenantId = client.tenantId;
          tenantLegacy.stores.prescriptions.prescriptions.forEach(entry => { entry.tenantId = client.tenantId; });
          tenantLegacy.stores.treatmentRecords.treatmentRecords.forEach(entry => { entry.tenantId = client.tenantId; });
          const restored = await client.restoreTenantSnapshot(tenantLegacy);
          assertEqual(restored.snapshot.appDataSchemaVersion, 9, "Restore hob Schema-8-Backup nicht auf Schema 9 an");
          assertEqual(restored.records.settings.companies.length, 1, "Restore erzeugte nicht Profil 1");
          const companyId = restored.records.settings.activeCompanyId;
          ["receipts", "vouchers", "prescriptions", "treatmentRecords"].forEach(storeKey => {
            restored.records[storeKey][storeKey].forEach(entry => assertEqual(entry.companyId, companyId, `${storeKey} verlor Profil 1 beim Restore`));
          });
          assertDeepEqual(restored.records.customers, tenantLegacy.stores.customers, "Schema-8-Restore veränderte gemeinsame Kunden");
          const roundtrip = await client.exportTenantSnapshot();
          assertEqual(roundtrip.appDataSchemaVersion, 9, "Vollbackup nach Restore ist nicht Schema 9");
          assertEqual(roundtrip.stores.settings.companies.length, 1, "Vollbackup enthält Profil 1 nicht");
        }
      }
    ];
  }

  function buildMultiCompanyNumberingTests(context) {
    const profileNumbering = (code, displayYear = "2030") => ({
      formatVersion: 1,
      mode: "profile",
      profileCode: code,
      displayYear,
      startSequences: { receipt: 1, cancellation: 1, credit: 1 },
      nextSequences: { receipt: { [displayYear]: 1 }, cancellation: {}, credit: {} }
    });
    const twoProfileSettings = tenantId => {
      const settings = recordFixture(tenantId, "completed");
      const first = settings.companies[0];
      first.receiptSettings = {
        ...first.receiptSettings,
        yearPrefix: "2030",
        nextNumber: 1,
        numbering: profileNumbering("FR")
      };
      const second = clone(first);
      second.id = "company_podology_test";
      second.company = { ...second.company, name: "Podologie Süd", owner: "Testperson Süd" };
      second.receiptSettings = {
        ...second.receiptSettings,
        yearPrefix: "2030",
        nextNumber: 1,
        numbering: profileNumbering("POD")
      };
      settings.companies.push(second);
      settings.businessAreas.push({
        id: "pod-area", companyId: second.id, label: "Podologie", visibleName: "Podologie Süd",
        logoMode: "none", logo: null, active: true, isDefault: false,
        defaultServiceLocationId: "pod-location", features: { prescriptionDocumentation: true }
      });
      settings.serviceLocations.push({
        id: "pod-location", companyId: second.id, name: "Podologie Süd", addressMode: "own",
        street: "Südweg", houseNumber: "2", zip: "54321", city: "Südstadt", phone: "",
        voucherNote: "", taxNumber: "", active: true, businessAreaIds: ["pod-area"]
      });
      return api.normalizeSettingsRecord(settings, settings, tenantId).record;
    };
    const profileDraft = (id, settings, companyId, completedAt, overrides = {}) => {
      const isPodology = companyId === "company_podology_test";
      const [year, month, day] = completedAt.slice(0, 10).split("-");
      return receiptDraftFixture(id, {
        companyId,
        date: `${day}.${month}.${year}`,
        businessAreaId: isPodology ? "pod-area" : "hair",
        businessAreaSnapshot: isPodology
          ? { id: "pod-area", label: "Podologie", visibleName: "Podologie Süd" }
          : { id: "hair", label: "Friseur", visibleName: "Test-Haarstudio" },
        serviceLocationId: isPodology ? "pod-location" : "location-company",
        serviceLocationSnapshot: isPodology
          ? { id: "pod-location", name: "Podologie Süd", street: "Südweg", houseNumber: "2", zip: "54321", city: "Südstadt" }
          : { id: "location-company", name: "Hauptstudio", street: "Testweg", houseNumber: "10", zip: "12345", city: "Teststadt" },
        companySnapshot: clone(api.companyProfileById(settings, companyId).company),
        completedAt,
        createdAt: completedAt,
        updatedAt: completedAt,
        sortKey: completedAt,
        ...overrides
      });
    };

    return [
      {
        name: "MULTI-COMPANY-003: Profil 1 übernimmt Normal-, ST- und GS-Stand ohne historische Nummern zu verändern",
        run: async () => {
          const client = context.makeClient("multi-number-legacy");
          const settings = recordFixture(client.tenantId, "completed");
          const historicalSettings = clone(settings);
          delete historicalSettings.companies[0].receiptSettings.numbering;
          historicalSettings.companies[0].receiptSettings.yearPrefix = "2030";
          historicalSettings.companies[0].receiptSettings.nextNumber = 77;
          const lowDefaults = clone(settings);
          lowDefaults.companies[0].receiptSettings.nextNumber = 1;
          lowDefaults.companies[0].receiptSettings.numbering.nextSequences.receipt["2030"] = 1;
          const migratedHistoricalSettings = api.normalizeSettingsRecord(historicalSettings, lowDefaults, client.tenantId).record;
          assertEqual(migratedHistoricalSettings.companies[0].receiptSettings.numbering.nextSequences.receipt["2030"], 77,
            "Historischer Profil-1-Nummernstand wurde von heutigen Defaults zurückgesetzt");
          const seed = receiptsRecordFixture(client.tenantId);
          const historicalNormal = clone(seed.receipts[0]);
          const historicalCancellation = {
            ...clone(historicalNormal), id: "historical-st-105", type: "cancellation", receiptType: "cancellation",
            status: "cancelled", number: "ST-2030-000105", receiptNumber: "ST-2030-000105", reference: null,
            referenceId: null, references: { originalReceiptId: null, originalReceiptNumber: null, correctionIds: [], correctionNumbers: [] }
          };
          const historicalCredit = {
            ...clone(historicalNormal), id: "historical-gs-105", type: "credit", receiptType: "credit",
            status: "credited", number: "GS-2030-000105", receiptNumber: "GS-2030-000105", reference: null,
            referenceId: null, references: { originalReceiptId: null, originalReceiptNumber: null, correctionIds: [], correctionNumbers: [] }
          };
          seed.receipts.push(historicalCancellation, historicalCredit);
          const normal = await client.commitReceipt(profileDraft("legacy-normal-77", settings, settings.activeCompanyId, "2030-03-01T10:00:00.000Z"), settings, seed);
          assertEqual(normal.receipt.number, "2030-000077", "Profil 1 setzte den bestehenden Normalbelegstand nicht fort");
          assert(normal.receiptsRecord.receipts.some(entry => entry.number === "2030-000076"), "Historische Normalnummer wurde verändert");
          assert(normal.receiptsRecord.receipts.some(entry => entry.number === "ST-2030-000105"), "Historische Stornonummer wurde verändert");
          assert(normal.receiptsRecord.receipts.some(entry => entry.number === "GS-2030-000105"), "Historische Gutschriftnummer wurde verändert");
          const cancelled = await client.commitReceiptCorrection(normal.receipt.id, {
            id: "legacy-st-next", type: "cancellation", total: -39, completedAt: "2030-03-01T11:00:00.000Z"
          }, normal.receiptsRecord);
          assertEqual(cancelled.receipt.number, "ST-2030-000106", "Legacy-Storno setzte den historischen Stand nicht fort");
          const secondNormal = await client.commitReceipt(profileDraft("legacy-credit-source", settings, settings.activeCompanyId, "2030-03-01T12:00:00.000Z"), cancelled.settingsRecord, cancelled.record);
          const credited = await client.commitReceiptCorrection(secondNormal.receipt.id, {
            id: "legacy-gs-next", type: "credit", total: -10, completedAt: "2030-03-01T13:00:00.000Z",
            reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }]
          }, secondNormal.receiptsRecord);
          assertEqual(credited.receipt.number, "GS-2030-000106", "Legacy-Gutschrift setzte den historischen Stand nicht fort");
        }
      },
      {
        name: "MULTI-COMPANY-003: Zwei Profile besitzen eindeutige getrennte Normal-, ST-, GS- und Gutscheinverkaufskreise",
        run: async () => {
          const client = context.makeClient("multi-number-profiles");
          const settings = twoProfileSettings(client.tenantId);
          const emptyReceipts = api.snapshotReceipts({ receipts: [] }, client.tenantId);
          const firstId = settings.companies[0].id;
          const fr = await client.commitReceipt(profileDraft("fr-normal-1", settings, firstId, "2030-02-01T10:00:00.000Z"), settings, emptyReceipts);
          assertEqual(fr.receipt.number, "FR-2030-000001", "Profil FR startete nicht bei 000001");
          await assertRejects(() => client.commitReceipt(
            profileDraft("pod-normal-1", fr.settingsRecord, "company_podology_test", "2030-02-01T10:01:00.000Z"),
            fr.settingsRecord,
            fr.receiptsRecord
          ), "COMPANY_ACTIVATION_REQUIRED", "Unaktiviertes Profil POD");
          assertEqual(fr.settingsRecord.companies[1].receiptSettings.numbering.nextSequences.receipt["2030"], 1,
            "Produktivsperre veränderte den reservierten POD-Zähler");

          const voucher = voucherDraftFixture("fr-profile-voucher", {
            companyId: firstId, reference: "vch_fr_profile", code: "FRKA-MC03-0001"
          });
          const voucherReceipt = voucherSaleReceiptFixture(voucher);
          Object.assign(voucherReceipt, profileDraft(voucherReceipt.id, fr.settingsRecord, firstId, "2030-02-01T10:02:00.000Z", {
            receiptKind: "voucher-sale", voucherReference: voucher.reference,
            items: voucherSaleReceiptFixture(voucher).items, total: voucher.issuedValue, originalTotal: voucher.issuedValue, discountTotal: 0
          }));
          const voucherSale = await client.commitVoucherSale(
            voucherReceipt, voucher, await configuredVoucherSaleFixture(client, fr.settingsRecord), fr.receiptsRecord,
            api.snapshotVouchers({ vouchers: [] }, client.tenantId)
          );
          assertEqual(voucherSale.receipt.number, "FR-2030-000002", "Gutscheinverkauf teilte nicht den normalen Profilkreis");

          const frCancellation = await client.commitReceiptCorrection(fr.receipt.id, {
            id: "fr-st-1", type: "cancellation", total: -39, completedAt: "2030-02-01T11:00:00.000Z"
          }, voucherSale.receiptsRecord);
          assertEqual(frCancellation.receipt.number, "FR-ST-2030-000001", "FR-Storno nutzte nicht den eigenen Kreis");
          assertEqual(frCancellation.receipt.companyId, firstId, "FR-Storno verlor das Ursprungsprofil");

          const frCreditSource = await client.commitReceipt(profileDraft("fr-credit-source", frCancellation.settingsRecord, firstId, "2030-02-01T12:00:00.000Z"), frCancellation.settingsRecord, frCancellation.record);
          const frCredit = await client.commitReceiptCorrection(frCreditSource.receipt.id, {
            id: "fr-gs-1", type: "credit", total: -10, completedAt: "2030-02-01T12:30:00.000Z",
            reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }]
          }, frCreditSource.receiptsRecord);
          assertEqual(frCredit.receipt.number, "FR-GS-2030-000001", "FR-Gutschrift nutzte nicht den eigenen Kreis");
          assertEqual(frCredit.receipt.companyId, firstId, "Gutschrift verlor das Ursprungsprofil");
          assertDeepEqual(frCredit.receipt.contextSnapshot, frCreditSource.receipt.contextSnapshot, "Gutschrift übernahm den Kontextsnapshot nicht");
          assertEqual(frCredit.receipt.references.originalReceiptId, frCreditSource.receipt.id, "Stabile Ursprungs-ID fehlt");
          assert(frCredit.sourceReceipt.references.correctionIds.includes(frCredit.receipt.id), "Stabile Korrektur-ID fehlt am Ursprung");
          assertEqual(frCredit.receipt.reference, frCreditSource.receipt.number, "Sichtbare Legacy-/Exportreferenz ging verloren");
        }
      },
      {
        name: "MULTI-COMPANY-003: Profilkürzel sind eindeutig und für weitere Profile verpflichtend",
        run: async () => {
          const settings = twoProfileSettings("test-multi-number-codes");
          const duplicate = clone(settings);
          duplicate.companies[1].receiptSettings.numbering.profileCode = "FR";
          assertThrows(() => api.validateCompanySettingsReferences(duplicate), "RECEIPT_PROFILE_CODE_DUPLICATE", "Doppeltes Profilkürzel");
          const missing = clone(settings);
          missing.companies[1].receiptSettings.numbering.mode = "legacy";
          missing.companies[1].receiptSettings.numbering.profileCode = null;
          assertThrows(() => api.validateCompanySettingsReferences(missing), "RECEIPT_PROFILE_CODE_REQUIRED", "Fehlendes Kürzel im zweiten Profil");
          const primaryLegacy = recordFixture("test-multi-number-legacy-primary", "completed");
          assertEqual(primaryLegacy.receiptSettings.numbering.mode, "legacy", "Profil 1 erhielt unerlaubt ein geratenes Kürzel");
          assertEqual(primaryLegacy.receiptSettings.numbering.profileCode, null, "Profil 1 erhielt unerlaubt ein Kürzel");
          const customStart = clone(settings);
          customStart.companies[1].receiptSettings.numbering.startSequences.receipt = 25;
          customStart.companies[1].receiptSettings.numbering.nextSequences.receipt = {};
          const normalizedCustomStart = api.normalizeSettingsRecord(customStart, customStart, customStart.tenantId).record;
          assertEqual(normalizedCustomStart.companies[1].receiptSettings.numbering.nextSequences.receipt["2030"], 25,
            "Explizit abweichende Startsequenz wurde nicht als nächster Profilwert übernommen");
        }
      },
      {
        name: "MULTI-COMPANY-003: Fachliches Jahr setzt Normal-, ST- und GS-Kreise je Profil zurück",
        run: async () => {
          const client = context.makeClient("multi-number-year");
          const settings = twoProfileSettings(client.tenantId);
          const firstId = settings.companies[0].id;
          let state = await client.commitReceipt(profileDraft("year-normal-2030", settings, firstId, "2030-12-31T23:50:00.000Z"), settings, api.snapshotReceipts({ receipts: [] }, client.tenantId));
          state = await client.commitReceipt(profileDraft("year-normal-2031", state.settingsRecord, firstId, "2030-12-31T23:10:00.000Z", {
            date: "01.01.2031"
          }), state.settingsRecord, state.receiptsRecord);
          assert(state.receiptsRecord.receipts.some(entry => entry.number === "FR-2030-000001"), "Normalbeleg 2030 fehlt");
          assertEqual(state.receipt.number, "FR-2031-000001", "Normalbelegkreis wurde 2031 nicht zurückgesetzt");
          const st2030 = await client.commitReceiptCorrection("year-normal-2030", {
            id: "year-st-2030", type: "cancellation", total: -39, completedAt: "2030-12-31T23:55:00.000Z"
          }, state.receiptsRecord);
          const st2031 = await client.commitReceiptCorrection("year-normal-2031", {
            id: "year-st-2031", type: "cancellation", total: -39, date: "01.01.2031", completedAt: "2030-12-31T23:15:00.000Z"
          }, st2030.record);
          assertEqual(st2030.receipt.number, "FR-ST-2030-000001", "Stornokreis 2030 ist falsch");
          assertEqual(st2031.receipt.number, "FR-ST-2031-000001", "Stornokreis wurde 2031 nicht zurückgesetzt");
          const c2030 = await client.commitReceipt(profileDraft("year-credit-source-2030", st2031.settingsRecord, firstId, "2030-12-31T22:00:00.000Z"), st2031.settingsRecord, st2031.record);
          const c2031 = await client.commitReceipt(profileDraft("year-credit-source-2031", c2030.settingsRecord, firstId, "2030-12-31T23:20:00.000Z", {
            date: "01.01.2031"
          }), c2030.settingsRecord, c2030.receiptsRecord);
          const gs2030 = await client.commitReceiptCorrection(c2030.receipt.id, { id: "year-gs-2030", type: "credit", total: -10, reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }], completedAt: "2030-12-31T22:30:00.000Z" }, c2031.receiptsRecord);
          const gs2031 = await client.commitReceiptCorrection(c2031.receipt.id, { id: "year-gs-2031", type: "credit", total: -10, reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }], date: "01.01.2031", completedAt: "2030-12-31T23:30:00.000Z" }, gs2030.record);
          assertEqual(gs2030.receipt.number, "FR-GS-2030-000001", "Gutschriftkreis 2030 ist falsch");
          assertEqual(gs2031.receipt.number, "FR-GS-2031-000001", "Gutschriftkreis wurde 2031 nicht zurückgesetzt");
        }
      },
      {
        name: "MULTI-COMPANY-003: Parallelität, Doppelklick und Profilfehler verbrauchen keine doppelte Nummer",
        run: async () => {
          const first = context.makeClient("multi-number-parallel");
          const settings = twoProfileSettings(first.tenantId);
          const empty = api.snapshotReceipts({ receipts: [] }, first.tenantId);
          await first.writeSettings(settings);
          await seedBusinessRecordForTest(first, "receipts", empty);
          const second = api.createSettingsPersistence({ databaseName: context.databaseName, tenantId: first.tenantId });
          try {
            const [left, right] = await Promise.all([
              first.commitReceipt(profileDraft("parallel-left", settings, settings.companies[0].id, "2030-04-01T10:00:00.000Z"), settings, empty),
              second.commitReceipt(profileDraft("parallel-right", settings, settings.companies[0].id, "2030-04-01T10:00:01.000Z"), settings, empty)
            ]);
            assertDeepEqual([left.receipt.number, right.receipt.number].sort(), ["FR-2030-000001", "FR-2030-000002"], "Parallele Abschlüsse vergaben doppelte Nummern");
            const beforeFailure = await first.readSettings();
            const receiptsBeforeFailure = await first.readReceipts();
            await assertRejects(() => first.commitReceipt(profileDraft("foreign-area", beforeFailure, "company_podology_test", "2030-04-01T11:00:00.000Z", {
              businessAreaId: "hair", serviceLocationId: "location-company"
            }), beforeFailure, receiptsBeforeFailure), "COMPANY_REFERENCE_INVALID", "Profilfremder Geschäftsbereich");
            await assertRejects(() => first.commitReceipt(profileDraft("foreign-location", beforeFailure, settings.companies[0].id, "2030-04-01T11:05:00.000Z", {
              businessAreaId: "hair", serviceLocationId: "pod-location"
            }), beforeFailure, receiptsBeforeFailure), "COMPANY_REFERENCE_INVALID", "Profilfremder Leistungsort");
            const missingCompany = profileDraft("missing-company", beforeFailure, settings.companies[0].id, "2030-04-01T11:10:00.000Z");
            delete missingCompany.companyId;
            await assertRejects(() => first.commitReceipt(missingCompany, beforeFailure, receiptsBeforeFailure), "COMPANY_REFERENCE_INVALID", "Fehlende Unternehmensreferenz");
            assertDeepEqual((await first.readSettings()).companies.map(profile => profile.receiptSettings.numbering), beforeFailure.companies.map(profile => profile.receiptSettings.numbering), "Fehler verbrauchte eine Profilnummer");
            const sameDraft = profileDraft("parallel-double-click", beforeFailure, settings.companies[0].id, "2030-04-01T12:00:00.000Z");
            const [once, repeated] = await Promise.all([
              first.commitReceipt(sameDraft, beforeFailure, await first.readReceipts()),
              first.commitReceipt(sameDraft, beforeFailure, await first.readReceipts())
            ]);
            assertEqual(once.receipt.number, repeated.receipt.number, "Doppelklick erzeugte zwei Nummern für dieselbe stabile ID");
            assertEqual((await first.readReceipts()).receipts.filter(entry => entry.id === sameDraft.id).length, 1, "Doppelklick erzeugte zwei Belege");
          } finally {
            second.closeDatabase();
          }
        }
      },
      {
        name: "MULTI-COMPANY-003: Vollbackup und Restore erhalten Profilzähler und setzen exakt fort",
        run: async () => {
          const source = context.makeClient("multi-number-backup-source");
          const baseline = completeTenantSnapshotFixture(source.tenantId);
          baseline.stores.settings = twoProfileSettings(source.tenantId);
          await source.restoreTenantSnapshot(baseline);
          const settings = await source.readSettings();
          const firstProfile = await source.commitReceipt(profileDraft("fr-before-backup", settings, settings.companies[0].id, "2030-05-01T10:00:00.000Z"), settings, await source.readReceipts());
          assertEqual(firstProfile.receipt.number, "FR-2030-000001", "Profil-1-Ausgangszähler ist falsch");
          const backup = await source.exportTenantSnapshot();
          const restoredClient = api.createSettingsPersistence({ databaseName: createDatabaseName(), tenantId: source.tenantId });
          try {
            await restoredClient.restoreTenantSnapshot(backup);
            const restoredSettings = await restoredClient.readSettings();
            const nextProfile = await restoredClient.commitReceipt(profileDraft("fr-after-restore", restoredSettings, restoredSettings.companies[0].id, "2030-05-01T11:00:00.000Z"), restoredSettings, await restoredClient.readReceipts());
            assertEqual(nextProfile.receipt.number, "FR-2030-000002", "Restore setzte den Profil-1-Zähler zurück oder übersprang ihn");
            assert((await restoredClient.readReceipts()).receipts.some(entry => entry.number === "FR-2030-000001"), "Restore verlor den vorherigen Profilbeleg");
            const podDraft = profileDraft("pod-after-restore", nextProfile.settingsRecord, "company_podology_test", "2030-05-01T12:00:00.000Z");
            await assertRejects(() => restoredClient.commitReceipt(podDraft, nextProfile.settingsRecord, nextProfile.receiptsRecord),
              "COMPANY_ACTIVATION_REQUIRED", "Restore aktivierte Profil POD");
            assertEqual((await restoredClient.readSettings()).companies[1].receiptSettings.numbering.nextSequences.receipt["2030"], 1,
              "Restore oder Produktivsperre veränderte den POD-Zähler");
          } finally {
            const database = await restoredClient.openDatabase();
            database.close();
            restoredClient.closeDatabase();
            await deleteTestDatabase(database.name);
          }
        }
      },
      {
        name: "MULTI-COMPANY-004: Profilanlage erzeugt stabile getrennte Defaults und keine Lizenzkopie",
        run: async () => {
          const base = recordFixture("multi-company-create", "completed");
          const created = api.createCompanyProfileSettings(base, {
            profileCode: " pod ",
            createdAt: "2030-06-01T10:00:00.000Z",
            company: { name: "Podologie Süd", owner: "Paula Beispiel", street: "Südweg", houseNumber: "2", zip: "54321", city: "Sýstadt" }
          }, base.tenantId);
          assertEqual(created.companies.length, 2, "Zusatzprofil fehlt");
          const added = api.activeCompanyProfile(created);
          assert(added.id.startsWith("company_") && !added.id.includes("Podologie"), "Profil-ID ist nicht opaque");
          assertEqual(added.receiptSettings.numbering.profileCode, "POD", "Kürzel wurde nicht normalisiert");
          assertEqual(added.receiptSettings.numbering.nextSequences.receipt["2030"], 1, "Normalbeleg startet nicht bei 000001");
          assertEqual(added.receiptSettings.numbering.startSequences.cancellation, 1, "Storno startet nicht bei 000001");
          assertEqual(added.receiptSettings.numbering.startSequences.credit, 1, "Gutschrift startet nicht bei 000001");
          assert(added.license.licenseId !== base.companies[0].license.licenseId, "Lizenz von Profil 1 wurde kopiert");
          assertEqual(api.companyProductiveStatus(created, added.id).code, "activation_required", "Zusatzprofil ist unberechtigt produktiv");
          assert(created.businessAreas.some(area => area.companyId === added.id), "Geschäftsbereich fehlt am Zusatzprofil");
          assert(created.serviceLocations.some(location => location.companyId === added.id), "Leistungsort fehlt am Zusatzprofil");
        }
      },
      {
        name: "MULTI-COMPANY-004: Kürzel sind verpflichtend, sicher und installationsweit eindeutig",
        run: async () => {
          const base = recordFixture("multi-company-code", "completed");
          assertThrows(() => api.createCompanyProfileSettings(base, { profileCode: "P-1", company: { owner: "A", street: "Weg", houseNumber: "1", zip: "1", city: "Ort" } }, base.tenantId), "RECEIPT_PROFILE_CODE_REQUIRED", "Unsicheres Kürzel");
          const first = api.createCompanyProfileSettings(base, { profileCode: "POD", company: { owner: "A", street: "Weg", houseNumber: "1", zip: "1", city: "Ort" } }, base.tenantId);
          assertThrows(() => api.createCompanyProfileSettings(first, { profileCode: "pod", company: { owner: "B", street: "Weg", houseNumber: "2", zip: "1", city: "Ort" } }, base.tenantId), "RECEIPT_PROFILE_CODE_DUPLICATE", "Doppeltes Kürzel");
        }
      },
      {
        name: "MULTI-COMPANY-004: Bewusstes Kürzel für Profil 1 gilt nur künftig und setzt den Zähler nicht zurück",
        run: async () => {
          const client = context.makeClient("multi-company-primary-code");
          const settings = recordFixture(client.tenantId, "completed");
          const profile = settings.companies[0];
          assertEqual(profile.receiptSettings.numbering.mode, "legacy", "Profil 1 startete nicht im Legacy-Modus");
          profile.receiptSettings.numbering.mode = "profile";
          profile.receiptSettings.numbering.profileCode = "FR";
          await client.writeSettings(settings);
          const stored = await client.readSettings();
          const result = await client.commitReceipt(
            profileDraft("primary-after-code", stored, stored.companies[0].id, "2030-06-02T10:00:00.000Z"),
            stored,
            api.snapshotReceipts({ receipts: [] }, client.tenantId)
          );
          assertEqual(result.receipt.number, "FR-2030-000077", "Die bewusste Kürzelwahl setzte den bestehenden Nummernstand zurück");
          assertEqual(result.settingsRecord.companies[0].receiptSettings.numbering.nextSequences.receipt["2030"], 78,
            "Der Profil-1-Nummernstand wurde nach der Kürzelwahl nicht fortgesetzt");
        }
      },
      {
        name: "MULTI-COMPANY-004: Aktive Profiländerung erhält fremde Profile und Zuordnungen verlustfrei",
        run: async () => {
          const base = recordFixture("multi-company-merge", "completed");
          const created = api.createCompanyProfileSettings(base, { profileCode: "POD", company: { owner: "Paula", street: "Südweg", houseNumber: "2", zip: "54321", city: "Sýstadt" } }, base.tenantId);
          const addedId = created.activeCompanyId;
          const runtime = api.legacySettingsView(created);
          runtime.companySettings = { activeCompanyId: addedId };
          runtime.company.owner = "Paula Neu";
          runtime.businessAreas = created.businessAreas.filter(area => area.companyId === addedId);
          runtime.serviceLocations = created.serviceLocations.filter(location => location.companyId === addedId);
          runtime.receiptSettings = clone(api.activeCompanyProfile(created).receiptSettings);
          runtime.taxSettings = clone(api.activeCompanyProfile(created).taxSettings);
          runtime.paymentChoices = clone(api.activeCompanyProfile(created).paymentChoices);
          runtime.license = clone(api.activeCompanyProfile(created).license);
          runtime.tseSettings = clone(api.activeCompanyProfile(created).tseSettings);
          const merged = api.mergeActiveCompanySettings(created, runtime, "started", base.tenantId);
          assertEqual(api.companyProfileById(merged, addedId).company.owner, "Paula Neu", "Aktives Profil wurde nicht aktualisiert");
          assertDeepEqual(api.companyProfileById(merged, base.activeCompanyId), base.companies[0], "Profil 1 wurde beim Speichern verändert");
          assert(merged.businessAreas.some(area => area.companyId === base.activeCompanyId), "Fremder Geschäftsbereich ging verloren");
        }
      },
      {
        name: "MULTI-COMPANY-004: Deaktivierte Unternehmensanschrift bleibt nach Speichern und Reload deaktiviert",
        run: async () => {
          const client = context.makeClient("multi-company-location-checkbox");
          const base = recordFixture(client.tenantId, "completed");
          await client.writeSettings(base);
          const runtime = api.legacySettingsView(await client.readSettings());
          runtime.company.useAsServiceLocation = false;
          runtime.serviceLocations = runtime.serviceLocations.map(location => ({
            ...location,
            addressMode: "own",
            street: "Eigener Weg",
            houseNumber: "7",
            zip: "12345",
            city: "Teststadt"
          }));
          const merged = api.mergeActiveCompanySettings(await client.readSettings(), runtime, "completed", client.tenantId);
          await client.writeSettings(merged);
          const reloaded = await client.readSettings();
          assertEqual(api.activeCompanyProfile(reloaded).company.useAsServiceLocation, false,
            "Die deaktivierte Unternehmensanschrift wurde beim Reload wieder aktiviert");
          assert(reloaded.serviceLocations.every(location => location.addressMode === "own"),
            "Der eigenständige Leistungsort ging beim Speichern verloren");
        }
      },
      {
        name: "MULTI-COMPANY-004: Profilwechsel persistiert und Zusatzprofil bleibt produktiv gesperrt",
        run: async () => {
          const client = context.makeClient("multi-company-switch");
          const base = recordFixture(client.tenantId, "completed");
          const created = api.createCompanyProfileSettings(base, { profileCode: "POD", company: { owner: "Paula", street: "Südweg", houseNumber: "2", zip: "54321", city: "Sýstadt" } }, client.tenantId);
          await client.writeSettings(created);
          const reloaded = await client.readSettings();
          assertEqual(reloaded.activeCompanyId, created.activeCompanyId, "activeCompanyId ging beim Reload verloren");
          const area = reloaded.businessAreas.find(entry => entry.companyId === reloaded.activeCompanyId);
          const location = reloaded.serviceLocations.find(entry => entry.companyId === reloaded.activeCompanyId);
          const draft = profileDraft("blocked-second-profile", reloaded, reloaded.activeCompanyId, "2030-06-01T11:00:00.000Z", { businessAreaId: area.id, serviceLocationId: location.id });
          const numberingBefore = clone(reloaded.companies[1].receiptSettings.numbering);
          await assertRejects(() => client.commitReceipt(draft, reloaded, api.snapshotReceipts({ receipts: [] }, client.tenantId)), "COMPANY_ACTIVATION_REQUIRED", "Zusatzprofil ohne Aktivierung");
          assertDeepEqual((await client.readSettings()).companies[1].receiptSettings.numbering, numberingBefore, "Gesperrter Abschluss veränderte den Nummernkreis");
          const switched = clone(reloaded);
          switched.activeCompanyId = switched.companies[0].id;
          await client.writeSettings(switched);
          assertEqual((await client.readSettings()).activeCompanyId, switched.companies[0].id, "Rückwechsel wurde nicht persistiert");
        }
      },
      {
        name: "MULTI-COMPANY-004: Vollbackup und Restore erhalten Profile, aktiven Kontext und Sperrstatus",
        run: async () => {
          const source = context.makeClient("multi-company-backup");
          const base = completeTenantSnapshotFixture(source.tenantId);
          base.stores.settings = api.createCompanyProfileSettings(base.stores.settings, { profileCode: "POD", company: { owner: "Paula", street: "Südweg", houseNumber: "2", zip: "54321", city: "Sýstadt" } }, source.tenantId);
          const addedArea = base.stores.settings.businessAreas.find(area => area.companyId === base.stores.settings.activeCompanyId);
          addedArea.features.prescriptionDocumentation = true;
          await source.restoreTenantSnapshot(base);
          const exported = await source.exportTenantSnapshot();
          assertEqual(exported.stores.settings.companies.length, 2, "Backup enthält nicht beide Profile");
          assertEqual(exported.stores.settings.activeCompanyId, base.stores.settings.activeCompanyId, "Backup verlor activeCompanyId");
          assertEqual((await source.readCustomers()).customers.length, base.stores.customers.customers.length, "Globaler Kundenstamm wurde beim Profilwechsel gefiltert oder kopiert");
          await assertRejects(() => source.savePrescription(prescriptionFixture(source.tenantId, {
            id: "blocked-secondary-prescription",
            companyId: base.stores.settings.activeCompanyId,
            businessAreaId: addedArea.id,
            catalogItemId: null,
            treatmentText: "Konfigurationsprofil darf nicht produktiv schreiben"
          })), "COMPANY_ACTIVATION_REQUIRED", "Zusatzprofil-Rezept ohne Aktivierung");
          const target = api.createSettingsPersistence({ databaseName: createDatabaseName(), tenantId: source.tenantId });
          try {
            await target.restoreTenantSnapshot(exported);
            const restored = await target.readSettings();
            assertEqual(restored.companies.length, 2, "Restore verlor ein Profil");
            assertEqual(restored.activeCompanyId, exported.stores.settings.activeCompanyId, "Restore veränderte das aktive Profil");
            assert(!api.companyProductiveStatus(restored, restored.companies[1].id).productive, "Restore aktivierte das Zusatzprofil unberechtigt");
          } finally {
            const database = await target.openDatabase();
            database.close(); target.closeDatabase(); await deleteTestDatabase(database.name);
          }
        }
      },
      {
        name: "MULTI-COMPANY-004: Exportprojektion bleibt bis MULTI-COMPANY-005 sicher auf das aktive Profil begrenzt",
        run: async () => {
          const tenantId = "multi-company-active-export";
          const snapshot = completeTenantSnapshotFixture(tenantId);
          snapshot.stores.settings = api.createCompanyProfileSettings(snapshot.stores.settings, {
            profileCode: "POD",
            createdAt: "2030-01-01T08:00:00.000Z",
            company: { name: "Podologie Süd", owner: "Paula", street: "Südweg", houseNumber: "2", zip: "54321", city: "Sýstadt" }
          }, tenantId);
          const companyId = snapshot.stores.settings.activeCompanyId;
          const area = snapshot.stores.settings.businessAreas.find(entry => entry.companyId === companyId);
          const location = snapshot.stores.settings.serviceLocations.find(entry => entry.companyId === companyId);
          const activeReceipt = receiptDraftFixture("pod-export-receipt", {
            companyId,
            number: "POD-2030-000001",
            date: "15.01.2030",
            completedAt: "2030-01-15T10:00:00.000Z",
            sortKey: "2030-01-15T10:00:00.000Z",
            businessAreaId: area.id,
            businessAreaSnapshot: { id: area.id, label: area.label, visibleName: area.visibleName },
            serviceLocationId: location.id,
            serviceLocationSnapshot: { id: location.id, name: location.name },
            companySnapshot: clone(api.activeCompanyProfile(snapshot.stores.settings).company),
            customer: { id: "customer-anna", name: "Anna Muster" }
          });
          snapshot.stores.receipts = api.snapshotReceipts({
            receipts: [...snapshot.stores.receipts.receipts, activeReceipt]
          }, tenantId);
          const projection = exportApi.createExportProjection(snapshot, {
            exportType: "own-data",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all",
            includeCustomers: true
          });
          assertDeepEqual(projection.receipts.map(row => row.receiptNumber), ["POD-2030-000001"], "Export mischte Belege eines anderen Profils ein");
          assertEqual(projection.companyOwner, "Paula", "Export verwendete nicht das aktive Unternehmensprofil");
          assertDeepEqual(projection.customers.map(row => row.firstName), ["Anna"], "Eigene-Daten-Export verlor den globalen, fachlich zugeordneten Kunden");
        }
      }
    ];
  }

  function buildMultiCompanyBetaTestTests(context) {
    const betaBuild = "BETA-PREVIEW-006";
    const priorBetaBuild = "BETA-PREVIEW-003";
    const originalBetaBuild = "BETA-PREVIEW-002";
    const nonBetaBuild = "RELEASE-0.11.15";
    const disallowedBuilds = Object.freeze([
      "BETA-PREVIEW-007",
      "BETA-PREVIEW-006-DEV",
      "BETA-PREVIEW-006-TEST",
      "beta-preview-006",
      nonBetaBuild,
      "PRODUCTION",
      "",
      "BETA-PREVIEW-005-DEV",
      "BETA-PREVIEW-005-TEST",
      "RELEASE",
      "beta-preview-005",
      "UNKNOWN-BUILD"
    ]);
    const setupFixture = tenantId => {
      const snapshot = completeTenantSnapshotFixture(tenantId);
      snapshot.stores.settings = api.createCompanyProfileSettings(snapshot.stores.settings, {
        profileCode: "CTS",
        createdAt: "2030-07-01T08:00:00.000Z",
        company: {
          name: "Podologie Beta",
          owner: "Paula Beta",
          street: "Testweg",
          houseNumber: "2",
          zip: "54321",
          city: "Teststadt"
        }
      }, tenantId);
      const companyId = snapshot.stores.settings.activeCompanyId;
      // Productive receipt tests explicitly configure tax; a new profile remains undecided by default.
      api.activeCompanyProfile(snapshot.stores.settings).taxSettings.status = "vat";
      const area = snapshot.stores.settings.businessAreas.find(entry => entry.companyId === companyId);
      area.label = "Podologie";
      area.visibleName = "Podologie Beta";
      area.features = { prescriptionDocumentation: true };
      return { snapshot, companyId, areaId: area.id };
    };
    const companyDraft = (id, settings, completedAt, overrides = {}) => {
      const companyId = settings.activeCompanyId;
      const area = settings.businessAreas.find(entry => entry.companyId === companyId);
      const location = settings.serviceLocations.find(entry => entry.companyId === companyId);
      const [year, month, day] = completedAt.slice(0, 10).split("-");
      return receiptDraftFixture(id, {
        companyId,
        date: `${day}.${month}.${year}`,
        businessAreaId: area.id,
        businessAreaSnapshot: { id: area.id, label: area.label, visibleName: area.visibleName },
        serviceLocationId: location.id,
        serviceLocationSnapshot: {
          id: location.id, name: location.name, street: location.street, houseNumber: location.houseNumber,
          zip: location.zip, city: location.city
        },
        companySnapshot: clone(api.activeCompanyProfile(settings).company),
        completedAt,
        createdAt: completedAt,
        updatedAt: completedAt,
        sortKey: completedAt,
        ...overrides
      });
    };
    const enableBetaTest = async (client, fixture) => {
      await client.restoreTenantSnapshot(fixture.snapshot);
      const initial = await client.readSettings();
      const enabled = api.setCompanyBetaProductiveTest(
        initial,
        fixture.companyId,
        true,
        betaBuild,
        "2030-07-01T09:00:00.000Z"
      );
      return client.writeSettings(enabled);
    };

    return [
      {
        name: "MULTI-COMPANY-005: Gemeinsame Liste isoliert Filter, Identität, Snapshots und fremde Mutationen",
        run: async () => {
          const waitFor = async predicate => {
            for (let attempt = 0; attempt < 180; attempt += 1) {
              if (await predicate()) return;
              await new Promise(resolve => setTimeout(resolve, 50));
            }
            throw new Error("Gemeinsame Belegübersicht wurde nicht rechtzeitig bereit");
          };
          const [indexSource, cssSource] = await Promise.all([
            fetch("../index.html", { cache: "no-store" }).then(response => response.text()),
            fetch("../styles.css", { cache: "no-store" }).then(response => response.text())
          ]);
          // Development keeps release asset keys unchanged; inspect current CSS, not HTTP cache.
          const index = indexSource.replace(/<link rel="stylesheet"[^>]+>/, `<style>${cssSource}</style>`);
          const client = context.makeClient("receipt-view-filter", { appBuild: betaBuild });
          const fixture = setupFixture(client.tenantId);
          let settings = await enableBetaTest(client, fixture);
          const primaryId = settings.companies[0].id;
          let record = await client.readReceipts();
          for (const [id, companyId, date, open] of [
            ["view-a1", primaryId, "2030-07-02T10:00:00.000Z", false],
            ["view-a2", primaryId, "2030-07-02T12:00:00.000Z", false],
            ["view-b1", fixture.companyId, "2030-07-02T11:00:00.000Z", true],
            ["view-b2", fixture.companyId, "2030-07-02T13:00:00.000Z", false],
            ["view-b3", fixture.companyId, "2030-07-02T14:00:00.000Z", false]
          ]) {
            const draftSettings = clone(settings);
            draftSettings.activeCompanyId = companyId;
            const result = await client.commitReceipt(companyDraft(id, draftSettings, date,
              open ? { paymentStatus: "open", paymentMethod: null } : {}), settings, record);
            settings = result.settingsRecord;
            record = result.receiptsRecord;
          }
          record.receipts.filter(receipt => ["view-a1", "view-b1"].includes(receipt.id))
            .forEach(receipt => { receipt.number = receipt.receiptNumber = "2030-000001"; });
          record = await seedBusinessRecordForTest(client, "receipts", record);
          settings.activeCompanyId = primaryId;
          settings.companies[1].paymentChoices = [{ id: "paypal", title: "PayPal", active: true }];
          settings.companies[0].company.name = "Aktueller Name ohne erfundenes Kürzel mit sehr langem Unternehmensnamen";
          settings.companies[1].company.name = "Umbenannter aktueller Aussteller";
          await client.writeSettings(settings);
          const settingsBefore = await client.readSettings();
          const receiptsBefore = await client.readReceipts();
          const primaryReceipts = receiptsBefore.receipts.filter(receipt => receipt.companyId === primaryId);
          for (const width of [320, 390, 1280]) {
            const frame = document.createElement("iframe");
            frame.title = `Gemeinsame Belegübersicht ${width}px`;
            frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:844px;border:0`;
            setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "receipts", context.databaseName, { appBuild: betaBuild }));
            document.body.append(frame);
            try {
              const doc = () => frame.contentDocument;
              await waitFor(() => doc()?.querySelector("#receiptCompanyFilter"));
              const select = value => {
                const field = doc().querySelector("#receiptCompanyFilter");
                field.value = value;
                field.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
              };
              const visibleIds = () => [...doc().querySelectorAll(".receipt-admin-list [data-open-receipt]")].map(button => button.dataset.openReceipt);
              assertEqual(doc().querySelector("#receiptCompanyFilter").value, primaryId, "Standardfilter ist nicht Aktivprofil");
              assert(!visibleIds().includes("view-b1") && visibleIds().includes("view-a1"), "Standardliste vermischt Profile");
              select(fixture.companyId);
              assert(visibleIds().includes("view-b1") && !visibleIds().includes("view-a1"), "Einzelfilter B ist falsch");
              select("all");
              assert(visibleIds().includes("view-a1") && visibleIds().includes("view-b1"), "Gemeinsame Liste verliert Receipts");
              assertEqual(doc().querySelectorAll(".receipt-company-marker").length, visibleIds().length, "Unternehmensmarker fehlt");
              assert(doc().querySelector('[data-open-receipt="view-b1"] .receipt-company-marker').textContent === "CTS", "Explizites Kürzel fehlt");
              assert(!doc().querySelector('[data-open-receipt="view-a1"] .receipt-company-marker').textContent.includes("Aktueller Name"), "Historischer Aussteller durch Stammdaten ersetzt");
              const ids = visibleIds().filter(id => id.startsWith("view-"));
              assertDeepEqual(ids, ["view-b3", "view-b2", "view-a2", "view-b1", "view-a1"], "Chronologie gruppiert Unternehmen");
              const search = doc().querySelector("#receiptSearch");
              search.value = "2030-000001";
              search.dispatchEvent(new frame.contentWindow.Event("input", { bubbles: true }));
              assertEqual(visibleIds().length, 2, "Kollidierende Nummer wurde dedupliziert");
              assert(doc().querySelector(".receipt-list-summary strong").textContent.includes("78,00"), "Summe entspricht nicht gefilterten Belegen");
              const filter = doc().querySelector("#receiptCompanyFilter");
              assert(filter.labels.length && filter.getAttribute("aria-describedby"), "Filter ohne zugängliche Beschriftung");
              await waitFor(() => doc().querySelector("#receiptCompanyFilter").getBoundingClientRect().height >= 44);
              assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, `Überlauf bei ${width}px`);
              const areaBefore = doc().querySelector("#businessSwitcher").value;
              doc().querySelector('[data-open-receipt="view-b1"]').click();
              await waitFor(() => doc()?.querySelector("#receiptInternalNote"));
              assertEqual(doc().querySelector("#businessSwitcher").value, areaBefore, "Detail wechselt Geschäftsbereich");
              assertEqual((await client.readSettings()).activeCompanyId, primaryId, "Filter/Detail wechselt Aktivprofil");
              assertDeepEqual(await client.readSettings(), settingsBefore, "Reiner Filter schreibt Einstellungen");
              assertDeepEqual(await client.readReceipts(), receiptsBefore, "Reiner Filter schreibt Belege");
              doc().querySelector('[data-preview-receipt="view-b1"]').click();
              await waitFor(() => doc()?.querySelector(".receipt-paper"));
              assert(doc().querySelector(".receipt-paper").textContent.includes("Podologie Beta"), "Fremddokument verwendet aktuellen statt historischen Aussteller");
              doc().querySelector('[data-route="receipt-detail"]').click();
              await waitFor(() => doc()?.querySelector("#receiptInternalNote"));
              doc().querySelector('[data-document-output-action="qr"]').click();
              await waitFor(() => doc()?.querySelector("#qrFullscreen") && !doc().querySelector("#qrFullscreen").hidden);
              assert(doc().querySelector("#qrFullscreenCode svg"), "Fremdreceipt ohne QR");
              doc().querySelector("#qrFullscreenClose").click();
              assertEqual((await client.readSettings()).activeCompanyId, primaryId, "Dokumentaktion wechselt Aktivprofil");
              if (width === 1280) {
                doc().querySelector("#receiptInternalNote").value = "Nur Unternehmen B";
                doc().querySelector('[data-action="save-receipt-note"]').click();
                await waitFor(async () => (await client.readReceipts()).receipts.find(receipt => receipt.id === "view-b1").internalNote === "Nur Unternehmen B");
                await waitFor(() => doc()?.querySelector(".receipt-action-notice"));
                doc().querySelector('[data-record-payment="view-b1"]').click();
                await waitFor(() => doc()?.querySelector('[data-payment-capture-method="paypal"]'));
                assertEqual(doc().querySelectorAll("[data-payment-capture-method]").length, 1, "Zahlungsarten aus Aktivprofil");
                doc().querySelector('[data-payment-capture-method="paypal"]').click();
                await waitFor(async () => (await client.readReceipts()).receipts.find(receipt => receipt.id === "view-b1").paymentStatus === "paid");
                // Separate B origins: mutations are entered through the shared list.
                for (const [origin, action] of [["view-b2", "cancel-receipt"], ["view-b3", "credit"]]) {
                  doc().querySelector('[data-route="receipts"]').click();
                  await waitFor(() => doc()?.querySelector("#receiptCompanyFilter"));
                  select("all");
                  const field = doc().querySelector("#receiptSearch");
                  field.value = "";
                  field.dispatchEvent(new frame.contentWindow.Event("input", { bubbles: true }));
                  doc().querySelector(`[data-open-receipt="${origin}"]`).click();
                  await waitFor(() => doc()?.querySelector("#receiptInternalNote"));
                  if (action === "credit") {
                    doc().querySelector('[data-route="receipt-credit"]').click();
                    doc().querySelector('[data-action="create-full-credit"]').click();
                  } else doc().querySelector('[data-action="cancel-receipt"]').click();
                  await waitFor(() => doc()?.querySelector('#confirmDiscard'));
                  doc().querySelector('#confirmDiscard').click();
                  await waitFor(async () => (await client.readReceipts()).receipts.some(receipt => receipt.references?.originalReceiptId === origin));
                  await waitFor(() => doc()?.querySelector("#receiptInternalNote"));
                }
                const after = await client.readReceipts();
                assertDeepEqual(after.receipts.filter(receipt => receipt.companyId === primaryId), primaryReceipts, "Fremdmutation änderte A");
                assert(after.receipts.filter(receipt => receipt.references?.originalReceiptId?.startsWith("view-b")).every(receipt => receipt.companyId === fixture.companyId), "Korrektur im falschen Unternehmen");
                const afterSettings = await client.readSettings();
                assertEqual(afterSettings.activeCompanyId, primaryId, "Mutation änderte Aktivprofil");
                assertDeepEqual(afterSettings.companies[0].receiptSettings.numbering, settingsBefore.companies[0].receiptSettings.numbering, "Korrektur änderte A-Counter");
                const snapshot = await client.exportTenantSnapshot();
                assert(!JSON.stringify(snapshot).includes("receiptCompanyFilter"), "Ansichtsfilter im Backup");
                const projection = exportApi.createExportProjection(snapshot, {
                  periodType: "custom", dateFrom: "2030-07-01", dateTo: "2030-07-31", exportType: "tax-advisor"
                });
                assertEqual(projection.receipts.length, 2, "Ansichtsfilter erweitert Steuerberaterexport um B-Belege");
                const blocked = api.setCompanyBetaProductiveTest(afterSettings, fixture.companyId, false, betaBuild);
                await client.writeSettings(blocked);
                await assertRejects(() => client.saveReceiptNote("view-b1", "Gesperrt", {}, after), "COMPANY_ACTIVATION_REQUIRED", "A autorisiert B");
                await client.writeSettings(afterSettings);
              }
              assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Gemeinsame Liste verursacht Laufzeitfehler");
            } finally {
              frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase();
              frame.remove();
            }
          }
        }
      },
      {
        name: "MULTI-COMPANY-004D: Receipt-ID-Mutationen isolieren kollidierende Nummern in beiden Richtungen",
        run: async () => {
          const waitFor = async predicate => {
            for (let attempt = 0; attempt < 160; attempt += 1) {
              if (await predicate()) return;
              await new Promise(resolve => setTimeout(resolve, 50));
            }
            throw new Error("Receipt-ID-Ansicht wurde nicht rechtzeitig bereit");
          };
          for (const targetIndex of [0, 1]) {
            const client = context.makeClient(`receipt-id-collision-${targetIndex}`, { appBuild: betaBuild });
            const fixture = setupFixture(client.tenantId);
            let settings = await enableBetaTest(client, fixture);
            const ids = settings.companies.map(profile => profile.id);
            const receipts = [];
            let record = await client.readReceipts();
            for (let i = 0; i < 2; i += 1) {
              const draftSettings = clone(settings);
              draftSettings.activeCompanyId = ids[i];
              const committed = await client.commitReceipt(companyDraft(`collision-${i}`, draftSettings,
                "2030-07-02T10:00:00.000Z", { paymentStatus: "open", paymentMethod: null }), settings, record);
              settings = committed.settingsRecord;
              record = committed.receiptsRecord;
              receipts.push(committed.receipt);
            }
            record.receipts.forEach(receipt => {
              if (receipts.some(entry => entry.id === receipt.id)) receipt.number = receipt.receiptNumber = "2030-000001";
            });
            record = await seedBusinessRecordForTest(client, "receipts", record);
            settings.activeCompanyId = ids[1 - targetIndex];
            settings.companies[0].paymentChoices = [{ id: "cash", title: "Bar", active: true }, { id: "transfer", title: "Überweisung", active: true }];
            settings.companies[1].paymentChoices = [{ id: "paypal", title: "PayPal", active: true }];
            settings = await client.writeSettings(settings);
            const foreignCredited = await client.commitReceiptCorrection(receipts[1 - targetIndex].id, {
              id: `foreign-existing-credit-${targetIndex}`, type: "credit", total: -15, completedAt: "2030-07-02T11:00:00.000Z",
              reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1500 }]
            }, record);
            record = foreignCredited.record;
            settings = foreignCredited.settingsRecord;
            const target = record.receipts.find(receipt => receipt.id === receipts[targetIndex].id);
            const other = record.receipts.find(receipt => receipt.id === receipts[1 - targetIndex].id);
            const otherBefore = clone(other);
            const otherCounter = clone(settings.companies[1 - targetIndex].receiptSettings.numbering);
            const choice = settings.companies[targetIndex].paymentChoices[0];
            const foreignChoice = settings.companies[1 - targetIndex].paymentChoices[0];
            const blockedSettings = api.setCompanyBetaProductiveTest(settings, fixture.companyId, false, betaBuild);
            blockedSettings.activeCompanyId = ids[0];
            await client.writeSettings(blockedSettings);
            const blockedReceipt = record.receipts.find(receipt => receipt.companyId === fixture.companyId && receipt.receiptType === "receipt");
            await assertRejects(() => client.saveReceiptNote(blockedReceipt.id, "Gesperrt", {}, record), "COMPANY_ACTIVATION_REQUIRED", "Fremdes Aktivprofil darf Notizguard nicht umgehen");
            await assertRejects(() => client.recordReceiptPayment(blockedReceipt.id, { paymentMethod: "PayPal" }, record), "COMPANY_ACTIVATION_REQUIRED", "Fremdes Aktivprofil darf Zahlungsguard nicht umgehen");
            await assertRejects(() => client.commitReceiptCorrection(blockedReceipt.id, { id: `blocked-credit-${targetIndex}`, type: "credit", total: -1 }, record), "COMPANY_ACTIVATION_REQUIRED", "Fremdes Aktivprofil darf Korrekturguard nicht umgehen");
            await client.writeSettings(settings);
            const index = await fetch("../index.html", { cache: "no-store" }).then(response => response.text());
            for (const width of [320, 390]) {
              const frame = document.createElement("iframe");
              frame.title = `Receipt-ID ${targetIndex} bei ${width}px`;
              frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
              setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, `receipt/${target.id}`, context.databaseName, { appBuild: betaBuild }));
              document.body.append(frame);
              try {
                const doc = () => frame.contentDocument;
                await waitFor(() => doc()?.querySelector('[data-record-payment]'));
                assertEqual(doc().querySelector('[data-record-payment]').dataset.recordPayment, target.id, "Zahlungsbutton ohne stabile ID");
                doc().querySelector('[data-record-payment]').click();
                await waitFor(() => doc()?.querySelector('[data-payment-capture-method]'));
                const offered = [...doc().querySelectorAll('[data-payment-capture-method]')].map(button => button.dataset.paymentCaptureMethod);
                assertDeepEqual(offered, settings.companies[targetIndex].paymentChoices.map(entry => entry.id), "UI verwendet fremde Zahlungsarten");
                doc().querySelector('#bottomSheetClose').click();
                doc().querySelector('[data-route="receipt-credit"]').click();
                await waitFor(() => doc()?.querySelector('.credit-full-summary strong'));
                assert(doc().querySelector('.credit-full-summary strong').textContent.includes("39,00"), "Fremde Gutschrift reduzierte Ziel-Restbetrag");
                assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, "Receipt-Mutation läuft horizontal über");
                assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Receipt-ID-UI verursacht Laufzeitfehler");
                assertEqual((await client.readSettings()).activeCompanyId, ids[1 - targetIndex], "Detailöffnung wechselte Aktivprofil");
              } finally {
                frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase();
                frame.remove();
              }
            }
            await assertRejects(() => client.recordReceiptPayment(target.id, { paymentMethod: foreignChoice.title }, record), "INVALID_DATA", "Fremde Zahlungsart");
            await assertRejects(() => client.recordReceiptPayment(target.number, { paymentMethod: choice.title }, record), "RECEIPT_NOT_FOUND", "Nummer ist keine Mutations-ID");
            await assertRejects(() => client.saveReceiptNote(target.number, "Nicht speichern", {}, record), "RECEIPT_NOT_FOUND", "Notiz akzeptiert sichtbare Nummer");
            await assertRejects(() => client.commitReceiptCorrection(target.number, { id: `wrong-number-${targetIndex}`, type: "credit", total: -1 }, record), "RECEIPT_NOT_FOUND", "Korrektur akzeptiert sichtbare Nummer");
            const paid = await client.recordReceiptPayment(target.id, { paymentChoiceId: choice.id, paymentMethod: choice.title, amountCents: 3900 }, record);
            const noted = await client.saveReceiptNote(target.id, "Nur Zielunternehmen", {}, paid.record);
            assertDeepEqual(noted.record.receipts.find(receipt => receipt.id === other.id), otherBefore, "Fremder Beleg wurde geändert");
            const credited = await client.commitReceiptCorrection(target.id, { id: `credit-id-${targetIndex}`, type: "credit", total: -10, reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }], completedAt: "2030-07-02T12:00:00.000Z" }, noted.record);
            assertEqual(credited.receipt.companyId, target.companyId, "Gutschrift im falschen Unternehmen");
            assertEqual(credited.receipt.references.originalReceiptId, target.id, "Gutschrift ohne stabile Ursprungs-ID");
            assertDeepEqual(credited.receipt.companySnapshot, target.companySnapshot, "Gutschrift änderte historischen Aussteller");
            await assertRejects(() => client.commitReceiptCorrection(target.id, { id: `blocked-cancel-id-${targetIndex}`, type: "cancellation", total: -39 }, credited.record), "RECEIPT_NOT_CORRECTABLE", "Vollstorno nach Teilkorrektur");
            const cancelled = await client.commitReceiptCorrection(target.id, { id: `cancel-id-${targetIndex}`, type: "credit", isFull: true, total: -29, completedAt: "2030-07-02T13:00:00.000Z" }, credited.record);
            assertEqual(cancelled.receipt.companyId, target.companyId, "Storno im falschen Unternehmen");
            assertEqual(cancelled.receipt.references.originalReceiptId, target.id, "Storno ohne stabile Ursprungs-ID");
            assertDeepEqual(cancelled.settingsRecord.companies[1 - targetIndex].receiptSettings.numbering, otherCounter, "Fremder Zähler geändert");
            assertEqual(cancelled.settingsRecord.activeCompanyId, ids[1 - targetIndex], "Mutation wechselte Aktivprofil");
            assertDeepEqual(cancelled.record.receipts.find(receipt => receipt.id === other.id), otherBefore, "Korrektur änderte fremden Beleg");
            assertEqual((await client.readReceipts()).receipts.filter(receipt => receipt.number === target.number).length, 2, "Kollidierende Nummer nach Reload verloren");
            const snapshot = await client.exportTenantSnapshot();
            assertEqual(snapshot.stores.receipts.receipts.filter(receipt => receipt.number === target.number).length, 2, "Snapshot verliert profilbezogene Nummernkollision");
            const legacy = clone(snapshot);
            const legacyCredit = legacy.stores.receipts.receipts.find(receipt => receipt.id === credited.receipt.id);
            legacyCredit.references.originalReceiptId = null;
            legacyCredit.referenceId = null;
            assert(api.validateCompanyEntityReferences(legacy.stores.settings, legacy.stores), "Eindeutige profilgebundene Legacy-Referenz ging verloren");
            const ambiguousOrigin = clone(legacy.stores.receipts.receipts.find(receipt => receipt.id === target.id));
            ambiguousOrigin.id = `ambiguous-origin-${targetIndex}`;
            legacy.stores.receipts.receipts.push(ambiguousOrigin);
            assertThrows(() => api.validateCompanyEntityReferences(legacy.stores.settings, legacy.stores), "RECEIPT_REFERENCE_AMBIGUOUS", "Mehrdeutiger Legacy-Bezug darf nicht first-match wählen");
          }
        }
      },
      {
        name: "MULTI-COMPANY-004B: Beta-Gate bleibt von echter Lizenz und activation_required getrennt",
        run: async () => {
          const fixture = setupFixture("multi-company-beta-gate");
          const settings = fixture.snapshot.stores.settings;
          const primary = settings.companies[0];
          const additional = settings.companies[1];
          const licensesBefore = settings.companies.map(profile => clone(profile.license));
          const regular = api.companyProductiveStatus(settings, primary.id, betaBuild);
          const blocked = api.companyProductiveStatus(settings, additional.id, betaBuild);
          assert(regular.productive && regular.regularProductive && !regular.betaProductiveTestEffective,
            "Profil 1 wurde durch das Beta-Gate verändert");
          assertEqual(blocked.code, "activation_required", "Zusatzprofil verlor den echten Aktivierungsstatus");
          assert(!blocked.productive && blocked.betaProductiveTestAvailable, "Zusatzprofil ist ohne explizite Freigabe produktiv");
          assert(api.betaProductiveTestBuildAllowed(betaBuild), "BETA-PREVIEW-006 fehlt in der expliziten Allowlist");
          assertDeepEqual(api.constants.betaProductiveTestBuilds,
            ["BETA-PREVIEW-002", "BETA-PREVIEW-003", "BETA-PREVIEW-004", "BETA-PREVIEW-005", "BETA-PREVIEW-006"],
            "Beta-Allowlist wurde über die freigegebene exakte Ergänzung hinaus verändert");
          assert(api.betaProductiveTestBuildAllowed("BETA-PREVIEW-005"), "Bestehende BETA-PREVIEW-005-Freigabe ging verloren");
          assert(api.companyProductiveStatus(api.setCompanyBetaProductiveTest(settings, additional.id, true, "BETA-PREVIEW-005"), additional.id, "BETA-PREVIEW-005").productive, "Bestehender Beta-005-Modus ging verloren");
          assert(api.betaProductiveTestBuildAllowed("BETA-PREVIEW-004"), "Bestehende BETA-PREVIEW-004-Freigabe ging verloren");
          assert(api.companyProductiveStatus(api.setCompanyBetaProductiveTest(settings, additional.id, true, "BETA-PREVIEW-004"), additional.id, "BETA-PREVIEW-004").productive, "Bestehender Beta-004-Modus ging verloren");
          assert(api.betaProductiveTestBuildAllowed(priorBetaBuild), "BETA-PREVIEW-003 ging aus dem bestehenden Testvertrag verloren");
          assert(api.betaProductiveTestBuildAllowed(originalBetaBuild), "BETA-PREVIEW-002 ging aus dem bestehenden Testvertrag verloren");
          disallowedBuilds.forEach(build => {
            assert(!api.betaProductiveTestBuildAllowed(build), `Nicht erlaubter Build wurde akzeptiert: ${build || "<leer>"}`);
            assertThrows(() => api.setCompanyBetaProductiveTest(settings, additional.id, true, build),
              "COMPANY_BETA_TEST_BUILD_REQUIRED", `Nicht erlaubter Build ${build || "<leer>"}`);
          });
          assertThrows(() => api.setCompanyBetaProductiveTest(settings, primary.id, true, betaBuild),
            "COMPANY_BETA_TEST_PROFILE_INVALID", "Profil 1");
          const enabled = api.setCompanyBetaProductiveTest(settings, additional.id, true, betaBuild, "2030-07-01T09:00:00.000Z");
          const betaStatus = api.companyProductiveStatus(enabled, additional.id, betaBuild);
          assertEqual(betaStatus.code, "activation_required", "Beta-Freigabe täuschte reguläre Aktivierung vor");
          assert(betaStatus.productive && !betaStatus.regularProductive && betaStatus.betaProductiveTestEffective,
            "Explizite Beta-Freigabe öffnet den zentralen Guard nicht");
          assert(api.companyProductiveStatus(enabled, additional.id, priorBetaBuild).productive,
            "BETA-PREVIEW-003 akzeptierte das bestehende gespeicherte Beta-Flag nicht mehr");
          assert(api.companyProductiveStatus(enabled, additional.id, originalBetaBuild).productive,
            "BETA-PREVIEW-002 akzeptierte das bestehende gespeicherte Beta-Flag nicht mehr");
          disallowedBuilds.forEach(build => {
            assert(!api.companyProductiveStatus(enabled, additional.id, build).productive,
              `Nicht erlaubter Build akzeptierte ein gespeichertes Beta-Flag: ${build || "<leer>"}`);
          });
          assertDeepEqual(enabled.companies.map(profile => profile.license), licensesBefore, "Beta-Freigabe veränderte Lizenzreferenzen");
          assert(!JSON.stringify(enabled).includes("signedLicenseToken") && !JSON.stringify(enabled).includes("devicePrivateKey"),
            "Beta-Freigabe erzeugte Fake- oder Runtime-Lizenzdaten");
          const disabled = api.setCompanyBetaProductiveTest(enabled, additional.id, false, betaBuild, "2030-07-01T10:00:00.000Z");
          assert(!api.companyProductiveStatus(disabled, additional.id, betaBuild).productive, "Deaktivierung sperrte das Profil nicht");
          assertEqual(api.constants.databaseVersion, 9, "Beta-Testfreigabe veränderte das Datenbankschema");
        }
      },
      {
        name: "MULTI-COMPANY-004B: Produktiver Profilwechsel A→B→A bleibt profil- und nummernrein",
        run: async () => {
          const client = context.makeClient("multi-company-beta-switch", { appBuild: betaBuild });
          const fixture = setupFixture(client.tenantId);
          const enabled = await enableBetaTest(client, fixture);
          const primaryId = enabled.companies[0].id;
          const betaId = enabled.companies[1].id;
          const startBetaNumbering = clone(enabled.companies[1].receiptSettings.numbering);

          const firstPrimarySettings = clone(enabled);
          firstPrimarySettings.activeCompanyId = primaryId;
          await client.writeSettings(firstPrimarySettings);
          const firstPrimary = await client.commitReceipt(
            companyDraft("beta-switch-a1", firstPrimarySettings, "2031-01-02T10:00:00.000Z"),
            firstPrimarySettings,
            await client.readReceipts()
          );
          assertEqual(firstPrimary.receipt.companyId, primaryId, "Erster A-Beleg verlor Profil 1");
          assertDeepEqual(firstPrimary.settingsRecord.companies[1].receiptSettings.numbering, startBetaNumbering,
            "A-Beleg veränderte vor dem Wechsel den B-Nummernkreis");

          const betaSettings = clone(firstPrimary.settingsRecord);
          betaSettings.activeCompanyId = betaId;
          await client.writeSettings(betaSettings);
          const betaReceipt = await client.commitReceipt(
            companyDraft("beta-switch-b", betaSettings, "2031-01-02T11:00:00.000Z"),
            betaSettings,
            firstPrimary.receiptsRecord
          );
          assertEqual(betaReceipt.receipt.companyId, betaId, "B-Beleg verlor Profil 2");
          assert(betaReceipt.receipt.number.startsWith("CTS-2031-"), "B-Beleg verwendete nicht das CTS-Profilkürzel");
          const betaNumberingAfterB = clone(betaReceipt.settingsRecord.companies[1].receiptSettings.numbering);

          const secondPrimarySettings = clone(betaReceipt.settingsRecord);
          secondPrimarySettings.activeCompanyId = primaryId;
          await client.writeSettings(secondPrimarySettings);
          const secondPrimary = await client.commitReceipt(
            companyDraft("beta-switch-a2", secondPrimarySettings, "2031-01-02T12:00:00.000Z"),
            secondPrimarySettings,
            betaReceipt.receiptsRecord
          );
          assertEqual(secondPrimary.receipt.companyId, primaryId, "Zweiter A-Beleg verlor Profil 1");
          assertDeepEqual(secondPrimary.settingsRecord.companies[1].receiptSettings.numbering, betaNumberingAfterB,
            "Rückwechsel zu A veränderte den B-Nummernkreis");
          assertEqual(secondPrimary.receipt.customerId || secondPrimary.receipt.customer?.id, "customer-anna",
            "Globaler Kunde war nach dem Profilwechsel nicht mehr verwendbar");
        }
      },
      {
        name: "MULTI-COMPANY-004B: Beta-Profil nutzt unverändert atomare Profilnummern, Korrekturen und Notizen",
        run: async () => {
          const client = context.makeClient("multi-company-beta-receipts", { appBuild: betaBuild });
          const fixture = setupFixture(client.tenantId);
          let settings = await enableBetaTest(client, fixture);
          const primaryNumberingBefore = clone(settings.companies[0].receiptSettings.numbering);
          const first = await client.commitReceipt(
            companyDraft("beta-cts-1", settings, "2030-07-02T10:00:00.000Z"),
            settings,
            await client.readReceipts()
          );
          assertEqual(first.receipt.number, "CTS-2030-000001", "Erster Beta-Profilbeleg besitzt eine falsche Nummer");
          assertEqual(first.receipt.companyId, fixture.companyId, "Beta-Profilbeleg verlor companyId");
          assertEqual(first.receipt.companySnapshot.owner, "Paula Beta", "Beta-Profilbeleg besitzt den falschen Unternehmenssnapshot");
          const second = await client.commitReceipt(
            companyDraft("beta-cts-2", first.settingsRecord, "2030-07-02T11:00:00.000Z"),
            first.settingsRecord,
            first.receiptsRecord
          );
          assertEqual(second.receipt.number, "CTS-2030-000002", "Zweiter Beta-Profilbeleg zählte nicht korrekt weiter");
          assertDeepEqual(second.settingsRecord.companies[0].receiptSettings.numbering, primaryNumberingBefore,
            "Beta-Profilvorgang veränderte Profil 1");
          const noted = await client.saveReceiptNote(second.receipt.id, "Beta-Testnotiz", {
            label: "Interne Notiz aktualisiert", occurredAt: "2030-07-02T11:05:00.000Z"
          }, second.receiptsRecord);
          assertEqual(noted.receipt.internalNote, "Beta-Testnotiz", "Belegnotiz im Beta-Profil wurde nicht gespeichert");
          const cancelled = await client.commitReceiptCorrection(first.receipt.id, {
            id: "beta-cts-st-1", companyId: fixture.companyId, type: "cancellation", total: -39,
            completedAt: "2030-07-02T12:00:00.000Z"
          }, noted.record);
          assertEqual(cancelled.receipt.number, "CTS-ST-2030-000001", "Stornokreis des Beta-Profils ist falsch");
          const credited = await client.commitReceiptCorrection(second.receipt.id, {
            id: "beta-cts-gs-1", companyId: fixture.companyId, type: "credit", total: -10,
            reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }],
            completedAt: "2030-07-02T13:00:00.000Z"
          }, cancelled.record);
          assertEqual(credited.receipt.number, "CTS-GS-2030-000001", "Gutschriftkreis des Beta-Profils ist falsch");
          const numberingBeforeDisable = clone(credited.settingsRecord.companies[1].receiptSettings.numbering);
          const disabled = api.setCompanyBetaProductiveTest(credited.settingsRecord, fixture.companyId, false, betaBuild,
            "2030-07-02T14:00:00.000Z");
          await client.writeSettings(disabled);
          await assertRejects(() => client.commitReceipt(
            companyDraft("beta-after-disable", disabled, "2030-07-02T15:00:00.000Z"), disabled, credited.record
          ), "COMPANY_ACTIVATION_REQUIRED", "Deaktivierte Beta-Testfreigabe");
          assertDeepEqual((await client.readSettings()).companies[1].receiptSettings.numbering, numberingBeforeDisable,
            "Deaktivierung oder gesperrter Write setzte den Nummernkreis zurück");
          assert((await client.readReceipts()).receipts.some(receipt => receipt.id === first.receipt.id),
            "Deaktivierung löschte historische Testbelege");
        }
      },
      {
        name: "MULTI-COMPANY-004B: Gutscheine und globale Kunden bleiben trotz Beta-Gate profilrein",
        run: async () => {
          const client = context.makeClient("multi-company-beta-vouchers", { appBuild: betaBuild });
          const fixture = setupFixture(client.tenantId);
          let settings = await enableBetaTest(client, fixture);
          const customersBefore = clone(await client.readCustomers());
          const voucher = voucherDraftFixture("beta-cts-voucher", {
            companyId: fixture.companyId,
            reference: "vch_beta_cts",
            code: "FRKA-CTS0-0001",
            issuedValue: 50,
            currentValue: 50,
            createdAt: "2030-07-03T10:00:00.000Z"
          });
          const saleReceipt = voucherSaleReceiptFixture(voucher);
          Object.assign(saleReceipt, companyDraft(saleReceipt.id, settings, voucher.createdAt, {
            receiptKind: "voucher-sale", voucherReference: voucher.reference,
            items: voucherSaleReceiptFixture(voucher).items, total: voucher.issuedValue, originalTotal: voucher.issuedValue, discountTotal: 0
          }));
          const sale = await client.commitVoucherSale(
            saleReceipt, voucher, await configuredVoucherSaleFixture(client, settings), await client.readReceipts(), await client.readVouchers()
          );
          assertEqual(sale.receipt.companyId, fixture.companyId, "Gutscheinverkaufsbeleg verlor Profil 2");
          assertEqual(sale.voucher.companyId, fixture.companyId, "Gutschein verlor Profil 2");
          const redemptionDraft = companyDraft("beta-cts-redemption", sale.settingsRecord, "2030-07-03T11:00:00.000Z", {
            voucherReference: voucher.reference, total: 30, originalTotal: 30, paymentMethod: "Gutschein",
            items: [{ title: "Testleistung", quantity: 1, unitPrice: 30, total: 30, taxRate: 19, netTotal: 25.21, taxAmount: 4.79 }],
            netTotal: 25.21, taxTotal: 4.79, taxGroups: [{ rate: 19, net: 25.21, tax: 4.79, gross: 30 }]
          });
          const redemption = await client.commitVoucherRedemption(redemptionDraft, {
            voucherReference: voucher.reference, amountCents: 3000, occurredAt: "2030-07-03T11:00:00.000Z",
            date: "03.07.2030", time: "11:00"
          }, sale.settingsRecord, sale.receiptsRecord, sale.vouchersRecord);
          assertEqual(redemption.voucher.currentValueCents, 2000, "Gutschein-Restwert im Beta-Profil ist falsch");
          const primarySettings = clone(redemption.settingsRecord);
          primarySettings.activeCompanyId = primarySettings.companies[0].id;
          const primaryDraft = receiptDraftFixture("beta-cross-company-redemption", {
            companyId: primarySettings.activeCompanyId,
            voucherReference: voucher.reference,
            total: 10,
            originalTotal: 10,
            items: [{ title: "Testleistung", quantity: 1, unitPrice: 10, total: 10, taxRate: 19, netTotal: 8.4, taxAmount: 1.6 }],
            netTotal: 8.4, taxTotal: 1.6, taxGroups: [{ rate: 19, net: 8.4, tax: 1.6, gross: 10 }],
            completedAt: "2030-07-03T12:00:00.000Z"
          });
          await assertRejects(() => client.commitVoucherRedemption(primaryDraft, {
            voucherReference: voucher.reference, amountCents: 1000, occurredAt: "2030-07-03T12:00:00.000Z"
          }, primarySettings, redemption.receiptsRecord, redemption.vouchersRecord),
          "COMPANY_REFERENCE_INVALID", "Cross-Company-Gutscheineinlösung");
          assertDeepEqual(await client.readCustomers(), customersBefore, "Beta-Profil kopierte oder veränderte den globalen Kundenstamm");
          assert(redemption.receipt.customerId === "customer-anna" || redemption.receipt.customer?.id === "customer-anna",
            "Globaler Kunde konnte im Beta-Profil nicht verwendet werden");
        }
      },
      {
        name: "MULTI-COMPANY-004B: Podologie-Schreibpfad bleibt companyId-gebunden",
        run: async () => {
          const client = context.makeClient("multi-company-beta-podology", { appBuild: betaBuild });
          const fixture = setupFixture(client.tenantId);
          await enableBetaTest(client, fixture);
          const saved = await client.savePrescription(prescriptionFixture(client.tenantId, {
            id: "beta-profile-prescription",
            companyId: fixture.companyId,
            businessAreaId: fixture.areaId,
            catalogItemId: null,
            treatmentText: "Podologische Beta-Verordnung"
          }));
          assertEqual(saved.prescription.companyId, fixture.companyId, "Rezept verlor die Profilbindung");
          const settings = await client.readSettings();
          const receipts = await client.readReceipts();
          const draft = companyDraft("beta-profile-treatment", settings, "2030-07-03T15:00:00.000Z");
          const review = await client.reviewPrescriptionAssignment(draft, { prescriptionId: saved.prescription.id }, receipts);
          const treatment = await client.commitReceipt(draft, settings, receipts, {
            prescriptionId: saved.prescription.id,
            reviewToken: review.reviewToken,
            overrunConfirmed: review.overrunRequired,
            plausibilityConfirmed: review.plausibilityRequired
          }, {
            internalDocumentation: "Interne Beta-Behandlungsdokumentation",
            customerCareAdvice: "Pflegehinweis im Betatest"
          });
          assertEqual(treatment.treatmentRecord?.companyId, fixture.companyId,
            "Behandlungsdokumentation verlor die Profilbindung");
          assertEqual(treatment.treatmentRecord?.receiptId, treatment.receipt.id,
            "Behandlungsdokumentation verlor die Belegreferenz");
          await assertRejects(() => client.savePrescription(prescriptionFixture(client.tenantId, {
            id: "beta-cross-company-prescription",
            companyId: fixture.companyId,
            businessAreaId: "hair",
            catalogItemId: null
          })), "PRESCRIPTION_EDIT_DISABLED", "Cross-Company-Rezept");
        }
      },
      {
        name: "MULTI-COMPANY-004B: Backup, Restore, Nicht-Beta und Dokumentausgaben bleiben berechtigungsfrei",
        run: async () => {
          const source = context.makeClient("multi-company-beta-portability", { appBuild: betaBuild });
          const fixture = setupFixture(source.tenantId);
          const settings = await enableBetaTest(source, fixture);
          const committed = await source.commitReceipt(
            companyDraft("beta-portability-receipt", settings, "2030-07-04T10:00:00.000Z"),
            settings,
            await source.readReceipts()
          );
          source.closeDatabase();
          const reloadedSettings = await source.readSettings();
          assert(api.companyProductiveStatus(reloadedSettings, fixture.companyId, betaBuild).betaProductiveTestEffective,
            "Reload verlor die lokale Beta-Testfreigabe");
          assert((await source.readReceipts()).receipts.some(receipt => receipt.id === committed.receipt.id),
            "Reload verlor den Beta-Profilbeleg");
          const snapshot = await source.exportTenantSnapshot({ appVersion: "0.11.15", appBuild: betaBuild });
          const serialized = JSON.stringify(snapshot);
          assert(!serialized.includes("betaProductiveTest"), "Portable Sicherung enthält die lokale Beta-Testfreigabe");
          const encrypted = await backupApi.encryptTenantSnapshot(snapshot, "Beta-Test-Sicherungskennwort 2030");
          const portableSnapshot = await backupApi.decryptTenantSnapshot(encrypted, "Beta-Test-Sicherungskennwort 2030");
          assert(!JSON.stringify(portableSnapshot).includes("betaProductiveTest"), "Verschlüsselte Sicherung transportiert die Beta-Testfreigabe");
          const targetDatabaseName = createDatabaseName();
          const target = api.createSettingsPersistence({
            databaseName: targetDatabaseName,
            appBuild: betaBuild,
            tenantId: source.tenantId
          });
          try {
            await target.restoreTenantSnapshot(portableSnapshot);
            const restored = await target.readSettings();
            assert(!api.companyProductiveStatus(restored, fixture.companyId, betaBuild).productive,
              "Restore übertrug die Beta-Testfreigabe auf eine andere Installation");
            const restoredReceipts = await target.readReceipts();
            await assertRejects(() => target.commitReceipt(
              companyDraft("beta-restored-write", restored, "2030-07-04T11:00:00.000Z"), restored, restoredReceipts
            ), "COMPANY_ACTIVATION_REQUIRED", "Restore ohne lokale Beta-Freigabe");
          } finally {
            target.closeDatabase();
            await new Promise(resolve => setTimeout(resolve, 0));
            await deleteTestDatabase(targetDatabaseName);
          }

          const nonBeta = context.makeClient("multi-company-beta-non-beta", { appBuild: nonBetaBuild });
          const nonBetaFixture = setupFixture(nonBeta.tenantId);
          await nonBeta.restoreTenantSnapshot(nonBetaFixture.snapshot);
          const storedFlag = api.setCompanyBetaProductiveTest(
            await nonBeta.readSettings(), nonBetaFixture.companyId, true, betaBuild, "2030-07-04T12:00:00.000Z"
          );
          await nonBeta.writeSettings(storedFlag);
          const nonBetaReceipts = await nonBeta.readReceipts();
          await assertRejects(() => nonBeta.commitReceipt(
            companyDraft("beta-ignored-by-release", storedFlag, "2030-07-04T13:00:00.000Z"),
            storedFlag,
            nonBetaReceipts
          ), "COMPANY_ACTIVATION_REQUIRED", "Nicht-Beta-Build mit gespeichertem Flag");

          const projection = exportApi.createExportFiles(snapshot, {
            exportType: "own-data", periodType: "custom", dateFrom: "2030-07-01", dateTo: "2030-07-31",
            businessAreaId: "all", includeCustomers: true
          });
          assert(!JSON.stringify(projection).includes("betaProductiveTest"), "Export enthält Beta-Testmetadaten");
          const model = documentApi.createReceiptDocumentModel(committed.receipt, documentOptions());
          assert(!JSON.stringify(model).includes("betaProductiveTest"), "PDF-/Dokumentmodell enthält Beta-Testmetadaten");
          const pdfBytes = await documentApi.createPdfBytes(model);
          assert(!new TextDecoder().decode(pdfBytes).includes("betaProductiveTest"), "PDF enthält Beta-Testmetadaten");
          const publicBundle = await publicDocumentApi.createPublicBundle(model, {
            baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi
          });
          assert(!publicBundle.link.includes("betaProductiveTest") && !JSON.stringify(publicBundle).includes("betaProductiveTest"),
            "Public QR/Viewer enthält Beta-Testmetadaten");
        }
      },
      {
        name: "MULTI-COMPANY-004B: UI kennzeichnet Beta-Testmodus, Deaktivierung und Draft-Schutz explizit",
        run: async () => {
          const [appSource, cssSource] = await Promise.all([
            fetch("../js/app.js", { cache: "no-store" }).then(response => response.text()),
            fetch("../styles.css", { cache: "no-store" }).then(response => response.text())
          ]);
          assert(appSource.includes("Beta-Testfreigabe") && appSource.includes("Dies ist keine reguläre Lizenz"),
            "Eindeutige Beta-/Lizenzabgrenzung fehlt in der UI");
          assert(appSource.includes("Für Betatest freigeben") && appSource.includes("Beta-Testfreigabe deaktivieren"),
            "Aktivierung oder Deaktivierung fehlt in der UI");
          assert(appSource.includes("companyProductiveStatus(currentSettingsRecord, profile.id, data.build)"),
            "UI verwendet nicht die kanonische Buildkennung");
          assert(!appSource.includes("beta.frecka.app"), "Beta-Gate verwendet eine fragile Hostname-Erkennung");
          assert(appSource.includes("Bitte schließe oder verwirf zuerst den offenen Entwurf"), "Draft-Schutz ging verloren");
          assert(cssSource.includes(".company-beta-test-card") && cssSource.includes("@media (max-width: 390px)"),
            "Mobile-First-Darstellung der Beta-Testfreigabe fehlt");
        }
      },
      {
        name: "MULTI-COMPANY-004B: Beta-Testfreigabe ist bei 320/390 px bedienbar und sofort wirksam",
        run: async () => {
          const index = await (await fetch("../index.html", { cache: "no-store" })).text();
          const waitFor = async predicate => {
            for (let attempt = 0; attempt < 160; attempt += 1) {
              if (await predicate()) return;
              await new Promise(resolve => setTimeout(resolve, 50));
            }
            throw new Error(`Beta-Testfreigabe wurde nicht rechtzeitig bereit: ${predicate.toString()}`);
          };
          for (const width of [320, 390]) {
            const client = context.makeClient(`multi-company-beta-ui-${width}`, { appBuild: betaBuild });
            const fixture = setupFixture(client.tenantId);
            await enableBetaTest(client, fixture);
            const frame = document.createElement("iframe");
            frame.title = `Beta-Testfreigabe ${width} px`;
            frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
            setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "settings-company", context.databaseName, { appBuild: betaBuild }));
            document.body.append(frame);
            try {
              const doc = () => frame.contentDocument;
              await waitFor(() => doc()?.querySelector('[data-company-beta-test="disable"]'));
              const card = doc().querySelector(".company-beta-test-card");
              assert(card.innerText.includes("Beta-Testmodus aktiv") && card.innerText.includes("keine reguläre Lizenz"),
                "Aktive Beta-Testfreigabe ist nicht eindeutig erklärt");
              assert(card.querySelector("button").getBoundingClientRect().height >= 44, "Beta-Testaktion unterschreitet das Touch-Ziel");
              assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth,
                `Beta-Testfreigabe läuft bei ${width} px horizontal über`);
              card.querySelector('[data-company-beta-test="disable"]').click();
              await waitFor(async () => !api.companyProductiveStatus(await client.readSettings(), fixture.companyId, betaBuild).productive);
              await waitFor(() => doc()?.querySelector('[data-company-beta-test="enable"]'));
              doc().querySelector('[data-company-beta-test="enable"]').click();
              await waitFor(async () => api.companyProductiveStatus(await client.readSettings(), fixture.companyId, betaBuild).betaProductiveTestEffective);
              assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth,
                `Aktivierte Beta-Testfreigabe läuft bei ${width} px horizontal über`);
              assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Beta-Testfreigabe verursachte UI-Laufzeitfehler");
            } finally {
              frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase();
              frame.remove();
            }
          }
        }
      },
      {
        name: "MULTI-COMPANY-004C: Header verwendet kanonischen Kontextwechsel ohne neue Datenwahrheit",
        run: async () => {
          const [indexSource, appSource, cssSource] = await Promise.all([
            fetch("../index.html", { cache: "no-store" }).then(response => response.text()),
            fetch("../js/app.js", { cache: "no-store" }).then(response => response.text()),
            fetch("../styles.css", { cache: "no-store" }).then(response => response.text())
          ]);
          assert(indexSource.includes('id="contextSwitcher"') && indexSource.includes('aria-controls="bottomSheet"')
            && indexSource.includes('aria-expanded="false"'), "Semantischer Header-Context-Switcher fehlt");
          assert(appSource.includes("await switchActiveCompany(contextCompanySwitch.dataset.contextCompanyId)"),
            "Home-Switcher verwendet nicht den kanonischen Unternehmenswechsel");
          assert(appSource.includes("allCompanyBusinessAreas().filter(area => area.companyId === companyId"),
            "Geschäftsbereiche werden nicht explizit am aktiven Unternehmen begrenzt");
          assert(appSource.includes("Bitte schließe oder verwirf zuerst den offenen Entwurf. Er wird nicht automatisch einem anderen Unternehmen zugeordnet."),
            "Zentraler Draft-Schutz ging verloren");
          assert(!appSource.includes("contextSwitcherActiveCompanyId"), "Parallele activeCompanyId-Wahrheit wurde eingeführt");
          assert(cssSource.includes(".context-switcher") && cssSource.includes(".context-option")
            && cssSource.includes("min-height: 54px"), "Mobile Context-Switcher-Darstellung oder Touch-Ziel fehlt");
        }
      },
      {
        name: "MULTI-COMPANY-004C: Single Company behält die einfache Geschäftsbereichsauswahl bei 320/390 px",
        run: async () => {
          const index = await (await fetch("../index.html", { cache: "no-store" })).text();
          const waitFor = async predicate => {
            for (let attempt = 0; attempt < 160; attempt += 1) {
              if (await predicate()) return;
              await new Promise(resolve => setTimeout(resolve, 50));
            }
            throw new Error("Single-Company-Context-Switcher wurde nicht rechtzeitig bereit");
          };
          const oneAreaClient = context.makeClient("context-single-one-area", { appBuild: betaBuild });
          const oneAreaSnapshot = completeTenantSnapshotFixture(oneAreaClient.tenantId);
          const oneAreaSettings = oneAreaSnapshot.stores.settings;
          const oneAreaCompanyId = oneAreaSettings.activeCompanyId;
          const onlyArea = oneAreaSettings.businessAreas.find(area => area.companyId === oneAreaCompanyId);
          assert(onlyArea, "Single-Company-Fixture besitzt keinen Geschäftsbereich");
          oneAreaSettings.businessAreas.filter(area => area.companyId === oneAreaCompanyId).forEach(area => {
            area.active = area.id === onlyArea.id;
            area.isDefault = area.id === onlyArea.id;
          });
          await oneAreaClient.restoreTenantSnapshot(oneAreaSnapshot);
          const oneAreaFrame = document.createElement("iframe");
          oneAreaFrame.title = "Single Company mit einem Geschäftsbereich";
          oneAreaFrame.style.cssText = "position:fixed;left:-2000px;top:0;width:320px;height:807px;border:0";
          setIsolatedAppFrame(oneAreaFrame, isolatedAppMarkup(index, oneAreaClient, "home", context.databaseName, { appBuild: betaBuild }));
          document.body.append(oneAreaFrame);
          try {
            const doc = () => oneAreaFrame.contentDocument;
            await waitFor(() => doc()?.querySelector(".hero-card"));
            assert(doc().querySelector("#businessSwitcherWrap").hidden,
              "Ein Unternehmen mit einem Bereich zeigt unnötige Kontextauswahl");
            assert(doc().querySelector("#contextSwitcher").hidden,
              "Ein Unternehmen mit einem Bereich zeigt eine Unternehmensauswahl");
          } finally {
            oneAreaFrame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase();
            oneAreaFrame.remove();
          }
          for (const width of [320, 390]) {
            const client = context.makeClient(`context-single-${width}`, { appBuild: betaBuild });
            const snapshot = completeTenantSnapshotFixture(client.tenantId);
            const settings = snapshot.stores.settings;
            const companyId = settings.activeCompanyId;
            const firstArea = settings.businessAreas.find(area => area.companyId === companyId);
            const firstLocation = settings.serviceLocations.find(location => location.companyId === companyId);
            assert(firstArea && firstLocation, "Single-Company-Fixture ist unvollständig");
            let secondArea = settings.businessAreas.find(area => area.companyId === companyId && area.id !== firstArea.id);
            if (!secondArea) {
              secondArea = {
                ...clone(firstArea), id: `single-area-${width}`, label: "Zweiter Geschäftsbereich",
                isDefault: false, defaultServiceLocationId: firstLocation.id
              };
              settings.businessAreas.push(secondArea);
              firstLocation.businessAreaIds = [...new Set([...(firstLocation.businessAreaIds || []), secondArea.id])];
            }
            settings.businessAreas.filter(area => area.companyId === companyId).forEach((area, areaIndex) => {
              area.active = areaIndex < 2;
              area.isDefault = area.id === firstArea.id;
            });
            await client.restoreTenantSnapshot(snapshot);
            const frame = document.createElement("iframe");
            frame.title = `Single-Company-Kontext ${width} px`;
            frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
            setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "home", context.databaseName, { appBuild: betaBuild }));
            document.body.append(frame);
            try {
              const doc = () => frame.contentDocument;
              await waitFor(() => doc()?.querySelector("#businessSwitcher")?.options.length >= 2);
              assert(doc().querySelector("#contextSwitcher").hidden, "Single Company zeigt unnötige Unternehmensauswahl");
              const select = doc().querySelector("#businessSwitcher");
              assert(!select.hidden && !doc().querySelector("#businessSwitcherWrap").hidden,
                "Bestehende Geschäftsbereichsauswahl wurde bei Single Company entfernt");
              select.value = secondArea.id;
              select.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
              await waitFor(() => doc()?.querySelector("#businessSwitcher")?.value === secondArea.id);
              assertEqual(doc().querySelector(".hero-card .eyebrow")?.textContent, secondArea.label,
                "Geschäftsbereichswechsel aktualisiert die Startseite nicht");
              assert(select.getBoundingClientRect().height >= 44, "Single-Company-Auswahl unterschreitet das Touch-Ziel");
              assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth,
                `Single-Company-Header läuft bei ${width} px horizontal über`);
              assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Single-Company-Umschalter verursachte Laufzeitfehler");
              doc().querySelector('[data-route="receipts"]').click();
              await waitFor(() => doc()?.querySelector(".receipts-page"));
              assert(!doc().querySelector("#receiptCompanyFilter"), "Single Company zeigt unnötigen Belegfilter");
            } finally {
              frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase();
              frame.remove();
            }
          }
        }
      },
      {
        name: "MULTI-COMPANY-004C: Multi-Company-Wechsel bleibt profilrein, responsiv und draftgeschützt",
        run: async () => {
          const index = await (await fetch("../index.html", { cache: "no-store" })).text();
          const waitFor = async (predicate, label) => {
            for (let attempt = 0; attempt < 180; attempt += 1) {
              if (await predicate()) return;
              await new Promise(resolve => setTimeout(resolve, 50));
            }
            throw new Error(`${label} wurde nicht rechtzeitig bereit`);
          };
          const client = context.makeClient("context-multi", { appBuild: betaBuild });
          const fixture = setupFixture(client.tenantId);
          const settings = fixture.snapshot.stores.settings;
          const primaryId = settings.companies[0].id;
          const betaProfile = api.companyProfileById(settings, fixture.companyId);
          betaProfile.company.name = "Coaching | Training | Supervision mit sehr langem Unternehmensnamen";
          const betaArea = settings.businessAreas.find(area => area.id === fixture.areaId);
          const betaLocation = settings.serviceLocations.find(location => location.companyId === fixture.companyId);
          betaArea.label = "Coaching und systemische Supervision";
          const secondBetaArea = {
            ...clone(betaArea), id: "context-beta-training", label: "Training für Teams und Organisationen",
            visibleName: "Training", isDefault: false, defaultServiceLocationId: betaLocation.id
          };
          settings.businessAreas.push(secondBetaArea);
          betaLocation.businessAreaIds = [...new Set([...(betaLocation.businessAreaIds || []), secondBetaArea.id])];
          await client.restoreTenantSnapshot(fixture.snapshot);
          const blockedFrame = document.createElement("iframe");
          blockedFrame.title = "Multi-Company-Kontext ohne Beta-Freigabe";
          blockedFrame.style.cssText = "position:fixed;left:-2000px;top:0;width:390px;height:844px;border:0";
          setIsolatedAppFrame(blockedFrame, isolatedAppMarkup(index, client, "home", context.databaseName, { appBuild: betaBuild }));
          document.body.append(blockedFrame);
          try {
            const doc = () => blockedFrame.contentDocument;
            await waitFor(() => doc()?.querySelector("#contextSwitcher") && !doc().querySelector("#contextSwitcher").hidden,
              "Gesperrter Multi-Company-Header");
            assert(doc().querySelector('[data-action="new-receipt"]').disabled,
              "Zusatzprofil ohne Beta-Freigabe ist im Home-Kontext produktiv");
            doc().querySelector("#contextSwitcher").click();
            assert(doc().querySelector(`[data-context-company-id="${fixture.companyId}"]`).innerText.includes("Aktivierung erforderlich"),
              "Context-Switcher beschönigt den Status des gesperrten Zusatzprofils");
            assert(!doc().querySelector(".context-switcher-sheet-content").innerText.includes("freigeben"),
              "Context-Switcher bietet unzulässig eine Beta- oder Lizenzfreigabe an");
          } finally {
            blockedFrame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase();
            blockedFrame.remove();
          }
          const betaEnabledSettings = api.setCompanyBetaProductiveTest(
            await client.readSettings(), fixture.companyId, true, betaBuild, "2030-07-05T08:00:00.000Z"
          );
          await client.writeSettings(betaEnabledSettings);
          const foreignDraftSettings = clone(betaEnabledSettings);
          foreignDraftSettings.activeCompanyId = fixture.companyId;
          await client.commitReceipt(companyDraft("context-foreign-draft", foreignDraftSettings,
            "2030-07-05T09:00:00.000Z"), betaEnabledSettings, await client.readReceipts());
          const initialSettings = await client.readSettings();
          const numberingBefore = initialSettings.companies.map(profile => clone(profile.receiptSettings.numbering));
          const customersBefore = clone(await client.readCustomers());
          const receiptsBefore = clone(await client.readReceipts());

          const frame = document.createElement("iframe");
          frame.title = "Multi-Company-Kontext 320 px";
          frame.style.cssText = "position:fixed;left:-2000px;top:0;width:320px;height:807px;border:0";
          setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "home", context.databaseName, { appBuild: betaBuild }));
          document.body.append(frame);
          try {
            const doc = () => frame.contentDocument;
            await waitFor(() => doc()?.querySelector("#contextSwitcher") && !doc().querySelector("#contextSwitcher").hidden,
              "Multi-Company-Header");
            const switchButton = doc().querySelector("#contextSwitcher");
            assert(switchButton.innerText.includes("CTS") && switchButton.innerText.includes(betaArea.label),
              "Kompakter aktiver Unternehmens-/Bereichskontext ist falsch");
            assert(switchButton.getBoundingClientRect().height >= 44, "Context-Switcher unterschreitet das Touch-Ziel");
            assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth,
              "Lange Kontextnamen laufen bei 320 px horizontal über");

            switchButton.click();
            await waitFor(() => !doc().querySelector("#bottomSheetBackdrop").hidden, "Kontextauswahl");
            assertEqual(switchButton.getAttribute("aria-expanded"), "true", "aria-expanded bildet den offenen Zustand nicht ab");
            assertEqual(doc().body.style.overflow, "hidden", "Overlay sperrt Body-Scrolling nicht");
            const companyButtons = [...doc().querySelectorAll("[data-context-company-id]")];
            assertEqual(companyButtons.length, 2, "Unternehmensprofile fehlen in der Kontextauswahl");
            assert(doc().querySelector(`[data-context-company-id="${fixture.companyId}"]`).getAttribute("aria-current") === "true",
              "Aktives Unternehmen ist nicht semantisch markiert");
            assert(doc().querySelector(`[data-context-company-id="${fixture.companyId}"]`).innerText.includes("Beta-Testmodus"),
              "Beta-Teststatus wird im Kontext falsch dargestellt");
            const betaAreaIds = new Set(settings.businessAreas.filter(area => area.companyId === fixture.companyId && area.active !== false).map(area => area.id));
            const offeredBetaAreaIds = [...doc().querySelectorAll("[data-context-business-area-id]")].map(button => button.dataset.contextBusinessAreaId);
            assertDeepEqual(offeredBetaAreaIds.sort(), [...betaAreaIds].sort(), "Fremde Geschäftsbereiche erscheinen im Beta-Profil");
            doc().querySelector(`[data-context-business-area-id="${secondBetaArea.id}"]`).click();
            await waitFor(() => doc()?.querySelector("#contextBusinessAreaLabel")?.textContent === secondBetaArea.label,
              "Geschäftsbereichswechsel innerhalb Profil B");
            assertEqual((await client.readSettings()).activeCompanyId, fixture.companyId,
              "Geschäftsbereichswechsel veränderte activeCompanyId");
            doc().querySelector("#contextSwitcher").click();

            doc().querySelector(`[data-context-company-id="${primaryId}"]`).click();
            await waitFor(async () => (await client.readSettings()).activeCompanyId === primaryId, "Wechsel B→A");
            await waitFor(() => doc()?.querySelector(`[data-context-company-id="${primaryId}"][aria-current="true"]`), "Aktivmarkierung Profil A");
            const primaryAreaIds = new Set(settings.businessAreas.filter(area => area.companyId === primaryId && area.active !== false).map(area => area.id));
            const offeredPrimaryAreaIds = [...doc().querySelectorAll("[data-context-business-area-id]")].map(button => button.dataset.contextBusinessAreaId);
            assertDeepEqual(offeredPrimaryAreaIds.sort(), [...primaryAreaIds].sort(), "Profil A zeigt profilfremde Geschäftsbereiche");
            assert(offeredPrimaryAreaIds.every(areaId => !betaAreaIds.has(areaId)), "Cross-Company-Geschäftsbereich blieb nach Wechsel aktiv");
            assert(offeredPrimaryAreaIds.length > 1, "Profil A besitzt keinen prüfbaren zweiten Geschäftsbereich");
            const selectedPrimaryAreaId = doc().querySelector('[data-context-business-area-id][aria-current="true"]').dataset.contextBusinessAreaId;
            const alternatePrimaryAreaId = offeredPrimaryAreaIds.find(areaId => areaId !== selectedPrimaryAreaId);
            const alternatePrimaryArea = settings.businessAreas.find(area => area.id === alternatePrimaryAreaId);
            doc().querySelector(`[data-context-business-area-id="${alternatePrimaryAreaId}"]`).click();
            await waitFor(() => doc()?.querySelector("#contextBusinessAreaLabel")?.textContent === alternatePrimaryArea.label,
              "Geschäftsbereichswechsel innerhalb Profil A");
            doc().querySelector("#contextSwitcher").click();
            doc().querySelector(`[data-context-business-area-id="${selectedPrimaryAreaId}"]`).click();
            await waitFor(() => doc()?.querySelector("#contextBusinessAreaLabel")?.textContent
              === settings.businessAreas.find(area => area.id === selectedPrimaryAreaId).label,
            "Rückwechsel zum Standardbereich in Profil A");
            doc().querySelector("#contextSwitcher").click();
            doc().querySelector("#bottomSheetClose").click();
            assertEqual(switchButton.getAttribute("aria-expanded"), "false", "aria-expanded blieb nach Schließen aktiv");
            assertEqual(doc().body.style.overflow, "", "Body-Scrolling blieb nach Schließen gesperrt");

            switchButton.click();
            const lastFocusable = [...doc().querySelectorAll("#bottomSheet button")].at(-1);
            lastFocusable.focus();
            lastFocusable.dispatchEvent(new frame.contentWindow.KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
            assertEqual(doc().activeElement, doc().querySelector("#bottomSheetClose"), "Fokus bleibt nicht im Overlay");
            doc().dispatchEvent(new frame.contentWindow.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
            assert(doc().querySelector("#bottomSheetBackdrop").hidden, "Escape schließt die Kontextauswahl nicht");
            assertEqual(doc().activeElement, switchButton, "Fokus kehrt nach dem Schließen nicht zum Auslöser zurück");

            doc().querySelector('[data-action="new-receipt"]').click();
            await waitFor(() => doc()?.querySelector("[data-toggle-item]"), "Katalog für Draft-Test");
            doc().querySelector("[data-toggle-item]").click();
            await waitFor(() => doc()?.querySelector(".compact-cart.has-items"), "Offener Belegentwurf");
            doc().querySelector("#contextSwitcher").click();
            doc().querySelector(`[data-context-company-id="${fixture.companyId}"]`).click();
            await waitFor(() => doc()?.querySelector(".context-switcher-notice.is-error"), "Draft-Schutzmeldung");
            assert(doc().querySelector(".context-switcher-notice").innerText.includes("offenen Entwurf"),
              "Draft-Schutz meldet den blockierten Wechsel nicht");
            assertEqual((await client.readSettings()).activeCompanyId, primaryId, "Draft-Schutz ließ activeCompanyId wechseln");
            assert(doc().querySelector(".compact-cart.has-items"), "Blockierter Wechsel verwarf den Draft");
            doc().querySelector("#bottomSheetClose").click();
            const cartBefore = doc().querySelector(".compact-cart-summary > span").textContent
              + doc().querySelector(".compact-cart-summary > strong").textContent;
            const businessBefore = doc().querySelector("#businessSwitcher").value;
            doc().querySelector('[data-route="receipts"]').click();
            await waitFor(() => doc()?.querySelector("#receiptCompanyFilter"), "Belegfilter mit offenem Entwurf");
            for (const value of [fixture.companyId, "all"]) {
              const filter = doc().querySelector("#receiptCompanyFilter");
              filter.value = value;
              filter.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
              assert(doc().querySelector("#bottomSheetBackdrop").hidden, "Ansichtsfilter löst Draft-Guard aus");
              assertEqual(doc().querySelector("#businessSwitcher").value, businessBefore, "Ansichtsfilter ändert Bereich");
            }
            doc().querySelector('[data-open-receipt="context-foreign-draft"]').click();
            await waitFor(() => doc()?.querySelector("#receiptInternalNote"), "Fremdreceipt bei offenem Entwurf");
            assertEqual(doc().querySelector("#businessSwitcher").value, businessBefore, "Fremdreceipt ändert Draft-Bereich");
            assertEqual((await client.readSettings()).activeCompanyId, primaryId, "Fremdreceipt wechselt Draft-Unternehmen");
            doc().querySelector('[data-route="home"]').click();
            await waitFor(() => doc()?.querySelector('[data-action="resume-receipt"]'), "Entwurf auf Startseite");
            doc().querySelector('[data-action="resume-receipt"]').click();
            await waitFor(() => doc()?.querySelector(".compact-cart.has-items"), "Unveränderter Entwurf nach Ansichtsfilter");
            assertEqual(doc().querySelector(".compact-cart-summary > span").textContent
              + doc().querySelector(".compact-cart-summary > strong").textContent, cartBefore, "Ansichtsfilter veränderte Entwurf");
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Context-Switcher verursachte UI-Laufzeitfehler");
          } finally {
            frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase();
            frame.remove();
          }

          const persisted = await client.readSettings();
          assertEqual(persisted.activeCompanyId, primaryId, "activeCompanyId blieb nach Reload nicht auf Profil A");
          assertDeepEqual(persisted.companies.map(profile => profile.receiptSettings.numbering), numberingBefore,
            "Kontextwechsel verbrauchte oder veränderte Nummernkreise");
          assertDeepEqual(await client.readCustomers(), customersBefore, "Kontextwechsel veränderte globale Kunden");
          assertDeepEqual(await client.readReceipts(), receiptsBefore, "Kontextwechsel veränderte historische Belege");

          const reloadFrame = document.createElement("iframe");
          reloadFrame.title = "Multi-Company-Kontext Reload 390 px";
          reloadFrame.style.cssText = "position:fixed;left:-2000px;top:0;width:390px;height:844px;border:0";
          setIsolatedAppFrame(reloadFrame, isolatedAppMarkup(index, client, "home", context.databaseName, { appBuild: betaBuild }));
          document.body.append(reloadFrame);
          try {
            const doc = () => reloadFrame.contentDocument;
            await waitFor(() => doc()?.querySelector("#contextSwitcher") && !doc().querySelector("#contextSwitcher").hidden,
              "Context-Switcher nach Reload");
            assertEqual(doc().querySelector("#companyName").textContent,
              api.companyIdentity(initialSettings.companies[0].company).displayName,
              "Reload verwendete nicht das persistierte Profil A");
            assert(doc().documentElement.scrollWidth <= reloadFrame.contentWindow.innerWidth,
              "Context-Switcher läuft bei 390 px horizontal über");
            doc().querySelector("#contextSwitcher").click();
            doc().querySelector(`[data-context-company-id="${fixture.companyId}"]`).click();
            await waitFor(async () => (await client.readSettings()).activeCompanyId === fixture.companyId, "Wechsel A→B nach Reload");
            await waitFor(() => doc()?.querySelector(".company-beta-test-notice"), "Beta-Hinweis nach A→B");
            assert(doc().querySelector(".company-beta-test-notice").innerText.includes("Beta-Testmodus aktiv"),
              "Startseite aktualisiert den Beta-Teststatus nicht live");
            assert(!doc().querySelector('[data-action="new-receipt"]').disabled,
              "Bestehende 004B-Berechtigung ist nach Kontextwechsel nicht wirksam");
            assertDeepEqual(reloadFrame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Reload-Kontextwechsel verursachte Laufzeitfehler");
          } finally {
            reloadFrame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase();
            reloadFrame.remove();
          }
        }
      }
    ];
  }

  function buildOnboardingTests(context) {
    function throwCollectedErrors(errors) {
      if (errors.length === 1) throw errors[0];
      if (errors.length > 1) {
        throw new AggregateError(errors, errors.map(error => error.message).join("\n"), { cause: errors[0] });
      }
    }

    async function runWithCleanup(body, cleanup) {
      const errors = [];
      let result;
      try { result = await body(); } catch (error) { errors.push(error); }
      try { await cleanup(); } catch (error) {
        errors.push(...(error instanceof AggregateError ? error.errors : [error]));
      }
      throwCollectedErrors(errors);
      return result;
    }

    async function cleanFrames(frames, clients = [], deleteDatabase = null) {
      const errors = [];
      const attempt = async action => {
        try { await action(); } catch (error) { errors.push(error); }
      };
      for (const item of frames) {
        if (!item.isConnected) continue;
        const frameWindow = item.contentWindow;
        await attempt(() => assertDeepEqual(frameWindow?.FRECKA_PRESCRIPTION_UI_ERRORS || [], [], "Onboarding verursachte Laufzeitfehler"));
        await attempt(() => frameWindow?.FRECKA_PERSISTENCE?.closeDatabase());
        await attempt(() => item.remove());
        // Still remove a frame if its remove() operation itself failed.
        if (item.isConnected) await attempt(() => item.parentNode.removeChild(item));
      }
      for (const client of clients) await attempt(() => client.closeDatabase());
      if (deleteDatabase) await attempt(deleteDatabase);
      throwCollectedErrors(errors);
    }

    const waitFor = async predicate => {
      for (let attempt = 0; attempt < 160; attempt += 1) {
        if (await predicate()) return;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      throw new Error(`Onboarding wurde nicht rechtzeitig bereit: ${predicate.toString()}`);
    };
    async function fixture(label, kind = "extra", status = "started", width = 390, configure = () => {}) {
      const client = context.makeClient(`onboarding-${label}`);
      const snapshot = completeTenantSnapshotFixture(client.tenantId);
      snapshot.stores.settings = api.normalizeSettingsRecord(snapshot.stores.settings, snapshot.stores.settings, client.tenantId).record;
      const first = api.activeCompanyProfile(snapshot.stores.settings);
      first.setup.status = status;
      if (kind !== "legacy") {
        first.receiptSettings.numbering.mode = "profile";
        first.receiptSettings.numbering.profileCode = "FR";
      }
      if (kind === "extra") {
        snapshot.stores.settings = api.createCompanyProfileSettings(snapshot.stores.settings, {
          profileCode: "POD", createdAt: "2030-06-01T08:00:00.000Z",
          company: { name: "Podologie Test", owner: "Paula Test", street: "Südweg", houseNumber: "2", zip: "54321", city: "Südstadt" }
        }, client.tenantId);
        api.activeCompanyProfile(snapshot.stores.settings).setup.status = status;
      }
      configure(snapshot);
      await client.restoreTenantSnapshot(snapshot);
      const before = await client.exportTenantSnapshot();
      const index = await fetch("../index.html", { cache: "no-store" }).then(response => response.text());
      const frames = [];
      const open = async (route = "settings") => {
        const frame = document.createElement("iframe");
        frame.title = `Onboarding ${label}`;
        frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
        setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, route, context.databaseName));
        document.body.append(frame);
        frames.push(frame);
        await waitFor(() => frame.contentDocument?.querySelector(route === "settings-company" ? "#companySettingsForm" : '[data-action="setup-start"], [data-action="setup-restart"]'));
        return frame;
      };
      let frame;
      try { frame = await open(); } catch (error) {
        await runWithCleanup(() => { throw error; }, () => cleanFrames(frames, [client]));
      }
      const doc = () => frame.contentDocument;
      const start = async (target = frame) => {
        target.contentDocument.querySelector('[data-action="setup-start"], [data-action="setup-restart"]').click();
        await waitFor(() => target.contentDocument.querySelector('#setupWizardForm[data-setup-step="1"]'));
      };
      const step = async number => {
        doc().querySelector("#setupWizardForm").requestSubmit();
        await waitFor(() => doc().querySelector(`#setupWizardForm[data-setup-step="${number}"]`));
      };
      const clean = () => cleanFrames(frames, [client]);
      return { client, before, frame, doc, start, step, open, clean, waitFor };
    }
    const numbering = settings => settings.companies.map(profile => ({ id: profile.id, receiptSettings: profile.receiptSettings }));
    function failNextSettingsWrite(frame) {
      const prototype = frame.contentWindow.IDBDatabase.prototype;
      const original = prototype.transaction;
      let abortNext = true;
      prototype.transaction = function (...args) {
        const transaction = original.apply(this, args);
        if (abortNext && args[1] === "readwrite" && Array.from(transaction.objectStoreNames).includes("settings")) {
          abortNext = false;
          frame.contentWindow.queueMicrotask(() => transaction.abort());
        }
        return transaction;
      };
      return () => { prototype.transaction = original; };
    }
    function freezeSetupClock(frame, timestamp) {
      const OriginalDate = frame.contentWindow.Date;
      const fixedTime = OriginalDate.parse(timestamp);
      frame.contentWindow.Date = class extends OriginalDate {
        constructor(...args) { super(...(args.length ? args : [fixedTime])); }
        static now() { return fixedTime; }
      };
      return () => { frame.contentWindow.Date = OriginalDate; };
    }
    return [
      ...[320, 390].flatMap(width => ["single-purpose", "multi-purpose"].map(treatment => ({
        name: `COMPLIANCE-004E: Checkout mit Gutschein und Zuzahlung ${treatment} bei ${width} px`,
        run: async () => {
          const test = await fixture(`redemption-checkout-${width}-${treatment}`, "first", "completed", width);
          await runWithCleanup(async () => {
            const initial = await test.client.exportTenantSnapshot();
            const settings = api.setCompanyVoucherSettings(initial.stores.settings, initial.stores.settings.activeCompanyId, {
              formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? 19 : null,
              businessAreaIds: ["hair"], redemptionTerms: "Bestätigtes Testangebot", confirmedAt: "2020-01-01T10:00:00.000Z"
            });
            await test.client.writeSettings(settings);
            const voucher = voucherDraftFixture(`ui-redemption-${width}-${treatment}`, { issuedValue: 1, currentValue: 1 });
            const sale = await test.client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, settings, initial.stores.receipts, initial.stores.vouchers);
            const frame = await test.open();
            const doc = () => frame.contentDocument;
            frame.contentWindow.location.hash = "#/home";
            await waitFor(() => doc().querySelector('[data-action="new-receipt"]'));
            doc().querySelector('[data-action="new-receipt"]').click();
            await waitFor(() => doc().querySelector('[data-toggle-item]'));
            doc().querySelector('[data-toggle-item]').click();
            doc().querySelector('[data-route="checkout"]').click();
            await waitFor(() => doc().querySelector('[data-payment-choice="voucher"]'));
            doc().querySelector('[data-payment-choice="voucher"]').click();
            doc().querySelector('#checkoutVoucherCode').value = voucher.code;
            doc().querySelector('#checkoutVoucherCode').dispatchEvent(new frame.contentWindow.Event('input', { bubbles: true }));
            doc().querySelector('[data-action="checkout-voucher-code"]').click();
            await waitFor(() => doc().querySelector('.checkout-voucher-selected'));
            assert(doc().querySelector('.checkout-voucher-selected').textContent.includes(treatment === "single-purpose" ? "bereits beim Verkauf" : "tatsächlichen Leistungen"), "Steuerhinweis fehlt im Checkout");
            doc().querySelector('[data-voucher-remainder-payment="cash"]').click();
            assert(doc().documentElement.scrollWidth <= width, "Einlösungscheckout läuft horizontal über");
            doc().querySelector('[data-action="finish-demo"]').click();
            await waitFor(() => doc().querySelector('.receipt-success-page'));
            const after = await test.client.exportTenantSnapshot();
            const receipt = after.stores.receipts.receipts.find(r => r.voucherRedemptionTaxSnapshot?.saleReceiptId === sale.receipt.id);
            assert(receipt, "UI-Einlösung nicht gespeichert");
            assertEqual(receipt.voucherPayment.amountCents, 100, "UI verlor Gutscheinanteil");
            assertEqual(receipt.remainderPayment.amountCents ?? Math.round(receipt.remainderPayment.amount * 100), receipt.totalCents - 100, "UI verlor Zuzahlung");
            const expected = api.calculateReceiptTax(receipt.totalCents - (treatment === "single-purpose" ? 100 : 0), 19, "vat");
            assertEqual(receipt.taxTotalCents, expected.taxCents, "UI doppelt besteuert");
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "UI-Einlösung verursacht Laufzeitfehler");
          }, test.clean);
        }
      }))),
      ...[320, 390].flatMap(width => ["unresolved", "single-purpose", "multi-purpose"].map(treatment => ({
        name: `COMPLIANCE-004D: Verkaufsoberfläche ${treatment} bei ${width} px`,
        run: async () => {
          const test = await fixture(`voucher-sale-tax-${width}-${treatment}`, "first", "completed", width, snapshot => {
            if (treatment !== "unresolved") snapshot.stores.settings = api.setCompanyVoucherSettings(snapshot.stores.settings, snapshot.stores.settings.activeCompanyId, {
              formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? 19 : null,
              businessAreaIds: ["hair"], redemptionTerms: "Bestätigtes Testangebot.", confirmedAt: "2020-01-01T10:00:00.000Z"
            });
          });
          await runWithCleanup(async () => {
            const frame = test.frame;
            frame.contentWindow.location.hash = "#/voucher-sale";
            await waitFor(() => test.doc().querySelector("#voucherSaleForm"));
            const before = await test.client.exportTenantSnapshot();
            test.doc().querySelector('[data-voucher-sale-amount="100"]').click();
            await waitFor(() => test.doc().querySelector('#voucherSaleForm'));
            const form = test.doc().querySelector("#voucherSaleForm");
            if (treatment === "unresolved") {
              assert(form.querySelector('[type="submit"]').disabled, "Ungeklärter Verkauf nicht sichtbar gesperrt");
              assert(test.doc().querySelector('[data-route="settings-vouchers"]'), "Einrichtungszugang fehlt");
              form.requestSubmit();
              await waitFor(() => test.doc().querySelector('.voucher-sale-error'));
              assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Ungeklärter UI-Verkauf schrieb Daten");
            } else {
              assert(test.doc().querySelector('#voucherSaleTaxSummary').textContent.includes(treatment === "single-purpose" ? "15,97" : "nicht umsatzsteuerbar"), "Verkaufszusammenfassung ohne richtige Steuer");
              form.requestSubmit();
              await waitFor(() => test.doc().querySelector('.voucher-sale-success-page'));
              const after = await test.client.exportTenantSnapshot();
              const sold = after.stores.receipts.receipts.find(receipt => !before.stores.receipts.receipts.some(old => old.id === receipt.id));
              assertEqual(sold.voucherSaleTaxSnapshot.treatment, treatment, "UI-Verkauf speicherte falschen Steuerkontext");
              assertEqual(sold.taxTotalCents, treatment === "single-purpose" ? 1597 : 0, "UI-Verkaufssteuer falsch");
              assertEqual(after.stores.vouchers.vouchers.length, before.stores.vouchers.vouchers.length + 1, "UI-Verkauf erzeugte falsche Anzahl Gutscheine");
            }
            assert(test.doc().documentElement.scrollWidth <= width, "Gutscheinverkauf läuft horizontal über");
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Gutscheinverkauf erzeugte Browserfehler");
          }, test.clean);
        }
      }))),
      ...[320, 390].map(width => ({
        name: `COMPLIANCE-004C: Gutschein-Einrichtung validiert, speichert und lädt bei ${width} px`,
        run: async () => {
          const test = await fixture(`voucher-settings-${width}`, "first", "completed", width);
          await runWithCleanup(async () => {
            let frame = test.frame;
            const doc = () => frame.contentDocument;
            const open = async () => {
              frame.contentWindow.location.hash = "#/settings";
              await waitFor(() => doc().querySelector('[data-route="settings-vouchers"]'));
              doc().querySelector('[data-route="settings-vouchers"]').click();
              await waitFor(() => doc().querySelector("#voucherSettingsForm"));
            };
            const change = (name, value) => {
              const input = doc().querySelector(`#voucherSettingsForm [name="${name}"]`);
              input.value = value;
              input.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
              return input;
            };
            await open();
            let form = doc().querySelector("#voucherSettingsForm");
            const before = await test.client.exportTenantSnapshot();
            assertEqual(form.elements.treatment.value, "unresolved", "Einrichtung rät Gutscheinart");
            assert(doc().getElementById("voucherSettingsStage").textContent.includes("Zwischenstand"), "Zwischenstand fehlt");
            assert(doc().documentElement.scrollWidth <= width, "Ungeklärte Einrichtung läuft horizontal über");
            change("treatment", "single-purpose");
            assert(!doc().querySelector("[data-voucher-rate]").hidden, "Einzweck-Steuersatz fehlt");
            assertEqual(form.elements.taxRate.value, "", "Steuersatz wurde ungefragt vorbelegt");
            form.requestSubmit();
            await waitFor(() => doc().getElementById("voucherSettingsNotice").textContent.includes("Geschäftsbereich"));
            form.querySelector('[name="businessAreaIds"][value="hair"]').checked = true;
            form.requestSubmit();
            await waitFor(() => doc().getElementById("voucherSettingsNotice").textContent.includes("Einlösebedingungen"));
            form.elements.redemptionTerms.value = "  Bestätigtes Angebot im Salon.  ";
            form.requestSubmit();
            await waitFor(() => doc().getElementById("voucherSettingsNotice").textContent.includes("Steuersatz auswählen"));
            change("taxRate", "19");
            form.requestSubmit();
            await waitFor(() => doc().getElementById("voucherSettingsNotice").textContent.includes("ausdrücklich bestätigen"));
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Validierungsfehler änderten Daten");
            form.elements.confirmConfiguration.checked = true;
            form.requestSubmit();
            await waitFor(() => doc().getElementById("voucherSettingsNotice").textContent.includes("lokal gespeichert"));
            const companyId = (await test.client.readSettings()).activeCompanyId;
            const saved = api.companyVoucherSettings(await test.client.readSettings(), companyId);
            assertEqual(saved.treatment, "single-purpose", "Einzweckauswahl verloren");
            assertEqual(saved.taxRate, 19, "Steuersatz verloren");
            assertEqual(saved.redemptionTerms, "Bestätigtes Angebot im Salon.", "Trim verloren");
            assertDeepEqual(saved.businessAreaIds, ["hair"], "Bereichsauswahl verloren");
            assert(saved.confirmedAt && !form.elements.confirmConfiguration.checked, "Bestätigungszeit fehlt oder Häkchen blieb gesetzt");
            assert(doc().documentElement.scrollWidth <= width, "Einzweck-Einrichtung läuft horizontal über");
            frame = await test.open("settings");
            await open();
            form = doc().querySelector("#voucherSettingsForm");
            assertEqual(form.elements.treatment.value, "single-purpose", "Reload verlor Einrichtung");
            assertEqual(form.elements.redemptionTerms.value, saved.redemptionTerms, "Reload verlor Bedingungen");
            assert(!form.elements.confirmConfiguration.checked, "Reload bestätigt ungefragt");
            change("treatment", "multi-purpose");
            assert(doc().querySelector("[data-voucher-rate]").hidden && form.elements.taxRate.disabled, "Mehrzweck verlangt pauschale Steuer");
            form.querySelector('[name="businessAreaIds"][value="coaching"]').checked = true;
            form.elements.confirmConfiguration.checked = true;
            form.requestSubmit();
            await waitFor(() => doc().getElementById("voucherSettingsNotice").textContent.includes("lokal gespeichert"));
            assertEqual(api.companyVoucherSettings(await test.client.readSettings(), companyId).taxRate, null, "Mehrzweck speicherte pauschalen Satz");
            assert(doc().documentElement.scrollWidth <= width, "Mehrzweck-Einrichtung läuft horizontal über");
            change("treatment", "unresolved");
            form.requestSubmit();
            await waitFor(() => doc().getElementById("voucherSettingsStatus").textContent.includes("Noch ungeklärt"));
            assertEqual(api.companyVoucherSettings(await test.client.readSettings(), companyId).confirmedAt, null, "Zurücksetzen behielt Bestätigung");
            const after = await test.client.exportTenantSnapshot();
            assertDeepEqual(after.stores.receipts, before.stores.receipts, "Einrichtung änderte Belege");
            assertDeepEqual(after.stores.vouchers, before.stores.vouchers, "Einrichtung änderte Altgutscheine");
            assertDeepEqual(numbering(after.stores.settings), numbering(before.stores.settings), "Einrichtung änderte Nummern");
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Gutschein-Einrichtung erzeugte Browserfehler");
          }, test.clean);
        }
      })),
      ...[320, 390].map(width => ({
        name: `COMPLIANCE-004C: Schreibfehler erhält Eingaben und bestätigten Laufzeitstand bei ${width} px`,
        run: async () => {
          const test = await fixture(`voucher-settings-error-${width}`, "first", "completed", width);
          let restoreWrite = () => {};
          await runWithCleanup(async () => {
            const frame = test.frame;
            frame.contentWindow.location.hash = "#/settings-vouchers";
            await waitFor(() => test.doc().querySelector("#voucherSettingsForm"));
            const form = test.doc().querySelector("#voucherSettingsForm");
            form.elements.treatment.value = "multi-purpose";
            form.elements.treatment.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
            form.querySelector('[name="businessAreaIds"][value="hair"]').checked = true;
            form.elements.redemptionTerms.value = "Diese Eingabe muss erhalten bleiben.";
            form.elements.confirmConfiguration.checked = true;
            const before = await test.client.exportTenantSnapshot();
            const runtimeBefore = clone(frame.contentWindow.PROTOTYPE_DATA);
            restoreWrite = failNextSettingsWrite(frame);
            form.requestSubmit();
            await waitFor(() => test.doc().getElementById("voucherSettingsNotice").getAttribute("role") === "alert");
            assertEqual(form.elements.redemptionTerms.value, "Diese Eingabe muss erhalten bleiben.", "Schreibfehler verlor Eingabe");
            assert(form.elements.confirmConfiguration.checked, "Schreibfehler verlor Bestätigung");
            assert(!form.querySelector('[type="submit"]').disabled, "Retry bleibt gesperrt");
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Schreibfehler änderte Daten");
            assertDeepEqual(frame.contentWindow.PROTOTYPE_DATA, runtimeBefore, "Schreibfehler änderte bestätigte Laufzeitdaten");
            form.requestSubmit();
            form.requestSubmit();
            await waitFor(() => test.doc().getElementById("voucherSettingsNotice").textContent.includes("lokal gespeichert"));
            assertEqual(api.companyVoucherSettings(await test.client.readSettings(), before.stores.settings.activeCompanyId).redemptionTerms, "Diese Eingabe muss erhalten bleiben.", "Retry speicherte nicht");
            assert(test.doc().documentElement.scrollWidth <= width, "Fehleranzeige läuft horizontal über");
            assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Retry erzeugte Browserfehler");
          }, async () => { restoreWrite(); await test.clean(); });
        }
      })),
      {
        name: "COMPLIANCE-004C: Einrichtung bleibt unternehmensbezogen und lehnt fremde Bereiche ab",
        run: async () => {
          const configuration = { formatVersion: 1, treatment: "single-purpose", taxRate: 19, businessAreaIds: ["hair"], redemptionTerms: "Primäres Unternehmen", confirmedAt: "2030-01-01T10:00:00.000Z" };
          const test = await fixture("voucher-settings-company", "extra", "completed", 390, snapshot => {
            const settings = snapshot.stores.settings;
            settings.companies[0].voucherSettings = clone(configuration);
            api.activeCompanyProfile(settings).taxSettings.status = "vat";
          });
          await runWithCleanup(async () => {
            const frame = test.frame;
            frame.contentWindow.location.hash = "#/settings-vouchers";
            await waitFor(() => test.doc().querySelector("#voucherSettingsForm"));
            const form = test.doc().querySelector("#voucherSettingsForm");
            assertEqual(form.elements.treatment.value, "unresolved", "Neues Unternehmen erbte Einrichtung");
            assert(!form.querySelector('[name="businessAreaIds"][value="hair"]'), "Fremder Bereich angeboten");
            const before = await test.client.exportTenantSnapshot();
            form.elements.treatment.value = "multi-purpose";
            form.elements.treatment.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
            form.elements.redemptionTerms.value = "Zweites Unternehmen";
            form.elements.confirmConfiguration.checked = true;
            const injected = test.doc().createElement("input");
            injected.type = "checkbox"; injected.name = "businessAreaIds"; injected.value = "hair"; injected.checked = true;
            form.append(injected);
            form.requestSubmit();
            await waitFor(() => test.doc().getElementById("voucherSettingsNotice").getAttribute("role") === "alert");
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Fremder Bereich wurde gespeichert");
            injected.remove();
            form.querySelector('[name="businessAreaIds"]').checked = true;
            form.requestSubmit();
            await waitFor(() => test.doc().getElementById("voucherSettingsNotice").textContent.includes("lokal gespeichert"));
            const after = await test.client.readSettings();
            assertDeepEqual(after.companies[0], before.stores.settings.companies[0], "Speichern änderte anderes Unternehmen");
            assertEqual(api.companyVoucherSettings(after, after.activeCompanyId).redemptionTerms, "Zweites Unternehmen", "Aktives Unternehmen wurde nicht gespeichert");
            frame.contentWindow.location.hash = "#/settings-company";
            await waitFor(() => test.doc().querySelector(`[data-company-switch="${after.companies[0].id}"]`));
            test.doc().querySelector(`[data-company-switch="${after.companies[0].id}"]`).click();
            await waitFor(async () => (await test.client.readSettings()).activeCompanyId === after.companies[0].id);
            await waitFor(() => test.doc().querySelector("#companySettingsForm"));
            frame.contentWindow.location.hash = "#/settings-vouchers";
            await waitFor(() => test.doc().querySelector("#voucherSettingsForm"));
            const primaryForm = test.doc().querySelector("#voucherSettingsForm");
            assertEqual(primaryForm.elements.treatment.value, "single-purpose", "Profilwechsel zeigte fremde Gutscheinart");
            assertEqual(primaryForm.elements.redemptionTerms.value, "Primäres Unternehmen", "Profilwechsel zeigte fremde Bedingungen");
            assertEqual(primaryForm.dataset.companyId, after.companies[0].id, "Formular blieb an falsches Unternehmen gebunden");
          }, test.clean);
        }
      },
      ...["undecided", "small-business"].map(status => ({
        name: `COMPLIANCE-004C: Steuerstatus ${status} erlaubt keine ungeprüfte bestätigte Einrichtung`,
        run: async () => {
          const test = await fixture(`voucher-settings-tax-${status}`, "first", "completed", 390, snapshot => {
            api.activeCompanyProfile(snapshot.stores.settings).taxSettings.status = status;
          });
          await runWithCleanup(async () => {
            const frame = test.frame;
            frame.contentWindow.location.hash = "#/settings-vouchers";
            await waitFor(() => test.doc().querySelector("#voucherSettingsForm"));
            const form = test.doc().querySelector("#voucherSettingsForm");
            form.elements.treatment.value = "multi-purpose";
            form.elements.treatment.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
            form.querySelector('[name="businessAreaIds"][value="hair"]').checked = true;
            form.elements.redemptionTerms.value = "Noch zu klären";
            form.elements.confirmConfiguration.checked = true;
            const before = await test.client.exportTenantSnapshot();
            form.requestSubmit();
            await waitFor(() => test.doc().getElementById("voucherSettingsNotice").textContent.includes("Steuerstatus"));
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Nicht freigegebener Steuerstatus speicherte bestätigte Einrichtung");
            assertEqual(form.elements.redemptionTerms.value, "Noch zu klären", "Validierung verlor Eingabe");
            form.elements.treatment.value = "unresolved";
            form.elements.treatment.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
            form.requestSubmit();
            await waitFor(() => test.doc().getElementById("voucherSettingsNotice").textContent.includes("lokal gespeichert"));
            const stored = await test.client.readSettings();
            assertEqual(api.companyVoucherSettings(stored, stored.activeCompanyId).treatment, "unresolved", "Ungeklärte Einrichtung konnte nicht gespeichert werden");
          }, test.clean);
        }
      })),
      ...[320, 390].map(width => ({
        name: `COMPLIANCE-003 REWORK: Kopieren verwirft fremde Rechnungsfelder bei ${width} px`,
        run: async () => {
          const test = await fixture(`invoice-copy-${width}`, "first", "completed", width);
          await runWithCleanup(async () => {
            const win = test.frame.contentWindow;
            const doc = test.doc;
            win.location.hash = "#/home";
            await waitFor(() => doc().querySelector('[data-action="new-receipt"]'));
            doc().querySelector('[data-action="new-receipt"]').click();
            await waitFor(() => doc().querySelector('[data-toggle-item]'));
            doc().querySelector('[data-toggle-item]').click();
            doc().querySelector('[data-route="checkout"]').click();
            await waitFor(() => doc().querySelector('#checkoutInvoiceMode'));
            const change = (id, value, type = "change") => {
              const input = doc().getElementById(id);
              input.value = value;
              input.dispatchEvent(new win.Event(type, { bubbles: true }));
            };
            change("checkoutInvoiceMode", "full");
            change("checkoutServiceMode", "period");
            change("checkoutServiceFrom", "2001-02-01", "input");
            change("checkoutServiceTo", "2001-02-03", "input");
            const source = win.PROTOTYPE_DATA.receipts.find(entry => entry.type === "receipt" && entry.receiptKind !== "voucher-sale");
            assert(source, "Quellbeleg fehlt");
            const before = clone(source);
            win.location.hash = `#/receipt/${source.id}`;
            await waitFor(() => doc().querySelector('[data-action="copy-receipt"]'));
            doc().querySelector('[data-action="copy-receipt"]').click();
            await waitFor(() => doc().querySelector('[data-route="checkout"]'));
            doc().querySelector('[data-route="checkout"]').click();
            await waitFor(() => doc().querySelector('#checkoutServiceMode'));
            assertEqual(doc().getElementById("checkoutInvoiceMode").value, "auto", "Fremder Rechnungsmodus blieb erhalten");
            assertEqual(doc().getElementById("checkoutServiceMode").value, "today", "Fremder Leistungszeitraum blieb erhalten");
            assert(!doc().getElementById("checkoutServiceFrom"), "Fremdes Leistungsdatum blieb sichtbar");
            assertDeepEqual(win.PROTOTYPE_DATA.receipts.find(entry => entry.id === source.id), before, "Kopieren änderte den Quellbeleg");
            assert(doc().documentElement.scrollWidth <= width, "Rechnungsmaske läuft horizontal über");
          }, test.clean);
        }
      })),
      ...["not-started", "started"].flatMap(status => ["settings", "home"].map(route => ({
        name: `ONBOARDING F2: Start-Schreibfehler und Retry ${status}/${route}, Status und Schritt erhalten`,
        run: async () => {
          const test = await fixture(`start-rollback-${status}-${route}`, "first", status, route === "settings" ? 320 : 390);
          let restoreWrite = () => {};
          await runWithCleanup(async () => {
            let frame = test.frame;
            let expectedStep = 1;
            if (status === "started" && route === "settings") {
              await test.start(); await test.step(2); await test.step(3);
              test.doc().querySelector("[data-setup-cancel]").click();
              await waitFor(() => test.doc().querySelector('.settings-overview'));
              expectedStep = 3;
            }
            if (route === "home") frame = await test.open("home");
            const doc = () => frame.contentDocument;
            const before = await test.client.exportTenantSnapshot();
            const runtimeBefore = clone(frame.contentWindow.PROTOTYPE_DATA);
            restoreWrite = failNextSettingsWrite(frame);
            doc().querySelector('[data-action="setup-start"]').click();
            await waitFor(() => doc().querySelector('.settings-save-notice.is-error'));
            restoreWrite();
            assert(!doc().querySelector('#setupWizardForm'), "Fehlgeschlagener Start öffnete den Assistenten");
            assertEqual(frame.contentWindow.location.hash, `#/${route}`, "Fehlgeschlagener Start wechselte die Route");
            assertEqual(doc().activeElement, doc().querySelector('.settings-save-notice.is-error'), "Fehlerhinweis erhielt keinen Fokus");
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Fehlgeschlagener Start änderte persistierte Daten");
            assertDeepEqual(frame.contentWindow.PROTOTYPE_DATA, runtimeBefore, "Fehlgeschlagener Start änderte Laufzeitdaten");
            if (route === "settings") assertEqual(doc().querySelector('.setup-restart').textContent, status === "started" ? "Ersteinrichtung fortsetzen" : "Ersteinrichtung starten", "Laufzeitstatus weicht vom bestätigten Status ab");
            const reloaded = await test.open(route);
            assertEqual(api.activeCompanyProfile(await test.client.readSettings()).setup.status, status, "Reload veränderte Setupstatus");
            assert(!reloaded.contentDocument.querySelector('#setupWizardForm'), "Reload öffnete einen nicht gespeicherten Start");
            doc().querySelector('[data-action="setup-start"]').click();
            await waitFor(() => doc().querySelector(`#setupWizardForm[data-setup-step="${expectedStep}"]`));
            const after = await test.client.readSettings();
            assertEqual(api.activeCompanyProfile(after).setup.status, "started", "Retry speicherte started nicht");
            assertDeepEqual(numbering(after), numbering(before.stores.settings), "Start verbrauchte Nummern");
            assert(!doc().querySelector('.settings-save-notice.is-error'), "Retry behielt alte Fehlermeldung");
          }, async () => { restoreWrite(); await test.clean(); });
        }
      }))),
      ...["legacy", "first", "extra"].flatMap(kind => ["2030", "2031"].map(year => ({
        name: `ONBOARDING F3: Vorschau entspricht echtem Abschluss ${kind}/${year}, ohne Reservierung`,
        run: async () => {
          const test = await fixture(`preview-commit-${kind}-${year}`, kind, "started", kind === "extra" ? 320 : 390);
          let restoreClock = () => {};
          await runWithCleanup(async () => {
            await test.start();
            const timestamp = `${year}-01-02T12:00:00.000Z`;
            restoreClock = freezeSetupClock(test.frame, timestamp);
            for (let step = 2; step <= 5; step += 1) await test.step(step);
            const before = await test.client.exportTenantSnapshot();
            const profile = api.activeCompanyProfile(before.stores.settings);
            assertEqual(profile.receiptSettings.numbering.displayYear, "2030", "Fixture verdeckt den alten Jahresstand");
            const preview = test.doc().querySelector('.receipt-number-preview strong').textContent;
            const prefix = kind === "legacy" ? "" : `${profile.receiptSettings.numbering.profileCode}-`;
            const sequence = year === "2031" || kind === "extra" ? 1 : 77;
            assertEqual(preview, `${prefix}${year}-${String(sequence).padStart(6, "0")}`, "Vorschau verwendet nicht das fachliche Jahr");
            // Re-render, summary and test preview must not reserve a number.
            for (let step = 6; step <= 9; step += 1) await test.step(step);
            test.doc().querySelector('[data-setup-tse]').click();
            await waitFor(() => test.doc().querySelector('[data-setup-step="10"]'));
            assertEqual(test.doc().querySelector('[data-setup-jump="5"]').closest('article').querySelector('strong').textContent, preview, "Zusammenfassung weicht ab");
            await test.step(11);
            test.doc().querySelector('[data-setup-test]').click();
            await waitFor(() => test.doc().querySelector('.setup-test-receipt'));
            let settings = await test.client.readSettings();
            assertDeepEqual(numbering(settings), numbering(before.stores.settings), "Vorschau reservierte Nummern");
            assertDeepEqual((await test.client.readReceipts()).receipts, before.stores.receipts.receipts, "Vorschau änderte historische Belege");
            if (kind === "extra") settings = await test.client.writeSettings(api.setCompanyBetaProductiveTest(settings, settings.activeCompanyId, true, "BETA-PREVIEW-006"));
            api.activeCompanyProfile(settings).taxSettings.status = "vat";
            settings = await test.client.writeSettings(settings);
            const area = settings.businessAreas.find(entry => entry.companyId === settings.activeCompanyId && entry.isDefault);
            const location = settings.serviceLocations.find(entry => entry.id === area.defaultServiceLocationId);
            const draft = receiptDraftFixture(`preview-commit-${kind}-${year}`, {
              companyId: settings.activeCompanyId, date: `02.01.${year}`, completedAt: timestamp,
              createdAt: timestamp, updatedAt: timestamp, sortKey: timestamp,
              businessAreaId: area.id, businessAreaSnapshot: clone(area),
              serviceLocationId: location.id, serviceLocationSnapshot: clone(location),
              companySnapshot: clone(api.activeCompanyProfile(settings).company)
            });
            const committed = await test.client.commitReceipt(draft, settings, await test.client.readReceipts());
            assertEqual(committed.receipt.number, preview, "Tatsächlicher Abschluss weicht von Vorschau ab");
            const persisted = await test.client.readReceipts();
            for (const old of before.stores.receipts.receipts) assertDeepEqual(persisted.receipts.find(entry => entry.id === old.id), old, "Historischer Beleg verändert");
            assertEqual(api.activeCompanyProfile(await test.client.readSettings()).receiptSettings.numbering.nextSequences.receipt[year], sequence + 1, "Abschluss erhöhte Zähler nicht genau einmal");
          }, async () => { restoreClock(); await test.clean(); });
        }
      }))),
      {
        name: "ONBOARDING F3: Zähleruntergrenze, höchste Nummer, Kollision, Fachdatum und Erschöpfung ohne Mutation",
        run: async () => {
          const test = await fixture("preview-boundaries", "extra");
          await runWithCleanup(async () => {
            const settings = await test.client.readSettings();
            const profile = settings.companies[0];
            const original = clone(settings);
            const receipts = await test.client.readReceipts();
            const oldReceipts = clone(receipts);
            const timestamp = "2031-01-01T00:30:00.000Z";
            assertEqual(api.previewReceiptNumber(settings, profile.id, "receipt", timestamp, receipts, "31.12.2030").number, "FR-2030-000077", "Fachdatum verlor Vorrang vor UTC-Jahr");
            assertEqual(api.previewReceiptNumber(settings, profile.id, "receipt", timestamp, receipts, "2030-12-31").year, "2030", "ISO-Fachdatum falsch");
            assertEqual(api.previewReceiptNumber(settings, profile.id, "receipt", timestamp, receipts).number, "FR-2031-000001", "Abschlussjahr ohne Fachdatum falsch");
            assertEqual(api.previewReceiptNumber(settings, profile.id, "cancellation", timestamp, receipts).number, "FR-ST-2031-000101", "Stornokreis verändert");
            assertEqual(api.previewReceiptNumber(settings, profile.id, "credit", timestamp, receipts).number, "FR-GS-2031-000101", "Gutschriftkreis verändert");
            assertDeepEqual(settings, original, "Reine Vorschau änderte Settings");
            assertDeepEqual(receipts, oldReceipts, "Reine Vorschau änderte Belege");
            const occupied = clone(receipts);
            occupied.receipts.push({ companyId: profile.id, receiptType: "receipt", number: "FR-2031-000090" },
              { companyId: settings.companies[1].id, receiptType: "receipt", number: "FR-2031-000091" });
            assertEqual(api.previewReceiptNumber(settings, profile.id, "receipt", timestamp, occupied).number, "FR-2031-000092", "Höchste Nummer oder globale Kollision ignoriert");
            profile.receiptSettings.numbering.startSequences.receipt = 25;
            assertEqual(api.previewReceiptNumber(settings, profile.id, "receipt", timestamp, receipts).number, "FR-2031-000025", "Explizite Startsequenz ignoriert");
            profile.receiptSettings.numbering.nextSequences.receipt["2031"] = 1000000;
            const exhausted = clone(settings);
            assertThrows(() => api.previewReceiptNumber(settings, profile.id, "receipt", timestamp, receipts), "RECEIPT_NUMBERING_EXHAUSTED", "Erschöpfter Nummernkreis");
            assertDeepEqual(settings, exhausted, "Fehlgeschlagene Vorschau mutierte Settings");
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, test.before.stores, "Vorschau schrieb Daten");
          }, test.clean);
        }
      },
      ...["custom", "hair"].flatMap(template => ["success", "settings", "catalog"].map(failure => ({
        name: `ONBOARDING-005A F1-01–10: atomare Bereichsanlage ${template}/${failure}, Rollback, Reload und Retry`,
        run: async () => {
          const test = await fixture(`area-atomic-${template}-${failure}`, "extra", "started", 320);
          let restoreFault = () => {};
          await runWithCleanup(async () => {
            await test.start();
            for (let step = 2; step <= 7; step += 1) await test.step(step);
            test.doc().querySelector('[data-action="business-area-add"]').click();
            await waitFor(() => test.doc().querySelector('[data-template-choice="custom"]'));
            const before = await test.client.exportTenantSnapshot();
            const beforeRuntime = test.doc().querySelectorAll(".business-area-row").length;
            const runtimeKeys = ["businessAreas", "serviceLocations", "catalog", "categories", "templateImportStatus"];
            const runtimeBefore = Object.fromEntries(runtimeKeys.map(key => [key, clone(test.frame.contentWindow.PROTOTYPE_DATA[key])]));
            const prototype = test.frame.contentWindow.IDBObjectStore.prototype;
            const originalPut = prototype.put;
            let injected = false;
            let settingsPutSucceeded = false;
            prototype.put = function (...args) {
              const request = originalPut.apply(this, args);
              if (failure !== "success" && !injected && this.name === failure) {
                injected = true;
                const transaction = this.transaction;
                request.addEventListener("success", () => transaction.abort());
              }
              if (this.name === "settings") request.addEventListener("success", () => { settingsPutSucceeded = true; });
              return request;
            };
            restoreFault = () => { prototype.put = originalPut; };
            const choose = async () => {
              test.doc().querySelector(`[data-template-choice="${template}"]`).click();
              if (template !== "custom") {
                await waitFor(() => test.doc().querySelector('[data-action="template-use"]'));
                test.doc().querySelector('[data-action="template-use"]').click();
              }
            };
            await choose();
            if (failure !== "success") {
              await waitFor(() => test.doc().querySelector(".settings-save-notice"));
              assert(injected, "Schreibfehler wurde nicht injiziert");
              if (failure === "catalog") assert(settingsPutSucceeded, "Zweiter Fehler wurde nicht nach dem Settings-put ausgelöst");
              assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Fehler hinterließ dauerhaft einen Teilstand");
              for (const key of runtimeKeys) assertDeepEqual(test.frame.contentWindow.PROTOTYPE_DATA[key], runtimeBefore[key], `Laufzeitrollback von ${key} unvollständig`);
              restoreFault();
              const reloaded = await test.open();
              assert(reloaded.contentDocument.querySelector('[data-action="setup-start"]'), "Reload nach Fehler nicht möglich");
              assertDeepEqual(reloaded.contentWindow.PROTOTYPE_DATA.businessAreas, runtimeBefore.businessAreas, "Reload erhielt einen unbestätigten Bereich");
              assertDeepEqual(reloaded.contentWindow.PROTOTYPE_DATA.serviceLocations, runtimeBefore.serviceLocations, "Reload erhielt unbestätigte Zuordnungen");
              test.doc().querySelector("#bottomSheetClose").click();
              test.doc().querySelector("[data-setup-back]").click();
              await waitFor(() => test.doc().querySelector('[data-setup-step="6"]'));
              await test.step(7);
              assertEqual(test.doc().querySelectorAll(".business-area-row").length, beforeRuntime, "Ungespeicherter Bereich blieb in der Laufzeitquelle");
              const afterRollback = await test.client.exportTenantSnapshot();
              assertDeepEqual(afterRollback.stores.settings.businessAreas, before.stores.settings.businessAreas, "Laufzeitbereich wurde beim nächsten Speichern übernommen");
              assertDeepEqual(afterRollback.stores.settings.serviceLocations, before.stores.settings.serviceLocations, "Leistungsortzuordnungen wurden nicht zurückgerollt");
              assertDeepEqual(afterRollback.stores.catalog, before.stores.catalog, "Katalogrollback unvollständig");
              test.doc().querySelector('[data-action="business-area-add"]').click();
              await waitFor(() => test.doc().querySelector('[data-template-choice="custom"]'));
              await choose();
            }
            await waitFor(async () => (await test.client.readSettings()).businessAreas.length === before.stores.settings.businessAreas.length + 1);
            const after = await test.client.exportTenantSnapshot();
            const added = after.stores.settings.businessAreas.filter(area => !before.stores.settings.businessAreas.some(old => old.id === area.id));
            assertEqual(added.length, 1, "Retry erzeugte doppelte Bereiche");
            assertEqual(added[0].companyId, before.stores.settings.activeCompanyId, "Fremdes Unternehmen verändert");
            assertDeepEqual(after.stores.settings.companies, before.stores.settings.companies, "Profil, Nummern oder Lizenz verändert");
            for (const area of before.stores.settings.businessAreas) assertDeepEqual(after.stores.settings.businessAreas.find(entry => entry.id === area.id), area, "Vorhandener Bereich verändert");
            for (const location of before.stores.settings.serviceLocations) {
              const written = after.stores.settings.serviceLocations.find(entry => entry.id === location.id);
              assertDeepEqual(written.businessAreaIds.filter(id => id !== added[0].id), location.businessAreaIds, "Vorhandene Zuordnungen verloren");
            }
            assertEqual(after.stores.catalog.items.filter(item => item.businessAreaId === added[0].id).length > 0, template !== "custom", "Vorlagendaten fehlen oder wurden verdoppelt");
            for (const key of ["receipts", "vouchers", "customers", "prescriptions", "treatmentRecords"]) assertDeepEqual(after.stores[key], before.stores[key], `${key} verändert`);
          }, async () => { restoreFault(); await test.clean(); });
        }
      }))),
      {
        name: "ONBOARDING-005A F4-01–09: neutrale Defaults für B/C, Profilwechsel, Nummern, Lizenz und Backup/Restore",
        run: async () => {
          const test = await fixture("neutral-defaults", "first", "started");
          await runWithCleanup(async () => {
            let settings = await test.client.readSettings();
            const first = api.activeCompanyProfile(settings);
            first.receiptSettings.footerText = "Nur Unternehmen A";
            first.receiptSettings.thankYouText = "Individuell A";
            first.receiptSettings.language = "Individuell A";
            first.paymentChoices.forEach(choice => { choice.active = choice.id === "ec"; });
            first.taxSettings.rates = [{ id: "individual", rate: 5, active: true }];
            first.taxSettings.defaultRate = 5;
            settings = await test.client.writeSettings(settings);
            const oldA = clone(settings.companies[0]);
            // Use the real app realm after loading A's individual runtime values;
            // reading PROTOTYPE_DATA lazily instead of captured defaults must fail.
            const reloaded = await test.open();
            const profileApi = reloaded.contentWindow.FRECKA_PERSISTENCE;
            const inAppRealm = value => reloaded.contentWindow.JSON.parse(JSON.stringify(value));
            const baseDefaults = window.PROTOTYPE_DATA;
            const add = async (code, owner) => {
              settings = await test.client.writeSettings(profileApi.createCompanyProfileSettings(inAppRealm(settings), inAppRealm({
                profileCode: code, createdAt: "2031-01-02T12:00:00.000Z",
                company: { owner, street: "Testweg", houseNumber: "1", zip: "12345", city: "Testort" }
              }), test.client.tenantId));
              const profile = api.activeCompanyProfile(settings);
              assertEqual(profile.receiptSettings.footerText, baseDefaults.receiptSettings.footerText, "Fremder Fußtext übernommen");
              assertEqual(profile.receiptSettings.thankYouText, baseDefaults.receiptSettings.thankYouText, "Fremder Dankestext übernommen");
              assertEqual(profile.receiptSettings.language, baseDefaults.receiptSettings.language, "Fremde Dokumentsprache übernommen");
              assertDeepEqual(profile.paymentChoices, baseDefaults.paymentChoices, "Fremde Zahlungsarten übernommen");
              assertDeepEqual(profile.taxSettings.rates, baseDefaults.taxSettings.rates, "Fremde Steuersätze übernommen");
              assertEqual(profile.receiptSettings.numbering.nextSequences.receipt["2031"], 1, "Nummernkreis nicht unabhängig");
              assertEqual(api.companyProductiveStatus(settings, profile.id).productive, false, "Zusatzprofil unberechtigt freigegeben");
              assert(profile.license.licenseId !== oldA.license.licenseId, "Lizenz kopiert");
              return profile;
            };
            const b = await add("BB", "Test B");
            b.receiptSettings.footerText = "Nur Unternehmen B";
            b.paymentChoices.forEach(choice => { choice.active = choice.id === "cash"; });
            b.taxSettings.rates = [{ id: "individual-b", rate: 6, active: true }];
            b.taxSettings.defaultRate = 6;
            settings = await test.client.writeSettings(settings);
            const oldB = clone(api.activeCompanyProfile(settings));
            await add("CC", "Test C");
            assertDeepEqual(settings.companies[0], oldA, "A wurde verändert");
            assertDeepEqual(settings.companies[1], oldB, "B wurde verändert");
            settings.activeCompanyId = oldA.id;
            settings = await test.client.writeSettings(settings);
            assertEqual(api.activeCompanyProfile(settings).receiptSettings.footerText, "Nur Unternehmen A", "Profilwechsel vermischt Daten");
            const snapshot = await test.client.exportTenantSnapshot();
            const encrypted = await backupApi.encryptTenantSnapshot(snapshot, "Neutrale Defaults Testkennwort");
            const decrypted = await backupApi.decryptTenantSnapshot(encrypted, "Neutrale Defaults Testkennwort");
            await test.client.restoreTenantSnapshot(decrypted);
            assertDeepEqual((await test.client.readSettings()).companies, settings.companies, "Backup/Restore änderte Profileinstellungen");
          }, test.clean);
        }
      },
      ...["unchanged", "pending", "create", "edit", "write-error", "completed"].map(action => ({
        name: `ONBOARDING-004B: Leistungsort-Roundtrip ${action}`,
        run: async () => {
          const test = await fixture(`locations-${action}`, "first", action === "completed" ? "completed" : "started", 320, snapshot => {
            if (["pending", "create", "write-error"].includes(action)) {
              snapshot.stores.settings.serviceLocations.forEach(location => { location.addressMode = "company"; });
            }
          });
          await runWithCleanup(async () => {
            await test.start(); await test.step(2); await test.step(3);
            const before = await test.client.exportTenantSnapshot();
            const pending = ["pending", "create", "write-error"].includes(action);
            test.doc().querySelector('[name="useAsServiceLocation"]').checked = !pending;
            if (pending) {
              test.doc().querySelector("#setupWizardForm").requestSubmit();
              await waitFor(() => test.doc().querySelector(".settings-save-notice"));
            }
            test.doc().querySelector("[data-setup-manage-locations]").click();
            await waitFor(() => test.doc().querySelector("[data-setup-location-return]"));
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Verwaltungszugang speicherte unvollständigen Schritt");
            assert(test.doc().documentElement.scrollWidth <= test.frame.contentWindow.innerWidth, "Verwaltung läuft bei 320px über");
            if (["create", "edit", "write-error"].includes(action)) {
              if (action === "edit") {
                const existing = before.stores.settings.serviceLocations.find(location => location.addressMode === "own");
                test.doc().querySelector(`[data-edit-service-location="${existing.id}"]`).click();
              } else test.doc().querySelector('[data-action="service-location-add"]').click();
              const form = test.doc().querySelector("#serviceLocationForm");
              form.querySelector('[name="addressMode"][value="own"]').click();
              for (const [name, value] of Object.entries({ name: "Eigener Testort", street: "Testweg", houseNumber: "42", zip: "12345", city: "Teststadt" })) form.elements.namedItem(name).value = value;
              if (action !== "edit") form.querySelectorAll('[name="businessAreaIds"]').forEach(input => { input.checked = true; });
              await runWithCleanup(async () => {
                form.requestSubmit();
                if (action === "write-error") {
                  await waitFor(() => test.doc().querySelector(".settings-save-notice")?.textContent.includes("Lokales Speichern fehlgeschlagen"));
                  assertEqual(test.doc().querySelector("#serviceLocationForm"), form, "Schreibfehler verwarf Formular");
                  assertEqual(form.elements.namedItem("street").value, "Testweg", "Schreibfehler verlor Adresse");
                  assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Fehler übernahm Leistungsort");
                  form.requestSubmit();
                }
                await waitFor(() => test.doc().querySelector("[data-setup-location-return]"));
              }, action === "write-error" ? failNextSettingsWrite(test.frame) : () => {});
              const settings = await test.client.readSettings();
              assertDeepEqual(api.activeCompanyProfile(settings).company, api.activeCompanyProfile(before.stores.settings).company, "Eigene Adresse änderte Unternehmensanschrift");
              assertDeepEqual(settings.businessAreas, before.stores.settings.businessAreas, "Vorhandene Standardzuordnungen verändert");
              const editedId = action === "edit" ? before.stores.settings.serviceLocations.find(location => location.addressMode === "own").id : null;
              for (const location of before.stores.settings.serviceLocations.filter(location => location.id !== editedId)) {
                assertDeepEqual(settings.serviceLocations.find(entry => entry.id === location.id), location, "Vorhandener Leistungsort verloren");
              }
              const saved = settings.serviceLocations.find(location => location.name === "Eigener Testort");
              assertEqual(saved.street, "Testweg", "Eigene Adresse nicht gespeichert");
              assert(saved.businessAreaIds.length > 0, "Zuordnungen fehlen");
            }
            test.doc().querySelector("[data-setup-location-return]").click();
            await waitFor(() => test.doc().querySelector('#setupWizardForm[data-setup-step="3"]'));
            assertEqual(test.doc().querySelector('[name="useAsServiceLocation"]').checked, !pending, "Rückkehr verlor unbestätigte Auswahl");
            assertEqual(test.doc().activeElement, test.doc().querySelector(".setup-head h1"), "Rückkehr fokussiert nicht Überschrift");
            if (["create", "edit", "write-error"].includes(action)) assert(test.doc().querySelector(".setup-location-overview").textContent.includes("Eigener Testort"), "Aktualisierter Ort fehlt im Assistenten");
            else assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Roundtrip ohne Änderung mutierte Daten");
            if (action === "completed") assertEqual(api.activeCompanyProfile(await test.client.readSettings()).setup.status, "completed", "Rückkehr setzte Abschluss zurück");
            if (["create", "write-error"].includes(action)) {
              await test.step(4);
              assertEqual(api.activeCompanyProfile(await test.client.readSettings()).company.useAsServiceLocation, false, "Auswahl wurde nach Anlegen nicht regulär gespeichert");
            }
          }, test.clean);
        }
      })),
      ...["legacy", "first", "extra", "year-change"].map(kind => ({
        name: `ONBOARDING-004B: Nummernvorschau und Zusammenfassung ${kind}, keine Reservierung`,
        run: async () => {
          const test = await fixture(`number-summary-${kind}`, kind, "started", 390, snapshot => {
            if (kind === "year-change") {
              const receipt = api.activeCompanyProfile(snapshot.stores.settings).receiptSettings;
              receipt.numbering.displayYear = "2031";
              receipt.numbering.nextSequences.receipt["2031"] = 1;
            }
          });
          await runWithCleanup(async () => {
            await test.start();
            const restoreClock = kind === "year-change" ? freezeSetupClock(test.frame, "2031-01-02T12:00:00.000Z") : () => {};
            try {
              for (let next = 2; next <= 5; next += 1) await test.step(next);
              const before = await test.client.readSettings();
              const preview = test.doc().querySelector(".receipt-number-preview strong").textContent;
              const profile = api.activeCompanyProfile(before);
              if (kind === "year-change") assertEqual(preview, "FR-2031-000001", "Neuer Jahresstand falsch");
              assertEqual(preview.startsWith(`${profile.receiptSettings.numbering.profileCode}-`), kind !== "legacy", "Profilkürzel falsch");
              for (let next = 6; next <= 9; next += 1) await test.step(next);
              test.doc().querySelector("[data-setup-tse]").click();
              await waitFor(() => test.doc().querySelector('[data-setup-step="10"]'));
              assertEqual(test.doc().querySelector('[data-setup-jump="5"]').closest("article").querySelector("strong").textContent, preview, "Zusammenfassung zeigt andere Nummer");
              assertDeepEqual(numbering(await test.client.readSettings()), numbering(before), "Vorschau verbrauchte Nummer");
            } finally { restoreClock(); }
          }, test.clean);
        }
      })),
      ...["back", "restart"].map(action => ({
        name: `ONBOARDING-004B: Leistungsort-Rückkehr ${action}`,
        run: async () => {
          const test = await fixture(`location-history-${action}`, "first");
          await runWithCleanup(async () => {
            await test.start(); await test.step(2); await test.step(3);
            const before = await test.client.exportTenantSnapshot();
            test.doc().querySelector('[name="useAsServiceLocation"]').checked = false;
            test.doc().querySelector("[data-setup-manage-locations]").click();
            await waitFor(() => test.doc().querySelector("[data-setup-location-return]"));
            if (action === "back") {
              test.frame.contentWindow.history.back();
              await waitFor(() => test.doc().querySelector('[data-setup-step="3"]'));
              assertEqual(test.doc().querySelector('[name="useAsServiceLocation"]').checked, false, "Browser-Zurück verlor Auswahl");
              test.doc().querySelector('[data-route="settings"]').click();
              await waitFor(() => test.doc().querySelector('[data-setup-leave="stay"]'));
              test.doc().querySelector('[data-setup-leave="stay"]').click();
              assertEqual(test.doc().querySelector('[name="useAsServiceLocation"]').checked, false, "Rückkehr verlor Navigationsschutz");
            } else {
              const restarted = await test.open();
              restarted.contentWindow.location.hash = "#/settings-location";
              await waitFor(() => restarted.contentDocument.querySelector(".service-location-list"));
              assert(!restarted.contentDocument.querySelector("[data-setup-location-return]"), "Neustart übernahm flüchtigen Kontext");
            }
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Rückkehr/Neustart speicherte Auswahl");
          }, test.clean);
        }
      })),
      {
        name: "ONBOARDING-004B: Profilwechsel verwirft Leistungsort-Rückkehrkontext",
        run: async () => {
          const test = await fixture("location-context-company");
          await runWithCleanup(async () => {
            await test.start(); await test.step(2); await test.step(3);
            test.doc().querySelector('[name="useAsServiceLocation"]').checked = false;
            test.doc().querySelector("[data-setup-manage-locations]").click();
            await waitFor(() => test.doc().querySelector("[data-setup-location-return]"));
            const before = await test.client.readSettings();
            const primaryId = before.companies[0].id;
            test.doc().querySelector("#contextSwitcher").click();
            test.doc().querySelector(`[data-context-company-id="${primaryId}"]`).click();
            await waitFor(async () => (await test.client.readSettings()).activeCompanyId === primaryId);
            await waitFor(() => !test.doc().querySelector("[data-setup-location-return]"));
            const after = await test.client.readSettings();
            assertDeepEqual(after.companies, before.companies, "Profilwechsel übernahm unbestätigte Auswahl");
          }, test.clean);
        }
      },
      ...["native", "custom", "stay"].map(kind => ({
        name: `ONBOARDING-004B: Fokus ${kind}`,
        run: async () => {
          const test = await fixture(`focus-${kind}`, "first");
          await runWithCleanup(async () => {
            await test.start();
            assertEqual(test.doc().activeElement, test.doc().querySelector(".setup-head h1"), "Schritt 1 ohne Überschriftfokus");
            await test.step(2);
            assertEqual(test.doc().activeElement, test.doc().querySelector(".setup-head h1"), "Schrittwechsel öffnet Eingabefokus");
            const form = test.doc().querySelector("#setupWizardForm");
            const owner = form.elements.namedItem("owner");
            if (kind === "stay") {
              owner.value = "Geänderte Person";
              const route = test.doc().querySelector('[data-route="settings"]');
              owner.focus(); route.click();
              await waitFor(() => test.doc().querySelector('[data-setup-leave="stay"]'));
              test.doc().querySelector('[data-setup-leave="stay"]').click();
              assertEqual(test.doc().activeElement, owner, "Bleiben verlor Rückkehrfokus");
              assertEqual(owner.value, "Geänderte Person", "Bleiben verlor Eingabe");
            } else {
              owner.value = kind === "native" ? "" : "   ";
              form.querySelector('[data-setup-back]').click();
              await waitFor(() => test.doc().querySelector("#setupSaveError"));
              assertEqual(test.doc().activeElement, owner, "Validierung fokussiert nicht Pflichtfeld");
              assertEqual(owner.getAttribute("aria-describedby"), "setupSaveError", "Fehler nicht dem Feld zugeordnet");
              assertEqual(test.doc().querySelector("#setupSaveError").getAttribute("role"), "alert", "Fehler nicht zugänglich");
            }
          }, test.clean);
        }
      })),
      ...["receipt", "voucher"].flatMap(kind => ["save", "discard", "stay", "write-error"].map(choice => ({
        name: `ONBOARDING-004A REWORK-001: ${kind}-Deep-Link – ${choice}`,
        run: async () => {
          const test = await fixture(`document-${kind}-${choice}`, "first");
          await runWithCleanup(async () => {
            await test.start(); await test.step(2);
            const before = await test.client.exportTenantSnapshot();
            const form = test.doc().querySelector("#setupWizardForm");
            form.querySelector('[name="name"]').value = "Dokumentnavigation Test";
            const receipt = before.stores.receipts.receipts[0];
            const voucher = before.stores.vouchers.vouchers[0];
            const hash = `#/${kind}/${encodeURIComponent(kind === "receipt" ? receipt.id : voucher.reference)}`;
            await runWithCleanup(async () => {
              test.frame.contentWindow.location.hash = hash;
              await waitFor(() => test.doc().querySelector('[data-setup-leave="save"]'));
              test.doc().querySelector(`[data-setup-leave="${choice === "write-error" ? "save" : choice}"]`).click();
              if (choice === "stay" || choice === "write-error") {
                await waitFor(() => choice === "stay" ? !test.doc().querySelector('[data-setup-leave="save"]') : test.doc().querySelector(".settings-save-notice"));
                assertEqual(test.doc().querySelector("#setupWizardForm"), form, "Dokumentnavigation ersetzte Formular");
                assertEqual(form.querySelector('[name="name"]').value, "Dokumentnavigation Test", "Eingaben gingen verloren");
                assert(!test.doc().querySelector(`.${kind}-detail-page`), "Dokument wurde trotz Abbruch geöffnet");
                assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Abbruch änderte gespeicherte Daten");
                if (choice === "stay") return;
                test.frame.contentWindow.location.hash = hash;
                await waitFor(() => test.doc().querySelector('[data-setup-leave="save"]'));
                test.doc().querySelector('[data-setup-leave="save"]').click();
              }
              await waitFor(() => test.doc().querySelector(`.${kind}-detail-page`));
              assertEqual(test.doc().querySelector(kind === "receipt" ? ".receipt-detail-page .flow-title" : ".voucher-code-block strong").textContent,
                kind === "receipt" ? receipt.number : voucher.code, "Falsches Dokument geöffnet");
              const after = await test.client.exportTenantSnapshot();
              assertDeepEqual(after.stores.receipts, before.stores.receipts, "Belege verändert");
              assertDeepEqual(after.stores.vouchers, before.stores.vouchers, "Gutscheine verändert");
              assertDeepEqual(numbering(after.stores.settings), numbering(before.stores.settings), "Dokumentnavigation änderte Nummernkreise");
              if (choice === "discard") assertDeepEqual(after.stores.settings, before.stores.settings, "Verwerfen speicherte Änderungen");
              else assertEqual(api.activeCompanyProfile(after.stores.settings).company.name, "Dokumentnavigation Test", "Speichern vor Dokumentnavigation fehlgeschlagen");
            }, choice === "write-error" ? failNextSettingsWrite(test.frame) : () => {});
          }, test.clean);
        }
      }))),
      ...[false, true].map(dirty => ({
        name: `ONBOARDING-004A REWORK-001: Entwurf sperrt Unternehmenswechsel vor Assistent (${dirty})`,
        run: async () => {
          const test = await fixture(`draft-first-${dirty}`);
          await runWithCleanup(async () => {
            const primaryId = test.before.stores.settings.companies[0].id;
            const extraId = test.before.stores.settings.activeCompanyId;
            test.doc().querySelector("#contextSwitcher").click();
            test.doc().querySelector(`[data-context-company-id="${primaryId}"]`).click();
            await waitFor(async () => (await test.client.readSettings()).activeCompanyId === primaryId);
            await waitFor(() => test.doc().querySelector(`[data-context-company-id="${primaryId}"][aria-current="true"]`));
            test.doc().querySelector("#bottomSheetClose").click();
            test.frame.contentWindow.location.hash = "#/home";
            await waitFor(() => test.doc().querySelector('[data-action="new-receipt"]'));
            test.doc().querySelector('[data-action="new-receipt"]').click();
            await waitFor(() => test.doc().querySelector("[data-toggle-item]"));
            test.doc().querySelector("[data-toggle-item]").click();
            await waitFor(() => test.doc().querySelector(".compact-cart.has-items"));
            test.frame.contentWindow.location.hash = "#/settings";
            await waitFor(() => test.doc().querySelector('[data-action="setup-start"]'));
            await test.start(); await test.step(2);
            const form = test.doc().querySelector("#setupWizardForm");
            const name = form.querySelector('[name="name"]');
            if (dirty) name.value = "Nicht speichern oder verwerfen";
            const value = name.value;
            const before = await test.client.exportTenantSnapshot();
            test.doc().querySelector("#contextSwitcher").click();
            test.doc().querySelector(`[data-context-company-id="${extraId}"]`).click();
            await waitFor(() => test.doc().querySelector(".context-switcher-notice.is-error"));
            assert(test.doc().querySelector(".context-switcher-notice").textContent.includes("offenen Entwurf"), "Bestehende Draft-Meldung fehlt");
            assert(!test.doc().querySelector("[data-setup-leave]"), "Assistenten-Guard wurde vor Draft-Sperre geöffnet");
            assertEqual(test.doc().querySelector("#setupWizardForm"), form, "Draft-Sperre renderte Formular neu");
            assertEqual(name.value, value, "Draft-Sperre verwarf Eingaben");
            assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Draft-Sperre speicherte Daten oder wechselte Profil");
          }, test.clean);
        }
      })),
      ...["invalid", "write-error"].map(outcome => ({
        name: `ONBOARDING-004A: Zahlungsarten ${outcome} – Checkboxen erhalten, Schrittabschluss speichert`,
        run: async () => {
          const test = await fixture(`payments-${outcome}`, "first");
          await runWithCleanup(async () => {
            await test.start();
            for (let next = 2; next <= 6; next += 1) await test.step(next);
            const form = test.doc().querySelector("#setupWizardForm");
            const cash = form.querySelector('[data-payment-toggle="cash"]');
            const card = form.querySelector('[data-payment-toggle="ec"]');
            cash.click();
            if (outcome === "invalid") card.click();
            const before = await test.client.readSettings();
            assert(api.activeCompanyProfile(before).paymentChoices.find(choice => choice.id === "cash").active, "Assistent speicherte vor Schrittabschluss");
            const restoreWrite = outcome === "write-error" ? failNextSettingsWrite(test.frame) : () => {};
            await runWithCleanup(async () => {
              form.requestSubmit();
              await waitFor(() => test.doc().querySelector(".settings-save-notice")?.textContent);
              assertEqual(test.doc().querySelector("#setupWizardForm"), form, "Zahlungsfehler renderte neu");
              assert(!cash.checked, "Zahlungsfehler verwarf Checkbox");
              assertEqual(card.checked, outcome !== "invalid", "Karten-Auswahl ging verloren");
              assertDeepEqual(await test.client.readSettings(), before, "Zahlungsfehler übernahm Daten");
              if (outcome === "invalid") card.click();
              form.requestSubmit();
              await waitFor(() => test.doc().querySelector('#setupWizardForm[data-setup-step="7"]'));
              assert(!api.activeCompanyProfile(await test.client.readSettings()).paymentChoices.find(choice => choice.id === "cash").active, "Zahlungs-Retry speicherte nicht");
            }, restoreWrite);
          }, test.clean);
        }
      })),
      ...[3, 4].map(step => ({
        name: `ONBOARDING-004A: Schritt ${step} erhält Checkbox/Radio nach Schreibfehler, Laufzeit-Rollback`,
        run: async () => {
          const test = await fixture(`controls-${step}`, "first");
          await runWithCleanup(async () => {
            await test.start();
            for (let next = 2; next <= step; next += 1) await test.step(next);
            const form = test.doc().querySelector("#setupWizardForm");
            const control = form.querySelector(step === 3 ? '[name="useAsServiceLocation"]' : '[name="taxStatus"][value="small-business"]');
            control.checked = step !== 3;
            const before = await test.client.readSettings();
            await runWithCleanup(async () => {
              form.requestSubmit();
              await waitFor(() => test.doc().querySelector(".settings-save-notice")?.textContent);
              assertEqual(test.doc().querySelector("#setupWizardForm"), form, "Schreibfehler renderte neu");
              assertEqual(control.checked, step !== 3, "Schreibfehler verlor Auswahl");
              assertDeepEqual(await test.client.readSettings(), before, "Schreibfehler änderte Settings");
              test.doc().querySelector('[data-route="settings"]').click();
              await waitFor(() => test.doc().querySelector('[data-setup-leave="discard"]'));
              test.doc().querySelector('[data-setup-leave="discard"]').click();
              await waitFor(() => test.doc().querySelector('[data-action="setup-start"]'));
              test.doc().querySelector('[data-action="setup-start"]').click();
              await waitFor(() => test.doc().querySelector(`#setupWizardForm[data-setup-step="${step}"]`));
              assert(test.doc().querySelector(`#setupWizardForm[data-setup-step="${step}"]`), "Wiedereintritt verlor Schritt");
              const restored = test.doc().querySelector(step === 3 ? '[name="useAsServiceLocation"]' : '[name="taxStatus"][value="vat"]');
              assert(restored.checked, "Verwerfen zeigte fehlgeschlagen übernommene Laufzeitdaten");
            }, failNextSettingsWrite(test.frame));
          }, test.clean);
        }
      })),
      {
        name: "ONBOARDING-004A: Geschäftsbereichsvalidierung erhält alle Werte und übernimmt nichts teilweise",
        run: async () => {
          const test = await fixture("areas-invalid", "first");
          await runWithCleanup(async () => {
            await test.start();
            for (let next = 2; next <= 7; next += 1) await test.step(next);
            const form = test.doc().querySelector("#setupWizardForm");
            const labels = [...form.querySelectorAll('[name^="areaLabel:"]')];
            labels[0].value = "Neue Bereichsbezeichnung";
            labels[1].value = "   ";
            const before = await test.client.readSettings();
            form.requestSubmit();
            await waitFor(() => test.doc().querySelector(".settings-save-notice")?.textContent);
            assertEqual(test.doc().querySelector("#setupWizardForm"), form, "Bereichsfehler renderte neu");
            assertEqual(labels[0].value, "Neue Bereichsbezeichnung", "Bereichsname ging verloren");
            assertEqual(labels[1].value, "   ", "Ungültige Eingabe ging verloren");
            assertDeepEqual(await test.client.readSettings(), before, "Bereichsfehler übernahm Daten teilweise");
          }, test.clean);
        }
      },
      {
        name: "ONBOARDING-004A: Guard-Speichern bei Schreibfehler bleibt im Formular und erlaubt erneuten Routenversuch",
        run: async () => {
          const test = await fixture("guard-write-error", "first");
          await runWithCleanup(async () => {
            await test.start(); await test.step(2);
            const form = test.doc().querySelector("#setupWizardForm");
            form.querySelector('[name="name"]').value = "Guard-Wiederholung";
            await runWithCleanup(async () => {
              test.doc().querySelector('[data-route="settings"]').click();
              await waitFor(() => test.doc().querySelector('[data-setup-leave="save"]'));
              test.doc().querySelector('[data-setup-leave="save"]').click();
              await waitFor(() => test.doc().querySelector(".settings-save-notice")?.textContent);
              assertEqual(test.doc().querySelector("#setupWizardForm"), form, "Guard-Fehler verließ Formular");
              assertEqual(form.querySelector('[name="name"]').value, "Guard-Wiederholung", "Guard verlor Eingabe");
              test.doc().querySelector('[data-route="settings"]').click();
              await waitFor(() => test.doc().querySelector('[data-setup-leave="save"]'));
              test.doc().querySelector('[data-setup-leave="save"]').click();
              await waitFor(() => test.doc().querySelector('[data-action="setup-start"]'));
              assertEqual(api.activeCompanyProfile(await test.client.readSettings()).company.name, "Guard-Wiederholung", "Guard-Retry speicherte nicht");
            }, failNextSettingsWrite(test.frame));
          }, test.clean);
        }
      },
      ...["forward", "back", "interrupt"].flatMap(action => ["valid", "invalid", "write-error"].map(outcome => ({
        name: `ONBOARDING-004A: ${action} – ${outcome}, Eingabeerhalt und atomare Übernahme`,
        run: async () => {
          const test = await fixture(`${action}-${outcome}`, "first");
          await runWithCleanup(async () => {
            await test.start(); await test.step(2);
            const before = await test.client.exportTenantSnapshot();
            const form = test.doc().querySelector("#setupWizardForm");
            form.querySelector('[name="name"]').value = "Geänderte Geschäftsbezeichnung";
            form.querySelector('[name="street"]').value = "Neue Straße";
            form.querySelector('[name="houseNumber"]').value = outcome === "invalid" ? "" : "17";
            const restoreWrite = outcome === "write-error" ? failNextSettingsWrite(test.frame) : () => {};
            const act = () => action === "forward" ? form.requestSubmit() :
              test.doc().querySelector(action === "back" ? "[data-setup-back]" : "[data-setup-cancel]").click();
            await runWithCleanup(async () => {
              act();
              if (outcome !== "valid") {
                await waitFor(() => test.doc().querySelector(".setup-page .settings-save-notice")?.textContent);
                assertEqual(test.doc().querySelector("#setupWizardForm"), form, "Fehler ersetzte das Formular");
                assertEqual(form.dataset.setupStep, "2", "Fehler wechselte den Schritt");
                assertEqual(form.querySelector('[name="name"]').value, "Geänderte Geschäftsbezeichnung", "Name ging verloren");
                assertEqual(form.querySelector('[name="street"]').value, "Neue Straße", "Straße ging verloren");
                assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Fehler änderte dauerhafte Daten");
                form.querySelector('[name="houseNumber"]').value = "17";
                act();
              }
              await waitFor(() => action === "interrupt" ? test.doc().querySelector('[data-action="setup-start"]') :
                test.doc().querySelector(`#setupWizardForm[data-setup-step="${action === "forward" ? 3 : 1}"]`));
              const after = await test.client.exportTenantSnapshot();
              assertEqual(api.activeCompanyProfile(after.stores.settings).company.name, "Geänderte Geschäftsbezeichnung", "Änderung wurde nicht gespeichert");
              assertDeepEqual(numbering(after.stores.settings), numbering(before.stores.settings), "Nummern wurden verändert");
              for (const store of ["receipts", "vouchers", "customers", "catalog"]) {
                assertDeepEqual(after.stores[store], before.stores[store], `${store} wurde verändert`);
              }
              if (action === "interrupt") {
                const restarted = await test.open(); await test.start(restarted);
                assert(restarted.contentDocument.querySelector('#setupWizardForm[data-setup-step="1"]'), "Neustart beginnt nicht bei Schritt 1");
                restarted.contentDocument.querySelector("#setupWizardForm").requestSubmit();
                await waitFor(() => restarted.contentDocument.querySelector('#setupWizardForm[data-setup-step="2"]'));
                assertEqual(restarted.contentDocument.querySelector('[name="name"]').value, "Geänderte Geschäftsbezeichnung", "Neustart verlor gespeicherte Angaben");
              }
            }, restoreWrite);
          }, test.clean);
        }
      }))),
      ...[320, 390].flatMap(width => ["save", "discard", "stay"].map(choice => ({
        name: `ONBOARDING-004A: Externer Routenwechsel – ${choice} (${width} px)`,
        run: async () => {
          const test = await fixture(`route-${choice}-${width}`, "extra", "started", width);
          await runWithCleanup(async () => {
            await test.start(); await test.step(2);
            const form = test.doc().querySelector("#setupWizardForm");
            form.querySelector('[name="name"]').value = "Unbestätigter Name";
            test.doc().querySelector('[data-route="settings"]').click();
            await waitFor(() => test.doc().querySelector('[data-setup-leave="save"]'));
            assert(test.doc().documentElement.scrollWidth <= test.frame.contentWindow.innerWidth, `Guard läuft bei ${width} px über`);
            test.doc().querySelector(`[data-setup-leave="${choice}"]`).click();
            await waitFor(() => choice === "stay" ? !test.doc().querySelector('[data-setup-leave="save"]') :
              test.doc().querySelector('[data-action="setup-start"]'));
            if (choice === "stay") {
              assertEqual(test.doc().querySelector("#setupWizardForm"), form, "Bleiben ersetzte das Formular");
              assertEqual(form.querySelector('[name="name"]').value, "Unbestätigter Name", "Bleiben verlor Eingaben");
            }
            const after = await test.client.readSettings();
            assertEqual(api.activeCompanyProfile(after).company.name, choice === "save" ? "Unbestätigter Name" :
              api.activeCompanyProfile(test.before.stores.settings).company.name, "Guard übernahm falsche Daten");
            assertDeepEqual(after.companies[0], test.before.stores.settings.companies[0], "Guard änderte fremdes Profil");
            assertDeepEqual(numbering(after), numbering(test.before.stores.settings), "Guard änderte Kürzel oder Nummern");
          }, test.clean);
        }
      }))),
      ...["back", "forward"].map(direction => ({
        name: `ONBOARDING-004A: Browser-${direction} schützt Eingaben`,
        run: async () => {
          const test = await fixture(`history-${direction}`);
          await runWithCleanup(async () => {
            await test.start(); await test.step(2);
            if (direction === "forward") {
              test.doc().querySelector('[data-route="settings"]').click();
              await waitFor(() => test.doc().querySelector('[data-action="setup-start"]'));
              test.frame.contentWindow.history.back();
              await waitFor(() => test.doc().querySelector('#setupWizardForm[data-setup-step="2"]'));
            }
            const form = test.doc().querySelector("#setupWizardForm");
            form.querySelector('[name="name"]').value = "Browser-Eingabe";
            test.frame.contentWindow.history[direction]();
            await waitFor(() => test.doc().querySelector('[data-setup-leave="stay"]'));
            test.doc().querySelector('[data-setup-leave="stay"]').click();
            await waitFor(() => test.frame.contentWindow.location.hash === "#/setup-wizard");
            assertEqual(test.doc().querySelector("#setupWizardForm"), form, "History ersetzte das Formular");
            assertEqual(form.querySelector('[name="name"]').value, "Browser-Eingabe", "History verlor Eingaben");
          }, test.clean);
        }
      })),
      ...["save", "discard", "stay"].map(choice => ({
        name: `ONBOARDING-004A: Unternehmenswechsel – ${choice}, Profilisolation`,
        run: async () => {
          const test = await fixture(`company-${choice}`);
          await runWithCleanup(async () => {
            await test.start(); await test.step(2);
            test.doc().querySelector('[name="name"]').value = "Name des Zusatzprofils";
            test.doc().querySelector("#contextSwitcher").click();
            await waitFor(() => test.doc().querySelector(`[data-context-company-id="${test.before.stores.settings.companies[0].id}"]`));
            test.doc().querySelector(`[data-context-company-id="${test.before.stores.settings.companies[0].id}"]`).click();
            await waitFor(() => test.doc().querySelector('[data-setup-leave="save"]'));
            test.doc().querySelector(`[data-setup-leave="${choice}"]`).click();
            await waitFor(async () => choice === "stay" ? !test.doc().querySelector('[data-setup-leave="save"]') :
              (await test.client.readSettings()).activeCompanyId === test.before.stores.settings.companies[0].id);
            const after = await test.client.readSettings();
            assertEqual(after.companies[1].company.name, choice === "save" ? "Name des Zusatzprofils" : test.before.stores.settings.companies[1].company.name, "Wechsel speicherte falsche Daten");
            assertDeepEqual(after.companies[0], test.before.stores.settings.companies[0], "Wechsel änderte fremdes Profil");
            assertDeepEqual(numbering(after), numbering(test.before.stores.settings), "Wechsel änderte Nummern");
          }, test.clean);
        }
      })),
      ...["normal", "body", "cleanup", "body-cleanup", "unexpected-close", "multiple", "delete", "retry"].map(failure => ({
        name: `ONBOARDING-003: Ressourcenbereinigung schließt alle Verbindungen und erhält Fehler (${failure})`,
        run: async () => {
          const databaseName = createDatabaseName();
          const client = api.createSettingsPersistence({ databaseName, tenantId: "test-onboarding-cleanup" });
          const frames = [];
          const closed = [];
          const originalError = new Error("ORIGINAL_TEST_ASSERTION");
          const cleanupError = new Error("CLEANUP_FAILURE");
          const removeError = new Error("REMOVE_FAILURE");
          const deleteError = new Error("DELETE_FAILURE");
          const failsBody = ["body", "body-cleanup", "delete", "retry"].includes(failure);
          const failsClose = ["cleanup", "body-cleanup", "unexpected-close", "multiple", "retry"].includes(failure);
          let deletionAttempted = false;
          let reportedError;
          await runWithCleanup(async () => {
            await client.writeSettings(recordFixture(client.tenantId, "started"));
            client.closeDatabase();
            const index = await fetch("../index.html", { cache: "no-store" }).then(response => response.text());
            for (let number = 0; number < 2; number += 1) {
              const frame = document.createElement("iframe");
              frame.title = `Onboarding Cleanup ${failure} ${number}`;
              frame.style.cssText = "position:fixed;left:-2000px;top:0;width:390px;height:807px;border:0";
              frames.push(frame);
              setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "settings", databaseName));
              document.body.append(frame);
              await waitFor(() => frame.contentDocument?.querySelector('[data-action="setup-start"]'));
              const persistence = frame.contentWindow.FRECKA_PERSISTENCE;
              // Fault injection is limited to this disposable test frame, never production code.
              frame.contentWindow.FRECKA_PERSISTENCE = {
                ...persistence,
                closeDatabase: () => {
                  persistence.closeDatabase();
                  closed.push(number);
                  if (failsClose && number === 0) throw cleanupError;
                }
              };
              if (failure === "multiple" && number === 0) {
                frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS.push("CLEANUP_ASSERTION_FAILURE");
                frame.remove = () => { throw removeError; };
              }
            }
            try {
              await runWithCleanup(() => {
                if (failsBody) throw originalError;
              }, () => cleanFrames(frames, [client], async () => {
                deletionAttempted = true;
                if (failure === "delete") throw deleteError;
                await deleteTestDatabase(databaseName);
              }));
            } catch (error) { reportedError = error; }
            assertDeepEqual(closed, [0, 1], "Nicht alle iframe-Verbindungen wurden geschlossen");
            assert(frames.every(frame => !frame.isConnected), "Nicht alle Testframes wurden entfernt");
            assert(deletionAttempted, "Datenbank-Löschung wurde nach einem Fehler nicht versucht");
            if (failure === "normal") {
              assertEqual(reportedError, undefined, "Normale Bereinigung meldete einen Fehler");
            } else {
              const errors = reportedError instanceof AggregateError ? reportedError.errors : [reportedError];
              if (failsBody) {
                assertEqual(errors[0], originalError, "Ursprünglicher Testfehler blieb nicht primär erhalten");
                assert(reportedError.message.includes(originalError.message), "Testfehler fehlt in der sichtbaren Diagnose");
              }
              if (failsClose) {
                assert(errors.includes(cleanupError), "Schließfehler wurde verschluckt");
                assert(reportedError.message.includes(cleanupError.message), "Schließfehler fehlt in der sichtbaren Diagnose");
              }
              if (failure === "multiple") {
                assertEqual(errors.length, 3, "Nicht alle Cleanup-Fehler wurden gesammelt");
                assert(errors.includes(removeError), "Entfernungsfehler wurde verschluckt");
                assert(reportedError.message.includes("CLEANUP_ASSERTION_FAILURE") && reportedError.message.includes(removeError.message), "Mehrfachdiagnose ist unvollständig");
              }
              if (failure === "delete") {
                assert(errors.includes(deleteError) && reportedError.message.includes(deleteError.message), "Löschfehler wurde verdeckt");
              }
              if (errors.length > 1) {
                assertEqual(reportedError.cause, errors[0], "Primäre Fehlerursache wurde überschrieben");
              }
            }
            // Repeat cleanup to prove idempotence; retry a simulated failed deletion for real.
            await cleanFrames(frames, [client], () => deleteTestDatabase(databaseName));
            assertDeepEqual(closed, [0, 1], "Bereinigung bearbeitete bereits entfernte Frames erneut");
            if (failure === "retry") {
              const nextClient = api.createSettingsPersistence({ databaseName, tenantId: "test-onboarding-cleanup-retry" });
              await runWithCleanup(async () => {
                await nextClient.writeSettings(recordFixture(nextClient.tenantId, "started"));
                assertEqual((await nextClient.readSettings()).setup.status, "started", "Isolierter Folgelauf war blockiert");
              }, () => cleanFrames([], [nextClient], () => deleteTestDatabase(databaseName)));
            }
            await deleteTestDatabase(databaseName);
          }, () => cleanFrames(frames, [client], () => deleteTestDatabase(databaseName)));
        }
      })),
      ...["legacy", "first", "extra"].map(kind => ({
        name: `ONBOARDING-003: Schritt 2 erhält Nummernmodus und Kürzel (${kind})`,
        run: async () => {
          const test = await fixture(kind, kind);
          await runWithCleanup(async () => {
            await test.start(); await test.step(2);
            assert(!test.doc().querySelector('[name="profileCode"]'), "Assistent enthält unerwartet ein Kürzelfeld");
            await test.step(3);
            assertDeepEqual(numbering(await test.client.readSettings()), numbering(test.before.stores.settings), "Assistent änderte Kürzel oder Nummernkreise");
            assertDeepEqual((await test.client.readReceipts()).receipts, test.before.stores.receipts.receipts, "Historische Belege wurden verändert");
          }, test.clean);
        }
      })),
      ...[320, 390].map(width => ({
        name: `ONBOARDING-003: Zusatzprofil bearbeitet Name/Adresse ohne fremde Änderungen (${width} px)`,
        run: async () => {
          const test = await fixture(`edit-${width}`, "extra", "started", width);
          await runWithCleanup(async () => {
            await test.start(); await test.step(2);
            const form = test.doc().querySelector("#setupWizardForm");
            form.elements.name.value = "Neue Geschäftsbezeichnung";
            form.elements.street.value = "Neue Straße";
            form.elements.houseNumber.value = "8";
            assert(test.doc().documentElement.scrollWidth <= width, "Assistent läuft horizontal über");
            await test.step(3);
            const after = await test.client.readSettings();
            assertEqual(api.activeCompanyProfile(after).company.name, "Neue Geschäftsbezeichnung", "Name wurde nicht gespeichert");
            assertEqual(api.activeCompanyProfile(after).company.street, "Neue Straße", "Straße wurde nicht gespeichert");
            assertDeepEqual(numbering(after), numbering(test.before.stores.settings), "Nummernkreise änderten sich");
            assertDeepEqual(after.companies[0], test.before.stores.settings.companies[0], "Fremdes Profil änderte sich");
          }, test.clean);
        }
      })),
      ...["", "1!", "FR"].map(code => ({
        name: `ONBOARDING-003: Explizites Kürzel wird weiterhin abgewiesen (${code || "leer"})`,
        run: async () => {
          const test = await fixture(`invalid-${code || "empty"}`);
          await runWithCleanup(async () => {
            const frame = await test.open("settings-company");
            const form = frame.contentDocument.querySelector("#companySettingsForm");
            form.elements.profileCode.value = code;
            // Exercise the shared handler, including invalid input that native validation normally blocks.
            form.dispatchEvent(new frame.contentWindow.Event("submit", { bubbles: true, cancelable: true }));
            await waitFor(() => frame.contentDocument.querySelector(".settings-save-notice.is-error"));
            assertDeepEqual(await test.client.readSettings(), test.before.stores.settings, "Ungültiges/dupliziertes Kürzel wurde gespeichert");
          }, test.clean);
        }
      })),
      {
        name: "ONBOARDING-003: Profilwechsel verwirft Schritt und unbestätigte Formularwerte",
        run: async () => {
          const test = await fixture("switch");
          await runWithCleanup(async () => {
            await test.start();
            test.doc().querySelector('[name="companyMode"][value="multiple"]').checked = true;
            await test.step(2); await test.step(3);
            test.doc().querySelector('[data-setup-back]').click();
            await waitFor(() => test.doc().querySelector('#setupWizardForm[data-setup-step="2"]'));
            test.doc().querySelector('[name="name"]').value = "Nicht gespeicherter fremder Name";
            test.frame.contentWindow.location.hash = "#/settings-company";
            await waitFor(() => test.doc().querySelector('[data-setup-leave="discard"]'));
            test.doc().querySelector('[data-setup-leave="discard"]').click();
            await waitFor(() => test.doc().querySelector("#companySettingsForm"));
            test.doc().querySelector('[data-company-switch]').click();
            await waitFor(async () => (await test.client.readSettings()).activeCompanyId === test.before.stores.settings.companies[0].id);
            test.frame.contentWindow.location.hash = "#/settings";
            await waitFor(() => test.doc().querySelector('[data-action="setup-start"]'));
            await test.start();
            assert(test.doc().querySelector('[name="companyMode"][value="single"]').checked, "Fremder flüchtiger Nutzungsmodus wurde übernommen");
            await test.step(2);
            assertEqual(test.doc().querySelector('[name="name"]').value, test.before.stores.settings.companies[0].company.name, "Fremder Unternehmensname wurde übernommen");
            assertDeepEqual(numbering(await test.client.readSettings()), numbering(test.before.stores.settings), "Profilwechsel änderte Nummern");
            assertDeepEqual((await test.client.readSettings()).companies[1].company, test.before.stores.settings.companies[1].company,
              "Unbestätigte Eingabe veränderte das verlassene Profil");
          }, test.clean);
        }
      },
      {
        name: "ONBOARDING-003: Erneute Durchsicht erhält completed und Kürzel",
        run: async () => {
          const test = await fixture("restart", "first", "completed");
          await runWithCleanup(async () => {
            await test.start(); await test.step(2); await test.step(3);
            assertEqual(api.activeCompanyProfile(await test.client.readSettings()).setup.status, "completed", "Durchsicht setzte Setupstatus zurück");
            test.frame.contentWindow.location.hash = "#/settings";
            await waitFor(() => test.doc().querySelector('[data-action="setup-restart"]'));
            await test.start();
            assertDeepEqual(numbering(await test.client.readSettings()), numbering(test.before.stores.settings), "Neustart änderte Nummern");
          }, test.clean);
        }
      },
      {
        name: "ONBOARDING-003: App-Neustart beginnt gestartetes Setup bei Schritt 1",
        run: async () => {
          const test = await fixture("reload");
          await runWithCleanup(async () => {
            await test.start(); await test.step(2); await test.step(3);
            const reloaded = await test.open();
            await test.start(reloaded);
            assertEqual(api.activeCompanyProfile(await test.client.readSettings()).setup.status, "started", "Neustart änderte Setupstatus");
            assertDeepEqual(numbering(await test.client.readSettings()), numbering(test.before.stores.settings), "Neustart änderte Nummern");
          }, test.clean);
        }
      },
      ...[false, true].map(changeActiveProfile => ({
        name: `ONBOARDING-003: Mehrprofil-Restore setzt UI-Schritt zurück (${changeActiveProfile ? "anderes" : "gleiches"} aktives Profil)`,
        run: async () => {
          const test = await fixture(`restore-${changeActiveProfile}`);
          await runWithCleanup(async () => {
            await test.start(); await test.step(2); await test.step(3);
            test.doc().querySelector("[data-setup-manage-locations]").click();
            await waitFor(() => test.doc().querySelector("[data-setup-location-return]"));
            const snapshot = await test.client.exportTenantSnapshot();
            if (changeActiveProfile) snapshot.stores.settings.activeCompanyId = snapshot.stores.settings.companies[0].id;
            const passphrase = "Onboarding Restore Kennwort 2030";
            const encrypted = await backupApi.encryptTenantSnapshot(snapshot, passphrase);
            test.frame.contentWindow.location.hash = "#/settings-backup";
            await waitFor(() => test.doc().querySelector("#backupRestoreFile"));
            const transfer = new test.frame.contentWindow.DataTransfer();
            transfer.items.add(new test.frame.contentWindow.File([encrypted], "onboarding.frecka-backup"));
            const input = test.doc().querySelector("#backupRestoreFile");
            input.files = transfer.files;
            input.dispatchEvent(new test.frame.contentWindow.Event("change", { bubbles: true }));
            await waitFor(() => test.doc().querySelector("#backupUnlockForm"));
            test.doc().querySelector('#backupUnlockForm [name="passphrase"]').value = passphrase;
            test.doc().querySelector("#backupUnlockForm").requestSubmit();
            await waitFor(() => test.doc().querySelector("#backupRestoreConfirmForm"));
            if (test.doc().querySelector("#backupSafetyForm")) {
              test.frame.contentWindow.FRECKA_SHARING = { downloadFallback: () => ({ status: "downloaded" }) };
              const safety = test.doc().querySelector("#backupSafetyForm");
              safety.elements.passphrase.value = passphrase;
              safety.elements.passphraseConfirm.value = passphrase;
              safety.requestSubmit();
              await waitFor(() => safety.querySelector('[data-action="backup-output-save"]'));
              safety.querySelector('[data-action="backup-output-save"]').click();
              await waitFor(() => !test.doc().querySelector("#backupSafetyForm"));
            }
            test.doc().querySelector('[name="restoreConfirmed"]').checked = true;
            test.doc().querySelector("#backupRestoreConfirmForm").requestSubmit();
            await waitFor(() => test.doc().body.textContent.includes("Die Sicherung wurde vollständig wiederhergestellt."));
            test.frame.contentWindow.location.hash = "#/settings-location";
            await waitFor(() => test.doc().querySelector(".service-location-list"));
            assert(!test.doc().querySelector("[data-setup-location-return]"), "Restore erhielt veralteten Rückkehrkontext");
            test.frame.contentWindow.location.hash = "#/settings";
            await waitFor(() => test.doc().querySelector('[data-action="setup-start"]'));
            await test.start();
            assertDeepEqual((await test.client.readSettings()).companies, snapshot.stores.settings.companies, "Restore veränderte Profilstatus, Kürzel oder Nummern");
            assertEqual((await test.client.readSettings()).activeCompanyId, snapshot.stores.settings.activeCompanyId, "Restore verlor das aktive Profil");
            assertDeepEqual((await test.client.readReceipts()).receipts, snapshot.stores.receipts.receipts, "Restore veränderte historische Belege");
          }, test.clean);
        }
      }))
    ];
  }

  function buildNormalCorrectionTests(context) {
    const partial = (id, cents, sourcePosition = 1) => ({ id, type: "credit", reason: "Preis der Ursprungsposition korrigiert",
      totalCents: -cents, correctionPositions: [{ sourcePosition, amountCents: cents }], completedAt: "2030-01-06T10:00:00.000Z" });
    const origin = async (suffix, overrides = {}) => {
      const client = context.makeClient(`compliance005-${suffix}`);
      const settings = recordFixture(client.tenantId, "completed");
      const saved = await client.commitReceipt(receiptDraftFixture(`normal-${suffix}`, overrides), settings, receiptsRecordFixture(client.tenantId));
      return { client, saved };
    };
    return [
      { name: "COMPLIANCE-005: Teilkorrektur und Rest verbrauchen ursprüngliche Steuer centgenau", run: async () => {
        const { client, saved } = await origin("rounding");
        const source = clone(saved.receipt);
        let record = saved.receiptsRecord;
        let tax = 0, net = 0, gross = 0;
        for (const [index, amount] of [1, 999, 1000, 1900].entries()) {
          const result = await client.commitReceiptCorrection(source.id, partial(`rounding-${index}`, amount), record);
          assertEqual(result.receipt.positions[0].taxRate, 19, "Originalsteuersatz verloren");
          assertEqual(result.receipt.totalCents, result.receipt.positions[0].totalCents, "Wurzel und Position weichen ab");
          assertEqual(result.receipt.netTotalCents + result.receipt.taxTotalCents, result.receipt.totalCents, "Netto + Steuer ungleich Brutto");
          assertEqual(result.receipt.paymentEvents.length, 0, "Korrektur kopierte Zahlung als Rückzahlung");
          tax += result.receipt.taxTotalCents; net += result.receipt.netTotalCents; gross += result.receipt.totalCents;
          record = result.record;
        }
        assertEqual(gross, -source.totalCents, "Bruttorest nicht exakt verbraucht");
        assertEqual(tax, -source.taxTotalCents, "Steuerrest nicht exakt verbraucht");
        assertEqual(net, -source.netTotalCents, "Nettorest nicht exakt verbraucht");
        const reloaded = (await client.readReceipts()).receipts.find(entry => entry.id === source.id);
        assertEqual(reloaded.status, "credited", "Reload verliert Abschlussstatus");
        assertDeepEqual(reloaded.positions, source.positions, "Originalpositionen verändert");
        assertDeepEqual(reloaded.taxSnapshot, source.taxSnapshot, "Originalsteuerstatus verändert");
      } },
      { name: "COMPLIANCE-005: Betrag, Position, freie Kulanz und konkurrierende Restkorrektur sind hart begrenzt", run: async () => {
        const { client, saved } = await origin("guards");
        const before = await client.readSettings();
        for (const request of [partial("zero", 0), partial("negative", -1), partial("over", 3901), partial("fraction", 1.5), partial("foreign-position", 100, 2),
          { id: "free", type: "credit", total: -10 },
          { ...partial("duplicate", 100), correctionPositions: [{ sourcePosition: 1, amountCents: 50 }, { sourcePosition: 1, amountCents: 50 }] },
          { ...partial("mismatch", 100), totalCents: -200 }]) {
          await assertRejects(() => client.commitReceiptCorrection(saved.receipt.id, request, saved.receiptsRecord), "CORRECTION_AMOUNT_INVALID", request.id);
        }
        assertDeepEqual(await client.readSettings(), before, "Abgelehnte Korrektur verbrauchte Nummer");
        const results = await Promise.allSettled([1, 2].map(index => client.commitReceiptCorrection(saved.receipt.id, partial(`race-${index}`, 3000), saved.receiptsRecord)));
        assertEqual(results.filter(result => result.status === "fulfilled").length, 1, "Zwei konkurrierende Überkorrekturen bestätigt");
        assertEqual(results.find(result => result.status === "rejected").reason.code, "CORRECTION_AMOUNT_INVALID", "Falscher Restfehler");
        const record = await client.readReceipts();
        await assertRejects(() => client.commitReceiptCorrection(saved.receipt.id, { id: "full-after-part", type: "cancellation", total: -39 }, record), "RECEIPT_NOT_CORRECTABLE", "Vollstorno nach Teilkorrektur");
        const rest = await client.commitReceiptCorrection(saved.receipt.id, { id: "safe-rest", type: "credit", isFull: true, total: -9 }, record);
        const retry = await client.commitReceiptCorrection(saved.receipt.id, { id: "safe-rest", type: "credit", isFull: true, total: -9 }, record);
        assertEqual(retry.created, false, "Wiederholung erzeugte zweite Restkorrektur");
        assertEqual(rest.receipt.totalCents, -900, "Falscher Restbetrag");
      } },
      { name: "COMPLIANCE-005: Gemischte Originalsteuersätze und Rabatte bleiben positionsbezogen", run: async () => {
        const items = [19, 7, 0].map((rate, index) => {
          const tax = api.calculateReceiptTax(1070, rate, "vat");
          return { title: `Position ${index + 1}`, quantity: 1, unitPrice: 12, originalUnitPrice: 12, originalTotal: 12,
            total: 10.70, discountTotal: 1.30, taxRate: rate, netCents: tax.netCents, taxCents: tax.taxCents };
        });
        const { client, saved } = await origin("mixed", { items, total: 32.10, originalTotal: 36, discountTotal: 3.90,
          netTotal: items.reduce((sum, item) => sum + item.netCents, 0) / 100,
          taxTotal: items.reduce((sum, item) => sum + item.taxCents, 0) / 100, taxGroups: [] });
        const part = await client.commitReceiptCorrection(saved.receipt.id, partial("mixed-part", 535, 2), saved.receiptsRecord);
        assertEqual(part.receipt.positions[0].taxRate, 7, "Falsche Position besteuert");
        const rest = await client.commitReceiptCorrection(saved.receipt.id, { id: "mixed-rest", type: "credit", isFull: true }, part.record);
        assertEqual(part.receipt.taxTotalCents + rest.receipt.taxTotalCents, -saved.receipt.taxTotalCents, "Gemischte Steuer nicht neutralisiert");
        assertEqual(rest.receipt.positions.length, 3, "Rest verlor Positionen");
      } },
      { name: "COMPLIANCE-005: Offene Forderung sinkt, Vollkorrektur erlaubt keine Zahlung", run: async () => {
        const { client, saved } = await origin("open", { paymentStatus: "open", payment: null, paymentMethod: null, paymentEvents: [] });
        const part = await client.commitReceiptCorrection(saved.receipt.id, partial("open-part", 1000), saved.receiptsRecord);
        assertEqual(api.receiptOutstandingCents(part.sourceReceipt, part.record.receipts), 2900, "Forderung nicht gemindert");
        await assertRejects(() => client.recordReceiptPayment(saved.receipt.id, { amountCents: 3900, paymentMethod: "Bar" }, part.record), "RECEIPT_NOT_PAYABLE", "Originalbetrag statt Restzahlung");
        const paid = await client.recordReceiptPayment(saved.receipt.id, { amountCents: 2900, paymentMethod: "Bar" }, part.record);
        assertEqual(paid.receipt.paymentEvents.at(-1).amountCents, 2900, "Falsche Zahlung verbucht");
        const second = await origin("open-full", { paymentStatus: "open", payment: null, paymentMethod: null, paymentEvents: [] });
        const full = await second.client.commitReceiptCorrection(second.saved.receipt.id, { id: "open-full-credit", type: "credit", isFull: true }, second.saved.receiptsRecord);
        await assertRejects(() => second.client.recordReceiptPayment(second.saved.receipt.id, { paymentMethod: "Bar" }, full.record), "RECEIPT_NOT_PAYABLE", "Zahlung nach Vollkorrektur");
      } },
      { name: "COMPLIANCE-005: Kleinunternehmerkorrektur behält Nullsteuer und ursprünglichen Hinweis", run: async () => {
        const client = context.makeClient("compliance005-small-business");
        const settings = recordFixture(client.tenantId, "completed");
        settings.taxSettings.status = "small-business";
        const draft = receiptDraftFixture("small-business-correction", {
          items: [{ title: "Leistung", quantity: 1, unitPrice: 39, originalUnitPrice: 39, total: 39, originalTotal: 39, taxRate: 0, netTotal: 39, taxAmount: 0 }],
          netTotal: 39, taxTotal: 0, taxGroups: [{ rate: 0, net: 39, tax: 0, gross: 39 }],
          taxSnapshot: { status: "small-business", notice: "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet." }
        });
        const saved = await client.commitReceipt(draft, settings, receiptsRecordFixture(client.tenantId));
        const changed = await client.readSettings();
        changed.taxSettings.status = "vat";
        await client.writeSettings(changed);
        const result = await client.commitReceiptCorrection(saved.receipt.id, partial("small-business-part", 1000), saved.receiptsRecord);
        assertEqual(result.receipt.taxTotalCents, 0, "Heutige Steuer wurde nachträglich berechnet");
        assertEqual(result.receipt.netTotalCents, -1000, "Kleinunternehmernetto falsch");
        assertDeepEqual(result.receipt.taxSnapshot, saved.receipt.taxSnapshot, "Historischer Kleinunternehmerstatus verloren");
        assert(documentApi.createReceiptDocumentModel(result.receipt, documentOptions()).texts.footer.includes("§ 19"), "Kleinunternehmerhinweis fehlt");
      } },
      { name: "COMPLIANCE-005: Fehlgeschlagener Vollstorno hinterlässt weder Nummer noch Teilzustand", run: async () => {
        const { client, saved } = await origin("rollback");
        const settings = await client.readSettings();
        const receipts = await client.readReceipts();
        const database = await client.openDatabase();
        database.close();
        await assertRejects(() => client.commitReceiptCorrection(saved.receipt.id, { id: "failed-storno", type: "cancellation", total: -39 }, receipts), "RECEIPT_CORRECTION_FAILED", "Geschlossene Transaktion");
        client.closeDatabase();
        assertDeepEqual(await client.readSettings(), settings, "Fehler verbrauchte Stornonummer");
        assertDeepEqual(await client.readReceipts(), receipts, "Fehler hinterließ Korrektur oder Status");
        const result = await client.commitReceiptCorrection(saved.receipt.id, { id: "retry-storno", type: "cancellation", total: -39 }, receipts);
        assertEqual(result.receipt.totalCents, -saved.receipt.totalCents, "Vollstorno neutralisiert Original nicht");
        assertEqual(result.receipt.taxTotalCents, -saved.receipt.taxTotalCents, "Vollstorno verliert Originalsteuer");
        assertEqual(result.receipt.correctionSnapshot.refundStatus, "not-recorded", "Vollstorno behauptet Rückzahlung");
      } },
      { name: "COMPLIANCE-005: Maximale Korrekturtexte bleiben in PDF und Public Viewer vollständig", run: async () => {
        for (const status of ["vat", "small-business"]) {
          const client = context.makeClient(`compliance005-max-text-${status}`);
          const settings = recordFixture(client.tenantId, "completed");
          settings.taxSettings.status = status;
          const tax = api.calculateReceiptTax(39000, status === "vat" ? 19 : 0, status);
          const footer = "F".repeat(240);
          const reason = "G".repeat(300);
          const saved = await client.commitReceipt(receiptDraftFixture(`max-text-${status}`, {
            items: [{ title: "Leistung", type: "service", quantity: 1, unitPrice: 390, originalUnitPrice: 390,
              total: 390, originalTotal: 390, taxRate: tax.taxRate, netCents: tax.netCents, taxCents: tax.taxCents }],
            total: 390, originalTotal: 390, netTotal: tax.netCents / 100, taxTotal: tax.taxCents / 100, taxGroups: [],
            taxSnapshot: { status, notice: status === "small-business" ? "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet." : "" },
            invoiceSnapshot: { formatVersion: 1, audience: "consumer", kind: "invoice", serviceFrom: "2030-01-05", serviceTo: "2030-01-05", issuedOn: "2030-01-05" },
            receiptTextSnapshot: { thankYouText: "Danke", footerText: footer }
          }), settings, receiptsRecordFixture(client.tenantId));
          const result = await client.commitReceiptCorrection(saved.receipt.id, { ...partial(`max-text-part-${status}`, 1000), reason }, saved.receiptsRecord);
          const model = documentApi.createReceiptDocumentModel(result.receipt, documentOptions());
          const before = clone(result.receipt);
          const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/", qrService: qrApi });
          const decoded = await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi });
          assert(decoded.model.texts.footer.length > 700, "Test deckt die bisherige Textgrenze nicht ab");
          assert(decoded.model.texts.footer.includes(reason), "Public Viewer kürzte den Korrekturgrund");
          assert(decoded.model.texts.footer.includes(footer), "Public Viewer kürzte den gespeicherten Fußtext");
          assert(decoded.model.texts.footer.includes("keine Rückzahlung"), "Rückzahlungsabgrenzung fehlt");
          assert(decoded.model.texts.footer.includes("vollständige Rechnung"), "Hinweis auf vollständige Rechnung fehlt");
          if (status === "small-business") assert(decoded.model.texts.footer.includes("§ 19"), "Kleinunternehmerhinweis fehlt");
          const pdfBytes = await documentApi.createPdfBytes({ ...model, qr: bundle.model.qr });
          const pdf = await globalThis.PDFLib.PDFDocument.load(pdfBytes);
          const pdfText = visiblePdfText(pdf).replace(/\s/gu, "");
          assert(pdfText.includes(reason), "PDF kürzte den Korrekturgrund");
          assert(pdfText.includes(footer), "PDF kürzte den gespeicherten Fußtext");
          assertThrows(() => publicDocumentApi.projectDocument({ ...model, texts: { ...model.texts, footer: "X".repeat(1201) } }), "PUBLIC_DOCUMENT_INVALID", "Korrekturtextgrenze wurde entfernt");
          const legacy = documentApi.createReceiptDocumentModel(receiptDocumentFixture({ receiptTextSnapshot: { thankYouText: "Danke", footerText: "X".repeat(701) } }), documentOptions());
          assertThrows(() => publicDocumentApi.projectDocument(legacy), "PUBLIC_DOCUMENT_INVALID", "Textgrenze unmarkierter Belege wurde erweitert");
          assertDeepEqual(result.receipt, before, "Dokumentausgabe veränderte Korrektur");
          assertDeepEqual((await client.readReceipts()).receipts.find(entry => entry.id === result.receipt.id), before, "Dokumentausgabe veränderte Persistenz");
        }
      } },
      { name: "COMPLIANCE-005: Widersprüchliche Steuergruppen neuer Korrekturen stoppen Restore ohne Datenänderung", run: async () => {
        const client = context.makeClient("compliance005-tax-groups");
        await client.restoreTenantSnapshot(completeTenantSnapshotFixture(client.tenantId));
        const items = [{ amount: 2000, rate: 19 }, { amount: 1900, rate: 7 }].map(({ amount, rate }) => {
          const tax = api.calculateReceiptTax(amount, rate, "vat");
          return { title: `Leistung ${rate}`, type: "service", quantity: 1, unitPrice: amount / 100, originalUnitPrice: amount / 100,
            total: amount / 100, originalTotal: amount / 100, taxRate: rate, netCents: tax.netCents, taxCents: tax.taxCents };
        });
        const saved = await client.commitReceipt(receiptDraftFixture("tax-groups-source", {
          items, netTotal: items.reduce((sum, item) => sum + item.netCents, 0) / 100,
          taxTotal: items.reduce((sum, item) => sum + item.taxCents, 0) / 100, taxGroups: []
        }), await client.readSettings(), await client.readReceipts());
        const result = await client.commitReceiptCorrection(saved.receipt.id, { id: "tax-groups-full", type: "credit", isFull: true }, saved.receiptsRecord);
        const snapshot = await client.exportTenantSnapshot();
        client.validateTenantSnapshot(snapshot);
        const mutations = [
          ["Steuersatz", groups => { groups[0].rate = 9; }],
          ["Netto", groups => { groups[0].netCents += 1; }],
          ["Steuer", groups => { groups[0].taxCents -= 1; }],
          ["Brutto", groups => { groups[0].grossCents -= 1; }],
          ["Doppelte Gruppe", groups => { groups.push(clone(groups[0])); }],
          ["Fehlende Gruppe", groups => { groups.pop(); }],
          ["Zusätzliche Gruppe", groups => { groups.push({ rate: 0, netCents: 0, taxCents: 0, grossCents: 0 }); }],
          ["Verschobene Steuer bei gleichen Gesamtsummen", groups => {
            groups[0].taxCents -= 1; groups[0].netCents += 1;
            groups[1].taxCents += 1; groups[1].netCents -= 1;
          }]
        ];
        for (const [label, mutate] of mutations) {
          const bad = clone(snapshot);
          const correction = bad.stores.receipts.receipts.find(entry => entry.id === result.receipt.id);
          mutate(correction.taxBreakdown);
          correction.taxGroups = correction.taxBreakdown.map(group => ({ rate: group.rate, net: group.netCents / 100, tax: group.taxCents / 100, gross: group.grossCents / 100 }));
          assertThrows(() => client.validateTenantSnapshot(bad), "CORRECTION_AMOUNT_INVALID", label);
          await assertRejects(() => client.restoreTenantSnapshot(bad), "CORRECTION_AMOUNT_INVALID", `${label}: Restore`);
          assertDeepEqual((await client.exportTenantSnapshot()).stores, snapshot.stores, `${label}: Abgewiesener Restore veränderte Daten`);
        }
        await client.restoreTenantSnapshot(snapshot);
        const restored = (await client.readReceipts()).receipts.find(entry => entry.id === result.receipt.id);
        assertDeepEqual(restored.taxBreakdown, result.receipt.taxBreakdown, "Gültige Steuergruppen änderten sich bei Restore");
        assertDeepEqual(documentApi.createReceiptDocumentModel(restored, documentOptions()).taxes.map(group => group.rate), [19, 7], "Dokument verlor Originalsteuersätze");
        const legacy = clone(restored);
        delete legacy.correctionSnapshot;
        legacy.taxBreakdown[0].rate = 9;
        legacy.taxGroups[0].rate = 9;
        const oldRecord = { ...clone(snapshot.stores.receipts), receipts: [legacy] };
        assertEqual(api.normalizeReceiptsRecord(oldRecord, oldRecord, client.tenantId).record.receipts[0].taxBreakdown[0].rate, 9, "Neue Prüfung deutet historischen Bestand um");
      } },
      { name: "COMPLIANCE-005: Korrekturen erfinden bei Abschluss, Reload und Restore keinen Zahlungszeitpunkt", run: async () => {
        for (const paymentStatus of ["paid", "open"]) {
          for (const kind of ["partial", "full", "cancellation"]) {
            const client = context.makeClient(`compliance005-payment-time-${paymentStatus}-${kind}`);
            await client.restoreTenantSnapshot(completeTenantSnapshotFixture(client.tenantId));
            const saved = await client.commitReceipt(receiptDraftFixture(`payment-time-${paymentStatus}-${kind}`, paymentStatus === "open"
              ? { paymentStatus, paymentMethod: null, payment: null, paymentRecordedAt: null, paymentEvents: [] } : {}), await client.readSettings(), await client.readReceipts());
            const originalTimestamp = saved.receipt.paymentRecordedAt;
            const request = kind === "partial" ? partial(`correction-payment-time-${paymentStatus}-partial`, 1000)
              : { id: `correction-payment-time-${paymentStatus}-${kind}`, type: kind === "cancellation" ? "cancellation" : "credit", isFull: true };
            const result = await client.commitReceiptCorrection(saved.receipt.id, request, saved.receiptsRecord);
            assertEqual(result.receipt.paymentRecordedAt, null, "Korrektur erhielt erfundenen Zahlungszeitpunkt");
            assertEqual(result.receipt.paymentEvents.length, 0, "Korrektur erhielt Zahlungsereignisse");
            assertEqual(result.sourceReceipt.paymentRecordedAt, originalTimestamp, "Originalzahlungszeitpunkt verändert");
            client.closeDatabase();
            assertEqual((await client.readReceipts()).receipts.find(entry => entry.id === result.receipt.id).paymentRecordedAt, null, "Reload erfand Zahlungszeitpunkt");
            const snapshot = await client.exportTenantSnapshot();
            assertEqual(snapshot.stores.receipts.receipts.find(entry => entry.id === result.receipt.id).paymentRecordedAt, null, "Snapshot erfand Zahlungszeitpunkt");
            const encrypted = await backupApi.encryptTenantSnapshot(snapshot, "Korrektur Zeitstempel Sicherung 2030");
            await client.restoreTenantSnapshot(await backupApi.decryptTenantSnapshot(encrypted, "Korrektur Zeitstempel Sicherung 2030"));
            const receipts = (await client.readReceipts()).receipts;
            assertEqual(receipts.find(entry => entry.id === result.receipt.id).paymentRecordedAt, null, "Restore erfand Zahlungszeitpunkt");
            assertEqual(receipts.find(entry => entry.id === saved.receipt.id).paymentRecordedAt, originalTimestamp, "Restore veränderte Originalzahlung");
          }
        }
      } },
      { name: "COMPLIANCE-005: Neue Korrektur bleibt in Backup, Restore, Dokument und CSV nachvollziehbar", run: async () => {
        const client = context.makeClient("compliance005-snapshot");
        await client.restoreTenantSnapshot(completeTenantSnapshotFixture(client.tenantId));
        const saved = await client.commitReceipt(receiptDraftFixture("snapshot-correction-source"), await client.readSettings(), await client.readReceipts());
        const result = await client.commitReceiptCorrection(saved.receipt.id, partial("snapshot-part", 1000), saved.receiptsRecord);
        const snapshot = await client.exportTenantSnapshot();
        const encrypted = await backupApi.encryptTenantSnapshot(snapshot, "Korrektur Sicherungskennwort 2030");
        const decrypted = await backupApi.decryptTenantSnapshot(encrypted, "Korrektur Sicherungskennwort 2030");
        assert(decrypted, "Verschlüsselte Sicherung fehlt");
        await client.restoreTenantSnapshot(decrypted);
        const restored = (await client.readReceipts()).receipts.find(entry => entry.id === result.receipt.id);
        assertDeepEqual(restored.correctionSnapshot, result.receipt.correctionSnapshot, "Restore verlor Zuordnung");
        const model = documentApi.createReceiptDocumentModel(restored, documentOptions());
        assertEqual(model.kind.title, "Teilkorrektur", "Falscher Dokumenttitel");
        assert(model.texts.footer.includes("keine Rückzahlung"), "Rückzahlungsabgrenzung fehlt");
        const pdf = await documentApi.createPdfBytes(model);
        assert(pdfHeader(pdf).startsWith("%PDF-1."), "Korrektur-PDF fehlt");
        const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/", qrService: qrApi });
        const decoded = await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi });
        assertEqual(decoded.model.kind.title, "Teilkorrektur", "Public Viewer benennt Korrektur falsch");
        assertEqual(decoded.model.paymentStatusLabel, "Rückzahlung nicht erfasst", "Public Viewer behauptet Auszahlung");
        assert(!JSON.stringify(decoded).includes(restored.customerId), "Interne Kunden-ID im Public Viewer");
        const projection = exportApi.createExportProjection(snapshot, {
          exportType: "tax-advisor", periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "all"
        });
        const row = projection.receipts.find(entry => entry.receiptNumber === restored.number);
        assertEqual(row.receiptType, "Teilkorrektur", "CSV-Belegart falsch");
        assertEqual(row.paymentStatus, "Rückzahlung nicht erfasst", "CSV behauptet Auszahlung");
        assert(!restored.paymentEvents.length, "Restore erfand Rückzahlung");
        const forged = clone(await client.readReceipts());
        forged.receipts.find(entry => entry.id === restored.id).correctionSnapshot.reason = "Nachträglich geändert";
        await assertRejects(() => client.writeReceipts(forged), "CORRECTION_IMMUTABLE", "Bestätigte Korrektur geändert");
        await assertRejects(async () => client.commitReceipt({ ...receiptDraftFixture("bypass-correction"), type: "credit" }, await client.readSettings(), await client.readReceipts()), "CORRECTION_IMMUTABLE", "Normaler Abschluss umgeht Korrekturpfad");
      } },
      ...[320, 390].map(width => ({ name: `COMPLIANCE-005: Positionskorrektur, Restforderung und Zahlung im Browser bei ${width}px`, run: async () => {
        const client = context.makeClient(`compliance005-ui-${width}`);
        await client.restoreTenantSnapshot(completeTenantSnapshotFixture(client.tenantId));
        const items = [{ amount: 2000, rate: 19 }, { amount: 1900, rate: 7 }].map(({ amount, rate }) => {
          const tax = api.calculateReceiptTax(amount, rate, "vat");
          return { title: "Ursprüngliche Leistung mit einer längeren Bezeichnung ".repeat(3), quantity: 1,
            unitPrice: amount / 100, originalUnitPrice: amount / 100, originalTotal: amount / 100,
            total: amount / 100, taxRate: rate, netCents: tax.netCents, taxCents: tax.taxCents };
        });
        const saved = await client.commitReceipt(receiptDraftFixture(`ui-correction-${width}`, {
          paymentStatus: "open", payment: null, paymentMethod: null, paymentEvents: [], items,
          netTotal: items.reduce((sum, item) => sum + item.netCents, 0) / 100,
          taxTotal: items.reduce((sum, item) => sum + item.taxCents, 0) / 100, taxGroups: []
        }), await client.readSettings(), await client.readReceipts());
        const index = await fetch("../index.html", { cache: "no-store" }).then(response => response.text());
        const frame = document.createElement("iframe");
        frame.title = `COMPLIANCE-005 ${width}px`;
        frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
        const wait = async predicate => {
          for (let attempt = 0; attempt < 160; attempt += 1) {
            if (await predicate()) return;
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          throw new Error(`Korrektur-UI wurde nicht bereit: ${predicate}`);
        };
        setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, `receipt/${saved.receipt.id}`, context.databaseName));
        document.body.append(frame);
        const failures = [];
        try {
          const doc = () => frame.contentDocument;
          const noOverflow = () => assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, `Überlauf bei ${width}px`);
          await wait(() => doc()?.querySelector('[data-route="receipt-credit"]'));
          doc().querySelector('[data-route="receipt-credit"]').click();
          await wait(() => doc()?.querySelector('[data-credit-mode="partial"]'));
          doc().querySelector('[data-credit-mode="partial"]').click();
          await wait(() => doc()?.querySelector('#creditForm'));
          assertEqual(doc().querySelector('[name="creditPosition"]').options.length, 2, "Ursprungsposition fehlt");
          const select = doc().querySelector('[name="creditPosition"]');
          select.value = "2";
          select.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
          assertEqual(doc().querySelector('[name="creditAmount"]').max, "19", "Positionswechsel aktualisiert Restgrenze nicht");
          doc().querySelector('[name="creditText"]').value = "Positionspreis korrigiert";
          doc().querySelector('[name="creditAmount"]').value = "10";
          noOverflow();
          doc().querySelector('#creditForm').requestSubmit();
          await wait(() => doc()?.querySelector('.receipt-detail-page') && doc().body.textContent.includes("Forderung gemindert"));
          const correction = (await client.readReceipts()).receipts.find(entry => entry.correctionSnapshot?.originalReceiptId === saved.receipt.id);
          assertEqual(correction.positions[0].sourcePosition, 2, "UI korrigierte falsche Position");
          assertEqual(correction.positions[0].taxRate, 7, "UI änderte Originalsteuersatz");
          noOverflow();
          frame.contentWindow.location.hash = `#/receipt/${saved.receipt.id}`;
          await wait(() => doc()?.querySelector('[data-record-payment]'));
          assert(!doc().querySelector('[data-action="cancel-receipt"]'), "Vollstorno nach Teilkorrektur angeboten");
          assert(doc().body.textContent.includes("29,00"), "Restforderung fehlt");
          doc().querySelector('[data-record-payment]').click();
          await wait(() => doc()?.querySelector('[data-payment-capture-method]'));
          assert(doc().querySelector('.payment-capture-sheet').textContent.includes("29,00"), "Zahlungsdialog zeigt Originalbetrag");
          noOverflow();
          doc().querySelector('[data-payment-capture-method="cash"]').click();
          await wait(async () => (await client.readReceipts()).receipts.find(entry => entry.id === saved.receipt.id).paymentStatus === "paid");
          assertEqual((await client.readReceipts()).receipts.find(entry => entry.id === saved.receipt.id).paymentEvents.at(-1).amountCents, 2900, "UI verbuchte Originalbetrag");
        } catch (error) { failures.push(error); }
        finally {
          try { assertDeepEqual(frame.contentWindow?.FRECKA_PRESCRIPTION_UI_ERRORS || [], [], "Korrektur-UI-Laufzeitfehler"); } catch (error) { failures.push(error); }
          try { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); } catch (error) { failures.push(error); }
          frame.remove();
        }
        if (failures.length) throw new AggregateError(failures, failures.map(error => error.message).join("; "));
      } })),
      { name: "COMPLIANCE-005: Historische freie Korrektur wird nicht umgedeutet; alte Gutscheinpfade bleiben gesperrt", run: async () => {
        const { client, saved } = await origin("legacy");
        const historical = clone(saved.receiptsRecord);
        const old = clone(saved.receipt);
        Object.assign(old, { id: "old-free-credit", number: "GS-2030-009999", receiptNumber: "GS-2030-009999", type: "credit", receiptType: "credit",
          total: -10, totalCents: -1000, references: { originalReceiptId: saved.receipt.id, originalReceiptNumber: saved.receipt.number } });
        historical.receipts.push(old);
        await seedBusinessRecordForTest(client, "receipts", historical);
        const before = await client.readReceipts();
        await assertRejects(() => client.commitReceiptCorrection(saved.receipt.id, partial("legacy-next", 100), before), "CORRECTION_HISTORY_UNSUPPORTED", "Historische Kulanz automatisch verteilt");
        assertDeepEqual(await client.readReceipts(), before, "Historische Daten verändert");
        const voucherRecord = clone(before);
        voucherRecord.receipts.find(entry => entry.id === saved.receipt.id).receiptKind = "voucher-sale";
        await seedBusinessRecordForTest(client, "receipts", voucherRecord);
        await assertRejects(() => client.commitReceiptCorrection(saved.receipt.id, { id: "legacy-voucher-cancel", type: "cancellation", total: -39 }, voucherRecord), "VOUCHER_CORRECTION_NOT_READY", "Historischer Gutschein generisch storniert");
      } }
    ];
  }

  function buildVoucherSaleCancellationTests(context) {
    const dateKey = iso => new Date(iso).toLocaleDateString("sv-SE");
    const fixture = async (label, treatment = "single-purpose", rate = 19) => {
      const client = context.makeClient(`voucher-sale-cancel-${label}`);
      const initial = completeTenantSnapshotFixture(client.tenantId);
      initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, initial.stores.settings.activeCompanyId, {
        formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? rate : null,
        businessAreaIds: ["hair"], redemptionTerms: "Bestätigtes Testangebot", confirmedAt: "2020-01-01T10:00:00.000Z"
      });
      await client.restoreTenantSnapshot(initial);
      const soldAt = new Date(Date.now() - 3 * 86400000).toISOString();
      const refundDate = dateKey(Date.now() - 86400000);
      const voucher = voucherDraftFixture(`cancel-${label}`, { createdAt: soldAt, updatedAt: soldAt, soldAtIso: soldAt,
        soldAt: new Date(soldAt).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }),
        history: [{ id: `sold-${label}`, type: "sold", occurredAt: soldAt, amount: 100, balanceAfter: 100 }]
      });
      const draft = voucherSaleReceiptFixture(voucher);
      Object.assign(draft, { createdAt: soldAt, completedAt: soldAt, updatedAt: soldAt, date: voucher.soldAt, sortKey: soldAt });
      const sale = await client.commitVoucherSale(draft, voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
      const input = { id: `cancel-receipt-${label}`, voucherReference: sale.voucher.reference, companyId: sale.receipt.companyId, reason: "confirmed-refund",
        refund: { confirmed: true, amountCents: 10000, date: refundDate, paymentChoiceId: "cash", method: "Bar" } };
      const cancel = request => client.commitVoucherSaleCancellation(request || input, sale.settingsRecord, sale.receiptsRecord, sale.vouchersRecord);
      return { client, sale, input, cancel };
    };
    return [
      ...[{ treatment: "single-purpose", rate: 19 }, { treatment: "single-purpose", rate: 7 }, { treatment: "multi-purpose", rate: null }].map(({ treatment, rate }) => ({
        name: `COMPLIANCE-005: Gutschein-Verkaufsstorno ${treatment}/${rate} atomar mit Rückzahlung und Snapshot`, run: async () => {
          const test = await fixture(`${treatment}-${rate}`, treatment, rate);
          const before = clone(test.sale);
          const beforeStores = (await test.client.exportTenantSnapshot()).stores;
          const result = await test.cancel();
          assert(result.created, "Storno nicht bestätigt");
          assertEqual(result.voucher.status, "cancelled", "Gutschein nicht gesperrt");
          assertEqual(result.voucher.currentValueCents, 0, "Restwert nicht null");
          assertEqual(result.receipt.totalCents, -10000, "Falscher Rückzahlungsbetrag");
          assertEqual(result.receipt.netTotalCents, -test.sale.receipt.netTotalCents, "Falsche Netto-Gegenbuchung");
          assertEqual(result.receipt.taxTotalCents, -test.sale.receipt.taxTotalCents, "Falsche Steuer-Gegenbuchung");
          assertEqual(result.receipt.paymentRecordedAt, null, "Falsches positives Zahlungsdatum");
          assertEqual(result.receipt.paymentEvents.length, 0, "Ursprüngliche Zahlung als neue Zahlung kopiert");
          assertEqual(result.voucher.history.length, 2, "Falsche Historienlänge");
          assertDeepEqual(result.voucher.history[0], before.voucher.history[0], "Verkaufshistorie verändert");
          assertEqual(result.voucher.history[1].receiptReference, result.receipt.id, "Historie ohne Storno-ID");
          const original = result.receiptsRecord.receipts.find(entry => entry.id === test.sale.receipt.id);
          assertEqual(original.status, "cancelled", "Originalstatus fehlt");
          for (const key of ["positions", "taxBreakdown", "totalCents", "netTotalCents", "taxTotalCents", "companySnapshot", "brandingSnapshot", "customerSnapshot", "serviceLocationSnapshot", "voucherSaleTaxSnapshot"]) {
            assertDeepEqual(original[key], before.receipt[key], `Original ${key} verändert`);
          }
          const snapshot = await test.client.exportTenantSnapshot();
          for (const key of ["catalog", "customers", "prescriptions", "treatmentRecords"]) assertDeepEqual(snapshot.stores[key], beforeStores[key], `Storno veränderte ${key}`);
          const encrypted = await backupApi.encryptTenantSnapshot(snapshot, "Gutschein Storno Sicherung 2030");
          await test.client.restoreTenantSnapshot(await backupApi.decryptTenantSnapshot(encrypted, "Gutschein Storno Sicherung 2030"));
          test.client.closeDatabase();
          assertDeepEqual((await test.client.readReceipts()).receipts.find(entry => entry.id === result.receipt.id), result.receipt, "Restore oder Reload änderte Storno");
          const model = documentApi.createReceiptDocumentModel(result.receipt, documentOptions());
          assertEqual(model.paymentStatusLabel, "Rückzahlung bestätigt", "Rückzahlung nicht sichtbar");
          assert(model.texts.footer.includes("manuell bestätigt"), "Bestätigung fehlt im Dokument");
          const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/", qrService: qrApi });
          assertEqual((await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi })).model.paymentStatusLabel, "Rückzahlung bestätigt", "Public Viewer verwechselt Rückzahlung");
          assert(pdfHeader(await documentApi.createPdfBytes({ ...model, qr: bundle.model.qr })).startsWith("%PDF-"), "Storno-PDF fehlt");
          const projection = exportApi.createExportProjection(snapshot, { exportType: "tax-advisor", periodType: "custom", dateFrom: test.input.refund.date, dateTo: test.input.refund.date, businessAreaId: "all" });
          const row = projection.receipts.find(entry => entry.receiptNumber === result.receipt.number);
          assert(row, "Storno fehlt im Rückzahlungszeitraum");
          assertEqual(row.time, "", "Unbekannte Rückzahlungsuhrzeit erfunden");
          assertEqual(row.taxEvent, treatment === "single-purpose" ? "Einzweckgutschein – Verkaufsstorno" : "Mehrzweckgutschein – Ausgaberückzahlung nicht steuerbar", "Falsche steuerliche Kategorie");
          assertEqual(row.paymentStatus, "Rückzahlung bestätigt", "Export behauptet andere Zahlung");
          if (treatment === "multi-purpose") {
            assertEqual(result.receipt.taxBreakdown.length, 0, "Mehrzweck erzeugt Steuergruppe");
            assertEqual(row.taxableGross, "0,00", "Mehrzweckrückzahlung als steuerbarer Umsatz exportiert");
          }
          const retry = await test.cancel();
          assertEqual(retry.created, false, "Wiederholung erzeugte zweites Storno");
          assertEqual(retry.receipt.id, result.receipt.id, "Wiederholung verlor bestätigten Beleg");
          const saleRetry = await test.client.commitVoucherSale(voucherSaleReceiptFixture(test.sale.voucher), test.sale.voucher,
            test.sale.settingsRecord, test.sale.receiptsRecord, test.sale.vouchersRecord);
          assertEqual(saleRetry.created, false, "Wiederholter Verkauf erzeugte nach Storno einen neuen Gutschein");
          assertEqual(saleRetry.voucher.status, "cancelled", "Wiederholter Verkauf reaktivierte stornierten Gutschein");
          const bad = clone(snapshot);
          bad.stores.receipts.receipts.find(entry => entry.id === result.receipt.id).voucherSaleCancellationSnapshot.refund.amountCents -= 1;
          assertThrows(() => test.client.validateTenantSnapshot(bad), "VOUCHER_CANCELLATION_INVALID", "Manipulierte Rückzahlung akzeptiert");
        }
      })),
      { name: "COMPLIANCE-005: Gutschein-Verkaufsstorno sperrt fehlende, falsche und zukünftige Rückzahlungsbestätigungen", run: async () => {
        const test = await fixture("invalid-refund");
        const before = await test.client.exportTenantSnapshot();
        for (const invalid of ["unconfirmed", "amount", "method", "future", "before-sale", "invalid-date", "no-cash", "foreign-company"]) {
          const request = clone(test.input);
          if (invalid === "unconfirmed") request.refund.confirmed = false;
          if (invalid === "amount") request.refund.amountCents = 9999;
          if (invalid === "method") request.refund.method = "Nicht eingerichteter Zahlungsweg";
          if (invalid === "future") request.refund.date = dateKey(Date.now() + 86400000);
          if (invalid === "before-sale") request.refund.date = dateKey(Date.now() - 5 * 86400000);
          if (invalid === "invalid-date") request.refund.date = "2026-02-31";
          if (invalid === "no-cash") request.reason = "no-money-flow";
          if (invalid === "foreign-company") request.companyId = "foreign-company";
          await assertRejects(() => test.cancel(request), invalid === "foreign-company" ? "COMPANY_REFERENCE_INVALID" : "VOUCHER_REFUND_REQUIRED", invalid);
          assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, `${invalid}: Teilzustand oder Nummer verbraucht`);
        }
      } },
      { name: "COMPLIANCE-005: Gutschein-Verkaufsstorno sperrt genutzte und historische Gutscheine", run: async () => {
        const test = await fixture("used");
        const draft = voucherRedemptionDraftFixture("used-before-cancel", 5000, 19, 10000);
        const redemption = await test.client.commitVoucherRedemption(draft, { voucherReference: test.sale.voucher.reference, amountCents: 5000 }, test.sale.settingsRecord, test.sale.receiptsRecord, test.sale.vouchersRecord);
        await assertRejects(() => test.cancel(), "VOUCHER_NOT_UNUSED", "Veraltete Verkaufssicht nach Einlösung");
        const before = await test.client.exportTenantSnapshot();
        await assertRejects(() => test.client.commitReceiptCorrection(redemption.receipt.id, { id: "redemption-still-blocked", type: "cancellation", total: -50 }, redemption.receiptsRecord), "VOUCHER_CORRECTION_NOT_READY", "Einlösungsstorno versehentlich geöffnet");
        assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Sperre veränderte Einlösung");
        const historical = before.stores.vouchers.vouchers.find(entry => !entry.configurationSnapshot);
        assert(historical, "Historische Fixture fehlt");
        await assertRejects(() => test.cancel({ ...test.input, id: "historical-sale-cancel", voucherReference: historical.reference }), "VOUCHER_CANCELLATION_INVALID", "Historischer ungeklärter Verkauf");
      } },
      { name: "COMPLIANCE-005: Gutschein-Verkaufsstorno schützt bei Parallelität und Schreibabbruch vor Doppelstorno", run: async () => {
        const test = await fixture("parallel");
        const before = await test.client.exportTenantSnapshot();
        const originalPut = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function(...args) { if (this.name === "vouchers") throw new Error("Test-Abbruch beim Gutschein-Schreiben"); return originalPut.apply(this, args); };
        try { await assertRejects(() => test.cancel(), "VOUCHER_COMMIT_FAILED", "Schreibabbruch nach Beleg-/Settings-Put"); }
        finally { IDBObjectStore.prototype.put = originalPut; }
        assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Abbruch hinterließ Nummer, Beleg oder Gutscheinänderung");
        const results = await Promise.all([test.cancel(), test.cancel({ ...test.input, id: "second-cancel-click" })]);
        assertEqual(results.filter(result => result.created).length, 1, "Zwei Stornos bestätigt");
        assertEqual(results[0].receipt.id, results[1].receipt.id, "Doppelte Stornobelege");
        const after = await test.client.exportTenantSnapshot();
        await assertRejects(() => test.cancel({ ...test.input, refund: { ...test.input.refund, method: "EC", paymentChoiceId: "ec" } }), "VOUCHER_CANCELLATION_INVALID", "Abweichende Rückzahlung nach Storno");
        assertDeepEqual((await test.client.exportTenantSnapshot()).stores, after.stores, "Wiederholung änderte Storno");
      } },
      { name: "COMPLIANCE-005: Gutschein-Verkaufsstorno bewahrt ursprüngliche Steuern und sperrt frühere Korrekturen", run: async () => {
        const test = await fixture("historical-context");
        const settings = await test.client.readSettings();
        settings.company.name = "Neuer Unternehmensname";
        settings.taxSettings.defaultRate = 7;
        await test.client.writeSettings(settings);
        const result = await test.cancel();
        assertDeepEqual(result.receipt.companySnapshot, test.sale.receipt.companySnapshot, "Heutige Firmendaten überschreiben Snapshot");
        assertEqual(result.receipt.taxTotalCents, -test.sale.receipt.taxTotalCents, "Heutiger Steuersatz überschreibt Originalsteuer");
        const second = await fixture("prior-correction");
        const record = clone(second.sale.receiptsRecord);
        const oldCorrection = clone(second.sale.receipt);
        delete oldCorrection.voucherSaleTaxSnapshot;
        Object.assign(oldCorrection, { id: "legacy-sale-correction", number: "GS-2020-000001", receiptNumber: "GS-2020-000001",
          type: "credit", receiptType: "credit", receiptKind: "", reference: second.sale.receipt.number, referenceId: null,
          references: { originalReceiptId: null, originalReceiptNumber: second.sale.receipt.number } });
        record.receipts.push(oldCorrection);
        await seedBusinessRecordForTest(second.client, "receipts", record);
        await assertRejects(() => second.cancel(), "VOUCHER_NOT_UNUSED", "Legacy-Korrektur ohne Ursprungs-ID übersehen");
      } },
      { name: "COMPLIANCE-005: Gutschein-Verkaufsstorno validiert Gegenreferenzen und schützt bestätigte Daten", run: async () => {
        const test = await fixture("cross-invariant", "multi-purpose", null);
        const result = await test.cancel();
        const snapshot = await test.client.exportTenantSnapshot();
        for (const kind of ["missing-receipt", "missing-history", "balance", "source-tax", "refund-date", "source-number", "footer"]) {
          const bad = clone(snapshot);
          const voucher = bad.stores.vouchers.vouchers.find(entry => entry.reference === result.voucher.reference);
          const receipt = bad.stores.receipts.receipts.find(entry => entry.id === result.receipt.id);
          if (kind === "missing-receipt") bad.stores.receipts.receipts = bad.stores.receipts.receipts.filter(entry => entry.id !== receipt.id);
          if (kind === "missing-history") voucher.history.pop();
          if (kind === "balance") { voucher.currentValueCents = 10000; voucher.currentValue = 100; voucher.status = "active"; }
          if (kind === "source-tax") receipt.voucherSaleCancellationSnapshot.sourceTaxSnapshot.taxableAtSale = true;
          if (kind === "refund-date") receipt.voucherSaleCancellationSnapshot.refund.date = dateKey(Date.now() - 10 * 86400000);
          if (kind === "source-number") receipt.references.originalReceiptNumber = "FALSCHE-NUMMER";
          if (kind === "footer") receipt.receiptTextSnapshot.footerText = "Nachträglich anderer Fußtext";
          let rejected = false;
          try { test.client.validateTenantSnapshot(bad); } catch { rejected = true; }
          assert(rejected, `${kind}: Widerspruch akzeptiert`);
        }
        const changed = clone(await test.client.readReceipts());
        changed.receipts.find(entry => entry.id === result.receipt.id).voucherSaleCancellationSnapshot.refund.method = "EC";
        await assertRejects(() => test.client.writeReceipts(changed), "CORRECTION_IMMUTABLE", "Bestätigten Storno geändert");
        const before = await test.client.exportTenantSnapshot();
        const redemption = voucherRedemptionDraftFixture("cancelled-redeem", 10000);
        await assertRejects(() => test.client.commitVoucherRedemption(redemption, { voucherReference: result.voucher.reference, amountCents: 10000 }, result.settingsRecord, result.receiptsRecord, result.vouchersRecord), "VOUCHER_CANCELLED", "Stornierter Gutschein erneut eingelöst");
        assertDeepEqual((await test.client.exportTenantSnapshot()).stores, before.stores, "Abgewiesene Einlösung veränderte Daten");
      } },
      { name: "COMPLIANCE-005: Gutschein-Verkaufsstorno sperrt abweichende Historiendaten bei Snapshot und Restore", run: async () => {
        const test = await fixture("history-refund-date");
        const result = await test.cancel();
        const snapshot = await test.client.exportTenantSnapshot();
        for (const date of ["", dateKey(Date.now() - 2 * 86400000)]) {
          const bad = clone(snapshot);
          bad.stores.vouchers.vouchers.find(entry => entry.id === result.voucher.id).history[1].date = date;
          assertThrows(() => test.client.validateTenantSnapshot(bad), "VOUCHER_RECEIPT_INVARIANT_INVALID", "Abweichendes Historiendatum akzeptiert");
          await assertRejects(() => test.client.restoreTenantSnapshot(bad), "VOUCHER_RECEIPT_INVARIANT_INVALID", "Restore akzeptierte abweichendes Historiendatum");
          assertDeepEqual((await test.client.exportTenantSnapshot()).stores, snapshot.stores, "Abgewiesener Restore veränderte Daten");
        }
        await test.client.restoreTenantSnapshot(snapshot);
        const projection = exportApi.createExportProjection(await test.client.exportTenantSnapshot(), { exportType: "tax-advisor", periodType: "custom", dateFrom: test.input.refund.date, dateTo: test.input.refund.date, businessAreaId: "all" });
        const receiptRow = projection.receipts.find(entry => entry.receiptNumber === result.receipt.number);
        const historyRow = projection.voucherHistory.find(entry => entry.receiptNumber === result.receipt.number);
        assert(receiptRow && historyRow, "Storno und Historie nicht im selben Rückzahlungszeitraum");
        assertEqual(historyRow.date, receiptRow.date, "Export zeigt unterschiedliche Rückzahlungsdaten");
      } },
      ...[320, 390].map(width => ({ name: `COMPLIANCE-005: Gutschein-Verkaufsstorno im Browser bei ${width}px mit Bestätigung und Belegverknüpfung`, run: async () => {
        const test = await fixture(`ui-${width}`, width === 320 ? "single-purpose" : "multi-purpose");
        const index = await fetch("../index.html", { cache: "no-store" }).then(response => response.text());
        const frame = document.createElement("iframe");
        frame.title = `Gutschein-Verkaufsstorno ${width}px`;
        frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
        setIsolatedAppFrame(frame, isolatedAppMarkup(index, test.client, `voucher/${test.sale.voucher.reference}`, context.databaseName));
        document.body.append(frame);
        const wait = async predicate => {
          for (let attempt = 0; attempt < 160; attempt += 1) {
            if (await predicate()) return;
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          throw new Error(`Storno-UI wurde nicht bereit: ${predicate}`);
        };
        const failures = [];
        try {
          const doc = () => frame.contentDocument;
          const noOverflow = () => assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, `Überlauf bei ${width}px`);
          await wait(() => doc()?.querySelector("#voucherSaleCancellationForm"));
          const form = doc().querySelector("#voucherSaleCancellationForm");
          form.parentElement.open = true;
          form.elements.refundMethod.value = "cash";
          form.elements.refundDate.value = test.input.refund.date;
          assert(!form.elements.refundConfirmed.checked, "Rückzahlung bereits vorausbestätigt");
          form.requestSubmit();
          await new Promise(resolve => setTimeout(resolve, 50));
          assertEqual((await test.client.readVouchers()).vouchers.find(entry => entry.reference === test.sale.voucher.reference).status, "active", "Storno ohne Bestätigung ausgeführt");
          noOverflow();
          form.elements.refundConfirmed.checked = true;
          form.requestSubmit();
          await wait(() => !doc()?.querySelector("#voucherSaleCancellationForm") && doc()?.body.textContent.includes("Rückzahlung bestätigt"));
          const voucher = (await test.client.readVouchers()).vouchers.find(entry => entry.reference === test.sale.voucher.reference);
          assertEqual(voucher.status, "cancelled", "UI sperrte Gutschein nicht");
          const link = doc().querySelector(`[data-open-receipt="${voucher.cancellationReceiptId}"]`);
          assert(link, "Stornobeleg aus Historie nicht erreichbar");
          noOverflow();
          link.click();
          await wait(() => doc()?.querySelector(".receipt-detail-page"));
          assert(doc().body.textContent.includes("Gutschein-Verkaufsstorno"), "Stornobeleg falsch benannt");
          assert(doc().body.textContent.includes("Rückzahlung bestätigt"), "Beleg bestätigt Rückzahlung nicht");
          assert(!doc().querySelector('[data-action="cancel-receipt"]'), "Stornobeleg erneut stornierbar");
          const detailValue = label => Array.from(doc().querySelectorAll(".receipt-detail-row"))
            .find(row => row.querySelector("span")?.textContent === label)?.querySelector("strong")?.textContent;
          assertEqual(detailValue("Rückzahlungsweg"), "Bar", "Bestätigter Rückzahlungsweg fehlt im Belegdetail");
          assertEqual(detailValue("Rückzahlungsdatum"), test.input.refund.date.split("-").reverse().join("."), "Tatsächliches Rückzahlungsdatum fehlt im Belegdetail");
          assertEqual(detailValue("Zahlungsart"), undefined, "Storno zeigt irreführende normale Zahlungsart");
          assert(!doc().querySelector('[data-action="copy-receipt"]'), "Stornobeleg zum Duplizieren angeboten");
          const beforeCopy = (await test.client.exportTenantSnapshot()).stores;
          const forcedCopy = doc().createElement("button");
          forcedCopy.type = "button";
          forcedCopy.dataset.action = "copy-receipt";
          doc().querySelector(".receipt-detail-page").append(forcedCopy);
          const previousHash = frame.contentWindow.location.hash;
          forcedCopy.click();
          await new Promise(resolve => setTimeout(resolve, 50));
          forcedCopy.remove();
          assertEqual(frame.contentWindow.location.hash, previousHash, "Erzwungenes Duplizieren öffnete Belegentwurf");
          assert(doc().querySelector(".receipt-detail-page"), "Handler übernahm Storno in normalen Belegentwurf");
          assertDeepEqual((await test.client.exportTenantSnapshot()).stores, beforeCopy, "Erzwungenes Duplizieren veränderte Daten");
          noOverflow();
        } catch (error) { failures.push(error); }
        finally {
          try { assertDeepEqual(frame.contentWindow?.FRECKA_PRESCRIPTION_UI_ERRORS || [], [], "Storno-UI verursachte Laufzeitfehler"); } catch (error) { failures.push(error); }
          try { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); } catch (error) { failures.push(error); }
          frame.remove();
        }
        if (failures.length) throw new AggregateError(failures, failures.map(error => error.message).join("; "));
      } }))
    ];
  }

  function buildRestoreSafetyTests(context) {
    const emptySnapshot = (tenantId, neutral = false) => {
      const snapshot = completeTenantSnapshotFixture(tenantId);
      for (const [store, key] of [["catalog", "categories"], ["catalog", "items"], ["catalog", "templateImports"],
        ["customers", "customers"], ["receipts", "receipts"], ["vouchers", "vouchers"]]) snapshot.stores[store][key] = [];
      if (neutral) snapshot.stores.settings = api.snapshotSettings(freshRuntimeFixture(tenantId), "not-started", tenantId);
      else {
        snapshot.stores.settings.receiptSettings.nextNumber = 1;
        snapshot.stores.settings.receiptSettings.numbering.nextSequences.receipt = { "2030": 1 };
      }
      return snapshot;
    };
    const seed = async (label, neutral = false) => {
      const client = context.makeClient(`restore-safety-${label}`, { manualRestoreSafety: true });
      const snapshot = neutral ? emptySnapshot(client.tenantId, true) : completeTenantSnapshotFixture(client.tenantId);
      if (neutral) {
        // A genuine first start has no legal owner yet and is not itself a valid
        // business backup. Seed the real empty install records, not an invalid restore.
        const database = await client.openDatabase();
        const stores = [api.constants.storeName, api.constants.catalogStoreName, api.constants.customersStoreName,
          api.constants.receiptsStoreName, api.constants.vouchersStoreName, api.constants.prescriptionsStoreName, api.constants.treatmentRecordsStoreName];
        await new Promise((resolve, reject) => {
          const transaction = database.transaction(stores, "readwrite");
          api.tenantSnapshotConstants.storeKeys.forEach((key, index) => transaction.objectStore(stores[index]).put(snapshot.stores[key]));
          transaction.oncomplete = resolve;
          transaction.onabort = () => reject(transaction.error || new Error("Neutraler Test-Erststart fehlgeschlagen"));
        });
        return { client, snapshot: api.validateTenantSnapshot(emptySnapshot(client.tenantId), client.tenantId).snapshot };
      }
      await client.restoreTenantSnapshot(snapshot);
      return { client, snapshot: await client.exportTenantSnapshot() };
    };
    return [
      { name: "COMPLIANCE-006: Eingerichtete Settings ohne Belege sind kein leerer Erststart", run: async () => {
        for (const status of ["completed", "started", "not-started"]) {
          const client = context.makeClient(`restore-configured-${status}`, { manualRestoreSafety: true });
          const current = emptySnapshot(client.tenantId);
          current.stores.settings.companies[0].setup.status = status;
          await client.restoreTenantSnapshot(current);
          const stored = await client.exportTenantSnapshot();
          const target = clone(stored);
          target.stores.settings.companies[0].company.name = "Veraltete Unternehmensdaten";
          assert((await client.inspectRestoreSafety(target)).requiresSafetyBackup, `${status}: Unternehmensdaten ungeschützt`);
          await assertRejects(() => client.restoreTenantSnapshot(target), "RESTORE_SAFETY_REQUIRED", `${status}: Restore ohne Sicherheitsbackup`);
          assertDeepEqual((await client.exportTenantSnapshot()).stores, stored.stores, "Abweisung veränderte eingerichteten Betrieb");
          await client.restoreTenantSnapshot(target, { safetyConfirmation: client.confirmRestoreSafetyBackup(stored) });
        }
        const { client, snapshot } = await seed("genuine-empty", true);
        assert(!(await client.inspectRestoreSafety(snapshot)).requiresSafetyBackup, "Neutraler Erststart unnötig gesperrt");
        await client.restoreTenantSnapshot(snapshot);
      } },
      { name: "COMPLIANCE-006: Restore verlangt eine aktuelle ausdrückliche Sicherheitsbackup-Bestätigung", run: async () => {
        const { client, snapshot } = await seed("confirmation");
        assert((await client.inspectRestoreSafety(snapshot)).requiresSafetyBackup, "Bestehender Bestand als leer erkannt");
        await assertRejects(() => client.restoreTenantSnapshot(snapshot), "RESTORE_SAFETY_REQUIRED", "Restore ohne Sicherheitsbackup");
        await assertRejects(() => client.restoreTenantSnapshot(snapshot, { safetyConfirmation: {} }), "RESTORE_SAFETY_REQUIRED", "Erfundene Bestätigung");
        const token = client.confirmRestoreSafetyBackup(snapshot);
        const settings = await client.readSettings();
        settings.company.contactPerson = "Nach Sicherung geändert";
        await client.writeSettings(settings);
        const changed = await client.exportTenantSnapshot();
        await assertRejects(() => client.restoreTenantSnapshot(snapshot, { safetyConfirmation: token }), "RESTORE_SAFETY_REQUIRED", "Veraltete Bestätigung");
        assertDeepEqual((await client.exportTenantSnapshot()).stores, changed.stores, "Abweisung veränderte Daten");
        const fresh = client.confirmRestoreSafetyBackup(changed);
        await client.restoreTenantSnapshot(snapshot, { safetyConfirmation: fresh });
        await assertRejects(() => client.restoreTenantSnapshot(snapshot, { safetyConfirmation: fresh }), "RESTORE_SAFETY_REQUIRED", "Verbrauchte Bestätigung erneut verwendet");
      } },
      { name: "COMPLIANCE-006: Restore sperrt fehlende oder veränderte Belege und rückläufige Nummern", run: async () => {
        const { client, snapshot } = await seed("loss");
        const old = clone(snapshot);
        await client.inspectRestoreSafety(old);
        const previouslyConfirmed = client.confirmRestoreSafetyBackup(old);
        await client.commitReceipt({ ...receiptDraftFixture("after-backup"), companyId: snapshot.stores.settings.activeCompanyId }, snapshot.stores.settings, snapshot.stores.receipts);
        const current = await client.exportTenantSnapshot();
        await assertRejects(() => client.inspectRestoreSafety(old), "RESTORE_DATA_LOSS", "Vorschau übersah neueren Beleg");
        await assertRejects(() => client.restoreTenantSnapshot(old, { safetyConfirmation: previouslyConfirmed }), "RESTORE_DATA_LOSS", "Änderung nach Vorschau vor direktem Restore übersehen");
        const bad = clone(current);
        bad.stores.receipts.receipts.find(entry => entry.receiptKind !== "voucher-sale").internalNote = "Anderer gespeicherter Inhalt";
        await assertRejects(() => client.restoreTenantSnapshot(bad), "RESTORE_DATA_LOSS", "Vorhandener Beleg verändert");
        const numbering = clone(current);
        const settings = await client.readSettings();
        settings.receiptSettings.numbering.nextSequences.cancellation[settings.receiptSettings.numbering.displayYear] = 900;
        await client.writeSettings(settings);
        const before = await client.exportTenantSnapshot();
        await assertRejects(() => client.restoreTenantSnapshot(numbering), "RESTORE_DATA_LOSS", "Zähler oberhalb belegter Nummer zurückgesetzt");
        assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Verlustschutz veränderte Bestand");
      } },
      { name: "COMPLIANCE-006: Alle Unternehmens- und Nummerntypen bleiben auch ohne gespeicherte Belege geschützt", run: async () => {
        const client = context.makeClient("restore-all-counters", { manualRestoreSafety: true });
        const snapshot = completeTenantSnapshotFixture(client.tenantId);
        snapshot.stores.settings = api.createCompanyProfileSettings(snapshot.stores.settings, { profileCode: "ZWEI",
          company: { owner: "Zweites Unternehmen", street: "Weg", houseNumber: "2", zip: "12345", city: "Ort" }, year: "2030"
        }, client.tenantId);
        const second = snapshot.stores.settings.companies.at(-1);
        for (const type of ["receipt", "cancellation", "credit"]) second.receiptSettings.numbering.nextSequences[type]["2030"] = 100;
        second.receiptSettings.nextNumber = 100;
        await client.restoreTenantSnapshot(snapshot);
        const stored = await client.exportTenantSnapshot();
        for (const type of ["receipt", "cancellation", "credit"]) {
          const older = clone(stored);
          older.stores.settings.companies.at(-1).receiptSettings.numbering.nextSequences[type]["2030"] = 99;
          if (type === "receipt") older.stores.settings.companies.at(-1).receiptSettings.nextNumber = 99;
          await assertRejects(() => client.restoreTenantSnapshot(older), "RESTORE_DATA_LOSS", `${type}: Fremdprofilzähler rückgesetzt`);
        }
        const empty = context.makeClient("restore-empty-counters", { manualRestoreSafety: true });
        const emptySnapshot = completeTenantSnapshotFixture(empty.tenantId);
        for (const [store, key] of [["catalog", "categories"], ["catalog", "items"], ["catalog", "templateImports"], ["customers", "customers"], ["receipts", "receipts"], ["vouchers", "vouchers"]]) emptySnapshot.stores[store][key] = [];
        await empty.restoreTenantSnapshot(emptySnapshot);
        const older = clone(await empty.exportTenantSnapshot());
        older.stores.settings.receiptSettings.nextNumber = 76;
        older.stores.settings.receiptSettings.numbering.nextSequences.receipt["2030"] = 76;
        await assertRejects(() => empty.restoreTenantSnapshot(older), "RESTORE_DATA_LOSS", "Bekannter Nummernstand ohne Belege zurückgesetzt");
      } },
      { name: "COMPLIANCE-006: Alte Sicherung reaktiviert weder eingelöste noch stornierte Gutscheine", run: async () => {
        const client = context.makeClient("restore-voucher-loss", { manualRestoreSafety: true });
        const initial = completeTenantSnapshotFixture(client.tenantId);
        initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, initial.stores.settings.activeCompanyId, {
          formatVersion: 1, treatment: "multi-purpose", taxRate: null, businessAreaIds: ["hair"],
          redemptionTerms: "Testangebot", confirmedAt: "2020-01-01T10:00:00.000Z"
        });
        await client.restoreTenantSnapshot(initial);
        const soldAt = new Date(Date.now() - 3 * 86400000).toISOString();
        const voucher = voucherDraftFixture("restore-voucher", { createdAt: soldAt, updatedAt: soldAt, soldAtIso: soldAt,
          history: [{ type: "sold", occurredAt: soldAt, amount: 100, balanceAfter: 100 }] });
        const sale = await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
        const old = await client.exportTenantSnapshot();
        const redeemed = await client.commitVoucherRedemption(voucherRedemptionDraftFixture("after-backup", 5000, 19, 10000),
          { voucherReference: sale.voucher.reference, amountCents: 5000 }, sale.settingsRecord, sale.receiptsRecord, sale.vouchersRecord);
        await assertRejects(() => client.restoreTenantSnapshot(old), "RESTORE_DATA_LOSS", "Einlösung rückgängig gemacht");
        const later = await client.exportTenantSnapshot();
        const databaseName = createDatabaseName();
        const target = api.createSettingsPersistence({ databaseName, tenantId: client.tenantId });
        try {
          await target.restoreTenantSnapshot(old);
          await target.restoreTenantSnapshot(later, { safetyConfirmation: target.confirmRestoreSafetyBackup(await target.exportTenantSnapshot()) });
          assertEqual((await target.readVouchers()).vouchers.find(entry => entry.id === redeemed.voucher.id).currentValueCents, 5000, "Vorwärts-Restore verlor Restwert");
        } finally { target.closeDatabase(); await deleteTestDatabase(databaseName); }
        const another = voucherDraftFixture("restore-cancelled", { code: "FRKA-RSTR-0002", createdAt: soldAt, updatedAt: soldAt, soldAtIso: soldAt,
          history: [{ type: "sold", occurredAt: soldAt, amount: 100, balanceAfter: 100 }] });
        const secondSale = await client.commitVoucherSale(voucherSaleReceiptFixture(another), another, redeemed.settingsRecord, redeemed.receiptsRecord, redeemed.vouchersRecord);
        const beforeCancel = await client.exportTenantSnapshot();
        await client.commitVoucherSaleCancellation({ id: "restore-cancel-st", voucherReference: secondSale.voucher.reference,
          companyId: secondSale.receipt.companyId, reason: "confirmed-refund", refund: { confirmed: true, amountCents: 10000,
            date: new Date().toLocaleDateString("sv-SE"), method: "Bar", paymentChoiceId: "cash" }
        }, secondSale.settingsRecord, secondSale.receiptsRecord, secondSale.vouchersRecord);
        await assertRejects(() => client.restoreTenantSnapshot(beforeCancel), "RESTORE_DATA_LOSS", "Storno rückgängig gemacht");
      } },
      { name: "COMPLIANCE-006: Inkonsistenter Altbestand sperrt Restore statt stiller Reparatur", run: async () => {
        const { client, snapshot } = await seed("invalid");
        await seedBusinessRecordForTest(client, "receipts", null);
        await assertRejects(() => client.inspectRestoreSafety(snapshot), "RESTORE_CURRENT_INVALID", "Inkonsistenter Altbestand in Vorschau übergangen");
        await assertRejects(() => client.restoreTenantSnapshot(snapshot), "RESTORE_CURRENT_INVALID", "Inkonsistenter Altbestand überschrieben");
        assertEqual(await client.readReceipts(), null, "Restore schrieb trotz Sperre");
      } },
      ...[320, 390].flatMap(width => [false, true].map(startsEmpty => ({ name: `COMPLIANCE-006: Sicherheitsbackup bei ${width}px ${startsEmpty ? "nach veralteter Leer-Vorschau" : "bei vorhandenem Bestand"} erst nach Ausgabe freigegeben`, run: async () => {
        const { client, snapshot } = await seed(`ui-${width}-${startsEmpty}`);
        const password = "Restore Sicherheit Kennwort 2030";
        const encrypted = await backupApi.encryptTenantSnapshot(snapshot, password);
        const index = await fetch("../index.html", { cache: "no-store" }).then(response => response.text());
        const frame = document.createElement("iframe");
        frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
        setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "settings-backup", context.databaseName, { beforeApp: `
          window.safetyOutputs = []; window.safetyResult = "cancelled";
          ${startsEmpty ? `
            // Simulate a preview whose empty-target assessment became stale.
            // The real atomic restore and the refresh inspect call are not mocked.
            const originalPersistence = window.FRECKA_PERSISTENCE;
            let firstAssessment = true;
            window.FRECKA_PERSISTENCE = { ...originalPersistence, inspectRestoreSafety: async snapshot => {
              const assessment = await originalPersistence.inspectRestoreSafety(snapshot);
              if (firstAssessment) { firstAssessment = false; return { requiresSafetyBackup: false }; }
              return assessment;
            } };
          ` : ""}
          const originalBackup = window.FRECKA_BACKUP;
          window.FRECKA_BACKUP = { ...originalBackup,
            deliverBackup: async () => { window.safetyOutputs.push("share"); return { status: window.safetyResult }; },
            downloadBackup: () => { window.safetyOutputs.push("download"); return { status: "downloaded" }; }
          };
        ` }));
        document.body.append(frame);
        const wait = async predicate => {
          for (let count = 0; count < 200; count++) { if (await predicate()) return; await new Promise(resolve => setTimeout(resolve, 50)); }
          throw new Error(`Restore-Sicherheitsablauf nicht bereit: ${predicate}`);
        };
        const failures = [];
        try {
          const doc = () => frame.contentDocument;
          await wait(() => doc()?.querySelector("#backupRestoreFile"));
          const transfer = new frame.contentWindow.DataTransfer();
          transfer.items.add(new frame.contentWindow.File([encrypted], "test.frecka-backup"));
          const input = doc().querySelector("#backupRestoreFile"); input.files = transfer.files;
          input.dispatchEvent(new frame.contentWindow.Event("change", { bubbles: true }));
          await wait(() => doc()?.querySelector("#backupUnlockForm"));
          doc().querySelector('#backupUnlockForm [name="passphrase"]').value = password;
          doc().querySelector("#backupUnlockForm").requestSubmit();
          await wait(() => doc()?.querySelector("#backupRestoreConfirmForm"));
          if (startsEmpty) {
            assert(!doc().querySelector("#backupSafetyForm"), "Neutrales Ziel verlangt Sicherheitsbackup");
            const customers = await client.readCustomers();
            customers.customers.push({ ...customersRecordFixture(client.tenantId).customers[0], id: "customer-after-preview" });
            await client.writeCustomers(customers);
            doc().querySelector('[name="restoreConfirmed"]').checked = true;
            doc().querySelector("#backupRestoreConfirmForm").requestSubmit();
          }
          await wait(() => doc()?.querySelector("#backupSafetyForm"));
          assert(doc().querySelector('#backupRestoreConfirmForm button[type="submit"]').disabled, "Restore vor Sicherheitsbackup freigegeben");
          const normal = doc().querySelector("#backupCreateForm");
          normal.elements.passphrase.value = password; normal.elements.passphraseConfirm.value = password; normal.requestSubmit();
          await wait(() => normal.querySelector('[data-action="backup-output-save"]'));
          const staleNormalButton = normal.querySelector('[data-action="backup-output-save"]');
          const safety = doc().querySelector("#backupSafetyForm");
          safety.elements.passphrase.value = password; safety.elements.passphraseConfirm.value = password; safety.requestSubmit();
          await wait(() => safety.querySelector('[data-action="backup-output-ready"]'));
          assert(!staleNormalButton.isConnected, "Veralteter normaler Ausgabeknopf blieb stehen");
          assert(!normal.querySelector('[data-action="backup-output-save"]'), "Fremde Ausgabeknöpfe nicht entfernt");
          assertEqual(frame.contentWindow.safetyOutputs.length, 0, "Vorbereitung öffnete automatisch Ausgabe");
          safety.querySelector('[data-action="backup-output-ready"]').click();
          await wait(() => doc().body.textContent.includes("Das Teilen wurde abgebrochen"));
          assertEqual(safety.elements.passphrase.value, password, "Abbruch leerte Kennwort");
          assert(doc().querySelector('#backupRestoreConfirmForm button[type="submit"]').disabled, "Abbruch gab Restore frei");
          safety.querySelector('[data-action="backup-output-save"]').click();
          await wait(() => !doc()?.querySelector("#backupSafetyForm"));
          assertDeepEqual(Array.from(frame.contentWindow.safetyOutputs), ["share", "download"], "Ungewollte Ausgaben");
          assert(!doc().querySelector('#backupRestoreConfirmForm button[type="submit"]').disabled, "Ausgabe gab Restore nicht frei");
          assert(!doc().body.textContent.includes("Aktueller Stand wurde gesichert"), "Ungeprüfte Dateispeicherung behauptet");
          assert(doc().body.textContent.includes("Rezepte und Behandlungsdokumentation"), "Überschreibumfang unvollständig");
          assert(doc().documentElement.scrollWidth <= frame.contentWindow.innerWidth, "Horizontaler Überlauf");
          doc().querySelector('[name="restoreConfirmed"]').checked = true;
          doc().querySelector("#backupRestoreConfirmForm").requestSubmit();
          await wait(() => doc()?.body.textContent.includes("Die Sicherung wurde vollständig wiederhergestellt."));
        } catch (error) { failures.push(error); }
        finally {
          try { assertDeepEqual(frame.contentWindow?.FRECKA_PRESCRIPTION_UI_ERRORS || [], [], "Restore-UI-Laufzeitfehler"); } catch (error) { failures.push(error); }
          try { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); } catch (error) { failures.push(error); }
          frame.remove();
        }
        if (failures.length) throw new AggregateError(failures, failures.map(error => error.message).join("; "));
      } })))
    ];
  }

  function buildBusinessProtectionTests(context) {
    const seed = async label => {
      const client = context.makeClient(`business-protection-${label}`);
      await client.restoreTenantSnapshot(completeTenantSnapshotFixture(client.tenantId));
      return client;
    };
    const stored = client => readCompleteSchemaDatabase(context.databaseName, client.tenantId);
    return [
      { name: "COMPLIANCE-006: Generischer Belegwriter schützt alle Ursprungsdaten und Zustände", run: async () => {
        const client = await seed("receipts");
        const before = await stored(client);
        const changes = [
          receipt => { receipt.companySnapshot.name = "Anderer Aussteller"; },
          receipt => { receipt.customerSnapshot.name = "Anderer Kunde"; },
          receipt => { receipt.brandingSnapshot = { label: "Anderes Branding" }; },
          receipt => { receipt.serviceLocationSnapshot.name = "Anderer Ort"; },
          receipt => { receipt.items[0].name = "Andere Leistung"; },
          receipt => { receipt.positions[0].name = "Nur Positionsalias geändert"; },
          receipt => { receipt.total = 1; receipt.totalCents = 100; },
          receipt => { receipt.taxSnapshot = { status: "small-business", notice: "Anderer Kontext" }; },
          receipt => { receipt.number = receipt.receiptNumber = "2030-999998"; },
          receipt => { receipt.id = "other-id"; },
          receipt => { receipt.completedAt = "2031-01-01T10:00:00.000Z"; },
          receipt => { receipt.createdAt = "2031-01-01T10:00:00.000Z"; },
          receipt => { receipt.paymentStatus = "open"; },
          receipt => { receipt.internalNote = receipt.note = "Unprotokollierte Notiz"; },
          receipt => { receipt.activities.push({ label: "Erfundenes Ereignis" }); },
          receipt => { receipt.references = { originalReceiptId: "forged" }; }
        ];
        for (const change of changes) {
          const requested = clone(before.records.receipts);
          change(requested.receipts.find(receipt => receipt.id === "receipt-existing"));
          await assertRejects(() => client.writeReceipts(requested), "RECEIPTS_IMMUTABLE", "Generische Ursprungsänderung");
          assertDeepEqual(await stored(client), before, "Abgewiesener Writer veränderte Stores oder Nummern");
        }
        for (const mode of ["remove", "add", "duplicate", "reorder"]) {
          const requested = clone(before.records.receipts);
          if (mode === "remove") requested.receipts.pop();
          if (mode === "add") requested.receipts.push({ ...clone(requested.receipts.at(-1)), id: "generic-new", number: "2030-999999", receiptNumber: "2030-999999" });
          if (mode === "duplicate") requested.receipts.push(clone(requested.receipts.at(-1)));
          if (mode === "reorder") requested.receipts.reverse();
          await assertRejects(() => client.writeReceipts(requested), "RECEIPTS_IMMUTABLE", mode);
          assertDeepEqual(await stored(client), before, "Belegbestand wurde generisch ersetzt");
        }
      } },
      { name: "COMPLIANCE-006: Generischer Gutscheinwriter sperrt Bewegungen und Bestandsersatz", run: async () => {
        const client = await seed("vouchers");
        const before = await stored(client);
        for (const mode of ["balance", "balance-alias", "status", "history", "qr", "remove", "add"]) {
          const requested = clone(before.records.vouchers);
          const voucher = requested.vouchers[0];
          if (mode === "balance") { voucher.currentValue = 50; voucher.currentValueCents = 5000; }
          if (mode === "balance-alias") voucher.currentValue = 1;
          if (mode === "status") voucher.status = "cancelled";
          if (mode === "history") voucher.history.push({ type: "partial_redemption", occurredAt: "2030-01-06T10:00:00.000Z", amountCents: 5000, balanceAfterCents: 5000 });
          if (mode === "qr") voucher.qrLink = "https://example.invalid/forged";
          if (mode === "remove") requested.vouchers = [];
          if (mode === "add") requested.vouchers.push({ ...clone(voucher), id: "generic-voucher", reference: "vch_generic", code: "FRKA-GENR-0001", normalizedCode: "FRKAGENR0001" });
          await assertRejects(() => client.writeVouchers(requested), "VOUCHERS_IMMUTABLE", mode);
          assertDeepEqual(await stored(client), before, "Abgewiesener Gutscheinwriter veränderte Bestand");
        }
      } },
      { name: "COMPLIANCE-006: Auch erster generischer Geschäftsdatenimport ist gesperrt", run: async () => {
        const client = context.makeClient("business-protection-bootstrap");
        await client.writeSettings(recordFixture(client.tenantId, "completed"));
        const before = await stored(client);
        await assertRejects(() => client.writeReceipts(receiptsRecordFixture(client.tenantId)), "RECEIPTS_IMMUTABLE", "Erster generischer Beleg");
        await assertRejects(() => client.writeVouchers(vouchersRecordFixture(client.tenantId)), "VOUCHERS_IMMUTABLE", "Erster generischer Gutschein");
        assertDeepEqual(await stored(client), before, "Gesperrter Erstimport schrieb Daten");
        await client.writeReceipts(api.snapshotReceipts({ receipts: [] }, client.tenantId));
        await client.writeVouchers(api.snapshotVouchers({ vouchers: [] }, client.tenantId));
        assertEqual((await client.readReceipts()).receipts.length, 0, "Leere Initialisierung gesperrt");
        assertEqual((await client.readVouchers()).vouchers.length, 0, "Leere Gutscheininitialisierung gesperrt");
      } },
      { name: "COMPLIANCE-006: Unveränderte generische Writes bleiben echte No-ops nach Reload", run: async () => {
        const client = await seed("noop");
        const before = await stored(client);
        assertDeepEqual(await client.writeReceipts(await client.readReceipts()), before.records.receipts, "Beleg-No-op veränderte Daten");
        assertDeepEqual(await client.writeVouchers(await client.readVouchers()), before.records.vouchers, "Gutschein-No-op veränderte Daten");
        client.closeDatabase();
        assertDeepEqual(await stored(client), before, "No-op änderte Zeitstempel oder historische Daten");
      } },
      { name: "COMPLIANCE-006: Writer prüfen eingefrorene Eingaben und bleiben nach Ablehnung nutzbar", run: async () => {
        const client = await seed("input-capture");
        const before = await stored(client);
        const receipts = clone(before.records.receipts);
        const vouchers = clone(before.records.vouchers);
        receipts.receipts = [];
        vouchers.vouchers = [];
        const receiptWrite = client.writeReceipts(receipts);
        const voucherWrite = client.writeVouchers(vouchers);
        receipts.receipts = clone(before.records.receipts.receipts);
        vouchers.vouchers = clone(before.records.vouchers.vouchers);
        await assertRejects(() => receiptWrite, "RECEIPTS_IMMUTABLE", "Beleg-Eingabe nachträglich ausgetauscht");
        await assertRejects(() => voucherWrite, "VOUCHERS_IMMUTABLE", "Gutschein-Eingabe nachträglich ausgetauscht");
        assertDeepEqual(await stored(client), before, "Veränderte Eingabereferenz umging Sperre");
        const result = await client.commitReceipt(receiptDraftFixture("after-rejected-generic"), await client.readSettings(), await client.readReceipts());
        assert(result.created, "Ablehnung sperrte die Queue oder den normalen Abschluss");
        assertEqual(result.receipt.number, "2030-000077", "Ablehnung verbrauchte eine Nummer");
      } },
      { name: "COMPLIANCE-006: Leeres Aktivprofil hebt Reset-Schutz anderer Unternehmensdaten nicht auf", run: async () => {
        const client = await seed("inactive-company");
        const settings = api.createCompanyProfileSettings(await client.readSettings(), {
          profileCode: "OTHER", company: { owner: "Andere Person", street: "Weg", houseNumber: "2", zip: "12345", city: "Ort" }
        }, client.tenantId);
        await client.writeSettings(settings);
        assert(!(await client.readReceipts()).receipts.some(receipt => receipt.companyId === settings.activeCompanyId), "Aktivprofil ist nicht leer");
        const before = await stored(client);
        for (const method of ["deleteSettings", "deleteReceipts", "deleteVouchers"]) {
          await assertRejects(() => client[method](), "BUSINESS_DATA_RESET_BLOCKED", method);
        }
        assertDeepEqual(await stored(client), before, "Profilwechsel umging Reset-Schutz");
      } },
      { name: "COMPLIANCE-006: Unlesbarer oder neuerer Bestand erlaubt keinen destruktiven Reset", run: async () => {
        const client = context.makeClient("business-protection-invalid-reset");
        await client.writeSettings(recordFixture(client.tenantId, "completed"));
        const database = await client.openDatabase();
        for (const key of ["receipts", "vouchers"]) {
          const storeName = key === "receipts" ? api.constants.receiptsStoreName : api.constants.vouchersStoreName;
          for (const invalid of [{ formatVersion: 999, [key]: [] }, { formatVersion: 1, [key]: null }]) {
            await new Promise((resolve, reject) => {
              const transaction = database.transaction(storeName, "readwrite");
              transaction.objectStore(storeName).put({ tenantId: client.tenantId, ...invalid });
              transaction.oncomplete = resolve;
              transaction.onabort = () => reject(transaction.error);
              transaction.onerror = () => {};
            });
            const before = await stored(client);
            for (const method of ["deleteSettings", "deleteReceipts", "deleteVouchers"]) {
              await assertRejects(() => client[method](), "BUSINESS_DATA_RESET_BLOCKED", method);
            }
            assertDeepEqual(await stored(client), before, "Unlesbarer Bestand wurde gelöscht");
          }
          await seedBusinessRecordForTest(client, key, null);
        }
      } },
      ...["receipts", "vouchers"].map(key => ({ name: `COMPLIANCE-006: Alle destruktiven Resets bei ${key}-Bestand gesperrt`, run: async () => {
        const client = context.makeClient(`business-protection-reset-${key}`);
        await client.writeSettings(recordFixture(client.tenantId, "completed"));
        await seedBusinessRecordForTest(client, key, key === "receipts" ? receiptsRecordFixture(client.tenantId) : vouchersRecordFixture(client.tenantId));
        const before = await stored(client);
        for (const method of ["deleteSettings", "deleteReceipts", "deleteVouchers"]) {
          await assertRejects(() => client[method](), "BUSINESS_DATA_RESET_BLOCKED", method);
          assertDeepEqual(await stored(client), before, "Reset verlor Daten, Profile, Assets oder Nummern");
        }
      } })),
      { name: "COMPLIANCE-006: Leere Resets bleiben möglich und lassen andere Mandanten unverändert", run: async () => {
        const protectedClient = await seed("other-tenant");
        const before = await stored(protectedClient);
        const client = context.makeClient("business-protection-empty-reset");
        await client.writeSettings(recordFixture(client.tenantId, "completed"));
        await client.writeCatalog(catalogRecordFixture(client.tenantId));
        await client.writeCustomers(customersRecordFixture(client.tenantId));
        await client.writeReceipts(api.snapshotReceipts({ receipts: [] }, client.tenantId));
        await client.writeVouchers(api.snapshotVouchers({ vouchers: [] }, client.tenantId));
        await client.deleteSettings();
        await client.deleteReceipts();
        await client.deleteVouchers();
        assertEqual(await client.readSettings(), null, "Leerer Settingsreset gesperrt");
        assertEqual(await client.readReceipts(), null, "Leerer Belegreset gesperrt");
        assertEqual(await client.readVouchers(), null, "Leerer Gutscheinreset gesperrt");
        assertEqual((await client.readCatalog()).items.length, 2, "Katalog mitgelöscht");
        assertEqual((await client.readCustomers()).customers.length, 2, "Kunden mitgelöscht");
        assertDeepEqual(await stored(protectedClient), before, "Anderer Mandant verändert");
      } },
      { name: "COMPLIANCE-006: Zweite Verbindung kann nach Abschluss weder leeren noch zurücksetzen", run: async () => {
        const first = context.makeClient("business-protection-stale");
        const settings = recordFixture(first.tenantId, "completed");
        await first.writeSettings(settings);
        const emptyReceipts = await first.writeReceipts(api.snapshotReceipts({ receipts: [] }, first.tenantId));
        const second = api.createSettingsPersistence({ databaseName: context.databaseName, tenantId: first.tenantId });
        try {
          await second.openDatabase();
          await first.commitReceipt(receiptDraftFixture("protected-new"), settings, emptyReceipts);
          const before = await stored(first);
          await assertRejects(() => second.writeReceipts(emptyReceipts), "RECEIPTS_IMMUTABLE", "Veralteter Leerstand");
          for (const method of ["deleteSettings", "deleteReceipts", "deleteVouchers"]) {
            await assertRejects(() => second[method](), "BUSINESS_DATA_RESET_BLOCKED", method);
          }
          assertDeepEqual(await stored(first), before, "Zweite Verbindung löschte Abschluss");
        } finally { second.closeDatabase(); }
      } },
      ...[320, 390].map(width => ({ name: `COMPLIANCE-006: Reset-Sperre im bestehenden UI bei ${width}px sichtbar`, run: async () => {
        const client = await seed(`ui-${width}`);
        const index = await fetch("../index.html", { cache: "no-store" }).then(response => response.text());
        const frame = document.createElement("iframe");
        frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
        setIsolatedAppFrame(frame, isolatedAppMarkup(index, client, "settings", context.databaseName, { beforeApp: `
          const reportConsoleError = console.error.bind(console);
          console.error = (...args) => { window.FRECKA_PRESCRIPTION_UI_ERRORS.push('console-error'); reportConsoleError(...args); };
        ` }));
        document.body.append(frame);
        const wait = async predicate => {
          for (let attempt = 0; attempt < 160; attempt += 1) {
            if (predicate()) return;
            await new Promise(resolve => setTimeout(resolve, 25));
          }
          throw new Error("Reset-Sperre nicht rechtzeitig sichtbar");
        };
        try {
          await wait(() => frame.contentDocument?.querySelector(".settings-list"));
          const before = await stored(client);
          for (const action of ["settings-reset", "receipts-reset", "vouchers-reset"]) {
            // A forged developer button must not bypass the central guard.
            const button = frame.contentDocument.createElement("button");
            button.dataset.action = action;
            frame.contentDocument.body.append(button);
            button.click(); button.remove();
            frame.contentDocument.getElementById("confirmDiscard").click();
            await wait(() => frame.contentDocument.querySelector('[role="alert"]')?.textContent.includes("abgeschlossene Geschäftsdaten"));
            assert(frame.contentDocument.documentElement.scrollWidth <= width, "Resetmeldung läuft horizontal über");
            assertDeepEqual(await stored(client), before, "UI-Reset veränderte Bestand");
            frame.contentDocument.querySelector('[role="alert"]').remove();
          }
          assertDeepEqual(frame.contentWindow.FRECKA_PRESCRIPTION_UI_ERRORS, [], "Reset-Sperre erzeugte Konsolen- oder Laufzeitfehler");
        } finally { frame.contentWindow?.FRECKA_PERSISTENCE?.closeDatabase(); frame.remove(); }
      } }))
    ];
  }

  function buildTests(context) {
    const cryptoPassphrase = "Sehr sicherer Backup Testsatz 2030";
    const wrongCryptoPassphrase = "Ganz andere sichere Passphrase";
    const cryptoPayload = {
      backupFormat: "TEST_PAYLOAD",
      company: "Vertrauliches Teststudio",
      customers: [{ name: "Vertrauliche Testperson" }]
    };
    let encryptedFixturePromise = null;
    const encryptedFixture = () => {
      encryptedFixturePromise ||= backupApi.encryptTenantSnapshot(cryptoPayload, cryptoPassphrase);
      return encryptedFixturePromise;
    };
    return [
      ...buildBusinessProtectionTests(context),
      ...buildNormalCorrectionTests(context),
      ...buildVoucherSaleCancellationTests(context),
      ...buildRestoreSafetyTests(context),
      ...buildOnboardingTests(context),
      ...buildMultiCompanyTests(context),
      ...buildMultiCompanyNumberingTests(context),
      ...buildMultiCompanyBetaTestTests(context),
      ...buildPrescriptionTests(context),
      ...buildTreatmentTests(context),
      {
        name: "Zentraler QR-Service ist vollständig und versioniert geladen",
        run: async () => {
          assert(qrApi && typeof qrApi.create === "function", "FRECKA_QR wurde nicht geladen");
          assertEqual(qrApi.QR_VERSION, "QR-001", "Falsche QR-Service-Version");
          assertEqual(typeof qrApi.buildAppLink, "function", "App-Link-Funktion fehlt");
          assertEqual(typeof qrApi.encodeAppLink, "function", "Allgemeine QR-Kodierung fehlt");
          assertEqual(typeof qrApi.parseAppLink, "function", "App-Link-Auflösung fehlt");
        }
      },
      {
        name: "Beleg-App-Link verwendet ausschließlich die stabile Referenz",
        run: async () => {
          const link = qrApi.buildAppLink("receipt", "receipt_ä/42", "https://app.example.invalid/frecka/index.html?debug=1#/home");
          const url = new URL(link);
          assertEqual(url.origin, "https://app.example.invalid", "App-Ursprung wurde verändert");
          assertEqual(url.pathname, "/frecka/index.html", "App-Pfad wurde verändert");
          assertEqual(url.search, "", "Query-Parameter gelangten in den QR-Link");
          assertEqual(decodeURIComponent(url.hash.slice("#/receipt/".length)), "receipt_ä/42", "Belegreferenz ging verloren");
        }
      },
      {
        name: "Gutschein-App-Link und Deep-Link-Auflösung verwenden dieselbe Referenz",
        run: async () => {
          const link = qrApi.buildAppLink("voucher", "vch_8f4c2a91d7e6", "https://app.example.invalid/frecka/");
          const parsed = qrApi.parseAppLink(link, "https://app.example.invalid/frecka/");
          assertEqual(parsed.kind, "voucher", "Gutscheinart wurde nicht aufgelöst");
          assertEqual(parsed.reference, "vch_8f4c2a91d7e6", "Gutscheinreferenz wurde verändert");
        }
      },
      {
        name: "QR-Erzeugung liefert eine echte quadratische Matrix und laufzeitbasiertes SVG",
        run: async () => {
          const qr = qrApi.create("receipt", "receipt_test_001", { baseUrl: "https://app.example.invalid/frecka/" });
          assert(qr.size >= 21 && qr.size <= 177, "QR-Matrixgröße liegt außerhalb des Standards");
          assertEqual(qr.matrix.length, qr.size, "QR-Matrix ist nicht quadratisch");
          assert(qr.matrix.every(row => row.length === qr.size), "QR-Zeile besitzt falsche Breite");
          assert(qr.svg.includes(`<svg`) && qr.svg.includes(`viewBox="0 0 ${qr.size + 8} ${qr.size + 8}"`), "SVG oder Vier-Modul-Ruhezone fehlt");
          assert(qr.svg.includes("shape-rendering=\"crispEdges\""), "Modulscharfe SVG-Darstellung fehlt");
          assert(!qr.svg.includes(qr.appLink), "App-Link wurde als Klartext in das SVG geschrieben");
          assert(Object.isFrozen(qr) && Object.isFrozen(qr.matrix), "QR-Laufzeitergebnis ist veränderbar");
          assert(!["png", "image", "blob", "dataUrl"].some(key => Object.prototype.hasOwnProperty.call(qr, key)), "QR-Bilddaten werden im Ergebnis gehalten");
        }
      },
      {
        name: "QR-Matrix enthält die drei normgerechten Suchmuster",
        run: async () => {
          const qr = qrApi.create("voucher", "voucher_test_001", { baseUrl: "https://app.example.invalid/frecka/" });
          const assertFinder = (left, top) => {
            for (let y = 0; y < 7; y += 1) {
              for (let x = 0; x < 7; x += 1) {
                const expected = x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
                assertEqual(qr.matrix[top + y][left + x], expected, `Suchmuster bei ${left}/${top} ist fehlerhaft`);
              }
            }
          };
          assertFinder(0, 0);
          assertFinder(qr.size - 7, 0);
          assertFinder(0, qr.size - 7);
        }
      },
      {
        name: "Beliebige spätere FRECKA-App-Links nutzen dieselbe QR-Engine",
        run: async () => {
          const qr = qrApi.encodeAppLink("https://app.example.invalid/frecka/#/future/document_42");
          assertEqual(qr.appLink, "https://app.example.invalid/frecka/#/future/document_42", "Allgemeiner App-Link wurde verändert");
          assert(qr.svg.includes("frecka-qr-svg"), "Zentrale SVG-Darstellung fehlt");
        }
      },
      {
        name: "Beleg- und Gutscheinreferenzen erzeugen getrennte QR-Inhalte",
        run: async () => {
          const options = { baseUrl: "https://app.example.invalid/frecka/" };
          const receipt = qrApi.create("receipt", "shared_reference", options);
          const voucher = qrApi.create("voucher", "shared_reference", options);
          assert(receipt.appLink !== voucher.appLink, "Beleg und Gutschein verwenden denselben App-Link");
          assert(JSON.stringify(receipt.matrix) !== JSON.stringify(voucher.matrix), "Beleg und Gutschein erzeugen dieselbe QR-Matrix");
        }
      },
      {
        name: "Ungültige QR-Referenzen und Linktypen liefern klare Fehler",
        run: async () => {
          assertThrows(() => qrApi.create("receipt", ""), "QR_REFERENCE_INVALID", "Leere Referenz");
          assertThrows(() => qrApi.create("mail", "ref-1"), "QR_KIND_INVALID", "Unbekannter QR-Typ");
          assertThrows(() => qrApi.encodeAppLink("javascript:alert(1)"), "QR_APP_LINK_INVALID", "Unsicheres Linkprotokoll");
          assertThrows(() => qrApi.parseAppLink("#/voucher/", "https://app.example.invalid/frecka/"), "QR_REFERENCE_INVALID", "Unvollständiger Gutscheinlink");
        }
      },
      {
        name: "COMPLIANCE-004F: Ausgabe, Umsatz und bereits versteuerte Anteile bleiben über Monats-/Bereichsfilter und ZIP getrennt",
        run: async () => {
          const client = context.makeClient("voucher-export-separation");
          const initial = completeTenantSnapshotFixture(client.tenantId);
          await client.restoreTenantSnapshot(initial);
          const records = [];
          for (const treatment of ["single-purpose", "multi-purpose"]) {
            let snapshot = await client.exportTenantSnapshot();
            const settings = api.setCompanyVoucherSettings(snapshot.stores.settings, snapshot.stores.settings.activeCompanyId, {
              formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? 19 : null,
              businessAreaIds: ["hair", "coaching"], redemptionTerms: "Bestätigtes Angebot", confirmedAt: "2031-01-01T10:00:00.000Z"
            });
            await client.writeSettings(settings);
            const voucher = voucherDraftFixture(`export-${treatment}`, { code: `FRKA-F001-${treatment === "single-purpose" ? "SING" : "MULT"}`,
              createdAt: "2031-01-05T12:00:00.000Z", soldAt: "05.01.2031",
              history: [{ type: "sold", occurredAt: "2031-01-05T12:00:00.000Z", date: "05.01.2031", amount: 100, balanceAfter: 100 }]
            });
            const saleDraft = voucherSaleReceiptFixture(voucher); saleDraft.date = "05.01.2031";
            const sale = await client.commitVoucherSale(saleDraft, voucher, settings, snapshot.stores.receipts, snapshot.stores.vouchers);
            const draft = voucherRedemptionDraftFixture(`export-redemption-${treatment}`, 13000);
            draft.completedAt = draft.createdAt = "2031-02-06T12:00:00.000Z"; draft.date = "06.02.2031";
            draft.invoiceSnapshot = { ...draft.invoiceSnapshot, serviceFrom: "2031-02-06", serviceTo: "2031-02-06", issuedOn: "2031-02-06" };
            if (treatment === "multi-purpose") { draft.businessAreaId = "coaching"; draft.businessAreaSnapshot = { id: "coaching", label: "Coaching" }; }
            const redeemed = await client.commitVoucherRedemption(draft, { voucherReference: voucher.reference, amountCents: 10000,
              occurredAt: "2031-02-06T12:00:00.000Z", date: "06.02.2031", time: "13:00" }, sale.settingsRecord, sale.receiptsRecord, sale.vouchersRecord);
            records.push({ sale, redeemed });
          }
          const snapshot = await client.exportTenantSnapshot(); const before = clone(snapshot);
          const options = { exportType: "tax-advisor", periodType: "custom", dateFrom: "2031-01-01", dateTo: "2031-02-28", generatedAt: "2031-03-01T12:00:00.000Z" };
          const projection = exportApi.createExportProjection(snapshot, options);
          const totals = category => projection.summary.find(row => row.rowType === "Gesamtsumme" && row.category === category);
          assertEqual(totals("Steuerlich erfasste Beträge").gross, "260,00", "Ausgabe oder bereits versteuerter Anteil doppelt summiert");
          assertEqual(totals("Steuerlich erfasste Beträge").tax, "41,52", "Verkaufs-/Einlösungssteuer falsch zusammengeführt");
          assertEqual(totals("Nicht steuerbare Mehrzweckausgaben").gross, "100,00", "Mehrzweckausgabe verloren");
          assertEqual(totals("Nicht steuerbare Mehrzweckausgaben").tax, "", "Mehrzweckausgabe als Nullsatz dargestellt");
          assertEqual(totals("Bereits versteuerte Einzweckanteile").gross, "100,00", "Einzweckanteil verloren");
          assert(!totals("Steuerliche Einordnung ungeklärt"), "Aktuelle Snapshots als historisch ungeklärt ausgewiesen");
          const feb = exportApi.createExportProjection(snapshot, { ...options, dateFrom: "2031-02-01" });
          assertEqual(feb.vouchers.length, 0, "Frühere Ausstellungen in Februar-Datei übernommen");
          assertEqual(feb.voucherHistory.length, 2, "Einlösungen ohne Ausstellung im Monat verloren");
          assertEqual(feb.summary.find(r => r.category === "Steuerlich erfasste Beträge" && r.rowType === "Gesamtsumme").gross, "160,00", "Februar enthält Verkaufsumsatz");
          assertEqual(feb.voucherRecords.length, 2, "Historischer Dokumentkontext durch Zeitraumfilter verloren");
          const coaching = exportApi.createExportProjection(snapshot, { ...options, dateFrom: "2031-02-01", businessAreaId: "coaching" });
          assertEqual(coaching.receipts.length, 1, "Bereichsfilter mischt Belege");
          assertEqual(coaching.voucherHistory.length, 1, "Historie wurde nach Ausstellungs- statt Einlösebereich gefiltert");
          assert(coaching.voucherHistory[0].taxEvent.includes("Leistung bei Einlösung"), "Historie ohne Ereigniskontext");
          const sp = records[0], mp = records[1];
          const row = projection.receipts.find(r => r.receiptNumber === sp.redeemed.receipt.number);
          assertEqual(row.gross, "130,00", "Gespeicherter Leistungswert überschrieben");
          assertEqual(row.taxableGross, "30,00", "Zuzahlung nicht getrennt");
          assertEqual(row.alreadyTaxedGross, "100,00", "Versteuerten Anteil nicht getrennt");
          assertEqual(row.voucherSaleReceipt, sp.sale.receipt.number, "Verkaufsreferenz verloren");
          const mpPosition = projection.receiptPositions.find(r => r.receiptNumber === mp.sale.receipt.number);
          assertEqual(mpPosition.taxRate, "", "Mehrzweckausgabe als 0-Prozent-Umsatz");
          const spPosition = projection.receiptPositions.find(r => r.receiptNumber === sp.redeemed.receipt.number);
          assertEqual(spPosition.taxableGross, "30,00", "Positionswert nicht getrennt");
          for (const { sale, redeemed } of records) {
            const saleModel = documentApi.createReceiptDocumentModel(sale.receipt, { ...documentOptions(), linkedVoucher: sale.voucher });
            const redemptionModel = documentApi.createReceiptDocumentModel(redeemed.receipt, documentOptions());
            assert(saleModel.kind.label.includes(sale.receipt.voucherSaleTaxSnapshot.taxableAtSale ? "Einzweck" : "Mehrzweck"), "Dokumentart nicht getrennt");
            const salePdf = visiblePdfText(await PDFLib.PDFDocument.load(await documentApi.createPdfBytes(saleModel)));
            assert(salePdf.includes(sale.receipt.voucherSaleTaxSnapshot.taxableAtSale ? "MwSt." : "nicht umsatzsteuerbar"), "Verkaufsdokument ohne Steuertrennung");
            for (const model of [saleModel, redemptionModel]) {
              const bundle = await publicDocumentApi.createPublicBundle(model, { qrService: qrApi, baseUrl: "https://app.example.invalid/frecka/" });
              const publicModel = (await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi })).model;
              assertEqual(publicModel.totals.taxCents, model.totals.taxCents, "Öffentlicher Link verändert Steuer");
              assertEqual(publicModel.issuer.taxNumber, "", "Interne Steuerkennung in öffentlichem Link");
              for (const width of [320, 390]) {
                const frame = document.createElement("iframe");
                frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0`;
                try {
                  const loaded = new Promise((resolve, reject) => { frame.onload = resolve; frame.onerror = reject; });
                  frame.srcdoc = `<link rel="stylesheet" href="${new URL('../styles.css', location.href).href}"><main>${documentViewApi.renderReceipt(model)}</main>`;
                  document.body.append(frame); await loaded;
                  assert(frame.contentDocument.documentElement.scrollWidth <= width, `Dokument läuft bei ${width} px horizontal über`);
                } finally { frame.remove(); }
              }
            }
            if (redeemed.receipt.voucherRedemptionTaxSnapshot.treatment === "single-purpose") {
              const pdf = visiblePdfText(await PDFLib.PDFDocument.load(await documentApi.createPdfBytes(redemptionModel)));
              assert(pdf.includes("Netto der Zuzahlung") && pdf.includes("Leistungswert gesamt"), "Einlöse-PDF vermischt Leistungswert und neue Steuer");
              assert(documentViewApi.renderReceipt(redemptionModel).includes("Netto der Zuzahlung"), "Lokale Ansicht verliert Steuertrennung");
            }
          }
          const packaged = await exportPackageApi.createTaxAdvisorPackage(snapshot, options);
          const zip = await JSZip.loadAsync(await packaged.packageFile.content.arrayBuffer(), { checkCRC32: true });
          const paths = Object.keys(zip.files);
          assertEqual(paths.filter(path => path.endsWith(".pdf")).length, 4, "ZIP verliert Belegdokumente");
          assert(!paths.some(path => path.endsWith("Kunden.csv")), "Kundenstammdaten im Steuerberaterpaket");
          assert((await zip.file(paths.find(path => path.endsWith("Übersicht.csv"))).async("string")).includes("Nicht steuerbare Mehrzweckausgaben"), "ZIP verwendet andere Summenprojektion");
          const own = exportApi.createExportFiles(snapshot, { ...options, exportType: "own-data" });
          assertDeepEqual(own.projection.receipts, projection.receipts, "Eigene CSV hat andere fachliche Trennung");
          assertDeepEqual(snapshot, before, "Export verändert Snapshot");
          assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Export verändert persistierte Daten");
        }
      },
      {
        name: "COMPLIANCE-004F: historische Gutscheinverkäufe, Einlösungen und referenzierte Korrekturen bleiben separat ungeklärt",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("legacy-voucher-export");
          const sale = snapshot.stores.receipts.receipts.find(r => r.id === "receipt-voucher-january");
          const correction = snapshot.stores.receipts.receipts.find(r => r.type === "credit");
          correction.references = { ...correction.references, originalReceiptId: sale.id, originalReceiptNumber: sale.number };
          const before = clone(snapshot);
          const projection = exportApi.createExportProjection(snapshot, { periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31" });
          assertEqual(projection.receipts.find(r => r.receiptNumber === correction.number).taxEvent, "Steuerliche Einordnung ungeklärt", "Historische Gutscheinkorrektur wird als bestätigter Umsatz summiert");
          const legacy = projection.summary.find(r => r.category === "Steuerliche Einordnung ungeklärt" && r.rowType === "Gesamtsumme");
          assertEqual(legacy.receiptCount, 3, "Historische Belege aus Übersicht entfernt");
          const saleRow = projection.receipts.find(r => r.receiptNumber === sale.number);
          assertEqual(saleRow.gross, "100,00", "Historischer Betrag verändert");
          assertEqual(saleRow.taxableGross, "", "Historische Steuerklasse erfunden");
          const files = exportApi.createExportFiles(projection).files;
          assert(files.find(f => f.name === "Export-Info.txt").content.includes("historische Gutscheinvorgänge unverändert und separat"), "Altbestandsgrenze nicht erklärt");
          assertDeepEqual(snapshot, before, "Historischer Snapshot verändert");
        }
      },
      ...["single-purpose", "multi-purpose"].map(treatment => ({
        name: `COMPLIANCE-004E: normaler Belegabschluss weist ${treatment}-Gutscheinzahlung ohne atomare Einlösung ab`,
        run: async () => {
          const client = context.makeClient(`redemption-writer-guard-${treatment}`);
          const initial = completeTenantSnapshotFixture(client.tenantId);
          initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, initial.stores.settings.activeCompanyId, {
            formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? 19 : null,
            businessAreaIds: ["hair"], redemptionTerms: "Bestätigtes Testangebot", confirmedAt: "2020-01-01T10:00:00.000Z"
          });
          await client.restoreTenantSnapshot(initial);
          const voucher = voucherDraftFixture(`writer-guard-${treatment}`);
          const sale = await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher,
            initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
          const before = await client.exportTenantSnapshot();
          for (const withReference of [false, true]) {
            const draft = voucherRedemptionDraftFixture(`bypass-${treatment}-${withReference}`, 13000);
            draft.voucherPayment = { reference: voucher.reference, code: voucher.code, amount: 100, balanceBefore: 100, balanceAfter: 0 };
            if (withReference) draft.voucherReference = voucher.reference;
            const inputBefore = clone(draft);
            await assertRejects(() => client.commitReceipt(draft, sale.settingsRecord, sale.receiptsRecord),
              "VOUCHER_REDEMPTION_TAX_CONFLICT", "Gutscheinzahlung im normalen Writer");
            assertDeepEqual(draft, inputBefore, "Abweisung verändert den Aufruferentwurf");
            assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores,
              "Abweisung verändert Nummern, Belege, Gutscheinrestwert oder Historie");
          }
          const normal = await client.commitReceipt(receiptDraftFixture(`normal-after-guard-${treatment}`), sale.settingsRecord, sale.receiptsRecord);
          assertEqual(normal.receipt.number, "2030-000078", "Abgewiesener Umgehungsversuch verbraucht eine Nummer");
          assertEqual(normal.receipt.taxTotalCents, 623, "Normalbeleg berechnet falsche Steuer");
          assertDeepEqual((await client.readVouchers()).vouchers.find(v => v.id === sale.voucher.id), sale.voucher, "Normalbeleg verändert Gutschein");
          const draft = voucherRedemptionDraftFixture(`atomic-after-guard-${treatment}`, 13000);
          const input = { voucherReference: voucher.reference, amountCents: 10000, occurredAt: "2030-01-06T12:00:00.000Z" };
          const redeemed = await client.commitVoucherRedemption(draft, input, normal.settingsRecord, normal.receiptsRecord, sale.vouchersRecord);
          assertEqual(redeemed.receipt.taxTotalCents, treatment === "single-purpose" ? 479 : 2076, "Atomarer Writer besteuert falschen Anteil");
          assertEqual(redeemed.voucher.currentValueCents, 0, "Atomarer Writer verbraucht Gutschein nicht");
          const after = await client.exportTenantSnapshot();
          const retry = await client.commitReceipt(redeemed.receipt, redeemed.settingsRecord, redeemed.receiptsRecord);
          assertEqual(retry.created, false, "Wiederholung eines gespeicherten Belegs wird blockiert oder doppelt angelegt");
          assertDeepEqual(retry.receipt, redeemed.receipt, "Wiederholung verändert historischen Einlösungsbeleg");
          assertEqual((await client.commitVoucherRedemption(draft, input, redeemed.settingsRecord, redeemed.receiptsRecord, redeemed.vouchersRecord)).created, false,
            "Wiederholte atomare Einlösung wird doppelt verbucht");
          assertDeepEqual((await client.exportTenantSnapshot()).stores, after.stores, "Wiederholung verändert Belege, Nummern, Restwert oder Historie");
        }
      })),
      ...["single-purpose", "multi-purpose"].flatMap(treatment => [6500, 10000, 13000].map(gross => ({
        name: `COMPLIANCE-004E: ${treatment} Teil/Voll/Zuzahlung ${gross}, Dokument, Restore und Idempotenz`,
        run: async () => {
          const client = context.makeClient(`redemption-tax-${treatment}-${gross}`);
          const initial = completeTenantSnapshotFixture(client.tenantId);
          initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, initial.stores.settings.activeCompanyId, {
            formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? 19 : null, businessAreaIds: ["hair"],
            redemptionTerms: "Bestätigtes inländisches Testangebot.", confirmedAt: "2020-01-01T10:00:00.000Z"
          });
          await client.restoreTenantSnapshot(initial);
          const voucher = voucherDraftFixture(`redemption-${treatment}-${gross}`);
          const sale = await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
          // Later settings must not reclassify an already sold voucher.
          const changed = api.setCompanyVoucherSettings(sale.settingsRecord, sale.receipt.companyId, {
            formatVersion: 1, treatment: "unresolved", taxRate: null, businessAreaIds: [], redemptionTerms: "", confirmedAt: null
          });
          await client.writeSettings(changed);
          const draft = voucherRedemptionDraftFixture(`redeem-${gross}`, gross);
          const input = { voucherReference: voucher.reference, amountCents: Math.min(gross, 10000), occurredAt: "2030-01-06T12:00:00.000Z" };
          const result = await client.commitVoucherRedemption(draft, input, changed, sale.receiptsRecord, sale.vouchersRecord);
          const taxable = treatment === "single-purpose" ? Math.max(0, gross - 10000) : gross;
          const expected = api.calculateReceiptTax(taxable, 19, "vat");
          assertEqual(result.receipt.taxTotalCents, expected.taxCents, "Einlösung besteuert falschen Anteil");
          assertEqual(result.receipt.netTotalCents, expected.netCents, "Steuerliches Netto falsch");
          assertEqual(result.receipt.totalCents, gross, "Leistungswert verändert");
          assertEqual(result.voucher.currentValueCents, Math.max(0, 10000 - gross), "Restwert falsch");
          assertEqual(result.voucher.history.at(-1).amountCents, input.amountCents, "Historie verliert Gutscheinanteil");
          assertEqual(result.receipt.voucherRedemptionTaxSnapshot.saleReceiptId, sale.receipt.id, "Verkaufskontext fehlt");
          assertDeepEqual(result.receiptsRecord.receipts.find(r => r.id === sale.receipt.id), sale.receipt, "Verkaufsbeleg nachträglich verändert");
          assertEqual((await client.commitVoucherRedemption(draft, input, changed, sale.receiptsRecord, sale.vouchersRecord)).created, false, "Wiederholung verbucht doppelt");
          const snapshot = await client.exportTenantSnapshot();
          const removedTax = clone(snapshot.stores.receipts);
          delete removedTax.receipts.find(r => r.id === result.receipt.id).voucherRedemptionTaxSnapshot;
          await assertRejects(() => client.writeReceipts(removedTax), "VOUCHER_REDEMPTION_TAX_CONFLICT", "Historischer Einlösungssteuerkontext entfernbar");
          assertDeepEqual((await client.exportTenantSnapshot()).stores, snapshot.stores, "Abgewiesene Snapshotentfernung schrieb Daten");
          // A fully covered single-purpose receipt would regain a legacy zero-tax group
          // without its marker. The existing lossless-backup guard rejects that even earlier.
          assertThrows(() => client.validateTenantSnapshot({ ...snapshot, stores: { ...snapshot.stores, receipts: removedTax } }),
            treatment === "single-purpose" && gross <= 10000 ? "BACKUP_VALIDATION_FAILED" : "VOUCHER_RECEIPT_INVARIANT_INVALID", "Entfernter Steuerkontext im Restore");
          const bad = clone(snapshot);
          bad.stores.receipts.receipts.find(r => r.id === result.receipt.id).voucherRedemptionTaxSnapshot.taxCents += 1;
          assertThrows(() => client.validateTenantSnapshot(bad), "VOUCHER_REDEMPTION_TAX_CONFLICT", "Widersprüchliche Einlösungssteuer im Restore");
          const badLink = clone(snapshot);
          badLink.stores.receipts.receipts.find(r => r.id === result.receipt.id).voucherRedemptionTaxSnapshot.saleReceiptId = "missing-sale";
          assertThrows(() => client.validateTenantSnapshot(badLink), "VOUCHER_RECEIPT_INVARIANT_INVALID", "Fremder Verkaufsbeleg im Restore");
          const model = documentApi.createReceiptDocumentModel(result.receipt, documentOptions());
          const pdfText = visiblePdfText(await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(model)));
          assert(pdfText.includes(treatment === "single-purpose" ? "bereits beim Verkauf versteuert" : "tatsächlichen Leistungen"), "PDF erklärt Steuerereignis nicht");
          const publicBundle = await publicDocumentApi.createPublicBundle(model, { qrService: qrApi, baseUrl: "https://app.example.invalid/frecka/" });
          const external = (await publicDocumentApi.decodePublicLink(publicBundle.link, { qrService: qrApi })).model;
          assertEqual(external.totals.taxCents, expected.taxCents, "Public-Beleg ändert Steuer");
          assert(external.texts.footer.includes(treatment === "single-purpose" ? "kein erneuter" : "Mehrzweck"), "Public-Beleg verliert Steuerabgrenzung");
          assertEqual(external.issuer.taxNumber, "", "Steuerkennung im öffentlichen Payload");
          const encrypted = await backupApi.encryptTenantSnapshot(snapshot, "Sicheres Testkennwort 2030");
          await client.restoreTenantSnapshot(await backupApi.decryptTenantSnapshot(encrypted, "Sicheres Testkennwort 2030"));
          client.closeDatabase();
          assertDeepEqual((await client.readReceipts()).receipts.find(r => r.id === result.receipt.id), result.receipt, "Reload/Restore verändert Einlösung");
          await assertRejects(() => client.commitReceiptCorrection(result.receipt.id, { id: "redemption-correction", type: "cancellation", total: -gross / 100 }, result.receiptsRecord), "VOUCHER_CORRECTION_NOT_READY", "Ungestützter Korrekturpfad offen");
        }
      }))),
      ...["single-purpose", "multi-purpose"].map(treatment => ({
        name: `COMPLIANCE-004E: ${treatment} wiederholte Teil-Einlösung und Schreibabbruch`,
        run: async () => {
          const client = context.makeClient(`redemption-sequence-${treatment}`);
          const initial = completeTenantSnapshotFixture(client.tenantId);
          initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, initial.stores.settings.activeCompanyId, {
            formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? 7 : null, businessAreaIds: ["hair"],
            redemptionTerms: "Bestätigtes Angebot", confirmedAt: "2020-01-01T10:00:00.000Z"
          });
          await client.restoreTenantSnapshot(initial);
          const voucher = voucherDraftFixture(`sequence-${treatment}`);
          let result = await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
          const before = await client.exportTenantSnapshot();
          const draft = voucherRedemptionDraftFixture("sequence-first", 6500, 7);
          const input = { voucherReference: voucher.reference, amountCents: 6500, occurredAt: "2030-01-06T12:00:00.000Z" };
          const originalPut = IDBObjectStore.prototype.put;
          let aborted = false;
          try {
            IDBObjectStore.prototype.put = function (...args) {
              const request = originalPut.apply(this, args);
              if (!aborted && this.name === "vouchers") { aborted = true; const tx = this.transaction; queueMicrotask(() => tx.abort()); }
              return request;
            };
            await assertRejects(() => client.commitVoucherRedemption(draft, input, result.settingsRecord, result.receiptsRecord, result.vouchersRecord), "VOUCHER_COMMIT_FAILED", "Einlösungsabbruch");
          } finally { IDBObjectStore.prototype.put = originalPut; }
          assert(aborted, "Kein echter Schreibabbruch");
          assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Abbruch veränderte Restwert, Nummern oder Steuer");
          result = await client.commitVoucherRedemption(draft, input, result.settingsRecord, result.receiptsRecord, result.vouchersRecord);
          const second = voucherRedemptionDraftFixture("sequence-second", 6500, 7, 3500);
          result = await client.commitVoucherRedemption(second, { ...input, amountCents: 3500 }, result.settingsRecord, result.receiptsRecord, result.vouchersRecord);
          assertEqual(result.voucher.currentValueCents, 0, "Restwert nach zweiter Einlösung falsch");
          assertEqual(result.voucher.status, "redeemed", "Nicht vollständig eingelöst");
          assertEqual(result.voucher.history.length, 3, "Historie nicht genau Verkauf plus zwei Einlösungen");
          assertEqual(result.receipt.taxTotalCents, api.calculateReceiptTax(treatment === "single-purpose" ? 3000 : 6500, 7, "vat").taxCents, "Zweite Einlösung doppelt besteuert");
        }
      })),
      {
        name: "COMPLIANCE-004E: gemischte Mehrzwecksätze, Centaufteilung und negative Zahlungsfälle",
        run: async () => {
          for (const amount of [1, 2, 3, 5]) {
            const result = api.calculateVoucherRedemptionTax([{ totalCents: 1, taxRate: 19 }, { totalCents: 2, taxRate: 19 }, { totalCents: 2, taxRate: 19 }], { treatment: "single-purpose", taxRate: 19 }, amount, "sale-cent");
            assertEqual(result.netTotalCents + result.taxTotalCents, 5 - amount, "Centaufteilung verliert Betrag");
          }
          const client = context.makeClient("redemption-mixed");
          const initial = completeTenantSnapshotFixture(client.tenantId);
          await client.restoreTenantSnapshot(initial);
          const settings = await configuredVoucherSaleFixture(client, initial.stores.settings);
          const voucher = voucherDraftFixture("mixed-tax");
          const sale = await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, settings, initial.stores.receipts, initial.stores.vouchers);
          const before = await client.exportTenantSnapshot();
          for (const invalid of ["missing", "wrong-amount", "wrong-method", "open", "too-little"]) {
            const draft = voucherRedemptionDraftFixture(`negative-${invalid}`, 13000);
            if (invalid === "missing") draft.remainderPayment = null;
            if (invalid === "wrong-amount") draft.remainderPayment.amount = 29;
            if (invalid === "wrong-method") draft.remainderPayment.method = "Gutschein";
            if (invalid === "open") draft.paymentStatus = "open";
            await assertRejects(() => client.commitVoucherRedemption(draft, { voucherReference: voucher.reference, amountCents: invalid === "too-little" ? 9000 : 10000 }, sale.settingsRecord, sale.receiptsRecord, sale.vouchersRecord), "VOUCHER_PAYMENT_CONFLICT", invalid);
            assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Ungültige Zahlung schrieb Daten");
          }
          for (const invalid of ["small-business", "undecided", "foreign-country"]) {
            const changed = clone(sale.settingsRecord);
            const profile = api.activeCompanyProfile(changed);
            if (invalid === "foreign-country") profile.company.country = "Österreich";
            else profile.taxSettings.status = invalid;
            await client.writeSettings(changed);
            const changedBefore = await client.exportTenantSnapshot();
            await assertRejects(() => client.commitVoucherRedemption(voucherRedemptionDraftFixture(`changed-${invalid}`, 13000), {
              voucherReference: voucher.reference, amountCents: 10000
            }, sale.settingsRecord, sale.receiptsRecord, sale.vouchersRecord), "VOUCHER_TAX_STATUS_UNSUPPORTED", "Veralteter Aufruferstand nach Steuerstatus-/Sitzwechsel");
            assertDeepEqual((await client.exportTenantSnapshot()).stores, changedBefore.stores, "Abgewiesener Statuswechsel verbuchte Einlösung");
          }
          await client.writeSettings(sale.settingsRecord);
          const draft = voucherRedemptionDraftFixture("mixed-tax-redemption", 13000);
          draft.items = [
            { type: "service", title: "Satz 19", quantity: 1, unitPrice: 119, total: 119, taxRate: 19, netTotal: 100, taxAmount: 19 },
            { type: "product", title: "Satz 7", quantity: 1, unitPrice: 10.7, total: 10.7, taxRate: 7, netTotal: 10, taxAmount: .7 },
            { type: "product", title: "Nullsatz", quantity: 1, unitPrice: .3, total: .3, taxRate: 0, netTotal: .3, taxAmount: 0 }
          ];
          draft.netTotal = 110.3; draft.taxTotal = 19.7;
          draft.taxGroups = [{ rate: 19, net: 100, tax: 19, gross: 119 }, { rate: 7, net: 10, tax: .7, gross: 10.7 }, { rate: 0, net: .3, tax: 0, gross: .3 }];
          const result = await client.commitVoucherRedemption(draft, { voucherReference: voucher.reference, amountCents: 10000 }, sale.settingsRecord, sale.receiptsRecord, sale.vouchersRecord);
          assertEqual(result.receipt.taxTotalCents, 1970, "Mehrzweck besteuert nur Zuzahlung statt Leistung");
          assertEqual(result.receipt.taxBreakdown.length, 3, "Gemischte Sätze verloren");
        }
      },
      {
        name: "COMPLIANCE-004D: Centberechnung trennt Einzwecksteuer und nicht steuerbare Mehrzweckausgabe",
        run: async () => {
          const config = { formatVersion: 1, treatment: "single-purpose", taxRate: 19, businessAreaIds: ["hair"], redemptionTerms: "Bestätigtes Angebot", confirmedAt: "2020-01-01T10:00:00.000Z" };
          for (const rate of [7, 19]) for (const value of [1, 2, 99, 100, 10700, 11900, 31000]) {
            const result = api.calculateVoucherSaleTax(value, { ...config, taxRate: rate });
            assertEqual(result.netCents + result.taxCents, value, "Centsumme falsch");
            assertEqual(result.netCents, Math.round(value / (1 + rate / 100)), "Nettoberechnung falsch");
          }
          const multi = api.calculateVoucherSaleTax(11900, { ...config, treatment: "multi-purpose", taxRate: null });
          assertEqual(multi.netCents, null, "Mehrzweck ist kein Netto-Leistungsumsatz");
          assertEqual(multi.taxRate, null, "Mehrzweck ist kein 0-Prozent-Umsatz");
          assertEqual(multi.taxableAtSale, false, "Mehrzweckausgabe wird besteuert");
        }
      },
      ...[{ treatment: "single-purpose", rate: 19, value: 119 }, { treatment: "single-purpose", rate: 7, value: 107 }, { treatment: "multi-purpose", rate: null, value: 119 }].map(({ treatment, rate, value }) => ({
        name: `COMPLIANCE-004D: Verkauf, Reload, Backup und Dokumente ${treatment}/${rate}`,
        run: async () => {
          const client = context.makeClient(`voucher-tax-${treatment}-${rate}`);
          const initial = completeTenantSnapshotFixture(client.tenantId);
          const companyId = initial.stores.settings.activeCompanyId;
          initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, companyId, {
            formatVersion: 1, treatment, taxRate: rate, businessAreaIds: ["hair"], redemptionTerms: "Bestätigtes inländisches Testangebot.", confirmedAt: "2020-01-01T10:00:00.000Z"
          });
          await client.restoreTenantSnapshot(initial);
          const voucher = voucherDraftFixture(`tax-${treatment}-${rate}`, { reference: `vch_tax_${treatment.replaceAll("-", "_")}_${rate}`, code: `FRKA-TAX-${rate ?? "MP"}`, issuedValue: value, currentValue: value });
          const result = await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
          const expected = api.calculateVoucherSaleTax(value * 100, api.companyVoucherSettings(initial.stores.settings, companyId));
          assertDeepEqual(result.receipt.voucherSaleTaxSnapshot, expected, "Steuersnapshot falsch");
          assertEqual(result.receipt.netTotalCents, expected.netCents ?? 0, "Persistiertes Netto falsch");
          assertEqual(result.receipt.taxTotalCents, expected.taxCents, "Persistierte Steuer falsch");
          assertEqual(result.receipt.taxBreakdown.length, treatment === "single-purpose" ? 1 : 0, "Mehrzweck erzeugt falsche Steuergruppe");
          const before = await client.exportTenantSnapshot();
          const tampered = clone(before);
          tampered.stores.receipts.receipts.find(receipt => receipt.id === result.receipt.id).voucherSaleTaxSnapshot.taxCents += 1;
          assertThrows(() => client.validateTenantSnapshot(tampered), "VOUCHER_TAX_CONFLICT", "Widersprüchliche Verkaufssteuer im Restore");
          if (treatment === "single-purpose") {
            await assertRejects(() => client.commitVoucherRedemption(receiptDraftFixture("tax-redemption-wrong-rate", { voucherReference: voucher.reference,
              items: [{ type: "service", title: "Falscher Satz", quantity: 1, unitPrice: 39, total: 39, taxRate: 0, netTotal: 39, taxAmount: 0 }],
              netTotal: 39, taxTotal: 0, taxGroups: [{ rate: 0, net: 39, tax: 0, gross: 39 }] }), {
              voucherReference: voucher.reference, amountCents: 3900, occurredAt: "2030-01-06T12:00:00.000Z"
            }, result.settingsRecord, result.receiptsRecord, result.vouchersRecord), "VOUCHER_REDEMPTION_TAX_CONFLICT", "Schutz vor unpassendem Einzwecksatz");
            assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Abgewiesene Einlösung veränderte Daten");
          } else {
            await assertRejects(() => client.commitVoucherRedemption(receiptDraftFixture("tax-redemption-wrong-area", { voucherReference: voucher.reference, businessAreaId: "coaching" }), {
              voucherReference: voucher.reference, amountCents: 3900, occurredAt: "2030-01-06T12:00:00.000Z"
            }, result.settingsRecord, result.receiptsRecord, result.vouchersRecord), "VOUCHER_AREA_NOT_ALLOWED", "Fremder Gültigkeitsbereich");
            assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Abgewiesener Bereich änderte Daten");
          }
          await assertRejects(() => client.commitReceiptCorrection(result.receipt.id, { id: "blocked-voucher-correction", type: "cancellation", total: -value }, result.receiptsRecord), "VOUCHER_CORRECTION_NOT_READY", "Gewöhnliche Korrektur neuer Gutscheinverkäufe");
          assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Abgewiesene Korrektur änderte Daten");
          const model = documentApi.createReceiptDocumentModel(result.receipt, { ...documentOptions(), linkedVoucher: result.voucher });
          assert(model.texts.footer.includes(treatment === "single-purpose" ? "Einzweckgutschein" : "nicht umsatzsteuerbar"), "Verkaufsbeleg verliert Steuerhinweis");
          assert(model.texts.footer.includes("Bestätigtes inländisches Testangebot"), "Einlösebedingungen fehlen");
          const pdfText = visiblePdfText(await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(model)));
          assert(pdfText.includes(treatment === "single-purpose" ? `Umsatzsteuer ${rate}` : "nicht umsatzsteuerbar"), "PDF verliert Steuerangaben");
          assert(!pdfText.includes("0 %"), "Mehrzweck wurde als Nullsatz ausgegeben");
          const publicBundle = await publicDocumentApi.createPublicBundle(model, { qrService: qrApi, baseUrl: "https://app.example.invalid/frecka/" });
          const external = (await publicDocumentApi.decodePublicLink(publicBundle.link, { qrService: qrApi })).model;
          assertEqual(external.totals.taxCents, expected.taxCents, "Public-Beleg ändert Steuer");
          assertEqual(external.issuer.taxNumber, "", "Steuerkennung im öffentlichen Payload");
          const encrypted = await backupApi.encryptTenantSnapshot(before, "Sicheres Testkennwort 2030");
          const decoded = await backupApi.decryptTenantSnapshot(encrypted, "Sicheres Testkennwort 2030");
          await client.restoreTenantSnapshot(decoded);
          client.closeDatabase();
          assertDeepEqual((await client.readReceipts()).receipts.find(entry => entry.id === result.receipt.id), result.receipt, "Restore oder Reload änderte Verkaufsbeleg");
          assertEqual((await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, result.settingsRecord, result.receiptsRecord, result.vouchersRecord)).created, false, "Verkauf doppelt verbucht");
        }
      })),
      {
        name: "COMPLIANCE-004D: Ungeklärte, fremde, rabattierte und nicht unterstützte Verkäufe bleiben atomar gesperrt",
        run: async () => {
          for (const invalid of ["unresolved", "small-business", "undecided", "foreign-country", "wrong-area", "discount", "mixed", "full-invoice", "initial-balance", "history", "open-payment"]) {
            const client = context.makeClient(`voucher-tax-invalid-${invalid}`);
            const initial = completeTenantSnapshotFixture(client.tenantId);
            const companyId = initial.stores.settings.activeCompanyId;
            if (invalid !== "unresolved") initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, companyId, {
              formatVersion: 1, treatment: "single-purpose", taxRate: 19, businessAreaIds: [invalid === "wrong-area" ? "coaching" : "hair"], redemptionTerms: "Bestätigte Bedingungen", confirmedAt: "2020-01-01T10:00:00.000Z"
            });
            if (["small-business", "undecided"].includes(invalid)) api.activeCompanyProfile(initial.stores.settings).taxSettings.status = invalid;
            if (invalid === "foreign-country") api.activeCompanyProfile(initial.stores.settings).company.country = "Österreich";
            await client.restoreTenantSnapshot(initial);
            const before = await client.exportTenantSnapshot();
            const voucher = voucherDraftFixture(`invalid-${invalid}`, { issuedValue: invalid === "full-invoice" ? 310 : 100, currentValue: invalid === "full-invoice" ? 310 : 100 });
            const receipt = voucherSaleReceiptFixture(voucher);
            if (invalid === "discount") receipt.total = 90;
            if (invalid === "mixed") receipt.items.push({ type: "service", title: "Gemischt", total: 0 });
            if (invalid === "initial-balance") voucher.currentValue = 80;
            if (invalid === "history") voucher.history[0].amount = 80;
            if (invalid === "open-payment") receipt.paymentStatus = "open";
            if (invalid === "full-invoice") { receipt.customerSnapshot = null; receipt.customer = null; }
            const expected = invalid === "unresolved" ? "VOUCHER_SETUP_REQUIRED" : ["small-business", "undecided", "foreign-country"].includes(invalid) ? "VOUCHER_TAX_STATUS_UNSUPPORTED"
              : invalid === "wrong-area" ? "VOUCHER_AREA_NOT_ALLOWED" : invalid === "full-invoice" ? "INVOICE_DETAILS_REQUIRED" : "VOUCHER_SALE_VALUE_INVALID";
            await assertRejects(() => client.commitVoucherSale(receipt, voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers), expected, invalid);
            assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Abgewiesener Verkauf änderte Daten oder Nummern");
          }
        }
      },
      {
        name: "COMPLIANCE-004D: Vollständiger Einzweck-Verkaufsbeleg über 250 Euro ist reload-stabil",
        run: async () => {
          const client = context.makeClient("voucher-full-invoice");
          const initial = completeTenantSnapshotFixture(client.tenantId);
          initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, initial.stores.settings.activeCompanyId, {
            formatVersion: 1, treatment: "single-purpose", taxRate: 19, businessAreaIds: ["hair"], redemptionTerms: "Bestätigtes inländisches Angebot", confirmedAt: "2020-01-01T10:00:00.000Z"
          });
          await client.restoreTenantSnapshot(initial);
          const voucher = voucherDraftFixture("invoice-310", { issuedValue: 310, currentValue: 310 });
          const result = await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
          assertEqual(result.receipt.invoiceSnapshot.kind, "invoice", "Über 250 Euro fehlt vollständige Rechnungsform");
          assertEqual(result.receipt.netTotalCents, 26050, "310-Euro-Netto falsch");
          assertEqual(result.receipt.taxTotalCents, 4950, "310-Euro-Steuer falsch");
          const model = documentApi.createReceiptDocumentModel(result.receipt, { ...documentOptions(), linkedVoucher: result.voucher });
          const text = visiblePdfText(await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(model)));
          assert(text.includes("TEST-100") && text.includes("Anna Muster"), "Ausstellerkennung oder Empfänger fehlen");
          assert(text.includes("49,50"), "Steuerbetrag fehlt im PDF");
          client.closeDatabase();
          assertDeepEqual((await client.readReceipts()).receipts.find(receipt => receipt.id === result.receipt.id).voucherSaleTaxSnapshot, result.receipt.voucherSaleTaxSnapshot, "Reload änderte Steuerkontext");
        }
      },
      ...["single-purpose", "multi-purpose"].map(treatment => ({
        name: `COMPLIANCE-004D: Schreibabbruch rollt steuerlichen Verkauf vollständig zurück (${treatment})`,
        run: async () => {
          const client = context.makeClient(`voucher-tax-rollback-${treatment}`);
          const initial = completeTenantSnapshotFixture(client.tenantId);
          initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, initial.stores.settings.activeCompanyId, {
            formatVersion: 1, treatment, taxRate: treatment === "single-purpose" ? 19 : null, businessAreaIds: ["hair"],
            redemptionTerms: "Bestätigtes Testangebot", confirmedAt: "2020-01-01T10:00:00.000Z"
          });
          await client.restoreTenantSnapshot(initial);
          const before = await client.exportTenantSnapshot();
          const voucher = voucherDraftFixture(`rollback-${treatment}`);
          const receipt = voucherSaleReceiptFixture(voucher);
          const originalPut = IDBObjectStore.prototype.put;
          let aborted = false;
          try {
            IDBObjectStore.prototype.put = function (...args) {
              const request = originalPut.apply(this, args);
              if (!aborted && this.name === "vouchers") {
                aborted = true;
                const transaction = this.transaction;
                queueMicrotask(() => transaction.abort());
              }
              return request;
            };
            await assertRejects(() => client.commitVoucherSale(receipt, voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers), "VOUCHER_COMMIT_FAILED", "Abbruch nach angestoßenem Schreiben");
          } finally { IDBObjectStore.prototype.put = originalPut; }
          assert(aborted, "Test erreichte den tatsächlichen Gutschein-Schreibpfad nicht");
          assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Abbruch hinterließ Nummer, Steuerbeleg oder Gutschein");
          const retry = await client.commitVoucherSale(receipt, voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
          assertEqual(retry.receipt.number, "2030-000077", "Schreibabbruch verbrauchte Nummer");
          assertEqual(retry.created, true, "Retry scheiterte");
        }
      })),
      {
        name: "COMPLIANCE-004B: Ungeklärte Konfiguration ist flüchtiger Standard, keine Altbestandsänderung",
        run: async () => {
          const settings = recordFixture("voucher-configuration-legacy", "completed");
          const before = clone(settings);
          const companyId = settings.activeCompanyId;
          assertEqual(api.companyVoucherSettings(settings, companyId).treatment, "unresolved", "Fehlende Einrichtung wurde automatisch klassifiziert");
          assertEqual(api.createVoucherConfigurationSnapshot(settings, companyId, "2030-01-05T12:00:00.000Z"), null, "Ungeklärte Einrichtung erzeugte Snapshot");
          assertEqual(api.voucherConfigurationStatus(voucherDraftFixture()), "unclassified", "Altgutschein wurde klassifiziert");
          assertDeepEqual(settings, before, "Lesen änderte historische Einstellungen");
          const unresolved = { formatVersion: 1, treatment: "unresolved", taxRate: null, businessAreaIds: [], redemptionTerms: "", confirmedAt: null };
          assertDeepEqual(api.normalizeVoucherSettings(unresolved), unresolved, "Ungeklärter Zustand nicht speicherbar");
        }
      },
      {
        name: "COMPLIANCE-004B: Konfiguration validiert Typ, Grenzen und Unternehmenszuordnung",
        run: async () => {
          const settings = recordFixture("voucher-configuration-validation", "completed");
          const companyId = settings.activeCompanyId;
          const input = { formatVersion: 1, treatment: "single-purpose", taxRate: 19, businessAreaIds: ["hair"], redemptionTerms: "  Nur bestätigtes inländisches Angebot mit 19 %.  ", confirmedAt: "2030-01-01T10:00:00.000Z" };
          const before = clone(settings);
          const next = api.setCompanyVoucherSettings(settings, companyId, input);
          assertEqual(api.companyVoucherSettings(next, companyId).redemptionTerms, input.redemptionTerms.trim(), "Bedingungen nicht getrimmt");
          assertDeepEqual(settings, before, "Setter änderte Eingabe");
          for (const changes of [{ formatVersion: 2 }, { treatment: "other" }, { taxRate: 0 }, { taxRate: -1 }, { taxRate: "19" }, { taxRate: NaN }, { taxRate: 101 }, { confirmedAt: null }, { confirmedAt: "ungültig" }, { businessAreaIds: [] }, { businessAreaIds: ["hair", "hair"] }, { redemptionTerms: " " }, { redemptionTerms: "x".repeat(2001) }]) {
            assertThrows(() => api.normalizeVoucherSettings({ ...input, ...changes }), "VOUCHER_SETTINGS_INVALID", "Ungültige Einrichtung");
          }
          assertThrows(() => api.normalizeVoucherSettings({ ...input, treatment: "multi-purpose" }), "VOUCHER_SETTINGS_INVALID", "Mehrzweck mit pauschalem Steuersatz");
          const multi = api.setCompanyVoucherSettings(settings, companyId, { ...input, treatment: "multi-purpose", taxRate: null });
          assertEqual(api.companyVoucherSettings(multi, companyId).taxRate, null, "Mehrzweck erhielt Standardsteuersatz");
          const two = api.createCompanyProfileSettings(settings, { profileCode: "OTHER", company: { owner: "Andere Person", street: "Weg", houseNumber: "2", zip: "12345", city: "Ort" } }, settings.tenantId);
          assertThrows(() => api.setCompanyVoucherSettings(two, two.activeCompanyId, input), "COMPANY_REFERENCE_INVALID", "Fremde Geschäftsbereiche");
          assertThrows(() => api.setCompanyVoucherSettings(two, "missing-company", input), "COMPANY_REFERENCE_INVALID", "Fehlendes Unternehmen");
        }
      },
      {
        name: "COMPLIANCE-004B: Einstellungen überleben Speichern, Laufzeitprojektion, Backup und Restore",
        run: async () => {
          const client = context.makeClient("voucher-configuration-backup");
          const snapshot = completeTenantSnapshotFixture(client.tenantId);
          const companyId = snapshot.stores.settings.activeCompanyId;
          const configuration = { formatVersion: 1, treatment: "multi-purpose", taxRate: null, businessAreaIds: ["hair", "coaching"], redemptionTerms: "Bestätigtes Angebot in den genannten Bereichen.", confirmedAt: "2030-01-01T10:00:00.000Z" };
          snapshot.stores.settings = api.setCompanyVoucherSettings(snapshot.stores.settings, companyId, configuration);
          await client.restoreTenantSnapshot(snapshot);
          client.closeDatabase();
          let stored = await client.readSettings();
          assertDeepEqual(api.companyVoucherSettings(stored, companyId), configuration, "Reload verlor Konfiguration");
          stored = api.mergeActiveCompanySettings(stored, runtimeFixture(), "completed", client.tenantId);
          await client.writeSettings(stored);
          assertDeepEqual(api.companyVoucherSettings(await client.readSettings(), companyId), configuration, "Bestehender Laufzeit-Speicherweg verlor Konfiguration");
          const backup = await client.exportTenantSnapshot();
          const encrypted = await backupApi.encryptTenantSnapshot(backup, "Test-Sicherungskennwort 2030");
          const decoded = await backupApi.decryptTenantSnapshot(encrypted, "Test-Sicherungskennwort 2030");
          await client.writeSettings(api.setCompanyVoucherSettings(stored, companyId, { ...configuration, treatment: "unresolved", businessAreaIds: [], redemptionTerms: "", confirmedAt: null }));
          await client.restoreTenantSnapshot(decoded);
          assertDeepEqual(api.companyVoucherSettings(await client.readSettings(), companyId), configuration, "Restore verlor Konfiguration");
        }
      },
      {
        name: "COMPLIANCE-004B/004D: Verkauf friert Konfiguration und ausgeführte Verkaufssteuer ein",
        run: async () => {
          const client = context.makeClient("voucher-configuration-sale");
          const initial = completeTenantSnapshotFixture(client.tenantId);
          const companyId = initial.stores.settings.activeCompanyId;
          const configuration = { formatVersion: 1, treatment: "single-purpose", taxRate: 19, businessAreaIds: ["hair"], redemptionTerms: "Bestätigte Einlösebedingungen.", confirmedAt: "2030-01-01T10:00:00.000Z" };
          initial.stores.settings = api.setCompanyVoucherSettings(initial.stores.settings, companyId, configuration);
          await client.restoreTenantSnapshot(initial);
          const historical = clone((await client.readVouchers()).vouchers);
          const voucher = voucherDraftFixture("configuration-sale", { reference: "vch_configuration_sale", code: "FRKA-CONF-0001" });
          const result = await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, initial.stores.settings, initial.stores.receipts, initial.stores.vouchers);
          const frozen = clone(result.voucher.configurationSnapshot);
          assertDeepEqual(frozen.configuration, configuration, "Verkauf verlor Konfiguration");
          assertEqual(frozen.companyId, companyId, "Snapshot verlor Unternehmen");
          assertEqual(frozen.businessAreas[0].label, "Friseur", "Historische Bereichsbezeichnung fehlt");
          assertEqual(api.voucherConfigurationStatus(result.voucher), "configuration-recorded", "Konfiguration nicht erkennbar");
          assertEqual(result.receipt.taxTotalCents, 1597, "Einzweckverkauf berechnet falsche Steuer");
          assertEqual(result.receipt.voucherSaleTaxSnapshot.treatment, "single-purpose", "Steuerlicher Verkaufskontext fehlt");
          const changed = api.setCompanyVoucherSettings(result.settingsRecord, companyId, { ...configuration, treatment: "multi-purpose", taxRate: null, businessAreaIds: ["coaching"] });
          changed.businessAreas.find(area => area.id === "hair").label = "Neuer Name";
          await client.writeSettings(changed);
          client.closeDatabase();
          const reloaded = await client.readVouchers();
          assertDeepEqual(reloaded.vouchers.find(entry => entry.id === voucher.id).configurationSnapshot, frozen, "Einstellungsänderung schrieb Snapshot um");
          historical.forEach(old => assertDeepEqual(reloaded.vouchers.find(entry => entry.id === old.id), old, "Altgutschein wurde verändert"));
          const forged = clone(reloaded);
          forged.vouchers.find(entry => entry.id === voucher.id).configurationSnapshot.configuration.redemptionTerms = "Nachträglich geändert";
          await assertRejects(() => client.writeVouchers(forged), "VOUCHER_SNAPSHOT_IMMUTABLE", "Nachträgliche Snapshotänderung");
          const portable = await client.exportTenantSnapshot();
          await client.restoreTenantSnapshot(portable);
          assertDeepEqual((await client.readVouchers()).vouchers.find(entry => entry.id === voucher.id).configurationSnapshot, frozen, "Restore verlor Verkaufssnapshot");
          assertEqual((await client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, changed, result.receiptsRecord, result.vouchersRecord)).created, false, "Wiederholter Verkauf dupliziert Snapshot");
        }
      },
      {
        name: "COMPLIANCE-004B: Ungültiger Verkaufssnapshot verbraucht weder Nummer noch Daten",
        run: async () => {
          const client = context.makeClient("voucher-configuration-invalid");
          const initial = completeTenantSnapshotFixture(client.tenantId);
          await client.restoreTenantSnapshot(initial);
          const voucher = voucherDraftFixture("invalid-configuration-sale", { configurationSnapshot: { formatVersion: 2 } });
          // Configure before taking the failure baseline; only the supplied snapshot is invalid.
          await configuredVoucherSaleFixture(client, initial.stores.settings);
          const configuredBefore = await client.exportTenantSnapshot();
          await assertRejects(() => client.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, configuredBefore.stores.settings, initial.stores.receipts, initial.stores.vouchers), "VOUCHER_SETTINGS_INVALID", "Ungültiger Snapshot");
          assertDeepEqual((await client.exportTenantSnapshot()).stores, configuredBefore.stores, "Fehler änderte Daten oder Nummern");
        }
      },
      ...["voucher-sale", "receipt"].flatMap(mode => ["updated", "unresolved", "missing"].map(storedState => ({
        name: `COMPLIANCE-004B: Veraltete Einstellungen überschreiben gespeicherte Konfiguration nicht (${mode}/${storedState})`,
        run: async () => {
          const client = context.makeClient(`voucher-configuration-stale-${mode}-${storedState}`);
          const initial = completeTenantSnapshotFixture(client.tenantId);
          const companyId = initial.stores.settings.activeCompanyId;
          const oldConfiguration = { formatVersion: 1, treatment: "single-purpose", taxRate: 19, businessAreaIds: ["hair"], redemptionTerms: "Veraltete Einrichtung A", confirmedAt: "2030-01-01T10:00:00.000Z" };
          const staleSettings = api.setCompanyVoucherSettings(initial.stores.settings, companyId, oldConfiguration);
          const staleBefore = clone(staleSettings);
          if (storedState !== "missing") {
            initial.stores.settings = api.setCompanyVoucherSettings(staleSettings, companyId, storedState === "updated"
              ? { ...oldConfiguration, treatment: "multi-purpose", taxRate: null, businessAreaIds: ["hair", "coaching"], redemptionTerms: "Neue Einrichtung B", confirmedAt: "2030-01-02T10:00:00.000Z" }
              : { formatVersion: 1, treatment: "unresolved", taxRate: null, businessAreaIds: [], redemptionTerms: "", confirmedAt: null });
          }
          await client.restoreTenantSnapshot(initial);
          const before = await client.exportTenantSnapshot();
          const expected = clone(api.activeCompanyProfile(before.stores.settings));
          const voucher = voucherDraftFixture(`stale-${storedState}`, { reference: `vch_stale_${storedState}`, code: `FRKA-STAL-${storedState.toUpperCase()}` });
          const draft = mode === "voucher-sale" ? voucherSaleReceiptFixture(voucher) : receiptDraftFixture(`normal-stale-${storedState}`);
          const commit = () => mode === "voucher-sale"
            ? client.commitVoucherSale(draft, voucher, staleSettings, initial.stores.receipts, initial.stores.vouchers)
            : client.commitReceipt(draft, staleSettings, initial.stores.receipts);
          if (mode === "voucher-sale" && storedState !== "updated") {
            await assertRejects(commit, "VOUCHER_SETUP_REQUIRED", "Verkauf mit gespeicherter ungeklärter Einrichtung");
            assertDeepEqual((await client.exportTenantSnapshot()).stores, before.stores, "Abgewiesener Verkauf änderte Daten oder Nummern");
            return;
          }
          const result = await commit();
          assertEqual(result.created, true, "Abschluss schlug unerwartet fehl");
          assertDeepEqual(api.activeCompanyProfile(result.settingsRecord).voucherSettings, expected.voucherSettings, "Rückgabe enthält veraltete Konfiguration");
          assertEqual(result.receipt.number, "2030-000077", "Nummer wurde nicht genau einmal vergeben");
          if (mode === "voucher-sale") {
            if (storedState === "updated") assertDeepEqual(result.voucher.configurationSnapshot.configuration, expected.voucherSettings, "Snapshot verwendet alte statt gespeicherte Konfiguration");
            else assert(!hasOwn(result.voucher, "configurationSnapshot"), "Zurückgesetzte oder fehlende Einrichtung wurde wiederbelebt");
          }
          client.closeDatabase();
          const after = await client.exportTenantSnapshot();
          assertDeepEqual(api.activeCompanyProfile(after.stores.settings).voucherSettings, expected.voucherSettings, "Persistierte Konfiguration wurde überschrieben");
          if (storedState === "missing") assert(!hasOwn(api.activeCompanyProfile(after.stores.settings), "voucherSettings"), "Fehlende Konfiguration wurde durch Belegabschluss angelegt");
          before.stores.receipts.receipts.forEach(old => assertDeepEqual(after.stores.receipts.receipts.find(entry => entry.id === old.id), old, "Historischer Beleg verändert"));
          before.stores.vouchers.vouchers.forEach(old => assertDeepEqual(after.stores.vouchers.vouchers.find(entry => entry.id === old.id), old, "Historischer Gutschein verändert"));
          assertDeepEqual(staleSettings, staleBefore, "Aufruferdaten wurden mutiert");
          assertEqual((await commit()).created, false, "Wiederholter Abschluss war nicht idempotent");
          assertDeepEqual((await client.exportTenantSnapshot()).stores, after.stores, "Wiederholung änderte gespeicherte Daten");
        }
      }))),
      {
        name: "COMPLIANCE-003: B2C-Pflichtangaben, 250-Euro-Grenze und Leistungszeitraum",
        run: async () => {
          const fixture = receiptDocumentFixture();
          const input = { totalCents: 25000, company: fixture.companySnapshot, customer: null,
            serviceFrom: "2030-01-01", serviceTo: "2030-01-05", issuedOn: "2030-01-05" };
          const before = clone(input);
          assertEqual(api.prepareB2cInvoice(input).kind, "small-amount", "250 Euro falsch eingeordnet");
          const full = { ...input, totalCents: 25001, customer: fixture.customerSnapshot };
          assertEqual(api.prepareB2cInvoice(full).kind, "invoice", "Über 250 Euro nicht vollständig");
          assertEqual(api.prepareB2cInvoice({ ...full, totalCents: 100, fullInvoice: true }).kind, "invoice", "Freiwillige Vollrechnung fehlt");
          for (const invalid of [
            { ...full, customer: null },
            { ...full, customer: { ...fixture.customerSnapshot, street: " " } },
            { ...full, company: { ...fixture.companySnapshot, taxNumber: "", vatId: "" } },
            { ...input, company: { ...fixture.companySnapshot, owner: "" } },
            { ...input, serviceFrom: "2030-02-30", serviceTo: "2030-02-30" },
            { ...input, serviceFrom: "2030-01-06" },
            { ...input, serviceTo: "2030-01-06" }
          ]) {
            let rejected = false;
            try { api.prepareB2cInvoice(invalid); } catch (error) { rejected = error.code === "INVOICE_DETAILS_REQUIRED"; }
            assert(rejected, "Unvollständige B2C-Rechnung wurde akzeptiert");
          }
          assertDeepEqual(input, before, "Prüfung veränderte Eingaben");
        }
      },
      {
        name: "COMPLIANCE-003: Writer prüft Rechnungsangaben vor Nummernvergabe",
        run: async () => {
          const client = context.makeClient("compliance003-writer");
          const settings = recordFixture(client.tenantId, "completed");
          const seed = receiptsRecordFixture(client.tenantId);
          await client.writeSettings(settings);
          await seedBusinessRecordForTest(client, "receipts", seed);
          const beforeSettings = await client.readSettings();
          const beforeReceipts = await client.readReceipts();
          const invoiceSnapshot = { formatVersion: 1, audience: "consumer", kind: "invoice", serviceFrom: "2030-01-01", serviceTo: "2030-01-05", issuedOn: "2030-01-05" };
          const invalid = receiptDraftFixture("invoice-invalid", { invoiceSnapshot, customerSnapshot: null, customer: null });
          await assertRejects(() => client.commitReceipt(invalid, settings, seed), "INVOICE_DETAILS_REQUIRED", "Unvollständiger Empfänger");
          assertDeepEqual(await client.readSettings(), beforeSettings, "Fehler verbrauchte eine Nummer");
          assertDeepEqual(await client.readReceipts(), beforeReceipts, "Fehler speicherte einen Teilbeleg");
          const valid = receiptDraftFixture("invoice-valid", { invoiceSnapshot });
          const result = await client.commitReceipt(valid, settings, seed);
          assertEqual(result.receipt.number, "2030-000077", "Fehlversuch hinterließ Nummernlücke");
          client.closeDatabase();
          const stored = (await client.readReceipts()).receipts.find(entry => entry.id === "invoice-valid");
          assertDeepEqual(stored.invoiceSnapshot, invoiceSnapshot, "Rechnungssnapshot nach Neuöffnen verändert");
        }
      },
      {
        name: "COMPLIANCE-003 REWORK: Neue normale Writerfälle sind unabhängig vom Marker geschützt",
        run: async () => {
          const client = context.makeClient("compliance003-required-guards");
          const settings = recordFixture(client.tenantId, "completed");
          const seed = receiptsRecordFixture(client.tenantId);
          await client.writeSettings(settings);
          await seedBusinessRecordForTest(client, "receipts", seed);
          const before = { settings: await client.readSettings(), receipts: await client.readReceipts() };
          for (const [overrides, code] of [
            [{ invoiceSnapshot: null, total: 310, customerSnapshot: null, customer: null }, "INVOICE_DETAILS_REQUIRED"],
            [{ taxSnapshot: null }, "RECEIPT_TAX_CONFLICT"],
            [{ taxTotal: 0 }, "RECEIPT_TAX_CONFLICT"],
            [{ taxGroups: [{ rate: 19, net: 32.77, tax: 0, gross: 39 }] }, "RECEIPT_TAX_CONFLICT"],
            [{ receiptKind: "voucher-sale" }, "INVOICE_DETAILS_REQUIRED"]
          ]) {
            await assertRejects(() => client.commitReceipt(receiptDraftFixture("invalid-new-invoice", overrides), settings, seed), code, "Neue normale Rechnung");
            assertDeepEqual(await client.readSettings(), before.settings, "Abgewiesener Beleg änderte Nummern");
            assertDeepEqual(await client.readReceipts(), before.receipts, "Abgewiesener Beleg schrieb Daten");
          }
          const smallSettings = clone(settings);
          api.activeCompanyProfile(smallSettings).taxSettings.status = "small-business";
          await client.writeSettings(smallSettings);
          const beforeSmall = await client.readSettings();
          await assertRejects(() => client.commitReceipt(receiptDraftFixture("invalid-small-business", { taxSnapshot: { status: "small-business", notice: "" } }), smallSettings, seed), "RECEIPT_TAX_CONFLICT", "Kleinunternehmer mit positiver Steuer");
          assertDeepEqual(await client.readSettings(), beforeSmall, "Kleinunternehmerfehler verbrauchte Nummer");
          assertDeepEqual(await client.readReceipts(), before.receipts, "Kleinunternehmerfehler speicherte Beleg");
          const vouchers = vouchersRecordFixture(client.tenantId);
          await seedBusinessRecordForTest(client, "vouchers", vouchers);
          const beforeVouchers = await client.readVouchers();
          await assertRejects(() => client.commitVoucherRedemption(
            receiptDraftFixture("invalid-redemption", { invoiceSnapshot: null }),
            { voucherReference: "vch_existing", amountCents: 3900, occurredAt: "2030-01-05T12:00:00.000Z", date: "05.01.2030", time: "13:00" },
            smallSettings, seed, vouchers
          ), "INVOICE_DETAILS_REQUIRED", "Gutscheineinlösung ohne Rechnungsangaben");
          assertDeepEqual(await client.readVouchers(), beforeVouchers, "Abgewiesene Einlösung änderte Gutschein oder Historie");
          assertDeepEqual(await client.readReceipts(), before.receipts, "Abgewiesene Einlösung schrieb Beleg");
          assertDeepEqual(await client.readSettings(), beforeSmall, "Abgewiesene Einlösung verbrauchte Nummer");
          const retry = await client.commitReceipt(receiptDraftFixture("receipt-existing", { invoiceSnapshot: null, taxSnapshot: null }), smallSettings, seed);
          assertEqual(retry.created, false, "Historischer Retry wurde neu angelegt");
          assertEqual(retry.receipt.invoiceSnapshot, null, "Altbeleg wurde nachträglich klassifiziert");
          const valid = receiptDraftFixture("valid-small-business", {
            taxSnapshot: { status: "small-business", notice: "" },
            items: [{ title: "Testleistung", quantity: 1, unitPrice: 39, total: 39, taxRate: 0, netTotal: 39, taxAmount: 0 }],
            netTotal: 39, taxTotal: 0, taxGroups: [{ rate: 0, net: 39, tax: 0, gross: 39 }]
          });
          const result = await client.commitReceipt(valid, smallSettings, seed);
          assertEqual(result.receipt.number, "2030-000077", "Fehlversuche hinterließen Nummernlücke");
          assertEqual(result.receipt.taxSnapshot.notice, "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.", "Writer speicherte keinen verbindlichen Hinweis");
          client.closeDatabase();
          const stored = (await client.readReceipts()).receipts.find(entry => entry.id === valid.id);
          assertDeepEqual(stored.taxSnapshot, result.receipt.taxSnapshot, "Steuersnapshot nach Reload verändert");
          assertEqual(stored.taxTotalCents, 0, "Kleinunternehmersteuer nach Reload ungleich null");
        }
      },
      {
        name: "COMPLIANCE-003 REWORK: Pflichttexte kommen aus Snapshots, nicht aus dem Fußtext",
        run: async () => {
          const notice = "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.";
          const source = receiptDocumentFixture({
            invoiceSnapshot: { formatVersion: 1, audience: "consumer", kind: "invoice", serviceFrom: "2030-01-01", serviceTo: "2030-01-05", issuedOn: "2030-01-05" },
            taxSnapshot: { status: "small-business", notice },
            items: [{ title: "Test", quantity: 1, unitPrice: 119, total: 119, taxRate: 0, netTotal: 119, taxAmount: 0 }],
            netTotal: 119, taxTotal: 0, total: 119, taxGroups: [],
            receiptTextSnapshot: { thankYouText: "Danke", footerText: "Frei wählbarer Fußtext" }
          });
          const before = clone(source);
          const model = documentApi.createReceiptDocumentModel(source, documentOptions());
          assert(model.texts.footer.includes(notice), "Gesetzlicher Hinweis fehlt");
          assert(model.texts.footer.includes("Leistungszeitraum: 01.01.2030 bis 05.01.2030"), "Strukturierter Zeitraum fehlt");
          assert(model.texts.footer.includes("Frei wählbarer Fußtext"), "Benutzertext verloren");
          const pdfText = visiblePdfText(await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(model)));
          assert(pdfText.includes("Leistungszeitraum: 01.01.2030 bis 05.01.2030"), "PDF verlor strukturierten Zeitraum");
          assert(!pdfText.includes("?Leistungszeitraum") && !pdfText.includes("?Frei"), "PDF ersetzt Zeilenumbruch durch Fragezeichen");
          const html = documentViewApi.renderReceipt(model, { interactiveQr: false });
          assert(html.includes("Leistungszeitraum") && html.includes("§ 19 UStG"), "HTML ohne Pflichttexte");
          const bundle = await publicDocumentApi.createPublicBundle(model, { qrService: qrApi, baseUrl: "https://app.example.invalid/frecka/" });
          const external = (await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi })).model;
          assert(external.texts.footer.includes("01.01.2030") && external.texts.footer.includes("§ 19 UStG"), "Public-Beleg verlor Pflichttexte");
          const early = clone(source);
          early.receiptTextSnapshot.footerText = model.texts.footer;
          assertEqual(documentApi.createReceiptDocumentModel(early, documentOptions()).texts.footer, model.texts.footer, "Früher markierter Snapshot dupliziert Pflichttexte");
          const legacy = receiptDocumentFixture({ receiptTextSnapshot: { thankYouText: "Danke", footerText: "Historischer Fußtext" } });
          assertEqual(documentApi.createReceiptDocumentModel(legacy, documentOptions()).texts.footer, "Historischer Fußtext", "Legacy-Beleg wurde umgeschrieben");
          assertDeepEqual(source, before, "Projektion änderte gespeicherte Werte");
        }
      },
      {
        name: "COMPLIANCE-003: Rechnung als PDF, Public-Datenschutz und Exportdaten",
        run: async () => {
          const source = receiptDocumentFixture({
            invoiceSnapshot: { formatVersion: 1, audience: "consumer", kind: "invoice", serviceFrom: "2030-01-01", serviceTo: "2030-01-05", issuedOn: "2030-01-05" },
            receiptTextSnapshot: { thankYouText: "Danke", footerText: "Leistungszeitraum: 01.01.2030 bis 05.01.2030" }
          });
          const model = documentApi.createReceiptDocumentModel(source, documentOptions());
          assertEqual(model.kind.label, "Rechnung", "Rechnung wird nicht bezeichnet");
          const pdfText = visiblePdfText(await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(model)));
          assert(pdfText.includes("Leistungszeitraum"), "PDF ohne Leistungszeitraum");
          assert(pdfText.includes("Netto zu 19"), "PDF ohne Netto nach Steuersatz");
          assert(pdfText.includes("TEST-100"), "PDF ohne gespeicherte Steuerkennung");
          const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi });
          const decoded = (await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi })).model;
          assertEqual(decoded.issuer.taxNumber, "", "Public-Link enthält Steuerkennung");
          assert(decoded.texts.footer.includes("Gekürzte digitale Belegansicht"), "Public-Beleg beansprucht vollständige Rechnung");
          assert(decoded.texts.footer.includes("01.01.2030"), "Public-Beleg verlor Leistungszeitraum");
          const snapshot = completeExportSnapshotFixture("compliance003-export");
          snapshot.stores.receipts.receipts[0].invoiceSnapshot = clone(source.invoiceSnapshot);
          const projection = exportApi.createExportProjection(snapshot, { exportType: "tax-advisor", periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "all" });
          const row = projection.receipts.find(entry => entry.invoiceKind === "Rechnung");
          assert(row, "Export ohne Rechnungsform");
          assertEqual(row.serviceFrom, "01.01.2030", "Export ohne Leistungsbeginn");
          assertEqual(row.serviceTo, "05.01.2030", "Export ohne Leistungsende");
        }
      },
      {
        name: "COMPLIANCE-003: Centberechnung respektiert Status, Positionssatz und Nullsatz",
        run: async () => {
          assertDeepEqual(api.calculateReceiptTax(11900, 19, "vat"), { taxRate: 19, netCents: 10000, taxCents: 1900 }, "19-Prozent-Berechnung falsch");
          assertDeepEqual(api.calculateReceiptTax(10700, 7, "vat"), { taxRate: 7, netCents: 10000, taxCents: 700 }, "7-Prozent-Berechnung falsch");
          assertDeepEqual(api.calculateReceiptTax(11900, 19, "small-business"), { taxRate: 0, netCents: 11900, taxCents: 0 }, "Kleinunternehmerpreis wurde verändert");
          assertDeepEqual(api.calculateReceiptTax(11900, 0, "vat"), { taxRate: 0, netCents: 11900, taxCents: 0 }, "Nullsatz wurde ersetzt");
          for (const amount of [0, 1, 3, 99, 100, 119, 31000]) {
            const result = api.calculateReceiptTax(amount, 19, "vat");
            assertEqual(result.netCents + result.taxCents, amount, "Centsumme stimmt nicht");
          }
          for (const args of [[11900, 19, "undecided"], [11900, NaN, "vat"], [-1, 19, "vat"], [1.5, 19, "vat"]]) {
            let rejected = false;
            try { api.calculateReceiptTax(...args); } catch { rejected = true; }
            assert(rejected, "Ungültige Steuerberechnung wurde akzeptiert");
          }
        }
      },
      {
        name: "COMPLIANCE-003: Kleinunternehmerhinweis und Nullsteuer überleben Public-Roundtrip",
        run: async () => {
          const notice = "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.";
          const source = receiptDocumentFixture({
            taxSnapshot: { status: "small-business", notice },
            netTotal: 119, taxTotal: 0, total: 119,
            netTotalCents: 11900, taxTotalCents: 0, totalCents: 11900,
            taxGroups: [], taxBreakdown: [],
            items: [{ title: "Prüfleistung", type: "service", quantity: 1, unitPrice: 119, originalUnitPrice: 119, total: 119, netTotal: 119, taxAmount: 0, taxRate: 0 }],
            receiptTextSnapshot: { thankYouText: "Vielen Dank.", footerText: notice }
          });
          const before = clone(source);
          const model = documentApi.createReceiptDocumentModel(source, documentOptions());
          assertEqual(model.taxes.length, 0, "MwSt.-Gruppen auf Kleinunternehmerbeleg");
          assertEqual(model.texts.footer, notice, "Gesetzlicher Hinweis fehlt");
          const persistence = context.makeClient("compliance003-small-business");
          await persistence.writeSettings(recordFixture(persistence.tenantId, "completed"));
          const record = receiptsRecordFixture(persistence.tenantId);
          record.receipts = [{ ...source, companyId: api.primaryCompanyIdForTenant(persistence.tenantId) }];
          await seedBusinessRecordForTest(persistence, "receipts", record);
          persistence.closeDatabase();
          const stored = (await persistence.readReceipts()).receipts[0];
          assertEqual(stored.taxSnapshot.status, "small-business", "Steuerstatus nach Neuöffnen verloren");
          assertEqual(stored.taxTotalCents, 0, "Persistenz änderte Steuer");
          const storedModel = documentApi.createReceiptDocumentModel(stored, documentOptions());
          assertEqual(storedModel.taxes.length, 0, "Persistenz führte zum MwSt.-Ausweis");
          assertEqual(storedModel.texts.footer, notice, "Persistenz verlor Hinweis");
          const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi });
          const decoded = await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi });
          assertEqual(decoded.model.texts.footer, notice, "Hinweis fehlt im digitalen Beleg");
          assertEqual(decoded.model.totals.taxCents, 0, "Public-Steuer ist nicht null");
          assertEqual(decoded.model.taxes.length, 0, "Public zeigt Steuergruppen");
          const pdf = await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(storedModel));
          const text = visiblePdfText(pdf);
          assert(text.includes("19 UStG"), "Hinweis fehlt im tatsächlichen PDF-Text");
          assert(!text.includes("MwSt."), "PDF enthält Umsatzsteuerausweis");
          assertDeepEqual(source, before, "Snapshot wurde verändert");
        }
      },
      {
        name: "Zentrale Dokumentenengine und produktive PDF-Bibliothek sind geladen",
        run: async () => {
          assert(documentApi && typeof documentApi.createReceiptDocumentModel === "function", "FRECKA_DOCUMENTS wurde nicht geladen");
          assertEqual(documentApi.DOCUMENT_VERSION, "DOCUMENT-001", "Falsche Dokumentenengine-Version");
          assertEqual(typeof documentApi.createVoucherDocumentModel, "function", "Gutscheinprojektion fehlt");
          assertEqual(typeof documentApi.createPdfBytes, "function", "PDF-Erzeugung fehlt");
          assert(globalThis.PDFLib?.PDFDocument, "Lokale PDF-Bibliothek wurde nicht geladen");
        }
      },
      {
        name: "Public-Dokument-, View- und Share-Services sind zentral und versioniert geladen",
        run: async () => {
          assertEqual(publicDocumentApi.PUBLIC_DOCUMENT_VERSION, "QR-002", "Falsche Public-Dokumentversion");
          assertEqual(publicDocumentApi.FORMAT_MARKER, "FPD", "Falsches Public-Formatkennzeichen");
          assertEqual(publicDocumentApi.FORMAT_VERSION, 1, "Falsche Public-Formatversion");
          assertEqual(publicDocumentApi.constants.errorCorrection, "M", "Falsche QR-Fehlerkorrektur");
          assertEqual(publicDocumentApi.constants.maxPositions, 25, "Positionsgrenze ist nicht dokumentiert");
          assertEqual(sharingApi.SHARE_VERSION, "ANDROID-002", "Falsche Share-Service-Version");
          assertEqual(typeof sharingApi.createShareService, "function", "Injizierbarer Share-Service fehlt");
          assertEqual(documentViewApi.DOCUMENT_VIEW_VERSION, "COMM-001", "Gemeinsame Dokumentansicht fehlt");
        }
      },
      {
        name: "Öffentlicher Beleg roundtript ohne lokale ID und mit identischen Centbeträgen",
        run: async () => {
          const source = receiptDocumentFixture({
            internalNote: "Darf nie öffentlich werden",
            customer: { id: "customer-private", name: "Anna Muster", email: "anna@example.invalid", phone: "0123", street: "Altstraße 1", zip: "93047", city: "Regensburg" },
            customerSnapshot: { id: "customer-private", name: "Anna Muster", email: "anna@example.invalid", phone: "0123", street: "Altstraße 1", zip: "93047", city: "Regensburg" }
          });
          const before = clone(source);
          const localModel = documentApi.createReceiptDocumentModel(source, documentOptions());
          const bundle = await publicDocumentApi.createPublicBundle(localModel, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi });
          const decoded = await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi });
          assert(bundle.link.includes("#/p/r/1/d/"), "Public-Link nutzt nicht die eigene Fragmentroute");
          assert(!bundle.link.includes("#/receipt/"), "Interner Beleg-Deep-Link wurde öffentlich verwendet");
          assertEqual(decoded.model.totals.grossCents, localModel.totals.grossCents, "Bruttobetrag änderte sich im Transport");
          assertEqual(decoded.model.totals.netCents, localModel.totals.netCents, "Nettobetrag änderte sich im Transport");
          assertEqual(decoded.model.totals.taxCents, localModel.totals.taxCents, "Steuerbetrag änderte sich im Transport");
          assertEqual(decoded.model.customer.name, "Anna Muster", "Sichtbarer Kundenname fehlt");
          assertEqual(decoded.model.serviceLocation, null, "Normaler Public-Beleg enthält einen Leistungsort");
          assertDeepEqual(source, before, "Public-Projektion veränderte den Geschäftsbeleg");
        }
      },
      {
        name: "Public-Payload ist datensparsam und enthält keine Kontakte, Notizen, Historien oder Rohsnapshots",
        run: async () => {
          const source = receiptDocumentFixture({
            id: "receipt-secret-internal-id",
            companyId: "COMPANY-ID-SECRET",
            internalNote: "INTERN-NOTIZ-SECRET",
            activity: [{ label: "HISTORY-SECRET" }],
            companySnapshot: { name: "Studio", owner: "Testperson", licenseId: "LICENSE-ID-SECRET", phone: "COMPANY-PHONE-SECRET", email: "COMPANY-MAIL-SECRET@example.invalid", website: "https://COMPANY-WEBSITE-SECRET.invalid", logo: { dataUrl: "COMPANY-LOGO-DATA-SECRET" }, street: "Testweg 1", zip: "12345", city: "Teststadt" },
            serviceLocationSnapshot: { id: "LOCATION-ID-SECRET", name: "LOCATION-NAME-SECRET", addressMode: "own", street: "LOCATION-STREET-SECRET", zip: "99999", city: "LOCATION-CITY-SECRET", taxNumber: "LOCATION-TAX-SECRET", effectiveTaxNumber: "LOCATION-TAX-SECRET", taxNumberSource: "service-location" },
            customerSnapshot: { id: "CUSTOMER-ID-SECRET", name: "Sichtbarer Name", phone: "CUSTOMER-PHONE-SECRET", email: "CUSTOMER-MAIL-SECRET@example.invalid", street: "Sichtweg 1", zip: "12345", city: "Teststadt" }
          });
          const model = documentApi.createReceiptDocumentModel(source, documentOptions());
          const publicModel = { ...model, issuer: { ...model.issuer, taxNumber: "COMPANY-TAX-SECRET", vatId: "COMPANY-VAT-SECRET" } };
          const serialized = JSON.stringify(publicDocumentApi.projectDocument(publicModel));
          ["receipt-secret-internal-id", "COMPANY-ID-SECRET", "LICENSE-ID-SECRET", "INTERN-NOTIZ-SECRET", "HISTORY-SECRET", "COMPANY-PHONE-SECRET", "COMPANY-MAIL-SECRET", "COMPANY-WEBSITE-SECRET", "COMPANY-TAX-SECRET", "COMPANY-VAT-SECRET", "COMPANY-LOGO-DATA-SECRET", "LOCATION-ID-SECRET", "LOCATION-NAME-SECRET", "LOCATION-STREET-SECRET", "LOCATION-CITY-SECRET", "LOCATION-TAX-SECRET", "CUSTOMER-ID-SECRET", "CUSTOMER-PHONE-SECRET", "CUSTOMER-MAIL-SECRET", "contextSnapshot", "history", "internalNote", "companyId", "licenseId"].forEach(secret => {
            assert(!serialized.includes(secret), `Nicht öffentliche Information gelangte in die Payload: ${secret}`);
          });
          const bundle = await publicDocumentApi.createPublicBundle(publicModel, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi });
          const decoded = await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi });
          assertEqual(decoded.model.issuer.taxNumber, "", "Öffentlicher Beleg rekonstruierte eine ausgeschlossene Steuernummer");
          assertEqual(decoded.model.issuer.vatId, "", "Öffentlicher Beleg rekonstruierte eine ausgeschlossene USt-IdNr.");
        }
      },
      {
        name: "Öffentlicher Gutschein enthält Einlöseort, aber keine Kunden- oder Verkaufsbelegreferenz",
        run: async () => {
          const voucher = voucherDraftFixture("voucher-public", { displayName: "Für Zoë", currentValue: 35 });
          voucher.customerSnapshot = { id: "customer-secret", name: "Interner Kunde", email: "secret@example.invalid", phone: "0123" };
          voucher.saleReceipt = { id: "receipt-secret", number: "2030-SECRET" };
          const localModel = documentApi.createVoucherDocumentModel(voucher, documentOptions());
          const publicModel = { ...localModel, issuer: { ...localModel.issuer, taxNumber: "TAX-SECRET", vatId: "VAT-SECRET" } };
          const bundle = await publicDocumentApi.createPublicBundle(publicModel, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi });
          const decoded = await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi });
          assert(bundle.link.includes("#/p/v/1/d/"), "Gutschein nutzt nicht die Public-Viewer-Route");
          assertEqual(decoded.model.redemptionLocation.name, localModel.redemptionLocation.name, "Einlöseort fehlt");
          assertEqual(decoded.model.customer, null, "Kundenstammdaten gelangten in den Public-Gutschein");
          assertEqual(decoded.model.saleReceipt, null, "Interne Verkaufsbelegreferenz gelangte in den Public-Gutschein");
          const publicProjection = JSON.stringify(publicDocumentApi.projectDocument(publicModel));
          assert(!publicProjection.includes("secret@example.invalid"), "Kunden-E-Mail gelangte in die Gutscheinpayload");
          assert(!publicProjection.includes("TAX-SECRET") && !publicProjection.includes("VAT-SECRET"), "Nicht dargestellte Steuerangaben gelangten in die Gutscheinpayload");
          assertEqual(decoded.model.issuer.taxNumber, "", "Öffentlicher Gutschein rekonstruierte eine nicht dargestellte Steuernummer");
        }
      },
      {
        name: "Kleine, normale, lange und Umlaut-Belege bleiben innerhalb der harten QR-Grenzen",
        run: async () => {
          const cases = [
            ["klein", 1, "Haarschnitt"],
            ["normal", 3, "Pflege & Styling"],
            ["umlaute", 5, "Färben ÄÖÜ ß & Pflege"],
            ["lang", 25, "Ausführliche Leistung"]
          ];
          for (const [label, count, title] of cases) {
            const items = Array.from({ length: count }, (_, index) => ({
              id: `${label}-${index}`, title: `${title} ${index + 1}`, type: "service", quantity: 1,
              originalUnitPrice: 10 + index, unitPrice: 10 + index, total: 10 + index,
              netTotal: 8.4 + index, taxAmount: 1.6, taxRate: 19
            }));
            const total = items.reduce((sum, item) => sum + item.total, 0);
            const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture({ items, originalTotal: total, netTotal: total - 1.6 * count, taxTotal: 1.6 * count, total, taxGroups: [{ rate: 19, net: total - 1.6 * count, tax: 1.6 * count, gross: total }] }), documentOptions());
            const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi });
            assert(bundle.urlLength <= publicDocumentApi.constants.maxUrlLength, `${label}: Link ist zu lang`);
            assert(bundle.qrVersion <= publicDocumentApi.constants.maxQrVersion, `${label}: QR ist zu dicht`);
            assertEqual(bundle.qrSize, 17 + bundle.qrVersion * 4, `${label}: Matrix passt nicht zur QR-Version`);
          }
        }
      },
      {
        name: "Public-Link lehnt Übergröße, Beschädigung und unbekannte Version klar ab",
        run: async () => {
          const tooManyItems = Array.from({ length: 26 }, (_, index) => ({ title: `Position ${index + 1}`, quantity: 1, originalUnitPrice: 10, unitPrice: 10, total: 10, netTotal: 8.4, taxAmount: 1.6, taxRate: 19 }));
          const tooLarge = documentApi.createReceiptDocumentModel(receiptDocumentFixture({ items: tooManyItems, total: 260, originalTotal: 260, netTotal: 218.4, taxTotal: 41.6, taxGroups: [{ rate: 19, net: 218.4, tax: 41.6, gross: 260 }] }), documentOptions());
          await assertRejects(() => publicDocumentApi.createPublicBundle(tooLarge, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi }), "PUBLIC_DOCUMENT_TOO_LARGE", "26 Positionen");

          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture(), documentOptions());
          const bundle = await publicDocumentApi.createPublicBundle(model, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi });
          const damaged = `${bundle.link.slice(0, -1)}${bundle.link.endsWith("A") ? "B" : "A"}`;
          await assertRejects(() => publicDocumentApi.decodePublicLink(damaged, { qrService: qrApi }), "PUBLIC_INTEGRITY_FAILED", "Beschädigte Prüfsumme");
          await assertRejects(() => publicDocumentApi.decodePublicLink(bundle.link.replace("#/p/r/1/", "#/p/r/2/"), { qrService: qrApi }), "PUBLIC_VERSION_UNSUPPORTED", "Unbekannte Formatversion");
          await assertRejectsOneOf(() => publicDocumentApi.decodePublicLink("https://app.example.invalid/frecka/#/p/r/1/d/ungueltig.ungueltig", { qrService: qrApi }), ["PUBLIC_INTEGRITY_INVALID", "PUBLIC_COMPRESSION_FAILED", "PUBLIC_INTEGRITY_FAILED", "PUBLIC_PAYLOAD_INVALID"], "Ungültige Payload");
          await assertRejects(() => publicDocumentApi.decodePublicLink(bundle.link.replace("/#/", "/?tracking=1#/"), { qrService: qrApi }), "PUBLIC_LINK_INVALID", "Nicht kanonische Query");
          await assertRejects(() => publicDocumentApi.decodePublicLink(bundle.link.replace(/\.[A-Za-z0-9_-]{43}$/u, `.${"A".repeat(44)}`), { qrService: qrApi }), "PUBLIC_INTEGRITY_INVALID", "Falsche Digestlänge");
          await assertRejects(() => publicDocumentApi.decodePublicLink(`https://app.example.invalid/${"a".repeat(publicDocumentApi.constants.maxUrlLength)}#/p/r/1/d/a.${"A".repeat(43)}`, { qrService: qrApi }), "PUBLIC_LINK_TOO_LARGE", "Zu langer Eingangslink");
        }
      },
      {
        name: "Public-Dokumentansicht escaped Inhalte und erzeugt ein echtes PDF ohne lokale Datenbank",
        run: async () => {
          const source = receiptDocumentFixture();
          const localModel = documentApi.createReceiptDocumentModel(source, documentOptions());
          const bundle = await publicDocumentApi.createPublicBundle(localModel, { baseUrl: "https://app.example.invalid/frecka/", qrService: qrApi });
          const decoded = await publicDocumentApi.decodePublicLink(bundle.link, { qrService: qrApi });
          const hostile = clone(decoded.model);
          hostile.positions[0].title = '<img src=x onerror="alert(1)">';
          const markup = documentViewApi.renderReceipt(hostile, { interactiveQr: false });
          assert(!markup.includes("<img src=x"), "Public-Viewer gab nicht vertrauenswürdiges HTML aus");
          assert(markup.includes("&lt;img"), "Public-Viewer escaped den Text nicht sichtbar");
          const bytes = await documentApi.createPdfBytes(decoded.model);
          assert(pdfHeader(bytes).startsWith("%PDF-"), "Public-Viewer-Modell erzeugt kein PDF");
          assertEqual(decoded.model.serviceLocation, null, "Public-PDF eines Belegs erhielt einen Leistungsort");
        }
      },
      {
        name: "Share-Service erkennt sichere Kontexte und prüft tatsächliche PDF-Dateien",
        run: async () => {
          const canShareCalls = [];
          const shareCalls = [];
          const service = sharingApi.createShareService({
            navigator: {
              canShare(data) { canShareCalls.push(data); return Array.isArray(data.files); },
              async share(data) { shareCalls.push(data); }
            },
            isSecureContext: true,
            File,
            Blob,
            baseUrl: "https://app.example.invalid/"
          });
          const file = service.createFile(new Blob(["pdf"], { type: "application/pdf" }), { name: "FRECKA-Beleg-Test.pdf", type: "application/pdf", lastModified: 1 });
          assertEqual(file.type, "application/pdf", "PDF-File besitzt falschen MIME-Type");
          assert(service.canShareFiles([file]), "Teilbare Datei wurde abgelehnt");
          assertDeepEqual(Object.keys(canShareCalls[0]), ["files"], "canShare erhielt mehr als die tatsächlichen Dateien");
          const result = await service.shareFiles([file], { title: "Beleg" });
          assertEqual(result.status, "shared", "File-Sharing wurde nicht ausgeführt");
          assertEqual(shareCalls.length, 1, "Share-Dialog wurde mehrfach ausgelöst");
          const insecure = sharingApi.createShareService({ navigator: { share() {}, canShare() { return true; } }, isSecureContext: false, File, Blob });
          assert(!insecure.canShareFiles([file]) && !insecure.canShareUrl("https://app.example.invalid/"), "Unsicherer Kontext wurde als teilbar behandelt");
        }
      },
      {
        name: "Share-Abbruch bleibt Abbruch und löst keinen automatischen Fallback aus",
        run: async () => {
          let downloads = 0;
          const service = sharingApi.createShareService({
            navigator: { canShare: () => true, share: async () => { throw new DOMException("Abgebrochen", "AbortError"); } },
            isSecureContext: true,
            File,
            Blob,
            document: { createElement() { downloads += 1; }, body: { append() {} } },
            urlApi: { createObjectURL: () => "blob:test", revokeObjectURL() {} }
          });
          const file = service.createFile("pdf", { name: "Beleg.pdf", type: "application/pdf" });
          const result = await service.sharePreferred({ files: [file], url: "https://app.example.invalid/#/p/r/1/n/x.y", downloadFile: file });
          assertEqual(result.status, "cancelled", "Share-Abbruch wurde als Erfolg oder Fallback behandelt");
          assertEqual(downloads, 0, "Share-Abbruch löste einen Download aus");
        }
      },
      {
        name: "Share bevorzugt Dateien und nutzt bei vorab fehlender File-Capability genau einen Download",
        run: async () => {
          const shareCalls = [];
          const urlService = sharingApi.createShareService({
            navigator: {
              canShare(data) { return Boolean(data.url); },
              async share(data) { shareCalls.push(data); }
            },
            isSecureContext: true,
            File,
            Blob,
            baseUrl: "https://app.example.invalid/"
          });
          const file = urlService.createFile("pdf", { name: "Beleg.pdf", type: "application/pdf" });
          const publicUrl = "https://app.example.invalid/frecka/#/p/r/1/n/abc.def";
          const unsupported = await urlService.sharePreferred({ files: [file], url: publicUrl });
          assertEqual(unsupported.status, "unsupported", "Fehlendes File-Sharing startete ungefragt einen anderen Share-Pfad");
          assertEqual(shareCalls.length, 0, "Fehlendes File-Sharing löste ungefragt einen Public-Link-Share aus");

          let clicks = 0;
          let revokes = 0;
          const downloadService = sharingApi.createShareService({
            navigator: {},
            isSecureContext: true,
            File,
            Blob,
            document: { createElement() { return { click() { clicks += 1; }, remove() {} }; }, body: { append() {} } },
            urlApi: { createObjectURL: () => "blob:test", revokeObjectURL() { revokes += 1; } },
            setTimeout(callback) { callback(); }
          });
          const downloadFile = downloadService.createFile("pdf", { name: "Beleg.pdf", type: "application/pdf" });
          const downloadResult = await downloadService.sharePreferred({ files: [downloadFile], url: publicUrl, downloadFile });
          assertEqual(downloadResult.status, "downloaded", "Fehlende Web-Share-API fiel nicht auf Download zurück");
          assertEqual(clicks, 1, "Download wurde nicht genau einmal ausgelöst");
          assertEqual(revokes, 1, "Objekt-URL wurde nicht widerrufen");
        }
      },
      {
        name: "Beleg-, Gutschein- und Gutscheinverkaufs-PDF werden als echte Files vorbereitet",
        run: async () => {
          const voucher = voucherDraftFixture("voucher-share-file", { code: "FRKA-SHAR-0001" });
          const voucherSaleReceipt = voucherSaleReceiptFixture(voucher);
          voucherSaleReceipt.number = "2030-000100";
          const models = [
            documentApi.createReceiptDocumentModel(receiptDocumentFixture(), documentOptions()),
            documentApi.createVoucherDocumentModel(voucher, documentOptions()),
            documentApi.createReceiptDocumentModel(voucherSaleReceipt, { ...documentOptions(), linkedVoucher: voucher })
          ];
          const files = [];
          for (const model of models) {
            const blob = await documentApi.createPdfBlob(model);
            files.push(sharingApi.createFile(blob, { name: model.filename, type: "application/pdf" }));
          }
          assert(files.every(file => file instanceof File && file.type === "application/pdf" && file.size > 4000), "Dokumentausgabe erzeugte kein teilbares PDF-File");
          assertEqual(models[2].type, "receipt", "Gutscheinverkaufsbeleg nahm einen Gutschein-Sonderweg");
          assertEqual(models[2].kind.code, "voucher-sale", "Gutscheinverkaufsbeleg verlor seine Belegart");
        }
      },
      {
        name: "ANDROID-002 bietet PDF- und Export-Fallback ausschließlich als explizite Folgeaktion an",
        run: async () => {
          const [appResponse, viewerResponse] = await Promise.all([
            fetch("../js/app.js", { cache: "no-store" }),
            fetch("../js/public-viewer.js", { cache: "no-store" })
          ]);
          assert(appResponse.ok && viewerResponse.ok, "ANDROID-002-Laufzeitquellen konnten nicht geladen werden");
          const source = await appResponse.text();
          const viewer = await viewerResponse.text();
          const documentStart = source.indexOf("async function handleDocumentOutputAction");
          const documentEnd = source.indexOf("function openPendingPdfWindow", documentStart);
          const documentBlock = source.slice(documentStart, documentEnd);
          const exportStart = source.indexOf('if (event.target.closest("[data-export-share-save]"))');
          const exportEnd = source.indexOf('const catalogView = event.target.closest("[data-catalog-manager-view]")', exportStart);
          const exportBlock = source.slice(exportStart, exportEnd);
          assert(documentBlock.includes('action === "save"') && documentBlock.includes("shareService.downloadFallback(file)"), "Explizite PDF-Speichern-Aktion fehlt");
          assert(documentBlock.includes("shareService.shareFiles([file]") && !documentBlock.includes("shareService.sharePreferred"), "PDF-Share besitzt weiterhin einen automatischen zweiten Ausgabepfad");
          assert(documentBlock.includes('result.status === "cancelled"') && documentBlock.includes('result.status === "fallback-required"'), "PDF-UX trennt Abbruch und notwendigen Fallback nicht");
          assert(exportBlock.includes("showExportShareFallback") && exportBlock.includes("data-export-share-save"), "Exportfehler bietet keinen expliziten Speichern-Fallback");
          assert(exportBlock.includes("downloadExportFile(state.exportResult.packageFile)") && exportBlock.includes("return;"), "Erfolgreiches ZIP-Speichern läuft in eine nachgelagerte Fehlermeldung");
          assert(viewer.includes("sharing.shareFiles([file], metadata)") && viewer.includes("Du kannst das PDF stattdessen speichern"), "Public Viewer besitzt keinen neutralen expliziten PDF-Fallback");
        }
      },
      {
        name: "Mehrere ausgewählte Exportdateien werden nur nach exakter canShare-Prüfung gemeinsam geteilt",
        run: async () => {
          const shared = [];
          const service = sharingApi.createShareService({
            navigator: { canShare: data => data.files?.length === 3, share: async data => { shared.push(data); } },
            isSecureContext: true,
            File,
            Blob
          });
          const files = ["Belege.csv", "Belegpositionen.csv", "Export-Info.txt"].map(name => service.createFile("Inhalt", { name, type: name.endsWith(".csv") ? "text/csv" : "text/plain" }));
          assert(service.canShareFiles(files), "Exakte Mehrfachauswahl wurde abgelehnt");
          await service.shareFiles(files, { title: "FRECKA-Export" });
          assertEqual(shared.length, 1, "Mehrfachauswahl wurde in mehrere Share-Aufrufe aufgeteilt");
          assertDeepEqual(shared[0].files.map(file => file.name), ["Belege.csv", "Belegpositionen.csv", "Export-Info.txt"], "Geteilte Dateiauswahl wurde verändert");
          assert(!service.canShareFiles(files.slice(0, 2)), "Nicht unterstützte Dateikombination wurde als teilbar behauptet");
        }
      },
      {
        name: "Belegprojektion ist rein, unveränderlich und snapshotbasiert",
        run: async () => {
          const receipt = receiptDocumentFixture();
          const before = clone(receipt);
          const model = documentApi.createReceiptDocumentModel(receipt, documentOptions());
          assertDeepEqual(receipt, before, "Dokumentprojektion veränderte den Beleg");
          assert(Object.isFrozen(model) && Object.isFrozen(model.positions) && Object.isFrozen(model.qr.matrix), "Dokumentmodell ist veränderbar");
          assertEqual(model.issuer.displayName, "Teststudio Nord", "Unternehmenssnapshot wurde nicht verwendet");
          assertEqual(model.branding.visibleName, "Snapshot Studio", "Branding-Snapshot wurde nicht verwendet");
        }
      },
      {
        name: "DOCUMENT-002 zeigt abweichende Leistungsorte kompakt und unterdrückt nur eindeutig doppelte Anschriften",
        run: async () => {
          const companyLocation = documentApi.createReceiptDocumentModel(receiptDocumentFixture(), documentOptions());
          assertEqual(companyLocation.serviceLocation, null, "Unternehmensanschrift wurde unnötig als Leistungsort wiederholt");
          assertEqual(companyLocation.issuer.taxNumber, "TEST-100", "Unternehmens-Steuernummer fehlt im Standardfall");
          assertEqual(companyLocation.issuer.taxNumberSource, "company", "Quelle der Unternehmens-Steuernummer ist falsch");

          const externalReceipt = receiptDocumentFixture({
            serviceLocationId: "location-podology",
            serviceLocationSnapshot: {
              id: "location-podology", name: "Studio Beispiel · Podologie", addressMode: "own",
              streetName: "Prüfeninger Straße", houseNumber: "20", street: "Prüfeninger Straße 20",
              zip: "93049", city: "Regensburg", taxNumber: "", effectiveTaxNumber: "TEST-100", taxNumberSource: "company"
            }
          });
          const external = documentApi.createReceiptDocumentModel(externalReceipt, documentOptions());
          assertEqual(external.serviceLocation.name, "Studio Beispiel · Podologie", "Abweichender Leistungsortname fehlt");
          assertEqual(external.serviceLocation.street, "Prüfeninger Straße 20", "Leistungsortstraße ist falsch oder doppelt");
          assertEqual(external.serviceLocation.cityLine, "93049 Regensburg", "Leistungsort fehlt");
          assertEqual(external.issuer.taxNumber, "TEST-100", "Leerer Leistungsort-Fallback verwendet nicht die Unternehmens-Steuernummer");
          const markup = documentViewApi.renderReceipt(external, { interactiveQr: false });
          assert(markup.includes("Leistungsort") && markup.includes("Studio Beispiel · Podologie") && markup.includes("Prüfeninger Straße 20"), "Bildschirmbeleg zeigt den Leistungsort nicht vollständig");
          const pdfText = visiblePdfText(await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(external)));
          assert(pdfText.includes("Leistungsort") && pdfText.includes("Studio Beispiel · Podologie") && pdfText.includes("Prüfeninger Straße 20"), "PDF zeigt den Leistungsort nicht vollständig");

          const measureLocationLayout = width => new Promise((resolve, reject) => {
            const frame = document.createElement("iframe");
            const timeout = window.setTimeout(() => {
              frame.remove();
              reject(new Error(`Leistungsort wurde bei ${width} px nicht rechtzeitig gerendert`));
            }, 8000);
            frame.title = `Beleg-Leistungsort bei ${width} Pixel`;
            frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:760px;border:0;`;
            frame.srcdoc = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="../styles.css"></head><body>${markup}</body></html>`;
            frame.addEventListener("load", () => {
              const root = frame.contentDocument.documentElement;
              const location = frame.contentDocument.querySelector(".receipt-paper-location");
              const paper = frame.contentDocument.querySelector(".receipt-paper");
              const result = {
                clientWidth: root.clientWidth,
                scrollWidth: root.scrollWidth,
                locationWidth: location?.getBoundingClientRect().width || 0,
                paperWidth: paper?.getBoundingClientRect().width || 0
              };
              window.clearTimeout(timeout);
              frame.remove();
              resolve(result);
            }, { once: true });
            document.body.append(frame);
          });
          for (const width of [320, 390]) {
            const layout = await measureLocationLayout(width);
            assert(layout.scrollWidth <= layout.clientWidth, `Leistungsort-Beleg läuft bei ${width} px horizontal über`);
            assert(layout.locationWidth > 0 && layout.locationWidth <= layout.paperWidth, `Leistungsort passt bei ${width} px nicht in den Beleg`);
          }
        }
      },
      {
        name: "DOCUMENT-002 verwendet die gesnapshotte abweichende Steuernummer und bleibt nach Stammdatenänderung unverändert",
        run: async () => {
          const receipt = receiptDocumentFixture({
            serviceLocationId: "location-podology",
            serviceLocationSnapshot: {
              id: "location-podology", name: "Podologie Süd", addressMode: "own", streetName: "Südweg", houseNumber: "7",
              street: "Südweg 7", zip: "93051", city: "Regensburg", taxNumber: "LOCATION-200",
              effectiveTaxNumber: "LOCATION-200", taxNumberSource: "service-location"
            }
          });
          const model = documentApi.createReceiptDocumentModel(receipt, documentOptions());
          assertEqual(model.issuer.taxNumber, "LOCATION-200", "Abweichende Leistungsort-Steuernummer wurde nicht verwendet");
          assertEqual(model.issuer.taxNumberSource, "service-location", "Quelle der abweichenden Steuernummer fehlt");
          receipt.serviceLocationSnapshot.name = "Nachträglich geändert";
          receipt.serviceLocationSnapshot.street = "Anderer Weg 99";
          receipt.serviceLocationSnapshot.effectiveTaxNumber = "CHANGED-300";
          receipt.companySnapshot.taxNumber = "CHANGED-COMPANY";
          assertEqual(model.serviceLocation.name, "Podologie Süd", "Leistungsortname änderte sich nach Projektion rückwirkend");
          assertEqual(model.serviceLocation.street, "Südweg 7", "Leistungsortanschrift änderte sich nach Projektion rückwirkend");
          assertEqual(model.issuer.taxNumber, "LOCATION-200", "Beleg-Steuernummer änderte sich nach Projektion rückwirkend");

          const historical = documentApi.createReceiptDocumentModel(receiptDocumentFixture({ serviceLocationId: null, serviceLocationSnapshot: null }), documentOptions());
          assertEqual(historical.serviceLocation, null, "Altbeleg ohne Leistungsortsnapshot erhielt erfundene Ortsdaten");
          assertEqual(historical.issuer.taxNumber, "TEST-100", "Altbeleg verlor die historische Unternehmens-Steuernummer");
        }
      },
      {
        name: "Beleg ohne Kunde bleibt ohne leere Kundendarstellung",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture({ customer: null, customerSnapshot: null, customerId: null }), documentOptions());
          assertEqual(model.customer, null, "Leerer Kunde wurde als Dokumentkunde angelegt");
        }
      },
      {
        name: "Beleg mit Kunde übernimmt ausschließlich den Kundensnapshot",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture(), documentOptions());
          assertEqual(model.customer.name, "Anna Muster", "Kundenname fehlt");
          assertEqual(model.customer.street, "Altstraße 1", "Kundenanschrift fehlt");
          assertEqual(model.customer.cityLine, "93047 Regensburg", "Kundenort fehlt");
        }
      },
      {
        name: "Rabattbeleg übernimmt gespeicherte Positions- und Summenwerte",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            items: [{ title: "Waschen & Schneiden", quantity: 1, originalUnitPrice: 50, unitPrice: 45, discountTotal: 5, discountLabel: "Treuerabatt", total: 45, netTotal: 37.82, taxAmount: 7.18, taxRate: 19 }],
            originalTotal: 50, discountTotal: 5, netTotal: 37.82, taxTotal: 7.18, total: 45,
            taxGroups: [{ rate: 19, net: 37.82, tax: 7.18, gross: 45 }]
          }), documentOptions());
          assertEqual(model.positions[0].discountCents, 500, "Positionsrabatt wurde neu oder falsch berechnet");
          assertEqual(model.totals.discountCents, 500, "Gesamtrabatt wurde neu oder falsch berechnet");
          assertEqual(model.totals.grossCents, 4500, "Belegsumme wurde verändert");
        }
      },
      {
        name: "Mehrere Steuersätze bleiben getrennte Dokumentzeilen",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            taxGroups: [{ rate: 19, tax: 6.23, net: 32.77, gross: 39 }, { rate: 7, tax: 0.98, net: 14.02, gross: 15 }],
            netTotal: 46.79, taxTotal: 7.21, total: 54
          }), documentOptions());
          assertEqual(model.taxes.length, 2, "Steuergruppen wurden zusammengeführt");
          assertEqual(model.taxes[0].taxCents, 623, "19-Prozent-Steuerwert wurde verändert");
          assertEqual(model.taxes[1].taxCents, 98, "7-Prozent-Steuerwert wurde verändert");
        }
      },
      {
        name: "Offene Zahlung bleibt fachlich von bezahltem Beleg getrennt",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture({ paymentStatus: "open", paymentMethod: null, payment: null }), documentOptions());
          assertEqual(model.paymentStatus, "open", "Offener Zahlungsstatus ging verloren");
          assertEqual(model.paymentStatusLabel, "Offen", "Offene Zahlung ist falsch beschriftet");
        }
      },
      {
        name: "Gutscheinzahlung und Restzahlung bleiben getrennt im Belegmodell",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            total: 130,
            voucherPayment: { reference: "vch_existing", code: "FRKA-EXST-0001", amount: 100, balanceAfter: 0 },
            remainderPayment: { method: "Bar", amount: 30 },
            paymentMethod: "Gutschein + Bar"
          }), documentOptions());
          assertEqual(model.voucherPayment.amountCents, 10000, "Gutscheinbetrag ist falsch");
          assertEqual(model.remainderPayment.amountCents, 3000, "Restzahlung ist falsch");
          assertEqual(model.remainderPayment.method, "Bar", "Restzahlungsart ist falsch");
        }
      },
      {
        name: "Storno und Gutschrift behalten negative Beträge und Korrekturbezug",
        run: async () => {
          const correction = receiptDocumentFixture({
            id: "receipt-credit-document", number: "2030-000100", type: "credit", status: "credited", reference: "2030-000099",
            brandingSnapshot: { logoMode: "company", visibleName: "", logo: { assetId: "company-logo", source: "company", label: "Unternehmenslogo" } },
            items: [{ title: "Gutschrift Testhaarschnitt", quantity: 1, originalUnitPrice: -39, unitPrice: -39, total: -39, netTotal: -32.77, taxAmount: -6.23, taxRate: 19 }],
            originalTotal: -39, netTotal: -32.77, taxTotal: -6.23, total: -39,
            taxGroups: [{ rate: 19, net: -32.77, tax: -6.23, gross: -39 }]
          });
          const credit = documentApi.createReceiptDocumentModel(correction, documentOptions());
          const cancellation = documentApi.createReceiptDocumentModel({ ...correction, id: "receipt-cancel-document", number: "2030-000101", type: "cancellation", status: "cancelled" }, documentOptions());
          assertEqual(credit.kind.label, "Gutschrift", "Gutschriftbelegart fehlt");
          assertEqual(cancellation.kind.label, "Stornobeleg", "Stornobelegart fehlt");
          assertEqual(credit.totals.grossCents, -3900, "Negativer Korrekturbetrag wurde umgedeutet");
          assertEqual(credit.correctionReference, "2030-000099", "Korrekturbezug fehlt");
          assert((await documentApi.createPdfBytes(credit)).length > 4000, "Gutschrift-PDF mit Logo wurde nicht erzeugt");
          assert((await documentApi.createPdfBytes(cancellation)).length > 4000, "Storno-PDF mit Logo wurde nicht erzeugt");
        }
      },
      {
        name: "Gutscheinverkaufsbeleg bleibt eigener Belegtyp ohne Steuerneuberechnung",
        run: async () => {
          const voucher = voucherDraftFixture("voucher-document-sale", { reference: "vch_document_sale", code: "FRKA-DOCU-0001" });
          const receipt = { ...voucherSaleReceiptFixture(voucher), number: "2030-000102" };
          receipt.brandingSnapshot = { logoMode: "company", visibleName: "", logo: { assetId: "company-logo", source: "company", label: "Unternehmenslogo" } };
          const model = documentApi.createReceiptDocumentModel(receipt, { ...documentOptions(), linkedVoucher: voucher });
          assertEqual(model.kind.code, "voucher-sale", "Gutscheinverkauf wurde normalem Beleg gleichgesetzt");
          assertEqual(model.taxes.length, 0, "Gutscheinverkauf erhielt erfundene Steuerzeilen");
          assertEqual(model.linkedVoucher.code, "FRKA-DOCU-0001", "Verknüpfter Gutscheincode fehlt");
          assert((await documentApi.createPdfBytes(model)).length > 4000, "Gutscheinverkaufsbeleg-PDF mit Logo wurde nicht erzeugt");
        }
      },
      {
        name: "Gutscheindokument enthält Aussteller, Einlöseort und unveränderliche Werte",
        run: async () => {
          const voucher = voucherDraftFixture("voucher-document");
          const model = documentApi.createVoucherDocumentModel(voucher, documentOptions());
          assertEqual(model.issuer.displayName, "Teststudio Nord", "Gutscheinaussteller fehlt");
          assertEqual(model.redemptionLocation.name, "Hauptstudio", "Einlöseort fehlt");
          assertEqual(model.issuedValueCents, 10000, "Ursprungswert ist falsch");
          assertEqual(model.currentValueCents, 10000, "Restwert ist falsch");
          assertEqual(model.saleReceipt.number, "", "Verkaufsbeleg wurde erfunden");
        }
      },
      {
        name: "Teil- und Volleinlösung erscheinen korrekt im Gutscheindokument",
        run: async () => {
          const partial = documentApi.createVoucherDocumentModel(voucherDraftFixture("voucher-partial-document", { currentValue: 35 }), documentOptions());
          const redeemed = documentApi.createVoucherDocumentModel(voucherDraftFixture("voucher-redeemed-document", { currentValue: 0 }), documentOptions());
          assertEqual(partial.statusLabel, "Teilweise eingelöst", "Teilstatus fehlt");
          assertEqual(partial.currentValueCents, 3500, "Teilrestwert ist falsch");
          assertEqual(redeemed.statusLabel, "Vollständig eingelöst", "Vollstatus fehlt");
          assertEqual(redeemed.currentValueCents, 0, "Voll eingelöster Gutschein hat Restwert");
        }
      },
      {
        name: "Bildschirmmodell und PDF verwenden exakt denselben Beleg-QR-Link",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture(), documentOptions());
          assertEqual(model.qr.appLink, qrApi.buildAppLink("receipt", model.id, documentOptions().baseUrl), "Beleg-QR-Link weicht vom QR-Service ab");
          assertDeepEqual(model.qr.matrix, qrApi.create("receipt", model.id, { baseUrl: documentOptions().baseUrl }).matrix, "Beleg-QR-Matrix weicht vom QR-Service ab");
        }
      },
      {
        name: "Bildschirmmodell und PDF verwenden exakt denselben Gutschein-QR-Link",
        run: async () => {
          const model = documentApi.createVoucherDocumentModel(voucherDraftFixture("voucher-qr-document"), documentOptions());
          assertEqual(model.qr.appLink, qrApi.buildAppLink("voucher", model.reference, documentOptions().baseUrl), "Gutschein-QR-Link weicht vom QR-Service ab");
          assertDeepEqual(model.qr.matrix, qrApi.create("voucher", model.reference, { baseUrl: documentOptions().baseUrl }).matrix, "Gutschein-QR-Matrix weicht vom QR-Service ab");
        }
      },
      {
        name: "Dokumentdatum ist deutsch und enthält keinen ISO-Zeitstempel",
        run: async () => {
          const receipt = documentApi.createReceiptDocumentModel(receiptDocumentFixture({ date: "", time: "", completedAt: "2030-01-05T12:34:56.789Z" }), documentOptions());
          const voucher = documentApi.createVoucherDocumentModel(voucherDraftFixture("voucher-date-document", { soldAt: "", soldTime: "", soldAtIso: "2030-01-05T12:34:56.789Z" }), documentOptions());
          [receipt.dateTime, voucher.soldAt].forEach(value => {
            assert(/^\d{2}\.\d{2}\.\d{4} • \d{2}:\d{2}$/u.test(value), `Deutsches Dokumentdatum fehlt: ${value}`);
            assert(!/T|Z$|\d{2}:\d{2}:\d{2}|\.\d{3}(?:Z|$)/u.test(value), `ISO-Bestandteil sichtbar: ${value}`);
          });
        }
      },
      {
        name: "Unternehmerdarstellung und Branding-Priorität werden im Modell vereinheitlicht",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            companySnapshot: { name: "", owner: "Alex Beispiel", street: "Testweg 1", zip: "12345", city: "Teststadt" },
            brandingSnapshot: { logoMode: "custom", visibleName: "Salon Licht", logo: { assetId: "business-logo-hair", source: "business-area", label: "Bereichslogo", simulated: false } }
          }), documentOptions());
          assertEqual(model.issuer.name, "", "Leere Geschäftsbezeichnung wurde ausgegeben");
          assertEqual(model.issuer.owner, "Alex Beispiel", "Pflichtangabe Unternehmer fehlt");
          assertEqual(model.branding.visibleName, "Salon Licht", "Sichtbare Geschäftsbezeichnung fehlt");
          assertEqual(model.branding.logo.initials, "GB", "Geschäftsbereichslogo verlor seine Priorität");
          assertEqual(model.branding.logo.image?.mimeType, "image/jpeg", "Geschäftsbereichslogo wurde nicht aus dem Asset-Register aufgelöst");
          const companyFallback = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            brandingSnapshot: { logoMode: "company", visibleName: "Salon Licht", logo: { assetId: "company-logo", source: "company", label: "Unternehmenslogo", simulated: false } }
          }), documentOptions());
          assertEqual(companyFallback.branding.logo.initials, "UN", "Fallback auf das Unternehmenslogo fehlt");
          assertEqual(companyFallback.branding.logo.image?.mimeType, "image/png", "Unternehmenslogo wurde nicht aus dem Asset-Register aufgelöst");
          const withoutLogo = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            brandingSnapshot: { logoMode: "none", visibleName: "Salon Licht", logo: { assetId: "stale-logo", source: "business-area" } }
          }), documentOptions());
          assertEqual(withoutLogo.branding.logo, null, "Logo-Modus ‚kein Logo‘ ließ ein altes Logo sichtbar");
          const missingAsset = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            brandingSnapshot: { logoMode: "custom", visibleName: "Salon Licht", logo: { assetId: "missing-logo", source: "business-area", label: "Bereichslogo" } }
          }), documentOptions());
          assertEqual(missingAsset.branding.logo.image, null, "Fehlendes Logoasset wurde als Bild ausgegeben");
          assert(!documentViewApi.renderReceipt(missingAsset, { interactiveQr: false }).includes("<img"), "Fehlendes Logoasset erzeugt ein defektes Bild in der internen Ansicht");
          assert(documentViewApi.renderReceipt(model, { interactiveQr: false }).includes("<img"), "Aufgelöstes Logo fehlt in der internen Dokumentansicht");
        }
      },
      {
        name: "Beleg-PDF wird lokal als echtes PDF mit Metadaten erzeugt",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture(), documentOptions());
          const bytes = await documentApi.createPdfBytes(model);
          assert(pdfHeader(bytes).startsWith("%PDF-"), "Belegausgabe ist kein PDF");
          assert(bytes.length > 4000, "Beleg-PDF ist unerwartet klein");
          const parsed = await globalThis.PDFLib.PDFDocument.load(bytes);
          assertEqual(parsed.getTitle(), `FRECKA Beleg ${model.number}`, "PDF-Titel ist falsch");
          assertEqual(parsed.getPageCount(), 1, "Normaler Beleg wurde unnötig auf mehrere Seiten verteilt");
        }
      },
      {
        name: "PNG- und JPEG-Logoassets erscheinen proportional in interner Ansicht und PDF",
        run: async () => {
          const documentsResponse = await fetch("../js/documents.js", { cache: "no-store" });
          const documentsSource = await documentsResponse.text();
          const imageCount = pdf => [...pdf.context.enumerateIndirectObjects()].filter(([, object]) => (
            (object?.dict?.get?.(globalThis.PDFLib.PDFName.of("Subtype"))
              || object?.get?.(globalThis.PDFLib.PDFName.of("Subtype")))?.toString() === "/Image"
          )).length;
          const receipt = receiptDocumentFixture({
            brandingSnapshot: { logoMode: "company", visibleName: "", logo: { assetId: "company-logo", source: "company", label: "Unternehmenslogo" } }
          });
          const receiptModel = documentApi.createReceiptDocumentModel(receipt, documentOptions());
          const receiptMarkup = documentViewApi.renderReceipt(receiptModel, { interactiveQr: false });
          assert(receiptMarkup.includes(`src="data:image/png;base64,`), "PNG fehlt in der internen Belegansicht");
          assert(receiptMarkup.includes("document-brand-logo has-image"), "Echtes Bildlogo besitzt keine gezielte Layout-Kennzeichnung");
          const receiptPdf = await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(receiptModel));
          assert(imageCount(receiptPdf) > 0, "PNG wurde nicht in das Beleg-PDF eingebettet");

          const voucher = voucherDraftFixture("voucher-logo-pdf");
          voucher.contextSnapshot.branding = { logoMode: "custom", visibleName: "", logo: { assetId: "business-logo-hair", source: "business-area", label: "Geschäftsbereichslogo" } };
          const voucherModel = documentApi.createVoucherDocumentModel(voucher, documentOptions());
          const voucherMarkup = documentViewApi.renderVoucher(voucherModel, { interactiveQr: false });
          assert(voucherMarkup.includes(`src="data:image/jpeg;base64,`), "JPEG fehlt in der internen Gutscheinansicht");
          const voucherPdf = await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(voucherModel));
          assert(imageCount(voucherPdf) > 0, "JPEG wurde nicht in das Gutschein-PDF eingebettet");

          const measureImageLogoLayout = (markup, width) => new Promise((resolve, reject) => {
            const frame = document.createElement("iframe");
            const timeout = window.setTimeout(() => {
              frame.remove();
              reject(new Error(`Dokumentansicht wurde bei ${width} px nicht rechtzeitig gerendert`));
            }, 8000);
            frame.title = `Dokument mit Bildlogo bei ${width} Pixel`;
            frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:900px;border:0;`;
            frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../styles.css"><style>body{margin:0;padding:8px;background:#eef3f1}</style></head><body>${markup}</body></html>`;
            frame.addEventListener("load", () => window.requestAnimationFrame(() => {
              try {
                const contentDocument = frame.contentDocument;
                const documentElement = contentDocument.documentElement;
                const logo = contentDocument.querySelector(".document-brand-logo.has-image");
                const following = logo?.nextElementSibling;
                if (!logo || !following) throw new Error("Bildlogo oder Folgeblock fehlt");
                const gap = following.getBoundingClientRect().top - logo.getBoundingClientRect().bottom;
                const result = {
                  viewportWidth: frame.contentWindow.innerWidth,
                  scrollWidth: documentElement.scrollWidth,
                  clientWidth: documentElement.clientWidth,
                  marginBottom: Number.parseFloat(frame.contentWindow.getComputedStyle(logo).marginBottom),
                  gap
                };
                window.clearTimeout(timeout);
                frame.remove();
                resolve(result);
              } catch (error) {
                window.clearTimeout(timeout);
                frame.remove();
                reject(error);
              }
            }), { once: true });
            document.body.append(frame);
          });
          for (const width of [320, 390]) {
            for (const markup of [receiptMarkup, voucherMarkup]) {
              const layout = await measureImageLogoLayout(markup, width);
              assertEqual(layout.viewportWidth, width, `Falscher Dokument-Viewport bei ${width} px`);
              assert(layout.scrollWidth <= layout.clientWidth, `Dokument erzeugt horizontalen Überlauf bei ${width} px`);
              assertEqual(layout.marginBottom, 10, `Bildlogo-Abstand ist bei ${width} px nicht gezielt gesetzt`);
              assert(layout.gap >= 10 && layout.gap <= 20, `Optischer Bildlogo-Abstand ist bei ${width} px nicht klein und sichtbar: ${layout.gap}px`);
            }
          }

          const textFallback = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            brandingSnapshot: { logoMode: "company", visibleName: "", logo: { assetId: "missing-logo", source: "company", label: "Unternehmenslogo" } }
          }), documentOptions());
          const textFallbackMarkup = documentViewApi.renderReceipt(textFallback, { interactiveQr: false });
          assert(textFallbackMarkup.includes("document-brand-logo") && !textFallbackMarkup.includes("document-brand-logo has-image"), "Textfallback erhielt fälschlich den Bildlogo-Abstand");
          const textFallbackPdf = await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(textFallback));
          assertEqual(imageCount(textFallbackPdf), 0, "Textfallback erzeugte fälschlich ein PDF-Bildlogo");
          assertEqual(textFallbackPdf.getPageCount(), 1, "Textfallback destabilisiert den PDF-Seitenumbruch");
          const noLogo = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            brandingSnapshot: { logoMode: "none", visibleName: "", logo: null }
          }), documentOptions());
          assert(!documentViewApi.renderReceipt(noLogo, { interactiveQr: false }).includes("document-brand-logo"), "Kein-Logo-Modus erhielt fälschlich einen Logoabstand");
          const noLogoPdf = await globalThis.PDFLib.PDFDocument.load(await documentApi.createPdfBytes(noLogo));
          assertEqual(imageCount(noLogoPdf), 0, "Kein-Logo-Modus erzeugte fälschlich ein PDF-Bildlogo");
          assertEqual(noLogoPdf.getPageCount(), 1, "Kein-Logo-Modus destabilisiert den PDF-Seitenumbruch");
          assert(documentsSource.includes("return y - height - PDF_IMAGE_LOGO_TEXT_GAP") && documentsSource.includes("const PDF_IMAGE_LOGO_TEXT_GAP = 14"), "PDF-Bildlogo-Abstand verwendet nicht die tatsächliche Bildunterkante");
          assert(documentsSource.includes("return y - maxHeight - 8"), "PDF-Textfallback wurde unerwartet verändert");

          const wide = documentApi.fitLogoDimensions(1200, 300, 124, 46);
          const tall = documentApi.fitLogoDimensions(200, 900, 124, 46);
          assert(Math.abs(wide.width / wide.height - 4) < 0.0001, "Breites Logo wurde verzerrt");
          assert(Math.abs(tall.width / tall.height - (200 / 900)) < 0.0001, "Hohes Logo wurde verzerrt");
          assert(wide.width <= 124 && wide.height <= 46 && tall.width <= 124 && tall.height <= 46, "Logo überschreitet den definierten PDF-Headerbereich");
        }
      },
      {
        name: "Gutschein-PDF wird lokal als echtes PDF mit stabiler Dateibenennung erzeugt",
        run: async () => {
          const model = documentApi.createVoucherDocumentModel(voucherDraftFixture("voucher-pdf-document", { code: "FRKA-ÄNNE-0001" }), documentOptions());
          const bytes = await documentApi.createPdfBytes(model);
          assert(pdfHeader(bytes).startsWith("%PDF-"), "Gutscheinausgabe ist kein PDF");
          assertEqual(model.filename, "FRECKA-Gutschein-FRKA-ANNE-0001.pdf", "Gutschein-Dateiname ist nicht stabil oder dateisystemsicher");
          const parsed = await globalThis.PDFLib.PDFDocument.load(bytes);
          assertEqual(parsed.getPageCount(), 1, "Gutschein-PDF passt nicht auf eine Seite");
        }
      },
      {
        name: "Langer Beleg wird vollständig auf mehrere schmale Seiten umgebrochen",
        run: async () => {
          const items = Array.from({ length: 35 }, (_, index) => ({
            id: `long-${index}`, title: `Ausführliche Leistung mit Umlaut ÄÖÜ Nummer ${index + 1}`, quantity: 1,
            originalUnitPrice: 10, unitPrice: 10, total: 10, netTotal: 8.4, taxAmount: 1.6, taxRate: 19
          }));
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            items,
            total: 350,
            originalTotal: 350,
            netTotal: 294,
            taxTotal: 56,
            taxGroups: [{ rate: 19, net: 294, tax: 56, gross: 350 }],
            brandingSnapshot: { logoMode: "company", visibleName: "Sehr lange sichtbare Geschäftsbezeichnung für den mehrseitigen Dokumenttest", logo: { assetId: "company-logo", source: "company", label: "Unternehmenslogo" } }
          }), documentOptions());
          const bytes = await documentApi.createPdfBytes(model);
          const parsed = await globalThis.PDFLib.PDFDocument.load(bytes);
          assert(parsed.getPageCount() > 1, "Langer Beleg wurde abgeschnitten statt umgebrochen");
        }
      },
      {
        name: "PDF-Blob trägt den korrekten Dateityp und enthält keine persistierten Bilddaten",
        run: async () => {
          const model = documentApi.createReceiptDocumentModel(receiptDocumentFixture(), documentOptions());
          const blob = await documentApi.createPdfBlob(model);
          assertEqual(blob.type, "application/pdf", "PDF-Blob besitzt falschen MIME-Type");
          assert(blob.size > 4000, "PDF-Blob ist leer");
          assert(!["png", "dataUrl", "qrImage"].some(key => Object.prototype.hasOwnProperty.call(model.qr, key)), "QR-Bilddaten gelangten ins Dokumentmodell");
        }
      },
      {
        name: "Ungültige Dokumentdaten liefern klare Fehler statt leerer PDFs",
        run: async () => {
          assertThrows(() => documentApi.createReceiptDocumentModel({}, documentOptions()), "DOCUMENT_RECEIPT_INVALID", "Beleg ohne Referenz");
          assertThrows(() => documentApi.createVoucherDocumentModel({ reference: "vch_invalid", code: "FRKA-TEST", issuedValue: 50, currentValue: 60, contextSnapshot: { company: { owner: "Test" } } }, documentOptions()), "DOCUMENT_VOUCHER_VALUE_INVALID", "Ungültiger Gutscheinwert");
          assertThrows(() => documentApi.createVoucherDocumentModel({ reference: "vch_without_location", code: "FRKA-ORT-0001", issuedValue: 50, currentValue: 50, contextSnapshot: { company: { owner: "Test" } } }, documentOptions()), "DOCUMENT_LOCATION_INVALID", "Gutschein ohne Einlöseort");
          await assertRejects(() => documentApi.createPdfBytes({ documentVersion: "falsch", type: "receipt" }), "DOCUMENT_MODEL_VERSION_INVALID", "Falsche Dokumentversion");
        }
      },
      {
        name: "Bereits projizierte Dokumente ändern sich nicht durch spätere Stammdatenänderungen",
        run: async () => {
          const receipt = receiptDocumentFixture({
            serviceLocationSnapshot: { id: "location-snapshot", name: "Historischer Ort", addressMode: "own", street: "Altweg 4", zip: "93047", city: "Regensburg", effectiveTaxNumber: "ALT-TAX", taxNumberSource: "service-location" }
          });
          const model = documentApi.createReceiptDocumentModel(receipt, documentOptions());
          receipt.companySnapshot.name = "Nachträglich geändert";
          receipt.customerSnapshot.name = "Andere Person";
          receipt.serviceLocationSnapshot.name = "Anderer Ort";
          receipt.brandingSnapshot = { logoMode: "company", logo: { assetId: "new-logo", source: "company" } };
          assertEqual(model.issuer.displayName, "Teststudio Nord", "Dokumentmodell änderte den Aussteller rückwirkend");
          assertEqual(model.issuer.taxNumber, "ALT-TAX", "Dokumentmodell änderte die effektive Steuernummer rückwirkend");
          assertEqual(model.customer.name, "Anna Muster", "Dokumentmodell änderte den Kunden rückwirkend");
          assert(!JSON.stringify(model).includes("Anderer Ort"), "Dokumentmodell änderte den Leistungsort rückwirkend");
          assert(!JSON.stringify(model).includes("new-logo"), "Dokumentmodell änderte das Logo rückwirkend");
        }
      },
      {
        name: "Historische Belege behalten ihre Logo-Version nach Ersetzen und Entfernen",
        run: async () => {
          const logoV1 = logoAssetFixture();
          const logoV2Source = companyLogoFixture({
            id: "company-logo-v2",
            name: "Unternehmenslogo-v2.png",
            size: atob(alternatePngBase64).length,
            dataUrl: `data:image/png;base64,${alternatePngBase64}`,
            updatedAt: "2030-02-01T10:00:00.000Z"
          });
          const assets = [logoV1, logoAssetFixture(logoV2Source)];
          const options = documentOptions(assets);
          const receiptA = receiptDocumentFixture({
            id: "receipt-logo-history-a",
            number: "2030-000201",
            brandingSnapshot: { logoMode: "company", logo: { assetId: "company-logo", source: "company", label: "Unternehmenslogo" } }
          });
          const modelA = documentApi.createReceiptDocumentModel(receiptA, options);
          const receiptB = receiptDocumentFixture({
            id: "receipt-logo-history-b",
            number: "2030-000202",
            brandingSnapshot: { logoMode: "company", logo: { assetId: "company-logo-v2", source: "company", label: "Unternehmenslogo" } }
          });
          const modelB = documentApi.createReceiptDocumentModel(receiptB, options);
          assertEqual(modelA.branding.logo.image.dataUrl, logoV1.dataUrl, "Beleg A verlor Logo-Version 1 nach dem Ersetzen");
          assertEqual(modelB.branding.logo.image.dataUrl, logoV2Source.dataUrl, "Beleg B erhielt nicht Logo-Version 2");
          assert(modelA.branding.logo.image.dataUrl !== modelB.branding.logo.image.dataUrl, "Zwei Belegversionen zeigen dasselbe Logoasset");

          const afterActiveRemoval = documentApi.createReceiptDocumentModel(receiptA, options);
          const fallbackReceipt = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            id: "receipt-logo-history-c",
            number: "2030-000203",
            brandingSnapshot: { logoMode: "company", logo: null }
          }), options);
          assertEqual(afterActiveRemoval.branding.logo.image.dataUrl, logoV1.dataUrl, "Entfernen der aktiven Zuordnung änderte Beleg A");
          assertEqual(fallbackReceipt.branding.logo, null, "Neuer Beleg nach Logoentfernung erhielt ein historisches Asset");
        }
      },
      {
        name: "Unternehmensdarstellung trennt optionale Geschäftsbezeichnung und verpflichtenden Unternehmer",
        run: async () => {
          assertEqual(typeof api.companyIdentity, "function", "Zentrale Unternehmensdarstellung fehlt");
          assertDeepEqual(api.companyIdentity({ name: "Studio Nord", owner: "Alex Beispiel" }), {
            name: "Studio Nord", owner: "Alex Beispiel", displayName: "Studio Nord"
          }, "Geschäftsbezeichnung und Unternehmer wurden nicht getrennt");
          assertDeepEqual(api.companyIdentity({ name: "", owner: "Alex Beispiel" }), {
            name: "", owner: "Alex Beispiel", displayName: "Alex Beispiel"
          }, "Unternehmer ohne Geschäftsbezeichnung wird nicht allein dargestellt");
          assertDeepEqual(api.companyIdentity({ name: "Alex Beispiel", owner: "alex beispiel" }), {
            name: "", owner: "alex beispiel", displayName: "alex beispiel"
          }, "Doppelte Unternehmensdarstellung wurde nicht entfernt");
        }
      },
      {
        name: "Settings-Snapshot erlaubt leere Geschäftsbezeichnung und repariert fehlenden Unternehmer",
        run: async () => {
          const runtime = runtimeFixture();
          runtime.company.name = "";
          runtime.company.owner = "Solo Unternehmerin";
          const snapshot = api.snapshotSettings(runtime, "started", "test-company-identity");
          assertEqual(snapshot.company.name, "", "Optionale Geschäftsbezeichnung wurde künstlich befüllt");
          assertEqual(snapshot.company.owner, "Solo Unternehmerin", "Verpflichtender Unternehmer fehlt im Snapshot");

          const defaults = recordFixture("test-company-legacy");
          const legacy = clone(defaults);
          legacy.company.name = "Legacy Unternehmer";
          legacy.company.owner = "";
          const normalized = api.normalizeSettingsRecord(legacy, defaults, "test-company-legacy");
          assertEqual(normalized.record.company.name, "", "Legacy-Name wurde doppelt als Geschäftsbezeichnung behalten");
          assertEqual(normalized.record.company.owner, "Legacy Unternehmer", "Fehlender Legacy-Unternehmer wurde nicht sicher übernommen");
          assert(normalized.repairs.includes("COMPANY_OWNER_REPAIRED"), "Migration des verpflichtenden Unternehmers wurde nicht ausgewiesen");

          const legacyReceipt = receiptDraftFixture("receipt-company-legacy", {
            number: "2030-009999",
            companySnapshot: { name: "Historischer Unternehmer", street: "Altweg 1", zip: "12345", city: "Altstadt" }
          });
          const receiptSnapshot = api.snapshotReceipts({ receipts: [legacyReceipt] }, "test-company-legacy").receipts[0].companySnapshot;
          assertEqual(receiptSnapshot.name, "", "Legacy-Belegsnapshot zeigt den Unternehmer doppelt");
          assertEqual(receiptSnapshot.owner, "Historischer Unternehmer", "Legacy-Belegsnapshot verlor den Unternehmer");
        }
      },
      {
        name: "SETTINGS-001 nutzt eine zentrale Unternehmensseite mit validiertem lokalen Logo",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für SETTINGS-001 konnte nicht geladen werden");
          const source = await response.text();
          const renderStart = source.indexOf("function renderCompanySettings()");
          const renderEnd = source.indexOf("function renderServiceLocationSettings()", renderStart);
          const applyStart = source.indexOf("function normalizeCompanyWebsite(value)");
          const applyEnd = source.indexOf("function applyServiceLocationForm", applyStart);
          const snapshotStart = source.indexOf("function companyContextSnapshot()");
          const snapshotEnd = source.indexOf("function serviceLocationAvailable", snapshotStart);
          const logoStart = source.indexOf("function companyLogoCardMarkup()");
          const logoEnd = source.indexOf("function showCompanySettingsNotice", logoStart);
          const renderSource = source.slice(renderStart, renderEnd);
          const applySource = source.slice(applyStart, applyEnd);
          const snapshotSource = source.slice(snapshotStart, snapshotEnd);
          const logoSource = source.slice(logoStart, logoEnd);
          assert(source.includes('{ id: "settings-company", icon: "▣", title: "Unternehmen"'), "Einstellungsbereich Unternehmen fehlt");
          ["name", "owner", "contactPerson", "street", "houseNumber", "zip", "city", "country", "phone", "email", "website", "taxNumber", "vatId"].forEach(field => {
            assert(renderSource.includes(`name="${field}"`), `Unternehmensfeld fehlt: ${field}`);
          });
          assert(renderSource.includes("Geschäftsbezeichnung (Firmenname)") && renderSource.includes("Unternehmer/in"), "Geschäftsbezeichnung und rechtliche Person sind nicht getrennt");
          assert(renderSource.includes("Bestehende kombinierte Straßenangabe erkannt"), "Verlustfreie Legacy-Adressbehandlung ist nicht erklärt");
          assert(applySource.includes("legacyCombinedStreetUnchanged"), "Historische kombinierte Straße wird nicht geschützt");
          assert(applySource.includes("new URL(") && applySource.includes("https://${submitted}"), "Website wird nicht zentral normalisiert");
          assert(applySource.includes("candidate.email") && applySource.includes("gültige E-Mail-Adresse"), "E-Mail-Validierung fehlt");
          assert(applySource.includes("if (!changed)") && applySource.includes("updatedAt: new Date().toISOString()"), "company.updatedAt ist nicht an tatsächliche Änderungen gebunden");
          assert(logoSource.includes('accept="image/png,image/jpeg,.png,.jpg,.jpeg"'), "Logoauswahl ist nicht auf PNG/JPEG begrenzt");
          assert(!logoSource.includes(".svg") && !logoSource.includes("image/svg"), "Logoauswahl lässt SVG zu");
          assert(source.includes("companyLogoMaxBytes || 1024 * 1024"), "1-MB-Grenze des Logos fehlt");
          assert(logoSource.includes("data-company-logo-select") && source.includes("selectButton?.addEventListener(\"click\", () => input?.click())"), "iOS-robuste explizite Logoauswahl fehlt");
          assert(source.includes("await persistCurrentSettings()") && source.includes("async function saveCompanyLogo"), "Logo verwendet nicht den zentralen Settings-Writer");
          assert(source.includes("persistence.registerLogoAsset(data.logoAssets, nextLogo)"), "Logo wird nicht über das zentrale Asset-Register versioniert");
          assert(source.includes("persistence?.resolveLogoAsset?.(assetId, data.logoAssets)"), "Zentraler Logoasset-Resolver fehlt in der App");
          assert(!snapshotSource.includes("dataUrl"), "Echte Logo-Bilddaten werden in Geschäftsvorgang-Snapshots kopiert");
          assert(source.includes("company: { ...data.company, street: companyStreetLine(data.company)"), "PDF-/Beleg-Fallback kombiniert getrennte Adressfelder nicht verlustfrei");
          assert(source.includes("async function saveBusinessAreaLogo") && source.includes("data-business-logo-input"), "Persistenter Geschäftsbereichslogo-Upload fehlt");
          assert(!source.includes("business-logo-simulation"), "Alte Geschäftsbereichslogo-Simulation ist noch aktiv");
        }
      },
      {
        name: "DOCUMENT-002 ergänzt eine optionale Leistungsort-Steuernummer ohne Parallelmodell",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für DOCUMENT-002 konnte nicht geladen werden");
          const source = await response.text();
          const snapshotStart = source.indexOf("function serviceLocationContextSnapshot");
          const snapshotEnd = source.indexOf("function businessAreaContextSnapshot", snapshotStart);
          const applyStart = source.indexOf("function applyServiceLocationForm");
          const applyEnd = source.indexOf("function applyBusinessAreaForm", applyStart);
          const editorStart = source.indexOf("function renderServiceLocationEditor");
          const editorEnd = source.indexOf("function renderOperatingSettings", editorStart);
          const snapshotSource = source.slice(snapshotStart, snapshotEnd);
          const applySource = source.slice(applyStart, applyEnd);
          const editorSource = source.slice(editorStart, editorEnd);
          assert(editorSource.includes("Abweichende Steuernummer") && editorSource.includes("Leer lassen, wenn die Steuernummer des Unternehmens gilt."), "Optionales Steuernummernfeld oder Hilfetext fehlt");
          assert(editorSource.includes('name="taxNumber"') && editorSource.includes('maxlength="50"'), "Steuernummernfeld ist nicht begrenzt");
          assert(applySource.includes('formData.has("taxNumber")') && applySource.includes("location.taxNumber.length > 50"), "Steuernummer wird nicht verlustfrei validiert und übernommen");
          assert(snapshotSource.includes("effectiveTaxNumber") && snapshotSource.includes('taxNumberSource: locationTaxNumber ? "service-location" : "company"'), "Effektive Beleg-Steuernummer wird nicht im Leistungsortsnapshot fixiert");
          assert(!editorSource.includes("Mandant") && !editorSource.includes("Unternehmensprofil"), "Leistungsorteditor behauptet eine zweite Unternehmensidentität");
        }
      },
      {
        name: "SETTINGS-002 bündelt bestehende betriebliche Vorgaben ohne Parallelmodell",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für SETTINGS-002 konnte nicht geladen werden");
          const source = await response.text();
          const menuStart = source.indexOf("const settingsSections = [");
          const menuEnd = source.indexOf("const setupSteps", menuStart);
          const renderStart = source.indexOf("function renderOperatingSettings()");
          const renderEnd = source.indexOf("function renderBusinessAreaSettings()", renderStart);
          const submitStart = source.indexOf('const operatingSettingsForm = event.target.closest("#operatingSettingsForm")');
          const submitEnd = source.indexOf('const businessAreaSettingsForm = event.target.closest("#businessAreaSettingsForm")', submitStart);
          const setupStart = source.indexOf("function setupStepContent()");
          const setupEnd = source.indexOf("function attachSetupStepBehavior()", setupStart);
          const menuSource = source.slice(menuStart, menuEnd);
          const renderSource = source.slice(renderStart, renderEnd);
          const submitSource = source.slice(submitStart, submitEnd);
          const setupSource = source.slice(setupStart, setupEnd);
          assert(menuSource.includes('{ id: "settings-operations", icon: "%", title: "Betrieb"'), "Einstellungsbereich Betrieb fehlt");
          assert(!menuSource.includes('{ id: "settings-taxes"') && !menuSource.includes('{ id: "settings-payments"'), "Alte parallele Menüeinträge blieben sichtbar");
          assert(renderSource.includes('id="operatingSettingsForm"'), "Zentrales Betriebsformular fehlt");
          ["taxStatus", "activeTaxRate", "defaultTaxRate", "defaultBusinessArea", "footerText", "thankYouText"].forEach(field => {
            assert(renderSource.includes(`name="${field}"`), `Betriebliche Einstellung fehlt: ${field}`);
          });
          assert(renderSource.includes("Währung</span><strong>EUR") && !renderSource.includes('name="currency"'), "EUR ist nicht eindeutig schreibgeschützt");
          assert(renderSource.includes("data-payment-toggle") && renderSource.includes("data-payment-move"), "Bestehende Zahlungsartensteuerung wurde nicht wiederverwendet");
          assert(!renderSource.includes('name="yearPrefix"') && !renderSource.includes('name="nextNumber"'), "Produktiver Nummernkreis ist weiterhin frei bearbeitbar");
          assert(renderSource.includes("ST-${escapeHtml(receiptSettings.yearPrefix)}-000101") && renderSource.includes("GS-${escapeHtml(receiptSettings.yearPrefix)}-000101"), "Getrennte Nummernkreise werden nicht ausgewiesen");
          assert(!setupSource.includes('name="yearPrefix"') && !setupSource.includes('name="nextNumber"'), "Erneut gestarteter Assistent umgeht den Nummernkreisschutz");
          assert(!submitSource.includes("receiptSettings.nextNumber") && !submitSource.includes("receiptCounter"), "Betriebsformular verändert den Nummernstand");
          assert(submitSource.includes("data.businessAreas.forEach(area => { area.isDefault = area.id === defaultAreaId; })"), "Bestehendes Standardbereichsmodell wird nicht verwendet");
        }
      },
      {
        name: "TSE-002 speichert nur die deaktivierte fiskaly-Vorbereitung und hält Belege frei von TSE-Platzhaltern",
        run: async () => {
          const tenantId = "test-tse-settings";
          const settings = recordFixture(tenantId, "completed");
          assertDeepEqual(settings.tseSettings, {
            formatVersion: 1,
            provider: "fiskaly SIGN DE",
            enabled: false,
            setupStatus: "not-configured",
            connectionStatus: "not-connected"
          }, "Sichere TSE-Standardvorbereitung ist nicht eindeutig");
          assertDeepEqual(
            Object.keys(settings.tseSettings).sort(),
            ["formatVersion", "provider", "enabled", "setupStatus", "connectionStatus"].sort(),
            "TSE-Vorbereitung besitzt unerwartete Felder"
          );

          const legacy = api.legacySettingsView(settings);
          delete legacy.tseSettings;
          const normalizedLegacy = api.prepareHistoricalSettingsRecord(legacy, settings, tenantId);
          assert(normalizedLegacy.compatibilityCodes.includes("TSE_SETTINGS_ADDED"), "Historische Settings weisen die sichere TSE-Ergänzung nicht aus");
          assertDeepEqual(normalizedLegacy.record.tseSettings, settings.tseSettings, "Historische Settings erhielten nicht den deaktivierten Standard");

          const unsafe = clone(settings);
          unsafe.tseSettings.apiKey = "secret-api-key";
          const normalizedUnsafe = api.normalizeSettingsRecord(unsafe, settings, tenantId);
          assert(normalizedUnsafe.repairs.includes("TSE_SETTINGS_REPAIRED"), "Nicht erlaubtes TSE-Feld wurde nicht ausgewiesen");
          assert(!hasOwn(normalizedUnsafe.record.tseSettings, "apiKey"), "TSE-Zugangsdaten wurden im Settings-Modell behalten");
          const future = clone(settings);
          future.tseSettings.formatVersion = 2;
          assertThrows(() => api.normalizeSettingsRecord(future, settings, tenantId), "UNSUPPORTED_FORMAT", "Künftige TSE-Einstellungen");

          const receipt = receiptDraftFixture("receipt-tse-guard", {
            number: "2030-000999",
            tse: { transactionNumber: "fake" },
            fiscalization: { signature: "fake" }
          });
          const storedReceipt = api.snapshotReceipts({ receipts: [receipt] }, tenantId).receipts[0];
          assert(!hasOwn(storedReceipt, "tse") && !hasOwn(storedReceipt, "fiscalization"), "TSE-002 hat fingierte Fiskaldaten im Belegmodell zugelassen");
        }
      },
      {
        name: "TSE-002 bleibt über Legacy-Backup, Restore und getrennte Exporttypen kompatibel",
        run: async () => {
          const persistence = context.makeClient("tse002-roundtrip");
          const snapshot = completeTenantSnapshotFixture(persistence.tenantId);
          const legacySnapshot = clone(snapshot);
          legacySnapshot.appDataSchemaVersion = 8;
          legacySnapshot.stores.settings = api.legacySettingsView(legacySnapshot.stores.settings);
          delete legacySnapshot.stores.settings.tseSettings;
          const migrated = api.validateTenantSnapshot(legacySnapshot, persistence.tenantId).snapshot;
          assertEqual(migrated.stores.settings.tseSettings.provider, "fiskaly SIGN DE", "Historisches Backup erhielt keinen Anbieter");
          assertEqual(migrated.stores.settings.tseSettings.enabled, false, "Historisches Backup aktivierte die TSE");

          await persistence.restoreTenantSnapshot(migrated);
          const restored = await persistence.readSettings();
          assertDeepEqual(restored.tseSettings, migrated.stores.settings.tseSettings, "Restore verlor die TSE-Vorbereitung");

          const ownFiles = exportApi.createExportFiles(migrated, {
            exportType: "own-data",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all",
            includeCustomers: false
          });
          assertDeepEqual(ownFiles.projection.tseSettings, migrated.stores.settings.tseSettings, "Eigene-Daten-Export verlor TSE-Konfigurationsmetadaten");
          const ownInfo = ownFiles.files.find(file => file.name === "Export-Info.txt")?.content || "";
          assert(ownInfo.includes("TSE-Anbieter: fiskaly SIGN DE") && ownInfo.includes("TSE-Status: Nicht verbunden"), "Eigene-Daten-Export dokumentiert den TSE-Status nicht");

          const taxFiles = exportApi.createExportFiles(migrated, {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all",
            includeCustomers: false
          });
          assertEqual(taxFiles.projection.tseSettings, null, "Steuerberaterexport enthält TSE-Konfigurationsdaten");
          assert(!taxFiles.files.some(file => /TSE-|fiskaly|fiscalization|Signatur/i.test(file.content || "")), "Steuerberaterdateien enthalten fingierte TSE-Daten");

          const unsafeBackup = clone(migrated);
          unsafeBackup.stores.settings.tseSettings.token = "not-allowed";
          assertThrows(() => api.validateTenantSnapshot(unsafeBackup, persistence.tenantId), "BACKUP_VALIDATION_FAILED", "Backup mit TSE-Zugangsdaten");
        }
      },
      {
        name: "TSE-002 zeigt eine reale rein lesende Statusseite ohne Aktivierung oder Anbieterkommunikation",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für TSE-002 konnte nicht geladen werden");
          const source = await response.text();
          const renderStart = source.indexOf("function renderTseSettings()");
          const renderEnd = source.indexOf("function backupFallbackRecords()", renderStart);
          assert(renderStart > 0 && renderEnd > renderStart, "TSE-Vorbereitungsseite fehlt");
          const renderSource = source.slice(renderStart, renderEnd);
          assert(source.includes('{ id: "settings-tse", icon: "T", title: "TSE-Vorbereitung"'), "TSE-Vorbereitung besitzt keine echte Einstellungsroute");
          assert(source.includes('else if (state.route === "settings-tse") renderTseSettings()'), "TSE-Route verwendet nicht die zentrale Ansicht");
          ["TSE-Anbindung", "Nicht eingerichtet", "Anbieter", "fiskaly SIGN DE", "Nutzung", "Optional", "Status", "Nicht verbunden"].forEach(label => {
            assert(renderSource.includes(label), `TSE-Statusangabe fehlt: ${label}`);
          });
          assert(!renderSource.includes("<form") && !renderSource.includes("<input"), "TSE-Status ist entgegen TSE-002 bearbeitbar");
          assert(!/fetch\(|XMLHttpRequest|WebSocket|EventSource|data-action=/.test(renderSource), "TSE-Seite enthält Aktivierung oder Anbieterkommunikation");
          const setupStart = source.indexOf("function setupStepContent()");
          const setupEnd = source.indexOf("function attachSetupStepBehavior()", setupStart);
          const setupSource = source.slice(setupStart, setupEnd);
          assert(setupSource.includes("TSE ist optional") && setupSource.includes("eine Verbindung oder Aktivierung findet noch nicht statt"), "Einrichtungsassistent erklärt den optionalen TSE-Status nicht");
        }
      },
      {
        name: "USER-001 modelliert genau einen aktiven mandantenbezogenen Benutzer",
        run: async () => {
          const tenantId = "test-user-model";
          const runtime = runtimeFixture();
          runtime.users = [{
            formatVersion: 1,
            id: "user-owner",
            tenantId,
            displayName: "Lokale Testperson",
            active: true,
            pin: "1234",
            roleIds: ["admin"],
            permissions: ["all"],
            createdAt: "2030-01-01T10:00:00.000Z",
            updatedAt: "2030-01-02T10:00:00.000Z"
          }];
          runtime.activeUserId = "user-owner";
          const snapshot = api.snapshotSettings(runtime, "started", tenantId);
          assertEqual(snapshot.users.length, 1, "V1.0 besitzt nicht genau einen Benutzer");
          assertEqual(snapshot.users[0].tenantId, tenantId, "Benutzer gehört nicht zum Mandanten");
          assertEqual(snapshot.users[0].displayName, "Lokale Testperson", "Anzeigename fehlt");
          assertEqual(snapshot.users[0].active, true, "Einziger V1.0-Benutzer ist nicht aktiv");
          assertEqual(snapshot.activeUserId, "user-owner", "Aktiver Benutzer ist nicht eindeutig referenziert");
          assert(!hasOwn(snapshot.users[0], "roleIds") && !hasOwn(snapshot.users[0], "roles") && !hasOwn(snapshot.users[0], "permissions") && !hasOwn(snapshot.users[0], "pin"), "V1.0 enthält Rollen-, Rechte- oder PIN-Daten");

          const multiple = runtimeFixture();
          multiple.users = [snapshot.users[0], { ...snapshot.users[0], id: "user-second" }];
          assertThrows(() => api.snapshotSettings(multiple, "started", tenantId), "INVALID_DATA", "Mehrere V1.0-Benutzer");
          const foreign = runtimeFixture();
          foreign.users = [{ ...snapshot.users[0], tenantId: "tenant-foreign" }];
          foreign.activeUserId = "user-owner";
          assertThrows(() => api.snapshotSettings(foreign, "started", tenantId), "INVALID_DATA", "Mandantenfremder Benutzer");
        }
      },
      {
        name: "USER-001 ergänzt historische Settings deterministisch und schützt künftige Mehrbenutzerdaten",
        run: async () => {
          const tenantId = "test-user-legacy";
          const defaults = recordFixture(tenantId, "completed");
          const legacy = clone(defaults);
          delete legacy.users;
          delete legacy.activeUserId;
          const normalized = api.normalizeSettingsRecord(legacy, defaults, tenantId);
          assertEqual(normalized.record.users.length, 1, "Historischer Settings-Datensatz erhielt keinen Benutzer");
          assertEqual(normalized.record.users[0].displayName, legacy.company.owner, "Historischer Benutzer wurde nicht aus Unternehmer/in abgeleitet");
          assertEqual(normalized.record.users[0].tenantId, tenantId, "Historischer Benutzer erhielt falschen Mandanten");
          assertEqual(normalized.record.activeUserId, normalized.record.users[0].id, "Historischer aktiver Benutzer ist nicht eindeutig");
          assert(normalized.repairs.includes("USER_MODEL_DEFAULTED"), "Ergänzung des User-Modells wurde nicht ausgewiesen");

          const future = clone(defaults);
          future.users.push({ ...future.users[0], id: "user-future" });
          assertThrows(() => api.normalizeSettingsRecord(future, defaults, tenantId), "UNSUPPORTED_FORMAT", "Künftige Mehrbenutzerdaten");
        }
      },
      {
        name: "USER-002 Benutzerseite bleibt ein einzelnes mandantenbezogenes Anzeigenamen-Formular",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für USER-002 konnte nicht geladen werden");
          const source = await response.text();
          const renderStart = source.indexOf("function renderUserSettings()");
          const renderEnd = source.indexOf("function backupFallbackRecords()", renderStart);
          const submitStart = source.indexOf('const userSettingsForm = event.target.closest("#userSettingsForm")');
          const submitEnd = source.indexOf('const serviceLocationForm = event.target.closest("#serviceLocationForm")', submitStart);
          assert(renderStart > 0 && renderEnd > renderStart, "Benutzerseite fehlt");
          assert(submitStart > 0 && submitEnd > submitStart, "Benutzerformular besitzt keinen Speicherablauf");
          const renderSource = source.slice(renderStart, renderEnd);
          const submitSource = source.slice(submitStart, submitEnd);
          assert(source.includes('{ id: "settings-user", icon: "◎", title: "Benutzer"'), "Vorhandener Einstellungsbereich Benutzer ist nicht aktiviert");
          assert(renderSource.includes('id="userSettingsForm"'), "Benutzerformular fehlt");
          assert(renderSource.includes('name="displayName"') && renderSource.includes('maxlength="${userDisplayNameMaxLength}"'), "Anzeigename oder Maximallänge fehlt");
          ["Benutzer-ID", "Mandant", "Status", "Erstellt am", "Geändert am"].forEach(label => {
            assert(renderSource.includes(label), `Nicht bearbeitbare Benutzerangabe fehlt: ${label}`);
          });
          assert(!/name="(?:id|tenantId|active|createdAt|updatedAt|pin|role|permissions?)"/.test(renderSource), "Unveränderliche oder ausgeschlossene Benutzerdaten sind editierbar");
          assert(source.includes("const userDisplayNameMaxLength = 80"), "Sinnvolle Maximallänge ist nicht zentral festgelegt");
          assert(source.includes('String(value || "").trim()'), "Anzeigename wird nicht getrimmt");
          assert(submitSource.includes("await persistCurrentSettings()"), "Benutzeränderung verwendet nicht den zentralen Settings-Writer");
          assert(submitSource.includes("user.updatedAt = new Date().toISOString()"), "Änderungszeitpunkt wird nicht aktualisiert");
          assert(!/name="(?:login|pin|role|roleIds|permission|permissions|rights)"/i.test(renderSource), "Benutzerseite führt Login-, PIN-, Rollen- oder Rechtefelder ein");
        }
      },
      {
        name: "USER-002 Anzeigename bleibt nach Persistenz, Backup, Restore und Eigene-Daten-Export erhalten",
        run: async () => {
          const persistence = context.makeClient("user002-roundtrip");
          await persistence.restoreTenantSnapshot(completeTenantSnapshotFixture(persistence.tenantId));
          const settings = await persistence.readSettings();
          const userId = settings.users[0].id;
          const createdAt = settings.users[0].createdAt;
          settings.users[0].displayName = "Neue Testperson";
          settings.users[0].updatedAt = "2030-02-02T09:30:00.000Z";
          await persistence.writeSettings(settings);
          const stored = await persistence.readSettings();
          assertEqual(stored.users[0].displayName, "Neue Testperson", "Getrimmter Anzeigename wurde nicht sofort persistiert");
          assertEqual(stored.users[0].id, userId, "Benutzer-ID wurde beim Bearbeiten verändert");
          assertEqual(stored.users[0].tenantId, persistence.tenantId, "Mandant wurde beim Bearbeiten verändert");
          assertEqual(stored.users[0].active, true, "Aktivstatus wurde beim Bearbeiten verändert");
          assertEqual(stored.users[0].createdAt, createdAt, "Erstellungszeitpunkt wurde beim Bearbeiten verändert");
          assertEqual(stored.users[0].updatedAt, "2030-02-02T09:30:00.000Z", "Änderungszeitpunkt wurde nicht übernommen");

          const snapshot = completeTenantSnapshotFixture(persistence.tenantId);
          snapshot.stores.settings = stored;
          const validated = api.validateTenantSnapshot(snapshot, persistence.tenantId).snapshot;
          const encrypted = await backupApi.encryptTenantSnapshot(validated, cryptoPassphrase);
          const decrypted = await backupApi.decryptTenantSnapshot(encrypted, cryptoPassphrase);
          const ownExport = exportApi.createExportFiles(decrypted, {
            exportType: "own-data",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all",
            includeCustomers: false
          });
          assertEqual(ownExport.projection.activeUser?.displayName, "Neue Testperson", "Eigene-Daten-Export verlor den geänderten Anzeigenamen");
          await persistence.restoreTenantSnapshot(decrypted);
          const restored = await persistence.readSettings();
          assertEqual(restored.users[0].displayName, "Neue Testperson", "Restore verlor den geänderten Anzeigenamen");
          assertEqual(restored.users[0].id, userId, "Restore veränderte die Benutzer-ID");
          assertEqual(restored.users[0].createdAt, createdAt, "Restore veränderte den Erstellungszeitpunkt");
        }
      },
      {
        name: "UX-011 und UPDATE-002 zeigen reale Einstellungen und verwenden den zentralen Updatecontroller",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für UX-011/UPDATE-002 konnte nicht geladen werden");
          const source = await response.text();
          const menuStart = source.indexOf("const settingsSections = [");
          const menuEnd = source.indexOf("const setupSteps", menuStart);
          const updateStart = source.indexOf("function settingsUpdatePanelMarkup()");
          const updateEnd = source.indexOf("const userDisplayNameMaxLength", updateStart);
          const menuSource = source.slice(menuStart, menuEnd);
          const updateSource = source.slice(updateStart, updateEnd);
          assert(menuSource.includes('title: "Benutzer", note: "Benutzerprofil und Grundeinstellungen verwalten", available: true'), "Benutzer bleibt veraltet als geplant gekennzeichnet");
          assert(menuSource.includes('{ id: "settings-update", icon: "↻", title: "Update"'), "Update besitzt keine echte Einstellungsroute");
          assert(menuSource.includes('{ id: "settings-tse", icon: "T", title: "TSE-Vorbereitung"') && !menuSource.includes('note: "Für eine spätere Version vorbereitet"'), "TSE-Vorbereitung ist nicht als reale Seite aktiviert");
          assert(updateSource.includes("Aktuelle Version") && updateSource.includes("Build"), "Update-Seite zeigt Version oder Build nicht an");
          assert(updateSource.includes('data-action="update-check"') && updateSource.includes("Nach Updates suchen"), "Manuelle Update-Suche fehlt");
          assert(updateSource.includes('data-action="update-install"') && updateSource.includes('data-action="update-later"'), "Kontrollierter Aktivierungs- oder Später-Pfad fehlt");
          assert(source.includes("await pwaUpdateController?.check?.()") && source.includes("pwaUpdateController?.activate(updateActivationPermission)"), "Update-Seite verwendet nicht den zentralen Updatecontroller");
          assert(!updateSource.includes("SKIP_WAITING") && !updateSource.includes("location.reload"), "Update-Seite dupliziert Aktivierung oder Reload");
        }
      },
      {
        name: "ONBOARDING-001 bietet lokale Apple-/Android-Installation mit zugänglichem Plattformwechsel",
        run: async () => {
          const [appResponse, cssResponse, indexResponse, workerResponse] = await Promise.all([
            fetch("../js/app.js", { cache: "no-store" }),
            fetch("../styles.css", { cache: "no-store" }),
            fetch("../index.html", { cache: "no-store" }),
            fetch("../service-worker.js", { cache: "no-store" })
          ]);
          assert(appResponse.ok && cssResponse.ok && indexResponse.ok && workerResponse.ok, "ONBOARDING-001-Laufzeitquellen konnten nicht geladen werden");
          const source = await appResponse.text();
          const css = await cssResponse.text();
          const index = await indexResponse.text();
          const worker = await workerResponse.text();
          const guideStart = source.indexOf("const installationGuides");
          const guideEnd = source.indexOf("function renderPlaceholder", guideStart);
          const guide = source.slice(guideStart, guideEnd);
          assert(guideStart >= 0 && guideEnd > guideStart, "Zentrale Installationshilfe fehlt");
          ["Safari verwenden", "FRECKA öffnen", "Teilen öffnen", "Zum Home-Bildschirm", "Hinzufügen", "Als App starten"].forEach(text => {
            assert(guide.includes(text), `Apple-Schritt fehlt: ${text}`);
          });
          ["Chrome verwenden", "Menü oder Installationssymbol öffnen", "App installieren", "Zum Startbildschirm hinzufügen"].forEach(text => {
            assert(guide.includes(text), `Android-Schritt fehlt: ${text}`);
          });
          assert(guide.includes("Je nach Gerät und Chrome-Version") && guide.includes("Bezeichnung und Position können abweichen"), "Android-Unterschiede werden nicht transparent erklärt");
          assert(guide.includes('matchDisplayMode?.("(display-mode: standalone)")') && guide.includes("navigatorValue?.standalone === true"), "Standalone-Erkennung ist unvollständig");
          assert(guide.includes("userAgentData?.platform") && guide.includes("maxTouchPoints") && guide.includes("/Android/i"), "Lokale Apple-/Android-Priorisierung ist unvollständig");
          assert(guide.includes('role="tablist"') && guide.includes('role="tab"') && guide.includes('role="tabpanel"'), "Plattformwechsel besitzt keinen zugänglichen Tab-Vertrag");
          assert(guide.includes('role="list"') && guide.includes('aria-label="Installationsschritte für'), "Nummerierte Schritte behalten ihre Listensemantik");
          ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", 'event.key === "Home"', 'event.key === "End"'].forEach(key => {
            assert(guide.includes(key), `Tastatursteuerung fehlt: ${key}`);
          });
          assert(guide.includes("Bereits installiert") && guide.includes("bereits als App geöffnet"), "Verständlicher Standalone-Status fehlt");
          assert(guide.includes("Die Erkennung erfolgt nur lokal") && !guide.includes("persistCurrentSettings") && !guide.includes("fetch(") && !guide.includes("<img"), "Installationshilfe speichert, überträgt oder lädt unerlaubt Daten/Assets");
          ["is-share", "is-menu", "is-home", "is-app", "is-confirm"].forEach(icon => assert(css.includes(icon), `Lokales Piktogramm fehlt: ${icon}`));
          assert(css.includes("@media(max-width:390px)") && css.includes("@media(max-width:350px)"), "Mobile Installationsdarstellung ist nicht abgesichert");
          assert(!index.includes('data-route="installation"'), "Installationshilfe wurde fälschlich zur Hauptnavigation hinzugefügt");
          assert(worker.includes('\"./js/app.js?v=betapreview006-1\"') && worker.includes('\"./styles.css?v=betapreview006-1\"'), "Installationshilfe ist nicht Bestandteil der vorhandenen App-Shell-Dateien");

          const measureInstallationLayout = width => new Promise((resolve, reject) => {
            const frame = document.createElement("iframe");
            let settled = false;
            const timeout = window.setTimeout(() => {
              settled = true;
              frame.remove();
              reject(new Error(`Installationshilfe wurde bei ${width} px nicht rechtzeitig gerendert`));
            }, 8000);
            frame.title = `Installationshilfe bei ${width} Pixel`;
            frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:760px;border:0;`;
            setIsolatedAppFrame(frame, isolatedAppMarkup(index, context.makeClient(`installation-ui-${width}`), "settings-help", context.databaseName));
            frame.addEventListener("load", () => {
              const inspect = () => {
                if (settled) return;
                const contentDocument = frame.contentDocument;
                const help = contentDocument?.querySelector(".installation-help");
                if (!help) {
                  window.setTimeout(inspect, 50);
                  return;
                }
                const documentElement = contentDocument.documentElement;
                const result = {
                  viewportWidth: frame.contentWindow.innerWidth,
                  clientWidth: documentElement.clientWidth,
                  scrollWidth: documentElement.scrollWidth,
                  steps: contentDocument.querySelectorAll("#installationApplePanel .installation-steps li").length
                };
                settled = true;
                window.clearTimeout(timeout);
                frame.remove();
                resolve(result);
              };
              inspect();
            }, { once: true });
            document.body.append(frame);
          });
          for (const width of [320, 390]) {
            const layout = await measureInstallationLayout(width);
            assertEqual(layout.viewportWidth, width, `Falscher Test-Viewport bei ${width} px`);
            assert(layout.scrollWidth <= layout.clientWidth, `Horizontaler Überlauf bei ${width} px`);
            assertEqual(layout.steps, 6, `Installationsschritte fehlen bei ${width} px`);
          }
        }
      },
      {
        name: "ANDROID-001 sichert das 411-px-Mobilprofil bei normaler, kleiner und größerer Root-Schrift ab",
        run: async () => {
          const [appResponse, cssResponse, indexResponse] = await Promise.all([
            fetch("../js/app.js", { cache: "no-store" }),
            fetch("../styles.css", { cache: "no-store" }),
            fetch("../index.html", { cache: "no-store" })
          ]);
          assert(appResponse.ok && cssResponse.ok && indexResponse.ok, "ANDROID-001-Laufzeitquellen konnten nicht geladen werden");
          const appSource = await appResponse.text();
          const css = await cssResponse.text();
          const index = await indexResponse.text();
          assert(index.includes('content="width=device-width, initial-scale=1, viewport-fit=cover"'), "Mobiler Viewport-Vertrag fehlt");
          assert(index.includes('href="styles.css?v=betapreview006-1"'), "Die weiterhin wirksamen ANDROID-001-Styles fehlen im aktuellen Cache-Schlüssel");
          assert(!css.includes("text-size-adjust") && !css.includes("font-size: 16px !important"), "Browserpräferenz wird aggressiv überschrieben");
          ["renderHome", "renderSettings", "renderReceiptDetail", "renderReceiptPreview"].forEach(renderer => {
            assert(appSource.includes(`function ${renderer}(`), `Produktive Ansicht fehlt: ${renderer}`);
          });
          [".nav-item", ".settings-entry", ".receipt-detail-row", ".receipt-paper"].forEach(selector => {
            assert(css.includes(selector), `Robustheitsziel fehlt im Stylesheet: ${selector}`);
          });

          const receiptModel = documentApi.createReceiptDocumentModel(receiptDocumentFixture(), documentOptions());
          const receiptMarkup = documentViewApi.renderReceipt(receiptModel, { interactiveQr: false });
          const bottomNavigation = `<nav class="bottom-nav" aria-label="Hauptnavigation">
            <button class="nav-item is-active" data-critical-text data-critical-target><span class="nav-icon">⌂</span><span>Start</span></button>
            <button class="nav-item" data-critical-text data-critical-target><span class="nav-icon">▤</span><span>Belege</span></button>
            <button class="nav-item" data-critical-text data-critical-target><span class="nav-icon">◎</span><span>Kunden</span></button>
            <button class="nav-item" data-critical-text data-critical-target><span class="nav-icon">◇</span><span class="nav-label-full">Gutscheine</span><span class="nav-label-short">Gutschein</span></button>
            <button class="nav-item" data-critical-text data-critical-target><span class="nav-icon">⚙</span><span class="nav-label-full">Einstellungen</span><span class="nav-label-short">Einstell.</span></button>
          </nav>`;
          const views = {
            start: `<div class="app-shell"><main class="main-content"><div class="home-layout"><section class="hero-card"><p class="eyebrow">Dienstleistungen</p><h1>Was möchtest du erfassen?</h1><p class="hero-copy" data-critical-text>Leistungen und Produkte direkt auswählen.</p><button class="button button-primary" data-critical-text data-critical-target>Neuer Beleg</button></section></div></main></div>${bottomNavigation}`,
            settings: `<div class="app-shell"><main class="main-content"><section class="settings-overview"><header class="settings-head"><h1>Einstellungen</h1><p class="page-copy" data-critical-text>Unternehmen und Belegabläufe verwalten.</p></header><div class="settings-list"><button class="settings-entry" data-critical-text data-critical-target><span class="settings-entry-icon">▣</span><span><strong>Unternehmen</strong><small data-critical-text>Stammdaten und Leistungsort verwalten</small></span><span class="settings-entry-arrow">›</span></button></div><button class="context-help" data-critical-target aria-label="Hilfe">?</button></section></main></div>${bottomNavigation}`,
            detail: `<div class="app-shell"><main class="main-content"><section class="flow-page"><button class="button button-back" data-critical-text data-critical-target>Zurück</button><h1>Belegdetails</h1><div class="receipt-detail-status"><span class="receipt-status is-paid" data-critical-text>Bezahlt</span><strong>39,00 €</strong></div><article class="receipt-detail-card"><div class="receipt-detail-row" data-critical-text><span>Kunde</span><button data-critical-target>Privatkunde</button></div><div class="receipt-detail-items"><div><span><strong>Haarschnitt</strong><small data-critical-text>1 × 39,00 €</small></span><strong>39,00 €</strong></div></div></article><div class="receipt-primary-actions"><button class="button button-secondary" data-critical-text data-critical-target>Beleg anzeigen</button></div></section></main></div>${bottomNavigation}`,
            preview: `<main class="main-content"><section class="flow-page receipt-preview-page"><button class="button button-back" data-critical-text data-critical-target>Zurück</button><div data-document-preview>${receiptMarkup}</div></section></main>`
          };
          const profiles = [
            { name: "root-8-naeherung", root: 8 },
            { name: "normal-100", root: 16 },
            { name: "accessibility-150", root: 24 }
          ];
          const measure = (viewName, markup, profile) => new Promise((resolve, reject) => {
            const frame = document.createElement("iframe");
            const timeout = window.setTimeout(() => {
              frame.remove();
              reject(new Error(`${viewName}/${profile.name} wurde nicht rechtzeitig gerendert`));
            }, 8000);
            frame.title = `ANDROID-001 ${viewName} ${profile.name}`;
            frame.dataset.referenceDpr = "2.625";
            frame.style.cssText = "position:fixed;left:-2000px;top:0;width:411px;height:807px;border:0;";
            frame.srcdoc = `<!doctype html><html style="font-size:${profile.root}px"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="stylesheet" href="../styles.css"></head><body>${markup}</body></html>`;
            frame.addEventListener("load", () => window.requestAnimationFrame(() => {
              try {
                const contentDocument = frame.contentDocument;
                const documentElement = contentDocument.documentElement;
                const view = frame.contentWindow;
                const criticalTextElements = [...contentDocument.querySelectorAll("[data-critical-text]")];
                if (viewName === "preview") {
                  criticalTextElements.push(...contentDocument.querySelectorAll(".receipt-paper header > strong, .receipt-paper-meta, .receipt-paper-items > div, .receipt-paper-total, .receipt-paper footer"));
                }
                const textSizes = criticalTextElements.map(element => Number.parseFloat(view.getComputedStyle(element).fontSize));
                const targets = [...contentDocument.querySelectorAll("[data-critical-target]")].map(element => {
                  const rect = element.getBoundingClientRect();
                  return { width: rect.width, height: rect.height, text: element.textContent.trim() };
                });
                const result = {
                  viewportWidth: view.innerWidth,
                  viewportHeight: view.innerHeight,
                  mobileBreakpoint: view.matchMedia("(max-width: 420px)").matches,
                  clientWidth: documentElement.clientWidth,
                  scrollWidth: documentElement.scrollWidth,
                  rootSize: Number.parseFloat(view.getComputedStyle(documentElement).fontSize),
                  referenceDpr: Number(frame.dataset.referenceDpr),
                  textSizes,
                  targets
                };
                window.clearTimeout(timeout);
                frame.remove();
                resolve(result);
              } catch (error) {
                window.clearTimeout(timeout);
                frame.remove();
                reject(error);
              }
            }), { once: true });
            document.body.append(frame);
          });

          for (const profile of profiles) {
            for (const [viewName, markup] of Object.entries(views)) {
              const layout = await measure(viewName, markup, profile);
              assertEqual(layout.viewportWidth, 411, `${viewName}/${profile.name}: falsche Viewportbreite`);
              assertEqual(layout.viewportHeight, 807, `${viewName}/${profile.name}: falsche Viewporthoehe`);
              assert(layout.mobileBreakpoint, `${viewName}/${profile.name}: mobiler Breakpoint ist nicht aktiv`);
              assertEqual(layout.referenceDpr, 2.625, `${viewName}/${profile.name}: S24+-Referenz-DPR fehlt`);
              assert(layout.scrollWidth <= layout.clientWidth, `${viewName}/${profile.name}: horizontaler Überlauf`);
              assertEqual(layout.rootSize, profile.root, `${viewName}/${profile.name}: deterministische Root-Schrift ist falsch`);
              assert(layout.textSizes.length > 0 && layout.textSizes.every(size => size >= 12), `${viewName}/${profile.name}: kritischer Text ist kleiner als 12 px`);
              assert(layout.targets.length > 0 && layout.targets.every(target => target.width >= 44 && target.height >= 44), `${viewName}/${profile.name}: kritisches Touch Target ist kleiner als 44 px`);
            }
          }
          const larger = await measure("settings", views.settings, profiles[2]);
          const normal = await measure("settings", views.settings, profiles[1]);
          assert(Math.max(...larger.textSizes) > Math.max(...normal.textSizes), "Größere Accessibility-Schrift wird begrenzt");
        }
      },
      {
        name: "IOS-NAV-001 hält die Bottom-Navigation außerhalb der Scroll-Shell am Viewport",
        run: async () => {
          const [indexResponse, cssResponse] = await Promise.all([
            fetch("../index.html", { cache: "no-store" }),
            fetch("../styles.css", { cache: "no-store" })
          ]);
          assert(indexResponse.ok && cssResponse.ok, "IOS-NAV-001-Laufzeitquellen konnten nicht geladen werden");
          const index = await indexResponse.text();
          const css = await cssResponse.text();
          const parsed = new DOMParser().parseFromString(index, "text/html");
          const productionNavigation = parsed.querySelector("#bottomNav");
          assert(productionNavigation, "Bottom-Navigation fehlt im produktiven App-Shell");
          assertEqual(productionNavigation.parentElement?.tagName, "BODY", "Bottom-Navigation liegt weiterhin in einem scrollenden App-Container");
          assert(css.includes(".bottom-nav{position:fixed") && css.includes("bottom:calc(12px + var(--safe-bottom))"), "Fixed- oder Safe-Area-Vertrag der Bottom-Navigation fehlt");
          assert(css.includes(".app-shell{width:min(100%,780px)") && css.includes("padding-bottom:calc(104px + var(--safe-bottom))"), "Inhaltsabstand unter der Viewport-Navigation fehlt");

          const navigationMarkup = `<nav id="bottomNav" class="bottom-nav" aria-label="Hauptnavigation">
            <button class="nav-item is-active"><span class="nav-icon">⌂</span><span>Start</span></button>
            <button class="nav-item"><span class="nav-icon">▤</span><span>Belege</span></button>
            <button class="nav-item"><span class="nav-icon">◎</span><span>Kunden</span></button>
            <button class="nav-item"><span class="nav-icon">◇</span><span class="nav-label-full">Gutscheine</span><span class="nav-label-short">Gutschein</span></button>
            <button class="nav-item"><span class="nav-icon">⚙</span><span class="nav-label-full">Einstellungen</span><span class="nav-label-short">Einstell.</span></button>
          </nav>`;
          const measureNavigation = width => new Promise((resolve, reject) => {
            const frame = document.createElement("iframe");
            const timeout = window.setTimeout(() => {
              frame.remove();
              reject(new Error(`Bottom-Navigation wurde bei ${width} px nicht rechtzeitig gerendert`));
            }, 8000);
            frame.title = `IOS-NAV-001 bei ${width} Pixel`;
            frame.style.cssText = `position:fixed;left:-2000px;top:0;width:${width}px;height:807px;border:0;`;
            frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="stylesheet" href="../styles.css"></head><body><div class="app-shell"><main class="main-content"><section class="settings-overview"><h1>Einstellungen</h1>${Array.from({ length: 70 }, (_, index) => `<p>Scrollinhalt ${index + 1}</p>`).join("")}</section></main></div>${navigationMarkup}</body></html>`;
            frame.addEventListener("load", () => window.requestAnimationFrame(() => {
              try {
                const view = frame.contentWindow;
                const contentDocument = frame.contentDocument;
                const documentElement = contentDocument.documentElement;
                const navigation = contentDocument.querySelector("#bottomNav");
                const shell = contentDocument.querySelector(".app-shell");
                if (!navigation || !shell) throw new Error("Navigation oder App-Shell fehlt");
                const before = navigation.getBoundingClientRect();
                const position = view.getComputedStyle(navigation).position;
                const shellPaddingBottom = Number.parseFloat(view.getComputedStyle(shell).paddingBottom);
                view.scrollTo(0, 600);
                view.requestAnimationFrame(() => view.requestAnimationFrame(() => {
                  const after = navigation.getBoundingClientRect();
                  const result = {
                    viewportWidth: view.innerWidth,
                    clientWidth: documentElement.clientWidth,
                    scrollWidth: documentElement.scrollWidth,
                    scrollY: view.scrollY,
                    position,
                    parentTag: navigation.parentElement?.tagName,
                    beforeTop: before.top,
                    afterTop: after.top,
                    beforeBottom: before.bottom,
                    afterBottom: after.bottom,
                    navigationHeight: after.height,
                    shellPaddingBottom
                  };
                  window.clearTimeout(timeout);
                  frame.remove();
                  resolve(result);
                }));
              } catch (error) {
                window.clearTimeout(timeout);
                frame.remove();
                reject(error);
              }
            }), { once: true });
            document.body.append(frame);
          });

          for (const width of [320, 390, 411]) {
            const layout = await measureNavigation(width);
            assertEqual(layout.viewportWidth, width, `Falscher Navigations-Viewport bei ${width} px`);
            assert(layout.scrollY > 0, `Navigationsprüfung hat bei ${width} px nicht gescrollt`);
            assertEqual(layout.position, "fixed", `Navigation ist bei ${width} px nicht fixed`);
            assertEqual(layout.parentTag, "BODY", `Navigation liegt bei ${width} px nicht direkt am Viewport-Root`);
            assert(Math.abs(layout.afterTop - layout.beforeTop) <= 1 && Math.abs(layout.afterBottom - layout.beforeBottom) <= 1, `Navigation wanderte beim Scrollen bei ${width} px`);
            assert(layout.scrollWidth <= layout.clientWidth, `Navigation erzeugt horizontalen Überlauf bei ${width} px`);
            assert(layout.shellPaddingBottom >= layout.navigationHeight + 20, `Inhaltsabstand reicht bei ${width} px nicht für die Navigation`);
          }
        }
      },
      {
        name: "LICENSE-005 erzeugt eine stabile portable V2-Referenz ohne Runtime- oder Autoritätsdaten",
        run: async () => {
          const tenantId = "test-license-model";
          const runtime = runtimeFixture();
          const first = api.snapshotSettings(runtime, "completed", tenantId);
          const second = api.snapshotSettings(runtime, "completed", tenantId);
          assertDeepEqual(
            Object.keys(first.license).sort(),
            ["formatVersion", "licenseId", "linkedAt", "localTenantId", "majorVersion", "productId", "serverTenantId"].sort(),
            "Lokales Lizenzmodell besitzt unerwartete Felder"
          );
          assertEqual(first.license.formatVersion, 2, "Falsche Lizenzformatversion");
          assertEqual(first.license.localTenantId, tenantId, "Lizenz gehört nicht zum Mandanten");
          assert(/^license_[A-Za-z0-9._:-]+$/.test(first.license.licenseId), "Lizenz-ID ist nicht opak");
          assertEqual(second.license.licenseId, first.license.licenseId, "Lokale Lizenz-ID ist innerhalb der Installation nicht stabil");
          assertEqual(first.license.serverTenantId, null, "Ohne Server wurde eine Server-Mandantenreferenz vorgetäuscht");
          assertEqual(first.license.linkedAt, null, "Ohne Server wurde eine Verknüpfung vorgetäuscht");
          assertEqual(first.license.productId, "frecka.core", "Falsches Lizenzprodukt");
          assertEqual(first.license.majorVersion, 1, "Falsche Produkthauptversion");
          const serialized = JSON.stringify(first.license).toLocaleLowerCase("de-DE");
          ["deviceid", "token", "privatekey", "entitlement", "trial", "active"].forEach(forbidden => {
            assert(!serialized.includes(forbidden), `Portable Referenz enthält Runtime- oder Autoritätsdaten: ${forbidden}`);
          });
          [runtime.company.owner, runtime.company.email, runtime.company.phone, runtime.company.street].forEach(personalValue => {
            assert(!serialized.includes(String(personalValue).toLocaleLowerCase("de-DE")), "Gerätebindung enthält personenbezogene Unternehmensdaten");
          });

          const foreign = runtimeFixture();
          foreign.license = { ...first.license, localTenantId: "tenant-foreign" };
          assertThrows(() => api.snapshotSettings(foreign, "completed", tenantId), "INVALID_DATA", "Mandantenfremde Lizenz");
          const future = runtimeFixture();
          future.license = { ...first.license, formatVersion: 3 };
          assertThrows(() => api.snapshotSettings(future, "completed", tenantId), "UNSUPPORTED_FORMAT", "Künftiges Lizenzformat");
          const ambiguous = runtimeFixture();
          ambiguous.license = { ...first.license, serverTenantId: "tenant_server_1", linkedAt: null };
          assertThrows(() => api.snapshotSettings(ambiguous, "completed", tenantId), "INVALID_DATA", "Widersprüchliche Serververknüpfung");
          const incomplete = runtimeFixture();
          incomplete.license = { licenseId: first.license.licenseId };
          assertThrows(() => api.snapshotSettings(incomplete, "completed", tenantId), "INVALID_DATA", "Unvollständige Lizenz");
          const empty = recordFixture(tenantId, "completed");
          empty.license = {};
          assertThrows(() => api.normalizeSettingsRecord(empty, first, tenantId), "INVALID_DATA", "Leeres Lizenzobjekt");
        }
      },
      {
        name: "LICENSE-001 wird idempotent zu V2 migriert und erhält Lizenz- sowie Geräte-ID",
        run: async () => {
          const tenantId = "test-license-legacy";
          const defaults = recordFixture(tenantId, "completed");
          const legacy = api.legacySettingsView(defaults);
          delete legacy.license;
          const normalized = api.prepareHistoricalSettingsRecord(legacy, defaults, tenantId);
          assert(normalized.compatibilityCodes.includes("LICENSE_MODEL_ADDED"), "Historische Settings weisen die lokale Lizenzerweiterung nicht aus");
          assertEquivalent(normalized.record.license, defaults.license, "Historische Settings erhielten keine stabile lokale Standardbindung");

          const preserved = api.normalizeSettingsRecord(defaults, defaults, tenantId);
          assertDeepEqual(preserved.record.license, defaults.license, "Vorhandene Lizenzbindung wurde bei der Normalisierung verändert");
          const v1 = api.legacySettingsView(defaults);
          v1.license = legacyLicenseFixture(tenantId);
          const prepared = api.prepareHistoricalSettingsRecord(v1, defaults, tenantId);
          assert(prepared.compatible && prepared.changed, "Eindeutige LICENSE-001-Migration wurde nicht freigegeben");
          assert(prepared.compatibilityCodes.includes("LICENSE_REFERENCE_V2_MIGRATED"), "LICENSE-001→V2-Migrationscode fehlt");
          assertEqual(prepared.record.license.licenseId, v1.license.licenseId, "Historische Lizenz-ID wurde verändert");
          assertEqual(api.legacyLicenseRuntimeHint(v1.license, tenantId).deviceId, v1.license.deviceId, "Historische Geräte-ID wurde nicht als Runtime-Hinweis erhalten");
          const repeated = api.prepareHistoricalSettingsRecord(prepared.record, defaults, tenantId);
          assert(!repeated.changed, "LICENSE-001→V2-Migration ist nicht idempotent");
          const newer = clone(defaults);
          newer.license.formatVersion = 3;
          assertThrows(() => api.normalizeSettingsRecord(newer, defaults, tenantId), "UNSUPPORTED_FORMAT", "Neuere Lizenzbindung");
        }
      },
      {
        name: "LICENSE-005 zeigt V2 und sicheren Runtime-Status ohne Aktivierungsbehauptung",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für LICENSE-002 konnte nicht geladen werden");
          const source = await response.text();
          const renderStart = source.indexOf("function renderLicenseSettings()");
          const renderEnd = source.indexOf("function renderTseSettings()", renderStart);
          assert(renderStart > 0 && renderEnd > renderStart, "Lizenz- und Geräteseite fehlt");
          const renderSource = source.slice(renderStart, renderEnd);
          assert(source.includes('{ id: "settings-license", icon: "✓", title: "Lizenz & Gerät"'), "Einstellungsbereich Lizenz & Gerät fehlt");
          assert(source.includes('else if (state.route === "settings-license") renderLicenseSettings()'), "Lizenzroute verwendet nicht die zentrale Ansicht");
          ["Lizenz-ID", "Lokaler Mandant", "Lizenzdienst-Mandant", "Produkt", "Verknüpfung", "Geräteschlüssel", "Schlüsselprüfung", "Sicherer Vergleichswert", "Lizenznachweis", "Technischer Status"].forEach(label => {
            assert(renderSource.includes(label), `Lizenzangabe fehlt: ${label}`);
          });
          ["licenseId", "localTenantId", "serverTenantId", "productId", "majorVersion", "linkedAt"].forEach(field => {
            assert(renderSource.includes(`license.${field}`), `Vorhandenes Lizenzfeld wird nicht angezeigt: ${field}`);
          });
          assert(!renderSource.includes("<form") && !renderSource.includes("<input"), "Lizenzdaten sind entgegen LICENSE-002 bearbeitbar");
          assert(!/license\.(?:licenseId|localTenantId|serverTenantId|productId|majorVersion|linkedAt)\s*=/.test(renderSource), "Lizenzansicht verändert das V2-Datenmodell");
          assert(!/<strong>Aktiv<\/strong>|Testzeitraum aktiv|Trial aktiv/i.test(renderSource), "Lokale Vorbereitung täuscht Lizenzautorität vor");
          assert(!/Gerät wechseln|Gerätebindung aufheben|neues Gerät aktivieren|Notfallübernahme/i.test(renderSource), "LICENSE-002 täuscht bereits einen Gerätewechsel vor");
        }
      },
      {
        name: "Erststart liefert null und initialisiert Settings-, Katalog-, Kunden-, Beleg- und Gutscheinschema",
        run: async () => {
          const persistence = context.makeClient("first-start");
          const database = await persistence.openDatabase();
          assertEqual(database.name, context.databaseName, "Falsche Testdatenbank geöffnet");
          assertEqual(database.version, api.constants.databaseVersion, "Falsche Schema-Version");
          assert(database.objectStoreNames.contains(api.constants.storeName), "Settings-Store fehlt");
          assert(database.objectStoreNames.contains(api.constants.catalogStoreName), "Katalog-Store fehlt");
          assert(database.objectStoreNames.contains(api.constants.customersStoreName), "Kunden-Store fehlt");
          assert(database.objectStoreNames.contains(api.constants.receiptsStoreName), "Receipt-Store fehlt");
          assert(database.objectStoreNames.contains(api.constants.vouchersStoreName), "Voucher-Store fehlt");
          assert(database.objectStoreNames.contains(api.constants.licenseRuntimeStoreName), "licenseRuntime-Store fehlt");
          assert(!database.objectStoreNames.contains("licenses"), "Es wurde ein paralleler Lizenz-Fachstore angelegt");
          assertEqual(await persistence.readSettings(), null, "Leerer Tenant muss null liefern");
          assertEqual(await persistence.readCatalog(), null, "Leerer Katalog-Tenant muss null liefern");
          assertEqual(await persistence.readCustomers(), null, "Leerer Kunden-Tenant muss null liefern");
          assertEqual(await persistence.readReceipts(), null, "Leerer Beleg-Tenant muss null liefern");
          assertEqual(await persistence.readVouchers(), null, "Leerer Gutschein-Tenant muss null liefern");
        }
      },
     {
       name: "Produktiver Erststart enthält ausschließlich neutrale technische Defaults und keine Geschäftsdaten",
        run: async () => {
          const runtime = freshRuntimeFixture("test-fresh-defaults");
          assertEqual(runtime.businessAreas.length, 1, "Erststart benötigt genau einen neutralen Geschäftsbereich");
          assertEqual(runtime.businessAreas[0].id, "general", "Erststart verwendet keinen neutralen Geschäftsbereich");
          assertEqual(runtime.serviceLocations.length, 1, "Erststart benötigt genau einen neutralen Leistungsort");
          assertEqual(runtime.categories.length, 0, "Erststart enthält Kategorien");
          assertEqual(Object.values(runtime.catalog).flat().length, 0, "Erststart enthält Leistungen oder Produkte");
          assertEqual(runtime.customers.length, 0, "Erststart enthält Kunden");
          assertEqual(runtime.receipts.length, 0, "Erststart enthält Belege, Stornos oder Gutschriften");
          assertEqual(runtime.vouchers.length, 0, "Erststart enthält Gutscheine");
          assertEqual(runtime.logoAssets.length, 0, "Erststart enthält Logoassets");
          assertEqual(runtime.company.name, "", "Erststart enthält eine Geschäftsbezeichnung");
          assertEqual(runtime.company.owner, "", "Erststart enthält eine Unternehmerangabe");
          assertEqual(runtime.company.contactPerson, "", "Erststart enthält einen Ansprechpartner");
          assertEqual(runtime.company.logo, null, "Erststart enthält ein Unternehmenslogo");
          assertEqual(runtime.receiptSettings.nextNumber, 1, "Erststart beginnt nicht mit der ersten Belegnummer");
          assertEqual(runtime.receiptSettings.yearPrefix, String(new Date().getFullYear()), "Erststart verwendet nicht das aktuelle Belegjahr");
          assertEqual(runtime.taxSettings.status, "undecided", "Steuerstatus wurde ohne Nutzerentscheidung vorbelegt");
          assertDeepEqual(runtime.paymentChoices.filter(choice => choice.active).map(choice => choice.id), ["cash", "ec", "voucher"], "Produktive Standard-Zahlungsarten sind inkonsistent");
          assertEqual(runtime.tseSettings.setupStatus, undefined, "Erststart täuscht eine eingerichtete TSE vor");
          assertEqual(runtime.historicalDemoRepairReceipts.length, 4, "Historische Reparaturquelle ist nicht exakt begrenzt");
          assertEqual(runtime.historicalDemoRepairVouchers.length, 4, "Historische Gutschein-Reparaturquelle ist nicht exakt begrenzt");
        }
     },
      {
        name: "LICENSE-005 migriert IndexedDB 5→6 ohne Fachstore-Veränderung",
        run: async () => {
          const databaseName = createDatabaseName();
          const tenantId = "test-license-schema-upgrade";
          const snapshot = completeTenantSnapshotFixture(tenantId);
          snapshot.appDataSchemaVersion = 5;
          snapshot.stores.settings = api.legacySettingsView(snapshot.stores.settings);
          snapshot.stores.settings.license = legacyLicenseFixture(tenantId, {
            licenseId: "license_schema_legacy",
            deviceId: "device_schema_legacy"
          });
          await createLegacyV5Database(databaseName, snapshot.stores);
          const persistence = api.createSettingsPersistence({ databaseName, tenantId });
          try {
            const database = await persistence.openDatabase();
            assertEqual(database.version, api.constants.databaseVersion, "IndexedDB wurde nicht auf das aktuelle Schema angehoben");
            ["settingsStoreName", "catalogStoreName", "customersStoreName", "receiptsStoreName", "vouchersStoreName", "licenseRuntimeStoreName"].forEach(constantName => {
              assert(database.objectStoreNames.contains(api.constants[constantName]), `Store fehlt nach 5→6: ${constantName}`);
            });
            const migratedSettings = await persistence.readSettings();
            assertEqual(migratedSettings.license.formatVersion, 2, "Schema-Upgrade hat die portable Lizenzreferenz nicht migriert");
            assertDeepEqual(await persistence.readCatalog(), snapshot.stores.catalog, "Schema-Upgrade veränderte den Katalogstore");
            assertDeepEqual(await persistence.readCustomers(), snapshot.stores.customers, "Schema-Upgrade veränderte den Kundenstore");
            assertDeepEqual(await persistence.readReceipts(), snapshot.stores.receipts, "Schema-Upgrade veränderte den Receipt-Store");
            assertDeepEqual(await persistence.readVouchers(), snapshot.stores.vouchers, "Schema-Upgrade veränderte den Voucher-Store");
            const prepared = api.prepareHistoricalSettingsRecord(migratedSettings, migratedSettings, tenantId);
            assert(prepared.compatible && !prepared.changed, "Schema-9-Settings sind nach der Migration nicht idempotent");
            const runtime = await persistence.ensureLicenseRuntime(migratedSettings.license);
            assert(/^device_[A-Za-z0-9._:-]+$/.test(runtime.deviceId), "Lokale Geräte-ID wurde nach der Migration nicht sicher initialisiert");
            assertEqual(runtime.licenseId, "license_schema_legacy", "Historische Lizenz-ID ging bei 5→6 verloren");
          } finally {
            persistence.closeDatabase();
            await new Promise(resolve => setTimeout(resolve, 0));
            await deleteTestDatabase(databaseName);
          }
        }
      },
      {
        name: "LICENSE-005 persistiert genau ein nicht exportierbares P-256-Geräteschlüsselpaar",
        run: async () => {
          const persistence = context.makeClient("license-runtime-key");
          const settings = recordFixture(persistence.tenantId, "completed");
          await persistence.writeSettings(settings);
          const first = await persistence.ensureLicenseRuntime(settings.license);
          assertEqual(first.formatVersion, 1, "Falsche Runtime-Formatversion");
          assertEqual(first.localTenantId, persistence.tenantId, "Runtime gehört zum falschen Mandanten");
          assert(/^device_[A-Za-z0-9._:-]+$/.test(first.deviceId), "Runtime-Geräte-ID ist nicht opak");
          assertEqual(first.devicePrivateKey.type, "private", "Privater CryptoKey fehlt");
          assertEqual(first.devicePrivateKey.extractable, false, "Privater CryptoKey ist exportierbar");
          assertEqual(first.devicePrivateKey.algorithm.name, "ECDSA", "Falscher Schlüsselalgorithmus");
          assertEqual(first.devicePrivateKey.algorithm.namedCurve, "P-256", "Falsche Schlüsselkurve");
          assertEqual(first.devicePublicKey.extractable, true, "Öffentlicher CryptoKey ist nicht exportierbar");
          const publicJwk = await crypto.subtle.exportKey("jwk", first.devicePublicKey);
          assertEqual(publicJwk.crv, "P-256", "Öffentlicher Schlüssel ist nicht P-256");
          let privateExported = false;
          try {
            await crypto.subtle.exportKey("jwk", first.devicePrivateKey);
            privateExported = true;
          } catch (error) {
            assert(error instanceof DOMException || error instanceof Error, "Privatkey-Export scheiterte ohne Fehlerobjekt");
          }
          assert(!privateExported, "Privater Geräteschlüssel konnte exportiert werden");
          await licenseRuntimeApi.validateDeviceIdentity(first.devicePrivateKey, first.devicePublicKey, first.devicePublicKeyThumbprint);
          persistence.closeDatabase();
          const reloaded = await persistence.readLicenseRuntime();
          assertEqual(reloaded.deviceId, first.deviceId, "Geräte-ID wurde beim Reload regeneriert");
          assertEqual(reloaded.devicePublicKeyThumbprint, first.devicePublicKeyThumbprint, "Geräteschlüssel wurde beim Reload regeneriert");
          const ensuredAgain = await persistence.ensureLicenseRuntime(settings.license);
          assertEqual(ensuredAgain.devicePublicKeyThumbprint, first.devicePublicKeyThumbprint, "Wiederholte Initialisierung ersetzte den Schlüssel");
          await persistence.writeSettings({
            ...settings,
            licenseRuntime: { signedLicenseToken: "forbidden", devicePrivateKey: "forbidden" }
          });
          assert(!hasOwn(await persistence.readSettings(), "licenseRuntime"), "Runtime-Daten wurden in den Settings-Store übernommen");
          const complete = completeTenantSnapshotFixture(persistence.tenantId);
          complete.stores.settings = settings;
          await persistence.writeCatalog(complete.stores.catalog);
          await persistence.writeCustomers(complete.stores.customers);
          await seedBusinessRecordForTest(persistence, "receipts", complete.stores.receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", complete.stores.vouchers);
          const tenantSnapshot = await persistence.exportTenantSnapshot();
          assert(!hasOwn(tenantSnapshot.stores, "licenseRuntime"), "Tenant-Snapshot enthält den Runtime-Store");
          const serializedSnapshot = JSON.stringify(tenantSnapshot);
          ["devicePrivateKey", "devicePublicKey", "devicePublicKeyThumbprint", "signedLicenseToken", first.deviceId].forEach(forbidden => {
            assert(!serializedSnapshot.includes(forbidden), `Tenant-Snapshot enthält Runtime-Daten: ${forbidden}`);
          });
          await persistence.restoreTenantSnapshot(tenantSnapshot);
          const afterRestore = await persistence.readLicenseRuntime();
          assertEqual(afterRestore.devicePublicKeyThumbprint, first.devicePublicKeyThumbprint, "Restore ersetzte den lokalen Geräteschlüssel");
          const status = await persistence.inspectLocalLicenseRuntime(settings.license);
          assertEqual(status.code, "LICENSE_RUNTIME_READY_UNLINKED", "Lokale Runtime täuscht einen Serverstatus vor");
          assertEqual(status.keyValidationStatus, "verified", "Lokaler Signatur-Selbsttest wurde nicht bestätigt");
          assert(/^P256-[A-Za-z0-9_-]{8}-[A-Za-z0-9_-]{8}$/.test(status.keyComparisonValue), "Sicherer Schlüsselvergleichswert fehlt");
          assert(!status.keyComparisonValue.includes(first.deviceId), "Schlüsselvergleichswert enthält die Geräte-ID");
          assert(!status.keyComparisonValue.includes(first.devicePublicKeyThumbprint), "Schlüsselvergleichswert enthält den vollständigen Thumbprint");
          assert(!["deviceId", "devicePrivateKey", "devicePublicKey", "devicePublicKeyThumbprint", "signedLicenseToken"].some(key => hasOwn(status, key)), "Sicherer Runtime-Status enthält geheime oder exportgesperrte Felder");
          assertEqual(status.accessMode, "not_enforced", "LICENSE-005 aktiviert unerwartet eine Produktsperre");
        }
      },
      {
        name: "LICENSE-005 prüft Compact-JWS strikt und vertraut nie ungeprüften Signaturen",
        run: async () => {
          const encode = value => {
            const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
            let binary = "";
            bytes.forEach(byte => { binary += String.fromCharCode(byte); });
            return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
          };
          const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
          assertEqual(pair.publicKey.type, "public", "Test-Prüfschlüssel besitzt den falschen Typ");
          assertEqual(pair.publicKey.algorithm.name, "ECDSA", "Test-Prüfschlüssel besitzt den falschen Algorithmus");
          assertEqual(pair.publicKey.algorithm.namedCurve, "P-256", "Test-Prüfschlüssel besitzt die falsche Kurve");
          assert(Array.from(pair.publicKey.usages).includes("verify"), "Test-Prüfschlüssel besitzt keine Verify-Verwendung");
          const deviceIdentity = await licenseRuntimeApi.createDeviceIdentity();
          const header = { alg: "ES256", typ: "frecka-license+jwt", kid: "key_test_1" };
          const claims = {
            iss: "https://license.frecka.app", aud: "frecka-pwa", sub: "license_test_1", jti: "token_test_1",
            iat: 2000000000, nbf: 1999999940, exp: 2000100000, token_version: 1, tenant_id: "tenant_server_1",
            device_id: "device_test_1", binding_version: 1, license_status: "active", trial_ends_at: null,
            product_id: "frecka.core", product_major: 1, entitlements: ["frecka.core.v1"],
            next_validation_at: 2000050000, cnf: { jkt: deviceIdentity.publicKeyThumbprint }
          };
          const compact = async (tokenHeader = header, tokenClaims = claims, signingKey = pair.privateKey) => {
            const signingInput = encode(new TextEncoder().encode(JSON.stringify(tokenHeader))) + "." + encode(new TextEncoder().encode(JSON.stringify(tokenClaims)));
            const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, signingKey, new TextEncoder().encode(signingInput)));
            return signingInput + "." + encode(signature);
          };
          const token = await compact();
          const inspected = licenseRuntimeApi.inspectCompactJws(token);
          assertEqual(inspected.verificationStatus, "unverified", "Strukturprüfung behandelte die Signatur als gültig");
          await assertRejects(() => licenseRuntimeApi.verifyCompactJws(token), "LICENSE_TOKEN_TRUST_MISSING", "Token ohne Vertrauensschlüssel");
          const verified = await licenseRuntimeApi.verifyCompactJws(token, {
            trustedPublicKey: pair.publicKey, expectedIssuer: claims.iss, expectedAudience: claims.aud,
            expectedLicenseId: claims.sub, expectedServerTenantId: claims.tenant_id, expectedDeviceId: claims.device_id,
            expectedBindingVersion: claims.binding_version, expectedPublicKeyThumbprint: claims.cnf.jkt, expectedKeyId: header.kid
          });
          assertEqual(verified.verificationStatus, "verified", "Testfixture wurde mit explizitem Vertrauensschlüssel nicht verifiziert");
          assertThrows(() => licenseRuntimeApi.inspectCompactJws("a.b"), "LICENSE_TOKEN_SYNTAX_INVALID", "Unvollständiges Compact-JWS");
          const algorithmNoneToken = await compact({ ...header, alg: "none" });
          const wrongAlgorithmToken = await compact({ ...header, alg: "HS256" });
          assertThrows(() => licenseRuntimeApi.inspectCompactJws(algorithmNoneToken), "LICENSE_TOKEN_ALGORITHM_UNSUPPORTED", "alg:none");
          assertThrows(() => licenseRuntimeApi.inspectCompactJws(wrongAlgorithmToken), "LICENSE_TOKEN_ALGORITHM_UNSUPPORTED", "Falscher Algorithmus");
          const noKid = { alg: "ES256", typ: "frecka-license+jwt" };
          const noKidToken = await compact(noKid);
          const criticalHeaderToken = await compact({ ...header, crit: ["x"] });
          const unknownClaimToken = await compact(header, { ...claims, unexpected: true });
          const wrongClaimTypeToken = await compact(header, { ...claims, exp: "2000100000" });
          assertThrows(() => licenseRuntimeApi.inspectCompactJws(noKidToken), "LICENSE_TOKEN_KEY_ID_MISSING", "Fehlendes kid");
          assertThrows(() => licenseRuntimeApi.inspectCompactJws(criticalHeaderToken), "LICENSE_TOKEN_HEADER_UNSUPPORTED", "Unbekannter kritischer Header");
          assertThrows(() => licenseRuntimeApi.inspectCompactJws(unknownClaimToken), "LICENSE_TOKEN_CLAIMS_UNSUPPORTED", "Unbekannter Claim");
          assertThrows(() => licenseRuntimeApi.inspectCompactJws(wrongClaimTypeToken), "LICENSE_TOKEN_CLAIMS_INVALID", "Falscher Claimtyp");
          const tokenSegments = token.split(".");
          const manipulated = tokenSegments[0] + "." + encode(new TextEncoder().encode(JSON.stringify({ ...claims, device_id: "device_other" }))) + "." + tokenSegments[2];
          await assertRejects(() => licenseRuntimeApi.verifyCompactJws(manipulated, {
            trustedPublicKey: pair.publicKey, expectedIssuer: claims.iss, expectedAudience: claims.aud,
            expectedLicenseId: claims.sub, expectedServerTenantId: claims.tenant_id, expectedDeviceId: "device_other",
            expectedBindingVersion: claims.binding_version, expectedPublicKeyThumbprint: claims.cnf.jkt, expectedKeyId: header.kid
          }), "LICENSE_TOKEN_SIGNATURE_INVALID", "Manipulierter Payload");
        }
      },
      {
        name: "Produktiver Erststart projiziert leere Fachstores ohne historische Reparaturdaten",
        run: async () => {
          const tenantId = "test-fresh-projection";
          const runtime = freshRuntimeFixture(tenantId);
          const settings = api.snapshotSettings(runtime, "not-started", tenantId);
          const catalog = api.snapshotCatalog(runtime, tenantId);
          const customers = api.snapshotCustomers(runtime, tenantId);
          const receipts = api.snapshotReceipts(runtime, tenantId);
          const vouchers = api.snapshotVouchers(runtime, tenantId);
          assertEqual(settings.setup.status, "not-started", "Ersteinrichtung wurde ohne Nutzeraktion abgeschlossen");
          assertEqual(settings.users.length, 1, "Technischer Erststartbenutzer fehlt");
          assertEqual(settings.users[0].tenantId, tenantId, "Erststartbenutzer gehört zum falschen Mandanten");
          assertEqual(settings.license.localTenantId, tenantId, "Lokale Lizenzgrundlage gehört zum falschen Mandanten");
          assertEqual(settings.tseSettings.enabled, false, "TSE ist beim Erststart aktiv");
          assertEqual(settings.tseSettings.setupStatus, "not-configured", "TSE ist beim Erststart als eingerichtet markiert");
          assertEqual(settings.logoAssets.length, 0, "Settings-Snapshot enthält Logoassets");
          assertEqual(catalog.categories.length, 0, "Katalog-Snapshot enthält Kategorien");
          assertEqual(catalog.items.length, 0, "Katalog-Snapshot enthält Positionen");
          assertEqual(customers.customers.length, 0, "Kunden-Snapshot enthält Datensätze");
          assertEqual(receipts.receipts.length, 0, "Beleg-Snapshot enthält Datensätze");
          assertEqual(vouchers.vouchers.length, 0, "Gutschein-Snapshot enthält Datensätze");
        }
      },
      {
        name: "Erste Beleg-, Storno-, Gutschrift- und Gutscheinverkaufsnummer starten kollisionsfrei",
        run: async () => {
          const completedYear = "2030";
          const correctionYear = String(new Date().getFullYear());
          const receiptClient = context.makeClient("fresh-number-receipt");
          const receiptRuntime = freshRuntimeFixture(receiptClient.tenantId);
          const receiptSettings = api.snapshotSettings(receiptRuntime, "completed", receiptClient.tenantId);
          api.activeCompanyProfile(receiptSettings).taxSettings.status = "vat";
          const emptyReceipts = api.snapshotReceipts(receiptRuntime, receiptClient.tenantId);
          const normal = await receiptClient.commitReceipt(receiptDraftFixture("fresh-receipt", {
            businessAreaId: "general",
            businessAreaSnapshot: { id: "general", label: "Geschäftsbereich", visibleName: "" },
            serviceLocationId: "location-default",
            serviceLocationSnapshot: { id: "location-default", name: "Leistungsort", street: "", zip: "", city: "" },
            customerId: null,
            customerSnapshot: null
          }), receiptSettings, emptyReceipts);
          assertEqual(normal.receipt.number, `${completedYear}-000001`, "Erster normaler Beleg verwendete nicht das fachliche Abschlussjahr");
          assertEqual(normal.settingsRecord.receiptSettings.nextNumber, 2, "Nummernstand wurde nach erstem Beleg nicht fortgeschrieben");

          const cancellation = await receiptClient.commitReceiptCorrection(normal.receipt.id, {
            id: "fresh-cancellation",
            type: "cancellation",
            total: -39,
            items: normal.receipt.items.map(item => ({ ...item, unitPrice: -39, total: -39 })),
            completedAt: new Date().toISOString(),
            sourceActivityDate: "14.08.2026 · 12:00",
            activity: []
          }, normal.receiptsRecord);
          assertEqual(cancellation.receipt.number, `ST-${correctionYear}-000101`, "Erstes Storno erhielt nicht Nummer 000101");

          const creditClient = context.makeClient("fresh-number-credit");
          const creditRuntime = freshRuntimeFixture(creditClient.tenantId);
          const creditSettings = api.snapshotSettings(creditRuntime, "completed", creditClient.tenantId);
          api.activeCompanyProfile(creditSettings).taxSettings.status = "vat";
          const creditSource = await creditClient.commitReceipt(receiptDraftFixture("fresh-credit-source", {
            businessAreaId: "general",
            serviceLocationId: "location-default",
            serviceLocationSnapshot: { id: "location-default", name: "Leistungsort", street: "", zip: "", city: "" },
            customerId: null,
            customerSnapshot: null
          }), creditSettings, api.snapshotReceipts(creditRuntime, creditClient.tenantId));
          const credit = await creditClient.commitReceiptCorrection(creditSource.receipt.id, {
            id: "fresh-credit",
            type: "credit",
            reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }],
            total: -10,
            items: [{ title: "Gutschrift", quantity: 1, unitPrice: -10, total: -10 }],
            completedAt: new Date().toISOString(),
            sourceActivityDate: "14.08.2026 · 12:05",
            isFull: false
          }, creditSource.receiptsRecord);
          assertEqual(credit.receipt.number, `GS-${correctionYear}-000101`, "Erste Gutschrift erhielt nicht Nummer 000101");

          const voucherClient = context.makeClient("fresh-number-voucher");
          const voucherRuntime = freshRuntimeFixture(voucherClient.tenantId);
          const voucherSettings = api.snapshotSettings(voucherRuntime, "completed", voucherClient.tenantId);
          const voucherRecord = api.snapshotVouchers(voucherRuntime, voucherClient.tenantId);
          const voucher = voucherDraftFixture("fresh-voucher", {
            reference: "vch_fresh_start",
            code: "FRKA-FRESH-001",
            customer: null,
            customerId: null,
            customerSnapshot: null
          });
          const voucherReceipt = voucherSaleReceiptFixture(voucher);
          voucherReceipt.businessAreaId = "general";
          voucherReceipt.serviceLocationId = "location-default";
          voucherReceipt.serviceLocationSnapshot = { id: "location-default", name: "Leistungsort", street: "", zip: "", city: "" };
          voucherReceipt.customerId = null;
          voucherReceipt.customerSnapshot = null;
          const voucherSale = await voucherClient.commitVoucherSale(
            voucherReceipt,
            voucher,
            await configuredVoucherSaleFixture(voucherClient, voucherSettings),
            api.snapshotReceipts(voucherRuntime, voucherClient.tenantId),
            voucherRecord
          );
          assertEqual(voucherSale.receipt.number, `${completedYear}-000001`, "Erster Gutscheinverkaufsbeleg verwendete nicht das fachliche Abschlussjahr");
          assertEqual(voucherSale.voucher.saleReceipt.number, `${completedYear}-000001`, "Gutschein und Verkaufsbeleg sind nicht identisch nummeriert verknüpft");
        }
      },
      {
        name: "Bestehende Mandantendaten haben Vorrang vor neutralen Erststartdefaults",
        run: async () => {
          const tenantId = "test-existing-tenant-preserved";
          const runtime = freshRuntimeFixture(tenantId);
          const defaultsSettings = api.snapshotSettings(runtime, "not-started", tenantId);
          const defaultsCatalog = api.snapshotCatalog(runtime, tenantId);
          const defaultsCustomers = api.snapshotCustomers(runtime, tenantId);
          const defaultsReceipts = api.snapshotReceipts(runtime, tenantId);
          const defaultsVouchers = api.snapshotVouchers(runtime, tenantId);
          const existingSettings = recordFixture(tenantId, "completed");
          const existingCatalog = catalogRecordFixture(tenantId);
          const existingCustomers = customersRecordFixture(tenantId);
          const existingReceipts = receiptsRecordFixture(tenantId);
          const existingVouchers = vouchersRecordFixture(tenantId);

          const settings = api.normalizeSettingsRecord(existingSettings, defaultsSettings, tenantId).record;
          const catalog = api.normalizeCatalogRecord(existingCatalog, defaultsCatalog, settings.businessAreas, tenantId).record;
          const customers = api.normalizeCustomersRecord(existingCustomers, defaultsCustomers, tenantId).record;
          const receipts = api.normalizeReceiptsRecord(existingReceipts, defaultsReceipts, tenantId).record;
          const vouchers = api.normalizeVouchersRecord(existingVouchers, defaultsVouchers, tenantId).record;
          assertEqual(settings.company.name, "Teststudio Nord", "Bestehende Unternehmensdaten wurden durch Erststartdefaults ersetzt");
          assertEqual(settings.receiptSettings.nextNumber, 77, "Bestehender Nummernstand wurde durch Erststartdefaults ersetzt");
          assertEqual(settings.setup.status, "completed", "Bestehender Einrichtungsstatus wurde zurückgesetzt");
          assertEqual(catalog.items.length, 2, "Bestehender Katalog wurde geleert");
          assertEqual(customers.customers.length, 2, "Bestehende Kunden wurden geleert");
          assertEqual(receipts.receipts.length, 1, "Bestehende Belege wurden geleert");
          assertEqual(vouchers.vouchers.length, 1, "Bestehende Gutscheine wurden geleert");
        }
      },
      {
        name: "Vollständiger Settings-Roundtrip",
        run: async () => {
          const persistence = context.makeClient("roundtrip");
          const requested = recordFixture(persistence.tenantId, "started");
          const written = await persistence.writeSettings(requested);
          const stored = await persistence.readSettings();
          assertEqual(stored.company.name, "Teststudio Nord", "Unternehmensdaten fehlen");
          assertEqual(stored.company.street, "Testweg 10", "Unternehmensanschrift fehlt");
          assertEqual(stored.taxSettings.defaultRate, 19, "Steuerstatus fehlt");
          assertDeepEqual(stored.taxSettings.rates.filter(rate => rate.active).map(rate => rate.rate), [19, 7], "Aktive Steuersätze fehlen");
          assertEqual(stored.receiptSettings.nextNumber, 77, "Nummernkreis fehlt");
          assertEqual(stored.receiptSettings.footerText, "Test-Fußtext", "Beleg-Fußtext fehlt");
          assertEqual(stored.receiptSettings.thankYouText, "Danke für den Test.", "Beleg-Dankestext fehlt");
          assertEqual(stored.receiptSettings.currency, "EUR", "Währung wurde verändert");
          assertDeepEqual(stored.paymentChoices.map(choice => choice.id), ["cash", "ec", "voucher"], "Zahlungsarten oder Reihenfolge fehlen");
          assertEqual(stored.businessAreas.length, 2, "Geschäftsbereiche fehlen");
          assertEqual(stored.businessAreas.find(area => area.isDefault)?.id, "hair", "Standard-Geschäftsbereich fehlt");
          assertEqual(stored.serviceLocations.find(location => location.id === "location-mobile")?.taxNumber, "LOCATION-200", "Abweichende Leistungsort-Steuernummer fehlt");
          assertDeepEqual(stored.businessAreas.find(area => area.id === "hair")?.logo, logoReferenceFixture(businessAreaLogoFixture()), "Geschäftsbereichslogo-Referenz fehlt");
          assertDeepEqual(stored.logoAssets.find(asset => asset.assetId === "business-logo-hair"), logoAssetFixture(businessAreaLogoFixture()), "Geschäftsbereichslogo-Asset fehlt");
          assertEqual(stored.setup.status, "started", "Einrichtungsstatus fehlt");
          assertEqual(stored.users.length, 1, "Lokaler Benutzer fehlt im Settings-Store");
          assertEqual(stored.users[0].tenantId, persistence.tenantId, "Persistierter Benutzer gehört zum falschen Mandanten");
          assertEqual(stored.activeUserId, stored.users[0].id, "Persistierter aktiver Benutzer ist nicht eindeutig");
          assertEqual(stored.license.localTenantId, persistence.tenantId, "Persistierte Lizenz gehört zum falschen Mandanten");
          assertEqual(stored.license.licenseId, requested.license.licenseId, "Persistierte Lizenz-ID wurde verändert");
          assertEqual(stored.license.serverTenantId, null, "Persistierte Lizenz täuscht eine Serverbindung vor");
          assert(!Number.isNaN(Date.parse(written.updatedAt)), "updatedAt ist kein gültiger Zeitstempel");
          assertEqual(stored.tenantId, persistence.tenantId, "Tenant-ID wurde verändert");
        }
      },
      {
        name: "Mehrere Leistungsorte, n:m-Zuordnung und Standardorte",
        run: async () => {
          const persistence = context.makeClient("locations");
          const defaults = recordFixture(persistence.tenantId);
          await persistence.writeSettings(defaults);
          const stored = await persistence.readSettings();
          const normalized = api.normalizeSettingsRecord(stored, defaults, persistence.tenantId).record;
          assertEqual(normalized.serviceLocations.length, 2, "Leistungsortliste wurde reduziert");
          assertDeepEqual(normalized.serviceLocations[0].businessAreaIds, ["hair", "coaching"], "n:m-Zuordnung am ersten Ort fehlt");
          assertDeepEqual(normalized.serviceLocations[1].businessAreaIds, ["hair", "coaching"], "n:m-Zuordnung am zweiten Ort fehlt");
          assertEqual(normalized.businessAreas.find(area => area.id === "hair")?.defaultServiceLocationId, "location-company", "Standardort Friseur falsch");
          assertEqual(normalized.businessAreas.find(area => area.id === "coaching")?.defaultServiceLocationId, "location-mobile", "Standardort Coaching falsch");
          assertEqual(normalized.serviceLocations[1].street, "Nebenstraße", "Eigene Leistungsortadresse fehlt");
          assertEqual(normalized.serviceLocations[1].taxNumber, "LOCATION-200", "Optionale Leistungsort-Steuernummer ging verloren");
          assertEqual(normalized.company.street, "Testweg 10", "Unternehmensanschrift wurde mit Leistungsort vermischt");
        }
      },
      {
        name: "Ungültige Schema-8-Referenzen werden vor der Profilmigration fail closed abgewiesen",
        run: async () => {
          const tenantId = "test-normalization";
          const defaults = recordFixture(tenantId, "not-started");
          const raw = {
            formatVersion: 1,
            tenantId,
            company: { name: "Teilbestand" },
            businessAreas: [
              { id: "hair", label: "Friseur", active: false, isDefault: false, defaultServiceLocationId: "missing-location" },
              { id: "coaching", label: "Coaching", active: false, isDefault: true, defaultServiceLocationId: "ghost-location" }
            ],
            serviceLocations: [
              {
                id: "location-repair",
                name: "Reparierter Ort",
                addressMode: "own",
                street: "Prüfstraße",
                houseNumber: "1",
                zip: "11111",
                city: "Prüfort",
                active: true,
                businessAreaIds: ["hair", "unknown-area"]
              }
            ]
          };
          const before = clone(raw);
          const prepared = api.prepareHistoricalSettingsRecord(raw, defaults, tenantId);
          assert(!prepared.compatible && !prepared.changed, "Mehrdeutiger Schema-8-Bestand wurde automatisch repariert");
          assert(prepared.blockedCode, "Abbruchgrund der kontrollierten Migration fehlt");
          assertDeepEqual(raw, before, "Fail-closed-Prüfung hat historische Eingabedaten verändert");
        }
      },
      {
        name: "Unbekannte Felder bleiben bei Read-Modify-Write erhalten",
        run: async () => {
          const persistence = context.makeClient("unknown-fields");
          const initial = recordFixture(persistence.tenantId);
          initial.futureRoot = { schemaHint: "vNext" };
          initial.company.futureCompanyFlag = "behalten";
          initial.businessAreas[0].futureAreaField = { enabled: true };
          await persistence.writeSettings(initial);

          const next = recordFixture(persistence.tenantId, "completed");
          next.company.name = "Geänderter Name";
          await persistence.writeSettings(next);
          const stored = await persistence.readSettings();
          const normalized = api.normalizeSettingsRecord(stored, next, persistence.tenantId).record;

          assertDeepEqual(stored.futureRoot, { schemaHint: "vNext" }, "Unbekanntes Root-Feld ging verloren");
          assertEqual(stored.company.futureCompanyFlag, "behalten", "Unbekanntes Unternehmensfeld ging verloren");
          assertDeepEqual(stored.businessAreas.find(area => area.id === "hair")?.futureAreaField, { enabled: true }, "Unbekanntes Bereichsfeld ging verloren");
          assertEqual(stored.company.name, "Geänderter Name", "Bekannte Änderung wurde nicht geschrieben");
          assertDeepEqual(normalized.futureRoot, { schemaHint: "vNext" }, "Normalisierung verwarf unbekanntes Root-Feld");
          assertEqual(normalized.company.futureCompanyFlag, "behalten", "Normalisierung verwarf unbekanntes Unternehmensfeld");
        }
      },
      {
        name: "Unternehmens- und Bereichslogos bleiben zentral, ausgeschlossene Geschäftsdaten und Logo-Nebenfelder nicht",
        run: async () => {
          const persistence = context.makeClient("scope-exclusions");
          const record = recordFixture(persistence.tenantId);
          Object.assign(record, {
            catalog: { hair: [{ id: "forbidden-catalog" }] },
            categories: [{ id: "forbidden-category" }],
            customers: [{ id: "forbidden-customer" }],
            receipts: [{ number: "FORBIDDEN-1" }],
            vouchers: [{ code: "FORBIDDEN" }],
            histories: [{ id: "forbidden-history" }],
            drafts: [{ id: "forbidden-draft" }],
            cancellations: [{ id: "forbidden-cancellation" }],
            credits: [{ id: "forbidden-credit" }]
          });
          record.company.logo.privateMetadata = "forbidden";
          record.company.logoData = "forbidden";
          record.businessAreas[0].logo.privateMetadata = "forbidden";
          record.logoAssets[0].privateMetadata = "forbidden";
          record.businessAreas[0].logoFile = "forbidden";
          record.businessAreas[0].logoMode = "custom";

          await persistence.writeSettings(record);
          const stored = await persistence.readSettings();
          const forbiddenKeys = ["catalog", "categories", "customers", "receipts", "vouchers", "histories", "drafts", "cancellations", "credits"];
          forbiddenKeys.forEach(key => assert(!hasOwn(stored, key), `Ausgeschlossenes Root-Feld gespeichert: ${key}`));
          assertDeepEqual(stored.company.logo, logoReferenceFixture(), "Unternehmenslogo-Referenz wurde nicht verlustfrei gespeichert");
          assert(!hasOwn(stored.company.logo, "privateMetadata"), "Unbekanntes Logo-Nebenfeld wurde gespeichert");
          assert(!hasOwn(stored.company, "logoData"), "Nicht freigegebenes Logo-Nebenfeld wurde gespeichert");
          assertDeepEqual(stored.businessAreas[0].logo, logoReferenceFixture(businessAreaLogoFixture()), "Geschäftsbereichslogo-Referenz wurde nicht verlustfrei gespeichert");
          assert(!hasOwn(stored.businessAreas[0].logo, "privateMetadata") && !hasOwn(stored.businessAreas[0], "logoFile"), "Nicht freigegebenes Bereichslogo-Nebenfeld wurde gespeichert");
          assert(!hasOwn(stored.logoAssets[0], "privateMetadata"), "Nicht freigegebenes Asset-Nebenfeld wurde gespeichert");
          assertEqual(stored.businessAreas[0].logoMode, "custom", "Zulässige Branding-Einstellung wurde entfernt");
        }
      },
      {
        name: "Unternehmensfelder, getrennte Adresse und eigener Änderungszeitpunkt überstehen Reload",
        run: async () => {
          const persistence = context.makeClient("company-settings-roundtrip");
          const unrelatedRuntime = runtimeFixture();
          const beforeUnrelatedChange = api.snapshotSettings(unrelatedRuntime, "completed", persistence.tenantId);
          unrelatedRuntime.receiptSettings.footerText = "Nur eine Belegtextänderung";
          const afterUnrelatedChange = api.snapshotSettings(unrelatedRuntime, "completed", persistence.tenantId);
          assertEqual(afterUnrelatedChange.company.updatedAt, beforeUnrelatedChange.company.updatedAt, "Unabhängige Einstellungsänderung hat company.updatedAt verändert");
          const record = recordFixture(persistence.tenantId, "completed");
          Object.assign(record.company, {
            name: "Testatelier",
            owner: "Tessa Beispiel",
            contactPerson: "Alex Kontakt",
            street: "Neue Straße",
            houseNumber: "17 a",
            zip: "93047",
            city: "Regensburg",
            country: "Deutschland",
            phone: "+49 941 123",
            email: "kontakt@test.invalid",
            website: "https://test.invalid/",
            taxNumber: "123/456/789",
            vatId: "DE123456789",
            updatedAt: "2030-02-03T04:05:00.000Z"
          });
          await persistence.writeSettings(record);
          persistence.closeDatabase();
          const stored = await persistence.readSettings();
          assertEqual(stored.company.contactPerson, "Alex Kontakt", "Ansprechpartner ging beim Reload verloren");
          assertEqual(stored.company.street, "Neue Straße", "Straße ging beim Reload verloren");
          assertEqual(stored.company.houseNumber, "17 a", "Hausnummer ging beim Reload verloren");
          assertEqual(stored.company.website, "https://test.invalid/", "Website ging beim Reload verloren");
          assertEqual(stored.company.updatedAt, "2030-02-03T04:05:00.000Z", "Unternehmens-Änderungszeitpunkt wurde überschrieben");
          assertDeepEqual(stored.company.logo, logoReferenceFixture(), "Unternehmenslogo-Referenz ging beim Reload verloren");
          assertDeepEqual(stored.businessAreas.find(area => area.id === "hair")?.logo, logoReferenceFixture(businessAreaLogoFixture()), "Geschäftsbereichslogo-Referenz ging beim Reload verloren");
          assertDeepEqual(api.resolveLogoAsset("company-logo", stored.logoAssets), logoAssetFixture(), "Unternehmenslogo-Asset ging beim Reload verloren");
        }
      },
      {
        name: "Historische kombinierte Straßenangaben werden nicht automatisch zerlegt",
        run: async () => {
          const tenantId = "test-company-legacy-address";
          const defaults = recordFixture(tenantId);
          const legacy = clone(defaults);
          legacy.company.street = "Historischer Weg 12 B";
          delete legacy.company.houseNumber;
          const normalized = api.normalizeSettingsRecord(legacy, defaults, tenantId).record;
          assertEqual(normalized.company.street, "Historischer Weg 12 B", "Historische Straßenangabe wurde verändert");
          assertEqual(normalized.company.houseNumber, "", "Historische Straßenangabe wurde automatisch zerlegt");
        }
      },
      {
        name: "Unternehmens- und Geschäftsbereichslogos akzeptieren nur vollständige PNG-/JPEG-Daten bis 1 MB",
        run: async () => {
          assertDeepEqual(api.normalizeCompanyLogo(companyLogoFixture()), companyLogoFixture(), "Gültiges PNG-Logo wurde verändert");
          const companyJpeg = businessAreaLogoFixture({ id: "company-logo-jpeg", name: "Unternehmenslogo.jpg" });
          assertDeepEqual(api.normalizeCompanyLogo(companyJpeg), companyJpeg, "Gültiges JPEG-Unternehmenslogo wurde verändert");
          assertDeepEqual(api.normalizeBusinessAreaLogo(businessAreaLogoFixture()), businessAreaLogoFixture(), "Gültiges JPEG-Bereichslogo wurde verändert");
          assertThrows(
            () => api.normalizeCompanyLogo(companyLogoFixture({ mimeType: "image/svg+xml", dataUrl: "data:image/svg+xml;base64,PHN2Zy8+" })),
            "INVALID_DATA",
            "SVG-Unternehmenslogo"
          );
          assertThrows(
            () => api.normalizeCompanyLogo(companyLogoFixture({ size: api.constants.companyLogoMaxBytes + 1 })),
            "INVALID_DATA",
            "Unternehmenslogo über 1 MB"
          );
          assertThrows(
            () => api.normalizeCompanyLogo(companyLogoFixture({ size: 7 })),
            "INVALID_DATA",
            "Abweichende Logogröße"
          );
          assertThrows(
            () => api.normalizeCompanyLogo(companyLogoFixture({ mimeType: "image/jpeg", dataUrl: `data:image/jpeg;base64,${tinyPngBase64}` })),
            "INVALID_DATA",
            "Falsche Logo-Dateisignatur"
          );
          assertThrows(
            () => api.normalizeCompanyLogo(companyLogoFixture({ formatVersion: 2 })),
            "UNSUPPORTED_FORMAT",
            "Zukünftiges Logoformat"
          );
          assertThrows(
            () => api.normalizeBusinessAreaLogo(businessAreaLogoFixture({ mimeType: "image/png", dataUrl: `data:image/png;base64,${tinyJpegBase64}` })),
            "INVALID_DATA",
            "Falsche Bereichslogo-Dateisignatur"
          );
          assertThrows(
            () => api.normalizeBusinessAreaLogo(businessAreaLogoFixture({ size: api.constants.companyLogoMaxBytes + 1 })),
            "INVALID_DATA",
            "Geschäftsbereichslogo über 1 MB"
          );
        }
      },
      {
        name: "Logo-Asset-Register versioniert, dedupliziert und erhält historische Versionen",
        run: async () => {
          const migrated = api.snapshotSettings(runtimeFixture(), "completed", "test-logo-assets");
          assertEqual(migrated.logoAssets.length, 3, "Bestehende BRANDING-001-Logos wurden nicht in das Register übernommen");
          assertDeepEqual(migrated.company.logo, logoReferenceFixture(), "Unternehmenslogo blieb als Rohbild statt Referenz gespeichert");
          assert(!hasOwn(migrated.company.logo, "dataUrl"), "Aktive Unternehmenszuordnung enthält Bildrohdaten");
          assert(api.resolveLogoAsset(migrated.company.logo.assetId, migrated.logoAssets)?.dataUrl, "Unternehmenslogo ist nicht zentral auflösbar");

          const replacement = companyLogoFixture({
            id: "company-logo-v2",
            name: "Logo-neu.png",
            size: atob(alternatePngBase64).length,
            dataUrl: `data:image/png;base64,${alternatePngBase64}`,
            updatedAt: "2030-02-01T10:00:00.000Z"
          });
          const registered = api.registerLogoAsset(migrated.logoAssets, replacement);
          assert(registered.added, "Ersetztes Logo erzeugte keine neue Asset-Version");
          assertEqual(registered.assets.length, 4, "Historische Asset-Version wurde beim Ersetzen gelöscht");
          assert(api.resolveLogoAsset("company-logo", registered.assets)?.dataUrl, "Altes Unternehmenslogo ist nach Ersetzen nicht mehr auflösbar");
          assert(api.resolveLogoAsset("company-logo-v2", registered.assets)?.dataUrl, "Neues Unternehmenslogo ist nicht auflösbar");

          const duplicate = api.registerLogoAsset(registered.assets, companyLogoFixture({ id: "unused-duplicate-id", updatedAt: "2030-03-01T10:00:00.000Z" }));
          assert(!duplicate.added, "Identischer Bildinhalt wurde unnötig dupliziert");
          assertEqual(duplicate.reference.assetId, "company-logo", "Identisches Logo verwendete nicht die bestehende Asset-ID");
          assertEqual(duplicate.assets.length, registered.assets.length, "Identisches Logo vergrößerte das Register");

          const afterRemoval = clone(registered.assets);
          assert(api.resolveLogoAsset("company-logo", afterRemoval), "Entfernen der aktiven Zuordnung würde das historische Asset verlieren");
          assertEqual(api.resolveLogoAsset("missing-logo", afterRemoval), null, "Fehlende Asset-ID liefert keinen sicheren Fallback");
          const corrupt = clone(afterRemoval);
          corrupt[0].dataUrl = "data:image/png;base64,AAAA";
          assertEqual(api.resolveLogoAsset(corrupt[0].assetId, corrupt), null, "Defektes Asset liefert keinen sicheren Fallback");

          const emptyRuntime = runtimeFixture();
          emptyRuntime.company.logo = null;
          emptyRuntime.businessAreas.forEach(area => { area.logo = null; area.logoMode = "company"; });
          delete emptyRuntime.logoAssets;
          const historicalWithoutRegister = api.snapshotSettings(emptyRuntime, "completed", "test-logo-assets-empty");
          assertDeepEqual(historicalWithoutRegister.logoAssets, [], "Historische Einstellungen ohne Logos erhielten künstliche Assets");

          const persistence = context.makeClient("logo-assets-immutable");
          const tenantRecord = api.snapshotSettings(runtimeFixture(), "completed", persistence.tenantId);
          await persistence.writeSettings(tenantRecord);
          const withoutHistoricalAsset = clone(tenantRecord);
          withoutHistoricalAsset.logoAssets = withoutHistoricalAsset.logoAssets.slice(1);
          const retained = await persistence.writeSettings(withoutHistoricalAsset);
          assert(api.resolveLogoAsset("company-logo", retained.logoAssets), "Normaler Settings-Write löschte eine historische Asset-Version");
          const conflicting = clone(retained);
          conflicting.logoAssets[0].dataUrl = `data:image/png;base64,${alternatePngBase64}`;
          conflicting.logoAssets[0].size = atob(alternatePngBase64).length;
          await assertRejects(() => persistence.writeSettings(conflicting), "INVALID_DATA", "Überschreiben einer bestehenden Asset-ID");
        }
      },
      {
        name: "Vollständiger Katalog-Roundtrip",
        run: async () => {
          const persistence = context.makeClient("catalog-roundtrip");
          const requested = catalogRecordFixture(persistence.tenantId);
          await persistence.writeCatalog(requested);
          const stored = await persistence.readCatalog();
          const normalized = api.normalizeCatalogRecord(stored, requested, catalogRuntimeFixture().businessAreas, persistence.tenantId).record;
          const service = normalized.items.find(item => item.id === "service-cut");
          const product = normalized.items.find(item => item.id === "product-care");
          assertEqual(normalized.categories.length, 2, "Kategorien fehlen");
          assertEqual(service?.categoryId, "hair-services", "Kategoriezuordnung der Leistung fehlt");
          assertEqual(service?.businessAreaId, "hair", "Geschäftsbereichszuordnung der Leistung fehlt");
          assertEqual(service?.favorite, true, "Favoritenstatus ging verloren");
          assertEqual(service?.sortOrder, 20, "Leistungssortierung ging verloren");
          assertEqual(product?.active, false, "Deaktivierter Produktstatus ging verloren");
          assertEqual(product?.sortOrder, 10, "Produktsortierung ging verloren");
          assertEqual(product?.needsReview, true, "Prüfstatus ging verloren");
          assertEqual(product?.sku, "SKU-TEST", "Produktartikelnummer ging verloren");
          assertEqual(product?.unit, "Stück", "Produkteinheit ging verloren");
          assert(Number.isInteger(product?.priceCents), "priceCents ist nicht ganzzahlig");
          assertEqual(normalized.templateImports[0]?.templateId, "hair", "Vorlagenimportstatus fehlt");
          assertEqual(normalized.templateImports[0]?.version, 1, "Vorlagenversion fehlt");
          assert(!normalized.items.some(item => item.type === "voucher"), "Gutschein wurde unzulässig im Katalog gespeichert");
        }
      },
      {
        name: "Katalog erhält unbekannte Felder und schließt Fremddaten aus",
        run: async () => {
          const persistence = context.makeClient("catalog-unknown-fields");
          const first = catalogRecordFixture(persistence.tenantId);
          first.futureCatalogField = { versionHint: 2 };
          first.categories[0].futureCategoryField = "behalten";
          first.items[0].futureItemField = { enabled: true };
          first.items[0].imageData = "nicht-speichern";
          first.customers = [{ id: "forbidden-customer" }];
          first.receipts = [{ number: "forbidden-receipt" }];
          await persistence.writeCatalog(first);

          const next = catalogRecordFixture(persistence.tenantId);
          next.items[0].name = "Manuell geändert";
          await persistence.writeCatalog(next);
          const stored = await persistence.readCatalog();
          const normalized = api.normalizeCatalogRecord(stored, next, catalogRuntimeFixture().businessAreas, persistence.tenantId).record;
          assertDeepEqual(stored.futureCatalogField, { versionHint: 2 }, "Unbekanntes Katalogfeld ging verloren");
          assertEqual(stored.categories[0].futureCategoryField, "behalten", "Unbekanntes Kategorienfeld ging verloren");
          assertDeepEqual(stored.items[0].futureItemField, { enabled: true }, "Unbekanntes Eintragsfeld ging verloren");
          assertEqual(stored.items[0].name, "Manuell geändert", "Manuelle Änderung wurde überschrieben");
          assert(!hasOwn(stored.items[0], "imageData"), "Bilddaten wurden unzulässig gespeichert");
          assert(!hasOwn(stored, "customers") && !hasOwn(stored, "receipts"), "Fremde Geschäftsdaten wurden im Katalog gespeichert");
          assertDeepEqual(normalized.futureCatalogField, { versionHint: 2 }, "Normalisierung verwarf unbekanntes Katalogfeld");
        }
      },
      {
        name: "Ungültige Katalogreferenzen werden sicher behandelt",
        run: async () => {
          const tenantId = "test-catalog-normalization";
          const defaults = catalogRecordFixture(tenantId);
          const raw = clone(defaults);
          raw.items[0].categoryId = "missing-category";
          raw.items[1].businessAreaId = "missing-area";
          raw.items[1].categoryId = "hair-products";
          raw.items[1].priceCents = 14.9;
          raw.categories.push({
            id: "orphan-category", businessAreaId: "missing-area", name: "Verwaist", type: "product",
            active: true, sortOrder: 30, createdAt: "2030-01-01T10:00:00.000Z", updatedAt: "2030-01-01T10:00:00.000Z"
          });
          const normalized = api.normalizeCatalogRecord(raw, defaults, catalogRuntimeFixture().businessAreas, tenantId);
          const service = normalized.record.items.find(item => item.id === "service-cut");
          const orphanProduct = normalized.record.items.find(item => item.id === "product-care");
          const orphanCategory = normalized.record.categories.find(category => category.id === "orphan-category");
          assertEqual(service.categoryId, null, "Ungültige Kategorie-Referenz blieb erhalten");
          assertEqual(orphanProduct.active, false, "Eintrag eines fehlenden Geschäftsbereichs blieb aktiv");
          assertEqual(orphanProduct.categoryId, null, "Bereichsfremde Kategorie-Referenz blieb erhalten");
          assert(Number.isInteger(orphanProduct.priceCents), "Ungültiger Centbetrag wurde nicht repariert");
          assertEqual(orphanCategory.active, false, "Kategorie eines fehlenden Geschäftsbereichs blieb aktiv");
          assert(normalized.repairs.length > 0, "Katalogreparaturen wurden nicht ausgewiesen");
        }
      },
      {
        name: "Vorlagenimport bleibt dedupliziert und nachvollziehbar",
        run: async () => {
          const tenantId = "test-template-deduplication";
          const defaults = catalogRecordFixture(tenantId);
          const raw = clone(defaults);
          raw.items[0].name = "Manuell angepasster Vorlageneintrag";
          raw.items.push(clone(raw.items[0]));
          raw.categories.push(clone(raw.categories[0]));
          raw.templateImports.push(clone(raw.templateImports[0]));
          const normalized = api.normalizeCatalogRecord(raw, defaults, catalogRuntimeFixture().businessAreas, tenantId).record;
          assertEqual(normalized.items.filter(item => item.id === "service-cut").length, 1, "Erneuter Import erzeugte einen doppelten Eintrag");
          assertEqual(normalized.categories.filter(category => category.id === "hair-services").length, 1, "Erneuter Import erzeugte eine doppelte Kategorie");
          assertEqual(normalized.templateImports.filter(entry => entry.businessAreaId === "hair").length, 1, "Importstatus wurde dupliziert");
          assertEqual(normalized.items.find(item => item.id === "service-cut")?.name, "Manuell angepasster Vorlageneintrag", "Manuelle Änderung wurde beim Deduplizieren überschrieben");
        }
      },
      {
        name: "Katalogreset lässt Einstellungen und andere Tenants unverändert",
        run: async () => {
          const firstTenant = context.makeClient("catalog-reset-a");
          const secondTenant = context.makeClient("catalog-reset-b");
          const settings = recordFixture(firstTenant.tenantId, "completed");
          settings.company.name = "Settings bleiben";
          await firstTenant.writeSettings(settings);
          await firstTenant.writeCatalog(catalogRecordFixture(firstTenant.tenantId));
          await secondTenant.writeCatalog(catalogRecordFixture(secondTenant.tenantId));

          await firstTenant.deleteCatalog();

          assertEqual(await firstTenant.readCatalog(), null, "Katalog des zurückgesetzten Tenants ist noch vorhanden");
          assertEqual((await firstTenant.readSettings())?.company?.name, "Settings bleiben", "Settings wurden beim Katalogreset verändert");
          assertEqual((await secondTenant.readCatalog())?.items?.length, 2, "Katalog eines anderen Tenants wurde verändert");
        }
      },
      {
        name: "Katalog-Write-Queue läuft nach einem Transaktionsfehler weiter",
        run: async () => {
          const persistence = context.makeClient("catalog-queue-recovery");
          const closedDatabase = await persistence.openDatabase();
          closedDatabase.close();
          await assertRejects(
            () => persistence.writeCatalog(catalogRecordFixture(persistence.tenantId)),
            "CATALOG_WRITE_FAILED",
            "Katalogschreiben auf geschlossener Verbindung"
          );
          persistence.closeDatabase();
          await persistence.writeCatalog(catalogRecordFixture(persistence.tenantId));
          assertEqual((await persistence.readCatalog())?.items?.length, 2, "Katalogqueue blieb nach Schreibfehler blockiert");
        }
      },
      {
        name: "Vollständiger Kunden-Roundtrip mit optionalen Feldern und Status",
        run: async () => {
          const persistence = context.makeClient("customers-roundtrip");
          const requested = customersRecordFixture(persistence.tenantId);
          await persistence.writeCustomers(requested);
          const stored = await persistence.readCustomers();
          const normalized = api.normalizeCustomersRecord(stored, requested, persistence.tenantId).record;
          const first = normalized.customers.find(customer => customer.id === "customer-anna");
          const second = normalized.customers.find(customer => customer.id === "customer-bert");
          assertEqual(normalized.customers.length, 2, "Kundenanzahl ging verloren");
          assertEqual(first?.firstName, "Anna", "Vorname ging verloren");
          assertEqual(first?.lastName, "Muster", "Nachname ging verloren");
          assertEqual(first?.companyName, "Muster Studio GmbH", "Firma ging verloren");
          assertEqual(first?.postalCode, "93047", "Postleitzahl ging verloren");
          assertEqual(first?.phone, "+49 941 12-34", "Telefonnummer wurde typverändert");
          assertEqual(first?.mobile, "0176 / 123 45 67", "Mobilnummer ging verloren");
          assertEqual(first?.email, "Anna.Muster@example.invalid", "E-Mail-Darstellung wurde unnötig verändert");
          assertEqual(first?.notes, "Nur fiktive Testdaten.", "Kundennotiz ging verloren");
          assertEqual(second?.active, false, "Aktivstatus ging verloren");
          assertEqual(first?.id, "customer-anna", "Stabile Kunden-ID wurde verändert");
          assert(!Number.isNaN(Date.parse(first?.createdAt)), "createdAt ist kein gültiger Zeitstempel");
          assert(!Number.isNaN(Date.parse(first?.updatedAt)), "updatedAt ist kein gültiger Zeitstempel");
          assert(!hasOwn(first, "history") && !hasOwn(first, "receiptCount"), "Historie oder abgeleitete Kennzahl wurde gespeichert");
        }
      },
      {
        name: "Kundenänderung bleibt stabil und Mehrfachspeicherung dupliziert nicht",
        run: async () => {
          const persistence = context.makeClient("customers-edit");
          const first = customersRecordFixture(persistence.tenantId);
          await persistence.writeCustomers(first);
          const next = clone(first);
          next.customers[0].lastName = "Geändert";
          next.customers[0].phone = "0099 88-77";
          next.customers[0].updatedAt = "2030-01-05T10:00:00.000Z";
          await persistence.writeCustomers(next);
          await persistence.writeCustomers(next);
          const stored = await persistence.readCustomers();
          assertEqual(stored.customers.filter(customer => customer.id === "customer-anna").length, 1, "Mehrfachspeicherung erzeugte einen doppelten Kunden");
          assertEqual(stored.customers.find(customer => customer.id === "customer-anna")?.lastName, "Geändert", "Kundenänderung ging verloren");
          assertEqual(stored.customers.find(customer => customer.id === "customer-anna")?.phone, "0099 88-77", "Geänderte Telefonnummer ging verloren");
          assertEqual(stored.customers.find(customer => customer.id === "customer-anna")?.id, "customer-anna", "Kunden-ID änderte sich beim Bearbeiten");
        }
      },
      {
        name: "Kundendeaktivierung bleibt reversibel und verändert keine Historien",
        run: async () => {
          const persistence = context.makeClient("customers-status-lifecycle");
          const snapshot = completeTenantSnapshotFixture(persistence.tenantId);
          await persistence.restoreTenantSnapshot(snapshot);
          const receiptsBefore = await persistence.readReceipts();
          const vouchersBefore = await persistence.readVouchers();
          const customers = await persistence.readCustomers();
          customers.customers[0].active = false;
          customers.customers[0].updatedAt = "2030-02-02T12:00:00.000Z";
          await persistence.writeCustomers(customers);
          assertEqual((await persistence.readCustomers()).customers[0].active, false, "Kunde wurde nicht deaktiviert gespeichert");
          assertDeepEqual(await persistence.readReceipts(), receiptsBefore, "Beleg- oder Kundenhistorie wurde bei Deaktivierung verändert");
          assertDeepEqual(await persistence.readVouchers(), vouchersBefore, "Gutschein oder Kundensnapshot wurde bei Deaktivierung verändert");
          customers.customers[0].active = true;
          customers.customers[0].updatedAt = "2030-02-03T12:00:00.000Z";
          await persistence.writeCustomers(customers);
          assertEqual((await persistence.readCustomers()).customers[0].active, true, "Kunde konnte nicht wieder aktiviert werden");
        }
      },
      {
        name: "Kundensuche findet Name, Firma, Straße, PLZ und Ort in einer Suchlogik",
        run: async () => {
          const customer = customersRecordFixture("search-name").customers[0];
          assert(api.customerMatchesSearch(customer, "anna muster"), "Vollständiger Name wurde nicht gefunden");
          assert(api.customerMatchesSearch(customer, "studio gmbh"), "Firma wurde nicht gefunden");
          assert(api.customerMatchesSearch(customer, "teststraße 12"), "Straße wurde nicht gefunden");
          assert(api.customerMatchesSearch(customer, "93047"), "PLZ wurde nicht gefunden");
          assert(api.customerMatchesSearch(customer, "regensburg"), "Ort wurde nicht gefunden");
          assert(!api.customerMatchesSearch(customer, "nicht vorhanden"), "Unpassende Suche lieferte einen Treffer");
        }
      },
      {
        name: "Kundensuche ignoriert übliche Telefontrennzeichen",
        run: async () => {
          const customer = customersRecordFixture("search-phone").customers[0];
          assert(api.customerMatchesSearch(customer, "+499411234"), "Telefonnummer ohne Trennzeichen wurde nicht gefunden");
          assert(api.customerMatchesSearch(customer, "0176 1234567"), "Mobilnummer mit anderer Gruppierung wurde nicht gefunden");
        }
      },
      {
        name: "Kundensuche findet E-Mail ohne Beachtung der Großschreibung",
        run: async () => {
          const customer = customersRecordFixture("search-email").customers[0];
          assert(api.customerMatchesSearch(customer, "anna.muster@EXAMPLE.INVALID"), "E-Mail wurde nicht gefunden");
        }
      },
      {
        name: "Kunden erhalten unbekannte Felder und schließen Historien sowie Fremddaten aus",
        run: async () => {
          const persistence = context.makeClient("customers-unknown-fields");
          const first = customersRecordFixture(persistence.tenantId);
          first.futureCustomersField = { versionHint: 2 };
          first.customers[0].futureCustomerField = "behalten";
          first.customers[0].history = [{ number: "FORBIDDEN" }];
          first.customers[0].receipts = [{ number: "FORBIDDEN" }];
          first.receipts = [{ number: "FORBIDDEN" }];
          first.vouchers = [{ code: "FORBIDDEN" }];
          await persistence.writeCustomers(first);

          const next = customersRecordFixture(persistence.tenantId);
          next.customers[0].firstName = "Manuell";
          await persistence.writeCustomers(next);
          const stored = await persistence.readCustomers();
          assertDeepEqual(stored.futureCustomersField, { versionHint: 2 }, "Unbekanntes Root-Feld ging verloren");
          assertEqual(stored.customers[0].futureCustomerField, "behalten", "Unbekanntes Kundenfeld ging verloren");
          assertEqual(stored.customers[0].firstName, "Manuell", "Manuelle Kundenänderung wurde überschrieben");
          assert(!hasOwn(stored.customers[0], "history") && !hasOwn(stored.customers[0], "receipts"), "Historie wurde unzulässig im Kunden gespeichert");
          assert(!hasOwn(stored, "receipts") && !hasOwn(stored, "vouchers"), "Fremde Geschäftsdaten wurden im Kundenstore gespeichert");
        }
      },
      {
        name: "Kundennormalisierung ergänzt optionale Felder und entfernt ID-Duplikate",
        run: async () => {
          const tenantId = "customers-normalization";
          const defaults = customersRecordFixture(tenantId);
          const raw = clone(defaults);
          delete raw.customers[0].companyName;
          delete raw.customers[0].mobile;
          delete raw.customers[0].notes;
          raw.customers.push(clone(raw.customers[0]));
          const normalized = api.normalizeCustomersRecord(raw, defaults, tenantId);
          assertEqual(normalized.record.customers.filter(customer => customer.id === "customer-anna").length, 1, "Doppelte Kunden-ID blieb erhalten");
          assertEqual(typeof normalized.record.customers[0].companyName, "string", "Optionale Firma wurde nicht ergänzt");
          assertEqual(typeof normalized.record.customers[0].mobile, "string", "Optionale Mobilnummer wurde nicht ergänzt");
          assertEqual(typeof normalized.record.customers[0].notes, "string", "Optionale Notiz wurde nicht ergänzt");
          assert(normalized.repairs.includes("CUSTOMER_DUPLICATE_REMOVED"), "Duplikatreparatur wurde nicht ausgewiesen");
        }
      },
      {
        name: "Kundenreset lässt Settings, Katalog und andere Tenants unverändert",
        run: async () => {
          const firstTenant = context.makeClient("customers-reset-a");
          const secondTenant = context.makeClient("customers-reset-b");
          const settings = recordFixture(firstTenant.tenantId, "completed");
          settings.company.name = "Settings bleiben";
          await firstTenant.writeSettings(settings);
          await firstTenant.writeCatalog(catalogRecordFixture(firstTenant.tenantId));
          await firstTenant.writeCustomers(customersRecordFixture(firstTenant.tenantId));
          await secondTenant.writeCustomers(customersRecordFixture(secondTenant.tenantId));

          await firstTenant.deleteCustomers();

          assertEqual(await firstTenant.readCustomers(), null, "Kunden des zurückgesetzten Tenants sind noch vorhanden");
          assertEqual((await firstTenant.readSettings())?.company?.name, "Settings bleiben", "Settings wurden beim Kundenreset verändert");
          assertEqual((await firstTenant.readCatalog())?.items?.length, 2, "Katalog wurde beim Kundenreset verändert");
          assertEqual((await secondTenant.readCustomers())?.customers?.length, 2, "Kunden eines anderen Tenants wurden verändert");
        }
      },
      {
        name: "Kunden-Write-Queue läuft nach einem Transaktionsfehler weiter",
        run: async () => {
          const persistence = context.makeClient("customers-queue-recovery");
          const closedDatabase = await persistence.openDatabase();
          closedDatabase.close();
          await assertRejects(
            () => persistence.writeCustomers(customersRecordFixture(persistence.tenantId)),
            "CUSTOMERS_WRITE_FAILED",
            "Kundenschreiben auf geschlossener Verbindung"
          );
          persistence.closeDatabase();
          await persistence.writeCustomers(customersRecordFixture(persistence.tenantId));
          assertEqual((await persistence.readCustomers())?.customers?.length, 2, "Kundenqueue blieb nach Schreibfehler blockiert");
        }
      },
      {
        name: "Belegformat speichert Centwerte, Snapshots und Aktivitäten ohne vollständige Gutscheine",
        run: async () => {
          const persistence = context.makeClient("receipts-roundtrip");
          const requested = receiptsRecordFixture(persistence.tenantId);
          requested.receipts[0].voucherReference = "vch-reference-only";
          requested.receipts[0].voucher = { code: "FORBIDDEN", history: [{ amount: 39 }] };
          requested.receipts[0].emailStatus = "FORBIDDEN";
          await persistence.writeSettings(recordFixture(persistence.tenantId, "completed"));
          await seedBusinessRecordForTest(persistence, "receipts", requested);
          const stored = await persistence.readReceipts();
          const receipt = stored.receipts[0];
          assertEqual(receipt.receiptNumber, "2030-000076", "Belegnummer fehlt");
          assertEqual(receipt.totalCents, 3900, "Gesamtbetrag wurde nicht als Centwert gespeichert");
          assertEqual(receipt.positions[0].unitPriceCents, 3900, "Positionspreis wurde nicht als Centwert gespeichert");
          assertEqual(receipt.businessAreaSnapshot.label, "Friseur", "Geschäftsbereichssnapshot fehlt");
          assertEqual(receipt.serviceLocationSnapshot.name, "Hauptstudio", "Leistungsortsnapshot fehlt");
          assertEqual(receipt.serviceLocationSnapshot.effectiveTaxNumber, "TEST-100", "Effektive Beleg-Steuernummer fehlt im Snapshot");
          assertEqual(receipt.serviceLocationSnapshot.taxNumberSource, "company", "Quelle der effektiven Beleg-Steuernummer fehlt");
          assertEqual(receipt.companySnapshot.name, "Teststudio Nord", "Unternehmenssnapshot fehlt");
          assertEqual(receipt.companySnapshot.owner, "Testperson", "Unternehmer fehlt im Belegsnapshot");
          assertEqual(receipt.customerSnapshot.name, "Anna Muster", "Kundensnapshot fehlt");
          assertEqual(receipt.voucherReference, "vch-reference-only", "Erlaubte Gutscheinreferenz ging verloren");
          assert(!hasOwn(receipt, "voucher") && !hasOwn(receipt, "emailStatus"), "Ausgeschlossene Gutschein- oder Versanddaten wurden gespeichert");
          assert(!Number.isNaN(Date.parse(receipt.completedAt)), "completedAt ist kein stabiler ISO-Zeitstempel");
        }
      },
      {
        name: "Belegabschluss vergibt Nummer und Settings-Nummernstand atomar und idempotent",
        run: async () => {
          const persistence = context.makeClient("receipt-commit");
          const settings = recordFixture(persistence.tenantId, "completed");
          const seed = receiptsRecordFixture(persistence.tenantId);
          await persistence.writeSettings(settings);
          await seedBusinessRecordForTest(persistence, "receipts", seed);
          const first = await persistence.commitReceipt(receiptDraftFixture("receipt-new-a"), settings, seed);
          assertEqual(first.receipt.number, "2030-000077", "Falsche nächste Belegnummer vergeben");
          assertEqual(first.settingsRecord.receiptSettings.nextNumber, 78, "Nummernstand wurde nicht fortgeschrieben");
          const repeated = await persistence.commitReceipt(receiptDraftFixture("receipt-new-a"), settings, seed);
          assertEqual(repeated.created, false, "Wiederholter Abschluss wurde nicht als idempotent erkannt");
          assertEqual(repeated.receipt.number, "2030-000077", "Wiederholter Abschluss erhielt eine neue Nummer");
          const second = await persistence.commitReceipt(receiptDraftFixture("receipt-new-b", { completedAt: "2030-01-05T12:05:00.000Z" }), settings, seed);
          assertEqual(second.receipt.number, "2030-000078", "Zweite eindeutige Nummer wurde nicht vergeben");
          const numbers = (await persistence.readReceipts()).receipts.map(receipt => receipt.number);
          assertEqual(new Set(numbers).size, numbers.length, "Doppelte Belegnummer gespeichert");
          assertEqual((await persistence.readSettings()).receiptSettings.nextNumber, 79, "Persistierter Nummernstand ist inkonsistent");
        }
      },
      {
        name: "Belegsnapshot bleibt nach Änderungen an Kunde, Settings und Katalog unverändert",
        run: async () => {
          const persistence = context.makeClient("receipt-snapshot");
          const settings = recordFixture(persistence.tenantId, "completed");
          const seed = receiptsRecordFixture(persistence.tenantId);
          await persistence.writeSettings(settings);
          const committed = await persistence.commitReceipt(receiptDraftFixture("receipt-snapshot-fixed"), settings, seed);
          const customer = customersRecordFixture(persistence.tenantId);
          customer.customers[0].lastName = "Nachträglich geändert";
          await persistence.writeCustomers(customer);
          const changedSettings = clone(settings);
          changedSettings.company.name = "Neuer Unternehmensname";
          changedSettings.company.taxNumber = "NEW-COMPANY-TAX";
          changedSettings.serviceLocations[0].name = "Neuer Leistungsort";
          changedSettings.serviceLocations[0].taxNumber = "NEW-LOCATION-TAX";
          await persistence.writeSettings(changedSettings);
          const catalog = catalogRecordFixture(persistence.tenantId);
          catalog.items[0].name = "Neuer Leistungsname";
          await persistence.writeCatalog(catalog);
          const stored = (await persistence.readReceipts()).receipts.find(receipt => receipt.id === committed.receipt.id);
          assertEqual(stored.companySnapshot.name, "Teststudio Nord", "Unternehmenssnapshot änderte sich rückwirkend");
          assertEqual(stored.serviceLocationSnapshot.name, "Hauptstudio", "Leistungsortsnapshot änderte sich rückwirkend");
          assertEqual(stored.serviceLocationSnapshot.effectiveTaxNumber, "TEST-100", "Effektive Steuernummer änderte sich rückwirkend");
          assertEqual(stored.customerSnapshot.name, "Anna Muster", "Kundensnapshot änderte sich rückwirkend");
          assertEqual(stored.positions[0].name, "Testhaarschnitt", "Positionssnapshot änderte sich rückwirkend");
        }
      },
      {
        name: "Offene Zahlung wird gespeichert und später mit Aktivität vollständig erfasst",
        run: async () => {
          const persistence = context.makeClient("receipt-open-payment");
          const settings = recordFixture(persistence.tenantId, "completed");
          const seed = receiptsRecordFixture(persistence.tenantId);
          const draft = receiptDraftFixture("receipt-open", { paymentStatus: "open", paymentMethod: null, paymentRecordedAt: null, paymentEvents: [], activity: [{ label: "Zahlung offen gelassen", date: "05.01.2030 · 13:00", occurredAt: "2030-01-05T12:00:00.000Z" }] });
          const committed = await persistence.commitReceipt(draft, settings, seed);
          assertEqual(committed.receipt.paymentStatus, "open", "Offener Zahlungsstatus ging verloren");
          assertEqual(committed.receipt.paymentMethod, null, "Offener Beleg erhielt eine Zahlungsart");
          const payment = await persistence.recordReceiptPayment(committed.receipt.id, {
            recordedAt: "2030-01-06T09:00:00.000Z", date: "06.01.2030", time: "10:00",
            displayDate: "06.01.2030 · 10:00", paymentMethod: "EC", amountCents: 3900, detail: "EC · 39,00 €"
          }, committed.receiptsRecord);
          assertEqual(payment.recorded, true, "Zahlung wurde nicht erfasst");
          assertEqual(payment.receipt.paymentStatus, "paid", "Zahlungsstatus wurde nicht auf bezahlt gesetzt");
          assertEqual(payment.receipt.paymentEvents.at(-1).amountCents, 3900, "Zahlungsbetrag fehlt");
          assertEqual(payment.receipt.activities.at(-1).label, "Zahlung erfasst", "Zahlungsaktivität fehlt");
          const repeated = await persistence.recordReceiptPayment(committed.receipt.id, { paymentMethod: "Bar", amountCents: 3900 }, payment.record);
          assertEqual(repeated.recorded, false, "Bereits erfasste Zahlung wurde ein zweites Mal angelegt");
        }
      },
      {
        name: "Storno ist atomar verknüpft und Mehrfachaufruf erzeugt kein Duplikat",
        run: async () => {
          const persistence = context.makeClient("receipt-cancellation");
          const settings = recordFixture(persistence.tenantId, "completed");
          const seed = receiptsRecordFixture(persistence.tenantId);
          const original = await persistence.commitReceipt(receiptDraftFixture("receipt-cancel-source"), settings, seed);
          const draft = {
            id: "cancellation-stable", type: "cancellation", total: -39,
            items: original.receipt.items.map(item => ({ ...item, unitPrice: -39, total: -39 })),
            completedAt: "2030-01-06T10:00:00.000Z", date: "06.01.2030", time: "11:00",
            sourceActivityDate: "06.01.2030 · 11:00",
            activity: [{ label: "Stornobeleg erstellt", date: "06.01.2030 · 11:00", occurredAt: "2030-01-06T10:00:00.000Z" }]
          };
          const cancelled = await persistence.commitReceiptCorrection(original.receipt.id, draft, original.receiptsRecord);
          assert(cancelled.receipt.number.startsWith("ST-2030-"), "Stornonummer besitzt das falsche Format");
          assertEqual(cancelled.sourceReceipt.status, "cancelled", "Ursprungsstatus wurde nicht konsistent fortgeschrieben");
          assert(cancelled.sourceReceipt.references.correctionNumbers.includes(cancelled.receipt.number), "Stornoreferenz fehlt am Ursprung");
          assertEqual(cancelled.receipt.reference, original.receipt.number, "Rückreferenz zum Ursprung fehlt");
          const repeated = await persistence.commitReceiptCorrection(original.receipt.id, { ...draft, id: "cancellation-second-click" }, cancelled.record);
          assertEqual(repeated.created, false, "Mehrfachklick erzeugte einen zweiten Storno");
          assertEqual(repeated.record.receipts.filter(receipt => receipt.type === "cancellation" && receipt.reference === original.receipt.number).length, 1, "Doppelter Stornodatensatz vorhanden");
        }
      },
      {
        name: "Teil- und Gesamtgutschrift bleiben referenziert und aktualisieren nur den Lebenszyklus",
        run: async () => {
          const persistence = context.makeClient("receipt-credits");
          const settings = recordFixture(persistence.tenantId, "completed");
          const seed = receiptsRecordFixture(persistence.tenantId);
          const original = await persistence.commitReceipt(receiptDraftFixture("receipt-credit-source"), settings, seed);
          const partial = await persistence.commitReceiptCorrection(original.receipt.id, {
            id: "credit-partial", type: "credit", total: -10, items: [{ title: "Kulanz", quantity: 1, unitPrice: -10, total: -10 }],
            reason: "Teilkorrektur", correctionPositions: [{ sourcePosition: 1, amountCents: 1000 }],
            completedAt: "2030-01-06T10:00:00.000Z", sourceActivityDate: "06.01.2030 · 11:00", isFull: false
          }, original.receiptsRecord);
          assert(partial.receipt.number.startsWith("GS-2030-"), "Gutschriftsnummer besitzt das falsche Format");
          assertEqual(partial.sourceReceipt.status, "partially-credited", "Teilgutschrift setzte falschen Ursprungsstatus");
          const full = await persistence.commitReceiptCorrection(original.receipt.id, {
            id: "credit-rest", type: "credit", total: -29, items: [{ title: "Restgutschrift", quantity: 1, unitPrice: -29, total: -29 }],
            completedAt: "2030-01-06T10:05:00.000Z", sourceActivityDate: "06.01.2030 · 11:05", isFull: true
          }, partial.record);
          assertEqual(full.sourceReceipt.status, "credited", "Vollständige Gutschrift setzte falschen Ursprungsstatus");
          assertEqual(full.sourceReceipt.positions[0].name, "Testhaarschnitt", "Unveränderlicher Positionssnapshot des Ursprungs wurde manipuliert");
          assertEqual(full.sourceReceipt.references.correctionNumbers.length, 2, "Gutschriften sind nicht vollständig referenziert");
        }
      },
      {
        name: "Schreibfehler beim Abschluss verbraucht keine Nummer und Queue erholt sich",
        run: async () => {
          const persistence = context.makeClient("receipt-write-failure");
          const settings = recordFixture(persistence.tenantId, "completed");
          const seed = receiptsRecordFixture(persistence.tenantId);
          await persistence.writeSettings(settings);
          await seedBusinessRecordForTest(persistence, "receipts", seed);
          const closedDatabase = await persistence.openDatabase();
          closedDatabase.close();
          await assertRejects(
            () => persistence.commitReceipt(receiptDraftFixture("receipt-failed"), settings, seed),
            "RECEIPT_COMMIT_FAILED",
            "Belegabschluss auf geschlossener Verbindung"
          );
          persistence.closeDatabase();
          assertEqual((await persistence.readSettings()).receiptSettings.nextNumber, 77, "Nummer wurde trotz fehlgeschlagener Transaktion verbraucht");
          const recovered = await persistence.commitReceipt(receiptDraftFixture("receipt-recovered"), settings, seed);
          assertEqual(recovered.receipt.number, "2030-000077", "Wiederholung verwendete nicht dieselbe sichere nächste Nummer");
        }
      },
      {
        name: "Receipt-Reset mit Geschäftsdaten ist gesperrt und mandantenisoliert",
        run: async () => {
          const first = context.makeClient("receipts-reset-a");
          const second = context.makeClient("receipts-reset-b");
          await first.writeSettings(recordFixture(first.tenantId, "completed"));
          await first.writeCatalog(catalogRecordFixture(first.tenantId));
          await first.writeCustomers(customersRecordFixture(first.tenantId));
          await seedBusinessRecordForTest(first, "receipts", receiptsRecordFixture(first.tenantId));
          await second.writeSettings(recordFixture(second.tenantId, "completed"));
          await seedBusinessRecordForTest(second, "receipts", receiptsRecordFixture(second.tenantId));
          const before = await first.readReceipts();
          await assertRejects(() => first.deleteReceipts(), "BUSINESS_DATA_RESET_BLOCKED", "Abgeschlossene Belege zurücksetzen");
          assertDeepEqual(await first.readReceipts(), before, "Gesperrter Reset veränderte Belege");
          assertEqual((await first.readSettings()).receiptSettings.nextNumber, 77, "Nummernstand wurde beim Receipt-Reset verändert");
          assertEqual((await first.readCatalog()).items.length, 2, "Katalog wurde beim Receipt-Reset verändert");
          assertEqual((await first.readCustomers()).customers.length, 2, "Kunden wurden beim Receipt-Reset verändert");
          assertEqual((await second.readReceipts()).receipts.length, 1, "Belege eines anderen Tenants wurden gelöscht");
        }
      },
      {
        name: "Gutscheinformat speichert Werte, Referenzen, Snapshots, Historie und QR-Link ohne Binär- oder Versanddaten",
        run: async () => {
          const persistence = context.makeClient("vouchers-roundtrip");
          const requested = vouchersRecordFixture(persistence.tenantId);
          requested.vouchers[0].pdf = "FORBIDDEN";
          requested.vouchers[0].qrImage = "FORBIDDEN";
          requested.vouchers[0].mailStatus = "FORBIDDEN";
          requested.vouchers[0].cameraData = { frame: "FORBIDDEN" };
          requested.vouchers[0].printStatus = "FORBIDDEN";
          await persistence.writeSettings(recordFixture(persistence.tenantId, "completed"));
          await seedBusinessRecordForTest(persistence, "vouchers", requested);
          const stored = await persistence.readVouchers();
          const voucher = stored.vouchers[0];
          assertEqual(voucher.issuedValueCents, 10000, "Ursprungswert wurde nicht als Centwert gespeichert");
          assertEqual(voucher.currentValueCents, 10000, "Restwert wurde nicht als Centwert gespeichert");
          assertEqual(voucher.saleReceipt.number, "2030-000075", "Verkaufsbelegreferenz fehlt");
          assertEqual(voucher.companySnapshot.name, "Teststudio Nord", "Unternehmenssnapshot fehlt");
          assertEqual(voucher.companySnapshot.owner, "Testperson", "Unternehmer fehlt im Gutscheinsnapshot");
          assertEqual(voucher.businessAreaSnapshot.label, "Friseur", "Geschäftsbereichssnapshot fehlt");
          assertEqual(voucher.serviceLocationSnapshot.name, "Hauptstudio", "Leistungsortsnapshot fehlt");
          assertEqual(voucher.customerSnapshot.name, "Anna Muster", "Kundensnapshot fehlt");
          assertEqual(voucher.qrReference, "vch_existing", "QR-Referenz fehlt");
          assert(voucher.qrLink.includes("#/voucher/"), "QR-App-Link fehlt");
          assertEqual(voucher.history[0].type, "sold", "Verkaufshistorie fehlt");
          ["pdf", "qrImage", "mailStatus", "cameraData", "printStatus"].forEach(key => assert(!hasOwn(voucher, key), `${key} wurde unzulässig gespeichert`));
        }
      },
      {
        name: "Globale Gutschein-Bestandsprüfung bleibt Hinweis und wird nicht zum Writer-Gate",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für Writer-Gate-Regression konnte nicht geladen werden");
          const source = await response.text();
          const start = source.indexOf("if (state.receiptsReadyForWrites && state.vouchersReadyForWrites)");
          const end = source.indexOf("refreshSettingsDerivedState();", start);
          assert(start >= 0 && end > start, "Startprüfung der Gutschein-/Beleginvariante fehlt");
          const invariantBlock = source.slice(start, end);
          assert(!/receiptsReadyForWrites\s*=\s*false/.test(invariantBlock), "Globale Invariante sperrt erneut alle Receipt-Writer");
          assert(!/vouchersReadyForWrites\s*=\s*false/.test(invariantBlock), "Globale Invariante sperrt erneut alle Voucher-Writer");
          assert(invariantBlock.includes("settingsStorageNotice"), "Historische Abweichung bleibt nicht sichtbar");
        }
      },
      {
        name: "Historische Gutscheinabweichung blockiert keinen unabhängigen neuen Beleg und wird nicht repariert",
        run: async () => {
          const persistence = context.makeClient("historical-invariant-receipt-write");
          const snapshot = historicallyInconsistentSnapshotFixture(persistence.tenantId);
          const historicalVoucherBefore = clone(snapshot.stores.vouchers.vouchers[0]);
          await persistence.writeSettings(snapshot.stores.settings);
          await persistence.writeCatalog(snapshot.stores.catalog);
          await persistence.writeCustomers(snapshot.stores.customers);
          await seedBusinessRecordForTest(persistence, "receipts", snapshot.stores.receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", snapshot.stores.vouchers);
          assertThrows(
            () => api.validateVoucherReceiptInvariant(snapshot.stores.receipts, snapshot.stores.vouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Vorbedingung des inkonsistenten Altbestands"
          );

          const committed = await persistence.commitReceipt(
            receiptDraftFixture("receipt-after-historical-invariant"),
            snapshot.stores.settings,
            snapshot.stores.receipts
          );
          assertEqual(committed.created, true, "Unabhängiger Beleg wurde nicht angelegt");
          assertEqual(committed.receipt.number, "2030-000077", "Neue Belegnummer ist nicht kollisionsfrei");
          api.validateVoucherReceiptInvariant([committed.receipt], []);

          const reloadedReceipts = await persistence.readReceipts();
          const reloadedVouchers = await persistence.readVouchers();
          assert(reloadedReceipts.receipts.some(receipt => receipt.id === committed.receipt.id), "Reload verlor den neuen Beleg");
          assertDeepEqual(reloadedVouchers.vouchers[0], historicalVoucherBefore, "Der historische Gutschein wurde stillschweigend verändert");
          assertThrows(
            () => api.validateVoucherReceiptInvariant(reloadedReceipts, reloadedVouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Globale Abweichung nach neuem Beleg"
          );
          await assertRejects(
            () => persistence.exportTenantSnapshot(),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Backup des weiterhin inkonsistenten Bestands"
          );

          const exportSnapshot = clone(snapshot);
          exportSnapshot.stores.settings = await persistence.readSettings();
          exportSnapshot.stores.receipts = reloadedReceipts;
          exportSnapshot.stores.vouchers = reloadedVouchers;
          assertThrows(
            () => exportApi.createExportFiles(exportSnapshot, {
              exportType: "tax-advisor",
              periodType: "custom",
              dateFrom: "2030-01-01",
              dateTo: "2030-01-31",
              businessAreaId: "all"
            }),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Export des weiterhin inkonsistenten Bestands"
          );
        }
      },
      {
        name: "Historische Gutscheinabweichung blockiert keinen neuen atomaren Gutscheinverkauf",
        run: async () => {
          const persistence = context.makeClient("historical-invariant-voucher-sale");
          const snapshot = historicallyInconsistentSnapshotFixture(persistence.tenantId);
          const historicalVoucherBefore = clone(snapshot.stores.vouchers.vouchers[0]);
          await persistence.writeSettings(snapshot.stores.settings);
          await seedBusinessRecordForTest(persistence, "receipts", snapshot.stores.receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", snapshot.stores.vouchers);

          const voucher = voucherDraftFixture("voucher-after-historical-invariant", {
            reference: "vch_after_historical_invariant",
            code: "FRKA-NEW0-0001"
          });
          const receipt = voucherSaleReceiptFixture(voucher);
          const committed = await persistence.commitVoucherSale(
            receipt,
            voucher,
            await configuredVoucherSaleFixture(persistence, snapshot.stores.settings),
            snapshot.stores.receipts,
            snapshot.stores.vouchers
          );
          api.validateVoucherReceiptInvariant([committed.receipt], [committed.voucher]);

          const reloadedReceipts = await persistence.readReceipts();
          const reloadedVouchers = await persistence.readVouchers();
          const reloadedReceipt = reloadedReceipts.receipts.find(entry => entry.id === committed.receipt.id);
          const reloadedVoucher = reloadedVouchers.vouchers.find(entry => entry.reference === committed.voucher.reference);
          api.validateVoucherReceiptInvariant([reloadedReceipt], [reloadedVoucher]);
          assertDeepEqual(
            reloadedVouchers.vouchers.find(entry => entry.reference === historicalVoucherBefore.reference),
            historicalVoucherBefore,
            "Der alte inkonsistente Gutschein wurde beim neuen Verkauf verändert"
          );
          assertThrows(
            () => api.validateVoucherReceiptInvariant(reloadedReceipts, reloadedVouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Globale Abweichung nach neuem Gutscheinverkauf"
          );
        }
      },
      {
        name: "Neue kaputte Gutschein-Gegenreferenz wird auch bei historischem Altfehler atomar abgewiesen",
        run: async () => {
          const persistence = context.makeClient("historical-invariant-broken-new-sale");
          const snapshot = historicallyInconsistentSnapshotFixture(persistence.tenantId);
          await persistence.writeSettings(snapshot.stores.settings);
          await seedBusinessRecordForTest(persistence, "receipts", snapshot.stores.receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", snapshot.stores.vouchers);
          const voucher = voucherDraftFixture("voucher-broken-counter-reference", {
            reference: "vch_broken_counter_reference",
            code: "FRKA-BROK-0001"
          });
          const receipt = voucherSaleReceiptFixture(voucher);
          receipt.voucherReference = "vch_wrong_counter_reference";
          snapshot.stores.settings = await configuredVoucherSaleFixture(persistence, snapshot.stores.settings);
          await assertRejects(
            () => persistence.commitVoucherSale(receipt, voucher, snapshot.stores.settings, snapshot.stores.receipts, snapshot.stores.vouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Kaputte neue Gegenreferenz"
          );
          assertEqual((await persistence.readSettings()).receiptSettings.nextNumber, 77, "Abgewiesene Gegenreferenz verbrauchte eine Nummer");
          assertEqual((await persistence.readReceipts()).receipts.length, snapshot.stores.receipts.receipts.length, "Abgewiesene Gegenreferenz hinterließ einen Beleg");
          assertEqual((await persistence.readVouchers()).vouchers.length, snapshot.stores.vouchers.vouchers.length, "Abgewiesene Gegenreferenz hinterließ einen Gutschein");
        }
      },
      {
        name: "Receipt-ID-Kollision eines neuen Gutscheinverkaufs bleibt atomar blockiert",
        run: async () => {
          const persistence = context.makeClient("voucher-sale-receipt-id-collision");
          const settings = recordFixture(persistence.tenantId, "completed");
          const receipts = receiptsRecordFixture(persistence.tenantId);
          const vouchers = vouchersRecordFixture(persistence.tenantId);
          await persistence.writeSettings(settings);
          await seedBusinessRecordForTest(persistence, "receipts", receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", vouchers);
          const voucher = voucherDraftFixture("voucher-receipt-id-collision", {
            reference: "vch_receipt_id_collision",
            code: "FRKA-COLL-0001"
          });
          const collidingReceipt = voucherSaleReceiptFixture(voucher, "receipt-existing");
          await assertRejects(
            () => persistence.commitVoucherSale(collidingReceipt, voucher, settings, receipts, vouchers),
            "VOUCHER_ATOMIC_CONFLICT",
            "Receipt-ID-Kollision"
          );
          assertEqual((await persistence.readSettings()).receiptSettings.nextNumber, 77, "ID-Kollision verbrauchte eine Nummer");
        }
      },
      {
        name: "Gutscheinverkauf speichert Beleg, Gutschein, Historie und Nummer atomar und reload-stabil",
        run: async () => {
          const persistence = context.makeClient("voucher-sale");
          const initialSnapshot = completeTenantSnapshotFixture(persistence.tenantId);
          const settings = initialSnapshot.stores.settings;
          const catalog = initialSnapshot.stores.catalog;
          const customers = initialSnapshot.stores.customers;
          const receipts = initialSnapshot.stores.receipts;
          const vouchers = initialSnapshot.stores.vouchers;
          await persistence.writeSettings(settings);
          await persistence.writeCatalog(catalog);
          await persistence.writeCustomers(customers);
          await seedBusinessRecordForTest(persistence, "receipts", receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", vouchers);
          const voucher = voucherDraftFixture("voucher-sale-new", { reference: "vch_sale_new", code: "FRKA-SALE-0001" });
          const receipt = voucherSaleReceiptFixture(voucher);
          const committed = await persistence.commitVoucherSale(receipt, voucher, await configuredVoucherSaleFixture(persistence, settings), receipts, vouchers);
          assertEqual(committed.receipt.number, "2030-000077", "Verkaufsbeleg erhielt die falsche Nummer");
          assertEqual(committed.voucher.saleReceipt.number, committed.receipt.number, "Verkaufsbeleg ist nicht am Gutschein verknüpft");
          assertEqual(committed.voucher.history[0].receiptNumber, committed.receipt.number, "Historie ist nicht mit dem Verkaufsbeleg verknüpft");
          assertEqual(committed.settingsRecord.receiptSettings.nextNumber, 78, "Nummernstand wurde nicht atomar fortgeschrieben");
          const reloadedVoucher = (await persistence.readVouchers()).vouchers.find(entry => entry.reference === voucher.reference);
          const reloadedReceipt = (await persistence.readReceipts()).receipts.find(entry => entry.id === receipt.id);
          assertEqual(reloadedVoucher.saleReceipt.number, reloadedReceipt.number, "Reload verlor die Belegverknüpfung");
          assertEqual(reloadedVoucher.qrLink, voucher.qrLink, "Reload verlor den QR-Link");
          const tenantSnapshot = await persistence.exportTenantSnapshot();
          const validated = api.validateTenantSnapshot(tenantSnapshot, persistence.tenantId);
          assertEqual(validated.snapshot.stores.vouchers.vouchers.length, 2, "Validierter Snapshot verlor den neuen Gutschein");
          const packageResult = await exportPackageApi.createTaxAdvisorPackage(tenantSnapshot, {
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all",
            generatedAt: "2030-02-01T12:34:00.000Z"
          }, {
            createReceiptPdf: currentReceipt => {
              const linkedVoucher = tenantSnapshot.stores.vouchers.vouchers.find(entry => entry.reference === currentReceipt.voucherReference) || null;
              const model = documentApi.createReceiptDocumentModel(currentReceipt, { ...documentOptions(), linkedVoucher });
              return documentApi.createPdfBytes(model);
            }
          });
          const newSalePdf = packageResult.entries.find(entry => entry.kind === "receipt-pdf" && entry.receiptNumber === committed.receipt.number);
          assert(newSalePdf, "End-to-End-Export enthält den neuen Gutscheinverkaufsbeleg nicht als PDF");
          const repeated = await persistence.commitVoucherSale(receipt, voucher, settings, receipts, vouchers);
          assertEqual(repeated.created, false, "Wiederholter Verkauf wurde nicht idempotent erkannt");
          assertEqual(repeated.settingsRecord.receiptSettings.nextNumber, 78, "Idempotente Wiederholung setzte den Nummernstand zurück");
          assertEqual((await persistence.readVouchers()).vouchers.filter(entry => entry.reference === voucher.reference).length, 1, "Wiederholung erzeugte einen doppelten Gutschein");
        }
      },
      {
        name: "Doppelter Gutscheincode wird vor Nummernverbrauch vollständig abgewiesen",
        run: async () => {
          const persistence = context.makeClient("voucher-duplicate-code");
          const settings = recordFixture(persistence.tenantId, "completed");
          const receipts = receiptsRecordFixture(persistence.tenantId);
          const vouchers = vouchersRecordFixture(persistence.tenantId);
          await persistence.writeSettings(settings);
          await seedBusinessRecordForTest(persistence, "receipts", receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", vouchers);
          const duplicate = voucherDraftFixture("voucher-duplicate", { reference: "vch_duplicate", code: "frka exst 0001" });
          await assertRejects(
            () => persistence.commitVoucherSale(voucherSaleReceiptFixture(duplicate), duplicate, settings, receipts, vouchers),
            "VOUCHER_DUPLICATE",
            "Doppelter sichtbarer Gutscheincode"
          );
          assertEqual((await persistence.readSettings()).receiptSettings.nextNumber, 77, "Fehlgeschlagener Verkauf verbrauchte eine Nummer");
          assertEqual((await persistence.readReceipts()).receipts.length, 1, "Fehlgeschlagener Verkauf legte einen Beleg an");
          assertEqual((await persistence.readVouchers()).vouchers.length, 1, "Fehlgeschlagener Verkauf legte einen Gutschein an");
        }
      },
      {
        name: "Historische Reparaturquelle besitzt exakt vier eindeutige kanonische Gutscheinverkaufsbelege",
        run: async () => {
          const seed = historicalDemoRepairSeed();
          const receipts = api.snapshotReceipts(seed, "test-demo-invariant");
          const vouchers = api.snapshotVouchers(seed, "test-demo-invariant");
          const result = api.validateVoucherReceiptInvariant(receipts, vouchers);
          assertEqual(result.vouchersWithSaleReceipt, 4, "Nicht alle Demo-Gutscheine besitzen einen Verkaufsbeleg");
          assertEqual(result.voucherSaleReceipts, 4, "Demo-Daten enthalten verwaiste oder zusätzliche Gutscheinverkaufsbelege");
          const expected = [
            ["2026-000118", "hair", 2500, "Bar", "c-anna"],
            ["2026-000121", "podiatry", 4000, "Karte", null],
            ["2026-000124", "hair", 5000, "Bar", "c-sabine"],
            ["2026-000131", "podiatry", 10000, "Karte", null]
          ];
          expected.forEach(([number, areaId, totalCents, paymentMethod, customerId]) => {
            const receipt = receipts.receipts.find(entry => entry.number === number);
            assert(receipt, `Demo-Gutscheinverkaufsbeleg ${number} fehlt`);
            assertEqual(receipt.receiptKind, "voucher-sale", `${number} besitzt die falsche Belegart`);
            assertEqual(receipt.businessAreaId, areaId, `${number} besitzt den falschen Geschäftsbereich`);
            assertEqual(receipt.totalCents, totalCents, `${number} besitzt den falschen Betrag`);
            assertEqual(receipt.paymentMethod, paymentMethod, `${number} besitzt die falsche Zahlungsart`);
            assertEqual(receipt.customerId, customerId, `${number} besitzt den falschen Kundenbezug`);
          });
          assertEqual(globalThis.PROTOTYPE_DATA.receipts.length, 0, "Reparaturbelege sind im aktiven Erststartbestand sichtbar");
          assertEqual(globalThis.PROTOTYPE_DATA.vouchers.length, 0, "Reparaturgutscheine sind im aktiven Erststartbestand sichtbar");
        }
      },
      {
        name: "Historische Demo-Reparaturplanung erkennt einen, mehrere und alle vier fehlenden Verkaufsbelege vollständig",
        run: async () => {
          assertEqual(api.historicalDemoVoucherReceiptRepairConstants?.cases?.length, 4, "Reparatur-Allowlist ist nicht exakt auf vier Fälle begrenzt");
          const variants = [
            ["2026-000124"],
            ["2026-000118", "2026-000131"],
            ["2026-000118", "2026-000121", "2026-000124", "2026-000131"]
          ];
          variants.forEach((missingNumbers, index) => {
            const snapshot = historicalDemoRepairSnapshotFixture(`test-demo-repair-plan-${index}`, missingNumbers);
            const before = clone(snapshot);
            const plan = api.planHistoricalDemoVoucherReceiptRepair(
              snapshot,
              historicalDemoRepairCanonicalRecords(snapshot.tenantId),
              snapshot.tenantId
            );
            assertEqual(plan.status, "repairable", `Reparierbarer Teilbestand ${index + 1} wurde blockiert: ${JSON.stringify(plan.findings)}`);
            assertEqual(plan.additions.length, missingNumbers.length, `Teilbestand ${index + 1} enthält falsche Ergänzungsanzahl`);
            assertEqual(plan.invariantFindings.length, missingNumbers.length, `Vorprüfung ${index + 1} brach vor dem letzten fehlenden Beleg ab`);
            assertDeepEqual(snapshot, before, `Read-only-Reparaturplanung ${index + 1} veränderte den Snapshot`);
          });
        }
      },
      {
        name: "Historische Demo-Reparatur erkennt vollständigen Bestand als NO-OP und lässt den Nummernstand unverändert",
        run: async () => {
          const snapshot = historicalDemoRepairSnapshotFixture("test-demo-repair-noop");
          const plan = api.planHistoricalDemoVoucherReceiptRepair(
            snapshot,
            historicalDemoRepairCanonicalRecords(snapshot.tenantId),
            snapshot.tenantId
          );
          assertEqual(plan.status, "no-op", `Konsistenter Demo-Bestand wurde nicht als NO-OP erkannt: ${JSON.stringify(plan.findings)}`);
          assertEqual(plan.additions.length, 0, "NO-OP plant dennoch Ergänzungen");
          assertEqual(plan.receiptSequence.changed, false, "NO-OP verändert die Belegnummernfolge");
          assertEqual(plan.customerHistory.persisted, false, "Nicht persistierte Kundenhistorie wurde als IndexedDB-Datum behandelt");
          assertEqual(plan.customerHistory.action, "none", "Sabine-Keller-Historie würde unzulässig verändert");
        }
      },
      {
        name: "Historische Demo-Reparatur stoppt bei ID-, Nummern- und Geschäftsdatenkollision",
        run: async () => {
          const idCollision = historicalDemoRepairSnapshotFixture("test-demo-repair-id-collision", ["2026-000124"]);
          idCollision.stores.receipts.receipts.push(receiptDraftFixture("receipt_demo_2026_000124", { number: "2026-009999" }));
          const idPlan = api.planHistoricalDemoVoucherReceiptRepair(idCollision, historicalDemoRepairCanonicalRecords(idCollision.tenantId), idCollision.tenantId);
          assertEqual(idPlan.status, "blocked", "ID-Kollision wurde nicht hart blockiert");

          const numberCollision = historicalDemoRepairSnapshotFixture("test-demo-repair-number-collision", ["2026-000124"]);
          numberCollision.stores.receipts.receipts.push(receiptDraftFixture("receipt-collision-number", { number: "2026-000124" }));
          const numberPlan = api.planHistoricalDemoVoucherReceiptRepair(numberCollision, historicalDemoRepairCanonicalRecords(numberCollision.tenantId), numberCollision.tenantId);
          assertEqual(numberPlan.status, "blocked", "Nummernkollision wurde nicht hart blockiert");

          const businessMismatch = historicalDemoRepairSnapshotFixture("test-demo-repair-business-mismatch");
          businessMismatch.stores.receipts.receipts.find(receipt => receipt.number === "2026-000124").totalCents += 1;
          const businessPlan = api.planHistoricalDemoVoucherReceiptRepair(businessMismatch, historicalDemoRepairCanonicalRecords(businessMismatch.tenantId), businessMismatch.tenantId);
          assertEqual(businessPlan.status, "blocked", "Widersprüchlicher vorhandener Receipt wurde nicht blockiert");
          assert(businessPlan.findings.some(finding => finding.invariant === "RECEIPT_CANONICAL_DATA_MISMATCH"), "Geschäftsdatenabweichung wurde nicht benannt");
        }
      },
      {
        name: "Historische Demo-Reparatur stoppt bei falscher Voucher-Referenz und doppeltem Voucher-Anspruch",
        run: async () => {
          const wrongReference = historicalDemoRepairSnapshotFixture("test-demo-repair-wrong-reference", ["2026-000124"]);
          const voucher = wrongReference.stores.vouchers.vouchers.find(entry => entry.code === "FRKA-7Q2M-9K4X");
          voucher.saleReceipt.id = "receipt_demo_2026_009999";
          voucher.saleReceiptReference = "receipt_demo_2026_009999";
          const wrongPlan = api.planHistoricalDemoVoucherReceiptRepair(wrongReference, historicalDemoRepairCanonicalRecords(wrongReference.tenantId), wrongReference.tenantId);
          assertEqual(wrongPlan.status, "blocked", "Falsche Voucher-Referenz wurde nicht hart blockiert");

          const duplicateClaim = historicalDemoRepairSnapshotFixture("test-demo-repair-duplicate-claim", ["2026-000124"]);
          const secondVoucher = duplicateClaim.stores.vouchers.vouchers.find(entry => entry.code === "FRKA-3N8R-6W5P");
          secondVoucher.saleReceipt.id = "receipt_demo_2026_000124";
          secondVoucher.saleReceipt.number = "2026-000124";
          secondVoucher.saleReceiptReference = "receipt_demo_2026_000124";
          const duplicatePlan = api.planHistoricalDemoVoucherReceiptRepair(duplicateClaim, historicalDemoRepairCanonicalRecords(duplicateClaim.tenantId), duplicateClaim.tenantId);
          assertEqual(duplicatePlan.status, "blocked", "Doppelter Voucher-Anspruch wurde nicht hart blockiert");
          assert(duplicatePlan.findings.some(finding => finding.invariant === "VOUCHER_RECEIPT_MULTIPLE_CLAIMS"), "Doppelter Voucher-Anspruch wurde nicht benannt");
        }
      },
      {
        name: "Historische Demo-Reparatur ergänzt alle fehlenden Receipts atomar und erhält alle anderen Stores",
        run: async () => {
          const persistence = context.makeClient("demo-repair-success");
          const missing = ["2026-000118", "2026-000121", "2026-000124", "2026-000131"];
          const snapshot = historicalDemoRepairSnapshotFixture(persistence.tenantId, missing);
          await writeHistoricalDemoRepairSnapshot(persistence, snapshot);
          const before = {
            settings: clone(await persistence.readSettings()),
            catalog: clone(await persistence.readCatalog()),
            customers: clone(await persistence.readCustomers()),
            receipts: clone(await persistence.readReceipts()),
            vouchers: clone(await persistence.readVouchers())
          };
          const result = await persistence.repairHistoricalDemoVoucherReceipts(historicalDemoRepairOptions(snapshot));
          assertEqual(result.changed, true, "Reparatur meldet keine Änderung");
          assertEqual(result.report.status, "repaired", "Reparatur wurde nicht als erfolgreich bestätigt");
          assertEqual(result.report.postValidation, "consistent", "Vollständige Nachvalidierung fehlt");
          assertEqual(result.report.additions.length, 4, "Nicht alle fehlenden Demo-Belege wurden ergänzt");
          const afterReceipts = await persistence.readReceipts();
          missing.forEach(number => assert(afterReceipts.receipts.some(receipt => receipt.number === number), `${number} fehlt nach Reparatur`));
          assertDeepEqual(await persistence.readSettings(), before.settings, "Reparatur veränderte Einstellungen oder Belegnummernfolge");
          assertDeepEqual(await persistence.readCatalog(), before.catalog, "Reparatur veränderte den Katalog");
          assertDeepEqual(await persistence.readCustomers(), before.customers, "Reparatur veränderte Kunden");
          assertDeepEqual(await persistence.readVouchers(), before.vouchers, "Reparatur veränderte Gutscheine");
          const regularBefore = before.receipts.receipts.filter(receipt => !missing.includes(receipt.number));
          const regularAfter = afterReceipts.receipts.filter(receipt => !missing.includes(receipt.number));
          assertDeepEqual(regularAfter, regularBefore, "Reparatur veränderte reguläre Belege");

          const tenantSnapshot = await persistence.exportTenantSnapshot();
          persistence.validateTenantSnapshot(tenantSnapshot);
          await backupApi.encryptTenantSnapshot(tenantSnapshot, cryptoPassphrase);
          const exportResult = exportApi.createExportFiles(tenantSnapshot, {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2026-01-01",
            dateTo: "2026-12-31",
            businessAreaId: "all",
            generatedAt: "2030-02-01T12:00:00.000Z"
          });
          assert(exportResult.files.some(file => file.name === "Belege.csv"), "Steuerberaterexport bleibt nach Reparatur blockiert");
        }
      },
      {
        name: "Historische Demo-Reparatur ist nach Reload idempotent",
        run: async () => {
          const persistence = context.makeClient("demo-repair-idempotent");
          const snapshot = historicalDemoRepairSnapshotFixture(persistence.tenantId, ["2026-000124"]);
          await writeHistoricalDemoRepairSnapshot(persistence, snapshot);
          const options = historicalDemoRepairOptions(snapshot);
          const first = await persistence.repairHistoricalDemoVoucherReceipts(options);
          assertEqual(first.changed, true, "Erster Reparaturlauf war kein Schreibvorgang");
          persistence.closeDatabase();
          const reloaded = api.createSettingsPersistence({ databaseName: context.databaseName, tenantId: persistence.tenantId });
          const second = await reloaded.repairHistoricalDemoVoucherReceipts(options);
          assertEqual(second.changed, false, "Zweiter Reparaturlauf war nicht idempotent");
          assertEqual(second.report.status, "no-op", "Zweiter Reparaturlauf wurde nicht als NO-OP erkannt");
          assertEqual((await reloaded.readReceipts()).receipts.filter(receipt => receipt.number === "2026-000124").length, 1, "Idempotenz erzeugte ein Duplikat");
          reloaded.closeDatabase();
        }
      },
      {
        name: "Historische Demo-Reparatur rollt einen künstlichen Schreibfehler ohne Teiländerung zurück",
        run: async () => {
          const persistence = context.makeClient("demo-repair-rollback");
          const snapshot = historicalDemoRepairSnapshotFixture(persistence.tenantId, ["2026-000118", "2026-000124"]);
          await writeHistoricalDemoRepairSnapshot(persistence, snapshot);
          const beforeReceipts = clone(await persistence.readReceipts());
          await assertRejects(
            () => persistence.repairHistoricalDemoVoucherReceipts({
              ...historicalDemoRepairOptions(snapshot),
              simulateFailureAfterWrite: true
            }),
            "HISTORICAL_DEMO_REPAIR_TEST_ABORT",
            "Simulierter Reparaturabbruch"
          );
          assertDeepEqual(await persistence.readReceipts(), beforeReceipts, "Fehlgeschlagene Reparatur hinterließ Teiländerungen");
        }
      },
      {
        name: "Historische Demo-Reparatur ändert bei harter Stop-Bedingung keinen Store",
        run: async () => {
          const persistence = context.makeClient("demo-repair-hard-stop");
          const snapshot = historicalDemoRepairSnapshotFixture(persistence.tenantId, ["2026-000124"]);
          snapshot.stores.receipts.receipts.push(receiptDraftFixture("receipt-id-collision", {
            companyId: snapshot.stores.settings.activeCompanyId,
            number: "2026-000124"
          }));
          await writeHistoricalDemoRepairSnapshot(persistence, snapshot);
          const before = {
            settings: clone(await persistence.readSettings()),
            catalog: clone(await persistence.readCatalog()),
            customers: clone(await persistence.readCustomers()),
            receipts: clone(await persistence.readReceipts()),
            vouchers: clone(await persistence.readVouchers())
          };
          await assertRejects(
            () => persistence.repairHistoricalDemoVoucherReceipts(historicalDemoRepairOptions(snapshot)),
            "HISTORICAL_DEMO_REPAIR_BLOCKED",
            "Harte Reparatur-Stop-Bedingung"
          );
          assertDeepEqual(await persistence.readSettings(), before.settings, "Stop-Bedingung veränderte Einstellungen");
          assertDeepEqual(await persistence.readCatalog(), before.catalog, "Stop-Bedingung veränderte Katalog");
          assertDeepEqual(await persistence.readCustomers(), before.customers, "Stop-Bedingung veränderte Kunden");
          assertDeepEqual(await persistence.readReceipts(), before.receipts, "Stop-Bedingung veränderte Belege");
          assertDeepEqual(await persistence.readVouchers(), before.vouchers, "Stop-Bedingung veränderte Gutscheine");
        }
      },
      {
        name: "Historische Demo-Reparatur bleibt bewusst ausgelöst und in die Diagnose-UI integriert",
        run: async () => {
          const snapshot = historicalDemoRepairSnapshotFixture("test-demo-repair-diagnostic", ["2026-000124"]);
          const report = api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId, {
            canonicalRecords: historicalDemoRepairCanonicalRecords(snapshot.tenantId)
          });
          assertEqual(report.status, "inconsistent", "Historischer Altbestand wurde nicht diagnostiziert");
          assertEqual(report.historicalDemoRepair.status, "repairable", "Diagnose bietet den eindeutigen Reparaturfall nicht an");
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für Reparatur-UI-Test konnte nicht geladen werden");
          const source = await response.text();
          assert(source.includes("Historische Testdaten reparieren"), "Bewusste Reparaturaktion fehlt in der Diagnose-UI");
          assert(source.includes("repair-historical-demo-voucher-receipts"), "Bestätigter Reparaturablauf fehlt");
          const startupStart = source.indexOf("if (state.receiptsReadyForWrites && state.vouchersReadyForWrites)");
          const startupEnd = source.indexOf("refreshSettingsDerivedState();", startupStart);
          assert(startupStart >= 0 && startupEnd > startupStart, "Startprüfung konnte nicht abgegrenzt werden");
          assert(!source.slice(startupStart, startupEnd).includes("repairHistoricalDemoVoucherReceipts"), "Reparatur läuft unzulässig automatisch beim App-Start");
        }
      },
      {
        name: "Zentrale Invariante lehnt fehlenden Gutscheinverkaufsbeleg ab",
        run: async () => {
          const snapshot = completeTenantSnapshotFixture("test-invariant-missing");
          snapshot.stores.receipts.receipts = snapshot.stores.receipts.receipts.filter(receipt => receipt.receiptKind !== "voucher-sale");
          assertThrows(
            () => api.validateVoucherReceiptInvariant(snapshot.stores.receipts, snapshot.stores.vouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Fehlender Gutscheinverkaufsbeleg"
          );
        }
      },
      {
        name: "Zentrale Invariante lehnt falsche ID-/Nummernpaarung und Belegart ab",
        run: async () => {
          const wrongNumber = completeTenantSnapshotFixture("test-invariant-number");
          wrongNumber.stores.vouchers.vouchers[0].saleReceipt.number = "2030-999999";
          assertThrows(
            () => api.validateVoucherReceiptInvariant(wrongNumber.stores.receipts, wrongNumber.stores.vouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Falsche Verkaufsbelegnummer"
          );
          const wrongKind = completeTenantSnapshotFixture("test-invariant-kind");
          wrongKind.stores.receipts.receipts.find(receipt => receipt.receiptKind === "voucher-sale").receiptKind = "standard";
          assertThrows(
            () => api.validateVoucherReceiptInvariant(wrongKind.stores.receipts, wrongKind.stores.vouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Falsche Verkaufsbelegart"
          );
        }
      },
      {
        name: "Zentrale Invariante lehnt falsche Gegenreferenz und verwaisten Verkaufsbeleg ab",
        run: async () => {
          const wrongCounterReference = completeTenantSnapshotFixture("test-invariant-counter");
          wrongCounterReference.stores.receipts.receipts.find(receipt => receipt.receiptKind === "voucher-sale").voucherReference = "vch_unknown";
          assertThrows(
            () => api.validateVoucherReceiptInvariant(wrongCounterReference.stores.receipts, wrongCounterReference.stores.vouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Falsche Gutschein-Gegenreferenz"
          );
          const orphan = completeTenantSnapshotFixture("test-invariant-orphan");
          orphan.stores.vouchers.vouchers = [];
          assertThrows(
            () => api.validateVoucherReceiptInvariant(orphan.stores.receipts, orphan.stores.vouchers),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Verwaister Gutscheinverkaufsbeleg"
          );
        }
      },
      {
        name: "Read-only-Diagnose meldet einen konsistenten Bestand ohne falschen Fehler",
        run: async () => {
          assert(typeof api.diagnoseTenantSnapshot === "function", "Zentrale Snapshot-Diagnose fehlt");
          assertEqual(api.integrityDiagnosticConstants?.format, "FRECKA_INTEGRITY_DIAGNOSTIC", "Diagnoseformat fehlt");
          const snapshot = completeTenantSnapshotFixture("test-diagnostic-consistent");
          const before = clone(snapshot);
          const report = api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId, {
            createdAt: "2030-02-02T10:00:00.000Z",
            appVersion: "0.10.7",
            appBuild: "PERSISTENCE-010"
          });
          assertEqual(report.status, "consistent", "Konsistenter Bestand wurde als fehlerhaft gemeldet");
          assertEqual(report.diagnosticFormatVersion, 2, "Datenschutzgehärtetes Diagnoseformat fehlt");
          assertEqual(report.validation.invariant, "TENANT_SNAPSHOT_VALID", "Erfolgreiche zentrale Invariante fehlt");
          assertEqual(report.details, null, "Konsistenter Bestand enthält falsche Fehlerdetails");
          assertDeepEqual(snapshot, before, "Diagnose hat den Eingabe-Snapshot verändert");
          const serialized = JSON.stringify(report);
          ["Testperson", "Anna Muster", "Testweg 10", "test@example.invalid", "Sicheres Testkennwort"].forEach(value => {
            assert(!serialized.includes(value), `Diagnose enthält unzulässige Geschäftsdaten: ${value}`);
          });
          assertEqual(report.recordVersionAssessment.status, "not-determinable", "Nicht belegbare Versionszuordnung wurde behauptet");
        }
      },
      {
        name: "Read-only-Diagnose klassifiziert einen fehlenden Gutscheinverkaufsbeleg ohne Identifikatoren",
        run: async () => {
          const snapshot = completeTenantSnapshotFixture("test-diagnostic-missing-sale");
          const voucher = snapshot.stores.vouchers.vouchers[0];
          snapshot.stores.receipts.receipts = snapshot.stores.receipts.receipts.filter(receipt => receipt.id !== voucher.saleReceipt.id);
          const report = api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId);
          assertEqual(report.status, "inconsistent", "Fehlender Verkaufsbeleg wurde nicht erkannt");
          assertEqual(report.validation.code, "VOUCHER_RECEIPT_INVARIANT_INVALID", "Falscher zentraler Fehlercode");
          assertEqual(report.validation.invariant, "VOUCHER_SALE_RECEIPT_NOT_FOUND", "Fehlende Verkaufsbeleg-Invariante wurde nicht benannt");
          assert(report.details.invariants.includes("VOUCHER_SALE_RECEIPT_NOT_FOUND"), "Sichere technische Invariante fehlt");
          assert(report.details.dataTypes.includes("VOUCHER") && report.details.dataTypes.includes("RECEIPT"), "Betroffene Datentypen fehlen");
          const serialized = JSON.stringify(report);
          [voucher.id, voucher.code, voucher.reference, voucher.saleReceipt.id, voucher.saleReceipt.number].forEach(value => {
            assert(!serialized.includes(value), `Diagnose enthält unzulässigen Identifikator: ${value}`);
          });
        }
      },
      {
        name: "Read-only-Diagnose klassifiziert falsche Belegpaarung ohne Nummern",
        run: async () => {
          const snapshot = completeTenantSnapshotFixture("test-diagnostic-wrong-number");
          const voucher = snapshot.stores.vouchers.vouchers[0];
          voucher.saleReceipt.number = "2030-999999";
          const report = api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId);
          assertEqual(report.validation.invariant, "VOUCHER_SALE_RECEIPT_NOT_FOUND", "Falsche Verkaufsbelegnummer wurde nicht eingegrenzt");
          assert(report.details.invariants.includes("VOUCHER_SALE_RECEIPT_NOT_FOUND"), "Technische Paarungsinvariante fehlt");
          const serialized = JSON.stringify(report);
          ["2030-999999", voucher.saleReceipt.id, voucher.id, voucher.code].forEach(value => {
            assert(!serialized.includes(value), `Paarungsdiagnose enthält unzulässigen Identifikator: ${value}`);
          });
        }
      },
      {
        name: "Read-only-Diagnose klassifiziert eine falsche Gutschein-Gegenreferenz ohne IDs",
        run: async () => {
          const snapshot = completeTenantSnapshotFixture("test-diagnostic-counter-reference");
          const receipt = snapshot.stores.receipts.receipts.find(entry => entry.receiptKind === "voucher-sale");
          receipt.voucherReference = "vch_unknown";
          const report = api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId);
          assertEqual(report.validation.invariant, "VOUCHER_SALE_RECEIPT_COUNTER_REFERENCE_MISMATCH", "Falsche Gegenreferenz wurde nicht benannt");
          assert(report.details.dataTypes.includes("RECEIPT"), "Betroffener Belegdatentyp fehlt");
          const serialized = JSON.stringify(report);
          [receipt.id, receipt.number, "vch_unknown"].forEach(value => {
            assert(!serialized.includes(value), `Gegenreferenzdiagnose enthält unzulässigen Identifikator: ${value}`);
          });
        }
      },
      {
        name: "Read-only-Diagnose klassifiziert einen verwaisten Gutscheinverkaufsbeleg ohne IDs",
        run: async () => {
          const snapshot = completeTenantSnapshotFixture("test-diagnostic-orphan-sale");
          const receipt = snapshot.stores.receipts.receipts.find(entry => entry.receiptKind === "voucher-sale");
          snapshot.stores.vouchers.vouchers = [];
          const report = api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId);
          assertEqual(report.validation.invariant, "VOUCHER_SALE_RECEIPT_ORPHANED", "Verwaister Gutscheinverkaufsbeleg wurde nicht benannt");
          assert(report.details.invariants.includes("VOUCHER_SALE_RECEIPT_ORPHANED"), "Verwaiste technische Invariante fehlt");
          const serialized = JSON.stringify(report);
          [receipt.id, receipt.number, receipt.voucherReference].forEach(value => {
            assert(!serialized.includes(value), `Verwaisungsdiagnose enthält unzulässigen Identifikator: ${value}`);
          });
        }
      },
      {
        name: "Read-only-Diagnose begrenzt doppelte Belege auf sichere Kategorien",
        run: async () => {
          const snapshot = completeTenantSnapshotFixture("test-diagnostic-duplicate-receipt");
          for (let index = 0; index < 25; index += 1) {
            const duplicate = clone(snapshot.stores.receipts.receipts[0]);
            duplicate.number = `2030-${String(200 + index).padStart(6, "0")}`;
            duplicate.receiptNumber = duplicate.number;
            snapshot.stores.receipts.receipts.push(duplicate);
          }
          const report = api.diagnoseTenantSnapshot(snapshot, snapshot.tenantId);
          assertEqual(report.validation.code, "BACKUP_VALIDATION_FAILED", "Doppelte Belegdaten umgehen die zentrale Snapshotprüfung");
          assertEqual(report.validation.invariant, "RECEIPT_ID_OR_NUMBER_DUPLICATE", "Doppelte Receipt-ID wurde nicht konkret benannt");
          assertEqual(report.details.findingsTruncated, 5, "Ausgeblendete Diagnosefunde werden nicht ausgewiesen");
          assert(report.details.repairs.includes("RECEIPT_DUPLICATE_REMOVED"), "Sicherer Duplikatcode fehlt");
          assert(report.details.dataTypes.includes("RECEIPT"), "Betroffener Datentyp fehlt");
          const serialized = JSON.stringify(report);
          ["Testperson", snapshot.stores.receipts.receipts[0].id, snapshot.stores.receipts.receipts[0].number, "2030-000200"].forEach(value => {
            assert(!serialized.includes(value), `Duplikatdiagnose enthält unzulässige Daten: ${value}`);
          });
        }
      },
      {
        name: "Gerätediagnose liest IndexedDB ohne Änderung, Webspeicher oder Serverübertragung",
        run: async () => {
          const persistence = context.makeClient("diagnostic-read-only");
          assert(typeof persistence.diagnoseTenantIntegrity === "function", "Gerätebezogene Diagnose-API fehlt");
          const snapshot = completeTenantSnapshotFixture(persistence.tenantId);
          await persistence.writeSettings(snapshot.stores.settings);
          await persistence.writeCatalog(snapshot.stores.catalog);
          await persistence.writeCustomers(snapshot.stores.customers);
          await seedBusinessRecordForTest(persistence, "receipts", snapshot.stores.receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", snapshot.stores.vouchers);
          const before = {
            settings: await persistence.readSettings(),
            catalog: await persistence.readCatalog(),
            customers: await persistence.readCustomers(),
            receipts: await persistence.readReceipts(),
            vouchers: await persistence.readVouchers()
          };
          const report = await persistence.diagnoseTenantIntegrity({
            appVersion: "0.10.7",
            appBuild: "PERSISTENCE-010"
          });
          const after = {
            settings: await persistence.readSettings(),
            catalog: await persistence.readCatalog(),
            customers: await persistence.readCustomers(),
            receipts: await persistence.readReceipts(),
            vouchers: await persistence.readVouchers()
          };
          assertEqual(report.status, "consistent", "Gerätediagnose meldet Testbestand fälschlich inkonsistent");
          assertDeepEqual(after, before, "Gerätediagnose hat IndexedDB verändert");
          const diagnosticSources = `${api.diagnoseTenantSnapshot.toString()} ${persistence.diagnoseTenantIntegrity.toString()}`;
          ["localStorage", "sessionStorage", "fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket"].forEach(token => {
            assert(!diagnosticSources.includes(token), `Diagnose verwendet unzulässigen Pfad: ${token}`);
          });
          assertEqual(report.privacy.dataAccess, "read-only", "Read-only-Grenze fehlt im Bericht");
          assertEqual(report.privacy.automaticRepair, false, "Diagnose behauptet oder startet eine Reparatur");
          assertEqual(report.privacy.serverTransfer, false, "Diagnose behauptet eine Serverübertragung");
        }
      },
      {
        name: "Gutschein-Snapshots bleiben nach Änderungen an Unternehmen, Kunde und Leistungsort unverändert",
        run: async () => {
          const persistence = context.makeClient("voucher-snapshot");
          const settings = recordFixture(persistence.tenantId, "completed");
          const receipts = receiptsRecordFixture(persistence.tenantId);
          const vouchers = vouchersRecordFixture(persistence.tenantId);
          const voucher = voucherDraftFixture("voucher-snapshot-fixed", { reference: "vch_snapshot_fixed", code: "FRKA-SNAP-0001" });
          await persistence.commitVoucherSale(voucherSaleReceiptFixture(voucher), voucher, await configuredVoucherSaleFixture(persistence, settings), receipts, vouchers);
          const changedSettings = clone(settings);
          changedSettings.company.name = "Nachträglich geändertes Unternehmen";
          changedSettings.serviceLocations[0].name = "Nachträglich geänderter Ort";
          await persistence.writeSettings(changedSettings);
          const changedCustomers = customersRecordFixture(persistence.tenantId);
          changedCustomers.customers[0].lastName = "Nachträglich geändert";
          await persistence.writeCustomers(changedCustomers);
          const stored = (await persistence.readVouchers()).vouchers.find(entry => entry.reference === voucher.reference);
          assertEqual(stored.companySnapshot.name, "Teststudio Nord", "Unternehmenssnapshot änderte sich rückwirkend");
          assertEqual(stored.serviceLocationSnapshot.name, "Hauptstudio", "Leistungsortsnapshot änderte sich rückwirkend");
          assertEqual(stored.customerSnapshot.name, "Anna Muster", "Kundensnapshot änderte sich rückwirkend");
          assertEqual(stored.businessAreaSnapshot.visibleName, "Snapshot Studio", "Geschäftsbereichssnapshot änderte sich rückwirkend");
        }
      },
      {
        name: "Teil-Einlösung aktualisiert Restwert, Status, Historie und Einlösungsbeleg atomar",
        run: async () => {
          const persistence = context.makeClient("voucher-partial-redemption");
          const settings = recordFixture(persistence.tenantId, "completed");
          const receipts = receiptsRecordFixture(persistence.tenantId);
          const vouchers = vouchersRecordFixture(persistence.tenantId);
          await persistence.writeSettings(settings);
          await seedBusinessRecordForTest(persistence, "receipts", receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", vouchers);
          const receipt = receiptDraftFixture("receipt-voucher-partial", {
            voucherReference: "vch_existing", total: 30, originalTotal: 30, paymentMethod: "Gutschein",
            items: [{ title: "Testleistung", quantity: 1, unitPrice: 30, total: 30, taxRate: 19, netTotal: 25.21, taxAmount: 4.79 }],
            netTotal: 25.21, taxTotal: 4.79, taxGroups: [{ rate: 19, net: 25.21, tax: 4.79, gross: 30 }]
          });
          const result = await persistence.commitVoucherRedemption(receipt, {
            voucherReference: "vch_existing", amountCents: 3000, occurredAt: "2030-01-06T10:00:00.000Z", date: "06.01.2030", time: "11:00"
          }, settings, receipts, vouchers);
          assertEqual(result.voucher.currentValueCents, 7000, "Teil-Einlösung berechnete falschen Restwert");
          assertEqual(result.voucher.status, "partially_redeemed", "Teil-Einlösung setzte falschen Status");
          assertEqual(result.voucher.history.at(-1).type, "partial_redemption", "Historientyp der Teil-Einlösung ist falsch");
          assertEqual(result.voucher.history.at(-1).receiptNumber, result.receipt.number, "Einlösungshistorie ist nicht mit dem Beleg verknüpft");
          assertEqual(result.receipt.voucherPayment.balanceAfterCents, 7000, "Beleg enthält falschen Restwert");
          assert(result.voucher.redemptionReferences.includes(result.receipt.number), "Einlösungsreferenz fehlt");
        }
      },
      {
        name: "Voll-Einlösung setzt Restwert null und bleibt bei Wiederholung idempotent",
        run: async () => {
          const persistence = context.makeClient("voucher-full-redemption");
          const settings = recordFixture(persistence.tenantId, "completed");
          const receipts = receiptsRecordFixture(persistence.tenantId);
          const vouchers = vouchersRecordFixture(persistence.tenantId);
          const receipt = receiptDraftFixture("receipt-voucher-full", {
            voucherReference: "vch_existing", total: 100, originalTotal: 100, paymentMethod: "Gutschein",
            items: [{ title: "Testleistung", quantity: 1, unitPrice: 100, total: 100, taxRate: 19, netTotal: 84.03, taxAmount: 15.97 }],
            netTotal: 84.03, taxTotal: 15.97, taxGroups: [{ rate: 19, net: 84.03, tax: 15.97, gross: 100 }]
          });
          const input = { voucherReference: "vch_existing", amountCents: 10000, occurredAt: "2030-01-06T10:00:00.000Z", date: "06.01.2030", time: "11:00" };
          const result = await persistence.commitVoucherRedemption(receipt, input, settings, receipts, vouchers);
          assertEqual(result.voucher.currentValueCents, 0, "Voll-Einlösung ließ einen Restwert zurück");
          assertEqual(result.voucher.status, "redeemed", "Voll-Einlösung setzte falschen Status");
          assertEqual(result.voucher.history.at(-1).type, "full_redemption", "Historientyp der Voll-Einlösung ist falsch");
          const repeated = await persistence.commitVoucherRedemption(receipt, input, settings, receipts, vouchers);
          assertEqual(repeated.created, false, "Wiederholte Einlösung wurde nicht idempotent erkannt");
          assertEqual(repeated.voucher.history.filter(entry => entry.receiptNumber === result.receipt.number).length, 1, "Wiederholung duplizierte die Historie");
        }
      },
      {
        name: "Ungültige Restwerte und nachträgliche Historienänderungen werden abgewiesen",
        run: async () => {
          const persistence = context.makeClient("voucher-invariants");
          await assertRejects(
            () => Promise.resolve().then(() => api.snapshotVouchers({ vouchers: [voucherDraftFixture("voucher-negative", { currentValue: -1 })] }, persistence.tenantId)),
            "INVALID_VOUCHER_VALUE",
            "Negativer Restwert"
          );
          await assertRejects(
            () => Promise.resolve().then(() => api.snapshotVouchers({ vouchers: [voucherDraftFixture("voucher-too-high", { issuedValue: 50, currentValue: 60 })] }, persistence.tenantId)),
            "INVALID_VOUCHER_VALUE",
            "Restwert über Ursprungswert"
          );
          const record = vouchersRecordFixture(persistence.tenantId);
          await persistence.writeSettings(recordFixture(persistence.tenantId, "completed"));
          await seedBusinessRecordForTest(persistence, "vouchers", record);
          const changed = clone(record);
          changed.vouchers[0].history[0].amount = 99;
          changed.vouchers[0].history[0].amountCents = 9900;
          await assertRejects(() => persistence.writeVouchers(changed), "VOUCHER_HISTORY_IMMUTABLE", "Bestehende Historie ändern");
          const changedSnapshot = clone(record);
          changedSnapshot.vouchers[0].companySnapshot.name = "Rückwirkend geändert";
          await assertRejects(() => persistence.writeVouchers(changedSnapshot), "VOUCHER_SNAPSHOT_IMMUTABLE", "Verkaufssnapshot ändern");
        }
      },
      {
        name: "Voucher-Reset mit Geschäftsdaten ist gesperrt und mandantenisoliert",
        run: async () => {
          const first = context.makeClient("vouchers-reset-a");
          const second = context.makeClient("vouchers-reset-b");
          await first.writeSettings(recordFixture(first.tenantId, "completed"));
          await first.writeCatalog(catalogRecordFixture(first.tenantId));
          await first.writeCustomers(customersRecordFixture(first.tenantId));
          await seedBusinessRecordForTest(first, "receipts", receiptsRecordFixture(first.tenantId));
          await seedBusinessRecordForTest(first, "vouchers", vouchersRecordFixture(first.tenantId));
          await second.writeSettings(recordFixture(second.tenantId, "completed"));
          await seedBusinessRecordForTest(second, "vouchers", vouchersRecordFixture(second.tenantId));
          const before = await first.readVouchers();
          await assertRejects(() => first.deleteVouchers(), "BUSINESS_DATA_RESET_BLOCKED", "Verkaufte Gutscheine zurücksetzen");
          assertDeepEqual(await first.readVouchers(), before, "Gesperrter Reset veränderte Gutscheine");
          assertEqual((await first.readSettings()).receiptSettings.nextNumber, 77, "Nummernstand wurde beim Voucher-Reset verändert");
          assertEqual((await first.readCatalog()).items.length, 2, "Katalog wurde beim Voucher-Reset verändert");
          assertEqual((await first.readCustomers()).customers.length, 2, "Kunden wurden beim Voucher-Reset verändert");
          assertEqual((await first.readReceipts()).receipts.length, 1, "Belege wurden beim Voucher-Reset verändert");
          assertEqual((await second.readVouchers()).vouchers.length, 1, "Gutscheine eines anderen Tenants wurden gelöscht");
        }
      },
      {
        name: "Schreibfehler beim Gutscheinverkauf hinterlässt weder Beleg noch Gutschein noch Nummernlücke",
        run: async () => {
          const persistence = context.makeClient("voucher-write-failure");
          const settings = recordFixture(persistence.tenantId, "completed");
          const receipts = receiptsRecordFixture(persistence.tenantId);
          const vouchers = vouchersRecordFixture(persistence.tenantId);
          await persistence.writeSettings(settings);
          await seedBusinessRecordForTest(persistence, "receipts", receipts);
          await seedBusinessRecordForTest(persistence, "vouchers", vouchers);
          const voucher = voucherDraftFixture("voucher-failed", { reference: "vch_failed", code: "FRKA-FAIL-0001" });
          const receipt = voucherSaleReceiptFixture(voucher);
          const closedDatabase = await persistence.openDatabase();
          closedDatabase.close();
          await assertRejects(
            () => persistence.commitVoucherSale(receipt, voucher, settings, receipts, vouchers),
            "VOUCHER_COMMIT_FAILED",
            "Gutscheinverkauf auf geschlossener Verbindung"
          );
          persistence.closeDatabase();
          assertEqual((await persistence.readSettings()).receiptSettings.nextNumber, 77, "Fehler verbrauchte eine Nummer");
          assertEqual((await persistence.readReceipts()).receipts.length, 1, "Fehler hinterließ einen halben Beleg");
          assertEqual((await persistence.readVouchers()).vouchers.length, 1, "Fehler hinterließ einen halben Gutschein");
        }
      },
      {
        name: "Schema-Upgrade von Version 4 erhält alle bisherigen Stores und ergänzt Voucher- sowie Runtime-Store",
        run: async () => {
          const legacyDatabaseName = `${context.databaseName}-legacy-v4`;
          const tenantId = "legacy-v4-tenant";
          let migratedClient = null;
          try {
            const legacySettings = api.legacySettingsView(recordFixture(tenantId, "completed"));
            const legacyReceipts = receiptsRecordFixture(tenantId);
            legacyReceipts.receipts.forEach(receipt => { delete receipt.companyId; });
            await createLegacyV4Database(
              legacyDatabaseName,
              legacySettings,
              catalogRecordFixture(tenantId),
              customersRecordFixture(tenantId),
              legacyReceipts
            );
            migratedClient = api.createSettingsPersistence({ databaseName: legacyDatabaseName, tenantId });
            const database = await migratedClient.openDatabase();
            assertEqual(database.version, 9, "Datenbank wurde nicht auf Schema-Version 9 aktualisiert");
            assert(database.objectStoreNames.contains(api.constants.vouchersStoreName), "Voucher-Store wurde beim Upgrade nicht ergänzt");
            assert(database.objectStoreNames.contains(api.constants.licenseRuntimeStoreName), "licenseRuntime-Store wurde beim Upgrade nicht ergänzt");
            assertEqual((await migratedClient.readSettings()).company.name, "Teststudio Nord", "Settings gingen beim Upgrade verloren");
            assertEqual((await migratedClient.readCatalog()).items.length, 2, "Katalog ging beim Upgrade verloren");
            assertEqual((await migratedClient.readCustomers()).customers.length, 2, "Kunden gingen beim Upgrade verloren");
            assertEqual((await migratedClient.readReceipts()).receipts.length, 1, "Belege gingen beim Upgrade verloren");
            assertDeepEqual(await migratedClient.readVouchers(), {
              formatVersion: api.constants.vouchersFormatVersion,
              tenantId,
              updatedAt: legacySettings.updatedAt,
              vouchers: []
            }, "Upgrade hat den fehlenden Gutschein-Store nicht deterministisch leer initialisiert");
          } finally {
            migratedClient?.closeDatabase();
            await new Promise(resolve => setTimeout(resolve, 0));
            await deleteTestDatabase(legacyDatabaseName);
          }
        }
      },
      {
        name: "Schema-Upgrade von Version 3 erhält Settings, Katalog und Kunden und ergänzt den Receipt-Store",
        run: async () => {
          const legacyDatabaseName = `${context.databaseName}-legacy-v3`;
          const tenantId = "legacy-v3-tenant";
          let migratedClient = null;
          try {
            await createLegacyV3Database(
              legacyDatabaseName,
              recordFixture(tenantId, "completed"),
              catalogRecordFixture(tenantId),
              customersRecordFixture(tenantId)
            );
            migratedClient = api.createSettingsPersistence({ databaseName: legacyDatabaseName, tenantId });
            const database = await migratedClient.openDatabase();
            assertEqual(database.version, api.constants.databaseVersion, "Datenbank wurde nicht auf die aktuelle Schema-Version aktualisiert");
            assert(database.objectStoreNames.contains(api.constants.receiptsStoreName), "Receipt-Store wurde beim Upgrade nicht ergänzt");
            assertEqual((await migratedClient.readSettings()).company.name, "Teststudio Nord", "Settings gingen beim Upgrade verloren");
            assertEqual((await migratedClient.readCatalog()).items.length, 2, "Katalog ging beim Upgrade verloren");
            assertEqual((await migratedClient.readCustomers()).customers.length, 2, "Kunden gingen beim Upgrade verloren");
            assertEqual(await migratedClient.readReceipts(), null, "Upgrade hat ungefragt Belege importiert");
          } finally {
            migratedClient?.closeDatabase();
            await new Promise(resolve => setTimeout(resolve, 0));
            await deleteTestDatabase(legacyDatabaseName);
          }
        }
      },
      {
        name: "Schema-Upgrade von Version 2 erhält Settings und Katalog und ergänzt den Kundenstore",
        run: async () => {
          const legacyDatabaseName = `${context.databaseName}-legacy-v2`;
          const tenantId = "legacy-v2-tenant";
          const settings = recordFixture(tenantId, "completed");
          const catalog = catalogRecordFixture(tenantId);
          let migratedClient = null;
          try {
            await createLegacyV2Database(legacyDatabaseName, settings, catalog);
            migratedClient = api.createSettingsPersistence({ databaseName: legacyDatabaseName, tenantId });
            const database = await migratedClient.openDatabase();
            assertEqual(database.version, api.constants.databaseVersion, "Datenbank wurde nicht auf die aktuelle Schema-Version aktualisiert");
            assert(database.objectStoreNames.contains(api.constants.customersStoreName), "Kundenstore wurde beim Upgrade nicht ergänzt");
            assert(database.objectStoreNames.contains(api.constants.receiptsStoreName), "Receipt-Store wurde beim Upgrade nicht ergänzt");
            assertEqual((await migratedClient.readSettings())?.company?.name, "Teststudio Nord", "Vorhandene Settings gingen beim Upgrade verloren");
            assertEqual((await migratedClient.readCatalog())?.items?.length, 2, "Vorhandener Katalog ging beim Upgrade verloren");
            assertEqual(await migratedClient.readCustomers(), null, "Upgrade hat ungefragt Kundendaten importiert");
            assertEqual(await migratedClient.readReceipts(), null, "Upgrade hat ungefragt Belege importiert");
          } finally {
            migratedClient?.closeDatabase();
            await new Promise(resolve => setTimeout(resolve, 0));
            await deleteTestDatabase(legacyDatabaseName);
          }
        }
      },
      {
        name: "Schema-Upgrade von Version 1 erhält Settings und ergänzt Katalog- sowie Kundenstore",
        run: async () => {
          const legacyDatabaseName = `${context.databaseName}-legacy-v1`;
          const tenantId = "legacy-tenant";
          const legacyRecord = recordFixture(tenantId, "completed");
          legacyRecord.company.name = "Legacy bleibt erhalten";
          let migratedClient = null;
          try {
            await createLegacySettingsDatabase(legacyDatabaseName, legacyRecord);
            migratedClient = api.createSettingsPersistence({ databaseName: legacyDatabaseName, tenantId });
            const database = await migratedClient.openDatabase();
            assertEqual(database.version, api.constants.databaseVersion, "Datenbank wurde nicht auf die aktuelle Schema-Version aktualisiert");
            assert(database.objectStoreNames.contains(api.constants.catalogStoreName), "Katalogstore wurde beim Upgrade nicht ergänzt");
            assert(database.objectStoreNames.contains(api.constants.customersStoreName), "Kundenstore wurde beim Upgrade nicht ergänzt");
            assert(database.objectStoreNames.contains(api.constants.receiptsStoreName), "Receipt-Store wurde beim Upgrade nicht ergänzt");
            assertEqual((await migratedClient.readSettings())?.company?.name, "Legacy bleibt erhalten", "Vorhandene Settings gingen beim Upgrade verloren");
            assertEqual(await migratedClient.readCatalog(), null, "Upgrade hat ungefragt einen Katalogdatensatz importiert");
            assertEqual(await migratedClient.readCustomers(), null, "Upgrade hat ungefragt Kundendaten importiert");
            assertEqual(await migratedClient.readReceipts(), null, "Upgrade hat ungefragt Belege importiert");
          } finally {
            migratedClient?.closeDatabase();
            await new Promise(resolve => setTimeout(resolve, 0));
            await deleteTestDatabase(legacyDatabaseName);
          }
        }
      },
      {
        name: "Abgeschlossener Einrichtungsstatus bleibt erhalten",
        run: async () => {
          const persistence = context.makeClient("setup-completed");
          await persistence.writeSettings(recordFixture(persistence.tenantId, "completed"));
          const stored = await persistence.readSettings();
          const normalized = api.normalizeSettingsRecord(stored, recordFixture(persistence.tenantId), persistence.tenantId).record;
          assertEqual(normalized.setup.status, "completed", "Abgeschlossener Assistentenstatus ging verloren");
        }
      },
      {
        name: "Parallele Schreibanforderungen werden serialisiert (last wins)",
        run: async () => {
          const persistence = context.makeClient("write-queue");
          const first = recordFixture(persistence.tenantId);
          const second = recordFixture(persistence.tenantId);
          first.company.name = "Serial A";
          second.company.name = "Serial B";
          await Promise.all([
            persistence.writeSettings(first),
            persistence.writeSettings(second)
          ]);
          const stored = await persistence.readSettings();
          assertEqual(stored.company.name, "Serial B", "Letzte Schreibanforderung hat nicht gewonnen");
        }
      },
      {
        name: "Nicht serialisierbare Einstellungen melden einen Schreibfehler",
        run: async () => {
          const persistence = context.makeClient("serialization-error");
          const invalidRecord = recordFixture(persistence.tenantId);
          invalidRecord.company.unsupportedValue = () => "nicht speicherbar";
          await assertRejects(
            () => persistence.writeSettings(invalidRecord),
            "SERIALIZE_FAILED",
            "Nicht serialisierbarer Einstellungsdatensatz"
          );
          assertEqual(await persistence.readSettings(), null, "Fehlgeschlagener Schreibvorgang hat dennoch Daten angelegt");
        }
      },
      {
        name: "Write-Queue läuft nach einem Transaktionsfehler weiter",
        run: async () => {
          const persistence = context.makeClient("queue-recovery");
          const closedDatabase = await persistence.openDatabase();
          closedDatabase.close();
          await assertRejects(
            () => persistence.writeSettings(recordFixture(persistence.tenantId)),
            "WRITE_FAILED",
            "Schreiben auf geschlossener Verbindung"
          );
          persistence.closeDatabase();
          const recoveryRecord = recordFixture(persistence.tenantId, "completed");
          recoveryRecord.company.name = "Queue wieder bereit";
          await persistence.writeSettings(recoveryRecord);
          assertEqual((await persistence.readSettings()).company.name, "Queue wieder bereit", "Queue blieb nach Schreibfehler blockiert");
        }
      },
      {
        name: "Synchroner Öffnungsfehler kann erneut versucht werden",
        run: async () => {
          let calls = 0;
          const retryFactory = {
            open(...args) {
              calls += 1;
              if (calls === 1) throw new Error("simulierter synchroner Öffnungsfehler");
              return globalThis.indexedDB.open(...args);
            }
          };
          const persistence = api.createSettingsPersistence({
            indexedDBFactory: retryFactory,
            databaseName: context.databaseName,
            tenantId: `test-open-retry-${Date.now()}`
          });
          await assertRejects(() => persistence.openDatabase(), "OPEN_FAILED", "Erster Öffnungsversuch");
          const database = await persistence.openDatabase();
          assertEqual(database.name, context.databaseName, "Retry öffnete nicht die Testdatenbank");
          assertEqual(calls, 2, "Factory wurde beim Retry nicht erneut aufgerufen");
          database.close();
          persistence.closeDatabase();
        }
      },
      {
        name: "Backup- und Snapshot-APIs sind zentral verfügbar",
        run: async () => {
          const persistence = context.makeClient("backup-api");
          assert(typeof persistence.exportTenantSnapshot === "function", "exportTenantSnapshot fehlt");
          assert(typeof persistence.validateTenantSnapshot === "function", "validateTenantSnapshot fehlt");
          assert(typeof persistence.restoreTenantSnapshot === "function", "restoreTenantSnapshot fehlt");
          assert(typeof backupApi?.encryptTenantSnapshot === "function", "Verschlüsselungs-API fehlt");
          assert(typeof backupApi?.deliverBackup === "function", "Zentrale Backup-Ausgabe fehlt");
          assert(typeof backupApi?.sharePreparedBackup === "function", "Explizite Backup-Share-Aktion fehlt");
          assert(typeof backupApi?.createBackup === "function", "Deterministischer Backup-Workflow fehlt");
          assertEqual(api.constants.databaseVersion, 9, "Backup verwendet nicht die erwartete Schema-Version");
        }
      },
      {
        name: "BACKUP-004 berechnet 48 Stunden, 5 Tage und wöchentlich deterministisch",
        run: async () => {
          const baseline = Date.parse("2030-01-01T10:00:00.000Z");
          const reminder = api.normalizeBackupReminder({}, null, new Date(baseline).toISOString());
          assertEqual(reminder.interval, "weekly", "Standardintervall ist nicht wöchentlich");
          assert(!api.backupReminderIsDue(reminder, baseline + api.constants.backupReminderDelayMs - 1), "Erinnerung erschien vor sieben Tagen");
          assert(api.backupReminderIsDue(reminder, baseline + api.constants.backupReminderDelayMs), "Erinnerung erschien nach sieben Tagen nicht");

          const fiveDays = api.setBackupReminderInterval(reminder, "5-days");
          assertEqual(fiveDays.baselineAt, reminder.baselineAt, "Intervallwechsel veränderte den Fristbeginn");
          assert(!api.backupReminderIsDue(fiveDays, baseline + api.constants.backupReminderIntervals["5-days"] - 1), "Fünf-Tage-Erinnerung erschien zu früh");
          assert(api.backupReminderIsDue(fiveDays, baseline + api.constants.backupReminderIntervals["5-days"]), "Fünf-Tage-Erinnerung erschien nicht fristgerecht");

          const fortyEightHours = api.setBackupReminderInterval(reminder, "48-hours");
          assert(!api.backupReminderIsDue(fortyEightHours, baseline + api.constants.backupReminderIntervals["48-hours"] - 1), "48-Stunden-Erinnerung erschien zu früh");
          assert(api.backupReminderIsDue(fortyEightHours, baseline + api.constants.backupReminderIntervals["48-hours"]), "48-Stunden-Erinnerung erschien nicht fristgerecht");

          const snoozedAt = baseline + api.constants.backupReminderDelayMs;
          const snoozed = api.snoozeBackupReminder(fortyEightHours, snoozedAt);
          assert(!api.backupReminderIsDue(snoozed, snoozedAt + api.constants.backupReminderSnoozeMs - 1), "Snooze endete vor 24 Stunden");
          assert(api.backupReminderIsDue(snoozed, snoozedAt + api.constants.backupReminderSnoozeMs), "Erinnerung kehrte nach 24 Stunden nicht zurück");
          const snoozedWeekly = api.setBackupReminderInterval(snoozed, "weekly");
          assertEqual(snoozedWeekly.snoozedUntil, snoozed.snoozedUntil, "Intervallwechsel umging den bestehenden Snooze");
          assert(!api.backupReminderIsDue(snoozedWeekly, snoozedAt + api.constants.backupReminderSnoozeMs - 1), "Intervallwechsel machte die Erinnerung trotz Snooze fällig");

          const completedAt = snoozedAt + 60_000;
          const completed = api.completeBackupReminder(fiveDays, completedAt);
          assertEqual(completed.lastSuccessfulAt, new Date(completedAt).toISOString(), "Erfolgreiche Sicherung setzte keinen neuen Referenzzeitpunkt");
          assertEqual(completed.snoozedUntil, null, "Erfolgreiche Sicherung ließ den Snooze aktiv");
          assertEqual(completed.interval, "5-days", "Erfolgreiche Sicherung veränderte die Intervallwahl");
          assert(!api.backupReminderIsDue(completed, completedAt + api.constants.backupReminderIntervals["5-days"] - 1), "Neue Sicherung startete das gewählte Intervall nicht neu");
          assert(api.backupReminderIsDue(completed, completedAt + api.constants.backupReminderIntervals["5-days"]), "Neues Fünf-Tage-Intervall endete nicht deterministisch");
          assertThrows(() => api.setBackupReminderInterval(reminder, "off"), "INVALID_DATA", "Ausgeschaltetes Sicherungsintervall");
        }
      },
      {
        name: "BACKUP-004 verwendet für Erstinstallation und historischen Bestand wöchentlich",
        run: async () => {
          const initializedAt = "2030-04-01T08:00:00.000Z";
          const defaults = recordFixture("backup-reminder-legacy");
          defaults.backupReminder = api.normalizeBackupReminder({}, null, initializedAt);
          const historical = clone(defaults);
          delete historical.backupReminder;
          const normalized = api.normalizeSettingsRecord(historical, defaults, "backup-reminder-legacy");
          assert(normalized.repairs.includes("BACKUP_REMINDER_DEFAULTED"), "Historischer Bestand weist die Ergänzung nicht aus");
          assertEqual(normalized.record.backupReminder.interval, "weekly", "Historischer Bestand erhielt nicht das wöchentliche Standardintervall");
          assertEqual(normalized.record.backupReminder.baselineAt, initializedAt, "Historischer Bestand erhielt keinen deterministischen lokalen Startzeitpunkt");
          assert(!api.backupReminderIsDue(normalized.record.backupReminder, Date.parse(initializedAt)), "Historischer Bestand wurde sofort aggressiv erinnert");
        }
      },
      {
        name: "BACKUP-004 persistiert genau eine Intervallwahl und stellt sie nach Reload wieder her",
        run: async () => {
          const persistence = context.makeClient("backup-interval-reload");
          const settings = recordFixture(persistence.tenantId, "completed");
          settings.backupReminder = api.setBackupReminderInterval(settings.backupReminder, "48-hours");
          await persistence.writeSettings(settings);
          const reloaded = await persistence.readSettings();
          assertEqual(reloaded.backupReminder.interval, "48-hours", "Intervall ging beim Reload verloren");
          assertDeepEqual(Object.keys(api.constants.backupReminderIntervals), ["48-hours", "5-days", "weekly"], "Intervallvertrag enthält eine unerlaubte Auswahl");
          assert(!Object.keys(api.constants.backupReminderIntervals).includes("off"), "Sicherungserinnerung kann ausgeschaltet werden");
        }
      },
      {
        name: "BACKUP-004 UI bietet drei exklusive Optionen und reine lokale Speicherhilfe",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für BACKUP-004-UI konnte nicht geladen werden");
          const source = await response.text();
          const intervalStart = source.indexOf("function backupIntervalSettingsMarkup()");
          const helpStart = source.indexOf("function backupStorageHelpMarkup()", intervalStart);
          const behaviorStart = source.indexOf("function attachBackupReminderSettingsBehavior()", helpStart);
          const intervalBlock = source.slice(intervalStart, helpStart);
          const helpBlock = source.slice(helpStart, behaviorStart);
          assert(intervalStart >= 0 && helpStart > intervalStart && behaviorStart > helpStart, "BACKUP-004-Komponenten fehlen");
          assert(intervalBlock.includes('type="radio"') && intervalBlock.includes('name="backupInterval"'), "Intervallauswahl ist nicht exklusiv als Radiogruppe umgesetzt");
          ["48-hours", "5-days", "weekly"].forEach(value => assert(source.includes(`value: "${value}"`), `Intervall ${value} fehlt`));
          assert(!intervalBlock.includes('value="off"'), "UI bietet eine unerlaubte Aus-Option");
          assert(helpBlock.includes("iPhone und iPad") && helpBlock.includes("Android"), "Gerätebezogene Speicherhilfe fehlt");
          assert(helpBlock.includes("iCloud Drive") && helpBlock.includes("Google Drive") && helpBlock.includes("OneDrive"), "Beispiele für persönliche Cloud-Ordner fehlen");
          assert(helpBlock.includes("FRECKA selbst erhält keinen Zugriff"), "Datenschutzgrenze der Speicherhilfe fehlt");
          assert(!helpBlock.includes("fetch(") && !helpBlock.includes("OAuth") && !helpBlock.includes("<button"), "Speicherhilfe enthält eine externe oder funktionslose Integration");
        }
      },
      {
        name: "BACKUP-006 normalisiert freigegebene historische Settings vollständig und idempotent",
        run: async () => {
          assert(typeof api.prepareHistoricalSettingsRecord === "function", "Zentrale historische Settingsnormalisierung fehlt");
          const current = recordFixture("backup006-current", "completed");
          const currentPrepared = api.prepareHistoricalSettingsRecord(current, current, "backup006-current");
          assert(currentPrepared.compatible && !currentPrepared.changed, "Aktuelle saubere Settings wurden verändert");
          assertDeepEqual(currentPrepared.record, current, "Aktuelle saubere Settings sind nicht bytegleich geblieben");
          const variants = [
            "0.9.x",
            "pre-USER-001",
            "pre-LICENSE-001",
            "pre-SETTINGS-001-002",
            "pre-BRANDING-001-002",
            "pre-BACKUP-004",
            "pre-TSE-002",
            "combination"
          ];
          for (const [index, variant] of variants.entries()) {
            const persistence = context.makeClient(`backup006-${index}`);
            const historical = historicalSettingsSnapshotFixture(persistence.tenantId, variant);
            const defaults = recordFixture(persistence.tenantId, "completed");
            const prepared = api.prepareHistoricalSettingsRecord(historical.stores.settings, defaults, persistence.tenantId);
            assert(prepared.compatible && prepared.changed, `${variant}: eindeutige Startnormalisierung wurde nicht freigegeben`);
            await persistence.restoreTenantSnapshot(historical);
            const persisted = await persistence.readSettings();
            const repeated = api.prepareHistoricalSettingsRecord(persisted, defaults, persistence.tenantId);
            assert(repeated.compatible && !repeated.changed, `${variant}: Startnormalisierung ist nicht idempotent (${JSON.stringify({ repairs: repeated.repairs, compatibilityCodes: repeated.compatibilityCodes, blockedCode: repeated.blockedCode })})`);

            const snapshot = await persistence.exportTenantSnapshot();
            const preparedBackup = await backupApi.createBackup({
              passphrase: cryptoPassphrase,
              createSnapshot: async () => snapshot
            });
            const decrypted = await backupApi.decryptTenantSnapshot(preparedBackup.serializedBackup, cryptoPassphrase);
            api.validateTenantSnapshot(decrypted, persistence.tenantId);
            await persistence.restoreTenantSnapshot(decrypted);
            const restored = await persistence.exportTenantSnapshot();
            api.validateTenantSnapshot(restored, persistence.tenantId);
            assertEquivalent(restored.stores.settings, snapshot.stores.settings, `${variant}: Backup/Restore veränderte die normalisierten Settings`);
            assertDeepEqual(restored.stores.receipts, snapshot.stores.receipts, `${variant}: Belege wurden verändert`);
            assertDeepEqual(restored.stores.vouchers, snapshot.stores.vouchers, `${variant}: Gutscheine wurden verändert`);
          }
        }
      },
      {
        name: "BACKUP-006 bleibt bei mehrdeutigen Settings fail closed und löscht keine Daten",
        run: async () => {
          const tenantId = "backup006-fail-closed";
          const ambiguous = completeTenantSnapshotFixture(tenantId);
          ambiguous.stores.settings.businessAreas.push(clone(ambiguous.stores.settings.businessAreas[0]));
          ambiguous.stores.settings.backupReminder.baselineAt = "kein-zeitpunkt";
          const before = clone(ambiguous);
          const prepared = api.prepareHistoricalSettingsRecord(
            ambiguous.stores.settings,
            recordFixture(tenantId, "completed"),
            tenantId
          );
          assert(!prepared.compatible && !prepared.changed, "Mehrdeutiger Settingssatz wurde zur Reparatur freigegeben");
          assertThrows(() => api.validateTenantSnapshot(ambiguous, tenantId), "COMPANY_REFERENCE_INVALID", "Mehrdeutiger Schema-9-Settingssatz");
          assertDeepEqual(ambiguous, before, "Fail-closed-Prüfung hat Eingabedaten gelöscht oder verändert");
        }
      },
      {
        name: "BACKUP-006 kombiniert Settingsnormalisierung mit der PERSISTENCE-010-Reparatur",
        run: async () => {
          const persistence = context.makeClient("backup006-persistence010");
          const historical = historicalDemoRepairSnapshotFixture(persistence.tenantId, ["2026-000124"]);
          const legacySettings = historicalSettingsSnapshotFixture(persistence.tenantId, "combination").stores.settings;
          await writeHistoricalDemoRepairSnapshot(persistence, historical);
          historical.stores.settings = legacySettings;
          historical.stores.settings.receiptSettings.yearPrefix = "2026";
          historical.stores.settings.receiptSettings.nextNumber = 132;
          await writeRawSettingsRecord(persistence, historical.stores.settings);

          const prepared = api.prepareHistoricalSettingsRecord(
            await persistence.readSettings(),
            recordFixture(persistence.tenantId, "completed"),
            persistence.tenantId
          );
          assert(prepared.compatible && prepared.changed, "Kombinierter historischer Settingssatz wurde nicht vorbereitet");
          await persistence.writeSettings(prepared.record);
          const repaired = await persistence.repairHistoricalDemoVoucherReceipts(historicalDemoRepairOptions(historical));
          assert(repaired.changed, "PERSISTENCE-010 ergänzte den bekannten historischen Beleg nicht");
          const snapshot = await persistence.exportTenantSnapshot();
          const encrypted = await backupApi.encryptTenantSnapshot(snapshot, cryptoPassphrase);
          const decrypted = await backupApi.decryptTenantSnapshot(encrypted, cryptoPassphrase);
          await persistence.restoreTenantSnapshot(decrypted);
          const finalSnapshot = await persistence.exportTenantSnapshot();
          api.validateTenantSnapshot(finalSnapshot, persistence.tenantId);
          const repeated = api.prepareHistoricalSettingsRecord(
            finalSnapshot.stores.settings,
            finalSnapshot.stores.settings,
            persistence.tenantId
          );
          assert(repeated.compatible && !repeated.changed, "Kombinierter Reparaturpfad ist nicht idempotent");
        }
      },
      {
        name: "Backup-Workflow bereitet einen erfolgreichen Bestand ohne vorzeitige Ausgabe vor",
        run: async () => {
          const calls = [];
          let prematureOutputs = 0;
          const prepared = await backupApi.createBackup({
            passphrase: "Sicheres Testkennwort 2030",
            createSnapshot: async () => {
              calls.push("snapshot");
              return { createdAt: "2030-02-01T12:34:00.000Z" };
            },
            encrypt: async (_snapshot, passphrase) => {
              calls.push("encrypt");
              assertEqual(passphrase, "Sicheres Testkennwort 2030", "Workflow reichte das Sicherungskennwort nicht weiter");
              return "verschlüsselte-testdatei";
            },
            deliver: async () => { prematureOutputs += 1; }
          });
          assertDeepEqual(calls, ["snapshot", "encrypt"], "Backup-Vorbereitung lief nicht deterministisch nacheinander");
          assertEqual(prematureOutputs, 0, "Backup-Vorbereitung startete bereits eine Ausgabe");
          assertEqual(prepared.serializedBackup, "verschlüsselte-testdatei", "Workflow veränderte die verschlüsselte Datei");
          assert(prepared.filename.endsWith(".frecka-backup"), "Workflow erzeugte keinen Backup-Dateinamen");

          let shares = 0;
          const shared = await backupApi.deliverBackup(prepared.serializedBackup, prepared.filename, {
            shareService: {
              createFile: (_content, options) => ({ name: options.name }),
              canShareFiles: () => true,
              shareFiles: async () => {
                shares += 1;
                return { status: "shared", mode: "files" };
              }
            }
          });
          assertEqual(shared.status, "shared", "Explizite Ausgabe wurde nicht bestätigt");
          assertEqual(shares, 1, "Explizite Ausgabe öffnete den Share-Dialog nicht genau einmal");

          let downloads = 0;
          const fallback = await backupApi.deliverBackup(prepared.serializedBackup, prepared.filename, {
            shareService: {
              createFile: (_content, options) => ({ name: options.name }),
              canShareFiles: () => false,
              shareFiles: async () => ({ status: "shared", mode: "files" })
            },
            download: () => { downloads += 1; }
          });
          assertEqual(fallback.status, "downloaded", "Browser ohne File-Share erhielt keinen lokalen Download");
          assertEqual(downloads, 1, "Lokaler Backup-Fallback wurde nicht genau einmal ausgelöst");
        }
      },
      {
        name: "Backup-Workflow stoppt historischen Altbestand vor Verschlüsselung und Ausgabe",
        run: async () => {
          let encrypted = false;
          let delivered = false;
          const invariantError = new api.PersistenceError(
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Interne Testreferenz darf nicht in der Oberfläche erscheinen."
          );
          await assertRejects(
            () => backupApi.createBackup({
              passphrase: "Sicheres Testkennwort 2030",
              createSnapshot: async () => { throw invariantError; },
              encrypt: async () => { encrypted = true; },
              deliver: async () => { delivered = true; }
            }),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Historisch inkonsistenter Backup-Bestand"
          );
          await new Promise(resolve => setTimeout(resolve, 50));
          assert(!encrypted && !delivered, "Gesperrter Bestand wurde verschlüsselt oder als Datei ausgegeben");

          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "App-Quelle für Backup-UX-Regression konnte nicht geladen werden");
          const source = await response.text();
          const errorMessageStart = source.indexOf("function backupPreparationErrorMessage");
          const busyHelperStart = source.indexOf("function setBackupCreateFormBusy", errorMessageStart);
          const handlerStart = source.indexOf('const backupCreateForm = event.target.closest("#backupCreateForm, #backupSafetyForm")');
          const handlerEnd = source.indexOf('const backupUnlockForm = event.target.closest("#backupUnlockForm")', handlerStart);
          const outputActionStart = source.indexOf('if (action === "backup-output-ready" || action === "backup-output-save")');
          const outputActionEnd = source.indexOf('if (action === "backup-restore-cancel")', outputActionStart);
          const navigateStart = source.indexOf("function navigate(route, pushHistory = true)");
          const navigateEnd = source.indexOf("function startNewReceipt", navigateStart);
          assert(errorMessageStart >= 0 && busyHelperStart > errorMessageStart, "Eigene Backup-Fehlerabbildung fehlt");
          assert(handlerStart >= 0 && handlerEnd > handlerStart, "Backup-Submit-Handler fehlt");
          const errorMessageBlock = source.slice(errorMessageStart, busyHelperStart);
          const handlerBlock = source.slice(handlerStart, handlerEnd);
          const outputActionBlock = source.slice(outputActionStart, outputActionEnd);
          const navigateBlock = source.slice(navigateStart, navigateEnd);
          assert(errorMessageBlock.includes("VOUCHER_RECEIPT_INVARIANT_INVALID"), "Historische Invariante erhält keine eigene verständliche Meldung");
          assert(errorMessageBlock.includes("Neue Belege können weiterhin erstellt werden"), "Hinweis auf weiterhin mögliche Belege fehlt");
          assert(!errorMessageBlock.includes("error?.userMessage"), "Interne Invariantenmeldung wird ungefiltert ausgegeben");
          const mismatchStart = handlerBlock.indexOf("if (passphrase !== confirmation)");
          const busyStart = handlerBlock.indexOf("state.backupBusy = true", mismatchStart);
          assert(mismatchStart >= 0 && busyStart > mismatchStart, "Kennwortvergleich fehlt");
          assert(!handlerBlock.slice(mismatchStart, busyStart).includes("renderSettingsBackup"), "Kennwortabweichung leert die Eingaben erneut");
          const catchStart = handlerBlock.indexOf("} catch (error)");
          assert(catchStart >= 0, "Backup-Fehlerpfad fehlt");
          assert(!handlerBlock.slice(catchStart).includes("renderSettingsBackup"), "Backup-Fehlerpfad ersetzt weiterhin die Kennwortfelder");
          assert(handlerBlock.slice(catchStart).includes("showBackupCreateNotice"), "Backup-Fehler wird nicht sichtbar am Formular ausgegeben");
          assert(handlerBlock.slice(catchStart).includes('recordBackupFailure("preparation", error)'), "Backup-Vorbereitungsfehler wird nicht datensparsam klassifiziert");
          assert(source.includes("function backupOutputErrorMessage"), "Getrennte Meldung für Backup-Ausgabefehler fehlt");
          assert(source.includes("console.info(`[FRECKA] Sicherung ${safeStage} fehlgeschlagen: ${backupErrorCode(error)}`)"), "Interne Backup-Diagnose protokolliert nicht ausschließlich Phase und Fehlercode");
          assert(handlerBlock.includes("pendingBackupOutput = safety ?") && handlerBlock.includes(": prepared"), "Verschlüsselte Sicherung wird nicht ausschließlich als explizit auszugebender Zustand gehalten");
          assert(!handlerBlock.includes("backup.deliverBackup"), "Backup-Submit startet weiterhin selbst eine Datei- oder Share-Ausgabe");
          assert(handlerBlock.includes("isCurrentBackupCreation(creationEpoch, backupCreateForm)"), "Veraltete asynchrone Backup-Ergebnisse werden nicht verworfen");
          assert(handlerBlock.slice(catchStart).includes("discardPendingBackupOutput()"), "Backup-Fehler verwirft den vorbereiteten Ausgabezustand nicht");
          assert(source.includes("function discardPendingBackupOutput()"), "Zentrale Verwerfung des Backup-Ausgabezustands fehlt");
          assert(!source.includes("pendingBackupShareFile"), "Alter File-Pending-State bleibt im App-Code erhalten");
          assert(outputActionStart >= 0 && outputActionEnd > outputActionStart, "Explizite Backup-Ausgabeaktion fehlt");
          assert(outputActionBlock.includes("discardPendingBackupOutput()"), "Explizite Ausgabe nimmt den Pending-State nicht vor dem Systemdialog aus dem UI-State");
          assert(outputActionBlock.includes("backup.deliverBackup(prepared.serializedBackup, prepared.filename)"), "Datei-/Share-Ausgabe ist nicht auf die explizite Nutzeraktion begrenzt");
          assert(outputActionBlock.indexOf("discardPendingBackupOutput()") < outputActionBlock.indexOf("backup.deliverBackup"), "Pending-State wird erst nach Öffnen des Systemdialogs verworfen");
          assert(outputActionBlock.includes('action === "backup-output-save"\n          ? backup.downloadBackup'), "Direktes Speichern ist nicht an die eigene Nutzeraktion gebunden");
          assert(outputActionBlock.includes("isCurrentBackupCreation(outputEpoch, form)"), "Verspätete Ausgabeergebnisse können einen neuen Eingabezustand überschreiben");
          assert(outputActionBlock.includes('result.status === "fallback-required"'), "ANDROID-002-Share-Fehler werden weiterhin als Totalfehler behandelt");
          const cancelledResultStart = outputActionBlock.indexOf('if (result.status === "cancelled")');
          const successfulResultStart = outputActionBlock.indexOf('if (!["shared", "downloaded"].includes(result.status))');
          const successfulRenderStart = outputActionBlock.indexOf("renderSettingsBackup()", successfulResultStart);
          const outputCatchStart = outputActionBlock.indexOf("} catch (error)", successfulRenderStart);
          assert(cancelledResultStart >= 0 && successfulResultStart > cancelledResultStart, "Share-Abbruch wird nicht vor der Erfolgsbehandlung beendet");
          assert(outputActionBlock.slice(cancelledResultStart, successfulResultStart).includes("return"), "Share-Abbruch kann bis zum Leeren der Kennwortfelder weiterlaufen");
          assert(!outputActionBlock.slice(cancelledResultStart, successfulResultStart).includes("recordSuccessfulBackup"), "Share-Abbruch setzt fälschlich den Sicherungszeitpunkt zurück");
          assert(!outputActionBlock.slice(cancelledResultStart, successfulResultStart).includes("downloadBackup"), "Share-Abbruch oder Share-Fehler löst automatisch einen Download aus");
          assert(outputActionBlock.slice(successfulResultStart).includes("recordSuccessfulBackup"), "Bestätigte Backup-Ausgabe setzt den Sicherungszeitpunkt nicht zurück");
          assert(successfulRenderStart > successfulResultStart, "Kennwortfelder werden nicht ausschließlich nach bestätigter Ausgabe neu gerendert");
          assert(outputCatchStart > successfulRenderStart && !outputActionBlock.slice(outputCatchStart).includes("renderSettingsBackup"), "Ausgabefehler leeren weiterhin die Kennwortfelder");
          assert(navigateBlock.includes('state.route === "settings-backup" || nextRoute === "settings-backup"'), "Navigation invalidiert laufende Backup-Versuche nicht zentral");
          assert(navigateBlock.includes("resetRestoreFlow()"), "Navigation verwirft den Backup-Ausgabezustand nicht");
        }
      },
      {
        name: "Verspätete Backup-Vorbereitung bleibt ohne explizite Nutzeraktion ausgabefrei",
        run: async () => {
          let finishEncryption;
          let outputs = 0;
          const encryptionGate = new Promise(resolve => { finishEncryption = resolve; });
          const preparation = backupApi.createBackup({
            passphrase: "Sicheres Testkennwort 2030",
            createSnapshot: async () => ({ createdAt: "2030-02-01T12:34:00.000Z" }),
            encrypt: async () => {
              await encryptionGate;
              return "verschlüsselte-testdatei";
            },
            deliver: async () => { outputs += 1; }
          });
          finishEncryption();
          const prepared = await preparation;
          await new Promise(resolve => setTimeout(resolve, 50));
          assertEqual(prepared.serializedBackup, "verschlüsselte-testdatei", "Vorbereitung ging unerwartet verloren");
          assertEqual(outputs, 0, "Asynchrone Vorbereitung löste ohne explizite Ausgabeaktion einen späteren Dialog aus");
        }
      },
      {
        name: "Backup-Workflow stoppt einen Verschlüsselungsfehler vor der Dateiausgabe",
        run: async () => {
          let delivered = false;
          await assertRejects(
            () => backupApi.createBackup({
              passphrase: "Sicheres Testkennwort 2030",
              createSnapshot: async () => ({ createdAt: "2030-02-01T12:34:00.000Z" }),
              encrypt: async () => { throw new backupApi.BackupError("BACKUP_ENCRYPT_FAILED", "Simulierter Verschlüsselungsfehler"); },
              deliver: async () => { delivered = true; }
            }),
            "BACKUP_ENCRYPT_FAILED",
            "Simulierter Verschlüsselungsfehler"
          );
          assert(!delivered, "Nach Verschlüsselungsfehler wurde eine Datei ausgegeben");
        }
      },
      {
        name: "Backup-Workflow meldet einen Dateifehler ohne Download-Fallback",
        run: async () => {
          let downloads = 0;
          await assertRejects(
            () => backupApi.deliverBackup("verschlüsselte-testdatei", "FRECKA-Backup-Test.frecka-backup", {
              shareService: {
                createFile() {
                  const error = new Error("Simulierter Dateifehler");
                  error.code = "SHARE_FILE_INVALID";
                  error.userMessage = "Simulierter Dateifehler";
                  throw error;
                },
                canShareFiles: () => true,
                shareFiles: async () => ({ status: "shared", mode: "files" })
              },
              download: () => { downloads += 1; }
            }),
            "SHARE_FILE_INVALID",
            "Simulierter Backup-Dateifehler"
          );
          assertEqual(downloads, 0, "Dateifehler löste einen zweiten Ausgabeversuch aus");
        }
      },
      {
        name: "Backup-Workflow behandelt Share-Abbruch ohne Datei oder Erfolg",
        run: async () => {
          let shares = 0;
          let downloads = 0;
          const shareService = {
            createFile: (_content, options) => ({ name: options.name }),
            canShareFiles: () => true,
            shareFiles: async () => {
              shares += 1;
              return { status: "cancelled", mode: "files" };
            }
          };
          const result = await backupApi.deliverBackup(
            "verschlüsselte-testdatei",
            "FRECKA-Backup-Test.frecka-backup",
            {
              shareService,
              download: () => { downloads += 1; }
            }
          );
          assertEqual(result.status, "cancelled", "Share-Abbruch wurde als Erfolg behandelt");
          await new Promise(resolve => setTimeout(resolve, 50));
          assertEqual(shares, 1, "Share-Abbruch löste nicht genau einen Share-Aufruf aus");
          assertEqual(downloads, 0, "Share-Abbruch löste unerwartet einen Download aus");
        }
      },
      {
        name: "MULTI-COMPANY-007: Datenexport (CSV) benennt Unternehmensumfang und Grenzen eindeutig",
        run: async () => {
          const response = await fetch("../js/app.js", { cache: "no-store" });
          assert(response.ok, "Exportoberfläche konnte nicht geladen werden");
          const source = await response.text();
          const start = source.indexOf("function renderSettingsExport()");
          const end = source.indexOf("function applyRestoredTenantRecords", start);
          const markup = source.slice(start, end);
          assert(markup.includes("<strong>Datenexport (CSV)</strong>"), "Neue sichtbare Exportbezeichnung fehlt");
          assert(markup.includes("Daten des aktuell ausgewählten Unternehmens für den gewählten Zeitraum und Geschäftsbereich."), "Unternehmens-, Zeitraum- oder Bereichsgrenze fehlt");
          assert(markup.includes("Zugeordnete Kundendaten können optional einbezogen werden."), "Optionale Kundenzuordnung fehlt");
          assert(markup.includes("Kein Backup und kein installationsweiter Gesamtexport."), "Abgrenzung zu Backup und Gesamtexport fehlt");
          assert(!/Eigene Daten|eigene Daten/.test(markup), "Veraltete UI-Bezeichnung geblieben");
          assert(source.includes('note: "Steuerberater-ZIP und Datenexport (CSV)"'), "Einstellungsübersicht verwendet die alte Bezeichnung");
          assert(markup.includes('value="own-data"') && markup.includes('name="includeCustomers"'), "Bestehende interne Kennung oder Kundenoption wurde verändert");
        }
      },
      {
        name: "Exportkern ist rein snapshotbasiert und verändert das Datenbankschema nicht",
        run: async () => {
          assert(typeof exportApi?.createExportProjection === "function", "Zentrale Exportprojektion fehlt");
          assert(typeof exportApi?.createExportFiles === "function", "Exportdatei-API fehlt");
          assert(typeof exportApi?.createSummaryFile === "function", "Exportübersicht fehlt");
          assert(typeof exportPackageApi?.createTaxAdvisorPackage === "function", "ZIP-Paketadapter fehlt");
          assertEqual(exportPackageApi?.JSZIP_VERSION, "3.10.1", "ZIP-Paketadapter erwartet eine falsche JSZip-Version");
          assertEqual(globalThis.JSZip?.version, "3.10.1", "Lokal vendorte JSZip-Version ist falsch");
          assertEqual(exportApi.constants.exportFormatVersion, 1, "Falsche Exportformatversion");
          assertEqual(api.constants.databaseVersion, 9, "Export verwendet nicht die erwartete Schema-Version");
        }
      },
      {
        name: "Exportzeitraum löst aktuellen, letzten und eigenen Monat korrekt auf",
        run: async () => {
          const reference = new Date(2030, 1, 15, 12, 0, 0);
          assertDeepEqual(exportApi.resolvePeriod("current-month", reference), { type: "current-month", dateFrom: "2030-02-01", dateTo: "2030-02-28" }, "Aktueller Monat ist falsch");
          assertDeepEqual(exportApi.resolvePeriod("last-month", reference), { type: "last-month", dateFrom: "2030-01-01", dateTo: "2030-01-31" }, "Letzter Monat ist falsch");
          assertDeepEqual(exportApi.resolvePeriod({ type: "custom", dateFrom: "2030-01-05", dateTo: "2030-01-18" }), { type: "custom", dateFrom: "2030-01-05", dateTo: "2030-01-18" }, "Eigener Zeitraum ist falsch");
          let invalidCode = "";
          try {
            exportApi.resolvePeriod({ type: "custom", dateFrom: "2030-02-10", dateTo: "2030-02-01" });
          } catch (error) {
            invalidCode = error.code;
          }
          assertEqual(invalidCode, "INVALID_PERIOD", "Umgekehrter Zeitraum wurde nicht abgelehnt");
        }
      },
      {
        name: "Steuerberaterexport stoppt bei inkonsistenter Gutschein-Verkaufsbelegreferenz ohne Rekonstruktion",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-invariant-stop");
          snapshot.stores.receipts.receipts = snapshot.stores.receipts.receipts.filter(receipt => receipt.id !== "receipt-voucher-january");
          const before = clone(snapshot);
          assertThrows(
            () => exportApi.createExportFiles(snapshot, {
              exportType: "tax-advisor",
              periodType: "custom",
              dateFrom: "2030-01-01",
              dateTo: "2030-01-31",
              businessAreaId: "all"
            }),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Inkonsistenter Steuerberaterexport"
          );
          assertDeepEqual(snapshot, before, "Fehlgeschlagener Export hat den Snapshot verändert oder einen Beleg rekonstruiert");
        }
      },
      {
        name: "Zeitraum und Geschäftsbereich filtern Belege, Gutscheine und Historie konsistent",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-filter");
          const projection = exportApi.createExportProjection(snapshot, {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "hair",
            generatedAt: "2030-02-01T12:00:00.000Z"
          });
          assertDeepEqual(projection.receipts.map(row => row.receiptNumber), ["2030-000101", "2030-000106", "2030-000102", "2030-000103"], "Belegfilter ist falsch");
          assertDeepEqual(projection.vouchers.map(row => row.code), ["FRKA-JAN0-0001"], "Gutscheinfilter ist falsch");
          assertEqual(projection.voucherHistory.length, 4, "Historienfilter ließ Ereignisse eines früher ausgestellten Gutscheins aus");
          assert(projection.voucherHistory.some(row => row.code === "FRKA-DEC0-0001"), "Einlösung eines älteren Gutscheins fehlt im Zeitraum");
        }
      },
      {
        name: "Offene Zahlungen, Storno und Gutschrift bleiben im Export unterscheidbar",
        run: async () => {
          const projection = exportApi.createExportProjection(completeExportSnapshotFixture("test-export-status"), {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all"
          });
          const open = projection.receipts.find(row => row.receiptNumber === "2030-000102");
          const cancellation = projection.receipts.find(row => row.receiptNumber === "2030-000103");
          const credit = projection.receipts.find(row => row.receiptNumber === "2030-000104");
          assertEqual(open.paymentStatus, "Offen", "Offene Zahlung wurde als bezahlt exportiert");
          assertEqual(open.paymentMethod, "Später", "Zahlungsart der offenen Zahlung ist falsch");
          assertEqual(cancellation.receiptType, "Stornobeleg", "Stornobelegart fehlt");
          assertEqual(cancellation.cancellation, "Stornobeleg", "Stornokennzeichnung fehlt");
          assertEqual(cancellation.gross, "-39,00", "Negativer Stornobetrag ist falsch");
          assertEqual(credit.receiptType, "Gutschrift", "Gutschriftbelegart fehlt");
          assertEqual(credit.credit, "Gutschrift", "Gutschriftkennzeichnung fehlt");
          assertEqual(credit.gross, "-10,00", "Negativer Gutschriftsbetrag ist falsch");
        }
      },
      {
        name: "DOCUMENT-002 exportiert Leistungsort und effektive Steuernummer ausschließlich aus dem Belegsnapshot",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-location-tax");
          const source = snapshot.stores.receipts.receipts.find(receipt => receipt.number === "2030-000101");
          source.serviceLocationId = "location-export";
          source.serviceLocationSnapshot = {
            id: "location-export", name: "Podologie Export", addressMode: "own", streetName: "Exportweg", houseNumber: "12",
            street: "Exportweg 12", zip: "93049", city: "Regensburg", taxNumber: "EXPORT-TAX-200",
            effectiveTaxNumber: "EXPORT-TAX-200", taxNumberSource: "service-location"
          };
          source.contextSnapshot.serviceLocation = clone(source.serviceLocationSnapshot);
          source.companySnapshot.taxNumber = "COMPANY-TAX-100";
          source.contextSnapshot.company = clone(source.companySnapshot);
          const projection = exportApi.createExportProjection(snapshot, {
            exportType: "tax-advisor", periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "all"
          });
          const row = projection.receipts.find(receipt => receipt.receiptNumber === "2030-000101");
          assertEqual(row.serviceLocation, "Podologie Export", "Leistungsortname fehlt im Steuerberaterexport");
          assertEqual(row.serviceLocationAddress, "Exportweg 12, 93049 Regensburg", "Leistungsortanschrift fehlt im Steuerberaterexport");
          assertEqual(row.taxNumber, "EXPORT-TAX-200", "Verwendete Beleg-Steuernummer fehlt im Steuerberaterexport");
          source.serviceLocationSnapshot.name = "HEUTIGER-ORT";
          source.serviceLocationSnapshot.effectiveTaxNumber = "HEUTIGE-TAX";
          assertEqual(row.serviceLocation, "Podologie Export", "Exportzeile löst den Leistungsort nachträglich live auf");
          assertEqual(row.taxNumber, "EXPORT-TAX-200", "Exportzeile änderte die historische Steuernummer");
        }
      },
      {
        name: "CSV nutzt UTF-8-BOM, Semikolon, deutsche Centwerte, Escaping und Injection-Schutz",
        run: async () => {
          const exported = exportApi.createExportFiles(completeExportSnapshotFixture("test-export-csv"), {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "hair"
          });
          const receiptsCsv = exported.files.find(file => file.name === "Belege.csv")?.content || "";
          const positionsCsv = exported.files.find(file => file.name === "Belegpositionen.csv")?.content || "";
          assert(receiptsCsv.startsWith("\uFEFF\"Belegnummer\";\"Belegart\""), "UTF-8-BOM oder Semikolonheader fehlt");
          assert(receiptsCsv.includes("\"65,43\""), "Centwert besitzt keine deutsche Dezimaldarstellung");
          assert(positionsCsv.includes("\"'=SUM(1+1); \"\"Ölpflege\"\"\""), "Formel, Semikolon, Umlaute oder Anführungszeichen wurden nicht sicher escaped");
          assertEqual(exportApi.protectCsvValue(" +CMD"), "' +CMD", "Formel mit führendem Leerzeichen blieb aktivierbar");
          assertEqual(exportApi.protectCsvValue("-10,00"), "-10,00", "Fachlicher negativer Betrag wurde in Text umgewandelt");
          assertEqual(exportApi.protectCsvValue("-10+CMD"), "'-10+CMD", "Nichtnumerischer Minuswert blieb aktivierbar");
          assertEqual(exportApi.protectCsvValue("Normal"), "Normal", "Ungefährlicher Text wurde verändert");
        }
      },
      {
        name: "Gutschein-Historie bleibt eine eigene chronologische CSV ohne Mehrfachwerte",
        run: async () => {
          const exported = exportApi.createExportFiles(completeExportSnapshotFixture("test-export-history"), {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "hair"
          });
          const names = exported.files.map(file => file.name);
          assert(names.includes("Gutscheine.csv"), "Gutscheindatei fehlt");
          assert(names.includes("Gutschein-Historie.csv"), "Eigene Historiendatei fehlt");
          const history = exported.projection.voucherHistory;
          assertDeepEqual(history.map(row => row.date), ["08.01.2030", "10.01.2030", "20.01.2030", "25.01.2030"], "Historie ist nicht chronologisch");
          assert(history.every(row => Object.values(row).every(value => !Array.isArray(value))), "Historienzeile enthält einen Mehrfachwert");
          assertEqual(history.at(-1).balanceAfter, "0,00", "Vollständige Einlösung besitzt falschen Restwert");
        }
      },
      {
        name: "Steuerberatung exportiert keine Kunden, Datenexport (CSV) nur zugeordnete Kunden",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-privacy");
          snapshot.stores.settings.backupReminder = api.setBackupReminderInterval(snapshot.stores.settings.backupReminder, "5-days");
          const options = { periodType: "custom", dateFrom: "2030-01-01", dateTo: "2030-01-31", businessAreaId: "hair", includeCustomers: true };
          const taxFiles = exportApi.createExportFiles(snapshot, { ...options, exportType: "tax-advisor" });
          const ownFiles = exportApi.createExportFiles(snapshot, { ...options, exportType: "own-data" });
          assert(!taxFiles.files.some(file => file.name === "Kunden.csv"), "Steuerberatungsexport enthält Kundenstammdaten");
          assertDeepEqual(taxFiles.files.map(file => file.name), ["Belege.csv", "Belegpositionen.csv", "Gutscheine.csv", "Gutschein-Historie.csv", "Export-Info.txt"], "Bestehende Steuerberater-Einzeldatei-API wurde verändert");
          assertEqual(taxFiles.projection.activeUser, null, "Steuerberatungsexport enthält Benutzerstammdaten");
          assertEqual(taxFiles.projection.license, null, "Steuerberatungsexport enthält Lizenzdaten");
          assertEqual(taxFiles.projection.company, null, "Steuerberatungsexport enthält zusätzliche Unternehmensstammdaten");
          assertEqual(taxFiles.projection.operatingSettings, null, "Steuerberatungsexport enthält reine App-Einstellungen");
          assert(ownFiles.files.some(file => file.name === "Kunden.csv"), "Datenexport (CSV) enthält trotz Auswahl keine Kundendatei");
          assertDeepEqual(ownFiles.projection.customers.map(customer => customer.id), ["customer-anna"], "Nicht zugeordnete Kunden wurden exportiert");
          assertEqual(ownFiles.projection.activeUser?.displayName, "Testperson", "Eigene-Daten-Projektion enthält den aktiven Benutzer nicht");
          assertEqual(ownFiles.projection.activeUser?.tenantId, snapshot.tenantId, "Exportierter Benutzer gehört zum falschen Mandanten");
          assertDeepEqual(ownFiles.projection.license, snapshot.stores.settings.license, "Eigene-Daten-Projektion enthält die lokale Lizenz nicht vollständig");
          assertEqual(ownFiles.projection.company?.contactPerson, "Test Kontakt", "Eigene-Daten-Projektion enthält den Ansprechpartner nicht");
          assertEqual(ownFiles.projection.company?.website, "https://test.example.invalid/", "Eigene-Daten-Projektion enthält die Website nicht");
          assertEqual(ownFiles.projection.company?.houseNumber, "", "Historische kombinierte Straße wurde im Export künstlich zerlegt");
          assertEqual(ownFiles.projection.company?.logo?.name, "Testlogo.png", "Eigene-Daten-Projektion enthält keine Logo-Metadaten");
          assert(!hasOwn(ownFiles.projection.company?.logo || {}, "dataUrl"), "Eigene-Daten-Projektion enthält unnötige Logo-Bilddaten");
          assertEqual(ownFiles.projection.operatingSettings?.currency, "EUR", "Eigene-Daten-Projektion enthält die Währung nicht");
          assertEqual(ownFiles.projection.operatingSettings?.defaultTaxRate, 19, "Eigene-Daten-Projektion enthält die Standard-MwSt. nicht");
          assertEqual(ownFiles.projection.operatingSettings?.defaultBusinessArea?.id, "hair", "Eigene-Daten-Projektion enthält den Standard-Geschäftsbereich nicht");
          assertEqual(ownFiles.projection.company.logo?.assetId, "company-logo", "Eigene-Daten-Projektion kann das aktive Unternehmenslogo nicht den Asset-Metadaten zuordnen");
          assertEqual(ownFiles.projection.operatingSettings?.businessAreas[0]?.logo?.assetId, "business-logo-hair", "Eigene-Daten-Projektion kann das aktive Bereichslogo nicht den Asset-Metadaten zuordnen");
          assertEqual(ownFiles.projection.operatingSettings?.businessAreas[0]?.logo?.name, "Bereichslogo.jpg", "Eigene-Daten-Projektion enthält keine Bereichslogo-Metadaten");
          assert(!hasOwn(ownFiles.projection.operatingSettings?.businessAreas[0]?.logo || {}, "dataUrl"), "Eigene-Daten-Projektion enthält Bereichslogo-Bilddaten");
          assertEqual(ownFiles.projection.operatingSettings?.logoAssets.length, snapshot.stores.settings.logoAssets.length, "Eigene-Daten-Projektion enthält nicht alle Logoasset-Metadaten");
          assert(ownFiles.projection.operatingSettings.logoAssets.every(asset => !hasOwn(asset, "dataUrl")), "Eigene-Daten-Projektion enthält Logoasset-Bildrohdaten");
          assertEqual(taxFiles.projection.operatingSettings, null, "Steuerberatungsexport enthält Logoasset-Metadaten");
          assertDeepEqual(ownFiles.projection.operatingSettings?.paymentChoices.map(choice => choice.id), ["cash", "ec", "voucher"], "Eigene-Daten-Projektion verändert die Zahlungsartenreihenfolge");
          assertEqual(ownFiles.projection.operatingSettings?.receiptNumbering.nextNumber, 77, "Eigene-Daten-Projektion enthält den Nummernstand nicht");
          assertEqual(ownFiles.projection.operatingSettings?.receiptTexts.footerText, "Test-Fußtext", "Eigene-Daten-Projektion enthält den Beleg-Fußtext nicht");
          assertDeepEqual(ownFiles.projection.operatingSettings?.backupReminder, { interval: "5-days" }, "Eigene-Daten-Projektion enthält nicht ausschließlich die Intervallwahl");
          const taxInfo = taxFiles.files.find(file => file.name === "Export-Info.txt")?.content || "";
          const ownInfo = ownFiles.files.find(file => file.name === "Export-Info.txt")?.content || "";
          assert(!taxInfo.includes("Aktiver Benutzer:"), "Steuerberatungsexport weist den internen Benutzer aus");
          assert(!taxInfo.includes("Lizenz-ID:") && !taxInfo.includes("Geräte-ID:"), "Steuerberatungsexport weist Lizenz- oder Gerätedaten aus");
          assert(!taxInfo.includes("Ansprechpartner:") && !taxInfo.includes("Website:"), "Steuerberatungsexport wurde um eigene Unternehmensstammdaten erweitert");
          assert(!taxInfo.includes("Standard-MwSt.:") && !taxInfo.includes("Aktive Zahlungsarten:"), "Steuerberatungsexport weist reine App-Einstellungen aus");
          assert(!taxInfo.includes("Sicherungsintervall:"), "Steuerberatungsexport weist das lokale Sicherungsintervall aus");
          assert(ownInfo.includes("Aktiver Benutzer: Testperson"), "Eigene-Daten-Export dokumentiert den aktiven Benutzer nicht");
          assert(ownInfo.includes("Ansprechpartner: Test Kontakt"), "Eigene-Daten-Export dokumentiert den Ansprechpartner nicht");
          assert(ownInfo.includes("Website: https://test.example.invalid/"), "Eigene-Daten-Export dokumentiert die Website nicht");
          assert(ownInfo.includes(`Lizenz-ID: ${snapshot.stores.settings.license.licenseId}`), "Eigene-Daten-Export dokumentiert die Lizenz-ID nicht");
          assert(ownInfo.includes("Lizenzprodukt: frecka.core · Version 1"), "Eigene-Daten-Export dokumentiert das Lizenzprodukt nicht");
          assert(!ownInfo.includes("Geräte-ID:") && !ownInfo.includes("signedLicenseToken") && !ownInfo.includes("devicePrivateKey"), "Eigene-Daten-Export enthält lokale Runtime-Daten");
          assert(ownInfo.includes("Währung: EUR"), "Eigene-Daten-Export dokumentiert die Währung nicht");
          assert(ownInfo.includes("Steuerstatus: Umsatzsteuer wird berechnet"), "Eigene-Daten-Export dokumentiert den Steuerstatus nicht verständlich");
          assert(ownInfo.includes("Standard-MwSt.: 19,00 %"), "Eigene-Daten-Export dokumentiert die Standard-MwSt. nicht");
          assert(ownInfo.includes("Standard-Geschäftsbereich: Friseur"), "Eigene-Daten-Export dokumentiert den Standard-Geschäftsbereich nicht");
          assert(ownInfo.includes("Aktive Zahlungsarten: Bar, EC, Gutschein"), "Eigene-Daten-Export dokumentiert die aktiven Zahlungsarten nicht");
          assert(ownInfo.includes("Nächste Belegnummer: 2030-000077"), "Eigene-Daten-Export dokumentiert den geschützten Nummernstand nicht");
          assert(ownInfo.includes("Sicherungsintervall: Alle 5 Tage"), "Eigene-Daten-Export dokumentiert die Intervallwahl nicht");
        }
      },
      {
        name: "Export-Info dokumentiert Version, Filter, Zählungen und DATEV-Grenze korrekt",
        run: async () => {
          const exported = exportApi.createExportFiles(completeExportSnapshotFixture("test-export-info"), {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "hair",
            generatedAt: "2030-02-01T12:34:00.000Z"
          });
          const info = exported.files.find(file => file.name === "Export-Info.txt")?.content || "";
          assert(info.includes("FRECKA-Version: EXPORT-001"), "FRECKA-Version fehlt");
          assert(info.includes("Geschäftsbezeichnung: Frisör Änne & Söhne"), "Geschäftsbezeichnung fehlt");
          assert(info.includes("Unternehmer/in: Testperson"), "Unternehmer fehlt");
          assert(info.includes("Exportdatum: 01.02.2030 • 12:34"), "Exportdatum ist nicht deutsch formatiert");
          assert(info.includes("Zeitraum: 01.01.2030 bis 31.01.2030"), "Dokumentierter Zeitraum ist falsch");
          assert(info.includes("Anzahl Belege: 4"), "Belegzählung ist falsch");
          assert(info.includes("Anzahl Gutscheine: 1"), "Gutscheinzählung ist falsch");
          assert(info.includes("Dies ist ein FRECKA-Export.\r\nKeine bestätigte DATEV-Importschnittstelle."), "DATEV-Hinweis fehlt oder behauptet zu viel");
        }
      },
      {
        name: "Export zeigt ohne Geschäftsbezeichnung ausschließlich den Unternehmer",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-owner-only");
          snapshot.stores.settings.company.name = "";
          snapshot.stores.settings.company.owner = "Solo Unternehmerin";
          const exported = exportApi.createExportFiles(snapshot, {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all"
          });
          const info = exported.files.find(file => file.name === "Export-Info.txt")?.content || "";
          assert(!info.includes("Geschäftsbezeichnung:"), "Leere Geschäftsbezeichnung wurde ausgegeben");
          assertEqual((info.match(/Solo Unternehmerin/g) || []).length, 1, "Unternehmer wurde im Export doppelt dargestellt");
        }
      },
      {
        name: "Export erzeugt nur die freigegebenen Dateien und verändert den Snapshot nicht",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-immutable");
          const before = clone(snapshot);
          const exported = exportApi.createExportFiles(snapshot, {
            exportType: "own-data",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all",
            includeCustomers: true
          });
          assertDeepEqual(exported.files.map(file => file.name), ["Belege.csv", "Belegpositionen.csv", "Gutscheine.csv", "Gutschein-Historie.csv", "Kunden.csv", "Export-Info.txt"], "Dateisatz enthält fehlende oder zusätzliche Dateien");
          assert(!exported.files.some(file => /qr|pdf|mail|synology|zip/i.test(file.name)), "Nicht freigegebener Exporttyp wurde erzeugt");
          assertDeepEqual(snapshot, before, "Export hat den zentralen Snapshot verändert");
        }
      },
      {
        name: "Übersicht summiert gespeicherte Werte je Geschäftsbereich und Steuersatz",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-summary");
          const projection = exportApi.createExportProjection(snapshot, {
            exportType: "tax-advisor",
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all"
          });
          assertDeepEqual(projection.summary.filter(row => row.category === "Steuerlich erfasste Beträge").map(({ category, ...row }) => row), [
            { rowType: "Steuersatz", businessArea: "Snapshot Studio", taxRate: "19,00", receiptCount: 3, net: "54,98", tax: "10,45", gross: "65,43" },
            { rowType: "Geschäftsbereich gesamt", businessArea: "Snapshot Studio", taxRate: "", receiptCount: 3, net: "54,98", tax: "10,45", gross: "65,43" },
            { rowType: "Steuersatz", businessArea: "Test-Coaching", taxRate: "19,00", receiptCount: 1, net: "-8,40", tax: "-1,60", gross: "-10,00" },
            { rowType: "Geschäftsbereich gesamt", businessArea: "Test-Coaching", taxRate: "", receiptCount: 1, net: "-8,40", tax: "-1,60", gross: "-10,00" },
            { rowType: "Gesamtsumme", businessArea: "Alle Geschäftsbereiche", taxRate: "", receiptCount: 4, net: "46,58", tax: "8,85", gross: "55,43" }
          ], "Übersicht enthält falsche Bereichs-, Steuersatz- oder Gesamtsummen");
          const legacy = projection.summary.find(row => row.category === "Steuerliche Einordnung ungeklärt" && row.rowType === "Gesamtsumme");
          assertEqual(legacy.gross, "200,00", "Historische Gutscheinverkäufe nicht separat erhalten");
          assertEqual(legacy.receiptCount, 2, "Historische Belege verloren");
          const summaryFile = exportApi.createSummaryFile(projection);
          assertEqual(summaryFile.name, "Übersicht.csv", "Übersichtsdatei besitzt einen falschen Namen");
          assert(summaryFile.content.startsWith("\uFEFF\"Zeilenart\";\"Geschäftsbereich\";\"Steuersatz\""), "Übersicht verwendet nicht dieselben sicheren CSV-Regeln");
        }
      },
      {
        name: "Steuerberaterpaket enthält Daten und echte PDFs aller Belegarten in genau einem ZIP",
        run: async () => {
          const tenantId = "test-export-package";
          const snapshot = completeExportSnapshotFixture(tenantId);
          const receipts = snapshot.stores.receipts.receipts.map(receipt => clone(receipt));
          const cancellation = receipts.find(receipt => receipt.id === "receipt-export-cancellation");
          const credit = receipts.find(receipt => receipt.id === "receipt-export-credit");
          cancellation.number = "ST-2030-000101";
          cancellation.receiptNumber = "ST-2030-000101";
          credit.number = "GS-2030-000099";
          credit.receiptNumber = "GS-2030-000099";
          snapshot.stores.receipts = api.snapshotReceipts({ receipts }, tenantId);
          const before = clone(snapshot);
          const packageResult = await exportPackageApi.createTaxAdvisorPackage(snapshot, {
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "all",
            generatedAt: "2030-02-01T12:34:00.000Z"
          }, {
            createReceiptPdf: receipt => {
              const linkedVoucher = snapshot.stores.vouchers.vouchers.find(voucher => voucher.reference === receipt.voucherReference) || null;
              const model = documentApi.createReceiptDocumentModel(receipt, { ...documentOptions(), linkedVoucher });
              return documentApi.createPdfBytes(model);
            }
          });
          assertEqual(packageResult.packageFile.name, "FRECKA-Steuerberatung-2030-01.zip", "ZIP-Dateiname ist nicht periodenbezogen");
          assertEqual(packageResult.packageFile.mimeType, "application/zip", "ZIP besitzt einen falschen Medientyp");
          assert(packageResult.packageFile.content instanceof Blob && packageResult.packageFile.size > 0, "ZIP wurde nicht als lokale Binärdatei erzeugt");
          assertEqual(packageResult.pdfCount, 6, "ZIP enthält nicht zu jedem gefilterten Beleg ein PDF");
          assertDeepEqual(packageResult.files.map(file => file.name), ["Übersicht.csv", "Belege.csv", "Belegpositionen.csv", "Gutscheine.csv", "Gutschein-Historie.csv", "Export-Info.txt"], "Datenstruktur des ZIP-Pakets ist falsch");
          assert(!packageResult.entries.some(entry => entry.name === "Kunden.csv"), "Steuerberaterpaket enthält Kundenstammdaten");

          const archive = await globalThis.JSZip.loadAsync(await packageResult.packageFile.content.arrayBuffer(), { checkCRC32: true });
          const paths = Object.keys(archive.files).sort();
          const root = "FRECKA-Steuerberatung-2030-01";
          const expectedPaths = [
            `${root}/Belege.csv`,
            `${root}/Belegpositionen.csv`,
            `${root}/Export-Info.txt`,
            `${root}/Gutschein-Historie.csv`,
            `${root}/Gutscheine.csv`,
            `${root}/Übersicht.csv`,
            `${root}/Belege/2030-000101.pdf`,
            `${root}/Belege/2030-000102.pdf`,
            `${root}/Belege/2030-000106.pdf`,
            `${root}/Belege/2030-000109.pdf`,
            `${root}/Belege/GS-2030-000099.pdf`,
            `${root}/Belege/ST-2030-000101.pdf`
          ].sort();
          assertDeepEqual(paths, expectedPaths, "ZIP besitzt nicht die vereinbarte Paketstruktur");
          for (const path of paths.filter(path => path.endsWith(".pdf"))) {
            const bytes = await archive.file(path).async("uint8array");
            assert(pdfHeader(bytes).startsWith("%PDF-"), `ZIP-Eintrag ${path} ist kein echtes PDF`);
          }
          assertDeepEqual(snapshot, before, "Paketexport hat den zentralen Snapshot verändert");
        }
      },
      {
        name: "Steuerberaterpaket löst PDF-Logos zentral auf und exportiert keine Bildrohdaten",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-package-branding");
          const brandedReceipt = snapshot.stores.receipts.receipts[0];
          brandedReceipt.brandingSnapshot = {
            logoMode: "company",
            visibleName: "",
            logo: { assetId: "company-logo", source: "company", label: "Unternehmenslogo" }
          };
          const packageResult = await exportPackageApi.createTaxAdvisorPackage(snapshot, {
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "hair",
            generatedAt: "2030-02-01T12:34:00.000Z"
          });
          const archive = await globalThis.JSZip.loadAsync(await packageResult.packageFile.content.arrayBuffer(), { checkCRC32: true });
          const pdfPath = Object.keys(archive.files).find(path => path.endsWith(`/${brandedReceipt.number}.pdf`));
          const pdf = await globalThis.PDFLib.PDFDocument.load(await archive.file(pdfPath).async("uint8array"));
          const imageCount = [...pdf.context.enumerateIndirectObjects()].filter(([, object]) => (
            (object?.dict?.get?.(globalThis.PDFLib.PDFName.of("Subtype"))
              || object?.get?.(globalThis.PDFLib.PDFName.of("Subtype")))?.toString() === "/Image"
          )).length;
          assert(imageCount > 0, "Steuerberater-PDF enthält das historische Logoasset nicht");
          const textEntries = packageResult.entries.filter(entry => entry.kind === "data");
          for (const entry of textEntries) {
            const content = await archive.file(entry.path).async("string");
            assert(!content.includes("data:image/") && !content.includes(tinyPngBase64), `Exportdatei ${entry.name} enthält Logo-Bildrohdaten`);
          }
        }
      },
      {
        name: "ZIP-Paket wendet Zeitraum und Geschäftsbereich identisch auf CSV und PDFs an",
        run: async () => {
          const snapshot = completeExportSnapshotFixture("test-export-package-filter");
          const packageResult = await exportPackageApi.createTaxAdvisorPackage(snapshot, {
            periodType: "custom",
            dateFrom: "2030-01-01",
            dateTo: "2030-01-31",
            businessAreaId: "hair",
            generatedAt: "2030-02-01T12:34:00.000Z"
          }, {
            createReceiptPdf: () => new TextEncoder().encode("%PDF-1.7\nfilter-test")
          });
          assertEqual(packageResult.rootDirectory, "FRECKA-Steuerberatung-2030-01-Friseur", "Gefiltertes Paket kennzeichnet den Geschäftsbereich nicht");
          assertEqual(packageResult.pdfCount, 4, "PDF-Auswahl weicht vom Belegfilter ab");
          assertDeepEqual(
            packageResult.entries.filter(entry => entry.kind === "receipt-pdf").map(entry => entry.receiptNumber),
            packageResult.projection.receipts.map(receipt => receipt.receiptNumber),
            "PDFs und CSV-Belege verwenden nicht dieselbe zentrale Auswahl"
          );
          assert(packageResult.projection.summary.every(row => row.businessArea !== "Test-Coaching"), "Gefilterte Übersicht enthält einen fremden Geschäftsbereich");
          assert(!packageResult.entries.some(entry => entry.name === "2030-000104.pdf"), "Gefiltertes Paket enthält das Coaching-PDF");
        }
      },
      {
        name: "Backup-Dateiname und neutraler Downloadtyp sind iOS-robust",
        run: async () => {
          const localDate = new Date(2030, 1, 1, 12, 34, 59);
          assertEqual(
            backupApi.backupFilename(localDate.toISOString()),
            "FRECKA-Backup-2030-02-01-1234.frecka-backup",
            "Backup-Dateiname ist nicht chronologisch oder enthält unerwartete Zeichen"
          );
          assertEqual(backupApi.constants.downloadMimeType, "application/octet-stream", "Download verwendet keinen neutralen Binärtyp");
        }
      },
      {
        name: "Vollständiger Tenant-Snapshot wird ohne Reparatur validiert",
        run: async () => {
          const tenantId = "test-backup-valid";
          const snapshot = completeTenantSnapshotFixture(tenantId);
          const validated = api.validateTenantSnapshot(snapshot, tenantId);
          assertEqual(validated.snapshot.backupFormatVersion, 1, "Falsche Backup-Formatversion");
          assertEqual(validated.summary.companyName, "Backup Teststudio", "Geschäftsbezeichnung fehlt in der Backup-Vorschau");
          assertEqual(validated.summary.companyOwner, "Testperson", "Unternehmer fehlt in der Backup-Vorschau");
          assertEqual(validated.summary.catalogItems, 2, "Katalogzählung ist falsch");
          assertEqual(validated.summary.customers, 2, "Kundenzählung ist falsch");
          assertEqual(validated.summary.receipts, 2, "Belegzählung ist falsch");
          assertEqual(validated.summary.vouchers, 1, "Gutscheinzählung ist falsch");
          assertEqual(validated.snapshot.stores.settings.users.length, 1, "Benutzer fehlt im Backup-Snapshot");
          assertEqual(validated.snapshot.stores.settings.users[0].tenantId, tenantId, "Backup-Benutzer gehört zum falschen Mandanten");
          assertEqual(validated.snapshot.stores.settings.license.localTenantId, tenantId, "Backup-Lizenz gehört zum falschen Mandanten");
          assertEqual(validated.snapshot.stores.settings.license.licenseId, snapshot.stores.settings.license.licenseId, "Backup veränderte die portable Lizenzreferenz");
          const historicalSchemaFive = clone(snapshot);
          historicalSchemaFive.appDataSchemaVersion = 5;
          const migratedSchemaFive = api.validateTenantSnapshot(historicalSchemaFive, tenantId).snapshot;
          assertEqual(migratedSchemaFive.appDataSchemaVersion, 9, "Historisches Schema-5-Backup wurde nicht auf die aktuelle Snapshotprojektion angehoben");
        }
      },
      {
        name: "Historische BRANDING-001-Settings werden vor Backup und Restore verlustfrei migriert",
        run: async () => {
          const persistence = context.makeClient("backup-branding-legacy");
          const tenantId = persistence.tenantId;
          const legacy = schema8SnapshotFixture(completeTenantSnapshotFixture(tenantId));
          delete legacy.stores.settings.logoAssets;
          legacy.stores.settings.company.logo = companyLogoFixture();
          legacy.stores.settings.businessAreas[0].logoMode = "custom";
          legacy.stores.settings.businessAreas[0].logo = businessAreaLogoFixture();

          const validated = api.validateTenantSnapshot(legacy, tenantId).snapshot;
          assertEqual(validated.stores.settings.logoAssets.length, 2, "Historische Inline-Logos wurden nicht in das zentrale Register übernommen");
          assertEqual(validated.stores.settings.company.logo.assetId, "company-logo", "Unternehmenslogo erhielt keine stabile Asset-Referenz");
          assertEqual(validated.stores.settings.businessAreas[0].logo.assetId, "business-logo-hair", "Geschäftsbereichslogo erhielt keine stabile Asset-Referenz");

          const encrypted = await backupApi.encryptTenantSnapshot(validated, cryptoPassphrase);
          const decrypted = await backupApi.decryptTenantSnapshot(encrypted, cryptoPassphrase);
          const roundtrip = api.validateTenantSnapshot(decrypted, tenantId).snapshot;
          assertDeepEqual(roundtrip.stores.settings.logoAssets, validated.stores.settings.logoAssets, "Verschlüsselungs-Roundtrip verlor migrierte Logoassets");

          const startupDefaults = api.snapshotSettings(freshRuntimeFixture(tenantId), "not-started", tenantId);
          const startupNormalization = api.prepareHistoricalSettingsRecord(legacy.stores.settings, startupDefaults, tenantId);
          assert(startupNormalization.compatibilityCodes.includes("LOGO_ASSET_REGISTER_ADDED"), "Startnormalisierung erkannte das fehlende Asset-Register nicht");
          await persistence.restoreTenantSnapshot(legacy);
          const persistedNormalized = await persistence.readSettings();
          assertEqual(persistedNormalized.logoAssets.length, 2, "Startnormalisierung wurde nicht dauerhaft in IndexedDB übernommen");
          assertEqual(persistedNormalized.company.logo.assetId, "company-logo", "Persistierte Startnormalisierung verlor die Unternehmenslogo-Referenz");
          const persistedBackup = await backupApi.createBackup({
            passphrase: cryptoPassphrase,
            createSnapshot: () => persistence.exportTenantSnapshot()
          });
          const persistedBackupSnapshot = await backupApi.decryptTenantSnapshot(persistedBackup.serializedBackup, cryptoPassphrase);
          assertEqual(persistedBackupSnapshot.stores.settings.logoAssets.length, 2, "IndexedDB-Backup verlor die migrierten Logoassets");

          const historicalWithoutLogos = schema8SnapshotFixture(completeTenantSnapshotFixture(`${tenantId}-empty`));
          delete historicalWithoutLogos.stores.settings.logoAssets;
          historicalWithoutLogos.stores.settings.company.logo = null;
          historicalWithoutLogos.stores.settings.businessAreas.forEach(area => {
            area.logoMode = "company";
            area.logo = null;
          });
          const emptyValidated = api.validateTenantSnapshot(historicalWithoutLogos, `${tenantId}-empty`).snapshot;
          assertDeepEqual(emptyValidated.stores.settings.logoAssets, [], "Historische Sicherung ohne Logos erhielt künstliche Assets");

          const appResponse = await fetch("../js/app.js", { cache: "no-store" });
          assert(appResponse.ok, "App-Quelle für BRANDING-002-Startmigration konnte nicht geladen werden");
          const appSource = await appResponse.text();
          assert(appSource.includes("persistence.prepareHistoricalSettingsRecord"), "Startpfad verwendet die zentrale historische Settingsnormalisierung nicht");
          assert(appSource.includes("prepared.compatible && prepared.changed"), "Startpfad persistiert eine freigegebene historische Normalisierung nicht");
        }
      },
      {
        name: "Realistischer Mehrlogo-Bestand durchläuft Snapshot, Verschlüsselung, Datei, Share und Restore",
        run: async () => {
          const persistence = context.makeClient("backup-realistic-logo-payload");
          const snapshot = completeTenantSnapshotFixture(persistence.tenantId);
          const logoAssets = [
            realisticLogoAssetFixture("company-logo-current", 700000, "2030-01-01T10:00:00.000Z", 1),
            realisticLogoAssetFixture("business-logo-current", 700000, "2030-01-02T10:00:00.000Z", 2),
            realisticLogoAssetFixture("company-logo-historical", 700000, "2029-12-01T10:00:00.000Z", 3)
          ];
          const logoReference = asset => ({
            formatVersion: 1,
            assetId: asset.assetId,
            name: asset.fileName,
            mimeType: asset.mimeType,
            size: asset.size,
            updatedAt: asset.createdAt
          });
          snapshot.stores.settings.logoAssets = logoAssets;
          snapshot.stores.settings.company.logo = logoReference(logoAssets[0]);
          snapshot.stores.settings.businessAreas.forEach(area => {
            area.logoMode = "company";
            area.logo = null;
          });
          snapshot.stores.settings.businessAreas[0].logoMode = "custom";
          snapshot.stores.settings.businessAreas[0].logo = logoReference(logoAssets[1]);
          snapshot.stores.settings.backupReminder = {
            formatVersion: 1,
            interval: "5-days",
            baselineAt: "2030-01-01T08:00:00.000Z",
            lastSuccessfulAt: "2030-01-05T08:00:00.000Z",
            snoozedUntil: null
          };

          const validated = api.validateTenantSnapshot(snapshot, persistence.tenantId).snapshot;
          const prepared = await backupApi.createBackup({
            passphrase: cryptoPassphrase,
            createSnapshot: async () => validated
          });
          assert(new Blob([prepared.serializedBackup]).size > 2_000_000, "Mehrlogo-Test bildet keine realistische Sicherungsgröße ab");
          const decrypted = await backupApi.decryptTenantSnapshot(prepared.serializedBackup, cryptoPassphrase);
          assertEqual(decrypted.stores.settings.logoAssets.length, 3, "Verschlüsselung verlor historische Logoassets");

          let sharedFile = null;
          const output = await backupApi.deliverBackup(prepared.serializedBackup, prepared.filename, {
            shareService: {
              createFile: (content, options) => new File([content], options.name, { type: options.type }),
              canShareFiles: files => files.length === 1 && files[0] instanceof File,
              shareFiles: async files => {
                sharedFile = files[0];
                return { status: "shared", mode: "files" };
              }
            }
          });
          assertEqual(output.status, "shared", "Realistische Sicherungsdatei erreichte den Share-Pfad nicht");
          assertEqual(sharedFile?.name, prepared.filename, "Share-Pfad veränderte den Sicherungsdateinamen");
          assertEqual(sharedFile?.type, backupApi.constants.downloadMimeType, "Share-Pfad veränderte den Sicherungsdateityp");

          await persistence.restoreTenantSnapshot(decrypted);
          const restored = await persistence.exportTenantSnapshot();
          assertDeepEqual(restored.stores.settings.logoAssets, logoAssets, "Restore verlor aktuelle oder historische Logoassets");
          assertEqual(restored.stores.settings.backupReminder.interval, "5-days", "Restore verlor das BACKUP-004-Intervall");
          assertEqual(restored.stores.settings.users.length, 1, "Restore verlor den aktiven Benutzer");
          assertEqual(restored.stores.settings.license.localTenantId, persistence.tenantId, "Restore verlor die portable Lizenzreferenz");
          assertEqual(restored.stores.settings.tseSettings.enabled, false, "Restore veränderte die TSE-Vorbereitung");
        }
      },
      {
        name: "Historische Sicherung ohne USER-001 wird beim Restore deterministisch ergänzt",
        run: async () => {
          const tenantId = "test-backup-user-legacy";
          const legacy = schema8SnapshotFixture(completeTenantSnapshotFixture(tenantId));
          delete legacy.stores.settings.users;
          delete legacy.stores.settings.activeUserId;
          const validated = api.validateTenantSnapshot(legacy, tenantId);
          assertEqual(validated.snapshot.stores.settings.users.length, 1, "Historische Sicherung erhielt keinen Benutzer");
          assertEqual(validated.snapshot.stores.settings.users[0].displayName, legacy.stores.settings.company.owner, "Historischer Backup-Benutzer wurde nicht deterministisch abgeleitet");
          assertEqual(validated.snapshot.stores.settings.activeUserId, validated.snapshot.stores.settings.users[0].id, "Historischer Backup-Benutzer ist nicht aktiv referenziert");

          const persistence = context.makeClient("backup-user-legacy-restore");
          legacy.tenantId = persistence.tenantId;
          Object.values(legacy.stores).forEach(store => { store.tenantId = persistence.tenantId; });
          legacy.stores.settings.license.localTenantId = persistence.tenantId;
          await persistence.restoreTenantSnapshot(legacy);
          const restored = await persistence.readSettings();
          assertEqual(restored.users.length, 1, "Restore persistierte den ergänzten Benutzer nicht");
          assertEqual(restored.users[0].tenantId, persistence.tenantId, "Restore persistierte einen mandantenfremden Benutzer");
        }
      },
      {
        name: "Historische Sicherung ohne LICENSE-001 erhält beim Restore eine stabile lokale Bindung",
        run: async () => {
          const tenantId = "test-backup-license-legacy";
          const legacy = schema8SnapshotFixture(completeTenantSnapshotFixture(tenantId));
          delete legacy.stores.settings.license;
          let firstValidation;
          try {
            firstValidation = api.validateTenantSnapshot(legacy, tenantId).snapshot;
          } catch (error) {
            throw new Error(`Historische LICENSE-001-Migration wurde abgelehnt: ${error.code || error.name} ${JSON.stringify(error.diagnostic || {})}`);
          }
          const secondValidation = api.validateTenantSnapshot(legacy, tenantId).snapshot;
          assertEqual(firstValidation.stores.settings.license.localTenantId, tenantId, "Historische Sicherung erhielt eine mandantenfremde Lizenz");
          assertEqual(firstValidation.stores.settings.license.licenseId, secondValidation.stores.settings.license.licenseId, "Lokale Lizenzmigration ist innerhalb der Installation nicht stabil");

          const persistence = context.makeClient("backup-license-legacy-restore");
          legacy.tenantId = persistence.tenantId;
          Object.values(legacy.stores).forEach(store => { store.tenantId = persistence.tenantId; });
          legacy.stores.settings.users.forEach(user => { user.tenantId = persistence.tenantId; });
          await persistence.restoreTenantSnapshot(legacy);
          const restored = await persistence.readSettings();
          assertEqual(restored.license.localTenantId, persistence.tenantId, "Restore persistierte eine mandantenfremde Lizenz");
          assert(restored.license.licenseId && restored.license.formatVersion === 2, "Restore persistierte die portable Lizenzreferenz nicht");
          assertEqual(await persistence.readLicenseRuntime(), null, "Restore stellte fälschlich eine Geräteautorisierung her");
        }
      },
      {
        name: "Historisches LICENSE-001-Backup wird portabel migriert und stellt keine Runtime wieder her",
        run: async () => {
          const sourceTenantId = "test-backup-license-v1";
          const historical = schema8SnapshotFixture(completeTenantSnapshotFixture(sourceTenantId));
          historical.appDataSchemaVersion = 5;
          historical.stores.settings.license = legacyLicenseFixture(sourceTenantId, {
            licenseId: "license_backup_v1",
            deviceId: "device_backup_v1"
          });
          const validated = api.validateTenantSnapshot(historical, sourceTenantId).snapshot;
          assertEqual(validated.stores.settings.license.formatVersion, 2, "Historische Backup-Lizenz wurde nicht zu V2 migriert");
          assertEqual(validated.stores.settings.license.licenseId, "license_backup_v1", "Historische Backup-Lizenz-ID wurde verändert");
          assert(!hasOwn(validated.stores.settings.license, "deviceId"), "Historische Geräte-ID gelangte in die portable Referenz");

          const persistence = context.makeClient("backup-license-v1-restore");
          const targetTenantId = persistence.tenantId;
          historical.tenantId = targetTenantId;
          Object.values(historical.stores).forEach(store => { store.tenantId = targetTenantId; });
          historical.stores.settings.users.forEach(user => { user.tenantId = targetTenantId; });
          historical.stores.settings.license.tenantId = targetTenantId;
          await persistence.restoreTenantSnapshot(historical);
          const restored = await persistence.readSettings();
          assertEqual(restored.license.formatVersion, 2, "Restore persistierte nicht die portable V2-Referenz");
          assertEqual(restored.license.licenseId, "license_backup_v1", "Restore veränderte die historische Lizenz-ID");
          assertEqual(await persistence.readLicenseRuntime(), null, "Restore importierte Geräte-ID oder Schlüsselruntime");
        }
      },
      {
        name: "Unvollständiger Snapshot wird vor jeder Wiederherstellung abgelehnt",
        run: async () => {
          const tenantId = "test-backup-incomplete";
          const snapshot = completeTenantSnapshotFixture(tenantId);
          delete snapshot.stores.customers;
          await assertRejects(
            () => api.validateTenantSnapshot(snapshot, tenantId),
            "BACKUP_INCOMPLETE",
            "Fehlender Kundenstore"
          );
        }
      },
      {
        name: "Restore lehnt inkonsistente Gutschein-Verkaufsbelege vor jeder Schreibtransaktion ab",
        run: async () => {
          const persistence = context.makeClient("restore-invariant-stop");
          const snapshot = completeTenantSnapshotFixture(persistence.tenantId);
          snapshot.stores.receipts.receipts.find(receipt => receipt.receiptKind === "voucher-sale").voucherReference = "vch_wrong";
          await assertRejects(
            () => persistence.restoreTenantSnapshot(snapshot),
            "VOUCHER_RECEIPT_INVARIANT_INVALID",
            "Inkonsistente Gutschein-Verkaufsbelege im Restore"
          );
          assertEqual(await persistence.readSettings(), null, "Abgelehnter Restore hat trotz Vorprüfung Daten geschrieben");
        }
      },
      {
        name: "Mandantenfremde Sicherung wird abgelehnt",
        run: async () => {
          const snapshot = completeTenantSnapshotFixture("tenant-fremd");
          await assertRejects(
            () => api.validateTenantSnapshot(snapshot, "tenant-lokal"),
            "BACKUP_TENANT_MISMATCH",
            "Fremder Tenant"
          );
        }
      },
      {
        name: "Ungültige Referenztypen werden vor dem Restore abgelehnt",
        run: async () => {
          const tenantId = "test-backup-reference";
          const snapshot = completeTenantSnapshotFixture(tenantId);
          snapshot.stores.vouchers.vouchers[0].redemptionReferences.push(42);
          await assertRejects(
            () => api.validateTenantSnapshot(snapshot, tenantId),
            "BACKUP_VALIDATION_FAILED",
            "Ungültiger Referenztyp"
          );
          const invalidHistory = completeTenantSnapshotFixture(tenantId);
          invalidHistory.stores.vouchers.vouchers[0].history[0].balanceAfterCents = 9000;
          invalidHistory.stores.vouchers.vouchers[0].history[0].balanceAfter = 90;
          await assertRejects(
            () => api.validateTenantSnapshot(invalidHistory, tenantId),
            "BACKUP_VOUCHER_HISTORY_INVALID",
            "Widersprüchlicher Historienwert"
          );
        }
      },
      {
        name: "Kollisionsgefährlicher Belegnummernstand wird abgelehnt",
        run: async () => {
          const tenantId = "test-backup-number";
          const snapshot = completeTenantSnapshotFixture(tenantId);
          snapshot.stores.settings.receiptSettings.nextNumber = 76;
          snapshot.stores.settings.receiptSettings.numbering.nextSequences.receipt[
            snapshot.stores.settings.receiptSettings.numbering.displayYear
          ] = 76;
          await assertRejects(
            () => api.validateTenantSnapshot(snapshot, tenantId),
            "BACKUP_NUMBER_SEQUENCE_INVALID",
            "Unsicherer Nummernstand"
          );
        }
      },
      {
        name: "AES-GCM-Sicherung lässt sich mit der richtigen Passphrase entschlüsseln",
        run: async () => {
          const encrypted = await encryptedFixture();
          const decrypted = await backupApi.decryptTenantSnapshot(encrypted, cryptoPassphrase);
          assertDeepEqual(decrypted, cryptoPayload, "Entschlüsselter Inhalt weicht ab");
        }
      },
      {
        name: "Gleiche Daten und Passphrase erzeugen unterschiedliche Ciphertexte",
        run: async () => {
          const first = await encryptedFixture();
          const second = await backupApi.encryptTenantSnapshot(cryptoPayload, cryptoPassphrase);
          assert(first !== second, "Salt und IV erzeugten keinen neuen Ciphertext");
        }
      },
      {
        name: "Sicherungsdatei enthält keine Geschäftsdaten oder Passphrase im Klartext",
        run: async () => {
          const encrypted = await encryptedFixture();
          assert(!encrypted.includes("Vertrauliches Teststudio"), "Unternehmensname steht im Klartext in der Datei");
          assert(!encrypted.includes("Vertrauliche Testperson"), "Kundenname steht im Klartext in der Datei");
          assert(!encrypted.includes(cryptoPassphrase), "Passphrase steht im Klartext in der Datei");
          const envelope = JSON.parse(encrypted);
          assertEqual(envelope.crypto.kdf.iterations, 600000, "PBKDF2-Iterationszahl ist falsch");
          assertEqual(envelope.crypto.cipher.name, "AES-GCM", "Falsches Verschlüsselungsverfahren");
          assert(!hasOwn(envelope, "key") && !hasOwn(envelope.crypto, "passphrase"), "Schlüsselmaterial wurde gespeichert");
        }
      },
      {
        name: "Falsche Passphrase liefert einen klaren Entschlüsselungsfehler",
        run: async () => {
          await assertRejects(
            async () => backupApi.decryptTenantSnapshot(await encryptedFixture(), wrongCryptoPassphrase),
            "BACKUP_DECRYPT_FAILED",
            "Falsche Passphrase"
          );
        }
      },
      {
        name: "Manipulierter Ciphertext wird durch AES-GCM erkannt",
        run: async () => {
          const envelope = JSON.parse(await encryptedFixture());
          const index = Math.max(1, Math.floor(envelope.payload.length / 2));
          envelope.payload = `${envelope.payload.slice(0, index)}${envelope.payload[index] === "A" ? "B" : "A"}${envelope.payload.slice(index + 1)}`;
          await assertRejects(
            () => backupApi.decryptTenantSnapshot(JSON.stringify(envelope), cryptoPassphrase),
            "BACKUP_DECRYPT_FAILED",
            "Manipulierter Ciphertext"
          );
        }
      },
      {
        name: "Manipulierter Dateikopf wird authentifiziert",
        run: async () => {
          const envelope = JSON.parse(await encryptedFixture());
          envelope.crypto.cipher.iv = envelope.crypto.cipher.iv.replace(/^./, value => value === "A" ? "B" : "A");
          await assertRejects(
            () => backupApi.decryptTenantSnapshot(JSON.stringify(envelope), cryptoPassphrase),
            "BACKUP_DECRYPT_FAILED",
            "Manipulierter Header"
          );
        }
      },
      {
        name: "Abgeschnittene und unbekannte Sicherungsformate werden getrennt gemeldet",
        run: async () => {
          await assertRejects(
            () => backupApi.decryptTenantSnapshot("{\"backupFormat\":", cryptoPassphrase),
            "BACKUP_FILE_INVALID",
            "Abgeschnittene Datei"
          );
          const envelope = JSON.parse(await encryptedFixture());
          envelope.backupFormatVersion = 999;
          await assertRejects(
            () => backupApi.decryptTenantSnapshot(JSON.stringify(envelope), cryptoPassphrase),
            "BACKUP_FORMAT_UNSUPPORTED",
            "Unbekannte Dateiversion"
          );
        }
      },
      {
        name: "Export ergänzt leere Stores ausschließlich aus zentralen Laufzeit-Snapshots",
        run: async () => {
          const persistence = context.makeClient("backup-export-fallback");
          const fallback = completeTenantSnapshotFixture(persistence.tenantId);
          const exported = await persistence.exportTenantSnapshot({
            fallbackRecords: fallback.stores,
            appVersion: "BACKUP-001",
            appBuild: "smoke"
          });
          assertEqual(exported.stores.settings.company.name, "Backup Teststudio", "Settings-Fallback fehlt");
          assertEqual(exported.stores.catalog.items.length, 2, "Katalog-Fallback fehlt");
          assertEqual(exported.stores.customers.customers.length, 2, "Kunden-Fallback fehlt");
          assertEqual(exported.stores.receipts.receipts.length, 2, "Beleg-Fallback fehlt");
          assertEqual(exported.stores.vouchers.vouchers.length, 1, "Gutschein-Fallback fehlt");
        }
      },
      {
        name: "Persistierte Stores haben beim Export Vorrang vor Fallbackdaten",
        run: async () => {
          const persistence = context.makeClient("backup-export-stored");
          const stored = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Persistierter Betrieb" });
          const fallback = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Fallback Betrieb" });
          await persistence.restoreTenantSnapshot(stored);
          const exported = await persistence.exportTenantSnapshot({ fallbackRecords: fallback.stores });
          assertEqual(exported.stores.settings.company.name, "Persistierter Betrieb", "Fallback überschrieb persistierte Daten");
        }
      },
      {
        name: "Restore befüllt einen vollständig leeren Testmandanten",
        run: async () => {
          const persistence = context.makeClient("backup-restore-empty");
          assertEqual(await persistence.readSettings(), null, "Testmandant enthielt bereits Einstellungen");
          assertEqual(await persistence.readCatalog(), null, "Testmandant enthielt bereits Katalogdaten");
          assertEqual(await persistence.readCustomers(), null, "Testmandant enthielt bereits Kundendaten");
          assertEqual(await persistence.readReceipts(), null, "Testmandant enthielt bereits Belege");
          assertEqual(await persistence.readVouchers(), null, "Testmandant enthielt bereits Gutscheine");
          const target = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Neu wiederhergestellt" });
          await persistence.restoreTenantSnapshot(target);
          const restoredSettings = await persistence.readSettings();
          assertEqual(restoredSettings.company.name, "Neu wiederhergestellt", "Settings fehlen nach Leer-Restore");
          assertDeepEqual(restoredSettings.license, target.stores.settings.license, "Lizenzbindung fehlt nach Leer-Restore");
          assertEqual((await persistence.readCatalog()).items.length, 2, "Katalog fehlt nach Leer-Restore");
          assertEqual((await persistence.readCustomers()).customers.length, 2, "Kunden fehlen nach Leer-Restore");
          assertEqual((await persistence.readReceipts()).receipts.length, 2, "Belege fehlen nach Leer-Restore");
          assertEqual((await persistence.readVouchers()).vouchers.length, 1, "Gutscheine fehlen nach Leer-Restore");
        }
      },
      {
        name: "Restore überschreibt alle sieben Fachstores gemeinsam",
        run: async () => {
          const persistence = context.makeClient("backup-restore-full");
          const before = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Vorher" });
          const target = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Nachher", createdAt: "2030-03-01T12:00:00.000Z" });
          target.stores.customers.customers[0].lastName = "Wiederhergestellt";
          target.stores.catalog.items[0].name = "Wiederhergestellte Leistung";
          await persistence.restoreTenantSnapshot(before);
          const restored = await persistence.restoreTenantSnapshot(target);
          assertEqual(restored.records.settings.company.name, "Nachher", "Settings wurden nicht ersetzt");
          assertEqual((await persistence.readCustomers()).customers[0].lastName, "Wiederhergestellt", "Kunden wurden nicht ersetzt");
          assertEqual((await persistence.readCatalog()).items[0].name, "Wiederhergestellte Leistung", "Katalog wurde nicht ersetzt");
          assertDeepEqual((await persistence.readReceipts()).receipts, restored.records.receipts.receipts, "Belege fehlen nach Restore");
          assertDeepEqual((await persistence.readVouchers()).vouchers, restored.records.vouchers.vouchers, "Gutscheine fehlen nach Restore");
        }
      },
      {
        name: "Restore übernimmt die BACKUP-004-Intervallwahl und bewahrt lokale Zeitpunkte atomar",
        run: async () => {
          const persistence = context.makeClient("backup-reminder-restore");
          const current = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Aktueller Betrieb" });
          current.stores.settings.backupReminder = {
            formatVersion: 1,
            interval: "48-hours",
            baselineAt: "2030-03-01T09:00:00.000Z",
            lastSuccessfulAt: "2030-03-10T09:00:00.000Z",
            snoozedUntil: "2030-03-18T09:00:00.000Z"
          };
          await persistence.restoreTenantSnapshot(current);
          // Restore deliberately preserves local reminder times, even on first
          // import. Set the current-device times after seeding the complete stores.
          await persistence.writeSettings(current.stores.settings);

          const target = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Wiederhergestellter Betrieb" });
          target.stores.settings.backupReminder = {
            formatVersion: 1,
            interval: "5-days",
            baselineAt: "2029-01-01T09:00:00.000Z",
            lastSuccessfulAt: "2029-01-02T09:00:00.000Z",
            snoozedUntil: null
          };
          const restored = await persistence.restoreTenantSnapshot(target);
          const expectedReminder = { ...current.stores.settings.backupReminder, interval: "5-days" };
          assertDeepEqual(restored.records.settings.backupReminder, expectedReminder, "Restore behandelte Intervallwahl und lokale Reminder-Zeitpunkte nicht getrennt");
          assertDeepEqual((await persistence.readSettings()).backupReminder, expectedReminder, "Persistierter Reminder-Vertrag ist nach Restore inkonsistent");
          assertEqual((await persistence.readSettings()).backupReminder.lastSuccessfulAt, current.stores.settings.backupReminder.lastSuccessfulAt, "Restore zählte fälschlich als erfolgreiche Sicherung");
          assertEqual((await persistence.readSettings()).backupReminder.snoozedUntil, current.stores.settings.backupReminder.snoozedUntil, "Restore umging den lokalen Snooze");
          assertEqual((await persistence.readSettings()).company.name, "Wiederhergestellter Betrieb", "Reminder-Schutz verhinderte den fachlichen Restore");
        }
      },
      {
        name: "Simulierter Restore-Fehler rollt alle Stores atomar zurück",
        run: async () => {
          const persistence = context.makeClient("backup-restore-rollback");
          const before = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Unverändert" });
          const target = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Darf nicht bleiben" });
          target.stores.catalog.items[0].name = "Darf nicht bleiben";
          await persistence.restoreTenantSnapshot(before);
          await assertRejects(
            () => persistence.restoreTenantSnapshot(target, { simulateFailureAfterStore: 1 }),
            "BACKUP_RESTORE_TEST_ABORT",
            "Simulierter Restore-Abbruch"
          );
          assertEqual((await persistence.readSettings()).company.name, "Unverändert", "Settings wurden trotz Abbruch verändert");
          assertEqual((await persistence.readCatalog()).items[0].name, before.stores.catalog.items[0].name, "Katalog wurde trotz Abbruch verändert");
          assertDeepEqual(await persistence.readCustomers(), before.stores.customers, "Kunden wurden trotz Abbruch verändert");
          assertDeepEqual(await persistence.readReceipts(), before.stores.receipts, "Belege wurden trotz Abbruch verändert");
          assertDeepEqual(await persistence.readVouchers(), before.stores.vouchers, "Gutscheine wurden trotz Abbruch verändert");
        }
      },
      {
        name: "Nach Restore kann sofort wieder vollständig gesichert werden",
        run: async () => {
          const persistence = context.makeClient("backup-after-restore");
          const target = completeTenantSnapshotFixture(persistence.tenantId, { companyName: "Rundlauf Betrieb" });
          await persistence.restoreTenantSnapshot(target);
          const exported = await persistence.exportTenantSnapshot();
          const encrypted = await backupApi.encryptTenantSnapshot(exported, cryptoPassphrase);
          const decrypted = await backupApi.decryptTenantSnapshot(encrypted, cryptoPassphrase);
          const validated = persistence.validateTenantSnapshot(decrypted);
          assertEqual(validated.snapshot.stores.settings.company.name, "Rundlauf Betrieb", "Restore-Export-Rundlauf verlor Einstellungen");
          assertEqual(validated.snapshot.stores.settings.users.length, 1, "Restore-Export-Rundlauf verlor den Benutzer");
          assertEqual(validated.snapshot.stores.settings.activeUserId, validated.snapshot.stores.settings.users[0].id, "Restore-Export-Rundlauf verlor den aktiven Benutzer");
          assertDeepEqual(validated.snapshot.stores.settings.company.logo, logoReferenceFixture(), "Restore-Export-Rundlauf verlor die Unternehmenslogo-Referenz");
          assertDeepEqual(validated.snapshot.stores.settings.logoAssets, target.stores.settings.logoAssets, "Restore-Export-Rundlauf verlor historische Logoassets");
          assertDeepEqual(validated.snapshot.stores.settings.businessAreas.map(area => area.logo), target.stores.settings.businessAreas.map(area => area.logo), "Restore-Export-Rundlauf verlor Geschäftsbereichslogos");
          const restoredLogoModel = documentApi.createReceiptDocumentModel(receiptDocumentFixture({
            brandingSnapshot: { logoMode: "company", logo: { assetId: "company-logo", source: "company", label: "Unternehmenslogo" } }
          }), {
            ...documentOptions(validated.snapshot.stores.settings.logoAssets),
            resolveLogoAsset: assetId => api.resolveLogoAsset(assetId, validated.snapshot.stores.settings.logoAssets)
          });
          assert((await documentApi.createPdfBytes(restoredLogoModel)).length > 4000, "Nach Restore konnte kein PDF mit historischem Logoasset erzeugt werden");
          assertEqual(validated.snapshot.stores.settings.company.contactPerson, "Test Kontakt", "Restore-Export-Rundlauf verlor den Ansprechpartner");
          assertEqual(validated.snapshot.stores.vouchers.vouchers[0].history.length, 1, "Gutscheinhistorie ging im Rundlauf verloren");
          assertEqual(validated.snapshot.stores.receipts.receipts[0].companySnapshot.name, "Teststudio Nord", "Belegsnapshot ging im Rundlauf verloren");
        }
      },
      {
        name: "Fehlende IndexedDB-Factory liefert einen verständlichen Fehler",
        run: async () => {
          const unavailable = api.createSettingsPersistence({
            indexedDBFactory: null,
            databaseName: `${context.databaseName}-unavailable`,
            tenantId: "test-unavailable"
          });
          await assertRejects(
            () => unavailable.openDatabase(),
            "INDEXEDDB_UNAVAILABLE",
            "Fehlende IndexedDB-Factory"
          );
        }
      },
      {
        name: "Reset löscht genau einen Tenant",
        run: async () => {
          const firstTenant = context.makeClient("reset-a");
          const secondTenant = context.makeClient("reset-b");
          const firstRecord = recordFixture(firstTenant.tenantId);
          const secondRecord = recordFixture(secondTenant.tenantId);
          firstRecord.company.name = "Tenant A";
          secondRecord.company.name = "Tenant B";
          await firstTenant.writeSettings(firstRecord);
          await secondTenant.writeSettings(secondRecord);

          await firstTenant.deleteSettings();

          assertEqual(await firstTenant.readSettings(), null, "Zurückgesetzter Tenant ist noch vorhanden");
          assertEqual((await secondTenant.readSettings())?.company?.name, "Tenant B", "Zweiter Tenant wurde beim Reset verändert oder gelöscht");
        }
      },
      {
        name: "Browserlauf bleibt ohne Konsolen-, Ressourcen- und Laufzeitfehler",
        run: async () => {
          await new Promise(resolve => setTimeout(resolve, 0));
          assertDeepEqual(globalThis.FRECKA_BROWSER_TEST_ERRORS || [], [], "Browserlauf hat einen Konsolen-, Ressourcen- oder Laufzeitfehler gemeldet");
        }
      }
    ];
  }

  async function closeClients(clients) {
    const databases = await Promise.allSettled([...clients].map(client => client.openDatabase()));
    databases.forEach(result => {
      if (result.status === "fulfilled") result.value.close();
    });
    clients.forEach(client => client.closeDatabase());
    await new Promise(resolve => setTimeout(resolve, 0));
  }

  async function runTests() {
    if (running) return;
    running = true;
    runButton.disabled = true;
    resultsElement.replaceChildren();
    cleanupNoteElement.textContent = "";
    summaryElement.className = "summary";
    summaryElement.textContent = "Tests laufen …";

    const databaseName = createDatabaseName();
    databaseNameElement.textContent = databaseName;
    const clients = new Set();
    let tenantCounter = 0;
    let passed = 0;
    let failed = 0;

    const context = {
      databaseName,
      makeClient(label, options = {}) {
        const tenantId = `test-${label}-${++tenantCounter}`;
        const { manualRestoreSafety = false, ...persistenceOptions } = options;
        const rawClient = api.createSettingsPersistence({ databaseName, tenantId, ...persistenceOptions });
        // Existing fixture roundtrips explicitly acknowledge a real current snapshot.
        // Loss checks still run unchanged. COMPLIANCE-006 tests use the raw API.
        const client = manualRestoreSafety ? rawClient : { ...rawClient, restoreTenantSnapshot: async (snapshot, restoreOptions = {}) => {
          rawClient.validateTenantSnapshot(snapshot);
          const assessment = await rawClient.inspectRestoreSafety(snapshot);
          const safetyConfirmation = assessment.requiresSafetyBackup
            ? rawClient.confirmRestoreSafetyBackup(await rawClient.exportTenantSnapshot()) : undefined;
          return rawClient.restoreTenantSnapshot(snapshot, { ...restoreOptions, safetyConfirmation });
        } };
        clients.add(client);
        return client;
      }
    };

    if (!api || typeof api.createSettingsPersistence !== "function") {
      const error = new Error("FRECKA_PERSISTENCE wurde nicht geladen.");
      resultsElement.append(resultMarkup("Persistence-API verfügbar", false, error));
      summaryElement.className = "summary is-fail";
      summaryElement.textContent = "0 bestanden, 1 fehlgeschlagen";
      runButton.disabled = false;
      running = false;
      return;
    }

    if (databaseName === api.constants.databaseName || !databaseName.startsWith(testDatabasePrefix)) {
      const error = new Error("Testdatenbankname ist nicht sicher vom Produktionsnamen getrennt.");
      resultsElement.append(resultMarkup("Sicherer Testdatenbankname", false, error));
      summaryElement.className = "summary is-fail";
      summaryElement.textContent = "0 bestanden, 1 fehlgeschlagen";
      runButton.disabled = false;
      running = false;
      return;
    }

    try {
      for (const test of buildTests(context)) {
        try {
          await test.run();
          passed += 1;
          resultsElement.append(resultMarkup(test.name, true));
        } catch (error) {
          failed += 1;
          resultsElement.append(resultMarkup(test.name, false, error));
        }
      }
    } finally {
      try {
        await closeClients(clients);
        await deleteTestDatabase(databaseName);
        cleanupNoteElement.textContent = "Cleanup PASS: Die Testdatenbank wurde vollständig gelöscht.";
      } catch (error) {
        failed += 1;
        resultsElement.append(resultMarkup("Testdatenbank-Cleanup", false, error));
        cleanupNoteElement.textContent = "Cleanup FAIL: Die ausschließlich für diesen Lauf angelegte Testdatenbank konnte nicht gelöscht werden.";
      }
    }

    summaryElement.className = `summary ${failed ? "is-fail" : "is-pass"}`;
    summaryElement.textContent = `${passed} bestanden, ${failed} fehlgeschlagen`;
    runButton.disabled = false;
    running = false;
  }

  runButton.addEventListener("click", runTests);
  runTests().catch(error => {
    resultsElement.append(resultMarkup("Unerwarteter Testfehler", false, error));
    summaryElement.className = "summary is-fail";
    summaryElement.textContent = "Testlauf unerwartet abgebrochen";
    runButton.disabled = false;
    running = false;
  });
})();
