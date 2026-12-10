const storeKey = "pos-tienda-v1";

const supabaseRemote = {
  url: "https://bdepsmxeidsxqbirynbd.supabase.co",
  key: "sb_publishable_xPXGbHLP2wpnxe3J4faTDA_swr9nLDI",
  table: "pos_app_state",
  rowId: "main",
};

const defaultExpenseConcepts = ["Compras", "Renta", "Servicios", "Proveedor", "Sueldos", "Transporte", "Otro"];

const initialState = {
  products: [],
  sales: [],
  cancelledSales: [],
  quotes: [],
  nextQuoteFolio: 1,
  expenses: [],
  expenseConcepts: [],
  customers: [],
  suppliers: [],
  tasks: [],
  users: [],
  productionContacts: [],
  activeUserId: "",
  warehouseEntries: [],
  shiftReports: [],
  warehouseLogoData: "",
  shift: null,
};

let state = loadState();
let lastLocalState = localStorage.getItem(storeKey);
let posReceiptSaleId = "";
let posProvisionalFolio = null;
let cart = [];
let editingProductId = null;
let currentVariantGroups = [];
let currentVariantItems = [];
let currentPriceTiers = [];
let pendingVariantProductId = null;
let editingCustomerId = null;
let editingSupplierId = null;
let editingExpenseId = null;
let currentSaleCustomerId = "";
let activeSaleCategory = "";
let currentSaleDocumentType = "ticket";
let editingSaleId = null;
let editingQuoteId = null;
let expandedCustomerHistoryId = null;
let pendingCustomerPaymentSaleId = null;
let editingCustomerPaymentId = null;
let customerPaymentMode = "partial";
let activeReceiptQuoteId = null;
let quoteConversionId = null;
let warehouseRows = [{ id: uid(), item: "", itemLabel: "", quantity: 1, cost: "" }];
let pendingWarehouseReport = null;
let activeReportType = "shifts";
let expenseReportFilters = { provider: "", category: "" };
let expenseListConceptFilter = "";
let stockReportCategory = "";
let changingPasswordUserId = null;

const sellerBlockedViews = ["usuarios"];
const sellerAllowedReports = ["shifts", "today-sales", "sales-history", "cxc", "stock"];

const money = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

const els = {
  loginScreen: document.querySelector("#loginScreen"),
  loginForm: document.querySelector("#loginForm"),
  loginCompanyLogo: document.querySelector("#loginCompanyLogo"),
  loginUser: document.querySelector("#loginUser"),
  loginPassword: document.querySelector("#loginPassword"),
  loginButton: document.querySelector("#loginButton"),
  loginMessage: document.querySelector("#loginMessage"),
  navButtons: document.querySelectorAll(".nav-button"),
  views: document.querySelectorAll(".view"),
  activeUserBadge: document.querySelector("#activeUserBadge"),
  logoutButton: document.querySelector("#logoutButton"),
  seedData: document.querySelector("#seedData"),
  companyLogoInput: document.querySelector("#companyLogoInput"),
  brandLogoPreview: document.querySelector("#brandLogoPreview"),
  saleSearch: document.querySelector("#saleSearch"),
  saleCategoryFilters: document.querySelector("#saleCategoryFilters"),
  saleProducts: document.querySelector("#saleProducts"),
  reportX: document.querySelector("#reportX"),
  startShift: document.querySelector("#startShift"),
  shiftStatus: document.querySelector("#shiftStatus"),
  saleCustomerForm: document.querySelector("#saleCustomerForm"),
  saleCustomerSelect: document.querySelector("#saleCustomerSelect"),
  newSaleCustomerToggle: document.querySelector("#newSaleCustomerToggle"),
  newSaleCustomerFields: document.querySelector("#newSaleCustomerFields"),
  saleCustomerMessage: document.querySelector("#saleCustomerMessage"),
  cartItems: document.querySelector("#cartItems"),
  cartQty: document.querySelector("#cartQty"),
  cartTotal: document.querySelector("#cartTotal"),
  clearCart: document.querySelector("#clearCart"),
  documentToggleButtons: document.querySelectorAll("[data-document-type]"),
  completeSale: document.querySelector("#completeSale"),
  quoteList: document.querySelector("#quoteList"),
  pendingOrderList: document.querySelector("#pendingOrderList"),
  taskForm: document.querySelector("#taskForm"),
  taskFormMessage: document.querySelector("#taskFormMessage"),
  taskList: document.querySelector("#taskList"),
  showProductForm: document.querySelector("#showProductForm"),
  showWarehouseForm: document.querySelector("#showWarehouseForm"),
  productFormPanel: document.querySelector("#productFormPanel"),
  productForm: document.querySelector("#productForm"),
  productFormTitle: document.querySelector("#productFormTitle"),
  productFormMessage: document.querySelector("#productFormMessage"),
  saveProductButton: document.querySelector("#saveProductButton"),
  cancelEditProduct: document.querySelector("#cancelEditProduct"),
  variantNameInput: document.querySelector("#variantNameInput"),
  variantOptionsInput: document.querySelector("#variantOptionsInput"),
  addVariantGroup: document.querySelector("#addVariantGroup"),
  variantGroupsList: document.querySelector("#variantGroupsList"),
  variantCombinations: document.querySelector("#variantCombinations"),
  addPriceTier: document.querySelector("#addPriceTier"),
  priceTiersList: document.querySelector("#priceTiersList"),
  inventorySearch: document.querySelector("#inventorySearch"),
  inventoryTable: document.querySelector("#inventoryTable"),
  inventoryCostTotal: document.querySelector("#inventoryCostTotal"),
  inventorySaleTotal: document.querySelector("#inventorySaleTotal"),
  warehousePanel: document.querySelector("#warehousePanel"),
  warehouseForm: document.querySelector("#warehouseForm"),
  warehouseFormFolio: document.querySelector("#warehouseFormFolio"),
  warehouseFormDate: document.querySelector("#warehouseFormDate"),
  warehouseSupplierSelect: document.querySelector("#warehouseSupplierSelect"),
  warehousePreparedBy: document.querySelector("#warehousePreparedBy"),
  warehouseProductOptions: document.querySelector("#warehouseProductOptions"),
  warehouseItemsTable: document.querySelector("#warehouseItemsTable"),
  warehousePiecesTotal: document.querySelector("#warehousePiecesTotal"),
  warehouseCostTotal: document.querySelector("#warehouseCostTotal"),
  addWarehouseRow: document.querySelector("#addWarehouseRow"),
  warehouseMessage: document.querySelector("#warehouseMessage"),
  customerForm: document.querySelector("#customerForm"),
  customerFormTitle: document.querySelector("#customerFormTitle"),
  customerFormMessage: document.querySelector("#customerFormMessage"),
  customerSearch: document.querySelector("#customerSearch"),
  customerList: document.querySelector("#customerList"),
  saveCustomerButton: document.querySelector("#saveCustomerButton"),
  cancelEditCustomer: document.querySelector("#cancelEditCustomer"),
  supplierForm: document.querySelector("#supplierForm"),
  supplierFormTitle: document.querySelector("#supplierFormTitle"),
  supplierFormMessage: document.querySelector("#supplierFormMessage"),
  supplierSearch: document.querySelector("#supplierSearch"),
  supplierList: document.querySelector("#supplierList"),
  saveSupplierButton: document.querySelector("#saveSupplierButton"),
  cancelEditSupplier: document.querySelector("#cancelEditSupplier"),
  expenseForm: document.querySelector("#expenseForm"),
  expenseFormTitle: document.querySelector("#expenseFormTitle"),
  expenseProviderSelect: document.querySelector("#expenseProviderSelect"),
  expenseCategorySelect: document.querySelector("#expenseCategorySelect"),
  addExpenseConcept: document.querySelector("#addExpenseConcept"),
  saveExpenseButton: document.querySelector("#saveExpenseButton"),
  cancelEditExpense: document.querySelector("#cancelEditExpense"),
  expenseConceptFilter: document.querySelector("#expenseConceptFilter"),
  expenseListTotal: document.querySelector("#expenseListTotal"),
  openExpenseReportFromExpenses: document.querySelector("#openExpenseReportFromExpenses"),
  expenseList: document.querySelector("#expenseList"),
  reportCards: document.querySelectorAll("[data-report-card]"),
  reportMovementsTitle: document.querySelector("#reportMovementsTitle"),
  reportMovementsList: document.querySelector("#reportMovementsList"),
  variantModal: document.querySelector("#variantModal"),
  variantModalTitle: document.querySelector("#variantModalTitle"),
  variantModalBody: document.querySelector("#variantModalBody"),
  variantQty: document.querySelector("#variantQty"),
  closeVariantModal: document.querySelector("#closeVariantModal"),
  confirmVariantSelection: document.querySelector("#confirmVariantSelection"),
  paymentModal: document.querySelector("#paymentModal"),
  closePaymentModal: document.querySelector("#closePaymentModal"),
  paymentForm: document.querySelector("#paymentForm"),
  paymentTotal: document.querySelector("#paymentTotal"),
  paymentBalance: document.querySelector("#paymentBalance"),
  paymentMessage: document.querySelector("#paymentMessage"),
  confirmSale: document.querySelector("#confirmSale"),
  receiptModal: document.querySelector("#receiptModal"),
  receiptModalTitle: document.querySelector("#receiptModalTitle"),
  receiptDate: document.querySelector("#receiptDate"),
  receiptSeller: document.querySelector("#receiptSeller"),
  receiptCustomer: document.querySelector("#receiptCustomer"),
  receiptItems: document.querySelector("#receiptItems"),
  receiptDelivery: document.querySelector("#receiptDelivery"),
  receiptObservations: document.querySelector("#receiptObservations"),
  receiptTotal: document.querySelector("#receiptTotal"),
  receiptPaidRow: document.querySelector("#receiptPaidRow"),
  receiptPaid: document.querySelector("#receiptPaid"),
  receiptBalanceRow: document.querySelector("#receiptBalanceRow"),
  receiptBalance: document.querySelector("#receiptBalance"),
  createSaleFromQuote: document.querySelector("#createSaleFromQuote"),
  printReceipt: document.querySelector("#printReceipt"),
  closeReceiptModal: document.querySelector("#closeReceiptModal"),
  customerPaymentModal: document.querySelector("#customerPaymentModal"),
  customerPaymentTitle: document.querySelector("#customerPaymentTitle"),
  closeCustomerPaymentModal: document.querySelector("#closeCustomerPaymentModal"),
  customerPaymentInfo: document.querySelector("#customerPaymentInfo"),
  customerPaymentNote: document.querySelector("#customerPaymentNote"),
  customerPaymentModeSelector: document.querySelector("#customerPaymentModeSelector"),
  customerPaymentSettle: document.querySelector("#customerPaymentSettle"),
  customerPaymentPartial: document.querySelector("#customerPaymentPartial"),
  customerPaymentModeMessage: document.querySelector("#customerPaymentModeMessage"),
  customerPaymentTotal: document.querySelector("#customerPaymentTotal"),
  customerPaymentForm: document.querySelector("#customerPaymentForm"),
  customerPaymentMessage: document.querySelector("#customerPaymentMessage"),
  confirmCustomerPayment: document.querySelector("#confirmCustomerPayment"),
  customerPaymentReceiptModal: document.querySelector("#customerPaymentReceiptModal"),
  customerPaymentReceiptDate: document.querySelector("#customerPaymentReceiptDate"),
  customerPaymentReceiptBody: document.querySelector("#customerPaymentReceiptBody"),
  printCustomerPaymentReceipt: document.querySelector("#printCustomerPaymentReceipt"),
  closeCustomerPaymentReceipt: document.querySelector("#closeCustomerPaymentReceipt"),
  warehouseReportModal: document.querySelector("#warehouseReportModal"),
  warehouseReportFolio: document.querySelector("#warehouseReportFolio"),
  warehouseReportSupplier: document.querySelector("#warehouseReportSupplier"),
  warehouseReportPreparedBy: document.querySelector("#warehouseReportPreparedBy"),
  warehouseReportDate: document.querySelector("#warehouseReportDate"),
  warehouseReportExpense: document.querySelector("#warehouseReportExpense"),
  warehouseReportItems: document.querySelector("#warehouseReportItems"),
  warehouseReportTotal: document.querySelector("#warehouseReportTotal"),
  printSaveWarehouseReport: document.querySelector("#printSaveWarehouseReport"),
  closeSaveWarehouseReport: document.querySelector("#closeSaveWarehouseReport"),
  warehouseEntryDetailModal: document.querySelector("#warehouseEntryDetailModal"),
  warehouseEntryDetailMeta: document.querySelector("#warehouseEntryDetailMeta"),
  warehouseEntryDetailItems: document.querySelector("#warehouseEntryDetailItems"),
  warehouseEntryDetailTotals: document.querySelector("#warehouseEntryDetailTotals"),
  printWarehouseEntryDetail: document.querySelector("#printWarehouseEntryDetail"),
  closeWarehouseEntryDetail: document.querySelector("#closeWarehouseEntryDetail"),
  shiftDetailModal: document.querySelector("#shiftDetailModal"),
  shiftDetailMeta: document.querySelector("#shiftDetailMeta"),
  shiftDetailItems: document.querySelector("#shiftDetailItems"),
  shiftDetailTotals: document.querySelector("#shiftDetailTotals"),
  printShiftDetail: document.querySelector("#printShiftDetail"),
  closeShiftDetail: document.querySelector("#closeShiftDetail"),
  shiftXReportModal: document.querySelector("#shiftXReportModal"),
  shiftXReportMeta: document.querySelector("#shiftXReportMeta"),
  shiftXReportItems: document.querySelector("#shiftXReportItems"),
  shiftXReportTotals: document.querySelector("#shiftXReportTotals"),
  printShiftXReport: document.querySelector("#printShiftXReport"),
  closeShiftXReport: document.querySelector("#closeShiftXReport"),
  expenseReportRangeModal: document.querySelector("#expenseReportRangeModal"),
  expenseReportRangeForm: document.querySelector("#expenseReportRangeForm"),
  expenseReportStart: document.querySelector("#expenseReportStart"),
  expenseReportEnd: document.querySelector("#expenseReportEnd"),
  expenseReportConcept: document.querySelector("#expenseReportConcept"),
  expenseReportRangeMessage: document.querySelector("#expenseReportRangeMessage"),
  closeExpenseReportRange: document.querySelector("#closeExpenseReportRange"),
  expenseReportDetailModal: document.querySelector("#expenseReportDetailModal"),
  expenseReportMeta: document.querySelector("#expenseReportMeta"),
  expenseReportItems: document.querySelector("#expenseReportItems"),
  expenseReportTotal: document.querySelector("#expenseReportTotal"),
  printExpenseReport: document.querySelector("#printExpenseReport"),
  closeExpenseReportDetail: document.querySelector("#closeExpenseReportDetail"),
  salesHistoryReportRangeModal: document.querySelector("#salesHistoryReportRangeModal"),
  salesHistoryReportRangeForm: document.querySelector("#salesHistoryReportRangeForm"),
  salesHistoryReportMode: document.querySelector("#salesHistoryReportMode"),
  salesHistoryFolioFields: document.querySelector("#salesHistoryFolioFields"),
  salesHistoryFolioStart: document.querySelector("#salesHistoryFolioStart"),
  salesHistoryFolioEnd: document.querySelector("#salesHistoryFolioEnd"),
  salesHistoryDateFields: document.querySelector("#salesHistoryDateFields"),
  salesHistoryDateStart: document.querySelector("#salesHistoryDateStart"),
  salesHistoryDateEnd: document.querySelector("#salesHistoryDateEnd"),
  salesHistoryReportRangeMessage: document.querySelector("#salesHistoryReportRangeMessage"),
  closeSalesHistoryReportRange: document.querySelector("#closeSalesHistoryReportRange"),
  salesHistoryReportDetailModal: document.querySelector("#salesHistoryReportDetailModal"),
  salesHistoryReportMeta: document.querySelector("#salesHistoryReportMeta"),
  salesHistoryReportItems: document.querySelector("#salesHistoryReportItems"),
  salesHistoryReportTotal: document.querySelector("#salesHistoryReportTotal"),
  printSalesHistoryReport: document.querySelector("#printSalesHistoryReport"),
  closeSalesHistoryReportDetail: document.querySelector("#closeSalesHistoryReportDetail"),
  cxcReportModal: document.querySelector("#cxcReportModal"),
  cxcReportMeta: document.querySelector("#cxcReportMeta"),
  cxcReportItems: document.querySelector("#cxcReportItems"),
  cxcReportTotal: document.querySelector("#cxcReportTotal"),
  printCxcReport: document.querySelector("#printCxcReport"),
  closeCxcReport: document.querySelector("#closeCxcReport"),
  resultsReportModal: document.querySelector("#resultsReportModal"),
  resultsReportMeta: document.querySelector("#resultsReportMeta"),
  resultsReportItems: document.querySelector("#resultsReportItems"),
  resultsReportTotals: document.querySelector("#resultsReportTotals"),
  printResultsReport: document.querySelector("#printResultsReport"),
  closeResultsReport: document.querySelector("#closeResultsReport"),
  stockReportModal: document.querySelector("#stockReportModal"),
  stockReportMeta: document.querySelector("#stockReportMeta"),
  stockReportItems: document.querySelector("#stockReportItems"),
  stockReportTotal: document.querySelector("#stockReportTotal"),
  printStockReport: document.querySelector("#printStockReport"),
  closeStockReport: document.querySelector("#closeStockReport"),
  actionConfirmModal: document.querySelector("#actionConfirmModal"),
  actionConfirmTitle: document.querySelector("#actionConfirmTitle"),
  actionConfirmMessage: document.querySelector("#actionConfirmMessage"),
  actionConfirmAccept: document.querySelector("#actionConfirmAccept"),
  actionConfirmCancel: document.querySelector("#actionConfirmCancel"),
  shiftPasswordModal: document.querySelector("#shiftPasswordModal"),
  shiftPasswordForm: document.querySelector("#shiftPasswordForm"),
  shiftPasswordTitle: document.querySelector("#shiftPasswordTitle"),
  shiftPasswordMessage: document.querySelector("#shiftPasswordMessage"),
  shiftPasswordInput: document.querySelector("#shiftPasswordInput"),
  shiftPasswordError: document.querySelector("#shiftPasswordError"),
  shiftPasswordSubmit: document.querySelector("#shiftPasswordSubmit"),
  cancelShiftPassword: document.querySelector("#cancelShiftPassword"),
  changePasswordModal: document.querySelector("#changePasswordModal"),
  changePasswordForm: document.querySelector("#changePasswordForm"),
  changePasswordUser: document.querySelector("#changePasswordUser"),
  changePasswordCurrent: document.querySelector("#changePasswordCurrent"),
  changePasswordNew: document.querySelector("#changePasswordNew"),
  changePasswordConfirm: document.querySelector("#changePasswordConfirm"),
  changePasswordMessage: document.querySelector("#changePasswordMessage"),
  cancelChangePassword: document.querySelector("#cancelChangePassword"),
  userForm: document.querySelector("#userForm"),
  userFormMessage: document.querySelector("#userFormMessage"),
  userList: document.querySelector("#userList"),
  productionContactForm: document.querySelector("#productionContactForm"),
  productionContactMessage: document.querySelector("#productionContactMessage"),
  productionContactList: document.querySelector("#productionContactList"),
};

let actionConfirmResolver = null;
let activeUserPasswordResolver = null;

function confirmAction({ action = "Guardar", title = "Confirmar acción", message = "¿Deseas continuar?" } = {}) {
  if (!els.actionConfirmModal) return Promise.resolve(window.confirm(message));
  if (actionConfirmResolver) actionConfirmResolver(false);
  els.actionConfirmTitle.textContent = title;
  els.actionConfirmMessage.textContent = message;
  els.actionConfirmAccept.textContent = action;
  els.actionConfirmAccept.classList.toggle("danger-button", action === "Eliminar");
  els.actionConfirmModal.classList.remove("hidden");
  els.actionConfirmAccept.focus();
  return new Promise((resolve) => {
    actionConfirmResolver = resolve;
  });
}

function finishActionConfirmation(accepted) {
  if (!actionConfirmResolver) return;
  const resolve = actionConfirmResolver;
  actionConfirmResolver = null;
  els.actionConfirmModal.classList.add("hidden");
  resolve(accepted);
}

function loadState() {
  const syncedState = posInitialState();
  if (syncedState) return normalizeLoadedState(syncedState);
  const saved = localStorage.getItem(storeKey);
  const parsed = saved ? JSON.parse(saved) : cloneData(initialState);
  return normalizeLoadedState(parsed);
}

function normalizeLoadedState(parsed) {
  parsed = parsed ? cloneData(parsed) : cloneData(initialState);
  parsed.products = (parsed.products || []).map(normalizeProduct);
  parsed.sales = (parsed.sales || []).map((sale) => ({
    ...sale,
    payments: {
      ...(sale.payments || {}),
      balanceCancellations: cxcBalanceCancellationHistory(sale),
    },
    orderDesign: Boolean(sale.orderDesign),
    orderPrinted: Boolean(sale.orderPrinted),
    orderInProduction: Boolean(sale.orderInProduction),
    orderCompleted: Boolean(sale.orderCompleted),
    orderCompletedAt: sale.orderCompletedAt || "",
  }));
  parsed.cancelledSales = Array.isArray(parsed.cancelledSales) ? parsed.cancelledSales : [];
  parsed.quotes = normalizeQuoteFolios(parsed.quotes || []);
  parsed.nextQuoteFolio = Math.max(Number(parsed.nextQuoteFolio) || 1, highestQuoteFolio(parsed.quotes) + 1);
  parsed.expenses = parsed.expenses || [];
  parsed.expenseConcepts = normalizeExpenseConcepts(parsed.expenseConcepts || []);
  parsed.customers = (parsed.customers || []).map(normalizeCustomer);
  parsed.suppliers = (parsed.suppliers || []).map(normalizeSupplier);
  parsed.tasks = (parsed.tasks || []).map(normalizeTask);
  parsed.users = Array.isArray(parsed.users) ? parsed.users : parsed.users ? [parsed.users] : [];
  parsed.productionContacts = Array.isArray(parsed.productionContacts) ? parsed.productionContacts : [];
  parsed.activeUserId = parsed.activeUserId || "";
  parsed.warehouseEntries = parsed.warehouseEntries || [];
  parsed.shiftReports = parsed.shiftReports || [];
  parsed.warehouseLogoData = parsed.warehouseLogoData || "";
  parsed.shift = parsed.shift || null;
  return parsed;
}

function cacheLocalState(snapshot = state) {
  const serialized = JSON.stringify(snapshot);
  localStorage.setItem(storeKey, serialized);
  lastLocalState = serialized;
}

function saveState() {
  try {
    if (supabaseRemoteEnabled()) {
      posSaveLocally(state);
      posSaveError("");
    } else cacheLocalState();
    return true;
  } catch (error) {
    if (supabaseRemoteEnabled()) {
      if (posBaseline) state = cloneData(posBaseline);
      const message = error.name === "QuotaExceededError"
        ? "El almacenamiento está lleno. Esta operación no se guardó. Conserva los datos locales pendientes."
        : error.message || "La operación no se pudo guardar en este navegador.";
      posSaveError(message);
    } else {
      showProductMessage("No se pudo guardar en el navegador.", true);
    }
    return false;
  }
}

function supabaseRemoteEnabled() {
  return Boolean(supabaseRemote.url && supabaseRemote.key && supabaseRemote.table && supabaseRemote.rowId);
}

function supabaseHeaders(extra = {}) {
  return {
    apikey: supabaseRemote.key,
    Authorization: `Bearer ${supabaseRemote.key}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

function uid() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizeVariantGroups(product) {
  if (Array.isArray(product.variantGroups)) {
    return product.variantGroups
      .map((group) => ({
        id: group.id || uid(),
        name: String(group.name || "").trim(),
        options: Array.isArray(group.options) ? group.options.map((option) => String(option).trim()).filter(Boolean) : [],
      }))
      .filter((group) => group.name && group.options.length);
  }

  if (Array.isArray(product.variants) && product.variants.length) {
    return [{ id: uid(), name: "Variante", options: product.variants.map(String).filter(Boolean) }];
  }

  return [];
}

function comboKeyFromSelections(selections) {
  return Object.entries(selections || {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `${name}:${value}`)
    .join("|");
}

function makeVariantCombinations(groups) {
  if (!groups.length) return [];

  return groups.reduce(
    (combinations, group) =>
      combinations.flatMap((combination) =>
        group.options.map((option) => ({
          ...combination,
          [group.name]: option,
        })),
      ),
    [{}],
  );
}

function makeDefaultSku(baseSku, selections, index) {
  const suffix = Object.values(selections)
    .map((value) => String(value).replace(/\s+/g, "").toUpperCase())
    .join("-");
  return `${baseSku || "SKU"}-${suffix || index + 1}`;
}

function normalizeVariantItems(product, groups) {
  if (Array.isArray(product.variantItems) && product.variantItems.length) {
    return product.variantItems.map((item, index) => ({
      id: item.id || uid(),
      key: item.key || comboKeyFromSelections(item.selections),
      selections: item.selections || {},
      sku: String(item.sku || makeDefaultSku(product.sku, item.selections || {}, index)).trim(),
      stock: item.stock === null || item.stock === "" || item.stock === undefined ? null : Number(item.stock),
    }));
  }

  return makeVariantCombinations(groups).map((selections, index) => ({
    id: uid(),
    key: comboKeyFromSelections(selections),
    selections,
    sku: makeDefaultSku(product.sku, selections, index),
    stock: product.stock === null || product.stock === "" || product.stock === undefined ? null : Number(product.stock),
  }));
}

function normalizePriceTiers(priceTiers) {
  const tiersByMinimum = new Map();
  (Array.isArray(priceTiers) ? priceTiers : []).forEach((tier) => {
    const minQty = Math.floor(Number(tier?.minQty ?? tier?.minimum ?? tier?.from));
    const price = Math.round(Number(tier?.price) * 100) / 100;
    if (!Number.isFinite(minQty) || minQty < 2 || !Number.isFinite(price) || price <= 0) return;
    tiersByMinimum.set(minQty, {
      id: tier.id || uid(),
      minQty,
      price,
    });
  });
  return [...tiersByMinimum.values()].sort((a, b) => a.minQty - b.minQty);
}

function productUnitPriceForQuantity(product, qty) {
  const quantity = Math.max(1, Math.floor(Number(qty) || 1));
  return normalizePriceTiers(product?.priceTiers).reduce(
    (price, tier) => (quantity >= tier.minQty ? tier.price : price),
    Number(product?.price) || 0,
  );
}

function productPriceTierForQuantity(product, qty) {
  const quantity = Math.max(1, Math.floor(Number(qty) || 1));
  return normalizePriceTiers(product?.priceTiers)
    .filter((tier) => quantity >= tier.minQty)
    .at(-1) || null;
}

function normalizeProduct(product) {
  const stockIsEmpty = product.stock === null || product.stock === "" || product.stock === undefined;
  const variantGroups = normalizeVariantGroups(product);
  const itemType = product.itemType === "service" || product.type === "service" ? "service" : "product";
  const normalizedVariantItems = normalizeVariantItems(product, variantGroups).map((item) => ({
    ...item,
    stock: itemType === "service" ? null : item.stock === null ? 0 : item.stock,
  }));
  return {
    ...product,
    itemType,
    variantGroups,
    variantItems: normalizedVariantItems,
    variants: undefined,
    imageData: product.imageData || "",
    cost: Number.isFinite(Number(product.cost)) ? Number(product.cost) : 0,
    price: Number.isFinite(Number(product.price)) ? Number(product.price) : 0,
    priceTiers: normalizePriceTiers(product.priceTiers),
    stock: itemType === "service" ? null : stockIsEmpty ? 0 : Number(product.stock),
  };
}

function normalizeCustomer(customer) {
  const notes = Array.isArray(customer.notes)
    ? customer.notes
    : String(customer.notes || "")
        .split(/\r?\n/)
        .map((note) => note.trim())
        .filter(Boolean);

  return {
    id: customer.id || uid(),
    name: String(customer.name || "").trim(),
    phone: String(customer.phone || "").trim(),
    email: String(customer.email || "").trim(),
    address: String(customer.address || "").trim(),
    notes,
    pending: Number.isFinite(Number(customer.pending)) ? Number(customer.pending) : 0,
    createdAt: customer.createdAt || new Date().toISOString(),
    updatedAt: customer.updatedAt || customer.createdAt || new Date().toISOString(),
  };
}

function normalizeSupplier(supplier) {
  return {
    id: supplier.id || uid(),
    name: String(supplier.name || "").trim(),
    phone: String(supplier.phone || "").trim(),
    email: String(supplier.email || "").trim(),
    address: String(supplier.address || "").trim(),
    observations: String(supplier.observations || "").trim(),
    createdAt: supplier.createdAt || new Date().toISOString(),
    updatedAt: supplier.updatedAt || supplier.createdAt || new Date().toISOString(),
  };
}

function normalizeTask(task) {
  return {
    id: task.id || uid(),
    description: String(task.description || "").trim(),
    responsible: String(task.responsible || "").trim(),
    dueDate: String(task.dueDate || "").slice(0, 10),
    urgent: Boolean(task.urgent),
    createdAt: task.createdAt || new Date().toISOString(),
  };
}

const imageOptimizationDefaults = {
  maxWidth: 720,
  maxHeight: 720,
  quality: 0.78,
  minQuality: 0.48,
  maxBytes: 180 * 1024,
  mimeType: "image/webp",
};

function dataUrlBytes(dataUrl) {
  return Math.ceil((String(dataUrl || "").length * 3) / 4);
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    if (!file || !file.size) {
      resolve("");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function canvasToDataUrl(canvas, mimeType, quality) {
  try {
    return canvas.toDataURL(mimeType, quality);
  } catch (error) {
    return "";
  }
}

async function optimizeImageDataUrl(originalDataUrl, options = {}) {
  const settings = { ...imageOptimizationDefaults, ...options };
  if (!originalDataUrl) return "";

  const image = await loadImageElement(originalDataUrl);
  if (!image?.naturalWidth || !image?.naturalHeight) {
    return dataUrlBytes(originalDataUrl) <= settings.maxBytes ? originalDataUrl : "";
  }

  const scale = Math.min(1, settings.maxWidth / image.naturalWidth, settings.maxHeight / image.naturalHeight);
  let width = Math.max(1, Math.round(image.naturalWidth * scale));
  let height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return dataUrlBytes(originalDataUrl) <= settings.maxBytes ? originalDataUrl : "";

  let quality = settings.quality;
  let bestDataUrl = "";
  for (let attempt = 0; attempt < 8; attempt += 1) {
    canvas.width = width;
    canvas.height = height;
    context.clearRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const dataUrl = canvasToDataUrl(canvas, settings.mimeType, quality) || canvasToDataUrl(canvas, "image/jpeg", quality);
    if (dataUrl) bestDataUrl = dataUrl;
    if (dataUrl && dataUrlBytes(dataUrl) <= settings.maxBytes) return dataUrl;

    if (quality > settings.minQuality) {
      quality = Math.max(settings.minQuality, quality - 0.1);
    } else {
      width = Math.max(1, Math.round(width * 0.82));
      height = Math.max(1, Math.round(height * 0.82));
    }
  }

  return bestDataUrl || (dataUrlBytes(originalDataUrl) <= settings.maxBytes ? originalDataUrl : "");
}

async function readImage(file, options = {}) {
  if (!file || !file.size) return "";
  if (!String(file.type || "").startsWith("image/")) return "";

  const originalDataUrl = await fileToDataUrl(file);
  return optimizeImageDataUrl(originalDataUrl, options);
}

async function optimizeStoredImages() {
  let changed = false;
  if (state.warehouseLogoData && dataUrlBytes(state.warehouseLogoData) > 220 * 1024) {
    const optimizedLogo = await optimizeImageDataUrl(state.warehouseLogoData, { maxWidth: 900, maxHeight: 420, quality: 0.82, maxBytes: 220 * 1024 });
    if (optimizedLogo && optimizedLogo.length < state.warehouseLogoData.length) {
      state.warehouseLogoData = optimizedLogo;
      changed = true;
    }
  }

  for (const product of state.products) {
    if (!product.imageData || dataUrlBytes(product.imageData) <= 160 * 1024) continue;
    const optimizedImage = await optimizeImageDataUrl(product.imageData, { maxWidth: 720, maxHeight: 720, quality: 0.76, maxBytes: 160 * 1024 });
    if (optimizedImage && optimizedImage.length < product.imageData.length) {
      product.imageData = optimizedImage;
      changed = true;
    }
  }

  if (changed) {
    saveState();
    renderWarehouseLogo();
    renderInventory();
    renderSaleProducts();
  }
}

function localDateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function today() {
  return localDateKey(new Date());
}

function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("es-MX", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function dateOnly(value) {
  if (!value) return null;
  const dateText = String(value).slice(0, 10);
  const [year, month, day] = dateText.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function formatDateOnly(value) {
  const date = dateOnly(value);
  return date ? date.toLocaleDateString("es-MX") : "Sin fecha";
}

function isUrgentOrder(sale) {
  if (sale.orderCompleted || !sale.deliveryDate) return false;
  const deliveryDate = dateOnly(sale.deliveryDate);
  const currentDate = dateOnly(today());
  if (!deliveryDate || !currentDate) return false;
  const dayMs = 24 * 60 * 60 * 1000;
  const daysUntilDelivery = Math.ceil((deliveryDate - currentDate) / dayMs);
  return daysUntilDelivery <= 4;
}

function showProductMessage(message, isError = false) {
  if (!els.productFormMessage) return;
  els.productFormMessage.textContent = message;
  els.productFormMessage.classList.toggle("error", isError);
}

function clearProductMessage() {
  showProductMessage("");
}

function showWarehouseMessage(message, isError = false) {
  if (!els.warehouseMessage) return;
  els.warehouseMessage.textContent = message;
  els.warehouseMessage.classList.toggle("error", isError);
}

function showCustomerMessage(message, isError = false) {
  if (!els.customerFormMessage) return;
  els.customerFormMessage.textContent = message;
  els.customerFormMessage.classList.toggle("error", isError);
}

function showSupplierMessage(message, isError = false) {
  if (!els.supplierFormMessage) return;
  els.supplierFormMessage.textContent = message;
  els.supplierFormMessage.classList.toggle("error", isError);
}

function showUserMessage(message, isError = false) {
  if (!els.userFormMessage) return;
  els.userFormMessage.textContent = message;
  els.userFormMessage.classList.toggle("error", isError);
}

function showTaskMessage(message, isError = false) {
  if (!els.taskFormMessage) return;
  els.taskFormMessage.textContent = message;
  els.taskFormMessage.classList.toggle("error", isError);
}

function showSaleCustomerMessage(message, isError = false) {
  if (!els.saleCustomerMessage) return;
  els.saleCustomerMessage.textContent = message;
  els.saleCustomerMessage.classList.toggle("error", isError);
}

function showLoginMessage(message, isError = false) {
  if (!els.loginMessage) return;
  els.loginMessage.textContent = message;
  els.loginMessage.classList.toggle("error", isError);
}

function showLoginScreen(message = "") {
  document.body.classList.add("login-required");
  renderWarehouseLogo();
  const hasUsers = state.users.length > 0;
  const needsAccounts = !hasUsers && !usePosStaffSession();
  if (els.loginButton) els.loginButton.textContent = needsAccounts ? "Crear primer usuario" : "Iniciar sesion";
  if (els.loginUser) els.loginUser.disabled = needsAccounts;
  if (els.loginPassword) els.loginPassword.disabled = needsAccounts;
  showLoginMessage(message || (needsAccounts ? "Aun no hay usuarios. Entra para crear el primer gerente." : ""));
}

function hideLoginScreen() {
  document.body.classList.remove("login-required");
  showLoginMessage("");
  els.loginForm?.reset();
}

function findLoginUser(username, password) {
  const cleanUser = String(username || "").trim().toLowerCase();
  const cleanPassword = String(password || "").trim();
  return state.users.find((user) => String(user.name || "").trim().toLowerCase() === cleanUser && String(user.password || "") === cleanPassword);
}

function activeUser() {
  return state.users.find((user) => user.id === state.activeUserId) || null;
}

function activeUserPasswordMatches(user, password) {
  if (!user?.password) return false;
  return String(user.password) === String(password ?? "").trim();
}

function passwordChangeError(user, currentPassword, newPassword, confirmation) {
  const current = String(currentPassword ?? "").trim();
  const next = String(newPassword ?? "").trim();
  const repeated = String(confirmation ?? "").trim();
  if (!activeUserPasswordMatches(user, current)) return "La contraseña anterior es incorrecta.";
  if (next.length < 4) return "La contraseña nueva debe tener al menos 4 caracteres.";
  if (next !== repeated) return "La contraseña nueva y su confirmación no coinciden.";
  if (next === current) return "La contraseña nueva debe ser diferente a la anterior.";
  return "";
}

function requireActiveUserPassword(action = "continuar") {
  const user = activeUser();
  if (!user) {
    if (state.users.length === 0) return true;
    alert("No hay una sesión de usuario activa.");
    return false;
  }
  if (!usePosStaffSession() && !user.password) {
    alert(`El usuario ${user.name} no tiene una clave registrada.`);
    return false;
  }
  els.shiftPasswordTitle.textContent = `Clave para ${action}`;
  els.shiftPasswordSubmit.textContent = action === "cerrar turno" ? "Confirmar cierre" : "Confirmar";
  els.shiftPasswordMessage.textContent = `Usuario activo: ${user.name}. Captura su clave para ${action}.`;
  els.shiftPasswordInput.value = "";
  els.shiftPasswordError.textContent = "";
  els.shiftPasswordError.classList.remove("error");
  els.shiftPasswordModal.classList.remove("hidden");
  return new Promise((resolve) => {
    activeUserPasswordResolver = { resolve, userId: user.id };
  });
}

async function finishActiveUserPassword(accepted) {
  if (!activeUserPasswordResolver) return;
  if (!accepted) {
    const { resolve } = activeUserPasswordResolver;
    activeUserPasswordResolver = null;
    els.shiftPasswordModal.classList.add("hidden");
    els.shiftPasswordForm.reset();
    resolve(false);
    return;
  }
  const request = activeUserPasswordResolver;
  const user = state.users.find((entry) => entry.id === request.userId);
  let valid;
  try {
    valid = usePosStaffSession()
      ? activeUser()?.id === user?.id && await posVerifyStaffPassword(els.shiftPasswordInput.value)
      : activeUserPasswordMatches(user, els.shiftPasswordInput.value);
  } catch (error) {
    if (activeUserPasswordResolver === request) els.shiftPasswordError.textContent = error.message;
    return;
  }
  if (activeUserPasswordResolver !== request) return;
  if (!valid) {
    els.shiftPasswordError.textContent = "La clave del usuario activo es incorrecta.";
    els.shiftPasswordError.classList.add("error");
    els.shiftPasswordInput.value = "";
    return;
  }
  const { resolve } = activeUserPasswordResolver;
  activeUserPasswordResolver = null;
  els.shiftPasswordModal.classList.add("hidden");
  els.shiftPasswordForm.reset();
  resolve(true);
}

function isSellerMode() {
  return activeUser()?.role === "seller";
}

function isManagerMode() {
  return activeUser()?.role === "manager";
}

function managerPasswordRequired() {
  return state.users.some((user) => user.role === "manager" && (usePosStaffSession() || user.password));
}

async function requireManagerPassword(action = "continuar") {
  if (!managerPasswordRequired()) {
    if (isSellerMode()) {
      alert("Se requiere un gerente registrado para esta accion.");
      return false;
    }
    return true;
  }
  const password = prompt(`Clave de gerente para ${action}:`);
  if (password === null) return false;
  let valid;
  try {
    valid = usePosStaffSession()
      ? await posVerifyStaffPassword(password, true)
      : state.users.some((user) => user.role === "manager" && user.password === password);
  } catch (error) {
    alert(error.message);
    return false;
  }
  if (!valid) alert("Clave de gerente incorrecta.");
  return valid;
}

function canOpenView(viewId) {
  return !isSellerMode() || !sellerBlockedViews.includes(viewId);
}

function canOpenReport(reportType) {
  return !isSellerMode() || sellerAllowedReports.includes(reportType);
}

function firstAllowedReportType() {
  return ["shifts", "today-sales", "sales-history", "cxc", "stock"].find(canOpenReport) || "shifts";
}

function setActiveReportType(reportType) {
  activeReportType = canOpenReport(reportType) ? reportType : firstAllowedReportType();
}

function canUseWarehouseIngress() {
  return !isSellerMode();
}

function updateActiveUserBadge() {
  if (!els.activeUserBadge) return;
  const user = activeUser();
  els.activeUserBadge.textContent = user ? `${user.name} | ${user.role === "manager" ? "Gerente" : "Vendedor"}` : "";
  els.logoutButton?.classList.toggle("hidden", !user);
}

function setInventoryMode(mode) {
  if (mode === "warehouse" && !canUseWarehouseIngress()) {
    alert("Los vendedores no tienen acceso a ingresos a almacen.");
    return;
  }
  const isProductMode = mode === "product";
  const isWarehouseMode = mode === "warehouse";
  els.productFormPanel.classList.toggle("hidden", !isProductMode);
  els.warehousePanel.classList.toggle("hidden", !isWarehouseMode);
  els.showProductForm.classList.toggle("active-action", isProductMode);
  els.showWarehouseForm.classList.toggle("active-action", isWarehouseMode);
  if (isWarehouseMode) {
    populateWarehouseItems();
    showWarehouseMessage("");
  }
}

function productMatches(product, query) {
  const variants = product.variantGroups
    .map((group) => `${group.name} ${group.options.join(" ")}`)
    .join(" ");
  const variantSkus = (product.variantItems || []).map((item) => item.sku).join(" ");
  const text = `${product.name} ${product.sku} ${product.category} ${variants} ${variantSkus}`.toLowerCase();
  return text.includes(query.trim().toLowerCase());
}

function productImage(product) {
  if (product.imageData) {
    return `<img class="product-thumb" src="${product.imageData}" alt="${escapeHtml(product.name)}" />`;
  }

  return `<div class="product-thumb placeholder" aria-hidden="true">${escapeHtml(product.name.charAt(0) || "P")}</div>`;
}

function productVariantSummary(product) {
  if (!product.variantGroups.length) return "Sin variantes";
  return product.variantGroups
    .map((group) => `${escapeHtml(group.name)}: ${group.options.map(escapeHtml).join(", ")}`)
    .join(" | ");
}

function selectionSummary(selections) {
  const entries = Object.entries(selections || {});
  return entries.length ? entries.map(([name, value]) => `${escapeHtml(name)}: ${escapeHtml(value)}`).join(" | ") : "";
}

function hasStockControl(product) {
  if (product.itemType === "service") return false;
  if (product.variantGroups.length) {
    return product.variantItems.some((item) => item.stock !== null);
  }
  return product.stock !== null;
}

function productTotalStock(product) {
  if (product.itemType === "service") return 0;
  if (product.variantGroups.length) {
    return product.variantItems.reduce((sum, item) => sum + (item.stock === null ? 0 : item.stock), 0);
  }
  return product.stock;
}

function productStockText(product) {
  if (product.itemType === "service") return "servicio sin stock";
  return hasStockControl(product) ? `${productTotalStock(product)} en stock` : "sin control de stock";
}

function productKindText(product) {
  return product.itemType === "service" ? "Servicio" : "Producto";
}

function variantCartKey(product, selections = {}) {
  const item = findVariantItem(product, selections);
  return `${product.id}|${item ? item.id : comboKeyFromSelections(selections)}`;
}

function findVariantItem(product, selections = {}) {
  const key = comboKeyFromSelections(selections);
  return (product.variantItems || []).find((item) => item.key === key);
}

function inventoryRows() {
  return state.products.flatMap((product) => {
    if (!product.variantGroups.length) {
      return [
        {
          product,
          variantItem: null,
          sku: product.sku,
          variantText: "Sin variantes",
          itemType: product.itemType || "product",
          stock: product.stock,
        },
      ];
    }

    return product.variantItems.map((variantItem) => ({
      product,
      variantItem,
      sku: variantItem.sku,
      variantText: selectionSummary(variantItem.selections),
      itemType: product.itemType || "product",
      stock: variantItem.stock,
    }));
  });
}

function stockInventoryRows() {
  return inventoryRows().filter((row) => row.product.itemType !== "service");
}

function inventoryRowMatches(row, query) {
  const text = `${row.product.name} ${row.sku} ${row.product.category} ${row.variantText}`.toLowerCase();
  return text.includes(query.trim().toLowerCase());
}

function calculateInventoryTotals(rows = inventoryRows()) {
  return rows.reduce(
    (totals, row) => {
      const stock = row.stock === null ? 0 : row.stock;
      totals.cost += row.product.cost * stock;
      totals.sale += row.product.price * stock;
      return totals;
    },
    { cost: 0, sale: 0 },
  );
}

function warehouseOptionValue(row) {
  return row.variantItem ? `${row.product.id}::${row.variantItem.id}` : row.product.id;
}

function warehouseOptionLabel(row) {
  const stock = row.stock === null ? "sin stock" : `${row.stock} en stock`;
  return `${row.product.name} | ${row.variantText} | ${row.sku} | ${stock}`;
}

function warehouseItemLabel(value) {
  const row = stockInventoryRows().find((entry) => warehouseOptionValue(entry) === value);
  return row ? warehouseOptionLabel(row) : "";
}

function warehouseItemValueFromLabel(label) {
  const normalized = String(label || "").trim().toLowerCase();
  const row = stockInventoryRows().find((entry) => warehouseOptionLabel(entry).toLowerCase() === normalized);
  return row ? warehouseOptionValue(row) : "";
}

function warehouseProductSuggestions(query) {
  const normalized = String(query || "").trim().toLowerCase();
  const rows = stockInventoryRows();
  if (!normalized) return rows.slice(0, 8);
  return rows
    .map((row) => {
      const searchable = `${row.product.name} ${row.product.sku} ${row.sku} ${row.product.category} ${row.variantText}`.toLowerCase();
      const skuText = `${row.product.sku} ${row.sku}`.toLowerCase();
      return {
        row,
        score: skuText.startsWith(normalized) ? 0 : skuText.includes(normalized) ? 1 : searchable.includes(normalized) ? 2 : 99,
      };
    })
    .filter((entry) => entry.score < 99)
    .sort((a, b) => a.score - b.score || a.row.product.name.localeCompare(b.row.product.name))
    .map((entry) => entry.row)
    .slice(0, 8);
}

function renderWarehouseSuggestions(rowId, query) {
  const rowEl = els.warehouseItemsTable.querySelector(`[data-warehouse-row="${rowId}"]`);
  const list = rowEl?.querySelector("[data-warehouse-suggestions]");
  if (!list) return;
  const suggestions = warehouseProductSuggestions(query);
  if (!suggestions.length) {
    list.innerHTML = `<div class="warehouse-suggestion-empty">Sin coincidencias</div>`;
    list.classList.remove("hidden");
    return;
  }
  list.innerHTML = suggestions
    .map((row) => {
      const value = warehouseOptionValue(row);
      return `
        <button type="button" data-warehouse-suggestion="${escapeHtml(value)}">
          <strong>${escapeHtml(row.sku)} | ${escapeHtml(row.product.name)}</strong>
          <span>${escapeHtml(row.variantText)} | ${escapeHtml(row.product.category)}</span>
        </button>
      `;
    })
    .join("");
  list.classList.remove("hidden");
}

function selectWarehouseSuggestion(rowEl, itemValue) {
  const input = rowEl.querySelector("[data-warehouse-product]");
  const costInput = rowEl.querySelector("[data-warehouse-cost]");
  const list = rowEl.querySelector("[data-warehouse-suggestions]");
  if (input) input.value = warehouseItemLabel(itemValue);
  if (costInput) costInput.value = warehouseDefaultCost(itemValue);
  if (list) list.classList.add("hidden");
  syncWarehouseRowsFromInputs();
}

function populateWarehouseItems() {
  if (!els.warehouseItemsTable) return;
  renderWarehouseLogo();
  if (els.warehouseFormFolio) els.warehouseFormFolio.textContent = String(nextWarehouseFolio()).padStart(4, "0");
  if (els.warehouseFormDate) els.warehouseFormDate.textContent = new Date().toLocaleDateString("es-MX");
  const rows = stockInventoryRows();
  if (els.warehouseProductOptions) {
    els.warehouseProductOptions.innerHTML = rows
      .map((row) => `<option value="${escapeHtml(warehouseOptionLabel(row))}" data-value="${escapeHtml(warehouseOptionValue(row))}"></option>`)
      .join("");
  }

  const currentSupplier = els.warehouseSupplierSelect?.value || "";
  if (els.warehouseSupplierSelect) {
    els.warehouseSupplierSelect.innerHTML = state.suppliers.length
      ? `<option value="">Selecciona proveedor</option>${state.suppliers
          .map((supplier) => `<option value="${escapeHtml(supplier.id)}">${escapeHtml(supplier.name)}</option>`)
          .join("")}`
      : `<option value="">Da de alta un proveedor primero</option>`;
    els.warehouseSupplierSelect.disabled = state.suppliers.length === 0;
    if ([...els.warehouseSupplierSelect.options].some((option) => option.value === currentSupplier)) {
      els.warehouseSupplierSelect.value = currentSupplier;
    }
  }

  if (!warehouseRows.length) {
    warehouseRows = [{ id: uid(), item: "", itemLabel: "", quantity: 1, cost: "" }];
  }

  els.warehouseItemsTable.innerHTML = warehouseRows
    .map(
      (row) => `
        <tr data-warehouse-row="${row.id}">
          <td>
            <div class="warehouse-product-search">
              <input data-warehouse-product list="warehouseProductOptions" value="${escapeHtml(row.itemLabel || warehouseItemLabel(row.item))}" placeholder="Buscar producto por nombre o SKU" ${rows.length ? "" : "disabled"} autocomplete="off" />
              <div class="warehouse-suggestions hidden" data-warehouse-suggestions></div>
            </div>
          </td>
          <td><input data-warehouse-quantity type="number" min="1" step="1" value="${escapeHtml(row.quantity)}" /></td>
          <td><input data-warehouse-cost type="number" min="0" step="0.01" value="${escapeHtml(row.cost)}" placeholder="Costo" /></td>
          <td><button class="small-button danger-button" type="button" data-remove-warehouse-row="${row.id}">Eliminar</button></td>
        </tr>
      `,
    )
    .join("");

  updateWarehouseEntryTotals();
}

function nextWarehouseFolio() {
  return state.warehouseEntries.reduce((highest, entry) => Math.max(highest, Number(entry.folio) || 0), 0) + 1;
}

function renderWarehouseLogo() {
  const hasLogo = Boolean(state.warehouseLogoData);
  const logoHtml = hasLogo ? `<img src="${state.warehouseLogoData}" alt="Logotipo de empresa" />` : "Logotipo";

  if (els.brandLogoPreview) {
    els.brandLogoPreview.innerHTML = hasLogo ? logoHtml : "P";
    els.brandLogoPreview.classList.toggle("has-logo", hasLogo);
  }

  if (els.loginCompanyLogo) {
    els.loginCompanyLogo.innerHTML = hasLogo ? logoHtml : "P";
    els.loginCompanyLogo.classList.toggle("has-logo", hasLogo);
  }

  document.querySelectorAll(".report-logo-box, .receipt-logo-box").forEach((box) => {
    box.innerHTML = logoHtml;
    box.classList.toggle("has-logo", hasLogo);
  });

  document.querySelectorAll(".warehouse-report-brand .brand-mark").forEach((box) => {
    box.innerHTML = hasLogo ? logoHtml : "P";
    box.classList.toggle("has-logo", hasLogo);
  });

}

function populateSaleCustomers() {
  if (!els.saleCustomerSelect) return;
  const currentValue = els.saleCustomerSelect.value || currentSaleCustomerId;
  els.saleCustomerSelect.innerHTML = `
    <option value="">Cliente general</option>
    ${state.customers
      .map((customer) => `<option value="${escapeHtml(customer.id)}">${escapeHtml(customer.name)}${customer.phone ? ` | ${escapeHtml(customer.phone)}` : ""}</option>`)
      .join("")}
  `;

  if ([...els.saleCustomerSelect.options].some((option) => option.value === currentValue)) {
    els.saleCustomerSelect.value = currentValue;
    currentSaleCustomerId = currentValue;
  }
}

function renderShift() {
  if (!els.shiftStatus) return;
  if (!state.shift?.startedAt) {
    els.shiftStatus.textContent = "Sin turno iniciado.";
    els.startShift.textContent = "Inicio de turno";
    els.reportX?.classList.add("hidden");
    return;
  }
  els.shiftStatus.textContent = `Turno iniciado: ${formatDateTime(state.shift.startedAt)}`;
  els.startShift.textContent = "Cerrar turno";
  els.reportX?.classList.remove("hidden");
}

function customerMatches(customer, query) {
  const text = `${customer.name} ${customer.phone} ${customer.email} ${customer.address} ${customer.notes.join(" ")}`.toLowerCase();
  return text.includes(query.trim().toLowerCase());
}

function saleBalance(sale) {
  return Number(sale.payments?.balance) || 0;
}

function customerSales(customerId) {
  return state.sales
    .filter((sale) => sale.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function customerPendingFromSales(customerId) {
  return customerSales(customerId).reduce((sum, sale) => sum + saleBalance(sale), 0);
}

function syncCustomerPending(customerId) {
  const customer = state.customers.find((entry) => entry.id === customerId);
  if (!customer) return;
  customer.pending = customerPendingFromSales(customerId);
  customer.updatedAt = new Date().toISOString();
}

function customerHistoryList(customer) {
  const sales = customerSales(customer.id);
  if (!sales.length) {
    return `<p class="empty-note">Sin notas registradas.</p>`;
  }

  return `
    <div class="customer-note-list">
      ${sales
        .map((sale) => {
          const globalIndex = state.sales.findIndex((entry) => entry.id === sale.id);
          const balance = saleBalance(sale);
          return `
            <article class="customer-note-row">
              <div class="customer-note-data">
                <strong>Folio ${saleFolio(sale, globalIndex)}</strong>
                <strong>Fecha ${formatDateTime(sale.createdAt)}</strong>
                <strong>Monto ${money.format(sale.total)}</strong>
                <strong>Saldo ${money.format(balance)}</strong>
              </div>
              ${
                balance > 0
                  ? `<button class="small-button" type="button" data-liquidate-sale="${sale.id}">Liquidar nota</button>`
                  : `<span class="paid-note">Liquidada</span>`
              }
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderCustomers() {
  if (!els.customerList) return;
  const query = els.customerSearch.value || "";
  const customers = state.customers.filter((customer) => customerMatches(customer, query));

  if (!customers.length) {
    els.customerList.innerHTML = `<div class="cart-list empty">No hay clientes registrados.</div>`;
    return;
  }

  els.customerList.innerHTML = customers
    .map(
      (customer) => `
        <article class="customer-card">
          <div class="customer-row">
            <div>
              <strong>${escapeHtml(customer.name)}</strong>
              <span class="meta customer-phone">${escapeHtml(customer.phone || "Sin celular")}</span>
            </div>
            <span class="customer-email">${escapeHtml(customer.email || "Sin correo")}</span>
            <div class="customer-balance">
              ${customer.pending > 0 ? `<span>Total adeudado: ${money.format(customer.pending)}</span>` : `<span>Sin adeudo</span>`}
            </div>
            <button class="small-button" type="button" data-toggle-history="${customer.id}">Historial</button>
            <button class="small-button" type="button" data-edit-customer="${customer.id}">Editar</button>
            <button class="small-button danger-button" type="button" data-delete-customer="${customer.id}">Eliminar</button>
          </div>
          <div class="customer-history ${expandedCustomerHistoryId === customer.id ? "" : "hidden"}" data-customer-history="${customer.id}">
            <span>${escapeHtml(customer.address || "Sin direccion de envio")}</span>
            ${customerHistoryList(customer)}
          </div>
        </article>
      `,
    )
    .join("");
}

function resetCustomerForm() {
  editingCustomerId = null;
  els.customerForm.reset();
  els.customerFormTitle.textContent = "Nuevo cliente";
  els.saveCustomerButton.textContent = "Guardar cliente";
  els.cancelEditCustomer.classList.add("hidden");
  showCustomerMessage("");
}

function fillCustomerForm(customer) {
  editingCustomerId = customer.id;
  els.customerForm.elements.name.value = customer.name;
  els.customerForm.elements.phone.value = customer.phone;
  els.customerForm.elements.email.value = customer.email;
  els.customerForm.elements.address.value = customer.address;
  els.customerFormTitle.textContent = "Editar cliente";
  els.saveCustomerButton.textContent = "Guardar cambios";
  els.cancelEditCustomer.classList.remove("hidden");
  showCustomerMessage("Editando cliente.");
}

function supplierMatches(supplier, query) {
  const text = `${supplier.name} ${supplier.phone} ${supplier.email} ${supplier.address} ${supplier.observations}`.toLowerCase();
  return text.includes(query.trim().toLowerCase());
}

function renderSuppliers() {
  if (!els.supplierList) return;
  const query = els.supplierSearch.value || "";
  const suppliers = state.suppliers.filter((supplier) => supplierMatches(supplier, query));

  if (!suppliers.length) {
    els.supplierList.innerHTML = `<div class="cart-list empty">No hay proveedores registrados.</div>`;
    return;
  }

  els.supplierList.innerHTML = suppliers
    .map(
      (supplier) => `
        <article class="supplier-card">
          <div class="supplier-row">
            <div>
              <strong>${escapeHtml(supplier.name)}</strong>
              <span class="meta">${escapeHtml(supplier.phone || "Sin numero de contacto")}</span>
            </div>
            <span class="supplier-email">${escapeHtml(supplier.email || "Sin correo")}</span>
            <span>${escapeHtml(supplier.address || "Sin direccion")}</span>
            <p>${escapeHtml(supplier.observations || "Sin observaciones")}</p>
            <button class="small-button" type="button" data-edit-supplier="${supplier.id}">Editar</button>
            <button class="small-button danger-button" type="button" data-delete-supplier="${supplier.id}">Eliminar</button>
          </div>
        </article>
      `,
    )
    .join("");
}

function resetSupplierForm() {
  editingSupplierId = null;
  els.supplierForm.reset();
  els.supplierFormTitle.textContent = "Nuevo proveedor";
  els.saveSupplierButton.textContent = "Guardar proveedor";
  els.cancelEditSupplier.classList.add("hidden");
  showSupplierMessage("");
}

function fillSupplierForm(supplier) {
  editingSupplierId = supplier.id;
  els.supplierForm.elements.name.value = supplier.name;
  els.supplierForm.elements.phone.value = supplier.phone;
  els.supplierForm.elements.email.value = supplier.email;
  els.supplierForm.elements.address.value = supplier.address;
  els.supplierForm.elements.observations.value = supplier.observations;
  els.supplierFormTitle.textContent = "Editar proveedor";
  els.saveSupplierButton.textContent = "Guardar cambios";
  els.cancelEditSupplier.classList.remove("hidden");
  showSupplierMessage("Editando proveedor.");
}

function render() {
  renderPriceTiers();
  renderVariantGroups();
  renderVariantCombinations();
  populateSaleCustomers();
  renderShift();
  renderSaleCategoryFilters();
  renderSaleProducts();
  renderCart();
  renderInventory();
  populateWarehouseItems();
  renderCustomers();
  renderSuppliers();
  renderExpenses();
  renderQuotes();
  renderPendingOrders();
  renderTasks();
  renderUsers();
  renderProductionContacts();
  applyAccessRules();
  updateActiveUserBadge();
  renderReports();
  renderWarehouseLogo();
}

function quoteFolioNumber(quote) {
  const folio = Math.floor(Number(quote?.folio));
  return Number.isFinite(folio) && folio > 0 ? folio : 0;
}

function normalizeQuoteFolios(quotes) {
  const normalized = Array.isArray(quotes) ? quotes : [];
  const ordered = [...normalized].sort(
    (a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")) || String(a.id || "").localeCompare(String(b.id || "")),
  );
  const used = new Set();
  let nextAvailable = ordered.reduce((max, quote) => Math.max(max, quoteFolioNumber(quote)), 0) + 1;

  ordered.forEach((quote) => {
    let folio = quoteFolioNumber(quote);
    if (!folio || used.has(folio)) {
      while (used.has(nextAvailable)) nextAvailable += 1;
      folio = nextAvailable;
      nextAvailable += 1;
    }
    quote.folio = folio;
    used.add(folio);
  });
  return normalized;
}

function highestQuoteFolio(quotes = state.quotes) {
  return (quotes || []).reduce((max, quote) => Math.max(max, quoteFolioNumber(quote)), 0);
}

function nextQuoteFolio() {
  return Math.max(Number(state.nextQuoteFolio) || 1, highestQuoteFolio() + 1);
}

function quoteFolio(quote, index = 0) {
  return String(quoteFolioNumber(quote) || index + 1).padStart(4, "0");
}

function renderQuotes() {
  if (!els.quoteList) return;
  const quotes = [...state.quotes].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  if (!quotes.length) {
    els.quoteList.innerHTML = `<div class="cart-list empty">Aun no hay cotizaciones registradas.</div>`;
    return;
  }

  els.quoteList.innerHTML = quotes
    .map((quote) => {
      const index = state.quotes.findIndex((entry) => entry.id === quote.id);
      return `
        <article class="quote-entry">
          <button class="quote-row" type="button" data-open-quote="${quote.id}">
            <span>${escapeHtml(quote.customerName || "Cliente general")}</span>
            <span>${formatDateTime(quote.createdAt)}</span>
            <strong>Folio ${quoteFolio(quote, index)}</strong>
          </button>
          <button class="small-button" type="button" data-edit-quote="${quote.id}">Editar</button>
          <button class="small-button danger-button" type="button" data-delete-quote="${quote.id}">Eliminar</button>
        </article>
      `;
    })
    .join("");
}

function isShowroomSale(sale) {
  return !sale.customerId && (!sale.customerName || sale.customerName === "Cliente general");
}

function shouldShowPendingOrder(sale) {
  if (pendingProductionAdditions(sale).length) return true;
  if (!sale.orderCompleted || !sale.orderCompletedAt) return true;
  const currentDate = dateOnly(today());
  if (!currentDate) return true;
  const dayMs = 24 * 60 * 60 * 1000;
  const completedAt = orderAdditions(sale).reduce((latest, addition) => {
    return String(addition.completedAt || "") > latest ? addition.completedAt : latest;
  }, sale.orderCompletedAt);
  const completedDate = dateOnly(completedAt);
  if (!completedDate) return true;
  return Math.floor((currentDate - completedDate) / dayMs) < 7;
}

function orderStatusText(sale) {
  if (sale.orderCompleted) return "Realizado";
  if (sale.orderInProduction) return "Producción";
  if (sale.orderPrinted) return "Impreso";
  if (sale.orderDesign) return "Diseño";
  if (isUrgentOrder(sale)) return "Entrega próxima";
  return "Pendiente";
}

function deliveryDateTwoWeeksFrom(value = new Date()) {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + 14);
  return localDateKey(date);
}

function updateOrderProcess(sale, processType, checked, clickedAt = new Date()) {
  if (processType === "design") {
    sale.orderDesign = checked;
    if (checked && !String(sale.deliveryDate || "").trim()) {
      sale.deliveryDate = deliveryDateTwoWeeksFrom(clickedAt);
    }
  }
  if (processType === "printed") sale.orderPrinted = checked;
  if (processType === "production") sale.orderInProduction = checked;
  return sale;
}

function pendingOrderSales() {
  return state.sales
    .filter((sale) => !isShowroomSale(sale) && shouldShowPendingOrder(sale))
    .sort((a, b) => {
      const doneDiff = Number(isProductionComplete(a)) - Number(isProductionComplete(b));
      if (doneDiff) return doneDiff;
      return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
    });
}

function renderPendingOrders() {
  if (!els.pendingOrderList) return;
  const search = document.querySelector("#pendingOrderSearch").value.trim().toLocaleLowerCase("es-MX");
  const sales = pendingOrderSales().filter((sale) => {
    const folio = saleFolio(sale, state.sales.indexOf(sale));
    return `${sale.customerName || "Cliente general"} ${folio}`.toLocaleLowerCase("es-MX").includes(search);
  });
  if (!sales.length) {
    els.pendingOrderList.innerHTML = `<div class="cart-list empty">${search ? "No hay pedidos para esa búsqueda." : "Aún no hay pedidos pendientes."}</div>`;
    return;
  }

  els.pendingOrderList.innerHTML = `
    <div class="pending-order-row heading">
      <span>Nombre</span><span>Folio</span><span>Pedido</span><span>Fecha</span><span>Entrega</span><span>Status</span><span>Diseño</span><span>Impreso</span><span>Producción</span><span>Realizado</span>
    </div>
    ${sales
      .map((sale) => {
        const urgent = isUrgentOrder(sale);
        const saleIndex = state.sales.findIndex((entry) => entry.id === sale.id);
        return `
          <div class="pending-order-row ${isProductionComplete(sale) ? "completed" : ""} ${urgent ? "urgent" : ""}">
            <div class="pending-order-fields">
              <button class="pending-order-open" type="button" data-open-order-sale="${escapeHtml(sale.id)}">
                <span>${escapeHtml(sale.customerName || "Cliente general")}</span>
                <strong>${saleFolio(sale, saleIndex)}</strong>
                <span>${escapeHtml(saleProductsText(sale))}</span>
                <span>${formatDateOnly(sale.createdAt)}</span>
              </button>
              ${orderDeliveryControl(sale)}
              <strong>${escapeHtml(productionStatusText(sale))}</strong>
            </div>
            <div class="order-process-checks">
              <label class="order-complete-check">
                <input type="checkbox" data-order-process="design" data-order-id="${sale.id}" ${sale.orderDesign ? "checked" : ""} />
                <span>Diseño</span>
              </label>
              <label class="order-complete-check">
                <input type="checkbox" data-order-process="printed" data-order-id="${sale.id}" ${sale.orderPrinted ? "checked" : ""} />
                <span>Impreso</span>
              </label>
              <label class="order-complete-check">
                <input type="checkbox" data-order-process="production" data-order-id="${sale.id}" ${sale.orderInProduction ? "checked" : ""} />
                <span>Producción</span>
              </label>
              <label class="order-complete-check">
                <input type="checkbox" data-complete-order="${sale.id}" ${sale.orderCompleted ? "checked" : ""} />
                <span>Realizado</span>
              </label>
            </div>
          </div>
        `;
      })
      .join("")}
  `;
}

function renderTasks() {
  if (!els.taskList) return;
  const tasks = [...state.tasks].sort((a, b) => {
    const urgentDiff = Number(Boolean(b.urgent)) - Number(Boolean(a.urgent));
    if (urgentDiff) return urgentDiff;
    const dateDiff = String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
    if (dateDiff) return dateDiff;
    return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
  });

  if (!tasks.length) {
    els.taskList.innerHTML = `<div class="cart-list empty">No hay tareas pendientes.</div>`;
    return;
  }

  els.taskList.innerHTML = tasks
    .map(
      (task) => `
        <article class="task-row ${task.urgent ? "urgent" : ""}">
          <div class="task-description">
            <strong>${escapeHtml(task.description)}</strong>
            <span>Responsable: ${escapeHtml(task.responsible)}</span>
          </div>
          <div class="task-due-date">
            <span>Fecha requerida</span>
            <strong>${formatDateOnly(task.dueDate)}</strong>
          </div>
          <label class="task-row-check">
            <input type="checkbox" data-task-urgent="${task.id}" ${task.urgent ? "checked" : ""} />
            <span>Urgente</span>
          </label>
          <label class="task-row-check complete">
            <input type="checkbox" data-task-complete="${task.id}" />
            <span>Tarea finalizada</span>
          </label>
        </article>
      `,
    )
    .join("");
}

function renderUsers() {
  if (!els.userList) return;
  if (!state.users.length) {
    els.userList.innerHTML = `<div class="cart-list empty">Aun no hay usuarios registrados. Mientras no haya gerente, las claves no se solicitaran.</div>`;
    return;
  }

  els.userList.innerHTML = state.users
    .map(
      (user) => `
        <div class="user-row">
          <label class="inline-check">
            <input type="radio" name="activeUser" value="${user.id}" data-active-user="${user.id}" ${state.activeUserId === user.id ? "checked" : ""} />
            Usuario activo
          </label>
          <div>
            <strong>${escapeHtml(user.name)}</strong>
            <span class="meta">${user.role === "manager" ? "Gerente" : "Vendedor"}</span>
          </div>
          <div class="user-row-actions">
            ${isManagerMode() ? `<button class="small-button" type="button" data-change-password="${user.id}">Cambiar contraseña</button>` : ""}
            <button class="small-button danger-button" type="button" data-delete-user="${user.id}">Eliminar</button>
          </div>
        </div>
      `,
    )
    .join("");
}

function showChangePasswordMessage(message, isError = false) {
  if (!els.changePasswordMessage) return;
  els.changePasswordMessage.textContent = message;
  els.changePasswordMessage.classList.toggle("error", isError);
}

function productionContacts() {
  return Array.isArray(state.productionContacts) ? state.productionContacts : [];
}

function showProductionContactMessage(message, isError = false) {
  if (!els.productionContactMessage) return;
  els.productionContactMessage.textContent = message;
  els.productionContactMessage.classList.toggle("error", isError);
}

function renderProductionContacts() {
  if (!els.productionContactList) return;
  const contacts = productionContacts();
  if (!contacts.length) {
    els.productionContactList.innerHTML = `<div class="cart-list empty">Aun no hay números de producción asignados. Agrega al menos uno para enviar el mensaje de producción por WhatsApp.</div>`;
    return;
  }
  els.productionContactList.innerHTML = contacts
    .map(
      (contact) => `
        <div class="user-row">
          <div>
            <strong>${escapeHtml(contact.name)}</strong>
            <span class="meta">${escapeHtml(contact.phone)}</span>
          </div>
          <div class="user-row-actions">
            ${isManagerMode() ? `<button class="small-button danger-button" type="button" data-delete-production-contact="${escapeHtml(contact.id)}">Eliminar</button>` : ""}
          </div>
        </div>
      `,
    )
    .join("");
}

function normalizeProductionPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `52${digits}`;
  if (digits.length === 12 && digits.startsWith("52")) return digits;
  if (digits.length === 11 && digits.startsWith("1")) return `52${digits.slice(1)}`;
  return digits;
}

function closeChangePasswordModal() {
  changingPasswordUserId = null;
  els.changePasswordForm?.reset();
  showChangePasswordMessage("");
  els.changePasswordModal?.classList.add("hidden");
}

function openChangePasswordModal(userId) {
  if (!isManagerMode()) {
    alert("Solo un gerente puede cambiar contraseñas.");
    return;
  }
  const user = state.users.find((entry) => entry.id === userId);
  if (!user) return;
  changingPasswordUserId = user.id;
  els.changePasswordForm?.reset();
  showChangePasswordMessage("");
  els.changePasswordUser.textContent = `Usuario: ${user.name}`;
  els.changePasswordModal.classList.remove("hidden");
  els.changePasswordCurrent.focus();
}

function applyAccessRules() {
  els.navButtons.forEach((button) => {
    const allowed = canOpenView(button.dataset.view);
    button.classList.toggle("restricted", !allowed);
  });
  els.reportCards.forEach((card) => {
    const allowed = canOpenReport(card.dataset.reportCard || "shifts");
    card.classList.toggle("hidden", !allowed);
  });
  if (!canOpenReport(activeReportType)) {
    setActiveReportType(activeReportType);
    renderReportMovements();
  }
  if (els.showWarehouseForm) {
    els.showWarehouseForm.classList.toggle("hidden", !canUseWarehouseIngress());
  }
  if (!canUseWarehouseIngress() && !els.warehousePanel?.classList.contains("hidden")) {
    setInventoryMode("product");
  }
  if (!canOpenView(document.querySelector(".view.active")?.id || "ventas")) {
    els.navButtons.forEach((entry) => entry.classList.toggle("active", entry.dataset.view === "ventas"));
    els.views.forEach((entry) => entry.classList.toggle("active", entry.id === "ventas"));
  }
}

function renderVariantGroups() {
  if (!els.variantGroupsList) return;

  if (!currentVariantGroups.length) {
    els.variantGroupsList.innerHTML = `<p class="empty-note">Sin variantes. Puedes vender este producto directo.</p>`;
    return;
  }

  els.variantGroupsList.innerHTML = currentVariantGroups
    .map(
      (group) => `
        <div class="variant-group-row">
          <div>
            <strong>${escapeHtml(group.name)}</strong>
            <span class="meta">${group.options.map(escapeHtml).join(", ")}</span>
          </div>
          <button class="small-button danger-button" type="button" data-remove-variant="${group.id}">Eliminar</button>
        </div>
      `,
    )
    .join("");
}

function syncPriceTiersFromInputs() {
  if (!els.priceTiersList) return;
  els.priceTiersList.querySelectorAll("[data-price-tier-id]").forEach((row) => {
    const tier = currentPriceTiers.find((entry) => entry.id === row.dataset.priceTierId);
    if (!tier) return;
    tier.minQty = row.querySelector("[data-price-tier-min]")?.value ?? "";
    tier.price = row.querySelector("[data-price-tier-price]")?.value ?? "";
  });
}

function renderPriceTiers() {
  if (!els.priceTiersList) return;
  if (!currentPriceTiers.length) {
    els.priceTiersList.innerHTML = `<p class="empty-note">Sin rangos adicionales. Se usará el precio base.</p>`;
    return;
  }
  els.priceTiersList.innerHTML = currentPriceTiers
    .map(
      (tier) => `
        <div class="price-tier-row" data-price-tier-id="${escapeHtml(tier.id)}">
          <label>
            <span>Desde</span>
            <input data-price-tier-min type="number" min="2" step="1" value="${escapeHtml(tier.minQty)}" placeholder="Ej. 12" inputmode="numeric" />
          </label>
          <label>
            <span>Precio</span>
            <input data-price-tier-price type="number" min="0.01" step="0.01" value="${escapeHtml(tier.price)}" placeholder="$0.00" inputmode="decimal" />
          </label>
          <button class="small-button danger-button" type="button" data-remove-price-tier="${escapeHtml(tier.id)}">Eliminar</button>
        </div>
      `,
    )
    .join("");
}

function addPriceTier() {
  syncPriceTiersFromInputs();
  currentPriceTiers.push({ id: uid(), minQty: "", price: "" });
  renderPriceTiers();
  els.priceTiersList.querySelector(".price-tier-row:last-child [data-price-tier-min]")?.focus();
}

function validatedPriceTiers() {
  syncPriceTiersFromInputs();
  const seenMinimums = new Set();
  const tiers = [];
  for (const tier of currentPriceTiers) {
    const minQty = Math.floor(Number(tier.minQty));
    const price = Math.round(Number(tier.price) * 100) / 100;
    if (!Number.isFinite(minQty) || minQty < 2 || !Number.isFinite(price) || price <= 0) {
      return { error: "Completa cada rango con una cantidad desde 2 piezas y un precio mayor a cero.", tiers: [] };
    }
    if (seenMinimums.has(minQty)) {
      return { error: `Ya existe un rango que inicia en ${minQty} piezas.`, tiers: [] };
    }
    seenMinimums.add(minQty);
    tiers.push({ id: tier.id || uid(), minQty, price });
  }
  tiers.sort((a, b) => a.minQty - b.minQty);
  return { error: "", tiers };
}

function productFormItemType() {
  return els.productForm?.elements.itemType?.value === "service" ? "service" : "product";
}

function applyProductTypeFields() {
  if (!els.productForm?.elements.stock) return;
  const isService = productFormItemType() === "service";
  els.productForm.elements.stock.disabled = isService;
  els.productForm.elements.stock.placeholder = isService ? "No aplica para servicios" : "Stock inicial";
  if (isService) els.productForm.elements.stock.value = "";
}

function syncVariantItemsFromInputs() {
  if (!els.variantCombinations) return;
  const isService = productFormItemType() === "service";
  els.variantCombinations.querySelectorAll("[data-combo-key]").forEach((row) => {
    const item = currentVariantItems.find((entry) => entry.key === row.dataset.comboKey);
    if (!item) return;
    const sku = row.querySelector("[data-combo-sku]")?.value.trim();
    const stock = row.querySelector("[data-combo-stock]")?.value;
    item.sku = sku || item.sku;
    item.stock = isService ? null : stock === "" || stock === undefined ? 0 : Number(stock);
  });
}

function rebuildVariantItems() {
  syncVariantItemsFromInputs();
  const baseSku = els.productForm.elements.sku.value.trim();
  const baseStock = els.productForm.elements.stock.value;
  const isService = productFormItemType() === "service";
  const previous = cloneData(currentVariantItems);

  currentVariantItems = makeVariantCombinations(currentVariantGroups).map((selections, index) => {
    const key = comboKeyFromSelections(selections);
    const existing = previous.find((item) => item.key === key);
    return {
      id: existing?.id || uid(),
      key,
      selections,
      sku: existing?.sku || makeDefaultSku(baseSku, selections, index),
      stock: isService ? null : existing ? existing.stock === null ? 0 : existing.stock : baseStock === "" ? 0 : Number(baseStock),
    };
  });
}

function renderVariantCombinations() {
  if (!els.variantCombinations) return;
  applyProductTypeFields();
  rebuildVariantItems();
  const isService = productFormItemType() === "service";

  if (!currentVariantGroups.length) {
    els.variantCombinations.innerHTML = "";
    return;
  }

  els.variantCombinations.innerHTML = `
    <div class="variant-combinations-header">
      <h3>Combinaciones generadas</h3>
      <span>${currentVariantItems.length} combinacion(es)</span>
    </div>
    <div class="combo-table-wrap">
      <table class="combo-table">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Codigo</th>
            <th>Stock</th>
          </tr>
        </thead>
        <tbody>
          ${currentVariantItems
            .map(
              (item) => `
                <tr data-combo-key="${escapeHtml(item.key)}">
                  <td>${selectionSummary(item.selections)}</td>
                  <td><input data-combo-sku type="text" value="${escapeHtml(item.sku)}" placeholder="Codigo" /></td>
                  <td><input data-combo-stock type="number" min="0" step="1" value="${isService ? "" : item.stock}" placeholder="${isService ? "No aplica" : "Stock"}" ${isService ? "disabled" : ""} /></td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

const saleCategoryPreferredOrder = ["playeras", "personalizados", "servicios"];

function saleCategoryKey(category) {
  const cleanCategory = String(category || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (cleanCategory === "playera" || cleanCategory === "playeras") return "playeras";
  if (cleanCategory === "personalizado" || cleanCategory === "personalizados") return "personalizados";
  if (cleanCategory === "servicio" || cleanCategory === "servicios") return "servicios";
  return cleanCategory;
}

function saleCategoryOrder(category) {
  const index = saleCategoryPreferredOrder.indexOf(saleCategoryKey(category));
  return index >= 0 ? index : saleCategoryPreferredOrder.length;
}

function compareSaleCategories(a, b) {
  const orderDiff = saleCategoryOrder(a) - saleCategoryOrder(b);
  if (orderDiff) return orderDiff;
  return String(a || "").localeCompare(String(b || ""));
}

function compareSaleProducts(a, b) {
  const categoryDiff = compareSaleCategories(a.product.category, b.product.category);
  if (categoryDiff) return categoryDiff;
  return a.index - b.index;
}

function saleCategories() {
  return [...new Set(state.products.map((product) => String(product.category || "").trim()).filter(Boolean))].sort(compareSaleCategories);
}

function renderSaleCategoryFilters() {
  if (!els.saleCategoryFilters) return;
  const categories = saleCategories();
  if (activeSaleCategory && !categories.includes(activeSaleCategory)) {
    activeSaleCategory = "";
  }

  els.saleCategoryFilters.innerHTML = `
    <button class="category-filter ${activeSaleCategory ? "" : "active"}" type="button" data-category="">General</button>
    ${categories
      .map(
        (category) => `
          <button class="category-filter ${activeSaleCategory === category ? "active" : ""}" type="button" data-category="${escapeHtml(category)}">
            ${escapeHtml(category)}
          </button>
        `,
      )
      .join("")}
  `;
}

function renderSaleProducts() {
  const query = els.saleSearch.value || "";
  const products = state.products
    .map((product, index) => ({ product, index }))
    .filter(({ product }) => productMatches(product, query) && (!activeSaleCategory || product.category === activeSaleCategory))
    .sort(compareSaleProducts)
    .map(({ product }) => product);

  if (!products.length) {
    els.saleProducts.innerHTML = `<div class="cart-list empty">No hay productos para vender en este filtro.</div>`;
    return;
  }

  els.saleProducts.innerHTML = products
    .map((product) => {
      const totalStock = productTotalStock(product);
      const disabled = currentSaleDocumentType !== "quote" && hasStockControl(product) && totalStock <= 0 ? "disabled" : "";
      return `
        <button class="sale-product-card" type="button" data-add="${product.id}" ${disabled} title="${escapeHtml(product.name)}">
          ${productImage(product)}
          <strong>${escapeHtml(product.name)}</strong>
        </button>
      `;
    })
    .join("");
}

function cartTotals() {
  return cart.reduce(
    (acc, item) => {
      const product = state.products.find((entry) => entry.id === item.productId);
      if (!product) return acc;
      const price = Number.isFinite(Number(item.price)) ? Number(item.price) : Number(product.price) || 0;
      const listPrice = Number.isFinite(Number(item.listPrice)) ? Number(item.listPrice) : Number(product.price) || price;
      acc.qty += item.qty;
      acc.total += price * item.qty;
      acc.subtotal += listPrice * item.qty;
      acc.discount += Math.max(listPrice - price, 0) * item.qty;
      return acc;
    },
    { qty: 0, subtotal: 0, discount: 0, total: 0 },
  );
}

function validateCartStock(showAlert = true) {
  const grouped = new Map();
  cart.forEach((item) => {
    const product = state.products.find((entry) => entry.id === item.productId);
    if (!product || product.itemType === "service") return;
    const stockKey = `${item.productId}|${item.variantItemId || comboKeyFromSelections(item.selections || {})}`;
    grouped.set(stockKey, { item, qty: (grouped.get(stockKey)?.qty || 0) + item.qty });
  });

  for (const { item, qty } of grouped.values()) {
    const product = state.products.find((entry) => entry.id === item.productId);
    if (!product || product.itemType === "service") continue;
    const variantItem = item.variantItemId ? product.variantItems.find((entry) => entry.id === item.variantItemId) : null;
    const availableStock = variantItem ? variantItem.stock : product.stock;
    if (availableStock !== null && qty > availableStock) {
      if (showAlert) alert(`${product.name} no tiene stock suficiente. Disponible: ${availableStock}.`);
      return false;
    }
  }
  return true;
}

function renderCart() {
  if (!cart.length) {
    els.cartItems.className = "cart-list empty";
    els.cartItems.textContent = "Sin productos agregados.";
  } else {
    els.cartItems.className = "cart-list";
    els.cartItems.innerHTML = cart
      .map((item) => {
        const product = state.products.find((entry) => entry.id === item.productId);
        if (!product) return "";
        const variantItem = item.variantItemId ? product.variantItems.find((entry) => entry.id === item.variantItemId) : null;
        const availableStock = variantItem ? variantItem.stock : product.stock;
        const itemPrice = Number.isFinite(Number(item.price)) ? Number(item.price) : Number(product.price) || 0;
        const automaticPrice = productUnitPriceForQuantity(product, item.qty);
        const activeTier = productPriceTierForQuantity(product, item.qty);
        const priceWasEdited = Math.abs(itemPrice - automaticPrice) > 0.004;
        const pricingNote = priceWasEdited
          ? "Precio modificado manualmente"
          : activeTier
            ? `Precio por volumen desde ${activeTier.minQty} piezas`
            : "Precio base";
        const maxAttr = currentSaleDocumentType === "quote" || availableStock === null ? "" : `max="${availableStock}"`;
        return `
          <div class="cart-row">
            ${productImage(product)}
            <div>
              <strong>${escapeHtml(product.name)}</strong>
              <span class="meta">${selectionSummary(item.selections)}</span>
              ${variantItem ? `<span class="meta">Codigo: ${escapeHtml(variantItem.sku)}</span>` : ""}
              <label class="cart-price-control">
                <span>Precio unitario</span>
                <input type="number" min="0.01" step="0.01" value="${itemPrice}" data-cart-price="${escapeHtml(item.cartKey)}" />
              </label>
              <span class="meta cart-pricing-note">${pricingNote}</span>
            </div>
            <label class="cart-qty-control">
              <span>Piezas</span>
              <input type="number" min="1" step="1" ${maxAttr} value="${item.qty}" data-cart-qty="${escapeHtml(item.cartKey)}" />
            </label>
            <strong>${money.format(item.qty * itemPrice)}</strong>
            <button class="icon-button" type="button" data-remove="${escapeHtml(item.cartKey)}" title="Quitar">x</button>
          </div>
        `;
      })
      .join("");
  }

  const totals = cartTotals();

  els.cartQty.textContent = totals.qty;
  els.cartTotal.textContent = money.format(totals.total);
  els.completeSale.disabled = cart.length === 0;
  updateSaleDocumentType();
}

function updateSaleDocumentType() {
  if (!els.completeSale) return;
  const isQuote = currentSaleDocumentType === "quote";
  els.completeSale.textContent = editingSaleId ? "Actualizar nota" : editingQuoteId ? "Actualizar cotizacion" : isQuote ? "Generar cotizacion" : "Cobrar venta";
  els.documentToggleButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.documentType === currentSaleDocumentType);
  });
  renderSaleProducts();
}

function renderInventory() {
  const query = els.inventorySearch.value || "";
  const rows = inventoryRows().filter((row) => inventoryRowMatches(row, query));
  const totals = calculateInventoryTotals(inventoryRows());
  const canManageItems = isManagerMode();

  els.inventoryCostTotal.textContent = money.format(totals.cost);
  els.inventorySaleTotal.textContent = money.format(totals.sale);

  if (!rows.length) {
    els.inventoryTable.innerHTML = `<tr><td colspan="9">No hay productos registrados.</td></tr>`;
    return;
  }

  els.inventoryTable.innerHTML = rows
    .map((row) => {
      const product = row.product;
      const stockClass = row.stock !== null && row.stock <= 3 ? "stock-low" : "";
      const stockAction = row.variantItem
        ? `<button class="small-button" type="button" data-stock-variant="${product.id}::${row.variantItem.id}">+ Stock</button>`
        : `<button class="small-button" type="button" data-stock="${product.id}">+ Stock</button>`;
      const actions = canManageItems
        ? `${product.itemType === "service" ? "" : stockAction}
           <button class="small-button" type="button" data-edit="${product.id}">Editar</button>
           <button class="small-button danger-button" type="button" data-delete="${product.id}">Eliminar</button>`
        : `<span class="inventory-readonly">Solo lectura</span>`;
      const volumePriceText = product.priceTiers?.length
        ? product.priceTiers.map((tier) => `${tier.minQty}+ ${money.format(tier.price)}`).join(" · ")
        : "";
      return `
        <tr>
          <td>
            <div class="inventory-product">
              ${productImage(product)}
              <strong>${escapeHtml(product.name)}</strong>
            </div>
          </td>
          <td>${productKindText(product)}</td>
          <td>${escapeHtml(row.sku)}</td>
          <td>${escapeHtml(product.category)}</td>
          <td>${row.variantText}</td>
          <td>${money.format(product.cost)}</td>
          <td>
            <strong>${money.format(product.price)}</strong>
            ${volumePriceText ? `<span class="meta inventory-volume-prices">Volumen: ${escapeHtml(volumePriceText)}</span>` : ""}
          </td>
          <td class="${stockClass}">${product.itemType === "service" ? "No aplica" : row.stock}</td>
          <td>
            <div class="row-actions">
              ${actions}
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function normalizeExpenseConceptName(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function normalizeExpenseConcepts(concepts) {
  const unique = new Map();
  (Array.isArray(concepts) ? concepts : []).forEach((concept) => {
    const name = normalizeExpenseConceptName(concept);
    const key = name.toLocaleLowerCase("es-MX");
    if (name && !unique.has(key)) unique.set(key, name);
  });
  return [...unique.values()];
}

function availableExpenseConcepts() {
  return normalizeExpenseConcepts([
    ...defaultExpenseConcepts,
    ...(state.expenseConcepts || []),
    ...state.expenses.map(expenseCategory),
  ]);
}

function renderExpenseConceptOptions(preferredValue = "") {
  const select = els.expenseCategorySelect;
  if (!select) return;
  const categories = availableExpenseConcepts();
  const currentValue = normalizeExpenseConceptName(preferredValue || select.value);
  select.innerHTML = categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  const selected = categories.find((category) => category.toLocaleLowerCase("es-MX") === currentValue.toLocaleLowerCase("es-MX"));
  select.value = selected || categories[0] || "";
}

function addExpenseConcept() {
  const entered = prompt("Nombre del nuevo concepto de gasto:");
  if (entered === null) return;
  const concept = normalizeExpenseConceptName(entered);
  if (!concept) {
    alert("Escribe un nombre para el concepto.");
    return;
  }
  const existing = availableExpenseConcepts().find(
    (category) => category.toLocaleLowerCase("es-MX") === concept.toLocaleLowerCase("es-MX"),
  );
  if (existing) {
    renderExpenseConceptOptions(existing);
    alert(`El concepto "${existing}" ya está disponible.`);
    return;
  }

  const previousConcepts = cloneData(state.expenseConcepts || []);
  state.expenseConcepts = normalizeExpenseConcepts([...(state.expenseConcepts || []), concept]);
  if (!saveState()) {
    state.expenseConcepts = previousConcepts;
    renderExpenseConceptOptions();
    return;
  }
  renderExpenseConceptOptions(concept);
  renderExpenses();
  renderReports();
  alert(`Concepto "${concept}" agregado.`);
}

function renderExpenseProviderOptions(preferredSupplierId = "", preferredProviderName = "") {
  const select = els.expenseProviderSelect;
  if (!select) return;
  const currentSupplierId = String(preferredSupplierId || select.value || "");
  const suppliers = [...state.suppliers].sort((a, b) => a.name.localeCompare(b.name, "es-MX"));
  select.innerHTML = suppliers.length
    ? `<option value="">Selecciona proveedor</option>${suppliers
        .map((supplier) => `<option value="${escapeHtml(supplier.id)}">${escapeHtml(supplier.name)}</option>`)
        .join("")}`
    : `<option value="">Da de alta un proveedor primero</option>`;
  select.disabled = suppliers.length === 0;

  const supplierById = suppliers.find((supplier) => supplier.id === currentSupplierId);
  const normalizedName = String(preferredProviderName || "").trim().toLocaleLowerCase("es-MX");
  const supplierByName = normalizedName
    ? suppliers.find((supplier) => supplier.name.trim().toLocaleLowerCase("es-MX") === normalizedName)
    : null;
  select.value = supplierById?.id || supplierByName?.id || "";
}

function renderExpenses() {
  renderExpenseProviderOptions();
  renderExpenseConceptOptions();
  const categories = availableExpenseConcepts();
  if (expenseListConceptFilter && !categories.includes(expenseListConceptFilter)) expenseListConceptFilter = "";
  if (els.expenseConceptFilter) {
    els.expenseConceptFilter.innerHTML = `
      <option value="">Todos los conceptos</option>
      ${categories
        .map((category) => `<option value="${escapeHtml(category)}" ${category === expenseListConceptFilter ? "selected" : ""}>${escapeHtml(category)}</option>`)
        .join("")}
    `;
  }
  const expenses = filterExpenses(state.expenses, { category: expenseListConceptFilter }).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const filteredTotal = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const canEditExpenses = isManagerMode();
  const canDeleteExpenses = isManagerMode();
  if (els.expenseListTotal) els.expenseListTotal.textContent = `Total mostrado: ${money.format(filteredTotal)}`;
  els.openExpenseReportFromExpenses?.classList.toggle("hidden", !canOpenReport("expenses"));

  if (!expenses.length) {
    els.expenseList.innerHTML = `<div class="cart-list empty">${state.expenses.length ? "No hay gastos con este concepto." : "Aun no hay gastos registrados."}</div>`;
    return;
  }

  els.expenseList.innerHTML = expenses
    .map(
      (expense) => `
        <div class="expense-row">
          <div>
            <strong>${escapeHtml(expense.provider || expense.description || "Sin proveedor")}</strong>
            <span class="meta">${escapeHtml(expense.category)} | ${escapeHtml(expense.date)}</span>
            ${expense.observations ? `<span class="meta">${escapeHtml(expense.observations)}</span>` : ""}
          </div>
          <strong>${money.format(expense.amount)}</strong>
          <div class="row-actions">
            ${canEditExpenses ? `<button class="small-button" type="button" data-edit-expense="${expense.id}">Editar</button>` : ""}
            ${canDeleteExpenses ? `<button class="small-button danger-button" type="button" data-delete-expense="${expense.id}">Eliminar</button>` : ""}
          </div>
        </div>
      `,
    )
    .join("");
}

function resetExpenseForm() {
  editingExpenseId = null;
  els.expenseForm.reset();
  renderExpenseProviderOptions();
  els.expenseForm.elements.date.value = today();
  if (els.expenseFormTitle) els.expenseFormTitle.textContent = "Registrar gasto";
  if (els.saveExpenseButton) els.saveExpenseButton.textContent = "Guardar gasto";
  els.cancelEditExpense?.classList.add("hidden");
}

function fillExpenseForm(expense) {
  editingExpenseId = expense.id;
  renderExpenseProviderOptions(expense.supplierId || "", expense.provider || expense.description || "");
  renderExpenseConceptOptions(expense.category || "Otro");
  els.expenseForm.elements.category.value = expense.category || "Otro";
  els.expenseForm.elements.amount.value = Number(expense.amount) || "";
  els.expenseForm.elements.date.value = expense.date || today();
  els.expenseForm.elements.observations.value = expense.observations || "";
  if (els.expenseFormTitle) els.expenseFormTitle.textContent = "Editar gasto";
  if (els.saveExpenseButton) els.saveExpenseButton.textContent = "Actualizar gasto";
  els.cancelEditExpense?.classList.remove("hidden");
  els.expenseForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

function expenseProvider(expense) {
  return String(expense.provider || expense.description || "Sin proveedor").trim();
}

function expenseCategory(expense) {
  return String(expense.category || "Sin concepto").trim();
}

function filterExpenses(expenses, filters = {}) {
  const provider = String(filters.provider || "");
  const category = String(filters.category || "");
  const start = String(filters.start || "");
  const end = String(filters.end || "");
  return [...expenses].filter((expense) => {
    const date = String(expense.date || "");
    const providerMatches = !provider || expenseProvider(expense) === provider;
    const categoryMatches = !category || expenseCategory(expense) === category;
    const startMatches = !start || date >= start;
    const endMatches = !end || date <= end;
    return providerMatches && categoryMatches && startMatches && endMatches;
  });
}

function reportFilteredExpenses() {
  return filterExpenses(state.expenses, expenseReportFilters).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

function monthlyExpenseSummaries() {
  const totals = state.expenses.reduce((acc, expense) => {
    const month = movementDate(expense.date || expense.createdAt).slice(0, 7);
    if (!month) return acc;
    acc[month] = (acc[month] || 0) + (Number(expense.amount) || 0);
    return acc;
  }, {});

  return Object.entries(totals)
    .map(([month, total]) => ({ month, label: monthLabel(month), total }))
    .sort((a, b) => b.month.localeCompare(a.month));
}

function renderExpenseReportMovements() {
  els.reportMovementsTitle.textContent = "Gastos";
  const providers = [...new Set(state.expenses.map(expenseProvider))].filter(Boolean).sort((a, b) => a.localeCompare(b));
  const categories = availableExpenseConcepts();
  const expenses = reportFilteredExpenses();
  const monthlySummaries = monthlyExpenseSummaries();

  els.reportMovementsList.innerHTML = `
    <div class="expense-month-summary">
      ${
        monthlySummaries.length
          ? monthlySummaries
              .map(
                (summary) => `
                  <article>
                    <span>${escapeHtml(summary.label)}</span>
                    <strong>${money.format(summary.total)}</strong>
                  </article>
                `,
              )
              .join("")
          : `<div class="cart-list empty">Aun no hay gastos registrados por mes.</div>`
      }
    </div>
    <div class="expense-report-controls">
      <label>
        <span>Proveedor</span>
        <select data-expense-filter="provider">
          <option value="">Todos los proveedores</option>
          ${providers
            .map((provider) => `<option value="${escapeHtml(provider)}" ${provider === expenseReportFilters.provider ? "selected" : ""}>${escapeHtml(provider)}</option>`)
            .join("")}
        </select>
      </label>
      <label>
        <span>Concepto</span>
        <select data-expense-filter="category">
          <option value="">Todos los conceptos</option>
          ${categories
            .map((category) => `<option value="${escapeHtml(category)}" ${category === expenseReportFilters.category ? "selected" : ""}>${escapeHtml(category)}</option>`)
            .join("")}
        </select>
      </label>
      <button class="ghost-button" type="button" data-add-expense-concept>+ Agregar concepto</button>
      <button class="primary-button" type="button" data-open-expense-report>Generar reporte</button>
    </div>
    <div class="expense-report-table">
      <div class="expense-report-row heading">
        <span>Fecha</span><span>Proveedor</span><span>Concepto</span><span>Monto</span>
      </div>
      ${
        expenses.length
          ? expenses
              .map(
                (expense) => `
                  <div class="expense-report-row">
                    <span>${escapeHtml(expense.date || "")}</span>
                    <span>${escapeHtml(expenseProvider(expense))}</span>
                    <span>${escapeHtml(expenseCategory(expense))}</span>
                    <strong>${money.format(expense.amount || 0)}</strong>
                  </div>
                `,
              )
              .join("")
          : `<div class="cart-list empty">No hay gastos con estos filtros.</div>`
      }
    </div>
  `;
}

function cxcRows() {
  return state.sales
    .map((sale) => {
      const index = state.sales.findIndex((entry) => entry.id === sale.id);
      return {
        id: sale.id,
        customerName: sale.customerName || "Cliente general",
        folio: saleFolio(sale, index),
        date: sale.date || String(sale.createdAt || "").slice(0, 10),
        amount: Number(sale.payments?.balance) || 0,
      };
    })
    .filter((row) => row.amount > 0)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

function renderCxcReportMovements() {
  els.reportMovementsTitle.textContent = "C X C";
  const rows = cxcRows();
  const total = rows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  const canCancelCxcBalances = isManagerMode();
  els.reportMovementsList.innerHTML = `
    <div class="cxc-report-overview">
      <article class="cxc-total-summary" aria-label="Total del monto por cobrar">
        <span>Total del monto por cobrar</span>
        <strong>${money.format(total)}</strong>
      </article>
      <button class="primary-button" type="button" data-open-cxc-report>Generar reporte</button>
    </div>
    <div class="expense-report-table">
      <div class="cxc-report-row heading">
        <span>Nombre del cliente</span><span>Folio</span><span>Fecha</span><span>Importe</span>
      </div>
      ${
        rows.length
          ? rows
              .map(
                (row) => `
                  <div class="cxc-report-action-row">
                    <button class="cxc-report-row cxc-report-button" type="button" data-cxc-sale="${row.id}">
                      <span>${escapeHtml(row.customerName)}</span>
                      <span>${escapeHtml(row.folio)}</span>
                      <span>${escapeHtml(row.date)}</span>
                      <strong>${money.format(row.amount)}</strong>
                    </button>
                    ${canCancelCxcBalances ? `<button class="small-button danger-button" type="button" data-cancel-cxc-balance="${row.id}">Cancelar saldo</button>` : ""}
                  </div>
                `,
              )
              .join("")
          : `<div class="cart-list empty">No hay clientes con saldo pendiente.</div>`
      }
    </div>
  `;
}

function currentMonthPrefix() {
  return today().slice(0, 7);
}

function movementDate(value) {
  const rawValue = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) return rawValue;
  const localKey = localDateKey(rawValue);
  if (localKey) return localKey;
  const fallback = rawValue.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(fallback) ? fallback : "";
}

function shiftReportIncomeRows() {
  return state.shiftReports
    .map((report) => {
      const cash = Number(report.cash) || 0;
      const card = Number(report.card) || 0;
      return {
        date: movementDate(report.closedAt || report.startedAt),
        type: "Ingreso",
        concept: `Corte de caja ${String(report.folio || 0).padStart(4, "0")}`,
        amount: cash + card,
      };
    })
    .filter((row) => row.date && row.amount > 0);
}

function financialRows(month = "") {
  const income = shiftReportIncomeRows().filter((row) => !month || row.date.startsWith(month));
  const expenses = state.expenses
    .filter((expense) => !month || movementDate(expense.date).startsWith(month))
    .map((expense) => ({
      date: movementDate(expense.date),
      type: "Egreso",
      concept: expenseCategory(expense),
      amount: Number(expense.amount) || 0,
    }));
  return [...income, ...expenses].sort((a, b) => a.date.localeCompare(b.date));
}

function monthlyResultRows() {
  return financialRows(currentMonthPrefix());
}

function resultTotals(rows, previousBalance = 0) {
  const income = rows.filter((row) => row.type === "Ingreso").reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  const outcome = rows.filter((row) => row.type === "Egreso").reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  const monthlyResult = previousBalance + income - outcome;
  return { previousBalance, income, outcome, monthlyResult };
}

function monthLabel(month) {
  const [year, monthNumber] = String(month).split("-");
  const date = new Date(Number(year), Number(monthNumber) - 1, 1);
  return date.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
}

function nextMonthKey(month) {
  const [yearValue, monthValue] = String(month || "").split("-").map(Number);
  if (!yearValue || !monthValue || monthValue < 1 || monthValue > 12) return "";
  const nextMonth = monthValue === 12 ? 1 : monthValue + 1;
  const nextYear = monthValue === 12 ? yearValue + 1 : yearValue;
  return `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
}

function monthKeysBetween(firstMonth, lastMonth) {
  const months = [];
  let cursor = firstMonth;
  let guard = 0;
  while (cursor && cursor <= lastMonth && guard < 1200) {
    months.push(cursor);
    cursor = nextMonthKey(cursor);
    guard += 1;
  }
  return months;
}

function buildMonthlyResultSummaries(rows, requiredMonth = currentMonthPrefix()) {
  const rowsByMonth = new Map();
  rows.forEach((row) => {
    const month = String(row.date || "").slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) return;
    if (!rowsByMonth.has(month)) rowsByMonth.set(month, []);
    rowsByMonth.get(month).push(row);
  });

  const safeRequiredMonth = /^\d{4}-\d{2}$/.test(requiredMonth) ? requiredMonth : currentMonthPrefix();
  const boundaries = [safeRequiredMonth, ...rowsByMonth.keys()].sort();
  const months = monthKeysBetween(boundaries[0], boundaries[boundaries.length - 1]);
  let previousBalance = 0;
  return months
    .map((month) => {
      const summary = { month, label: monthLabel(month), ...resultTotals(rowsByMonth.get(month) || [], previousBalance) };
      previousBalance = summary.monthlyResult;
      return summary;
    })
    .reverse();
}

function monthlyResultSummaries() {
  return buildMonthlyResultSummaries(financialRows());
}

function resultSummaryForMonth(month) {
  return buildMonthlyResultSummaries(financialRows(), month).find((summary) => summary.month === month) || {
    month,
    label: monthLabel(month),
    ...resultTotals(financialRows(month), 0),
  };
}

function renderResultsReportMovements() {
  els.reportMovementsTitle.textContent = "Estado de resultados";
  const rows = monthlyResultRows();
  const summaries = monthlyResultSummaries();
  els.reportMovementsList.innerHTML = `
    <div class="results-month-grid">
      ${
        summaries.length
          ? summaries
              .map(
                (summary) => {
                  const isPositive = summary.monthlyResult >= 0;
                  const maxValue = Math.max(summary.income, summary.outcome, 1);
                  const incomeWidth = Math.round((summary.income / maxValue) * 100);
                  const outcomeWidth = Math.round((summary.outcome / maxValue) * 100);
                  return `
                    <article class="results-month-card ${isPositive ? "positive" : "negative"}">
                      <div class="results-month-header">
                        <strong>${escapeHtml(summary.label)}</strong>
                        <span>${isPositive ? "Mes positivo" : "Mes negativo"}</span>
                      </div>
                      <div class="results-month-totals">
                        <div><span>Saldo inicial</span><strong>${money.format(summary.previousBalance)}</strong></div>
                        <div><span>Ingresos del mes</span><strong>${money.format(summary.income)}</strong></div>
                        <div><span>Egresos del mes</span><strong>${money.format(summary.outcome)}</strong></div>
                        <div><span>Resultado del mes</span><strong>${money.format(summary.monthlyResult)}</strong></div>
                      </div>
                      <div class="results-bars" aria-label="Comparativo de ingresos y egresos">
                        <span style="width: ${incomeWidth}%"></span>
                        <span style="width: ${outcomeWidth}%"></span>
                      </div>
                    </article>
                  `;
                },
              )
              .join("")
          : `<div class="cart-list empty">Aun no hay movimientos para graficar.</div>`
      }
    </div>
    <div class="cxc-report-actions">
      <button class="primary-button" type="button" data-open-results-report>Generar reporte</button>
    </div>
    <div class="expense-report-table">
      <div class="results-report-row heading">
        <span>Fecha</span><span>Ingreso / egreso</span><span>Concepto</span><span>Monto</span>
      </div>
      ${
        rows.length
          ? rows
              .map(
                (row) => `
                  <div class="results-report-row">
                    <span>${escapeHtml(row.date)}</span>
                    <span>${escapeHtml(row.type)}</span>
                    <span>${escapeHtml(row.concept)}</span>
                    <strong>${money.format(row.amount)}</strong>
                  </div>
                `,
              )
              .join("")
          : `<div class="cart-list empty">No hay movimientos registrados en el mes en curso.</div>`
      }
    </div>
  `;
}

function stockReportCategories() {
  return [...new Set(stockInventoryRows().map((row) => String(row.product.category || "").trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

function stockReportRows() {
  return stockInventoryRows()
    .filter((row) => !stockReportCategory || row.product.category === stockReportCategory)
    .sort(
      (a, b) =>
        String(a.product.category || "").localeCompare(String(b.product.category || "")) ||
        a.product.name.localeCompare(b.product.name) ||
        String(a.variantText || "").localeCompare(String(b.variantText || "")),
    );
}

function renderStockReportMovements() {
  els.reportMovementsTitle.textContent = "Reporte de stock";
  const categories = stockReportCategories();
  if (stockReportCategory && !categories.includes(stockReportCategory)) stockReportCategory = "";
  const rows = stockReportRows();
  const totalPieces = rows.reduce((sum, row) => sum + (Number(row.stock) || 0), 0);

  els.reportMovementsList.innerHTML = `
    <div class="stock-report-controls">
      <label>
        <span>Categoria</span>
        <select data-stock-category>
          <option value="">Todas las categorias</option>
          ${categories
            .map(
              (category) =>
                `<option value="${escapeHtml(category)}" ${stockReportCategory === category ? "selected" : ""}>${escapeHtml(category)}</option>`,
            )
            .join("")}
        </select>
      </label>
      <button class="primary-button" type="button" data-open-stock-report>Generar reporte</button>
    </div>
    <div class="stock-report-table">
      <div class="stock-report-row heading">
        <span>Producto</span><span>SKU</span><span>Categoria</span><span>Variante</span><span>Existencia</span>
      </div>
      ${
        rows.length
          ? rows
              .map(
                (row) => `
                  <div class="stock-report-row">
                    <strong>${escapeHtml(row.product.name)}</strong>
                    <span>${escapeHtml(row.sku)}</span>
                    <span>${escapeHtml(row.product.category)}</span>
                    <span>${row.variantText}</span>
                    <strong class="${Number(row.stock) <= 3 ? "stock-low" : ""}">${Number(row.stock) || 0}</strong>
                  </div>
                `,
              )
              .join("")
          : `<div class="cart-list empty">No hay productos en esta categoria.</div>`
      }
    </div>
    <div class="stock-report-summary"><span>Total de piezas</span><strong>${totalPieces}</strong></div>
  `;
}

function renderReports() {
  renderReportMovements();
}

function salesHistoryStatus(sale, isCancelled) {
  if (isCancelled) return { label: "Cancelada", className: "cancelled" };
  if (orderAdditions(sale).length && saleBalance(sale) > 0) return { label: "Con saldo", className: "pending" };
  if ((Number(sale.payments?.cancelledBalance) || 0) > 0 || sale.paymentMethod === "Saldo cancelado") {
    return { label: "Saldo cancelado", className: "balance-cancelled" };
  }
  if ((Number(sale.payments?.balance) || 0) > 0) {
    return { label: "Con saldo", className: "pending" };
  }
  return { label: "Pagada", className: "paid" };
}

function salesHistoryEntries() {
  const activeSales = state.sales.map((sale) => ({ sale, source: "active", isCancelled: false }));
  const cancelledSales = (state.cancelledSales || []).map((sale) => ({ sale, source: "cancelled", isCancelled: true }));
  return [...activeSales, ...cancelledSales]
    .map((entry) => {
      const activeIndex = entry.source === "active" ? state.sales.findIndex((sale) => sale.id === entry.sale.id) : -1;
      return {
        ...entry,
        folio: saleFolio(entry.sale, activeIndex),
        dateKey: String(entry.sale.date || entry.sale.createdAt || entry.sale.cancelledAt || "").slice(0, 10),
      };
    })
    .sort((a, b) => String(b.sale.createdAt || b.sale.cancelledAt || "").localeCompare(String(a.sale.createdAt || a.sale.cancelledAt || "")));
}

function renderSalesHistoryReportMovements() {
  els.reportMovementsTitle.textContent = "Historial de ventas";
  const history = salesHistoryEntries();

  const rows = history
    .map(({ sale, source, isCancelled, folio }) => {
      const status = salesHistoryStatus(sale, isCancelled);
      return `
        <button
          class="sales-history-row sales-history-button${isCancelled ? " is-cancelled" : ""}"
          type="button"
          data-open-history-sale="${escapeHtml(sale.id)}"
          data-history-sale-source="${source}"
          title="Abrir nota folio ${folio}"
        >
          <strong>${folio}</strong>
          <span>${formatDateOnly(sale.date || sale.createdAt || sale.cancelledAt)}</span>
          <span>${escapeHtml(sale.customerName || "Cliente general")}</span>
          <span>${escapeHtml(sale.sellerName || "Sin vendedor")}</span>
          <span><span class="sales-history-status ${status.className}">${status.label}</span></span>
          <strong class="sales-history-amount">${money.format(Number(sale.total) || 0)}</strong>
        </button>
      `;
    })
    .join("");

  els.reportMovementsList.innerHTML = `
    <div class="sales-history-toolbar">
      <button class="primary-button" type="button" data-open-sales-history-report>Generar reporte</button>
    </div>
    <div class="sales-history-table">
      <div class="sales-history-row heading" aria-hidden="true">
        <span>Folio</span>
        <span>Fecha</span>
        <span>Cliente</span>
        <span>Vendedor</span>
        <span>Estado</span>
        <span>Importe</span>
      </div>
      ${rows || `<div class="cart-list empty">Aun no hay notas registradas.</div>`}
    </div>
  `;
}

function updateSalesHistoryReportMode() {
  const byDate = els.salesHistoryReportMode?.value === "date";
  els.salesHistoryFolioFields?.classList.toggle("hidden", byDate);
  els.salesHistoryDateFields?.classList.toggle("hidden", !byDate);
  if (els.salesHistoryReportRangeMessage) {
    els.salesHistoryReportRangeMessage.textContent = "";
    els.salesHistoryReportRangeMessage.classList.remove("error");
  }
}

function openSalesHistoryReportRangeModal() {
  const history = salesHistoryEntries();
  const folios = history.map((entry) => Number(entry.folio)).filter((folio) => Number.isFinite(folio) && folio > 0);
  const dates = history.map((entry) => entry.dateKey).filter(Boolean).sort();
  els.salesHistoryReportMode.value = "folio";
  els.salesHistoryFolioStart.value = folios.length ? Math.min(...folios) : "";
  els.salesHistoryFolioEnd.value = folios.length ? Math.max(...folios) : "";
  els.salesHistoryDateStart.value = dates[0] || today();
  els.salesHistoryDateEnd.value = dates[dates.length - 1] || today();
  updateSalesHistoryReportMode();
  els.salesHistoryReportRangeModal.classList.remove("hidden");
}

function filterSalesHistoryEntries(criteria) {
  const history = salesHistoryEntries();
  if (criteria.mode === "date") {
    return history.filter((entry) => entry.dateKey >= criteria.dateStart && entry.dateKey <= criteria.dateEnd);
  }
  return history.filter((entry) => {
    const folio = Number(entry.folio);
    return folio >= criteria.folioStart && folio <= criteria.folioEnd;
  });
}

function openSalesHistoryReportDetail(criteria) {
  const history = filterSalesHistoryEntries(criteria);
  const rangeText =
    criteria.mode === "date"
      ? `Del <strong>${formatDateOnly(criteria.dateStart)}</strong> al <strong>${formatDateOnly(criteria.dateEnd)}</strong>`
      : `Del folio <strong>${String(criteria.folioStart).padStart(4, "0")}</strong> al <strong>${String(criteria.folioEnd).padStart(4, "0")}</strong>`;
  els.salesHistoryReportMeta.innerHTML = `${rangeText}<br />Fecha de emisión: <strong>${formatDateOnly(today())}</strong>`;
  els.salesHistoryReportItems.innerHTML = `
    <div class="letter-report-row sales-history-report-row heading">
      <span>Folio</span><span>Fecha</span><span>Cliente</span><span>Vendedor</span><span>Estado</span><span>Importe</span>
    </div>
    ${
      history.length
        ? history
            .map((entry) => {
              const status = salesHistoryStatus(entry.sale, entry.isCancelled);
              return `
                <div class="letter-report-row sales-history-report-row${entry.isCancelled ? " is-cancelled" : ""}">
                  <strong>${entry.folio}</strong>
                  <span>${formatDateOnly(entry.sale.date || entry.sale.createdAt || entry.sale.cancelledAt)}</span>
                  <span>${escapeHtml(entry.sale.customerName || "Cliente general")}</span>
                  <span>${escapeHtml(entry.sale.sellerName || "Sin vendedor")}</span>
                  <span class="sales-history-report-status ${status.className}">${status.label}</span>
                  <strong>${money.format(Number(entry.sale.total) || 0)}</strong>
                </div>
              `;
            })
            .join("")
        : `<div class="cart-list empty">No hay notas en el rango seleccionado.</div>`
    }
  `;
  els.salesHistoryReportTotal.innerHTML = `<div><span>Notas incluidas</span><strong>${history.length}</strong></div>`;
  els.salesHistoryReportRangeModal.classList.add("hidden");
  els.salesHistoryReportDetailModal.classList.remove("hidden");
}

function renderReportMovements() {
  if (!els.reportMovementsList) return;
  if (!canOpenReport(activeReportType)) {
    setActiveReportType(activeReportType);
  }
  if (activeReportType === "stock") {
    renderStockReportMovements();
    return;
  }
  if (activeReportType === "results") {
    renderResultsReportMovements();
    return;
  }

  if (activeReportType === "sales-history") {
    renderSalesHistoryReportMovements();
    return;
  }

  if (activeReportType === "cxc") {
    renderCxcReportMovements();
    return;
  }

  if (activeReportType === "expenses") {
    renderExpenseReportMovements();
    return;
  }

  if (activeReportType === "warehouse") {
    els.reportMovementsTitle.textContent = "Ingresos a almacen";
    const entries = [...state.warehouseEntries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    els.reportMovementsList.innerHTML = entries.length
      ? entries
          .map(
            (entry) => `
            <div class="warehouse-movement-row">
              <button class="report-movement-row" type="button" data-open-warehouse-entry="${entry.id}">
                <span>Folio ${String(entry.folio || 0).padStart(4, "0")}</span>
                <span>${formatDateTime(entry.createdAt)}</span>
                <span>${escapeHtml(entry.preparedBy || "Sin elaborar")}</span>
                <strong>${money.format(entry.total || 0)}</strong>
              </button>
              <button class="small-button danger-button" type="button" data-delete-warehouse-entry="${entry.id}">Eliminar</button>
            </div>
            `,
          )
          .join("")
      : `<div class="cart-list empty">Aun no hay ingresos registrados.</div>`;
    return;
  }

  if (activeReportType !== "today-sales") {
    els.reportMovementsTitle.textContent = "Historial de turnos";
    const reports = [...state.shiftReports].sort((a, b) => b.closedAt.localeCompare(a.closedAt));
    els.reportMovementsList.innerHTML = reports.length
      ? reports
          .map(
            (report) => `
              <button class="report-movement-row" type="button" data-open-shift-report="${report.id}">
                <span>${formatDateTime(report.closedAt)}</span>
                <span>Efectivo: ${money.format(report.cash || 0)}</span>
                <span>Tarjeta: ${money.format(report.card || 0)}</span>
                <span>Saldos: ${money.format(report.balance || 0)}</span>
                <strong>${money.format(report.total || 0)}</strong>
              </button>
            `,
          )
          .join("")
      : `<div class="cart-list empty">Aun no hay turnos cerrados.</div>`;
    return;
  }

  els.reportMovementsTitle.textContent = "Ventas de hoy del turno abierto";
  if (!state.shift?.startedAt) {
    els.reportMovementsList.innerHTML = `<div class="cart-list empty">No hay turno abierto. Inicia un turno para ver sus ventas aqui.</div>`;
    return;
  }
  const sales = state.sales.filter((sale) => sale.createdAt >= state.shift.startedAt);
  const canCancelSales = isManagerMode();
  const payments = paymentMovementsInRange(state.shift.startedAt).filter((movement) => movement.type === "payment");
  const cancellations = cxcBalanceCancellationMovementsInRange(state.shift.startedAt);
  const movements = [
    ...sales.map((sale) => ({ type: "sale", createdAt: sale.createdAt, sale })),
    ...payments.map((payment) => ({ type: "payment", createdAt: payment.createdAt, payment })),
    ...cancellations.map((cancellation) => ({ type: "cxc-cancellation", createdAt: cancellation.createdAt, cancellation })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const paymentMovements = paymentMovementsInRange(state.shift.startedAt);
  const todaySalesSummary = {
    cash: paymentMovements.reduce((sum, movement) => sum + (Number(movement.cash) || 0), 0),
    card: paymentMovements.reduce((sum, movement) => sum + (Number(movement.card) || 0), 0),
    balance: sales.reduce((sum, sale) => sum + (Number(sale.payments?.balance) || 0), 0),
  };

  const movementRows = movements.length
    ? movements
        .map((movement) => {
          if (movement.type === "cxc-cancellation") {
            const cancellation = movement.cancellation;
            return `
              <div class="report-movement-row sales-report-row cxc-cancellation-row">
                <div class="report-inline-open">
                  <span>Saldo CxC cancelado ${escapeHtml(cancellation.folio || "")}</span>
                  <span>${escapeHtml(cancellation.customerName || "Cliente general")}</span>
                  <span class="sale-payment-detail">Efectivo: <strong>${money.format(0)}</strong></span>
                  <span class="sale-payment-detail">Tarjeta: <strong>${money.format(0)}</strong></span>
                  <span class="sale-payment-detail balance">Autorizó: <strong>${escapeHtml(cancellation.userName || "Gerente")}</strong></span>
                  <strong>${money.format(cancellation.amount || 0)}</strong>
                </div>
              </div>
            `;
          }
          if (movement.type === "payment") {
            const payment = movement.payment;
            return `
              <div class="report-movement-row sales-report-row">
                <button class="report-inline-open" type="button" data-open-sale-ticket="${payment.saleId}">
                  <span>Abono folio ${escapeHtml(payment.folio)}</span>
                  <span>${escapeHtml(payment.customerName)}</span>
                  <span class="sale-payment-detail">Efectivo: <strong>${money.format(payment.cash || 0)}</strong></span>
                  <span class="sale-payment-detail">Tarjeta: <strong>${money.format(payment.card || 0)}</strong></span>
                  <span class="sale-payment-detail balance">Saldo: <strong>${money.format(payment.remainingBalance || 0)}</strong></span>
                  <strong>${money.format(payment.amount || 0)}</strong>
                </button>
                <button class="small-button" type="button" data-edit-customer-payment="${payment.saleId}" data-payment-id="${payment.id}">Editar</button>
                <button class="small-button danger-button" type="button" data-delete-customer-payment="${payment.saleId}" data-payment-id="${payment.id}">Eliminar</button>
              </div>
            `;
          }

          const sale = movement.sale;
          const index = state.sales.findIndex((entry) => entry.id === sale.id);
          const initialPayment = saleInitialPayment(sale);
          return `
            <div class="report-movement-row sales-report-row">
              <button class="report-inline-open" type="button" data-open-sale-ticket="${sale.id}">
                <span>Folio ${saleFolio(sale, index)}</span>
                <span>${escapeHtml(sale.customerName || "Cliente general")}</span>
                <span class="sale-payment-detail">Efectivo: <strong>${money.format(initialPayment.cash || 0)}</strong></span>
                <span class="sale-payment-detail">Tarjeta: <strong>${money.format(initialPayment.card || 0)}</strong></span>
                <span class="sale-payment-detail balance">Saldo: <strong>${money.format(sale.payments?.balance || 0)}</strong></span>
                <strong>${money.format(sale.total || 0)}</strong>
              </button>
              <button class="small-button" type="button" data-edit-sale="${sale.id}">${orderAdditions(sale).length ? "Ver ficha" : "Editar"}</button>
              ${canCancelSales ? `<button class="small-button danger-button" type="button" data-cancel-sale-note="${sale.id}">Cancelar nota</button>` : ""}
            </div>
          `;
        })
        .join("")
    : `<div class="cart-list empty">Aun no hay ventas ni abonos registrados en este turno.</div>`;

  els.reportMovementsList.innerHTML = `
    <div class="today-sales-summary">
      <article>
        <span>Total efectivo</span>
        <strong>${money.format(todaySalesSummary.cash)}</strong>
      </article>
      <article>
        <span>Total tarjeta</span>
        <strong>${money.format(todaySalesSummary.card)}</strong>
      </article>
      <article>
        <span>Cuentas por cobrar</span>
        <strong>${money.format(todaySalesSummary.balance)}</strong>
      </article>
    </div>
    <div class="today-sales-list">
      ${movementRows}
    </div>
  `;
}

function resetProductForm() {
  editingProductId = null;
  currentVariantGroups = [];
  currentVariantItems = [];
  currentPriceTiers = [];
  els.productForm.reset();
  els.productForm.elements.itemType.value = "product";
  els.productFormTitle.textContent = "Agregar producto";
  els.saveProductButton.textContent = "Guardar producto";
  els.cancelEditProduct.classList.add("hidden");
  clearProductMessage();
  renderPriceTiers();
  renderVariantGroups();
  renderVariantCombinations();
}

function fillProductForm(product) {
  setInventoryMode("product");
  editingProductId = product.id;
  currentVariantGroups = cloneData(product.variantGroups);
  currentVariantItems = cloneData(product.variantItems || []);
  currentPriceTiers = cloneData(product.priceTiers || []);
  els.productForm.elements.name.value = product.name;
  els.productForm.elements.sku.value = product.sku;
  els.productForm.elements.category.value = product.category;
  els.productForm.elements.itemType.value = product.itemType === "service" ? "service" : "product";
  els.productForm.elements.cost.value = product.cost || "";
  els.productForm.elements.price.value = product.price || "";
  els.productForm.elements.stock.value = product.stock === null ? "" : product.stock;
  els.productFormTitle.textContent = "Editar producto";
  els.saveProductButton.textContent = "Guardar cambios";
  els.cancelEditProduct.classList.remove("hidden");
  showProductMessage("Editando producto. Si no eliges otra imagen, se conserva la actual.");
  renderPriceTiers();
  renderVariantGroups();
  renderVariantCombinations();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function addVariantGroup() {
  const name = els.variantNameInput.value.trim();
  const options = els.variantOptionsInput.value
    .split(",")
    .map((option) => option.trim())
    .filter(Boolean);

  if (!name || !options.length) {
    showProductMessage("Escribe el nombre de la variante y al menos una opcion.", true);
    return;
  }

  const existingIndex = currentVariantGroups.findIndex((group) => group.name.toLowerCase() === name.toLowerCase());
  const group = { id: uid(), name, options: [...new Set(options)] };
  if (existingIndex >= 0) {
    currentVariantGroups[existingIndex] = group;
  } else {
    currentVariantGroups.push(group);
  }

  els.variantNameInput.value = "";
  els.variantOptionsInput.value = "";
  clearProductMessage();
  renderVariantGroups();
  renderVariantCombinations();
}

function addPendingVariantIfNeeded() {
  const hasName = Boolean(els.variantNameInput.value.trim());
  const hasOptions = Boolean(els.variantOptionsInput.value.trim());
  if (!hasName && !hasOptions) return true;
  if (!hasName || !hasOptions) {
    showProductMessage("Completa nombre y opciones de la variante antes de guardar.", true);
    return false;
  }
  addVariantGroup();
  return true;
}

async function deleteProduct(productId) {
  const product = state.products.find((entry) => entry.id === productId);
  if (!product) return;
  const confirmed = await confirmAction({
    action: "Eliminar",
    title: "Eliminar producto",
    message: `¿Deseas eliminar "${product.name}" del inventario?`,
  });
  if (!confirmed) return;

  state.products = state.products.filter((entry) => entry.id !== productId);
  cart = cart.filter((entry) => entry.productId !== productId);
  if (editingProductId === productId) resetProductForm();
  if (saveState()) {
    render();
    showProductMessage("Producto eliminado.");
  }
}

function saleFolio(sale, fallbackIndex = 0) {
  const number = sale.folio || Math.max(fallbackIndex, 0) + 1;
  return String(number).padStart(4, "0");
}

function nextSaleFolio() {
  const knownSales = [...state.sales, ...(state.cancelledSales || [])];
  const highestSavedFolio = knownSales.reduce((highest, sale) => Math.max(highest, Number(sale.folio) || 0), 0);
  return Math.max(highestSavedFolio, knownSales.length) + 1;
}

function salePaymentHistory(sale) {
  return Array.isArray(sale.payments?.history) ? sale.payments.history : [];
}

function cxcBalanceCancellationHistory(sale) {
  const savedHistory = Array.isArray(sale?.payments?.balanceCancellations) ? sale.payments.balanceCancellations : [];
  const normalized = savedHistory
    .map((entry, index) => {
      const amount = roundCurrency(entry?.amount);
      if (amount <= 0 || !entry?.createdAt) return null;
      const rawFolio = entry.folio || sale?.folio || "";
      return {
        id: entry.id || `${sale?.id || "sale"}-cxc-cancel-${index + 1}`,
        saleId: sale?.id || entry.saleId || "",
        createdAt: entry.createdAt,
        shiftStartedAt: entry.shiftStartedAt || "",
        folio: rawFolio ? String(rawFolio).padStart(4, "0") : "",
        customerName: entry.customerName || sale?.customerName || "Cliente general",
        amount,
        userId: entry.userId || sale?.balanceCancelledByUserId || "",
        userName: entry.userName || sale?.balanceCancelledBy || "Gerente",
      };
    })
    .filter(Boolean);
  const legacyAmount = roundCurrency(sale?.payments?.cancelledBalance);
  if (!normalized.length && legacyAmount > 0 && sale?.balanceCancelledAt) {
    const rawFolio = sale?.folio || "";
    normalized.push({
      id: `${sale?.id || "sale"}-cxc-cancel-legacy`,
      saleId: sale?.id || "",
      createdAt: sale.balanceCancelledAt,
      shiftStartedAt: sale.balanceCancelledShiftStartedAt || "",
      folio: rawFolio ? String(rawFolio).padStart(4, "0") : "",
      customerName: sale?.customerName || "Cliente general",
      amount: legacyAmount,
      userId: sale.balanceCancelledByUserId || "",
      userName: sale.balanceCancelledBy || "Gerente",
    });
  }
  return normalized.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

function cxcBalanceCancellationMovementsInRange(startedAt, closedAt = "") {
  return state.sales
    .flatMap((sale) => cxcBalanceCancellationHistory(sale))
    .filter((movement) => movement.createdAt >= startedAt && (!closedAt || movement.createdAt <= closedAt));
}

function saleInitialPayment(sale) {
  const history = salePaymentHistory(sale);
  const historyCash = history.reduce((sum, payment) => sum + (Number(payment.cash) || 0), 0);
  const historyCard = history.reduce((sum, payment) => sum + (Number(payment.card) || 0), 0);
  const cash = Math.max((Number(sale.payments?.cash) || 0) - historyCash, 0);
  const card = Math.max((Number(sale.payments?.card) || 0) - historyCard, 0);
  return { cash, card, amount: cash + card };
}

function salePaymentMovements(sale) {
  const index = state.sales.findIndex((entry) => entry.id === sale.id);
  const folio = saleFolio(sale, index);
  const customerName = sale.customerName || "Cliente general";
  const initial = saleInitialPayment(sale);
  const movements = [];

  if (initial.amount > 0) {
    movements.push({
      id: `${sale.id}-venta`,
      saleId: sale.id,
      type: "sale",
      createdAt: sale.createdAt || sale.date || "",
      folio,
      customerName,
      cash: initial.cash,
      card: initial.card,
      amount: initial.amount,
      remainingBalance: Number(sale.payments?.balance) || 0,
    });
  }

  salePaymentHistory(sale).forEach((payment) => {
    const cash = Number(payment.cash) || 0;
    const card = Number(payment.card) || 0;
    const amount = Number(payment.amount) || cash + card;
    if (amount <= 0) return;
    movements.push({
      id: payment.id || `${sale.id}-${payment.createdAt || "abono"}`,
      saleId: sale.id,
      type: "payment",
      createdAt: payment.createdAt || sale.createdAt || sale.date || "",
      folio,
      customerName,
      cash,
      card,
      amount,
      remainingBalance: Number(payment.remainingBalance ?? sale.payments?.balance) || 0,
    });
  });

  return movements;
}

function paymentMovementsInRange(startedAt, closedAt = "") {
  return state.sales
    .flatMap(salePaymentMovements)
    .filter((movement) => movement.createdAt >= startedAt && (!closedAt || movement.createdAt <= closedAt));
}

function salesInShift(startedAt) {
  return state.sales.filter((sale) => sale.createdAt >= startedAt);
}

function closeShift() {
  if (!state.shift?.startedAt) return;
  const startedAt = state.shift.startedAt;
  const closedAt = new Date().toISOString();
  const sales = salesInShift(startedAt);
  const paymentMovements = paymentMovementsInRange(startedAt, closedAt);
  const cxcCancellations = cxcBalanceCancellationMovementsInRange(startedAt, closedAt);
  const shiftReport = {
    id: uid(),
    folio: state.shiftReports.length + 1,
    startedAt,
    closedAt,
    saleIds: sales.map((sale) => sale.id),
    saleSnapshots: sales.map((sale) => cloneData(sale)),
    paymentMovementIds: paymentMovements.map((payment) => payment.id),
    cxcCancellationIds: cxcCancellations.map((cancellation) => cancellation.id),
    cxcCancellationSnapshots: cloneData(cxcCancellations),
    cash: paymentMovements.reduce((sum, payment) => sum + (Number(payment.cash) || 0), 0),
    card: paymentMovements.reduce((sum, payment) => sum + (Number(payment.card) || 0), 0),
    balance: sales.reduce((sum, sale) => sum + (Number(sale.payments?.balance) || 0), 0),
    cancelledBalance: cxcCancellations.reduce((sum, cancellation) => sum + (Number(cancellation.amount) || 0), 0),
    total: paymentMovements.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0),
  };
  state.shiftReports.push(shiftReport);
  state.shift = null;
  if (!saveState()) return;
  renderShift();
  renderReports();
}

function openVariantModal(product) {
  pendingVariantProductId = product.id;
  els.variantModalTitle.textContent = `Seleccionar ${product.name}`;
  els.variantQty.value = 1;
  els.variantModalBody.innerHTML = product.variantGroups
    .map(
      (group) => `
        <label class="variant-select-row">
          <span>${escapeHtml(group.name)}</span>
          <select data-variant-name="${escapeHtml(group.name)}">
            ${group.options.map((option) => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join("")}
          </select>
        </label>
      `,
    )
    .join("");
  els.variantModal.classList.remove("hidden");
}

function closeVariantModal() {
  pendingVariantProductId = null;
  els.variantModal.classList.add("hidden");
  els.variantModalBody.innerHTML = "";
}

function addToCart(productId, selections = {}, qty = 1) {
  const product = state.products.find((entry) => entry.id === productId);
  if (!product) return;
  const quantity = Math.max(1, Math.floor(Number(qty) || 1));

  if (product.variantGroups.length && !Object.keys(selections).length) {
    openVariantModal(product);
    return;
  }

  const variantItem = product.variantGroups.length ? findVariantItem(product, selections) : null;
  if (product.variantGroups.length && !variantItem) {
    alert("No existe esa combinacion en inventario.");
    return;
  }

  const stockKey = variantCartKey(product, selections);
  const currentQty = cart
    .filter((entry) => `${entry.productId}|${entry.variantItemId || comboKeyFromSelections(entry.selections || {})}` === stockKey)
    .reduce((sum, entry) => sum + entry.qty, 0);
  const availableStock = variantItem ? variantItem.stock : product.stock;
  if (currentSaleDocumentType !== "quote" && availableStock !== null && currentQty + quantity > availableStock) {
    alert(`Solo hay ${availableStock - currentQty} pieza(s) disponibles para esta combinacion.`);
    return;
  }

  const automaticPrice = productUnitPriceForQuantity(product, quantity);
  cart.push({
    cartKey: `${stockKey}|${uid()}`,
    productId,
    variantItemId: variantItem?.id || null,
    selections,
    qty: quantity,
    price: automaticPrice,
    listPrice: automaticPrice,
  });
  renderCart();
}

function getSaleCustomer() {
  if (!els.newSaleCustomerToggle.checked) {
    currentSaleCustomerId = els.saleCustomerSelect.value;
    return currentSaleCustomerId
      ? state.customers.find((customer) => customer.id === currentSaleCustomerId)
      : null;
  }

  const form = new FormData(els.saleCustomerForm);
  const name = String(form.get("newName") || "").trim();
  if (!name) {
    showSaleCustomerMessage("Captura el nombre del cliente nuevo.", true);
    return false;
  }

  const customer = normalizeCustomer({
    id: uid(),
    name,
    phone: form.get("newPhone"),
    email: form.get("newEmail"),
    address: form.get("newAddress"),
    pending: 0,
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  state.customers.push(customer);
  currentSaleCustomerId = customer.id;
  els.newSaleCustomerToggle.checked = false;
  els.newSaleCustomerFields.classList.add("hidden");
  els.saleCustomerForm.reset();
  showSaleCustomerMessage("Cliente nuevo guardado para esta venta.");
  populateSaleCustomers();
  els.saleCustomerSelect.value = customer.id;
  return customer;
}

function paymentValues() {
  const form = new FormData(els.paymentForm);
  const cash = Number(form.get("cash")) || 0;
  const card = Number(form.get("card")) || 0;
  const total = cartTotals().total;
  const paid = cash + card;
  const balance = Math.max(total - paid, 0);
  return { cash, card, paid, balance, total };
}

function updatePaymentSummary() {
  const values = paymentValues();
  els.paymentTotal.textContent = money.format(values.total);
  els.paymentBalance.textContent = money.format(values.balance);
  els.paymentBalance.classList.toggle("stock-low", values.balance > 0);
}

function openPaymentModal() {
  if (!cart.length) return;
  if (!state.shift?.startedAt) {
    alert("No se puede generar una venta sin un turno abierto. Inicia un turno antes de cobrar.");
    return;
  }
  if (!validateCartStock()) return;
  els.paymentForm.reset();
  els.paymentMessage.textContent = "";
  els.paymentModal.classList.remove("hidden");
  updatePaymentSummary();
}

function closePaymentModal() {
  els.paymentModal.classList.add("hidden");
}

function receiptItemLabel(item) {
  const variant = selectionSummary(item.selections);
  return variant ? `${item.name} (${variant})` : item.name;
}

function saleObservations() {
  const form = new FormData(els.saleCustomerForm);
  return String(form.get("observations") || "").trim();
}

function saleDeliveryDate() {
  const form = new FormData(els.saleCustomerForm);
  return String(form.get("deliveryDate") || "").trim();
}

function openReceiptModal(receipt) {
  posReceiptSaleId = receipt.documentType === "quote" ? "" : receipt.id;
  posProvisionalFolio = posPendingFolio(receipt.documentType === "quote" ? "quotes" : "sales", receipt.id) ? { id: receipt.id } : null;
  const isQuote = receipt.documentType === "quote";
  const isCancelledSale = !isQuote && Boolean(receipt.cancelledAt);
  activeReceiptQuoteId = isQuote ? receipt.id : null;
  posRenderReceiptSync();
  els.createSaleFromQuote?.classList.toggle("hidden", !isQuote);
  const quoteIndex = isQuote ? state.quotes.findIndex((entry) => entry.id === receipt.id) : -1;
  const saleIndex = !isQuote ? state.sales.findIndex((entry) => entry.id === receipt.id) : -1;
  const folioText = isQuote ? quoteFolio(receipt, quoteIndex) : saleFolio(receipt, saleIndex);
  els.receiptModalTitle.textContent = `${isQuote ? "Cotización" : isCancelledSale ? "Nota cancelada" : "Ticket"} ${folioText}`;
  const deliveryText = receipt.deliveryDate ? ` | Entrega ${formatDateOnly(receipt.deliveryDate)}` : "";
  els.receiptDate.textContent = `${formatDateTime(receipt.createdAt)}${deliveryText}`;
  els.receiptSeller.textContent = receipt.sellerName ? `Atendido por: ${receipt.sellerName}` : "";
  const customer = state.customers.find((entry) => entry.id === receipt.customerId);
  els.receiptCustomer.innerHTML = `
    <strong>${escapeHtml(String(receipt.customerName || "Cliente general").toUpperCase())}</strong>
    ${customer?.phone ? `<span>Tel.: ${escapeHtml(customer.phone)}</span>` : ""}
  `;
  els.receiptItems.innerHTML = receipt.items
    .map(
      (item) => `
        <div class="receipt-line receipt-product-line">
          <strong class="receipt-item-qty">${item.qty}</strong>
          <div class="receipt-item-description">
            <strong>${escapeHtml(receiptItemLabel(item))}</strong>
            <span>${money.format(item.price)} / unidad</span>
          </div>
          <strong class="receipt-item-amount">${money.format(item.qty * item.price)}</strong>
        </div>
      `,
    )
    .join("");
  if (receipt.deliveryDate) {
    els.receiptDelivery.innerHTML = `<strong>Fecha de entrega:</strong><span>${formatDateOnly(receipt.deliveryDate)}</span>`;
    els.receiptDelivery.classList.remove("hidden");
  } else {
    els.receiptDelivery.innerHTML = "";
    els.receiptDelivery.classList.add("hidden");
  }
  if (receipt.observations) {
    els.receiptObservations.innerHTML = `<strong>Observaciones del pedido:</strong><span>${escapeHtml(receipt.observations)}</span>`;
    els.receiptObservations.classList.remove("hidden");
  } else {
    els.receiptObservations.innerHTML = "";
    els.receiptObservations.classList.add("hidden");
  }
  els.receiptTotal.textContent = money.format(receipt.total);
  const paid = Number(receipt.payments?.paid) || 0;
  const balance = Number(receipt.payments?.balance) || 0;
  const hasAbono = !isQuote;
  els.receiptPaid.textContent = money.format(paid);
  els.receiptBalance.textContent = money.format(balance);
  els.receiptPaidRow.classList.toggle("hidden", !hasAbono);
  els.receiptBalanceRow.classList.toggle("hidden", !hasAbono);
  els.receiptModal.classList.remove("hidden");
}

async function openQuoteModal() {
  if (!cart.length) return;
  const customer = getSaleCustomer();
  if (customer === false) return;
  const items = cart
    .map((item) => {
      const product = state.products.find((entry) => entry.id === item.productId);
      if (!product) return null;
      return {
        productId: product.id,
        variantItemId: item.variantItemId,
        name: product.name,
        selections: item.selections,
        qty: item.qty,
        price: Number.isFinite(Number(item.price)) ? Number(item.price) : Number(product.price) || 0,
        listPrice: Number.isFinite(Number(item.listPrice)) ? Number(item.listPrice) : Number(product.price) || 0,
        cost: product.cost,
      };
    })
    .filter(Boolean);

  const previousQuote = editingQuoteId ? state.quotes.find((entry) => entry.id === editingQuoteId) : null;
  const assignedFolio = quoteFolioNumber(previousQuote) || nextQuoteFolio();
  const quote = {
    id: previousQuote?.id || uid(),
    folio: assignedFolio,
    documentType: "quote",
    createdAt: previousQuote?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    customerId: customer?.id || "",
    customerName: customer?.name || "Cliente general",
    deliveryDate: saleDeliveryDate(),
    observations: saleObservations(),
    sellerName: previousQuote?.sellerName || activeUser()?.name || "",
    items,
    subtotal: cartTotals().subtotal,
    discount: cartTotals().discount,
    total: cartTotals().total,
  };
  const confirmed = await confirmAction({
    action: "Guardar",
    title: previousQuote ? "Actualizar cotización" : "Guardar cotización",
    message: previousQuote
      ? `¿Deseas guardar los cambios de la cotización folio ${quoteFolio(previousQuote)}?`
      : `¿Deseas guardar la cotización folio ${String(assignedFolio).padStart(4, "0")}?`,
  });
  if (!confirmed) return;
  const previousQuotes = cloneData(state.quotes);
  const previousNextQuoteFolio = state.nextQuoteFolio;
  if (previousQuote) {
    state.quotes = state.quotes.map((entry) => (entry.id === previousQuote.id ? quote : entry));
  } else {
    state.quotes.push(quote);
  }
  state.nextQuoteFolio = Math.max(nextQuoteFolio(), assignedFolio + 1);
  if (!saveState()) {
    state.quotes = previousQuotes;
    state.nextQuoteFolio = previousNextQuoteFolio;
    return;
  }
  editingQuoteId = null;
  updateSaleDocumentType();
  renderQuotes();
  openReceiptModal(quote);
}

async function editQuote(quoteId) {
  const quote = state.quotes.find((entry) => entry.id === quoteId);
  if (!quote) return;
  const confirmed = await confirmAction({
    action: "Editar",
    title: "Editar cotización",
    message: `¿Deseas editar la cotización folio ${quoteFolio(quote)}?`,
  });
  if (!confirmed) return;
  if (editingSaleId) cancelSaleEdit();
  editingQuoteId = quote.id;
  quoteConversionId = null;
  cart = (quote.items || [])
    .filter((item) => state.products.some((product) => product.id === item.productId))
    .map((item) => ({
      productId: item.productId,
      variantItemId: item.variantItemId || "",
      selections: item.selections || {},
      qty: item.qty,
      price: Number(item.price) || 0,
      listPrice: Number.isFinite(Number(item.listPrice)) ? Number(item.listPrice) : Number(item.price) || 0,
      cartKey: `${item.productId}|${item.variantItemId || comboKeyFromSelections(item.selections || {})}|${uid()}`,
    }));
  els.saleCustomerForm.reset();
  els.newSaleCustomerFields.classList.add("hidden");
  currentSaleCustomerId = quote.customerId || "";
  populateSaleCustomers();
  els.saleCustomerSelect.value = currentSaleCustomerId;
  els.saleCustomerForm.elements.deliveryDate.value = quote.deliveryDate || "";
  els.saleCustomerForm.elements.observations.value = quote.observations || "";
  currentSaleDocumentType = "quote";
  closeReceiptModal();
  openView("ventas");
  renderCart();
  showSaleCustomerMessage(`Editando cotización folio ${quoteFolio(quote)}.`);
}

async function deleteQuote(quoteId) {
  const quote = state.quotes.find((entry) => entry.id === quoteId);
  if (!quote) return;
  if (!(await requireManagerPassword("eliminar cotización"))) return;
  const confirmed = await confirmAction({
    action: "Eliminar",
    title: "Eliminar cotización",
    message: `¿Deseas eliminar definitivamente la cotización folio ${quoteFolio(quote)}?`,
  });
  if (!confirmed) return;
  const previousQuotes = cloneData(state.quotes);
  state.quotes = state.quotes.filter((entry) => entry.id !== quoteId);
  if (!saveState()) {
    state.quotes = previousQuotes;
    return;
  }
  if (editingQuoteId === quoteId) {
    editingQuoteId = null;
    cart = [];
    currentSaleDocumentType = "quote";
    renderCart();
  }
  renderQuotes();
}

function closeReceiptModal() {
  posReceiptSaleId = "";
  posProvisionalFolio = null;
  els.receiptModal.classList.add("hidden");
  activeReceiptQuoteId = null;
  els.createSaleFromQuote?.classList.add("hidden");
  if (orderTicketReturn) {
    const saleId = orderTicketReturn;
    orderTicketReturn = "";
    openOrderProduction(saleId);
  }
}

function openView(viewId) {
  if (!canOpenView(viewId)) {
    alert("Este usuario no tiene acceso a esta seccion.");
    return;
  }
  els.navButtons.forEach((entry) => entry.classList.toggle("active", entry.dataset.view === viewId));
  els.views.forEach((entry) => entry.classList.toggle("active", entry.id === viewId));
}

function createSaleFromOpenQuote() {
  if (!state.shift?.startedAt) {
    alert("No se puede generar una venta desde la cotización sin un turno abierto. Inicia un turno primero.");
    return;
  }
  const quote = state.quotes.find((entry) => entry.id === activeReceiptQuoteId);
  if (!quote) return;
  if (editingSaleId) cancelSaleEdit();
  editingQuoteId = null;
  quoteConversionId = quote.id;
  cart = quote.items.map((item) => ({
    productId: item.productId,
    variantItemId: item.variantItemId || "",
    selections: item.selections || {},
    qty: item.qty,
    price: Number.isFinite(Number(item.price)) ? Number(item.price) : Number(state.products.find((entry) => entry.id === item.productId)?.price) || 0,
    listPrice: Number.isFinite(Number(item.listPrice)) ? Number(item.listPrice) : Number(state.products.find((entry) => entry.id === item.productId)?.price) || 0,
    cartKey: `${item.productId}|${item.variantItemId || comboKeyFromSelections(item.selections || {})}|${uid()}`,
  }));
  currentSaleCustomerId = quote.customerId || "";
  if (els.saleCustomerSelect) {
    els.saleCustomerSelect.value = currentSaleCustomerId;
  }
  els.saleCustomerForm.elements.deliveryDate.value = quote.deliveryDate || "";
  els.saleCustomerForm.elements.observations.value = quote.observations || "";
  currentSaleDocumentType = "ticket";
  closeReceiptModal();
  openView("ventas");
  renderCart();
}

function applyThermalPrintPage(bodyClass) {
  document.querySelector("#thermalPrintPageStyle")?.remove();

  const receiptPrintArea = document.querySelector("#receiptPrintArea");
  const contentHeightPx = receiptPrintArea?.getBoundingClientRect().height || 0;
  const contentHeightMm = Math.ceil((contentHeightPx * 25.4) / 96) + 12;
  const pageHeightMm = Math.max(120, Math.min(contentHeightMm, 1000));
  const pageStyle = document.createElement("style");
  pageStyle.id = "thermalPrintPageStyle";
  pageStyle.textContent = `@media print {
    @page { size: 80mm ${pageHeightMm}mm; margin: 0; }
    @page receipt-ticket { size: 80mm ${pageHeightMm}mm; margin: 0; }
  }`;
  document.head.appendChild(pageStyle);
  document.body.classList.add(bodyClass);

  return () => {
    document.body.classList.remove(bodyClass);
    pageStyle.remove();
  };
}

function printWithThermalPage(bodyClass) {
  const removePrintPage = applyThermalPrintPage(bodyClass);
  const cleanup = () => {
    removePrintPage();
    window.removeEventListener("afterprint", cleanup);
  };

  window.addEventListener("afterprint", cleanup, { once: true });
  void document.body.offsetWidth;
  window.print();
}

function printReceipt() {
  printWithThermalPage("printing-receipt");
}

function renderCustomerPaymentNote(sale, availableBalance) {
  const globalIndex = state.sales.findIndex((entry) => entry.id === sale.id);
  const paidAmount = Math.max((Number(sale.total) || 0) - availableBalance, 0);
  const items = Array.isArray(sale.items) ? sale.items : [];
  els.customerPaymentInfo.innerHTML = `
    <strong>Nota folio ${escapeHtml(saleFolio(sale, globalIndex))}</strong>
    <span>${escapeHtml(formatDateTime(sale.createdAt))}</span>
  `;
  els.customerPaymentNote.innerHTML = `
    <div class="customer-payment-note-meta">
      <strong>${escapeHtml(sale.customerName || "Cliente general")}</strong>
      <span>Atendió: ${escapeHtml(sale.sellerName || "Sin vendedor")}</span>
    </div>
    <div class="customer-payment-note-items">
      <div class="customer-payment-note-row is-heading">
        <span>Cant.</span><span>Producto</span><span>Precio</span><span>Importe</span>
      </div>
      ${items
        .map((item) => {
          const quantity = Number(item.qty) || 0;
          const price = Number(item.price) || 0;
          return `
            <div class="customer-payment-note-row">
              <span>${quantity}</span>
              <span>${escapeHtml(receiptItemLabel(item))}</span>
              <span>${money.format(price)}</span>
              <span>${money.format(quantity * price)}</span>
            </div>
          `;
        })
        .join("")}
    </div>
    ${sale.deliveryDate ? `<div class="customer-payment-note-extra"><strong>Entrega:</strong> ${escapeHtml(sale.deliveryDate)}</div>` : ""}
    ${sale.observations ? `<div class="customer-payment-note-extra"><strong>Observaciones:</strong> ${escapeHtml(sale.observations)}</div>` : ""}
    <div class="customer-payment-note-totals">
      <div><span>Total de la nota</span><strong>${money.format(Number(sale.total) || 0)}</strong></div>
      <div><span>Total pagado</span><strong>${money.format(paidAmount)}</strong></div>
      <div><span>Saldo pendiente</span><strong>${money.format(availableBalance)}</strong></div>
    </div>
  `;
}

function selectCustomerPaymentMode(mode) {
  if (editingCustomerPaymentId) return;
  customerPaymentMode = mode === "settle" ? "settle" : "partial";
  const sale = state.sales.find((entry) => entry.id === pendingCustomerPaymentSaleId);
  const balance = sale ? saleBalance(sale) : 0;
  const cashInput = els.customerPaymentForm.elements.cash;
  const cardInput = els.customerPaymentForm.elements.card;
  const isSettling = customerPaymentMode === "settle";
  els.customerPaymentSettle.classList.toggle("is-active", isSettling);
  els.customerPaymentPartial.classList.toggle("is-active", !isSettling);
  els.customerPaymentSettle.setAttribute("aria-pressed", String(isSettling));
  els.customerPaymentPartial.setAttribute("aria-pressed", String(!isSettling));
  els.customerPaymentModeMessage.textContent = isSettling
    ? "Se cargó el saldo completo en efectivo. Puedes repartirlo entre efectivo y tarjeta antes de confirmar."
    : "Captura el monto que el cliente abonará, en efectivo, tarjeta o ambos. El resto seguirá pendiente.";
  els.confirmCustomerPayment.textContent = isSettling ? "Confirmar saldo" : "Confirmar abono";
  if (isSettling) {
    cashInput.value = balance.toFixed(2);
    cardInput.value = "";
  } else {
    cashInput.value = "";
    cardInput.value = "";
  }
  els.customerPaymentMessage.textContent = "";
  els.customerPaymentMessage.classList.remove("error");
}

function openCustomerPaymentModal(saleId, paymentId = "") {
  const sale = state.sales.find((entry) => entry.id === saleId);
  if (!sale) return;
  const payment = paymentId ? salePaymentHistory(sale).find((entry) => entry.id === paymentId) : null;
  const balance = saleBalance(sale);
  if (balance <= 0 && !payment) return;
  pendingCustomerPaymentSaleId = sale.id;
  editingCustomerPaymentId = payment?.id || null;
  const availableBalance = balance + (Number(payment?.amount) || 0);
  if (els.customerPaymentTitle) els.customerPaymentTitle.textContent = payment ? "Editar abono" : "Nota por cobrar";
  els.customerPaymentTotal.textContent = money.format(availableBalance);
  els.customerPaymentForm.reset();
  renderCustomerPaymentNote(sale, availableBalance);
  els.customerPaymentModeSelector.classList.toggle("hidden", Boolean(payment));
  if (payment) {
    customerPaymentMode = "edit";
    els.customerPaymentForm.elements.cash.value = Number(payment.cash) || "";
    els.customerPaymentForm.elements.card.value = Number(payment.card) || "";
    els.customerPaymentModeMessage.textContent = "Modifica la forma de pago o el importe de este abono y guarda los cambios.";
    els.confirmCustomerPayment.textContent = "Guardar cambios del abono";
  } else {
    selectCustomerPaymentMode("partial");
  }
  els.customerPaymentMessage.textContent = "";
  els.customerPaymentMessage.classList.remove("error");
  els.customerPaymentModal.classList.remove("hidden");
}

function closeCustomerPaymentModal() {
  pendingCustomerPaymentSaleId = null;
  editingCustomerPaymentId = null;
  customerPaymentMode = "partial";
  if (els.customerPaymentTitle) els.customerPaymentTitle.textContent = "Nota por cobrar";
  els.confirmCustomerPayment.textContent = "Confirmar abono";
  els.customerPaymentModal.classList.add("hidden");
}

function syncWarehouseRowsFromInputs() {
  if (!els.warehouseItemsTable) return;
  warehouseRows = [...els.warehouseItemsTable.querySelectorAll("[data-warehouse-row]")].map((rowEl) => ({
    id: rowEl.dataset.warehouseRow,
    itemLabel: rowEl.querySelector("[data-warehouse-product]")?.value || "",
    item: warehouseItemValueFromLabel(rowEl.querySelector("[data-warehouse-product]")?.value || ""),
    quantity: Math.max(1, Math.floor(Number(rowEl.querySelector("[data-warehouse-quantity]")?.value) || 1)),
    cost: rowEl.querySelector("[data-warehouse-cost]")?.value || "",
  }));
  updateWarehouseEntryTotals();
}

function updateWarehouseEntryTotals() {
  if (!els.warehousePiecesTotal || !els.warehouseCostTotal) return;
  const totals = warehouseRows.reduce(
    (acc, row) => {
      const quantity = Math.max(0, Math.floor(Number(row.quantity) || 0));
      const cost = row.cost === "" ? 0 : Number(row.cost) || 0;
      acc.pieces += quantity;
      acc.cost += quantity * cost;
      return acc;
    },
    { pieces: 0, cost: 0 },
  );
  els.warehousePiecesTotal.textContent = totals.pieces;
  els.warehouseCostTotal.textContent = money.format(totals.cost);
}

function warehouseRowDetail(row) {
  const [productId, variantItemId] = row.item.split("::");
  const product = state.products.find((entry) => entry.id === productId);
  if (!product) return null;
  if (product.itemType === "service") return null;
  const variantItem = variantItemId ? product.variantItems.find((entry) => entry.id === variantItemId) : null;
  if (variantItemId && !variantItem) return null;
  const quantity = Math.max(1, Math.floor(Number(row.quantity) || 1));
  const cost = row.cost === "" ? product.cost : Number(row.cost);
  return {
    productId,
    variantItemId: variantItemId || "",
    productName: product.name,
    variantText: variantItem ? selectionSummary(variantItem.selections) : "Sin variantes",
    sku: variantItem?.sku || product.sku,
    quantity,
    cost,
    total: quantity * cost,
  };
}

function warehouseDefaultCost(itemValue) {
  const [productId] = itemValue.split("::");
  const product = state.products.find((entry) => entry.id === productId);
  return product ? product.cost : "";
}

function buildWarehouseReport() {
  syncWarehouseRowsFromInputs();
  const supplier = state.suppliers.find((entry) => entry.id === els.warehouseSupplierSelect.value);
  const preparedBy = String(els.warehousePreparedBy.value || "").trim();
  const registerExpense = Boolean(els.warehouseForm.elements.registerExpense?.checked);
  const items = warehouseRows.map(warehouseRowDetail).filter(Boolean);
  if (!supplier) {
    showWarehouseMessage("Selecciona un proveedor dado de alta.", true);
    return null;
  }
  if (!preparedBy) {
    showWarehouseMessage("Captura quien elabora el ingreso.", true);
    return null;
  }
  if (warehouseRows.some((row) => row.itemLabel && !row.item)) {
    showWarehouseMessage("Selecciona productos de la lista de coincidencias.", true);
    return null;
  }
  if (!items.length || items.some((item) => item.quantity <= 0 || !Number.isFinite(item.cost))) {
    showWarehouseMessage("Captura producto, cantidad y costo en al menos una partida.", true);
    return null;
  }
  return {
    id: uid(),
    folio: nextWarehouseFolio(),
    supplierId: supplier.id,
    supplierName: supplier.name,
    preparedBy,
    createdAt: new Date().toISOString(),
    items,
    total: items.reduce((sum, item) => sum + item.total, 0),
    registerExpense,
    expenseId: "",
    applied: false,
  };
}

function openWarehouseReport(report) {
  pendingWarehouseReport = report;
  els.warehouseReportFolio.textContent = String(report.folio).padStart(4, "0");
  els.warehouseReportSupplier.textContent = report.supplierName;
  els.warehouseReportPreparedBy.textContent = report.preparedBy;
  els.warehouseReportDate.textContent = formatDateTime(report.createdAt);
  els.warehouseReportExpense.textContent = report.registerExpense ? "Sí" : "No";
  els.warehouseReportItems.innerHTML = report.items
    .map(
      (item) => `
        <div class="receipt-line">
          <div>
            <strong>${escapeHtml(item.productName)}</strong>
            <span>${escapeHtml(item.variantText)} | Codigo: ${escapeHtml(item.sku)}</span>
            <span>${item.quantity} pza(s) x ${money.format(item.cost)}</span>
          </div>
          <strong>${money.format(item.total)}</strong>
        </div>
      `,
    )
    .join("");
  els.warehouseReportTotal.textContent = money.format(report.total);
  els.warehouseReportModal.classList.remove("hidden");
}

function applyWarehouseReport() {
  if (!pendingWarehouseReport || pendingWarehouseReport.applied) return false;
  pendingWarehouseReport.items.forEach((item) => {
    const product = state.products.find((entry) => entry.id === item.productId);
    if (!product) return;
    product.cost = item.cost;
    if (item.variantItemId) {
      const variantItem = product.variantItems.find((entry) => entry.id === item.variantItemId);
      if (variantItem) {
        variantItem.stock = variantItem.stock === null ? item.quantity : variantItem.stock + item.quantity;
      }
      return;
    }
    product.stock = product.stock === null ? item.quantity : product.stock + item.quantity;
  });
  pendingWarehouseReport.applied = true;
  if (pendingWarehouseReport.registerExpense) {
    const expenseId = uid();
    pendingWarehouseReport.expenseId = expenseId;
    state.expenses.push({
      id: expenseId,
      provider: pendingWarehouseReport.supplierName,
      category: "Compras",
      amount: Number(pendingWarehouseReport.total) || 0,
      date: today(),
      observations: `Ingreso a almacén folio ${String(pendingWarehouseReport.folio || 0).padStart(4, "0")}`,
      warehouseEntryId: pendingWarehouseReport.id,
    });
  }
  state.warehouseEntries.push(cloneData(pendingWarehouseReport));
  if (!saveState()) {
    pendingWarehouseReport.applied = false;
    delete pendingWarehouseReport.expenseId;
    return false;
  }
  warehouseRows = [{ id: uid(), item: "", itemLabel: "", quantity: 1, cost: "" }];
  els.warehouseForm.reset();
  render();
  setInventoryMode("warehouse");
  showWarehouseMessage(pendingWarehouseReport.registerExpense ? "Ingreso y gasto registrados." : "Ingreso registrado sin generar gasto.");
  return true;
}

async function deleteWarehouseEntry(entryId) {
  const entry = state.warehouseEntries.find((item) => item.id === entryId);
  if (!entry) return;
  if (!(await requireManagerPassword("eliminar movimiento de almacen"))) return;
  const confirmed = await confirmAction({
    action: "Eliminar",
    title: "Eliminar movimiento de almacén",
    message: `¿Deseas eliminar el ingreso folio ${String(entry.folio || 0).padStart(4, "0")}? Las piezas agregadas se descontarán del inventario${entry.expenseId ? " y también se eliminará el gasto relacionado" : ""}.`,
  });
  if (!confirmed) return;

  const previousProducts = cloneData(state.products);
  const previousEntries = cloneData(state.warehouseEntries);
  const previousExpenses = cloneData(state.expenses);
  (entry.items || []).forEach((item) => {
    const product = state.products.find((candidate) => candidate.id === item.productId);
    if (!product || product.itemType === "service") return;
    const quantity = Math.max(0, Number(item.quantity) || 0);
    if (item.variantItemId) {
      const variantItem = product.variantItems.find((candidate) => candidate.id === item.variantItemId);
      if (variantItem) variantItem.stock = Math.max(0, (Number(variantItem.stock) || 0) - quantity);
      return;
    }
    product.stock = Math.max(0, (Number(product.stock) || 0) - quantity);
  });
  state.warehouseEntries = state.warehouseEntries.filter((item) => item.id !== entryId);
  state.expenses = state.expenses.filter((expense) => expense.id !== entry.expenseId && expense.warehouseEntryId !== entryId);

  if (!saveState()) {
    state.products = previousProducts;
    state.warehouseEntries = previousEntries;
    state.expenses = previousExpenses;
    return;
  }
  renderInventory();
  populateWarehouseItems();
  renderReports();
}

function closeWarehouseReport({ print = false } = {}) {
  const applied = applyWarehouseReport();
  if (!applied && pendingWarehouseReport && !pendingWarehouseReport.applied) return;
  if (print && applied) {
    document.body.classList.add("printing-warehouse-report");
    window.print();
    document.body.classList.remove("printing-warehouse-report");
  }
  els.warehouseReportModal.classList.add("hidden");
  pendingWarehouseReport = null;
}

function saleProductsText(sale) {
  return (Array.isArray(sale.items) ? sale.items : []).map((item) => `${item.qty} ${receiptItemLabel(item)}`).join(", ");
}

function salePaymentMethodText(sale) {
  const payment = saleInitialPayment(sale);
  if (payment.cash > 0 && payment.card > 0) {
    return `Efectivo ${money.format(payment.cash)} · Tarjeta ${money.format(payment.card)}`;
  }
  if (payment.cash > 0) return "Efectivo";
  if (payment.card > 0) return "Tarjeta";
  return "Sin pago en efectivo o tarjeta";
}

function paymentMovementMethodText(payment) {
  const cash = Number(payment?.cash) || 0;
  const card = Number(payment?.card) || 0;
  if (cash > 0 && card > 0) return `Efectivo ${money.format(cash)} · Tarjeta ${money.format(card)}`;
  if (cash > 0) return "Efectivo";
  if (card > 0) return "Tarjeta";
  return "Sin pago registrado";
}

function shiftXReportTotals(paymentMovements) {
  return paymentMovements.reduce(
    (totals, entry) => {
      const payment = Number.isFinite(Number(entry?.cash)) || Number.isFinite(Number(entry?.card)) ? entry : saleInitialPayment(entry);
      totals.cash += Number(payment.cash) || 0;
      totals.card += Number(payment.card) || 0;
      return totals;
    },
    { cash: 0, card: 0 },
  );
}

function shiftXReportMovements(startedAt, closedAt) {
  const sales = salesInShift(startedAt)
    .filter((sale) => !closedAt || sale.createdAt <= closedAt)
    .filter((sale) => saleInitialPayment(sale).amount > 0)
    .map((sale) => ({ type: "sale", createdAt: sale.createdAt || sale.date || "", sale }));
  const customerPayments = paymentMovementsInRange(startedAt, closedAt)
    .filter((payment) => payment.type === "payment")
    .map((payment) => ({ type: "payment", createdAt: payment.createdAt || "", payment }));
  const cancellations = cxcBalanceCancellationMovementsInRange(startedAt, closedAt)
    .map((cancellation) => ({ type: "cxc-cancellation", createdAt: cancellation.createdAt || "", cancellation }));
  return [...sales, ...customerPayments, ...cancellations].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

function openShiftXReport() {
  if (!state.shift?.startedAt) {
    alert("Inicia un turno para generar el Reporte X.");
    return;
  }
  const generatedAt = new Date().toISOString();
  const paymentMovements = paymentMovementsInRange(state.shift.startedAt, generatedAt);
  const movements = shiftXReportMovements(state.shift.startedAt, generatedAt);
  const totals = shiftXReportTotals(paymentMovements);
  const user = activeUser();
  els.shiftXReportMeta.innerHTML = `
    <span><strong>FECHA QUE ABARCA:</strong></span>
    <span>${formatDateTime(state.shift.startedAt)} al ${formatDateTime(generatedAt)}</span>
    <strong>ELABORADO POR: ${escapeHtml(user?.name || "Sin usuario activo")}</strong>
  `;
  els.shiftXReportItems.innerHTML = `
    <div class="shift-x-ticket-row heading">
      <span>Folio</span><span>Productos</span><span>Monto</span>
    </div>
    ${
      movements.length
        ? movements
            .map((movement) => {
              if (movement.type === "cxc-cancellation") {
                const cancellation = movement.cancellation;
                return `
                  <div class="shift-x-ticket-row shift-x-cancelled-row">
                    <strong>${escapeHtml(cancellation.folio || "-")}</strong>
                    <span>
                      <strong>SALDO CxC CANCELADO</strong>
                      <small>${escapeHtml(cancellation.customerName || "Cliente general")}</small>
                      <small>Autorizó: ${escapeHtml(cancellation.userName || "Gerente")}</small>
                    </span>
                    <span class="shift-x-amount">
                      <strong>${money.format(Number(cancellation.amount) || 0)}</strong>
                      <small>No se suma a ingresos</small>
                    </span>
                  </div>
                `;
              }
              if (movement.type === "payment") {
                const payment = movement.payment;
                return `
                  <div class="shift-x-ticket-row shift-x-payment-row">
                    <strong>${escapeHtml(payment.folio)}</strong>
                    <span>
                      <strong>ABONO / SALDO CxC</strong>
                      <small>${escapeHtml(payment.customerName || "Cliente general")}</small>
                    </span>
                    <span class="shift-x-amount">
                      <strong>${money.format(Number(payment.amount) || 0)}</strong>
                      <small>${escapeHtml(paymentMovementMethodText(payment))}</small>
                    </span>
                  </div>
                `;
              }
              const sale = movement.sale;
              const index = state.sales.findIndex((entry) => entry.id === sale.id);
              const income = saleInitialPayment(sale);
              return `
                <div class="shift-x-ticket-row">
                  <strong>${saleFolio(sale, index)}</strong>
                  <span>${escapeHtml(saleProductsText(sale)) || "Sin productos registrados"}</span>
                  <span class="shift-x-amount">
                    <strong>${money.format(income.amount)}</strong>
                    <small>${escapeHtml(salePaymentMethodText(sale))}</small>
                  </span>
                </div>
              `;
            })
            .join("")
        : `<div class="cart-list empty">No hay ventas, abonos ni saldos cancelados en el turno actual.</div>`
    }
  `;
  els.shiftXReportTotals.innerHTML = `
    <div><span>Total efectivo</span><strong>${money.format(totals.cash)}</strong></div>
    <div><span>Total tarjeta</span><strong>${money.format(totals.card)}</strong></div>
  `;
  els.shiftXReportModal.classList.remove("hidden");
}

function openShiftDetail(reportId) {
  const report = state.shiftReports.find((entry) => entry.id === reportId);
  if (!report) return;
  const snapshots = Array.isArray(report.saleSnapshots) ? report.saleSnapshots : [];
  const snapshotById = new Map(snapshots.map((sale) => [sale.id, sale]));
  const sales = (Array.isArray(report.saleIds) ? report.saleIds : [])
    .map((id) => snapshotById.get(id) || saleAtProductionCutoff(state.sales.find((sale) => sale.id === id), report.closedAt))
    .filter(Boolean);
  const paymentMovements = paymentMovementsInRange(report.startedAt, report.closedAt).filter((movement) => movement.type === "payment");
  const cxcCancellations = Array.isArray(report.cxcCancellationSnapshots)
    ? report.cxcCancellationSnapshots
    : cxcBalanceCancellationMovementsInRange(report.startedAt, report.closedAt);
  const movements = [
    ...sales.map((sale) => ({ type: "sale", createdAt: sale.createdAt, sale })),
    ...paymentMovements.map((payment) => ({ type: "payment", createdAt: payment.createdAt, payment })),
    ...cxcCancellations.map((cancellation) => ({ type: "cxc-cancellation", createdAt: cancellation.createdAt, cancellation })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  els.shiftDetailMeta.innerHTML = `
    Folio turno: <strong>${String(report.folio || 0).padStart(4, "0")}</strong><br />
    Inicio caja: ${formatDateTime(report.startedAt)}<br />
    Cierre caja: ${formatDateTime(report.closedAt)}
  `;
  els.shiftDetailItems.innerHTML = `
    <div class="letter-report-row heading">
      <span>Movimiento</span><span>Detalle</span><span>Efectivo</span><span>Tarjeta</span><span>Total</span>
    </div>
    ${movements
      .map((movement) => {
        if (movement.type === "cxc-cancellation") {
          const cancellation = movement.cancellation;
          return `
            <div class="letter-report-row cxc-cancellation-detail-row">
              <span>CxC ${escapeHtml(cancellation.folio || "-")}</span>
              <span>Saldo cancelado de ${escapeHtml(cancellation.customerName || "Cliente general")} | Autorizó: ${escapeHtml(cancellation.userName || "Gerente")}</span>
              <span>${money.format(0)}</span>
              <span>${money.format(0)}</span>
              <strong>${money.format(cancellation.amount || 0)}</strong>
            </div>
          `;
        }
        if (movement.type === "payment") {
          const payment = movement.payment;
          return `
            <div class="letter-report-row">
              <span>Abono ${escapeHtml(payment.folio)}</span>
              <span>${escapeHtml(payment.customerName)} | Saldo ${money.format(payment.remainingBalance || 0)}</span>
              <span>${money.format(payment.cash || 0)}</span>
              <span>${money.format(payment.card || 0)}</span>
              <strong>${money.format(payment.amount || 0)}</strong>
            </div>
          `;
        }

        const sale = movement.sale;
        const index = state.sales.findIndex((entry) => entry.id === sale.id);
        const initialPayment = saleInitialPayment(sale);
        return `
          <div class="letter-report-row">
            <span>${saleFolio(sale, index)}</span>
            <span>${escapeHtml(saleProductsText(sale))}</span>
            <span>${money.format(initialPayment.cash || 0)}</span>
            <span>${money.format(initialPayment.card || 0)}</span>
            <strong>${money.format(sale.total || 0)}</strong>
          </div>
        `;
      })
      .join("")}
  `;
  els.shiftDetailTotals.innerHTML = `
    <div><span>Efectivo</span><strong>${money.format(report.cash || 0)}</strong></div>
    <div><span>Tarjeta</span><strong>${money.format(report.card || 0)}</strong></div>
    <div><span>Saldos CxC cancelados</span><strong>${money.format(report.cancelledBalance ?? cxcCancellations.reduce((sum, cancellation) => sum + (Number(cancellation.amount) || 0), 0))}</strong></div>
    <div><span>Total global</span><strong>${money.format(report.total || 0)}</strong></div>
  `;
  els.shiftDetailModal.classList.remove("hidden");
}

function openWarehouseEntryDetail(entryId) {
  const entry = state.warehouseEntries.find((item) => item.id === entryId);
  if (!entry) return;
  const pieces = entry.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  els.warehouseEntryDetailMeta.innerHTML = `
    Folio movimiento: <strong>${String(entry.folio || 0).padStart(4, "0")}</strong><br />
    Fecha: ${formatDateTime(entry.createdAt)}<br />
    Elabora: ${escapeHtml(entry.preparedBy || "Sin elaborar")}
  `;
  els.warehouseEntryDetailItems.innerHTML = `
    <div class="letter-report-row heading warehouse-entry">
      <span>Articulo</span><span>Piezas</span><span>Costo</span><span>Total</span>
    </div>
    ${entry.items
      .map(
        (item) => `
          <div class="letter-report-row warehouse-entry">
            <span>${escapeHtml(item.productName)} ${escapeHtml(item.variantText)}</span>
            <span>${item.quantity}</span>
            <span>${money.format(item.cost)}</span>
            <strong>${money.format(item.total)}</strong>
          </div>
        `,
      )
      .join("")}
  `;
  els.warehouseEntryDetailTotals.innerHTML = `
    <div><span>Total piezas</span><strong>${pieces}</strong></div>
    <div><span>Total costo</span><strong>${money.format(entry.total || 0)}</strong></div>
  `;
  els.warehouseEntryDetailModal.classList.remove("hidden");
}

function openExpenseReportRangeModal() {
  const categories = availableExpenseConcepts();
  if (els.expenseReportConcept) {
    els.expenseReportConcept.innerHTML = `
      <option value="">Todos los conceptos</option>
      ${categories
        .map((category) => `<option value="${escapeHtml(category)}" ${category === expenseReportFilters.category ? "selected" : ""}>${escapeHtml(category)}</option>`)
        .join("")}
    `;
  }
  const expenses = reportFilteredExpenses();
  const sortedDates = expenses.map((expense) => expense.date).filter(Boolean).sort();
  els.expenseReportStart.value = sortedDates[0] || today();
  els.expenseReportEnd.value = sortedDates[sortedDates.length - 1] || today();
  els.expenseReportRangeMessage.textContent = "";
  els.expenseReportRangeMessage.classList.remove("error");
  els.expenseReportRangeModal.classList.remove("hidden");
}

function expenseMatchesDateRange(expense, start, end) {
  const date = String(expense.date || "");
  return (!start || date >= start) && (!end || date <= end);
}

function openExpenseReportDetail(start, end) {
  const expenses = filterExpenses(reportFilteredExpenses(), { start, end });
  const total = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  const providerText = expenseReportFilters.provider || "Todos los proveedores";
  const categoryText = expenseReportFilters.category || "Todos los conceptos";
  const periodText = start && end ? `Del <strong>${escapeHtml(start)}</strong> al <strong>${escapeHtml(end)}</strong>` : start ? `Desde <strong>${escapeHtml(start)}</strong>` : end ? `Hasta <strong>${escapeHtml(end)}</strong>` : "Todo el historial";

  els.expenseReportMeta.innerHTML = `
    ${periodText}<br />
    Proveedor: ${escapeHtml(providerText)}<br />
    Concepto: ${escapeHtml(categoryText)}
  `;
  els.expenseReportItems.innerHTML = `
    <div class="letter-report-row expense-report-detail-row heading">
      <span>Fecha</span><span>Proveedor</span><span>Concepto</span><span>Monto</span>
    </div>
    ${
      expenses.length
        ? expenses
            .map(
              (expense) => `
                <div class="letter-report-row expense-report-detail-row">
                  <span>${escapeHtml(expense.date || "")}</span>
                  <span>${escapeHtml(expenseProvider(expense))}</span>
                  <span>${escapeHtml(expenseCategory(expense))}</span>
                  <strong>${money.format(expense.amount || 0)}</strong>
                </div>
              `,
            )
            .join("")
        : `<div class="cart-list empty">No hay gastos con los criterios seleccionados.</div>`
    }
  `;
  els.expenseReportTotal.innerHTML = `<div><span>Total</span><strong>${money.format(total)}</strong></div>`;
  els.expenseReportRangeModal.classList.add("hidden");
  els.expenseReportDetailModal.classList.remove("hidden");
}

function openCxcReport() {
  const rows = cxcRows();
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  els.cxcReportMeta.innerHTML = `Fecha de emision: <strong>${formatDateTime(new Date().toISOString())}</strong>`;
  els.cxcReportItems.innerHTML = `
    <div class="letter-report-row cxc-report-detail-row heading">
      <span>Nombre del cliente</span><span>Folio</span><span>Fecha</span><span>Importe</span>
    </div>
    ${
      rows.length
        ? rows
            .map(
              (row) => `
                <div class="letter-report-row cxc-report-detail-row">
                  <span>${escapeHtml(row.customerName)}</span>
                  <span>${escapeHtml(row.folio)}</span>
                  <span>${escapeHtml(row.date)}</span>
                  <strong>${money.format(row.amount)}</strong>
                </div>
              `,
            )
            .join("")
        : `<div class="cart-list empty">No hay clientes con saldo pendiente.</div>`
    }
  `;
  els.cxcReportTotal.innerHTML = `<div><span>Total</span><strong>${money.format(total)}</strong></div>`;
  els.cxcReportModal.classList.remove("hidden");
}

function openResultsReport() {
  const rows = monthlyResultRows();
  const totals = resultSummaryForMonth(currentMonthPrefix());
  els.resultsReportMeta.innerHTML = `
    Fecha de emision: <strong>${formatDateTime(new Date().toISOString())}</strong><br />
    Mes: <strong>${escapeHtml(totals.label)}</strong>
  `;
  els.resultsReportItems.innerHTML = `
    <div class="letter-report-row results-report-detail-row heading">
      <span>Fecha</span><span>Ingreso / egreso</span><span>Concepto</span><span>Monto</span>
    </div>
    ${
      rows.length
        ? rows
            .map(
              (row) => `
                <div class="letter-report-row results-report-detail-row">
                  <span>${escapeHtml(row.date)}</span>
                  <span>${escapeHtml(row.type)}</span>
                  <span>${escapeHtml(row.concept)}</span>
                  <strong>${money.format(row.amount)}</strong>
                </div>
              `,
            )
            .join("")
        : `<div class="cart-list empty">No hay movimientos registrados en el mes en curso.</div>`
    }
  `;
  els.resultsReportTotals.innerHTML = `
    <div><span>Saldo inicial</span><strong>${money.format(totals.previousBalance)}</strong></div>
    <div><span>Ingresos del mes</span><strong>${money.format(totals.income)}</strong></div>
    <div><span>Egresos del mes</span><strong>${money.format(totals.outcome)}</strong></div>
    <div><span>Resultado del mes</span><strong>${money.format(totals.monthlyResult)}</strong></div>
  `;
  els.resultsReportModal.classList.remove("hidden");
}

function openStockReport() {
  const rows = stockReportRows();
  const totalPieces = rows.reduce((sum, row) => sum + (Number(row.stock) || 0), 0);
  const categoryLabel = stockReportCategory || "Todas las categorias";
  els.stockReportMeta.innerHTML = `
    Fecha de emision: <strong>${formatDateTime(new Date().toISOString())}</strong><br />
    Categoria: <strong>${escapeHtml(categoryLabel)}</strong>
  `;
  els.stockReportItems.innerHTML = `
    <div class="letter-report-row stock-report-detail-row heading">
      <span>Producto</span><span>SKU</span><span>Categoria</span><span>Variante</span><span>Existencia</span>
    </div>
    ${
      rows.length
        ? rows
            .map(
              (row) => `
                <div class="letter-report-row stock-report-detail-row">
                  <strong>${escapeHtml(row.product.name)}</strong>
                  <span>${escapeHtml(row.sku)}</span>
                  <span>${escapeHtml(row.product.category)}</span>
                  <span>${row.variantText}</span>
                  <strong>${Number(row.stock) || 0}</strong>
                </div>
              `,
            )
            .join("")
        : `<div class="cart-list empty">No hay productos en esta categoria.</div>`
    }
  `;
  els.stockReportTotal.innerHTML = `<div><span>Total de piezas</span><strong>${totalPieces}</strong></div>`;
  els.stockReportModal.classList.remove("hidden");
}

function customerPaymentValues() {
  const form = new FormData(els.customerPaymentForm);
  const cash = Number(form.get("cash")) || 0;
  const card = Number(form.get("card")) || 0;
  return { cash, card, amount: cash + card };
}

function recalculateSalePayments(sale, initialPayment = saleInitialPayment(sale)) {
  sale.payments = sale.payments || {};
  sale.payments.history = salePaymentHistory(sale).sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));

  const total = Number(sale.total) || 0;
  let paidCash = Number(initialPayment.cash) || 0;
  let paidCard = Number(initialPayment.card) || 0;
  let paidAmount = paidCash + paidCard;

  sale.payments.history.forEach((payment) => {
    const originalCash = Number(payment.cash) || 0;
    const originalCard = Number(payment.card) || 0;
    const originalAmount = originalCash + originalCard;
    const totalAtPayment = saleTotalAtProductionCutoff(sale, payment.createdAt);
    const cancelledAtPayment = productionCancelledBalance(sale, payment.createdAt);
    const available = Math.max(roundCurrency(totalAtPayment - paidAmount - cancelledAtPayment), 0);
    const appliedAmount = Math.min(originalAmount, available);
    const appliedCash = Math.min(originalCash, appliedAmount);
    const appliedCard = Math.max(appliedAmount - appliedCash, 0);

    payment.cash = appliedCash;
    payment.card = appliedCard;
    payment.amount = appliedAmount;
    paidCash += appliedCash;
    paidCard += appliedCard;
    paidAmount += appliedAmount;
    payment.remainingBalance = Math.max(roundCurrency(totalAtPayment - paidAmount - cancelledAtPayment), 0);
  });

  sale.payments.cash = paidCash;
  sale.payments.card = paidCard;
  sale.payments.paid = paidAmount;
  const cancelled = productionCancelledBalance(sale);
  sale.payments.balance = Math.max(roundCurrency(total - paidAmount - cancelled), 0);
  sale.paymentMethod = sale.payments.balance > 0 ? "Credito" : cancelled > 0 ? "Saldo cancelado" : "Pagado";
}

function openCustomerPaymentReceipt(data) {
  els.customerPaymentReceiptDate.textContent = formatDateTime(data.createdAt);
  els.customerPaymentReceiptBody.innerHTML = `
    <div class="receipt-line">
      <span>Nota</span>
      <strong>Folio ${escapeHtml(data.folio)}</strong>
    </div>
    <div class="receipt-line">
      <span>Cliente</span>
      <strong>${escapeHtml(data.customerName)}</strong>
    </div>
    <div class="receipt-line">
      <span>Abono aplicado</span>
      <strong>${money.format(data.amount)}</strong>
    </div>
    <div class="receipt-line">
      <span>Efectivo</span>
      <strong>${money.format(data.cash)}</strong>
    </div>
    <div class="receipt-line">
      <span>Tarjeta</span>
      <strong>${money.format(data.card)}</strong>
    </div>
    <div class="receipt-total">
      <span>Saldo restante</span>
      <strong>${money.format(data.remainingBalance)}</strong>
    </div>
  `;
  els.customerPaymentReceiptModal.classList.remove("hidden");
}

function printCustomerPaymentReceipt() {
  document.body.classList.add("printing-customer-payment");
  window.print();
  document.body.classList.remove("printing-customer-payment");
}

async function confirmCustomerPayment() {
  const sale = state.sales.find((entry) => entry.id === pendingCustomerPaymentSaleId);
  if (!sale) return;
  const values = customerPaymentValues();
  const editingPayment = editingCustomerPaymentId ? salePaymentHistory(sale).find((entry) => entry.id === editingCustomerPaymentId) : null;
  const originalPaymentAmount = Number(editingPayment?.amount) || 0;
  const currentBalance = saleBalance(sale) + originalPaymentAmount;
  if (values.amount <= 0) {
    els.customerPaymentMessage.textContent = "Captura un monto en efectivo o tarjeta.";
    els.customerPaymentMessage.classList.add("error");
    return;
  }
  if (values.amount - currentBalance > 0.009) {
    els.customerPaymentMessage.textContent = `El pago no puede superar el saldo pendiente de ${money.format(currentBalance)}.`;
    els.customerPaymentMessage.classList.add("error");
    return;
  }
  if (!editingPayment && customerPaymentMode === "settle" && Math.abs(values.amount - currentBalance) > 0.009) {
    els.customerPaymentMessage.textContent = `Para saldar la nota, efectivo y tarjeta deben sumar ${money.format(currentBalance)}.`;
    els.customerPaymentMessage.classList.add("error");
    return;
  }

  const operationTitle = editingPayment ? "Editar abono" : customerPaymentMode === "settle" ? "Saldar nota" : "Registrar abono";
  const operationText = editingPayment ? "actualizar este abono" : customerPaymentMode === "settle" ? "saldar esta nota" : "registrar este abono";
  const confirmed = await confirmAction({
    action: "Guardar",
    title: operationTitle,
    message: `¿Deseas ${operationText} por ${money.format(Math.min(values.amount, currentBalance))}?`,
  });
  if (!confirmed) return;

  const previousState = cloneData(state);
  const initialPayment = saleInitialPayment(sale);
  const appliedAmount = Math.min(values.amount, currentBalance);
  const appliedCash = Math.min(values.cash, appliedAmount);
  const appliedCard = Math.max(appliedAmount - appliedCash, 0);
  sale.payments = sale.payments || {};
  sale.payments.history = sale.payments.history || [];
  const createdAt = editingPayment?.createdAt || new Date().toISOString();
  const globalIndex = state.sales.findIndex((entry) => entry.id === sale.id);
  if (editingPayment) {
    editingPayment.cash = appliedCash;
    editingPayment.card = appliedCard;
    editingPayment.amount = appliedAmount;
  } else {
    sale.payments.history.push({
      id: uid(),
      createdAt,
      cash: appliedCash,
      card: appliedCard,
      amount: appliedAmount,
      remainingBalance: 0,
    });
  }
  recalculateSalePayments(sale, initialPayment);

  if (sale.customerId) {
    syncCustomerPending(sale.customerId);
    expandedCustomerHistoryId = sale.customerId;
  }

  if (!saveState()) {
    state = previousState;
    render();
    return;
  }
  closeCustomerPaymentModal();
  renderCustomers();
  renderReports();
  openCustomerPaymentReceipt({
    folio: saleFolio(sale, globalIndex),
    customerName: sale.customerName,
    createdAt,
    cash: appliedCash,
    card: appliedCard,
    amount: appliedAmount,
    remainingBalance: sale.payments.balance,
  });
}

async function deleteCustomerPayment(saleId, paymentId) {
  const sale = state.sales.find((entry) => entry.id === saleId);
  const payment = sale ? salePaymentHistory(sale).find((entry) => entry.id === paymentId) : null;
  if (!sale || !payment) return;
  const confirmed = await confirmAction({
    action: "Eliminar",
    title: "Eliminar abono",
    message: `¿Deseas eliminar este abono por ${money.format(payment.amount || 0)} del folio ${saleFolio(sale, state.sales.findIndex((entry) => entry.id === sale.id))}?`,
  });
  if (!confirmed) return;

  const previousState = cloneData(state);
  const initialPayment = saleInitialPayment(sale);
  sale.payments.history = salePaymentHistory(sale).filter((entry) => entry.id !== paymentId);
  recalculateSalePayments(sale, initialPayment);

  if (sale.customerId) {
    syncCustomerPending(sale.customerId);
    expandedCustomerHistoryId = sale.customerId;
  }

  if (!saveState()) {
    state = previousState;
    render();
    return;
  }
  renderCustomers();
  renderReports();
}

function removeFromCart(cartKey) {
  const item = cart.find((entry) => entry.cartKey === cartKey);
  if (!item) return;
  item.qty -= 1;
  const product = state.products.find((entry) => entry.id === item.productId);
  if (product && item.qty > 0) {
    const automaticPrice = productUnitPriceForQuantity(product, item.qty);
    item.price = automaticPrice;
    item.listPrice = automaticPrice;
  }
  cart = cart.filter((entry) => entry.qty > 0);
  renderCart();
}

function updateCartQty(cartKey, value) {
  const item = cart.find((entry) => entry.cartKey === cartKey);
  if (!item) return;
  const product = state.products.find((entry) => entry.id === item.productId);
  if (!product) return;
  const variantItem = item.variantItemId ? product.variantItems.find((entry) => entry.id === item.variantItemId) : null;
  const availableStock = variantItem ? variantItem.stock : product.stock;
  let quantity = Math.max(1, Math.floor(Number(value) || 1));

  if (currentSaleDocumentType !== "quote" && availableStock !== null && quantity > availableStock) {
    quantity = availableStock;
    alert(`Solo hay ${availableStock} pieza(s) disponibles.`);
  }

  item.qty = quantity;
  const automaticPrice = productUnitPriceForQuantity(product, quantity);
  item.price = automaticPrice;
  item.listPrice = automaticPrice;
  renderCart();
}

function updateCartPrice(cartKey, value) {
  const item = cart.find((entry) => entry.cartKey === cartKey);
  if (!item) return;
  const product = state.products.find((entry) => entry.id === item.productId);
  const basePrice = Number(productUnitPriceForQuantity(product, item.qty)) || Number(product?.price) || 0;
  const price = Number(value);

  if (!Number.isFinite(price) || price <= 0) {
    alert("Captura un precio mayor a cero.");
    item.price = basePrice;
    item.listPrice = basePrice;
  } else {
    const roundedPrice = Math.round(price * 100) / 100;
    item.price = roundedPrice;
    item.listPrice = Math.max(basePrice, roundedPrice);
  }
  renderCart();
}
function restoreSaleStock(sale) {
  sale.items.forEach((item) => {
    const product = state.products.find((entry) => entry.id === item.productId);
    if (!product) return;
    if (item.variantItemId) {
      const variantItem = product.variantItems.find((entry) => entry.id === item.variantItemId);
      if (variantItem && variantItem.stock !== null) variantItem.stock += item.qty;
      return;
    }
    if (hasStockControl(product)) product.stock += item.qty;
  });
}

function roundCurrency(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function saleBalanceAt(sale, closedAt) {
  const initial = saleInitialPayment(sale).amount;
  const laterPayments = salePaymentHistory(sale)
    .filter((payment) => !closedAt || String(payment.createdAt || "") <= closedAt)
    .reduce(
      (sum, payment) =>
        sum + (Number(payment.amount) || (Number(payment.cash) || 0) + (Number(payment.card) || 0)),
      0,
    );
  return Math.max(roundCurrency(saleTotalAtProductionCutoff(sale, closedAt) - initial - laterPayments - productionCancelledBalance(sale, closedAt)), 0);
}

function adjustShiftReportsForCancelledSale(sale) {
  const movements = salePaymentMovements(sale);
  const cancelledMovementIds = new Set(movements.map((movement) => movement.id));
  state.shiftReports = state.shiftReports.map((report) => {
    const movementIds = new Set(Array.isArray(report.paymentMovementIds) ? report.paymentMovementIds : []);
    const reversedMovements = movements.filter((movement) => {
      const createdAt = String(movement.createdAt || "");
      return (
        movementIds.has(movement.id) ||
        (createdAt && createdAt >= String(report.startedAt || "") && createdAt <= String(report.closedAt || ""))
      );
    });
    const reversedCash = reversedMovements.reduce((sum, movement) => sum + (Number(movement.cash) || 0), 0);
    const reversedCard = reversedMovements.reduce((sum, movement) => sum + (Number(movement.card) || 0), 0);
    const snapshots = Array.isArray(report.saleSnapshots) ? report.saleSnapshots : [];
    const snapshot = snapshots.find((entry) => entry.id === sale.id);
    const includesSale = (Array.isArray(report.saleIds) && report.saleIds.includes(sale.id)) || Boolean(snapshot);
    const reversedBalance = includesSale
      ? Number(snapshot?.payments?.balance ?? saleBalanceAt(sale, report.closedAt)) || 0
      : 0;
    const cash = Math.max(roundCurrency((Number(report.cash) || 0) - reversedCash), 0);
    const card = Math.max(roundCurrency((Number(report.card) || 0) - reversedCard), 0);

    return {
      ...report,
      saleIds: Array.isArray(report.saleIds) ? report.saleIds.filter((id) => id !== sale.id) : [],
      saleSnapshots: snapshots.filter((entry) => entry.id !== sale.id),
      paymentMovementIds: Array.isArray(report.paymentMovementIds)
        ? report.paymentMovementIds.filter((id) => !cancelledMovementIds.has(id))
        : [],
      cash,
      card,
      balance: Math.max(roundCurrency((Number(report.balance) || 0) - reversedBalance), 0),
      total: roundCurrency(cash + card),
    };
  });
}

async function cancelSaleNote(saleId) {
  const sale = state.sales.find((entry) => entry.id === saleId);
  if (!sale) return;
  if (!isManagerMode()) {
    alert("Solo un gerente puede cancelar notas.");
    return;
  }
  if (!(await requireActiveUserPassword("cancelar la nota"))) return;
  const confirmed = await confirmAction({
    action: "Cancelar nota",
    title: "Cancelar nota",
    message: `¿Deseas cancelar la nota folio ${saleFolio(sale, state.sales.findIndex((entry) => entry.id === sale.id))}? Se cancelarán todos sus ingresos y abonos, se quitará el saldo de CxC y las piezas regresarán al inventario.`,
  });
  if (!confirmed) return;

  const previousState = cloneData(state);
  const wasEditing = editingSaleId === saleId;
  if (!wasEditing) restoreSaleStock(sale);
  adjustShiftReportsForCancelledSale(sale);
  state.cancelledSales = state.cancelledSales || [];
  state.cancelledSales.push({
    ...cloneData(sale),
    cancelledAt: new Date().toISOString(),
    cancelledByUserId: activeUser()?.id || "",
    cancelledBy: activeUser()?.name || "",
  });
  state.sales = state.sales.filter((entry) => entry.id !== saleId);
  if (sale.customerId) syncCustomerPending(sale.customerId);
  if (wasEditing) {
    editingSaleId = null;
    cart = [];
    currentSaleDocumentType = "ticket";
  }
  if (!saveState()) {
    state = previousState;
    render();
    return;
  }
  render();
}

function applyCxcBalanceCancellation(sale, user) {
  const cancelledAmount = Number(sale.payments?.balance) || 0;
  if (cancelledAmount <= 0) return 0;
  const cancelledAt = new Date().toISOString();
  const globalIndex = state.sales.findIndex((entry) => entry.id === sale.id);
  sale.payments = sale.payments || {};
  sale.payments.balanceCancellations = cxcBalanceCancellationHistory(sale);
  sale.payments.balanceCancellations.push({
    id: uid(),
    saleId: sale.id,
    createdAt: cancelledAt,
    shiftStartedAt: state.shift?.startedAt || "",
    folio: saleFolio(sale, globalIndex),
    customerName: sale.customerName || "Cliente general",
    amount: roundCurrency(cancelledAmount),
    userId: user?.id || "",
    userName: user?.name || "Gerente",
  });
  sale.payments.balance = 0;
  sale.payments.cancelledBalance = roundCurrency((Number(sale.payments.cancelledBalance) || 0) + cancelledAmount);
  sale.balanceCancelledAt = cancelledAt;
  sale.balanceCancelledShiftStartedAt = state.shift?.startedAt || "";
  sale.balanceCancelledByUserId = user?.id || "";
  sale.balanceCancelledBy = user?.name || "";
  sale.paymentMethod = "Saldo cancelado";
  return cancelledAmount;
}

async function cancelCxcBalance(saleId) {
  const sale = state.sales.find((entry) => entry.id === saleId);
  const pendingBalance = Number(sale?.payments?.balance) || 0;
  if (!sale || pendingBalance <= 0) return;
  const manager = activeUser();
  if (!manager || manager.role !== "manager") {
    alert("Solo un gerente puede cancelar saldos de CxC.");
    return;
  }
  if (!state.shift?.startedAt) {
    alert("Inicia un turno antes de cancelar el saldo para que el movimiento quede registrado en su reporte.");
    return;
  }
  if (!(await requireActiveUserPassword("cancelar el saldo pendiente"))) return;
  const confirmed = await confirmAction({
    action: "Cancelar saldo",
    title: "Cancelar saldo pendiente",
    message: `¿Deseas cancelar el saldo pendiente de ${money.format(pendingBalance)} del folio ${saleFolio(sale, state.sales.findIndex((entry) => entry.id === sale.id))}? La venta y sus pagos se conservarán, ningún producto regresará al inventario y la cancelación quedará registrada en el reporte del turno.`,
  });
  if (!confirmed) return;

  const previousState = cloneData(state);
  applyCxcBalanceCancellation(sale, manager);
  if (sale.customerId) syncCustomerPending(sale.customerId);
  if (!saveState()) {
    state = previousState;
    render();
    return;
  }
  render();
}

function deductSaleStock(sale, products = state.products) {
  sale.items.forEach((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    if (!product) return;
    if (item.variantItemId) {
      const variantItem = product.variantItems.find((entry) => entry.id === item.variantItemId);
      if (variantItem && variantItem.stock !== null) variantItem.stock -= item.qty;
      return;
    }
    if (hasStockControl(product)) product.stock -= item.qty;
  });
}

function cancelSaleEdit() {
  const sale = state.sales.find((entry) => entry.id === editingSaleId);
  if (sale) deductSaleStock(sale);
  editingSaleId = null;
  quoteConversionId = null;
  currentSaleDocumentType = "ticket";
  updateSaleDocumentType();
}

async function editTodaySale(saleId) {
  const sale = state.sales.find((entry) => entry.id === saleId);
  if (!sale) return;
  if (orderAdditions(sale).length) {
    openView("pedidos");
    openOrderProduction(saleId);
    return;
  }
  const confirmed = await confirmAction({
    action: "Editar",
    title: "Editar nota de venta",
    message: `¿Deseas editar la nota folio ${saleFolio(sale, state.sales.findIndex((entry) => entry.id === sale.id))}?`,
  });
  if (!confirmed) return;
  if (editingSaleId && editingSaleId !== saleId) cancelSaleEdit();
  restoreSaleStock(sale);
  editingSaleId = sale.id;
  currentSaleDocumentType = "ticket";
  currentSaleCustomerId = sale.customerId || "";
  if (els.saleCustomerSelect) els.saleCustomerSelect.value = currentSaleCustomerId;
  els.saleCustomerForm.elements.deliveryDate.value = sale.deliveryDate || "";
  els.saleCustomerForm.elements.observations.value = sale.observations || "";
  cart = sale.items.map((item) => ({
    productId: item.productId,
    variantItemId: item.variantItemId || null,
    selections: item.selections || {},
    qty: item.qty,
    price: Number.isFinite(Number(item.price)) ? Number(item.price) : Number(state.products.find((entry) => entry.id === item.productId)?.price) || 0,
    listPrice: Number.isFinite(Number(item.listPrice)) ? Number(item.listPrice) : Number(state.products.find((entry) => entry.id === item.productId)?.price) || 0,
    cartKey: `${item.productId}|${item.variantItemId || comboKeyFromSelections(item.selections || {})}|${uid()}`,
  }));
  openView("ventas");
  renderCart();
  renderInventory();
}

function completeSale(payment) {
  if (!cart.length) return;
  const previousState = cloneData(state);
  if (!state.shift?.startedAt) {
    closePaymentModal();
    alert(
      "La venta fue bloqueada porque no hay un turno abierto. Inicia un turno y vuelve a cobrar.",
    );
    return;
  }

  const previousSale = editingSaleId
    ? state.sales.find((entry) => entry.id === editingSaleId)
    : null;

  if (previousSale?.items?.length) {
    for (const oldItem of previousSale.items) {
      const oldProduct = state.products.find(
        (entry) => entry.id === oldItem.productId,
      );
      if (!oldProduct) continue;
      if (oldItem.variantItemId) {
        const variantItem = oldProduct.variantItems?.find(
          (entry) => entry.id === oldItem.variantItemId,
        );
        if (variantItem && variantItem.stock !== null) {
          variantItem.stock += oldItem.qty;
        }
      } else if (hasStockControl(oldProduct)) {
        oldProduct.stock += oldItem.qty;
      }
    }
  }

  if (!validateCartStock()) {
    state = previousState;
    return;
  }

  const customer = getSaleCustomer();
  if (customer === false) {
    state = previousState;
    return;
  }

  let total = 0;
  let profit = 0;
  const items = cart.map((item) => {
    const product = state.products.find((entry) => entry.id === item.productId);
    const itemPrice = Number.isFinite(Number(item.price))
      ? Number(item.price)
      : Number(product.price) || 0;
    const itemListPrice = Number.isFinite(Number(item.listPrice))
      ? Number(item.listPrice)
      : Number(product.price) || itemPrice;
    total += itemPrice * item.qty;
    profit += (itemPrice - product.cost) * item.qty;
    if (item.variantItemId) {
      const variantItem = product.variantItems.find(
        (entry) => entry.id === item.variantItemId,
      );
      if (variantItem && variantItem.stock !== null) {
        variantItem.stock -= item.qty;
      }
    } else if (hasStockControl(product)) {
      product.stock -= item.qty;
    }
    return {
      productId: product.id,
      variantItemId: item.variantItemId,
      name: product.name,
      selections: item.selections,
      qty: item.qty,
      price: itemPrice,
      listPrice: itemListPrice,
      cost: product.cost,
    };
  });
  const subtotal = items.reduce(
    (sum, item) =>
      sum + (Number(item.listPrice) || Number(item.price) || 0) * item.qty,
    0,
  );
  const discount = items.reduce(
    (sum, item) =>
      sum +
      Math.max(
        (Number(item.listPrice) || Number(item.price) || 0) -
          (Number(item.price) || 0),
        0,
      ) *
        item.qty,
    0,
  );

  const sale = {
    id: previousSale?.id || uid(),
    folio: previousSale?.folio || nextSaleFolio(),
    date: previousSale?.date || today(),
    createdAt: previousSale?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    shiftStartedAt:
      previousSale?.shiftStartedAt || state.shift?.startedAt || null,
    orderDesign: Boolean(previousSale?.orderDesign),
    orderPrinted: Boolean(previousSale?.orderPrinted),
    orderInProduction: Boolean(previousSale?.orderInProduction),
    orderCompleted: Boolean(previousSale?.orderCompleted),
    orderCompletedAt: previousSale?.orderCompletedAt || "",
    orderDesignNames: previousSale?.orderDesignNames || {},
    orderRoster: previousSale?.orderRoster,
    customerId: customer?.id || "",
    customerName: customer?.name || "Cliente general",
    deliveryDate: saleDeliveryDate(),
    observations: saleObservations(),
    sellerName: previousSale?.sellerName || activeUser()?.name || "",
    paymentMethod: payment.balance > 0 ? "Credito" : "Pagado",
    payments: {
      cash: payment.cash,
      card: payment.card,
      paid: payment.paid,
      balance: payment.balance,
    },
    items,
    subtotal,
    discount,
    total,
    profit,
  };

  if (previousSale) {
    state.sales = state.sales.map((entry) =>
      entry.id === previousSale.id ? sale : entry,
    );
  } else {
    state.sales.push(sale);
  }
  if (!previousSale && quoteConversionId) {
    state.quotes = state.quotes.filter(
      (quote) => quote.id !== quoteConversionId,
    );
    activeReceiptQuoteId = null;
  }

  if (customer && payment.balance > 0 && !previousSale) {
    customer.pending += payment.balance;
    customer.notes.unshift(
      `Venta con saldo pendiente de ${money.format(payment.balance)} el ${formatDateTime(new Date().toISOString())}.`,
    );
    customer.updatedAt = new Date().toISOString();
  }

  if (previousSale?.customerId) syncCustomerPending(previousSale.customerId);
  if (customer?.id) syncCustomerPending(customer.id);

  if (!saveState()) {
    state = previousState;
    els.paymentMessage.textContent =
      "No se guardó la venta en este navegador. Revisa el aviso de sincronización antes de cobrar otra vez.";
    return;
  }

  if (typeof syncSaleDriveFolder === "function") {
    syncSaleDriveFolder(sale, customer);
  }

  cart = [];
  editingSaleId = null;
  quoteConversionId = null;
  currentSaleCustomerId = "";
  els.saleCustomerForm.reset();
  els.newSaleCustomerFields.classList.add("hidden");
  closePaymentModal();
  render();
  openReceiptModal(sale);
}

els.loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.users.length && !usePosStaffSession()) {
    state.activeUserId = "";
    hideLoginScreen();
    openView("usuarios");
    showUserMessage("Crea el primer usuario gerente para activar el acceso.");
    return;
  }

  const username = els.loginUser?.value;
  const password = els.loginPassword?.value;
  let userId;
  if (usePosStaffSession()) {
    if (els.loginButton.disabled) return;
    els.loginButton.disabled = true;
    try {
      userId = await posStaffSignIn(username, password);
      if (!state.users.some((entry) => entry.id === userId)) {
        await runPosSync(true);
      }
      if (!state.users.some((entry) => entry.id === userId)) {
        posStaffSignOut();
        throw new Error("Sincroniza esta caja para cargar el perfil del usuario.");
      }
    } catch (error) {
      showLoginMessage(error.message, true);
      return;
    } finally {
      els.loginButton.disabled = false;
      els.loginPassword.value = "";
    }
  } else {
    userId = findLoginUser(username, password)?.id;
  }
  if (!userId) {
    showLoginMessage("Usuario o contrasena incorrectos.", true);
    return;
  }

  state.activeUserId = userId;
  saveState();
  render();
  hideLoginScreen();
  openView("ventas");
});

els.logoutButton?.addEventListener("click", () => {
  if (usePosStaffSession()) posStaffSignOut();
  state.activeUserId = "";
  saveState();
  render();
  showLoginScreen();
});

els.actionConfirmAccept?.addEventListener("click", () => finishActionConfirmation(true));
els.actionConfirmCancel?.addEventListener("click", () => finishActionConfirmation(false));
els.actionConfirmModal?.addEventListener("click", (event) => {
  if (event.target === els.actionConfirmModal) finishActionConfirmation(false);
});
els.shiftPasswordForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  finishActiveUserPassword(true);
});
els.cancelShiftPassword?.addEventListener("click", () => finishActiveUserPassword(false));
els.shiftPasswordModal?.addEventListener("click", (event) => {
  if (event.target === els.shiftPasswordModal) finishActiveUserPassword(false);
});
els.cancelChangePassword?.addEventListener("click", closeChangePasswordModal);
els.changePasswordModal?.addEventListener("click", (event) => {
  if (event.target === els.changePasswordModal) closeChangePasswordModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !els.actionConfirmModal?.classList.contains("hidden")) {
    finishActionConfirmation(false);
  }
  if (event.key === "Escape" && !els.changePasswordModal?.classList.contains("hidden")) {
    closeChangePasswordModal();
  }
});

els.navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    openView(button.dataset.view);
  });
});

els.saleSearch.addEventListener("input", renderSaleProducts);
els.reportCards.forEach((card) => {
  card.addEventListener("click", () => {
    const reportType = card.dataset.reportCard || "shifts";
    if (!canOpenReport(reportType)) {
      alert("Este usuario no tiene acceso a este reporte.");
      return;
    }
    setActiveReportType(reportType);
    renderReportMovements();
  });
});
els.reportMovementsList.addEventListener("click", async (event) => {
  const shiftId = event.target.closest("[data-open-shift-report]")?.dataset.openShiftReport;
  const warehouseId = event.target.closest("[data-open-warehouse-entry]")?.dataset.openWarehouseEntry;
  const deleteWarehouseId = event.target.closest("[data-delete-warehouse-entry]")?.dataset.deleteWarehouseEntry;
  const saleId = event.target.closest("[data-open-sale-ticket]")?.dataset.openSaleTicket;
  const historySaleButton = event.target.closest("[data-open-history-sale]");
  const editSaleId = event.target.closest("[data-edit-sale]")?.dataset.editSale;
  const cancelSaleNoteId = event.target.closest("[data-cancel-sale-note]")?.dataset.cancelSaleNote;
  const cancelCxcBalanceId = event.target.closest("[data-cancel-cxc-balance]")?.dataset.cancelCxcBalance;
  const editPaymentButton = event.target.closest("[data-edit-customer-payment]");
  const deletePaymentButton = event.target.closest("[data-delete-customer-payment]");
  const cxcSaleId = event.target.closest("[data-cxc-sale]")?.dataset.cxcSale;
  const generateExpenseReport = event.target.closest("[data-open-expense-report]");
  const generateSalesHistoryReport = event.target.closest("[data-open-sales-history-report]");
  const addExpenseConceptButton = event.target.closest("[data-add-expense-concept]");
  const generateCxcReport = event.target.closest("[data-open-cxc-report]");
  const generateResultsReport = event.target.closest("[data-open-results-report]");
  const generateStockReport = event.target.closest("[data-open-stock-report]");
  if (deleteWarehouseId) {
    await deleteWarehouseEntry(deleteWarehouseId);
    return;
  }
  if (cancelSaleNoteId) {
    await cancelSaleNote(cancelSaleNoteId);
    return;
  }
  if (cancelCxcBalanceId) {
    await cancelCxcBalance(cancelCxcBalanceId);
    return;
  }
  if (editPaymentButton) {
    openCustomerPaymentModal(editPaymentButton.dataset.editCustomerPayment, editPaymentButton.dataset.paymentId);
    return;
  }
  if (deletePaymentButton) {
    await deleteCustomerPayment(deletePaymentButton.dataset.deleteCustomerPayment, deletePaymentButton.dataset.paymentId);
    return;
  }
  if (shiftId) openShiftDetail(shiftId);
  if (warehouseId) openWarehouseEntryDetail(warehouseId);
  if (historySaleButton) {
    const historySaleId = historySaleButton.dataset.openHistorySale;
    const historySource = historySaleButton.dataset.historySaleSource;
    const collection = historySource === "cancelled" ? state.cancelledSales || [] : state.sales;
    const sale = collection.find((entry) => entry.id === historySaleId);
    if (sale) openReceiptModal(sale);
    return;
  }
  if (saleId) {
    const sale = state.sales.find((entry) => entry.id === saleId);
    if (sale) openReceiptModal(sale);
  }
  if (editSaleId) {
    await editTodaySale(editSaleId);
  }
  if (cxcSaleId) openCustomerPaymentModal(cxcSaleId);
  if (addExpenseConceptButton) {
    addExpenseConcept();
    return;
  }
  if (generateSalesHistoryReport) {
    openSalesHistoryReportRangeModal();
    return;
  }
  if (generateExpenseReport) openExpenseReportRangeModal();
  if (generateCxcReport) openCxcReport();
  if (generateResultsReport) openResultsReport();
  if (generateStockReport) openStockReport();
});
els.reportMovementsList.addEventListener("change", (event) => {
  if (event.target.matches("[data-stock-category]")) {
    stockReportCategory = event.target.value;
    renderStockReportMovements();
    return;
  }
  const filterName = event.target.dataset.expenseFilter;
  if (!filterName) return;
  expenseReportFilters = { ...expenseReportFilters, [filterName]: event.target.value };
  renderExpenseReportMovements();
});
els.saleCategoryFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeSaleCategory = button.dataset.category || "";
  renderSaleCategoryFilters();
  renderSaleProducts();
});
els.saleCustomerSelect.addEventListener("change", () => {
  currentSaleCustomerId = els.saleCustomerSelect.value;
});
els.newSaleCustomerToggle.addEventListener("change", () => {
  els.newSaleCustomerFields.classList.toggle("hidden", !els.newSaleCustomerToggle.checked);
  if (els.newSaleCustomerToggle.checked) {
    els.saleCustomerSelect.value = "";
    currentSaleCustomerId = "";
  }
  showSaleCustomerMessage("");
});
els.startShift.addEventListener("click", async () => {
  const hasActiveShift = Boolean(state.shift?.startedAt);
  if (hasActiveShift) {
    const confirmed = await confirmAction({
      action: "Cerrar",
      title: "Cerrar turno",
      message: "¿Deseas cerrar el turno y generar su reporte?",
    });
    if (!confirmed) return;
    if (!(await requireActiveUserPassword("cerrar turno"))) return;
    closeShift();
    return;
  }
  const confirmed = await confirmAction({
    action: "Guardar",
    title: "Iniciar turno",
    message: "¿Deseas iniciar un nuevo turno?",
  });
  if (!confirmed) return;
  state.shift = { startedAt: new Date().toISOString() };
  if (!saveState()) return;
  renderShift();
  renderReports();
});
els.reportX.addEventListener("click", openShiftXReport);
els.inventorySearch.addEventListener("input", renderInventory);
els.customerSearch.addEventListener("input", renderCustomers);
els.supplierSearch.addEventListener("input", renderSuppliers);
els.companyLogoInput?.addEventListener("change", async (event) => {
  const imageData = await readImage(event.target.files?.[0], { maxWidth: 900, maxHeight: 420, quality: 0.82, maxBytes: 220 * 1024 });
  if (!imageData) {
    showProductMessage("No se pudo optimizar el logotipo. Prueba con JPG, PNG o WEBP.", true);
    event.target.value = "";
    return;
  }
  const confirmed = await confirmAction({ action: "Guardar", title: "Guardar logotipo", message: "¿Deseas guardar este logotipo para la empresa?" });
  if (!confirmed) {
    event.target.value = "";
    return;
  }
  state.warehouseLogoData = imageData;
  if (saveState()) renderWarehouseLogo();
  event.target.value = "";
});
els.showProductForm.addEventListener("click", () => setInventoryMode("product"));
els.showWarehouseForm.addEventListener("click", () => setInventoryMode("warehouse"));
els.addPriceTier?.addEventListener("click", addPriceTier);
els.addVariantGroup.addEventListener("click", addVariantGroup);
els.cancelEditProduct.addEventListener("click", resetProductForm);
els.closeVariantModal.addEventListener("click", closeVariantModal);
els.productForm.elements.itemType.addEventListener("change", () => {
  applyProductTypeFields();
  renderVariantCombinations();
});

els.variantGroupsList.addEventListener("click", async (event) => {
  const id = event.target.dataset.removeVariant;
  if (!id) return;
  if (!(await requireManagerPassword("eliminar variante"))) return;
  currentVariantGroups = currentVariantGroups.filter((group) => group.id !== id);
  renderVariantGroups();
  renderVariantCombinations();
});

els.priceTiersList?.addEventListener("input", syncPriceTiersFromInputs);
els.priceTiersList?.addEventListener("click", (event) => {
  const id = event.target.dataset.removePriceTier;
  if (!id) return;
  syncPriceTiersFromInputs();
  currentPriceTiers = currentPriceTiers.filter((tier) => tier.id !== id);
  renderPriceTiers();
});

els.saleProducts.addEventListener("click", (event) => {
  const addTarget = event.target.closest("[data-add]");
  const id = addTarget?.dataset.add;
  if (!id) return;
  const product = state.products.find((entry) => entry.id === id);
  if (product) openVariantModal(product);
});

els.quoteList?.addEventListener("click", async (event) => {
  const editQuoteId = event.target.closest("[data-edit-quote]")?.dataset.editQuote;
  const deleteQuoteId = event.target.closest("[data-delete-quote]")?.dataset.deleteQuote;
  if (editQuoteId) {
    await editQuote(editQuoteId);
    return;
  }
  if (deleteQuoteId) {
    await deleteQuote(deleteQuoteId);
    return;
  }
  const quoteId = event.target.closest("[data-open-quote]")?.dataset.openQuote;
  if (!quoteId) return;
  const quote = state.quotes.find((entry) => entry.id === quoteId);
  if (quote) openReceiptModal({ ...quote, documentType: "quote" });
});

els.pendingOrderList?.addEventListener("click", (event) => {
  const orderSaleId = event.target.closest("[data-open-order-sale]")?.dataset.openOrderSale;
  if (!orderSaleId) return;
  openOrderProduction(orderSaleId, event.target.closest("button"));
});

els.pendingOrderList?.addEventListener("change", async (event) => {
  const processType = event.target.dataset.orderProcess;
  const processSaleId = event.target.dataset.orderId;
  if (processType && processSaleId) {
    const sale = state.sales.find((entry) => entry.id === processSaleId);
    if (!sale) return;
    const previousProcess = {
      orderDesign: sale.orderDesign,
      orderPrinted: sale.orderPrinted,
      orderInProduction: sale.orderInProduction,
      deliveryDate: sale.deliveryDate,
    };
    updateOrderProcess(sale, processType, event.target.checked);
    if (saveState()) renderPendingOrders();
    else {
      Object.assign(sale, previousProcess);
      event.target.checked = !event.target.checked;
    }
    return;
  }

  const orderSaleId = event.target.dataset.completeOrder;
  if (!orderSaleId) return;
  const sale = state.sales.find((entry) => entry.id === orderSaleId);
  if (!sale) return;
  const confirmed = await confirmAction({
    action: "Editar",
    title: "Actualizar pedido",
    message: event.target.checked ? "¿Deseas marcar este pedido como terminado?" : "¿Deseas marcar este pedido como pendiente?",
  });
  if (!confirmed) {
    event.target.checked = !event.target.checked;
    return;
  }
  sale.orderCompleted = event.target.checked;
  sale.orderCompletedAt = event.target.checked ? new Date().toISOString() : "";
  if (saveState()) renderPendingOrders();
});

els.taskForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const taskForm = event.currentTarget;
  const form = new FormData(taskForm);
  const task = normalizeTask({
    id: uid(),
    description: form.get("description"),
    responsible: form.get("responsible"),
    dueDate: form.get("dueDate"),
    urgent: form.get("urgent") === "on",
    createdAt: new Date().toISOString(),
  });
  if (!task.description || !task.responsible || !task.dueDate) {
    showTaskMessage("Captura la tarea, responsable y fecha requerida.", true);
    return;
  }
  const confirmed = await confirmAction({
    action: "Guardar",
    title: "Guardar tarea",
    message: "¿Deseas guardar esta tarea?",
  });
  if (!confirmed) return;
  const previousTasks = cloneData(state.tasks);
  state.tasks.push(task);
  if (saveState()) {
    taskForm.reset();
    showTaskMessage("Tarea agregada.");
    renderTasks();
  } else {
    state.tasks = previousTasks;
  }
});

els.taskList?.addEventListener("change", async (event) => {
  const urgentTaskId = event.target.dataset.taskUrgent;
  const completedTaskId = event.target.dataset.taskComplete;

  if (urgentTaskId) {
    const task = state.tasks.find((entry) => entry.id === urgentTaskId);
    if (!task) return;
    const confirmed = await confirmAction({
      action: "Editar",
      title: "Editar tarea",
      message: "¿Deseas cambiar el estado urgente de esta tarea?",
    });
    if (!confirmed) {
      event.target.checked = !event.target.checked;
      return;
    }
    const previousUrgent = task.urgent;
    task.urgent = event.target.checked;
    if (saveState()) {
      renderTasks();
    } else {
      task.urgent = previousUrgent;
      renderTasks();
    }
    return;
  }

  if (completedTaskId && event.target.checked) {
    const confirmed = await confirmAction({
      action: "Eliminar",
      title: "Finalizar tarea",
      message: "¿Deseas finalizar y eliminar esta tarea? No se archivará.",
    });
    if (!confirmed) {
      event.target.checked = false;
      return;
    }
    const previousTasks = cloneData(state.tasks);
    state.tasks = state.tasks.filter((entry) => entry.id !== completedTaskId);
    if (saveState()) {
      renderTasks();
    } else {
      state.tasks = previousTasks;
      renderTasks();
    }
  }
});

els.cartItems.addEventListener("click", (event) => {
  const key = event.target.dataset.remove;
  if (key) removeFromCart(key);
});

els.cartItems.addEventListener("change", (event) => {
  const key = event.target.dataset.cartQty;
  if (key) updateCartQty(key, event.target.value);
  const priceKey = event.target.dataset.cartPrice;
  if (priceKey) updateCartPrice(priceKey, event.target.value);
});

els.clearCart.addEventListener("click", () => {
  if (editingSaleId) cancelSaleEdit();
  editingQuoteId = null;
  quoteConversionId = null;
  cart = [];
  renderCart();
});

els.documentToggleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const nextDocumentType = button.dataset.documentType || "ticket";
    if (editingQuoteId && nextDocumentType !== "quote") editingQuoteId = null;
    currentSaleDocumentType = nextDocumentType;
    if (currentSaleDocumentType === "quote") quoteConversionId = null;
    renderCart();
  });
});
els.completeSale.addEventListener("click", () => {
  if (currentSaleDocumentType === "quote") {
    openQuoteModal();
    return;
  }
  openPaymentModal();
});
els.closePaymentModal.addEventListener("click", closePaymentModal);
els.paymentForm.addEventListener("input", updatePaymentSummary);
els.paymentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payment = paymentValues();
  if (payment.total <= 0) {
    els.paymentMessage.textContent = "No hay total para cobrar.";
    els.paymentMessage.classList.add("error");
    return;
  }
  const confirmed = await confirmAction({
    action: editingSaleId ? "Editar" : "Guardar",
    title: editingSaleId ? "Actualizar venta" : "Guardar venta",
    message: editingSaleId ? "¿Deseas guardar los cambios de esta venta?" : "¿Deseas confirmar y guardar esta venta?",
  });
  if (confirmed) completeSale(payment);
});
els.printReceipt.addEventListener("click", printReceipt);
els.createSaleFromQuote?.addEventListener("click", createSaleFromOpenQuote);
els.closeReceiptModal.addEventListener("click", closeReceiptModal);
els.closeCustomerPaymentModal.addEventListener("click", closeCustomerPaymentModal);
els.customerPaymentSettle.addEventListener("click", () => selectCustomerPaymentMode("settle"));
els.customerPaymentPartial.addEventListener("click", () => selectCustomerPaymentMode("partial"));
els.customerPaymentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  confirmCustomerPayment();
});
els.printCustomerPaymentReceipt.addEventListener("click", printCustomerPaymentReceipt);
els.closeCustomerPaymentReceipt.addEventListener("click", () => {
  els.customerPaymentReceiptModal.classList.add("hidden");
});
els.printSaveWarehouseReport.addEventListener("click", async () => {
  const expenseText = pendingWarehouseReport?.registerExpense ? " También se registrará como gasto." : " No se registrará como gasto.";
  const confirmed = await confirmAction({ action: "Guardar", title: "Guardar ingreso a almacén", message: `¿Deseas guardar el ingreso e imprimir el reporte?${expenseText}` });
  if (confirmed) closeWarehouseReport({ print: true });
});
els.closeSaveWarehouseReport.addEventListener("click", async () => {
  const expenseText = pendingWarehouseReport?.registerExpense ? " También se registrará como gasto." : " No se registrará como gasto.";
  const confirmed = await confirmAction({ action: "Guardar", title: "Guardar ingreso a almacén", message: `¿Deseas guardar el ingreso y cerrar esta ventana?${expenseText}` });
  if (confirmed) closeWarehouseReport({ print: false });
});
els.printWarehouseEntryDetail.addEventListener("click", () => {
  document.body.classList.add("printing-warehouse-entry-detail");
  window.print();
  document.body.classList.remove("printing-warehouse-entry-detail");
});
els.closeWarehouseEntryDetail.addEventListener("click", () => {
  els.warehouseEntryDetailModal.classList.add("hidden");
});
els.printShiftDetail.addEventListener("click", () => {
  document.body.classList.add("printing-shift-detail");
  window.print();
  document.body.classList.remove("printing-shift-detail");
});
els.closeShiftDetail.addEventListener("click", () => {
  els.shiftDetailModal.classList.add("hidden");
});
els.printShiftXReport.addEventListener("click", () => {
  document.body.classList.add("printing-shift-x-report");
  window.print();
  document.body.classList.remove("printing-shift-x-report");
});
els.closeShiftXReport.addEventListener("click", () => {
  els.shiftXReportModal.classList.add("hidden");
});
els.closeExpenseReportRange.addEventListener("click", () => {
  els.expenseReportRangeModal.classList.add("hidden");
});
els.expenseReportRangeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const start = els.expenseReportStart.value;
  const end = els.expenseReportEnd.value;
  if (start && end && start > end) {
    els.expenseReportRangeMessage.textContent = "Revisa el rango de fechas.";
    els.expenseReportRangeMessage.classList.add("error");
    return;
  }
  expenseReportFilters = { ...expenseReportFilters, category: els.expenseReportConcept?.value || "" };
  openExpenseReportDetail(start, end);
});
els.printExpenseReport.addEventListener("click", () => {
  document.body.classList.add("printing-expense-report");
  window.print();
  document.body.classList.remove("printing-expense-report");
});
els.closeExpenseReportDetail.addEventListener("click", () => {
  els.expenseReportDetailModal.classList.add("hidden");
});
els.closeSalesHistoryReportRange.addEventListener("click", () => {
  els.salesHistoryReportRangeModal.classList.add("hidden");
});
els.salesHistoryReportMode.addEventListener("change", updateSalesHistoryReportMode);
els.salesHistoryReportRangeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const mode = els.salesHistoryReportMode.value === "date" ? "date" : "folio";
  if (mode === "date") {
    const dateStart = els.salesHistoryDateStart.value;
    const dateEnd = els.salesHistoryDateEnd.value;
    if (!dateStart || !dateEnd || dateStart > dateEnd) {
      els.salesHistoryReportRangeMessage.textContent = "Revisa el rango de fechas.";
      els.salesHistoryReportRangeMessage.classList.add("error");
      return;
    }
    openSalesHistoryReportDetail({ mode, dateStart, dateEnd });
    return;
  }
  const folioStart = Math.floor(Number(els.salesHistoryFolioStart.value));
  const folioEnd = Math.floor(Number(els.salesHistoryFolioEnd.value));
  if (!folioStart || !folioEnd || folioStart > folioEnd) {
    els.salesHistoryReportRangeMessage.textContent = "Revisa el rango de folios.";
    els.salesHistoryReportRangeMessage.classList.add("error");
    return;
  }
  openSalesHistoryReportDetail({ mode, folioStart, folioEnd });
});
els.printSalesHistoryReport.addEventListener("click", () => {
  document.body.classList.add("printing-sales-history-report");
  window.print();
  document.body.classList.remove("printing-sales-history-report");
});
els.closeSalesHistoryReportDetail.addEventListener("click", () => {
  els.salesHistoryReportDetailModal.classList.add("hidden");
});
els.printCxcReport.addEventListener("click", () => {
  document.body.classList.add("printing-cxc-report");
  window.print();
  document.body.classList.remove("printing-cxc-report");
});
els.closeCxcReport.addEventListener("click", () => {
  els.cxcReportModal.classList.add("hidden");
});
els.printResultsReport.addEventListener("click", () => {
  document.body.classList.add("printing-results-report");
  window.print();
  document.body.classList.remove("printing-results-report");
});
els.closeResultsReport.addEventListener("click", () => {
  els.resultsReportModal.classList.add("hidden");
});
els.printStockReport.addEventListener("click", () => {
  document.body.classList.add("printing-stock-report");
  window.print();
  document.body.classList.remove("printing-stock-report");
});
els.closeStockReport.addEventListener("click", () => {
  els.stockReportModal.classList.add("hidden");
});

els.confirmVariantSelection.addEventListener("click", () => {
  const product = state.products.find((entry) => entry.id === pendingVariantProductId);
  if (!product) return;

  const selections = {};
  els.variantModalBody.querySelectorAll("select").forEach((select) => {
    selections[select.dataset.variantName] = select.value;
  });
  const quantity = Math.max(1, Math.floor(Number(els.variantQty.value) || 1));
  closeVariantModal();
  addToCart(product.id, selections, quantity);
});

els.productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearProductMessage();

  if (editingProductId && !isManagerMode()) {
    alert("Solo gerencia puede editar articulos de inventario.");
    return;
  }
  if (editingProductId && !(await requireManagerPassword("guardar cambios del producto"))) {
    return;
  }

  if (!addPendingVariantIfNeeded()) {
    return;
  }
  syncVariantItemsFromInputs();
  const priceTierResult = validatedPriceTiers();
  if (priceTierResult.error) {
    showProductMessage(priceTierResult.error, true);
    return;
  }

  const form = new FormData(event.currentTarget);
  const currentProduct = state.products.find((entry) => entry.id === editingProductId);
  const imageData = await readImage(form.get("image"), { maxWidth: 720, maxHeight: 720, quality: 0.76, maxBytes: 160 * 1024 });
  const costValue = form.get("cost");
  const stockValue = form.get("stock");
  const itemType = form.get("itemType") === "service" ? "service" : "product";
  const productData = normalizeProduct({
    id: editingProductId || uid(),
    itemType,
    name: String(form.get("name") || "").trim(),
    sku: String(form.get("sku") || "").trim(),
    category: String(form.get("category") || "").trim(),
    variantGroups: cloneData(currentVariantGroups),
    variantItems: cloneData(currentVariantItems),
    imageData: imageData || currentProduct?.imageData || "",
    cost: costValue === "" ? 0 : Number(costValue),
    price: Number(form.get("price")),
    priceTiers: priceTierResult.tiers,
    stock: itemType === "service" ? null : stockValue === "" ? 0 : Number(stockValue),
  });

  if (!productData.name || !productData.sku || !productData.category || productData.price <= 0) {
    showProductMessage("Revisa nombre, codigo, categoria y precio.", true);
    return;
  }

  const confirmed = await confirmAction({
    action: editingProductId ? "Editar" : "Guardar",
    title: editingProductId ? "Editar producto" : "Guardar producto",
    message: editingProductId ? `¿Deseas guardar los cambios de "${productData.name}"?` : `¿Deseas guardar "${productData.name}"?`,
  });
  if (!confirmed) return;

  const previousProducts = cloneData(state.products);
  const wasEditing = Boolean(editingProductId);
  if (editingProductId) {
    state.products = state.products.map((product) => (product.id === editingProductId ? productData : product));
  } else {
    state.products.push(productData);
  }

  if (!saveState()) {
    state.products = previousProducts;
    render();
    return;
  }

  resetProductForm();
  showProductMessage(wasEditing ? "Producto actualizado." : "Producto guardado.");
  render();
});

els.inventoryTable.addEventListener("click", async (event) => {
  const stockId = event.target.dataset.stock;
  const stockVariantId = event.target.dataset.stockVariant;
  const editId = event.target.dataset.edit;
  const deleteId = event.target.dataset.delete;

  if ((stockId || stockVariantId || editId || deleteId) && !isManagerMode()) {
    alert("Solo gerencia puede modificar el stock, editar o eliminar articulos de inventario.");
    return;
  }

  if (stockId) {
    if (!(await requireManagerPassword("modificar stock"))) return;
    const product = state.products.find((entry) => entry.id === stockId);
    const confirmed = await confirmAction({ action: "Editar", title: "Editar existencia", message: `¿Deseas aumentar una pieza a "${product?.name || "este producto"}"?` });
    if (!confirmed || !product) return;
    product.stock = product.stock === null ? 1 : product.stock + 1;
    if (saveState()) render();
  }

  if (stockVariantId) {
    if (!(await requireManagerPassword("modificar stock"))) return;
    const [productId, variantItemId] = stockVariantId.split("::");
    const product = state.products.find((entry) => entry.id === productId);
    const variantItem = product?.variantItems.find((entry) => entry.id === variantItemId);
    if (variantItem) {
      const confirmed = await confirmAction({ action: "Editar", title: "Editar existencia", message: `¿Deseas aumentar una pieza a esta variante de "${product.name}"?` });
      if (!confirmed) return;
      variantItem.stock = variantItem.stock === null ? 1 : variantItem.stock + 1;
      if (saveState()) render();
    }
  }

  if (editId) {
    if (!(await requireManagerPassword("editar producto"))) return;
    const product = state.products.find((entry) => entry.id === editId);
    if (product) {
      const confirmed = await confirmAction({
        action: "Editar",
        title: "Editar producto",
        message: `¿Deseas abrir "${product.name}" para editarlo?`,
      });
      if (confirmed) fillProductForm(product);
    }
  }

  if (deleteId) {
    if (!isManagerMode()) return;
    if (!(await requireManagerPassword("eliminar producto"))) return;
    await deleteProduct(deleteId);
  }
});

els.addWarehouseRow.addEventListener("click", () => {
  syncWarehouseRowsFromInputs();
  warehouseRows.push({ id: uid(), item: "", itemLabel: "", quantity: 1, cost: "" });
  populateWarehouseItems();
});

els.warehouseItemsTable.addEventListener("input", (event) => {
  if (event.target.matches("[data-warehouse-product]")) {
    const rowEl = event.target.closest("[data-warehouse-row]");
    renderWarehouseSuggestions(rowEl.dataset.warehouseRow, event.target.value);
  }
  syncWarehouseRowsFromInputs();
});
els.warehouseItemsTable.addEventListener("focusin", (event) => {
  if (!event.target.matches("[data-warehouse-product]")) return;
  const rowEl = event.target.closest("[data-warehouse-row]");
  renderWarehouseSuggestions(rowEl.dataset.warehouseRow, event.target.value);
});
els.warehouseItemsTable.addEventListener("change", (event) => {
  if (event.target.matches("[data-warehouse-product]")) {
    const rowEl = event.target.closest("[data-warehouse-row]");
    const costInput = rowEl?.querySelector("[data-warehouse-cost]");
    const itemValue = warehouseItemValueFromLabel(event.target.value);
    if (costInput && costInput.value === "") {
      costInput.value = warehouseDefaultCost(itemValue);
    }
  }
  syncWarehouseRowsFromInputs();
});
els.warehouseItemsTable.addEventListener("click", async (event) => {
  const suggestionValue = event.target.closest("[data-warehouse-suggestion]")?.dataset.warehouseSuggestion;
  if (suggestionValue) {
    const rowEl = event.target.closest("[data-warehouse-row]");
    selectWarehouseSuggestion(rowEl, suggestionValue);
    return;
  }

  const rowId = event.target.dataset.removeWarehouseRow;
  if (!rowId) return;
  if (!(await requireManagerPassword("eliminar producto del ingreso"))) return;
  syncWarehouseRowsFromInputs();
  warehouseRows = warehouseRows.filter((row) => row.id !== rowId);
  if (!warehouseRows.length) warehouseRows.push({ id: uid(), item: "", itemLabel: "", quantity: 1, cost: "" });
  populateWarehouseItems();
});

els.warehouseForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!canUseWarehouseIngress()) {
    alert("Los vendedores no tienen acceso a ingresos a almacen.");
    return;
  }
  const report = buildWarehouseReport();
  if (report) openWarehouseReport(report);
});

els.customerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (editingCustomerId && !(await requireManagerPassword("guardar cambios del cliente"))) {
    return;
  }
  const form = new FormData(event.currentTarget);
  const currentCustomer = state.customers.find((customer) => customer.id === editingCustomerId);
  const customerData = normalizeCustomer({
    id: editingCustomerId || uid(),
    name: form.get("name"),
    phone: form.get("phone"),
    email: form.get("email"),
    address: form.get("address"),
    pending: currentCustomer?.pending || 0,
    notes: currentCustomer?.notes || [],
    createdAt: currentCustomer?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (!customerData.name) {
    showCustomerMessage("El nombre del cliente es obligatorio.", true);
    return;
  }

  const confirmed = await confirmAction({
    action: editingCustomerId ? "Editar" : "Guardar",
    title: editingCustomerId ? "Editar cliente" : "Guardar cliente",
    message: editingCustomerId ? `¿Deseas guardar los cambios de "${customerData.name}"?` : `¿Deseas guardar al cliente "${customerData.name}"?`,
  });
  if (!confirmed) return;

  if (editingCustomerId) {
    state.customers = state.customers.map((customer) => (customer.id === editingCustomerId ? customerData : customer));
  } else {
    state.customers.push(customerData);
  }

  if (saveState()) {
    const wasEditing = Boolean(editingCustomerId);
    resetCustomerForm();
    showCustomerMessage(wasEditing ? "Cliente actualizado." : "Cliente guardado.");
    renderCustomers();
  }
});

els.cancelEditCustomer.addEventListener("click", resetCustomerForm);

els.customerList.addEventListener("click", async (event) => {
  const historyId = event.target.dataset.toggleHistory;
  const liquidateSaleId = event.target.dataset.liquidateSale;
  const editId = event.target.dataset.editCustomer;
  const deleteId = event.target.dataset.deleteCustomer;

  if (historyId) {
    expandedCustomerHistoryId = expandedCustomerHistoryId === historyId ? null : historyId;
    renderCustomers();
  }

  if (liquidateSaleId) {
    if (!(await requireManagerPassword("liquidar nota"))) return;
    openCustomerPaymentModal(liquidateSaleId);
  }

  if (editId) {
    if (!(await requireManagerPassword("editar cliente"))) return;
    const customer = state.customers.find((entry) => entry.id === editId);
    if (customer) {
      const confirmed = await confirmAction({ action: "Editar", title: "Editar cliente", message: `¿Deseas editar a "${customer.name}"?` });
      if (confirmed) fillCustomerForm(customer);
    }
  }

  if (deleteId) {
    if (!(await requireManagerPassword("eliminar cliente"))) return;
    const customer = state.customers.find((entry) => entry.id === deleteId);
    if (!customer) return;
    const confirmed = await confirmAction({ action: "Eliminar", title: "Eliminar cliente", message: `¿Deseas eliminar a "${customer.name}" de clientes?` });
    if (!confirmed) return;
    state.customers = state.customers.filter((entry) => entry.id !== deleteId);
    if (editingCustomerId === deleteId) resetCustomerForm();
    if (saveState()) {
      renderCustomers();
      showCustomerMessage("Cliente eliminado.");
    }
  }
});

els.supplierForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (editingSupplierId && !(await requireManagerPassword("guardar cambios del proveedor"))) {
    return;
  }
  const form = new FormData(event.currentTarget);
  const currentSupplier = state.suppliers.find((supplier) => supplier.id === editingSupplierId);
  const supplierData = normalizeSupplier({
    id: editingSupplierId || uid(),
    name: String(form.get("name") || "").trim(),
    phone: form.get("phone"),
    email: form.get("email"),
    address: form.get("address"),
    observations: form.get("observations"),
    createdAt: currentSupplier?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  if (!supplierData.name) {
    showSupplierMessage("Captura el nombre del proveedor.", true);
    return;
  }

  const confirmed = await confirmAction({
    action: editingSupplierId ? "Editar" : "Guardar",
    title: editingSupplierId ? "Editar proveedor" : "Guardar proveedor",
    message: editingSupplierId ? `¿Deseas guardar los cambios de "${supplierData.name}"?` : `¿Deseas guardar al proveedor "${supplierData.name}"?`,
  });
  if (!confirmed) return;

  if (editingSupplierId) {
    state.suppliers = state.suppliers.map((supplier) => (supplier.id === editingSupplierId ? supplierData : supplier));
  } else {
    state.suppliers.push(supplierData);
  }

  if (saveState()) {
    const wasEditing = Boolean(editingSupplierId);
    resetSupplierForm();
    showSupplierMessage(wasEditing ? "Proveedor actualizado." : "Proveedor guardado.");
    renderSuppliers();
    renderExpenseProviderOptions();
  }
});

els.cancelEditSupplier.addEventListener("click", resetSupplierForm);

els.supplierList.addEventListener("click", async (event) => {
  const editId = event.target.dataset.editSupplier;
  const deleteId = event.target.dataset.deleteSupplier;

  if (editId) {
    if (!(await requireManagerPassword("editar proveedor"))) return;
    const supplier = state.suppliers.find((entry) => entry.id === editId);
    if (supplier) {
      const confirmed = await confirmAction({ action: "Editar", title: "Editar proveedor", message: `¿Deseas editar a "${supplier.name}"?` });
      if (confirmed) fillSupplierForm(supplier);
    }
  }

  if (deleteId) {
    if (!(await requireManagerPassword("eliminar proveedor"))) return;
    const supplier = state.suppliers.find((entry) => entry.id === deleteId);
    if (!supplier) return;
    const confirmed = await confirmAction({ action: "Eliminar", title: "Eliminar proveedor", message: `¿Deseas eliminar a "${supplier.name}" de proveedores?` });
    if (!confirmed) return;
    state.suppliers = state.suppliers.filter((entry) => entry.id !== deleteId);
    if (editingSupplierId === deleteId) resetSupplierForm();
    if (saveState()) {
      renderSuppliers();
      renderExpenseProviderOptions();
      showSupplierMessage("Proveedor eliminado.");
    }
  }
});

els.userForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (managerPasswordRequired() && !isManagerMode() && !(await requireManagerPassword("guardar usuario"))) return;
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const previousUsers = cloneData(state.users);
  const previousActiveUserId = state.activeUserId;
  const user = {
    id: uid(),
    name: String(form.get("name") || "").trim(),
    role: form.get("role") === "seller" ? "seller" : "manager",
    password: String(form.get("password") || "").trim(),
    createdAt: new Date().toISOString(),
  };
  if (!user.name || !user.password) {
    showUserMessage("Captura nombre y contrasena.", true);
    return;
  }
  const confirmed = await confirmAction({ action: "Guardar", title: "Guardar usuario", message: `¿Deseas guardar al usuario "${user.name}"?` });
  if (!confirmed) return;
  if (usePosStaffSession()) {
    const submit = formElement.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      state.users = await posManageStaff("create", user, user.password);
      formElement.reset();
      renderUsers();
      if (!activeUser()) showLoginScreen("Usuario creado. Inicia sesión con tu cuenta del POS.");
      else showUserMessage("Usuario guardado. Puedes agregar otro usuario.");
      runPosSync(true);
    } catch (error) {
      showUserMessage(error.message, true);
    } finally {
      submit.disabled = false;
    }
    return;
  }
  state.users.push(user);
  if (!state.activeUserId) state.activeUserId = user.id;
  if (saveState()) {
    formElement.reset();
    showUserMessage("Usuario guardado. Puedes agregar otro usuario.");
    renderUsers();
    applyAccessRules();
    updateActiveUserBadge();
  } else {
    state.users = previousUsers;
    state.activeUserId = previousActiveUserId;
    showUserMessage("No se pudo guardar el usuario. Intenta nuevamente.", true);
    renderUsers();
  }
});

els.productionContactForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isManagerMode() && !(await requireManagerPassword("asignar números de producción"))) return;
  const formElement = event.currentTarget;
  const form = new FormData(formElement);
  const name = String(form.get("name") || "").trim();
  const phone = normalizeProductionPhone(form.get("phone"));
  if (!name || phone.length < 10) {
    showProductionContactMessage("Captura el nombre y un número de WhatsApp válido (10 dígitos).", true);
    return;
  }
  const previousContacts = cloneData(productionContacts());
  const contact = { id: uid(), name, phone, createdAt: new Date().toISOString() };
  state.productionContacts = [...previousContacts, contact];
  if (saveState()) {
    formElement.reset();
    showProductionContactMessage("Número de producción agregado.");
    renderProductionContacts();
  } else {
    state.productionContacts = previousContacts;
    showProductionContactMessage("No se pudo guardar el número. Intenta nuevamente.", true);
    renderProductionContacts();
  }
});

els.productionContactList?.addEventListener("click", async (event) => {
  const contactId = event.target.closest("[data-delete-production-contact]")?.dataset.deleteProductionContact;
  if (!contactId) return;
  if (!isManagerMode() && !(await requireManagerPassword("eliminar números de producción"))) return;
  const contact = productionContacts().find((entry) => entry.id === contactId);
  if (!contact) return;
  const confirmed = await confirmAction({
    action: "Eliminar",
    title: "Eliminar número de producción",
    message: `¿Deseas eliminar el número de ${contact.name} (${contact.phone}) de producción?`,
  });
  if (!confirmed) return;
  const previousContacts = cloneData(productionContacts());
  state.productionContacts = previousContacts.filter((entry) => entry.id !== contactId);
  if (!saveState()) {
    state.productionContacts = previousContacts;
    showProductionContactMessage("No se pudo eliminar el número. Intenta nuevamente.", true);
  }
  renderProductionContacts();
});

els.userList?.addEventListener("change", async (event) => {
  const userId = event.target.dataset.activeUser;
  if (!userId) return;
  if (usePosStaffSession()) {
    renderUsers();
    if (state.activeUserId !== userId) {
      els.logoutButton.click();
      els.loginUser.value = state.users.find((entry) => entry.id === userId)?.name || "";
      els.loginPassword.focus();
    }
    return;
  }
  if (!isManagerMode() && !(await requireManagerPassword("cambiar usuario activo"))) {
    renderUsers();
    return;
  }
  const user = state.users.find((entry) => entry.id === userId);
  const confirmed = await confirmAction({ action: "Editar", title: "Cambiar usuario activo", message: `¿Deseas activar al usuario "${user?.name || "seleccionado"}"?` });
  if (!confirmed) {
    renderUsers();
    return;
  }
  state.activeUserId = userId;
  saveState();
  renderUsers();
  applyAccessRules();
  updateActiveUserBadge();
});

els.userList?.addEventListener("click", async (event) => {
  const changePasswordUserId = event.target.closest("[data-change-password]")?.dataset.changePassword;
  if (changePasswordUserId) {
    openChangePasswordModal(changePasswordUserId);
    return;
  }
  const userId = event.target.dataset.deleteUser;
  if (!userId) return;
  if (!(await requireManagerPassword("eliminar usuario"))) return;
  const user = state.users.find((entry) => entry.id === userId);
  const confirmed = await confirmAction({ action: "Eliminar", title: "Eliminar usuario", message: `¿Deseas eliminar al usuario "${user?.name || "seleccionado"}"?` });
  if (!confirmed) return;
  if (usePosStaffSession()) {
    try {
      state.users = await posManageStaff("delete", { id: userId });
      showUserMessage("Usuario eliminado.");
      renderUsers();
      runPosSync(true);
    } catch (error) {
      showUserMessage(error.message, true);
    }
    return;
  }
  state.users = state.users.filter((user) => user.id !== userId);
  if (state.activeUserId === userId) state.activeUserId = state.users[0]?.id || "";
  if (saveState()) {
    showUserMessage("Usuario eliminado.");
    renderUsers();
    applyAccessRules();
    updateActiveUserBadge();
  }
});

els.changePasswordForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isManagerMode()) {
    closeChangePasswordModal();
    alert("Solo un gerente puede cambiar contraseñas.");
    return;
  }
  const user = state.users.find((entry) => entry.id === changingPasswordUserId);
  if (!user) {
    closeChangePasswordModal();
    return;
  }
  const form = new FormData(event.currentTarget);
  const currentPassword = String(form.get("currentPassword") || "").trim();
  const newPassword = String(form.get("newPassword") || "").trim();
  const confirmPassword = String(form.get("confirmPassword") || "").trim();
  const validationError = passwordChangeError(usePosStaffSession() ? { password: currentPassword } : user, currentPassword, newPassword, confirmPassword);
  if (validationError) {
    showChangePasswordMessage(validationError, true);
    return;
  }
  if (usePosStaffSession()) {
    const submit = event.currentTarget.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      await posManageStaff("password", user, newPassword, currentPassword);
      closeChangePasswordModal();
      posForgetOfflineProof(user.id);
      if (activeUser()?.id === user.id) {
        els.logoutButton.click();
        showLoginScreen("Contraseña actualizada. Inicia sesión con tu nueva contraseña.");
      } else {
        showUserMessage(`Contraseña actualizada para ${user.name}.`);
      }
    } catch (error) {
      showChangePasswordMessage(error.message, true);
    } finally {
      submit.disabled = false;
    }
    return;
  }
  const previousPassword = user.password;
  user.password = newPassword;
  if (!saveState()) {
    user.password = previousPassword;
    showChangePasswordMessage("No se pudo guardar la contraseña. Intenta nuevamente.", true);
    return;
  }
  const userName = user.name;
  closeChangePasswordModal();
  showUserMessage(`Contraseña actualizada para ${userName}.`);
  renderUsers();
});

els.addExpenseConcept?.addEventListener("click", addExpenseConcept);

els.expenseForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (editingExpenseId && !isManagerMode()) {
    alert("Solo gerencia puede editar gastos.");
    resetExpenseForm();
    return;
  }
  const form = new FormData(event.currentTarget);
  const currentExpense = state.expenses.find((entry) => entry.id === editingExpenseId);
  const supplierId = String(form.get("providerId") || "");
  const supplier = state.suppliers.find((entry) => entry.id === supplierId);
  if (!supplier) {
    alert("Selecciona un proveedor registrado.");
    return;
  }
  const expense = {
    ...(currentExpense || {}),
    id: editingExpenseId || uid(),
    supplierId: supplier.id,
    provider: supplier.name,
    category: form.get("category"),
    amount: Number(form.get("amount")),
    date: form.get("date"),
    observations: String(form.get("observations") || "").trim(),
  };
  if (!expense.provider || !expense.category || expense.amount <= 0 || !expense.date) {
    alert("Revisa proveedor, concepto, monto y fecha del gasto.");
    return;
  }
  const confirmed = await confirmAction({
    action: editingExpenseId ? "Editar" : "Guardar",
    title: editingExpenseId ? "Editar gasto" : "Guardar gasto",
    message: editingExpenseId ? `¿Deseas actualizar este gasto por ${money.format(expense.amount || 0)}?` : `¿Deseas guardar este gasto por ${money.format(expense.amount || 0)}?`,
  });
  if (!confirmed) return;
  const previousExpenses = cloneData(state.expenses);
  if (editingExpenseId) {
    state.expenses = state.expenses.map((entry) => (entry.id === editingExpenseId ? expense : entry));
  } else {
    state.expenses.push(expense);
  }

  renderExpenses();
  renderReports();

  if (!saveState()) {
    state.expenses = previousExpenses;
    renderExpenses();
    renderReports();
    return;
  }

  resetExpenseForm();
  renderExpenses();
  renderReports();
});

els.expenseList.addEventListener("click", async (event) => {
  const editExpenseId = event.target.dataset.editExpense;
  const expenseId = event.target.dataset.deleteExpense;
  if (editExpenseId) {
    if (!isManagerMode()) {
      alert("Solo gerencia puede editar gastos.");
      return;
    }
    const expense = state.expenses.find((entry) => entry.id === editExpenseId);
    if (!expense) return;
    const confirmed = await confirmAction({
      action: "Editar",
      title: "Editar gasto",
      message: `¿Deseas abrir el gasto de "${expense.provider || expense.description || "Sin proveedor"}" para modificarlo?`,
    });
    if (confirmed) fillExpenseForm(expense);
    return;
  }

  if (!expenseId) return;
  if (!isManagerMode()) {
    alert("Solo gerencia puede eliminar gastos.");
    return;
  }
  const expense = state.expenses.find((entry) => entry.id === expenseId);
  if (!expense) return;
  const confirmed = await confirmAction({
    action: "Eliminar",
    title: "Eliminar gasto",
    message: `¿Deseas eliminar el gasto de "${expense.provider || expense.description || "Sin proveedor"}"?`,
  });
  if (!confirmed) return;
  state.expenses = state.expenses.filter((entry) => entry.id !== expenseId);
  if (editingExpenseId === expenseId) resetExpenseForm();
  saveState();
  render();
});

els.cancelEditExpense?.addEventListener("click", resetExpenseForm);

els.expenseConceptFilter?.addEventListener("change", () => {
  expenseListConceptFilter = els.expenseConceptFilter.value;
  renderExpenses();
});

els.openExpenseReportFromExpenses?.addEventListener("click", () => {
  if (!canOpenReport("expenses")) {
    alert("Este usuario no tiene acceso al reporte de gastos.");
    return;
  }
  expenseReportFilters = { provider: "", category: expenseListConceptFilter };
  openExpenseReportRangeModal();
});

els.seedData.addEventListener("click", async () => {
  if (supabaseRemoteEnabled()) return;
  const confirmed = await confirmAction({
    action: "Guardar",
    title: "Cargar datos de ejemplo",
    message: "¿Deseas reemplazar los datos actuales por los datos de ejemplo? Los usuarios, tareas y logotipo se conservarán.",
  });
  if (!confirmed) return;
  const savedUsers = cloneData(state.users);
  const savedTasks = cloneData(state.tasks || []);
  const savedActiveUserId = state.activeUserId;
  const savedLogo = state.warehouseLogoData;
  const savedExpenseConcepts = cloneData(state.expenseConcepts || []);
  state = {
    products: [
      {
        id: uid(),
        name: "Playera deportiva",
        sku: "ROPA-001",
        category: "Ropa",
        variantGroups: [
          { id: uid(), name: "Talla", options: ["S", "M", "L", "XL", "XXL"] },
          { id: uid(), name: "Color", options: ["Blanca", "Negra", "Azul"] },
        ],
        variantItems: makeVariantCombinations([
          { name: "Talla", options: ["S", "M", "L", "XL", "XXL"] },
          { name: "Color", options: ["Blanca", "Negra", "Azul"] },
        ]).map((selections, index) => ({
          id: uid(),
          key: comboKeyFromSelections(selections),
          selections,
          sku: makeDefaultSku("ROPA-001", selections, index),
          stock: 2,
        })),
        imageData: "",
        cost: 80,
        price: 150,
        stock: null,
      },
      { id: uid(), name: "Coca-Cola 600 ml", sku: "BEB-001", category: "Bebidas", variantGroups: [], imageData: "", cost: 13, price: 18, stock: 24 },
      { id: uid(), name: "Pan dulce", sku: "PAN-001", category: "Panaderia", variantGroups: [], imageData: "", cost: 7, price: 12, stock: 3 },
    ].map(normalizeProduct),
    sales: [],
    cancelledSales: [],
    quotes: [],
    nextQuoteFolio: 1,
    expenses: [],
    expenseConcepts: savedExpenseConcepts,
    tasks: savedTasks,
    users: savedUsers,
    activeUserId: savedActiveUserId,
    warehouseEntries: [],
    shiftReports: [],
    warehouseLogoData: savedLogo,
    shift: null,
    customers: [
      {
        id: uid(),
        name: "Mariana Lopez",
        phone: "555-123-4567",
        email: "mariana@email.com",
        address: "Calle Norte 123, Col. Centro",
        notes: [
          "Compra playeras deportivas.",
          "Prefiere talla M y color blanco.",
          "Tiene una nota abierta por pedido pendiente.",
        ],
        pending: 350,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ].map(normalizeCustomer),
    suppliers: [
      {
        id: uid(),
        name: "Textiles del Centro",
        phone: "555-222-8899",
        email: "ventas@textilescentro.com",
        address: "Av. Industria 45, Zona Comercial",
        observations: "Proveedor principal de playeras y textiles. Entrega semanal.",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: uid(),
        name: "Desechables Norte",
        phone: "555-987-1010",
        email: "contacto@desechablesnorte.com",
        address: "Bodega 8, Parque Norte",
        observations: "Confirmar precios antes de cada compra.",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ].map(normalizeSupplier),
  };
  cart = [];
  resetProductForm();
  saveState();
  render();
});

els.expenseForm.elements.date.value = today();
bindOrderProduction();
setInventoryMode("none");
render();
showLoginScreen();
initRemoteState().finally(() => {
  optimizeStoredImages().catch((error) => console.warn("No se pudieron optimizar algunas imagenes.", error));
});
const GOOGLE_DRIVE_POS_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbwWRhR6Vd_tmNqYB70P9KjY2S_JZaa6i9jS4qqlUYPKG1diTly0OHwjp3STG9wNDxRtwA/exec";

const SUPABASE_CONFIG = {
  url: "https://bdepsmxeidsxqbirynbd.supabase.co",
  key: "sb_publishable_xPXGbHLP2wpnxe3J4faTDA_swr9nLDI",
};

if (typeof supabaseRemote === "object" && supabaseRemote !== null) {
  supabaseRemote.url = SUPABASE_CONFIG.url.replace(/\/+$/, "");
  supabaseRemote.key = SUPABASE_CONFIG.key;
}

async function checkSupabaseConnection(tableName = "pos_app_state") {
  const baseUrl = SUPABASE_CONFIG.url.replace(/\/+$/, "");
  const endpoint = `${baseUrl}/rest/v1/${encodeURIComponent(tableName)}?select=*&limit=1`;
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        apikey: SUPABASE_CONFIG.key,
        Authorization: `Bearer ${SUPABASE_CONFIG.key}`,
      },
    });
    const text = await response.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
    console.log("Estado Supabase:", response.status, parsed);
    return { ok: response.ok, status: response.status, data: parsed };
  } catch (err) {
    console.error("Error de red con Supabase:", err);
    return { ok: false, status: 0, error: String(err) };
  }
}

async function syncSaleDriveFolder(sale, customer) {
  const customerName = customer?.name || sale?.customerName || "";
  const customerPhone = customer?.phone || sale?.customerPhone || "";
  if (!customerName || customerName === "Cliente general" || customerName === "Mostrador") {
    return null;
  }

  if (!GOOGLE_DRIVE_POS_WEBHOOK_URL) {
    if (typeof showSaleCustomerMessage === "function") {
      showSaleCustomerMessage("Carpeta Drive pendiente: falta GOOGLE_DRIVE_POS_WEBHOOK_URL.", true);
    }
    return null;
  }

  try {
    const response = await fetch(GOOGLE_DRIVE_POS_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        customerName,
        customerPhone,
        folio: sale.folio || sale.id,
      }),
    });
    const result = await response.json();
    if (!result?.ok) return null;

    sale.driveFolderUrl = result.noteFolderUrl || "";
    sale.driveClientFolderUrl = result.clientFolderUrl || "";
    if (customer) {
      customer.driveFolderUrl = result.clientFolderUrl || "";
      customer.updatedAt = new Date().toISOString();
    }
    if (typeof saveState === "function") saveState();
    return result;
  } catch {
    if (typeof showSaleCustomerMessage === "function") {
      showSaleCustomerMessage("No se pudo crear la carpeta en Google Drive por falta de conexión.", true);
    }
    return null;
  }
}
