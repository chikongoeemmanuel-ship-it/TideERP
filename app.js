
const THEME_KEY = 'tide-erp-theme';
const AUTH_SESSION_KEY = 'tide-erp-auth-user';
const LOCK_STATE_KEY = 'tide-erp-session-locked';
const LAST_ACTIVITY_KEY = 'tide-erp-last-activity';
const DEFAULT_AUTO_LOCK_MINUTES = 20;
const ADMIN_LOGIN_EMAIL = 'chikongoeemmanuel@gmail.com';
const ADMIN_LOGIN_USERNAME = 'Admin';
function safeStorageGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
function safeStorageSet(key, value) { try { localStorage.setItem(key, value); } catch { } }
function safeStorageRemove(key) { try { localStorage.removeItem(key); } catch { } }
function safeSessionGet(key) { try { return sessionStorage.getItem(key); } catch { return null; } }
function safeSessionSet(key, value) { try { sessionStorage.setItem(key, value); } catch { } }
function safeSessionRemove(key) { try { sessionStorage.removeItem(key); } catch { } }

function getSavedAuthSession() {
  const raw = safeSessionGet(AUTH_SESSION_KEY) || safeStorageGet(AUTH_SESSION_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
function setSavedAuthSession(payload) {
  const serialized = JSON.stringify(payload);
  safeSessionSet(AUTH_SESSION_KEY, serialized);
  safeStorageSet(AUTH_SESSION_KEY, serialized);
}
function clearSavedAuthSession() {
  safeSessionRemove(AUTH_SESSION_KEY);
  safeStorageRemove(AUTH_SESSION_KEY);
}

const initialState = {
  version: 3,
  companyName: 'My Company',
  businessType: 'hybrid',
  companyLogo: '',
  companyAddress: 'Dar es Salaam, Tanzania',
  companyPhone: '',
  companyEmail: '',
  companyPaymentDetails: '',
  branch: 'Main branch',
  activeBranchId: 'BR-MAIN',
  branches: [{ id: 'BR-MAIN', name: 'Main branch', status: 'Active' }],
  branchData: {},
  products: [],
  customers: [],
  suppliers: [],
  orders: [],
  sales: [],
  returns: [],
  purchaseReturns: [],
  purchases: [],
  expenses: [],
  entries: [],
  queue: [],
  stockMovements: [],
  users: [
    {
      id: 'USR-OWNER',
      name: 'Administrator',
      username: '',
      email: '',
      phone: '',
      role: 'Owner / Administrator',
      modules: ['*'],
      permissions: { '*': ['*'] },
      branchId: 'BR-MAIN',
      status: 'Active',
      isBootstrap: true
    }
  ],
  currentUserId: '',
  companyAdminId: '',
  currency: 'TZS',
  vatEnabled: true,
  vatRate: 18,
  receiptWidth: '80mm',
  autoLockMinutes: 20,
  themeColors: { primary: '#0a1e36', secondary: '#ff6a00' },
  notificationSound: { enabled: true, tone: 'chime', volume: 0.65, onOutOfStock: true, onExpired: true, onNewNotice: true },
  notices: [],
  productCategories: ['General'],
  measurementUnits: ['Piece', 'Pack', 'Box', 'Kg', 'Litre'],
  productPackages: ['Single', 'Pack', 'Box', 'Carton'],
  notificationSettings: {
    enabled: true,
    launchNotices: true,
    notices: true,
    lowStock: true,
    expiry: true,
    newSales: true,
    duePayments: true,
    purchases: true,
    deliveryIssues: true,
    syncFailures: true,
    desktopPush: false
  },
  trashBin: [],
  activityLog: [],
  stockTransfers: [],
  grns: [],
  bankDeposits: [],
  stocktakeDraft: null,
  stocktakes: [
    {
      id: 'STK-REC-101',
      date: '2026-11-21T10:30:00.000Z',
      dateStr: '2026-11-21',
      reason: 'Bi-weekly physical stock take audit',
      user: 'Administrator',
      totalProducts: 4,
      countedProducts: 4,
      matchedCount: 3,
      shortageCount: 1,
      surplusCount: 0,
      netQtyDelta: -2,
      netValueDelta: -7000,
      items: [
        { productId: 'PRD-1001', productName: 'Azam Wheat Flour 1kg', sku: 'PRD-1001', beforeStock: 45, countedStock: 45, delta: 0, expiryDate: '2027-04-15' },
        { productId: 'PRD-1002', productName: 'Kilombero Pure Rice 5kg', sku: 'PRD-1002', beforeStock: 30, countedStock: 28, delta: -2, expiryDate: '2027-08-20' },
        { productId: 'PRD-1003', productName: 'Korie Cooking Oil 1L', sku: 'PRD-1003', beforeStock: 50, countedStock: 50, delta: 0, expiryDate: '2027-11-10' },
        { productId: 'PRD-1004', productName: 'White Star Sugar 1kg', sku: 'PRD-1004', beforeStock: 60, countedStock: 60, delta: 0, expiryDate: '2027-05-30' }
      ]
    }
  ]
};

const branchCollections = [
  'products', 'customers', 'suppliers', 'orders', 'sales',
  'returns', 'purchaseReturns', 'purchases', 'grns', 'bankDeposits', 'expenses', 'entries', 'queue',
  'stockMovements', 'trashBin', 'stocktakeDraft', 'stocktakes'
];

const BUSINESS_MODE_META = {
  hybrid: { label: 'Wholesale & Retail (Hybrid)', short: 'Hybrid', desc: 'Balanced setup with fast POS counter checkout plus full B2B sales orders, credit limits, delivery notes, and GRN receiving.' },
  wholesale: { label: 'Wholesale / Distribution', short: 'Wholesale', desc: 'Prioritizes B2B sales orders, shipping & delivery notes, customer credit limits & ratings, PO/GRN receiving, supplier scorecards, and executive reports. POS stays available in the menu.' },
  retail: { label: 'Retail / Fast Service', short: 'Retail', desc: 'Prioritizes fast counter checkout (POS), rapid barcode/quantity entry, fast-moving product sorting, and quick daily cash summaries.' }
};

function normalizeBusinessMode(val, allowInherit = false) {
  const v = String(val || '').trim().toLowerCase();
  if (['retail', 'wholesale', 'hybrid'].includes(v)) return v;
  return allowInherit ? 'inherit' : 'hybrid';
}

function getEffectiveBusinessMode(branch = activeBranch) {
  const bMode = normalizeBusinessMode(branch?.businessMode, true);
  if (bMode !== 'inherit') return bMode;
  return normalizeBusinessMode(state?.businessType, false);
}

function businessModeLabel(mode) {
  return BUSINESS_MODE_META[mode]?.label || BUSINESS_MODE_META.hybrid.label;
}

let state = structuredClone(initialState);
let activeBranch = state.branches[0];
let page = 'home';
const pageHistory = [];
if (!history.state?.erpPage) {
  history.replaceState({ erpPage: page }, '', `${location.pathname}${location.search}#${page}`);
}

let posCart = [];
let posDraftOrderId = '';
let posCustomer = 'Walk-in customer';
let posMethod = 'Cash';
let posCategory = '';
let lastCompletedPosSaleId = '';
let activeBarcodeStream = null;
let activeBarcodeRaf = 0;
let activeBarcodeTarget = 'pos';
let deferredInstall = null;
let dashboardRange = 'This month';
let reportPeriod = 'monthly';
let reportActiveTab = 'overview';
let reportSearchQuery = '';
let reportPaymentDirectionFilter = '';
let reportPaymentMethodFilter = '';
let inventoryMovementTypeFilter = '';
let inventoryFilter = '';
let productsPage = 1;
let productsPageSize = 100;
let searchRenderDebounce = null;
let tableQuery = '';
let selectedProductIds = new Set();
let inventoryExpiryTab = 'attention';
let priceListConfig = null;
let priceListPickerQuery = '';
let salesStatusFilter = '';
let salesPaymentFilter = '';
let salesDeliveryFilter = '';
let salesDateFrom = '';
let salesDateTo = '';
let purchaseStatusFilter = '';
let purchaseDateFrom = '';
let purchaseDateTo = '';
let expenseStatusFilter = '';
let expenseDateFrom = '';
let expenseDateTo = '';
let pendingCompanyLogo = '';
let authErrorMessage = '';

function getProductExpiryInfo(product) {
  if (!product || !product.expiryDate) {
    return { status: 'none', label: 'No expiry', days: null, class: 'muted' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(product.expiryDate);
  exp.setHours(0, 0, 0, 0);
  if (isNaN(exp.getTime())) {
    return { status: 'none', label: 'Invalid date', days: null, class: 'muted' };
  }
  const diffDays = Math.round((exp - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { status: 'expired', label: `Expired (${Math.abs(diffDays)}d ago)`, days: diffDays, class: 'expired' };
  } else if (diffDays === 0) {
    return { status: 'expiring-soon', label: 'Expires today', days: 0, class: 'expiring-soon' };
  } else if (diffDays <= 30) {
    return { status: 'expiring-soon', label: `Expires in ${diffDays}d`, days: diffDays, class: 'expiring-soon' };
  } else if (diffDays <= 90) {
    return { status: 'expiring-warning', label: `Expires in ${diffDays}d`, days: diffDays, class: 'expiring-warning' };
  } else {
    return { status: 'healthy', label: `Valid (${product.expiryDate})`, days: diffDays, class: 'healthy' };
  }
}

function parseCSVNumber(val) {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  let s = String(val).trim();
  s = s.replace(/^["'\s]+|["'\s]+$/g, '');
  s = s.replace(/^[^\d.-]+/, '').replace(/[^\d.-]+$/, '').trim();
  s = s.replace(/(\d)\s+(\d)/g, '$1$2');
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
    s = s.replace(/,/g, '');
  } else if (/^\d+(,\d{3})+(\.\d+)?$/.test(s)) {
    s = s.replace(/,/g, '');
  } else if (s.includes(',') && s.includes('.')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (s.includes(',') && !s.includes('.')) {
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length === 3 && parts[0].length >= 1) {
      s = s.replace(/,/g, '');
    } else if (parts.length === 2 && parts[1].length <= 2) {
      s = parts[0] + '.' + parts[1];
    } else {
      s = s.replace(/,/g, '');
    }
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

function parseCSVDate(val) {
  if (!val) return '';
  const s = String(val).trim().replace(/^["']|["']$/g, '');
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const ymd = s.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
  if (ymd) {
    const [, y, m, d] = ymd;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return '';
}

function detectCSVDelimiter(headerLine) {
  const commas = (headerLine.match(/,/g) || []).length;
  const semis = (headerLine.match(/;/g) || []).length;
  const tabs = (headerLine.match(/\t/g) || []).length;
  if (tabs > commas && tabs > semis) return '\t';
  if (semis > commas) return ';';
  return ',';
}

function parseCSVLine(line, delimiter = ',') {
  if (delimiter === '\t') {
    return line.split('\t').map(c => c.trim().replace(/^"|"$/g, '').replaceAll('""', '"'));
  }
  const sep = delimiter === ';' ? ';' : ',';
  const regex = new RegExp(`${sep}(?=(?:[^"]*"[^"]*")*[^"]*$)`);
  return line.split(regex).map(c => c.trim().replace(/^"|"$/g, '').replaceAll('""', '"'));
}

function toBase64(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))); }
function fromBase64(value) { return Uint8Array.from(atob(value), char => char.charCodeAt(0)); }
async function passwordDigest(password, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Secure password storage is unavailable in this browser context. Open the app on localhost or HTTPS.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, key, 256);
  return toBase64(bits);
}
async function setUserPassword(user, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  user.passwordSalt = toBase64(salt);
  user.passwordHash = await passwordDigest(password, salt);
  user.passwordAlgorithm = 'PBKDF2-SHA256';
}
async function verifyUserPassword(user, password) {
  if (!user?.passwordHash || !user.passwordSalt) return false;
  const actual = fromBase64(await passwordDigest(password, fromBase64(user.passwordSalt)));
  const expected = fromBase64(user.passwordHash);
  if (actual.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < actual.length; i++) mismatch |= actual[i] ^ expected[i];
  return mismatch === 0;
}
function normalizedLogin(value) { return String(value || '').trim().toLocaleLowerCase(); }
function credentialsAvailable(username, email, exceptId = '') {
  const wanted = new Set([normalizedLogin(username), normalizedLogin(email)].filter(Boolean));
  return !state.users.some(user => {
    if (user.id === exceptId) return false;
    return [normalizedLogin(user.username), normalizedLogin(user.email)].some(value => value && wanted.has(value));
  });
}

const userModuleChoices = [
  ['dashboard', 'Overview'],
  ['sales', 'Sales & Orders'],
  ['pos', 'Point of Sale'],
  ['inventory', 'Inventory'],
  ['purchases', 'Purchases'],
  ['expenses', 'Expenses'],
  ['customers', 'Customers'],
  ['suppliers', 'Suppliers'],
  ['accounting', 'Accounting'],
  ['reports', 'Reports'],
  ['settings', 'Settings'],
  ['users', 'Users'],
  ['branches', 'Branches']
];

const userRoleDefaults = {
  'Owner / Administrator': userModuleChoices.map(m => m[0]),
  'Administrator': userModuleChoices.map(m => m[0]),
  'Admin': userModuleChoices.map(m => m[0]),
  'Owner': userModuleChoices.map(m => m[0]),
  'Manager': ['dashboard', 'sales', 'pos', 'inventory', 'purchases', 'expenses', 'customers', 'suppliers', 'accounting', 'reports', 'branches'],
  'Salesman': ['dashboard', 'sales', 'pos', 'customers'],
  'Storekeeper': ['dashboard', 'inventory', 'purchases']
};

const userActionPermissions = [
  { module: 'dashboard', actions: [['view', 'View overview'], ['sales-performance', 'View sales performance'], ['business-performance', 'View business performance'], ['stock-alerts', 'View stock alerts']] },
  { module: 'sales', actions: [['view', 'View sales and orders'], ['create', 'Create sales orders'], ['edit', 'Edit sales orders'], ['delete', 'Delete sales orders'], ['payments', 'Record payments'], ['returns', 'Manage returns'], ['print', 'Print invoices'], ['export', 'Export sales']] },
  { module: 'pos', actions: [['open', 'Open POS'], ['draft', 'Save POS drafts'], ['finalize', 'Complete checkout'], ['payments', 'Record POS payments'], ['refunds', 'Process refunds']] },
  { module: 'inventory', actions: [['view', 'View products and stock'], ['add-products', 'Add products'], ['edit-products', 'Edit products'], ['delete-products', 'Delete products'], ['adjust-stock', 'Adjust stock'], ['stock-history', 'View stock history'], ['stocktake', 'Run stock take'], ['bulk-import', 'Import products in bulk'], ['export', 'Export products']] },
  { module: 'purchases', actions: [['view', 'View purchases'], ['create', 'Create purchase orders'], ['edit', 'Edit purchase orders'], ['delete', 'Delete purchases'], ['receive', 'Receive stock'], ['payments', 'Record supplier payments'], ['returns', 'Manage supplier returns'], ['invoices', 'Upload and view invoices']] },
  { module: 'expenses', actions: [['view', 'View expenses'], ['create', 'Record expenses'], ['edit', 'Edit expenses'], ['mark-paid', 'Mark expenses as paid'], ['delete', 'Delete expenses'], ['export', 'Export expenses']] },
  { module: 'customers', actions: [['view', 'View customers'], ['add', 'Add customers'], ['edit', 'Edit customers'], ['delete', 'Delete customers'], ['activate', 'Activate or deactivate customers'], ['account-view', 'View account history'], ['order-history', 'View customer past orders'], ['payments', 'Record customer payments'], ['export', 'Export customers']] },
  { module: 'suppliers', actions: [['view', 'View suppliers'], ['add', 'Add suppliers'], ['edit', 'Edit suppliers'], ['delete', 'Delete suppliers'], ['activate', 'Activate or deactivate suppliers'], ['account-view', 'View account history'], ['order-history', 'View supplier past purchase orders'], ['payments', 'Record supplier payments'], ['returns', 'Manage supplier returns'], ['payment-details', 'View payment details'], ['export', 'Export suppliers']] },
  { module: 'accounting', actions: [['view', 'View accounting and ledger'], ['record-payments', 'Record account payments'], ['manage-entries', 'Manage account entries'], ['export', 'Export ledger']] },
  { module: 'reports', actions: [['view', 'View reports'], ['export', 'Export reports']] },
  { module: 'settings', actions: [['view', 'View settings'], ['edit-company', 'Edit company details'], ['edit-logo', 'Change company logo'], ['manage-branches', 'Manage branches']] },
  { module: 'users', actions: [['view', 'View users'], ['add', 'Add users'], ['edit', 'Edit users'], ['change-roles', 'Change user roles'], ['manage-permissions', 'Manage permissions'], ['activate', 'Activate or deactivate users'], ['delete', 'Delete users']] },
  { module: 'branches', actions: [['view', 'View branches'], ['open', 'Open branch workspaces'], ['manage', 'Manage branches']] }
];

function isAdministratorUser(user) {
  if (!user || user.role === 'Guest' || !user.id || user.status === 'Inactive') return false;
  if (user.isBootstrap) return true;
  return Boolean(
    user.role === 'Owner / Administrator' ||
    user.role === 'Administrator' ||
    user.role === 'Admin' ||
    user.role === 'Owner'
  );
}

function rolePermissionMap(role, modules = userRoleDefaults[role] || []) {
  if (role === 'Owner / Administrator' || role === 'Administrator' || role === 'Admin' || role === 'Owner') {
    return Object.fromEntries(userActionPermissions.map(group => [group.module, group.actions.map(([action]) => action)]));
  }
  return Object.fromEntries(userActionPermissions.map(group => [group.module, modules.includes(group.module) ? group.actions.map(([action]) => action) : []]));
}

function effectiveUserPermissions(user = currentWorkspaceUser()) {
  if (!user || user.role === 'Guest' || !user.id || user.status === 'Inactive') return {};
  if (user.isBootstrap) return rolePermissionMap('Owner / Administrator');
  const stored = user.permissions && typeof user.permissions === 'object' ? user.permissions : {};
  const explicit = Object.keys(stored).some(module => module !== '*');
  const modules = Array.isArray(user.modules) ? user.modules : (userRoleDefaults[user.role] || []);
  const defaults = rolePermissionMap(user.role, modules);
  const result = {};
  for (const group of userActionPermissions) {
    const selected = Array.isArray(stored[group.module]) ? stored[group.module] : (explicit ? [] : defaults[group.module] || []);
    result[group.module] = selected.includes('*') ? group.actions.map(([action]) => action) : selected.filter(action => group.actions.some(([candidate]) => candidate === action));
  }
  return result;
}

function userHasPermission(module, action, user = currentWorkspaceUser()) {
  if (!user || user.role === 'Guest' || !user.id || user.status === 'Inactive') return false;
  if (user.isBootstrap) return true;
  return (effectiveUserPermissions(user)[module] || []).includes(action);
}

function canViewPage(module, user = currentWorkspaceUser()) {
  if (module === 'home') return true;
  if (!user || user.role === 'Guest' || !user.id || user.status === 'Inactive') return false;
  if (user.isBootstrap) return true;
  if (module === 'dashboard') return userHasPermission('dashboard', 'view', user);
  if (module === 'pos') return userHasPermission('pos', 'open', user) || userHasPermission('pos', 'view', user);
  if (module === 'products') return userHasPermission('inventory', 'view', user) || userHasPermission('inventory', 'add-products', user) || userHasPermission('inventory', 'edit-products', user);
  if (module === 'inventory') return userHasPermission('inventory', 'stocktake', user) || userHasPermission('inventory', 'adjust-stock', user) || userHasPermission('inventory', 'stock-history', user);
  if (module === 'expenses') return userHasPermission('expenses', 'view', user) || userHasPermission('expenses', 'create', user) || userHasPermission('accounting', 'view', user);
  return userHasPermission(module, 'view', user);
}

function canPerformAction(action, element = null) {
  // Strictly minimal pre-auth UI actions only
  if (['close-modal', 'unlock-switch-account', 'logout', 'toggle-language'].includes(action)) return true;
  const user = currentWorkspaceUser();
  if (!state.currentUserId || !user || user.role === 'Guest' || !user.id || user.status === 'Inactive') return false;
  if (user.isBootstrap) return true;
  const type = element?.dataset?.partyType;
  const require = (module, permission) => userHasPermission(module, permission, user);
  switch (action) {
    case 'lock-screen': case 'my-account': case 'new-notice': case 'test-notification-sound':
    case 'mark-all-notices-read': case 'mark-notice-read': case 'enable-desktop-notifications': case 'open-launch-notices':
    case 'jump-to-expiry': case 'filter-expiry-tab': case 'set-report-tab': case 'set-dashboard-range':
    case 'set-chart-granularity': case 'set-chart-series': case 'set-chart-period':
    case 'jump-to-pricelist': case 'toggle-mobile-menu': case 'jump-to-pos-cart':
    case 'set-home-debts-filter':
    case 'apply-date-range': case 'clear-date-range': case 'clear-sales-filters':
    case 'toggle-filter-panel': case 'clear-product-filters': case 'clear-movement-filters':
    case 'clear-purchase-filters': case 'clear-expense-filters': case 'clear-payment-report-filters':
    case 'force-cloud-sync': case 'force-reload-app':
    case 'products-page-prev': case 'products-page-next':
    case 'open-barcode-scanner':
    case 'view-attachment': case 'download-attachment': case 'view-entry-attachments': case 'add-attachment':
      return true;
    case 'delete-attachment':
      return isAdministratorUser(user) || require('sales', 'edit') || require('purchases', 'edit') || require('expenses', 'edit') || require('accounting', 'manage-entries');
    case 'new-order': return require('sales', 'create');
    case 'edit-order': { const order = state.orders.find(item => item.id === element?.dataset?.id); return order?.source === 'POS' ? (require('pos', 'draft') || require('pos', 'finalize') || require('sales', 'edit')) : require('sales', 'edit'); }
    case 'finalize-order': { const order = state.orders.find(item => item.id === element?.dataset?.id); return order?.source === 'POS' ? require('pos', 'finalize') : require('sales', 'edit'); }
    case 'view-order': return require('sales', 'view');
    case 'print-order-invoice': return require('sales', 'print');
    case 'print-thermal-receipt': return require('sales', 'print') || require('pos', 'finalize');
    case 'add-order-payment': return require('sales', 'payments');
    case 'manage-order-returns': return require('sales', 'returns');
    case 'manage-delivery-issues': return require('sales', 'view') || require('sales', 'edit');
    case 'toggle-discrepancy-status': case 'delete-discrepancy': return require('sales', 'edit');
    case 'delete-order': return user.isBootstrap || (isAdministratorUser(user) && require('sales', 'delete'));
    case 'view-customer-orders': return require('customers', 'order-history');
    case 'edit-party': return require(type === 'Supplier' ? 'suppliers' : 'customers', 'edit');
    case 'delete-party': return user.isBootstrap || (isAdministratorUser(user) && require(type === 'Supplier' ? 'suppliers' : 'customers', 'delete'));
    case 'toggle-party': return require(type === 'Supplier' ? 'suppliers' : 'customers', 'activate');
    case 'view-party-orders': return require(type === 'Supplier' ? 'suppliers' : 'customers', 'order-history');
    case 'add-cart': case 'cart-qty': case 'clear-cart':
    case 'set-pos-sort': case 'set-pos-method': case 'pos-show-all': case 'pos-clear-search':
    case 'open-pos-cart': case 'close-pos-cart':
      return require('pos', 'open');
    case 'save-pos-draft': case 'resume-pos': case 'hold-pos-cart': return require('pos', 'draft');
    case 'complete-pos': case 'complete-pos-print': return require('pos', 'finalize');
    case 'new-product': return require('inventory', 'add-products');
    case 'edit-product': return require('inventory', 'edit-products');
    case 'delete-product': return require('inventory', 'delete-products');
    case 'bulk-delete-products': return require('inventory', 'delete-products');
    case 'adjust-stock': case 'bulk-stock-adjust': return require('inventory', 'adjust-stock');
    case 'new-stock-transfer': case 'add-transfer-line': case 'remove-transfer-line': return require('inventory', 'adjust-stock') || require('branches', 'manage');
    case 'bulk-stocktake': case 'open-stocktake': case 'finalize-stocktake': case 'resume-stocktake': case 'pause-stocktake': case 'discard-stocktake-draft':
    case 'stocktake-add-all': case 'stocktake-clear-all': case 'stocktake-fill-current': case 'stocktake-pick-product': case 'stocktake-remove-item': case 'stocktake-sort-alpha':
      return require('inventory', 'stocktake');
    case 'view-stocktake-session': return require('inventory', 'view');
    case 'revoke-stocktake-session': case 'edit-stocktake-session': case 'delete-stocktake-session':
      return user.isBootstrap || (isAdministratorUser(user) && require('inventory', 'stocktake'));
    case 'revoke-stock-movement': case 'edit-stock-movement': case 'delete-stock-movement':
      return user.isBootstrap || (isAdministratorUser(user) && require('inventory', 'adjust-stock'));
    case 'export-stocktakes': case 'export-stock-movements': return require('inventory', 'export');
    case 'export-product-sales': case 'export-product-purchases': case 'export-payment-report': return require('reports', 'view');
    case 'view-product-sales-history': case 'view-product-purchase-history': return require('reports', 'view');
    case 'product-stock-history': return require('inventory', 'stock-history');
    case 'import-products': return require('inventory', 'bulk-import');
    case 'download-product-template': return require('inventory', 'export');
    case 'export-expiry-report': return require('inventory', 'export');
    case 'pricelist-pick-samples': case 'pricelist-use-selected': case 'pricelist-select-all-filtered':
    case 'pricelist-clear-samples': case 'pricelist-reset-overrides': case 'pricelist-toggle-item':
      return require('inventory', 'view');
    case 'pricelist-download-pdf': case 'pricelist-download-csv': case 'pricelist-download-html':
      return require('inventory', 'export') || require('inventory', 'view');
    case 'write-off-expired': return require('inventory', 'adjust-stock');
    case 'clearance-discount': case 'edit-expiry': return require('inventory', 'edit-products');
    case 'view-purchase': return require('purchases', 'view');
    case 'new-purchase': return require('purchases', 'create');
    case 'edit-purchase': return require('purchases', 'edit');
    case 'receive-purchase': return require('purchases', 'receive');
    case 'purchase-payment': return require('purchases', 'payments');
    case 'return-purchase': return require('purchases', 'returns');
    case 'delete-purchase': return user.isBootstrap || (isAdministratorUser(user) && require('purchases', 'delete'));
    case 'new-expense': return require('expenses', 'create') || require('accounting', 'manage-entries');
    case 'edit-expense': return require('expenses', 'edit') || require('accounting', 'manage-entries');
    case 'view-expense': return require('expenses', 'view') || require('accounting', 'view');
    case 'mark-expense-paid': return require('expenses', 'mark-paid') || require('expenses', 'edit') || require('accounting', 'record-payments');
    case 'delete-expense': return user.isBootstrap || (isAdministratorUser(user) && (require('expenses', 'delete') || require('accounting', 'manage-entries')));
    case 'export-expenses': return require('expenses', 'export') || require('accounting', 'export');
    case 'new-party': return require(type === 'Supplier' ? 'suppliers' : 'customers', 'add');
    case 'export-parties': return require(type === 'Supplier' ? 'suppliers' : 'customers', 'export');
    case 'record-payment': return page === 'accounting' ? require('accounting', 'record-payments') : type === 'Supplier' ? require('suppliers', 'payments') : type === 'Customer' ? require('customers', 'payments') : require('accounting', 'record-payments');
    case 'view-account-ledger': return require('accounting', 'view') || (type === 'Supplier' ? require('suppliers', 'account-view') : require('customers', 'account-view'));
    case 'reconcile-account': return require('accounting', 'manage-entries');
    case 'set-report-period': return require('reports', 'view');
    case 'export-financial-report': return require('reports', 'export');
    case 'export-sales': return page === 'reports' ? require('reports', 'export') : require('sales', 'export');
    case 'export-inventory': return page === 'reports' ? require('reports', 'export') : require('inventory', 'export');
    case 'export-ledger': return page === 'reports' ? require('reports', 'export') : require('accounting', 'export');
    case 'remove-company-logo': return require('settings', 'edit-logo');
    case 'reset-brand-colors': case 'pick-brand-swatch': case 'apply-theme-preset': case 'save-brand-colors-now': return user.isBootstrap || isAdministratorUser(user);
    case 'approve-notice': case 'reject-notice': case 'pin-notice': case 'edit-notice': return user.isBootstrap || isAdministratorUser(user);
    case 'delete-notice': return true; // Handler checks Admin or own pending notice
    case 'clear-trash': case 'delete-trash-item': case 'restore-trash': return user.isBootstrap || (isAdministratorUser(user) && require('settings', 'edit-company'));
    case 'new-user': return user.isBootstrap || (isAdministratorUser(user) && require('users', 'add'));
    case 'edit-user': return user.isBootstrap || (isAdministratorUser(user) && require('users', 'edit'));
    case 'set-user-credentials': return user.isBootstrap || (isAdministratorUser(user) && require('users', 'edit'));
    case 'edit-user-permissions': return user.isBootstrap || (isAdministratorUser(user) && require('users', 'manage-permissions'));
    case 'toggle-user': return require('users', 'activate');
    case 'delete-user': return user.isBootstrap || (isAdministratorUser(user) && require('users', 'delete'));
    case 'view-user-activity': return user.isBootstrap || isAdministratorUser(user) || require('users', 'view');
    case 'new-branch': case 'edit-branch': return user.isBootstrap || (isAdministratorUser(user) && require('branches', 'manage'));
    case 'print-delivery-note': case 'update-order-delivery': return require('sales', 'view') || require('sales', 'edit');
    case 'print-grn': return require('purchases', 'view') || require('purchases', 'receive');
    case 'record-bank-deposit': case 'edit-bank-deposit': return require('sales', 'create') || require('pos', 'open') || require('sales', 'payments') || require('reports', 'view');
    case 'delete-bank-deposit': return user.isBootstrap || isAdministratorUser(user) || require('sales', 'delete');
    case 'export-bank-report': return require('reports', 'view') || require('sales', 'export');
    case 'print-stock-transfer': return require('inventory', 'view') || require('branches', 'view');
    case 'open-branch': return userCanManageAllBranches(user) && require('branches', 'open');
    case 'select-transaction-product': case 'remove-transaction-product': case 'add-transaction-product-btn': {
      const txKind = element?.dataset?.kind || (element?.closest?.('#purchase-product-lines') ? 'purchase' : 'order');
      return txKind === 'purchase'
        ? (require('purchases', 'create') || require('purchases', 'edit'))
        : (require('sales', 'create') || require('sales', 'edit'));
    }
    default: return false;
  }
}

const pageLabels = {
  home: 'Home', dashboard: 'Overview', sales: 'Sales', pos: 'Point of sale',
  products: 'Product Management', inventory: 'Inventory Management', purchases: 'Purchases', expenses: 'Expenses', customers: 'Customers',
  suppliers: 'Suppliers', users: 'Users', branches: 'Branches',
  accounting: 'Accounting', reports: 'Reports', settings: 'Settings'
};

// Date & Time (East Africa Time)
function branchDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Dar_es_Salaam',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  return Object.fromEntries(parts.filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
}

function today() {
  const p = branchDateParts();
  return `${p.year}-${p.month}-${p.day}`;
}

function dateLabel(value) {
  const raw = String(value || today()).trim();
  const isoDay = /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : today();
  const date = new Date(isoDay + 'T12:00:00Z');
  if (Number.isNaN(date.getTime())) return raw || '';
  return new Intl.DateTimeFormat('en-TZ', {
    day: 'numeric', month: 'short', year: 'numeric',
    timeZone: 'Africa/Dar_es_Salaam'
  }).format(date);
}

function formatTimeOnly(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-TZ', {
      hour: '2-digit', minute: '2-digit', hour12: true,
      timeZone: 'Africa/Dar_es_Salaam'
    }).format(d);
  } catch {
    return d.toTimeString().slice(0, 5);
  }
}

function resolveRecordCreatedMeta(record) {
  if (!record) return { timeText: '', createdBy: '', createdAt: '' };
  let createdAt = record.createdAt || record.finalAt || '';
  let createdBy = record.createdBy || record.createdByName || record.user || '';
  // Backfill seamlessly from activityLog for older orders/purchases created before explicit createdBy/createdAt fields
  if ((!createdAt || !createdBy) && record.id && Array.isArray(state?.activityLog)) {
    const matches = state.activityLog.filter(a => a && a.reference === record.id);
    const earliest = matches.length ? matches[matches.length - 1] : null;
    if (earliest) {
      if (!createdAt && earliest.date) createdAt = earliest.date;
      if (!createdBy && earliest.actor) createdBy = earliest.actor;
    }
  }
  return {
    createdAt,
    timeText: formatTimeOnly(createdAt),
    createdBy: String(createdBy || '').trim()
  };
}

function dateRangeFilter(kind, from, to) {
  const label = from && to ? `${dateLabel(from)} – ${dateLabel(to)}` : from ? `From ${dateLabel(from)}` : to ? `Until ${dateLabel(to)}` : 'Date range';
  return `<details class="date-filter"><summary class="button small">▦ ${esc(label)}</summary><div class="date-filter-popover"><strong>Filter by date</strong><label>From<input type="date" id="${kind}-date-from" value="${esc(from)}"></label><label>To<input type="date" id="${kind}-date-to" value="${esc(to)}"></label><div class="date-filter-actions"><button class="button small" data-action="clear-date-range" data-filter-kind="${kind}">Clear</button><button class="button small primary" data-action="apply-date-range" data-filter-kind="${kind}">Apply</button></div></div></details>`;
}

const FILTER_COLLAPSE_PREFIX = 'tide-erp-filter-open:';
function isFilterPanelOpen(key) {
  return safeStorageGet(`${FILTER_COLLAPSE_PREFIX}${key}`) === '1';
}
function toggleFilterPanel(key, panelEl) {
  const next = !isFilterPanelOpen(key);
  safeStorageSet(`${FILTER_COLLAPSE_PREFIX}${key}`, next ? '1' : '0');
  if (panelEl) {
    panelEl.classList.toggle('is-open', next);
    panelEl.classList.toggle('is-collapsed', !next);
    const body = panelEl.querySelector('.filter-bar-inner');
    if (body) body.hidden = !next;
    const btn = panelEl.querySelector('.filter-collapse-toggle');
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    const chev = panelEl.querySelector('.filter-collapse-chevron');
    if (chev) chev.textContent = next ? 'Hide ▴' : 'Show ▾';
  }
  return next;
}
function dateRangeChip(from, to) {
  if (from && to) return `${dateLabel(from)} – ${dateLabel(to)}`;
  if (from) return `From ${dateLabel(from)}`;
  if (to) return `Until ${dateLabel(to)}`;
  return '';
}
function renderCollapsibleFilterBar({ key, title = 'Filters', activeChips = [], clearAction = '', bodyHtml = '', inline = false }) {
  const isOpen = isFilterPanelOpen(key);
  const chips = (activeChips || []).filter(Boolean);
  const count = chips.length;
  const summaryHtml = count
    ? `<span class="filter-active-count">${count} active</span><span class="filter-active-chips">${chips.map(c => `<span class="filter-chip">${esc(c)}</span>`).join('')}</span>`
    : `<span class="filter-collapsed-hint">All items</span>`;
  return `
    <section class="filter-bar collapsible-filter-bar${inline ? ' is-inline' : ''}${isOpen ? ' is-open' : ' is-collapsed'}" data-filter-panel="${esc(key)}">
      <div class="filter-collapse-header">
        <button type="button" class="filter-collapse-toggle" data-action="toggle-filter-panel" data-filter-key="${esc(key)}" aria-expanded="${isOpen ? 'true' : 'false'}">
          <span class="filter-collapse-title">
            <span class="filter-collapse-icon" aria-hidden="true">⛛</span>
            <span>${esc(title)}</span>
          </span>
          <span class="filter-collapse-summary">${summaryHtml}</span>
          <span class="filter-collapse-chevron" aria-hidden="true">${isOpen ? 'Hide ▴' : 'Show ▾'}</span>
        </button>
        ${count && clearAction ? `<button type="button" class="button small filter-quick-clear" data-action="${esc(clearAction)}" title="Clear all active filters">✕ Clear</button>` : ''}
      </div>
      <div class="filter-bar-inner" ${isOpen ? '' : 'hidden'}>
        ${bodyHtml}
      </div>
    </section>
  `;
}

function isWithinDateRange(value, from, to) {
  const date = String(value || '').slice(0, 10);
  return (!from || date >= from) && (!to || date <= to);
}

function money(value) {
  const currency = state.currency || 'TZS';
  try {
    return new Intl.NumberFormat('en-TZ', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Math.abs(value));
  } catch {
    return new Intl.NumberFormat('en-TZ', { style: 'currency', currency: 'TZS', maximumFractionDigits: 0 }).format(Math.abs(value));
  }
}

function esc(value = '') {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderAuthGate(message = '', initialTab = 'login') {
  const isRegister = initialTab === 'register';
  const gate = document.getElementById('auth-gate');
  const shell = document.querySelector('.app-shell');
  if (!gate || !shell) return;
  shell.hidden = true;
  gate.hidden = false;
  gate.innerHTML = `
    <div class="auth-gate-container">
      <!-- Left Column: Living Accounting & Economics Observatory -->
      <section class="auth-hero-economic" aria-label="Tide ERP Financial Observatory">
        <div class="auth-hero-header">
          <div class="auth-hero-brand">
            <div class="hero-brand-mark">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="36" height="36">
                <defs>
                  <linearGradient id="heroMarkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#0a1e36"/>
                    <stop offset="100%" stop-color="#163863"/>
                  </linearGradient>
                </defs>
                <rect width="64" height="64" rx="18" fill="url(#heroMarkGrad)"/>
                <rect width="60" height="60" x="2" y="2" rx="16" fill="none" stroke="#ff6a00" stroke-width="2.5" stroke-opacity="0.85"/>
                <path d="M37 12v12h12v9H37v12c0 4 2 6 6 6h6v9h-8c-10 0-15-5-15-15V33H18v-9h8V12z" fill="#ffffff"/>
              </svg>
            </div>
            <div>
              <span class="hero-brand-name">Tide <span class="hero-brand-accent">ERP</span></span>
              <span class="hero-brand-sub">Commercial &amp; Financial Workspace</span>
            </div>
          </div>
        </div>

        <div class="auth-hero-center">
          <div class="hero-caption">
            <h1 class="hero-headline">Live Accounting Engine.<br><span class="highlight-orange">Precision at Every Step.</span></h1>
            <p class="hero-subtext">Automated General Ledger, POS velocity, stock audits, and multi-branch intelligence tailored for high-growth enterprises in Tanzania.</p>
          </div>

          <!-- Live Economics & Accounting Stage -->
          <div class="economic-stage">
            <!-- Animated SVG Double-Entry Balance Scale -->
            <div class="accounting-scale-wrap">
              <div class="scale-equation-pill">
                <span class="eq-term green">ASSETS</span>
                <span class="eq-sym">=</span>
                <span class="eq-term blue">LIABILITIES</span>
                <span class="eq-sym">+</span>
                <span class="eq-term orange">EQUITY</span>
              </div>

              <svg class="scale-svg" viewBox="0 0 460 150" width="100%" height="150" aria-label="Double-entry balance scale">
                <defs>
                  <linearGradient id="goldBeam" x1="0%" y1="0%" x2="100%" y2="0%" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#f59e0b"/>
                    <stop offset="50%" stop-color="#fde047"/>
                    <stop offset="100%" stop-color="#f59e0b"/>
                  </linearGradient>
                  <linearGradient id="panGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#14345c" stop-opacity="0.95"/>
                    <stop offset="100%" stop-color="#08182b" stop-opacity="0.98"/>
                  </linearGradient>
                </defs>

                <!-- Base and Central Pedestal -->
                <path d="M 230 130 L 208 146 L 252 146 Z" fill="#1b395d" stroke="#335882" stroke-width="1.5"/>
                <line x1="230" y1="35" x2="230" y2="130" stroke="#335882" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="230" cy="35" r="7" fill="#fbbf24" stroke="#d97706" stroke-width="1.5"/>

                <!-- Swaying Balance Beam -->
                <g class="scale-beam-group">
                  <rect x="65" y="32" width="330" height="6" rx="3" fill="url(#goldBeam)" stroke="#fbbf24" stroke-width="1"/>
                  <circle cx="65" cy="35" r="4.5" fill="#fde047" stroke="#d97706" stroke-width="1"/>
                  <circle cx="395" cy="35" r="4.5" fill="#fde047" stroke="#d97706" stroke-width="1"/>

                  <!-- Left Pan: Assets -->
                  <g class="left-pan-group">
                    <line x1="65" y1="35" x2="35" y2="95" stroke="#5d88b4" stroke-width="1.5" stroke-dasharray="3,2"/>
                    <line x1="65" y1="35" x2="95" y2="95" stroke="#5d88b4" stroke-width="1.5" stroke-dasharray="3,2"/>
                    <path d="M 25 95 Q 65 120 105 95 Z" fill="url(#panGlow)" stroke="#10b981" stroke-width="2"/>
                    <circle cx="65" cy="82" r="13" fill="#10b981" fill-opacity="0.25" stroke="#10b981" stroke-width="1.5"/>
                    <text x="65" y="86" text-anchor="middle" font-size="10" font-weight="800" fill="#34d399">TSh</text>
                    <text x="65" y="112" text-anchor="middle" font-size="9" font-weight="800" fill="#e2e8f0" letter-spacing="0.5">ASSETS</text>
                  </g>

                  <!-- Right Pan: Liabilities + Equity -->
                  <g class="right-pan-group">
                    <line x1="395" y1="35" x2="365" y2="95" stroke="#5d88b4" stroke-width="1.5" stroke-dasharray="3,2"/>
                    <line x1="395" y1="35" x2="425" y2="95" stroke="#5d88b4" stroke-width="1.5" stroke-dasharray="3,2"/>
                    <path d="M 355 95 Q 395 120 435 95 Z" fill="url(#panGlow)" stroke="#ff6a00" stroke-width="2"/>
                    <circle cx="395" cy="82" r="13" fill="#ff6a00" fill-opacity="0.25" stroke="#ff6a00" stroke-width="1.5"/>
                    <text x="395" y="86" text-anchor="middle" font-size="9" font-weight="800" fill="#fb923c">L+E</text>
                    <text x="395" y="112" text-anchor="middle" font-size="8.5" font-weight="800" fill="#e2e8f0" letter-spacing="0.5">LIAB + EQUITY</text>
                  </g>
                </g>
              </svg>
            </div>

            <!-- Dynamic Economic Metrics Card -->
            <div class="economic-live-card">
              <div class="live-card-header">
                <div class="live-card-title">
                  <span class="live-card-icon">📊</span>
                  <div>
                    <strong>Macro Cash Velocity &amp; Margins</strong>
                    <small>Continuous Double-Entry Reconciliation</small>
                  </div>
                </div>
                <div class="live-rate-tag">▲ +34.8% Margin</div>
              </div>

              <div class="live-bars-track">
                <div class="live-bar-col">
                  <div class="live-bar revenue-bar" style="--bar-h: 88%">
                    <span class="bar-val">88%</span>
                  </div>
                  <span class="bar-name">Revenue</span>
                </div>
                <div class="live-bar-col">
                  <div class="live-bar cogs-bar" style="--bar-h: 46%">
                    <span class="bar-val">46%</span>
                  </div>
                  <span class="bar-name">COGS</span>
                </div>
                <div class="live-bar-col">
                  <div class="live-bar margin-bar" style="--bar-h: 74%">
                    <span class="bar-val">74%</span>
                  </div>
                  <span class="bar-name">Margin</span>
                </div>
                <div class="live-bar-col">
                  <div class="live-bar cashflow-bar" style="--bar-h: 94%">
                    <span class="bar-val">94%</span>
                  </div>
                  <span class="bar-name">Cash Flow</span>
                </div>
              </div>

              <!-- Floating Economic Elements -->
              <div class="floating-badge badge-delta" title="Marginal Revenue Velocity">
                <span>Δ +18.4%</span>
              </div>
              <div class="floating-badge badge-sigma" title="Total General Ledger Sum">
                <span>Σ Balanced</span>
              </div>
              <div class="floating-badge badge-vat" title="TRA Tanzania 18% Standard VAT">
                <span>TRA 18%</span>
              </div>
            </div>
          </div>
        </div>

        <div class="auth-hero-footer">
          <div class="economic-ticker">
            <div class="ticker-item"><span class="ticker-dot green"></span> General Ledger: <strong>100% Balanced</strong></div>
            <div class="ticker-sep">•</div>
            <div class="ticker-item"><span class="ticker-dot orange"></span> TRA Fiscalization: <strong>18% VAT Active</strong></div>
            <div class="ticker-sep">•</div>
            <div class="ticker-item"><span class="ticker-dot blue"></span> Currency: <strong>TSh (TZS)</strong></div>
            <div class="ticker-sep">•</div>
            <div class="ticker-item"><span class="ticker-dot purple"></span> Multi-Branch Sync: <strong>Connected</strong></div>
          </div>
        </div>
      </section>

      <!-- Right Column: Practical & Modern Sign-in & Register Panel -->
      <section class="auth-card-panel" aria-label="Authentication portal">
        <div class="auth-card-inner ${isRegister ? 'is-register' : ''}">
          <div class="auth-card-top">
            <div class="auth-mobile-header">
              <span class="brand-mark-sm">t</span>
              <strong>Tide ERP</strong>
            </div>

            <!-- Auth Mode Switcher Tabs -->
            <div class="auth-tabs" role="tablist" aria-label="Sign-in and Registration choices">
              <button type="button" class="auth-tab ${!isRegister ? 'active' : ''}" data-auth-tab="login" role="tab" aria-selected="${!isRegister}">
                <span>🔑 Sign In</span>
              </button>
              <button type="button" class="auth-tab ${isRegister ? 'active' : ''}" data-auth-tab="register" role="tab" aria-selected="${isRegister}">
                <span>🏢 Register Company</span>
              </button>
            </div>

            <h2 id="auth-form-title">${isRegister ? 'Register Company Workspace' : 'Sign in to Workspace'}</h2>
            <p id="auth-form-desc">${isRegister ? 'Create your enterprise workspace, primary branch, and administrator account.' : 'Access your commercial accounting ledger, point-of-sale terminals, and inventory controls.'}</p>
          </div>

          <!-- 1. SIGN IN FORM -->
          <form class="auth-form-modern" id="login-form" style="${isRegister ? 'display:none;' : ''}">
            <div class="form-group">
              <label for="login-identifier">Username or Email Address</label>
              <div class="input-wrap">
                <span class="input-icon">👤</span>
                <input name="login-identifier" id="login-identifier" type="text" autocomplete="username" placeholder="e.g. Admin or your@email.com" required ${!isRegister ? 'autofocus' : ''}>
              </div>
            </div>

            <div class="form-group">
              <label for="login-password">Password</label>
              <div class="input-wrap">
                <span class="input-icon">🔑</span>
                <input name="login-password" id="login-password" type="password" autocomplete="current-password" placeholder="••••••••" required>
                <button type="button" class="pwd-visibility-toggle" aria-label="Toggle password visibility" title="Show or hide password">👁</button>
              </div>
            </div>

            <button class="button primary login-submit-btn" type="submit">
              <span>Sign in to Workspace</span>
              <span class="btn-arrow">→</span>
            </button>

            <div class="auth-switch-prompt">
              <span>New to Tide ERP?</span>
              <button type="button" class="auth-switch-link" data-switch-auth="register">Create an account &amp; register company →</button>
            </div>
          </form>

          <!-- 2. REGISTER COMPANY & ACCOUNT FORM -->
          <form class="auth-form-modern" id="register-form" style="${!isRegister ? 'display:none;' : ''}">
            <div class="auth-section-divider">Company Profile</div>
            
            <div class="form-group">
              <label for="reg-company-name">Company / Business Name *</label>
              <div class="input-wrap">
                <span class="input-icon">🏢</span>
                <input name="reg-company-name" id="reg-company-name" type="text" placeholder="e.g. Serengeti General Supplies Ltd" required ${isRegister ? 'autofocus' : ''}>
              </div>
            </div>

            <div class="form-grid-2col">
              <div class="form-group">
                <label for="reg-currency">Base Currency</label>
                <div class="input-wrap">
                  <span class="input-icon">💱</span>
                  <select name="reg-currency" id="reg-currency">
                    <option value="TZS" selected>TZS - Tanzanian Shilling (TSh)</option>
                    <option value="USD">USD - US Dollar ($)</option>
                    <option value="KES">KES - Kenyan Shilling (KSh)</option>
                    <option value="UGX">UGX - Ugandan Shilling (USh)</option>
                    <option value="EUR">EUR - Euro (€)</option>
                    <option value="GBP">GBP - British Pound (£)</option>
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label for="reg-branch-name">Primary Branch Name</label>
                <div class="input-wrap">
                  <span class="input-icon">📍</span>
                  <input name="reg-branch-name" id="reg-branch-name" type="text" value="Main branch" placeholder="e.g. Main branch or Kariakoo" required>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label for="reg-business-type">Business Type / Operating Mode</label>
              <div class="input-wrap">
                <span class="input-icon">🏪</span>
                <select name="reg-business-type" id="reg-business-type">
                  <option value="hybrid" selected>Wholesale &amp; Retail (Hybrid) — Balanced</option>
                  <option value="wholesale">Wholesale / Distribution — Orders, Credit, Delivery &amp; GRN</option>
                  <option value="retail">Retail — Fast Counter Service &amp; POS</option>
                </select>
              </div>
            </div>

            <div class="auth-section-divider">Administrator Account</div>

            <div class="form-group">
              <label for="reg-fullname">Your Full Name *</label>
              <div class="input-wrap">
                <span class="input-icon">👤</span>
                <input name="reg-fullname" id="reg-fullname" type="text" placeholder="e.g. Emmanuel Chikongo" required>
              </div>
            </div>

            <div class="form-grid-2col">
              <div class="form-group">
                <label for="reg-username">Choose Username *</label>
                <div class="input-wrap">
                  <span class="input-icon">🏷️</span>
                  <input name="reg-username" id="reg-username" type="text" autocomplete="username" placeholder="e.g. admin or emmanuel" required>
                </div>
              </div>

              <div class="form-group">
                <label for="reg-phone">Phone Number</label>
                <div class="input-wrap">
                  <span class="input-icon">📞</span>
                  <input name="reg-phone" id="reg-phone" type="tel" placeholder="e.g. 0754 123 456">
                </div>
              </div>
            </div>

            <div class="form-group">
              <label for="reg-email">Email Address *</label>
              <div class="input-wrap">
                <span class="input-icon">✉️</span>
                <input name="reg-email" id="reg-email" type="email" autocomplete="email" placeholder="e.g. emmanuel@company.co.tz" required>
              </div>
            </div>

            <div class="form-grid-2col">
              <div class="form-group">
                <label for="reg-password">Password (min 6 chars) *</label>
                <div class="input-wrap">
                  <span class="input-icon">🔑</span>
                  <input name="reg-password" id="reg-password" type="password" autocomplete="new-password" placeholder="••••••••" minlength="6" required>
                  <button type="button" class="pwd-visibility-toggle" aria-label="Toggle password visibility" title="Show or hide password">👁</button>
                </div>
              </div>

              <div class="form-group">
                <label for="reg-confirm-password">Confirm Password *</label>
                <div class="input-wrap">
                  <span class="input-icon">🔒</span>
                  <input name="reg-confirm-password" id="reg-confirm-password" type="password" autocomplete="new-password" placeholder="••••••••" minlength="6" required>
                  <button type="button" class="pwd-visibility-toggle" aria-label="Toggle password visibility" title="Show or hide password">👁</button>
                </div>
              </div>
            </div>

            <button class="button primary login-submit-btn" type="submit">
              <span>Create Account &amp; Register Company</span>
              <span class="btn-arrow">→</span>
            </button>

            <div class="auth-switch-prompt">
              <span>Already have an account?</span>
              <button type="button" class="auth-switch-link" data-switch-auth="login">Sign in here →</button>
            </div>
          </form>

          ${message ? `<div class="auth-error-banner" role="alert">⚠️ ${esc(message)}</div>` : ''}
        </div>
      </section>
    </div>
  `;
  if (typeof window.TideI18n?.applyDomTranslations === 'function') {
    window.TideI18n.applyDomTranslations(gate);
  }
  if (isRegister) {
    gate.querySelector('input[name="reg-company-name"]')?.focus();
  } else {
    gate.querySelector('input[name="login-identifier"]')?.focus();
  }
}

let currentAuthTab = 'login';

function switchAuthTab(tab) {
  currentAuthTab = tab;
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const title = document.getElementById('auth-form-title');
  const desc = document.getElementById('auth-form-desc');
  const errorBanner = document.querySelector('.auth-error-banner');
  if (errorBanner) errorBanner.style.display = 'none';

  document.querySelectorAll('.auth-tab').forEach(b => {
    const active = b.dataset.authTab === tab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });

  const cardInner = document.querySelector('.auth-card-inner');

  if (tab === 'register') {
    if (loginForm) loginForm.style.display = 'none';
    if (registerForm) registerForm.style.display = 'grid';
    if (title) title.textContent = 'Register Company Workspace';
    if (desc) desc.textContent = 'Create your enterprise workspace, primary branch, and administrator account.';
    if (cardInner) cardInner.classList.add('is-register');
    registerForm?.querySelector('input[name="reg-company-name"]')?.focus();
  } else {
    if (registerForm) registerForm.style.display = 'none';
    if (loginForm) loginForm.style.display = 'grid';
    if (title) title.textContent = 'Sign in to Workspace';
    if (desc) desc.textContent = 'Access your commercial accounting ledger, point-of-sale terminals, and inventory controls.';
    if (cardInner) cardInner.classList.remove('is-register');
    loginForm?.querySelector('input[name="login-identifier"]')?.focus();
  }
}

function createBlankWorkspaceState({ companyName, branchName = 'Main branch', currency = 'TZS', businessType = 'hybrid', adminUser = null } = {}) {
  const mainBranch = { id: 'BR-MAIN', name: branchName || 'Main branch', status: 'Active', businessMode: 'inherit' };
  return {
    version: 3,
    companyName: companyName || 'My Company',
    businessType: normalizeBusinessMode(businessType, false),
    companyLogo: '',
    companyAddress: '',
    companyPhone: '',
    companyEmail: adminUser?.email || '',
    companyPaymentDetails: '',
    branch: mainBranch.name,
    activeBranchId: mainBranch.id,
    branches: [mainBranch],
    branchData: {},
    products: [],
    customers: [],
    suppliers: [],
    orders: [],
    sales: [],
    returns: [],
    purchaseReturns: [],
    purchases: [],
    grns: [],
    bankDeposits: [],
    expenses: [],
    entries: [],
    queue: [],
    stockMovements: [],
    users: adminUser ? [adminUser] : structuredClone(initialState.users),
    currentUserId: adminUser ? adminUser.id : '',
    companyAdminId: adminUser ? adminUser.id : '',
    currency: currency || 'TZS',
    vatEnabled: true,
    vatRate: 18,
    receiptWidth: '80mm',
    autoLockMinutes: 20,
    themeColors: { primary: '#0a1e36', secondary: '#ff6a00' },
    notificationSound: { enabled: true, tone: 'chime', volume: 0.65, onOutOfStock: true, onExpired: true, onNewNotice: true },
    notices: [],
    productCategories: ['General'],
    measurementUnits: ['Piece', 'Pack', 'Box', 'Kg', 'Litre'],
    productPackages: ['Single', 'Pack', 'Box', 'Carton'],
    notificationSettings: {
      enabled: true,
      launchNotices: true,
      notices: true,
      lowStock: true,
      expiry: true,
      newSales: true,
      duePayments: true,
      purchases: true,
      deliveryIssues: true,
      syncFailures: true,
      desktopPush: false
    },
    trashBin: [],
    activityLog: [],
    stockTransfers: [],
    stocktakeDraft: null,
    stocktakes: [],
    isRegistered: true
  };
}

let activePlatformControl = { status: 'Active', maxBranches: 0, planTier: 'Standard', suspensionReason: '' };

function applyPlatformAccountControl(ctrl) {
  if (!ctrl || typeof ctrl !== 'object') return;
  activePlatformControl = {
    status: ctrl.status === 'Suspended' ? 'Suspended' : 'Active',
    maxBranches: Math.max(0, Number(ctrl.maxBranches) || 0),
    planTier: ctrl.planTier || 'Standard',
    suspensionReason: String(ctrl.suspensionReason || '').trim()
  };
  let overlay = document.getElementById('platform-suspended-overlay');
  if (activePlatformControl.status === 'Suspended' && state?.currentUserId) {
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'platform-suspended-overlay';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(10,30,54,0.92);backdrop-filter:blur(8px);display:grid;place-items:center;padding:20px;';
      document.body.append(overlay);
    }
    overlay.innerHTML = `
      <div style="max-width:440px;width:100%;background:#ffffff;color:#0a1e36;border-radius:16px;padding:28px 24px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.45)">
        <div style="font-size:38px;margin-bottom:8px">⏸️</div>
        <h2 style="margin:0 0 8px;font-size:20px;font-weight:800">Workspace Suspended</h2>
        <p style="margin:0 0 10px;font-size:13.5px;color:#475569;line-height:1.5">Access to <strong>${esc(state.companyName || 'this workspace')}</strong> has been temporarily paused by the Tide ERP Platform Administrator.</p>
        ${activePlatformControl.suspensionReason ? `<div style="margin:12px 0;padding:10px 12px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12.5px;font-weight:600">${esc(activePlatformControl.suspensionReason)}</div>` : ''}
        <p style="margin:0 0 16px;font-size:12px;color:#64748b">Your company records remain safely stored and private. Contact your platform administrator to reactivate.</p>
        <button type="button" class="button primary" data-action="logout" style="width:100%;justify-content:center">Sign out / Switch workspace</button>
      </div>
    `;
  } else if (overlay) {
    overlay.remove();
  }
}

function attachActiveWorkspaceStreams() {
  const wsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
  const branchId = activeBranch?.id || (typeof getActiveBranchId === 'function' ? getActiveBranchId(wsId) : 'BR-MAIN');
  const isPrimaryMainBranch = wsId === 'ws_primary' && branchId === 'BR-MAIN';
  const seedKey = isPrimaryMainBranch ? 'tide_products_seeded_v2' : `tide_products_seeded_${wsId}_${branchId}`;

  if (typeof syncPlatformRegistryMetadata === 'function') {
    syncPlatformRegistryMetadata(state, wsId).catch(() => {});
  }
  if (typeof subscribePlatformAccountControls === 'function') {
    subscribePlatformAccountControls(wsId, applyPlatformAccountControl);
  }

  if (typeof initCloudSync === 'function') {
    initCloudSync('tideerp_global_workspace', handleRemoteCloudSync);
  }

  if (typeof window.TideFirebase?.initFirebase === 'function') {
    window.TideFirebase.initFirebase().then(() => {
      if (typeof window.TideFirebase?.setWorkspace === 'function') {
        window.TideFirebase.setWorkspace(wsId);
      }
      if (typeof window.TideFirebase?.setBranch === 'function') {
        window.TideFirebase.setBranch(branchId);
      }
      window.TideFirebase.streamProducts((remoteProducts) => {
        if (!Array.isArray(remoteProducts)) return;
        const currentWs = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
        const currentBranch = activeBranch?.id || 'BR-MAIN';
        if (currentWs !== wsId || currentBranch !== branchId) return;
        if (typeof window.TideFirebase?.isBulkOpActive === 'function' && window.TideFirebase.isBulkOpActive()) return;

        // Only legacy primary workspace Main Branch may do a one-time seed from local cache if cloud is empty.
        // All other workspaces and all secondary branches treat 0 products in cloud as authoritative.
        const hasSeeded = !isPrimaryMainBranch || Boolean(localStorage.getItem(seedKey));
        if (isPrimaryMainBranch && remoteProducts.length === 0 && !hasSeeded && (state.products || []).length > 0) {
          localStorage.setItem(seedKey, 'true');
          window.TideFirebase.batchSyncProducts(state.products);
          return;
        }

        if (remoteProducts.length > 0) {
          if (isPrimaryMainBranch) localStorage.setItem(seedKey, 'true');
          state.products = remoteProducts;
          snapshotCurrentBranch();
          persistState(state, wsId);
          render();
        } else if (hasSeeded) {
          state.products = [];
          snapshotCurrentBranch();
          persistState(state, wsId);
          render();
        }
      });
    }).catch(err => console.warn('Product stream setup error:', err));
  }
}

async function hydrateActiveBranchFromCloud(targetBranchId) {
  const wsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
  const branchId = targetBranchId || activeBranch?.id || 'BR-MAIN';
  try {
    if (typeof window.TideFirebase?.initFirebase === 'function') {
      await window.TideFirebase.initFirebase();
      window.TideFirebase.setWorkspace?.(wsId);
      window.TideFirebase.setBranch?.(branchId);
    }
    if ((typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary') !== wsId || activeBranch?.id !== branchId) {
      return false;
    }

    const wsTemplate = getActiveWorkspaceTemplate();
    const [modResult, cloudProducts] = await Promise.all([
      typeof hydrateFromCloud === 'function' ? hydrateFromCloud(state, wsTemplate, true) : Promise.resolve(null),
      typeof window.TideFirebase?.getProducts === 'function' ? window.TideFirebase.getProducts(true) : Promise.resolve(null)
    ]);

    if ((typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary') !== wsId || activeBranch?.id !== branchId) {
      return false;
    }

    if (modResult?.hydrated && modResult.state) {
      const curUserId = state.currentUserId;
      const prevBranchData = state.branchData || {};
      state = modResult.state;
      state.currentUserId = curUserId;
      state.branchData = { ...prevBranchData, ...(state.branchData || {}) };
      activeBranch = state.branches.find(b => b.id === branchId && b.status !== 'Inactive') || activeBranch;
      state.activeBranchId = activeBranch.id;
      state.branch = activeBranch.name;
    }

    if (Array.isArray(cloudProducts)) {
      const isPrimaryMainBranch = wsId === 'ws_primary' && branchId === 'BR-MAIN';
      const seedKey = isPrimaryMainBranch ? 'tide_products_seeded_v2' : `tide_products_seeded_${wsId}_${branchId}`;
      const hasSeeded = !isPrimaryMainBranch || Boolean(localStorage.getItem(seedKey));
      if (cloudProducts.length > 0) {
        if (isPrimaryMainBranch) localStorage.setItem(seedKey, 'true');
        state.products = cloudProducts;
      } else if (hasSeeded) {
        state.products = [];
      }
    }

    snapshotCurrentBranch();
    await persistState(state, wsId);
    attachActiveWorkspaceStreams();
    if (state.currentUserId) render();
    return true;
  } catch (err) {
    console.warn(`Branch cloud hydration (${branchId}) fell back to local cache:`, err);
    attachActiveWorkspaceStreams();
    return false;
  }
}

async function handleRegister(form) {
  const companyName = (form.elements['reg-company-name']?.value || '').trim();
  const branchName = (form.elements['reg-branch-name']?.value || '').trim() || 'Main branch';
  const currency = form.elements['reg-currency']?.value || 'TZS';
  const businessType = normalizeBusinessMode(form.elements['reg-business-type']?.value, false);
  const fullName = (form.elements['reg-fullname']?.value || '').trim();
  const username = normalizedLogin(form.elements['reg-username']?.value || '');
  const email = normalizedLogin(form.elements['reg-email']?.value || '');
  const phone = (form.elements['reg-phone']?.value || '').trim();
  const password = form.elements['reg-password']?.value || '';
  const confirmPassword = form.elements['reg-confirm-password']?.value || '';

  if (!companyName) {
    renderAuthGate('Please enter your company or business name.', 'register');
    return;
  }
  if (!fullName) {
    renderAuthGate('Please enter your full name.', 'register');
    return;
  }
  if (!username) {
    renderAuthGate('Please choose a username.', 'register');
    return;
  }
  if (!password || password.length < 6) {
    renderAuthGate('Password must be at least 6 characters.', 'register');
    return;
  }
  if (password !== confirmPassword) {
    renderAuthGate('Passwords do not match. Please re-enter.', 'register');
    return;
  }

  // Check if username or email is already taken globally across all companies or locally
  const localTaken = (state.users || []).some(u =>
    (u.username && normalizedLogin(u.username) === username) ||
    (email && u.email && normalizedLogin(u.email) === email)
  );
  let globallyAvailable = true;
  if (typeof checkCredentialsAvailableGlobally === 'function') {
    try {
      globallyAvailable = await checkCredentialsAvailableGlobally(username, email);
    } catch {}
  }
  if (localTaken || !globallyAvailable) {
    renderAuthGate('An account with this username or email already exists. Please sign in or choose another.', 'register');
    return;
  }

  try {
    // 1. Create a brand-new, 100% isolated company workspace (ZERO data retained from any other company)
    const newWorkspaceId = typeof createNewWorkspaceId === 'function'
      ? createNewWorkspaceId(companyName)
      : `ws_${Date.now().toString(36)}`;
    const branchId = 'BR-MAIN';

    const adminUser = {
      id: `USR-OWNER-${Date.now().toString(36).slice(-5).toUpperCase()}`,
      name: fullName,
      username,
      email,
      phone,
      role: 'Owner / Administrator',
      modules: ['*'],
      permissions: { '*': ['*'] },
      branchId,
      status: 'Active',
      isBootstrap: true,
      initialAdminLoginSeeded: true
    };
    await setUserPassword(adminUser, password);

    const freshState = createBlankWorkspaceState({
      companyName,
      branchName,
      currency,
      businessType,
      adminUser
    });

    // 2. Detach previous workspace streams & switch to the new isolated workspace
    if (typeof setActiveWorkspaceId === 'function') {
      setActiveWorkspaceId(newWorkspaceId);
    }
    if (typeof setActiveBranchId === 'function') {
      setActiveBranchId(branchId, newWorkspaceId);
    }
    state = freshState;
    activeBranch = state.branches[0];
    posCart = [];
    posDraftOrderId = '';
    posCustomer = 'Walk-in customer';
    posMethod = 'Cash';
    posCategory = '';
    tableQuery = '';
    selectedProductIds.clear();

    // 3. Persist isolated local store & seed clean empty modules + account directory in Firestore
    await persistState(state, newWorkspaceId);
    if (typeof window.TideFirebase?.initFirebase === 'function') {
      await window.TideFirebase.initFirebase();
      window.TideFirebase.setWorkspace?.(newWorkspaceId);
    }
    if (typeof registerAccountInDirectory === 'function') {
      await registerAccountInDirectory(adminUser, newWorkspaceId, companyName);
    }
    if (typeof syncPlatformRegistryMetadata === 'function') {
      syncPlatformRegistryMetadata(state, newWorkspaceId, { isNewRegistration: true }).catch(() => {});
    }
    attachActiveWorkspaceStreams();
    if (typeof pushStateToCloud === 'function') {
      await pushStateToCloud(state, true, true);
    }

    // 4. Auto-login into the brand-new blank company workspace
    setSavedAuthSession({
      id: adminUser.id,
      passwordHash: adminUser.passwordHash,
      workspaceId: newWorkspaceId
    });
    recordActivity('Company workspace registered', `${companyName} by ${fullName}`);
    saveState();

    authErrorMessage = '';
    page = 'home';
    history.replaceState({ erpPage: 'home' }, '', '#home');
    document.getElementById('auth-gate').hidden = true;
    document.querySelector('.app-shell').hidden = false;
    clearScreenLock();
    startAutoLockWatcher();
    render();
    toast(`🎉 Welcome to Tide ERP! Fresh company workspace "${companyName}" created.`);
  } catch (err) {
    renderAuthGate(err.message || 'Company registration could not be completed.', 'register');
  }
}

async function ensureAdministratorLogin() {
  const admin = state.users.find(user => user.isBootstrap) || state.users.find(user => isAdministratorUser(user));
  if (!admin) return false;
  if (!admin.username) admin.username = ADMIN_LOGIN_USERNAME;
  if (!admin.email) admin.email = ADMIN_LOGIN_EMAIL;
  // Never seed a hardcoded default password in client code; require valid hashed credentials or registration
  return Boolean(admin.passwordHash && admin.passwordSalt);
}

async function handleLogin(form) {
  const identifier = normalizedLogin(form.elements['login-identifier'].value);
  const password = form.elements['login-password'].value;
  const currentWsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';

  // 1. Check global multi-tenant account directory first (only when online) so any user can sign into
  //    their exact isolated company workspace from ANY device (PC or Phone). Offline logins skip directly
  //    to the cached local IndexedDB user list for instant zero-network sign-in.
  let targetWsId = currentWsId;
  let dirRecord = null;
  if (navigator.onLine !== false && typeof lookupAccountInDirectory === 'function') {
    try {
      dirRecord = await Promise.race([
        lookupAccountInDirectory(identifier),
        new Promise(resolve => setTimeout(() => resolve(null), 3000))
      ]);
    } catch {}
  }

  if (dirRecord && dirRecord.workspaceId) {
    let dirValid = false;
    try {
      dirValid = Boolean(dirRecord.status !== 'Inactive' && await verifyUserPassword(dirRecord, password));
    } catch {}
    if (!dirValid) {
      renderAuthGate('The username/email or password is incorrect, or this account is inactive.');
      return;
    }

    targetWsId = dirRecord.workspaceId;
    if (targetWsId !== currentWsId) {
      // Switch cleanly into this user's isolated company workspace
      if (typeof setActiveWorkspaceId === 'function') {
        setActiveWorkspaceId(targetWsId);
      }
      const blankFallback = createBlankWorkspaceState({ companyName: dirRecord.companyName || 'My Company' });
      state = await loadPersistedState(blankFallback, targetWsId);
      state.currentUserId = '';
      try {
        if (typeof window.TideFirebase?.initFirebase === 'function') {
          await window.TideFirebase.initFirebase();
          window.TideFirebase.setWorkspace?.(targetWsId);
        }
        const [modRes, cloudProds] = await Promise.all([
          typeof hydrateFromCloud === 'function' ? hydrateFromCloud(state, blankFallback, true) : Promise.resolve(null),
          typeof window.TideFirebase?.getProducts === 'function' ? window.TideFirebase.getProducts(true) : Promise.resolve(null)
        ]);
        if (modRes?.hydrated && modRes.state) state = modRes.state;
        if (Array.isArray(cloudProds)) state.products = cloudProds;
      } catch (err) {
        console.warn('Tenant hydration on login fell back to local cache:', err);
      }
      activeBranch = state.branches.find(b => b.id === state.activeBranchId) || state.branches[0] || { id: 'BR-MAIN', name: 'Main branch' };
      state.activeBranchId = activeBranch.id;
      state.branch = activeBranch.name;
      attachActiveWorkspaceStreams();
    }
  }

  const user = (state.users || []).find(item => normalizedLogin(item.username) === identifier || normalizedLogin(item.email) === identifier);
  let valid = false;
  try { valid = Boolean(user && user.status !== 'Inactive' && await verifyUserPassword(user, password)); }
  catch (error) { renderAuthGate(error.message || 'Sign-in could not be completed.'); return; }
  if (!valid) { renderAuthGate('The username/email or password is incorrect, or this account is inactive.'); return; }

  state.currentUserId = user.id;
  state.posCart = [];
  posCart = [];
  posDraftOrderId = '';
  tableQuery = '';
  selectedProductIds.clear();
  const prevBranchId = activeBranch?.id;
  if (!activateAssignedBranch(user)) {
    state.currentUserId = '';
    renderAuthGate('This account has no active assigned branch. Ask an administrator to assign it to an active branch.');
    return;
  }
  const activeWs = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : targetWsId;
  if (activeBranch?.id && activeBranch.id !== prevBranchId) {
    if (typeof setActiveBranchId === 'function') {
      setActiveBranchId(activeBranch.id, activeWs);
    }
    if (navigator.onLine !== false) {
      hydrateActiveBranchFromCloud(activeBranch.id);
    }
  }
  setSavedAuthSession({
    id: user.id,
    passwordHash: user.passwordHash,
    workspaceId: activeWs
  });
  // Ensure this account is indexed in global directory for seamless cross-device login
  if (!dirRecord && navigator.onLine !== false && typeof registerAccountInDirectory === 'function') {
    registerAccountInDirectory(user, activeWs, state.companyName).catch(() => {});
  }
  snapshotCurrentBranch();
  persistState(state, activeWs);
  authErrorMessage = '';
  page = 'home';
  history.replaceState({ erpPage: 'home' }, '', '#home');
  document.getElementById('auth-gate').hidden = true;
  document.querySelector('.app-shell').hidden = false;
  clearScreenLock();
  startAutoLockWatcher();
  seedProductStockSnapshot();
  render();
  lastLaunchNoticeBriefingSig = '';
  setTimeout(() => maybeShowLaunchNoticeBoard('login'), 220);
}

function logout() {
  document.getElementById('platform-suspended-overlay')?.remove();
  stopAutoLockWatcher();
  clearScreenLock();
  clearLiveNotifications();
  lastKnownProductStockMap = null;
  clearSavedAuthSession();
  safeSessionRemove(LAST_ACTIVITY_KEY);
  state.currentUserId = '';
  state.posCart = [];
  posCart = [];
  posDraftOrderId = '';
  tableQuery = '';
  selectedProductIds.clear();
  page = 'home';
  persistState(state);
  document.getElementById('app-modal')?.close();
  renderAuthGate();
}

// =========================================================
// Automatic Inactivity Lock Timer (Default: 20 minutes)
// Persists lock across refresh and handles mobile sleep/wake
// =========================================================
let screenLocked = false;
let screenLockReason = 'inactivity';
let lastActivityAt = Date.now();
let lastActivityPersistAt = 0;
let autoLockIntervalId = null;
let autoLockListenersAttached = false;

function getAutoLockMinutes() {
  const raw = state?.autoLockMinutes;
  if (raw === 0) return 0;
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 0) return num;
  return DEFAULT_AUTO_LOCK_MINUTES;
}

function isScreenLocked() {
  return Boolean(screenLocked);
}

function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function hideAutoLockWarning() {
  const banner = document.getElementById('auto-lock-warning');
  if (banner) {
    banner.hidden = true;
    banner.textContent = '';
  }
}

function updateLockCountdownUI(remainingMs = null) {
  const btn = document.getElementById('lock-session-button');
  const label = document.getElementById('footer-lock-countdown');
  if (!btn || !label) return;
  const mins = getAutoLockMinutes();
  if (mins <= 0) {
    label.textContent = 'Lock';
    btn.classList.remove('is-warning');
    btn.title = 'Auto-lock disabled (click to lock screen now)';
    return;
  }
  const ms = remainingMs !== null ? remainingMs : Math.max(0, mins * 60 * 1000 - (Date.now() - lastActivityAt));
  label.textContent = formatCountdown(ms);
  const isWarning = ms <= 60000 && ms > 0;
  btn.classList.toggle('is-warning', isWarning);
  btn.title = `Auto-locks in ${formatCountdown(ms)} of inactivity (click to lock now)`;
}

function recordUserActivity() {
  if (screenLocked || !state?.currentUserId) return;
  const now = Date.now();
  if (now - lastActivityPersistAt < 1000) return; // Throttle to once per second
  lastActivityAt = now;
  lastActivityPersistAt = now;
  safeSessionSet(LAST_ACTIVITY_KEY, String(now));
  hideAutoLockWarning();
  updateLockCountdownUI(getAutoLockMinutes() * 60 * 1000);
}

function renderScreenLockOverlay(errorMsg = '') {
  const overlay = document.getElementById('screen-lock-overlay');
  if (!overlay) return;
  const user = currentWorkspaceUser();
  const displayName = user?.name || 'Administrator';
  const roleLabel = isAdministratorUser(user) ? 'Owner / Administrator' : (user?.role || 'User');
  const identifier = user?.email || user?.username || '';
  const mins = getAutoLockMinutes();
  const reasonText = screenLockReason === 'manual'
    ? 'Screen locked manually to protect your workspace.'
    : `Session automatically locked after ${mins || DEFAULT_AUTO_LOCK_MINUTES} minutes of inactivity.`;

  overlay.innerHTML = `
    <div class="screen-lock-card" role="dialog" aria-modal="true" aria-labelledby="screen-lock-title">
      <div class="screen-lock-head">
        <div class="screen-lock-badge" aria-hidden="true">🔒</div>
        <h2 id="screen-lock-title">Session Locked</h2>
        <p>${esc(reasonText)}<br><strong>${esc(state.companyName || 'My Company')}</strong> · ${esc(state.branch || 'Main branch')}</p>
      </div>
      <div class="screen-lock-user">
        <span class="screen-lock-avatar">${esc(shortName(displayName))}</span>
        <div class="screen-lock-user-meta">
          <strong>${esc(displayName)}</strong>
          <small>${esc(roleLabel)}${identifier ? ` · ${esc(identifier)}` : ''}</small>
        </div>
      </div>
      ${errorMsg ? `<div class="screen-lock-error" role="alert">${esc(errorMsg)}</div>` : ''}
      <form class="screen-lock-form" id="screen-lock-form" autocomplete="off">
        <div class="field">
          <label for="unlock-password">Enter your password to unlock</label>
          <div class="input-wrap">
            <input id="unlock-password" name="unlock-password" type="password" placeholder="Enter password" required autofocus>
            <button type="button" class="pwd-visibility-toggle" aria-label="Show password" title="Show password">👁</button>
          </div>
        </div>
        <div class="screen-lock-actions">
          <button type="submit" class="button primary">🔓 Unlock Session</button>
          <button type="button" class="button" data-action="unlock-switch-account">Switch Account / Sign Out</button>
        </div>
      </form>
    </div>
  `;
  overlay.hidden = false;
  if (typeof window.TideI18n?.applyDomTranslations === 'function') {
    window.TideI18n.applyDomTranslations(overlay);
  }
  setTimeout(() => document.getElementById('unlock-password')?.focus(), 40);
}

function lockScreen(reason = 'inactivity') {
  if (!state?.currentUserId) return;
  screenLocked = true;
  screenLockReason = reason;
  safeSessionSet(LOCK_STATE_KEY, JSON.stringify({
    locked: true,
    reason,
    lockedAt: Date.now(),
    userId: state.currentUserId
  }));
  hideAutoLockWarning();
  document.getElementById('app-modal')?.close();
  document.querySelector('.notifications-popover')?.remove();
  document.querySelector('.branch-popover')?.remove();
  clearLiveNotifications();
  const shell = document.querySelector('.app-shell');
  if (shell) {
    shell.classList.add('is-locked');
    shell.setAttribute('aria-hidden', 'true');
  }
  renderScreenLockOverlay();
}

function clearScreenLock() {
  screenLocked = false;
  safeSessionRemove(LOCK_STATE_KEY);
  hideAutoLockWarning();
  const overlay = document.getElementById('screen-lock-overlay');
  if (overlay) {
    overlay.hidden = true;
    overlay.innerHTML = '';
  }
  const shell = document.querySelector('.app-shell');
  if (shell) {
    shell.classList.remove('is-locked');
    shell.removeAttribute('aria-hidden');
  }
}

async function handleUnlockSubmit(form) {
  const password = String(form.elements['unlock-password']?.value || '');
  const user = currentWorkspaceUser();
  if (!user || !user.id) {
    clearScreenLock();
    logout();
    return;
  }
  let valid = false;
  try {
    valid = Boolean(user.status !== 'Inactive' && await verifyUserPassword(user, password));
  } catch (err) {
    renderScreenLockOverlay(err.message || 'Could not verify password.');
    return;
  }
  if (!valid) {
    renderScreenLockOverlay('Incorrect password. Please try again.');
    return;
  }
  clearScreenLock();
  lastActivityAt = Date.now();
  lastActivityPersistAt = lastActivityAt;
  safeSessionSet(LAST_ACTIVITY_KEY, String(lastActivityAt));
  updateLockCountdownUI();
  toast('🔓 Session unlocked');
}

function tickAutoLockTimer() {
  if (!state?.currentUserId || screenLocked) return;
  const mins = getAutoLockMinutes();
  if (mins <= 0) {
    hideAutoLockWarning();
    updateLockCountdownUI();
    return;
  }
  const timeoutMs = mins * 60 * 1000;
  const elapsed = Date.now() - lastActivityAt;
  const remaining = timeoutMs - elapsed;

  if (remaining <= 0) {
    lockScreen('inactivity');
    return;
  }

  updateLockCountdownUI(remaining);

  const banner = document.getElementById('auto-lock-warning');
  if (banner) {
    if (remaining <= 60000) {
      const secs = Math.max(1, Math.ceil(remaining / 1000));
      banner.textContent = `⏳ Auto-locking in ${secs}s due to inactivity — tap or press any key to stay active`;
      banner.hidden = false;
    } else if (!banner.hidden) {
      banner.hidden = true;
    }
  }
}

function startAutoLockWatcher(preserveStoredTimestamp = false) {
  if (!preserveStoredTimestamp) {
    lastActivityAt = Date.now();
    lastActivityPersistAt = lastActivityAt;
    safeSessionSet(LAST_ACTIVITY_KEY, String(lastActivityAt));
  } else {
    const stored = Number(safeSessionGet(LAST_ACTIVITY_KEY) || 0);
    lastActivityAt = stored > 0 ? stored : Date.now();
  }

  if (!autoLockListenersAttached) {
    autoLockListenersAttached = true;
    const events = ['pointerdown', 'mousedown', 'keydown', 'touchstart', 'scroll', 'input'];
    events.forEach(ev => window.addEventListener(ev, recordUserActivity, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        tickAutoLockTimer();
      }
    });
    window.addEventListener('focus', tickAutoLockTimer);
  }

  if (autoLockIntervalId) clearInterval(autoLockIntervalId);
  autoLockIntervalId = setInterval(tickAutoLockTimer, 1000);
  tickAutoLockTimer();
}

function stopAutoLockWatcher() {
  if (autoLockIntervalId) {
    clearInterval(autoLockIntervalId);
    autoLockIntervalId = null;
  }
  hideAutoLockWarning();
}

function shortName(name = '') {
  return name.split(' ').slice(0, 2).map(p => p[0] || '').join('').toUpperCase();
}

function statusClass(value) {
  return String(value).toLowerCase().replace(/\s/g, '-');
}

function idFor(prefix, list = []) {
  const branchCode = (activeBranch?.id || 'BR-MAIN').replace(/[^A-Za-z0-9]/g, '').slice(-6);
  return `${prefix}-${branchCode}-${String(Date.now()).slice(-6)}${String(list.length + 1).padStart(2, '0')}`;
}

function toast(message) {
  let region = document.getElementById('toast-region');
  const modal = document.getElementById('app-modal');
  if (modal?.open && !region?.showPopover) {
    let modalRegion = modal.querySelector('.toast-region');
    if (!modalRegion) {
      modalRegion = document.createElement('div');
      modalRegion.className = 'toast-region';
      modal.append(modalRegion);
    }
    region = modalRegion;
  }
  if (!region) return;
  try {
    if (region.showPopover) {
      if (region.matches(':popover-open')) region.hidePopover();
      region.showPopover();
    }
  } catch { }
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  region.append(el);
  setTimeout(() => {
    el.remove();
    try {
      if (region.children.length === 0 && region.hidePopover) {
        region.hidePopover();
      }
    } catch { }
  }, 3200);
}

function currentWorkspaceUser() {
  if (state.currentUserId) {
    const user = (state.users || []).find(u => u.id === state.currentUserId && u.status !== 'Inactive');
    if (user) return user;
  }
  return { id: '', name: 'Guest', role: 'Guest', modules: [], permissions: {}, status: 'Inactive' };
}

function isWorkspaceAdministrator() {
  return isAdministratorUser(currentWorkspaceUser());
}

function userCanManageAllBranches() {
  return isWorkspaceAdministrator() || userHasPermission('branches', 'open') || userHasPermission('branches', 'manage');
}

function canSwitchBranches() {
  if (isWorkspaceAdministrator()) return true;
  if (userCanManageAllBranches()) return true;
  if (canViewPage('branches')) return true;
  return accessibleBranches().length > 1;
}

function accessibleBranches() {
  if (userCanManageAllBranches()) return state.branches.filter(b => b.status !== 'Inactive');
  const assigned = state.branches.find(b => b.id === currentWorkspaceUser().branchId && b.status !== 'Inactive');
  return assigned ? [assigned] : [];
}

function activateAssignedBranch(user = currentWorkspaceUser()) {
  if (isAdministratorUser(user)) return true;
  const branch = state.branches.find(item => item.id === user?.branchId && item.status !== 'Inactive');
  if (!branch) return false;
  if (activeBranch?.id !== branch.id) {
    snapshotCurrentBranch();
    activeBranch = branch;
    const saved = state.branchData?.[branch.id] || {};
    branchCollections.forEach(key => {
      state[key] = structuredClone(saved[key] !== undefined ? saved[key] : (key === 'stocktakeDraft' ? null : []));
    });
    if (typeof setActiveBranchId === 'function') {
      setActiveBranchId(branch.id);
    }
  }
  state.activeBranchId = branch.id;
  state.branch = branch.name;
  return true;
}

function snapshotCurrentBranch() {
  if (!activeBranch) return;
  const data = {};
  branchCollections.forEach(k => {
    data[k] = structuredClone(state[k] !== undefined ? state[k] : (k === 'stocktakeDraft' ? null : []));
  });
  if (!state.branchData) state.branchData = {};
  state.branchData[activeBranch.id] = data;
}

function getActiveWorkspaceTemplate(companyName = '') {
  const wsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
  return wsId === 'ws_primary'
    ? initialState
    : createBlankWorkspaceState({ companyName: companyName || state?.companyName || 'My Company' });
}

const OFFLINE_DIRTY_PREFIX = 'tide-erp-offline-dirty:';
const OFFLINE_PRODUCTS_PREFIX = 'tide-erp-offline-products:';

function offlineScopeKey() {
  const wsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
  const brId = activeBranch?.id || state?.activeBranchId || 'BR-MAIN';
  return `${wsId}::${brId}`;
}
function markOfflineDirty() {
  safeStorageSet(`${OFFLINE_DIRTY_PREFIX}${offlineScopeKey()}`, String(Date.now()));
}
function hasOfflineDirty() {
  return Boolean(safeStorageGet(`${OFFLINE_DIRTY_PREFIX}${offlineScopeKey()}`));
}
function clearOfflineDirty() {
  safeStorageRemove(`${OFFLINE_DIRTY_PREFIX}${offlineScopeKey()}`);
}
function getOfflineProductIds() {
  try {
    const arr = JSON.parse(safeStorageGet(`${OFFLINE_PRODUCTS_PREFIX}${offlineScopeKey()}`) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}
function queueOfflineProductIds(ids) {
  const list = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);
  if (!list.length) return;
  const set = new Set(getOfflineProductIds());
  list.forEach(id => set.add(String(id)));
  safeStorageSet(`${OFFLINE_PRODUCTS_PREFIX}${offlineScopeKey()}`, JSON.stringify(Array.from(set)));
}
function clearOfflineProductIds() {
  safeStorageRemove(`${OFFLINE_PRODUCTS_PREFIX}${offlineScopeKey()}`);
}

let firebaseSdkLoadPromise = null;
function ensureFirebaseSdkLoaded() {
  if (typeof window !== 'undefined' && window.firebase) return Promise.resolve(true);
  if (navigator.onLine === false) return Promise.resolve(false);
  if (firebaseSdkLoadPromise) return firebaseSdkLoadPromise;
  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => resolve(true);
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
  firebaseSdkLoadPromise = (async () => {
    try {
      await loadScript('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
      await loadScript('https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js');
      return Boolean(window.firebase);
    } catch (err) {
      console.warn('Could not load Firebase SDK on reconnect:', err);
      return false;
    } finally {
      firebaseSdkLoadPromise = null;
    }
  })();
  return firebaseSdkLoadPromise;
}

let offlineFlushInFlight = null;
async function flushOfflineChangesToCloud() {
  if (navigator.onLine === false) return false;
  const dirty = hasOfflineDirty();
  const pendingProdIds = getOfflineProductIds();
  const pendingSales = Array.isArray(state?.queue) && state.queue.length > 0;
  if (!dirty && !pendingProdIds.length && !pendingSales) return false;
  if (offlineFlushInFlight) return offlineFlushInFlight;

  offlineFlushInFlight = (async () => {
    try {
      const sdkReady = await ensureFirebaseSdkLoaded();
      if (!sdkReady) return false;

      const wsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
      const brId = activeBranch?.id || state?.activeBranchId || 'BR-MAIN';
      if (typeof window.TideFirebase?.initFirebase === 'function') {
        await window.TideFirebase.initFirebase();
        window.TideFirebase.setWorkspace?.(wsId);
        window.TideFirebase.setBranch?.(brId);
      }

      // 1. Push any queued product mutations (e.g., offline POS stock deductions, edits, new items)
      if (pendingProdIds.length && typeof window.TideFirebase?.batchSyncProducts === 'function') {
        const idSet = new Set(pendingProdIds.map(String));
        const toSync = (state.products || []).filter(p => p && idSet.has(String(p.id)));
        if (toSync.length) {
          await window.TideFirebase.batchSyncProducts(toSync);
        }
        clearOfflineProductIds();
      }

      // 2. Push modular ERP state BEFORE pulling cloud state so offline sales/edits are never overwritten
      let pushedOk = true;
      if ((dirty || pendingSales) && typeof pushStateToCloud === 'function') {
        snapshotCurrentBranch();
        pushedOk = await pushStateToCloud(state, true, true);
      }

      if (pushedOk) {
        clearOfflineDirty();
        if (Array.isArray(state.queue) && state.queue.length > 0) {
          state.queue = [];
          await persistState(state, wsId);
        }
        updateConnection();
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Offline flush deferred until stable connection:', err);
      return false;
    } finally {
      offlineFlushInFlight = null;
    }
  })();

  return offlineFlushInFlight;
}

function syncProductToCloud(product) {
  if (!product || !product.id) return;
  if (navigator.onLine === false || !window.firebase) {
    queueOfflineProductIds([product.id]);
    markOfflineDirty();
    return;
  }
  if (typeof window.TideFirebase?.saveProduct === 'function') {
    Promise.resolve(window.TideFirebase.saveProduct(product)).catch(() => {
      queueOfflineProductIds([product.id]);
      markOfflineDirty();
    });
  }
}

function syncProductsBatchToCloud(products) {
  if (!Array.isArray(products) || !products.length) return;
  const unique = [];
  const seen = new Set();
  for (const p of products) {
    if (!p || !p.id || seen.has(p.id)) continue;
    seen.add(p.id);
    unique.push(p);
  }
  if (!unique.length) return;
  if (navigator.onLine === false || !window.firebase) {
    queueOfflineProductIds(unique.map(p => p.id));
    markOfflineDirty();
    return;
  }
  if (typeof window.TideFirebase?.batchSyncProducts === 'function') {
    Promise.resolve(window.TideFirebase.batchSyncProducts(unique)).catch(() => {
      queueOfflineProductIds(unique.map(p => p.id));
      markOfflineDirty();
    });
  }
}

function saveState() {
  snapshotCurrentBranch();
  persistState(state);
  const offlineNow = navigator.onLine === false;
  const notHydrated = typeof isCloudHydrated === 'function' && !isCloudHydrated();
  if (offlineNow || notHydrated) {
    markOfflineDirty();
  } else if (typeof pushStateToCloud === 'function') {
    pushStateToCloud(state);
  }
  updateConnection();
}

function updateConnection() {
  const offline = navigator.onLine === false;
  const pendingCount = Array.isArray(state?.queue) ? state.queue.length : 0;
  const dirtyOffline = hasOfflineDirty() || getOfflineProductIds().length > 0;
  const dot = document.getElementById('connection-dot');
  const label = document.getElementById('connection-label');
  if (dot) dot.classList.toggle('offline', offline || pendingCount > 0 || dirtyOffline);
  if (label) {
    if (offline) {
      label.textContent = pendingCount
        ? `Offline · ${pendingCount} sale${pendingCount === 1 ? '' : 's'} queued`
        : 'Offline mode · Saved locally';
    } else if (pendingCount > 0) {
      label.textContent = `${pendingCount} offline sale${pendingCount === 1 ? '' : 's'} syncing…`;
    } else if (dirtyOffline) {
      label.textContent = 'Syncing offline changes…';
    } else {
      label.textContent = 'Saved in IndexedDB';
    }
  }
  if (offline && typeof updateCloudStatusUI === 'function') {
    updateCloudStatusUI('offline');
  }
  const count = document.getElementById('order-count');
  if (count) count.textContent = state.orders.filter(o => o.status === 'Draft' || o.status === 'Final').length;
}

const BRAND_COLORS_KEY = 'tide-erp-brand-colors';
const DEFAULT_BRAND_COLORS = { primary: '#0a1e36', secondary: '#ff6a00', canvas: '#f4f7fa', chart: '#087f9d' };

const THEME_COLOR_PRESETS = [
  { id: 'tide-classic', name: 'Tide Classic', primary: '#0a1e36', secondary: '#ff6a00', canvas: '#f4f7fa', chart: '#087f9d' },
  { id: 'pharmacy-emerald', name: 'Pharmacy Emerald', primary: '#0b3b2c', secondary: '#10b981', canvas: '#f2faf6', chart: '#059669' },
  { id: 'ocean-cobalt', name: 'Ocean Cobalt', primary: '#0f2952', secondary: '#0284c7', canvas: '#f2f7fc', chart: '#0ea5e9' },
  { id: 'clinical-teal', name: 'Clinical Teal', primary: '#0a323b', secondary: '#06b6d4', canvas: '#f1f9fa', chart: '#0891b2' },
  { id: 'royal-amethyst', name: 'Royal Amethyst', primary: '#1e1b4b', secondary: '#7c3aed', canvas: '#f6f4fc', chart: '#8b5cf6' },
  { id: 'sunset-crimson', name: 'Sunset Crimson', primary: '#450a1a', secondary: '#e11d48', canvas: '#fdf4f5', chart: '#f43f5e' },
  { id: 'obsidian-gold', name: 'Obsidian Gold', primary: '#18181b', secondary: '#d97706', canvas: '#faf8f3', chart: '#b45309' },
  { id: 'savannah-terracotta', name: 'Savannah Clay', primary: '#3b1d14', secondary: '#ea580c', canvas: '#fbf6f2', chart: '#c2410c' },
  { id: 'nordic-slate', name: 'Nordic Slate', primary: '#1e293b', secondary: '#4f46e5', canvas: '#f5f7fb', chart: '#3b82f6' },
  { id: 'ruby-rose', name: 'Ruby & Rose', primary: '#3b0724', secondary: '#db2777', canvas: '#fcf3f8', chart: '#ec4899' },
  { id: 'olive-botanical', name: 'Olive Botanical', primary: '#1f3319', secondary: '#65a30d', canvas: '#f6f9f2', chart: '#4d7c0f' },
  { id: 'midnight-mono', name: 'Midnight Steel', primary: '#0f172a', secondary: '#0e7490', canvas: '#f4f6f8', chart: '#334155' }
];

function clampByte(n) { return Math.max(0, Math.min(255, Math.round(n))); }
function parseHex(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
}
function normalizeHex(hex, fallback) {
  const clean = String(hex || '').trim().replace(/^#?/, '#');
  return parseHex(clean) ? clean.toLowerCase() : fallback;
}
function adjustHex(hex, delta) {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  return '#' + rgb.map(v => clampByte(v + delta).toString(16).padStart(2, '0')).join('');
}
function hexToRgba(hex, alpha) {
  const rgb = parseHex(hex);
  if (!rgb) return `rgba(255, 106, 0, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function readBrandColorInputs() {
  const get = (id, key) => normalizeHex(
    document.getElementById(id)?.value,
    state?.themeColors?.[key] || DEFAULT_BRAND_COLORS[key]
  );
  return {
    primary: get('setting-primary-color', 'primary'),
    secondary: get('setting-secondary-color', 'secondary'),
    canvas: get('setting-canvas-color', 'canvas'),
    chart: get('setting-chart-color', 'chart')
  };
}

function syncBrandColorControlsUI(colors) {
  const map = [
    ['primary', 'setting-primary-color', 'setting-primary-hex'],
    ['secondary', 'setting-secondary-color', 'setting-secondary-hex'],
    ['canvas', 'setting-canvas-color', 'setting-canvas-hex'],
    ['chart', 'setting-chart-color', 'setting-chart-hex']
  ];
  for (const [key, colorId, hexId] of map) {
    const val = normalizeHex(colors[key], DEFAULT_BRAND_COLORS[key]);
    const colorEl = document.getElementById(colorId);
    const hexEl = document.getElementById(hexId);
    if (colorEl && colorEl.value.toLowerCase() !== val) colorEl.value = val;
    if (hexEl && document.activeElement !== hexEl) hexEl.value = val.toUpperCase();
  }
  const preview = document.getElementById('theme-live-preview');
  if (preview) {
    preview.style.setProperty('--pv-primary', colors.primary);
    preview.style.setProperty('--pv-secondary', colors.secondary);
    preview.style.setProperty('--pv-canvas', colors.canvas);
    preview.style.setProperty('--pv-chart', colors.chart);
  }
  document.querySelectorAll('.theme-preset-card').forEach(card => {
    const match = card.dataset.primary === colors.primary
      && card.dataset.secondary === colors.secondary
      && card.dataset.canvas === colors.canvas
      && card.dataset.chart === colors.chart;
    card.classList.toggle('active', match);
  });
}

function applyBrandColors(primaryHex, secondaryHex, cacheLocally = true, extra = {}) {
  const primary = normalizeHex(primaryHex, state?.themeColors?.primary || DEFAULT_BRAND_COLORS.primary);
  const secondary = normalizeHex(secondaryHex, state?.themeColors?.secondary || DEFAULT_BRAND_COLORS.secondary);
  const canvas = normalizeHex(extra?.canvas, state?.themeColors?.canvas || DEFAULT_BRAND_COLORS.canvas);
  const chart = normalizeHex(extra?.chart, state?.themeColors?.chart || DEFAULT_BRAND_COLORS.chart);
  const root = document.documentElement;
  const isDark = root.dataset.theme === 'dark';

  root.style.setProperty('--brand-primary', primary);
  root.style.setProperty('--brand-primary-deep', adjustHex(primary, -18));
  root.style.setProperty('--brand-primary-surface', adjustHex(primary, 14));
  root.style.setProperty('--brand-primary-hover', adjustHex(primary, 28));

  root.style.setProperty('--brand-secondary', secondary);
  root.style.setProperty('--brand-secondary-dark', adjustHex(secondary, -24));
  root.style.setProperty('--brand-secondary-soft', hexToRgba(secondary, isDark ? 0.2 : 0.13));
  root.style.setProperty('--brand-secondary-glow', hexToRgba(secondary, 0.36));

  root.style.setProperty('--brand-canvas', canvas);
  root.style.setProperty('--brand-chart', chart);
  root.style.setProperty('--brand-chart-light', adjustHex(chart, 24));
  root.style.setProperty('--brand-chart-peak', adjustHex(chart, 42));

  root.style.setProperty('--orange', secondary);
  root.style.setProperty('--orange-dark', adjustHex(secondary, -24));
  root.style.setProperty('--orange-glow', hexToRgba(secondary, 0.35));
  root.style.setProperty('--amber', secondary);
  root.style.setProperty('--ocean', primary);
  root.style.setProperty('--ocean-dark', adjustHex(primary, -18));

  if (!isDark) {
    root.style.setProperty('--navy', primary);
    root.style.setProperty('--ink', primary);
  } else {
    root.style.removeProperty('--navy');
    root.style.removeProperty('--ink');
  }

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', primary);
  if (cacheLocally) {
    safeStorageSet(BRAND_COLORS_KEY, JSON.stringify({ primary, secondary, canvas, chart }));
  }
}

function applyTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const button = document.getElementById('theme-toggle');
  if (button) {
    button.textContent = dark ? '☀' : '☾';
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  safeStorageSet(THEME_KEY, dark ? 'dark' : 'light');
  applyBrandColors(state?.themeColors?.primary, state?.themeColors?.secondary, false);
}

// =========================================================
// Web Audio Notification Sound Engine (Out-of-Stock & Expired)
// Zero external audio files — works 100% offline & on mobile
// =========================================================
let sharedAudioCtx = null;
let lastProductAlertSignature = '';
let lastProductAlertSoundMs = 0;

function getNotificationSoundConfig() {
  const cfg = state?.notificationSound || {};
  return {
    enabled: cfg.enabled !== false,
    tone: cfg.tone || 'chime',
    volume: Number.isFinite(Number(cfg.volume)) ? Math.max(0.1, Math.min(1, Number(cfg.volume))) : 0.65,
    onOutOfStock: cfg.onOutOfStock !== false,
    onExpired: cfg.onExpired !== false,
    onNewNotice: cfg.onNewNotice !== false
  };
}

function getNotificationSettings() {
  const s = state?.notificationSettings || {};
  return {
    enabled: s.enabled !== false,
    launchNotices: s.launchNotices !== false,
    notices: s.notices !== false,
    lowStock: s.lowStock !== false,
    expiry: s.expiry !== false,
    duePayments: s.duePayments !== false,
    purchases: s.purchases !== false,
    deliveryIssues: s.deliveryIssues !== false,
    syncFailures: s.syncFailures !== false,
    desktopPush: Boolean(s.desktopPush)
  };
}

const READ_NOTICES_KEY_PREFIX = 'tide-erp-read-notices:';
const DISMISSED_ALERTS_KEY_PREFIX = 'tide-erp-dismissed-alerts:';
let lastLaunchNoticeBriefingSig = '';
let lastSeenPublishedNoticeIds = new Set();

function notificationUserScope() {
  const wsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
  const uid = state?.currentUserId || 'anon';
  return `${wsId}::${uid}`;
}

function getNoticeVersionStamp(notice) {
  if (!notice) return '';
  return String(notice.updatedAt || notice.publishedAt || notice.createdAt || 'v1');
}

function getReadNoticesMap() {
  try {
    const obj = JSON.parse(safeStorageGet(`${READ_NOTICES_KEY_PREFIX}${notificationUserScope()}`) || '{}');
    return obj && typeof obj === 'object' ? obj : {};
  } catch { return {}; }
}

function saveReadNoticesMap(map) {
  safeStorageSet(`${READ_NOTICES_KEY_PREFIX}${notificationUserScope()}`, JSON.stringify(map || {}));
}

function isNoticeUnreadForUser(notice) {
  if (!notice || !notice.id || notice.status !== 'Published') return false;
  const map = getReadNoticesMap();
  return map[notice.id] !== getNoticeVersionStamp(notice);
}

function markNoticeReadForUser(noticeId) {
  const notice = (state.notices || []).find(n => n && n.id === noticeId);
  if (!notice) return;
  const map = getReadNoticesMap();
  map[notice.id] = getNoticeVersionStamp(notice);
  saveReadNoticesMap(map);
}

function markAllPublishedNoticesRead() {
  const map = getReadNoticesMap();
  const published = (state.notices || []).filter(n => n && n.status === 'Published' && n.id);
  published.forEach(n => { map[n.id] = getNoticeVersionStamp(n); });
  saveReadNoticesMap(map);
}

function getSortedPublishedNotices() {
  const priorityRank = { urgent: 3, important: 2, general: 1 };
  return (state.notices || [])
    .filter(n => n && n.status === 'Published')
    .sort((a, b) =>
      (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
      || (priorityRank[(b.priority || 'general').toLowerCase()] || 1) - (priorityRank[(a.priority || 'general').toLowerCase()] || 1)
      || String(b.publishedAt || b.createdAt || '').localeCompare(String(a.publishedAt || a.createdAt || ''))
    );
}

function getUnreadPublishedNotices() {
  return getSortedPublishedNotices().filter(n => isNoticeUnreadForUser(n));
}

function getDismissedAlertsMap() {
  try {
    const obj = JSON.parse(safeStorageGet(`${DISMISSED_ALERTS_KEY_PREFIX}${notificationUserScope()}`) || '{}');
    return obj && typeof obj === 'object' ? obj : {};
  } catch { return {}; }
}

function dismissAlertForUser(alertKey, signature) {
  if (!alertKey) return;
  const map = getDismissedAlertsMap();
  map[alertKey] = String(signature || '1');
  safeStorageSet(`${DISMISSED_ALERTS_KEY_PREFIX}${notificationUserScope()}`, JSON.stringify(map));
}

function markAllNotificationsRead() {
  markAllPublishedNoticesRead();
  const all = notificationItems(true);
  const map = getDismissedAlertsMap();
  all.forEach(item => {
    if (item.category === 'alert' && item.id) {
      map[item.id] = String(item.sig || '1');
    }
  });
  safeStorageSet(`${DISMISSED_ALERTS_KEY_PREFIX}${notificationUserScope()}`, JSON.stringify(map));
  refreshNotificationIndicator();
}

function sendBrowserNotification(title, body, tag = 'tide-erp') {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission !== 'granted') return false;
    if (!getNotificationSettings().desktopPush) return false;
    const notif = new Notification(title, {
      body: String(body || '').slice(0, 180),
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag,
      renotify: true
    });
    notif.onclick = () => {
      try { window.focus(); } catch {}
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

async function requestDesktopNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    toast('Desktop browser notifications are not supported on this browser');
    return false;
  }
  if (Notification.permission === 'denied') {
    toast('Notifications are blocked in your browser site settings — allow them in the address bar lock icon');
    return false;
  }
  try {
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm === 'granted') {
      state.notificationSettings = { ...getNotificationSettings(), desktopPush: true };
      saveState();
      sendBrowserNotification('Tide ERP Notifications Active', 'You will now receive real-time alerts for Notice Board updates and critical stock warnings.', 'tide-erp-enabled');
      toast('🔔 Desktop notifications enabled');
      return true;
    }
    toast('Desktop notifications were not enabled');
    return false;
  } catch {
    toast('Could not request browser notification permission');
    return false;
  }
}

function formatNoticeShortTime(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-TZ', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
      timeZone: 'Africa/Dar_es_Salaam'
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
}

function openLaunchNoticeBoardModal(noticesOverride = null, isManualOpen = false) {
  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (!modal || !form || !state?.currentUserId) return false;
  if (!isManualOpen && (isScreenLocked() || modal.open)) return false;

  const isAdmin = isWorkspaceAdministrator();
  const unreadNotices = Array.isArray(noticesOverride) ? noticesOverride : getUnreadPublishedNotices();
  const pendingNotices = isAdmin ? (state.notices || []).filter(n => n && n.status === 'Pending') : [];
  if (!isManualOpen && unreadNotices.length === 0 && pendingNotices.length === 0) return false;

  const displayNotices = unreadNotices.length ? unreadNotices : getSortedPublishedNotices().slice(0, 5);
  const cardsHtml = displayNotices.length
    ? displayNotices.map(n => {
        const prio = (n.priority || 'General').toLowerCase();
        const unread = isNoticeUnreadForUser(n);
        return `
          <article class="launch-notice-item ${n.pinned ? 'is-pinned' : ''} ${prio === 'urgent' ? 'is-urgent' : ''}" data-launch-notice-id="${esc(n.id)}">
            <div class="launch-notice-top">
              <div class="launch-notice-title">
                ${n.pinned ? '<span title="Pinned">📌</span>' : ''}
                <strong>${esc(n.title)}</strong>
                <span class="notice-priority-pill priority-${esc(prio)}">${esc(n.priority || 'General')}</span>
                ${unread ? '<span class="notice-unread-dot" title="New / Unread">NEW</span>' : ''}
              </div>
              ${unread ? `<button type="button" class="button small" data-launch-mark-read="${esc(n.id)}">✓ Read</button>` : ''}
            </div>
            <p class="launch-notice-body">${esc(n.message)}</p>
            <div class="launch-notice-meta">
              <span>${esc(n.authorName || 'Administrator')} (${esc(n.authorRole || 'Staff')})</span>
              <span>${esc(formatNoticeShortTime(n.publishedAt || n.createdAt))}</span>
            </div>
          </article>
        `;
      }).join('')
    : '<div class="notification-empty"><span>📢</span><p>No published announcements yet.</p></div>';

  form.innerHTML = `
    <div class="launch-notice-modal">
      <div class="launch-notice-head">
        <div class="launch-notice-head-copy">
          <span class="launch-notice-badge-ico" aria-hidden="true">📢</span>
          <div>
            <h2>Team Notice Board</h2>
            <p>${unreadNotices.length ? `${unreadNotices.length} new announcement${unreadNotices.length === 1 ? '' : 's'} for you` : 'Latest team announcements'}${pendingNotices.length ? ` · ⏳ ${pendingNotices.length} awaiting approval` : ''}</p>
          </div>
        </div>
        <button type="button" class="button small" data-launch-action="close" aria-label="Close">✕</button>
      </div>
      ${pendingNotices.length ? `
        <div class="launch-notice-pending-banner">
          <span>⏳ <strong>${pendingNotices.length}</strong> staff notice${pendingNotices.length === 1 ? '' : 's'} waiting for your approval</span>
          <button type="button" class="button small primary" data-launch-action="goto-board">Review Now</button>
        </div>
      ` : ''}
      <div class="launch-notice-list">${cardsHtml}</div>
      <div class="launch-notice-footer">
        <button type="button" class="button small" data-launch-action="remind-later">Remind me next launch</button>
        <div class="launch-notice-footer-right">
          <button type="button" class="button small" data-launch-action="goto-board">Open Notice Board</button>
          ${unreadNotices.length ? `<button type="button" class="button primary" data-launch-action="mark-all-read">✓ Mark all as read</button>` : `<button type="button" class="button primary" data-launch-action="close">Continue</button>`}
        </div>
      </div>
    </div>
  `;
  delete form.dataset.dialogKind;

  form.querySelectorAll('[data-launch-mark-read]').forEach(btn => {
    btn.addEventListener('click', () => {
      const nid = btn.dataset.launchMarkRead;
      markNoticeReadForUser(nid);
      btn.closest('.launch-notice-item')?.classList.add('is-acknowledged');
      btn.remove();
      refreshNotificationIndicator();
      if (page === 'dashboard') render();
    });
  });

  form.querySelectorAll('[data-launch-action="close"], [data-launch-action="remind-later"]').forEach(btn => {
    btn.addEventListener('click', () => modal.close());
  });

  form.querySelectorAll('[data-launch-action="goto-board"]').forEach(btn => {
    btn.addEventListener('click', () => {
      modal.close();
      setPage('dashboard');
      setTimeout(() => document.querySelector('.notice-board-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    });
  });

  form.querySelector('[data-launch-action="mark-all-read"]')?.addEventListener('click', () => {
    markAllPublishedNoticesRead();
    modal.close();
    refreshNotificationIndicator();
    if (page === 'dashboard') render();
    toast('✓ All Notice Board announcements marked as read');
  });

  if (typeof window.TideI18n?.applyDomTranslations === 'function') {
    window.TideI18n.applyDomTranslations(form);
  }
  modal.showModal();
  return true;
}

// =========================================================
// Bottom-Right Live Notification Tray (Non-Blocking Real-Time Popups)
// =========================================================
let lastKnownProductStockMap = null;
let lastKnownStockScope = '';

function ensureLiveNotificationStack() {
  let stack = document.getElementById('live-notif-stack');
  if (!stack) {
    stack = document.createElement('aside');
    stack.id = 'live-notif-stack';
    stack.className = 'live-notif-stack';
    stack.setAttribute('aria-live', 'polite');
    stack.setAttribute('aria-label', 'Live notifications');
    document.body.appendChild(stack);
  }
  return stack;
}

function clearLiveNotifications() {
  const stack = document.getElementById('live-notif-stack');
  if (stack) stack.innerHTML = '';
}

function dismissLiveNotificationCard(card) {
  if (!card || card.dataset.closing === '1') return;
  card.dataset.closing = '1';
  if (card._timerId) {
    clearTimeout(card._timerId);
    card._timerId = null;
  }
  card.classList.add('is-closing');
  setTimeout(() => card.remove(), 220);
}

function pushLiveNotification({
  id = '',
  icon = '🔔',
  category = 'Live update',
  title = '',
  message = '',
  meta = '',
  tone = 'info',
  priority = '',
  durationMs = 11000,
  sticky = false,
  actions = [],
  playSound = false,
  soundTone = null,
  sendOsPush = false
} = {}) {
  if (typeof document === 'undefined' || !state?.currentUserId || isScreenLocked()) return null;
  const settings = getNotificationSettings();
  if (!settings.enabled) return null;

  const stack = ensureLiveNotificationStack();
  if (id) {
    const existing = stack.querySelector(`[data-live-id="${CSS.escape(String(id))}"]`);
    if (existing) existing.remove();
  }

  // Keep at most 3 visible live cards so the bottom-right corner always stays tidy
  const currentCards = [...stack.querySelectorAll('.live-notif-card:not(.is-closing)')];
  while (currentCards.length >= 3) {
    const victim = currentCards.find(c => c.dataset.sticky !== '1') || currentCards[0];
    if (!victim) break;
    dismissLiveNotificationCard(victim);
    currentCards.splice(currentCards.indexOf(victim), 1);
  }

  const card = document.createElement('article');
  card.className = `live-notif-card tone-${tone}${sticky ? ' is-sticky' : ''}`;
  if (id) card.dataset.liveId = String(id);
  if (sticky) card.dataset.sticky = '1';

  const prioPill = priority
    ? `<span class="notice-priority-pill priority-${esc(priority.toLowerCase())}">${esc(priority)}</span>`
    : '';

  const actionsHtml = Array.isArray(actions) && actions.length
    ? `<div class="live-notif-actions">${actions.map((a, idx) => `<button type="button" class="live-notif-btn${a.primary ? ' is-primary' : ''}" data-live-act="${idx}">${esc(a.label)}</button>`).join('')}</div>`
    : '';

  card.innerHTML = `
    <div class="live-notif-head">
      <div class="live-notif-kicker">
        <span class="live-notif-ico" aria-hidden="true">${icon}</span>
        <span class="live-notif-cat">${esc(category)}</span>
        ${prioPill}
      </div>
      <div class="live-notif-head-right">
        ${meta ? `<span class="live-notif-time">${esc(meta)}</span>` : ''}
        <button type="button" class="live-notif-close" aria-label="Dismiss notification" title="Dismiss">×</button>
      </div>
    </div>
    <div class="live-notif-title">${esc(title)}</div>
    ${message ? `<p class="live-notif-msg">${esc(message)}</p>` : ''}
    ${actionsHtml}
    ${!sticky && durationMs > 0 ? `<div class="live-notif-progress"><span style="animation-duration:${durationMs}ms"></span></div>` : ''}
  `;

  card.querySelector('.live-notif-close')?.addEventListener('click', (e) => {
    e.stopPropagation();
    dismissLiveNotificationCard(card);
  });

  if (Array.isArray(actions)) {
    card.querySelectorAll('[data-live-act]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = actions[Number(btn.dataset.liveAct)];
        if (act && typeof act.onClick === 'function') {
          act.onClick(card);
        }
        if (!act || act.keepOpen !== true) {
          dismissLiveNotificationCard(card);
        }
      });
    });
  }

  // Auto-dismiss with pause-on-hover so users can comfortably read or click actions
  if (!sticky && durationMs > 0) {
    let remaining = durationMs;
    let startedAt = Date.now();
    const progBar = card.querySelector('.live-notif-progress > span');
    const scheduleClose = () => {
      startedAt = Date.now();
      card._timerId = setTimeout(() => dismissLiveNotificationCard(card), remaining);
      if (progBar) progBar.style.animationPlayState = 'running';
    };
    card.addEventListener('mouseenter', () => {
      if (card._timerId) {
        clearTimeout(card._timerId);
        card._timerId = null;
        remaining = Math.max(1200, remaining - (Date.now() - startedAt));
      }
      if (progBar) progBar.style.animationPlayState = 'paused';
    });
    card.addEventListener('mouseleave', () => {
      if (card.dataset.closing !== '1' && !card._timerId) scheduleClose();
    });
    scheduleClose();
  }

  stack.appendChild(card);
  if (typeof window.TideI18n?.applyDomTranslations === 'function') {
    window.TideI18n.applyDomTranslations(card);
  }

  if (playSound) {
    const snd = getNotificationSoundConfig();
    if (snd.enabled) {
      playNotificationSound(soundTone || snd.tone);
    }
  }
  if (sendOsPush) {
    sendBrowserNotification(`${icon} ${title}`, message || category, id || 'tide-live');
  }
  return card;
}

function seedProductStockSnapshot() {
  const scope = `${typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary'}::${activeBranch?.id || 'BR-MAIN'}`;
  lastKnownStockScope = scope;
  lastKnownProductStockMap = new Map(
    (state.products || []).filter(p => p && p.id).map(p => [p.id, Number(p.stock) || 0])
  );
}

function checkLiveProductStockChanges() {
  if (!state?.currentUserId || isScreenLocked()) return;
  const scope = `${typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary'}::${activeBranch?.id || 'BR-MAIN'}`;
  const prods = (state.products || []).filter(p => p && p.id && p.status !== 'Draft');
  if (!lastKnownProductStockMap || lastKnownStockScope !== scope) {
    seedProductStockSnapshot();
    return;
  }

  const settings = getNotificationSettings();
  const nextMap = new Map();
  const newlyOut = [];
  const newlyLow = [];

  for (const p of prods) {
    const cur = Number(p.stock) || 0;
    const low = Number(p.low) || 0;
    nextMap.set(p.id, cur);
    if (!lastKnownProductStockMap.has(p.id)) continue;
    const prev = lastKnownProductStockMap.get(p.id);
    if (prev > 0 && cur <= 0) {
      newlyOut.push(p);
    } else if (low > 0 && prev > low && cur > 0 && cur <= low) {
      newlyLow.push(p);
    }
  }
  lastKnownProductStockMap = nextMap;

  if (!settings.enabled || !settings.lowStock) return;
  const user = currentWorkspaceUser();
  if (!userHasPermission('dashboard', 'stock-alerts', user) && !canViewPage('inventory', user) && !canViewPage('products', user)) return;
  const targetPage = canViewPage('products', user) ? 'products' : 'inventory';

  if (newlyOut.length) {
    const first = newlyOut[0];
    const extra = newlyOut.length > 1 ? ` (+${newlyOut.length - 1} more)` : '';
    pushLiveNotification({
      id: `live-oos:${first.id}`,
      icon: '⛔',
      category: 'Live Stock Alert',
      title: `Out of Stock: ${first.name}${extra}`,
      message: `${first.name} just reached 0 ${first.unit || 'units'} in stock. Restock soon to avoid missed sales.`,
      meta: 'Just now',
      tone: 'danger',
      priority: 'Urgent',
      durationMs: 12000,
      playSound: getNotificationSoundConfig().onOutOfStock,
      soundTone: 'double',
      sendOsPush: true,
      actions: [{ label: 'View Stock', primary: true, onClick: () => setPage(targetPage) }]
    });
  } else if (newlyLow.length) {
    const first = newlyLow[0];
    const extra = newlyLow.length > 1 ? ` (+${newlyLow.length - 1} more)` : '';
    pushLiveNotification({
      id: `live-low:${first.id}`,
      icon: '▤',
      category: 'Low Stock Alert',
      title: `Low Stock: ${first.name}${extra}`,
      message: `Only ${first.stock} ${first.unit || 'left'} remaining (reorder level: ${first.low}).`,
      meta: 'Just now',
      tone: 'warning',
      durationMs: 10000,
      actions: [{ label: 'Check Inventory', primary: true, onClick: () => setPage(targetPage) }]
    });
  }
}

function showNoticeLiveCard(notice, extraUnreadCount = 0, playAudio = false, osPush = false) {
  if (!notice) return null;
  const prio = (notice.priority || 'General').toLowerCase();
  const isUrgent = prio === 'urgent';
  const tone = isUrgent ? 'danger' : (prio === 'important' ? 'warning' : 'info');
  const actions = [
    {
      label: '✓ Mark read',
      primary: true,
      onClick: () => {
        markNoticeReadForUser(notice.id);
        refreshNotificationIndicator();
        if (page === 'dashboard') render();
      }
    },
    {
      label: 'Open Board',
      onClick: () => {
        setPage('dashboard');
        setTimeout(() => document.querySelector('.notice-board-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      }
    }
  ];
  if (extraUnreadCount > 0) {
    actions.push({
      label: `+${extraUnreadCount} more`,
      onClick: () => openLaunchNoticeBoardModal(null, true)
    });
  }

  return pushLiveNotification({
    id: `live-notice:${notice.id}`,
    icon: notice.pinned ? '📌' : (isUrgent ? '🚨' : '📢'),
    category: 'Notice Board',
    title: notice.title || 'Team Announcement',
    message: `${notice.message || ''}${notice.authorName ? ` — ${notice.authorName}` : ''}`,
    meta: formatNoticeShortTime(notice.publishedAt || notice.createdAt) || 'Now',
    tone,
    priority: notice.priority || 'General',
    durationMs: isUrgent ? 0 : 14000,
    sticky: isUrgent,
    playSound: playAudio && getNotificationSoundConfig().onNewNotice,
    soundTone: isUrgent ? 'double' : null,
    sendOsPush: osPush,
    actions
  });
}

function maybeShowLaunchNoticeBoard(source = 'boot') {
  if (!state?.currentUserId || isScreenLocked()) return false;
  const settings = getNotificationSettings();
  if (!settings.enabled || !settings.launchNotices) return false;

  const unread = getUnreadPublishedNotices();
  const pendingAdmin = isWorkspaceAdministrator()
    ? (state.notices || []).filter(n => n && n.status === 'Pending')
    : [];

  // Also check critical stock/expiry alerts on boot/login for a compact non-blocking briefing
  const user = currentWorkspaceUser();
  const canSeeStock = userHasPermission('dashboard', 'stock-alerts', user) || canViewPage('inventory', user) || canViewPage('products', user);
  const activeProds = canSeeStock ? (state.products || []).filter(p => p && p.status !== 'Draft') : [];
  const oosCount = settings.lowStock ? activeProds.filter(p => Number(p.stock) <= 0).length : 0;
  const expCount = settings.expiry ? activeProds.filter(p => getProductExpiryInfo(p).status === 'expired').length : 0;
  const showCriticalLaunchAlert = (source === 'boot' || source === 'login') && (oosCount > 0 || expCount > 0);

  if (!unread.length && !pendingAdmin.length && !showCriticalLaunchAlert) return false;

  const sig = `${notificationUserScope()}|${unread.map(n => `${n.id}:${getNoticeVersionStamp(n)}`).join(',')}|P:${pendingAdmin.map(n => n.id).join(',')}|C:${oosCount}:${expCount}`;
  if (sig === lastLaunchNoticeBriefingSig) return false;
  lastLaunchNoticeBriefingSig = sig;

  getSortedPublishedNotices().forEach(n => lastSeenPublishedNoticeIds.add(n.id));

  let shown = false;
  const topUnread = unread.slice(0, 2);
  const overflowCount = Math.max(0, unread.length - topUnread.length);
  topUnread.forEach((notice, idx) => {
    const card = showNoticeLiveCard(
      notice,
      idx === topUnread.length - 1 ? overflowCount : 0,
      idx === 0,
      idx === 0 && source === 'cloud-live'
    );
    if (card) shown = true;
  });

  if (pendingAdmin.length) {
    pushLiveNotification({
      id: 'live-notice-pending',
      icon: '⏳',
      category: 'Notice Board Approval',
      title: `${pendingAdmin.length} staff notice${pendingAdmin.length === 1 ? '' : 's'} awaiting approval`,
      message: pendingAdmin.slice(0, 2).map(n => n.title).join(' · '),
      meta: 'Pending',
      tone: 'warning',
      durationMs: 12000,
      playSound: !shown && getNotificationSoundConfig().onNewNotice,
      actions: [
        {
          label: 'Review Now',
          primary: true,
          onClick: () => {
            setPage('dashboard');
            setTimeout(() => document.querySelector('.notice-board-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
          }
        }
      ]
    });
    shown = true;
  }

  if (showCriticalLaunchAlert && !unread.length) {
    const parts = [];
    if (oosCount) parts.push(`${oosCount} out of stock`);
    if (expCount) parts.push(`${expCount} expired`);
    pushLiveNotification({
      id: 'live-launch-stock',
      icon: '⚠',
      category: 'Inventory Alert',
      title: `Attention: ${parts.join(' · ')}`,
      message: 'Review critical inventory items to keep sales running smoothly.',
      meta: 'Live',
      tone: 'danger',
      durationMs: 10000,
      actions: [
        {
          label: 'Open Products',
          primary: true,
          onClick: () => setPage(canViewPage('products', user) ? 'products' : 'inventory')
        }
      ]
    });
    shown = true;
  }

  return shown;
}

function playNotificationSound(toneOverride = null, volumeOverride = null) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    const cfg = getNotificationSoundConfig();
    const tone = toneOverride || cfg.tone || 'chime';
    const vol = volumeOverride !== null ? volumeOverride : cfg.volume;
    const now = sharedAudioCtx.currentTime;

    const playNote = (freq, startOffset, duration, type = 'sine', peakGain = 0.28) => {
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain * vol), now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.03);
    };

    if (tone === 'bell') {
      playNote(880, 0, 0.28, 'triangle', 0.32);
      playNote(1318.5, 0.09, 0.36, 'sine', 0.24);
    } else if (tone === 'double') {
      playNote(784, 0, 0.14, 'square', 0.16);
      playNote(988, 0.18, 0.18, 'square', 0.18);
    } else if (tone === 'pulse') {
      playNote(587.3, 0, 0.32, 'sine', 0.26);
    } else {
      // 'chime' (default): pleasant ascending 2-note chime
      playNote(523.25, 0, 0.22, 'sine', 0.28);
      playNote(659.25, 0.14, 0.34, 'sine', 0.28);
    }
    return true;
  } catch (err) {
    console.warn('Notification sound playback skipped:', err);
    return false;
  }
}

function checkProductAlertSound(forcePlay = false) {
  if (!state?.currentUserId || isScreenLocked()) return;
  const cfg = getNotificationSoundConfig();
  if (!cfg.enabled) return;

  const active = (state.products || []).filter(p => p && p.status !== 'Draft');
  const outOfStockIds = cfg.onOutOfStock
    ? active.filter(p => Number(p.stock) <= 0).map(p => p.id).sort()
    : [];
  const expiredIds = cfg.onExpired
    ? active.filter(p => getProductExpiryInfo(p).status === 'expired').map(p => p.id).sort()
    : [];

  const totalAlerts = outOfStockIds.length + expiredIds.length;
  const sig = `${outOfStockIds.join(',')}|${expiredIds.join(',')}`;

  if (totalAlerts === 0) {
    lastProductAlertSignature = '';
    return;
  }

  const now = Date.now();
  const isNewTrigger = sig !== lastProductAlertSignature;
  if ((isNewTrigger || forcePlay) && now - lastProductAlertSoundMs > 4000) {
    lastProductAlertSignature = sig;
    lastProductAlertSoundMs = now;
    playNotificationSound();
  }
}

function refreshUserProfile() {
  const user = currentWorkspaceUser();
  const initials = shortName(user.name || 'User');
  document.querySelectorAll('.profile-button .profile-avatar').forEach(n => n.textContent = initials);
  document.querySelectorAll('.profile-copy strong').forEach(n => n.textContent = user.name || 'User');
  document.querySelectorAll('.profile-copy small').forEach(n => n.textContent = user.role || 'User');
  const avatar = document.querySelector('.topbar-avatar');
  if (avatar) avatar.textContent = initials;
}

function refreshCompanyLogo() {
  const host = document.getElementById('workspace-switch');
  if (!host) return;
  const name = state.companyName || 'Your company';
  host.title = name;
  host.setAttribute('aria-label', name);
  host.innerHTML = `${state.companyLogo
    ? `<img class="company-logo" src="${esc(state.companyLogo)}" alt="">`
    : `<span class="workspace-avatar">${esc(shortName(name) || 'C')}</span>`}
    <span class="workspace-copy"><strong>${esc(name)}</strong><small>${esc(state.branch || 'Main branch')}</small></span>`;
}

function refreshBranchNav() {
  const nav = document.querySelector('.nav-item[data-page="branches"]');
  if (nav) nav.hidden = !canViewPage('branches');
  const prodNav = document.querySelector('.nav-item[data-page="products"]');
  if (prodNav) prodNav.hidden = !canViewPage('products');
  const invNav = document.querySelector('.nav-item[data-page="inventory"]');
  if (invNav) invNav.hidden = !canViewPage('inventory');
}

function refreshBranchSwitcher() {
  const canSwitch = canSwitchBranches();
  const name = activeBranch?.name || state.branch || 'Main branch';
  const button = document.getElementById('branch-switch-button');
  if (button) {
    button.hidden = !canSwitch;
    if (canSwitch) {
      button.title = `Active: ${name} (Click to switch branch)`;
      button.setAttribute('aria-label', `Switch branch, active: ${name}`);
      const footerLabel = document.getElementById('footer-branch-label');
      if (footerLabel) footerLabel.textContent = name;
    }
  }
  const mobileBtn = document.getElementById('mobile-branch-switch');
  if (mobileBtn) {
    mobileBtn.hidden = !canSwitch;
    if (canSwitch) {
      mobileBtn.title = `Active: ${name} (Tap to switch branch)`;
      mobileBtn.setAttribute('aria-label', `Switch branch, active: ${name}`);
      const mobileLabel = document.getElementById('mobile-branch-label');
      if (mobileLabel) mobileLabel.textContent = name;
    }
  }
}

function canViewActivity() {
  const user = currentWorkspaceUser();
  if (!user || user.role === 'Guest' || !user.id || user.status === 'Inactive') return false;
  if (user.isBootstrap) return true;
  return userHasPermission('dashboard', 'business-performance', user) || userHasPermission('dashboard', 'stock-alerts', user);
}

function refreshActivityVisibility() {
  const button = document.getElementById('activity-button');
  if (button) {
    const allowed = canViewActivity();
    button.hidden = !allowed;
    button.style.display = allowed ? '' : 'none';
  }
}

function recordActivity(action, details, reference = '') {
  if (!Array.isArray(state.activityLog)) state.activityLog = [];
  const actor = currentWorkspaceUser();
  state.activityLog.unshift({ id: idFor('ACT', state.activityLog), date: new Date().toISOString(), actorId: actor.id || '', actor: actor.name || 'User', branchId: activeBranch?.id || '', action, details, reference });
  state.activityLog = state.activityLog.slice(0, 300);
}

function notificationItems(includeDismissed = false) {
  const user = currentWorkspaceUser();
  const settings = getNotificationSettings();
  if (!settings.enabled) return [];

  const dismissed = includeDismissed ? {} : getDismissedAlertsMap();
  const items = [];
  const pushAlert = (item) => {
    if (!includeDismissed && item.id && dismissed[item.id] === String(item.sig || '1')) return;
    items.push(item);
  };

  // 1. Notice Board: Unread published announcements (visible to ALL staff & admins!)
  if (settings.notices) {
    const unreadNotices = getUnreadPublishedNotices();
    unreadNotices.forEach(n => {
      const prio = (n.priority || 'General').toLowerCase();
      items.push({
        id: `notice:${n.id}`,
        noticeId: n.id,
        category: 'notice',
        icon: n.pinned ? '📌' : (prio === 'urgent' ? '🚨' : '📢'),
        title: n.title || 'Team Announcement',
        detail: `${String(n.message || '').slice(0, 90)}${String(n.message || '').length > 90 ? '…' : ''} · ${n.authorName || 'Admin'}`,
        page: 'dashboard',
        tone: prio === 'urgent' ? 'danger' : (prio === 'important' ? 'warning' : 'info'),
        unread: true,
        sig: getNoticeVersionStamp(n)
      });
    });

    if (isWorkspaceAdministrator()) {
      const pendingNotices = (state.notices || []).filter(n => n && n.status === 'Pending');
      if (pendingNotices.length) {
        items.push({
          id: 'notice-pending',
          category: 'notice',
          icon: '⏳',
          title: `${pendingNotices.length} notice${pendingNotices.length === 1 ? '' : 's'} awaiting approval`,
          detail: pendingNotices.slice(0, 2).map(n => n.title).join(' · ') || 'Review team announcements on the Dashboard Notice Board.',
          page: 'dashboard',
          tone: 'info',
          unread: true,
          sig: pendingNotices.map(n => n.id).sort().join(',')
        });
      }
    }
  }

  // 2. Stock & Expiry Alerts
  if (userHasPermission('dashboard', 'stock-alerts', user) || canViewPage('inventory', user) || canViewPage('products', user)) {
    const activeProds = (state.products || []).filter(product => product && product.status !== 'Draft');
    if (settings.lowStock) {
      const outOfStock = activeProds.filter(product => Number(product.stock) <= 0);
      if (outOfStock.length) {
        pushAlert({
          id: 'alert:out-of-stock',
          category: 'alert',
          icon: '⛔',
          title: `${outOfStock.length} out-of-stock product${outOfStock.length === 1 ? '' : 's'}`,
          detail: outOfStock.slice(0, 3).map(p => p.name).join(' · '),
          page: canViewPage('products', user) ? 'products' : 'inventory',
          tone: 'danger',
          sig: outOfStock.map(p => p.id).sort().join(',')
        });
      }
      const low = activeProds.filter(product => Number(product.stock) > 0 && Number(product.stock) <= Number(product.low));
      if (low.length) {
        pushAlert({
          id: 'alert:low-stock',
          category: 'alert',
          icon: '▤',
          title: `${low.length} low-stock product${low.length === 1 ? '' : 's'}`,
          detail: low.slice(0, 3).map(product => `${product.name} (${product.stock} left)`).join(' · '),
          page: canViewPage('inventory', user) ? 'inventory' : 'products',
          tone: 'warning',
          sig: low.map(p => `${p.id}:${p.stock}`).sort().join(',')
        });
      }
    }
    if (settings.expiry) {
      const expired = activeProds.filter(product => getProductExpiryInfo(product).status === 'expired');
      if (expired.length) {
        pushAlert({
          id: 'alert:expired',
          category: 'alert',
          icon: '⚠',
          title: `${expired.length} expired product${expired.length === 1 ? '' : 's'}`,
          detail: expired.slice(0, 3).map(p => p.name).join(' · '),
          page: canViewPage('products', user) ? 'products' : 'inventory',
          tone: 'danger',
          sig: expired.map(p => p.id).sort().join(',')
        });
      }
      const expiringSoon = activeProds.filter(product => getProductExpiryInfo(product).status === 'expiring-soon');
      if (expiringSoon.length) {
        pushAlert({
          id: 'alert:expiring-soon',
          category: 'alert',
          icon: '⏳',
          title: `${expiringSoon.length} product${expiringSoon.length === 1 ? '' : 's'} expiring within 30 days`,
          detail: expiringSoon.slice(0, 3).map(p => p.name).join(' · '),
          page: canViewPage('products', user) ? 'products' : 'inventory',
          tone: 'warning',
          sig: expiringSoon.map(p => p.id).sort().join(',')
        });
      }
    }
  }

  // 3. Sales Balances & Delivery Discrepancies
  if (canViewPage('sales', user) || canViewPage('accounting', user)) {
    if (settings.duePayments) {
      const due = (state.orders || []).filter(order => order.status !== 'Draft' && Number(order.total) > Number(order.paid || 0));
      const overdue = due.filter(order => String(order.due || order.date) < today());
      if (overdue.length) {
        pushAlert({
          id: 'alert:overdue-customers',
          category: 'alert',
          icon: '◷',
          title: `${overdue.length} overdue customer balance${overdue.length === 1 ? '' : 's'}`,
          detail: `${money(overdue.reduce((sum, order) => sum + Math.max(0, order.total - (order.paid || 0)), 0))} outstanding`,
          page: canViewPage('sales', user) ? 'sales' : 'accounting',
          tone: 'danger',
          sig: `${overdue.length}:${overdue.map(o => o.id).sort().join(',')}`
        });
      } else if (due.length) {
        pushAlert({
          id: 'alert:unpaid-orders',
          category: 'alert',
          icon: '◷',
          title: `${due.length} unpaid customer order${due.length === 1 ? '' : 's'}`,
          detail: `${money(due.reduce((sum, order) => sum + Math.max(0, order.total - (order.paid || 0)), 0))} outstanding`,
          page: canViewPage('sales', user) ? 'sales' : 'accounting',
          tone: 'warning',
          sig: `${due.length}:${due.map(o => o.id).sort().join(',')}`
        });
      }
    }
    if (settings.deliveryIssues && canViewPage('sales', user)) {
      const unresolvedMistakes = (state.orders || []).filter(order =>
        Array.isArray(order.discrepancies) && order.discrepancies.some(d => d.status !== 'Resolved')
      );
      if (unresolvedMistakes.length) {
        pushAlert({
          id: 'alert:delivery-issues',
          category: 'alert',
          icon: '🚚',
          title: `${unresolvedMistakes.length} order${unresolvedMistakes.length === 1 ? '' : 's'} with delivery mistakes`,
          detail: unresolvedMistakes.slice(0, 3).map(o => `${o.id} (${o.customer || 'Customer'})`).join(' · '),
          page: 'sales',
          tone: 'warning',
          sig: unresolvedMistakes.map(o => o.id).sort().join(',')
        });
      }
    }
  }

  // 4. Purchases & Supplier Balances
  if (canViewPage('purchases', user)) {
    if (settings.purchases) {
      const pending = (state.purchases || []).filter(purchase => purchase.status === 'Pending');
      if (pending.length) {
        pushAlert({
          id: 'alert:pending-purchases',
          category: 'alert',
          icon: '⇩',
          title: `${pending.length} purchase order${pending.length === 1 ? '' : 's'} awaiting receipt`,
          detail: 'Receive items to update stock.',
          page: 'purchases',
          tone: 'info',
          sig: pending.map(p => p.id).sort().join(',')
        });
      }
    }
    if (settings.duePayments) {
      const payable = accountOutstandingTotal('Supplier');
      if (payable && (canViewPage('accounting', user) || canViewPage('suppliers', user))) {
        pushAlert({
          id: 'alert:supplier-payable',
          category: 'alert',
          icon: '◈',
          title: 'Supplier balances outstanding',
          detail: `${money(payable)} payable`,
          page: canViewPage('accounting', user) ? 'accounting' : 'purchases',
          tone: 'warning',
          sig: String(Math.round(payable))
        });
      }
    }
  }

  // 5. Unpaid Business Expenses
  if (settings.duePayments && canViewPage('expenses', user)) {
    const unpaidExpenses = (state.expenses || []).filter(e => e && !e.paid);
    if (unpaidExpenses.length) {
      const unpaidExpTotal = unpaidExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
      pushAlert({
        id: 'alert:unpaid-expenses',
        category: 'alert',
        icon: '💸',
        title: `${unpaidExpenses.length} unpaid expense${unpaidExpenses.length === 1 ? '' : 's'}`,
        detail: `${money(unpaidExpTotal)} pending payment`,
        page: 'expenses',
        tone: 'warning',
        sig: `${unpaidExpenses.length}:${Math.round(unpaidExpTotal)}`
      });
    }
  }

  // 6. Offline Sync Queue
  if (settings.syncFailures && Array.isArray(state.queue) && state.queue.length > 0) {
    pushAlert({
      id: 'alert:offline-queue',
      category: 'alert',
      icon: '☁',
      title: `${state.queue.length} offline sale${state.queue.length === 1 ? '' : 's'} waiting to sync`,
      detail: navigator.onLine === false ? 'Will sync automatically when back online.' : 'Syncing with cloud…',
      page: 'sales',
      tone: 'info',
      sig: String(state.queue.length)
    });
  }

  return items;
}

function refreshNotificationIndicator() {
  const button = document.getElementById('notifications-button');
  if (!button) return;
  const items = notificationItems();
  const count = items.length;
  button.classList.toggle('has-notifications', count > 0);
  button.setAttribute('aria-label', count ? `Notifications, ${count} item${count === 1 ? '' : 's'}` : 'Notifications');
  let badge = button.querySelector('.notification-count');
  if (!badge) { badge = document.createElement('span'); badge.className = 'notification-count'; button.append(badge); }
  if (badge) badge.textContent = count > 99 ? '99+' : (count ? String(count) : '');
  checkProductAlertSound();
  checkLiveProductStockChanges();
}

let activeNotificationTab = 'all';
function openNotificationsPanel(tabOverride = null) {
  const button = document.getElementById('notifications-button');
  if (!button) return;
  if (tabOverride) activeNotificationTab = tabOverride;
  document.querySelector('.notifications-popover')?.remove();
  document.querySelector('.branch-popover')?.remove();

  const items = notificationItems();
  const noticeItems = items.filter(i => i.category === 'notice');
  const alertItems = items.filter(i => i.category !== 'notice');
  const visibleItems = activeNotificationTab === 'notices'
    ? noticeItems
    : activeNotificationTab === 'alerts'
      ? alertItems
      : items;

  const settings = getNotificationSettings();
  const desktopPerm = (typeof window !== 'undefined' && 'Notification' in window) ? Notification.permission : 'unsupported';
  const desktopActive = desktopPerm === 'granted' && settings.desktopPush;

  const panel = document.createElement('section');
  panel.className = 'notifications-popover';
  panel.setAttribute('aria-label', 'Notifications');
  panel.innerHTML = `
    <div class="topbar-popover-head">
      <div>
        <strong>Notifications</strong>
        <small>${items.length ? `${items.length} unread item${items.length === 1 ? '' : 's'}` : 'You’re all caught up'}</small>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        ${items.length ? `<button type="button" class="button small notif-mark-all-btn" data-notif-action="mark-all">✓ Mark all read</button>` : ''}
        <button type="button" class="topbar-popover-close" aria-label="Close notifications">×</button>
      </div>
    </div>
    <div class="notif-tabs" role="tablist">
      <button type="button" class="notif-tab ${activeNotificationTab === 'all' ? 'active' : ''}" data-notif-tab="all">All (${items.length})</button>
      <button type="button" class="notif-tab ${activeNotificationTab === 'notices' ? 'active' : ''}" data-notif-tab="notices">📢 Notices (${noticeItems.length})</button>
      <button type="button" class="notif-tab ${activeNotificationTab === 'alerts' ? 'active' : ''}" data-notif-tab="alerts">⚠ Alerts (${alertItems.length})</button>
    </div>
    ${visibleItems.length ? `
      <div class="notification-list">
        ${visibleItems.map((item, idx) => `
          <div class="notification-row-wrap">
            <button type="button" class="notification-row notification-${item.tone}" data-notif-idx="${idx}">
              <span class="notification-row-icon">${item.icon}</span>
              <span>
                <strong>${esc(item.title)}</strong>
                <small>${esc(item.detail)}</small>
              </span>
              <span class="notification-arrow">›</span>
            </button>
            <button type="button" class="notif-dismiss-btn" data-notif-dismiss="${idx}" title="${item.category === 'notice' ? 'Mark read' : 'Dismiss alert'}" aria-label="Dismiss">×</button>
          </div>
        `).join('')}
      </div>
    ` : `<div class="notification-empty"><span>✓</span><p>${activeNotificationTab === 'notices' ? 'No unread Notice Board announcements.' : activeNotificationTab === 'alerts' ? 'No active business alerts.' : 'No current alerts.'}</p></div>`}
    <div class="notif-popover-foot">
      <button type="button" class="notif-foot-link" data-notif-action="view-notices">📢 Notice Board</button>
      ${desktopPerm !== 'unsupported' ? `<button type="button" class="notif-foot-link" data-notif-action="desktop-push">${desktopActive ? '🔔 Desktop: On' : '🔕 Enable Desktop'}</button>` : ''}
      <button type="button" class="notif-foot-link" data-notif-action="settings">⚙ Settings</button>
    </div>
  `;

  document.body.append(panel);
  const rect = button.getBoundingClientRect();
  if (window.innerWidth <= 760) {
    Object.assign(panel.style, {
      top: `${Math.max(52, rect.bottom + 8)}px`,
      bottom: 'auto',
      left: '8px',
      right: '8px',
      width: 'auto'
    });
  } else {
    if (rect.top > window.innerHeight / 2) {
      Object.assign(panel.style, {
        bottom: `${Math.max(10, window.innerHeight - rect.top + 8)}px`,
        right: `${Math.max(8, window.innerWidth - rect.right)}px`,
        top: 'auto'
      });
    } else {
      Object.assign(panel.style, {
        top: `${Math.min(rect.bottom + 8, window.innerHeight - 80)}px`,
        right: `${Math.max(8, window.innerWidth - rect.right)}px`
      });
    }
  }

  panel.querySelector('.topbar-popover-close')?.addEventListener('click', () => panel.remove());
  panel.querySelectorAll('[data-notif-tab]').forEach(tabBtn => {
    tabBtn.addEventListener('click', () => openNotificationsPanel(tabBtn.dataset.notifTab));
  });
  panel.querySelector('[data-notif-action="mark-all"]')?.addEventListener('click', () => {
    markAllNotificationsRead();
    openNotificationsPanel(activeNotificationTab);
    if (page === 'dashboard') render();
    toast('✓ All notifications marked as read');
  });
  panel.querySelector('[data-notif-action="view-notices"]')?.addEventListener('click', () => {
    panel.remove();
    openLaunchNoticeBoardModal(null, true);
  });
  panel.querySelector('[data-notif-action="desktop-push"]')?.addEventListener('click', async () => {
    if (desktopActive) {
      state.notificationSettings = { ...getNotificationSettings(), desktopPush: false };
      saveState();
      toast('🔕 Desktop notifications paused');
      openNotificationsPanel(activeNotificationTab);
    } else {
      await requestDesktopNotificationPermission();
      openNotificationsPanel(activeNotificationTab);
    }
  });
  panel.querySelector('[data-notif-action="settings"]')?.addEventListener('click', () => {
    panel.remove();
    setPage('settings');
  });

  panel.querySelectorAll('[data-notif-idx]').forEach(rowBtn => {
    rowBtn.addEventListener('click', () => {
      const item = visibleItems[Number(rowBtn.dataset.notifIdx)];
      if (!item) return;
      panel.remove();
      if (item.noticeId) {
        const notice = (state.notices || []).find(n => n.id === item.noticeId);
        openLaunchNoticeBoardModal(notice ? [notice] : null, true);
        return;
      }
      setPage(item.page || 'dashboard');
    });
  });

  panel.querySelectorAll('[data-notif-dismiss]').forEach(dBtn => {
    dBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = visibleItems[Number(dBtn.dataset.notifDismiss)];
      if (!item) return;
      if (item.noticeId) {
        markNoticeReadForUser(item.noticeId);
      } else if (item.id) {
        dismissAlertForUser(item.id, item.sig);
      }
      refreshNotificationIndicator();
      openNotificationsPanel(activeNotificationTab);
      if (page === 'dashboard') render();
    });
  });

  if (typeof window.TideI18n?.applyDomTranslations === 'function') {
    window.TideI18n.applyDomTranslations(panel);
  }
}

function openBranchSwitcherPanel(anchorEl = null) {
  const isMobile = window.innerWidth <= 760;
  const button = anchorEl || (isMobile
    ? (document.getElementById('mobile-branch-switch') || document.getElementById('mobile-bottom-nav'))
    : null) || document.getElementById('branch-switch-button');
  if (!button) return;
  document.querySelector('.branch-popover')?.remove();
  document.querySelector('.notifications-popover')?.remove();

  const branches = accessibleBranches();
  const canManage = isWorkspaceAdministrator() || userHasPermission('branches', 'manage');

  const panel = document.createElement('section');
  panel.className = 'branch-popover';
  panel.setAttribute('aria-label', 'Switch Branch');

  panel.innerHTML = `
    <div class="topbar-popover-head">
      <div>
        <strong>Switch Branch</strong>
        <small>Active: ${esc(activeBranch?.name || state.branch || 'Main branch')}</small>
      </div>
      <button type="button" class="topbar-popover-close" aria-label="Close branch switcher">×</button>
    </div>
    <div style="margin-top:10px">
      ${branches.length ? branches.map(b => {
    const isActive = b.id === (activeBranch?.id || state.activeBranchId);
    return `
          <button type="button" class="branch-option-row ${isActive ? 'active' : ''}" data-switch-branch-id="${esc(b.id)}">
            <div style="display:flex;align-items:center;gap:10px">
              <span style="font-size:18px">🏢</span>
              <div style="display:grid;gap:2px">
                <strong style="font-size:12px;color:var(--ink)">${esc(b.name)}</strong>
                <small style="font-size:10px;color:var(--muted)">${esc(b.id)} · ${isActive ? 'Current workspace' : 'Click to switch'}</small>
              </div>
            </div>
            ${isActive ? '<span class="status-pill status-paid" style="font-size:10px;padding:2px 7px">✓ Active</span>' : '<span class="button small" style="font-size:10px;padding:2px 6px;pointer-events:none">Switch</span>'}
          </button>
        `;
  }).join('') : '<div class="notification-empty"><p>No accessible branches found.</p></div>'}
    </div>
    ${canManage ? `
      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:8px">
        <button type="button" class="text-link" data-branch-nav="branches" style="font-size:11px;font-weight:700">🏢 Manage branches ›</button>
        <button type="button" class="button small primary" data-branch-dialog="new-branch" style="font-size:10px;padding:4px 8px">＋ Add branch</button>
      </div>
    ` : ''}
  `;

  document.body.append(panel);
  const rect = button.getBoundingClientRect();
  const margin = 10;
  if (window.innerWidth <= 760) {
    const navRect = document.getElementById('mobile-bottom-nav')?.getBoundingClientRect();
    const anchorTop = rect.height > 0 ? rect.top : (navRect && navRect.height > 0 ? navRect.top : window.innerHeight - 56);
    const bottomOffset = Math.max(64, window.innerHeight - anchorTop + 8);
    Object.assign(panel.style, {
      bottom: `${bottomOffset}px`,
      left: `${margin}px`,
      right: `${margin}px`,
      width: 'auto',
      top: 'auto',
      maxHeight: `${Math.max(180, anchorTop - 20)}px`
    });
  } else {
    const panelWidth = panel.offsetWidth || 340;
    const clampedLeft = Math.max(margin, Math.min(rect.left, window.innerWidth - panelWidth - margin));
    if (rect.top > window.innerHeight / 2) {
      const bottomOffset = Math.max(margin, window.innerHeight - rect.top + 8);
      Object.assign(panel.style, {
        bottom: `${bottomOffset}px`,
        left: `${clampedLeft}px`,
        right: 'auto',
        top: 'auto',
        maxHeight: `${Math.max(200, rect.top - 20)}px`
      });
    } else {
      Object.assign(panel.style, {
        top: `${Math.min(rect.bottom + 8, window.innerHeight - 80)}px`,
        left: `${clampedLeft}px`,
        right: 'auto',
        bottom: 'auto'
      });
    }
  }

  panel.querySelector('.topbar-popover-close').addEventListener('click', () => panel.remove());

  panel.querySelectorAll('[data-switch-branch-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.switchBranchId;
      panel.remove();
      if (targetId !== activeBranch?.id) {
        switchBranch(targetId);
      }
    });
  });

  panel.querySelector('[data-branch-nav]')?.addEventListener('click', () => {
    panel.remove();
    setPage('branches');
  });

  panel.querySelector('[data-branch-dialog="new-branch"]')?.addEventListener('click', () => {
    panel.remove();
    openBranchForm();
  });
}

function recentActivityItems(limit = 100) {
  const saved = (state.activityLog || []).map(item => ({ id: item.id, date: item.date, actorId: item.actorId || '', actor: item.actor || 'User', branchId: item.branchId || '', action: item.action || 'Updated records', details: item.details || '', reference: item.reference || '' }));
  const fallback = [];
  for (const sale of state.sales) fallback.push({ id: `sale-${sale.id}`, date: sale.date, actor: '', branchId: activeBranch?.id || '', action: 'Sale recorded', details: `${sale.customer || 'Walk-in customer'} · ${money(sale.total || 0)}`, reference: sale.id });
  for (const purchase of state.purchases) fallback.push({ id: `purchase-${purchase.id}`, date: purchase.date, actor: '', branchId: activeBranch?.id || '', action: 'Purchase order recorded', details: `${purchase.supplier || 'Supplier'} · ${money(purchase.total || 0)}`, reference: purchase.id });
  for (const entry of state.entries) fallback.push({ id: `entry-${entry.id}`, date: entry.date, actor: '', branchId: activeBranch?.id || '', action: entry.sourceType?.includes('payment') ? 'Payment recorded' : 'Account entry recorded', details: `${entry.partyType || ''} · ${entry.party || ''} · ${money(entry.amount || 0)} · ${entry.memo || ''}`, reference: entry.id });
  for (const movement of state.stockMovements) fallback.push({ id: `stock-${movement.id}`, date: movement.date, actor: movement.user || '', branchId: activeBranch?.id || '', action: 'Stock updated', details: `${movement.product || movement.productId} · ${movement.delta > 0 ? '+' : ''}${movement.delta}`, reference: movement.id });
  const known = new Set(saved.map(item => item.reference).filter(Boolean));
  const combined = [...saved, ...fallback.filter(item => !known.has(item.reference))];
  return combined.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).slice(0, limit);
}

function openUserActivityHistory(user) {
  if (!isWorkspaceAdministrator()) { toast('Only an Owner / Administrator can view user activity'); return; }
  if (!user) { toast('This user account could not be found'); return; }
  const items = recentActivityItems(300).filter(item => item.actorId === user.id || (!item.actorId && item.actor === user.name));
  const rows = items.map(item => {
    const timestamp = item.date && Number.isFinite(new Date(item.date).getTime()) ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.date)) : dateLabel(String(item.date || '').slice(0, 10));
    return `<div class="activity-entry"><span class="activity-entry-icon">◷</span><div><strong>${esc(item.action)}</strong><small>${esc(item.details)}${item.reference ? ` · ${esc(item.reference)}` : ''}</small></div><time>${esc(timestamp)}</time></div>`;
  }).join('');
  openModal(`${esc(user.name)} · Activity`, `${items.length} recorded action${items.length === 1 ? '' : 's'} in this workspace`, items.length ? `<div class="activity-list">${rows}</div>` : '<div class="notification-empty"><p>No activity has been recorded for this user yet.</p></div>', 'Close');
}

function openActivityHistory() {
  if (!canViewActivity()) { toast('You do not have permission to view the activity history'); return; }
  const items = recentActivityItems().filter(item => isWorkspaceAdministrator() || item.branchId === activeBranch?.id);
  const rows = items.map(item => `<div class="activity-entry"><span class="activity-entry-icon">◷</span><div><strong>${esc(item.action)}</strong><small>${esc(item.details)}${item.reference ? ` · ${esc(item.reference)}` : ''}</small>${item.actor ? `<small>By ${esc(item.actor)}</small>` : ''}</div><time>${dateLabel(String(item.date || '').slice(0, 10))}</time></div>`).join('');
  openModal('Activity history', `${items.length} recent item${items.length === 1 ? '' : 's'} · saved actions and transaction history`, items.length ? `<div class="activity-list">${rows}</div>` : '<div class="notification-empty"><p>No activity has been recorded yet.</p></div>', 'Close');
}

document.getElementById('notifications-button')?.addEventListener('click', event => {
  event.stopPropagation();
  if (document.querySelector('.notifications-popover')) document.querySelector('.notifications-popover').remove();
  else openNotificationsPanel();
});
document.getElementById('branch-switch-button')?.addEventListener('click', event => {
  event.stopPropagation();
  if (document.querySelector('.branch-popover')) document.querySelector('.branch-popover').remove();
  else openBranchSwitcherPanel(document.getElementById('branch-switch-button'));
});
document.getElementById('mobile-branch-switch')?.addEventListener('click', event => {
  event.stopPropagation();
  if (document.querySelector('.branch-popover')) document.querySelector('.branch-popover').remove();
  else openBranchSwitcherPanel(document.getElementById('mobile-branch-switch'));
});
document.getElementById('activity-button')?.addEventListener('click', openActivityHistory);
document.addEventListener('click', event => {
  if (!event.target.closest('.notifications-popover') && !event.target.closest('#notifications-button')) document.querySelector('.notifications-popover')?.remove();
  if (!event.target.closest('.branch-popover') && !event.target.closest('#branch-switch-button') && !event.target.closest('#mobile-branch-switch')) document.querySelector('.branch-popover')?.remove();
});

function syncBackButton() {
  const button = document.getElementById('back-button');
  if (button) {
    button.disabled = page === 'home';
    button.setAttribute('title', page === 'home' ? 'Already at Home Hub' : 'Back to Home Hub');
    button.setAttribute('aria-label', page === 'home' ? 'Already at Home Hub' : 'Back to Home Hub');
  }
}

function setPage(next) {
  if (!next) return;
  if (next === page) { render(); return; }
  if (!canViewPage(next)) { toast('Your account does not have access to that section'); return; }
  pageHistory.push(page);
  page = next;
  history.pushState({ erpPage: next }, '', `#${next}`);
  tableQuery = '';
  selectedProductIds.clear();
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === next));
  const sb = document.getElementById('sidebar');
  sb?.classList.remove('open', 'hover-expanded');
  document.getElementById('sidebar-backdrop')?.classList.remove('active');
  if (typeof updateSidebarUI === 'function') updateSidebarUI();
  render();
}

function refreshPermissionVisibility() {
  const user = currentWorkspaceUser();

  // 1. Sidebar Nav Items and Group Labels
  let workspaceVisibleCount = 0;
  let manageVisibleCount = 0;

  document.querySelectorAll('.primary-nav .nav-item[data-page]').forEach(nav => {
    const pageName = nav.dataset.page;
    const allowed = canViewPage(pageName, user);
    nav.hidden = !allowed;
    nav.style.display = allowed ? '' : 'none';

    const isManage = ['customers', 'suppliers', 'users', 'branches', 'accounting', 'reports', 'settings'].includes(pageName);
    if (allowed) {
      if (isManage) manageVisibleCount++;
      else workspaceVisibleCount++;
    }
  });

  const workspaceLabel = document.querySelector('.primary-nav .nav-label:not(.nav-label-spaced)');
  if (workspaceLabel) {
    workspaceLabel.hidden = workspaceVisibleCount === 0;
    workspaceLabel.style.display = workspaceVisibleCount === 0 ? 'none' : '';
  }
  const manageLabel = document.querySelector('.primary-nav .nav-label.nav-label-spaced');
  if (manageLabel) {
    manageLabel.hidden = manageVisibleCount === 0;
    manageLabel.style.display = manageVisibleCount === 0 ? 'none' : '';
  }

  // 2. Hide ANY element in the app linking to a restricted page
  document.querySelectorAll('[data-page]').forEach(el => {
    if (el.classList.contains('topbar-brand') || el.dataset.page === 'home') return;
    const allowed = canViewPage(el.dataset.page, user);
    el.hidden = !allowed;
    el.style.display = allowed ? '' : 'none';
  });

  // 3. Hide ANY action button that the user cannot perform
  document.querySelectorAll('[data-action]').forEach(el => {
    const allowed = canPerformAction(el.dataset.action, el);
    el.hidden = !allowed;
    el.style.display = allowed ? '' : 'none';
  });
}

function navigateBack() {
  pageHistory.length = 0;
  if (page !== 'home') {
    setPage('home');
  }
}

// Accounting & Entries
function entryBalanceDelta(partyType, type, amount) {
  return partyType === 'Supplier' ? (type === 'Credit' ? -amount : amount) : (type === 'Debit' ? amount : -amount);
}

function accountOutstandingTotal(partyType) {
  const isSupplier = partyType === 'Supplier';
  const accounts = isSupplier ? state.suppliers : state.customers;
  const knownNames = new Set(accounts.map(account => account.name));
  const retainedBalances = new Map();
  for (const entry of state.entries) {
    if (entry.partyType !== partyType || knownNames.has(entry.party)) continue;
    retainedBalances.set(entry.party, (retainedBalances.get(entry.party) || 0) + entryBalanceDelta(partyType, entry.type, Number(entry.amount) || 0));
  }
  const activeTotal = accounts.reduce((sum, account) => sum + Math.max(0, isSupplier ? -(Number(account.balance) || 0) : (Number(account.balance) || 0)), 0);
  const retainedTotal = [...retainedBalances.values()].reduce((sum, balance) => sum + Math.max(0, isSupplier ? -balance : balance), 0);
  return activeTotal + retainedTotal;
}

function postAccountEntry({ partyType, party, date = today(), type, amount, memo, sourceType = '', sourceId = '', relatedId = '' }) {
  const account = (partyType === 'Supplier' ? state.suppliers : state.customers).find(item => item.name === party);
  if (account) account.balance += entryBalanceDelta(partyType, type, amount);
  const entry = { id: idFor('TX', state.entries), partyType, party, date, type, amount, memo, sourceType, sourceId, relatedId };
  state.entries.unshift(entry);
  return entry;
}

function adjustAccountEntry(entry, newAmount) {
  if (!entry) return;
  const delta = newAmount - entry.amount;
  const account = (entry.partyType === 'Supplier' ? state.suppliers : state.customers).find(item => item.name === entry.party);
  if (account) account.balance += entryBalanceDelta(entry.partyType, entry.type, delta);
  entry.amount = newAmount;
}

function removeAccountEntries(predicate) {
  const removed = state.entries.filter(predicate);
  for (const entry of removed) adjustAccountEntry(entry, 0);
  state.entries = state.entries.filter(entry => !predicate(entry));
}

function permanentlyDeleteParty(type, name) {
  const isSupplier = type === 'Supplier';
  const list = isSupplier ? state.suppliers : state.customers;
  const account = list.find(item => item.name === name);
  if (!account) return null;
  list.splice(list.indexOf(account), 1);
  recordActivity(`${type} profile permanently deleted`, `${name} · linked transaction history retained`);
  return true;
}

function erasePartyHistory(type, name) {
  const changedProducts = [];
  if (type === 'Customer') {
    const directSales = state.sales.filter(sale => sale.customer === name);
    const orderIds = new Set([...state.orders.filter(order => order.customer === name).map(order => order.id), ...directSales.map(sale => sale.orderId).filter(Boolean)]);
    const sales = state.sales.filter(sale => sale.customer === name || orderIds.has(sale.orderId) || orderIds.has(sale.id));
    const saleIds = new Set(sales.map(sale => sale.id));
    const returns = (state.returns || []).filter(record => orderIds.has(record.saleId) || saleIds.has(record.saleId));
    const orders = state.orders.filter(order => orderIds.has(order.id));
    for (const order of orders) {
      const restocked = new Map();
      for (const ret of returns) if (ret.restocked && [order.id, order.invoiceId].includes(ret.saleId)) restocked.set(ret.productId, (restocked.get(ret.productId) || 0) + (Number(ret.qty) || 0));
      for (const line of order.items || []) {
        const product = state.products.find(item => item.id === line.productId);
        const qty = Math.max(0, (Number(line.qty) || 0) - (restocked.get(line.productId) || 0));
        if (product && qty) { product.stock += qty; changedProducts.push(product); }
      }
    }
    for (const sale of sales.filter(item => !orderIds.has(item.orderId) && !orderIds.has(item.id))) for (const line of sale.items || []) {
      const product = state.products.find(item => item.id === line.productId);
      const qty = Number(line.qty) || 0;
      if (product && qty) { product.stock += qty; changedProducts.push(product); }
    }
    state.orders = state.orders.filter(order => !orderIds.has(order.id));
    state.sales = state.sales.filter(sale => !sales.includes(sale));
    state.returns = (state.returns || []).filter(record => !returns.includes(record));
    for (const entry of state.entries) if (Array.isArray(entry.allocations)) entry.allocations = entry.allocations.filter(item => !orderIds.has(item.orderId));
    state.entries = state.entries.filter(entry => entry.partyType !== type || entry.party !== name);
    const removedIds = new Set([...orderIds, ...saleIds]);
    state.stockMovements = state.stockMovements.filter(move => ![...removedIds].some(ref => String(move.reason || '').includes(ref)));
  } else {
    const purchases = state.purchases.filter(purchase => purchase.supplier === name);
    const purchaseIds = new Set(purchases.map(purchase => purchase.id));
    const returns = (state.purchaseReturns || []).filter(record => purchaseIds.has(record.purchaseId) || purchaseIds.has(record.purchaseOrderId));
    for (const purchase of purchases) if (purchase.status === 'Received') {
      const returned = new Map();
      for (const ret of returns) if (ret.purchaseId === purchase.id || ret.purchaseOrderId === purchase.id) returned.set(ret.productId, (returned.get(ret.productId) || 0) + (Number(ret.qty) || 0));
      for (const line of purchase.lines || []) {
        const product = state.products.find(item => item.id === line.productId);
        if (!product) continue;
        const delta = Math.max(0, (Number(line.qty) || 0) - (returned.get(line.productId) || 0));
        if (delta) {
          product.stock = Math.max(0, product.stock - delta);
          changedProducts.push(product);
        }
      }
    }
    state.purchases = state.purchases.filter(purchase => !purchaseIds.has(purchase.id));
    state.purchaseReturns = (state.purchaseReturns || []).filter(record => !returns.includes(record));
    state.entries = state.entries.filter(entry => entry.partyType !== type || entry.party !== name);
    state.stockMovements = state.stockMovements.filter(move => ![...purchaseIds].some(ref => String(move.reason || '').includes(ref)));
  }
  state.activityLog = (state.activityLog || []).filter(item => !String(item.details || '').includes(name));
  return changedProducts;
}

function allocateCustomerAccountPayment(entry) {
  if (entry.paymentProcessed || entry.partyType !== 'Customer' || entry.type !== 'Credit') return false;
  let remaining = entry.amount;
  const allocations = [];
  const invoices = state.orders.filter(order => order.customer === entry.party && order.status !== 'Draft' && Number(order.total) > Number(order.paid || 0))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  for (const order of invoices) {
    if (remaining <= 0) break;
    const due = Math.max(0, order.total - (order.paid || 0));
    const amount = Math.min(due, remaining);
    if (!amount) continue;
    order.paid = (order.paid || 0) + amount;
    remaining -= amount;
    allocations.push({ orderId: order.id, amount });
    const invoice = state.sales.find(sale => sale.id === order.invoiceId);
    if (invoice) {
      invoice.paid = order.paid;
      invoice.status = orderPaymentStatus(order) === 'Fully paid' ? 'Paid' : 'Pending';
    }
  }
  entry.allocations = allocations;
  entry.overpayment = remaining;
  entry.paymentProcessed = true;
  if (allocations.length) entry.memo += ` · applied to ${allocations.map(a => a.orderId).join(', ')}`;
  if (remaining > 0) entry.memo += ` · customer credit ${money(remaining)}`;
  return true;
}

function reconcileCustomerAccountPayments() {
  let changed = false;
  for (const entry of state.entries) {
    if (entry.sourceType === 'account-payment' && !entry.paymentProcessed) {
      changed = allocateCustomerAccountPayment(entry) || changed;
    }
  }
  return changed;
}

function orderPaymentStatus(order) {
  const paid = order.paid || 0;
  if (order.source === 'POS' && order.status === 'Draft' && paid <= 0) return 'Not invoiced';
  return order.total <= 0 || paid >= order.total ? 'Fully paid' : paid <= 0 ? 'Due' : 'Partially paid';
}

function orderPaymentClass(order) {
  const status = orderPaymentStatus(order);
  return status === 'Fully paid' ? 'paid' : status === 'Due' || status === 'Partially paid' ? 'pending' : '';
}

function ageFinalOrders() {
  let changed = false;
  const now = Date.now();
  for (const order of state.orders) {
    if (order.status === 'Final' && order.finalAt && now - Date.parse(order.finalAt) >= 14 * 24 * 60 * 60 * 1000) {
      order.status = 'Completed';
      order.completedAt = new Date().toISOString();
      changed = true;
    }
  }
  return changed;
}

function heading(title, subtitle, actions = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${esc(state.companyName || 'Your company')} · ${esc(state.branch)}</div><h1>${title}</h1><p>${subtitle}</p></div><div class="heading-actions">${actions}</div></div>`;
}

function openModal(title, subtitle, content, confirmLabel = 'Save', extraAction = '') {
  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (!modal || !form) return;
  delete form.dataset.dialogKind;
  delete form.dataset.recordId;
  form.innerHTML = `
    <div class="modal-head"><div><h2>${title}</h2><p>${subtitle}</p></div><button type="button" class="modal-close" data-action="close-modal" aria-label="Close dialog">×</button></div>
    ${content}
    <div class="modal-actions">${extraAction}<button type="button" class="button" data-action="close-modal">Cancel</button><button class="button primary" type="submit">${confirmLabel}</button></div>
  `;
  modal.classList.toggle('transaction-modal', /sales order|purchase order|pos sale|stock take|stocktake/i.test(title));
  form.querySelectorAll('[data-action]').forEach(button => { button.hidden = !canPerformAction(button.dataset.action, button); });
  if (typeof window.TideTableTools?.enhanceAll === 'function') {
    window.TideTableTools.enhanceAll(form);
  }
  if (typeof window.TideI18n?.applyDomTranslations === 'function') {
    window.TideI18n.applyDomTranslations(form);
  }
  if (!modal.open) modal.showModal();
}

/* =========================================================
   ATTACHMENTS SUBSYSTEM
   ========================================================= */

let currentDraftAttachments = [];

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function findAttachmentById(attId) {
  if (!attId) return null;
  const inDraft = currentDraftAttachments.find(a => a.id === attId);
  if (inDraft) return { attachment: inDraft, source: 'draft' };
  for (const o of state.orders || []) {
    const found = (o.attachments || []).find(a => a.id === attId);
    if (found) return { attachment: found, record: o, recordType: 'order' };
  }
  for (const s of state.sales || []) {
    const found = (s.attachments || []).find(a => a.id === attId);
    if (found) return { attachment: found, record: s, recordType: 'order' };
  }
  for (const p of state.purchases || []) {
    const found = (p.attachments || []).find(a => a.id === attId);
    if (found) return { attachment: found, record: p, recordType: 'purchase' };
  }
  for (const e of state.entries || []) {
    const found = (e.attachments || []).find(a => a.id === attId);
    if (found) return { attachment: found, record: e, recordType: 'entry' };
  }
  for (const ex of state.expenses || []) {
    const found = (ex.attachments || []).find(a => a.id === attId);
    if (found) return { attachment: found, record: ex, recordType: 'expense' };
  }
  return null;
}

function sanitizeAttachmentDataUrl(rawUrl, allowPdf = true) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  const pattern = allowPdf
    ? /^data:(?:image\/(?:png|jpeg|jpg|webp|gif)|application\/pdf);base64,[A-Za-z0-9+/=]+$/i
    : /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
  return pattern.test(trimmed) ? trimmed : '';
}

function renderAttachmentCards(attachments = [], options = {}) {
  if (!attachments || !attachments.length) return '';
  return attachments.map(att => {
    const isPdf = att.type === 'application/pdf' || (att.name || '').toLowerCase().endsWith('.pdf');
    const safeUrl = sanitizeAttachmentDataUrl(att.data, isPdf);
    const previewContent = isPdf
      ? `<div class="att-thumb-pdf"><span class="pdf-tag">PDF</span></div>`
      : safeUrl
        ? `<img class="att-thumb-img" src="${safeUrl}" alt="${esc(att.name)}" loading="lazy">`
        : `<div class="att-thumb-pdf"><span class="pdf-tag">FILE</span></div>`;
    return `
      <div class="attachment-item-card" data-att-id="${esc(att.id)}">
        <div class="att-item-left" data-action="view-attachment" data-att-id="${esc(att.id)}" title="Click to view ${esc(att.name)}" role="button" tabindex="0">
          <div class="att-thumb">${previewContent}</div>
          <div class="att-details">
            <strong class="att-filename" title="${esc(att.name)}">${esc(att.name)}</strong>
            <span class="att-metadata">${formatBytes(att.size)} · ${dateLabel(att.date || att.uploadedAt)} · ${esc(att.uploadedBy || 'User')}</span>
          </div>
        </div>
        <div class="att-item-actions">
          <button type="button" class="icon-btn-ghost" data-action="view-attachment" data-att-id="${esc(att.id)}" title="Preview file" aria-label="Preview">👁️</button>
          <button type="button" class="icon-btn-ghost" data-action="download-attachment" data-att-id="${esc(att.id)}" title="Download file" aria-label="Download">⬇️</button>
          ${options.allowDelete ? `<button type="button" class="icon-btn-ghost is-danger" data-action="delete-attachment" data-att-id="${esc(att.id)}" data-record-id="${esc(options.recordId || '')}" data-scope="${esc(options.scope || '')}" title="Delete attachment" aria-label="Delete">✕</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function renderAttachmentUploader(existingAttachments = [], scope = 'general') {
  currentDraftAttachments = Array.isArray(existingAttachments) ? structuredClone(existingAttachments) : [];
  return `
    <div class="attachments-wrap" data-attachment-scope="${esc(scope)}">
      <div class="attachments-header">
        <div class="attachments-heading">
          <span class="att-clip-icon">📎</span>
          <div>
            <strong>Attachments</strong>
            <small>Attach photos, invoices, receipts, or PDF documents</small>
          </div>
        </div>
        <label class="button small secondary file-browse-btn" for="attachment-file-input">
          <span>＋ Browse files</span>
          <input type="file" id="attachment-file-input" multiple accept="image/png,image/jpeg,image/webp,image/gif,.pdf,application/pdf" style="display:none">
        </label>
      </div>
      <div class="attachments-dropzone" id="attachments-dropzone" tabindex="0" role="button" aria-label="Drop files here or click to browse">
        <span class="drop-icon">📁</span>
        <div class="drop-prompt">
          <strong>Drag &amp; drop photos or PDFs here</strong>
          <small>Images are auto-compressed for fast cloud sync · PDF max 450 KB</small>
        </div>
      </div>
      <div class="attachments-list ${!currentDraftAttachments.length ? 'is-empty' : ''}" id="attachments-list">
        ${renderAttachmentCards(currentDraftAttachments, { allowDelete: true })}
      </div>
    </div>
  `;
}

function renderAttachmentsGallery(attachments = [], { scope, recordId, canAdd = true }) {
  const count = (attachments || []).length;
  const cards = renderAttachmentCards(attachments, { allowDelete: true, recordId, scope });
  return `
    <div class="attachments-wrap attachments-gallery-wrap" data-gallery-scope="${esc(scope)}" data-record-id="${esc(recordId)}">
      <div class="attachments-header">
        <div class="attachments-heading">
          <span class="att-clip-icon">📎</span>
          <div>
            <strong>Attachments (${count})</strong>
            <small>View or upload photos, invoices, receipts, or PDF documents</small>
          </div>
        </div>
        ${canAdd ? `
          <label class="button small primary file-browse-btn" for="gallery-file-input-${esc(recordId)}">
            <span>＋ Add attachment</span>
            <input type="file" id="gallery-file-input-${esc(recordId)}" data-gallery-record-id="${esc(recordId)}" data-gallery-scope="${esc(scope)}" multiple accept="image/png,image/jpeg,image/webp,image/gif,.pdf,application/pdf" style="display:none">
          </label>
        ` : ''}
      </div>
      <div class="attachments-list ${count === 0 ? 'is-empty' : ''}" id="gallery-attachments-list-${esc(recordId)}">
        ${cards || `<div class="attachments-empty-state"><span style="font-size:24px">📄</span><p>No documents attached to this record yet.</p><small>Click <strong>＋ Add attachment</strong> above to upload documents or photos.</small></div>`}
      </div>
    </div>
  `;
}

function openAttachmentViewer(att) {
  if (!att) { toast('Attachment not found'); return; }
  const isPdf = att.type === 'application/pdf' || (att.name || '').toLowerCase().endsWith('.pdf');
  const safeUrl = sanitizeAttachmentDataUrl(att.data, isPdf);
  if (!safeUrl) { toast('Blocked unsafe or unsupported attachment format'); return; }
  let content = '';
  if (isPdf) {
    content = `
      <div class="attachment-preview-container pdf-container" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface,#f1f5f9);padding:10px 14px;border-radius:8px">
          <span>📄 <strong>${esc(att.name)}</strong> (${formatBytes(att.size)})</span>
          <a class="button small primary" href="${safeUrl}" target="_blank" rel="noopener noreferrer" download="${esc(att.name)}">Open / Download PDF ↗</a>
        </div>
        <iframe src="${safeUrl}" sandbox="" style="width:100%;height:60vh;border-radius:8px;border:1px solid var(--line);background:#525659" title="PDF Document Viewer"></iframe>
      </div>
    `;
  } else {
    content = `
      <div class="attachment-preview-container image-container" style="text-align:center;padding:12px;background:rgba(0,0,0,0.03);border-radius:8px">
        <img src="${safeUrl}" alt="${esc(att.name)}" style="max-width:100%;max-height:65vh;object-fit:contain;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,0.12)">
      </div>
    `;
  }
  const extra = `<button type="button" class="button" data-action="download-attachment" data-att-id="${esc(att.id)}">⬇️ Download (${formatBytes(att.size)})</button>`;
  openModal(`Preview: ${esc(att.name)}`, `${formatBytes(att.size)} · Uploaded ${dateLabel(att.date || att.uploadedAt)} by ${esc(att.uploadedBy || 'User')}`, content, 'Close', extra);
}

function downloadAttachment(att) {
  if (!att || !att.data) return;
  const safeUrl = sanitizeAttachmentDataUrl(att.data, true);
  if (!safeUrl) { toast('Blocked unsafe attachment download'); return; }
  const a = document.createElement('a');
  a.href = safeUrl;
  a.download = att.name || 'attachment';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function handleFilesSelected(files, onFileLoaded) {
  if (!files || !files.length) return;
  const allowedImageTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
  const maxRawImageBytes = 8 * 1024 * 1024;
  const maxPdfBytes = 450 * 1024; // Keeps Firestore modular docs safely under 1 MB limit
  const maxEncodedChars = 580000;

  Array.from(files).forEach(file => {
    const isImage = allowedImageTypes.has(file.type);
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isImage && !isPdf) {
      toast(`"${file.name}" is not a supported PNG, JPEG, WebP, GIF, or PDF file`);
      return;
    }
    if (isPdf && file.size > maxPdfBytes) {
      toast(`PDF "${file.name}" exceeds 450 KB cloud sync limit`);
      return;
    }
    if (isImage && file.size > maxRawImageBytes) {
      toast(`"${file.name}" exceeds 8 MB maximum source size`);
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const rawData = String(e.target.result || '');
      const emitAttachment = (finalData, finalType, finalSize) => {
        const safeUrl = sanitizeAttachmentDataUrl(finalData, isPdf);
        if (!safeUrl) { toast(`"${file.name}" could not be validated safely`); return; }
        if (safeUrl.length > maxEncodedChars) {
          toast(`"${file.name}" is still too large for cloud sync after compression`);
          return;
        }
        onFileLoaded({
          id: 'att_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          name: file.name,
          type: finalType,
          size: finalSize,
          date: new Date().toISOString(),
          uploadedBy: currentWorkspaceUser()?.name || 'Administrator',
          data: safeUrl
        });
      };

      if (isPdf || file.type === 'image/gif') {
        emitAttachment(rawData, isPdf ? 'application/pdf' : 'image/gif', file.size);
        return;
      }

      // Compress raster images via <canvas> so receipts stay crisp & cloud-sync safe
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1200;
          let w = img.naturalWidth || img.width || maxDim;
          let h = img.naturalHeight || img.height || maxDim;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/jpeg', 0.78);
          if (out.length > maxEncodedChars) out = canvas.toDataURL('image/jpeg', 0.55);
          emitAttachment(out, 'image/jpeg', Math.round((out.length * 3) / 4));
        } catch {
          emitAttachment(rawData, file.type, file.size);
        }
      };
      img.onerror = () => toast(`Could not read image "${file.name}"`);
      img.src = rawData;
    };
    reader.readAsDataURL(file);
  });
}

function openDeleteChoice(button, title, details) {
  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (!modal || !form) return;
  const attrs = ['data-action', 'data-id', 'data-party-type', 'data-party-name'];
  const copied = attrs.filter(name => button.hasAttribute(name)).map(name => `${name}="${esc(button.getAttribute(name))}"`).join(' ');
  delete form.dataset.dialogKind;
  delete form.dataset.recordId;
  form.innerHTML = `<div class="modal-head"><div><h2>${esc(title)}</h2><p>${esc(details)}</p></div><button type="button" class="modal-close" data-action="close-modal" aria-label="Close dialog">×</button></div><div class="delete-choice-note">Deleted records are moved to the <strong>Trash bin</strong> in Settings. Only an authorized administrator can permanently delete or restore items from the Trash bin.</div><div class="modal-actions"><button type="button" class="button" data-action="close-modal">Cancel</button><button type="button" class="button danger-action" ${copied} data-delete-mode="keep-history">Delete &amp; move to Trash</button></div>`;
  modal.showModal();
}

function inputField(name, label, placeholder = '', type = 'text', required = false, value = '') {
  const stepAttr = type === 'number' ? ' step="any"' : '';
  return `<div class="field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}"${stepAttr} placeholder="${placeholder}" value="${esc(value)}" ${required ? 'required' : ''}></div>`;
}

function selectField(name, label, options = [], selected = '') {
  return `<div class="field"><label for="${name}">${label}</label><select id="${name}" name="${name}">${options.map(opt => `<option ${opt === selected ? 'selected' : ''}>${esc(opt)}</option>`).join('')}</select></div>`;
}

function branchSelectField(name, label, selectedId = '', branches = state.branches.filter(branch => branch.status !== 'Inactive')) {
  return `<div class="field"><label for="${name}">${label}</label><select id="${name}" name="${name}" required>${branches.map(branch => `<option value="${esc(branch.id)}" ${branch.id === selectedId ? 'selected' : ''}>${esc(branch.name)}</option>`).join('')}</select></div>`;
}

// Phone-only Debts & Due Payments section on Home
function renderHomeDebtsSection() {
  const user = currentWorkspaceUser();
  const canViewSales = canViewPage('sales', user) || canViewPage('accounting', user) || user.isBootstrap;
  const canViewPurchases = canViewPage('purchases', user) || canViewPage('accounting', user) || user.isBootstrap;
  const canViewExpenses = canViewPage('expenses', user) || canViewPage('accounting', user) || user.isBootstrap;
  if (!canViewSales && !canViewPurchases && !canViewExpenses) return '';

  const savedFilter = localStorage.getItem('tide-erp-home-debts-filter') || 'all';
  const filter = ['all', 'customers', 'suppliers'].includes(savedFilter) ? savedFilter : 'all';
  const savedSort = localStorage.getItem('tide-erp-home-debts-sort') || 'oldest';
  const sort = ['oldest', 'newest', 'highest', 'lowest'].includes(savedSort) ? savedSort : 'oldest';

  const todayStr = today();
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`) || Date.now();
  const ageMeta = (dateStr, dueDateStr = '') => {
    const cleanDue = String(dueDateStr || '').slice(0, 10);
    const cleanDate = String(dateStr || '').slice(0, 10);
    if (cleanDue) {
      const dueMs = Date.parse(`${cleanDue}T00:00:00Z`);
      if (Number.isFinite(dueMs)) {
        const diff = Math.floor((todayMs - dueMs) / 86400000);
        if (diff > 0) return { label: `${diff}d overdue`, cls: 'is-overdue' };
        if (diff === 0) return { label: 'Due today', cls: 'is-due' };
        return { label: `Due in ${Math.abs(diff)}d`, cls: 'is-fresh' };
      }
    }
    const baseMs = Date.parse(`${cleanDate}T00:00:00Z`);
    if (!Number.isFinite(baseMs)) return { label: 'Open', cls: 'is-fresh' };
    const diff = Math.max(0, Math.floor((todayMs - baseMs) / 86400000));
    if (diff === 0) return { label: 'Today', cls: 'is-fresh' };
    if (diff >= 30) return { label: `${diff}d overdue`, cls: 'is-overdue' };
    return { label: `${diff}d ago`, cls: 'is-due' };
  };

  const items = [];
  if (canViewSales) {
    const allOrders = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.sales || []);
    const canView = canPerformAction('view-order');
    const canPay = canPerformAction('add-order-payment');
    for (const o of allOrders) {
      if (o.status === 'Draft' || o.status === 'Cancelled') continue;
      const due = Math.max(0, Number(o.total || 0) - Number(o.paid || 0));
      if (due <= 0) continue;
      const dateKey = String(o.date || o.createdAt || '').slice(0, 10);
      items.push({
        id: o.id,
        kind: 'customers',
        badge: 'Customer',
        party: o.customer || 'Walk-in customer',
        ref: o.id || 'Order',
        dateKey,
        dueDate: o.dueDate || '',
        amount: due,
        paid: Number(o.paid || 0),
        viewAction: canView ? 'view-order' : '',
        payAction: canPay ? 'add-order-payment' : '',
        payLabel: 'Pay'
      });
    }
  }
  if (canViewPurchases) {
    const canView = canPerformAction('view-purchase');
    const canPay = canPerformAction('purchase-payment');
    for (const p of (state.purchases || [])) {
      if (p.status !== 'Received') continue;
      const due = Math.max(0, Number(p.total || 0) - Number(p.returned || 0) - Number(p.paid || 0));
      if (due <= 0) continue;
      const dateKey = String(p.date || p.createdAt || '').slice(0, 10);
      items.push({
        id: p.id,
        kind: 'suppliers',
        badge: 'Supplier',
        party: p.supplier || 'Supplier',
        ref: p.id || 'PO',
        dateKey,
        dueDate: p.dueDate || '',
        amount: due,
        paid: Number(p.paid || 0),
        viewAction: canView ? 'view-purchase' : '',
        payAction: canPay ? 'purchase-payment' : '',
        payLabel: 'Pay'
      });
    }
  }
  if (canViewExpenses) {
    const canView = canPerformAction('view-expense');
    const canPay = canPerformAction('mark-expense-paid');
    for (const e of (state.expenses || [])) {
      if (Boolean(e.paid)) continue;
      const due = Math.max(0, Number(e.amount || e.total || 0));
      if (due <= 0) continue;
      const dateKey = String(e.date || e.createdAt || '').slice(0, 10);
      items.push({
        id: e.id,
        kind: 'suppliers',
        badge: 'Expense',
        party: e.forWhom || e.purpose || 'Unpaid expense',
        ref: e.purpose && e.forWhom ? `${e.id || 'EXP'} · ${e.purpose}` : (e.id || 'EXP'),
        dateKey,
        dueDate: e.dueDate || '',
        amount: due,
        paid: 0,
        viewAction: canView ? 'view-expense' : '',
        payAction: canPay ? 'mark-expense-paid' : '',
        payLabel: 'Mark paid'
      });
    }
  }

  const customerItems = items.filter(i => i.kind === 'customers');
  const supplierItems = items.filter(i => i.kind === 'suppliers');
  const toCollect = customerItems.reduce((s, i) => s + i.amount, 0);
  const toPay = supplierItems.reduce((s, i) => s + i.amount, 0);

  const visible = (filter === 'customers' ? customerItems : filter === 'suppliers' ? supplierItems : items)
    .slice()
    .sort((a, b) => {
      if (sort === 'newest') return b.dateKey.localeCompare(a.dateKey) || b.amount - a.amount;
      if (sort === 'highest') return b.amount - a.amount || a.dateKey.localeCompare(b.dateKey);
      if (sort === 'lowest') return a.amount - b.amount || a.dateKey.localeCompare(b.dateKey);
      return a.dateKey.localeCompare(b.dateKey) || b.amount - a.amount;
    });

  const shown = visible.slice(0, 40);

  return `
    <section class="home-debts-section" aria-label="Debts and Due Payments">
      <div class="home-debts-head">
        <div>
          <h2 class="home-debts-title">Debts &amp; Due Payments</h2>
          <p class="home-debts-sub">${items.length} open balance${items.length === 1 ? '' : 's'} across receivables &amp; payables</p>
        </div>
      </div>

      <div class="home-debts-summary">
        <div class="home-debt-stat stat-collect">
          <span>To Collect (${customerItems.length})</span>
          <strong class="font-mono">${money(toCollect)}</strong>
        </div>
        <div class="home-debt-stat stat-pay">
          <span>To Pay (${supplierItems.length})</span>
          <strong class="font-mono">${money(toPay)}</strong>
        </div>
      </div>

      <div class="home-debts-controls">
        <div class="home-debts-filters" role="group" aria-label="Filter debts">
          <button type="button" class="home-debt-chip ${filter === 'all' ? 'active' : ''}" data-action="set-home-debts-filter" data-filter="all">All (${items.length})</button>
          <button type="button" class="home-debt-chip ${filter === 'customers' ? 'active' : ''}" data-action="set-home-debts-filter" data-filter="customers">Customers (${customerItems.length})</button>
          <button type="button" class="home-debt-chip ${filter === 'suppliers' ? 'active' : ''}" data-action="set-home-debts-filter" data-filter="suppliers">Suppliers (${supplierItems.length})</button>
        </div>
        <label class="home-debts-sort-wrap">
          <span class="sr-only">Sort debts</span>
          <select id="home-debts-sort" class="home-debts-sort" aria-label="Sort debts and due payments">
            <option value="oldest" ${sort === 'oldest' ? 'selected' : ''}>Old → New</option>
            <option value="newest" ${sort === 'newest' ? 'selected' : ''}>New → Old</option>
            <option value="highest" ${sort === 'highest' ? 'selected' : ''}>High → Low</option>
            <option value="lowest" ${sort === 'lowest' ? 'selected' : ''}>Low → High</option>
          </select>
        </label>
      </div>

      <div class="home-debts-list">
        ${shown.length ? shown.map(item => {
          const age = ageMeta(item.dateKey, item.dueDate);
          const isCollect = item.kind === 'customers';
          return `
            <article class="home-debt-card ${isCollect ? 'is-collect' : 'is-pay'}" data-debt-id="${esc(item.id)}" data-debt-kind="${esc(item.kind)}" data-debt-amount="${item.amount}" data-debt-date="${esc(item.dateKey)}">
              <div class="home-debt-card-top">
                <div class="home-debt-party">
                  <strong>${esc(item.party)}</strong>
                  <small>${esc(item.ref)}${item.dateKey ? ` · ${dateLabel(item.dateKey)}` : ''}</small>
                </div>
                <div class="home-debt-amount-col">
                  <strong class="font-mono ${isCollect ? 'amt-collect' : 'amt-pay'}">${money(item.amount)}</strong>
                  <span class="home-debt-age ${age.cls}">${esc(age.label)}</span>
                </div>
              </div>
              <div class="home-debt-card-foot">
                <span class="home-debt-kind-tag ${isCollect ? 'tag-collect' : 'tag-pay'}">${esc(item.badge)}${item.paid > 0 ? ' · Partial' : ''}</span>
                <div class="home-debt-actions">
                  ${item.viewAction ? `<button type="button" class="home-debt-btn" data-action="${esc(item.viewAction)}" data-id="${esc(item.id)}">View</button>` : ''}
                  ${item.payAction ? `<button type="button" class="home-debt-btn is-primary" data-action="${esc(item.payAction)}" data-id="${esc(item.id)}">${esc(item.payLabel)}</button>` : ''}
                </div>
              </div>
            </article>
          `;
        }).join('') : `
          <div class="home-debts-empty">No open ${filter === 'customers' ? 'customer debts' : filter === 'suppliers' ? 'supplier or expense payables' : 'debts or due payments'} right now.</div>
        `}
      </div>
      ${visible.length > shown.length ? `<p class="home-debts-more">Showing first ${shown.length} of ${visible.length} items. Use Sales, Purchases, or Accounting for the full list.</p>` : ''}
    </section>
  `;
}

// Home Quick-Actions Hub Page
function renderHome() {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Dar_es_Salaam', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  const greeting = hour >= 5 && hour < 12 ? 'GOOD MORNING' : hour >= 12 && hour < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
  const user = currentWorkspaceUser();
  const userName = (user.name && user.name !== 'Guest') ? user.name : 'Administrator';
  const firstName = userName.trim().split(/\s+/)[0] || 'Administrator';
  const userRole = isAdministratorUser(user) ? 'Administrator' : (user.role || 'User');
  const userDisplay = `${userName}-${userRole}`;
  const companyTitle = state.companyName || 'My Business';
  const activeBranchObj = activeBranch || (state.branches || []).find(b => b.id === state.activeBranchId) || (state.branches || [])[0];
  const branchTitle = activeBranchObj ? activeBranchObj.name : (state.branch || 'Main branch');
  const branchStatus = activeBranchObj && activeBranchObj.status === 'Inactive' ? 'Closed' : 'Active';

  const bizMode = getEffectiveBusinessMode(activeBranchObj);
  const baseHubActions = [
    { page: 'dashboard', icon: '◫', title: 'View Dashboard', desc: 'View Trends and Performance' },
    { page: 'pos', icon: '🛒', title: 'Make a Sale', desc: 'Process sales and Print Receipts', fast: bizMode === 'retail' },
    { page: 'sales', icon: '↗', title: 'Sales & Orders', desc: bizMode === 'wholesale' ? 'B2B orders, shipping, delivery notes & invoices' : 'Manage customer orders and invoices', fast: bizMode === 'wholesale' },
    { page: 'products', icon: '📦', title: 'Product Management', desc: 'Catalog, pricing, SKU, barcodes, and expiry' },
    { page: 'inventory', icon: '▤', title: 'Inventory Management', desc: 'Physical counts, branch transfers & audit history' },
    { page: 'purchases', icon: '🚚', title: bizMode === 'wholesale' ? 'Purchases & GRN' : 'Purchases', desc: bizMode === 'wholesale' ? 'Purchase orders, Goods Received Notes & restock' : 'Manage supplier orders and restock' },
    { page: 'expenses', icon: '🧾', title: 'Expenses', desc: 'View, filter, settle, and track all business expenses' },
    { page: 'reports', icon: '📊', title: 'Reports', desc: bizMode === 'wholesale' ? 'Aging debts, supplier scorecards & financial reports' : 'Product reports, payments, and financial insights' },
    { page: 'accounting', icon: '◈', title: 'Accounting & Ledger', desc: 'Customer and supplier account balances' },
    { page: 'customers', icon: '💳', title: bizMode === 'wholesale' ? 'Customers & Credit' : 'Customers', desc: bizMode === 'wholesale' ? 'Credit limits, ratings, debts & receivables' : 'Manage customers and receivables' },
    { page: 'suppliers', icon: '♧', title: 'Suppliers', desc: bizMode === 'wholesale' ? 'Supplier assessment, ratings & payables' : 'Manage suppliers and payables', mobileOnly: bizMode !== 'wholesale' },
    { page: 'users', icon: '👤', title: 'Users & Staff', desc: 'Manage accounts, roles, and access', mobileOnly: true },
    { page: 'branches', icon: '🏢', title: 'Branch Management', desc: 'Manage branches and inter-branch stock transfers' }
  ];
  const modeOrder = bizMode === 'wholesale'
    ? ['sales', 'customers', 'purchases', 'suppliers', 'reports', 'inventory', 'products', 'accounting', 'dashboard', 'pos', 'expenses', 'branches', 'users']
    : bizMode === 'retail'
      ? ['pos', 'products', 'sales', 'inventory', 'dashboard', 'purchases', 'expenses', 'customers', 'reports', 'accounting', 'branches', 'suppliers', 'users']
      : null;
  const allHubActions = modeOrder
    ? modeOrder.map(p => baseHubActions.find(a => a.page === p)).filter(Boolean)
    : baseHubActions;

  // Only display actions authorized to the specific user
  const visibleActions = allHubActions.filter(item =>
    item.action ? canPerformAction(item.action) : canViewPage(item.page, user)
  );

  const canViewSales = canViewPage('sales', user);
  const canViewPurchases = canViewPage('purchases', user);
  const canViewExpenses = canViewPage('expenses', user);
  const canViewAccounting = canViewPage('accounting', user);
  const canViewReports = canViewPage('reports', user);
  const canViewFinances = canViewSales || canViewPurchases || canViewExpenses || canViewAccounting || canViewReports || user.isBootstrap;

  const todayStr = today();
  const allOrders = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.sales || []);
  const todayOrders = allOrders.filter(r => (r.date || '').slice(0, 10) === todayStr && r.status !== 'Cancelled' && !(r.source === 'POS' && r.status === 'Draft'));
  const totalRevenueToday = todayOrders.reduce((sum, r) => sum + Number(r.total || 0), 0);
  const orderCountToday = todayOrders.length;
  const avgSale = orderCountToday > 0 ? Math.round(totalRevenueToday / orderCountToday) : 0;

  const todayPurchases = (state.purchases || []).filter(p => (p.date || '').slice(0, 10) === todayStr && p.status !== 'Draft' && p.status !== 'Cancelled');
  const purchaseExpensesToday = todayPurchases.reduce((sum, p) => sum + Number(p.total || 0), 0);
  const otherExpensesToday = (state.expenses || []).filter(e => (e.date || '').slice(0, 10) === todayStr).reduce((sum, e) => sum + Number(e.amount || e.total || 0), 0);
  const totalExpensesToday = purchaseExpensesToday + otherExpensesToday;
  const expenseCountToday = todayPurchases.length + (state.expenses || []).filter(e => (e.date || '').slice(0, 10) === todayStr).length;

  const netToday = totalRevenueToday - totalExpensesToday;

  const unpaidOrders = allOrders.filter(r => r.status !== 'Draft' && r.status !== 'Cancelled' && (typeof orderPaymentStatus === 'function' ? orderPaymentStatus(r) !== 'Fully paid' : Number(r.paid || 0) < Number(r.total || 0)));
  const unpaidTotal = unpaidOrders.reduce((sum, r) => sum + Math.max(0, Number(r.total || 0) - Number(r.paid || 0)), 0);
  const unpaidCount = unpaidOrders.length;

  const todayUnpaidOrders = todayOrders.filter(r => (typeof orderPaymentStatus === 'function' ? orderPaymentStatus(r) !== 'Fully paid' : Number(r.paid || 0) < Number(r.total || 0)));
  const todayUnpaidTotal = todayUnpaidOrders.reduce((sum, r) => sum + Math.max(0, Number(r.total || 0) - Number(r.paid || 0)), 0);

  return `
    <div class="hub-container">
      <header class="hub-header">
        <span class="hub-kicker">${esc(greeting)}, ${esc(firstName.toUpperCase())}</span>
        <h1 class="hub-title">${esc(companyTitle)}</h1>
        <div class="hub-meta-row">
          <span class="hub-status-dot ${branchStatus === 'Closed' ? 'dot-closed' : ''}"></span>
          <span>${esc(branchTitle)} · ${esc(userDisplay)}${bizMode !== 'hybrid' ? ` · <strong class="hub-mode-tag">${esc(BUSINESS_MODE_META[bizMode].short)}</strong>` : ''}</span>
          ${canViewPage('settings', user) ? `
            <span class="hub-status-divider">|</span>
            <button type="button" class="hub-edit-link" data-page="settings" title="Edit company and branch profile">✎ Edit profile</button>
          ` : ''}
        </div>
      </header>

      <div class="mobile-only-home-section mobile-home-notices">${renderNoticeBoard()}</div>

      <section class="hub-actions-grid" aria-label="Quick Actions">
        ${visibleActions.length ? visibleActions.map(action => `
          <button type="button" class="hub-action-box${action.fast ? ' hub-fast-action' : ''}${action.mobileOnly ? ' is-mobile-only' : ''}" ${action.action ? `data-action="${esc(action.action)}"` : `data-page="${esc(action.page)}"`}>
            <div class="hub-box-icon">${action.icon}</div>
            <strong class="hub-box-title">${esc(action.title)}${action.fast ? '<span class="hub-fast-pill">Fast</span>' : ''}</strong>
            <span class="hub-box-desc">${esc(action.desc)}</span>
          </button>
        `).join('') : `
          <div class="hub-empty-actions inline-note">
            No quick actions are authorized for your account. Contact an administrator to assign module access.
          </div>
        `}
      </section>

      <!-- Bottom Detailed Financial Section (Only visible if user has financial viewing permissions) -->
      ${canViewFinances ? `
      <section class="hub-finance-section" aria-label="Daily Financial Summary">
        <div class="hub-finance-header">
          <div class="hub-finance-header-text">
            <h2 class="hub-finance-title">Today's Financial Summary</h2>
            <p class="hub-finance-subtitle">Comprehensive breakdown of daily revenue, expenses, net balance, and unpaid orders</p>
          </div>
          <div class="hub-finance-header-badges">
            <span class="hub-date-badge">📅 ${dateLabel(todayStr)}</span>
          </div>
        </div>

        <div class="hub-finance-cards-grid">
          ${canViewSales ? `
          <button type="button" class="hub-fin-card" data-page="sales" title="Click to open Sales & Orders">
            <div class="hub-fin-card-top">
              <span class="hub-fin-card-label">Total Revenue</span>
              <span class="hub-fin-pill pill-revenue">${orderCountToday} sale${orderCountToday === 1 ? '' : 's'}</span>
            </div>
            <strong class="hub-fin-card-value font-mono">${money(totalRevenueToday)}</strong>
            <span class="hub-fin-card-footer">Avg ${money(avgSale)} per sale</span>
          </button>
          ` : ''}

          ${(canViewExpenses || canViewPurchases || canViewAccounting) ? `
          <button type="button" class="hub-fin-card" data-page="${canViewExpenses ? 'expenses' : canViewPurchases ? 'purchases' : 'accounting'}" title="Click to open Expenses">
            <div class="hub-fin-card-top">
              <span class="hub-fin-card-label">Daily Expenses</span>
              <span class="hub-fin-pill pill-expense">${expenseCountToday} outflow${expenseCountToday === 1 ? '' : 's'}</span>
            </div>
            <strong class="hub-fin-card-value font-mono">${money(totalExpensesToday)}</strong>
            <span class="hub-fin-card-footer">Operating expenses & purchases</span>
          </button>
          ` : ''}

          ${canViewReports ? `
          <button type="button" class="hub-fin-card ${netToday >= 0 ? 'card-profit' : 'card-loss'}" data-page="reports" title="Click to open Reports">
            <div class="hub-fin-card-top">
              <span class="hub-fin-card-label">Net Daily Result (Revenue − Expenses)</span>
              <span class="hub-fin-pill ${netToday >= 0 ? 'pill-profit' : 'pill-loss'}">${netToday >= 0 ? 'Net Profit' : 'Deficit'}</span>
            </div>
            <strong class="hub-fin-card-value font-mono ${netToday >= 0 ? 'value-profit' : 'value-loss'}">${netToday < 0 ? '− ' : '+ '}${money(Math.abs(netToday))}</strong>
            <span class="hub-fin-card-footer">Daily revenue minus daily expenses</span>
          </button>
          ` : ''}

          ${canViewSales ? `
          <button type="button" class="hub-fin-card card-unpaid" data-page="sales" title="Click to view Unpaid Orders">
            <div class="hub-fin-card-top">
              <span class="hub-fin-card-label">Unpaid Sales Orders</span>
              <span class="hub-fin-pill pill-unpaid">${unpaidCount} unpaid</span>
            </div>
            <strong class="hub-fin-card-value font-mono value-unpaid">${money(unpaidTotal)}</strong>
            <span class="hub-fin-card-footer">${todayUnpaidOrders.length} from today (${money(todayUnpaidTotal)})</span>
          </button>
          ` : ''}
        </div>

        <div class="hub-table-wrapper">
          <table class="hub-finance-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th class="text-center">Transactions</th>
                <th class="text-right">Balance / Amount</th>
                <th class="text-right">Quick Link</th>
              </tr>
            </thead>
            <tbody>
              ${canViewSales ? `
              <tr>
                <td>
                  <div class="hub-table-cat">
                    <span class="hub-bullet bullet-revenue"></span>
                    <strong>Total Revenue of the Day</strong>
                  </div>
                </td>
                <td class="text-muted">Total customer sales and POS orders finalized today</td>
                <td class="text-center"><span class="badge">${orderCountToday} record${orderCountToday === 1 ? '' : 's'}</span></td>
                <td class="text-right font-mono text-positive">+${money(totalRevenueToday)}</td>
                <td class="text-right"><button type="button" class="hub-table-btn" data-page="sales">View Sales →</button></td>
              </tr>
              ` : ''}
              ${(canViewExpenses || canViewPurchases || canViewAccounting) ? `
              <tr>
                <td>
                  <div class="hub-table-cat">
                    <span class="hub-bullet bullet-expense"></span>
                    <strong>Expenses of the Day</strong>
                  </div>
                </td>
                <td class="text-muted">Operating expenses and supplier purchases logged today</td>
                <td class="text-center"><span class="badge">${expenseCountToday} record${expenseCountToday === 1 ? '' : 's'}</span></td>
                <td class="text-right font-mono text-expense">−${money(totalExpensesToday)}</td>
                <td class="text-right"><button type="button" class="hub-table-btn" data-page="${canViewExpenses ? 'expenses' : canViewPurchases ? 'purchases' : 'accounting'}">View Expenses →</button></td>
              </tr>
              ` : ''}
              ${canViewReports ? `
              <tr class="hub-table-row-highlight">
                <td>
                  <div class="hub-table-cat">
                    <span class="hub-bullet ${netToday >= 0 ? 'bullet-profit' : 'bullet-loss'}"></span>
                    <strong>Net Result (Revenue − Expenses)</strong>
                  </div>
                </td>
                <td class="text-muted">Net financial margin after subtracting daily expenses from daily revenue</td>
                <td class="text-center"><span class="badge ${netToday >= 0 ? 'badge-profit' : 'badge-loss'}">${netToday >= 0 ? 'Positive Margin' : 'Deficit'}</span></td>
                <td class="text-right font-mono ${netToday >= 0 ? 'text-positive' : 'text-danger'}"><strong>${netToday < 0 ? '− ' : '+ '}${money(Math.abs(netToday))}</strong></td>
                <td class="text-right"><button type="button" class="hub-table-btn" data-page="reports">View Reports →</button></td>
              </tr>
              ` : ''}
              ${canViewSales ? `
              <tr>
                <td>
                  <div class="hub-table-cat">
                    <span class="hub-bullet bullet-unpaid"></span>
                    <strong>Unpaid Sales Orders</strong>
                  </div>
                </td>
                <td class="text-muted">Total outstanding customer orders awaiting payment settlement</td>
                <td class="text-center"><span class="badge badge-warning">${unpaidCount} order${unpaidCount === 1 ? '' : 's'}</span></td>
                <td class="text-right font-mono text-warning"><strong>${money(unpaidTotal)}</strong></td>
                <td class="text-right"><button type="button" class="hub-table-btn" data-page="sales">Manage Orders →</button></td>
              </tr>
              ${shouldShowBankDeposits() ? (() => {
                const todayBanked = bankDepositTotalForDate(todayStr);
                const todayDiff = todayBanked - totalRevenueToday;
                const todayDeps = (state.bankDeposits || []).filter(d => String(d.date || '').slice(0, 10) === todayStr);
                const diffTag = todayDeps.length === 0 && todayBanked === 0
                  ? '<span class="badge">Not logged yet</span>'
                  : todayDiff > 0
                    ? `<span class="badge badge-warning">+${money(todayDiff)} excess</span>`
                    : todayDiff < 0
                      ? `<span class="badge badge-loss">−${money(Math.abs(todayDiff))} short</span>`
                      : '<span class="badge badge-profit">Balanced</span>';
                return `
              <tr>
                <td>
                  <div class="hub-table-cat">
                    <span class="hub-bullet bullet-profit"></span>
                    <strong>Daily Amount Sent to Bank</strong>
                  </div>
                </td>
                <td class="text-muted">Cash banked today compared against recorded sales (${todayDeps.length} entr${todayDeps.length === 1 ? 'y' : 'ies'})</td>
                <td class="text-center">${diffTag}</td>
                <td class="text-right font-mono"><strong>${money(todayBanked)}</strong></td>
                <td class="text-right"><button type="button" class="hub-table-btn" data-action="record-bank-deposit" data-date="${esc(todayStr)}">${todayBanked > 0 ? 'Add / View →' : '＋ Log Banked →'}</button></td>
              </tr>`;
              })() : ''}
              ` : ''}
            </tbody>
          </table>
        </div>
      </section>
      ` : ''}
      ${canViewFinances ? `<div class="mobile-only-home-section mobile-home-debts">${renderHomeDebtsSection()}</div>` : ''}
    </div>
  `;
}

// Dashboard Page
function greetingTitle() {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Dar_es_Salaam', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  const greeting = hour >= 5 && hour < 12 ? 'GOOD MORNING' : hour >= 12 && hour < 17 ? 'GOOD AFTERNOON' : 'GOOD EVENING';
  const firstName = (currentWorkspaceUser().name || 'there').trim().split(/\s+/)[0] || 'there';
  return `${greeting}, ${firstName.toUpperCase()} 👋`;
}

function metric(label, value, icon, foot, trend = 'up') {
  return `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="metric-value">${value}</div><div class="metric-foot"><span class="${trend}">${foot.split(' · ')[0]}</span> · ${foot.split(' · ')[1] || ''}</div></article>`;
}

function dashboardRangeWindow(range = dashboardRange) {
  const end = today();
  if (range === 'All time') return { start: '', end, count: 0 };
  const count = range === 'Today' ? 1 : range === 'This week' ? 7 : 30;
  const startDate = new Date(end + 'T12:00:00Z');
  startDate.setUTCDate(startDate.getUTCDate() - count + 1);
  return { start: startDate.toISOString().slice(0, 10), end, count };
}

function allFinalizedSales() {
  const rows = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.sales || []);
  return rows.filter(r => r && r.status !== 'Cancelled' && !(r.source === 'POS' && r.status === 'Draft'));
}

function dashboardSales(range = dashboardRange) {
  const { start, end } = dashboardRangeWindow(range);
  return allFinalizedSales().filter(r => {
    const day = String(r.date || '').slice(0, 10);
    if (!day) return false;
    if (!start) return true;
    return day >= start && day <= end;
  });
}

function dashboardOutflows(range = dashboardRange) {
  const { start, end } = dashboardRangeWindow(range);
  const inRange = (rawDate) => {
    const day = String(rawDate || '').slice(0, 10);
    if (!day) return false;
    if (!start) return true;
    return day >= start && day <= end;
  };
  const purchases = (state.purchases || [])
    .filter(p => p && p.status !== 'Draft' && p.status !== 'Cancelled' && inRange(p.date))
    .map(p => ({ date: String(p.date || '').slice(0, 10), amount: Number(p.total) || 0, kind: 'purchase' }));
  const expenses = (state.expenses || [])
    .filter(e => e && inRange(e.date))
    .map(e => ({ date: String(e.date || '').slice(0, 10), amount: Number(e.amount || e.total) || 0, kind: 'expense' }));
  return [...purchases, ...expenses];
}

function compactAxisAmount(val) {
  const n = Number(val) || 0;
  if (n >= 1000000) {
    const m = n / 1000000;
    return `${m >= 100 || Number.isInteger(m) ? Math.round(m) : Number(m.toFixed(1))}M`;
  }
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 100 || Number.isInteger(k) ? Math.round(k) : Number(k.toFixed(1))}k`;
  }
  return String(Math.round(n));
}

function niceChartCeiling(maxVal) {
  if (!maxVal || maxVal <= 0) return 10000;
  const rawStep = maxVal / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const niceNorm = norm <= 1 ? 1 : norm <= 1.25 ? 1.25 : norm <= 1.5 ? 1.5 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return niceNorm * mag * 4;
}

function getDashChartConfig() {
  const rawGran = localStorage.getItem('tide-erp-chart-granularity') || 'daily';
  const granularity = ['daily', 'monthly', 'yearly'].includes(rawGran) ? rawGran : 'daily';
  const rawSeries = localStorage.getItem('tide-erp-chart-series') || 'sales';
  const showOutflow = rawSeries === 'both';
  const todayStr = today();
  const currentYear = todayStr.slice(0, 4);
  const dailyPeriod = localStorage.getItem('tide-erp-chart-period-daily') || 'last-30';
  const monthlyPeriod = localStorage.getItem('tide-erp-chart-period-monthly') || currentYear;
  return { granularity, showOutflow, dailyPeriod, monthlyPeriod, todayStr, currentYear };
}

function barChart() {
  const cfg = getDashChartConfig();
  const { granularity, showOutflow, todayStr, currentYear } = cfg;
  const allSales = allFinalizedSales();
  const allOutflows = dashboardOutflows('All time');

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabelFull = (ym) => {
    const [y, m] = String(ym || '').split('-').map(Number);
    return (y && m >= 1 && m <= 12) ? `${monthNames[m - 1]} ${y}` : ym;
  };

  // Collect available months and years across recorded data + today
  const monthSet = new Set([todayStr.slice(0, 7)]);
  const yearSet = new Set([currentYear]);
  for (const s of allSales) {
    const d = String(s.date || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) { monthSet.add(d.slice(0, 7)); yearSet.add(d.slice(0, 4)); }
  }
  for (const o of allOutflows) {
    const d = String(o.date || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) { monthSet.add(d.slice(0, 7)); yearSet.add(d.slice(0, 4)); }
  }
  const availableMonths = [...monthSet].sort((a, b) => b.localeCompare(a));
  const availableYears = [...yearSet].sort((a, b) => b.localeCompare(a));

  let buckets = [];
  let xAxisCaption = '';
  let unitSingular = 'Day';
  let periodSelectHtml = '';

  if (granularity === 'daily') {
    unitSingular = 'Day';
    const validDaily = ['last-7', 'last-14', 'last-30', ...availableMonths];
    const activePeriod = validDaily.includes(cfg.dailyPeriod) ? cfg.dailyPeriod : 'last-30';
    periodSelectHtml = `
      <select id="dash-chart-period" class="dash-chart-select" aria-label="Select daily range">
        <option value="last-7" ${activePeriod === 'last-7' ? 'selected' : ''}>Last 7 days</option>
        <option value="last-14" ${activePeriod === 'last-14' ? 'selected' : ''}>Last 14 days</option>
        <option value="last-30" ${activePeriod === 'last-30' ? 'selected' : ''}>Last 30 days</option>
        ${availableMonths.map(ym => `<option value="${esc(ym)}" ${activePeriod === ym ? 'selected' : ''}>${esc(monthLabelFull(ym))}</option>`).join('')}
      </select>
    `;

    const daySalesMap = new Map();
    const dayOutMap = new Map();
    for (const s of allSales) {
      const k = String(s.date || '').slice(0, 10);
      if (!k) continue;
      const cur = daySalesMap.get(k) || { sales: 0, count: 0 };
      cur.sales += Number(s.total) || 0;
      cur.count += 1;
      daySalesMap.set(k, cur);
    }
    for (const o of allOutflows) {
      const k = String(o.date || '').slice(0, 10);
      if (!k) continue;
      dayOutMap.set(k, (dayOutMap.get(k) || 0) + (Number(o.amount) || 0));
    }

    if (/^\d{4}-\d{2}$/.test(activePeriod)) {
      const [yr, mo] = activePeriod.split('-').map(Number);
      const daysInMonth = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
      xAxisCaption = `Days · ${monthLabelFull(activePeriod)}`;
      buckets = Array.from({ length: daysInMonth }, (_, i) => {
        const dayNum = i + 1;
        const key = `${activePeriod}-${String(dayNum).padStart(2, '0')}`;
        const ds = daySalesMap.get(key) || { sales: 0, count: 0 };
        return {
          key,
          label: String(dayNum),
          fullLabel: `${dayNum} ${monthNames[mo - 1]} ${yr}`,
          sales: ds.sales,
          count: ds.count,
          outflow: dayOutMap.get(key) || 0
        };
      });
    } else {
      const count = activePeriod === 'last-7' ? 7 : activePeriod === 'last-14' ? 14 : 30;
      xAxisCaption = `Days · Last ${count} days`;
      const endDate = new Date(todayStr + 'T12:00:00Z');
      buckets = Array.from({ length: count }, (_, i) => {
        const d = new Date(endDate);
        d.setUTCDate(d.getUTCDate() - (count - 1 - i));
        const key = d.toISOString().slice(0, 10);
        const ds = daySalesMap.get(key) || { sales: 0, count: 0 };
        const dayNum = Number(key.slice(8));
        const moIdx = Number(key.slice(5, 7)) - 1;
        const yr = key.slice(0, 4);
        const shortLabel = count <= 7
          ? `${new Intl.DateTimeFormat('en-TZ', { weekday: 'short', timeZone: 'Africa/Dar_es_Salaam' }).format(d)} ${dayNum}`
          : count <= 14
            ? `${dayNum} ${monthNames[moIdx] || ''}`
            : `${dayNum} ${monthNames[moIdx] || ''}`;
        return {
          key,
          label: shortLabel,
          fullLabel: `${dayNum} ${monthNames[moIdx] || ''} ${yr}`,
          sales: ds.sales,
          count: ds.count,
          outflow: dayOutMap.get(key) || 0
        };
      });
    }
  } else if (granularity === 'monthly') {
    unitSingular = 'Month';
    const validMonthly = ['last-12', ...availableYears];
    const activePeriod = validMonthly.includes(cfg.monthlyPeriod) ? cfg.monthlyPeriod : currentYear;
    periodSelectHtml = `
      <select id="dash-chart-period" class="dash-chart-select" aria-label="Select year for monthly view">
        ${availableYears.map(y => `<option value="${esc(y)}" ${activePeriod === y ? 'selected' : ''}>Year ${esc(y)} (Jan–Dec)</option>`).join('')}
        <option value="last-12" ${activePeriod === 'last-12' ? 'selected' : ''}>Last 12 months</option>
      </select>
    `;

    const monthSalesMap = new Map();
    const monthOutMap = new Map();
    for (const s of allSales) {
      const ym = String(s.date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ym)) continue;
      const cur = monthSalesMap.get(ym) || { sales: 0, count: 0 };
      cur.sales += Number(s.total) || 0;
      cur.count += 1;
      monthSalesMap.set(ym, cur);
    }
    for (const o of allOutflows) {
      const ym = String(o.date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ym)) continue;
      monthOutMap.set(ym, (monthOutMap.get(ym) || 0) + (Number(o.amount) || 0));
    }

    if (activePeriod === 'last-12') {
      xAxisCaption = 'Months · Last 12 months';
      const curY = Number(todayStr.slice(0, 4));
      const curM = Number(todayStr.slice(5, 7)) - 1;
      buckets = Array.from({ length: 12 }, (_, i) => {
        const dt = new Date(Date.UTC(curY, curM - (11 - i), 1));
        const y = dt.getUTCFullYear();
        const m = dt.getUTCMonth();
        const key = `${y}-${String(m + 1).padStart(2, '0')}`;
        const ms = monthSalesMap.get(key) || { sales: 0, count: 0 };
        return {
          key,
          label: `${monthNames[m]} '${String(y).slice(2)}`,
          fullLabel: `${monthNames[m]} ${y}`,
          sales: ms.sales,
          count: ms.count,
          outflow: monthOutMap.get(key) || 0
        };
      });
    } else {
      xAxisCaption = `Months · ${activePeriod}`;
      buckets = monthNames.map((mName, idx) => {
        const key = `${activePeriod}-${String(idx + 1).padStart(2, '0')}`;
        const ms = monthSalesMap.get(key) || { sales: 0, count: 0 };
        return {
          key,
          label: mName,
          fullLabel: `${mName} ${activePeriod}`,
          sales: ms.sales,
          count: ms.count,
          outflow: monthOutMap.get(key) || 0
        };
      });
    }
  } else {
    unitSingular = 'Year';
    xAxisCaption = 'Years';
    periodSelectHtml = `<span class="dash-chart-period-pill">All years</span>`;
    const yearSalesMap = new Map();
    const yearOutMap = new Map();
    for (const s of allSales) {
      const yr = String(s.date || '').slice(0, 4);
      if (!/^\d{4}$/.test(yr)) continue;
      const cur = yearSalesMap.get(yr) || { sales: 0, count: 0 };
      cur.sales += Number(s.total) || 0;
      cur.count += 1;
      yearSalesMap.set(yr, cur);
    }
    for (const o of allOutflows) {
      const yr = String(o.date || '').slice(0, 4);
      if (!/^\d{4}$/.test(yr)) continue;
      yearOutMap.set(yr, (yearOutMap.get(yr) || 0) + (Number(o.amount) || 0));
    }
    const maxY = Number(currentYear) || new Date().getFullYear();
    const minDataY = Math.min(...availableYears.map(Number).filter(Number.isFinite));
    const startY = Math.min(minDataY, maxY - 4);
    const years = [];
    for (let y = startY; y <= maxY; y++) years.push(String(y));
    buckets = years.map(yr => {
      const ys = yearSalesMap.get(yr) || { sales: 0, count: 0 };
      return {
        key: yr,
        label: yr,
        fullLabel: `Year ${yr}`,
        sales: ys.sales,
        count: ys.count,
        outflow: yearOutMap.get(yr) || 0
      };
    });
  }

  const totalSales = buckets.reduce((sum, b) => sum + b.sales, 0);
  const totalOrders = buckets.reduce((sum, b) => sum + b.count, 0);
  const totalOutflow = buckets.reduce((sum, b) => sum + b.outflow, 0);
  const peakBucket = buckets.reduce((best, b) => (b.sales > best.sales ? b : best), buckets[0] || { sales: 0, fullLabel: '—' });
  const activeCount = buckets.filter(b => b.sales > 0).length;
  const avgActive = activeCount ? Math.round(totalSales / activeCount) : 0;

  const controlsHtml = `
    <div class="dash-chart-controls">
      <div class="dash-gran-group" role="group" aria-label="Group sales chart by">
        <button type="button" class="dash-gran-btn${granularity === 'daily' ? ' active' : ''}" data-action="set-chart-granularity" data-granularity="daily">Daily</button>
        <button type="button" class="dash-gran-btn${granularity === 'monthly' ? ' active' : ''}" data-action="set-chart-granularity" data-granularity="monthly">Monthly</button>
        <button type="button" class="dash-gran-btn${granularity === 'yearly' ? ' active' : ''}" data-action="set-chart-granularity" data-granularity="yearly">Yearly</button>
      </div>
      <div class="dash-chart-controls-right">
        ${periodSelectHtml}
        <button type="button" class="dash-series-toggle${showOutflow ? ' active' : ''}" data-action="set-chart-series" data-series="${showOutflow ? 'sales' : 'both'}" title="Compare Purchases &amp; Expenses alongside Sales">
          ${showOutflow ? '✓ Outflow' : '＋ Outflow'}
        </button>
      </div>
    </div>
  `;

  const maxVal = Math.max(0, ...buckets.map(b => showOutflow ? Math.max(b.sales, b.outflow) : b.sales));
  const ceiling = niceChartCeiling(maxVal);
  const isDense = buckets.length > 14;
  const showBarValues = !showOutflow && buckets.length <= 12;

  const colsHtml = buckets.map((b, idx) => {
    const sPct = b.sales > 0 ? Math.max(3, Math.round((b.sales / ceiling) * 1000) / 10) : 0;
    const oPct = showOutflow && b.outflow > 0 ? Math.max(3, Math.round((b.outflow / ceiling) * 1000) / 10) : 0;
    const showLabel = !isDense || idx === 0 || idx === buckets.length - 1 || idx % 5 === 0 || (b === peakBucket && b.sales > 0);
    const net = b.sales - b.outflow;
    const isPeak = b === peakBucket && b.sales > 0;
    return `
      <div class="dash-col ${b.sales === 0 && (!showOutflow || b.outflow === 0) ? 'is-zero' : ''}${isPeak ? ' is-peak' : ''}" tabindex="0" role="group" aria-label="${esc(b.fullLabel)}: Sales ${money(b.sales)}${showOutflow ? `, Outflows ${money(b.outflow)}` : ''}">
        <div class="dash-col-tooltip">
          <strong>${esc(b.fullLabel)}</strong>
          <div><span class="dot-sales"></span>Sales: <b>${money(b.sales)}</b> <small>(${b.count})</small></div>
          ${showOutflow ? `<div><span class="dot-outflow"></span>Outflow: <b>${money(b.outflow)}</b></div><div class="tip-net ${net >= 0 ? 'is-pos' : 'is-neg'}">Net: ${net < 0 ? '− ' : '+ '}${money(Math.abs(net))}</div>` : ''}
        </div>
        <div class="dash-col-bars">
          <div class="dash-bar-wrap">
            ${showBarValues && b.sales > 0 ? `<span class="dash-bar-val">${compactAxisAmount(b.sales)}</span>` : ''}
            <span class="dash-bar bar-sales" style="height:${sPct}%"></span>
          </div>
          ${showOutflow ? `<div class="dash-bar-wrap"><span class="dash-bar bar-outflow" style="height:${oPct}%"></span></div>` : ''}
        </div>
        <span class="dash-col-lbl">${showLabel ? esc(b.label) : ''}</span>
      </div>
    `;
  }).join('');

  const latestSaleMonth = allSales.map(s => String(s.date || '').slice(0, 7)).filter(ym => /^\d{4}-\d{2}$/.test(ym)).sort().pop() || '';
  const noDataHint = (totalSales === 0 && (!showOutflow || totalOutflow === 0)) ? `
    <div class="dash-chart-hint">
      <span>No recorded ${showOutflow ? 'sales or outflows' : 'sales'} in this ${granularity === 'daily' ? 'day range' : granularity === 'monthly' ? 'year' : 'period'}.</span>
      ${allSales.length > 0 && granularity === 'daily' && latestSaleMonth ? `<button type="button" class="text-link" data-action="set-chart-period" data-granularity="daily" data-period="${esc(latestSaleMonth)}">Jump to ${esc(monthLabelFull(latestSaleMonth))}</button>` : ''}
      ${allSales.length > 0 && granularity !== 'monthly' ? `<button type="button" class="text-link" data-action="set-chart-granularity" data-granularity="monthly">View Monthly</button>` : ''}
      ${allSales.length > 0 && granularity !== 'yearly' ? `<button type="button" class="text-link" data-action="set-chart-granularity" data-granularity="yearly">View Yearly</button>` : ''}
    </div>
  ` : '';

  return `
    ${controlsHtml}
    <div class="dash-chart-kpis">
      <div><small>Total Sales</small><strong>${money(totalSales)}</strong><span>${totalOrders} order${totalOrders === 1 ? '' : 's'}</span></div>
      <div><small>Purchases &amp; Expenses</small><strong>${money(totalOutflow)}</strong><span>${showOutflow ? 'Shown on chart' : 'Tap ＋ Outflow to compare'}</span></div>
      <div><small>Peak ${unitSingular}</small><strong>${money(peakBucket.sales || 0)}</strong><span>${peakBucket.sales > 0 ? esc(peakBucket.fullLabel) : '—'}</span></div>
      <div><small>Avg / Active ${unitSingular}</small><strong>${money(avgActive)}</strong><span>${activeCount} active ${unitSingular.toLowerCase()}${activeCount === 1 ? '' : 's'}</span></div>
    </div>
    ${noDataHint}
    <div class="dash-chart-shell" data-granularity="${esc(granularity)}" data-series="${showOutflow ? 'both' : 'sales'}">
      <div class="dash-chart-ytitle" aria-hidden="true">Amount (TSh)</div>
      <div class="dash-chart-yaxis" aria-hidden="true">
        <span>${compactAxisAmount(ceiling)}</span>
        <span>${compactAxisAmount(ceiling * 0.75)}</span>
        <span>${compactAxisAmount(ceiling * 0.5)}</span>
        <span>${compactAxisAmount(ceiling * 0.25)}</span>
        <span>0</span>
      </div>
      <div class="dash-chart-plot ${isDense ? 'is-dense' : ''}">
        <div class="dash-chart-gridlines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="dash-chart-cols">${colsHtml}</div>
      </div>
    </div>
    <div class="dash-chart-xtitle">${esc(xAxisCaption)}</div>
  `;
}

function paymentMix(range = dashboardRange) {
  const colors = ['#087f9d', '#ff6a00', '#16a34a', '#7c3aed', '#d97706', '#64748b'];
  const groups = new Map();
  const salesRows = dashboardSales(range);
  for (const sale of salesRows) {
    const rawMethod = sale.paymentMethod || sale.posMethod || sale.method || '';
    const paid = Number(sale.paid || 0);
    const total = Number(sale.total || 0);
    const key = rawMethod || (paid <= 0 && total > 0 ? 'Credit / Unpaid' : 'Cash');
    const prev = groups.get(key) || { amount: 0, count: 0 };
    prev.amount += total;
    prev.count += 1;
    groups.set(key, prev);
  }
  const entries = [...groups].filter(([, v]) => v.amount > 0).sort((a, b) => b[1].amount - a[1].amount).slice(0, 6);
  const total = entries.reduce((s, [, v]) => s + v.amount, 0);
  if (!entries.length) {
    return `
      <div class="dash-chart-empty compact">
        <div class="dash-chart-empty-ico">💳</div>
        <strong>No payment breakdown yet</strong>
        <p>Sales recorded in ${esc(range.toLowerCase())} will appear here by payment channel.</p>
      </div>
    `;
  }
  let pos = 0;
  const stops = entries.map(([, v], i) => {
    const start = pos;
    pos += (v.amount / Math.max(1, total)) * 100;
    return `${colors[i % colors.length]} ${start.toFixed(2)}% ${pos.toFixed(2)}%`;
  }).join(',');
  const legend = entries.map(([name, v], i) => {
    const pct = Math.round((v.amount / Math.max(1, total)) * 100);
    return `
      <div class="donut-legend-row" title="${esc(name)}: ${money(v.amount)} (${v.count} sale${v.count === 1 ? '' : 's'})">
        <i style="background:${colors[i % colors.length]}"></i>
        <span class="donut-legend-name">${esc(name)} <small>(${v.count})</small></span>
        <span class="donut-legend-amt">${money(v.amount)}</span>
        <strong>${pct}%</strong>
      </div>
    `;
  }).join('');
  return `
    <div class="donut-wrap">
      <div class="donut" style="background:conic-gradient(${stops});">
        <div class="donut-center">
          <strong>${compactAxisAmount(total)}</strong>
          <small>${salesRows.length} sale${salesRows.length === 1 ? '' : 's'}</small>
        </div>
      </div>
      <div class="donut-legend">${legend}</div>
    </div>
  `;
}

function recentSalesTable(rows = null) {
  const list = Array.isArray(rows)
    ? rows
    : allFinalizedSales()
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id || '').localeCompare(String(a.id || '')))
        .slice(0, 6);
  return `<div class="table-panel"><div class="table-heading"><h2>Recent transactions</h2><button class="text-link" data-page="sales">View all sales →</button></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Reference</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>${list.length ? list.map(s => `<tr><td><strong>${esc(s.id)}</strong></td><td>${esc(s.customer || 'Walk-in customer')}</td><td>${dateLabel(s.date)}</td><td><strong>${money(s.total)}</strong></td><td><span class="status-pill ${statusClass(s.status)}">${esc(s.status)}</span></td></tr>`).join('') : emptyRow(5, 'No sales transactions recorded yet')}</tbody></table></div></div>`;
}

function renderNoticeBoard() {
  const user = currentWorkspaceUser();
  const isAdmin = isWorkspaceAdministrator();
  const allNotices = Array.isArray(state.notices) ? state.notices : [];

  const published = allNotices
    .filter(n => n.status === 'Published')
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.publishedAt || b.createdAt || '').localeCompare(a.publishedAt || a.createdAt || ''));

  const pendingForAdmin = isAdmin
    ? allNotices.filter(n => n.status === 'Pending').sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    : [];

  const myPending = !isAdmin
    ? allNotices.filter(n => n.status === 'Pending' && n.authorId === user.id).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    : [];

  const formatNoticeTime = (iso) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('en-TZ', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
        timeZone: 'Africa/Dar_es_Salaam'
      }).format(new Date(iso));
    } catch {
      return String(iso).slice(0, 10);
    }
  };

  const unreadCount = published.filter(n => isNoticeUnreadForUser(n)).length;

  const renderPublishedCard = (n) => {
    const priority = (n.priority || 'General').toLowerCase();
    const isUnread = isNoticeUnreadForUser(n);
    return `
      <article class="notice-card ${n.pinned ? 'is-pinned' : ''} ${priority === 'urgent' ? 'is-urgent' : ''} ${isUnread ? 'is-unread' : ''}">
        <div class="notice-card-top">
          <div class="notice-card-heading">
            ${n.pinned ? '<span title="Pinned announcement">📌</span>' : ''}
            <strong>${esc(n.title)}</strong>
            <span class="notice-priority-pill priority-${esc(priority)}">${esc(n.priority || 'General')}</span>
            ${isUnread ? '<span class="notice-unread-dot">NEW</span>' : ''}
          </div>
          <div class="notice-card-actions">
            ${isUnread ? `<button type="button" class="button small" data-action="mark-notice-read" data-id="${esc(n.id)}" title="Mark announcement as read">✓ Read</button>` : ''}
            ${isAdmin ? `
              <button type="button" class="button small" data-action="pin-notice" data-id="${esc(n.id)}" title="${n.pinned ? 'Unpin notice' : 'Pin to top'}">${n.pinned ? 'Unpin' : '📌 Pin'}</button>
              <button type="button" class="button small" data-action="edit-notice" data-id="${esc(n.id)}">Edit</button>
              <button type="button" class="button small danger-action" data-action="delete-notice" data-id="${esc(n.id)}">Delete</button>
            ` : ''}
          </div>
        </div>
        <p class="notice-card-body">${esc(n.message)}</p>
        <div class="notice-card-meta">
          <span>Posted by <strong>${esc(n.authorName || 'Administrator')}</strong> (${esc(n.authorRole || 'Staff')})${n.approvedBy && n.approvedBy !== n.authorName ? ` · Approved by <strong>${esc(n.approvedBy)}</strong>` : ''}</span>
          <span>${esc(formatNoticeTime(n.publishedAt || n.createdAt))}</span>
        </div>
      </article>
    `;
  };

  const renderPendingCard = (n, forAdmin) => `
    <article class="notice-card is-pending">
      <div class="notice-card-top">
        <div class="notice-card-heading">
          <span>⏳</span>
          <strong>${esc(n.title)}</strong>
          <span class="notice-priority-pill priority-${esc((n.priority || 'General').toLowerCase())}">${esc(n.priority || 'General')}</span>
          <span class="notice-pending-badge">Awaiting Approval</span>
        </div>
        <div class="notice-card-actions">
          ${forAdmin ? `
            <button type="button" class="button small primary" data-action="approve-notice" data-id="${esc(n.id)}">✓ Approve &amp; Publish</button>
            <button type="button" class="button small danger-action" data-action="reject-notice" data-id="${esc(n.id)}">✕ Reject</button>
          ` : `
            <button type="button" class="button small danger-action" data-action="delete-notice" data-id="${esc(n.id)}">Withdraw</button>
          `}
        </div>
      </div>
      <p class="notice-card-body">${esc(n.message)}</p>
      <div class="notice-card-meta">
        <span>Submitted by <strong>${esc(n.authorName || 'Staff')}</strong> (${esc(n.authorRole || 'User')})</span>
        <span>${esc(formatNoticeTime(n.createdAt))}</span>
      </div>
    </article>
  `;

  return `
    <section class="notice-board-panel" aria-label="Team Notice Board">
      <div class="notice-board-head">
        <div class="notice-board-title-wrap">
          <div class="notice-board-icon" aria-hidden="true">📢</div>
          <div>
            <h2>Team Notice Board ${pendingForAdmin.length ? `<span class="notice-pending-badge">⏳ ${pendingForAdmin.length} pending approval</span>` : ''}</h2>
            <p>${isAdmin ? 'Broadcast announcements to all staff and review team notice requests.' : 'Official announcements from management — submit a notice for administrator approval.'}</p>
          </div>
        </div>
          <div class="notice-board-head-actions">
            ${unreadCount ? `<button type="button" class="button small" data-action="mark-all-notices-read">✓ Mark all read (${unreadCount})</button>` : ''}
            <button type="button" class="button primary small" data-action="new-notice">
              ${isAdmin ? '＋ Post Announcement' : '＋ Submit Notice'}
            </button>
          </div>
      </div>
      <div class="notice-list">
        ${published.length ? published.map(renderPublishedCard).join('') : '<div class="notice-empty-box">No announcements posted yet. Use the button above to share updates with your team.</div>'}
      </div>
      ${pendingForAdmin.length ? `
        <div class="notice-pending-section">
          <h3>⏳ Pending Team Announcements (${pendingForAdmin.length})</h3>
          <div class="notice-list">
            ${pendingForAdmin.map(n => renderPendingCard(n, true)).join('')}
          </div>
        </div>
      ` : ''}
      ${myPending.length ? `
        <div class="notice-pending-section">
          <h3>⏳ Your Submissions Awaiting Admin Approval (${myPending.length})</h3>
          <div class="notice-list">
            ${myPending.map(n => renderPendingCard(n, false)).join('')}
          </div>
        </div>
      ` : ''}
    </section>
  `;
}

function renderDashboard() {
  const user = currentWorkspaceUser();
  const canSales = canViewPage('sales', user);
  const canPOS = canViewPage('pos', user);
  const canInventory = canViewPage('inventory', user) || canViewPage('products', user);
  const canCustomers = canViewPage('customers', user);
  const canSuppliers = canViewPage('suppliers', user);
  const canExpenses = canViewPage('expenses', user);
  const canAccounting = canViewPage('accounting', user);
  const canReports = canViewPage('reports', user);

  const rangeSalesList = dashboardSales(dashboardRange);
  const monthSales = rangeSalesList.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
  const receivable = accountOutstandingTotal('Customer');
  const payable = accountOutstandingTotal('Supplier');
  const activeProds = (state.products || []).filter(p => p && p.status !== 'Draft');
  const outCount = activeProds.filter(p => (Number(p.stock) || 0) <= 0).length;
  const lowOnlyCount = activeProds.filter(p => (Number(p.stock) || 0) > 0 && (Number(p.stock) || 0) <= (Number(p.low) || 0)).length;
  const low = outCount + lowOnlyCount;

  const metrics = [];
  if (canSales || canReports) {
    metrics.push(metric('Total sales', money(monthSales), '↗', `${dashboardRange} · ${rangeSalesList.length} transaction${rangeSalesList.length === 1 ? '' : 's'}`));
    metrics.push(metric('Orders', String(allFinalizedSales().length), '▤', `${rangeSalesList.length} in period · all channels`));
  }
  if (canCustomers || canAccounting) {
    metrics.push(metric('To collect', money(receivable), '◷', `${state.customers.filter(c => c.balance > 0).length} customers · outstanding`, 'down'));
  }
  if (canInventory) {
    metrics.push(metric('Stock alerts', String(low), '⚑', low ? `${outCount} out of stock · ${lowOnlyCount} low` : 'All stock levels healthy', low ? 'down' : 'up'));
  }

  const quickActions = [];
  if (canPOS && canPerformAction('add-cart')) {
    quickActions.push(`<button class="quick-action" data-page="pos"><span class="quick-icon">▦</span><span class="quick-copy"><strong>Open point of sale</strong><small>Start a quick checkout</small></span><span class="quick-arrow">›</span></button>`);
  }
  if (canSales && canPerformAction('new-order')) {
    quickActions.push(`<button class="quick-action" data-action="new-order"><span class="quick-icon">↗</span><span class="quick-copy"><strong>Create sales order</strong><small>For a customer or business</small></span><span class="quick-arrow">›</span></button>`);
  }
  if (canInventory && canPerformAction('new-product')) {
    quickActions.push(`<button class="quick-action" data-action="new-product"><span class="quick-icon">＋</span><span class="quick-copy"><strong>Add a product</strong><small>Update your catalogue</small></span><span class="quick-arrow">›</span></button>`);
  }
  if ((canAccounting || canCustomers || canSuppliers) && canPerformAction('record-payment')) {
    quickActions.push(`<button class="quick-action" data-action="record-payment"><span class="quick-icon">◈</span><span class="quick-copy"><strong>Record a payment</strong><small>Customer or supplier account</small></span><span class="quick-arrow">›</span></button>`);
  }
  if ((canExpenses || canAccounting) && canPerformAction('new-expense')) {
    quickActions.push(`<button class="quick-action" data-action="new-expense"><span class="quick-icon">🧾</span><span class="quick-copy"><strong>Record an expense</strong><small>Log cost, payment &amp; receipt</small></span><span class="quick-arrow">›</span></button>`);
  }

  const notes = [];
  if ((canSuppliers || canAccounting) && payable > 0) notes.push(`${money(payable)} payable to suppliers`);
  if (canInventory) notes.push(`${low} low stock items`);

  return `
    ${heading(esc(greetingTitle()), 'Here’s what’s happening with your business today.', `
      <select class="select-control" id="dashboard-range">
        <option ${dashboardRange === 'This month' ? 'selected' : ''}>This month</option>
        <option ${dashboardRange === 'This week' ? 'selected' : ''}>This week</option>
        <option ${dashboardRange === 'Today' ? 'selected' : ''}>Today</option>
        <option ${dashboardRange === 'All time' ? 'selected' : ''}>All time</option>
      </select>
      ${canPerformAction('new-expense') ? '<button class="button" data-action="new-expense"><span>＋</span> Record expense</button>' : ''}
      ${canPerformAction('new-order') ? '<button class="button primary" data-action="new-order"><span>＋</span> New sale</button>' : ''}
    `)}
    ${renderNoticeBoard()}
    ${metrics.length ? `<section class="metric-grid">${metrics.join('')}</section>` : ''}
      ${getEffectiveBusinessMode() === 'wholesale' ? renderWholesaleDashboardPulse() : ''}
      ${(canSales || canReports) ? `
    <section class="dashboard-grid">
      <article class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Sales</h2><p class="panel-subtitle">${getDashChartConfig().granularity === 'daily' ? 'Daily sales · amount vs days' : getDashChartConfig().granularity === 'monthly' ? 'Monthly sales · amount vs months' : 'Yearly sales · amount vs years'}</p></div><div class="legend"><span><i style="background:var(--brand-chart, #087f9d)"></i>Sales</span>${getDashChartConfig().showOutflow ? '<span><i style="background:#ff6a00"></i>Purchases &amp; Expenses</span>' : ''}</div></div>
        ${barChart()}
      </article>
      <article class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Sales by payment method</h2><p class="panel-subtitle">Share of transaction value · ${esc(dashboardRange.toLowerCase())}</p></div>${canReports ? '<button class="text-link" data-page="reports">Details</button>' : ''}</div>
        ${paymentMix(dashboardRange)}
      </article>
    </section>
    ` : ''}
    <section class="recent-grid">
      ${canSales ? recentSalesTable() : '<article class="table-panel"><div class="empty-state">No sales activity allowed for this account.</div></article>'}
      <aside class="quick-panel">
        <div class="panel-header"><div><h2 class="panel-title">Quick actions</h2><p class="panel-subtitle">Get the important things done</p></div></div>
        <div class="quick-list">
          ${quickActions.length ? quickActions.join('') : '<div class="empty-state" style="padding:16px">No quick actions authorized.</div>'}
        </div>
        ${notes.length ? `<div class="inline-note" style="margin-top:14px">${esc(notes.join(' · '))}</div>` : ''}
      </aside>
    </section>
  `;
}

// Point of Sale (POS)
function compareProductNames(a, b) {
  return String(a || '').localeCompare(String(b || ''), 'en', { sensitivity: 'base', numeric: true });
}

function sortProducts(products) {
  return [...products].sort((a, b) => compareProductNames(a.name, b.name) || compareProductNames(a.id, b.id));
}

function activeProducts() {
  return sortProducts(state.products.filter(p => p.status !== 'Draft'));
}

let posShowAll = false;
let posCartSheetOpen = false;

function getPosSortMode() {
  const saved = localStorage.getItem('tide-erp-pos-sort');
  if (saved === 'fast' || saved === 'az') return saved;
  return window.innerWidth <= 760 ? 'fast' : 'az';
}

function getPosFastMovingScores() {
  const scores = new Map();
  const cutoffMs = Date.now() - 60 * 86400000;
  const rows = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.sales || []);
  const byName = new Map();
  for (const p of (state.products || [])) {
    const k = String(p.name || '').trim().toLowerCase();
    if (k && !byName.has(k)) byName.set(k, p.id);
  }
  for (const r of rows) {
    if (!r || r.status === 'Cancelled' || (r.source === 'POS' && r.status === 'Draft')) continue;
    const dt = Date.parse(String(r.date || r.createdAt || '').slice(0, 10) + 'T00:00:00Z');
    const weight = (Number.isFinite(dt) && dt >= cutoffMs) ? 2 : 1;
    for (const item of (r.items || [])) {
      const pid = item.productId || byName.get(String(item.product || item.productName || '').trim().toLowerCase());
      if (!pid) continue;
      const qty = Math.max(0, Number(item.qty) || 0);
      if (qty <= 0) continue;
      const prev = scores.get(pid) || { score: 0, sold: 0 };
      prev.score += (qty + 1.5) * weight;
      prev.sold += qty;
      scores.set(pid, prev);
    }
  }
  return scores;
}

function getPosFilteredProducts(term = '', scores = null) {
  const norm = String(term || '').trim().toLowerCase();
  const list = activeProducts().filter(p => {
    if (posCategory && p.category !== posCategory) return false;
    if (!norm) return true;
    return `${p.name} ${p.category || ''} ${p.id || ''} ${p.sku || ''} ${p.barcode || ''} ${p.batchNumber || ''}`.toLowerCase().includes(norm);
  });
  if (getPosSortMode() === 'fast') {
    const map = scores || getPosFastMovingScores();
    list.sort((a, b) => {
      const aIn = (Number(a.stock) || 0) > 0 ? 1 : 0;
      const bIn = (Number(b.stock) || 0) > 0 ? 1 : 0;
      if (bIn !== aIn) return bIn - aIn;
      const sa = map.get(a.id)?.score || 0;
      const sb = map.get(b.id)?.score || 0;
      if (sb !== sa) return sb - sa;
      return compareProductNames(a.name, b.name) || compareProductNames(a.id, b.id);
    });
  }
  return list;
}

function productCards(products, options = {}) {
  const isPhone = window.innerWidth <= 760;
  const sortMode = getPosSortMode();
  const scores = options.scores || (sortMode === 'fast' ? getPosFastMovingScores() : null);
  const cartMap = new Map(posCart.map(l => [l.id, l.qty]));
  const limit = (!isPhone || posShowAll || options.noLimit) ? products.length : (options.isSearching ? 120 : 80);
  const slice = products.slice(0, limit);
  const cards = slice.map((p, idx) => {
    const qty = cartMap.get(p.id) || 0;
    const stock = Number(p.stock) || 0;
    const outOfStock = stock <= 0;
    const score = scores ? (scores.get(p.id)?.score || 0) : 0;
    const isTop = sortMode === 'fast' && score > 0 && idx < 12 && !outOfStock;
    return `
    <div class="product-card${qty > 0 ? ' in-cart' : ''}${outOfStock ? ' is-oos' : ''}" role="button" tabindex="0" data-action="add-cart" data-id="${esc(p.id)}" data-pos-score="${score.toFixed(1)}">
      <span class="product-swatch">${esc(p.name.slice(0, 1))}</span>
      <span class="pos-card-flags pos-mobile-only">
        ${isTop ? '<span class="pos-top-badge">🔥 Top</span>' : '<span></span>'}
        <span class="pos-card-qty-badge"${qty > 0 ? '' : ' hidden'}>${qty > 0 ? `×${qty}` : ''}</span>
      </span>
      <strong>${esc(p.name)}</strong>
      <small class="${outOfStock ? 'pos-oos-text' : ''}">${outOfStock ? 'Out of stock' : `${stock} ${esc(p.unit)} in stock`}</small>
      <span class="product-price">${money(p.price)}<span class="pos-add-plus" style="color:#a1adb2">＋</span></span>
      <div class="pos-inline-stepper pos-mobile-only">
        <button type="button" class="pos-step-btn" data-action="cart-qty" data-id="${esc(p.id)}" data-delta="-1" aria-label="Decrease quantity">−</button>
        <input type="number" inputmode="decimal" step="any" min="0" class="pos-qty-input" data-pos-qty-id="${esc(p.id)}" value="${qty > 0 ? qty : 0}" aria-label="Quantity for ${esc(p.name)}">
        <button type="button" class="pos-step-btn is-plus" data-action="cart-qty" data-id="${esc(p.id)}" data-delta="1" aria-label="Increase quantity">＋</button>
      </div>
    </div>
  `;
  }).join('');
  if (!cards) return `<div class="empty-state">No matching products.</div>`;
  const moreBtn = products.length > limit
    ? `<button type="button" class="pos-show-all-btn pos-mobile-only" data-action="pos-show-all">Show all ${products.length} products (+${products.length - limit} more)</button>`
    : '';
  return cards + moreBtn;
}

function cartLines() {
  return posCart.map(line => `
    <div class="cart-line" data-cart-id="${esc(line.id)}">
      <span class="quick-icon">${esc(line.name.slice(0, 1))}</span>
      <span class="cart-line-copy"><strong>${esc(line.name)}</strong><small>${money(line.price)} each · ${money(line.qty * line.price)}</small></span>
      <span class="qty-control">
        <button type="button" data-action="cart-qty" data-id="${esc(line.id)}" data-delta="-1" aria-label="Decrease quantity">−</button>
        <input type="number" inputmode="decimal" step="any" min="0" class="cart-qty-input" data-pos-qty-id="${esc(line.id)}" value="${line.qty}" aria-label="Quantity for ${esc(line.name)}">
        <button type="button" data-action="cart-qty" data-id="${esc(line.id)}" data-delta="1" aria-label="Increase quantity">＋</button>
      </span>
    </div>
  `).join('') || `<div class="empty-state" style="padding:23px">Add a product to begin checkout.</div>`;
}

function renderMobilePosCartBar(total, totalQty) {
  if (posCart.length) {
    return `
      <div class="mobile-pos-cart-bar">
        <button type="button" class="mobile-pos-bar-summary" data-action="open-pos-cart">
          <small>🛒 ${totalQty} item${totalQty === 1 ? '' : 's'} · ${esc(posMethod)}</small>
          <strong>${money(total)}</strong>
        </button>
        <div class="mobile-pos-bar-actions">
          <button type="button" class="mobile-pos-bar-btn is-cart" data-action="open-pos-cart">Cart</button>
          <button type="button" class="mobile-pos-bar-btn is-pay" data-action="complete-pos-print">Pay &amp; 🧾</button>
        </div>
      </div>
    `;
  }
  if (lastCompletedPosSaleId && (state.orders.some(o => o.id === lastCompletedPosSaleId) || state.sales.some(s => s.id === lastCompletedPosSaleId))) {
    return `
      <div class="mobile-pos-reprint-bar">
        <span>✓ <strong>${esc(lastCompletedPosSaleId)}</strong> saved</span>
        <button type="button" class="mobile-pos-bar-btn is-cart" data-action="print-thermal-receipt" data-id="${esc(lastCompletedPosSaleId)}">🧾 Reprint</button>
      </div>
    `;
  }
  return '';
}

function setPosCartSheetOpen(open) {
  posCartSheetOpen = Boolean(open) && window.innerWidth <= 760;
  document.querySelector('.cart-panel')?.classList.toggle('is-sheet-open', posCartSheetOpen);
  document.getElementById('pos-cart-backdrop')?.classList.toggle('open', posCartSheetOpen);
  document.body.classList.toggle('pos-sheet-open', posCartSheetOpen);
}

function syncPosCardEl(productId) {
  if (!productId) return;
  const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(productId) : productId.replace(/"/g, '\\"');
  const card = document.querySelector(`#pos-products .product-card[data-id="${escaped}"]`);
  if (!card) return;
  const line = posCart.find(l => l.id === productId);
  const qty = line ? line.qty : 0;
  card.classList.toggle('in-cart', qty > 0);
  const input = card.querySelector('.pos-qty-input');
  if (input && document.activeElement !== input) {
    input.value = String(qty);
  }
  const badge = card.querySelector('.pos-card-qty-badge');
  if (badge) {
    badge.textContent = qty > 0 ? `×${qty}` : '';
    badge.hidden = qty <= 0;
  }
}

function refreshPosDomInPlace(changedProductId = null) {
  if (page !== 'pos') { render(); return; }
  const total = posCart.reduce((sum, line) => sum + line.qty * line.price, 0);
  const totalQty = posCart.reduce((sum, line) => sum + line.qty, 0);
  const taxBreakdown = calculateTaxBreakdown(total, state.vatEnabled !== false, state.vatRate || 18);

  if (changedProductId) {
    syncPosCardEl(changedProductId);
  } else {
    document.querySelectorAll('#pos-products .product-card').forEach(el => syncPosCardEl(el.dataset.id));
  }

  const cartEl = document.getElementById('pos-cart');
  if (cartEl) {
    const activeCartQtyId = document.activeElement?.classList?.contains('cart-qty-input') ? document.activeElement.dataset.posQtyId : null;
    if (activeCartQtyId && changedProductId === activeCartQtyId && posCart.some(l => l.id === activeCartQtyId)) {
      const line = posCart.find(l => l.id === activeCartQtyId);
      const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(activeCartQtyId) : activeCartQtyId.replace(/"/g, '\\"');
      const copySmall = cartEl.querySelector(`.cart-line[data-cart-id="${escaped}"] .cart-line-copy small`);
      if (copySmall && line) copySmall.textContent = `${money(line.price)} each · ${money(line.qty * line.price)}`;
    } else {
      cartEl.innerHTML = cartLines();
    }
  }

  const sub = document.getElementById('pos-cart-subtitle');
  if (sub) sub.textContent = `${posCart.length} item${posCart.length === 1 ? '' : 's'} (${totalQty} qty)${posDraftOrderId ? ' · draft saved locally' : ''}`;

  const taxHost = document.getElementById('pos-tax-summary');
  if (taxHost) taxHost.innerHTML = renderTaxSummaryHTML(taxBreakdown, money);

  const empty = !posCart.length;
  document.querySelectorAll('[data-action="save-pos-draft"], [data-action="hold-pos-cart"]').forEach(b => { b.disabled = empty; });
  document.querySelectorAll('[data-action="complete-pos"]').forEach(b => {
    b.disabled = empty;
    b.textContent = `Complete sale · ${money(total)}`;
  });
  document.querySelectorAll('[data-action="complete-pos-print"]').forEach(b => {
    b.disabled = empty;
    if (b.classList.contains('pos-sheet-print-btn')) b.textContent = `Pay & 🧾 Print · ${money(total)}`;
  });

  const barHost = document.getElementById('mobile-pos-cart-bar-host');
  if (barHost) barHost.innerHTML = renderMobilePosCartBar(total, totalQty);

  updatePosBankHint(total);

  if (empty && posCartSheetOpen) setPosCartSheetOpen(false);
}

function updatePosBankHint(cartTotal = null) {
  const hintEl = document.getElementById('pos-bank-hint');
  if (!hintEl) return;
  const input = document.getElementById('pos-bank-deposited');
  const raw = String(input?.value ?? '').trim();
  if (raw === '') {
    hintEl.textContent = '';
    hintEl.className = 'pos-bank-hint';
    return;
  }
  const banked = Math.max(0, Number(raw) || 0);
  const total = cartTotal !== null ? cartTotal : posCart.reduce((sum, line) => sum + line.qty * line.price, 0);
  const diff = banked - total;
  if (diff > 0) {
    hintEl.textContent = `+${money(diff)} above this sale`;
    hintEl.className = 'pos-bank-hint bank-txt-excess';
  } else if (diff < 0) {
    hintEl.textContent = `−${money(Math.abs(diff))} below this sale`;
    hintEl.className = 'pos-bank-hint bank-txt-short';
  } else {
    hintEl.textContent = 'Matches sale total ✓';
    hintEl.className = 'pos-bank-hint bank-txt-balanced';
  }
}

function setPosLineQty(id, rawValue, { removeIfZero = false } = {}) {
  const product = state.products.find(p => p.id === id);
  if (!product) return;
  const trimmed = String(rawValue ?? '').trim();
  if (trimmed === '') {
    if (removeIfZero) {
      posCart = posCart.filter(l => l.id !== id);
      refreshPosDomInPlace(id);
    }
    return;
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return;
  if (num <= 0) {
    if (removeIfZero) {
      posCart = posCart.filter(l => l.id !== id);
      refreshPosDomInPlace(id);
    }
    return;
  }
  const line = posCart.find(l => l.id === id);
  if (line) line.qty = num;
  else posCart.push({ id: product.id, name: product.name, price: product.price, qty: num });
  refreshPosDomInPlace(id);
}

function holdPOSCart() {
  if (!posCart.length) return;
  savePOSDraft();
  posCart = [];
  posDraftOrderId = '';
  posCustomer = 'Walk-in customer';
  posMethod = 'Cash';
  setPosCartSheetOpen(false);
  toast('Order held — ready for next customer');
  render();
}

function renderPOS() {
  const total = posCart.reduce((sum, line) => sum + line.qty * line.price, 0);
  const totalQty = posCart.reduce((sum, line) => sum + line.qty, 0);
  const taxBreakdown = calculateTaxBreakdown(total, state.vatEnabled !== false, state.vatRate || 18);
  const sortMode = getPosSortMode();
  const scores = sortMode === 'fast' ? getPosFastMovingScores() : null;
  const allActive = activeProducts();
  const filtered = getPosFilteredProducts('', scores);
  const heldDrafts = (state.orders || []).filter(o => o.source === 'POS' && o.status === 'Draft');
  const methods = ['Cash', 'M-Pesa', 'Credit', 'Card', 'Bank transfer'];

  return `
    ${heading('Point of sale', posDraftOrderId ? `Editing saved draft ${esc(posDraftOrderId)} · ${esc(state.branch)}` : `Fast checkout · ${esc(state.branch)}`, `
      <span class="status-pill ${navigator.onLine ? 'paid' : 'pending'}">${navigator.onLine ? 'Online' : 'Offline ready'}</span>
      <button class="button" data-action="save-pos-draft" ${posCart.length ? '' : 'disabled'}>Save draft</button>
      ${shouldShowBankDeposits() && canPerformAction('record-bank-deposit') ? `<button class="button" data-action="record-bank-deposit" data-date="${esc(today())}">🏦 Daily bank</button>` : ''}
      <button class="button" data-page="sales">Sales &amp; orders</button>
      <button class="button" data-action="clear-cart">Clear cart</button>
    `)}
    ${heldDrafts.length ? `
      <div class="pos-held-strip pos-mobile-only" aria-label="Held customer orders">
        <span class="pos-held-label">⏸ Waiting (${heldDrafts.length}):</span>
        <div class="pos-held-chips">
          ${heldDrafts.map(d => `
            <button type="button" class="pos-held-chip${d.id === posDraftOrderId ? ' active' : ''}" data-action="resume-pos" data-id="${esc(d.id)}">
              ${esc(d.customer === 'Walk-in customer' ? d.id.replace('POS-DRAFT-', '#') : d.customer)} · ${money(d.total || 0)}
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}
    <section class="pos-layout">
      <article class="table-panel">
        <div class="toolbar pos-toolbar">
          <div class="toolbar-left">
            <label class="search-box pos-search-wrap"><input id="pos-search" placeholder="Find product or scan barcode… (/ to search)" aria-label="Search POS products" autocomplete="off"><button type="button" class="pos-search-clear pos-mobile-only" id="pos-search-clear" data-action="pos-clear-search" aria-label="Clear search" hidden>✕</button></label>
            <button type="button" class="button small" data-action="open-barcode-scanner" data-scan-target="pos" title="Scan product barcode with camera or USB scanner">📷 Scan</button>
            <select class="select-control" id="pos-category">
              <option value="">All categories</option>
              ${[...new Set(allActive.map(p => p.category))].map(c => `<option ${posCategory === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
            <div class="pos-sort-toggle pos-mobile-only" role="group" aria-label="Sort products">
              <button type="button" class="pos-sort-btn${sortMode === 'fast' ? ' active' : ''}" data-action="set-pos-sort" data-sort="fast">🔥 Fast</button>
              <button type="button" class="pos-sort-btn${sortMode === 'az' ? ' active' : ''}" data-action="set-pos-sort" data-sort="az">A–Z</button>
            </div>
          </div>
          <div class="toolbar-right">
            <span class="muted" style="font-size:10px">${allActive.length} active products</span>
          </div>
        </div>
        <div class="product-grid" id="pos-products">
          ${productCards(filtered, { scores })}
        </div>
        <div id="mobile-pos-cart-bar-host">${renderMobilePosCartBar(total, totalQty)}</div>
      </article>
      <div class="pos-cart-backdrop${posCartSheetOpen ? ' open' : ''}" id="pos-cart-backdrop" data-action="close-pos-cart" aria-hidden="true"></div>
      <aside class="cart-panel panel${posCartSheetOpen ? ' is-sheet-open' : ''}">
        <div class="panel-header">
          <div><h2 class="panel-title">Current sale</h2><p class="panel-subtitle" id="pos-cart-subtitle">${posCart.length} item${posCart.length === 1 ? '' : 's'} (${totalQty} qty)${posDraftOrderId ? ' · draft saved locally' : ''}</p></div>
          <div class="pos-cart-head-right">
            <span class="quick-icon pos-desktop-only">▦</span>
            <button type="button" class="pos-sheet-close pos-mobile-only" data-action="close-pos-cart" aria-label="Back to products">✕ Back</button>
          </div>
        </div>
        <div class="field" style="margin-top:15px">
          <label>Customer</label>
          <select id="pos-customer">
            <option ${posCustomer === 'Walk-in customer' ? 'selected' : ''}>Walk-in customer</option>
            ${state.customers.filter(c => c.status !== 'Inactive' || c.name === state.orders.find(o => o.id === posDraftOrderId)?.customer).map(c => `<option ${posCustomer === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="cart-list" id="pos-cart">${cartLines()}</div>
        <div id="pos-tax-summary">${renderTaxSummaryHTML(taxBreakdown, money)}</div>
        ${shouldShowOrderBankDeposit() ? `
        <div class="field pos-bank-deposit-field">
          <label for="pos-bank-deposited">🏦 Amount sent to bank (optional)</label>
          <input id="pos-bank-deposited" type="number" min="0" step="any" placeholder="e.g. ${Math.round(total) || 0}" inputmode="decimal">
          <small id="pos-bank-hint" class="pos-bank-hint"></small>
        </div>` : ''}
        <div class="field pos-method-field">
          <label>Payment method</label>
          <div class="pos-method-chips pos-mobile-only" role="group" aria-label="Payment method">
            ${methods.map(m => `<button type="button" class="pos-method-chip${posMethod === m ? ' active' : ''}" data-action="set-pos-method" data-method="${esc(m)}">${esc(m === 'Bank transfer' ? 'Bank' : m)}</button>`).join('')}
          </div>
          <select id="pos-method">
            ${['Cash', 'M-Pesa', 'Bank transfer', 'Card', 'Credit'].map(method => `<option ${posMethod === method ? 'selected' : ''}>${method}</option>`).join('')}
          </select>
        </div>
        <div class="pos-sheet-cta-row pos-mobile-only">
          <button type="button" class="button pos-hold-btn" data-action="hold-pos-cart" ${posCart.length ? '' : 'disabled'}>⏸ Hold</button>
          <button type="button" class="button primary pos-sheet-print-btn" data-action="complete-pos-print" ${posCart.length ? '' : 'disabled'}>Pay &amp; 🧾 Print · ${money(total)}</button>
        </div>
        <button class="button primary" data-action="complete-pos" ${posCart.length ? '' : 'disabled'}>Complete sale · ${money(total)}</button>
        ${lastCompletedPosSaleId && (state.orders.some(o => o.id === lastCompletedPosSaleId) || state.sales.some(s => s.id === lastCompletedPosSaleId)) ? `
          <div class="pos-last-receipt-bar">
            <span>Last sale: <strong>${esc(lastCompletedPosSaleId)}</strong></span>
            <button type="button" class="button small" data-action="print-thermal-receipt" data-id="${esc(lastCompletedPosSaleId)}">🧾 Print last receipt</button>
          </div>
        ` : ''}
        <p class="panel-subtitle" style="text-align:center;line-height:1.5;margin-top:10px">Changes saved automatically in IndexedDB storage.</p>
      </aside>
    </section>
  `;
}

function addToCart(id) {
  const product = state.products.find(p => p.id === id);
  if (!product) return;
  const line = posCart.find(l => l.id === id);
  if (line) line.qty++;
  else posCart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  const nextQty = line ? line.qty : 1;
  if ((Number(product.stock) || 0) < nextQty) {
    toast(`Only ${Number(product.stock) || 0} ${product.unit || ''} of ${product.name} in stock`);
  }
  refreshPosDomInPlace(id);
}

function savePOSDraft() {
  if (!posCart.length) return;
  const total = posCart.reduce((sum, line) => sum + line.qty * line.price, 0);
  const draftId = posDraftOrderId || idFor('POS-DRAFT', state.orders);
  const items = posCart.map(l => {
    const prod = state.products.find(p => p.id === l.id);
    return { productId: l.id, product: l.name, qty: l.qty, unitPrice: l.price, unitCost: Number(prod?.cost) || 0 };
  });
  const existing = state.orders.find(o => o.id === draftId);
  const actor = currentWorkspaceUser();
  const nowIso = new Date().toISOString();
  const order = {
    ...(existing || {}),
    id: draftId,
    source: 'POS',
    customer: posCustomer,
    date: today(),
    due: today(),
    createdAt: existing?.createdAt || nowIso,
    createdBy: existing?.createdBy || actor.name || 'User',
    createdById: existing?.createdById || actor.id || '',
    subtotal: total,
    discount: 0,
    total,
    status: 'Draft',
    paid: 0,
    posMethod,
    items
  };
  if (existing) {
    state.orders = state.orders.map(o => o.id === draftId ? order : o);
  } else {
    state.orders.unshift(order);
  }
  posDraftOrderId = draftId;
  recordActivity(existing ? 'POS draft updated' : 'POS draft saved', `${order.customer} · ${money(total)}`, draftId);
  saveState();
  toast(`Draft ${draftId} saved`);
  render();
}

function completePOS() {
  if (!posCart.length) return;
  const method = document.getElementById('pos-method')?.value || posMethod;
  const customer = document.getElementById('pos-customer')?.value || posCustomer;
  if (method.toLowerCase().includes('credit') && (!customer || customer === 'Walk-in customer')) {
    toast('Credit sales for due payment require a registered customer account');
    return;
  }
  const total = posCart.reduce((sum, line) => sum + line.qty * line.price, 0);
  const existing = state.orders.find(order => order.id === posDraftOrderId && order.source === 'POS' && order.status === 'Draft');
  const creditCustomer = state.customers.find(item => item.name === customer), creditLimit = Number(creditCustomer?.creditLimit) || 0;
  if (method === 'Credit' && creditLimit > 0) {
    const prof = getCustomerCreditProfile(creditCustomer);
    if (prof.outstanding + total > creditLimit) {
      toast(`Credit limit exceeded for ${customer} · Limit ${money(creditLimit)}, Current debt ${money(prof.outstanding)}, Available ${money(prof.available)}`);
      return;
    }
  }

  for (const line of posCart) {
    const product = state.products.find(p => p.id === line.id);
    if (!product || product.stock < line.qty) {
      toast(`Insufficient stock for ${product?.name || 'an item'} (${product?.stock || 0} in stock)`);
      return;
    }
  }

  const saleId = existing?.id || idFor('POS', state.sales);
  const changedProducts = [];
  for (const line of posCart) {
    const product = state.products.find(p => p.id === line.id);
    if (product) {
      const before = product.stock;
      product.stock = Math.max(0, product.stock - line.qty);
      state.stockMovements.unshift({
        id: idFor('STK', state.stockMovements),
        productId: product.id,
        product: product.name,
        date: today(),
        before,
        after: product.stock,
        delta: product.stock - before,
        reason: `POS sale ${saleId}`,
        user: currentWorkspaceUser().name
      });
      changedProducts.push(product);
    }
  }

  const items = posCart.map(l => {
    const prod = state.products.find(p => p.id === l.id);
    return { productId: l.id, product: l.name, qty: l.qty, unitPrice: l.price, unitCost: Number(prod?.cost) || 0 };
  });
  const actor = currentWorkspaceUser();
  const nowIso = new Date().toISOString();
  const createdAt = existing?.createdAt || nowIso;
  const createdBy = existing?.createdBy || actor.name || 'User';
  const createdById = existing?.createdById || actor.id || '';
  const posBankRaw = String(document.getElementById('pos-bank-deposited')?.value ?? '').trim();
  const hasPosBank = posBankRaw !== '' && Number.isFinite(Number(posBankRaw)) && Number(posBankRaw) >= 0;
  const bankDeposited = hasPosBank ? Number(posBankRaw) : (existing?.bankDeposited !== undefined ? Number(existing.bankDeposited) : undefined);
  const sale = {
    id: saleId, orderId: saleId, customer, date: today(),
    createdAt, createdBy, createdById,
    total, method, status: method === 'Credit' ? 'Pending' : 'Paid',
    channel: 'POS', items,
    ...(bankDeposited !== undefined ? { bankDeposited } : {})
  };
  state.sales.unshift(sale);

  const order = {
    ...(existing || {}),
    id: saleId, source: 'POS', customer, date: today(), due: today(),
    createdAt, createdBy, createdById,
    subtotal: total, discount: 0, total, status: 'Final',
    finalAt: nowIso, paid: method === 'Credit' ? 0 : total,
    posMethod: method, invoiceId: sale.id, items,
    ...(bankDeposited !== undefined ? { bankDeposited } : {})
  };

  if (existing) state.orders = state.orders.map(item => item.id === existing.id ? order : item);
  else state.orders.unshift(order);

  if (customer !== 'Walk-in customer' && state.customers.some(item => item.name === customer)) {
    postAccountEntry({ partyType: 'Customer', party: customer, type: 'Debit', amount: total, memo: `POS sale ${sale.id}`, sourceType: 'sales', sourceId: sale.id, relatedId: sale.id });
    if (method !== 'Credit') {
      postAccountEntry({ partyType: 'Customer', party: customer, type: 'Credit', amount: total, memo: `Payment · ${method} · ${sale.id}`, sourceType: 'sales-payment', sourceId: sale.id, relatedId: sale.id });
    }
  }

  if (!navigator.onLine) state.queue.push(sale.id);
  recordActivity('POS sale completed', `${customer} · ${money(total)} · ${method}`, sale.id);
  lastCompletedPosSaleId = sale.id;
  posCart = [];
  posDraftOrderId = '';
  posCustomer = 'Walk-in customer';
  posMethod = 'Cash';
  posCategory = '';
  posCartSheetOpen = false;
  document.body.classList.remove('pos-sheet-open');
  saveState();
  syncProductsBatchToCloud(changedProducts);
  toast(`Sale ${sale.id} completed successfully`);
  render();
  return sale.id;
}

function resumePOSDraft(id) {
  const draft = state.orders.find(order => order.id === id && order.source === 'POS' && order.status === 'Draft');
  if (!draft) return;
  posDraftOrderId = id;
  posCustomer = draft.customer || 'Walk-in customer';
  posMethod = draft.posMethod || 'Cash';
  posCart = (draft.items || []).map(line => {
    const product = state.products.find(p => p.id === line.productId);
    return product ? { id: product.id, name: product.name, price: line.unitPrice ?? product.price, qty: line.qty } : null;
  }).filter(Boolean);
  posCategory = '';
  setPage('pos');
}

// Sales Orders & Invoice Printing
const salesPaymentMethods = [
  'Cash',
  'Credit (Due payment)',
  'Mobile payment (M-Pesa)',
  'Mobile payment (Tigo Pesa)',
  'Mobile payment (Airtel Money)',
  'Bank transfer',
  'Card'
];

function orderPaymentMethodLabel(order) {
  let m = order.paymentMethod || order.posMethod || '';
  if (!m && Number(order.paid || 0) === 0 && order.status !== 'Draft') {
    return 'Credit (Due payment)';
  }
  if (!m) m = 'Cash';
  const lower = String(m).toLowerCase();
  if (lower.includes('credit') || lower.includes('due') || lower.includes('on account')) {
    return 'Credit (Due payment)';
  }
  if (lower.includes('m-pesa') || lower.includes('mpesa')) return 'Mobile (M-Pesa)';
  if (lower.includes('tigo')) return 'Mobile (Tigo Pesa)';
  if (lower.includes('airtel')) return 'Mobile (Airtel)';
  if (lower.includes('mobile')) return 'Mobile payment';
  if (lower.includes('bank') || lower.includes('transfer')) return 'Bank transfer';
  if (lower.includes('card')) return 'Card';
  if (lower.includes('cash')) return 'Cash';
  return m;
}

function methodPillClass(order) {
  const m = orderPaymentMethodLabel(order).toLowerCase();
  if (m.includes('credit') || m.includes('due')) return 'status-method-credit';
  if (m.includes('mobile') || m.includes('m-pesa') || m.includes('tigo') || m.includes('airtel')) return 'status-method-mobile';
  if (m.includes('bank') || m.includes('transfer')) return 'status-method-bank';
  if (m.includes('card')) return 'status-method-card';
  return 'status-method-cash';
}

function salesOrderRows() {
  const linked = new Set(state.orders.map(o => o.invoiceId).filter(Boolean));
  const legacyPOS = state.sales.filter(s => s.channel === 'POS' && !linked.has(s.id) && !state.orders.some(o => o.id === s.id)).map(s => ({
    id: s.id, source: 'POS', customer: s.customer, date: s.date, due: s.date,
    createdAt: s.createdAt || '', createdBy: s.createdBy || '', createdById: s.createdById || '',
    total: s.total, items: s.items || [], status: 'Final',
    finalAt: s.createdAt || (s.date ? new Date(`${s.date}T12:00:00`).toISOString() : new Date().toISOString()),
    paid: (s.status === 'Paid' || s.status === 'Fully paid') ? s.total : (Number(s.paid) || 0), posMethod: s.method, paymentMethod: s.method, invoiceId: s.id,
    ...(s.bankDeposited !== undefined ? { bankDeposited: Number(s.bankDeposited) } : {}),
    discrepancies: s.discrepancies || []
  }));
  return [...state.orders, ...legacyPOS];
}

function renderSales() {
  const allRows = salesOrderRows();
  const rows = allRows.filter(row => {
    if (salesStatusFilter && row.status !== salesStatusFilter) return false;
    if (!isWithinDateRange(row.date, salesDateFrom, salesDateTo)) return false;
    if (salesPaymentFilter) {
      const ps = orderPaymentStatus(row);
      if (salesPaymentFilter === 'paid' && ps !== 'Fully paid') return false;
      if (salesPaymentFilter === 'partial' && ps !== 'Partially paid') return false;
      if (salesPaymentFilter === 'unpaid' && ps !== 'Due') return false;
    }
    if (salesDeliveryFilter) {
      const hasIssues = Array.isArray(row.discrepancies) && row.discrepancies.length > 0;
      if (salesDeliveryFilter === 'issues' && !hasIssues) return false;
      if (salesDeliveryFilter === 'clean' && hasIssues) return false;
    }
    const rowMeta = resolveRecordCreatedMeta(row);
    if (tableQuery && !`${row.id} ${row.customer} ${row.status} ${row.paymentMethod || row.posMethod || ''} ${orderPaymentMethodLabel(row)} ${row.source || 'Order'} ${rowMeta.createdBy}`.toLowerCase().includes(tableQuery.toLowerCase())) return false;
    return true;
  });

  const todayStr = today();
  const dailySalesTotal = rows
    .filter(r => (r.date || '').slice(0, 10) === todayStr)
    .reduce((sum, r) => sum + Number(r.total || 0), 0);
  const dailyExpenseTotal = (state.purchases || [])
    .filter(p => isWithinDateRange(p.date, salesDateFrom, salesDateTo) && (p.date || '').slice(0, 10) === todayStr)
    .reduce((sum, p) => sum + Number(p.total || 0), 0);

  const unpaidTotal = rows
    .filter(r => orderPaymentStatus(r) !== 'Fully paid' && r.status !== 'Draft')
    .reduce((sum, r) => sum + Math.max(0, Number(r.total || 0) - Number(r.paid || 0)), 0);

  const deliveryMistakesCount = rows.filter(r => Array.isArray(r.discrepancies) && r.discrepancies.length > 0).length;
  const showBank = shouldShowBankDeposits();
  const todayBanked = showBank ? bankDepositTotalForDate(todayStr) : 0;
  const todayRecordedForBank = showBank ? recordedSalesForDate(todayStr).total : 0;
  const todayBankDiff = todayBanked - todayRecordedForBank;
  const hasTodayBankEntry = showBank && (state.bankDeposits || []).some(d => String(d.date || '').slice(0, 10) === todayStr);

  return `
    ${heading('Sales & orders', 'Manage customer orders, fulfillments, invoices, and payments.', `
      ${showBank && canPerformAction('record-bank-deposit') ? `<button class="button" data-action="record-bank-deposit" data-date="${esc(todayStr)}">🏦 Bank deposit</button>` : ''}
      <button class="button" data-page="pos">▦ Point of sale</button>
      <button class="button primary" data-action="new-order">＋ Sales order</button>
    `)}

    ${renderCollapsibleFilterBar({
      key: 'sales',
      title: 'Filter orders',
      activeChips: [
        salesStatusFilter ? `Status: ${salesStatusFilter}` : '',
        salesPaymentFilter ? `Payment: ${salesPaymentFilter === 'paid' ? 'Fully paid' : salesPaymentFilter === 'partial' ? 'Partially paid' : 'Unpaid / Due'}` : '',
        salesDeliveryFilter ? `Delivery: ${salesDeliveryFilter === 'issues' ? 'With mistakes' : 'Clean'}` : '',
        dateRangeChip(salesDateFrom, salesDateTo)
      ],
      clearAction: 'clear-sales-filters',
      bodyHtml: `
        <label class="filter-label">Status
          <select class="select-control" id="sales-status">
            <option value="" ${salesStatusFilter === '' ? 'selected' : ''}>All statuses</option>
            <option value="Draft" ${salesStatusFilter === 'Draft' ? 'selected' : ''}>Draft</option>
            <option value="Final" ${salesStatusFilter === 'Final' ? 'selected' : ''}>Final</option>
            <option value="Edited" ${salesStatusFilter === 'Edited' ? 'selected' : ''}>Edited</option>
            <option value="Completed" ${salesStatusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
          </select>
        </label>
        <label class="filter-label">Payment
          <select class="select-control" id="sales-payment">
            <option value="" ${salesPaymentFilter === '' ? 'selected' : ''}>All payments</option>
            <option value="paid" ${salesPaymentFilter === 'paid' ? 'selected' : ''}>Fully paid</option>
            <option value="partial" ${salesPaymentFilter === 'partial' ? 'selected' : ''}>Partially paid</option>
            <option value="unpaid" ${salesPaymentFilter === 'unpaid' ? 'selected' : ''}>Unpaid / Due</option>
          </select>
        </label>
        <label class="filter-label">Delivery
          <select class="select-control" id="sales-delivery">
            <option value="" ${salesDeliveryFilter === '' ? 'selected' : ''}>All deliveries</option>
            <option value="issues" ${salesDeliveryFilter === 'issues' ? 'selected' : ''}>With delivery mistakes</option>
            <option value="clean" ${salesDeliveryFilter === 'clean' ? 'selected' : ''}>No mistakes reported</option>
          </select>
        </label>
        ${dateRangeFilter('sales', salesDateFrom, salesDateTo)}
        ${salesStatusFilter || salesPaymentFilter || salesDeliveryFilter || salesDateFrom || salesDateTo ? `<button class="button small" data-action="clear-sales-filters">✕ Clear filters</button>` : ''}
      `
    })}

    <section class="summary-strip">
      <div class="summary-mini"><small>Daily sales</small><strong>${money(dailySalesTotal)}</strong></div>
      ${showBank ? `<div class="summary-mini is-clickable ${hasTodayBankEntry && todayBankDiff > 0 ? 'summary-warning' : ''}" data-action="record-bank-deposit" data-date="${esc(todayStr)}" role="button" tabindex="0" title="Click to record or add today's bank deposit"><small>Sent to bank (today)</small><strong>${money(todayBanked)}</strong><span class="bank-mini-sub ${!hasTodayBankEntry ? '' : todayBankDiff > 0 ? 'is-excess' : todayBankDiff < 0 ? 'is-short' : 'is-balanced'}">${!hasTodayBankEntry ? 'Tap to record ›' : todayBankDiff > 0 ? `+${money(todayBankDiff)} above sales` : todayBankDiff < 0 ? `−${money(Math.abs(todayBankDiff))} short` : 'Matches sales ✓'}</span></div>` : ''}
      <div class="summary-mini"><small>Daily expenses</small><strong>${money(dailyExpenseTotal)}</strong></div>
      <div class="summary-mini"><small>Unpaid invoices</small><strong>${money(unpaidTotal)}</strong></div>
      <div class="summary-mini ${deliveryMistakesCount > 0 ? 'summary-warning' : ''}"><small>Delivery mistakes</small><strong>${deliveryMistakesCount} order${deliveryMistakesCount === 1 ? '' : 's'}</strong></div>
    </section>

    <section class="table-panel sales-table-panel">
      <div class="toolbar">
        <div class="toolbar-left">
          <label class="search-box"><input id="table-search" placeholder="Search order ID, customer, status, payment method…" value="${esc(tableQuery)}"></label>
          <span class="muted" style="font-size:11px">${rows.length} of ${allRows.length} orders</span>
        </div>
        <div class="toolbar-right">
          <button class="button small" data-action="export-sales">↓ Export CSV</button>
        </div>
      </div>
      <div class="mob-sales-cards" id="mobile-sales-cards" aria-label="Sales orders list">
        ${mobileSalesCards(rows)}
      </div>
      <div class="table-scroll sales-table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Order date</th>
              <th>Order</th>
              <th>Customer</th>
              <th>Added by</th>
              <th>Total</th>
              <th>Amount paid</th>
              <th>Due amount</th>
              <th>Payment method</th>
              <th>Status</th>
              <th>Payment</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="sales-table-body">${salesRows(rows)}</tbody>
        </table>
      </div>
    </section>
    ${showBank ? renderSalesBankDepositSection() : ''}
  `;
}

function mobileSalesCards(rows) {
  if (!rows.length) {
    return `<div class="mob-sales-empty">No matching sales or orders.</div>`;
  }
  return rows.map(order => {
    const pos = order.source === 'POS';
    const draft = order.status === 'Draft';
    const discrepancies = order.discrepancies || [];
    const hasDiscrepancies = discrepancies.length > 0;
    const unresolvedCount = discrepancies.filter(d => d.status !== 'Resolved').length;
    const attCount = Array.isArray(order.attachments) ? order.attachments.length : 0;
    const method = orderPaymentMethodLabel(order);
    const total = Number(order.total || 0);
    const paid = Number(order.paid || 0);
    const dueAmount = Math.max(0, total - paid);
    const paymentStatus = orderPaymentStatus(order);
    const meta = resolveRecordCreatedMeta(order);
    const dueCls = dueAmount <= 0 ? 'is-clear' : (paymentStatus === 'Partially paid' ? 'is-partial' : 'is-due');
    const canQuickPay = dueAmount > 0 && !(pos && draft) && state.orders.some(o => o.id === order.id) && canPerformAction('add-order-payment');
    const deliveryBadge = hasDiscrepancies
      ? `<button type="button" class="mob-sc-delivery ${unresolvedCount > 0 ? 'has-open' : 'is-resolved'}" data-action="manage-delivery-issues" data-id="${esc(order.id)}" title="Manage delivery mistakes">${unresolvedCount > 0 ? '⚠️' : '✓'} ${discrepancies.length} mistake${discrepancies.length > 1 ? 's' : ''}${unresolvedCount > 0 ? ` (${unresolvedCount} open)` : ''}</button>`
      : `<button type="button" class="mob-sc-delivery is-clean" data-action="manage-delivery-issues" data-id="${esc(order.id)}" title="No delivery mistakes reported">✓ Delivery OK</button>`;

    return `
      <article class="mob-sales-card${hasDiscrepancies ? ' has-issue' : ''}" data-order-id="${esc(order.id)}" data-order-view-id="${esc(order.id)}">
        <div class="mob-sc-meta">
          <span class="mob-sc-date">📅 ${dateLabel(order.date)}${meta.timeText ? ` · ${esc(meta.timeText)}` : ''}</span>
          <div class="mob-sc-top-right">
            ${meta.createdBy ? `<span class="row-actor-pill mob-sc-actor">${esc(meta.createdBy)}</span>` : ''}
            <details class="order-actions sales-order-actions">
              <summary aria-label="Actions for ${esc(order.id)}" title="Order actions">⋮</summary>
              <div class="order-actions-menu">
                ${draft && pos ? `<button data-action="resume-pos" data-id="${esc(order.id)}">Resume POS sale</button>` : ''}
                <button data-action="edit-order" data-id="${esc(order.id)}">Edit ${pos ? 'sale' : 'order'}</button>
                <button data-action="view-order" data-id="${esc(order.id)}">View ${pos ? 'sale' : 'order'}</button>
                <button data-action="manage-delivery-issues" data-id="${esc(order.id)}">⚠️ Delivery mistakes ${hasDiscrepancies ? `(${discrepancies.length})` : ''}</button>
                <button data-action="update-order-delivery" data-id="${esc(order.id)}">🚚 Delivery status${order.delivery?.status ? ` (${esc(order.delivery.status)})` : ''}</button>
                <button data-action="print-delivery-note" data-id="${esc(order.id)}">📋 Delivery note</button>
                <button data-action="print-order-invoice" data-id="${esc(order.id)}" ${draft && pos ? 'disabled title="Complete the POS sale first"' : ''}>Print invoice</button>
                <button data-action="print-thermal-receipt" data-id="${esc(order.id)}" ${draft && pos ? 'disabled title="Complete the POS sale first"' : ''}>🧾 Receipt (${esc(state.receiptWidth || '80mm')})</button>
                <button data-action="add-order-payment" data-id="${esc(order.id)}" ${draft && pos ? 'disabled title="Complete the POS sale first"' : ''}>Add payment</button>
                <button data-action="manage-order-returns" data-id="${esc(order.id)}" ${draft ? 'disabled title="Save the order first"' : ''}>Manage returns</button>
                <span class="menu-divider"></span>
                <button class="danger-action" data-action="delete-order" data-id="${esc(order.id)}">Delete ${pos ? 'sale' : 'order'}${isWorkspaceAdministrator() && order.status !== 'Draft' ? ' · admin override' : ''}</button>
              </div>
            </details>
          </div>
        </div>
        <div class="mob-sc-identity">
          <div class="mob-sc-customer-wrap">
            <strong class="mob-sc-customer">${esc(order.customer || 'Walk-in customer')}</strong>
            <span class="mob-sc-src">${pos ? 'POS' : 'Order'}</span>
          </div>
          <span class="mob-sc-id">${esc(order.id)}</span>
        </div>
        <div class="mob-sc-amounts${canQuickPay ? ' is-payable' : ''}"${canQuickPay ? ` data-action="add-order-payment" data-id="${esc(order.id)}" role="button" tabindex="0" title="Tap to record payment (${money(dueAmount)} due)"` : ''}>
          <div class="mob-sc-amt-box">
            <small>Sales amount</small>
            <strong class="font-mono">${money(total)}</strong>
          </div>
          <div class="mob-sc-amt-box">
            <small>Amount paid</small>
            <strong class="font-mono is-paid-val">${money(paid)}</strong>
          </div>
          <div class="mob-sc-amt-box">
            <small>Sales due${canQuickPay ? ' ›' : ''}</small>
            <strong class="font-mono ${dueCls}">${money(dueAmount)}</strong>
          </div>
        </div>
        <div class="mob-sc-pills">
          <span class="status-pill ${methodPillClass(order)}">${esc(method)}</span>
          <span class="status-pill ${orderPaymentClass(order)}">${esc(paymentStatus)}</span>
          <span class="status-pill ${statusClass(order.status)}">${esc(order.status)}</span>
          ${deliveryBadge}
          ${order.bankDeposited !== undefined && order.bankDeposited !== null ? (() => {
            const bAmt = Number(order.bankDeposited) || 0;
            const bDiff = bAmt - total;
            const bCls = bDiff > 0 ? 'is-excess' : bDiff < 0 ? 'is-short' : 'is-balanced';
            return `<span class="bank-diff-pill ${bCls}" title="Sent to bank: ${money(bAmt)} (${bDiff > 0 ? `+${money(bDiff)} above sale` : bDiff < 0 ? `−${money(Math.abs(bDiff))} short` : 'matches sale'})">🏦 ${money(bAmt)}</span>`;
          })() : ''}
          ${attCount > 0 ? `<span class="status-pill status-attachment">📎 ${attCount}</span>` : ''}
          ${order.delivery?.status ? `<span class="status-pill mob-sc-ship-pill">🚚 ${esc(order.delivery.status)}</span>` : ''}
        </div>
      </article>
    `;
  }).join('');
}

function salesRows(rows) {
  return rows.map(order => {
    const pos = order.source === 'POS';
    const draft = order.status === 'Draft';
    const discrepancies = order.discrepancies || [];
    const hasDiscrepancies = discrepancies.length > 0;
    const unresolvedCount = discrepancies.filter(d => d.status !== 'Resolved').length;
    const method = orderPaymentMethodLabel(order);
    const total = Number(order.total || 0);
    const paid = Number(order.paid || 0);
    const dueAmount = Math.max(0, total - paid);
    const paymentStatus = orderPaymentStatus(order);

    let dueDisplay = `<span class="due-amount-cell is-paid">${money(0)}</span>`;
    if (paymentStatus === 'Partially paid' && dueAmount > 0) {
      dueDisplay = `<strong class="due-amount-cell is-partial" title="Remaining: ${money(dueAmount)} (Total ${money(total)} − Paid ${money(paid)})">${money(dueAmount)}</strong>`;
    } else if (dueAmount > 0) {
      dueDisplay = `<strong class="due-amount-cell is-due" title="Remaining: ${money(dueAmount)} (Total ${money(total)} − Paid ${money(paid)})">${money(dueAmount)}</strong>`;
    }

    const paidDisplay = paid > 0
      ? `<strong class="paid-amount-cell">${money(paid)}</strong>`
      : `<span class="paid-amount-cell is-zero">${money(0)}</span>`;

    const meta = resolveRecordCreatedMeta(order);
    const canQuickPay = dueAmount > 0 && !(pos && draft) && state.orders.some(o => o.id === order.id) && canPerformAction('add-order-payment');
    const paymentCellHtml = canQuickPay
      ? `<td class="sales-pay-cell is-payable" data-action="add-order-payment" data-id="${esc(order.id)}" title="Click to add payment (${money(dueAmount)} remaining)"><span class="status-pill ${orderPaymentClass(order)} sales-pay-pill">${esc(paymentStatus)}</span><small class="sales-pay-hint">Add payment ›</small></td>`
      : `<td><span class="status-pill ${orderPaymentClass(order)}">${esc(paymentStatus)}</span></td>`;
    return `
      <tr class="sales-row-clickable" data-order-view-id="${esc(order.id)}">
        <td>
          <strong>${dateLabel(order.date)}</strong>
          ${meta.timeText ? `<small class="row-time">${esc(meta.timeText)}</small>` : ''}
        </td>
        <td>
          <strong>${esc(order.id)}</strong>
          <small class="row-source">${pos ? 'POS sale' : 'Sales order'}</small>
          ${Array.isArray(order.attachments) && order.attachments.length > 0 ? `<div style="margin-top:4px"><span class="status-pill status-attachment" title="${order.attachments.length} document(s) attached">📎 ${order.attachments.length} attachment${order.attachments.length > 1 ? 's' : ''}</span></div>` : ''}
          ${hasDiscrepancies ? `<div style="margin-top:4px"><span class="status-pill status-issue" title="${discrepancies.length} delivery mistake(s) reported">${unresolvedCount > 0 ? '⚠️' : '✓'} ${discrepancies.length} Delivery Mistake${discrepancies.length > 1 ? 's' : ''}${unresolvedCount > 0 ? ` (${unresolvedCount} open)` : ''}</span></div>` : ''}
          ${order.bankDeposited !== undefined && order.bankDeposited !== null ? (() => {
            const bAmt = Number(order.bankDeposited) || 0;
            const bDiff = bAmt - total;
            const bCls = bDiff > 0 ? 'is-excess' : bDiff < 0 ? 'is-short' : 'is-balanced';
            const bNote = bDiff > 0 ? `+${money(bDiff)}` : bDiff < 0 ? `−${money(Math.abs(bDiff))}` : '✓';
            return `<div style="margin-top:4px"><span class="bank-diff-pill ${bCls}" title="Sent to bank for this order: ${money(bAmt)}">🏦 ${money(bAmt)} (${bNote})</span></div>`;
          })() : ''}
          ${order.delivery?.status ? `<div style="margin-top:4px"><span class="status-pill order-delivery-pill" title="${esc([order.delivery.driver, order.delivery.vehicle, order.delivery.address].filter(Boolean).join(' · '))}">🚚 ${esc(order.delivery.status)}</span></div>` : ''}
        </td>
        <td>${esc(order.customer)}</td>
        <td>${meta.createdBy ? `<span class="row-actor-pill">${esc(meta.createdBy)}</span>` : '<span class="muted">—</span>'}</td>
        <td><strong>${money(order.total)}</strong></td>
        <td>${paidDisplay}</td>
        <td>${dueDisplay}</td>
        <td><span class="status-pill ${methodPillClass(order)}">${esc(method)}</span></td>
        <td><span class="status-pill ${statusClass(order.status)}">${esc(order.status)}</span></td>
        ${paymentCellHtml}
        <td>
          <details class="order-actions sales-order-actions">
            <summary aria-label="Actions for ${esc(order.id)}" title="Order actions">⋮</summary>
            <div class="order-actions-menu">
              ${draft && pos ? `<button data-action="resume-pos" data-id="${esc(order.id)}">Resume POS sale</button>` : ''}
              <button data-action="edit-order" data-id="${esc(order.id)}">Edit ${pos ? 'sale' : 'order'}</button>
              <button data-action="view-order" data-id="${esc(order.id)}">View ${pos ? 'sale' : 'order'}</button>
              <button data-action="manage-delivery-issues" data-id="${esc(order.id)}">⚠️ Delivery mistakes ${hasDiscrepancies ? `(${discrepancies.length})` : ''}</button>
              <button data-action="print-order-invoice" data-id="${esc(order.id)}" ${draft && pos ? 'disabled title="Complete the POS sale first"' : ''}>Print invoice</button>
              <button data-action="print-thermal-receipt" data-id="${esc(order.id)}" ${draft && pos ? 'disabled title="Complete the POS sale first"' : ''}>🧾 Receipt (${esc(state.receiptWidth || '80mm')})</button>
              <button data-action="add-order-payment" data-id="${esc(order.id)}" ${draft && pos ? 'disabled title="Complete the POS sale first"' : ''}>Add payment</button>
              <button data-action="manage-order-returns" data-id="${esc(order.id)}" ${draft ? 'disabled title="Save the order first"' : ''}>Manage returns</button>
              <span class="menu-divider"></span>
              <button class="danger-action" data-action="delete-order" data-id="${esc(order.id)}">Delete ${pos ? 'sale' : 'order'}${isWorkspaceAdministrator() && order.status !== 'Draft' ? ' · admin override' : ''}</button>
            </div>
          </details>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(11, 'No matching sales or orders');
}

function emptyRow(cols, msg) {
  return `<tr><td colspan="${cols}" class="empty-state">${msg}</td></tr>`;
}

function ensureOrderInvoice(order) {
  let invoice = state.sales.find(s => s.id === order.invoiceId || s.orderId === order.id);
  if (!invoice) {
    invoice = {
      id: idFor('INV', state.sales),
      orderId: order.id,
      customer: order.customer,
      date: order.date,
      total: order.total,
      paid: order.paid || 0,
      method: order.paymentMethod || order.posMethod || 'Cash',
      channel: order.source === 'POS' ? 'POS' : 'Order',
      status: orderPaymentStatus(order) === 'Fully paid' ? 'Paid' : 'Pending',
      items: order.items || []
    };
    order.invoiceId = invoice.id;
    state.sales.unshift(invoice);
  } else {
    Object.assign(invoice, {
      orderId: order.id,
      customer: order.customer,
      date: order.date,
      total: order.total,
      paid: order.paid || 0,
      method: order.paymentMethod || order.posMethod || 'Cash',
      channel: order.source === 'POS' ? 'POS' : 'Order',
      status: orderPaymentStatus(order) === 'Fully paid' ? 'Paid' : 'Pending',
      items: order.items || [],
      discount: order.discount || 0,
      additionalCharges: order.additionalCharges || 0
    });
  }
  return invoice;
}

function finalizeSalesOrder(order) {
  if (!order || order.source === 'POS') return false;
  const wasDraft = order.status === 'Draft';
  const changedProducts = [];
  if (wasDraft) {
    for (const line of order.items || []) {
      const product = state.products.find(item => item.id === line.productId);
      if (!product || product.stock < line.qty) {
        toast(`Not enough stock for ${product?.name || 'an item'}`);
        return false;
      }
    }
    for (const line of order.items || []) {
      const product = state.products.find(item => item.id === line.productId);
      if (!product) continue;
      if (line.unitCost === undefined || !Number.isFinite(Number(line.unitCost))) {
        line.unitCost = Number(product.cost) || 0;
      }
      const before = product.stock;
      product.stock -= Number(line.qty) || 0;
      state.stockMovements.unshift({ id: idFor('STK', state.stockMovements), productId: product.id, product: product.name, date: order.date || today(), before, after: product.stock, delta: product.stock - before, reason: `Sales order ${order.id}`, user: currentWorkspaceUser().name });
      changedProducts.push(product);
    }
    order.status = 'Final';
    order.finalAt = new Date().toISOString();
    if (state.customers.some(customer => customer.name === order.customer)) {
      postAccountEntry({ partyType: 'Customer', party: order.customer, date: order.date, type: 'Debit', amount: order.total, memo: `Sales order · ${order.id}`, sourceType: 'order', sourceId: order.id });
      if ((order.paid || 0) > 0) postAccountEntry({ partyType: 'Customer', party: order.customer, date: order.date, type: 'Credit', amount: order.paid, memo: `Payment · ${order.paymentMethod || 'Cash'} · ${order.id}`, sourceType: 'order-payment', sourceId: order.id });
    }
    recordActivity('Sales order finalized', `${order.customer} · ${money(order.total)}`, order.id);
  } else if (order.status === 'Edited') {
    order.status = 'Final';
    order.finalAt = new Date().toISOString();
    recordActivity('Sales order finalized again', `${order.customer} · ${money(order.total)}`, order.id);
  }
  ensureOrderInvoice(order);
  saveState();
  if (changedProducts.length) {
    syncProductsBatchToCloud(changedProducts);
  }
  render();
  return true;
}

function printOrderInvoice(order) {
  if (order.status === 'Draft' && order.source === 'POS') {
    toast('Complete the POS sale before printing its invoice');
    return;
  }
  const popup = window.open('', '_blank', 'width=800,height=750');
  if (!popup) {
    toast('Allow pop-ups to print the invoice');
    return;
  }
  if ((order.status === 'Draft' || order.status === 'Edited') && !finalizeSalesOrder(order)) {
    popup.close();
    return;
  }
  const invoice = ensureOrderInvoice(order);
  const rows = (order.items || []).slice().sort((a, b) => {
    const productA = state.products.find(p => p.id === a.productId)?.name || a.product || a.productName || a.productId || 'Product';
    const productB = state.products.find(p => p.id === b.productId)?.name || b.product || b.productName || b.productId || 'Product';
    return compareProductNames(productA, productB) || compareProductNames(a.productId, b.productId);
  }).map(line => {
    const product = state.products.find(p => p.id === line.productId);
    const price = line.unitPrice ?? product?.price ?? 0;
    return `<tr><td>${esc(product?.name || line.product || line.productName || line.productId || 'Product')}</td><td>${line.qty}</td><td>${money(price)}</td><td>${money(price * line.qty)}</td></tr>`;
  }).join('');
  const subtotal = order.subtotal ?? (order.total + (order.discount || 0));
  const paid = Math.max(0, Number(order.paid) || 0);
  const balance = Math.max(0, order.total - paid);
  const tax = calculateTaxBreakdown(order.total, state.vatEnabled !== false, state.vatRate || 18);
  const priorOrderBalance = state.orders
    .filter(other => other.id !== order.id && other.customer === order.customer && other.status !== 'Draft')
    .reduce((sum, other) => sum + Math.max(0, Number(other.total) - (Number(other.paid) || 0)), 0);
  const customerAccount = state.customers.find(customer => customer.name === order.customer);
  const priorAccountBalance = customerAccount ? Math.max(0, (Number(customerAccount.balance) || 0) - balance) : 0;
  const previousOutstanding = Math.max(priorOrderBalance, priorAccountBalance);
  const totalOutstanding = previousOutstanding + balance;
  const contacts = [state.companyPhone, state.companyEmail].filter(Boolean).map(esc).join(' · ');
  const paymentDetails = String(state.companyPaymentDetails || '').trim();
  const paymentDetailsMarkup = paymentDetails.split(/\r?\n/).map(item => item.trim()).filter(Boolean).map(item => `<div>${esc(item)}</div>`).join('');

  popup.document.write(`
    <!doctype html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Tax Invoice ${esc(invoice.id)}</title>
      <style>
        body{font:14px Arial,sans-serif;color:#172f3b;padding:36px;max-width:820px;margin:auto}
        header{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;border-bottom:2px solid #087f9d;padding-bottom:20px}
        .company{display:grid;gap:7px;max-width:60%}.company-logo{display:block;max-width:240px;max-height:110px;object-fit:contain;object-position:left center;margin-bottom:4px}
        h1{color:#087f9d;font-size:22px;margin:0}
        .company small{font-size:12px;color:#526973;line-height:1.5}
        table{width:100%;border-collapse:collapse;margin-top:24px}
        th,td{text-align:left;padding:10px 8px;border-bottom:1px solid #dde6e9}
        th{background:#f4f7f8;font-size:12px;color:#526973}
        .summary-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:12px 0 22px}
        .summary-column{min-width:0;padding:4px 0;line-height:1.3}
        .summary-column h2{font-size:11px;color:#087f9d;margin:0 0 4px}
        .summary-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:8px;padding:2px 0;font-size:10px}
        .summary-row span{color:#526973}.summary-row strong{text-align:right;white-space:nowrap;font-size:10px}
        .summary-row.total{margin-top:5px;padding-top:2px;font-size:11px;font-weight:700}
        .summary-row.total strong{font-size:11px}
        .summary-row.emphasis{font-weight:700}
        .payment-details{margin-top:24px;padding-top:4px;line-height:1.45}
        .payment-details h2{font-size:13px;color:#087f9d;margin:0 0 8px}.payment-detail-items{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:5px 18px;font-size:11px;color:#526973}
        @media(max-width:620px){.summary-grid{grid-template-columns:1fr;gap:10px}}
        @media print{body{padding:0}}
      </style>
    </head>
    <body>
      <header>
        <div class="company">
          ${sanitizeAttachmentDataUrl(state.companyLogo, false) ? `<img class="company-logo" src="${sanitizeAttachmentDataUrl(state.companyLogo, false)}" alt="${esc(state.companyName || 'Company')} logo">` : ''}
          <h1>${esc(state.companyName || 'Your company')}</h1>
          ${state.companyAddress ? `<small>${esc(state.companyAddress)}</small>` : ''}
          ${contacts ? `<small>${contacts}</small>` : ''}
        </div>
        <div style="text-align:right">
          <h2 style="margin:0;color:#087f9d">TAX INVOICE</h2>
          <strong>${esc(invoice.id)}</strong><br>
          <small>Order ${esc(order.id)} · ${dateLabel(invoice.date)}</small><br>
          <small style="color:#526973">TRA Electronic Fiscal Receipt</small>
        </div>
      </header>
      <p style="margin-top:20px"><strong>Billed to:</strong> ${esc(order.customer)}</p>
      <table>
        <thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${(order.discrepancies && order.discrepancies.length > 0) ? `
        <div style="margin-top:20px;padding:12px 14px;border:1.5px solid #dc2626;border-radius:6px;background:#fff5f5">
          <div style="font-size:11.5px;font-weight:800;color:#991b1b;margin-bottom:6px;display:flex;align-items:center;gap:6px">
            <span>⚠️ DELIVERY VERIFICATION & DISCREPANCY RECORD</span>
          </div>
          <table style="margin-top:6px;font-size:11px">
            <thead>
              <tr style="background:#fee2e2;color:#991b1b">
                <th style="padding:5px 6px">Mistake Type</th>
                <th style="padding:5px 6px">Item</th>
                <th style="padding:5px 6px">Ordered</th>
                <th style="padding:5px 6px">Delivered</th>
                <th style="padding:5px 6px">Shortage / Diff</th>
                <th style="padding:5px 6px">Status & Note</th>
              </tr>
            </thead>
            <tbody>
              ${order.discrepancies.map(d => `
                <tr>
                  <td style="padding:5px 6px;font-weight:bold;color:#b91c1c">${esc(d.typeLabel || d.type)}</td>
                  <td style="padding:5px 6px">${esc(d.productName || 'Item')}${d.substitutedProduct ? `<br><small style="color:#b91c1c">Sent instead: ${esc(d.substitutedProduct)}</small>` : ''}</td>
                  <td style="padding:5px 6px">${d.orderedQty ?? '-'}</td>
                  <td style="padding:5px 6px">${d.deliveredQty ?? '-'}</td>
                  <td style="padding:5px 6px;font-weight:bold;color:#b91c1c">${d.shortageQty ?? (d.orderedQty != null && d.deliveredQty != null ? (d.orderedQty - d.deliveredQty) : '-')}</td>
                  <td style="padding:5px 6px"><strong>${esc(d.status || 'Pending')}</strong>${d.note ? ` · ${esc(d.note)}` : ''}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}
      <div class="summary-grid">
        <section class="summary-column">
          <h2>Outstanding balances</h2>
          <div class="summary-row"><span>Previous outstanding balance</span><strong>${money(previousOutstanding)}</strong></div>
          <div class="summary-row"><span>Balance due on this invoice</span><strong>${money(balance)}</strong></div>
          <div class="summary-row total"><span>Total outstanding balance</span><strong>${money(totalOutstanding)}</strong></div>
        </section>
        <section class="summary-column">
          <h2>Invoice total</h2>
          <div class="summary-row"><span>Gross subtotal</span><strong>${money(subtotal)}</strong></div>
          ${order.discount ? `<div class="summary-row"><span>Discount</span><strong>− ${money(order.discount)}</strong></div>` : ''}
          ${order.additionalCharges ? `<div class="summary-row"><span>Additional charges</span><strong>${money(order.additionalCharges)}</strong></div>` : ''}
          ${tax.isEnabled && tax.vat > 0 ? `
            <div class="summary-row"><span>Taxable amount (Net)</span><strong>${money(tax.net)}</strong></div>
            <div class="summary-row"><span>VAT (${tax.vatRate}%)</span><strong>${money(tax.vat)}</strong></div>
          ` : ''}
          <div class="summary-row total"><span>Total amount to be paid</span><strong>${money(order.total)}</strong></div>
          <div class="summary-row emphasis"><span>Amount paid</span><strong>${money(paid)}</strong></div>
        </section>
      </div>
      ${paymentDetailsMarkup ? `<footer class="payment-details"><h2>Payment details</h2><div class="payment-detail-items">${paymentDetailsMarkup}</div></footer>` : ''}
    </body>
    </html>
  `);
  popup.document.close();
  popup.focus();
  setTimeout(() => popup.print(), 250);
}

/**
 * Print a 58mm or 80mm thermal POS receipt via a hidden iframe (zero popup blockers).
 */
function isIOSSafari() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function printHtmlOnIOS(html) {
  const popup = window.open('', '_blank');
  if (!popup) return false;
  const injected = html.replace(/<body([^>]*)>/i, '<body$1><div class="ios-print-bar" style="display:flex;justify-content:center;padding:8px 0;margin-bottom:8px;border-bottom:1px solid #ddd"><button onclick="window.print()" style="background:#0a1e36;color:#fff;border:0;padding:10px 18px;border-radius:8px;font-weight:700;font-size:14px">🖨 Print / Save PDF</button></div><style>@media print{.ios-print-bar{display:none!important}}</style>');
  popup.document.open();
  popup.document.write(injected);
  popup.document.close();
  setTimeout(() => { try { popup.focus(); popup.print(); } catch {} }, 320);
  return true;
}

function printThermalReceipt(orderOrId, options = {}) {
  const order = typeof orderOrId === 'string'
    ? (salesOrderRows().find(o => o.id === orderOrId) || state.orders.find(o => o.id === orderOrId) || state.sales.find(s => s.id === orderOrId))
    : orderOrId;
  if (!order) {
    toast('Receipt record not found');
    return false;
  }
  if (order.status === 'Draft' && order.source === 'POS') {
    toast('Complete the POS sale before printing a receipt');
    return false;
  }
  if ((order.status === 'Draft' || order.status === 'Edited') && order.source !== 'POS') {
    if (!finalizeSalesOrder(order)) return false;
  }

  const width = (options.width || state.receiptWidth) === '58mm' ? '58mm' : '80mm';
  const bodyFontPx = width === '58mm' ? 10 : 11.5;
  const rs = window.TideI18n?.getReceiptStrings?.() || {
    receiptTitle: 'SALES RECEIPT', receiptNo: 'Receipt #', date: 'Date', branch: 'Branch',
    cashier: 'Cashier', customer: 'Customer', item: 'Item', qty: 'Qty', total: 'Total',
    subtotal: 'Subtotal', discount: 'Discount', extra: 'Extra charges', netTaxable: 'Taxable (Net)',
    vat: 'VAT', grandTotal: 'TOTAL', paid: 'Paid', balance: 'Balance due', method: 'Payment',
    status: 'Status', payDetails: 'Payment details', thanks: 'Thank you for your business! / Asante kwa kununua nasi!'
  };

  const items = (order.items || []).map(line => {
    const product = state.products.find(p => p.id === line.productId);
    const name = product?.name || line.product || line.productName || line.productId || 'Item';
    const qty = Number(line.qty || 0);
    const unitPrice = Number(line.unitPrice ?? product?.price ?? 0);
    const lineTotal = qty * unitPrice;
    return { name, qty, unitPrice, lineTotal };
  });

  const subtotal = Number(order.subtotal ?? (Number(order.total || 0) + Number(order.discount || 0)));
  const discount = Number(order.discount || 0);
  const extra = Number(order.additionalCharges || 0);
  const total = Number(order.total || 0);
  const paid = Math.max(0, Number(order.paid || 0));
  const balance = Math.max(0, total - paid);
  const tax = calculateTaxBreakdown(total, state.vatEnabled !== false, state.vatRate || 18);
  const cashier = currentWorkspaceUser()?.name || 'Cashier';
  const method = orderPaymentMethodLabel(order);
  const payStatus = orderPaymentStatus(order);
  const contacts = [state.companyPhone, state.companyEmail].filter(Boolean).join(' · ');
  const eatTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Dar_es_Salaam',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
  }).format(new Date());
  const payDetailsLines = String(state.companyPaymentDetails || '').trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean);

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>${esc(rs.receiptTitle)} ${esc(order.id)}</title>
  <style>
    @page { size: ${width} auto; margin: 2mm; }
    * { box-sizing: border-box; }
    body {
      width: ${width};
      max-width: ${width};
      margin: 0 auto;
      padding: 6px 4px 12px;
      font-family: 'Courier New', Courier, ui-monospace, monospace;
      font-size: ${bodyFontPx}px;
      line-height: 1.35;
      color: #000;
      background: #fff;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .company-name { font-size: ${bodyFontPx + 3}px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.03em; }
    .small { font-size: ${Math.max(8.5, bodyFontPx - 1.5)}px; }
    .divider { border-top: 1px dashed #000; margin: 6px 0; }
    .divider-solid { border-top: 1.5px solid #000; margin: 6px 0; }
    .meta-row, .sum-row { display: flex; justify-content: space-between; gap: 6px; }
    .sum-row.grand { font-size: ${bodyFontPx + 2}px; font-weight: 800; padding: 3px 0; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; border-bottom: 1px dashed #000; padding: 2px 0 4px; font-size: ${Math.max(8.5, bodyFontPx - 1)}px; }
    th.r, td.r { text-align: right; white-space: nowrap; }
    td { padding: 3px 0; vertical-align: top; }
    .item-sub { display: block; font-size: ${Math.max(8.5, bodyFontPx - 1.5)}px; }
    .thanks { margin-top: 8px; text-align: center; font-weight: 700; }
  </style>
</head>
<body data-receipt-width="${width}" data-receipt-id="${esc(order.id)}">
  <div class="center">
    <div class="company-name">${esc(state.companyName || 'My Company')}</div>
    ${state.branch ? `<div class="small bold">${esc(state.branch)}</div>` : ''}
    ${state.companyAddress ? `<div class="small">${esc(state.companyAddress)}</div>` : ''}
    ${contacts ? `<div class="small">${esc(contacts)}</div>` : ''}
  </div>
  <div class="divider-solid"></div>
  <div class="center bold">${esc(rs.receiptTitle)}</div>
  <div class="divider"></div>
  <div class="meta-row"><span>${esc(rs.receiptNo)}:</span><span class="bold">${esc(order.id)}</span></div>
  <div class="meta-row"><span>${esc(rs.date)}:</span><span>${esc(order.date || today())} (${esc(eatTime.split(', ')[1] || '')} EAT)</span></div>
  <div class="meta-row"><span>${esc(rs.customer)}:</span><span>${esc(order.customer || 'Walk-in customer')}</span></div>
  <div class="meta-row"><span>${esc(rs.cashier)}:</span><span>${esc(cashier)}</span></div>
  <div class="divider"></div>
  <table>
    <thead>
      <tr>
        <th>${esc(rs.item)}</th>
        <th class="r">${esc(rs.total)}</th>
      </tr>
    </thead>
    <tbody>
      ${items.map(it => `
        <tr>
          <td>
            <span class="bold">${esc(it.name)}</span>
            <span class="item-sub">${it.qty} × ${esc(money(it.unitPrice))}</span>
          </td>
          <td class="r bold">${esc(money(it.lineTotal))}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
  <div class="divider"></div>
  <div class="sum-row"><span>${esc(rs.subtotal)}</span><span>${esc(money(subtotal))}</span></div>
  ${discount > 0 ? `<div class="sum-row"><span>${esc(rs.discount)}</span><span>- ${esc(money(discount))}</span></div>` : ''}
  ${extra > 0 ? `<div class="sum-row"><span>${esc(rs.extra)}</span><span>${esc(money(extra))}</span></div>` : ''}
  ${tax.isEnabled && tax.vat > 0 ? `
    <div class="sum-row small"><span>${esc(rs.netTaxable)}</span><span>${esc(money(tax.net))}</span></div>
    <div class="sum-row small"><span>${esc(rs.vat)} (${tax.vatRate}%)</span><span>${esc(money(tax.vat))}</span></div>
  ` : ''}
  <div class="divider-solid"></div>
  <div class="sum-row grand"><span>${esc(rs.grandTotal)}</span><span>${esc(money(total))}</span></div>
  <div class="sum-row"><span>${esc(rs.paid)}</span><span>${esc(money(paid))}</span></div>
  ${balance > 0 ? `<div class="sum-row bold"><span>${esc(rs.balance)}</span><span>${esc(money(balance))}</span></div>` : ''}
  <div class="divider"></div>
  <div class="meta-row small"><span>${esc(rs.method)}:</span><span class="bold">${esc(method)}</span></div>
  <div class="meta-row small"><span>${esc(rs.status)}:</span><span>${esc(payStatus)}</span></div>
  ${payDetailsLines.length ? `
    <div class="divider"></div>
    <div class="small bold">${esc(rs.payDetails)}:</div>
    ${payDetailsLines.map(l => `<div class="small">${esc(l)}</div>`).join('')}
  ` : ''}
  <div class="divider"></div>
  <div class="thanks small">${esc(rs.thanks)}</div>
  <div class="center small" style="margin-top:4px">Tide ERP · ${width}</div>
</body>
</html>`;

  if (!options.skipPrint && isIOSSafari() && printHtmlOnIOS(html)) {
    return true;
  }
  let iframe = document.getElementById('tide-receipt-iframe');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'tide-receipt-iframe';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none;left:-9999px;top:-9999px;';
    document.body.appendChild(iframe);
  }
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    toast('Could not prepare thermal receipt printer');
    return false;
  }
  doc.open();
  doc.write(html);
  doc.close();
  if (!options.skipPrint) {
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (err) {
        console.warn('Thermal receipt print call skipped:', err);
      }
    }, 120);
  }
  return true;
}

/**
 * Camera & USB Hardware Barcode Scanner Subsystem
 */
let activeZxingReader = null;
let zxingLoadPromise = null;

function loadZxingFallback() {
  if (window.ZXing?.BrowserMultiFormatReader) return Promise.resolve(window.ZXing);
  if (zxingLoadPromise) return zxingLoadPromise;
  zxingLoadPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
    s.async = true;
    const timer = setTimeout(() => reject(new Error('timeout')), 6000);
    s.onload = () => { clearTimeout(timer); resolve(window.ZXing); };
    s.onerror = () => { clearTimeout(timer); reject(new Error('load failed')); };
    document.head.appendChild(s);
  }).catch(() => { zxingLoadPromise = null; return null; });
  return zxingLoadPromise;
}

function stopBarcodeScanner() {
  if (activeZxingReader) {
    try { activeZxingReader.reset(); } catch {}
    activeZxingReader = null;
  }
  if (activeBarcodeRaf) {
    cancelAnimationFrame(activeBarcodeRaf);
    activeBarcodeRaf = 0;
  }
  if (activeBarcodeStream) {
    try {
      activeBarcodeStream.getTracks().forEach(track => track.stop());
    } catch {}
    activeBarcodeStream = null;
  }
}

function handleBarcodeScanned(rawCode, target = activeBarcodeTarget) {
  const code = String(rawCode || '').trim();
  if (!code) return false;
  const norm = code.toLowerCase();

  // Exact match by ID, SKU, or batchNumber first; fallback to unique substring match
  const exact = state.products.find(p =>
    String(p.id || '').trim().toLowerCase() === norm
    || String(p.sku || '').trim().toLowerCase() === norm
    || (p.batchNumber && String(p.batchNumber).trim().toLowerCase() === norm)
  );
  const partialMatches = exact ? [exact] : state.products.filter(p =>
    `${p.id} ${p.sku || ''} ${p.name} ${p.batchNumber || ''}`.toLowerCase().includes(norm)
  );
  const match = exact || (partialMatches.length === 1 ? partialMatches[0] : null);

  if (target === 'pos') {
    if (match) {
      if (match.status === 'Draft') {
        toast(`"${match.name}" is a Draft product and cannot be sold in POS`);
        return false;
      }
      if ((Number(match.stock) || 0) <= 0) {
        toast(`"${match.name}" is out of stock (0 available)`);
        return false;
      }
      addToCart(match.id);
      const posSearch = document.getElementById('pos-search');
      if (posSearch) {
        posSearch.value = '';
        posSearch.dispatchEvent(new Event('input', { bubbles: true }));
      }
      try {
        if (getNotificationSoundConfig().enabled) playNotificationSound('pulse', 0.25);
      } catch {}
      toast(`✓ Scanned & added ${match.name} (${match.id})`);
      return true;
    }
    const posSearch = document.getElementById('pos-search');
    if (posSearch) {
      posSearch.value = code;
      posSearch.dispatchEvent(new Event('input', { bubbles: true }));
    }
    toast(`No exact barcode match for "${code}"`);
    return false;
  }

  // Products / Inventory search target
  tableQuery = code;
  productsPage = 1;
  render();
  if (match) {
    toast(`✓ Found ${match.name} (${match.id})`);
  } else {
    toast(`Filtered by barcode "${code}" (${partialMatches.length} match${partialMatches.length === 1 ? '' : 'es'})`);
  }
  return Boolean(match);
}

function openBarcodeScanner(target = 'pos') {
  stopBarcodeScanner();
  activeBarcodeTarget = target === 'products' ? 'products' : 'pos';
  const subtitle = activeBarcodeTarget === 'pos'
    ? 'Point your phone/webcam at a product barcode or scan with a USB/Bluetooth barcode scanner to add straight to the POS cart.'
    : 'Point your phone/webcam at a barcode or scan with a USB scanner to find the product immediately.';

  const content = `
    <div class="scanner-viewport">
      <video id="barcode-scanner-video" class="scanner-video" autoplay playsinline muted></video>
      <div class="scanner-reticle" aria-hidden="true"></div>
    </div>
    <p class="scanner-status" id="barcode-scanner-status">Initializing camera… You can also scan directly with any USB/Bluetooth barcode scanner below.</p>
    <div class="field">
      <label for="barcode-manual-input">USB Scanner / Manual Barcode or SKU</label>
      <input id="barcode-manual-input" name="barcode-code" type="text" placeholder="Scan barcode or type SKU and press Enter" autocomplete="off" required>
    </div>
  `;
  openDialog('manual-barcode-scan', '📷 Barcode Scanner', subtitle, content, 'Lookup / Add');
  const manualInput = document.getElementById('barcode-manual-input');
  setTimeout(() => manualInput?.focus(), 60);

  const statusEl = document.getElementById('barcode-scanner-status');
  const videoEl = document.getElementById('barcode-scanner-video');

  if (!navigator.mediaDevices?.getUserMedia) {
    if (statusEl) statusEl.textContent = 'Camera unavailable in this browser — use a USB/Bluetooth scanner or type the barcode/SKU below.';
    return;
  }

  navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
    .then(stream => {
      const modal = document.getElementById('app-modal');
      if (!modal?.open) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      activeBarcodeStream = stream;
      if (videoEl) {
        videoEl.srcObject = stream;
        videoEl.play?.().catch(() => {});
      }
      if ('BarcodeDetector' in window) {
        let detector = null;
        try {
          detector = new window.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code']
          });
        } catch {
          try { detector = new window.BarcodeDetector(); } catch {}
        }
        if (detector) {
          if (statusEl) statusEl.textContent = '● Live camera ready — center a barcode inside the frame (or use USB scanner below).';
          const tick = async () => {
            if (!activeBarcodeStream || !document.getElementById('app-modal')?.open) {
              stopBarcodeScanner();
              return;
            }
            if (videoEl && videoEl.readyState >= 2) {
              try {
                const codes = await detector.detect(videoEl);
                if (codes && codes.length && codes[0].rawValue) {
                  const raw = String(codes[0].rawValue).trim();
                  stopBarcodeScanner();
                  document.getElementById('app-modal')?.close();
                  handleBarcodeScanned(raw, activeBarcodeTarget);
                  return;
                }
              } catch {}
            }
            activeBarcodeRaf = requestAnimationFrame(tick);
          };
          activeBarcodeRaf = requestAnimationFrame(tick);
          return;
        }
      }
      if (statusEl) statusEl.textContent = 'Loading iOS camera barcode decoder…';
      loadZxingFallback().then(ZXing => {
        if (!activeBarcodeStream || !document.getElementById('app-modal')?.open) return;
        if (ZXing?.BrowserMultiFormatReader && videoEl) {
          try {
            activeZxingReader = new ZXing.BrowserMultiFormatReader();
            if (statusEl) statusEl.textContent = '● Live camera ready (Safari decoder) — center barcode in frame.';
            activeZxingReader.decodeFromStream(activeBarcodeStream, videoEl, (result) => {
              if (result && result.getText && result.getText()) {
                const raw = String(result.getText()).trim();
                stopBarcodeScanner();
                document.getElementById('app-modal')?.close();
                handleBarcodeScanned(raw, activeBarcodeTarget);
              }
            });
            return;
          } catch {}
        }
        if (statusEl) statusEl.textContent = 'Camera preview active — use USB scanner or enter barcode/SKU below.';
      });
    })
    .catch(() => {
      if (statusEl) statusEl.textContent = 'Camera permission declined or no camera found — use a USB/Bluetooth barcode scanner or type SKU below.';
    });
}

/**
 * Inter-Branch Stock Transfer Dialog
 */
function addStockTransferLineRow(productId, qty = 1) {
  const host = document.getElementById('transfer-lines-host');
  if (!host) return;
  const product = (state.products || []).find(p => p.id === productId);
  if (!product) return;
  const maxStock = Math.max(0, Number(product.stock) || 0);
  if (maxStock <= 0) { toast(`${product.name} has 0 stock in this branch`); return; }
  const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(product.id) : product.id.replace(/"/g, '\\"');
  const existing = host.querySelector(`.transfer-line-row[data-product-id="${escaped}"]`);
  if (existing) {
    const inp = existing.querySelector('.transfer-line-qty');
    if (inp) inp.value = String(Math.min(maxStock, (Number(inp.value) || 0) + (Number(qty) || 1)));
    return;
  }
  const emptyMsg = host.querySelector('.transfer-lines-empty');
  if (emptyMsg) emptyMsg.remove();
  const row = document.createElement('div');
  row.className = 'transfer-line-row';
  row.dataset.productId = product.id;
  row.innerHTML = `
    <div class="transfer-line-copy">
      <strong>${esc(product.name)}</strong>
      <small>${esc(product.id)} · ${maxStock} ${esc(product.unit || 'units')} available</small>
    </div>
    <div class="transfer-line-ctrl">
      <input type="number" step="any" min="1" max="${maxStock}" class="transfer-line-qty" value="${Math.min(maxStock, Math.max(1, Number(qty) || 1))}" aria-label="Transfer qty for ${esc(product.name)}">
      <button type="button" class="button small" data-action="remove-transfer-line" title="Remove item">×</button>
    </div>
  `;
  host.append(row);
}

function openStockTransferDialog() {
  const otherBranches = (state.branches || []).filter(b => b.status !== 'Inactive' && b.id !== activeBranch?.id);
  if (!otherBranches.length) {
    toast('Create at least one other active branch in Branches before transferring stock');
    return;
  }
  const availableProducts = (state.products || []).filter(p => Number(p.stock || 0) > 0 && p.status !== 'Draft');
  if (!availableProducts.length) {
    toast('No in-stock products available in this branch to transfer');
    return;
  }
  const productOptions = sortProducts(availableProducts)
    .map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(p.id)}) — ${p.stock} ${esc(p.unit || 'units')} available</option>`)
    .join('');
  const branchOptions = otherBranches
    .map(b => `<option value="${esc(b.id)}">${esc(b.name)} (${esc(b.id)})</option>`)
    .join('');

  const content = `
    <div class="inline-note" style="margin-bottom:12px">
      Company: <strong>${esc(state.companyName || 'My Company')}</strong> · From: <strong>${esc(activeBranch?.name || state.branch)}</strong> (${esc(activeBranch?.id || 'BR-MAIN')})
    </div>
    <div class="form-grid">
      <div class="field full">
        <label for="transfer-dest-branch">Destination branch (same company)</label>
        <select id="transfer-dest-branch" name="transfer-dest-branch" required>${branchOptions}</select>
      </div>
      <div class="field full">
        <label for="transfer-product-id">Add product(s) to transfer</label>
        <div class="transfer-picker-row">
          <select id="transfer-product-id" name="transfer-product-id">${productOptions}</select>
          <input id="transfer-qty" name="transfer-qty" type="number" step="any" min="1" value="1" placeholder="Qty" style="width:82px" aria-label="Quantity">
          <button type="button" class="button small primary" data-action="add-transfer-line">＋ Add</button>
        </div>
        <small class="field-hint">Click <strong>＋ Add</strong> to transfer multiple products in one batch, or confirm directly for the selected item.</small>
      </div>
      <div class="field full">
        <div class="transfer-lines-host" id="transfer-lines-host">
          <div class="transfer-lines-empty">No extra items queued yet — selected product above will be transferred, or click ＋ Add for a multi-item batch.</div>
        </div>
      </div>
      <div class="field full">
        ${inputField('transfer-note', 'Transfer note / reference', 'e.g. Weekly branch restock', 'text', false, '')}
      </div>
    </div>
  `;
  openDialog(
    'stock-transfer',
    '⇄ Transfer Stock Between Branches',
    'Moves one or multiple products from the current branch to another branch of the same company.',
    content,
    'Confirm stock transfer'
  );
}

function printStockTransferNote(transferId) {
  const tr = (state.stockTransfers || []).find(t => t.id === transferId);
  if (!tr) { toast('Stock transfer record not found'); return false; }
  const items = Array.isArray(tr.items) && tr.items.length
    ? tr.items
    : [{ productId: tr.productId, productName: tr.productName || tr.productId, qty: tr.qty, unit: tr.unit || 'Piece' }];
  const totalUnits = items.reduce((s, i) => s + (Number(i.qty) || 0), 0);
  const rowsHtml = items.map((i, idx) => `<tr><td>${idx + 1}</td><td><strong>${esc(i.productName || i.productId)}</strong><br><small style="color:#64748b">${esc(i.productId || '')}</small></td><td style="text-align:center"><strong>${i.qty}</strong> ${esc(i.unit || '')}</td><td style="text-align:center">☐</td></tr>`).join('');
  const popup = window.open('', '_blank', 'width=820,height=880');
  if (!popup) { toast('Please allow pop-ups to print the Stock Transfer Note'); return false; }
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Transfer Note ${esc(tr.id)}</title><style>
    body{font-family:'IBM Plex Sans',Arial,sans-serif;color:#0f172a;padding:28px;max-width:760px;margin:0 auto}
    .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0a1e36;padding-bottom:14px;margin-bottom:18px}
    .brand{display:flex;align-items:center;gap:12px}
    .brand img{max-height:54px;max-width:140px;object-fit:contain}
    h1{margin:0;font-size:22px;color:#0a1e36}
    .tag{display:inline-block;background:#087f9d;color:#fff;padding:4px 10px;border-radius:6px;font-size:12px;font-weight:700;letter-spacing:.05em}
    .route{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px;font-size:13px}
    .box{border:1px solid #cbd8e6;border-radius:8px;padding:10px 12px;background:#f8fafc}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px}
    th,td{border:1px solid #cbd8e6;padding:8px 10px;text-align:left}
    th{background:#0a1e36;color:#fff;font-size:11px;text-transform:uppercase}
    .sigs{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:34px;font-size:12px}
    .sig-line{border-top:1px solid #334155;padding-top:6px;margin-top:36px}
    @media print{body{padding:12px}}
  </style></head><body>
    <div class="head">
      <div class="brand">
        ${state.companyLogo ? `<img src="${esc(state.companyLogo)}" alt="Logo">` : ''}
        <div>
          <h1>${esc(state.companyName || 'Tide ERP')}</h1>
          <div style="font-size:12px;color:#475569">Inter-Branch Stock Transfer</div>
        </div>
      </div>
      <div style="text-align:right">
        <span class="tag">STOCK TRANSFER NOTE</span>
        <div style="margin-top:6px;font-size:13px"><strong>Ref:</strong> ${esc(tr.id)}</div>
        <div style="font-size:12px;color:#475569">Date: ${dateLabel(tr.date)}</div>
      </div>
    </div>
    <div class="route">
      <div class="box"><div><strong>From Branch:</strong> ${esc(tr.fromBranchName || tr.fromBranchId)}</div><div><strong>Dispatched By:</strong> ${esc(tr.user || '—')}</div></div>
      <div class="box"><div><strong>To Branch:</strong> ${esc(tr.toBranchName || tr.toBranchId)}</div><div><strong>Note:</strong> ${esc(tr.note || '—')}</div></div>
    </div>
    <table>
      <thead><tr><th style="width:40px">#</th><th>Product &amp; SKU</th><th style="width:140px;text-align:center">Quantity</th><th style="width:90px;text-align:center">Received</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
      <tfoot><tr><td colspan="2" style="text-align:right"><strong>Total units</strong></td><td style="text-align:center"><strong>${totalUnits}</strong></td><td></td></tr></tfoot>
    </table>
    <div class="sigs">
      <div><strong>Dispatched By (Source Branch)</strong><div class="sig-line">Name, Signature &amp; Date</div></div>
      <div><strong>Received By (Destination Branch)</strong><div class="sig-line">Name, Signature &amp; Date</div></div>
    </div>
  </body></html>`);
  popup.document.close();
  setTimeout(() => { try { popup.focus(); popup.print(); } catch {} }, 250);
  return true;
}

// Stock Taking System (Multi-Product, Fast Operations, Expiry Date & Pause/Resume)
function renderStocktakeVariance(countedVal, currentStock, unit = '') {
  if (countedVal === '' || countedVal === null || countedVal === undefined || isNaN(Number(countedVal))) {
    return '<span class="muted" style="font-size:11px">Pending</span>';
  }
  const counted = Number(countedVal);
  const diff = counted - Number(currentStock || 0);
  if (diff === 0) {
    return '<span class="stocktake-var match">✓ 0 (Matched)</span>';
  }
  if (diff < 0) {
    return `<span class="stocktake-var shortage">▼ ${diff} ${unit} (Shortage)</span>`;
  }
  return `<span class="stocktake-var surplus">▲ +${diff} ${unit} (Surplus)</span>`;
}

function renderStocktakeExpiryBadge(dateStr) {
  if (!dateStr) return '<small class="muted" style="font-size:10px">No expiry set</small>';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(dateStr);
  exp.setHours(0, 0, 0, 0);
  const diffDays = Math.round((exp - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return `<small class="text-danger" style="font-weight:700;font-size:10px">⚠️ Expired (${Math.abs(diffDays)}d ago)</small>`;
  }
  if (diffDays <= 30) {
    return `<small style="color:#d97706;font-weight:700;font-size:10px">⚠️ Expiring in ${diffDays}d</small>`;
  }
  return `<small style="color:#16a34a;font-weight:600;font-size:10px">✓ Good (${diffDays}d left)</small>`;
}

function renderStocktakeRow(item) {
  const p = state.products.find(prod => prod.id === item.productId) || {
    id: item.productId,
    name: item.productName || item.productId,
    category: item.category || 'General',
    stock: item.currentStock || 0,
    unit: item.unit || 'Piece',
    expiryDate: item.expiryDate || ''
  };
  const curStock = Number(p.stock || 0);
  const countedVal = (item.countedStock !== null && item.countedStock !== undefined && item.countedStock !== '') ? item.countedStock : '';
  const itemExpiry = item.expiryDate !== undefined ? item.expiryDate : (p.expiryDate || '');

  return `
    <tr data-product-id="${esc(p.id)}" data-product-name="${esc(p.name)}" data-product-category="${esc(p.category || '')}" data-current-stock="${curStock}" data-product-unit="${esc(p.unit || '')}">
      <td>
        <strong style="display:block;font-size:13px">${esc(p.name)}</strong>
        <small class="row-source">${esc(p.id)} · ${esc(p.category)}</small>
      </td>
      <td>
        <span class="stocktake-current-badge">${curStock} ${esc(p.unit || '')}</span>
      </td>
      <td>
        <input type="number" step="any" min="0" class="stocktake-qty-input" data-id="${esc(p.id)}" value="${esc(countedVal)}" placeholder="${curStock}" autocomplete="off">
      </td>
      <td>
        <span class="stocktake-var-cell" data-id="${esc(p.id)}">${renderStocktakeVariance(countedVal, curStock, p.unit)}</span>
      </td>
      <td>
        <div style="display:flex;flex-direction:column;gap:3px">
          <input type="date" class="stocktake-exp-input" data-id="${esc(p.id)}" value="${esc(itemExpiry)}">
          <span class="stocktake-exp-status" data-id="${esc(p.id)}">${renderStocktakeExpiryBadge(itemExpiry)}</span>
        </div>
      </td>
      <td style="text-align:center">
        <button type="button" class="stocktake-del-btn" data-action="stocktake-remove-item" data-id="${esc(p.id)}" title="Remove from stock take">✕</button>
      </td>
    </tr>
  `;
}

function renderStocktakeBanner() {
  const draft = state.stocktakeDraft;
  if (!draft || !Array.isArray(draft.items) || !draft.items.length) return '';
  const totalItems = draft.items.length;
  const countedCount = draft.items.filter(item => item.countedStock !== '' && item.countedStock !== null && item.countedStock !== undefined).length;
  const timeStr = draft.updatedAt ? new Date(draft.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  return `
    <div class="stocktake-banner">
      <div class="stocktake-banner-info">
        <span class="stocktake-status-chip">⏸ In progress (paused)</span>
        <strong>Physical stock take session</strong>
        <span>${countedCount} of ${totalItems} products counted ${timeStr ? `· Last saved at ${timeStr}` : ''}</span>
      </div>
      <div class="stocktake-banner-actions">
        <button class="button primary small" data-action="open-stocktake">▶ Resume stock take</button>
        <button class="button small danger-action" data-action="discard-stocktake-draft">Discard draft</button>
      </div>
    </div>
  `;
}

function captureCurrentStocktakeDraft() {
  const rows = Array.from(document.querySelectorAll('#stocktake-table-body tr[data-product-id]'));
  const reason = document.getElementById('stocktake-reason')?.value || 'Physical stock take count';
  const items = rows.map(row => {
    const id = row.dataset.productId;
    const product = state.products.find(p => p.id === id);
    const qtyVal = row.querySelector('.stocktake-qty-input')?.value ?? '';
    const expVal = row.querySelector('.stocktake-exp-input')?.value ?? (product?.expiryDate || '');
    return {
      productId: id,
      productName: product?.name || id,
      sku: product?.id || '',
      category: product?.category || 'General',
      currentStock: product ? product.stock : Number(row.dataset.currentStock || 0),
      unit: product?.unit || row.dataset.productUnit || 'Piece',
      cost: product?.cost || 0,
      countedStock: qtyVal.trim(),
      expiryDate: expVal.trim(),
      initialExpiryDate: product?.expiryDate || ''
    };
  });

  return {
    id: state.stocktakeDraft?.id || ('STK-' + Date.now()),
    startedAt: state.stocktakeDraft?.startedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    reason,
    items
  };
}

let stocktakeAutoSaveTimer = null;
function autoSaveStocktakeDraft() {
  clearTimeout(stocktakeAutoSaveTimer);
  stocktakeAutoSaveTimer = setTimeout(() => {
    const draft = captureCurrentStocktakeDraft();
    if (draft.items.length > 0) {
      state.stocktakeDraft = draft;
      saveState();
      const indicator = document.getElementById('stocktake-save-indicator');
      if (indicator) {
        indicator.textContent = `✓ Auto-saved at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
        indicator.style.opacity = '1';
        setTimeout(() => { if (indicator) indicator.style.opacity = '0.7'; }, 2000);
      }
    }
  }, 350);
}

function updateStocktakeStats() {
  const rows = Array.from(document.querySelectorAll('#stocktake-table-body tr[data-product-id]'));
  let total = rows.length;
  let counted = 0;
  let netDelta = 0;

  for (const row of rows) {
    const cur = Number(row.dataset.currentStock || 0);
    const val = row.querySelector('.stocktake-qty-input')?.value.trim();
    if (val !== '' && !isNaN(Number(val))) {
      counted++;
      netDelta += (Number(val) - cur);
    }
  }

  const elTotal = document.getElementById('st-stat-total');
  const elCounted = document.getElementById('st-stat-counted');
  const elUncounted = document.getElementById('st-stat-uncounted');
  const elVariance = document.getElementById('st-stat-variance');

  if (elTotal) elTotal.textContent = total;
  if (elCounted) elCounted.textContent = counted;
  if (elUncounted) elUncounted.textContent = total - counted;
  if (elVariance) {
    elVariance.textContent = (netDelta > 0 ? `+${netDelta}` : String(netDelta)) + ' units';
    elVariance.style.color = netDelta === 0 ? '#16a34a' : (netDelta < 0 ? '#dc2626' : '#2563eb');
  }

  const emptyMsg = document.getElementById('stocktake-empty-row');
  if (emptyMsg) emptyMsg.style.display = total === 0 ? '' : 'none';
}

function pauseStocktakeSession() {
  const draft = captureCurrentStocktakeDraft();
  state.stocktakeDraft = draft;
  saveState();
  document.getElementById('app-modal')?.close();
  render();
  toast('Stock take paused! Your count progress is saved. You can take a break and resume anytime.');
}

function stocktakeAddSingleProduct(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) return;

  const existingRow = document.querySelector(`#stocktake-table-body tr[data-product-id="${esc(product.id)}"]`);
  if (existingRow) {
    const input = existingRow.querySelector('.stocktake-qty-input');
    input?.focus();
    input?.select();
    existingRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    toast(`${product.name} is already in the count worksheet`);
    const searchRes = document.getElementById('stocktake-search-results');
    if (searchRes) searchRes.hidden = true;
    return;
  }

  const emptyRow = document.getElementById('stocktake-empty-row');
  if (emptyRow) emptyRow.style.display = 'none';

  const tbody = document.getElementById('stocktake-table-body');
  if (!tbody) return;

  const temp = document.createElement('tbody');
  temp.innerHTML = renderStocktakeRow({
    productId: product.id,
    productName: product.name,
    category: product.category,
    currentStock: product.stock,
    unit: product.unit,
    expiryDate: product.expiryDate || '',
    countedStock: ''
  });

  const newRow = temp.firstElementChild;
  tbody.appendChild(newRow);

  const searchInput = document.getElementById('stocktake-search-input');
  if (searchInput) searchInput.value = '';
  const searchRes = document.getElementById('stocktake-search-results');
  if (searchRes) searchRes.hidden = true;

  const input = newRow.querySelector('.stocktake-qty-input');
  input?.focus();
  newRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  updateStocktakeStats();
  autoSaveStocktakeDraft();
}

function stocktakeAddAllActiveProducts() {
  const tbody = document.getElementById('stocktake-table-body');
  if (!tbody) return;
  const existingIds = new Set(Array.from(tbody.querySelectorAll('tr[data-product-id]')).map(r => r.dataset.productId));
  const activeProds = state.products.filter(p => p.status !== 'Draft' && !existingIds.has(p.id));

  if (!activeProds.length) {
    toast('All active products are already in the count sheet');
    return;
  }

  const emptyRow = document.getElementById('stocktake-empty-row');
  if (emptyRow) emptyRow.style.display = 'none';

  const html = activeProds.map(p => renderStocktakeRow({
    productId: p.id,
    productName: p.name,
    category: p.category,
    currentStock: p.stock,
    unit: p.unit,
    expiryDate: p.expiryDate || '',
    countedStock: ''
  })).join('');

  const temp = document.createElement('tbody');
  temp.innerHTML = html;
  while (temp.firstElementChild) {
    tbody.appendChild(temp.firstElementChild);
  }

  updateStocktakeStats();
  autoSaveStocktakeDraft();
  toast(`Added ${activeProds.length} active products to worksheet`);
}

function stocktakeAddCategory(cat) {
  if (!cat) return;
  const tbody = document.getElementById('stocktake-table-body');
  if (!tbody) return;
  const existingIds = new Set(Array.from(tbody.querySelectorAll('tr[data-product-id]')).map(r => r.dataset.productId));
  const prods = state.products.filter(p => p.category === cat && !existingIds.has(p.id));

  if (!prods.length) {
    toast(`All products from category "${cat}" are already in the worksheet`);
    return;
  }

  const emptyRow = document.getElementById('stocktake-empty-row');
  if (emptyRow) emptyRow.style.display = 'none';

  const html = prods.map(p => renderStocktakeRow({
    productId: p.id,
    productName: p.name,
    category: p.category,
    currentStock: p.stock,
    unit: p.unit,
    expiryDate: p.expiryDate || '',
    countedStock: ''
  })).join('');

  const temp = document.createElement('tbody');
  temp.innerHTML = html;
  while (temp.firstElementChild) {
    tbody.appendChild(temp.firstElementChild);
  }

  updateStocktakeStats();
  autoSaveStocktakeDraft();
  toast(`Added ${prods.length} products from ${cat}`);
}

function stocktakeFillCurrentStock() {
  const rows = Array.from(document.querySelectorAll('#stocktake-table-body tr[data-product-id]'));
  let count = 0;
  for (const row of rows) {
    const input = row.querySelector('.stocktake-qty-input');
    if (input && input.value.trim() === '') {
      input.value = row.dataset.currentStock || '0';
      const varCell = row.querySelector('.stocktake-var-cell');
      if (varCell) varCell.innerHTML = renderStocktakeVariance(input.value, Number(row.dataset.currentStock || 0), row.dataset.productUnit);
      count++;
    }
  }
  updateStocktakeStats();
  autoSaveStocktakeDraft();
  toast(`Filled ${count} uncounted products with current stock`);
}

function stocktakeClearAllCounts() {
  const rows = Array.from(document.querySelectorAll('#stocktake-table-body tr[data-product-id]'));
  for (const row of rows) {
    const input = row.querySelector('.stocktake-qty-input');
    if (input) input.value = '';
    const varCell = row.querySelector('.stocktake-var-cell');
    if (varCell) varCell.innerHTML = renderStocktakeVariance('', Number(row.dataset.currentStock || 0), row.dataset.productUnit);
  }
  updateStocktakeStats();
  autoSaveStocktakeDraft();
  toast('Cleared all counts');
}

let stocktakeSortDir = '';

function stocktakeSortRows(forceDir = '') {
  const tbody = document.getElementById('stocktake-table-body');
  if (!tbody) return;
  const nextDir = forceDir || (stocktakeSortDir === 'asc' ? 'desc' : 'asc');
  stocktakeSortDir = nextDir;

  const rows = Array.from(tbody.querySelectorAll('tr[data-product-id]'));
  rows.sort((a, b) => {
    const nameA = (a.dataset.productName || a.querySelector('strong')?.textContent || '').trim();
    const nameB = (b.dataset.productName || b.querySelector('strong')?.textContent || '').trim();
    const cmp = nameA.localeCompare(nameB, undefined, { sensitivity: 'base', numeric: true });
    return nextDir === 'desc' ? -cmp : cmp;
  });

  const emptyRowEl = document.getElementById('stocktake-empty-row');
  const noMatchEl = document.getElementById('stocktake-no-match-row');
  const anchor = emptyRowEl || noMatchEl || null;
  for (const row of rows) {
    tbody.insertBefore(row, anchor);
  }
  if (noMatchEl) tbody.appendChild(noMatchEl);

  const btn = document.getElementById('stocktake-sort-btn');
  if (btn) {
    btn.dataset.sortDir = nextDir;
    btn.textContent = nextDir === 'asc' ? '↑ A–Z' : '↓ Z–A';
    btn.classList.add('is-active');
  }
  const th = document.getElementById('stocktake-product-th');
  if (th) {
    th.textContent = nextDir === 'asc' ? 'Product ▲' : 'Product ▼';
  }
  autoSaveStocktakeDraft();
}

function stocktakeFilterSheet(rawTerm) {
  const tbody = document.getElementById('stocktake-table-body');
  if (!tbody) return;
  const term = String(rawTerm ?? '').trim().toLowerCase();
  const rows = Array.from(tbody.querySelectorAll('tr[data-product-id]'));
  let visible = 0;

  for (const row of rows) {
    if (!term) {
      row.hidden = false;
      visible++;
      continue;
    }
    const name = (row.dataset.productName || row.querySelector('strong')?.textContent || '').toLowerCase();
    const id = (row.dataset.productId || '').toLowerCase();
    const cat = (row.dataset.productCategory || '').toLowerCase();
    const match = name.includes(term) || id.includes(term) || cat.includes(term);
    row.hidden = !match;
    if (match) visible++;
  }

  const matchEl = document.getElementById('st-stat-match');
  if (matchEl) {
    if (term && rows.length > 0) {
      matchEl.hidden = false;
      matchEl.textContent = `Showing ${visible} of ${rows.length}`;
    } else {
      matchEl.hidden = true;
      matchEl.textContent = '';
    }
  }

  const noMatchEl = document.getElementById('stocktake-no-match-row');
  if (noMatchEl) {
    noMatchEl.style.display = (term && rows.length > 0 && visible === 0) ? '' : 'none';
  }
}

function openStocktakeDialog() {
  stocktakeSortDir = '';
  if (!userHasPermission('inventory', 'stocktake')) {
    toast('You do not have permission to run stock take');
    return;
  }
  if (!state.products.length) {
    toast('Add products to Inventory before running a stock take');
    return;
  }

  const hasDraft = state.stocktakeDraft && Array.isArray(state.stocktakeDraft.items) && state.stocktakeDraft.items.length > 0;
  const draft = hasDraft ? state.stocktakeDraft : null;
  const items = draft ? draft.items : [];
  const reason = draft?.reason || 'Monthly physical stock take';

  const categories = Array.from(new Set(state.products.map(p => p.category).filter(Boolean))).sort();
  const categoryOptions = categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  const activeProducts = state.products.filter(p => p.status !== 'Draft');

  const content = `
    <input type="hidden" name="dialog-kind" value="finalize-stocktake">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
      <div style="display:flex;align-items:center;gap:10px">
        <label style="font-size:12px;font-weight:700">Reason / Reference:
          <input id="stocktake-reason" name="stocktake-reason" value="${esc(reason)}" class="text-control" style="margin-left:6px;width:260px;display:inline-block;padding:6px 10px;font-size:12px">
        </label>
      </div>
      <div style="font-size:11px;color:var(--muted);transition:opacity 0.3s ease" id="stocktake-save-indicator">
        ${hasDraft ? `⏸ Resumed session (started ${new Date(draft.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})` : 'Physical counts directly replace current stock'}
      </div>
    </div>

    <div class="stocktake-toolbar">
      <div class="stocktake-search-wrap">
        <input type="text" id="stocktake-search-input" class="stocktake-search-input" placeholder="🔍 Search product name, SKU or scan barcode to add... (Press Enter to add)" autocomplete="off">
        <div id="stocktake-search-results" class="stocktake-search-results" hidden></div>
      </div>
      <button type="button" class="button small" data-action="stocktake-add-all" title="Add all active inventory products to this count sheet">＋ Add all active (${activeProducts.length})</button>
      <select id="stocktake-select-category" class="select-control small" style="max-width:180px">
        <option value="">＋ Add by category...</option>
        ${categoryOptions}
      </select>
      <button type="button" class="button small" data-action="stocktake-fill-current" title="Set uncounted fields to match their current stock">Fill with current</button>
      <button type="button" class="button small" data-action="stocktake-clear-all" title="Clear all counted inputs">Clear counts</button>
    </div>

    <div class="stocktake-stats-bar">
      <div class="stocktake-stats-left">
        <span>Products in sheet: <strong id="st-stat-total">${items.length}</strong></span>
        <span>•</span>
        <span>Counted: <strong id="st-stat-counted" style="color:#16a34a">0</strong></span>
        <span>•</span>
        <span>Remaining: <strong id="st-stat-uncounted" style="color:#d97706">0</strong></span>
        <span>•</span>
        <span>Net Variance: <strong id="st-stat-variance" style="font-weight:700">0 units</strong></span>
      </div>
      <div class="stocktake-sheet-controls">
        <input type="search" id="stocktake-sheet-search" class="stocktake-sheet-search" placeholder="🔎 Filter in count…" aria-label="Search products inside this stock take" autocomplete="off">
        <span id="st-stat-match" class="stocktake-match-count" hidden></span>
        <button type="button" class="button small stocktake-sort-btn" id="stocktake-sort-btn" data-action="stocktake-sort-alpha" data-sort-dir="" title="Sort products in this count sheet alphabetically">⇅ A–Z</button>
      </div>
    </div>

    <div class="stocktake-table-wrap">
      <table class="stocktake-table">
        <thead>
          <tr>
            <th id="stocktake-product-th" class="stocktake-th-sortable" data-action="stocktake-sort-alpha" title="Click to sort alphabetically (A–Z / Z–A)" style="min-width:200px">Product ⇅</th>
            <th style="min-width:110px">Current Stock</th>
            <th style="min-width:140px">Physical Count (New stock)</th>
            <th style="min-width:130px">Variance</th>
            <th style="min-width:150px">Expiry Date</th>
            <th style="width:40px;text-align:center">✕</th>
          </tr>
        </thead>
        <tbody id="stocktake-table-body">
          ${items.map(renderStocktakeRow).join('')}
          <tr id="stocktake-empty-row" style="${items.length ? 'display:none' : ''}">
            <td colspan="6" style="text-align:center;padding:32px 16px;color:var(--muted)">
              <div style="font-size:24px;margin-bottom:6px">▤</div>
              <strong>No products added to this stock take worksheet yet</strong>
              <p style="margin:4px 0 10px;font-size:12px">Use the search box above or click "＋ Add all active" to quickly populate the list.</p>
            </td>
          </tr>
          <tr id="stocktake-no-match-row" style="display:none">
            <td colspan="6" style="text-align:center;padding:20px 16px;color:var(--muted);font-size:12px">
              No products in this count sheet match your filter.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  const extraAction = `
    <button type="button" class="button" data-action="pause-stocktake" title="Pause counting and save draft for a break">⏸ Pause & Save draft (Take a break)</button>
    ${hasDraft ? `<button type="button" class="button small danger-action" data-action="discard-stocktake-draft">Discard draft</button>` : ''}
  `;

  openModal(
    'Stock take',
    'Verify on-hand products and expiry dates. Physical counts will directly replace current stock.',
    content,
    '✓ Finalize & Apply Stock Count',
    extraAction
  );

  const form = document.getElementById('modal-content');
  if (form) form.dataset.dialogKind = 'finalize-stocktake';

  updateStocktakeStats();
}

function handleStocktakeSearch(term) {
  const query = String(term || '').trim().toLowerCase();
  const res = document.getElementById('stocktake-search-results');
  if (!res) return;

  if (!query) {
    res.hidden = true;
    res.innerHTML = '';
    return;
  }

  const existingIds = new Set(Array.from(document.querySelectorAll('#stocktake-table-body tr[data-product-id]')).map(r => r.dataset.productId));
  const matches = state.products.filter(p => {
    return `${p.id} ${p.name} ${p.category} ${p.batchNumber || ''}`.toLowerCase().includes(query);
  }).slice(0, 15);

  if (!matches.length) {
    res.hidden = false;
    res.innerHTML = '<div style="padding:10px 14px;color:var(--muted);font-size:12px">No matching products found</div>';
    return;
  }

  res.hidden = false;
  res.innerHTML = matches.map(p => {
    const alreadyAdded = existingIds.has(p.id);
    return `
      <div class="stocktake-search-item" data-action="stocktake-pick-product" data-id="${esc(p.id)}" style="${alreadyAdded ? 'opacity:0.6' : ''}">
        <div>
          <strong style="font-size:12px">${esc(p.name)}</strong>
          <small class="muted" style="display:block;font-size:10px">${esc(p.id)} · ${esc(p.category)} · Current: <b>${p.stock} ${esc(p.unit || '')}</b></small>
        </div>
        <button type="button" class="button small ${alreadyAdded ? '' : 'primary'}" style="font-size:10px;padding:3px 8px">
          ${alreadyAdded ? 'Added' : '＋ Add'}
        </button>
      </div>
    `;
  }).join('');
}

// Product Management
function renderProductManagement() {
  const rows = sortProducts(inventoryRowsFiltered());
  const totalFiltered = rows.length;
  const pageSize = Number(productsPageSize) || 0;
  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(totalFiltered / pageSize)) : 1;
  productsPage = Math.max(1, Math.min(productsPage, totalPages));
  const startIdx = pageSize > 0 ? (productsPage - 1) * pageSize : 0;
  const visibleRows = pageSize > 0 ? rows.slice(startIdx, startIdx + pageSize) : rows;
  const showStart = totalFiltered ? startIdx + 1 : 0;
  const showEnd = startIdx + visibleRows.length;
  const selectedCount = selectedProductIds.size;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiredProducts = state.products.filter(p => {
    if (!p.expiryDate) return false;
    const exp = new Date(p.expiryDate);
    exp.setHours(0, 0, 0, 0);
    return exp < today;
  });

  const expiring30Products = state.products.filter(p => {
    if (!p.expiryDate) return false;
    const exp = new Date(p.expiryDate);
    exp.setHours(0, 0, 0, 0);
    const diff = Math.round((exp - today) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= 30;
  });

  const allWithExpiry = state.products.filter(p => p.expiryDate);
  const expiryAlertsCount = expiredProducts.length + expiring30Products.length;

  return `
    ${heading('Product Management', 'Manage product catalog, pricing, cost, barcodes, custom price lists, batch expiration, and CSV bulk tools.', `
      <button class="button" data-action="jump-to-pricelist">🏷 Price list</button>
      <button class="button" data-action="export-inventory">↓ Export CSV</button>
      <button class="button" data-action="import-products">↑ Upload CSV</button>
      <button class="button" data-action="download-product-template">↓ CSV template</button>
      <button class="button primary" data-action="new-product">＋ Add product</button>
    `)}
    <input id="product-csv-file" type="file" accept=".csv,text/csv" hidden>
    <section class="summary-strip">
      <div class="summary-mini"><small>Total Products</small><strong>${state.products.length}</strong></div>
      <div class="summary-mini"><small>Stock Value (at cost)</small><strong>${money(state.products.reduce((sum, p) => sum + p.stock * p.cost, 0))}</strong></div>
      ${(() => {
        const oosCount = state.products.filter(p => p.status !== 'Draft' && (Number(p.stock) || 0) <= 0).length;
        const lowOnlyCount = state.products.filter(p => p.status !== 'Draft' && (Number(p.stock) || 0) > 0 && (Number(p.stock) || 0) <= (Number(p.low) || 0)).length;
        return `<div class="summary-mini"><small>Out of stock / Low</small><strong style="color:${oosCount > 0 ? '#ef233c' : lowOnlyCount > 0 ? '#d97706' : 'var(--ink)'}">${oosCount} out · ${lowOnlyCount} low</strong></div>`;
      })()}
      <div class="summary-mini" style="cursor:pointer" data-action="jump-to-expiry" title="Jump to Product Expiration & Management">
        <small>Expiring / Expired</small>
        <strong style="color:${expiredProducts.length > 0 ? '#ef233c' : expiring30Products.length > 0 ? '#f57c00' : 'var(--ink)'}">
          ${expiryAlertsCount} alert${expiryAlertsCount !== 1 ? 's' : ''}
        </strong>
      </div>
    </section>
    <section class="table-panel">
      <div class="toolbar">
        <div class="toolbar-left">
          <label class="search-box"><input id="table-search" placeholder="Search product name, SKU, category, batch…" value="${esc(tableQuery)}"></label>
          <button type="button" class="button small" data-action="open-barcode-scanner" data-scan-target="products" title="Scan barcode to find product">📷 Scan</button>
        </div>
        <span class="muted" id="inventory-result-count" style="font-size:11px">${totalFiltered ? `Showing ${showStart}–${showEnd} of ${totalFiltered}` : '0'} (${state.products.length} total)</span>
        <div id="bulk-product-bar" class="bulk-action-bar" ${selectedCount > 0 ? 'style="display:flex"' : 'hidden style="display:none"'}>
          <span id="bulk-product-count" class="muted" style="font-size:11px">${selectedCount > 0 ? `${selectedCount} product${selectedCount !== 1 ? 's' : ''} selected` : ''}</span>
          <button class="button small" data-action="pricelist-use-selected">🏷 Add to Price List</button>
          <button class="button small danger-action" data-action="bulk-delete-products">Delete selected</button>
        </div>
      </div>
      ${(() => {
        const oosCount = state.products.filter(p => p.status !== 'Draft' && (Number(p.stock) || 0) <= 0).length;
        const lowOnlyCount = state.products.filter(p => p.status !== 'Draft' && (Number(p.stock) || 0) > 0 && (Number(p.stock) || 0) <= (Number(p.low) || 0)).length;
        return renderCollapsibleFilterBar({
        key: 'products',
        title: 'Filter products',
        inline: true,
        activeChips: inventoryFilter ? [{
          out: 'Out of stock',
          low: 'Low stock',
          healthy: 'In stock',
          draft: 'Drafts',
          active: 'Active',
          expired: 'Expired',
          'expiring-soon': 'Expiring ≤ 30 days',
          'has-expiry': 'Has expiry dates'
        }[inventoryFilter] || inventoryFilter] : [],
        clearAction: 'clear-product-filters',
        bodyHtml: `
          <label class="filter-label">Stock &amp; Expiry
            <select class="select-control" id="inventory-filter">
              <option value="" ${inventoryFilter === '' ? 'selected' : ''}>All products</option>
              <option value="out" ${inventoryFilter === 'out' ? 'selected' : ''}>Out of stock (${oosCount})</option>
              <option value="low" ${inventoryFilter === 'low' ? 'selected' : ''}>Low stock (${lowOnlyCount})</option>
              <option value="healthy" ${inventoryFilter === 'healthy' ? 'selected' : ''}>In stock</option>
              <option value="draft" ${inventoryFilter === 'draft' ? 'selected' : ''}>Drafts</option>
              <option value="active" ${inventoryFilter === 'active' ? 'selected' : ''}>Active</option>
              <option value="expired" ${inventoryFilter === 'expired' ? 'selected' : ''}>Expired (${expiredProducts.length})</option>
              <option value="expiring-soon" ${inventoryFilter === 'expiring-soon' ? 'selected' : ''}>Expiring in ≤ 30 days (${expiring30Products.length})</option>
              <option value="has-expiry" ${inventoryFilter === 'has-expiry' ? 'selected' : ''}>All with expiry dates (${allWithExpiry.length})</option>
            </select>
          </label>
          ${inventoryFilter ? `<button type="button" class="button small" data-action="clear-product-filters">✕ Clear filter</button>` : ''}
        `
      }); })()}
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr><th style="width:36px"><input type="checkbox" id="select-all-products" title="Select all" style="cursor:pointer"></th><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Cost</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody id="inventory-table-body">${inventoryRows(visibleRows)}</tbody>
        </table>
      </div>
      ${totalFiltered > 50 || pageSize > 0 ? `
        <div class="table-pagination-bar" id="products-pagination-bar">
          <div class="pagination-meta">
            <span>Showing <strong>${showStart}–${showEnd}</strong> of <strong>${totalFiltered}</strong> products</span>
            <label class="pagination-size-label">Per page:
              <select class="select-control small" id="products-page-size" aria-label="Products per page">
                <option value="50" ${pageSize === 50 ? 'selected' : ''}>50</option>
                <option value="100" ${pageSize === 100 ? 'selected' : ''}>100</option>
                <option value="250" ${pageSize === 250 ? 'selected' : ''}>250</option>
                <option value="0" ${pageSize === 0 ? 'selected' : ''}>All (${totalFiltered})</option>
              </select>
            </label>
          </div>
          ${pageSize > 0 && totalPages > 1 ? `
            <div class="pagination-controls">
              <button type="button" class="button small" data-action="products-page-prev" ${productsPage <= 1 ? 'disabled' : ''}>← Prev</button>
              <span class="pagination-page-label">Page ${productsPage} of ${totalPages}</span>
              <button type="button" class="button small" data-action="products-page-next" ${productsPage >= totalPages ? 'disabled' : ''}>Next →</button>
            </div>
          ` : ''}
        </div>
      ` : ''}
    </section>

    ${renderPriceListBuilderSection()}

    ${renderExpiryManagementSection()}
  `;
}

// Inventory Management
function renderInventoryManagement() {
  const stocktakes = Array.isArray(state.stocktakes) ? state.stocktakes : [];
  const movements = Array.isArray(state.stockMovements) ? state.stockMovements : [];
  const totalStockQty = state.products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
  const totalCostValue = state.products.reduce((sum, p) => sum + Number(p.stock || 0) * Number(p.cost || 0), 0);
  const lowStockCount = state.products.filter(p => p.stock <= p.low && p.status !== 'Draft').length;
  const isAdmin = isWorkspaceAdministrator();

  const filteredMovements = movements.filter(m => {
    if (inventoryMovementTypeFilter && inventoryMovementTypeFilter !== '') {
      if (inventoryMovementTypeFilter === 'stocktake' && !m.id?.startsWith('STK') && !m.reason?.toLowerCase().includes('stock take')) return false;
      if (inventoryMovementTypeFilter === 'adjustment' && (m.id?.startsWith('STK') || m.reason?.toLowerCase().includes('stock take'))) return false;
    }
    if (tableQuery && !`${m.id} ${m.product} ${m.reason} ${m.user || ''}`.toLowerCase().includes(tableQuery.toLowerCase())) return false;
    return true;
  });

  return `
    ${heading('Inventory Management', 'Dedicated physical stock taking, stock count history, inter-branch stock transfers, and stock movement ledger.', `
      <button class="button ${state.stocktakeDraft?.items?.length ? 'primary' : ''}" data-action="open-stocktake">${state.stocktakeDraft?.items?.length ? '▶ Resume stock take' : '▤ New stock take'}</button>
      <button class="button" data-action="new-stock-transfer">⇄ Transfer stock</button>
      <button class="button" data-action="bulk-stock-adjust">± Adjust stock</button>
      <button class="button" data-action="export-stocktakes">↓ Export stock takes</button>
      <button class="button" data-action="export-stock-movements">↓ Export stock ledger</button>
    `)}

    ${renderStocktakeBanner()}

    <section class="summary-strip">
      <div class="summary-mini"><small>Total On-Hand Quantity</small><strong>${totalStockQty.toLocaleString()} units</strong></div>
      <div class="summary-mini"><small>Stock Valuation (at cost)</small><strong>${money(totalCostValue)}</strong></div>
      <div class="summary-mini"><small>Low stock items</small><strong style="color:${lowStockCount > 0 ? '#d97706' : 'var(--ink)'}">${lowStockCount}</strong></div>
      <div class="summary-mini"><small>Stock Takes Recorded</small><strong>${stocktakes.length} sessions</strong></div>
    </section>

    <!-- Stock Take Sessions & Historical Audit Ledger -->
    <section class="table-panel">
      <div class="table-heading" style="padding:16px 20px 8px">
        <div>
          <h2 style="font-size:15px;margin:0 0 4px">Physical Stock Take History &amp; Audits</h2>
          <p class="panel-subtitle" style="margin:0">Auditable permanent records of all past physical count sessions and reconciliation worksheets.</p>
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Session Ref</th>
              <th>Reason / Reference</th>
              <th>Counted</th>
              <th>Discrepancy Breakdown</th>
              <th>Net Quantity Delta</th>
              <th>Conducted By</th>
              <th>Status</th>
              <th>Worksheet &amp; Actions</th>
            </tr>
          </thead>
          <tbody>
            ${stocktakes.length ? stocktakes.map(st => {
    const netSign = st.netQtyDelta > 0 ? `+${st.netQtyDelta}` : `${st.netQtyDelta}`;
    const deltaClass = st.netQtyDelta === 0 ? 'stocktake-diff-pill match' : st.netQtyDelta > 0 ? 'stocktake-diff-pill surplus' : 'stocktake-diff-pill shortage';
    const isRevoked = st.status === 'Revoked';
    return `
                <tr class="${isRevoked ? 'row-revoked' : ''}">
                  <td><strong>${dateLabel(st.dateStr || st.date?.slice(0, 10))}</strong><br><small class="muted">${st.date ? new Date(st.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</small></td>
                  <td>
                    <strong>${esc(st.id)}</strong>
                    ${st.editedAt ? `<br><small class="muted" title="Edited on ${dateLabel(st.editedAt.slice(0, 10))}">Edited</small>` : ''}
                  </td>
                  <td>${esc(st.reason || 'Physical count')}</td>
                  <td><strong>${st.countedProducts || st.items?.length || 0}</strong> products</td>
                  <td>
                    <span class="stocktake-diff-pill match" title="Perfect match">${st.matchedCount || 0} Match</span>
                    ${st.shortageCount ? `<span class="stocktake-diff-pill shortage" title="Missing stock">${st.shortageCount} Short</span>` : ''}
                    ${st.surplusCount ? `<span class="stocktake-diff-pill surplus" title="Excess stock">${st.surplusCount} Surplus</span>` : ''}
                  </td>
                  <td><span class="${deltaClass}">${netSign} units</span></td>
                  <td>${esc(st.user || 'Administrator')}</td>
                  <td>
                    ${isRevoked
        ? `<span class="stocktake-diff-pill shortage" title="Revoked on ${dateLabel(st.revokedAt?.slice(0, 10))}">Revoked</span>`
        : `<span class="stocktake-diff-pill match">Active</span>`}
                  </td>
                  <td>
                    <div style="display:inline-flex;gap:4px;align-items:center;flex-wrap:wrap">
                      <button type="button" class="button small" data-action="view-stocktake-session" data-id="${esc(st.id)}" title="View worksheet">👁 Worksheet</button>
                      ${isAdmin ? `
                        <details class="order-actions stocktake-actions" style="display:inline-block">
                          <summary aria-label="Admin actions for ${esc(st.id)}" title="Admin options">⋮</summary>
                          <div class="order-actions-menu">
                            ${!isRevoked ? `<button type="button" data-action="edit-stocktake-session" data-id="${esc(st.id)}">✎ Edit session counts</button>` : ''}
                            ${!isRevoked ? `<button type="button" data-action="revoke-stocktake-session" data-id="${esc(st.id)}" class="danger-action" style="color:#ef4444">↺ Revoke &amp; Revert Stock</button>` : ''}
                            <span class="menu-divider"></span>
                            <button type="button" data-action="delete-stocktake-session" data-id="${esc(st.id)}" class="danger-action" style="color:#dc2626">🗑 Delete session</button>
                          </div>
                        </details>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `;
  }).join('') : emptyRow(9, 'No physical stock takes recorded yet. Click "New stock take" to conduct an audit.')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Inter-Branch Stock Transfers History -->
    <section class="table-panel">
      <div class="table-heading" style="padding:16px 20px 8px">
        <div>
          <h2 style="font-size:15px;margin:0 0 4px">Inter-Branch Stock Transfers</h2>
          <p class="panel-subtitle" style="margin:0">Company-wide log of stock moved between branches with real-time Firestore sync.</p>
        </div>
        <button type="button" class="button small" data-action="new-stock-transfer">⇄ Transfer stock</button>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Transfer Ref</th>
              <th>Product</th>
              <th>Route</th>
              <th>Quantity</th>
              <th>Note</th>
              <th>Conducted By</th>
            </tr>
          </thead>
          <tbody>
            ${(state.stockTransfers || []).length ? (state.stockTransfers || []).map(tr => {
              const items = Array.isArray(tr.items) && tr.items.length ? tr.items : [{ productId: tr.productId, productName: tr.productName || tr.productId, qty: tr.qty, unit: tr.unit || '' }];
              const prodCell = items.length === 1
                ? `<strong>${esc(items[0].productName || items[0].productId)}</strong><br><small class="muted">${esc(items[0].productId || '')}</small>`
                : `<strong>${items.length} products</strong><br><small class="muted">${esc(items.slice(0, 2).map(i => i.productName).join(', '))}${items.length > 2 ? ` +${items.length - 2} more` : ''}</small>`;
              const qtyTotal = items.reduce((s, i) => s + (Number(i.qty) || 0), 0);
              return `
              <tr>
                <td><strong>${dateLabel(tr.date)}</strong></td>
                <td><small>${esc(tr.id)}</small><br><button type="button" class="text-link" style="font-size:11px" data-action="print-stock-transfer" data-id="${esc(tr.id)}">🖨 Print note</button></td>
                <td>${prodCell}</td>
                <td><span class="transfer-route-badge">${esc(tr.fromBranchName || tr.fromBranchId)} → ${esc(tr.toBranchName || tr.toBranchId)}</span></td>
                <td><strong>${qtyTotal}${items.length === 1 && items[0].unit ? ` ${esc(items[0].unit)}` : ' units'}</strong></td>
                <td>${esc(tr.note || '—')}</td>
                <td>${esc(tr.user || '—')}</td>
              </tr>
            `;
            }).join('') : emptyRow(7, 'No inter-branch stock transfers recorded yet. Click "Transfer stock" to move inventory between branches.')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Stock Movements & Adjustments Ledger -->
    <section class="table-panel">
      <div class="toolbar">
        <div class="toolbar-left">
          <label class="search-box"><input id="table-search" placeholder="Search product, movement ref, reason…" value="${esc(tableQuery)}"></label>
        </div>
        <span class="muted" style="font-size:11px">${filteredMovements.length} of ${movements.length} movements</span>
      </div>
      ${renderCollapsibleFilterBar({
        key: 'inventory-movements',
        title: 'Filter movements',
        inline: true,
        activeChips: inventoryMovementTypeFilter ? [inventoryMovementTypeFilter === 'stocktake' ? 'Stock takes only' : 'Manual adjustments only'] : [],
        clearAction: 'clear-movement-filters',
        bodyHtml: `
          <label class="filter-label">Movement type
            <select class="select-control" id="inventory-movement-filter">
              <option value="" ${!inventoryMovementTypeFilter ? 'selected' : ''}>All movement types</option>
              <option value="stocktake" ${inventoryMovementTypeFilter === 'stocktake' ? 'selected' : ''}>Stock takes only</option>
              <option value="adjustment" ${inventoryMovementTypeFilter === 'adjustment' ? 'selected' : ''}>Manual adjustments only</option>
            </select>
          </label>
          ${inventoryMovementTypeFilter ? `<button type="button" class="button small" data-action="clear-movement-filters">✕ Clear filter</button>` : ''}
        `
      })}
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Product</th>
              <th>Movement ID</th>
              <th>Before</th>
              <th>After</th>
              <th>Variance</th>
              <th>Reason / Memo</th>
              <th>Auditor</th>
              <th>Status</th>
              ${isAdmin ? '<th>Actions</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${filteredMovements.length ? filteredMovements.map(m => {
    const delta = Number(m.delta || (m.after - m.before) || 0);
    const sign = delta > 0 ? `+${delta}` : `${delta}`;
    const deltaClass = delta === 0 ? 'stocktake-diff-pill match' : delta > 0 ? 'stocktake-diff-pill surplus' : 'stocktake-diff-pill shortage';
    const isRevoked = m.status === 'Revoked';
    return `
                <tr class="${isRevoked ? 'row-revoked' : ''}">
                  <td><strong>${dateLabel(m.date)}</strong></td>
                  <td><strong>${esc(m.product || m.productId)}</strong></td>
                  <td><small>${esc(m.id)}</small></td>
                  <td>${m.before !== undefined ? m.before : '—'}</td>
                  <td><strong>${m.after !== undefined ? m.after : '—'}</strong></td>
                  <td><span class="${deltaClass}">${sign}</span></td>
                  <td>${esc(m.reason || 'Stock adjustment')}</td>
                  <td>${esc(m.user || '—')}</td>
                  <td>
                    ${isRevoked
        ? `<span class="stocktake-diff-pill shortage">Revoked</span>`
        : `<span class="stocktake-diff-pill match">Applied</span>`}
                  </td>
                  ${isAdmin ? `
                    <td>
                      <details class="order-actions movement-actions" style="display:inline-block">
                        <summary aria-label="Actions for movement ${esc(m.id)}" title="Movement options">⋮</summary>
                        <div class="order-actions-menu">
                          ${!isRevoked ? `<button type="button" data-action="edit-stock-movement" data-id="${esc(m.id)}">✎ Edit adjustment</button>` : ''}
                          ${!isRevoked && delta !== 0 ? `<button type="button" data-action="revoke-stock-movement" data-id="${esc(m.id)}" class="danger-action" style="color:#ef4444">↺ Revoke &amp; Revert Stock</button>` : ''}
                          <span class="menu-divider"></span>
                          <button type="button" data-action="delete-stock-movement" data-id="${esc(m.id)}" class="danger-action" style="color:#dc2626">🗑 Delete movement</button>
                        </div>
                      </details>
                    </td>
                  ` : ''}
                </tr>
              `;
  }).join('') : emptyRow(isAdmin ? 10 : 9, 'No stock movements recorded.')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderInventory() {
  return renderInventoryManagement();
}

function getProductStockStatus(p) {
  if (!p || p.status === 'Draft') return { key: 'draft', label: 'Draft', pillClass: 'draft', hint: 'Draft product' };
  const stock = Number(p.stock) || 0;
  const low = Number(p.low) || 0;
  if (stock <= 0) return { key: 'out', label: 'Out of stock', pillClass: 'out-of-stock', hint: '0 units available — restock needed' };
  if (stock <= low) return { key: 'low', label: 'Low stock', pillClass: 'low', hint: `At or below reorder level (≤ ${low})` };
  return { key: 'active', label: 'Active', pillClass: 'paid', hint: `In stock (above reorder level ${low})` };
}

function inventoryRowsFiltered() {
  const term = tableQuery.toLowerCase();
  const filter = inventoryFilter || '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return state.products.filter(p => {
    const stockStatus = getProductStockStatus(p);
    const matches = `${p.id} ${p.name} ${p.category} ${p.unit} ${p.batchNumber || ''} ${p.expiryDate || ''} ${p.status || 'Active'} ${stockStatus.label}`.toLowerCase().includes(term);
    if (!matches) return false;
    if (filter === 'out') return stockStatus.key === 'out';
    if (filter === 'low') return stockStatus.key === 'low';
    if (filter === 'healthy') return stockStatus.key === 'active';
    if (filter === 'draft') return p.status === 'Draft';
    if (filter === 'active') return p.status !== 'Draft';
    if (filter === 'expired') {
      if (!p.expiryDate) return false;
      const exp = new Date(p.expiryDate);
      exp.setHours(0, 0, 0, 0);
      return exp < today;
    }
    if (filter === 'expiring-soon') {
      if (!p.expiryDate) return false;
      const exp = new Date(p.expiryDate);
      exp.setHours(0, 0, 0, 0);
      const diff = Math.round((exp - today) / (1000 * 60 * 60 * 24));
      return diff >= 0 && diff <= 30;
    }
    if (filter === 'has-expiry') {
      return Boolean(p.expiryDate);
    }
    return true;
  });
}

function inventoryRows(rows) {
  return sortProducts(rows).map(p => {
    const draft = p.status === 'Draft';
    const expiryInfo = getProductExpiryInfo(p);
    let expiryBadge = '';
    if (p.expiryDate) {
      if (expiryInfo.status === 'expired') {
        expiryBadge = `<div style="margin-top:3px"><span class="countdown-badge expired" title="Expired on ${esc(p.expiryDate)}">⚠ Expired ${Math.abs(expiryInfo.days)}d ago</span></div>`;
      } else if (expiryInfo.status === 'expiring-soon') {
        expiryBadge = `<div style="margin-top:3px"><span class="countdown-badge soon" title="Expires on ${esc(p.expiryDate)}">⌛ ${expiryInfo.label}</span></div>`;
      } else if (expiryInfo.status === 'expiring-warning') {
        expiryBadge = `<div style="margin-top:3px"><span class="countdown-badge warning" title="Expires on ${esc(p.expiryDate)}">${expiryInfo.label}</span></div>`;
      } else {
        expiryBadge = `<div style="margin-top:3px"><small class="muted" style="font-size:10px" title="Expiry date">Exp: ${esc(p.expiryDate)}</small></div>`;
      }
    }
    return `
      <tr>
        <td style="width:36px"><input type="checkbox" class="product-row-check" data-id="${esc(p.id)}" ${selectedProductIds.has(p.id) ? 'checked' : ''} style="cursor:pointer"></td>
        <td>
          <strong>${esc(p.name)}</strong>
          ${p.batchNumber ? `<br><span class="batch-tag">Batch: ${esc(p.batchNumber)}</span>` : ''}
        </td>
        <td>${esc(p.id)}</td>
        <td>${esc(p.category)}</td>
        <td>${money(p.price)}</td>
        <td>${money(p.cost)}</td>
        <td><strong>${p.stock} ${esc(p.unit)}</strong></td>
        <td>
          ${(() => {
            const st = getProductStockStatus(p);
            return `<span class="status-pill ${st.pillClass}" title="${esc(st.hint)}">${esc(st.label)}</span>`;
          })()}
          ${expiryBadge}
        </td>
        <td>
          <details class="order-actions inventory-actions">
            <summary aria-label="Actions for ${esc(p.name)}" title="Product actions">⋮</summary>
            <div class="order-actions-menu inventory-actions-menu">
              <button data-action="edit-product" data-id="${esc(p.id)}">Edit product</button>
              <button data-action="edit-expiry" data-id="${esc(p.id)}">Edit expiry / batch</button>
              ${p.expiryDate && expiryInfo.status === 'expired' && p.stock > 0 ? `<button class="danger-action" data-action="write-off-expired" data-id="${esc(p.id)}">Write off expired</button>` : ''}
              ${p.expiryDate && (expiryInfo.status === 'expiring-soon' || expiryInfo.status === 'expiring-warning') ? `<button data-action="clearance-discount" data-id="${esc(p.id)}">Clearance discount</button>` : ''}
              <button data-action="adjust-stock" data-id="${esc(p.id)}">Adjust stock</button>
              <button data-action="product-stock-history" data-id="${esc(p.id)}">Stock history</button>
              <div class="menu-divider"></div>
              <button class="danger-action" data-action="delete-product" data-id="${esc(p.id)}">Delete product</button>
            </div>
          </details>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(9, 'No matching products');
}

function priceListStorageKey() {
  const wsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
  return `tide-pricelist-cfg_${wsId}`;
}

function getPriceListConfig() {
  const wsKey = priceListStorageKey();
  if (!priceListConfig || priceListConfig._wsKey !== wsKey) {
    let saved = null;
    try { saved = JSON.parse(safeStorageGet(wsKey) || 'null'); } catch {}
    priceListConfig = {
      _wsKey: wsKey,
      title: saved?.title || 'Official Price List',
      subtitle: saved?.subtitle || 'Prices are subject to change without prior notice. All prices in local currency.',
      mode: ['all', 'in-stock', 'category', 'samples'].includes(saved?.mode) ? saved.mode : 'all',
      category: saved?.category || '',
      sort: ['name-asc', 'name-desc', 'cat-asc', 'price-asc', 'price-desc'].includes(saved?.sort) ? saved.sort : 'cat-asc',
      adjustPct: Number.isFinite(Number(saved?.adjustPct)) ? Number(saved.adjustPct) : 0,
      rounding: [0, 100, 500, 1000].includes(Number(saved?.rounding)) ? Number(saved.rounding) : 0,
      sampleIds: Array.isArray(saved?.sampleIds) ? saved.sampleIds : [],
      overrides: (saved?.overrides && typeof saved.overrides === 'object') ? saved.overrides : {},
      columns: {
        sku: saved?.columns?.sku !== false,
        category: saved?.columns?.category !== false,
        unit: saved?.columns?.unit !== false,
        standardPrice: Boolean(saved?.columns?.standardPrice),
        stock: Boolean(saved?.columns?.stock),
        expiry: Boolean(saved?.columns?.expiry)
      },
      options: {
        branding: saved?.options?.branding !== false,
        contacts: saved?.options?.contacts !== false,
        groupByCategory: saved?.options?.groupByCategory !== false
      }
    };
  }
  return priceListConfig;
}

function savePriceListConfig() {
  const cfg = getPriceListConfig();
  safeStorageSet(cfg._wsKey || priceListStorageKey(), JSON.stringify(cfg));
}

function computePriceListUnitPrice(product, cfg = getPriceListConfig()) {
  if (!product) return 0;
  const overrideVal = cfg.overrides?.[product.id];
  if (overrideVal !== undefined && overrideVal !== '' && Number.isFinite(Number(overrideVal)) && Number(overrideVal) >= 0) {
    return Math.round(Number(overrideVal));
  }
  const base = Number(product.price) || 0;
  const pct = Number(cfg.adjustPct) || 0;
  let adjusted = base * (1 + pct / 100);
  if (adjusted < 0) adjusted = 0;
  const roundTo = Number(cfg.rounding) || 0;
  if (roundTo > 0) {
    adjusted = Math.round(adjusted / roundTo) * roundTo;
  } else {
    adjusted = Math.round(adjusted);
  }
  return adjusted;
}

function sortPriceListProducts(list, sortKey, cfg) {
  const arr = list.slice();
  if (sortKey === 'name-desc') {
    arr.sort((a, b) => compareProductNames(b.name, a.name));
  } else if (sortKey === 'cat-asc') {
    arr.sort((a, b) => String(a.category || 'General').localeCompare(String(b.category || 'General')) || compareProductNames(a.name, b.name));
  } else if (sortKey === 'price-asc') {
    arr.sort((a, b) => computePriceListUnitPrice(a, cfg) - computePriceListUnitPrice(b, cfg) || compareProductNames(a.name, b.name));
  } else if (sortKey === 'price-desc') {
    arr.sort((a, b) => computePriceListUnitPrice(b, cfg) - computePriceListUnitPrice(a, cfg) || compareProductNames(a.name, b.name));
  } else {
    arr.sort((a, b) => compareProductNames(a.name, b.name));
  }
  return arr;
}

function getPriceListExportProducts(cfg = getPriceListConfig()) {
  const active = (state.products || []).filter(p => p && p.status !== 'Draft');
  let list = active;
  if (cfg.mode === 'in-stock') {
    list = active.filter(p => Number(p.stock || 0) > 0);
  } else if (cfg.mode === 'category') {
    list = cfg.category ? active.filter(p => (p.category || 'General') === cfg.category) : active;
  } else if (cfg.mode === 'samples') {
    const idSet = new Set(cfg.sampleIds || []);
    list = active.filter(p => idSet.has(p.id));
  }
  return sortPriceListProducts(list, cfg.sort, cfg);
}

function getPriceListPreviewRows(cfg = getPriceListConfig()) {
  const term = String(priceListPickerQuery || '').trim().toLowerCase();
  const baseList = cfg.mode === 'samples'
    ? sortPriceListProducts((state.products || []).filter(p => p && p.status !== 'Draft'), cfg.sort, cfg)
    : getPriceListExportProducts(cfg);
  const filtered = term
    ? baseList.filter(p => `${p.name} ${p.id} ${p.category || ''} ${p.unit || ''}`.toLowerCase().includes(term))
    : baseList;
  if (cfg.mode === 'samples') {
    const idSet = new Set(cfg.sampleIds || []);
    filtered.sort((a, b) => Number(idSet.has(b.id)) - Number(idSet.has(a.id)));
  }
  return filtered;
}

function renderPriceListPreviewRowsHTML(cfg = getPriceListConfig()) {
  const rows = getPriceListPreviewRows(cfg);
  const sampleSet = new Set(cfg.sampleIds || []);
  const previewSlice = rows.slice(0, 60);
  const totalCount = rows.length;
  if (!previewSlice.length) {
    return emptyRow(6, cfg.mode === 'samples'
      ? 'No active products match your search. Add products or clear the search box.'
      : 'No products match the current price list filter.');
  }
  const html = previewSlice.map(p => {
    const isChecked = cfg.mode === 'samples' ? sampleSet.has(p.id) : true;
    const basePrice = Number(p.price) || 0;
    const finalPrice = computePriceListUnitPrice(p, cfg);
    const hasOverride = cfg.overrides?.[p.id] !== undefined && cfg.overrides?.[p.id] !== '';
    const changed = finalPrice !== basePrice;
    return `
      <tr class="${cfg.mode === 'samples' && !isChecked ? 'muted' : ''}">
        <td style="width:36px">
          <input type="checkbox" class="pl-sample-check" data-id="${esc(p.id)}" ${isChecked ? 'checked' : ''} title="${cfg.mode === 'samples' ? 'Include in sample price list' : 'Switch to custom sample selection'}" style="cursor:pointer">
        </td>
        <td>
          <strong>${esc(p.name)}</strong>
          <small class="muted" style="display:block;font-size:10.5px">${esc(p.id)} · ${esc(p.unit || 'Piece')}</small>
        </td>
        <td><small>${esc(p.category || 'General')}</small></td>
        <td>${money(basePrice)}</td>
        <td>
          <input type="number" min="0" step="any" class="pl-custom-price-input pricelist-price-input ${hasOverride ? 'is-overridden' : ''}" data-id="${esc(p.id)}" value="${hasOverride ? esc(cfg.overrides[p.id]) : finalPrice}" aria-label="Custom price for ${esc(p.name)}">
          ${changed && !hasOverride ? `<small class="muted" style="display:block;font-size:10px;text-align:right">${cfg.adjustPct > 0 ? `+${cfg.adjustPct}%` : `${cfg.adjustPct}%`}</small>` : ''}
        </td>
        <td>
          <span class="status-pill ${Number(p.stock || 0) <= 0 ? 'low' : Number(p.stock || 0) <= Number(p.low || 0) ? 'pending' : 'paid'}">
            ${Number(p.stock || 0) <= 0 ? 'Out of stock' : `${p.stock} ${esc(p.unit || '')}`}
          </span>
        </td>
      </tr>
    `;
  }).join('');
  if (totalCount > previewSlice.length) {
    return html + `<tr><td colspan="6" class="muted" style="text-align:center;padding:10px;font-size:11.5px">Showing first ${previewSlice.length} of ${totalCount} matching items in preview — all selected items are included in the downloaded price list.</td></tr>`;
  }
  return html;
}

function pickRepresentativeSampleProducts(count = 10) {
  const active = (state.products || []).filter(p => p && p.status !== 'Draft');
  if (!active.length) return [];
  // Spread samples evenly across categories (preferring in-stock items first)
  const byCat = new Map();
  for (const p of active) {
    const cat = p.category || 'General';
    if (!byCat.has(cat)) byCat.set(cat, []);
    byCat.get(cat).push(p);
  }
  for (const list of byCat.values()) {
    list.sort((a, b) => (Number(b.stock || 0) > 0 ? 1 : 0) - (Number(a.stock || 0) > 0 ? 1 : 0) || compareProductNames(a.name, b.name));
  }
  const picked = [];
  const cats = Array.from(byCat.keys()).sort();
  let round = 0;
  while (picked.length < count) {
    let addedInRound = false;
    for (const cat of cats) {
      const list = byCat.get(cat);
      if (round < list.length) {
        picked.push(list[round].id);
        addedInRound = true;
        if (picked.length >= count) break;
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return picked;
}

function renderPriceListBuilderSection() {
  const cfg = getPriceListConfig();
  const active = (state.products || []).filter(p => p && p.status !== 'Draft');
  const categories = [...new Set(active.map(p => p.category || 'General'))].sort();
  const exportItems = getPriceListExportProducts(cfg);
  const overrideCount = Object.keys(cfg.overrides || {}).filter(k => cfg.overrides[k] !== '' && cfg.overrides[k] !== undefined).length;
  const tableSelectedCount = selectedProductIds.size;

  return `
    <section class="panel pricelist-panel" id="product-pricelist-section">
      <div class="panel-header" style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px">
        <div>
          <h2 class="panel-title">Custom Price List &amp; Catalog Builder</h2>
          <p class="panel-subtitle">Customize titles, select sample products, apply wholesale discounts or per-item price overrides, choose columns, and download as PDF, CSV, or shareable HTML.</p>
        </div>
        <div class="heading-actions">
          <span class="status-pill paid" id="pl-selected-badge">${exportItems.length} product${exportItems.length === 1 ? '' : 's'} ready</span>
        </div>
      </div>

      <div class="pricelist-config-grid">
        <div class="field">
          <label for="pl-title">Price List Title</label>
          <input id="pl-title" type="text" value="${esc(cfg.title)}" placeholder="e.g. Wholesale Price List">
        </div>
        <div class="field">
          <label for="pl-subtitle">Subtitle / Validity / Terms</label>
          <input id="pl-subtitle" type="text" value="${esc(cfg.subtitle)}" placeholder="e.g. Valid until 31 Dec 2026 · VAT Included">
        </div>
        <div class="field">
          <label for="pl-mode">Products to Include</label>
          <select id="pl-mode">
            <option value="all" ${cfg.mode === 'all' ? 'selected' : ''}>All Active Products (${active.length})</option>
            <option value="in-stock" ${cfg.mode === 'in-stock' ? 'selected' : ''}>In-Stock Products Only (${active.filter(p => Number(p.stock || 0) > 0).length})</option>
            <option value="category" ${cfg.mode === 'category' ? 'selected' : ''}>Specific Category</option>
            <option value="samples" ${cfg.mode === 'samples' ? 'selected' : ''}>Custom Sample Selection (${(cfg.sampleIds || []).filter(id => active.some(p => p.id === id)).length} picked)</option>
          </select>
        </div>
        ${cfg.mode === 'category' ? `
          <div class="field">
            <label for="pl-category">Category Filter</label>
            <select id="pl-category">
              <option value="">All Categories</option>
              ${categories.map(c => `<option value="${esc(c)}" ${cfg.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </div>
        ` : ''}
        <div class="field">
          <label for="pl-sort">Sort Order</label>
          <select id="pl-sort">
            <option value="cat-asc" ${cfg.sort === 'cat-asc' ? 'selected' : ''}>Category → Name (A–Z)</option>
            <option value="name-asc" ${cfg.sort === 'name-asc' ? 'selected' : ''}>Product Name (A–Z)</option>
            <option value="name-desc" ${cfg.sort === 'name-desc' ? 'selected' : ''}>Product Name (Z–A)</option>
            <option value="price-asc" ${cfg.sort === 'price-asc' ? 'selected' : ''}>Price (Low → High)</option>
            <option value="price-desc" ${cfg.sort === 'price-desc' ? 'selected' : ''}>Price (High → Low)</option>
          </select>
        </div>
        <div class="field">
          <label for="pl-adjust-pct">Global Price Adjustment (%)</label>
          <input id="pl-adjust-pct" type="number" step="0.5" min="-95" max="500" value="${esc(cfg.adjustPct)}" placeholder="0 (e.g. -10 for 10% off)">
        </div>
        <div class="field">
          <label for="pl-rounding">Round Adjusted Prices</label>
          <select id="pl-rounding">
            <option value="0" ${Number(cfg.rounding) === 0 ? 'selected' : ''}>Exact (No rounding)</option>
            <option value="100" ${Number(cfg.rounding) === 100 ? 'selected' : ''}>Nearest 100</option>
            <option value="500" ${Number(cfg.rounding) === 500 ? 'selected' : ''}>Nearest 500</option>
            <option value="1000" ${Number(cfg.rounding) === 1000 ? 'selected' : ''}>Nearest 1,000</option>
          </select>
        </div>
      </div>

      <div class="pricelist-options-strip">
        <strong style="font-size:11.5px;color:var(--muted)">Columns:</strong>
        <label><input type="checkbox" class="pl-col-check" data-col="sku" ${cfg.columns.sku ? 'checked' : ''}> SKU</label>
        <label><input type="checkbox" class="pl-col-check" data-col="category" ${cfg.columns.category ? 'checked' : ''}> Category</label>
        <label><input type="checkbox" class="pl-col-check" data-col="unit" ${cfg.columns.unit ? 'checked' : ''}> Unit</label>
        <label><input type="checkbox" class="pl-col-check" data-col="standardPrice" ${cfg.columns.standardPrice ? 'checked' : ''}> Standard Price</label>
        <label><input type="checkbox" class="pl-col-check" data-col="stock" ${cfg.columns.stock ? 'checked' : ''}> Availability</label>
        <label><input type="checkbox" class="pl-col-check" data-col="expiry" ${cfg.columns.expiry ? 'checked' : ''}> Expiry / Batch</label>
        <span style="opacity:.35">|</span>
        <strong style="font-size:11.5px;color:var(--muted)">Layout:</strong>
        <label><input type="checkbox" class="pl-opt-check" data-opt="branding" ${cfg.options.branding ? 'checked' : ''}> Logo &amp; Brand Colors</label>
        <label><input type="checkbox" class="pl-opt-check" data-opt="contacts" ${cfg.options.contacts ? 'checked' : ''}> Contacts &amp; Payment Info</label>
        <label><input type="checkbox" class="pl-opt-check" data-opt="groupByCategory" ${cfg.options.groupByCategory ? 'checked' : ''}> Group by Category</label>
      </div>

      <div class="pricelist-sample-bar">
        <div style="font-size:12px">
          <strong>Sample Products Picker</strong>
          <span class="muted" style="margin-left:6px">Tick individual products below or pick quick samples across categories.</span>
        </div>
        <div class="pricelist-sample-actions">
          <button type="button" class="button small" data-action="pricelist-pick-samples" data-count="10">★ Pick 10 Samples</button>
          <button type="button" class="button small" data-action="pricelist-pick-samples" data-count="25">★ Pick 25 Samples</button>
          ${tableSelectedCount > 0 ? `<button type="button" class="button small primary" data-action="pricelist-use-selected">☑ Use Table Selection (${tableSelectedCount})</button>` : ''}
          ${cfg.mode === 'samples' ? `<button type="button" class="button small" data-action="pricelist-select-all-filtered">Select Shown</button><button type="button" class="button small" data-action="pricelist-clear-samples">Clear Samples</button>` : ''}
          ${overrideCount > 0 ? `<button type="button" class="button small" data-action="pricelist-reset-overrides">↺ Reset ${overrideCount} Override${overrideCount === 1 ? '' : 's'}</button>` : ''}
        </div>
      </div>

      <div class="toolbar" style="margin-top:12px;padding-left:0;padding-right:0">
        <div class="toolbar-left">
          <label class="search-box"><input id="pl-picker-search" placeholder="Search products to pick samples or override price…" value="${esc(priceListPickerQuery)}"></label>
        </div>
        <span class="muted" style="font-size:11.5px">Edits here only affect your downloaded price list — master catalog prices remain unchanged.</span>
      </div>

      <div class="table-scroll" style="max-height:360px">
        <table class="data-table" data-no-power-bar="true">
          <thead>
            <tr>
              <th style="width:36px">Pick</th>
              <th>Product</th>
              <th>Category</th>
              <th>Catalog Price</th>
              <th style="width:140px">Price List Price (${esc(state.currency || 'TZS')})</th>
              <th>Stock</th>
            </tr>
          </thead>
          <tbody id="pl-preview-body">${renderPriceListPreviewRowsHTML(cfg)}</tbody>
        </table>
      </div>

      <div class="pricelist-download-bar">
        <span class="muted" style="font-size:12px" id="pl-export-summary">
          Ready to export <strong>${exportItems.length}</strong> product${exportItems.length === 1 ? '' : 's'}
          ${cfg.adjustPct ? ` · <strong>${cfg.adjustPct > 0 ? '+' : ''}${cfg.adjustPct}%</strong> adjustment` : ''}
          ${overrideCount ? ` · <strong>${overrideCount}</strong> custom price${overrideCount === 1 ? '' : 's'}` : ''}
        </span>
        <div class="pricelist-download-buttons">
          <button type="button" class="button primary" data-action="pricelist-download-pdf" ${exportItems.length ? '' : 'disabled'}>🖨 Print / Save PDF</button>
          <button type="button" class="button" data-action="pricelist-download-csv" ${exportItems.length ? '' : 'disabled'}>↓ Download CSV</button>
          <button type="button" class="button" data-action="pricelist-download-html" ${exportItems.length ? '' : 'disabled'}>↓ Download HTML Catalog</button>
        </div>
      </div>
    </section>
  `;
}

function buildPriceListDocumentHTML(cfg = getPriceListConfig(), items = getPriceListExportProducts(cfg), standalone = false) {
  const primary = cfg.options.branding ? (state.themeColors?.primary || DEFAULT_BRAND_COLORS.primary) : '#1e293b';
  const secondary = cfg.options.branding ? (state.themeColors?.secondary || DEFAULT_BRAND_COLORS.secondary) : '#334155';
  const safeLogo = cfg.options.branding ? sanitizeAttachmentDataUrl(state.companyLogo || '', false) : '';
  const contacts = [state.companyPhone, state.companyEmail, state.companyAddress].filter(Boolean).join(' · ');
  const payDetails = String(state.companyPaymentDetails || '').trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const cols = cfg.columns || {};
  const generatedOn = dateLabel(today());

  const headers = ['#', 'Product'];
  if (cols.sku) headers.push('SKU');
  if (cols.category && !cfg.options.groupByCategory) headers.push('Category');
  if (cols.unit) headers.push('Unit');
  if (cols.standardPrice) headers.push('Standard Price');
  headers.push(`Price (${state.currency || 'TZS'})`);
  if (cols.stock) headers.push('Availability');
  if (cols.expiry) headers.push('Batch / Expiry');

  const renderRow = (p, idx) => {
    const basePrice = Number(p.price) || 0;
    const finalPrice = computePriceListUnitPrice(p, cfg);
    const cells = [
      `<td class="num">${idx}</td>`,
      `<td><strong>${esc(p.name)}</strong></td>`
    ];
    if (cols.sku) cells.push(`<td class="mono">${esc(p.id)}</td>`);
    if (cols.category && !cfg.options.groupByCategory) cells.push(`<td>${esc(p.category || 'General')}</td>`);
    if (cols.unit) cells.push(`<td>${esc(p.unit || 'Piece')}</td>`);
    if (cols.standardPrice) cells.push(`<td class="num ${finalPrice !== basePrice ? 'strike' : ''}">${esc(money(basePrice))}</td>`);
    cells.push(`<td class="num price-col">${esc(money(finalPrice))}</td>`);
    if (cols.stock) {
      const qty = Number(p.stock || 0);
      const badge = qty <= 0 ? 'Out of stock' : qty <= Number(p.low || 0) ? `Low (${qty})` : `In stock (${qty})`;
      cells.push(`<td>${esc(badge)}</td>`);
    }
    if (cols.expiry) {
      const expText = [p.batchNumber ? `Batch: ${p.batchNumber}` : '', p.expiryDate ? `Exp: ${p.expiryDate}` : ''].filter(Boolean).join(' · ') || '—';
      cells.push(`<td><small>${esc(expText)}</small></td>`);
    }
    return `<tr>${cells.join('')}</tr>`;
  };

  let tbodyHtml = '';
  let rowNum = 0;
  if (cfg.options.groupByCategory) {
    const groups = new Map();
    for (const p of items) {
      const cat = p.category || 'General';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(p);
    }
    for (const [cat, list] of groups.entries()) {
      tbodyHtml += `<tr class="cat-divider"><td colspan="${headers.length}">${esc(cat)} <span>(${list.length})</span></td></tr>`;
      for (const p of list) {
        rowNum++;
        tbodyHtml += renderRow(p, rowNum);
      }
    }
  } else {
    tbodyHtml = items.map((p, i) => renderRow(p, i + 1)).join('');
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(cfg.title || 'Price List')} — ${esc(state.companyName || 'My Company')}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'IBM Plex Sans', 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: ${standalone ? '24px' : '8px'};
      font-size: 12px;
      line-height: 1.45;
    }
    .sheet { max-width: 920px; margin: 0 auto; }
    .banner {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding: 18px 22px;
      border-radius: 12px;
      background: ${primary};
      color: #ffffff;
      border-bottom: 4px solid ${secondary};
    }
    .brand-left { display: flex; align-items: center; gap: 14px; }
    .brand-logo { max-width: 72px; max-height: 58px; object-fit: contain; background: #fff; padding: 4px; border-radius: 8px; }
    .company-name { font-size: 20px; font-weight: 800; margin: 0 0 3px; letter-spacing: -0.01em; }
    .branch-line { font-size: 11.5px; opacity: 0.88; }
    .doc-meta { text-align: right; }
    .doc-title { font-size: 18px; font-weight: 800; color: ${secondary}; background: #fff; display: inline-block; padding: 4px 12px; border-radius: 999px; margin-bottom: 6px; }
    .doc-date { font-size: 11px; opacity: 0.9; }
    .subtitle-bar {
      margin: 12px 0 14px;
      padding: 9px 14px;
      border-left: 3.5px solid ${secondary};
      background: #f8fafc;
      color: #334155;
      font-size: 11.5px;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    thead th {
      background: #f1f5f9;
      color: #0f172a;
      text-align: left;
      padding: 8px 10px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      border-bottom: 2px solid ${primary};
    }
    tbody td { padding: 7px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
    tbody tr:nth-child(even) { background: #fcfdff; }
    tr.cat-divider td {
      background: #eef4fa !important;
      color: ${primary};
      font-weight: 800;
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 7px 10px;
      border-top: 1.5px solid #cbd5e1;
      border-bottom: 1.5px solid #cbd5e1;
    }
    tr.cat-divider td span { font-weight: 600; opacity: 0.7; }
    .num { text-align: right; white-space: nowrap; }
    .mono { font-family: ui-monospace, 'Courier New', monospace; font-size: 11px; color: #475569; }
    .price-col { font-weight: 800; color: ${primary}; font-size: 12.5px; }
    .strike { text-decoration: line-through; color: #94a3b8; }
    .footer-box {
      margin-top: 18px;
      padding: 12px 16px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      font-size: 11px;
      color: #334155;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }
    .print-toolbar {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-bottom: 12px;
    }
    .print-btn {
      background: ${secondary};
      color: #fff;
      border: 0;
      padding: 8px 14px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
      font-size: 12px;
    }
    @media print {
      body { padding: 0; }
      .print-toolbar { display: none !important; }
      .banner { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      tr.cat-divider td { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body data-pricelist-count="${items.length}" data-pricelist-mode="${esc(cfg.mode)}">
  <div class="sheet">
    ${standalone ? `<div class="print-toolbar"><button class="print-btn" onclick="window.print()">🖨 Print / Save as PDF</button></div>` : ''}
    <header class="banner">
      <div class="brand-left">
        ${safeLogo ? `<img class="brand-logo" src="${safeLogo}" alt="Logo">` : ''}
        <div>
          <h1 class="company-name">${esc(state.companyName || 'My Company')}</h1>
          <div class="branch-line">${esc(state.branch || 'Main branch')}${cfg.options.contacts && contacts ? ` · ${esc(contacts)}` : ''}</div>
        </div>
      </div>
      <div class="doc-meta">
        <div class="doc-title">${esc(cfg.title || 'Price List')}</div>
        <div class="doc-date">Issued: ${esc(generatedOn)} · ${items.length} item${items.length === 1 ? '' : 's'}</div>
      </div>
    </header>
    <div class="subtitle-bar">
      <span>${esc(cfg.subtitle || 'Official product price list.')}</span>
      <span><strong>Currency:</strong> ${esc(state.currency || 'TZS')}${state.vatEnabled !== false ? ` · VAT ${state.vatRate || 18}% incl.` : ''}</span>
    </div>
    <table>
      <thead>
        <tr>${headers.map(h => `<th class="${/Price|^#$/.test(h) ? 'num' : ''}">${esc(h)}</th>`).join('')}</tr>
      </thead>
      <tbody>${tbodyHtml}</tbody>
    </table>
    ${cfg.options.contacts && (payDetails.length || contacts) ? `
      <footer class="footer-box">
        <div>
          ${payDetails.length ? `<strong>Payment Details</strong><div>${payDetails.map(l => esc(l)).join('<br>')}</div>` : `<strong>Contact Us</strong><div>${esc(contacts)}</div>`}
        </div>
        <div style="text-align:right">
          <strong>${esc(state.companyName || 'My Company')}</strong>
          <div>Generated with Tide ERP · ${esc(generatedOn)}</div>
        </div>
      </footer>
    ` : ''}
  </div>
</body>
</html>`;
}

function downloadPriceListPDF(options = {}) {
  const cfg = getPriceListConfig();
  const items = getPriceListExportProducts(cfg);
  if (!items.length) {
    toast('Select at least one product before printing or downloading the price list');
    return false;
  }
  const html = buildPriceListDocumentHTML(cfg, items, false);
  if (!options.skipPrint && isIOSSafari() && printHtmlOnIOS(html)) {
    return true;
  }
  let iframe = document.getElementById('tide-pricelist-iframe');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'tide-pricelist-iframe';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none;left:-9999px;top:-9999px;';
    document.body.appendChild(iframe);
  }
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    toast('Could not prepare price list print frame');
    return false;
  }
  doc.open();
  doc.write(html);
  doc.close();
  if (!options.skipPrint) {
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (err) {
        console.warn('Price list print skipped:', err);
      }
    }, 150);
  }
  return true;
}

function downloadPriceListCSV() {
  const cfg = getPriceListConfig();
  const items = getPriceListExportProducts(cfg);
  if (!items.length) {
    toast('Select at least one product before downloading the price list');
    return false;
  }
  const cols = cfg.columns || {};
  const header = ['No', 'Product'];
  if (cols.sku) header.push('SKU');
  if (cols.category) header.push('Category');
  if (cols.unit) header.push('Unit');
  if (cols.standardPrice) header.push(`Standard Price (${state.currency || 'TZS'})`);
  header.push(`Price (${state.currency || 'TZS'})`);
  if (cols.stock) header.push('Availability');
  if (cols.expiry) header.push('Batch / Expiry');

  const rows = [
    [cfg.title || 'Price List', state.companyName || 'My Company', state.branch || '', `Issued ${today()}`],
    ...(cfg.subtitle ? [[cfg.subtitle]] : []),
    [],
    header,
    ...items.map((p, idx) => {
      const finalPrice = computePriceListUnitPrice(p, cfg);
      const row = [idx + 1, p.name];
      if (cols.sku) row.push(p.id);
      if (cols.category) row.push(p.category || 'General');
      if (cols.unit) row.push(p.unit || 'Piece');
      if (cols.standardPrice) row.push(Number(p.price) || 0);
      row.push(finalPrice);
      if (cols.stock) row.push(Number(p.stock || 0) <= 0 ? 'Out of stock' : `${p.stock} ${p.unit || ''}`.trim());
      if (cols.expiry) row.push([p.batchNumber ? `Batch ${p.batchNumber}` : '', p.expiryDate || ''].filter(Boolean).join(' · '));
      return row;
    })
  ];
  const slug = String(cfg.title || 'price-list').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'price-list';
  downloadCSV(`${slug}-${today()}.csv`, rows);
  return true;
}

function downloadPriceListHTML() {
  const cfg = getPriceListConfig();
  const items = getPriceListExportProducts(cfg);
  if (!items.length) {
    toast('Select at least one product before downloading the price list');
    return false;
  }
  const html = buildPriceListDocumentHTML(cfg, items, true);
  const slug = String(cfg.title || 'price-list').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'price-list';
  const link = document.createElement('a');
  const blobUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8;' }));
  link.href = blobUrl;
  link.download = `${slug}-${today()}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  toast(`Downloaded shareable HTML price list (${items.length} items)`);
  return true;
}

function renderExpiryManagementSection() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allWithExpiry = state.products.filter(p => p.expiryDate);
  const expiredList = allWithExpiry.filter(p => {
    const exp = new Date(p.expiryDate);
    exp.setHours(0, 0, 0, 0);
    return exp < today;
  });
  const expiring30List = allWithExpiry.filter(p => {
    const exp = new Date(p.expiryDate);
    exp.setHours(0, 0, 0, 0);
    const diff = Math.round((exp - today) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= 30;
  });
  const expiring90List = allWithExpiry.filter(p => {
    const exp = new Date(p.expiryDate);
    exp.setHours(0, 0, 0, 0);
    const diff = Math.round((exp - today) / (1000 * 60 * 60 * 24));
    return diff > 30 && diff <= 90;
  });

  const expiredValue = expiredList.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.cost) || 0), 0);
  const expiring30Value = expiring30List.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.cost) || 0), 0);
  const expiring90Value = expiring90List.reduce((sum, p) => sum + (Number(p.stock) || 0) * (Number(p.cost) || 0), 0);

  let displayList = [];
  if (inventoryExpiryTab === 'expired') {
    displayList = expiredList;
  } else if (inventoryExpiryTab === 'soon') {
    displayList = expiring30List;
  } else if (inventoryExpiryTab === 'upcoming') {
    displayList = expiring90List;
  } else if (inventoryExpiryTab === 'all-tracked') {
    displayList = allWithExpiry;
  } else {
    displayList = allWithExpiry.filter(p => {
      const exp = new Date(p.expiryDate);
      exp.setHours(0, 0, 0, 0);
      const diff = Math.round((exp - today) / (1000 * 60 * 60 * 24));
      return diff <= 90;
    });
  }

  displayList.sort((a, b) => String(a.expiryDate).localeCompare(String(b.expiryDate)));

  const rows = displayList.map(p => {
    const info = getProductExpiryInfo(p);
    const totalCost = (Number(p.stock) || 0) * (Number(p.cost) || 0);
    const isExpired = info.status === 'expired';
    const isSoon = info.status === 'expiring-soon';
    return `
      <tr>
        <td>
          <strong>${esc(p.name)}</strong>
          <small class="muted" style="display:block;font-size:11px">${esc(p.id)} · ${esc(p.category)}</small>
        </td>
        <td>${p.batchNumber ? `<span class="batch-tag">${esc(p.batchNumber)}</span>` : '<span class="muted">—</span>'}</td>
        <td><strong>${p.stock} ${esc(p.unit)}</strong></td>
        <td>${money(totalCost)} <small class="muted" style="display:block;font-size:10px">@ ${money(p.cost)}</small></td>
        <td><strong>${esc(p.expiryDate)}</strong></td>
        <td>
          <span class="countdown-badge ${isExpired ? 'expired' : isSoon ? 'soon' : info.status === 'expiring-warning' ? 'warning' : 'good'}">
            ${isExpired ? `⚠ Expired ${Math.abs(info.days)}d ago` : info.label}
          </span>
        </td>
        <td>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            ${isExpired && p.stock > 0 ? `<button class="button small danger-action" data-action="write-off-expired" data-id="${esc(p.id)}">Write off</button>` : ''}
            ${!isExpired && (isSoon || info.status === 'expiring-warning') ? `<button class="button small" data-action="clearance-discount" data-id="${esc(p.id)}" style="color:#0056cc;font-weight:900">Clearance %</button>` : ''}
            <button class="button small" data-action="edit-expiry" data-id="${esc(p.id)}">Update</button>
          </div>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(7, 'No products found for this expiration filter.');

  return `
    <section class="panel expiry-management-panel" id="product-expiration-section">
      <div class="panel-header" style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px">
        <div>
          <h2 class="panel-title">Product Expiration &amp; Management</h2>
          <p class="panel-subtitle">Monitor perishables, track upcoming shelf-life expiries, apply clearance pricing, or record write-offs.</p>
        </div>
        <div class="heading-actions">
          <button class="button" data-action="export-expiry-report">↓ Expiration CSV Report</button>
        </div>
      </div>

      <div class="expiry-stats-strip">
        <div class="expiry-stat-card danger" style="cursor:pointer" data-action="filter-expiry-tab" data-tab="expired">
          <small>Expired Stock</small>
          <strong>${expiredList.length} product${expiredList.length !== 1 ? 's' : ''}</strong>
          <span class="expiry-val">${money(expiredValue)} at risk</span>
        </div>
        <div class="expiry-stat-card warning" style="cursor:pointer" data-action="filter-expiry-tab" data-tab="soon">
          <small>Expiring in ≤ 30 Days</small>
          <strong>${expiring30List.length} product${expiring30List.length !== 1 ? 's' : ''}</strong>
          <span class="expiry-val">${money(expiring30Value)} value</span>
        </div>
        <div class="expiry-stat-card info" style="cursor:pointer" data-action="filter-expiry-tab" data-tab="upcoming">
          <small>Expiring in 31–90 Days</small>
          <strong>${expiring90List.length} product${expiring90List.length !== 1 ? 's' : ''}</strong>
          <span class="expiry-val">${money(expiring90Value)} value</span>
        </div>
        <div class="expiry-stat-card neutral" style="cursor:pointer" data-action="filter-expiry-tab" data-tab="all-tracked">
          <small>Total Perishables Tracked</small>
          <strong>${allWithExpiry.length} product${allWithExpiry.length !== 1 ? 's' : ''}</strong>
          <span class="expiry-val">With expiry date</span>
        </div>
      </div>

      <div class="expiry-filter-tabs">
        <button class="expiry-filter-btn ${inventoryExpiryTab === 'attention' ? 'active' : ''}" data-action="filter-expiry-tab" data-tab="attention">Action Required (${expiredList.length + expiring30List.length})</button>
        <button class="expiry-filter-btn ${inventoryExpiryTab === 'expired' ? 'active' : ''}" data-action="filter-expiry-tab" data-tab="expired">Expired (${expiredList.length})</button>
        <button class="expiry-filter-btn ${inventoryExpiryTab === 'soon' ? 'active' : ''}" data-action="filter-expiry-tab" data-tab="soon">Expiring in ≤ 30 Days (${expiring30List.length})</button>
        <button class="expiry-filter-btn ${inventoryExpiryTab === 'upcoming' ? 'active' : ''}" data-action="filter-expiry-tab" data-tab="upcoming">Expiring 31–90 Days (${expiring90List.length})</button>
        <button class="expiry-filter-btn ${inventoryExpiryTab === 'all-tracked' ? 'active' : ''}" data-action="filter-expiry-tab" data-tab="all-tracked">All Tracked (${allWithExpiry.length})</button>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Batch / Lot</th>
              <th>On-hand Stock</th>
              <th>At-Cost Value</th>
              <th>Expiry Date</th>
              <th>Status / Timeline</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
}

function updateBulkProductBar() {
  const bar = document.getElementById('bulk-product-bar');
  const count = document.getElementById('bulk-product-count');
  if (!bar) return;
  const n = selectedProductIds.size;
  if (n === 0) {
    bar.hidden = true;
    bar.style.setProperty('display', 'none');
  } else {
    bar.hidden = false;
    bar.removeAttribute('hidden');
    bar.style.setProperty('display', 'flex');
  }
  if (count) count.textContent = `${n} product${n !== 1 ? 's' : ''} selected`;
  const allChecks = document.querySelectorAll('.product-row-check');
  const selectAll = document.getElementById('select-all-products');
  if (selectAll && allChecks.length) {
    const checkedCount = Array.from(allChecks).filter(cb => cb.checked).length;
    selectAll.checked = checkedCount > 0 && checkedCount === allChecks.length;
    selectAll.indeterminate = checkedCount > 0 && checkedCount < allChecks.length;
  }
}

function deleteProduct(id, button = null) {
  const product = state.products.find(p => p.id === id);
  if (!product) return;
  if (!button?.dataset?.deleteMode) {
    if (button) {
      const orders = state.orders.filter(order => (order.items || []).some(line => line.productId === id)).length;
      const sales = state.sales.filter(sale => (sale.items || []).some(line => line.productId === id)).length;
      const purchases = state.purchases.filter(purchase => (purchase.lines || []).some(line => line.productId === id)).length;
      openDeleteChoice(button, `Delete product ${product.name}?`, `This product will be moved to the Trash bin. Its linked history (${orders} sales orders, ${sales} sales records, ${purchases} purchase orders) will be preserved.`);
    }
    return;
  }
  document.getElementById('app-modal')?.close();
  for (const record of [...state.orders, ...state.sales]) {
    for (const line of record.items || []) {
      if (line.productId === id && !line.product && !line.productName) line.product = product.name;
    }
  }
  for (const purchase of state.purchases) {
    for (const line of purchase.lines || []) {
      if (line.productId === id && !line.product && !line.productName) line.product = product.name;
    }
  }
  if (typeof archiveToTrashBin === 'function') {
    archiveToTrashBin(state, 'Product', product, `${product.name} (${product.sku || product.id})`, currentWorkspaceUser().name);
  }
  state.products = state.products.filter(p => p.id !== id);
  if (typeof window.TideFirebase?.deleteProduct === 'function') {
    window.TideFirebase.deleteProduct(product);
  }
  recordActivity('Product deleted', `${product.name} · moved to Trash bin`, id);
  saveState();
  render();
  toast('Product moved to Trash bin');
}

function eraseProductHistory(productId) {
  const changedProducts = [];
  const orders = state.orders.filter(order => (order.items || []).some(line => line.productId === productId));
  const orderIds = new Set(orders.map(order => order.id));
  const sales = state.sales.filter(sale => (sale.items || []).some(line => line.productId === productId) || orderIds.has(sale.orderId) || orders.some(order => order.invoiceId === sale.id));
  const saleIds = new Set(sales.map(sale => sale.id));
  const saleReturns = (state.returns || []).filter(record => orderIds.has(record.saleId) || saleIds.has(record.saleId));
  for (const order of orders) {
    const restocked = new Map();
    for (const ret of saleReturns) if (ret.restocked && [order.id, order.invoiceId].includes(ret.saleId)) restocked.set(ret.productId, (restocked.get(ret.productId) || 0) + (Number(ret.qty) || 0));
    for (const line of order.items || []) {
      const product = state.products.find(item => item.id === line.productId);
      const qty = Math.max(0, (Number(line.qty) || 0) - (restocked.get(line.productId) || 0));
      if (product && qty) { product.stock += qty; changedProducts.push(product); }
    }
  }
  for (const sale of sales.filter(item => !orderIds.has(item.orderId) && !orderIds.has(item.id))) for (const line of sale.items || []) {
    const product = state.products.find(item => item.id === line.productId);
    const qty = Number(line.qty) || 0;
    if (product && qty) { product.stock += qty; changedProducts.push(product); }
  }
  const purchases = state.purchases.filter(purchase => (purchase.lines || []).some(line => line.productId === productId));
  const purchaseIds = new Set(purchases.map(purchase => purchase.id));
  const purchaseReturns = (state.purchaseReturns || []).filter(record => purchaseIds.has(record.purchaseId) || purchaseIds.has(record.purchaseOrderId));
  for (const purchase of purchases) if (purchase.status === 'Received') {
    const returned = new Map();
    for (const ret of purchaseReturns) if (ret.purchaseId === purchase.id || ret.purchaseOrderId === purchase.id) returned.set(ret.productId, (returned.get(ret.productId) || 0) + (Number(ret.qty) || 0));
    for (const line of purchase.lines || []) {
      const product = state.products.find(item => item.id === line.productId);
      const qty = Math.max(0, (Number(line.qty) || 0) - (returned.get(line.productId) || 0));
      if (product && qty) { product.stock = Math.max(0, product.stock - qty); changedProducts.push(product); }
    }
  }
  const removedOrderIds = new Set([...orderIds, ...sales.map(sale => sale.orderId).filter(Boolean)]);
  const removedSaleIds = new Set([...saleIds, ...orders.map(order => order.invoiceId).filter(Boolean)]);
  state.orders = state.orders.filter(order => !orderIds.has(order.id));
  state.sales = state.sales.filter(sale => !sales.includes(sale));
  state.returns = (state.returns || []).filter(record => !saleReturns.includes(record));
  state.purchases = state.purchases.filter(purchase => !purchaseIds.has(purchase.id));
  state.purchaseReturns = (state.purchaseReturns || []).filter(record => !purchaseReturns.includes(record));
  const directRefs = new Set([...removedOrderIds, ...removedSaleIds, ...purchaseIds]);
  removeAccountEntries(entry => directRefs.has(entry.sourceId) && ['order', 'order-payment', 'sales', 'sales-payment', 'purchase', 'purchase-payment'].includes(entry.sourceType));
  state.entries = state.entries.filter(entry => {
    if (entry.sourceType === 'account-payment' && Array.isArray(entry.allocations)) {
      const removedAmount = entry.allocations.filter(allocation => removedOrderIds.has(allocation.orderId)).reduce((sum, allocation) => sum + (Number(allocation.amount) || 0), 0);
      if (removedAmount) { adjustAccountEntry(entry, Math.max(0, Number(entry.amount) - removedAmount)); entry.allocations = entry.allocations.filter(allocation => !removedOrderIds.has(allocation.orderId)); }
    }
    return true;
  });
  const refs = new Set([...directRefs, ...removedSaleIds]);
  state.stockMovements = state.stockMovements.filter(move => ![...refs].some(ref => String(move.reason || '').includes(ref)));
  return changedProducts;
}

// Purchases
function renderPurchases() {
  const due = state.purchases.filter(p => p.status !== 'Draft').reduce((sum, p) => sum + Math.max(0, p.total - (p.paid || 0) - (p.returned || 0)), 0);
  const rows = state.purchases.filter(p => (!purchaseStatusFilter || p.status === purchaseStatusFilter) && isWithinDateRange(p.date, purchaseDateFrom, purchaseDateTo)).map(p => {
    const net = Math.max(0, p.total - (p.returned || 0));
    const paymentStatus = (p.paid || 0) >= net ? 'Fully paid' : p.paid ? 'Partially paid' : 'Due';
    const status = p.status === 'Pending' ? 'Final' : p.status;
    const grns = (state.grns || []).filter(g => g.purchaseId === p.id);
    const meta = resolveRecordCreatedMeta(p);
    const canReceiveMore = p.status === 'Pending' || p.status === 'Partially received';
    return `
      <tr>
        <td>
          <strong>${esc(p.id)}</strong>
          ${grns.length ? `<div style="margin-top:4px"><span class="status-pill status-paid" style="font-size:10px;padding:1.5px 7px">📋 ${grns.length} GRN${grns.length > 1 ? 's' : ''}</span></div>` : ''}
          ${Array.isArray(p.attachments) && p.attachments.length > 0 ? `<div style="margin-top:4px"><span class="status-pill status-attachment" title="${p.attachments.length} document(s) attached">📎 ${p.attachments.length} attachment${p.attachments.length > 1 ? 's' : ''}</span></div>` : ''}
        </td>
        <td>${esc(p.supplier)}</td>
        <td>
          <strong>${dateLabel(p.date)}</strong>
          ${meta.timeText ? `<small class="row-time">${esc(meta.timeText)}</small>` : ''}
        </td>
        <td>${meta.createdBy ? `<span class="row-actor-pill">${esc(meta.createdBy)}</span>` : '<span class="muted">—</span>'}</td>
        <td>${(p.lines || []).reduce((sum, l) => sum + (Number(l.qty) || 0), 0)} units</td>
        <td><strong>${money(p.total)}</strong></td>
        <td><span class="status-pill ${statusClass(paymentStatus)}">${paymentStatus}</span></td>
        <td><span class="status-pill ${statusClass(status)}">${esc(status)}</span></td>
        <td>
          <details class="order-actions purchase-actions">
            <summary aria-label="Actions for ${esc(p.id)}">⋮</summary>
            <div class="order-actions-menu">
              <button data-action="view-purchase" data-id="${esc(p.id)}">View purchase</button>
              <button data-action="edit-purchase" data-id="${esc(p.id)}">Edit purchase order</button>
              ${canReceiveMore ? `<button data-action="receive-purchase" data-id="${esc(p.id)}">📋 Receive stock / GRN</button>` : ''}
              ${grns.length ? `<button data-action="print-grn" data-id="${esc(grns[0].id)}">🖨 Print latest GRN (${esc(grns[0].id)})</button>` : ''}
              ${(p.status === 'Received' || p.status === 'Partially received') && (p.paid || 0) < net ? `<button data-action="purchase-payment" data-id="${esc(p.id)}">Add payment</button>` : ''}
              ${(p.status === 'Received' || p.status === 'Partially received') ? `<button data-action="return-purchase" data-id="${esc(p.id)}">Supplier return</button>` : ''}
              <button class="danger-action" data-action="delete-purchase" data-id="${esc(p.id)}">Delete purchase${isWorkspaceAdministrator() && p.status === 'Received' ? ' · admin override' : ''}</button>
            </div>
          </details>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(9, 'No purchase orders yet');

  return `
    ${heading('Purchases', 'Create supplier orders, receive stock, and track supplier bills.', `
      <button class="button primary" data-action="new-purchase">＋ Purchase order</button>
    `)}
    <section class="summary-strip">
      <div class="summary-mini"><small>Open / Partial POs</small><strong>${state.purchases.filter(p => p.status === 'Pending' || p.status === 'Partially received').length}</strong></div>
      <div class="summary-mini"><small>Supplier debt due</small><strong>${money(due)}</strong></div>
      <div class="summary-mini"><small>Received POs</small><strong>${state.purchases.filter(p => p.status === 'Received').length}</strong></div>
      <div class="summary-mini"><small>GRNs recorded</small><strong>${(state.grns || []).length}</strong></div>
    </section>
    <section class="table-panel">
      <div class="toolbar"><div class="toolbar-left"><h2>Purchase orders</h2></div></div>
      ${renderCollapsibleFilterBar({
        key: 'purchases',
        title: 'Filter purchases',
        inline: true,
        activeChips: [
          purchaseStatusFilter ? `Status: ${purchaseStatusFilter === 'Pending' ? 'Final' : purchaseStatusFilter}` : '',
          dateRangeChip(purchaseDateFrom, purchaseDateTo)
        ],
        clearAction: 'clear-purchase-filters',
        bodyHtml: `
          <label class="filter-label">Status
            <select class="select-control" id="purchase-status">
              <option value="" ${purchaseStatusFilter === '' ? 'selected' : ''}>All statuses</option>
              <option value="Draft" ${purchaseStatusFilter === 'Draft' ? 'selected' : ''}>Draft</option>
              <option value="Pending" ${purchaseStatusFilter === 'Pending' ? 'selected' : ''}>Final</option>
              <option value="Received" ${purchaseStatusFilter === 'Received' ? 'selected' : ''}>Received</option>
            </select>
          </label>
          ${dateRangeFilter('purchase', purchaseDateFrom, purchaseDateTo)}
          ${purchaseStatusFilter || purchaseDateFrom || purchaseDateTo ? `<button type="button" class="button small" data-action="clear-purchase-filters">✕ Clear filters</button>` : ''}
        `
      })}
      <div class="table-scroll"><table class="data-table"><thead><tr><th>Reference</th><th>Supplier</th><th>Date</th><th>Added by</th><th>Units</th><th>Total</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>
    </section>
  `;
}

// Expenses Management
function renderExpenses() {
  const allExpenses = Array.isArray(state.expenses) ? state.expenses : [];
  const todayStr = today();
  const totalAmount = allExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const paidExpenses = allExpenses.filter(e => Boolean(e.paid));
  const unpaidExpenses = allExpenses.filter(e => !e.paid);
  const paidTotal = paidExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const unpaidTotal = unpaidExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const todayTotal = allExpenses.filter(e => (e.date || '').slice(0, 10) === todayStr).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  const query = (tableQuery || '').trim().toLowerCase();
  const filtered = allExpenses.filter(e => {
    if (expenseStatusFilter === 'paid' && !e.paid) return false;
    if (expenseStatusFilter === 'unpaid' && e.paid) return false;
    if (!isWithinDateRange(e.date, expenseDateFrom, expenseDateTo)) return false;
    if (query) {
      const hay = `${e.id || ''} ${e.forWhom || ''} ${e.purpose || ''} ${e.notes || ''} ${e.paymentMethod || ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));

  const filteredTotal = filtered.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  const rows = filtered.map(e => {
    const isPaid = Boolean(e.paid);
    const attCount = Array.isArray(e.attachments) ? e.attachments.length : 0;
    return `
      <tr>
        <td>
          <strong>${esc(e.id)}</strong>
          ${attCount > 0 ? `<div style="margin-top:4px"><span class="status-pill status-attachment" title="${attCount} receipt/document(s) attached">📎 ${attCount} attachment${attCount > 1 ? 's' : ''}</span></div>` : ''}
        </td>
        <td>${dateLabel(e.date)}</td>
        <td><strong>${esc(e.forWhom || '—')}</strong></td>
        <td>
          <strong>${esc(e.purpose || '—')}</strong>
          ${e.notes ? `<div class="muted" style="font-size:11.5px;margin-top:2px;max-width:280px;white-space:normal">${esc(e.notes)}</div>` : ''}
        </td>
        <td><strong>${money(e.amount)}</strong></td>
        <td>
          <span class="status-pill ${isPaid ? 'paid' : 'pending'}">${isPaid ? 'Paid' : 'Unpaid'}</span>
          ${isPaid && e.paymentDate ? `<div class="muted" style="font-size:11px;margin-top:3px">${dateLabel(e.paymentDate)}${e.paymentMethod ? ` · ${esc(e.paymentMethod)}` : ''}</div>` : ''}
        </td>
        <td>
          <details class="order-actions expense-actions">
            <summary aria-label="Actions for ${esc(e.id)}">⋮</summary>
            <div class="order-actions-menu">
              <button data-action="view-expense" data-id="${esc(e.id)}">View details &amp; attachments</button>
              ${!isPaid ? `<button data-action="mark-expense-paid" data-id="${esc(e.id)}">Mark as paid</button>` : ''}
              <button data-action="edit-expense" data-id="${esc(e.id)}">Edit expense</button>
              <div class="menu-divider"></div>
              <button class="danger-action" data-action="delete-expense" data-id="${esc(e.id)}">Delete expense</button>
            </div>
          </details>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(7, 'No expenses recorded yet — click "＋ Record expense" to log one quickly');

  return `
    ${heading('Expenses', 'Fast business expense entry, payment tracking, notes, and receipt attachments.', `
      <button class="button" data-action="export-expenses">↓ Export CSV</button>
      <button class="button primary" data-action="new-expense">＋ Record expense</button>
    `)}
    <section class="summary-strip">
      <div class="summary-mini"><small>Total Expenses (${allExpenses.length})</small><strong>${money(totalAmount)}</strong></div>
      <div class="summary-mini"><small>Paid (${paidExpenses.length})</small><strong style="color:#00a651">${money(paidTotal)}</strong></div>
      <div class="summary-mini"><small>Unpaid / Pending (${unpaidExpenses.length})</small><strong style="color:${unpaidTotal > 0 ? '#ef233c' : 'var(--ink)'}">${money(unpaidTotal)}</strong></div>
      <div class="summary-mini"><small>Today's Expenses</small><strong>${money(todayTotal)}</strong></div>
    </section>
    <section class="table-panel">
      <div class="toolbar">
        <div class="toolbar-left">
          <label class="search-box"><input id="table-search" placeholder="Search payee, purpose, notes, or ID…" value="${esc(tableQuery)}"></label>
        </div>
        <span class="muted" style="font-size:11px">${filtered.length} of ${allExpenses.length} expenses · <strong>${money(filteredTotal)}</strong></span>
      </div>
      ${renderCollapsibleFilterBar({
        key: 'expenses',
        title: 'Filter expenses',
        inline: true,
        activeChips: [
          expenseStatusFilter ? `Status: ${expenseStatusFilter === 'paid' ? 'Paid' : 'Unpaid'}` : '',
          dateRangeChip(expenseDateFrom, expenseDateTo)
        ],
        clearAction: 'clear-expense-filters',
        bodyHtml: `
          <label class="filter-label">Payment status
            <select class="select-control" id="expense-status">
              <option value="" ${expenseStatusFilter === '' ? 'selected' : ''}>All statuses</option>
              <option value="paid" ${expenseStatusFilter === 'paid' ? 'selected' : ''}>Paid</option>
              <option value="unpaid" ${expenseStatusFilter === 'unpaid' ? 'selected' : ''}>Unpaid</option>
            </select>
          </label>
          ${dateRangeFilter('expense', expenseDateFrom, expenseDateTo)}
          ${expenseStatusFilter || expenseDateFrom || expenseDateTo ? `<button type="button" class="button small" data-action="clear-expense-filters">✕ Clear filters</button>` : ''}
        `
      })}
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Date</th>
              <th>For Whom</th>
              <th>Purpose &amp; Notes</th>
              <th>Amount</th>
              <th>Payment Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
}

// Wholesale Customer Credit Rating, Hard Limits & Delivery Note Helpers
function parseTermsDays(termsStr) {
  const s = String(termsStr || '').toLowerCase();
  if (!s || s.includes('receipt') || s.includes('cash')) return 0;
  const m = s.match(/(\d+)/);
  return m ? Math.max(0, Number(m[1]) || 0) : 30;
}

function getCustomerCreditProfile(customer, { excludeOrderId = '' } = {}) {
  const limit = Math.max(0, Number(customer?.creditLimit) || 0);
  const ledgerBalance = Math.max(0, Number(customer?.balance) || 0);
  const termsDays = parseTermsDays(customer?.terms);
  const todayMs = Date.parse(`${today()}T00:00:00Z`) || Date.now();
  const rows = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.orders || []);
  const custOrders = rows.filter(o =>
    o && o.customer === customer?.name
    && o.id !== excludeOrderId
    && o.status !== 'Cancelled'
    && !(o.source === 'POS' && o.status === 'Draft')
  );

  let openOrdersDue = 0;
  let overdueAmount = 0;
  let maxOverdueDays = 0;
  let settledCount = 0;
  const aging = { d0_30: 0, d31_60: 0, d61_90: 0, d90_plus: 0 };

  for (const o of custOrders) {
    const due = Math.max(0, (Number(o.total) || 0) - (Number(o.paid) || 0));
    if (due <= 0) {
      settledCount++;
      continue;
    }
    openOrdersDue += due;
    const baseStr = String(o.date || o.createdAt || '').slice(0, 10);
    const baseMs = Date.parse(`${baseStr}T00:00:00Z`);
    const ageDays = Number.isFinite(baseMs) ? Math.max(0, Math.floor((todayMs - baseMs) / 86400000)) : 0;
    if (ageDays <= 30) aging.d0_30 += due;
    else if (ageDays <= 60) aging.d31_60 += due;
    else if (ageDays <= 90) aging.d61_90 += due;
    else aging.d90_plus += due;

    const overdueBy = ageDays - termsDays;
    if (overdueBy > 0) {
      overdueAmount += due;
      if (overdueBy > maxOverdueDays) maxOverdueDays = overdueBy;
    }
  }

  // If excluding an edited order, adjust ledger balance too so editing an invoiced order doesn't double-count
  let adjustedLedger = ledgerBalance;
  if (excludeOrderId) {
    const excl = (state.orders || []).find(o => o.id === excludeOrderId && o.customer === customer?.name);
    if (excl && ['Final', 'Edited', 'Completed'].includes(excl.status)) {
      const exclDue = Math.max(0, (Number(excl.total) || 0) - (Number(excl.paid) || 0));
      adjustedLedger = Math.max(0, adjustedLedger - exclDue);
    }
  }

  const outstanding = Math.max(adjustedLedger, openOrdersDue);
  const available = limit > 0 ? Math.max(0, limit - outstanding) : null;
  const utilization = limit > 0 ? Math.round((outstanding / limit) * 100) : 0;

  let rating = 'Good';
  const manual = ['Excellent', 'Good', 'Watch', 'High Risk'].includes(customer?.creditRatingOverride)
    ? customer.creditRatingOverride
    : '';
  if (manual) {
    rating = manual;
  } else if ((limit > 0 && outstanding >= limit) || maxOverdueDays > 30) {
    rating = 'High Risk';
  } else if ((limit > 0 && utilization >= 80) || overdueAmount > 0) {
    rating = 'Watch';
  } else if (custOrders.length === 0 && outstanding === 0) {
    rating = 'New';
  } else if (settledCount >= 2 && overdueAmount === 0 && (limit === 0 || utilization < 50)) {
    rating = 'Excellent';
  } else {
    rating = 'Good';
  }

  return {
    limit,
    outstanding,
    available,
    utilization,
    overdueAmount,
    maxOverdueDays,
    totalOrders: custOrders.length,
    settledCount,
    rating,
    isManual: Boolean(manual),
    aging
  };
}

function creditRatingClass(rating) {
  if (rating === 'Excellent') return 'rating-excellent';
  if (rating === 'Good') return 'rating-good';
  if (rating === 'Watch') return 'rating-watch';
  if (rating === 'High Risk') return 'rating-risk';
  return 'rating-new';
}

function updateOrderCreditBanner() {
  const banner = document.getElementById('order-credit-banner');
  if (!banner) return;
  const form = document.getElementById('modal-content');
  const customerName = document.getElementById('order-customer')?.value || 'Walk-in customer';
  const customer = (state.customers || []).find(c => c.name === customerName);
  const submitBtn = document.querySelector('#modal-form button[type="submit"], #app-modal button[type="submit"]');
  if (!customer) {
    banner.hidden = true;
    banner.innerHTML = '';
    if (submitBtn) submitBtn.disabled = false;
    return;
  }
  const excludeOrderId = form?.dataset?.dialogKind === 'edit-order' ? (form.dataset.recordId || '') : '';
  const prof = getCustomerCreditProfile(customer, { excludeOrderId });
  const host = document.getElementById('order-product-lines');
  const lines = [...(host?.querySelectorAll('.transaction-product-line') || [])];
  const subtotal = lines.reduce((sum, row) => sum + (Number(row.querySelector('[data-line-qty]')?.value) || 0) * (Number(row.querySelector('[data-line-price]')?.value) || 0), 0);
  const discount = Math.max(0, Number(document.getElementById('order-discount')?.value) || 0);
  const additional = Math.max(0, Number(document.getElementById('order-additional')?.value) || 0);
  const total = Math.max(0, subtotal - discount + additional);
  const paid = Math.max(0, Number(document.getElementById('order-paid')?.value) || 0);
  const newDue = Math.max(0, total - paid);
  const projected = prof.outstanding + newDue;
  const exceeded = prof.limit > 0 && newDue > 0 && projected > prof.limit;
  const excess = exceeded ? projected - prof.limit : 0;

  if (prof.limit <= 0 && prof.outstanding <= 0 && prof.rating === 'New') {
    banner.hidden = true;
    banner.innerHTML = '';
    if (submitBtn) submitBtn.disabled = false;
    return;
  }

  banner.hidden = false;
  banner.className = `order-credit-banner${exceeded ? ' is-blocked' : prof.rating === 'High Risk' || prof.rating === 'Watch' ? ' is-warn' : ' is-ok'}`;
  banner.innerHTML = `
    <div class="ocb-head">
      <span><strong>${esc(customer.name)}</strong> · Credit rating: <span class="credit-rating-pill ${creditRatingClass(prof.rating)}">${esc(prof.rating)}</span></span>
      ${prof.limit > 0 ? `<span class="font-mono">Limit: <strong>${money(prof.limit)}</strong></span>` : '<span>No credit limit set</span>'}
    </div>
    <div class="ocb-stats">
      <span>Current debt: <strong>${money(prof.outstanding)}</strong></span>
      ${prof.limit > 0 ? `<span>Available: <strong>${money(prof.available)}</strong></span>` : ''}
      ${newDue > 0 ? `<span>This order due: <strong>${money(newDue)}</strong></span>` : ''}
    </div>
    ${exceeded ? `<div class="ocb-block-msg">⛔ Credit limit exceeded by <strong>${money(excess)}</strong>. Collect at least <strong>${money(excess)}</strong> payment now or ask an Administrator to raise the credit limit before processing this sales order.</div>` : ''}
  `;
  if (submitBtn) submitBtn.disabled = exceeded;
}

function openOrderDeliveryDialog(orderId) {
  const order = (state.orders || []).find(o => o.id === orderId);
  if (!order) { toast('Order not found'); return; }
  const d = order.delivery || {};
  const statuses = ['Pending Dispatch', 'Dispatched / In Transit', 'Delivered', 'Customer Pickup'];
  const content = `
    <div class="form-grid">
      ${selectField('delivery-status', 'Delivery status', statuses, d.status || 'Pending Dispatch')}
      ${inputField('delivery-date', 'Dispatch / Delivery date', '', 'date', false, d.date || order.date || today())}
      ${inputField('delivery-driver', 'Driver / Courier name', 'e.g. Juma Hassan / DHL', 'text', false, d.driver || '')}
      ${inputField('delivery-vehicle', 'Vehicle / Waybill ref', 'e.g. T 412 DQX', 'text', false, d.vehicle || '')}
      <div class="field full">
        <label for="delivery-address">Delivery destination / address</label>
        <input id="delivery-address" name="delivery-address" type="text" value="${esc(d.address || '')}" placeholder="e.g. Kariakoo, Uhuru St, Shop #14">
      </div>
    </div>
  `;
  openDialog('update-order-delivery', `🚚 Delivery & Shipping · ${esc(order.id)}`, `Track dispatch, driver, and delivery confirmation for ${esc(order.customer)}.`, content, 'Save delivery details');
  document.getElementById('modal-content').dataset.recordId = order.id;
}

function printDeliveryNote(orderId) {
  const order = salesOrderRows().find(o => o.id === orderId) || state.orders.find(o => o.id === orderId);
  if (!order) { toast('Order not found'); return false; }
  const d = order.delivery || {};
  const cust = (state.customers || []).find(c => c.name === order.customer);
  const rowsHtml = (order.items || []).map((l, idx) => {
    const p = state.products.find(x => x.id === l.productId);
    const name = p?.name || l.product || l.productName || l.productId;
    const sku = p?.sku || l.productId || '—';
    const unit = p?.unit || 'Piece';
    return `<tr><td>${idx + 1}</td><td><strong>${esc(name)}</strong><br><small style="color:#64748b">${esc(sku)}</small></td><td style="text-align:center"><strong>${l.qty}</strong> ${esc(unit)}</td><td style="text-align:center">☐</td></tr>`;
  }).join('') || `<tr><td colspan="4" style="text-align:center;color:#64748b">No line items</td></tr>`;
  const totalUnits = (order.items || []).reduce((s, l) => s + (Number(l.qty) || 0), 0);
  const popup = window.open('', '_blank', 'width=820,height=900');
  if (!popup) { toast('Please allow pop-ups to print the Delivery Note'); return false; }
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Delivery Note ${esc(order.id)}</title><style>
    body{font-family:'IBM Plex Sans',Arial,sans-serif;color:#0f172a;padding:28px;max-width:760px;margin:0 auto}
    .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0a1e36;padding-bottom:14px;margin-bottom:18px}
    .brand{display:flex;align-items:center;gap:12px}
    .brand img{max-height:54px;max-width:140px;object-fit:contain}
    h1{margin:0;font-size:22px;color:#0a1e36}
    .tag{display:inline-block;background:#0a1e36;color:#fff;padding:4px 10px;border-radius:6px;font-size:12px;font-weight:700;letter-spacing:.05em}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px;font-size:13px}
    .box{border:1px solid #cbd8e6;border-radius:8px;padding:10px 12px;background:#f8fafc}
    .box h3{margin:0 0 6px;font-size:11px;text-transform:uppercase;color:#64748b;letter-spacing:.04em}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:22px}
    th,td{border:1px solid #cbd8e6;padding:8px 10px;text-align:left}
    th{background:#0a1e36;color:#fff;font-size:11px;text-transform:uppercase}
    .sigs{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:34px;font-size:12px}
    .sig-line{border-top:1px solid #334155;padding-top:6px;margin-top:36px}
    @media print{body{padding:12px}}
  </style></head><body>
    <div class="head">
      <div class="brand">
        ${state.companyLogo ? `<img src="${esc(state.companyLogo)}" alt="Logo">` : ''}
        <div>
          <h1>${esc(state.companyName || 'Tide ERP')}</h1>
          <div style="font-size:12px;color:#475569">${esc(state.branch || '')}${state.companyAddress ? ` · ${esc(state.companyAddress)}` : ''}${state.companyPhone ? ` · ${esc(state.companyPhone)}` : ''}</div>
        </div>
      </div>
      <div style="text-align:right">
        <span class="tag">DELIVERY NOTE / PACKING SLIP</span>
        <div style="margin-top:6px;font-size:13px"><strong>Ref:</strong> ${esc(order.id)}</div>
        <div style="font-size:12px;color:#475569">Date: ${dateLabel(d.date || order.date)}</div>
      </div>
    </div>
    <div class="grid">
      <div class="box">
        <h3>Deliver To</h3>
        <div><strong>${esc(order.customer || 'Customer')}</strong></div>
        ${cust?.phone ? `<div>Phone: ${esc(cust.phone)}</div>` : ''}
        <div>Address: ${esc(d.address || '—')}</div>
      </div>
      <div class="box">
        <h3>Dispatch Details</h3>
        <div>Status: <strong>${esc(d.status || 'Pending Dispatch')}</strong></div>
        <div>Driver / Courier: ${esc(d.driver || '—')}</div>
        <div>Vehicle / Waybill: ${esc(d.vehicle || '—')}</div>
      </div>
    </div>
    <table>
      <thead><tr><th style="width:40px">#</th><th>Product &amp; SKU</th><th style="width:130px;text-align:center">Quantity</th><th style="width:90px;text-align:center">Checked</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
      <tfoot><tr><td colspan="2" style="text-align:right"><strong>Total units</strong></td><td style="text-align:center"><strong>${totalUnits}</strong></td><td></td></tr></tfoot>
    </table>
    <p style="font-size:12px;color:#475569">Please inspect all items upon delivery and report any shortage, damage, or discrepancy immediately.</p>
    <div class="sigs">
      <div><strong>Dispatched By</strong><div class="sig-line">Name, Signature &amp; Date</div></div>
      <div><strong>Received By (Customer)</strong><div class="sig-line">Name, Signature, Stamp &amp; Date</div></div>
    </div>
  </body></html>`);
  popup.document.close();
  setTimeout(() => { try { popup.focus(); popup.print(); } catch {} }, 250);
  return true;
}

function getSupplierAssessment(supplier) {
  const name = supplier?.name || '';
  const pos = (state.purchases || []).filter(p => p.supplier === name && p.status !== 'Draft' && p.status !== 'Cancelled');
  const grns = (state.grns || []).filter(g => g.supplier === name);
  const returns = (state.purchaseReturns || []).filter(r => pos.some(p => p.id === (r.purchaseId || r.purchaseOrderId)));

  const totalSpend = pos.reduce((s, p) => s + (Number(p.total) || 0), 0);
  const openPayable = Math.max(
    Math.max(0, -(Number(supplier?.balance) || 0)),
    pos.filter(p => p.status === 'Received' || p.status === 'Partially received')
      .reduce((s, p) => s + Math.max(0, (Number(p.total) || 0) - (Number(p.returned) || 0) - (Number(p.paid) || 0)), 0)
  );

  let orderedQty = 0;
  let receivedQty = 0;
  let damagedCount = 0;
  for (const p of pos) {
    if (p.status !== 'Received' && p.status !== 'Partially received') continue;
    for (const l of (p.lines || [])) {
      const q = Number(l.qty) || 0;
      orderedQty += q;
      const r = Number.isFinite(Number(l.receivedQty)) ? Number(l.receivedQty) : (p.status === 'Received' ? q : 0);
      receivedQty += Math.min(q, Math.max(0, r));
    }
  }
  for (const g of grns) {
    for (const l of (g.lines || [])) {
      if (l.condition === 'Damaged' || l.condition === 'Short') damagedCount++;
    }
  }
  const fulfillmentPct = orderedQty > 0 ? Math.round((receivedQty / orderedQty) * 100) : null;
  const issueCount = returns.length + damagedCount;

  let rating = 'New';
  if (pos.length === 0) {
    rating = 'New';
  } else if (fulfillmentPct !== null && fulfillmentPct < 80 || issueCount >= 3) {
    rating = 'Review';
  } else if (issueCount > 0 || (fulfillmentPct !== null && fulfillmentPct < 95)) {
    rating = 'Fair';
  } else if (pos.length >= 2 && (fulfillmentPct === null || fulfillmentPct >= 95) && issueCount === 0) {
    rating = 'Preferred';
  } else {
    rating = 'Reliable';
  }

  return { orderCount: pos.length, grnCount: grns.length, totalSpend, openPayable, fulfillmentPct, issueCount, rating };
}

function supplierRatingClass(rating) {
  if (rating === 'Preferred') return 'rating-excellent';
  if (rating === 'Reliable') return 'rating-good';
  if (rating === 'Fair') return 'rating-watch';
  if (rating === 'Review') return 'rating-risk';
  return 'rating-new';
}

function renderWholesaleDashboardPulse() {
  const customers = (state.customers || []).filter(c => c.status !== 'Inactive');
  let overdueTotal = 0;
  let riskCount = 0;
  for (const c of customers) {
    const prof = getCustomerCreditProfile(c);
    overdueTotal += prof.overdueAmount;
    if (prof.rating === 'High Risk' || prof.rating === 'Watch') riskCount++;
  }
  const pendingDispatch = (state.orders || []).filter(o =>
    o.status !== 'Cancelled' && !(o.source === 'POS' && o.status === 'Draft')
    && o.delivery?.status && o.delivery.status !== 'Delivered' && o.delivery.status !== 'Customer Pickup'
  ).length;
  const openPOs = (state.purchases || []).filter(p => p.status === 'Pending' || p.status === 'Partially received').length;
  return `
    <section class="wholesale-pulse-strip" aria-label="Wholesale operations pulse">
      <button type="button" class="wp-card is-danger" data-page="customers">
        <small>Overdue Receivables</small>
        <strong class="font-mono">${money(overdueTotal)}</strong>
        <span>${riskCount} account${riskCount === 1 ? '' : 's'} on Watch / High Risk</span>
      </button>
      <button type="button" class="wp-card is-info" data-page="sales">
        <small>Pending Dispatches</small>
        <strong>${pendingDispatch}</strong>
        <span>Orders awaiting delivery</span>
      </button>
      <button type="button" class="wp-card is-warn" data-page="purchases">
        <small>Open POs / GRNs</small>
        <strong>${openPOs} open · ${(state.grns || []).length} GRN</strong>
        <span>Click to record Goods Received</span>
      </button>
      <button type="button" class="wp-card is-ok" data-page="suppliers">
        <small>Supplier Assessment</small>
        <strong>${(state.suppliers || []).filter(s => s.status !== 'Inactive').length} active</strong>
        <span>Review fulfillment &amp; ratings</span>
      </button>
    </section>
  `;
}

function openGrnDialog(purchaseId) {
  const purchase = (state.purchases || []).find(p => p.id === purchaseId);
  if (!purchase) { toast('Purchase order not found'); return; }
  if (purchase.status !== 'Pending' && purchase.status !== 'Partially received') {
    toast('This purchase order has already been fully received');
    return;
  }
  const lineRows = (purchase.lines || []).map((l, idx) => {
    const prod = state.products.find(x => x.id === l.productId);
    const ordered = Number(l.qty) || 0;
    const prevRec = Number(l.receivedQty) || 0;
    const rem = Math.max(0, ordered - prevRec);
    return `
      <div class="grn-line-row" data-grn-idx="${idx}" data-product-id="${esc(l.productId)}">
        <div class="grn-line-info">
          <strong>${esc(prod?.name || l.product || l.productId)}</strong>
          <small>Ordered: <b>${ordered}</b> · Previously received: <b>${prevRec}</b> · Remaining: <b>${rem}</b> · Cost: ${money(l.unitCost || 0)}</small>
        </div>
        <div class="grn-line-inputs">
          <label><span>Receive now</span><input type="number" step="any" min="0" max="${rem}" class="grn-qty-input" name="grn-qty-${idx}" value="${rem}"></label>
          <label><span>Batch #</span><input type="text" name="grn-batch-${idx}" value="${esc(l.batchNumber || prod?.batchNumber || '')}" placeholder="Optional"></label>
          <label><span>Expiry</span><input type="date" name="grn-expiry-${idx}" value="${esc(l.expiryDate || prod?.expiryDate || '')}"></label>
          <label><span>Condition</span>
            <select name="grn-cond-${idx}">
              <option value="Good">Good</option>
              <option value="Short">Short delivery</option>
              <option value="Damaged">Damaged</option>
            </select>
          </label>
        </div>
      </div>
    `;
  }).join('');

  const content = `
    <div class="form-grid" style="margin-bottom:12px">
      ${inputField('grn-date', 'Received date', '', 'date', true, today())}
      ${inputField('grn-waybill', 'Supplier Delivery Note / Waybill #', 'e.g. DN-8841', 'text', false, '')}
      <div class="field full">
        <label for="grn-notes">Inspection / receiving remarks</label>
        <input id="grn-notes" name="grn-notes" type="text" placeholder="e.g. All seals intact, verified count">
      </div>
    </div>
    <div class="grn-lines-wrap">${lineRows || '<div class="empty-state">No purchase lines found.</div>'}</div>
  `;
  openDialog(
    'save-grn',
    `📋 Goods Received Note (GRN) · ${esc(purchase.id)}`,
    `Verify actual quantities received from ${esc(purchase.supplier)}. Partial quantities keep the PO open as Partially received.`,
    content,
    'Confirm GRN & Update Stock'
  );
  document.getElementById('modal-content').dataset.recordId = purchase.id;
}

function printGrnDocument(grnId) {
  const grn = (state.grns || []).find(g => g.id === grnId);
  if (!grn) { toast('GRN document not found'); return false; }
  const rowsHtml = (grn.lines || []).map((l, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td><strong>${esc(l.productName || l.productId)}</strong>${l.batchNumber ? `<br><small style="color:#64748b">Batch: ${esc(l.batchNumber)}${l.expiryDate ? ` · Exp: ${esc(l.expiryDate)}` : ''}</small>` : ''}</td>
      <td style="text-align:center">${l.orderedQty}</td>
      <td style="text-align:center"><strong>${l.receivedQty}</strong></td>
      <td style="text-align:center">${esc(l.condition || 'Good')}</td>
      <td style="text-align:right">${money((Number(l.receivedQty) || 0) * (Number(l.unitCost) || 0))}</td>
    </tr>
  `).join('');
  const popup = window.open('', '_blank', 'width=840,height=900');
  if (!popup) { toast('Please allow pop-ups to print the GRN'); return false; }
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>GRN ${esc(grn.id)}</title><style>
    body{font-family:'IBM Plex Sans',Arial,sans-serif;color:#0f172a;padding:28px;max-width:780px;margin:0 auto}
    .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0a1e36;padding-bottom:14px;margin-bottom:18px}
    .brand{display:flex;align-items:center;gap:12px}
    .brand img{max-height:54px;max-width:140px;object-fit:contain}
    h1{margin:0;font-size:22px;color:#0a1e36}
    .tag{display:inline-block;background:#059669;color:#fff;padding:4px 10px;border-radius:6px;font-size:12px;font-weight:700;letter-spacing:.05em}
    .meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px;font-size:13px}
    .box{border:1px solid #cbd8e6;border-radius:8px;padding:10px 12px;background:#f8fafc}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px}
    th,td{border:1px solid #cbd8e6;padding:8px 10px;text-align:left}
    th{background:#0a1e36;color:#fff;font-size:11px;text-transform:uppercase}
    .sigs{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:34px;font-size:12px}
    .sig-line{border-top:1px solid #334155;padding-top:6px;margin-top:36px}
    @media print{body{padding:12px}}
  </style></head><body>
    <div class="head">
      <div class="brand">
        ${state.companyLogo ? `<img src="${esc(state.companyLogo)}" alt="Logo">` : ''}
        <div>
          <h1>${esc(state.companyName || 'Tide ERP')}</h1>
          <div style="font-size:12px;color:#475569">${esc(state.branch || '')}${state.companyAddress ? ` · ${esc(state.companyAddress)}` : ''}</div>
        </div>
      </div>
      <div style="text-align:right">
        <span class="tag">GOODS RECEIVED NOTE</span>
        <div style="margin-top:6px;font-size:13px"><strong>GRN #:</strong> ${esc(grn.id)}</div>
        <div style="font-size:12px;color:#475569">PO Ref: ${esc(grn.purchaseId)} · Date: ${dateLabel(grn.date)}</div>
      </div>
    </div>
    <div class="meta">
      <div class="box">
        <div><strong>Supplier:</strong> ${esc(grn.supplier)}</div>
        <div><strong>Waybill / DN #:</strong> ${esc(grn.waybill || '—')}</div>
      </div>
      <div class="box">
        <div><strong>Received By:</strong> ${esc(grn.receivedBy || '—')}</div>
        <div><strong>Remarks:</strong> ${esc(grn.notes || '—')}</div>
      </div>
    </div>
    <table>
      <thead><tr><th>#</th><th>Product / Batch / Expiry</th><th style="text-align:center">Ordered</th><th style="text-align:center">Received</th><th style="text-align:center">Condition</th><th style="text-align:right">Value</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
      <tfoot><tr><td colspan="5" style="text-align:right"><strong>Total Received Value</strong></td><td style="text-align:right"><strong>${money(grn.totalValue || 0)}</strong></td></tr></tfoot>
    </table>
    <div class="sigs">
      <div><strong>Storekeeper / Receiver</strong><div class="sig-line">Name, Signature &amp; Date</div></div>
      <div><strong>Approved By (Manager)</strong><div class="sig-line">Name, Signature &amp; Date</div></div>
    </div>
  </body></html>`);
  popup.document.close();
  setTimeout(() => { try { popup.focus(); popup.print(); } catch {} }, 250);
  return true;
}

// Customers & Suppliers
function renderParties(type) {
  const isSupplier = type === 'suppliers';
  const list = isSupplier ? state.suppliers : state.customers;
  const label = isSupplier ? 'Suppliers' : 'Customers';
  const balanceLabel = isSupplier ? 'Total Payables' : 'Total Receivables';
  const partyType = isSupplier ? 'Supplier' : 'Customer';

  let totalBalance = 0;
  let totalOverdue = 0;
  let highRiskCount = 0;
  let preferredSupCount = 0;

  const rows = list.map(item => {
    const canEdit = userHasPermission(isSupplier ? 'suppliers' : 'customers', 'edit');
    const canHistory = userHasPermission(isSupplier ? 'suppliers' : 'customers', 'order-history');
    const canActivate = userHasPermission(isSupplier ? 'suppliers' : 'customers', 'activate');

    if (isSupplier) {
      const assess = getSupplierAssessment(item);
      const balance = Number(item.balance) || 0;
      totalBalance += Math.max(0, assess.openPayable);
      if (assess.rating === 'Preferred') preferredSupCount++;
      const outstanding = assess.openPayable > 0;
      const paymentStatus = outstanding ? 'Outstanding' : balance > 0 ? 'Supplier credit' : 'Settled';
      const paymentClass = outstanding ? 'pending' : 'paid';
      return `
      <tr>
        <td><strong>${esc(item.name)}</strong><small>${esc(item.id)}${item.terms ? ` · ${esc(item.terms)}` : ''}</small></td>
        <td>${esc(item.phone || item.contactPerson || '—')}</td>
        <td>
          <span class="credit-rating-pill ${supplierRatingClass(assess.rating)}">${esc(assess.rating)}</span>
          <small style="display:block;margin-top:3px">${assess.orderCount} PO${assess.orderCount === 1 ? '' : 's'}${assess.fulfillmentPct !== null ? ` · ${assess.fulfillmentPct}% fulfilled` : ''}${assess.issueCount > 0 ? ` · ${assess.issueCount} issue${assess.issueCount > 1 ? 's' : ''}` : ''}</small>
        </td>
        <td><strong>${money(assess.totalSpend)}</strong></td>
        <td><strong>${money(assess.openPayable)}</strong></td>
        <td><span class="status-pill ${paymentClass}">${paymentStatus}</span></td>
        <td><span class="status-pill ${item.status === 'Inactive' ? 'critical' : 'paid'}">${esc(item.status || 'Active')}</span></td>
        <td>
          <details class="order-actions party-actions">
            <summary aria-label="Actions for ${esc(item.name)}" title="Account actions">⋮</summary>
            <div class="order-actions-menu party-actions-menu">
              ${canEdit ? `<button data-action="edit-party" data-party-type="${partyType}" data-party-name="${esc(item.name)}">Edit</button>` : ''}
              ${canHistory ? `<button data-action="view-party-orders" data-party-type="${partyType}" data-party-name="${esc(item.name)}">Past purchase orders</button>` : ''}
              <button data-action="record-payment" data-party-type="${partyType}" data-party-name="${esc(item.name)}">Record payment</button>
              ${canActivate ? `<button data-action="toggle-party" data-party-type="${partyType}" data-party-name="${esc(item.name)}">${item.status === 'Inactive' ? 'Activate' : 'Deactivate'}</button>` : ''}
              ${isWorkspaceAdministrator() ? `<span class="menu-divider"></span><button class="danger-action" data-action="delete-party" data-party-type="${partyType}" data-party-name="${esc(item.name)}">Delete</button>` : ''}
            </div>
          </details>
        </td>
      </tr>
      `;
    }

    const prof = getCustomerCreditProfile(item);
    totalBalance += prof.outstanding;
    totalOverdue += prof.overdueAmount;
    if (prof.rating === 'High Risk' || prof.rating === 'Watch') highRiskCount++;
    const outstanding = prof.outstanding > 0;
    const overpaid = (Number(item.balance) || 0) < 0 && prof.outstanding === 0;
    const paymentStatus = prof.overdueAmount > 0 ? 'Overdue' : outstanding ? 'Outstanding' : overpaid ? 'Customer credit' : 'Settled';
    const paymentClass = prof.overdueAmount > 0 ? 'critical' : outstanding ? 'pending' : 'paid';
    const utilPct = Math.min(100, prof.utilization);
    const barCls = prof.utilization >= 100 ? 'is-over' : prof.utilization >= 80 ? 'is-warn' : 'is-ok';

    return `
    <tr>
      <td><strong>${esc(item.name)}</strong><small>${esc(item.id)}${item.terms ? ` · ${esc(item.terms)}` : ''}</small></td>
      <td>${esc(item.phone || item.contactPerson || '—')}</td>
      <td>
        <span class="credit-rating-pill ${creditRatingClass(prof.rating)}">${esc(prof.rating)}</span>
        ${prof.isManual ? '<small style="display:block;margin-top:2px;font-size:10px">Manual</small>' : ''}
      </td>
      <td>
        ${prof.limit > 0 ? `
          <strong>${money(prof.limit)}</strong>
          <div class="credit-util-bar" title="${prof.utilization}% of credit limit used"><i class="${barCls}" style="width:${utilPct}%"></i></div>
          <small>${prof.utilization}% used · Avail ${money(prof.available)}</small>
        ` : '<span class="muted">No limit</span>'}
      </td>
      <td>
        <strong>${money(prof.outstanding)}</strong>
        ${prof.overdueAmount > 0 ? `<small class="overdue-mini">⚠ ${money(prof.overdueAmount)} overdue</small>` : ''}
      </td>
      <td><span class="status-pill ${paymentClass}">${paymentStatus}</span></td>
      <td><span class="status-pill ${item.status === 'Inactive' ? 'critical' : 'paid'}">${esc(item.status || 'Active')}</span></td>
      <td>
        <details class="order-actions party-actions">
          <summary aria-label="Actions for ${esc(item.name)}" title="Account actions">⋮</summary>
          <div class="order-actions-menu party-actions-menu">
            ${canEdit ? `<button data-action="edit-party" data-party-type="${partyType}" data-party-name="${esc(item.name)}">Edit &amp; Credit Limit</button>` : ''}
            ${canHistory ? `<button data-action="view-party-orders" data-party-type="${partyType}" data-party-name="${esc(item.name)}">Past orders</button>` : ''}
            <button data-action="record-payment" data-party-type="${partyType}" data-party-name="${esc(item.name)}">Record payment</button>
            ${canActivate ? `<button data-action="toggle-party" data-party-type="${partyType}" data-party-name="${esc(item.name)}">${item.status === 'Inactive' ? 'Activate' : 'Deactivate'}</button>` : ''}
            ${isWorkspaceAdministrator() ? `<span class="menu-divider"></span><button class="danger-action" data-action="delete-party" data-party-type="${partyType}" data-party-name="${esc(item.name)}">Delete</button>` : ''}
          </div>
        </details>
      </td>
    </tr>
    `;
  }).join('') || emptyRow(8, `No ${label.toLowerCase()} yet`);

  return `
    ${heading(label, isSupplier ? 'Assess supplier fulfillment, spend, and manage payables.' : 'Manage customers, credit limits, ratings, and overdue debts.', `
      <button class="button" data-action="export-parties" data-party-type="${partyType}">↓ Export CSV</button>
      <button class="button primary" data-action="new-party" data-party-type="${partyType}">＋ Add ${isSupplier ? 'supplier' : 'customer'}</button>
    `)}
    <section class="summary-strip">
      <div class="summary-mini"><small>Total ${label}</small><strong>${list.length}</strong></div>
      <div class="summary-mini"><small>${balanceLabel}</small><strong>${money(totalBalance)}</strong></div>
      ${isSupplier
        ? `<div class="summary-mini"><small>Preferred suppliers</small><strong>${preferredSupCount}</strong></div>`
        : `<div class="summary-mini ${totalOverdue > 0 ? 'summary-warning' : ''}"><small>Overdue debts</small><strong>${money(totalOverdue)}</strong></div>`}
      <div class="summary-mini"><small>${isSupplier ? 'Active suppliers' : 'Watch / High Risk'}</small><strong>${isSupplier ? list.filter(i => i.status !== 'Inactive').length : highRiskCount}</strong></div>
    </section>
    <section class="table-panel">
      <div class="table-scroll"><table class="data-table"><thead><tr><th>Account Name</th><th>Phone / Contact</th><th>${isSupplier ? 'Supplier Assessment' : 'Credit Rating'}</th><th>${isSupplier ? 'Total Spend' : 'Credit Limit'}</th><th>${isSupplier ? 'Open Payable' : 'Debt Balance'}</th><th>Payment status</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>
    </section>
  `;
}

// Users Page
function renderUsers() {
  const visibleUsers = state.users.filter(u => isWorkspaceAdministrator() || u.branchId === activeBranch?.id);
  const rows = visibleUsers.map(user => {
    const isRoot = Boolean(user.isBootstrap);
    const permissions = effectiveUserPermissions(user);
    const granted = userActionPermissions.filter(group => (permissions[group.module] || []).includes('view')).map(group => pageLabels[group.module] || group.module);
    const accessLabel = isRoot ? 'Root Administrator (Universal Access)' : granted.length ? granted.join(', ') : 'No sections enabled';
    return `
      <tr>
        <td><strong>${esc(user.name)}</strong><small>${esc(user.id)}</small></td>
        <td>${esc(user.email || '—')}<small>@${esc(user.username || 'credentials needed')}</small><small>${esc(user.phone || '')}</small></td>
        <td><strong>${esc(user.role)}</strong></td>
        <td>${esc(state.branches.find(branch => branch.id === user.branchId)?.name || 'Unassigned')}</td>
        <td class="user-access-summary">${esc(accessLabel)}<small>${isRoot ? 'Permissions are always enabled for the root Owner / Administrator' : `${Object.values(permissions).reduce((sum, actions) => sum + actions.length, 0)} actions granted`}</small></td>
        <td><span class="status-pill ${user.status === 'Active' ? 'paid' : 'pending'}">${esc(user.status || 'Active')}</span></td>
        <td>
          <details class="order-actions user-actions">
            <summary aria-label="Actions for ${esc(user.name)}">•••</summary>
            <div class="order-actions-menu user-actions-menu">
              ${isWorkspaceAdministrator() ? `<button data-action="edit-user" data-id="${esc(user.id)}">Edit user</button>` : ''}
              ${isWorkspaceAdministrator() ? `<button data-action="set-user-credentials" data-id="${esc(user.id)}">Set password & credentials</button>` : ''}
              ${isWorkspaceAdministrator() ? `<button data-action="view-user-activity" data-id="${esc(user.id)}">View activity</button>` : ''}
              ${!isRoot && isWorkspaceAdministrator() ? `<button data-action="edit-user-permissions" data-id="${esc(user.id)}">Permissions</button>` : ''}
              ${!user.isBootstrap && canPerformAction('toggle-user') ? `<button data-action="toggle-user" data-id="${esc(user.id)}">${user.status === 'Active' ? 'Deactivate' : 'Activate'}</button>` : ''}
              ${!user.isBootstrap && isWorkspaceAdministrator() ? `<button class="danger-action" data-action="delete-user" data-id="${esc(user.id)}">Delete user</button>` : ''}
            </div>
          </details>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(7, 'No users added yet');

  return `
    ${heading('Users', 'Manage workspace team members, roles, and access credentials.', `
      ${canPerformAction('new-user') ? '<button class="button primary" data-action="new-user">＋ Add user</button>' : ''}
    `)}
    <section class="table-panel">
      <div class="table-scroll"><table class="data-table"><thead><tr><th>User</th><th>Email / Phone</th><th>Role</th><th>Branch</th><th>Access</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>
    </section>
  `;
}

function openUserPermissionsForm(user) {
  if (!isWorkspaceAdministrator()) { toast('Only an Owner / Administrator can override user permissions'); return; }
  if (!user || user.isBootstrap) { toast('The root Owner / Administrator always has full access'); return; }
  const selected = effectiveUserPermissions(user);
  const groups = userActionPermissions.map(group => {
    const granted = selected[group.module] || [];
    const all = group.actions.length > 0 && granted.length === group.actions.length;
    return `<fieldset class="user-permission-group"><legend><label class="user-permission"><input type="checkbox" data-permission-module="${esc(group.module)}" ${all ? 'checked' : ''}><span>${esc(pageLabels[group.module] || group.module)} · enable all</span></label></legend><div class="user-subpermission-grid">${group.actions.map(([action, label]) => `<label class="user-subpermission"><input type="checkbox" name="user-permission" value="${esc(group.module)}|${esc(action)}" ${granted.includes(action) ? 'checked' : ''}><span>${esc(label)}</span></label>`).join('')}</div></fieldset>`;
  }).join('');
  openDialog('edit-user-permissions', `Access for ${esc(user.name)}`, 'Choose exactly which sections and actions this user can access. Owner / Administrator accounts always retain full access.', `<div class="inline-note user-permission-note">Role: <strong>${esc(user.role)}</strong>. These choices apply only to this user and can be changed again at any time.</div><div class="user-permission-grid">${groups}</div>`, 'Save permissions');
  const form = document.getElementById('modal-content'); form.dataset.recordId = user.id;
  form.querySelectorAll('[data-permission-module]').forEach(parent => {
    const children = [...parent.closest('fieldset').querySelectorAll('input[name="user-permission"]')];
    const checked = children.filter(child => child.checked).length;
    parent.indeterminate = checked > 0 && checked < children.length;
  });
}

function openUserCredentialsForm(user) {
  if (!user) return;
  openDialog('set-user-credentials', 'Set login credentials', `Assign a full name, username, email, and password for ${esc(user.name)}.`, `<div class="form-grid">${inputField('credential-name', 'Full name', 'e.g. John Doe', 'text', true, user.name || '')}${inputField('credential-username', 'Username', 'e.g. chiko', 'text', true, user.username || '')}${inputField('credential-email', 'Email', 'name@example.com', 'email', true, user.email || '')}${inputField('credential-password', user.passwordHash ? 'New password' : 'Initial password', user.passwordHash ? 'Leave blank to keep current password' : 'At least 8 characters', 'password', !user.passwordHash)}${inputField('credential-password-confirm', 'Confirm password', 'Re-enter password', 'password', !user.passwordHash)}</div>`, 'Save credentials');
  document.getElementById('modal-content').dataset.recordId = user.id;
}

function openUserEditForm(user) {
  if (!user || !isWorkspaceAdministrator()) return;
  const roles = ['Salesman', 'Storekeeper', 'Manager', 'Owner / Administrator'];
  openDialog('edit-user', `Edit ${esc(user.name)}`, 'Update this user’s profile, assigned branch, role, and login credentials. Leave the password blank to keep the current password.', `<div class="form-grid">${inputField('edit-user-name', 'Full name', '', 'text', true, user.name || '')}${inputField('edit-user-username', 'Username', 'Choose a unique username', 'text', true, user.username || '')}${inputField('edit-user-email', 'Email', 'name@example.com', 'email', true, user.email || '')}${inputField('edit-user-phone', 'Phone', '', 'tel', false, user.phone || '')}${branchSelectField('edit-user-branch', 'Assigned branch', user.branchId)}${inputField('edit-user-password', 'New password', 'Leave blank to keep current password', 'password')}${inputField('edit-user-password-confirm', 'Confirm new password', 'Re-enter new password', 'password')}${selectField('edit-user-role', 'Role', roles, user.role || 'Salesman')}</div>`, 'Save user');
  document.getElementById('modal-content').dataset.recordId = user.id;
}

function openOwnCredentialsForm() {
  const user = currentWorkspaceUser();
  openModal('My account', 'Update your personal name and credentials for your signed-in account.', `<input type="hidden" name="dialog-kind" value="own-credentials"><div class="form-grid">${inputField('own-name', 'Your full name', 'e.g. Emmanuel', 'text', true, user.name || '')}${inputField('own-current-password', 'Current password (required only if changing password)', '', 'password', false)}${inputField('own-username', 'Username', '', 'text', true, user.username || '')}${inputField('own-email', 'Email', '', 'email', true, user.email || '')}${inputField('own-new-password', 'New password', 'Leave blank to keep current password', 'password')}${inputField('own-new-password-confirm', 'Confirm new password', '', 'password')}</div>`, 'Save changes', '<button type="button" class="button" data-action="logout">Sign out</button>');
  document.getElementById('modal-content').dataset.dialogKind = 'own-credentials';
}

// Branches Page
function openBranchForm(existing = null) {
  const companyMode = normalizeBusinessMode(state.businessType, false);
  const currentBranchMode = normalizeBusinessMode(existing?.businessMode, true);
  const modeOptions = `
    <div class="field full">
      <label for="branch-business-mode">Branch Operating Mode (Optional)</label>
      <select id="branch-business-mode" name="branch-business-mode">
        <option value="inherit" ${currentBranchMode === 'inherit' ? 'selected' : ''}>Follow Company Setting (${esc(BUSINESS_MODE_META[companyMode].short)}) — Recommended</option>
        <option value="hybrid" ${currentBranchMode === 'hybrid' ? 'selected' : ''}>Override: Wholesale &amp; Retail (Hybrid)</option>
        <option value="wholesale" ${currentBranchMode === 'wholesale' ? 'selected' : ''}>Override: Wholesale / Distribution</option>
        <option value="retail" ${currentBranchMode === 'retail' ? 'selected' : ''}>Override: Retail / Fast Service</option>
      </select>
      <small class="field-hint">Leave on "Follow Company Setting" unless this specific branch operates differently (e.g., a wholesale warehouse vs a retail counter).</small>
    </div>
  `;
  const content = `<div class="form-grid">${inputField('branch-name', 'Branch name', 'e.g. Arusha branch', 'text', true, existing?.name || '')}${modeOptions}</div>`;
  openDialog(
    existing ? 'edit-branch' : 'new-branch',
    existing ? `Edit branch · ${esc(existing.name)}` : 'Add branch',
    existing ? 'Update branch name or optionally customize its operating mode.' : 'Create an independent workspace for another location in the same company.',
    content,
    existing ? 'Save branch' : 'Add branch'
  );
  if (existing) document.getElementById('modal-content').dataset.recordId = existing.id;
}

function renderBranches() {
  const admin = isWorkspaceAdministrator();
  const allowed = new Set(accessibleBranches().map(b => b.id));
  const companyMode = normalizeBusinessMode(state.businessType, false);
  const cards = state.branches.filter(b => b.status !== 'Inactive' && allowed.has(b.id)).map(b => {
    const active = b.id === activeBranch.id;
    const bMode = normalizeBusinessMode(b.businessMode, true);
    const modeBadge = bMode === 'inherit'
      ? `Follows Company (${BUSINESS_MODE_META[companyMode].short})`
      : `${BUSINESS_MODE_META[bMode].short} (Branch override)`;
    return `
      <article class="branch-card">
        <div class="branch-card-top"><span class="branch-symbol">▦</span><span class="status-pill ${active ? 'paid' : 'pending'}">${active ? 'Current' : 'Active'}</span></div>
        <h2>${esc(b.name)}</h2>
        <p>${esc(b.id)} · <span class="branch-mode-pill">${esc(modeBadge)}</span></p>
        <div class="branch-actions">
          ${active ? '<button class="button" disabled>Current workspace</button>' : `<button class="button primary" data-action="open-branch" data-id="${esc(b.id)}">Open workspace</button>`}
          ${admin ? `<button class="button small" data-action="edit-branch" data-id="${esc(b.id)}">✎ Mode / Edit</button>` : ''}
        </div>
      </article>
    `;
  }).join('');

  const transfers = (state.stockTransfers || []).slice(0, 15);
  const transferRows = transfers.map(tr => {
    const items = Array.isArray(tr.items) && tr.items.length
      ? tr.items
      : [{ productName: tr.productName || tr.productId, qty: tr.qty, unit: tr.unit || '' }];
    const summary = items.length === 1
      ? `${items[0].productName} (${items[0].qty} ${items[0].unit || ''})`
      : `${items.length} products (${items.reduce((s, i) => s + (Number(i.qty) || 0), 0)} total units)`;
    return `
      <tr>
        <td><strong>${esc(tr.id)}</strong></td>
        <td>${dateLabel(tr.date)}</td>
        <td>${esc(tr.fromBranchName || tr.fromBranchId)} → <strong>${esc(tr.toBranchName || tr.toBranchId)}</strong></td>
        <td>${esc(summary)}</td>
        <td>${esc(tr.user || '—')}</td>
        <td><button type="button" class="button small" data-action="print-stock-transfer" data-id="${esc(tr.id)}">🖨 Transfer Note</button></td>
      </tr>
    `;
  }).join('') || emptyRow(6, 'No inter-branch stock transfers recorded yet');

  return `
    ${heading('Branches', 'Independent workspaces and isolated records for each location in your company.', `
      <button class="button" data-action="new-stock-transfer">⇄ Transfer stock</button>
      ${admin ? '<button class="button primary" data-action="new-branch">＋ Add branch</button>' : ''}
    `)}
    <div class="inline-note branch-access-note">
      ${userCanManageAllBranches() ? 'You can access all business branch workspaces and transfer stock between them.' : 'You are restricted to your assigned home branch.'}
      · Company default mode: <strong>${esc(businessModeLabel(companyMode))}</strong>
    </div>
    <section class="branch-grid">${cards}</section>
    <section class="table-panel" style="margin-top:18px">
      <div class="table-heading">
        <div>
          <h2>Inter-Branch Stock Transfers</h2>
          <p class="panel-subtitle">Stock transferred between branches of ${esc(state.companyName || 'this company')}.</p>
        </div>
        <button type="button" class="button small primary" data-action="new-stock-transfer">⇄ New transfer</button>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Transfer #</th><th>Date</th><th>Route</th><th>Items</th><th>By</th><th>Document</th></tr></thead>
          <tbody>${transferRows}</tbody>
        </table>
      </div>
    </section>
  `;
}

// Accounting & Reports Page
function renderAccounting() {
  const receivables = accountOutstandingTotal('Customer');
  const payables = accountOutstandingTotal('Supplier');
  const renderAccounts = (partyType, accounts) => accounts.length ? accounts.map(account => {
    const balance = Number(account.balance) || 0;
    const amount = partyType === 'Customer' ? Math.abs(balance) : Math.abs(balance);
    const label = partyType === 'Customer' ? (balance < 0 ? 'Customer credit' : 'Receivable') : (balance < 0 ? 'Payable' : 'Supplier credit');
    const status = balance === 0 ? 'Settled' : partyType === 'Customer' ? (balance > 0 ? 'Receivable' : 'Credit balance') : (balance < 0 ? 'Payable' : 'Credit balance');
    return `<article class="accounting-account-card"><div class="accounting-account-head"><div><span class="eyebrow">${esc(partyType)} account</span><h3>${esc(account.name)}</h3><small>${esc(account.id)}${account.phone ? ` · ${esc(account.phone)}` : ''}</small></div><span class="status-pill ${balance === 0 ? 'paid' : 'pending'}">${status}</span></div><div class="accounting-account-balance"><small>${label}</small><strong>${money(amount)}</strong></div><div class="accounting-account-actions"><button class="button small" data-action="view-account-ledger" data-party-type="${partyType}" data-party-name="${esc(account.name)}">View transactions</button><button class="button small" data-action="record-payment" data-party-type="${partyType}" data-party-name="${esc(account.name)}">Add payment</button><button class="button small" data-action="reconcile-account" data-party-type="${partyType}" data-party-name="${esc(account.name)}">Reconcile</button></div></article>`;
  }).join('') : `<div class="inline-note">No ${partyType.toLowerCase()} accounts yet.</div>`;

  return `
    ${heading('Accounting & Ledger', 'Manage each customer and supplier account separately, review its activity, record payments, or reconcile its balance.', `<button class="button" data-action="export-ledger">↓ Export Ledger CSV</button>`)}
    <section class="summary-strip"><div class="summary-mini"><small>Customer receivables</small><strong>${money(receivables)}</strong></div><div class="summary-mini"><small>Supplier payables</small><strong>${money(payables)}</strong></div><div class="summary-mini"><small>Ledger entries</small><strong>${state.entries.length}</strong></div></section>
    <section class="accounting-account-section"><div class="panel-header"><div><h2 class="panel-title">Customer accounts</h2><p class="panel-subtitle">Receivables, customer payments, and individual account histories.</p></div></div><div class="accounting-account-grid">${renderAccounts('Customer', state.customers)}</div></section>
    <section class="accounting-account-section"><div class="panel-header"><div><h2 class="panel-title">Supplier accounts</h2><p class="panel-subtitle">Payables, supplier payments, and individual account histories.</p></div></div><div class="accounting-account-grid">${renderAccounts('Supplier', state.suppliers)}</div></section>
  `;
}

const reportColors = ['#087f9d', '#ff8c42', '#8b5cf6', '#20a779', '#e34f7a', '#e8b323', '#3b82f6', '#17b8a6'];

function reportDateRange(period = reportPeriod) {
  const end = today(), cursor = new Date(`${end}T12:00:00Z`);
  let startDate, endDate, label;
  if (period === 'weekly') {
    const mondayOffset = (cursor.getUTCDay() + 6) % 7;
    startDate = new Date(cursor); startDate.setUTCDate(cursor.getUTCDate() - mondayOffset);
    endDate = new Date(startDate); endDate.setUTCDate(startDate.getUTCDate() + 6);
    label = 'Weekly report';
  } else if (period === 'annual') {
    startDate = new Date(Date.UTC(cursor.getUTCFullYear(), 0, 1, 12)); endDate = new Date(Date.UTC(cursor.getUTCFullYear(), 11, 31, 12));
    label = `Annual report · ${cursor.getUTCFullYear()}`;
  } else {
    startDate = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), 1, 12)); endDate = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0, 12));
    label = 'Monthly report';
  }
  const iso = date => date.toISOString().slice(0, 10);
  return { start: iso(startDate), end: iso(endDate), label };
}

function reportPeriodData() {
  const range = reportDateRange();
  const sales = state.sales.filter(sale => sale.date >= range.start && sale.date <= range.end);
  const purchases = state.purchases.filter(purchase => purchase.date >= range.start && purchase.date <= range.end);
  const expenses = (state.expenses || []).filter(ex => ex && ex.date >= range.start && ex.date <= range.end);
  const salesTotal = sales.reduce((sum, sale) => sum + (Number(sale.total) || 0), 0);
  const purchaseTotal = purchases.reduce((sum, purchase) => sum + (Number(purchase.total) || 0), 0);
  const expensesTotal = expenses.reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
  const expensesPaid = (state.expenses || [])
    .filter(ex => ex && ex.paid && (ex.paymentDate || ex.date) >= range.start && (ex.paymentDate || ex.date) <= range.end)
    .reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
  const paymentSources = new Set(['account-payment', 'order-payment', 'sales-payment', 'purchase-payment']);
  const periodPayments = state.entries.filter(entry => paymentSources.has(entry.sourceType) && entry.date >= range.start && entry.date <= range.end);
  const customerReceipts = periodPayments.filter(entry => entry.partyType === 'Customer' && entry.type === 'Credit');
  const supplierPayments = periodPayments.filter(entry => entry.partyType === 'Supplier' && entry.type === 'Debit');
  const collected = customerReceipts.length
    ? customerReceipts.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)
    : sales.reduce((sum, sale) => sum + (Number.isFinite(Number(sale.paid)) ? Number(sale.paid) : ((sale.status === 'Paid' || sale.status === 'Fully paid') ? Number(sale.total) || 0 : 0)), 0);
  const supplierPaid = supplierPayments.length
    ? supplierPayments.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0)
    : purchases.reduce((sum, purchase) => sum + (Number(purchase.paid) || 0), 0);
  const hasTransactionHistory = state.sales.length > 0 || state.purchases.length > 0 || (state.expenses || []).length > 0;
  const netCollected = hasTransactionHistory ? collected - supplierPaid - expensesPaid : 0;
  let cogsTotal = 0;
  for (const sale of sales) {
    for (const item of sale.items || []) {
      const prod = state.products.find(p => p.id === item.productId);
      const unitCost = (item.unitCost !== undefined && Number.isFinite(Number(item.unitCost)))
        ? Number(item.unitCost)
        : (Number(prod?.cost) || 0);
      cogsTotal += (Number(item.qty) || 0) * unitCost;
    }
  }
  const grossProfit = salesTotal - cogsTotal;
  const netProfit = grossProfit - expensesTotal;
  return { ...range, sales, purchases, expenses, salesTotal, purchaseTotal, expensesTotal, expensesPaid, collected, supplierPaid, netCollected, cogsTotal, grossProfit, netProfit };
}

function reportBuckets(data) {
  if (reportPeriod === 'weekly') {
    const start = new Date(`${data.start}T12:00:00Z`);
    return Array.from({ length: 7 }, (_, index) => { const date = new Date(start); date.setUTCDate(start.getUTCDate() + index); return { key: date.toISOString().slice(0, 10), label: new Intl.DateTimeFormat('en-TZ', { weekday: 'short', timeZone: 'Africa/Dar_es_Salaam' }).format(date) } });
  }
  if (reportPeriod === 'annual') return Array.from({ length: 12 }, (_, month) => ({ key: String(month + 1).padStart(2, '0'), label: new Intl.DateTimeFormat('en-TZ', { month: 'short', timeZone: 'Africa/Dar_es_Salaam' }).format(new Date(Date.UTC(2025, month, 15, 12))) }));
  return Array.from({ length: 5 }, (_, week) => ({ key: String(week), label: `Week ${week + 1}` }));
}

function renderFinancialBarChart(data) {
  const buckets = reportBuckets(data), values = buckets.map(bucket => {
    const getIndex = date => reportPeriod === 'weekly' ? date : reportPeriod === 'annual' ? date.slice(5, 7) : String(Math.floor((Number(date.slice(8, 10)) - 1) / 7));
    return { ...bucket, sales: data.sales.filter(sale => getIndex(sale.date) === bucket.key).reduce((sum, sale) => sum + (Number(sale.total) || 0), 0), purchases: data.purchases.filter(purchase => getIndex(purchase.date) === bucket.key).reduce((sum, purchase) => sum + (Number(purchase.total) || 0), 0) };
  });
  const max = Math.max(1, ...values.flatMap(item => [item.sales, item.purchases]));
  const ceiling = Math.ceil(max / 1000) * 1000 || 1000, plotTop = 22, plotBottom = 204, plotHeight = plotBottom - plotTop, left = 58, width = 650, gap = width / values.length, barWidth = Math.min(22, gap * .27);
  const guides = [0, .25, .5, .75, 1].map(f => { const y = plotBottom - plotHeight * f; return `<line x1="${left}" y1="${y}" x2="${left + width}" y2="${y}" class="report-gridline"/><text x="${left - 8}" y="${y + 4}" text-anchor="end" class="report-axis-label">${Math.round(ceiling * f / 1000)}k</text>` }).join('');
  const bars = values.map((item, index) => { const center = left + gap * index + gap / 2, salesHeight = item.sales / max * plotHeight, purchaseHeight = item.purchases / max * plotHeight; return `<rect x="${center - barWidth - 2}" y="${plotBottom - salesHeight}" width="${barWidth}" height="${Math.max(item.sales ? 2 : 0, salesHeight)}" rx="4" fill="#087f9d"><title>${esc(item.label)} sales · ${money(item.sales)}</title></rect><rect x="${center + 2}" y="${plotBottom - purchaseHeight}" width="${barWidth}" height="${Math.max(item.purchases ? 2 : 0, purchaseHeight)}" rx="4" fill="#ff8c42"><title>${esc(item.label)} purchases · ${money(item.purchases)}</title></rect><text x="${center}" y="228" text-anchor="middle" class="report-axis-label">${esc(item.label)}</text>` }).join('');
  return `<div class="report-chart-scroll"><svg class="financial-bar-chart" viewBox="0 0 740 245" role="img" aria-label="Sales and purchases comparison">${guides}${bars}</svg></div>`;
}

function reportPieCard(title, subtitle, entries, centerLabel) {
  const sorted = entries.filter(([, amount]) => Number(amount) > 0).sort((a, b) => b[1] - a[1]);
  const shown = sorted.slice(0, 6), other = sorted.slice(6).reduce((sum, item) => sum + item[1], 0);
  if (other > 0) shown.push(['Other', other]);
  const total = shown.reduce((sum, item) => sum + item[1], 0);
  let angle = 0;
  const stops = shown.map(([name, amount], index) => { const start = angle; angle += amount / Math.max(total, 1) * 100; return `${reportColors[index % reportColors.length]} ${start}% ${angle}%` }).join(',');
  const legend = shown.map(([name, amount], index) => `<div class="report-pie-legend-item"><i style="--slice-color:${reportColors[index % reportColors.length]}"></i><span>${esc(name)}</span><strong>${money(amount)}</strong></div>`).join('') || '<div class="muted">No transactions in this period</div>';
  const compactTotal = new Intl.NumberFormat('en-TZ', { notation: 'compact', maximumFractionDigits: 1 }).format(total);
  return `<article class="report-pie-card"><div><h3>${esc(title)}</h3><p>${esc(subtitle)}</p></div><div class="report-pie-layout"><div class="report-pie" style="background:conic-gradient(${stops || '#e7edf0 0 100%'})"><div><strong>${esc(compactTotal)}</strong><small>${esc(centerLabel)}</small></div></div><div class="report-pie-legend">${legend}</div></div></article>`;
}

function viewStocktakeSession(sessionId) {
  const st = (state.stocktakes || []).find(s => s.id === sessionId);
  if (!st) { toast('Stock take worksheet record not found'); return; }

  const items = st.items || [];
  const isRevoked = st.status === 'Revoked';
  const isAdmin = isWorkspaceAdministrator();

  const modalContent = `
    <div style="margin-bottom:16px">
      ${isRevoked ? `
        <div style="margin-bottom:12px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:10px 14px;border-radius:6px;font-size:12px">
          ⚠️ <strong>REVOKED:</strong> This stock take was revoked by an Administrator${st.revokedAt ? ` on ${dateLabel(st.revokedAt.slice(0, 10))}` : ''}. Its stock adjustments were reversed back to their initial balances.
        </div>
      ` : ''}
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:gap:8px">
        <div>
          <h2 style="margin:0 0 4px;font-size:18px">Stock Take Worksheet · ${esc(st.id)}</h2>
          <p class="muted" style="margin:0;font-size:12px">
            Audited on <strong>${dateLabel(st.dateStr || st.date?.slice(0, 10))}</strong> at ${st.date ? new Date(st.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''} · Auditor: <strong>${esc(st.user || 'Administrator')}</strong>
          </p>
          <p style="margin:4px 0 0;font-size:12px"><strong>Reason:</strong> ${esc(st.reason || 'Physical count')}</p>
          ${st.editedAt ? `<p style="margin:2px 0 0;font-size:11px;color:var(--muted)">✎ Last corrected on ${dateLabel(st.editedAt.slice(0, 10))} by ${esc(st.editedBy || 'Administrator')}</p>` : ''}
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          ${isRevoked ? `<span class="stocktake-diff-pill shortage">REVOKED</span>` : `<span class="stocktake-diff-pill match">ACTIVE</span>`}
          <span class="stocktake-diff-pill match">${st.matchedCount || 0} Match</span>
          <span class="stocktake-diff-pill shortage">${st.shortageCount || 0} Shortage</span>
          <span class="stocktake-diff-pill surplus">${st.surplusCount || 0} Surplus</span>
        </div>
      </div>
    </div>

    <div class="summary-strip" style="margin-bottom:16px">
      <div class="summary-mini"><small>Products Audited</small><strong>${items.length}</strong></div>
      <div class="summary-mini"><small>Net Quantity Delta</small><strong>${st.netQtyDelta > 0 ? `+${st.netQtyDelta}` : st.netQtyDelta} units</strong></div>
      <div class="summary-mini"><small>Net Cost Impact</small><strong>${money(st.netValueDelta || 0)}</strong></div>
    </div>

    <div class="table-scroll" style="max-height:360px">
      <table class="data-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th>Before Stock</th>
            <th>Counted Stock</th>
            <th>Variance</th>
            <th>Cost Impact</th>
            <th>Expiry Date</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => {
    const delta = Number(item.delta || 0);
    const sign = delta > 0 ? `+${delta}` : `${delta}`;
    const deltaClass = delta === 0 ? 'stocktake-diff-pill match' : delta > 0 ? 'stocktake-diff-pill surplus' : 'stocktake-diff-pill shortage';
    return `
              <tr>
                <td><strong>${esc(item.productName)}</strong></td>
                <td><small>${esc(item.sku || '—')}</small></td>
                <td>${item.beforeStock}</td>
                <td><strong>${item.countedStock}</strong></td>
                <td><span class="${deltaClass}">${sign}</span></td>
                <td>${item.costImpact ? money(item.costImpact) : '—'}</td>
                <td>${item.expiryDate ? `<small>${esc(item.expiryDate)}</small>` : '<span class="muted">—</span>'}</td>
              </tr>
            `;
  }).join('')}
        </tbody>
      </table>
    </div>

    <div class="modal-actions" style="margin-top:16px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="button" onclick="window.print()">🖨 Print Worksheet</button>
        ${isAdmin && !isRevoked ? `<button type="button" class="button" data-action="edit-stocktake-session" data-id="${esc(st.id)}">✎ Edit counts</button>` : ''}
        ${isAdmin && !isRevoked ? `<button type="button" class="button danger-action" data-action="revoke-stocktake-session" data-id="${esc(st.id)}" style="color:#ef4444">↺ Revoke &amp; Revert Stock</button>` : ''}
        ${isAdmin ? `<button type="button" class="button danger-action" data-action="delete-stocktake-session" data-id="${esc(st.id)}" style="color:#dc2626">🗑 Delete session</button>` : ''}
      </div>
      <button type="button" class="button primary" onclick="document.getElementById('app-modal')?.close()">Close</button>
    </div>
  `;

  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (modal && form) {
    form.innerHTML = modalContent;
    delete form.dataset.dialogKind;
    if (typeof window.TideTableTools?.enhanceAll === 'function') {
      window.TideTableTools.enhanceAll(form);
    }
    modal.showModal();
  }
}

function openEditStocktakeModal(sessionId) {
  if (!isWorkspaceAdministrator()) {
    toast('Administrator privileges required');
    return;
  }
  const st = (state.stocktakes || []).find(s => s.id === sessionId);
  if (!st) { toast('Stock take record not found'); return; }
  if (st.status === 'Revoked') { toast('Revoked stock takes cannot be edited'); return; }

  const items = st.items || [];
  const modalContent = `
    <input type="hidden" name="dialog-kind" value="save-edit-stocktake">
    <div style="margin-bottom:14px">
      <h2 style="margin:0 0 4px;font-size:18px">Edit Stock Take Session · ${esc(st.id)}</h2>
      <p class="panel-subtitle" style="margin:0;font-size:12px">Correct counted physical quantities or reasons. Changing quantities will update the current stock accordingly.</p>
    </div>

    <div style="margin-bottom:12px">
      <label class="field-label" style="font-size:12px;font-weight:700">Reason / Reference note:
        <input id="st-edit-reason" name="st-edit-reason" value="${esc(st.reason || '')}" class="text-control" style="margin-top:4px;width:100%" required>
      </label>
    </div>

    <div class="table-scroll" style="max-height:360px">
      <table class="data-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>SKU</th>
            <th>Initial Stock</th>
            <th>Counted Physical Stock</th>
            <th>Expiry Date</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td><strong>${esc(item.productName)}</strong></td>
              <td><small>${esc(item.sku || '—')}</small></td>
              <td>${item.beforeStock}</td>
              <td style="width:140px">
                <input type="number" min="0" step="1" class="text-control st-edit-count" data-product-id="${esc(item.productId)}" value="${item.countedStock}" style="width:100px;font-weight:700;padding:4px 8px" required>
              </td>
              <td style="width:160px">
                <input type="date" class="text-control st-edit-exp" data-product-id="${esc(item.productId)}" value="${esc(item.expiryDate || '')}" style="width:140px;padding:4px 8px">
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="modal-actions" style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px">
      <button type="button" class="button" onclick="document.getElementById('app-modal')?.close()">Cancel</button>
      <button type="submit" class="button primary">Save Corrections</button>
    </div>
  `;

  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (modal && form) {
    form.innerHTML = modalContent;
    form.dataset.dialogKind = 'save-edit-stocktake';
    form.dataset.recordId = st.id;
    modal.showModal();
  }
}

function openEditStockMovementModal(movementId) {
  if (!isWorkspaceAdministrator()) {
    toast('Administrator privileges required');
    return;
  }
  const m = (state.stockMovements || []).find(item => item.id === movementId);
  if (!m) { toast('Stock movement record not found'); return; }
  if (m.status === 'Revoked') { toast('Revoked adjustments cannot be edited'); return; }

  const modalContent = `
    <input type="hidden" name="dialog-kind" value="save-edit-stock-movement">
    <div style="margin-bottom:14px">
      <h2 style="margin:0 0 4px;font-size:18px">Edit Stock Adjustment · ${esc(m.id)}</h2>
      <p class="panel-subtitle" style="margin:0;font-size:12px">Correct the quantity change or memo. Adjusting the delta will apply the difference to the product's on-hand stock.</p>
    </div>

    <div class="form-grid">
      <div class="field full">
        <label>Product</label>
        <input class="text-control" value="${esc(m.product || m.productId)} (${esc(m.productId || '')})" readonly disabled>
      </div>
      <div class="field">
        <label>Stock before adjustment</label>
        <input class="text-control" value="${m.before !== undefined ? m.before : '—'}" readonly disabled>
      </div>
      <div class="field">
        <label for="edit-movement-delta">Quantity delta (+ or −)</label>
        <input type="number" id="edit-movement-delta" name="edit-movement-delta" value="${m.delta || 0}" class="text-control" required>
      </div>
      <div class="field full">
        <label for="edit-movement-reason">Reason / Memo</label>
        <input type="text" id="edit-movement-reason" name="edit-movement-reason" value="${esc(m.reason || '')}" class="text-control" required>
      </div>
    </div>

    <div class="modal-actions" style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px">
      <button type="button" class="button" onclick="document.getElementById('app-modal')?.close()">Cancel</button>
      <button type="submit" class="button primary">Save Adjustment</button>
    </div>
  `;

  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (modal && form) {
    form.innerHTML = modalContent;
    form.dataset.dialogKind = 'save-edit-stock-movement';
    form.dataset.recordId = m.id;
    modal.showModal();
  }
}

function viewProductSalesHistory(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) { toast('Product not found'); return; }

  const allOrders = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.orders || []);
  const validOrders = allOrders.filter(o => o.status !== 'Draft' && o.status !== 'Cancelled');

  const lines = [];
  for (const order of validOrders) {
    const match = (order.items || []).find(line => line.productId === product.id || line.product === product.name);
    if (match) {
      lines.push({
        orderId: order.id,
        date: order.date,
        customer: order.customer,
        qty: Number(match.qty || 0),
        unitPrice: Number(match.unitPrice || product.price || 0),
        total: Number(match.qty || 0) * Number(match.unitPrice || product.price || 0),
        source: order.source || 'Order',
        paymentStatus: typeof orderPaymentStatus === 'function' ? orderPaymentStatus(order) : 'Paid',
        orderStatus: order.status
      });
    }
  }

  const totalUnits = lines.reduce((sum, l) => sum + l.qty, 0);
  const totalRev = lines.reduce((sum, l) => sum + l.total, 0);

  const modalContent = `
    <div style="margin-bottom:16px">
      <h2 style="margin:0 0 4px;font-size:18px">Sales History: ${esc(product.name)}</h2>
      <p class="muted" style="margin:0;font-size:12px">
        SKU: <strong>${esc(product.sku || product.id)}</strong> · Category: <strong>${esc(product.category || 'General')}</strong> · Current In-Stock: <strong>${product.stock} units</strong>
      </p>
    </div>

    <div class="summary-strip" style="margin-bottom:16px">
      <div class="summary-mini"><small>Total Units Sold</small><strong>${totalUnits.toLocaleString()} units</strong></div>
      <div class="summary-mini"><small>Total Revenue</small><strong>${money(totalRev)}</strong></div>
      <div class="summary-mini"><small>Orders Count</small><strong>${lines.length} orders</strong></div>
    </div>

    <div class="table-scroll" style="max-height:360px">
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Order Ref</th>
            <th>Customer</th>
            <th>Quantity</th>
            <th>Unit Price</th>
            <th>Line Total</th>
            <th>Payment Status</th>
          </tr>
        </thead>
        <tbody>
          ${lines.length ? lines.map(line => `
            <tr>
              <td><strong>${dateLabel(line.date)}</strong></td>
              <td><strong>${esc(line.orderId)}</strong><br><small class="muted">${esc(line.source)}</small></td>
              <td>${esc(line.customer)}</td>
              <td><strong>${line.qty}</strong></td>
              <td>${money(line.unitPrice)}</td>
              <td><strong>${money(line.total)}</strong></td>
              <td><span class="status-pill status-ready">${esc(line.paymentStatus)}</span></td>
            </tr>
          `).join('') : emptyRow(7, 'No sales orders found for this product.')}
        </tbody>
      </table>
    </div>

    <div class="modal-actions" style="margin-top:16px;display:flex;justify-content:flex-end">
      <button type="button" class="button primary" onclick="document.getElementById('app-modal')?.close()">Close</button>
    </div>
  `;

  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (modal && form) {
    form.innerHTML = modalContent;
    delete form.dataset.dialogKind;
    if (typeof window.TideTableTools?.enhanceAll === 'function') {
      window.TideTableTools.enhanceAll(form);
    }
    modal.showModal();
  }
}

function viewProductPurchaseHistory(productId) {
  const product = state.products.find(p => p.id === productId);
  if (!product) { toast('Product not found'); return; }

  const purchases = (state.purchases || []).filter(p => p.status !== 'Draft' && p.status !== 'Cancelled');
  const lines = [];

  for (const po of purchases) {
    const match = (po.lines || po.items || []).find(l => l.productId === product.id || l.product === product.name);
    if (match) {
      lines.push({
        poId: po.id,
        date: po.date,
        supplier: po.supplier,
        qty: Number(match.qty || 0),
        unitCost: Number(match.unitCost || product.cost || 0),
        total: Number(match.qty || 0) * Number(match.unitCost || product.cost || 0),
        status: po.status
      });
    }
  }

  const totalUnits = lines.reduce((sum, l) => sum + l.qty, 0);
  const totalSpend = lines.reduce((sum, l) => sum + l.total, 0);

  const modalContent = `
    <div style="margin-bottom:16px">
      <h2 style="margin:0 0 4px;font-size:18px">Purchase Restock History: ${esc(product.name)}</h2>
      <p class="muted" style="margin:0;font-size:12px">
        SKU: <strong>${esc(product.sku || product.id)}</strong> · Current In-Stock: <strong>${product.stock} units</strong>
      </p>
    </div>

    <div class="summary-strip" style="margin-bottom:16px">
      <div class="summary-mini"><small>Total Units Restocked</small><strong>${totalUnits.toLocaleString()} units</strong></div>
      <div class="summary-mini"><small>Total Spend</small><strong>${money(totalSpend)}</strong></div>
      <div class="summary-mini"><small>Restock Orders</small><strong>${lines.length}</strong></div>
    </div>

    <div class="table-scroll" style="max-height:360px">
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>PO Number</th>
            <th>Supplier</th>
            <th>Quantity Ordered</th>
            <th>Unit Cost</th>
            <th>Total Cost</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${lines.length ? lines.map(line => `
            <tr>
              <td><strong>${dateLabel(line.date)}</strong></td>
              <td><strong>${esc(line.poId)}</strong></td>
              <td><strong>${esc(line.supplier)}</strong></td>
              <td><strong>${line.qty}</strong></td>
              <td>${money(line.unitCost)}</td>
              <td><strong>${money(line.total)}</strong></td>
              <td><span class="status-pill status-ready">${esc(line.status)}</span></td>
            </tr>
          `).join('') : emptyRow(7, 'No purchase orders found for this product.')}
        </tbody>
      </table>
    </div>

    <div class="modal-actions" style="margin-top:16px;display:flex;justify-content:flex-end">
      <button type="button" class="button primary" onclick="document.getElementById('app-modal')?.close()">Close</button>
    </div>
  `;

  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (modal && form) {
    form.innerHTML = modalContent;
    delete form.dataset.dialogKind;
    if (typeof window.TideTableTools?.enhanceAll === 'function') {
      window.TideTableTools.enhanceAll(form);
    }
    modal.showModal();
  }
}

function extractPaymentMethodFromMemo(memo = '') {
  const m = String(memo).toLowerCase();
  if (m.includes('m-pesa') || m.includes('mpesa')) return 'Mobile (M-Pesa)';
  if (m.includes('tigo')) return 'Mobile (Tigo Pesa)';
  if (m.includes('airtel')) return 'Mobile (Airtel)';
  if (m.includes('mobile')) return 'Mobile money';
  if (m.includes('bank') || m.includes('transfer')) return 'Bank transfer';
  if (m.includes('cheque') || m.includes('check')) return 'Cheque';
  if (m.includes('card')) return 'Card';
  if (m.includes('cash')) return 'Cash';
  return 'Cash';
}

function collectAllPaymentRecords() {
  const records = [];
  const entries = Array.isArray(state.entries) ? state.entries : [];
  // Exclude non-cash credit/debit adjustments (returns & balance reconciliations) from cash flow totals
  const nonCashSources = new Set(['sales-return', 'purchase-return', 'reconciliation']);

  // From ledger entries (real cash/mobile/bank payments only)
  for (const e of entries) {
    if (nonCashSources.has(e.sourceType)) continue;
    if (e.sourceType === 'order-payment' || e.sourceType === 'sales-payment' || (e.partyType === 'Customer' && e.type === 'Credit' && Number(e.amount) > 0)) {
      records.push({
        id: e.id,
        date: e.date,
        direction: 'INFLOW',
        partyType: 'Customer',
        party: e.party,
        amount: Number(e.amount) || 0,
        method: extractPaymentMethodFromMemo(e.memo) || 'Cash',
        sourceType: e.sourceType || 'Customer payment',
        sourceId: e.sourceId || e.id,
        memo: e.memo || 'Customer payment received'
      });
    } else if (e.sourceType === 'purchase-payment' || (e.partyType === 'Supplier' && e.type === 'Debit' && Number(e.amount) > 0)) {
      records.push({
        id: e.id,
        date: e.date,
        direction: 'OUTFLOW',
        partyType: 'Supplier',
        party: e.party,
        amount: Number(e.amount) || 0,
        method: extractPaymentMethodFromMemo(e.memo) || 'Cash',
        sourceType: e.sourceType || 'Supplier payment',
        sourceId: e.sourceId || e.id,
        memo: e.memo || 'Payment made to supplier'
      });
    }
  }

  // Also include direct POS cash/mobile sales if not in entries
  const existingSourceIds = new Set(records.map(r => r.sourceId));
  const allOrders = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.orders || []);
  for (const o of allOrders) {
    if (o.status !== 'Draft' && o.status !== 'Cancelled' && Number(o.paid || 0) > 0 && !existingSourceIds.has(o.id) && !existingSourceIds.has(o.invoiceId)) {
      records.push({
        id: `PAY-${o.id}`,
        date: (o.date || '').slice(0, 10),
        direction: 'INFLOW',
        partyType: 'Customer',
        party: o.customer || 'Walk-in customer',
        amount: Number(o.paid || o.total || 0),
        method: orderPaymentMethodLabel(o) || 'Cash',
        sourceType: o.source === 'POS' ? 'POS sale' : 'Sales order',
        sourceId: o.id,
        memo: `Direct payment collected for ${o.id}`
      });
    }
  }

  // Also include paid operating expenses as OUTFLOW records
  for (const ex of state.expenses || []) {
    if (ex && ex.paid && Number(ex.amount) > 0) {
      records.push({
        id: ex.id,
        date: (ex.paymentDate || ex.date || '').slice(0, 10),
        direction: 'OUTFLOW',
        partyType: 'Expense',
        party: ex.forWhom || 'General Expense',
        amount: Number(ex.amount) || 0,
        method: ex.paymentMethod || 'Cash',
        sourceType: 'Operating expense',
        sourceId: ex.id,
        memo: `${ex.purpose || 'Expense'}${ex.notes ? ` · ${ex.notes}` : ''}`
      });
    }
  }

  return records.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function renderProductSalesReport() {
  const allOrders = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.orders || []);
  const validOrders = allOrders.filter(o => o.status !== 'Draft' && o.status !== 'Cancelled');

  const productStats = state.products.map(product => {
    let unitsSold = 0;
    let revenue = 0;
    let cogs = 0;
    let orderCount = 0;
    for (const order of validOrders) {
      const items = order.items || [];
      const matchLines = items.filter(line => line.productId === product.id || line.product === product.name);
      if (matchLines.length > 0) {
        orderCount++;
        for (const line of matchLines) {
          const qty = Number(line.qty || 0);
          const price = Number(line.unitPrice ?? product.price ?? 0);
          const lineCost = (line.unitCost !== undefined && Number.isFinite(Number(line.unitCost)))
            ? Number(line.unitCost)
            : Number(product.cost || 0);
          unitsSold += qty;
          revenue += qty * price;
          cogs += qty * lineCost;
        }
      }
    }
    const grossProfit = revenue - cogs;
    const margin = revenue > 0 ? ((grossProfit / revenue) * 100).toFixed(1) : '0.0';
    const avgPrice = unitsSold > 0 ? Math.round(revenue / unitsSold) : product.price;

    return {
      product,
      unitsSold,
      revenue,
      cogs,
      grossProfit,
      margin,
      avgPrice,
      orderCount
    };
  });

  const query = reportSearchQuery.toLowerCase();
  const filtered = productStats.filter(stat => {
    if (query && !`${stat.product.id} ${stat.product.name} ${stat.product.category || ''} ${stat.product.sku || ''}`.toLowerCase().includes(query)) return false;
    return true;
  });

  const totalUnits = productStats.reduce((sum, s) => sum + s.unitsSold, 0);
  const totalRevenue = productStats.reduce((sum, s) => sum + s.revenue, 0);
  const totalProfit = productStats.reduce((sum, s) => sum + s.grossProfit, 0);
  const activeSellers = productStats.filter(s => s.unitsSold > 0).length;

  return `
    <section class="summary-strip">
      <div class="summary-mini"><small>Total Units Sold</small><strong>${totalUnits.toLocaleString()} units</strong></div>
      <div class="summary-mini"><small>Total Product Revenue</small><strong>${money(totalRevenue)}</strong></div>
      <div class="summary-mini"><small>Total Gross Profit</small><strong style="color:#16a34a">${money(totalProfit)}</strong></div>
      <div class="summary-mini"><small>Products with Sales</small><strong>${activeSellers} of ${state.products.length}</strong></div>
    </section>

    <section class="table-panel">
      <div class="toolbar">
        <div class="toolbar-left">
          <label class="search-box"><input id="report-search" placeholder="Search product name, SKU, category…" value="${esc(reportSearchQuery)}"></label>
        </div>
        <span class="muted" style="font-size:11px">${filtered.length} of ${productStats.length} products</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>In Stock</th>
              <th>Units Sold</th>
              <th>Avg Sell Price</th>
              <th>Total Revenue</th>
              <th>COGS</th>
              <th>Gross Profit</th>
              <th>Margin</th>
              <th>Drilldown</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length ? filtered.map(stat => `
              <tr>
                <td><strong>${esc(stat.product.name)}</strong><br><small class="muted">SKU: ${esc(stat.product.sku || stat.product.id)}</small></td>
                <td><small>${esc(stat.product.category || 'General')}</small></td>
                <td><strong>${stat.product.stock}</strong></td>
                <td><strong style="color:${stat.unitsSold > 0 ? '#16a34a' : 'inherit'}">${stat.unitsSold.toLocaleString()}</strong></td>
                <td>${money(stat.avgPrice)}</td>
                <td><strong>${money(stat.revenue)}</strong></td>
                <td>${money(stat.cogs)}</td>
                <td><strong style="color:${stat.grossProfit >= 0 ? '#16a34a' : '#ef233c'}">${money(stat.grossProfit)}</strong></td>
                <td><span class="stocktake-diff-pill ${Number(stat.margin) >= 20 ? 'match' : Number(stat.margin) > 0 ? 'surplus' : 'shortage'}">${stat.margin}%</span></td>
                <td>
                  <button type="button" class="button small" data-action="view-product-sales-history" data-id="${esc(stat.product.id)}">
                    📋 Orders (${stat.orderCount})
                  </button>
                </td>
              </tr>
            `).join('') : emptyRow(10, 'No products found matching search.')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderProductPurchasesReport() {
  const purchases = (state.purchases || []).filter(p => p.status !== 'Draft' && p.status !== 'Cancelled');

  const productStats = state.products.map(product => {
    let unitsPurchased = 0;
    let spend = 0;
    let poCount = 0;
    const suppliers = new Set();

    for (const po of purchases) {
      const lines = po.lines || po.items || [];
      const matchLines = lines.filter(line => line.productId === product.id || line.product === product.name);
      if (matchLines.length > 0) {
        poCount++;
        if (po.supplier) suppliers.add(po.supplier);
        for (const line of matchLines) {
          const qty = Number(line.qty || 0);
          const cost = Number(line.unitCost || product.cost || 0);
          unitsPurchased += qty;
          spend += qty * cost;
        }
      }
    }
    const avgCost = unitsPurchased > 0 ? Math.round(spend / unitsPurchased) : product.cost;

    return {
      product,
      unitsPurchased,
      spend,
      poCount,
      suppliers: [...suppliers],
      avgCost
    };
  });

  const query = reportSearchQuery.toLowerCase();
  const filtered = productStats.filter(stat => {
    if (query && !`${stat.product.id} ${stat.product.name} ${stat.suppliers.join(' ')} ${stat.product.category || ''}`.toLowerCase().includes(query)) return false;
    return true;
  });

  const totalRestocked = productStats.reduce((sum, s) => sum + s.unitsPurchased, 0);
  const totalSpend = productStats.reduce((sum, s) => sum + s.spend, 0);
  const activeRestocked = productStats.filter(s => s.unitsPurchased > 0).length;

  return `
    <section class="summary-strip">
      <div class="summary-mini"><small>Total Units Restocked</small><strong>${totalRestocked.toLocaleString()} units</strong></div>
      <div class="summary-mini"><small>Total Restock Spend</small><strong>${money(totalSpend)}</strong></div>
      <div class="summary-mini"><small>Products Restocked</small><strong>${activeRestocked} of ${state.products.length}</strong></div>
      <div class="summary-mini"><small>Total Purchase Orders</small><strong>${purchases.length}</strong></div>
    </section>

    <section class="table-panel">
      <div class="toolbar">
        <div class="toolbar-left">
          <label class="search-box"><input id="report-search" placeholder="Search product name, SKU, supplier…" value="${esc(reportSearchQuery)}"></label>
        </div>
        <span class="muted" style="font-size:11px">${filtered.length} of ${productStats.length} products</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Current Stock</th>
              <th>Units Purchased</th>
              <th>Avg Purchase Cost</th>
              <th>Total Spend</th>
              <th>Suppliers</th>
              <th>Drilldown</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length ? filtered.map(stat => `
              <tr>
                <td><strong>${esc(stat.product.name)}</strong><br><small class="muted">SKU: ${esc(stat.product.sku || stat.product.id)}</small></td>
                <td><strong>${stat.product.stock}</strong></td>
                <td><strong style="color:${stat.unitsPurchased > 0 ? '#0077f6' : 'inherit'}">${stat.unitsPurchased.toLocaleString()}</strong></td>
                <td>${money(stat.avgCost)}</td>
                <td><strong>${money(stat.spend)}</strong></td>
                <td>${stat.suppliers.length ? stat.suppliers.map(s => `<span class="status-pill status-ready" style="font-size:10px">${esc(s)}</span>`).join(' ') : '<span class="muted">—</span>'}</td>
                <td>
                  <button type="button" class="button small" data-action="view-product-purchase-history" data-id="${esc(stat.product.id)}">
                    📦 Orders (${stat.poCount})
                  </button>
                </td>
              </tr>
            `).join('') : emptyRow(7, 'No products found matching search.')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderPaymentReport() {
  const records = collectAllPaymentRecords();
  const query = reportSearchQuery.toLowerCase();

  const filtered = records.filter(r => {
    if (reportPaymentDirectionFilter === 'inflow' && r.direction !== 'INFLOW') return false;
    if (reportPaymentDirectionFilter === 'outflow' && r.direction !== 'OUTFLOW') return false;
    if (reportPaymentMethodFilter && !r.method.toLowerCase().includes(reportPaymentMethodFilter.toLowerCase())) return false;
    if (query && !`${r.party} ${r.sourceId} ${r.memo} ${r.method}`.toLowerCase().includes(query)) return false;
    return true;
  });

  const totalInflows = records.filter(r => r.direction === 'INFLOW').reduce((sum, r) => sum + r.amount, 0);
  const totalOutflows = records.filter(r => r.direction === 'OUTFLOW').reduce((sum, r) => sum + r.amount, 0);
  const netCash = totalInflows - totalOutflows;

  return `
    <section class="summary-strip">
      <div class="summary-mini"><small>Total Inflows (Received from Customers)</small><strong style="color:#16a34a">${money(totalInflows)}</strong></div>
      <div class="summary-mini"><small>Total Outflows (Suppliers &amp; Expenses)</small><strong style="color:#ef233c">${money(totalOutflows)}</strong></div>
      <div class="summary-mini"><small>Net Cash Movement</small><strong style="color:${netCash >= 0 ? '#16a34a' : '#ef233c'}">${netCash < 0 ? '− ' : ''}${money(Math.abs(netCash))}</strong></div>
      <div class="summary-mini"><small>Total Transactions</small><strong>${records.length}</strong></div>
    </section>

    <section class="table-panel">
      <div class="toolbar">
        <div class="toolbar-left">
          <label class="search-box"><input id="report-search" placeholder="Search customer, supplier, expense, reference, memo…" value="${esc(reportSearchQuery)}"></label>
        </div>
        <span class="muted" style="font-size:11px">${filtered.length} of ${records.length} payments</span>
      </div>
      ${renderCollapsibleFilterBar({
        key: 'report-payments',
        title: 'Filter payments',
        inline: true,
        activeChips: [
          reportPaymentDirectionFilter ? (reportPaymentDirectionFilter === 'inflow' ? '↓ Received' : '↑ Paid out') : '',
          reportPaymentMethodFilter ? `Method: ${reportPaymentMethodFilter}` : ''
        ],
        clearAction: 'clear-payment-report-filters',
        bodyHtml: `
          <label class="filter-label">Direction
            <select class="select-control" id="report-payment-direction">
              <option value="" ${!reportPaymentDirectionFilter ? 'selected' : ''}>All Payments (In &amp; Out)</option>
              <option value="inflow" ${reportPaymentDirectionFilter === 'inflow' ? 'selected' : ''}>↓ Received from Customers</option>
              <option value="outflow" ${reportPaymentDirectionFilter === 'outflow' ? 'selected' : ''}>↑ Paid out (Suppliers &amp; Expenses)</option>
            </select>
          </label>
          <label class="filter-label">Payment method
            <select class="select-control" id="report-payment-method">
              <option value="" ${!reportPaymentMethodFilter ? 'selected' : ''}>All Methods</option>
              <option value="cash" ${reportPaymentMethodFilter === 'cash' ? 'selected' : ''}>Cash</option>
              <option value="mobile" ${reportPaymentMethodFilter === 'mobile' ? 'selected' : ''}>Mobile Money</option>
              <option value="bank" ${reportPaymentMethodFilter === 'bank' ? 'selected' : ''}>Bank Transfer</option>
              <option value="card" ${reportPaymentMethodFilter === 'card' ? 'selected' : ''}>Card</option>
            </select>
          </label>
          ${reportPaymentDirectionFilter || reportPaymentMethodFilter ? `<button type="button" class="button small" data-action="clear-payment-report-filters">✕ Clear filters</button>` : ''}
        `
      })}
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Direction</th>
              <th>Party ("Made to" / "Received from")</th>
              <th>Amount</th>
              <th>Payment Method</th>
              <th>Reference / Source</th>
              <th>Memo / Notes</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length ? filtered.map(r => {
    const isInflow = r.direction === 'INFLOW';
    return `
                <tr>
                  <td><strong>${dateLabel(r.date)}</strong></td>
                  <td>
                    <span class="stocktake-diff-pill ${isInflow ? 'match' : 'shortage'}">
                      ${isInflow ? '↓ Received' : '↑ Paid out'}
                    </span>
                  </td>
                  <td>
                    <strong>${esc(r.party)}</strong>
                    <br><small class="muted">${isInflow ? 'Customer (Received from)' : r.partyType === 'Expense' ? 'Operating Expense (Paid out)' : 'Supplier (Paid to)'}</small>
                  </td>
                  <td>
                    <strong style="color:${isInflow ? '#16a34a' : '#ef233c'}">
                      ${isInflow ? '+' : '−'} ${money(r.amount)}
                    </strong>
                  </td>
                  <td><span class="status-pill status-ready">${esc(r.method)}</span></td>
                  <td><strong>${esc(r.sourceId)}</strong><br><small class="muted">${esc(r.sourceType)}</small></td>
                  <td><small>${esc(r.memo)}</small></td>
                </tr>
              `;
  }).join('') : emptyRow(7, 'No payment records found matching criteria.')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderWholesaleReport() {
  const customers = (state.customers || []).filter(c => c.status !== 'Inactive');
  const suppliers = (state.suppliers || []).filter(s => s.status !== 'Inactive');
  const agingTotals = { d0_30: 0, d31_60: 0, d61_90: 0, d90_plus: 0 };
  const custProfiles = customers.map(c => {
    const prof = getCustomerCreditProfile(c);
    agingTotals.d0_30 += prof.aging.d0_30;
    agingTotals.d31_60 += prof.aging.d31_60;
    agingTotals.d61_90 += prof.aging.d61_90;
    agingTotals.d90_plus += prof.aging.d90_plus;
    return { customer: c, prof };
  }).sort((a, b) => b.prof.overdueAmount - a.prof.overdueAmount || b.prof.outstanding - a.prof.outstanding);

  const custRows = custProfiles.map(({ customer, prof }) => `
    <tr>
      <td><strong>${esc(customer.name)}</strong><small>${esc(customer.terms || 'Due on receipt')}</small></td>
      <td><span class="credit-rating-pill ${creditRatingClass(prof.rating)}">${esc(prof.rating)}</span></td>
      <td>${prof.limit > 0 ? money(prof.limit) : '—'}</td>
      <td><strong>${money(prof.outstanding)}</strong>${prof.limit > 0 ? `<small style="display:block">${prof.utilization}% of limit</small>` : ''}</td>
      <td>${prof.overdueAmount > 0 ? `<strong style="color:#dc2626">${money(prof.overdueAmount)}</strong><small style="display:block">${prof.maxOverdueDays}d past terms</small>` : '<span class="muted">None</span>'}</td>
      <td>${prof.outstanding > 0 ? `<button type="button" class="button small" data-action="record-payment" data-party-type="Customer" data-party-name="${esc(customer.name)}">Add payment</button>` : '<span class="status-pill paid">Clear</span>'}</td>
    </tr>
  `).join('') || emptyRow(6, 'No customers recorded yet');

  const supRows = suppliers.map(s => {
    const a = getSupplierAssessment(s);
    return `
      <tr>
        <td><strong>${esc(s.name)}</strong><small>${esc(s.phone || s.email || s.id)}</small></td>
        <td><span class="credit-rating-pill ${supplierRatingClass(a.rating)}">${esc(a.rating)}</span></td>
        <td>${a.orderCount} POs · ${a.grnCount} GRNs</td>
        <td><strong>${money(a.totalSpend)}</strong></td>
        <td><strong>${money(a.openPayable)}</strong></td>
        <td>${a.fulfillmentPct !== null ? `<strong>${a.fulfillmentPct}%</strong>` : '<span class="muted">—</span>'}${a.issueCount > 0 ? ` <small style="color:#dc2626">(${a.issueCount} issue${a.issueCount > 1 ? 's' : ''})</small>` : ''}</td>
      </tr>
    `;
  }).join('') || emptyRow(6, 'No suppliers recorded yet');

  const grnRows = (state.grns || []).slice(0, 20).map(g => `
    <tr>
      <td><strong>${esc(g.id)}</strong></td>
      <td>${esc(g.purchaseId)}</td>
      <td>${esc(g.supplier)}</td>
      <td>${dateLabel(g.date)}</td>
      <td>${(g.lines || []).reduce((s, l) => s + (Number(l.receivedQty) || 0), 0)} units</td>
      <td><strong>${money(g.totalValue || 0)}</strong></td>
      <td><button type="button" class="button small" data-action="print-grn" data-id="${esc(g.id)}">🖨 Print GRN</button></td>
    </tr>
  `).join('') || emptyRow(7, 'No Goods Received Notes recorded yet');

  return `
    <section class="summary-strip">
      <div class="summary-mini"><small>0–30 Days Due</small><strong>${money(agingTotals.d0_30)}</strong></div>
      <div class="summary-mini ${agingTotals.d31_60 > 0 ? 'summary-warning' : ''}"><small>31–60 Days</small><strong>${money(agingTotals.d31_60)}</strong></div>
      <div class="summary-mini ${agingTotals.d61_90 > 0 ? 'summary-warning' : ''}"><small>61–90 Days</small><strong>${money(agingTotals.d61_90)}</strong></div>
      <div class="summary-mini ${agingTotals.d90_plus > 0 ? 'summary-warning' : ''}"><small>90+ Days Overdue</small><strong>${money(agingTotals.d90_plus)}</strong></div>
    </section>
    <section class="table-panel">
      <div class="table-heading"><div><h2>Customer Credit &amp; Debt Assessment</h2><p class="panel-subtitle">Automated credit ratings, credit limit usage, and overdue balances.</p></div></div>
      <div class="table-scroll"><table class="data-table"><thead><tr><th>Customer</th><th>Rating</th><th>Credit Limit</th><th>Outstanding</th><th>Overdue</th><th>Action</th></tr></thead><tbody>${custRows}</tbody></table></div>
    </section>
    <section class="table-panel" style="margin-top:16px">
      <div class="table-heading"><div><h2>Supplier Performance Scorecard</h2><p class="panel-subtitle">Assessment by fulfillment accuracy (GRN), spend, payables, and quality issues.</p></div></div>
      <div class="table-scroll"><table class="data-table"><thead><tr><th>Supplier</th><th>Rating</th><th>Volume</th><th>Total Spend</th><th>Open Payable</th><th>Fulfillment</th></tr></thead><tbody>${supRows}</tbody></table></div>
    </section>
    <section class="table-panel" style="margin-top:16px">
      <div class="table-heading"><div><h2>Goods Received Notes (GRN) Register</h2><p class="panel-subtitle">Verified stock receipts linked to supplier purchase orders.</p></div></div>
      <div class="table-scroll"><table class="data-table"><thead><tr><th>GRN #</th><th>PO #</th><th>Supplier</th><th>Date</th><th>Received Qty</th><th>Value</th><th>Document</th></tr></thead><tbody>${grnRows}</tbody></table></div>
    </section>
  `;
}

// =========================================================================
// Bank Reconciliation: Daily Log (Wholesale/Hybrid) + Per-Order Deposit (Retail/Hybrid)
// =========================================================================
function shouldShowBankDeposits() {
  return getEffectiveBusinessMode() !== 'retail';
}

function shouldShowOrderBankDeposit() {
  return getEffectiveBusinessMode() !== 'wholesale';
}

function recordedSalesForDate(dateStr) {
  const target = String(dateStr || '').slice(0, 10);
  if (!target) return { total: 0, count: 0 };
  const matches = allFinalizedSales().filter(r => String(r.date || '').slice(0, 10) === target);
  return {
    total: matches.reduce((s, r) => s + (Number(r.total) || 0), 0),
    count: matches.length
  };
}

function bankDepositTotalForDate(dateStr, excludeId = '') {
  const target = String(dateStr || '').slice(0, 10);
  if (!target) return 0;
  const dailyTotal = (state.bankDeposits || [])
    .filter(d => d && d.id !== excludeId && String(d.date || '').slice(0, 10) === target)
    .reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const orderTotal = allFinalizedSales()
    .filter(r => r && String(r.date || '').slice(0, 10) === target && r.bankDeposited !== undefined && r.bankDeposited !== null)
    .reduce((s, r) => s + (Number(r.bankDeposited) || 0), 0);
  return dailyTotal + orderTotal;
}

function buildBankDepositComparisonRows(start = '', end = '') {
  const byDate = new Map();
  const inWin = (d) => (!start || d >= start) && (!end || d <= end);
  const ensure = (dateKey) => {
    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, { date: dateKey, orderCount: 0, recordedSales: 0, dailyBanked: 0, orderBanked: 0, orderDepositsCount: 0, banked: 0, deposits: [] });
    }
    return byDate.get(dateKey);
  };

  for (const r of allFinalizedSales()) {
    const dk = String(r.date || '').slice(0, 10);
    if (!dk || !inWin(dk)) continue;
    const row = ensure(dk);
    row.orderCount += 1;
    row.recordedSales += Number(r.total) || 0;
    if (r.bankDeposited !== undefined && r.bankDeposited !== null) {
      const bAmt = Number(r.bankDeposited) || 0;
      row.orderBanked += bAmt;
      row.orderDepositsCount += 1;
      row.banked += bAmt;
    }
  }
  for (const dep of (state.bankDeposits || [])) {
    if (!dep) continue;
    const dk = String(dep.date || '').slice(0, 10);
    if (!dk || !inWin(dk)) continue;
    const row = ensure(dk);
    const dAmt = Number(dep.amount) || 0;
    row.dailyBanked += dAmt;
    row.banked += dAmt;
    row.deposits.push(dep);
  }

  return [...byDate.values()]
    .map(r => ({ ...r, hasAnyLog: r.deposits.length > 0 || r.orderDepositsCount > 0, difference: r.banked - r.recordedSales }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

function renderBankDiffPill(row) {
  if (!row.hasAnyLog && !row.deposits.length && !row.orderDepositsCount && row.banked === 0) {
    return '<span class="bank-diff-pill is-pending">Not logged</span>';
  }
  if (row.difference > 0) {
    return `<span class="bank-diff-pill is-excess" title="Amount sent to bank exceeds recorded sales — possible unrecorded sales">+${money(row.difference)} unrecorded excess</span>`;
  }
  if (row.difference < 0) {
    return `<span class="bank-diff-pill is-short" title="Less than recorded sales was sent to bank">−${money(Math.abs(row.difference))} short</span>`;
  }
  return '<span class="bank-diff-pill is-balanced">✓ Balanced</span>';
}

function renderBankDepositPreviewHtml(dateStr, amountVal, excludeId = '') {
  const safeDate = String(dateStr || today()).slice(0, 10);
  const rec = recordedSalesForDate(safeDate);
  const prevBanked = bankDepositTotalForDate(safeDate, excludeId);
  const entering = Math.max(0, Number(amountVal) || 0);
  const totalBanked = prevBanked + entering;
  const diff = totalBanked - rec.total;
  const cls = diff > 0 ? 'is-excess' : diff < 0 ? 'is-short' : 'is-balanced';
  const note = diff > 0
    ? `<strong>+${money(diff)}</strong> above recorded sales (likely unrecorded sales)`
    : diff < 0
      ? `<strong>−${money(Math.abs(diff))}</strong> below recorded sales`
      : '<strong>Matches</strong> recorded sales exactly';
  return `
    <div class="bank-preview-grid">
      <div><small>Recorded sales (${rec.count})</small><strong class="font-mono">${money(rec.total)}</strong></div>
      <div><small>Already logged</small><strong class="font-mono">${money(prevBanked)}</strong></div>
      <div><small>New banked total</small><strong class="font-mono">${money(totalBanked)}</strong></div>
    </div>
    <div class="bank-preview-diff ${cls}">Difference (Banked − Sales): ${note}</div>
  `;
}

function openBankDepositDialog({ date = '', existingId = '' } = {}) {
  const existing = existingId ? (state.bankDeposits || []).find(d => d.id === existingId) : null;
  const targetDate = existing ? String(existing.date || today()).slice(0, 10) : (String(date || today()).slice(0, 10));
  const initialAmount = existing ? Number(existing.amount || 0) : '';
  const dayDeposits = (state.bankDeposits || []).filter(d => String(d.date || '').slice(0, 10) === targetDate && d.id !== existingId);

  const dayListHtml = dayDeposits.length ? `
    <div class="bank-entries-mini">
      <small style="font-weight:700;color:var(--muted)">Existing entries for ${dateLabel(targetDate)}</small>
      ${dayDeposits.map(d => `
        <div class="bank-entry-mini-row">
          <span><strong class="font-mono">${money(d.amount)}</strong>${d.note ? ` · ${esc(d.note)}` : ''}${d.createdBy ? ` <small class="muted">(${esc(d.createdBy)})</small>` : ''}</span>
          <div style="display:flex;gap:4px">
            <button type="button" class="button small" data-action="edit-bank-deposit" data-id="${esc(d.id)}">Edit</button>
            ${canPerformAction('delete-bank-deposit') ? `<button type="button" class="button small danger-action" data-action="delete-bank-deposit" data-id="${esc(d.id)}">×</button>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  ` : '';

  const content = `
    <div class="form-grid">
      ${inputField('bank-deposit-date', 'Sales Date', '', 'date', true, targetDate)}
      ${inputField('bank-deposit-amount', 'Amount Sent to Bank (TSh)', 'e.g. 250000', 'number', true, initialAmount)}
      <div class="field full">
        <label for="bank-deposit-note">Note (Optional)</label>
        <input id="bank-deposit-note" name="bank-deposit-note" type="text" value="${esc(existing?.note || '')}" placeholder="e.g. Evening cash deposit">
      </div>
    </div>
    <div id="bank-deposit-preview" class="bank-deposit-preview" data-exclude-id="${esc(existingId)}">
      ${renderBankDepositPreviewHtml(targetDate, initialAmount, existingId)}
    </div>
    ${dayListHtml}
  `;

  openDialog(
    'save-bank-deposit',
    existing ? `Edit Bank Deposit · ${dateLabel(targetDate)}` : '🏦 Daily Amount Sent to Bank',
    'Record the daily total sent to the bank to compare against recorded POS & sales orders and spot unrecorded sales.',
    content,
    existing ? 'Update amount' : 'Save amount'
  );
  const form = document.getElementById('modal-content');
  if (form) form.dataset.recordId = existingId || '';
}

function renderSalesBankDepositSection() {
  const rows = buildBankDepositComparisonRows(salesDateFrom, salesDateTo).slice(0, 12);
  const bodyHtml = rows.map(r => {
    const firstDep = r.deposits[0];
    const actors = [...new Set(r.deposits.map(d => d.createdBy).filter(Boolean))].join(', ');
    return `
      <tr>
        <td><strong>${dateLabel(r.date)}</strong><small style="display:block;color:var(--muted)">${r.orderCount} order${r.orderCount === 1 ? '' : 's'}</small></td>
        <td><strong class="font-mono">${money(r.recordedSales)}</strong></td>
        <td><strong class="font-mono">${money(r.banked)}</strong>${r.deposits.length > 1 ? `<small style="display:block;color:var(--muted)">${r.deposits.length} entries</small>` : ''}</td>
        <td>${renderBankDiffPill(r)}</td>
        <td>${actors ? `<span class="row-actor-pill">${esc(actors)}</span>` : '<span class="muted">—</span>'}</td>
        <td>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            ${canPerformAction('record-bank-deposit') ? `<button type="button" class="button small" data-action="record-bank-deposit" data-date="${esc(r.date)}">${r.deposits.length ? '＋ / Manage' : '＋ Log amount'}</button>` : ''}
            ${firstDep && r.deposits.length === 1 && canPerformAction('edit-bank-deposit') ? `<button type="button" class="button small" data-action="edit-bank-deposit" data-id="${esc(firstDep.id)}">Edit</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('') || emptyRow(6, 'No sales or bank deposit entries yet for this range.');

  return `
    <section class="table-panel" style="margin-top:16px">
      <div class="table-heading">
        <div>
          <h2>🏦 Daily Amount Sent to Bank</h2>
          <p class="panel-subtitle">Compare actual daily bank deposits against recorded POS &amp; sales orders to catch unrecorded sales or shortfalls.</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="button small" data-action="export-bank-report">↓ Export CSV</button>
          ${canPerformAction('record-bank-deposit') ? `<button type="button" class="button small primary" data-action="record-bank-deposit" data-date="${esc(today())}">＋ Record amount</button>` : ''}
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Recorded Sales</th>
              <th>Sent to Bank</th>
              <th>Variance (Unrecorded / Short)</th>
              <th>Logged By</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
    </section>
  `;
}

function renderBankReconciliationReport() {
  const range = reportDateRange();
  const rows = buildBankDepositComparisonRows(range.start, range.end);
  const totalSales = rows.reduce((s, r) => s + r.recordedSales, 0);
  const totalBanked = rows.reduce((s, r) => s + r.banked, 0);
  const netVariance = totalBanked - totalSales;
  const excessDays = rows.filter(r => r.hasAnyLog && r.difference > 0).length;
  const shortDays = rows.filter(r => r.hasAnyLog && r.difference < 0).length;
  const unloggedDays = rows.filter(r => r.recordedSales > 0 && !r.hasAnyLog).length;

  const bodyHtml = rows.map(r => {
    const notes = [
      ...(r.orderDepositsCount ? [`${r.orderDepositsCount} order deposit${r.orderDepositsCount === 1 ? '' : 's'} (${money(r.orderBanked)})`] : []),
      ...(r.deposits.length ? [`${r.deposits.length} daily log${r.deposits.length === 1 ? '' : 's'} (${money(r.dailyBanked)})`] : []),
      ...r.deposits.map(d => d.note).filter(Boolean)
    ].join('; ');
    const actors = [...new Set(r.deposits.map(d => d.createdBy).filter(Boolean))].join(', ');
    return `
      <tr>
        <td><strong>${dateLabel(r.date)}</strong></td>
        <td>${r.orderCount}</td>
        <td><strong class="font-mono">${money(r.recordedSales)}</strong></td>
        <td><strong class="font-mono">${money(r.banked)}</strong>${(r.deposits.length + r.orderDepositsCount) > 1 ? `<small style="display:block;color:var(--muted)">${r.deposits.length + r.orderDepositsCount} entries</small>` : ''}</td>
        <td><strong class="font-mono" style="color:${r.difference > 0 ? '#b45309' : r.difference < 0 ? '#dc2626' : '#059669'}">${r.hasAnyLog ? `${r.difference > 0 ? '+' : r.difference < 0 ? '−' : ''}${money(Math.abs(r.difference))}` : '—'}</strong></td>
        <td>${renderBankDiffPill(r)}</td>
        <td><small>${esc(notes || '—')}${actors ? `<br><span class="muted">By ${esc(actors)}</span>` : ''}</small></td>
        <td>
          ${shouldShowBankDeposits() && canPerformAction('record-bank-deposit') ? `<button type="button" class="button small" data-action="record-bank-deposit" data-date="${esc(r.date)}">${r.deposits.length ? '＋ / Edit' : '＋ Add'}</button>` : '<span class="muted" style="font-size:11px">Per order</span>'}
        </td>
      </tr>
    `;
  }).join('') || emptyRow(8, 'No recorded sales or bank deposits in this reporting period.');

  return `
    <div class="report-period-toolbar">
      <div>
        <span class="report-period-label">Report period</span>
        <div class="report-period-tabs">
          ${[['weekly', 'Weekly'], ['monthly', 'Monthly'], ['annual', 'Annual']].map(([key, lbl]) => `<button type="button" class="report-period-tab ${reportPeriod === key ? 'active' : ''}" data-action="set-report-period" data-period="${key}">${lbl}</button>`).join('')}
        </div>
      </div>
      <p>${esc(range.label)} · ${dateLabel(range.start)} – ${dateLabel(range.end)}</p>
    </div>
    <section class="summary-strip">
      <div class="summary-mini"><small>Recorded sales</small><strong>${money(totalSales)}</strong></div>
      <div class="summary-mini"><small>Total sent to bank</small><strong>${money(totalBanked)}</strong></div>
      <div class="summary-mini ${netVariance !== 0 && totalBanked > 0 ? 'summary-warning' : ''}"><small>Net variance (Banked − Sales)</small><strong>${netVariance > 0 ? '+' : netVariance < 0 ? '−' : ''}${money(Math.abs(netVariance))}</strong></div>
      <div class="summary-mini"><small>Audit flags</small><strong>${excessDays} excess · ${shortDays} short · ${unloggedDays} unlogged</strong></div>
    </section>
    <section class="table-panel">
      <div class="table-heading">
        <div>
          <h2>Daily Bank Deposit vs Recorded Sales</h2>
          <p class="panel-subtitle">Days where <strong>Sent to Bank</strong> exceeds <strong>Recorded Sales</strong> highlight likely unrecorded sales.</p>
        </div>
        ${canPerformAction('record-bank-deposit') ? `<button type="button" class="button small primary" data-action="record-bank-deposit" data-date="${esc(today())}">＋ Record deposit</button>` : ''}
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Orders</th>
              <th>Recorded Sales</th>
              <th>Sent to Bank</th>
              <th>Difference</th>
              <th>Status</th>
              <th>Note / By</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
    </section>
  `;
}

function renderReports() {
  const showBankTab = true;
  const tabs = [
    { id: 'overview', icon: '📊', label: 'Financial Overview' },
    ...(showBankTab ? [{ id: 'bank-deposits', icon: '🏦', label: 'Bank Reconciliation' }] : []),
    { id: 'wholesale', icon: '🏢', label: 'Credit, Suppliers & GRN' },
    { id: 'product-sales', icon: '📦', label: 'Product Sales Report' },
    { id: 'product-purchases', icon: '🚚', label: 'Product Purchases Report' },
    { id: 'payments', icon: '💳', label: 'Payment Reports' }
  ];

  const navHtml = `
    <div class="report-nav-tabs">
      ${tabs.map(t => `
        <button type="button" class="report-nav-tab ${reportActiveTab === t.id ? 'active' : ''}" data-action="set-report-tab" data-tab="${t.id}">
          <span>${t.icon}</span> ${t.label}
        </button>
      `).join('')}
    </div>
  `;

  if (reportActiveTab === 'bank-deposits') {
    return `
      ${heading('Bank Reconciliation Report', 'Daily amount sent to the bank compared against recorded POS & sales orders to reveal unrecorded sales.', `
        <button class="button" data-action="export-bank-report">↓ Export Bank CSV</button>
        ${canPerformAction('record-bank-deposit') ? `<button class="button primary" data-action="record-bank-deposit" data-date="${esc(today())}">＋ Record bank deposit</button>` : ''}
      `)}
      ${navHtml}
      ${renderBankReconciliationReport()}
    `;
  }

  if (reportActiveTab === 'wholesale') {
    return `
      ${heading('Credit, Suppliers & GRN Report', 'Receivables aging, customer credit risk, supplier fulfillment scorecards, and Goods Received Notes.', `
        <button class="button" data-action="export-parties" data-party-type="Customer">↓ Export Customers CSV</button>
        <button class="button" data-action="export-parties" data-party-type="Supplier">↓ Export Suppliers CSV</button>
      `)}
      ${navHtml}
      ${renderWholesaleReport()}
    `;
  }

  if (reportActiveTab === 'product-sales') {
    return `
      ${heading('Reports', 'Detailed sales, purchases, and payments reporting.', `
        <button class="button" data-action="export-product-sales">↓ Export Sales CSV</button>
      `)}
      ${navHtml}
      ${renderProductSalesReport()}
    `;
  }

  if (reportActiveTab === 'product-purchases') {
    return `
      ${heading('Reports', 'Detailed sales, purchases, and payments reporting.', `
        <button class="button" data-action="export-product-purchases">↓ Export Purchases CSV</button>
      `)}
      ${navHtml}
      ${renderProductPurchasesReport()}
    `;
  }

  if (reportActiveTab === 'payments') {
    return `
      ${heading('Reports', 'Detailed sales, purchases, and payments reporting.', `
        <button class="button" data-action="export-payment-report">↓ Export Payments CSV</button>
      `)}
      ${navHtml}
      ${renderPaymentReport()}
    `;
  }

  // Default: Overview
  const data = reportPeriodData();
  const paymentGroups = new Map();
  data.sales.forEach(sale => { const method = sale.method || 'Other'; paymentGroups.set(method, (paymentGroups.get(method) || 0) + (Number(sale.total) || 0)); });
  const revenueMix = [['Sales revenue', data.salesTotal], ['Purchase orders', data.purchaseTotal], ['Operating expenses', data.expensesTotal]];
  const receivable = accountOutstandingTotal('Customer');
  const payable = accountOutstandingTotal('Supplier');
  const periodLabel = reportPeriod === 'weekly' ? 'Weekly' : reportPeriod === 'annual' ? 'Annual' : 'Monthly';
  const periodBankRows = buildBankDepositComparisonRows(data.start, data.end);
  const periodBankedTotal = periodBankRows.reduce((s, r) => s + r.banked, 0);
  const periodHasAnyBank = periodBankRows.some(r => r.hasAnyLog);
  const periodBankVariance = periodBankedTotal - data.salesTotal;
  const bankOverviewRows = `<tr><td><strong>Amount sent to bank</strong></td><td><strong>${money(periodBankedTotal)}</strong></td><td>${periodLabel} daily logs &amp; per-order deposits</td></tr>${periodHasAnyBank ? `<tr><td><strong>Bank vs recorded sales variance</strong></td><td><strong style="color:${periodBankVariance > 0 ? '#b45309' : periodBankVariance < 0 ? '#dc2626' : '#059669'}">${periodBankVariance > 0 ? '+' : periodBankVariance < 0 ? '−' : ''}${money(Math.abs(periodBankVariance))}</strong></td><td>${periodBankVariance > 0 ? 'Likely unrecorded sales' : periodBankVariance < 0 ? 'Shortfall / undeposited' : 'Balanced'}</td></tr>` : ''}`;

  return `
    ${heading('Financial Reports', 'Visual financial summaries with weekly, monthly, and annual reporting periods.', `<button class="button" data-action="export-financial-report">↓ Export ${periodLabel.toLowerCase()} report</button>`)}
    ${navHtml}
    <div class="report-period-toolbar"><div><span class="report-period-label">Report period</span><div class="report-period-tabs">${[['weekly', 'Weekly'], ['monthly', 'Monthly'], ['annual', 'Annual']].map(([key, label]) => `<button type="button" class="report-period-tab ${reportPeriod === key ? 'active' : ''}" data-action="set-report-period" data-period="${key}">${label}</button>`).join('')}</div></div><p>${esc(data.label)} · ${dateLabel(data.start)} – ${dateLabel(data.end)}</p></div>
    <section class="metric-grid report-metrics">${metric('Sales revenue', money(data.salesTotal), '↗', `${periodLabel} · ${data.sales.length} transactions`)}${metric('Operating expenses', money(data.expensesTotal), '🧾', `${periodLabel} · ${data.expenses.length} recorded`)}${metric('Net profit', `${data.netProfit < 0 ? '− ' : ''}${money(Math.abs(data.netProfit))}`, '◈', `Gross profit less expenses · ${periodLabel}`, data.netProfit < 0 ? 'down' : 'up')}${metric('Net cash movement', `${data.netCollected < 0 ? '− ' : ''}${money(Math.abs(data.netCollected))}`, '⇄', `Collected less suppliers & expenses`, data.netCollected < 0 ? 'down' : 'up')}</section>
    <section class="panel financial-chart-panel"><div class="panel-header"><div><h2 class="panel-title">Sales and purchases</h2><p class="panel-subtitle">${esc(periodLabel)} comparison by ${reportPeriod === 'weekly' ? 'day' : reportPeriod === 'annual' ? 'month' : 'week'}.</p></div><div class="report-chart-legend"><span><i style="background:#087f9d"></i>Sales</span><span><i style="background:#ff8c42"></i>Purchases</span></div></div>${renderFinancialBarChart(data)}</section>
    <section class="report-pie-grid">${reportPieCard('Sales by payment method', `${periodLabel} sales value`, [...paymentGroups], 'Sales')}${reportPieCard('Revenue, purchases & expenses', `${periodLabel} transaction mix`, revenueMix, 'Total value')}</section>
    <section class="table-panel financial-summary-table"><div class="table-heading"><div><h2>Financial summary</h2><p class="panel-subtitle">${esc(data.label)} and current account balances.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Measure</th><th>Amount</th><th>Basis</th></tr></thead><tbody><tr><td><strong>Sales revenue</strong></td><td>${money(data.salesTotal)}</td><td>${periodLabel} transactions</td></tr>${bankOverviewRows}<tr><td><strong>Cost of goods sold (COGS)</strong></td><td>${money(data.cogsTotal)}</td><td>${periodLabel} cost at sale</td></tr><tr><td><strong>Gross profit</strong></td><td>${money(data.grossProfit)}</td><td>Revenue less COGS</td></tr><tr><td><strong>Operating expenses</strong></td><td>${money(data.expensesTotal)}</td><td>${periodLabel} recorded expenses (${data.expenses.length})</td></tr><tr><td><strong>Net profit</strong></td><td><strong>${data.netProfit < 0 ? '− ' : ''}${money(Math.abs(data.netProfit))}</strong></td><td>Gross profit less operating expenses</td></tr><tr><td><strong>Customer payments collected</strong></td><td>${money(data.collected)}</td><td>${periodLabel} receipts</td></tr><tr><td><strong>Purchases ordered</strong></td><td>${money(data.purchaseTotal)}</td><td>${periodLabel} purchase orders</td></tr><tr><td><strong>Supplier payments made</strong></td><td>${money(data.supplierPaid)}</td><td>${periodLabel} supplier outflows</td></tr><tr><td><strong>Operating expenses paid</strong></td><td>${money(data.expensesPaid)}</td><td>${periodLabel} paid expense outflows</td></tr><tr><td><strong>Net cash movement</strong></td><td><strong>${data.netCollected < 0 ? '− ' : ''}${money(Math.abs(data.netCollected))}</strong></td><td>Receipts less supplier &amp; expense payouts</td></tr><tr><td><strong>Customer receivables</strong></td><td>${money(receivable)}</td><td>Current open balance</td></tr><tr><td><strong>Supplier payables</strong></td><td>${money(payable)}</td><td>Current open balance</td></tr></tbody></table></div></section>
    <div class="report-cards"><article class="report-card"><h3>Inventory Valuation</h3><p>Current on-hand stock valuation at cost.</p><button class="button" data-action="export-inventory">Export Inventory CSV</button></article><article class="report-card"><h3>General Activity Ledger</h3><p>Complete customer and supplier account transactions.</p><button class="button" data-action="export-ledger">Export Ledger CSV</button></article></div>
  `;
}

// Settings Page (Company branding, VAT 18%, Trash bin with RESTORE)
function renderSettings() {
  pendingCompanyLogo = state.companyLogo || '';
  const trash = state.trashBin || [];
  const trashRows = trash.map(item => `
    <tr>
      <td><strong>${esc(item.type)}</strong><small>${esc(item.id)}</small></td>
      <td>${esc(item.summary)}</td>
      <td>${dateLabel(item.deletedAt?.slice(0, 10))}</td>
      <td>${esc(item.deletedBy || '—')}</td>
      <td><details><summary>View data</summary><pre class="trash-record">${esc(JSON.stringify(item.data, null, 2))}</pre></details></td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="button small restore-action" data-action="restore-trash" data-id="${esc(item.id)}" title="Restore to active records">↺ Restore</button>
          ${isWorkspaceAdministrator() ? `<button type="button" class="button small danger-action" data-action="delete-trash-item" data-id="${esc(item.id)}" title="Permanently delete this record">Delete permanently</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('') || emptyRow(6, 'Trash bin is empty');

  return `
    ${heading('Settings', 'Configure company identity, invoice payment details, tax defaults, and trash recovery.')}
    <section class="panel company-settings">
      <form id="company-settings-form">
        <div class="settings-section">
          <h2>Company Identity</h2>
          <div class="form-grid">
            <div class="field full"><label for="company-name">Business name</label><input id="company-name" name="company-name" value="${esc(state.companyName || '')}" placeholder="e.g. My Company" required></div>
            <div class="field"><label for="company-phone">Phone number</label><input id="company-phone" name="company-phone" value="${esc(state.companyPhone || '')}" placeholder="+255 …"></div>
            <div class="field"><label for="company-email">Company email</label><input id="company-email" name="company-email" type="email" value="${esc(state.companyEmail || '')}"></div>
            <div class="field full"><label for="company-address">Physical address</label><input id="company-address" name="company-address" value="${esc(state.companyAddress || 'Dar es Salaam, Tanzania')}"></div>
            <div class="field full">
              <label for="company-logo-file">Company logo</label>
              <input id="company-logo-file" name="company-logo-file" type="file" accept="image/png,image/jpeg,image/webp">
              <small class="field-hint">Upload a logo file. It scales responsively in the sidebar and prints larger on invoices.</small>
              <div class="company-logo-preview" id="company-logo-preview">${state.companyLogo ? `<img src="${esc(state.companyLogo)}" alt="Logo preview">` : '<span>No logo uploaded</span>'}</div>
              <button type="button" class="button small" data-action="remove-company-logo">Remove logo</button>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <h2>Business Type &amp; Operating Mode</h2>
          ${isWorkspaceAdministrator() ? (() => {
            const curMode = normalizeBusinessMode(state.businessType, false);
            return `
              <p class="panel-subtitle" style="margin:0 0 10px">Choose the default mode for your company. Every branch inherits this automatically unless you optionally override a specific branch in <strong>Branches</strong>.</p>
              <div class="business-mode-grid" role="radiogroup" aria-label="Company business mode">
                ${['hybrid', 'wholesale', 'retail'].map(key => {
                  const m = BUSINESS_MODE_META[key];
                  return `
                    <label class="business-mode-option${curMode === key ? ' is-selected' : ''}">
                      <input type="radio" name="setting-business-type" value="${key}" ${curMode === key ? 'checked' : ''}>
                      <div class="business-mode-copy">
                        <strong>${esc(m.label)}</strong>
                        <small>${esc(m.desc)}</small>
                      </div>
                    </label>
                  `;
                }).join('')}
              </div>
            `;
          })() : `<p class="field-hint">Current company mode: <strong>${esc(businessModeLabel(normalizeBusinessMode(state.businessType, false)))}</strong>. Only an Owner / Administrator can change this setting.</p>`}
        </div>

        <div class="settings-section">
          <h2>Invoice payment details</h2>
          ${isWorkspaceAdministrator()
      ? `<div class="field"><label for="company-payment-details">Details to print at the bottom of invoices</label><textarea id="company-payment-details" name="company-payment-details" rows="5" placeholder="Bank name and account, mobile money provider and number, payment reference, or other instructions">${esc(state.companyPaymentDetails || '')}</textarea><small class="field-hint">Enter the ways customers can pay. Line breaks are preserved on printed invoices.</small></div>`
      : `<p class="field-hint">${state.companyPaymentDetails ? esc(state.companyPaymentDetails).replace(/\n/g, '<br>') : 'Payment details have not been set by an administrator.'}</p>`}
        </div>

        <div class="settings-section">
          <h2>Tanzania Tax &amp; VAT (18%)</h2>
          <div class="form-grid">
            <div class="field">
              <label><input type="checkbox" name="setting-vat-enabled" ${state.vatEnabled !== false ? 'checked' : ''}> Enable standard 18% VAT</label>
              <small class="field-hint">Calculates standard 18% VAT included in sales totals and displays tax breakdown on receipts.</small>
            </div>
            <div class="field">
              <label for="setting-vat-rate">VAT Rate (%)</label>
              <input id="setting-vat-rate" name="setting-vat-rate" type="number" min="0" max="100" value="${state.vatRate || 18}">
            </div>
            <div class="field">
              <label for="setting-receipt-width">Thermal POS Receipt Paper Size</label>
              <select id="setting-receipt-width" name="setting-receipt-width">
                <option value="80mm" ${(state.receiptWidth || '80mm') === '80mm' ? 'selected' : ''}>80mm Standard Thermal (Recommended)</option>
                <option value="58mm" ${state.receiptWidth === '58mm' ? 'selected' : ''}>58mm Compact Mobile / Bluetooth Printer</option>
              </select>
              <small class="field-hint">Controls receipt layout width when printing POS &amp; sales thermal receipts.</small>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <h2>Security &amp; Auto-Lock Timer</h2>
          <div class="form-grid">
            <div class="field">
              <label for="setting-autolock-minutes">Automatically lock screen after inactivity</label>
              <select id="setting-autolock-minutes" name="setting-autolock-minutes">
                ${[5, 10, 15, 20, 30, 60, 0].map(m => {
                  const cur = getAutoLockMinutes();
                  const label = m === 0 ? 'Disabled (Never auto-lock)' : m === 20 ? '20 minutes (Recommended)' : `${m} minutes`;
                  return `<option value="${m}" ${cur === m ? 'selected' : ''}>${label}</option>`;
                }).join('')}
              </select>
              <small class="field-hint">Protects your workspace when unattended on PC or mobile. Your open screen and POS cart are preserved until you unlock.</small>
            </div>
            <div class="field" style="display:flex;align-items:flex-end">
              <button type="button" class="button" data-action="lock-screen">🔒 Lock Screen Now</button>
            </div>
          </div>
        </div>

        <div class="settings-section">
          <h2>Theme &amp; Brand Colors</h2>
          ${isWorkspaceAdministrator() ? (() => {
            const pColor = normalizeHex(state.themeColors?.primary, DEFAULT_BRAND_COLORS.primary);
            const sColor = normalizeHex(state.themeColors?.secondary, DEFAULT_BRAND_COLORS.secondary);
            const cColor = normalizeHex(state.themeColors?.canvas, DEFAULT_BRAND_COLORS.canvas);
            const gColor = normalizeHex(state.themeColors?.chart, DEFAULT_BRAND_COLORS.chart);
            const primaryPresets = [
              ['#0a1e36', 'Midnight Navy (Default)'], ['#0f2952', 'Ocean Cobalt'], ['#1e293b', 'Deep Slate'],
              ['#0b3b2c', 'Forest Emerald'], ['#0a323b', 'Clinical Teal'], ['#1f3319', 'Dark Moss'],
              ['#1e1b4b', 'Royal Indigo'], ['#3b0724', 'Plum Berry'], ['#450a1a', 'Deep Burgundy'],
              ['#3b1d14', 'Warm Espresso'], ['#18181b', 'Charcoal Black'], ['#0f172a', 'Jet Midnight']
            ];
            const secondaryPresets = [
              ['#ff6a00', 'Vibrant Orange (Default)'], ['#0284c7', 'Ocean Blue'], ['#06b6d4', 'Bright Aqua'],
              ['#10b981', 'Emerald Green'], ['#65a30d', 'Botanical Lime'], ['#d97706', 'Gold Amber'],
              ['#ea580c', 'Terracotta'], ['#e11d48', 'Rose Red'], ['#dc2626', 'Crimson Red'],
              ['#db2777', 'Magenta Pink'], ['#7c3aed', 'Electric Violet'], ['#4f46e5', 'Royal Indigo']
            ];
            const canvasPresets = [
              ['#f4f7fa', 'Cool Ice (Default)'], ['#ffffff', 'Pure White'], ['#f2f7fc', 'Sky Mist'],
              ['#f1f9fa', 'Aqua Tint'], ['#f2faf6', 'Mint Mist'], ['#f6f9f2', 'Sage Tint'],
              ['#faf8f3', 'Warm Sand'], ['#fbf6f2', 'Soft Cream'], ['#fff6f0', 'Peach Tint'],
              ['#fdf4f5', 'Rose Blush'], ['#fcf3f8', 'Soft Pink'], ['#f6f4fc', 'Lavender Mist']
            ];
            const chartPresets = [
              ['#087f9d', 'Tide Teal (Default)'], ['#0ea5e9', 'Sky Cyan'], ['#2563eb', 'Royal Blue'],
              ['#059669', 'Emerald'], ['#16a34a', 'Leaf Green'], ['#4d7c0f', 'Olive'],
              ['#d97706', 'Amber Gold'], ['#ea580c', 'Sunset Orange'], ['#e11d48', 'Crimson'],
              ['#ec4899', 'Hot Pink'], ['#8b5cf6', 'Amethyst'], ['#334155', 'Steel Slate']
            ];
            const renderPickerCard = (key, label, hint, val, swatches) => `
              <div class="color-picker-card">
                <div class="color-picker-card-head">
                  <label for="setting-${key}-color">${esc(label)}</label>
                  <small>${esc(hint)}</small>
                </div>
                <div class="color-picker-input-row">
                  <input type="color" id="setting-${key}-color" name="setting-${key}-color" value="${esc(val)}">
                  <input type="text" class="color-hex-input" id="setting-${key}-hex" data-hex-target="${key}" value="${esc(val.toUpperCase())}" maxlength="7" spellcheck="false" aria-label="${esc(label)} hex code">
                </div>
                <div class="color-swatch-row">
                  ${swatches.map(([hex, title]) => `<button type="button" class="color-swatch-btn${hex === val ? ' active' : ''}" data-action="pick-brand-swatch" data-swatch-target="${key}" data-swatch-color="${hex}" style="background:${hex}" title="${esc(title)}"></button>`).join('')}
                </div>
              </div>
            `;
            return `
              <p class="panel-subtitle" style="margin:0 0 12px">Pick a ready-made theme palette or fine-tune Primary, Secondary, Page Background, and Sales Chart colors for your workspace.</p>

              <div class="theme-presets-label">Ready-Made Theme Palettes (${THEME_COLOR_PRESETS.length})</div>
              <div class="theme-preset-grid">
                ${THEME_COLOR_PRESETS.map(p => {
                  const isMatch = p.primary === pColor && p.secondary === sColor && p.canvas === cColor && p.chart === gColor;
                  return `
                    <button type="button" class="theme-preset-card${isMatch ? ' active' : ''}" data-action="apply-theme-preset" data-preset-id="${esc(p.id)}" data-primary="${p.primary}" data-secondary="${p.secondary}" data-canvas="${p.canvas}" data-chart="${p.chart}">
                      <span class="theme-preset-dots" aria-hidden="true">
                        <i style="background:${p.primary}"></i>
                        <i style="background:${p.secondary}"></i>
                        <i style="background:${p.canvas}"></i>
                        <i style="background:${p.chart}"></i>
                      </span>
                      <span class="theme-preset-name">${esc(p.name)}</span>
                    </button>
                  `;
                }).join('')}
              </div>

              <div class="theme-live-preview" id="theme-live-preview" style="--pv-primary:${esc(pColor)};--pv-secondary:${esc(sColor)};--pv-canvas:${esc(cColor)};--pv-chart:${esc(gColor)}">
                <div class="pv-sidebar">
                  <span class="pv-logo">t</span>
                  <span class="pv-nav active"></span>
                  <span class="pv-nav"></span>
                  <span class="pv-nav"></span>
                </div>
                <div class="pv-main">
                  <div class="pv-top">
                    <span class="pv-title">Live Theme Preview</span>
                    <span class="pv-cta">New sale</span>
                  </div>
                  <div class="pv-bars">
                    <i style="height:42%"></i>
                    <i style="height:68%"></i>
                    <i style="height:54%"></i>
                    <i style="height:92%"></i>
                    <i style="height:75%"></i>
                  </div>
                </div>
              </div>

              <div class="brand-color-grid">
                ${renderPickerCard('primary', 'Primary Color', 'Sidebar, headers & dark cards', pColor, primaryPresets)}
                ${renderPickerCard('secondary', 'Secondary Accent', 'Buttons, active tabs & badges', sColor, secondaryPresets)}
                ${renderPickerCard('canvas', 'Page Background', 'Light-mode workspace tint', cColor, canvasPresets)}
                ${renderPickerCard('chart', 'Sales Chart Color', 'Graphs & analytics bars', gColor, chartPresets)}
              </div>

              <div class="theme-actions-row">
                <button type="button" class="button small primary" data-action="save-brand-colors-now">✓ Apply &amp; Save Theme</button>
                <button type="button" class="button small" data-action="reset-brand-colors">↺ Reset to Default</button>
              </div>
            `;
          })() : `<p class="field-hint">Only an Owner / Administrator can change workspace theme colors.</p>`}
        </div>

        <div class="settings-section">
          <h2>Notifications &amp; Alert Sounds</h2>
          ${(() => {
            const snd = getNotificationSoundConfig();
            const ns = getNotificationSettings();
            const perm = (typeof window !== 'undefined' && 'Notification' in window) ? Notification.permission : 'unsupported';
            const desktopLabel = perm === 'granted' && ns.desktopPush
              ? '✓ Desktop alerts active'
              : perm === 'denied'
                ? 'Blocked in browser settings'
                : '🔔 Enable Desktop Alerts';
            return `
              <p class="panel-subtitle" style="margin:0 0 12px">Control Notice Board launch briefings, notification center categories, desktop alerts, and audible tones.</p>
              <div class="form-grid">
                <div class="field">
                  <label><input type="checkbox" id="setting-notif-enabled" name="setting-notif-enabled" ${ns.enabled ? 'checked' : ''}> Enable in-app notifications</label>
                  <div class="sound-triggers-row" style="margin-top:6px">
                    <label><input type="checkbox" name="setting-notif-launch-notices" ${ns.launchNotices ? 'checked' : ''}> Show bottom-right Notice Board popups on launch</label>
                    <label><input type="checkbox" name="setting-notif-notices" ${ns.notices ? 'checked' : ''}> Notice Board announcements in bell</label>
                    <label><input type="checkbox" name="setting-notif-lowstock" ${ns.lowStock ? 'checked' : ''}> Out-of-stock &amp; low stock</label>
                    <label><input type="checkbox" name="setting-notif-expiry" ${ns.expiry ? 'checked' : ''}> Expired &amp; expiring soon (≤ 30d)</label>
                    <label><input type="checkbox" name="setting-notif-due" ${ns.duePayments ? 'checked' : ''}> Overdue balances &amp; unpaid expenses</label>
                    <label><input type="checkbox" name="setting-notif-purchases" ${ns.purchases ? 'checked' : ''}> Pending purchase orders</label>
                    <label><input type="checkbox" name="setting-notif-delivery" ${ns.deliveryIssues ? 'checked' : ''}> Delivery discrepancies</label>
                  </div>
                </div>
                <div class="field">
                  <label>Desktop / OS Push Alerts</label>
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px">
                    <button type="button" class="button small" data-action="enable-desktop-notifications" ${perm === 'unsupported' ? 'disabled' : ''}>${esc(desktopLabel)}</button>
                    <button type="button" class="button small" data-action="open-launch-notices">📢 Preview Live Popup</button>
                  </div>
                  <small class="field-hint" style="margin-top:6px;display:block">When enabled, Tide ERP sends native PC/phone notifications when new team notices or urgent alerts arrive.</small>
                </div>
                <div class="field">
                  <label><input type="checkbox" id="setting-sound-enabled" name="setting-sound-enabled" ${snd.enabled ? 'checked' : ''}> Enable notification sounds</label>
                  <div class="sound-triggers-row">
                    <label><input type="checkbox" name="setting-sound-oos" ${snd.onOutOfStock ? 'checked' : ''}> Out of stock products</label>
                    <label><input type="checkbox" name="setting-sound-expired" ${snd.onExpired ? 'checked' : ''}> Expired products</label>
                    <label><input type="checkbox" name="setting-sound-notices" ${snd.onNewNotice ? 'checked' : ''}> New Notice Board announcements</label>
                  </div>
                </div>
                <div class="field">
                  <label for="setting-sound-tone">Alert Sound Tone</label>
                  <div style="display:flex;gap:8px;align-items:center">
                    <select id="setting-sound-tone" name="setting-sound-tone" style="flex:1">
                      <option value="chime" ${snd.tone === 'chime' ? 'selected' : ''}>Soft Chime (Default)</option>
                      <option value="bell" ${snd.tone === 'bell' ? 'selected' : ''}>Crisp Bell</option>
                      <option value="double" ${snd.tone === 'double' ? 'selected' : ''}>Double Alert (Urgent)</option>
                      <option value="pulse" ${snd.tone === 'pulse' ? 'selected' : ''}>Gentle Pulse</option>
                    </select>
                    <button type="button" class="button small" data-action="test-notification-sound">🔊 Test</button>
                  </div>
                </div>
                <div class="field">
                  <label for="setting-sound-volume">Alert Volume (<span id="setting-sound-volume-label">${Math.round(snd.volume * 100)}%</span>)</label>
                  <input id="setting-sound-volume" name="setting-sound-volume" type="range" min="15" max="100" step="5" value="${Math.round(snd.volume * 100)}">
                </div>
              </div>
            `;
          })()}
        </div>

        <div class="modal-actions">
          <button class="button primary" type="submit">Save settings</button>
        </div>
      </form>
    </section>

    <section class="table-panel trash-panel" style="margin-top:20px">
      <div class="table-heading">
        <div><h2>Trash bin (Soft Deletes &amp; Recovery)</h2><p class="panel-subtitle">All deleted records are stored here. Only authorized administrators can restore or permanently delete them.</p></div>
        ${isWorkspaceAdministrator() && trash.length ? '<button class="button danger-action" data-action="clear-trash">Clear trash bin</button>' : ''}
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Record Type</th><th>Summary</th><th>Deleted Date</th><th>Deleted By</th><th>Stored Data</th><th>Actions</th></tr></thead>
          <tbody>${trashRows}</tbody>
        </table>
      </div>
    </section>
  `;
}

function processCompanyLogoFile(file) {
  if (!file) return;
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    toast('Please choose a PNG, JPEG, or WebP logo image');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    toast('Logo file must be 5 MB or smaller');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const rawDataUrl = String(reader.result || '');
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 240;
        let width = img.naturalWidth || img.width || maxDim;
        let height = img.naturalHeight || img.height || maxDim;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const outType = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        let compressed = outType === 'image/jpeg'
          ? canvas.toDataURL('image/jpeg', 0.82)
          : canvas.toDataURL('image/png');
        if (compressed.length > 120000) {
          compressed = canvas.toDataURL('image/jpeg', 0.78);
        }
        pendingCompanyLogo = compressed;
      } catch {
        pendingCompanyLogo = rawDataUrl;
      }
      const preview = document.getElementById('company-logo-preview');
      if (preview) {
        preview.innerHTML = `<img src="${esc(pendingCompanyLogo)}" alt="Logo preview">`;
      }
      toast('Logo uploaded — click "Save settings" to apply');
    };
    img.onerror = () => toast('Could not read the selected image file');
    img.src = rawDataUrl;
  };
  reader.onerror = () => toast('Could not read the selected image file');
  reader.readAsDataURL(file);
}

function saveCompanySettings(form) {
  const name = form.querySelector('[name="company-name"]').value.trim();
  if (!name) { toast('Enter a business name'); return; }
  state.companyName = name;
  state.companyPhone = form.querySelector('[name="company-phone"]')?.value.trim() || '';
  state.companyEmail = form.querySelector('[name="company-email"]')?.value.trim() || '';
  state.companyAddress = form.querySelector('[name="company-address"]')?.value.trim() || '';
  state.companyLogo = pendingCompanyLogo || '';
  const bizTypeField = form.querySelector('[name="setting-business-type"]:checked') || form.querySelector('[name="setting-business-type"]');
  if (isWorkspaceAdministrator() && bizTypeField) {
    state.businessType = normalizeBusinessMode(bizTypeField.value, false);
  }
  const paymentDetailsField = form.querySelector('[name="company-payment-details"]');
  if (isWorkspaceAdministrator() && paymentDetailsField) state.companyPaymentDetails = paymentDetailsField.value.trim();
  state.vatEnabled = form.querySelector('[name="setting-vat-enabled"]')?.checked ?? true;
  state.vatRate = Number(form.querySelector('[name="setting-vat-rate"]')?.value) || 18;
  const receiptWidthField = form.querySelector('[name="setting-receipt-width"]');
  if (receiptWidthField) {
    state.receiptWidth = receiptWidthField.value === '58mm' ? '58mm' : '80mm';
  }
  const autoLockField = form.querySelector('[name="setting-autolock-minutes"]');
  if (autoLockField) {
    const parsedLock = Number(autoLockField.value);
    state.autoLockMinutes = Number.isFinite(parsedLock) && parsedLock >= 0 ? parsedLock : DEFAULT_AUTO_LOCK_MINUTES;
    lastActivityAt = Date.now();
    safeSessionSet(LAST_ACTIVITY_KEY, String(lastActivityAt));
    updateLockCountdownUI();
  }
  if (isWorkspaceAdministrator()) {
    const primaryVal = form.querySelector('[name="setting-primary-color"]')?.value;
    const secondaryVal = form.querySelector('[name="setting-secondary-color"]')?.value;
    const canvasVal = form.querySelector('[name="setting-canvas-color"]')?.value;
    const chartVal = form.querySelector('[name="setting-chart-color"]')?.value;
    if (parseHex(primaryVal) && parseHex(secondaryVal)) {
      const nextColors = {
        primary: normalizeHex(primaryVal, DEFAULT_BRAND_COLORS.primary),
        secondary: normalizeHex(secondaryVal, DEFAULT_BRAND_COLORS.secondary),
        canvas: normalizeHex(canvasVal, state.themeColors?.canvas || DEFAULT_BRAND_COLORS.canvas),
        chart: normalizeHex(chartVal, state.themeColors?.chart || DEFAULT_BRAND_COLORS.chart)
      };
      state.themeColors = nextColors;
      applyBrandColors(nextColors.primary, nextColors.secondary, true, nextColors);
    }
  }
  const notifEnabledEl = form.querySelector('[name="setting-notif-enabled"]');
  if (notifEnabledEl) {
    state.notificationSettings = {
      ...getNotificationSettings(),
      enabled: notifEnabledEl.checked,
      launchNotices: form.querySelector('[name="setting-notif-launch-notices"]')?.checked ?? true,
      notices: form.querySelector('[name="setting-notif-notices"]')?.checked ?? true,
      lowStock: form.querySelector('[name="setting-notif-lowstock"]')?.checked ?? true,
      expiry: form.querySelector('[name="setting-notif-expiry"]')?.checked ?? true,
      duePayments: form.querySelector('[name="setting-notif-due"]')?.checked ?? true,
      purchases: form.querySelector('[name="setting-notif-purchases"]')?.checked ?? true,
      deliveryIssues: form.querySelector('[name="setting-notif-delivery"]')?.checked ?? true
    };
  }
  const soundEnabledEl = form.querySelector('[name="setting-sound-enabled"]');
  if (soundEnabledEl) {
    const volPct = Number(form.querySelector('[name="setting-sound-volume"]')?.value) || 65;
    state.notificationSound = {
      enabled: soundEnabledEl.checked,
      tone: form.querySelector('[name="setting-sound-tone"]')?.value || 'chime',
      volume: Math.max(0.15, Math.min(1, volPct / 100)),
      onOutOfStock: form.querySelector('[name="setting-sound-oos"]')?.checked ?? true,
      onExpired: form.querySelector('[name="setting-sound-expired"]')?.checked ?? true,
      onNewNotice: form.querySelector('[name="setting-sound-notices"]')?.checked ?? true
    };
  }
  saveState();
  if (typeof syncPlatformRegistryMetadata === 'function') {
    syncPlatformRegistryMetadata(state, typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary').catch(() => {});
  }
  refreshCompanyLogo();
  render();
  toast('Company settings, colors, and notification preferences saved');
}

// Master Render Function
function render() {
  if (!state.currentUserId) { renderAuthGate(authErrorMessage); return; }
  const aged = ageFinalOrders();
  const reconciled = reconcileCustomerAccountPayments();
  if (aged || reconciled) {
    saveState();
  }

  const content = document.getElementById('page-content');
  const user = currentWorkspaceUser();
  if (!user.isBootstrap && !canViewPage(page, user)) {
    const fallback = Object.keys(pageLabels).find(candidate => canViewPage(candidate, user));
    if (fallback) { page = fallback; history.replaceState({ erpPage: page }, '', `#${page}`); }
    else { content.innerHTML = '<section class="panel access-denied-panel"><h2>No sections are enabled for your account</h2><p>Ask an Owner / Administrator to grant access.</p></section>'; refreshCompanyLogo(); refreshUserProfile(); refreshPermissionVisibility(); refreshActivityVisibility(); refreshBranchNav(); refreshBranchSwitcher(); refreshNotificationIndicator(); updateConnection(); syncBackButton(); return; }
  }
  const crumb = document.getElementById('crumb-current');
  if (crumb) crumb.textContent = pageLabels[page] || 'Home';
  document.body.classList.toggle('page-is-home', page === 'home');

  try {
    const pageRenderers = {
      home: renderHome,
      dashboard: renderDashboard,
      sales: renderSales,
      pos: renderPOS,
      products: renderProductManagement,
      inventory: renderInventoryManagement,
      purchases: renderPurchases,
      expenses: renderExpenses,
      customers: () => renderParties('customers'),
      suppliers: () => renderParties('suppliers'),
      users: renderUsers,
      branches: renderBranches,
      accounting: renderAccounting,
      reports: renderReports,
      settings: renderSettings
    };
    content.innerHTML = (pageRenderers[page] || renderDashboard)();
  } catch (err) {
    console.error('Render error:', err);
    content.innerHTML = `<section class="panel" style="padding:24px"><h2>Error loading page</h2><p>${esc(err.message)}</p><button class="button primary" onclick="location.reload()">Reload</button></section>`;
  }

  refreshCompanyLogo();
  refreshUserProfile();
  refreshPermissionVisibility();
  refreshActivityVisibility();
  refreshBranchNav();
  refreshBranchSwitcher();
  refreshNotificationIndicator();
  updateConnection();
  syncBackButton();
  if (typeof window.TideTableTools?.enhanceAll === 'function') {
    window.TideTableTools.enhanceAll(content);
  }
  const effectiveMode = getEffectiveBusinessMode();
  document.documentElement.dataset.businessMode = effectiveMode;
  const mobNav = document.getElementById('mobile-bottom-nav');
  if (mobNav) {
    const slot2 = mobNav.children[1];
    if (slot2 && slot2.classList.contains('mob-nav-btn')) {
      if (effectiveMode === 'wholesale') {
        slot2.dataset.page = 'customers';
        const ico = slot2.querySelector('.mob-nav-ico');
        const lbl = slot2.querySelector('.mob-nav-lbl');
        if (ico) ico.textContent = '💳';
        if (lbl) lbl.textContent = 'Customers';
      } else {
        slot2.dataset.page = 'pos';
        const ico = slot2.querySelector('.mob-nav-ico');
        const lbl = slot2.querySelector('.mob-nav-lbl');
        if (ico) ico.textContent = '▦';
        if (lbl) lbl.textContent = 'POS';
      }
    }
  }
  document.querySelectorAll('#mobile-bottom-nav .mob-nav-btn[data-page]').forEach(btn => {
    const targetPage = btn.dataset.page;
    btn.hidden = !canViewPage(targetPage, user);
    btn.classList.toggle('active', targetPage === page);
  });
  if (typeof window.TideI18n?.applyDomTranslations === 'function') {
    window.TideI18n.applyDomTranslations(document, page);
  }
}

// Action Dispatcher
function openDialog(kind, title, subtitle, content, confirmLabel = 'Save') {
  openModal(title, subtitle, `<input type="hidden" name="dialog-kind" value="${esc(kind)}">${content}`, confirmLabel);
  document.getElementById('modal-content').dataset.dialogKind = kind;
}

function handleRemoteCloudSync(remoteFields, deviceName, changedModules = []) {
  if (!remoteFields || typeof remoteFields !== 'object') return;
  const curId = state.currentUserId;
  const curBranchId = state.activeBranchId;
  const curProducts = Array.isArray(state.products) ? state.products : [];

  const updated = { ...state };
  for (const [key, value] of Object.entries(remoteFields)) {
    if (key === 'products' || key === 'currentUserId' || key === 'branch' || key === 'activeBranchId' || key === 'branchData') continue;
    updated[key] = value;
  }

  const sanitized = sanitizeState(updated, getActiveWorkspaceTemplate(updated.companyName));
  sanitized.products = curProducts; // Products stay synchronized via the active branch's dedicated 'products' collection
  sanitized.currentUserId = curId;
  sanitized.branchData = state.branchData || {};

  // Keep this device on its active branch if it still exists
  if (curBranchId && (sanitized.branches || []).some(b => b.id === curBranchId)) {
    sanitized.activeBranchId = curBranchId;
    activeBranch = sanitized.branches.find(b => b.id === curBranchId) || activeBranch;
    sanitized.branch = activeBranch?.name || sanitized.branch;
  } else if (sanitized.branches?.length) {
    activeBranch = sanitized.branches[0];
    sanitized.activeBranchId = activeBranch.id;
    sanitized.branch = activeBranch.name;
  }

  const prevPublishedMap = new Map(
    (state.notices || []).filter(n => n && n.status === 'Published').map(n => [n.id, getNoticeVersionStamp(n)])
  );
  const prevPendingNoticeIds = new Set((state.notices || []).filter(n => n && n.status === 'Pending').map(n => n.id));
  const prevOrderIds = new Set((state.orders || []).map(o => o.id));
  const prevTransferIds = new Set((state.stockTransfers || []).map(t => t.id));
  const prevExpenseIds = new Set((state.expenses || []).map(e => e.id));
  const prevPurchaseIds = new Set((state.purchases || []).map(p => p.id));

  state = sanitized;
  snapshotCurrentBranch();
  applyBrandColors(state.themeColors?.primary, state.themeColors?.secondary, true);
  persistState(state);
  refreshBranchSwitcher();
  refreshNotificationIndicator();
  updateConnection();
  render();

  if (state.currentUserId && !isScreenLocked()) {
    const devLabel = deviceName || 'another device';
    // 1. Live Published / Edited Notice Board Announcement
    const newlyArrivedNotices = (state.notices || []).filter(n =>
      n && n.status === 'Published' && prevPublishedMap.get(n.id) !== getNoticeVersionStamp(n) && isNoticeUnreadForUser(n)
    );
    if (newlyArrivedNotices.length) {
      showNoticeLiveCard(newlyArrivedNotices[0], Math.max(0, newlyArrivedNotices.length - 1), true, true);
      return;
    }

    // 2. Live Staff Notice Pending Admin Approval
    if (isWorkspaceAdministrator()) {
      const newPendingNotices = (state.notices || []).filter(n => n && n.status === 'Pending' && !prevPendingNoticeIds.has(n.id));
      if (newPendingNotices.length) {
        const pn = newPendingNotices[0];
        pushLiveNotification({
          id: `live-pending-notice:${pn.id}`,
          icon: '⏳',
          category: 'Approval Request',
          title: pn.title || 'New staff notice submitted',
          message: `${pn.authorName || 'Staff'} submitted a notice for approval.`,
          meta: 'Just now',
          tone: 'warning',
          durationMs: 12000,
          playSound: getNotificationSoundConfig().onNewNotice,
          sendOsPush: true,
          actions: [{
            label: 'Review Now',
            primary: true,
            onClick: () => {
              setPage('dashboard');
              setTimeout(() => document.querySelector('.notice-board-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
            }
          }]
        });
        return;
      }
    }

    // 3. Live Sale / Order from another device
    const newOrders = (state.orders || []).filter(o => o && o.status !== 'Draft' && !prevOrderIds.has(o.id));
    if (newOrders.length && (canViewPage('sales') || canViewPage('dashboard'))) {
      const o = newOrders[0];
      pushLiveNotification({
        id: `live-order:${o.id}`,
        icon: '💰',
        category: 'Live Sale',
        title: `${o.id} · ${money(o.total || 0)}`,
        message: `${o.customer || 'Walk-in customer'} (${o.paymentMethod || 'Cash'}) via ${devLabel}`,
        meta: 'Just now',
        tone: 'success',
        durationMs: 9000,
        playSound: true,
        actions: [{ label: 'View Sales', primary: true, onClick: () => setPage('sales') }]
      });
      return;
    }

    // 4. Live Inter-Branch Stock Transfer
    const newTransfers = (state.stockTransfers || []).filter(t => t && !prevTransferIds.has(t.id));
    if (newTransfers.length && canViewPage('inventory')) {
      const tr = newTransfers[0];
      pushLiveNotification({
        id: `live-transfer:${tr.id}`,
        icon: '⇄',
        category: 'Stock Transfer',
        title: `${tr.product || 'Stock moved'} (${tr.qty || 0} ${tr.unit || 'units'})`,
        message: `${tr.fromBranch || 'Branch'} → ${tr.toBranch || 'Branch'} via ${devLabel}`,
        meta: 'Just now',
        tone: 'info',
        durationMs: 10000,
        actions: [{ label: 'Inventory', primary: true, onClick: () => setPage('inventory') }]
      });
      return;
    }

    // 5. Live Purchase Order or Expense
    const newPurchases = (state.purchases || []).filter(p => p && !prevPurchaseIds.has(p.id));
    if (newPurchases.length && canViewPage('purchases')) {
      const po = newPurchases[0];
      pushLiveNotification({
        id: `live-po:${po.id}`,
        icon: '📦',
        category: 'Purchase Order',
        title: `${po.id} · ${po.supplier || 'Supplier'}`,
        message: `${money(po.total || 0)} recorded via ${devLabel}`,
        meta: 'Just now',
        tone: 'info',
        durationMs: 9000,
        actions: [{ label: 'Purchases', primary: true, onClick: () => setPage('purchases') }]
      });
      return;
    }

    const newExpenses = (state.expenses || []).filter(e => e && !prevExpenseIds.has(e.id));
    if (newExpenses.length && canViewPage('expenses')) {
      const ex = newExpenses[0];
      pushLiveNotification({
        id: `live-exp:${ex.id}`,
        icon: '💸',
        category: 'Expense Recorded',
        title: `${ex.purpose || 'Business Expense'} · ${money(ex.amount || 0)}`,
        message: `${ex.forWhom || 'Payee'} via ${devLabel}`,
        meta: 'Just now',
        tone: 'warning',
        durationMs: 9000,
        actions: [{ label: 'Expenses', primary: true, onClick: () => setPage('expenses') }]
      });
      return;
    }

    const label = changedModules.length ? changedModules.join(', ').replace(/_/g, ' ') : 'ERP data';
    pushLiveNotification({
      id: `live-sync:${label}`,
      icon: '☁',
      category: 'Live Sync',
      title: `Updated from ${devLabel}`,
      message: `Synced ${label} in real time.`,
      meta: 'Just now',
      tone: 'info',
      durationMs: 5500
    });
  }
}

function openProductForm(product = null) {
  const p = product || { name: '', id: '', category: 'General', price: 0, cost: 0, stock: 0, low: 5, unit: 'Piece', status: 'Active', expiryDate: '', batchNumber: '' };
  const content = `<div class="form-grid">
    ${inputField('product-name', 'Product name', 'e.g. Maize flour', 'text', true, p.name)}
    ${inputField('product-sku', 'SKU / code', 'Leave blank to generate', 'text', false, p.id)}
    ${inputField('product-category', 'Category', 'e.g. Grocery', 'text', true, p.category)}
    ${inputField('product-price', 'Selling price (TZS)', '', 'number', true, p.price)}
    ${inputField('product-cost', 'Unit cost (TZS)', '', 'number', true, p.cost)}
    ${inputField('product-stock', 'Opening stock', '', 'number', true, p.stock)}
    ${inputField('product-low', 'Low stock alert at', '', 'number', false, p.low)}
    ${selectField('product-unit', 'Unit', state.measurementUnits, p.unit)}
    ${inputField('product-expiry', 'Expiry date (optional)', '', 'date', false, p.expiryDate || '')}
    ${inputField('product-batch', 'Batch / Lot # (optional)', 'e.g. BATCH-2026-01', 'text', false, p.batchNumber || '')}
  </div>`;
  openDialog(product ? 'edit-product' : 'new-product', product ? 'Edit product' : 'Add a product', 'Set the product details, price, on-hand quantity, and shelf-life.', content, product ? 'Save changes' : 'Add product');
  document.getElementById('modal-content').dataset.recordId = product?.id || '';
}

function openPartyForm(type, existing = null) {
  const label = type === 'Supplier' ? 'supplier' : 'customer';
  const fields = `${inputField('party-name', 'Name', '', 'text', true, existing?.name || '')}${inputField('party-phone', 'Phone number', '', 'tel', false, existing?.phone || '')}${inputField('party-email', 'Email address', '', 'email', false, existing?.email || '')}${inputField('party-terms', 'Payment terms', 'e.g. 14 days', 'text', false, existing?.terms || 'Due on receipt')}${type === 'Customer' ? `${inputField('party-credit-limit', 'Credit limit (TZS) — blocks orders above limit', '0', 'number', false, existing?.creditLimit || 0)}${selectField('party-credit-rating', 'Credit rating', ['Auto (calculated)', 'Excellent', 'Good', 'Watch', 'High Risk'], existing?.creditRatingOverride || 'Auto (calculated)')}` : ''}`;
  openDialog(existing ? 'edit-party' : 'new-party', `${existing ? 'Edit' : 'Add'} ${label}`, `${existing ? 'Update' : 'Create'} a ${label} account for sales and payments.`, `<input type="hidden" name="party-type" value="${type}"><div class="form-grid">${fields}</div>`);
  if (existing) document.getElementById('modal-content').dataset.partyName = existing.name;
}

function openCustomerOrderHistory(name) {
  if (!userHasPermission('customers', 'order-history')) { toast('You do not have permission to view customer order history'); return; }
  const orders = state.orders.filter(order => order.customer === name && order.status !== 'Draft').sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const rows = orders.map(order => `<tr><td><strong>${esc(order.id)}</strong></td><td>${dateLabel(order.date)}</td><td>${money(order.total)}</td><td>${esc(order.status)}</td><td>${orderPaymentStatus(order)}</td></tr>`).join('') || emptyRow(5, 'No past orders for this customer');
  openModal(`${esc(name)} · Past orders`, `${orders.length} saved order${orders.length === 1 ? '' : 's'}`, `<div class="table-scroll"><table class="data-table"><thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th><th>Payment</th></tr></thead><tbody>${rows}</tbody></table></div>`, 'Close');
}

function openSupplierOrderHistory(name) {
  if (!userHasPermission('suppliers', 'order-history')) { toast('You do not have permission to view supplier purchase history'); return; }
  const purchases = state.purchases.filter(purchase => purchase.supplier === name).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const rows = purchases.map(purchase => `<tr><td><strong>${esc(purchase.id)}</strong></td><td>${dateLabel(purchase.date)}</td><td>${money(purchase.total)}</td><td>${purchase.paid >= purchase.total ? 'Paid' : purchase.paid > 0 ? 'Part paid' : 'Due'}</td><td>${esc(purchase.status || 'Pending')}</td></tr>`).join('') || emptyRow(5, 'No past purchase orders for this supplier');
  openModal(`${esc(name)} · Past purchase orders`, `${purchases.length} saved purchase order${purchases.length === 1 ? '' : 's'}`, `<div class="table-scroll"><table class="data-table"><thead><tr><th>Purchase order</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>`, 'Close');
}

function openPartyOrderHistory(type, name) {
  if (type === 'Supplier') openSupplierOrderHistory(name);
  else openCustomerOrderHistory(name);
}

function openPaymentForm(partyType = '', partyName = '') {
  const resolvedType = partyType === 'Supplier' ? 'Supplier' : 'Customer';
  const names = (resolvedType === 'Supplier' ? state.suppliers : state.customers).map(p => p.name);
  const partyOptions = names.length ? names : [resolvedType === 'Supplier' ? 'No suppliers yet' : 'Walk-in customer'];
  const accountIsFixed = Boolean(partyType && partyName);
  const accountFields = accountIsFixed
    ? `<input type="hidden" name="payment-party-type" value="${esc(partyType)}"><input type="hidden" name="payment-party" value="${esc(partyName)}"><div class="field full"><label>Payment account</label><div class="accounting-fixed-account">${esc(partyType)} · ${esc(partyName)}</div></div>`
    : `${selectField('payment-party-type', 'Account type', ['Customer', 'Supplier'], resolvedType)}${selectField('payment-party', 'Account', partyOptions, partyName || partyOptions[0])}`;
  const content = `${accountFields}<div class="form-grid">${inputField('payment-amount', 'Amount (TZS)', '', 'number', true)}${selectField('payment-method', 'Method', ['Cash', 'M-Pesa', 'Bank transfer', 'Card'])}${inputField('payment-date', 'Date', '', 'date', true, today())}${inputField('payment-memo', 'Note', 'Optional reference')}</div>${renderAttachmentUploader([], 'record-payment')}`;
  openDialog('record-payment', 'Record payment', 'Record money received from a customer or paid to a supplier.', content);
}

function openAccountLedger(partyType, partyName) {
  const account = (partyType === 'Supplier' ? state.suppliers : state.customers).find(item => item.name === partyName);
  if (!account) return;
  const entries = state.entries.filter(entry => entry.partyType === partyType && entry.party === partyName).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const rows = entries.map(entry => {
    const hasAtts = Array.isArray(entry.attachments) && entry.attachments.length > 0;
    const attBtn = hasAtts ? ` <button type="button" class="status-pill status-attachment" data-action="view-entry-attachments" data-id="${esc(entry.id)}" style="cursor:pointer;margin-left:6px" title="View ${entry.attachments.length} attachment(s)">📎 ${entry.attachments.length}</button>` : '';
    return `<tr><td>${dateLabel(entry.date)}</td><td><span class="ledger-direction ${String(entry.type).toLowerCase()}">${esc(entry.type)}</span></td><td><strong>${money(entry.amount)}</strong></td><td>${esc(entry.memo || '—')}${attBtn}</td><td><small>${esc(entry.id)}</small></td></tr>`;
  }).join('') || emptyRow(5, 'No transactions recorded for this account yet');
  const signed = Number(account.balance) || 0, amount = Math.abs(signed), label = partyType === 'Customer' ? (signed < 0 ? 'Customer credit' : 'Receivable') : (signed < 0 ? 'Payable' : 'Supplier credit');
  openModal(`${esc(partyName)} · ${partyType} ledger`, `${esc(account.id)} · ${entries.length} transaction${entries.length === 1 ? '' : 's'}`, `<div class="account-balance-card"><small>Current ${label.toLowerCase()}</small><strong>${money(amount)}</strong><span>${esc(account.phone || account.email || 'Account balance')}</span></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Date</th><th>Entry</th><th>Amount</th><th>Memo</th><th>Reference</th></tr></thead><tbody>${rows}</tbody></table></div>`, `Close`, `<button type="button" class="button" data-action="record-payment" data-party-type="${esc(partyType)}" data-party-name="${esc(partyName)}">Add payment</button><button type="button" class="button" data-action="reconcile-account" data-party-type="${esc(partyType)}" data-party-name="${esc(partyName)}">Reconcile</button>`);
}

function openAccountReconcile(partyType, partyName) {
  const account = (partyType === 'Supplier' ? state.suppliers : state.customers).find(item => item.name === partyName);
  if (!account) return;
  const current = partyType === 'Customer' ? Math.max(0, Number(account.balance) || 0) : Math.max(0, -(Number(account.balance) || 0));
  const label = partyType === 'Customer' ? 'Expected receivable balance' : 'Expected supplier payable';
  openDialog('account-reconcile', `Reconcile ${esc(partyName)}`, `Enter the balance confirmed for this ${partyType.toLowerCase()} account. The difference will be recorded only on this account.`, `${inputField('reconcile-balance', `${label} (TZS)`, '', 'number', true, current)}${inputField('reconcile-date', 'Reconciliation date', '', 'date', true, today())}${inputField('reconcile-note', 'Reference / note', 'e.g. Statement closing balance')}`, 'Reconcile account');
  const form = document.getElementById('modal-content'); form.dataset.partyType = partyType; form.dataset.partyName = partyName;
}

function openOrderForm(existing = null) {
  const products = activeProducts();
  if (!products.length && !existing) { toast('Add an active product to Inventory before creating a sales order'); return; }
  const names = [...new Set([...state.customers.filter(c => c.status !== 'Inactive').map(c => c.name), ...(existing?.customer ? [existing.customer] : [])])];
  const initialMethod = existing?.paymentMethod || existing?.posMethod || 'Cash';
  const d = existing?.delivery || {};
  const shipOpen = getEffectiveBusinessMode() === 'wholesale' || Boolean(d.status || d.driver || d.address || d.vehicle);
  const shippingSection = `
    <details class="order-shipping-details"${shipOpen ? ' open' : ''}>
      <summary>🚚 Shipping &amp; Delivery Details ${d.status ? `· ${esc(d.status)}` : '(Optional)'}</summary>
      <div class="form-grid" style="margin-top:10px">
        ${selectField('order-delivery-status', 'Delivery status', ['', 'Pending Dispatch', 'Dispatched / In Transit', 'Delivered', 'Customer Pickup'], d.status || (getEffectiveBusinessMode() === 'wholesale' ? 'Pending Dispatch' : ''))}
        ${inputField('order-delivery-date', 'Delivery date', '', 'date', false, d.date || '')}
        ${inputField('order-delivery-driver', 'Driver / Courier', 'e.g. Juma / Bodaboda', 'text', false, d.driver || '')}
        ${inputField('order-delivery-vehicle', 'Vehicle / Waybill #', 'e.g. T 412 DQX', 'text', false, d.vehicle || '')}
        <div class="field full">
          <label for="order-delivery-address">Delivery destination / address</label>
          <input id="order-delivery-address" name="order-delivery-address" type="text" value="${esc(d.address || '')}" placeholder="e.g. Kariakoo, Shop #14">
        </div>
      </div>
    </details>
  `;
  const content = `<div class="form-grid">${selectField('order-customer', 'Customer', ['Walk-in customer', ...names], existing?.customer || 'Walk-in customer')}${inputField('order-date', 'Order date', '', 'date', true, existing?.date || today())}${selectField('order-method', 'Payment method', salesPaymentMethods, initialMethod)}</div><div id="order-credit-banner" class="order-credit-banner" hidden></div><div class="transaction-lines" id="order-product-lines"></div>${transactionProductPicker('order')}${transactionPaymentSummary('order')}${shippingSection}${renderAttachmentUploader(existing?.attachments || [], 'order')}`;
  openDialog(existing ? 'edit-order' : 'new-order', existing ? `${existing.source === 'POS' ? 'Edit POS sale' : 'Edit sales order'}` : 'Create sales order', existing ? `Update ${esc(existing.id)}. Finalized sales update inventory and the customer account.` : 'Choose the customer, order date, and payment method, then search to add products. The order will be saved as a draft.', content, existing ? 'Save changes' : 'Save draft');
  const form = document.getElementById('modal-content');
  if (existing) {
    form.dataset.recordId = existing.id;
    document.getElementById('order-discount').value = existing.discount || 0;
    document.getElementById('order-additional').value = existing.additionalCharges || 0;
    document.getElementById('order-paid').value = existing.paid || 0;
    const methodEl = document.getElementById('order-method');
    if (methodEl) methodEl.value = initialMethod;
    const bankDepEl = document.getElementById('order-bank-deposited');
    if (bankDepEl) bankDepEl.value = existing.bankDeposited !== undefined && existing.bankDeposited !== null ? existing.bankDeposited : '';
    seedTransactionLineValues('order', existing.items || [], 'unitPrice');
  }
  updateOrderCreditBanner();
}

function openPurchaseForm(existing = null) {
  const products = activeProducts();
  const activeSuppliers = state.suppliers.filter(supplier => supplier.status !== 'Inactive');
  if ((!products.length || !activeSuppliers.length) && !existing) { toast('Add an active product and supplier before creating a purchase order'); return; }
  const supplierNames = [...new Set([...activeSuppliers.map(p => p.name), ...(existing?.supplier ? [existing.supplier] : [])])];
  const rawDate = String(existing?.date || today()).trim();
  const safeDate = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : today();
  const content = `<div class="form-grid">${selectField('purchase-supplier', 'Supplier', supplierNames, existing?.supplier || supplierNames[0])}${inputField('purchase-date', 'Order date', '', 'date', true, safeDate)}</div><div class="transaction-lines" id="purchase-product-lines"></div>${transactionProductPicker('purchase')}${transactionPaymentSummary('purchase')}${renderAttachmentUploader(existing?.attachments || [], 'purchase')}`;
  openDialog(existing ? 'edit-purchase' : 'new-purchase', 'Purchase order', existing ? `Update ${esc(existing.id)}. Received purchases adjust stock and the supplier account.` : 'Choose the supplier and date, then search to add as many products as needed. Receive the order to update stock.', content, existing ? 'Save changes' : 'Save purchase order');
  const form = document.getElementById('modal-content');
  if (existing) {
    form.dataset.recordId = existing.id;
    const discEl = document.getElementById('purchase-discount');
    const addEl = document.getElementById('purchase-additional');
    const paidEl = document.getElementById('purchase-paid');
    const methodEl = document.getElementById('purchase-method');
    if (discEl) discEl.value = Number(existing.discount) || 0;
    if (addEl) addEl.value = Number(existing.additionalCharges) || 0;
    if (paidEl) paidEl.value = Number(existing.paid) || 0;
    if (methodEl) {
      const m = existing.paymentMethod || 'Cash';
      if (![...methodEl.options].some(o => o.value === m)) {
        const opt = document.createElement('option');
        opt.value = m; opt.textContent = m;
        methodEl.append(opt);
      }
      methodEl.value = m;
    }
    seedTransactionLineValues('purchase', existing.lines || existing.items || [], 'unitCost');
  }
}

function openExpenseForm(existing = null) {
  const isPaid = existing ? Boolean(existing.paid) : true;
  const expDate = existing?.date || today();
  const payDate = existing?.paymentDate || (isPaid ? expDate : today());
  const payMethod = existing?.paymentMethod || 'Cash';

  const pastPayees = [...new Set([
    ...(state.expenses || []).map(e => e.forWhom).filter(Boolean),
    ...(state.suppliers || []).map(s => s.name).filter(Boolean),
    ...(state.users || []).map(u => u.name).filter(Boolean)
  ])];
  const commonPurposes = [...new Set([
    'Rent', 'Electricity & Utilities', 'Transport & Fuel', 'Staff Allowance / Meals',
    'Maintenance & Repairs', 'Internet & Airtime', 'Office Supplies', 'Delivery & Logistics',
    'Taxes & Licenses', 'Cleaning & Security', 'Marketing', 'Miscellaneous',
    ...(state.expenses || []).map(e => e.purpose).filter(Boolean)
  ])];

  const payeeListHtml = `<datalist id="expense-payee-list">${pastPayees.map(v => `<option value="${esc(v)}"></option>`).join('')}</datalist>`;
  const purposeListHtml = `<datalist id="expense-purpose-list">${commonPurposes.map(v => `<option value="${esc(v)}"></option>`).join('')}</datalist>`;

  const content = `
    ${payeeListHtml}${purposeListHtml}
    <div class="form-grid">
      <div class="field">
        <label for="expense-date">Expense Date *</label>
        <input id="expense-date" name="expense-date" type="date" value="${esc(expDate)}" required>
      </div>
      <div class="field">
        <label for="expense-amount">Amount (${esc(state.currency || 'TZS')}) *</label>
        <input id="expense-amount" name="expense-amount" type="number" min="1" step="any" placeholder="e.g. 50000" value="${existing ? esc(existing.amount) : ''}" required>
      </div>
    </div>
    <div class="form-grid">
      <div class="field">
        <label for="expense-for-whom">Expense For Whom *</label>
        <input id="expense-for-whom" name="expense-for-whom" type="text" list="expense-payee-list" placeholder="e.g. TANESCO, Juma Driver, Landlord" value="${esc(existing?.forWhom || '')}" required autocomplete="off">
      </div>
      <div class="field">
        <label for="expense-purpose">For What Purpose *</label>
        <input id="expense-purpose" name="expense-purpose" type="text" list="expense-purpose-list" placeholder="e.g. Electricity bill, Fuel, Rent" value="${esc(existing?.purpose || '')}" required autocomplete="off">
      </div>
    </div>
    <div class="field">
      <label for="expense-notes">Expense Notes (optional)</label>
      <textarea id="expense-notes" name="expense-notes" rows="2" placeholder="Add receipt number, extra context, or remarks…">${esc(existing?.notes || '')}</textarea>
    </div>
    <div class="expense-paid-card">
      <label class="expense-paid-toggle" for="expense-paid-checkbox">
        <input id="expense-paid-checkbox" name="expense-paid" type="checkbox" ${isPaid ? 'checked' : ''}>
        <span>This expense has been paid</span>
      </label>
      <div class="expense-payment-fields" id="expense-payment-fields" ${isPaid ? '' : 'hidden'}>
        <div class="field">
          <label for="expense-payment-date">Date of Payment *</label>
          <input id="expense-payment-date" name="expense-payment-date" type="date" value="${esc(payDate)}" ${isPaid ? 'required' : ''}>
        </div>
        ${selectField('expense-payment-method', 'Payment Method', ['Cash', 'M-Pesa', 'Tigo Pesa', 'Airtel Money', 'Bank transfer', 'Card', 'Cheque'], payMethod)}
      </div>
    </div>
    ${renderAttachmentUploader(existing?.attachments || [], 'expense')}
  `;

  openDialog(
    'save-expense',
    existing ? `Edit Expense · ${existing.id}` : 'Record Expense (Fast Entry)',
    existing ? 'Update expense details, payment status, or receipt attachments.' : 'Log business expenses quickly with optional receipt or document attachments.',
    content,
    existing ? 'Save Changes' : 'Save Expense'
  );
  const form = document.getElementById('modal-content');
  if (form) {
    if (existing) form.dataset.recordId = existing.id;
    else delete form.dataset.recordId;
  }
  setTimeout(() => document.getElementById('expense-for-whom')?.focus(), 40);
}

function openExpenseDetail(expense) {
  if (!expense) return;
  const isPaid = Boolean(expense.paid);
  const attsHTML = renderAttachmentsGallery(expense.attachments || [], { scope: 'expense', recordId: expense.id, canAdd: true });
  const content = `
    <div style="display:flex;flex-direction:column;gap:12px">
      <div style="background:var(--bg-subtle, #f8fafc);padding:12px 14px;border-radius:10px;border:1px solid var(--line, #e2e8f0);display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:12.5px">
        <div><small class="muted" style="display:block">Expense Date</small><strong>${dateLabel(expense.date)}</strong></div>
        <div><small class="muted" style="display:block">Amount</small><strong style="font-size:15px">${money(expense.amount)}</strong></div>
        <div><small class="muted" style="display:block">Expense For Whom</small><strong>${esc(expense.forWhom || '—')}</strong></div>
        <div><small class="muted" style="display:block">Purpose</small><strong>${esc(expense.purpose || '—')}</strong></div>
        <div><small class="muted" style="display:block">Payment Status</small><span class="status-pill ${isPaid ? 'paid' : 'pending'}">${isPaid ? 'Paid' : 'Unpaid'}</span></div>
        <div><small class="muted" style="display:block">Date of Payment</small><strong>${isPaid && expense.paymentDate ? `${dateLabel(expense.paymentDate)}${expense.paymentMethod ? ` (${esc(expense.paymentMethod)})` : ''}` : 'Not paid yet'}</strong></div>
      </div>
      ${expense.notes ? `
      <div style="background:var(--bg-subtle, #f8fafc);padding:10px 14px;border-radius:8px;border:1px solid var(--line, #e2e8f0)">
        <small class="muted" style="display:block;margin-bottom:4px">Expense Notes</small>
        <p style="margin:0;font-size:13px;white-space:pre-wrap">${esc(expense.notes)}</p>
      </div>` : ''}
      ${attsHTML}
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:4px">
        ${!isPaid ? `<button type="button" class="button primary" data-action="mark-expense-paid" data-id="${esc(expense.id)}">✓ Mark as Paid</button>` : ''}
        <button type="button" class="button" data-action="edit-expense" data-id="${esc(expense.id)}">✎ Edit Expense</button>
      </div>
    </div>
  `;
  openModal(`Expense Details · ${esc(expense.id)}`, `${esc(expense.forWhom || '')} · ${esc(expense.purpose || '')}`, content, 'Close');
}

function openMarkExpensePaidDialog(expense) {
  if (!expense) return;
  const content = `
    <div style="margin-bottom:10px;padding:10px 12px;border-radius:8px;background:var(--bg-subtle, #f8fafc);border:1px solid var(--line, #e2e8f0);font-size:12.5px">
      <strong>${esc(expense.forWhom)}</strong> — ${esc(expense.purpose)} · <strong>${money(expense.amount)}</strong>
    </div>
    <div class="form-grid">
      <div class="field">
        <label for="mark-expense-payment-date">Date of Payment *</label>
        <input id="mark-expense-payment-date" name="mark-expense-payment-date" type="date" value="${esc(today())}" required>
      </div>
      ${selectField('mark-expense-payment-method', 'Payment Method', ['Cash', 'M-Pesa', 'Tigo Pesa', 'Airtel Money', 'Bank transfer', 'Card', 'Cheque'], expense.paymentMethod || 'Cash')}
    </div>
    ${renderAttachmentUploader(expense.attachments || [], 'expense')}
  `;
  openDialog('mark-expense-paid', `Mark Expense Paid · ${esc(expense.id)}`, 'Confirm the date of payment and optionally attach a payment receipt.', content, 'Confirm Paid');
  const form = document.getElementById('modal-content');
  if (form) form.dataset.recordId = expense.id;
}

function openNoticeForm(existing = null) {
  const isAdmin = isWorkspaceAdministrator();
  const content = `
    <div class="form-grid">
      <div class="field full">
        <label for="notice-title">Announcement Title *</label>
        <input id="notice-title" name="notice-title" type="text" placeholder="e.g. Stock delivery arriving at 2 PM" value="${esc(existing?.title || '')}" required>
      </div>
      <div class="field">
        <label for="notice-priority">Priority</label>
        <select id="notice-priority" name="notice-priority">
          <option value="General" ${(existing?.priority || 'General') === 'General' ? 'selected' : ''}>General</option>
          <option value="Important" ${existing?.priority === 'Important' ? 'selected' : ''}>Important</option>
          <option value="Urgent" ${existing?.priority === 'Urgent' ? 'selected' : ''}>Urgent</option>
        </select>
      </div>
      ${isAdmin ? `
      <div class="field" style="display:flex;align-items:flex-end;padding-bottom:6px">
        <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-weight:700">
          <input type="checkbox" name="notice-pinned" ${existing?.pinned ? 'checked' : ''}>
          <span>📌 Pin to top of Notice Board</span>
        </label>
      </div>
      ` : `
      <div class="field" style="display:flex;align-items:flex-end">
        <small class="field-hint">Your notice will be sent to the Administrator for approval before appearing to all staff.</small>
      </div>
      `}
      <div class="field full">
        <label for="notice-message">Message *</label>
        <textarea id="notice-message" name="notice-message" rows="4" placeholder="Write your announcement or update for the team…" required>${esc(existing?.message || '')}</textarea>
      </div>
    </div>
  `;
  openDialog(
    'save-notice',
    existing ? 'Edit Announcement' : (isAdmin ? 'Post Team Announcement' : 'Submit Notice for Approval'),
    existing ? 'Update the announcement shown on the Dashboard Notice Board.' : (isAdmin ? 'Published immediately to all team members across every device.' : 'An Administrator will review and approve your announcement.'),
    content,
    existing ? 'Save Changes' : (isAdmin ? 'Publish Announcement' : 'Submit for Approval')
  );
  const form = document.getElementById('modal-content');
  if (form) {
    if (existing) form.dataset.recordId = existing.id;
    else delete form.dataset.recordId;
  }
  setTimeout(() => document.getElementById('notice-title')?.focus(), 40);
}

function transactionProductPicker(kind) {
  return `<div class="transaction-product-search"><div class="field"><label for="${kind}-product-search">＋ Add products</label><div class="transaction-search-row"><input id="${kind}-product-search" type="search" autocomplete="off" placeholder="Click to browse or type product name, SKU, or category…" data-transaction-search="${kind}"><button type="button" class="button primary small transaction-add-btn" data-action="add-transaction-product-btn" data-kind="${kind}">＋ Add</button></div></div><div class="transaction-suggestions" id="${kind}-product-suggestions" hidden></div></div>`;
}

function transactionPaymentSummary(kind) {
  const purchaseMethodField = kind === 'purchase' ? selectField('purchase-method', 'Payment method', ['Cash', 'M-Pesa', 'Bank transfer', 'Card'], 'Cash') : '';
  const showOrderBank = kind === 'order' && shouldShowOrderBankDeposit();
  const orderBankField = showOrderBank ? `<div class="field"><label for="order-bank-deposited">🏦 Amount sent to bank</label><input id="order-bank-deposited" name="order-bank-deposited" type="number" min="0" step="any" placeholder="Optional (deposited)" value=""></div>` : '';
  const orderBankSummaryRow = showOrderBank ? `<div class="transaction-summary-row transaction-bank-row"><span>🏦 Sent to bank</span><strong data-summary-bank>—</strong></div>` : '';
  return `<section class="transaction-summary" data-transaction-summary="${kind}"><h3>Payment summary</h3><div class="transaction-summary-row"><span>Products subtotal</span><strong data-summary-subtotal>${money(0)}</strong></div><div class="form-grid transaction-adjustments">${inputField(`${kind}-discount`, 'Discount (fixed amount)', '0', 'number', false, 0)}${inputField(`${kind}-additional`, 'Additional charges (shipping, etc.)', '0', 'number', false, 0)}${inputField(`${kind}-paid`, 'Amount paid', '0', 'number', false, 0)}${purchaseMethodField}${orderBankField}<div class="field"><label>Payment status</label><div class="transaction-status" data-summary-status>Due</div></div></div><div class="transaction-summary-row"><span>Discount</span><strong data-summary-discount>${money(0)}</strong></div><div class="transaction-summary-row"><span>Additional charges</span><strong data-summary-additional>${money(0)}</strong></div><div class="transaction-summary-row transaction-total"><span>Total to pay</span><strong data-summary-total>${money(0)}</strong></div><div class="transaction-summary-row"><span>Amount paid</span><strong data-summary-paid>${money(0)}</strong></div><div class="transaction-summary-row"><span>Balance due</span><strong data-summary-balance>${money(0)}</strong></div>${orderBankSummaryRow}</section>`;
}

function transactionLineTotals(kind) {
  const host = document.getElementById(`${kind}-product-lines`);
  const lines = [...(host?.querySelectorAll('.transaction-product-line') || [])];
  const subtotal = lines.reduce((sum, row) => sum + (Number(row.querySelector('[data-line-qty]')?.value) || 0) * (Number(row.querySelector('[data-line-price]')?.value) || 0), 0);
  const discountInput = document.getElementById(`${kind}-discount`), extraInput = document.getElementById(`${kind}-additional`), paidInput = document.getElementById(`${kind}-paid`);
  const discount = Math.max(0, Number(discountInput?.value) || 0), additional = Math.max(0, Number(extraInput?.value) || 0);
  const total = Math.max(0, subtotal - discount + additional), paid = Math.max(0, Number(paidInput?.value) || 0), balance = Math.max(0, total - paid);
  const summary = document.querySelector(`[data-transaction-summary="${kind}"]`);
  if (!summary) return { lines, subtotal, discount, additional, total, paid, balance };
  summary.querySelector('[data-summary-subtotal]').textContent = money(subtotal);
  summary.querySelector('[data-summary-discount]').textContent = `− ${money(discount)}`;
  summary.querySelector('[data-summary-additional]').textContent = money(additional);
  summary.querySelector('[data-summary-total]').textContent = money(total);
  summary.querySelector('[data-summary-paid]').textContent = money(paid);
  summary.querySelector('[data-summary-balance]').textContent = money(balance);
  summary.querySelector('[data-summary-status]').textContent = total <= 0 || paid >= total ? 'Fully paid' : paid > 0 ? 'Partially paid' : 'Due';
  if (kind === 'order') {
    const bankOut = summary.querySelector('[data-summary-bank]');
    const bankInput = document.getElementById('order-bank-deposited');
    if (bankOut && bankInput) {
      const rawBank = String(bankInput.value ?? '').trim();
      if (rawBank === '') {
        bankOut.textContent = 'Not entered';
        bankOut.className = 'muted';
      } else {
        const bVal = Math.max(0, Number(rawBank) || 0);
        const bDiff = bVal - total;
        if (bDiff > 0) {
          bankOut.textContent = `${money(bVal)} (+${money(bDiff)} above total)`;
          bankOut.className = 'bank-txt-excess';
        } else if (bDiff < 0) {
          bankOut.textContent = `${money(bVal)} (−${money(Math.abs(bDiff))} short)`;
          bankOut.className = 'bank-txt-short';
        } else {
          bankOut.textContent = `${money(bVal)} (Balanced ✓)`;
          bankOut.className = 'bank-txt-balanced';
        }
      }
    }
    updateOrderCreditBanner();
  }
  return { lines, subtotal, discount, additional, total, paid, balance };
}

function addTransactionProduct(kind, productId, line = null, silent = false) {
  let product = state.products.find(item => item.id === productId);
  const host = document.getElementById(`${kind}-product-lines`);
  if (!host) return;
  if (!product) {
    if (!line) return;
    // Allow editing existing orders/purchases even if an older product was later deleted from catalog
    product = {
      id: productId || line.productId || line.product || 'REMOVED',
      name: line.product || line.name || productId || 'Removed product',
      price: Number(line.unitPrice) || 0,
      cost: Number(line.unitCost) || 0,
      stock: 0,
      unit: ''
    };
  }
  const safeProdId = String(product.id);
  // Sales orders preserve each selection as its own line in the order entered.
  // Purchase orders retain their existing behavior of combining repeated products.
  const existing = kind === 'order' ? null : host.querySelector(`[data-product-id="${CSS.escape(safeProdId)}"]`);
  let targetRow = existing;
  let updatedQty = 1;
  if (existing) {
    const qty = existing.querySelector('[data-line-qty]');
    updatedQty = (Number(qty.value) || 0) + 1;
    qty.value = updatedQty;
  } else {
    if (host.querySelector('.transaction-empty')) host.innerHTML = '';
    const isPurchase = kind === 'purchase';
    const price = kind === 'order' ? Number(product.price) || 0 : Number(product.cost) || 0;
    const row = document.createElement('div');
    row.className = `transaction-product-line${isPurchase ? ' is-purchase-line' : ''}`;
    row.dataset.productId = safeProdId;
    const initialQty = Number(line?.qty) > 0 ? Number(line.qty) : 1;
    updatedQty = initialQty;
    const linePrice = line?.[kind === 'order' ? 'unitPrice' : 'unitCost'];
    const initialPrice = Number.isFinite(Number(linePrice)) ? Number(linePrice) : price;
    const currentSellPrice = Number(product.price) || 0;
    const initialSellPrice = Number.isFinite(Number(line?.sellingPrice)) ? Number(line.sellingPrice) : currentSellPrice;
    const sellPriceField = isPurchase
      ? `<label class="transaction-number"><span>Selling price <em class="tx-margin-tag" data-line-margin></em></span><input type="number" min="0" step="any" value="${initialSellPrice}" data-line-sell-price data-orig-sell-price="${currentSellPrice}" aria-label="${esc(product.name)} selling price"></label>`
      : '';
    row.innerHTML = `<div class="transaction-product-copy"><strong>${esc(product.name)}</strong><small>${esc(safeProdId)} · Cost ${money(Number(product.cost) || 0)}${isPurchase ? ` · Sell ${money(currentSellPrice)}` : ''} · Stock ${Number(product.stock) || 0} ${esc(product.unit || '')}</small></div><label class="transaction-number"><span>Qty</span><input type="number" min="0.01" step="any" value="${initialQty}" data-line-qty aria-label="${esc(product.name)} quantity"></label><label class="transaction-number"><span>${kind === 'order' ? 'Unit price' : 'Unit cost'}</span><input type="number" min="0" step="any" value="${initialPrice}" data-line-price aria-label="${esc(product.name)} unit ${kind === 'order' ? 'price' : 'cost'}"></label>${sellPriceField}<strong class="transaction-line-total" data-line-total>${money(initialQty * initialPrice)}</strong><button type="button" class="transaction-remove" data-action="remove-transaction-product" data-kind="${kind}" aria-label="Remove ${esc(product.name)}">×</button>`;
    host.append(row);
    targetRow = row;
    if (kind !== 'order') {
      [...host.querySelectorAll('.transaction-product-line')].sort((a, b) => compareProductNames(a.querySelector('.transaction-product-copy strong').textContent, b.querySelector('.transaction-product-copy strong').textContent)).forEach(lineEl => host.append(lineEl));
    }
  }
  const search = document.getElementById(`${kind}-product-search`), suggestions = document.getElementById(`${kind}-product-suggestions`);
  if (!silent && search) { search.value = ''; search.focus(); }
  if (suggestions) { suggestions.hidden = true; suggestions.innerHTML = ''; }
  updateTransactionLines(kind);
  if (!silent && targetRow) {
    targetRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    targetRow.classList.remove('is-just-added');
    void targetRow.offsetWidth;
    targetRow.classList.add('is-just-added');
    toast(existing ? `✓ ${product.name} qty updated to ${updatedQty}` : `✓ Added "${product.name}"`);
  }
}

function updateTransactionLines(kind) {
  document.querySelectorAll(`#${kind}-product-lines .transaction-product-line`).forEach(row => {
    const qty = Number(row.querySelector('[data-line-qty]')?.value) || 0;
    const price = Number(row.querySelector('[data-line-price]')?.value) || 0;
    row.querySelector('[data-line-total]').textContent = money(qty * price);
    if (kind === 'purchase') {
      const sellEl = row.querySelector('[data-line-sell-price]');
      const marginEl = row.querySelector('[data-line-margin]');
      if (sellEl && marginEl) {
        const sell = Number(sellEl.value);
        if (Number.isFinite(sell) && price > 0) {
          if (sell < price) {
            marginEl.textContent = '⚠ Below cost';
            marginEl.className = 'tx-margin-tag is-loss';
          } else {
            const pct = Math.round(((sell - price) / price) * 100);
            marginEl.textContent = `+${pct}%`;
            marginEl.className = `tx-margin-tag ${pct >= 15 ? 'is-good' : 'is-thin'}`;
          }
        } else {
          marginEl.textContent = '';
          marginEl.className = 'tx-margin-tag';
        }
      }
    }
  });
  transactionLineTotals(kind);
}

function seedTransactionLineValues(kind, items, priceKey) {
  if (kind === 'order') {
    for (const item of items) addTransactionProduct(kind, item.productId, item, true);
    updateTransactionLines(kind);
    return;
  }
  const grouped = new Map();
  for (const item of items) {
    if (!item) continue;
    const key = String(item.productId || item.id || item.product || '');
    if (!key) continue;
    const entry = grouped.get(key) || { qty: 0, value: 0, sample: item };
    const qty = Number(item.qty) || 0;
    entry.qty += qty;
    entry.value += qty * (Number(item[priceKey]) || 0);
    grouped.set(key, entry);
  }
  for (const [productId, entry] of grouped) {
    addTransactionProduct(kind, productId, entry.sample, true);
    const row = document.querySelector(`#${kind}-product-lines [data-product-id="${CSS.escape(productId)}"]`);
    if (!row) continue;
    row.querySelector('[data-line-qty]').value = entry.qty;
    const avgPrice = entry.qty ? Math.round((entry.value / entry.qty) * 100) / 100 : 0;
    row.querySelector('[data-line-price]').value = avgPrice;
  }
  updateTransactionLines(kind);
}

function getMatchingTransactionProducts(kind, term) {
  const query = String(term || '').trim().toLocaleLowerCase();
  const all = activeProducts();
  if (!query) {
    // When empty on purchases, prioritize Out of stock & Low stock items first for quick restocking
    const ranked = kind === 'purchase'
      ? [...all].sort((a, b) => {
          const rank = p => (Number(p.stock) || 0) <= 0 ? 0 : (Number(p.stock) || 0) <= (Number(p.low) || 0) ? 1 : 2;
          return rank(a) - rank(b) || compareProductNames(a.name, b.name);
        })
      : all;
    return ranked.slice(0, 15);
  }
  return all.filter(product => {
    const hay = `${product.name || ''} ${product.id || ''} ${product.sku || ''} ${product.category || ''} ${product.batchNumber || ''}`.toLocaleLowerCase();
    return hay.includes(query);
  }).slice(0, 15);
}

function renderTransactionSuggestions(kind, term, showWhenEmpty = false) {
  const target = document.getElementById(`${kind}-product-suggestions`); if (!target) return;
  const query = String(term || '').trim();
  if (!query && !showWhenEmpty) { target.hidden = true; target.innerHTML = ''; return; }
  const matches = getMatchingTransactionProducts(kind, query);
  target.innerHTML = matches.length ? matches.map(product => {
    const st = getProductStockStatus(product);
    return `<button type="button" class="transaction-suggestion" data-action="select-transaction-product" data-kind="${kind}" data-id="${esc(product.id)}"><span><strong>${esc(product.name)}</strong><small>${esc(product.sku || product.id)} · ${esc(product.category || 'General')} · Stock ${Number(product.stock) || 0} (${esc(st.label)})</small></span><span class="transaction-suggestion-right"><b>${money(kind === 'order' ? product.price : product.cost)}</b><em class="transaction-add-pill">＋ Add</em></span></button>`;
  }).join('') : '<div class="transaction-empty">No matching products found — check spelling or add the product under Products first.</div>';
  target.hidden = false;
}

function openOrderPayment(id) {
  const order = state.orders.find(o => o.id === id); if (!order) return;
  const bankField = shouldShowOrderBankDeposit()
    ? `<div class="field"><label for="order-payment-bank-deposited">🏦 Amount sent to bank (optional, adds to order)</label><input id="order-payment-bank-deposited" name="order-payment-bank-deposited" type="number" min="0" step="any" placeholder="${order.bankDeposited !== undefined ? `Currently ${money(order.bankDeposited)} banked` : 'e.g. amount deposited for this payment'}" value=""></div>`
    : '';
  openDialog('order-payment', 'Add customer payment', `Record a payment for ${esc(order.id)}.`, `${inputField('order-payment-amount', 'Amount (TZS)', '', 'number', true, Math.max(0, order.total - (order.paid || 0)))}${selectField('order-payment-method', 'Method', ['Cash', 'M-Pesa', 'Bank transfer', 'Card'])}${bankField}${renderAttachmentUploader([], 'order-payment')}`, 'Record payment');
  document.getElementById('modal-content').dataset.recordId = id;
}

function remainingReturnableOrderQty(order, productId) {
  if (!order) return 0;
  const orderedQty = (order.items || [])
    .filter(l => l.productId === productId)
    .reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const refs = new Set([order.id, order.invoiceId].filter(Boolean));
  const alreadyReturned = (state.returns || [])
    .filter(r => refs.has(r.saleId) && r.productId === productId)
    .reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
  return Math.max(0, orderedQty - alreadyReturned);
}

function remainingReturnablePurchaseQty(purchase, productId) {
  if (!purchase) return 0;
  const receivedQty = (purchase.lines || [])
    .filter(l => l.productId === productId)
    .reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const alreadyReturned = (state.purchaseReturns || [])
    .filter(r => (r.purchaseId === purchase.id || r.purchaseOrderId === purchase.id) && r.productId === productId)
    .reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
  return Math.max(0, receivedQty - alreadyReturned);
}

function openOrderReturn(id) {
  const order = state.orders.find(o => o.id === id); if (!order) return;
  const lines = (order.items || []).map(l => {
    const p = state.products.find(x => x.id === l.productId);
    const rem = remainingReturnableOrderQty(order, l.productId);
    return `${l.productId} · ${p ? p.name : (l.product || l.productId)} (returnable: ${rem})`;
  });
  openDialog('order-return', 'Manage return', `Record returned items for ${esc(order.id)}.`, `${selectField('return-product', 'Product', lines)}${inputField('return-qty', 'Quantity returned', '', 'number', true, 1)}${inputField('return-reason', 'Reason', 'Optional note')}<div class="field"><label><input type="checkbox" name="return-restock" checked> Restock returned items</label></div>`, 'Save return');
  document.getElementById('modal-content').dataset.recordId = id;
}

function openOrderDiscrepancies(id) {
  let order = state.orders.find(o => o.id === id);
  if (!order) {
    const sale = state.sales.find(s => s.id === id || s.orderId === id);
    if (sale) {
      order = state.orders.find(o => o.id === sale.orderId || o.invoiceId === sale.id) || sale;
    }
  }
  if (!order) return;

  const discrepancies = order.discrepancies || [];
  const items = order.items || [];

  const productOptions = [
    `<option value="">-- Select affected product from order --</option>`,
    ...items.map(l => {
      const p = state.products.find(x => x.id === l.productId);
      const name = p?.name || l.product || l.productName || l.productId;
      return `<option value="${esc(l.productId)}" data-name="${esc(name)}" data-qty="${l.qty}">${esc(name)} (Ordered: ${l.qty})</option>`;
    }),
    `<option value="__general__" data-name="General Delivery Issue" data-qty="1">General Delivery / Entire Order</option>`
  ].join('');

  let existingList = '';
  if (discrepancies.length > 0) {
    existingList = `
      <div style="margin-bottom:18px">
        <div style="font-size:13px;font-weight:800;color:#0a1e36;margin-bottom:8px;display:flex;align-items:center;justify-content:space-between">
          <span>⚠️ Logged Delivery Mistakes (${discrepancies.length})</span>
          <span style="font-size:11px;font-weight:600;color:#64748b">${discrepancies.filter(d => d.status !== 'Resolved').length} open action(s)</span>
        </div>
        <div style="display:grid;gap:8px">
          ${discrepancies.map(d => `
            <div style="background:#fff7ed;border:1px solid #fdba74;border-radius:8px;padding:10px 12px;font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div style="flex:1;min-width:210px">
                <div style="font-weight:700;color:#9a3412;margin-bottom:3px">
                  ${esc(d.typeLabel || d.type)}: ${esc(d.productName || 'Order item')}
                </div>
                <div style="color:#64748b;font-size:11px">
                  ${d.orderedQty != null && d.deliveredQty != null ? `Ordered: <strong>${d.orderedQty}</strong> | Delivered: <strong>${d.deliveredQty}</strong> | Discrepancy: <strong style="color:#b91c1c">${d.shortageQty ?? (d.orderedQty - d.deliveredQty)}</strong>` : ''}
                  ${d.substitutedProduct ? ` · Sent instead: <strong>${esc(d.substitutedProduct)}</strong>` : ''}
                  ${d.note ? `<br>Note: ${esc(d.note)}` : ''}
                  <div style="font-size:10px;color:#94a3b8;margin-top:2px">Reported by ${esc(d.reportedBy || 'Staff')} on ${dateLabel(d.reportedAt || today())}</div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                <span class="status-pill ${d.status === 'Resolved' ? 'status-paid' : 'status-issue'}" style="font-size:10px">${esc(d.status || 'Action Required')}</span>
                <button type="button" class="button small" data-action="toggle-discrepancy-status" data-id="${esc(order.id)}" data-disc-id="${esc(d.id)}" style="font-size:10.5px;padding:3px 7px" title="Toggle status">
                  ${d.status === 'Resolved' ? 'Reopen' : '✓ Mark resolved'}
                </button>
                <button type="button" class="button small danger-action" data-action="delete-discrepancy" data-id="${esc(order.id)}" data-disc-id="${esc(d.id)}" style="font-size:10.5px;padding:3px 7px" title="Delete record">✕</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0">
    `;
  }

  const formFields = `
    ${existingList}
    <div style="font-size:13px;font-weight:800;color:#0a1e36;margin-bottom:10px">
      ＋ Record New Delivery Mistake / Discrepancy
    </div>
    <div class="field">
      <label for="disc-product">Product from this order</label>
      <select id="disc-product" name="disc-product" class="select-control" required style="width:100%">
        ${productOptions}
      </select>
    </div>
    <div class="field">
      <label for="disc-type">What mistake happened?</label>
      <select id="disc-type" name="disc-type" class="select-control" required style="width:100%">
        <option value="missing">1. Forgotten / Missing from Delivery (Product left behind)</option>
        <option value="wrong-qty">2. Wrong Quantity Delivered (Mismatch between ordered & delivered)</option>
        <option value="wrong-product">3. Wrong Product Sent Instead (Item substitution / incorrect SKU)</option>
        <option value="damaged">4. Damaged or Defective on Delivery</option>
      </select>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <div class="field">
        <label for="disc-ordered-qty">Ordered quantity</label>
        <input type="number" id="disc-ordered-qty" name="disc-ordered-qty" class="input-control" min="0" value="1" required>
      </div>
      <div class="field">
        <label for="disc-delivered-qty">Actual delivered quantity</label>
        <input type="number" id="disc-delivered-qty" name="disc-delivered-qty" class="input-control" min="0" value="0" required>
      </div>
    </div>
    <div class="field" id="disc-sub-field">
      <label for="disc-substituted">Wrong product sent instead (optional)</label>
      <input type="text" id="disc-substituted" name="disc-substituted" class="input-control" placeholder="e.g. Sent 2L Cooking Oil instead of 1L Olive Oil">
    </div>
    <div class="field">
      <label for="disc-status">Resolution / Action required</label>
      <select id="disc-status" name="disc-status" class="select-control" style="width:100%">
        <option value="Action Required">Action Required (Pending investigation / driver return)</option>
        <option value="Replacement Scheduled">Replacement Scheduled (Deliver missing / correct item)</option>
        <option value="Credit / Refund Due">Credit / Refund Due to Customer</option>
        <option value="Resolved">Resolved (Customer received or accepted adjustment)</option>
      </select>
    </div>
    <div class="field">
      <label for="disc-note">Driver / Delivery note</label>
      <input type="text" id="disc-note" name="disc-note" class="input-control" placeholder="e.g. Customer noted box was missing at drop-off; driver acknowledged">
    </div>
  `;

  openDialog('save-order-discrepancy', 'Delivery Mistakes & Discrepancies', `Order ${esc(order.id)} · ${esc(order.customer)}`, formFields, 'Save mistake record');
  document.getElementById('modal-content').dataset.recordId = order.id;

  setTimeout(() => {
    const prodSelect = document.getElementById('disc-product');
    const orderedQtyInput = document.getElementById('disc-ordered-qty');
    const deliveredQtyInput = document.getElementById('disc-delivered-qty');
    const typeSelect = document.getElementById('disc-type');

    if (prodSelect && orderedQtyInput) {
      prodSelect.addEventListener('change', () => {
        const opt = prodSelect.selectedOptions[0];
        if (opt && opt.dataset.qty) {
          orderedQtyInput.value = opt.dataset.qty;
          if (typeSelect && typeSelect.value === 'missing') {
            deliveredQtyInput.value = '0';
          } else {
            deliveredQtyInput.value = opt.dataset.qty;
          }
        }
      });
    }

    if (typeSelect && deliveredQtyInput) {
      typeSelect.addEventListener('change', () => {
        if (typeSelect.value === 'missing') {
          deliveredQtyInput.value = '0';
        }
      });
    }
  }, 20);
}

function openPurchaseReturn(id) {
  const purchase = state.purchases.find(p => p.id === id); if (!purchase) return;
  const lines = (purchase.lines || []).map(l => {
    const p = state.products.find(x => x.id === l.productId);
    const rem = remainingReturnablePurchaseQty(purchase, l.productId);
    return `${l.productId} · ${p ? p.name : (l.product || l.productId)} (returnable: ${rem})`;
  });
  openDialog('purchase-return', 'Supplier return', `Record returned items to ${esc(purchase.supplier)} for ${esc(purchase.id)}.`, `${selectField('purchase-return-product', 'Product', lines)}${inputField('purchase-return-qty', 'Quantity returned', '', 'number', true, 1)}${inputField('purchase-return-reason', 'Reason', 'Optional note')}`, 'Record return');
  document.getElementById('modal-content').dataset.recordId = id;
}

function switchBranch(id) {
  const branch = state.branches.find(b => b.id === id && b.status !== 'Inactive'); if (!branch) return;
  if (!accessibleBranches().some(item => item.id === branch.id)) { toast('You can only open your assigned branch workspace'); return; }
  if (branch.id === activeBranch.id) return;

  // 1. Save outgoing branch snapshot locally (including its products for instant offline return)
  snapshotCurrentBranch();
  activeBranch = branch;

  // 2. Load target branch's isolated local cache (including its own products — zero cross-branch bleed!)
  const saved = state.branchData?.[id] || {};
  branchCollections.forEach(key => {
    state[key] = structuredClone(saved[key] !== undefined ? saved[key] : (key === 'stocktakeDraft' ? null : []));
  });
  state.activeBranchId = branch.id;
  state.branch = branch.name;
  posCart = [];
  posDraftOrderId = '';
  selectedProductIds.clear();

  // 3. Re-scope cloud sync & product stream to the target branch BEFORE saving locally
  if (typeof setActiveBranchId === 'function') {
    setActiveBranchId(branch.id);
  }
  persistState(state);

  if (!canViewPage(page)) page = 'dashboard';
  pageHistory.length = 0; history.pushState({ erpPage: page }, '', `#${page}`); render(); toast(`Switched to ${branch.name}`);

  // 4. Hydrate target branch's authoritative cloud data & attach isolated real-time streams
  hydrateActiveBranchFromCloud(branch.id);
}

async function handleDialogSubmit(form) {
  const data = new FormData(form);
  const kind = form.dataset.dialogKind;
  const val = key => String(data.get(key) || '').trim();

  if (kind === 'save-order-discrepancy') {
    const orderId = form.dataset.recordId;
    let order = state.orders.find(o => o.id === orderId);
    let sale = state.sales.find(s => s.id === orderId || s.orderId === orderId);
    if (!order && sale) {
      order = state.orders.find(o => o.id === sale.orderId || o.invoiceId === sale.id) || sale;
    }
    if (!order) return;

    const prodId = val('disc-product');
    const type = val('disc-type');
    const orderedQty = Math.max(0, Number(val('disc-ordered-qty')) || 0);
    const deliveredQty = Math.max(0, Number(val('disc-delivered-qty')) || 0);
    const shortageQty = Math.max(0, orderedQty - deliveredQty);
    const substitutedProduct = val('disc-substituted');
    const status = val('disc-status') || 'Action Required';
    const note = val('disc-note');

    let prodName = 'Order item';
    if (prodId === '__general__') {
      prodName = 'General Delivery Issue';
    } else {
      const item = (order.items || []).find(l => l.productId === prodId);
      const prod = state.products.find(p => p.id === prodId);
      prodName = prod?.name || item?.product || item?.productName || prodId || 'Product';
    }

    const typeLabels = {
      'missing': 'Forgotten / Missing Item',
      'wrong-qty': 'Wrong Quantity Delivered',
      'wrong-product': 'Wrong Product Sent',
      'damaged': 'Damaged on Delivery'
    };

    if (!Array.isArray(order.discrepancies)) order.discrepancies = [];

    const newDisc = {
      id: idFor('DISC', order.discrepancies),
      type,
      typeLabel: typeLabels[type] || 'Delivery Discrepancy',
      productId: prodId,
      productName: prodName,
      orderedQty,
      deliveredQty,
      shortageQty,
      substitutedProduct,
      status,
      note,
      reportedAt: today(),
      reportedBy: currentWorkspaceUser().name || 'Staff'
    };

    order.discrepancies.unshift(newDisc);

    // Sync to linked invoice if exists
    if (sale && sale !== order) {
      sale.discrepancies = order.discrepancies;
    }
    if (order.invoiceId) {
      const inv = state.sales.find(s => s.id === order.invoiceId);
      if (inv) inv.discrepancies = order.discrepancies;
    }

    recordActivity('Delivery mistake recorded', `${newDisc.typeLabel} on order ${order.id} (${prodName})`, order.id);
    saveState();
    document.getElementById('app-modal').close();
    render();
    toast(`Delivery mistake logged for order ${order.id}`);
    return;
  }

  if (kind === 'new-product' || kind === 'edit-product') {
    const id = kind === 'edit-product' ? form.dataset.recordId : (val('product-sku') || idFor('SKU', state.products));
    const product = {
      id,
      name: val('product-name'),
      category: val('product-category') || 'General',
      price: Number(val('product-price')) || 0,
      cost: Number(val('product-cost')) || 0,
      stock: Math.max(0, Number(val('product-stock')) || 0),
      low: Math.max(0, Number(val('product-low')) || 0),
      unit: val('product-unit') || 'Piece',
      status: 'Active',
      expiryDate: val('product-expiry') || '',
      batchNumber: val('product-batch') || ''
    };
    const old = state.products.find(p => p.id === id);
    if (old) Object.assign(old, product); else state.products.unshift(product);
    if (!state.productCategories.includes(product.category)) state.productCategories.push(product.category);
    recordActivity(old ? 'Product updated' : 'Product added', product.name, product.id);
    saveState();
    if (typeof window.TideFirebase?.saveProduct === 'function') {
      window.TideFirebase.saveProduct(product);
    }
    document.getElementById('app-modal').close(); render(); toast(old ? 'Product updated' : 'Product added'); return;
  }
  if (kind === 'confirm-write-off') {
    const product = state.products.find(p => p.id === form.dataset.recordId);
    if (!product) return;
    const qty = Math.min(product.stock, Math.max(1, Number(val('writeoff-qty')) || product.stock));
    const reason = val('writeoff-reason') || 'Expired stock disposal';
    const before = product.stock;
    product.stock = Math.max(0, product.stock - qty);
    state.stockMovements.unshift({
      date: new Date().toISOString(),
      productId: product.id,
      reason: `Write-off: ${reason} (Expired ${product.expiryDate || 'N/A'}${product.batchNumber ? ' · Lot ' + product.batchNumber : ''})`,
      before,
      after: product.stock,
      delta: -qty,
      user: currentWorkspaceUser().name || 'Administrator'
    });
    recordActivity('Expired stock written off', `${qty} ${product.unit} of ${product.name}`, product.id);
    saveState();
    syncProductToCloud(product);
    document.getElementById('app-modal').close();
    render();
    toast(`${qty} ${product.unit} of ${product.name} written off`);
    return;
  }
  if (kind === 'confirm-clearance-discount') {
    const product = state.products.find(p => p.id === form.dataset.recordId);
    if (!product) return;
    const newPrice = Math.max(0, Number(val('clearance-price')) || 0);
    const oldPrice = product.price;
    product.price = newPrice;
    recordActivity('Clearance discount applied', `${product.name} discounted from ${money(oldPrice)} to ${money(newPrice)}`, product.id);
    saveState();
    syncProductToCloud(product);
    document.getElementById('app-modal').close();
    render();
    toast(`Selling price for ${product.name} updated to ${money(newPrice)}`);
    return;
  }
  if (kind === 'update-product-expiry') {
    const product = state.products.find(p => p.id === form.dataset.recordId);
    if (!product) return;
    product.expiryDate = val('edit-expiry-date') || '';
    product.batchNumber = val('edit-expiry-batch') || '';
    recordActivity('Product expiry updated', `${product.name} · Expiry: ${product.expiryDate || 'None'} · Batch: ${product.batchNumber || 'None'}`, product.id);
    saveState();
    syncProductToCloud(product);
    document.getElementById('app-modal').close();
    render();
    toast(`Expiry details updated for ${product.name}`);
    return;
  }
  if (kind === 'new-party' || kind === 'edit-party') {
    const editing = kind === 'edit-party', type = val('party-type'), list = type === 'Supplier' ? state.suppliers : state.customers;
    const existing = editing ? list.find(item => item.name === form.dataset.partyName) : null;
    if (editing && !existing) { toast(`${type} account could not be found`); return; }
    if (list.some(p => p.id !== existing?.id && p.name.toLowerCase() === val('party-name').toLowerCase())) { toast('That account already exists'); return; }
    const record = { id: existing?.id || idFor(type === 'Supplier' ? 'SUP' : 'CUS', list), name: val('party-name'), phone: val('party-phone'), email: val('party-email'), terms: val('party-terms') || 'Due on receipt', balance: existing?.balance || 0, status: existing?.status || 'Active' };
    if (type === 'Customer') {
      record.creditLimit = Math.max(0, Number(val('party-credit-limit')) || 0);
      const rawRating = val('party-credit-rating');
      record.creditRatingOverride = ['Excellent', 'Good', 'Watch', 'High Risk'].includes(rawRating) ? rawRating : '';
    }
    if (existing) { const previousName = existing.name; Object.assign(existing, record); if (previousName !== record.name) { if (type === 'Customer') { state.orders.forEach(order => { if (order.customer === previousName) order.customer = record.name; }); state.sales.forEach(sale => { if (sale.customer === previousName) sale.customer = record.name; }); } else state.purchases.forEach(purchase => { if (purchase.supplier === previousName) purchase.supplier = record.name; }); state.entries.forEach(entry => { if (entry.partyType === type && entry.party === previousName) entry.party = record.name; }); } } else list.unshift(record);
    recordActivity(`${type} ${editing ? 'updated' : 'added'}`, val('party-name'), record.id);
    saveState();
    if (typeof pushStateToCloud === 'function') pushStateToCloud(state, true);
    document.getElementById('app-modal').close(); render(); toast(`${type} ${editing ? 'updated' : 'added'}`); return;
  }
  if (kind === 'new-order' || kind === 'edit-order') {
    const editing = kind === 'edit-order';
    const order = editing ? state.orders.find(item => item.id === form.dataset.recordId) : null;
    if (editing && !order) { toast('This sales order could not be found'); return; }
    const totals = transactionLineTotals('order');
    const existingCostMap = new Map();
    if (editing && order?.items) {
      for (const prev of order.items) {
        if (prev.productId && prev.unitCost !== undefined && Number.isFinite(Number(prev.unitCost))) {
          existingCostMap.set(prev.productId, Number(prev.unitCost));
        }
      }
    }
    const items = totals.lines.map(row => {
      const productId = row.dataset.productId;
      const product = state.products.find(item => item.id === productId);
      const unitCost = existingCostMap.has(productId) ? existingCostMap.get(productId) : (Number(product?.cost) || 0);
      return { productId, product: product?.name || productId, qty: Number(row.querySelector('[data-line-qty]').value) || 0, unitPrice: Number(row.querySelector('[data-line-price]').value) || 0, unitCost };
    });
    if (!items.length || items.some(line => line.qty <= 0)) { toast('Search for and add at least one product with a valid quantity'); return; }
    if (totals.discount > totals.subtotal) { toast('Discount cannot be greater than the products subtotal'); return; }
    if (totals.paid > totals.total) { toast('Amount paid cannot be greater than the order total'); return; }
    const customer = val('order-customer'), date = val('order-date') || today(), method = val('order-method') || 'Cash';
    if (method.toLowerCase().includes('credit') && (!customer || customer === 'Walk-in customer')) {
      toast('Credit sales for due payment require a registered customer account');
      return;
    }
    const creditCustomer = state.customers.find(item => item.name === customer), creditLimit = Number(creditCustomer?.creditLimit) || 0;
    if (creditCustomer && creditLimit > 0) {
      const prof = getCustomerCreditProfile(creditCustomer, { excludeOrderId: editing ? order.id : '' });
      const newDue = Math.max(0, totals.total - totals.paid);
      const projectedBalance = prof.outstanding + newDue;
      if (newDue > 0 && projectedBalance > creditLimit) {
        toast(`⛔ Credit limit exceeded for ${customer} · Limit ${money(creditLimit)}, Current debt ${money(prof.outstanding)}, Available ${money(prof.available)}`);
        updateOrderCreditBanner();
        return;
      }
    }
    const wasInvoicedOrder = editing && ['Final', 'Edited', 'Completed'].includes(order.status);
    const finalized = wasInvoicedOrder;
    const hasReturns = editing && state.returns.some(record => record.saleId === (order.invoiceId || order.id));
    if (finalized && hasReturns) { toast('This sale has returns recorded, so its original items cannot be edited'); return; }
    const allocated = editing ? state.entries.filter(entry => entry.sourceType === 'account-payment' && entry.partyType === 'Customer').reduce((sum, entry) => sum + (entry.allocations || []).filter(allocation => allocation.orderId === order.id).reduce((part, allocation) => part + (Number(allocation.amount) || 0), 0), 0) : 0;
    if (finalized && allocated > 0 && (customer !== order.customer || totals.paid < allocated)) { toast('This order has account payments allocated to it. Keep the same customer and paid amount at least as high as those allocations.'); return; }
    const oldQuantities = new Map();
    if (finalized) (order.items || []).forEach(line => oldQuantities.set(line.productId, (oldQuantities.get(line.productId) || 0) + (Number(line.qty) || 0)));
    const newQuantities = new Map();
    items.forEach(line => newQuantities.set(line.productId, (newQuantities.get(line.productId) || 0) + line.qty));
    if (finalized) {
      for (const productId of new Set([...oldQuantities.keys(), ...newQuantities.keys()])) {
        const product = state.products.find(item => item.id === productId);
        if (!product) { toast('A product on this sale no longer exists'); return; }
        const availableAfterEdit = product.stock + (oldQuantities.get(productId) || 0) - (newQuantities.get(productId) || 0);
        if (availableAfterEdit < 0) { toast(`Not enough stock to increase ${product.name} on this sale`); return; }
      }
    }
    const actor = currentWorkspaceUser();
    const nowIso = new Date().toISOString();
    const updated = order || { id: idFor('ORD', state.orders), source: 'Order', status: 'Draft', createdAt: nowIso, createdBy: actor.name || 'User', createdById: actor.id || '' };
    if (!updated.createdAt) updated.createdAt = nowIso;
    if (!updated.createdBy) { updated.createdBy = actor.name || 'User'; updated.createdById = actor.id || ''; }
    if (editing) { updated.updatedAt = nowIso; updated.updatedBy = actor.name || 'User'; }
    const dStatus = val('order-delivery-status');
    const dDate = val('order-delivery-date');
    const dDriver = val('order-delivery-driver');
    const dVehicle = val('order-delivery-vehicle');
    const dAddress = val('order-delivery-address');
    const deliveryObj = (dStatus || dDate || dDriver || dVehicle || dAddress)
      ? { status: dStatus || 'Pending Dispatch', date: dDate || date, driver: dDriver, vehicle: dVehicle, address: dAddress, updatedAt: nowIso }
      : (editing ? (order.delivery || null) : null);
    const bankDepInput = document.getElementById('order-bank-deposited');
    const rawBankDep = bankDepInput ? String(bankDepInput.value ?? '').trim() : '';
    const bankPatch = bankDepInput
      ? (rawBankDep !== '' && Number.isFinite(Number(rawBankDep)) && Number(rawBankDep) >= 0 ? { bankDeposited: Number(rawBankDep) } : { bankDeposited: undefined })
      : {};
    Object.assign(updated, { customer, date, due: date, subtotal: totals.subtotal, discount: totals.discount, additionalCharges: totals.additional, total: totals.total, paid: totals.paid, paymentMethod: method, items, delivery: deliveryObj, attachments: structuredClone(currentDraftAttachments) }, bankPatch);
    if (bankDepInput && rawBankDep === '') delete updated.bankDeposited;
    if (wasInvoicedOrder) updated.status = 'Edited';
    if (updated.source === 'POS') updated.posMethod = method;
    const changedProducts = [];
    if (finalized) {
      for (const productId of new Set([...oldQuantities.keys(), ...newQuantities.keys()])) {
        const product = state.products.find(item => item.id === productId);
        const before = product.stock, delta = (oldQuantities.get(productId) || 0) - (newQuantities.get(productId) || 0);
        if (!delta) continue;
        product.stock += delta;
        changedProducts.push(product);
        state.stockMovements.unshift({ id: idFor('STK', state.stockMovements), productId, product: product.name, date, before, after: product.stock, delta, reason: `Edited sale ${updated.id}`, user: currentWorkspaceUser().name });
      }
      const invoice = ensureOrderInvoice(updated);
      removeAccountEntries(entry => ['order', 'order-payment', 'sales', 'sales-payment'].includes(entry.sourceType) && [updated.id, updated.invoiceId].includes(entry.sourceId));
      if (state.customers.some(item => item.name === customer)) {
        const pos = updated.source === 'POS';
        postAccountEntry({ partyType: 'Customer', party: customer, date, type: 'Debit', amount: updated.total, memo: `${pos ? 'POS sale' : 'Sales order'} · ${updated.id}`, sourceType: pos ? 'sales' : 'order', sourceId: updated.id, relatedId: updated.invoiceId || updated.id });
        const directPaid = Math.max(0, updated.paid - allocated);
        if (directPaid > 0) postAccountEntry({ partyType: 'Customer', party: customer, date, type: 'Credit', amount: directPaid, memo: `Payment · ${method} · ${updated.id}`, sourceType: pos ? 'sales-payment' : 'order-payment', sourceId: updated.id, relatedId: updated.invoiceId || updated.id });
      }
      Object.assign(invoice, { customer, date, total: updated.total, paid: updated.paid, method, status: orderPaymentStatus(updated) === 'Fully paid' ? 'Paid' : 'Pending', items: updated.items, discount: updated.discount, additionalCharges: updated.additionalCharges });
    } else if (!editing) state.orders.unshift(updated);
    recordActivity(editing ? 'Sale/order updated' : 'Sales order created', `${customer} · ${money(totals.total)}`, updated.id);
    saveState();
    if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
    document.getElementById('app-modal').close(); setPage('sales'); toast(editing ? (wasInvoicedOrder ? 'Order updated · status is Edited until the invoice is printed again' : 'Sale updated') : 'Sales order saved as a draft'); return;
  }
  if (kind === 'record-payment') {
    const type = val('payment-party-type'), name = val('payment-party'), amount = Number(val('payment-amount')) || 0;
    if (!(amount > 0)) { toast('Enter an amount greater than zero'); return; }
    const entry = postAccountEntry({ partyType: type, party: name, date: val('payment-date') || today(), type: type === 'Customer' ? 'Credit' : 'Debit', amount, memo: `${val('payment-method')} payment${val('payment-memo') ? ` · ${val('payment-memo')}` : ''}`, sourceType: 'account-payment' });
    if (currentDraftAttachments && currentDraftAttachments.length) entry.attachments = structuredClone(currentDraftAttachments);
    recordActivity('Account payment recorded', `${type} · ${name} · ${money(amount)}`);
    saveState(); document.getElementById('app-modal').close(); render(); toast('Payment recorded'); return;
  }
  if (kind === 'account-reconcile') {
    const partyType = form.dataset.partyType, partyName = form.dataset.partyName;
    const account = (partyType === 'Supplier' ? state.suppliers : state.customers).find(item => item.name === partyName);
    const expected = Number(val('reconcile-balance'));
    if (!account || !Number.isFinite(expected) || expected < 0) { toast('Enter a valid non-negative account balance'); return; }
    const desiredSigned = partyType === 'Customer' ? expected : -expected;
    const difference = desiredSigned - (Number(account.balance) || 0);
    if (Math.abs(difference) < 0.005) { document.getElementById('app-modal').close(); toast('This account is already reconciled to that balance'); return; }
    postAccountEntry({ partyType, party: partyName, date: val('reconcile-date') || today(), type: difference > 0 ? 'Debit' : 'Credit', amount: Math.abs(difference), memo: `Balance reconciliation${val('reconcile-note') ? ` · ${val('reconcile-note')}` : ''}`, sourceType: 'reconciliation', sourceId: account.id, relatedId: account.id });
    recordActivity(`${partyType} account reconciled`, `${partyName} · ${money(expected)}`, account.id);
    saveState(); document.getElementById('app-modal').close(); render(); toast(`${partyType} account reconciled`); return;
  }
  if (kind === 'adjust-stock') {
    const product = state.products.find(p => p.id === form.dataset.recordId); if (!product) return;
    const before = product.stock, next = Math.max(0, Number(val('stock-new-quantity')) || 0); product.stock = next;
    state.stockMovements.unshift({ id: idFor('STK', state.stockMovements), productId: product.id, product: product.name, date: today(), before, after: next, delta: next - before, reason: val('stock-reason') || 'Manual adjustment', user: currentWorkspaceUser().name });
    recordActivity('Stock adjusted', `${product.name} · ${before} → ${next}`, product.id);
    saveState();
    syncProductToCloud(product);
    document.getElementById('app-modal').close(); render(); toast('Stock adjusted'); return;
  }
  if (kind === 'finalize-stocktake') {
    const reason = val('stocktake-reason') || 'Physical stock take count';
    const rows = Array.from(document.querySelectorAll('#stocktake-table-body tr[data-product-id]'));
    if (!rows.length) {
      toast('Add at least one product to the stock take sheet');
      return;
    }

    const updates = [];
    for (const row of rows) {
      const productId = row.dataset.productId;
      const product = state.products.find(p => p.id === productId);
      if (!product) continue;
      const qtyInput = row.querySelector('.stocktake-qty-input');
      const expInput = row.querySelector('.stocktake-exp-input');
      const rawCount = qtyInput?.value.trim();
      if (rawCount === '' || isNaN(Number(rawCount))) continue;
      const newStock = Math.max(0, Number(rawCount));
      const newExpiry = expInput ? expInput.value.trim() : (product.expiryDate || '');
      updates.push({ product, newStock, newExpiry, before: product.stock, oldExpiry: product.expiryDate || '' });
    }

    if (!updates.length) {
      toast('Enter a physical count for at least one product to apply stock take');
      return;
    }

    let appliedChanges = 0;
    const changedProducts = [];
    const now = today();
    for (const u of updates) {
      const p = u.product;
      const before = u.before;
      const next = u.newStock;
      p.stock = next;
      const expiryChanged = u.newExpiry !== u.oldExpiry;
      if (expiryChanged) {
        p.expiryDate = u.newExpiry;
      }
      if (next !== before || expiryChanged) {
        changedProducts.push(p);
      }
      appliedChanges++;
      if (next !== before) {
        state.stockMovements.unshift({
          id: idFor('STK', state.stockMovements),
          productId: p.id,
          product: p.name,
          date: now,
          before,
          after: next,
          delta: next - before,
          reason,
          user: currentWorkspaceUser().name
        });
      }
    }

    if (!Array.isArray(state.stocktakes)) state.stocktakes = [];
    const sessionId = idFor('STK-REC', state.stocktakes);
    const sessionItems = updates.map(u => ({
      productId: u.product.id,
      productName: u.product.name,
      sku: u.product.sku || u.product.id,
      beforeStock: u.before,
      countedStock: u.newStock,
      delta: u.newStock - u.before,
      costImpact: (u.newStock - u.before) * Number(u.product.cost || 0),
      expiryDate: u.newExpiry
    }));
    const totalCounted = sessionItems.length;
    const matched = sessionItems.filter(i => i.delta === 0).length;
    const shortages = sessionItems.filter(i => i.delta < 0).length;
    const surpluses = sessionItems.filter(i => i.delta > 0).length;
    const netQtyDelta = sessionItems.reduce((sum, i) => sum + i.delta, 0);
    const netValueDelta = sessionItems.reduce((sum, i) => sum + i.costImpact, 0);

    state.stocktakes.unshift({
      id: sessionId,
      date: new Date().toISOString(),
      dateStr: now,
      reason,
      user: currentWorkspaceUser().name || 'Administrator',
      totalProducts: totalCounted,
      countedProducts: totalCounted,
      matchedCount: matched,
      shortageCount: shortages,
      surplusCount: surpluses,
      netQtyDelta,
      netValueDelta,
      items: sessionItems
    });

    state.stocktakeDraft = null;
    recordActivity('Stock take finalized', `${appliedChanges} product quantities directly updated · ${reason}`, 'STOCKTAKE');
    saveState();
    if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
    document.getElementById('app-modal')?.close();
    render();
    toast(`Stock take applied! Directly updated stock for ${appliedChanges} products.`);
    return;
  }
  if (kind === 'bulk-adjust-stock') {
    const productId = val('bulk-product').split(' · ')[0], product = state.products.find(p => p.id === productId);
    if (!product) { toast('Choose an available product'); return; }
    const before = product.stock, next = Math.max(0, Number(val('bulk-quantity')) || 0); product.stock = next;
    state.stockMovements.unshift({ id: idFor('STK', state.stockMovements), productId, product: product.name, date: today(), before, after: next, delta: next - before, reason: val('stock-reason') || 'Stock take / adjustment', user: currentWorkspaceUser().name });
    recordActivity('Stock count / adjustment saved', `${product.name} · ${before} → ${next}`, product.id);
    saveState();
    syncProductToCloud(product);
    document.getElementById('app-modal').close(); render(); toast('Stock count saved'); return;
  }
  if (kind === 'stock-transfer') {
    const destBranchId = val('transfer-dest-branch');
    const note = val('transfer-note');
    const destBranch = (state.branches || []).find(b => b.id === destBranchId && b.status !== 'Inactive');
    if (!destBranch || destBranch.id === activeBranch?.id) { toast('Choose a valid destination branch in your company'); return; }

    const queuedRows = [...document.querySelectorAll('#transfer-lines-host .transfer-line-row')];
    const requestedLines = queuedRows.length
      ? queuedRows.map(r => ({ productId: r.dataset.productId, qty: Math.floor(Number(r.querySelector('.transfer-line-qty')?.value) || 0) }))
      : [{ productId: val('transfer-product-id'), qty: Math.floor(Number(val('transfer-qty')) || 0) }];

    const transferItems = [];
    for (const req of requestedLines) {
      const product = (state.products || []).find(p => p.id === req.productId);
      if (!product) { toast('Choose an available product'); return; }
      if (req.qty <= 0) { toast(`Enter a valid quantity for ${product.name}`); return; }
      if (req.qty > Number(product.stock || 0)) { toast(`Only ${product.stock} ${product.unit || 'units'} of ${product.name} available in ${activeBranch?.name || state.branch}`); return; }
      transferItems.push({ product, qty: req.qty });
    }
    if (!transferItems.length) { toast('Add at least one product to transfer'); return; }

    const transferId = idFor('TRF', state.stockTransfers || []);
    const actor = currentWorkspaceUser().name || 'Administrator';
    const transferDate = today();
    const changedProducts = [];
    const recordedItems = [];

    if (!state.branchData) state.branchData = {};

    const cloudTransferJobs = [];

    for (const { product, qty } of transferItems) {
      const beforeSource = Number(product.stock || 0);
      const afterSource = Math.max(0, beforeSource - qty);
      product.stock = afterSource;
      changedProducts.push(product);

      state.stockMovements.unshift({
        id: idFor('STK', state.stockMovements),
        productId: product.id,
        product: product.name,
        date: transferDate,
        before: beforeSource,
        after: afterSource,
        delta: -qty,
        reason: `Transfer OUT → ${destBranch.name} (${transferId})${note ? ` · ${note}` : ''}`,
        user: actor
      });

      if (!state.branchData[destBranch.id]) {
        state.branchData[destBranch.id] = Object.fromEntries(branchCollections.map(k => [k, k === 'stocktakeDraft' ? null : []]));
      }
      const cached = state.branchData[destBranch.id];
      cached.products = Array.isArray(cached.products) ? cached.products : [];
      const cachedProd = cached.products.find(p => p.id === product.id);
      const destBefore = cachedProd ? (Number(cachedProd.stock) || 0) : 0;
      const destAfter = destBefore + qty;
      if (cachedProd) {
        cachedProd.stock = destAfter;
      } else {
        cached.products.unshift({ ...structuredClone(product), stock: destAfter });
      }

      const incomingMove = {
        id: `STK-IN-${transferId}-${product.id}`,
        productId: product.id,
        product: product.name,
        date: transferDate,
        before: destBefore,
        after: destAfter,
        delta: qty,
        reason: `Transfer IN ← ${activeBranch?.name || state.branch} (${transferId})${note ? ` · ${note}` : ''}`,
        user: actor
      };
      cached.stockMovements = Array.isArray(cached.stockMovements) ? cached.stockMovements : [];
      cached.stockMovements.unshift(incomingMove);

      cloudTransferJobs.push({ product: structuredClone(product), qty, incomingMove });

      recordedItems.push({
        productId: product.id,
        productName: product.name,
        unit: product.unit || 'Piece',
        qty,
        unitCost: Number(product.cost) || 0
      });
    }

    if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
    if (navigator.onLine && cloudTransferJobs.length) {
      (async () => {
        for (const job of cloudTransferJobs) {
          try {
            if (typeof window.TideFirebase?.transferProductToBranch === 'function') {
              const cloudRes = await window.TideFirebase.transferProductToBranch(destBranch.id, job.product, job.qty);
              if (cloudRes?.ok) {
                job.incomingMove.before = cloudRes.beforeStock;
                job.incomingMove.after = cloudRes.afterStock;
              }
            }
            if (typeof appendBranchStockMovement === 'function') {
              await appendBranchStockMovement(destBranch.id, job.incomingMove);
            }
          } catch {}
        }
      })();
    }
    const totalUnits = recordedItems.reduce((s, i) => s + i.qty, 0);
    const firstItem = recordedItems[0];

    state.stockTransfers = Array.isArray(state.stockTransfers) ? state.stockTransfers : [];
    state.stockTransfers.unshift({
      id: transferId,
      date: transferDate,
      timestamp: new Date().toISOString(),
      fromBranchId: activeBranch?.id || 'BR-MAIN',
      fromBranchName: activeBranch?.name || state.branch || 'Main branch',
      toBranchId: destBranch.id,
      toBranchName: destBranch.name,
      productId: firstItem.productId,
      productName: recordedItems.length === 1 ? firstItem.productName : `${recordedItems.length} products`,
      unit: recordedItems.length === 1 ? firstItem.unit : 'units',
      qty: totalUnits,
      unitCost: firstItem.unitCost,
      items: recordedItems,
      note,
      user: actor
    });

    recordActivity('Stock transferred between branches', `${recordedItems.length} product(s) (${totalUnits} units): ${activeBranch?.name || state.branch} → ${destBranch.name}`, transferId);
    saveState();
    document.getElementById('app-modal')?.close();
    render();
    toast(`✓ Transferred ${recordedItems.length} product${recordedItems.length > 1 ? 's' : ''} (${totalUnits} units) to ${destBranch.name}`);
    return;
  }
  if (kind === 'manual-barcode-scan') {
    const code = val('barcode-code');
    if (!code) { toast('Scan or enter a barcode / SKU'); return; }
    stopBarcodeScanner();
    document.getElementById('app-modal')?.close();
    handleBarcodeScanned(code, activeBarcodeTarget);
    return;
  }
  if (kind === 'save-edit-stocktake') {
    if (!isWorkspaceAdministrator()) { toast('Administrator privileges required'); return; }
    const st = (state.stocktakes || []).find(s => s.id === form.dataset.recordId);
    if (!st) { toast('Stock take record not found'); return; }
    const newReason = val('st-edit-reason') || st.reason;
    const countInputs = document.querySelectorAll('.st-edit-count');
    let modifiedProducts = 0;
    const changedProducts = [];

    for (const input of countInputs) {
      const prodId = input.dataset.productId;
      const item = (st.items || []).find(i => i.productId === prodId);
      if (!item) continue;

      const oldCount = Number(item.countedStock);
      const newCount = Math.max(0, Number(input.value || 0));
      const expInput = document.querySelector(`.st-edit-exp[data-product-id="${prodId}"]`);
      const newExpiry = expInput ? expInput.value.trim() : (item.expiryDate || '');
      const countDiff = newCount - oldCount;

      const p = state.products.find(prod => prod.id === prodId);
      let touched = false;
      if (countDiff !== 0) {
        if (p) {
          const before = p.stock;
          p.stock = Math.max(0, p.stock + countDiff);
          touched = true;
          state.stockMovements.unshift({
            id: idFor('STK', state.stockMovements),
            productId: p.id,
            product: p.name,
            date: today(),
            before,
            after: p.stock,
            delta: countDiff,
            reason: `Stock take correction (${st.id})`,
            user: currentWorkspaceUser().name
          });
        }
        modifiedProducts++;
      }

      item.countedStock = newCount;
      item.delta = newCount - item.beforeStock;
      item.costImpact = item.delta * Number(p?.cost || 0);
      item.expiryDate = newExpiry;
      if (p && newExpiry !== (p.expiryDate || '')) {
        p.expiryDate = newExpiry;
        touched = true;
      }
      if (p && touched) changedProducts.push(p);
    }

    st.matchedCount = st.items.filter(i => i.delta === 0).length;
    st.shortageCount = st.items.filter(i => i.delta < 0).length;
    st.surplusCount = st.items.filter(i => i.delta > 0).length;
    st.netQtyDelta = st.items.reduce((sum, i) => sum + i.delta, 0);
    st.netValueDelta = st.items.reduce((sum, i) => sum + i.costImpact, 0);
    st.reason = newReason;
    st.editedAt = new Date().toISOString();
    st.editedBy = currentWorkspaceUser().name;

    recordActivity('Stock take edited', `Corrected counts in session ${st.id} (${modifiedProducts} products updated)`, st.id);
    saveState();
    if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
    document.getElementById('app-modal')?.close();
    render();
    toast(`Stock take session ${st.id} updated!`);
    return;
  }
  if (kind === 'save-edit-stock-movement') {
    if (!isWorkspaceAdministrator()) { toast('Administrator privileges required'); return; }
    const m = (state.stockMovements || []).find(item => item.id === form.dataset.recordId);
    if (!m) { toast('Stock adjustment not found'); return; }

    const newDelta = Number(val('edit-movement-delta')) || 0;
    const newReason = val('edit-movement-reason') || m.reason;
    const diff = newDelta - Number(m.delta || 0);

    let affectedProduct = null;
    if (diff !== 0) {
      const p = state.products.find(prod => prod.id === m.productId || prod.name === m.product);
      if (p) {
        p.stock = Math.max(0, p.stock + diff);
        affectedProduct = p;
      }
    }

    m.delta = newDelta;
    m.after = (m.before !== undefined ? m.before : 0) + newDelta;
    m.reason = newReason;
    m.editedAt = new Date().toISOString();
    m.editedBy = currentWorkspaceUser().name;

    recordActivity('Stock adjustment edited', `Updated adjustment ${m.id} (${m.product})`, m.id);
    saveState();
    if (affectedProduct) syncProductToCloud(affectedProduct);
    document.getElementById('app-modal')?.close();
    render();
    toast(`Stock adjustment ${m.id} updated!`);
    return;
  }
  if (kind === 'new-purchase' || kind === 'edit-purchase') {
    const editing = kind === 'edit-purchase';
    const purchase = editing ? state.purchases.find(item => item.id === form.dataset.recordId) : null;
    if (editing && !purchase) { toast('This purchase order could not be found'); return; }
    const totals = transactionLineTotals('purchase');
    const lines = totals.lines.map(row => {
      const product = state.products.find(p => p.id === row.dataset.productId);
      const sellInput = row.querySelector('[data-line-sell-price]');
      const parsedSell = sellInput && sellInput.value !== '' ? Number(sellInput.value) : NaN;
      const sellingPrice = Number.isFinite(parsedSell) && parsedSell >= 0 ? parsedSell : (Number(product?.price) || 0);
      return {
        productId: row.dataset.productId,
        product: product?.name || row.dataset.productId,
        qty: Number(row.querySelector('[data-line-qty]').value) || 0,
        unitCost: Number(row.querySelector('[data-line-price]').value) || 0,
        sellingPrice
      };
    });
    if (!lines.length || lines.some(line => line.qty <= 0)) { toast('Search for and add at least one product with a valid quantity'); return; }
    if (totals.discount > totals.subtotal) { toast('Discount cannot be greater than the products subtotal'); return; }
    if (totals.paid > totals.total) { toast('Amount paid cannot be greater than the order total'); return; }
    const supplier = val('purchase-supplier'), date = val('purchase-date') || today(), method = val('purchase-method') || 'Cash';
    const received = editing && purchase.status === 'Received';
    const hasReturns = editing && ((Number(purchase.returned) || 0) > 0 || (state.purchaseReturns || []).some(record => record.purchaseId === purchase.id || record.purchaseOrderId === purchase.id));
    if (received && hasReturns) { toast('This purchase has returns recorded, so its original items cannot be edited'); return; }
    const oldQuantities = new Map(); if (received) (purchase.lines || []).forEach(line => oldQuantities.set(line.productId, (oldQuantities.get(line.productId) || 0) + (Number(line.qty) || 0)));
    const newQuantities = new Map(); lines.forEach(line => newQuantities.set(line.productId, (newQuantities.get(line.productId) || 0) + line.qty));
    if (received) for (const productId of new Set([...oldQuantities.keys(), ...newQuantities.keys()])) { const product = state.products.find(item => item.id === productId); if (!product) continue; if (product.stock + (newQuantities.get(productId) || 0) - (oldQuantities.get(productId) || 0) < 0) { toast(`Cannot reduce ${product.name}; some received stock has already been sold or used`); return; } }
    const actor = currentWorkspaceUser();
    const nowIso = new Date().toISOString();
    const updated = purchase || { id: idFor('PO', state.purchases), status: 'Pending', createdAt: nowIso, createdBy: actor.name || 'User', createdById: actor.id || '' };
    if (!updated.createdAt) updated.createdAt = nowIso;
    if (!updated.createdBy) { updated.createdBy = actor.name || 'User'; updated.createdById = actor.id || ''; }
    if (editing) { updated.updatedAt = nowIso; updated.updatedBy = actor.name || 'User'; }
    Object.assign(updated, { supplier, date, lines, subtotal: totals.subtotal, discount: totals.discount, additionalCharges: totals.additional, total: totals.total, paid: totals.paid, paymentMethod: method, attachments: structuredClone(currentDraftAttachments) });
    const changedProductsMap = new Map();
    if (received) for (const productId of new Set([...oldQuantities.keys(), ...newQuantities.keys()])) { const product = state.products.find(item => item.id === productId); if (!product) continue; const before = product.stock, delta = (newQuantities.get(productId) || 0) - (oldQuantities.get(productId) || 0); if (!delta) continue; product.stock += delta; changedProductsMap.set(product.id, product); state.stockMovements.unshift({ id: idFor('STK', state.stockMovements), productId, product: product.name, date, before, after: product.stock, delta, reason: `Edited received purchase ${updated.id}`, user: currentWorkspaceUser().name }); }
    let updatedSellPriceCount = 0;
    for (const line of lines) {
      const product = state.products.find(item => item.id === line.productId);
      if (!product) continue;
      const nextSell = Number(line.sellingPrice);
      const prevSell = Number(product.price) || 0;
      if (Number.isFinite(nextSell) && nextSell >= 0 && Math.abs(nextSell - prevSell) > 0.0001) {
        product.price = nextSell;
        changedProductsMap.set(product.id, product);
        updatedSellPriceCount++;
        recordActivity('Selling price updated', `${product.name}: ${money(prevSell)} → ${money(nextSell)} (${updated.id})`, product.id);
      }
    }
    const changedProducts = Array.from(changedProductsMap.values());
    removeAccountEntries(entry => ['purchase', 'purchase-payment'].includes(entry.sourceType) && entry.sourceId === updated.id);
    // Only post Supplier payable (Credit) once goods are actually Received (prevents phantom debt on Pending POs)
    if (updated.status === 'Received') {
      postAccountEntry({ partyType: 'Supplier', party: supplier, date, type: 'Credit', amount: updated.total, memo: `Purchase order · ${updated.id}`, sourceType: 'purchase', sourceId: updated.id });
    }
    if (updated.paid > 0) postAccountEntry({ partyType: 'Supplier', party: supplier, date, type: 'Debit', amount: updated.paid, memo: `Payment · ${method} · ${updated.id}`, sourceType: 'purchase-payment', sourceId: updated.id });
    if (!editing) state.purchases.unshift(updated);
    recordActivity(editing ? 'Purchase order updated' : 'Purchase order created', `${supplier} · ${money(totals.total)}`, updated.id);
    saveState();
    if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
    const priceNote = updatedSellPriceCount ? ` · ${updatedSellPriceCount} selling price${updatedSellPriceCount === 1 ? '' : 's'} updated` : '';
    document.getElementById('app-modal').close(); setPage('purchases'); toast(`${editing ? 'Purchase order updated' : 'Purchase order saved'}${priceNote}`); return;
  }
  if (kind === 'purchase-payment') {
    const purchase = state.purchases.find(p => p.id === form.dataset.recordId), amount = Number(val('purchase-payment-amount')) || 0;
    if (!purchase || amount <= 0) { toast('Enter a payment amount greater than zero'); return; }
    const applied = Math.min(amount, Math.max(0, purchase.total - (purchase.returned || 0) - (purchase.paid || 0)));
    if (!applied) { toast('This purchase has no balance due'); return; }
    purchase.paid = (purchase.paid || 0) + applied;
    const entry = postAccountEntry({ partyType: 'Supplier', party: purchase.supplier, date: today(), type: 'Debit', amount: applied, memo: `Payment · ${val('purchase-payment-method')} · ${purchase.id}`, sourceType: 'purchase-payment', sourceId: purchase.id });
    if (currentDraftAttachments && currentDraftAttachments.length) {
      entry.attachments = structuredClone(currentDraftAttachments);
      purchase.attachments = purchase.attachments || [];
      purchase.attachments.push(...structuredClone(currentDraftAttachments));
    }
    recordActivity('Supplier payment recorded', `${purchase.supplier} · ${money(applied)}`, purchase.id);
    saveState(); document.getElementById('app-modal').close(); render(); toast('Supplier payment recorded'); return;
  }
  if (kind === 'purchase-return') {
    const purchase = state.purchases.find(p => p.id === form.dataset.recordId);
    if (!purchase) { toast('Purchase order not found'); return; }
    if (purchase.status !== 'Received') { toast('Only received purchase orders can have items returned'); return; }
    const productId = val('purchase-return-product').split(' · ')[0];
    const line = purchase.lines?.find(l => l.productId === productId);
    const qty = Math.max(1, Number(val('purchase-return-qty')) || 1);
    const remaining = remainingReturnablePurchaseQty(purchase, productId);
    if (!line || remaining <= 0 || qty > remaining) {
      toast(remaining <= 0 ? 'All received units of this product have already been returned' : `Only ${remaining} unit(s) remain returnable on this purchase`);
      return;
    }
    const product = state.products.find(p => p.id === productId);
    if (product) {
      const before = product.stock;
      product.stock = Math.max(0, product.stock - qty);
      state.stockMovements.unshift({
        id: idFor('STK', state.stockMovements),
        productId: product.id,
        product: product.name,
        date: today(),
        before,
        after: product.stock,
        delta: product.stock - before,
        reason: `Supplier return ${purchase.id}`,
        user: currentWorkspaceUser().name
      });
    }
    const unitCost = Number(line.unitCost) || Number(product?.cost) || 0;
    const returnAmount = qty * unitCost;
    if (!Array.isArray(state.purchaseReturns)) state.purchaseReturns = [];
    state.purchaseReturns.unshift({
      id: idFor('PRET', state.purchaseReturns),
      purchaseId: purchase.id,
      purchaseOrderId: purchase.id,
      supplier: purchase.supplier,
      productId,
      product: product?.name || productId,
      qty,
      amount: returnAmount,
      date: today(),
      reason: val('purchase-return-reason')
    });
    purchase.returned = (Number(purchase.returned) || 0) + returnAmount;
    postAccountEntry({
      partyType: 'Supplier',
      party: purchase.supplier,
      date: today(),
      type: 'Debit',
      amount: returnAmount,
      memo: `Supplier return · ${purchase.id}`,
      sourceType: 'purchase-return',
      sourceId: purchase.id
    });
    recordActivity('Supplier return recorded', `${purchase.supplier} · ${product?.name || productId} · ${qty}`, purchase.id);
    saveState();
    if (product) syncProductToCloud(product);
    document.getElementById('app-modal').close(); render(); toast('Supplier return recorded'); return;
  }
  if (kind === 'order-payment') {
    const order = state.orders.find(o => o.id === form.dataset.recordId), amount = Number(val('order-payment-amount')) || 0;
    if (!order || amount <= 0) { toast('Enter a payment amount greater than zero'); return; }
    const applied = Math.min(amount, Math.max(0, order.total - (order.paid || 0))); order.paid = (order.paid || 0) + applied;
    const rawPayBank = String(document.getElementById('order-payment-bank-deposited')?.value ?? '').trim();
    if (rawPayBank !== '' && Number.isFinite(Number(rawPayBank)) && Number(rawPayBank) >= 0) {
      order.bankDeposited = (Number(order.bankDeposited) || 0) + Number(rawPayBank);
    }
    const invoice = ensureOrderInvoice(order); invoice.paid = order.paid; invoice.method = val('order-payment-method') || 'Cash'; invoice.status = orderPaymentStatus(order) === 'Fully paid' ? 'Paid' : 'Pending';
    if (order.bankDeposited !== undefined) invoice.bankDeposited = order.bankDeposited;
    const entry = state.customers.some(c => c.name === order.customer) ? postAccountEntry({ partyType: 'Customer', party: order.customer, type: 'Credit', amount: applied, memo: `Payment · ${invoice.method} · ${order.id}`, sourceType: 'order-payment', sourceId: order.id }) : null;
    if (currentDraftAttachments && currentDraftAttachments.length) {
      if (entry) entry.attachments = structuredClone(currentDraftAttachments);
      order.attachments = order.attachments || [];
      order.attachments.push(...structuredClone(currentDraftAttachments));
    }
    recordActivity('Customer payment recorded', `${order.customer} · ${money(applied)}`, order.id);
    saveState(); document.getElementById('app-modal').close(); render(); toast('Customer payment recorded'); return;
  }
  if (kind === 'order-return') {
    const order = state.orders.find(o => o.id === form.dataset.recordId), productId = val('return-product').split(' · ')[0], line = order?.items?.find(i => i.productId === productId), qty = Math.max(1, Number(val('return-qty')) || 1);
    const remaining = remainingReturnableOrderQty(order, productId);
    if (!order || !line || remaining <= 0 || qty > remaining) {
      toast(remaining <= 0 ? 'All sold units of this product have already been returned' : `Only ${remaining} unit(s) remain returnable on this sale`);
      return;
    }
    const product = state.products.find(p => p.id === productId);
    const restock = Boolean(data.get('return-restock'));
    if (restock && product) {
      const before = product.stock;
      product.stock += qty;
      state.stockMovements.unshift({
        id: idFor('STK', state.stockMovements),
        productId: product.id,
        product: product.name,
        date: today(),
        before,
        after: product.stock,
        delta: qty,
        reason: `Sales return ${order.id}`,
        user: currentWorkspaceUser().name
      });
    }
    const unitPrice = line.unitPrice ?? product?.price ?? 0;
    const returnAmount = qty * unitPrice;
    const retRecord = {
      id: idFor('RET', state.returns),
      saleId: order.invoiceId || order.id,
      customer: order.customer,
      product: product?.name || productId,
      productId,
      qty,
      amount: returnAmount,
      date: today(),
      reason: val('return-reason'),
      restocked: restock
    };
    state.returns.unshift(retRecord);
    if (order.customer !== 'Walk-in customer' && state.customers.some(c => c.name === order.customer)) {
      postAccountEntry({
        partyType: 'Customer',
        party: order.customer,
        date: today(),
        type: 'Credit',
        amount: returnAmount,
        memo: `Return credit · ${retRecord.id} · ${order.id}`,
        sourceType: 'sales-return',
        sourceId: retRecord.id,
        relatedId: order.id
      });
    }
    recordActivity('Sales return recorded', `${order.customer} · ${product?.name || productId} · ${qty}`, order.id);
    saveState();
    if (restock && product) syncProductToCloud(product);
    document.getElementById('app-modal').close(); render(); toast('Return recorded and balance adjusted'); return;
  }
  if (kind === 'new-user') {
    if (!canPerformAction('new-user')) { toast('You do not have permission to add users'); return; }
    const name = val('user-name'); if (!name) { toast('Enter the user name'); return; }
    const username = val('user-username'), email = val('user-email'), password = String(data.get('user-password') || ''), passwordConfirm = String(data.get('user-password-confirm') || '');
    if (!username || !email || !credentialsAvailable(username, email)) { toast('Choose a username and email that are unique to this user'); return; }
    if (typeof checkCredentialsAvailableGlobally === 'function' && !(await checkCredentialsAvailableGlobally(username, email, '', getActiveWorkspaceId()))) {
      toast('That username or email is already registered to another account');
      return;
    }
    if (password.length < 8 || password !== passwordConfirm) { toast(password.length < 8 ? 'Passwords must be at least 8 characters' : 'Passwords do not match'); return; }
    const role = val('user-role') || 'Salesman';
    if (role === 'Owner / Administrator' && !isWorkspaceAdministrator()) { toast('Only an Owner / Administrator can assign the administrator role'); return; }
    const modules = userRoleDefaults[role] || userRoleDefaults.Salesman;
    const branchId = val('user-branch');
    if (!accessibleBranches().some(branch => branch.id === branchId)) { toast('Assign this user to a branch you are allowed to manage'); return; }
    const user = { id: idFor('USR', state.users), name, username, email, phone: val('user-phone'), role, modules: [...modules], permissions: rolePermissionMap(role, modules), branchId, status: 'Active' };
    await setUserPassword(user, password);
    state.users.push(user);
    if (typeof registerAccountInDirectory === 'function') {
      registerAccountInDirectory(user, getActiveWorkspaceId(), state.companyName).catch(() => {});
    }
    recordActivity('User added', `${name} · ${role}`);
    saveState(); document.getElementById('app-modal').close(); render(); toast('User added'); return;
  }
  if (kind === 'edit-user') {
    if (!isWorkspaceAdministrator()) { toast('Only an Owner / Administrator can edit user accounts'); return; }
    const user = state.users.find(item => item.id === form.dataset.recordId);
    if (!user) { toast('This user account could not be found'); return; }
    const previousUser = { username: user.username, email: user.email };
    const name = val('edit-user-name'), username = val('edit-user-username'), email = val('edit-user-email'), phone = val('edit-user-phone'), role = val('edit-user-role'), branchId = val('edit-user-branch');
    const password = String(data.get('edit-user-password') || ''), passwordConfirm = String(data.get('edit-user-password-confirm') || '');
    if (!name) { toast('Enter the user name'); return; }
    if (!username || !email || !credentialsAvailable(username, email, user.id)) { toast('Choose a username and email that are unique to this user'); return; }
    if (typeof checkCredentialsAvailableGlobally === 'function' && !(await checkCredentialsAvailableGlobally(username, email, user.id, getActiveWorkspaceId()))) {
      toast('That username or email is already registered to another account');
      return;
    }
    if (!accessibleBranches().some(branch => branch.id === branchId)) { toast('Choose an active branch'); return; }
    if (password && (password.length < 8 || password !== passwordConfirm)) { toast(password.length < 8 ? 'Passwords must be at least 8 characters' : 'Passwords do not match'); return; }
    if (user.isBootstrap && role !== 'Owner / Administrator') { toast('The primary workspace owner must keep the Owner / Administrator role'); return; }
    if (role === 'Owner / Administrator' && !isWorkspaceAdministrator()) { toast('Only an Owner / Administrator can assign the administrator role'); return; }
    const roleChanged = user.role !== role;
    Object.assign(user, { name, username, email, phone, role, branchId });
    if (roleChanged) { const modules = userRoleDefaults[role] || userRoleDefaults.Salesman; user.modules = [...modules]; user.permissions = rolePermissionMap(role, modules); }
    if (password) await setUserPassword(user, password);
    if (typeof registerAccountInDirectory === 'function') {
      registerAccountInDirectory(user, getActiveWorkspaceId(), state.companyName, previousUser).catch(() => {});
    }
    if (state.currentUserId === user.id) {
      if (!activateAssignedBranch(user)) { toast('This account must remain assigned to an active branch'); return; }
      setSavedAuthSession({ id: user.id, passwordHash: user.passwordHash, workspaceId: getActiveWorkspaceId() });
    }
    recordActivity('User account updated', `${name} · ${role}`, user.id);
    saveState(); document.getElementById('app-modal').close(); render(); toast(`User ${name} updated`); return;
  }
  if (kind === 'edit-user-permissions') {
    if (!isWorkspaceAdministrator()) { toast('Only an Owner / Administrator can override user permissions'); return; }
    const user = state.users.find(item => item.id === form.dataset.recordId);
    if (!user || user.isBootstrap) { toast('The root Owner / Administrator always has full access'); return; }
    const permissions = Object.fromEntries(userActionPermissions.map(group => [group.module, []]));
    for (const choice of data.getAll('user-permission')) { const [module, permission] = String(choice).split('|'); if (permissions[module] && !permissions[module].includes(permission)) permissions[module].push(permission); }
    user.permissions = permissions;
    user.modules = userActionPermissions.filter(group => permissions[group.module].length > 0).map(group => group.module);
    recordActivity('User permissions updated', user.name, user.id);
    saveState(); document.getElementById('app-modal').close(); render(); toast(`Permissions updated for ${user.name}`); return;
  }
  if (kind === 'set-user-credentials') {
    if (!isWorkspaceAdministrator()) { toast('Only an Owner / Administrator can set user login credentials'); return; }
    const user = state.users.find(item => item.id === form.dataset.recordId), name = val('credential-name'), username = val('credential-username'), email = val('credential-email'), password = String(data.get('credential-password') || ''), passwordConfirm = String(data.get('credential-password-confirm') || '');
    if (!user) { toast('This user account could not be found'); return; }
    const previousUser = { username: user.username, email: user.email };
    if (!name) { toast('Enter the user full name'); return; }
    if (!credentialsAvailable(username, email, user.id)) { toast('That username or email is already assigned to another user'); return; }
    if (typeof checkCredentialsAvailableGlobally === 'function' && !(await checkCredentialsAvailableGlobally(username, email, user.id, getActiveWorkspaceId()))) {
      toast('That username or email is already registered to another account');
      return;
    }
    if (password || !user.passwordHash) {
      if (password.length < 8 || password !== passwordConfirm) { toast(password.length < 8 ? 'Passwords must be at least 8 characters' : 'Passwords do not match'); return; }
      await setUserPassword(user, password);
    }
    Object.assign(user, { name, username, email });
    if (typeof registerAccountInDirectory === 'function') {
      registerAccountInDirectory(user, getActiveWorkspaceId(), state.companyName, previousUser).catch(() => {});
    }
    if (state.currentUserId === user.id) {
      setSavedAuthSession({ id: user.id, passwordHash: user.passwordHash, workspaceId: getActiveWorkspaceId() });
    }
    saveState(); document.getElementById('app-modal').close(); render(); toast(`Login credentials saved for ${user.name}`); return;
  }
  if (kind === 'own-credentials') {
    const user = currentWorkspaceUser(), name = val('own-name'), username = val('own-username'), email = val('own-email'), currentPassword = String(data.get('own-current-password') || ''), newPassword = String(data.get('own-new-password') || ''), newPasswordConfirm = String(data.get('own-new-password-confirm') || '');
    const previousUser = { username: user.username, email: user.email };
    if (!name) { toast('Enter your full name'); return; }
    if (!credentialsAvailable(username, email, user.id)) { toast('That username or email is already assigned to another user'); return; }
    if (typeof checkCredentialsAvailableGlobally === 'function' && !(await checkCredentialsAvailableGlobally(username, email, user.id, getActiveWorkspaceId()))) {
      toast('That username or email is already registered to another account');
      return;
    }
    if (newPassword) {
      if (user.passwordHash && !await verifyUserPassword(user, currentPassword)) { toast('Current password is incorrect'); return; }
      if (newPassword.length < 8 || newPassword !== newPasswordConfirm) { toast(newPassword.length < 8 ? 'New passwords must be at least 8 characters' : 'New passwords do not match'); return; }
      await setUserPassword(user, newPassword);
    }
    Object.assign(user, { name, username, email });
    if (typeof registerAccountInDirectory === 'function') {
      registerAccountInDirectory(user, getActiveWorkspaceId(), state.companyName, previousUser).catch(() => {});
    }
    setSavedAuthSession({ id: user.id, passwordHash: user.passwordHash, workspaceId: getActiveWorkspaceId() });
    recordActivity('Account profile and credentials updated', user.name, user.id);
    saveState(); document.getElementById('app-modal').close(); render(); toast('Account profile updated'); return;
  }
  if (kind === 'save-bank-deposit') {
    const depDate = String(val('bank-deposit-date') || today()).slice(0, 10);
    const amount = Number(val('bank-deposit-amount'));
    const note = String(val('bank-deposit-note') || '').trim();
    if (!Number.isFinite(amount) || amount < 0) {
      toast('Enter a valid amount sent to the bank');
      return;
    }
    if (!Array.isArray(state.bankDeposits)) state.bankDeposits = [];
    const existingId = form.dataset.recordId || '';
    const existing = existingId ? state.bankDeposits.find(d => d.id === existingId) : null;
    const actor = currentWorkspaceUser();
    const nowIso = new Date().toISOString();

    if (existing) {
      existing.date = depDate;
      existing.amount = amount;
      existing.note = note;
      existing.updatedAt = nowIso;
      existing.updatedBy = actor.name || 'User';
      recordActivity('Bank deposit updated', `${dateLabel(depDate)} · ${money(amount)}${note ? ` · ${note}` : ''}`, existing.id);
    } else {
      const rec = {
        id: idFor('BNK', state.bankDeposits),
        date: depDate,
        amount,
        note,
        createdAt: nowIso,
        createdBy: actor.name || 'User',
        createdById: actor.id || ''
      };
      state.bankDeposits.unshift(rec);
      recordActivity('Daily bank deposit recorded', `${dateLabel(depDate)} · ${money(amount)}${note ? ` · ${note}` : ''}`, rec.id);
    }
    saveState();
    document.getElementById('app-modal')?.close();
    render();
    toast(`✓ Saved ${money(amount)} sent to bank for ${dateLabel(depDate)}`);
    return;
  }
  if (kind === 'save-grn') {
    const purchase = (state.purchases || []).find(p => p.id === form.dataset.recordId);
    if (!purchase) { toast('Purchase order not found'); return; }
    const grnDate = val('grn-date') || today();
    const waybill = val('grn-waybill') || '';
    const notes = val('grn-notes') || '';
    const grnId = idFor('GRN', state.grns || []);
    const actor = currentWorkspaceUser().name || 'User';
    const receivedLines = [];
    const changedProducts = [];
    let totalReceivedValue = 0;

    (purchase.lines || []).forEach((line, idx) => {
      const ordered = Number(line.qty) || 0;
      const prevRec = Number(line.receivedQty) || 0;
      const rem = Math.max(0, ordered - prevRec);
      const qtyNow = Math.min(rem, Math.max(0, Number(val(`grn-qty-${idx}`)) || 0));
      if (qtyNow <= 0) return;
      const batch = val(`grn-batch-${idx}`) || '';
      const expiry = val(`grn-expiry-${idx}`) || '';
      const condition = val(`grn-cond-${idx}`) || 'Good';
      const product = state.products.find(p => p.id === line.productId);
      const unitCost = Number(line.unitCost) || 0;

      line.receivedQty = prevRec + qtyNow;
      if (batch) line.batchNumber = batch;
      if (expiry) line.expiryDate = expiry;

      if (product) {
        const before = Number(product.stock) || 0;
        product.stock = before + qtyNow;
        if (unitCost > 0 && product.stock > 0) {
          const oldVal = before * (Number(product.cost) || 0);
          product.cost = Math.round((oldVal + qtyNow * unitCost) / product.stock);
        }
        if (batch) product.batchNumber = batch;
        if (expiry) product.expiryDate = expiry;
        state.stockMovements.unshift({
          id: idFor('STK', state.stockMovements),
          productId: product.id,
          product: product.name,
          date: grnDate,
          before,
          after: product.stock,
          delta: qtyNow,
          reason: `GRN ${grnId} · PO ${purchase.id}${condition !== 'Good' ? ` (${condition})` : ''}`,
          user: actor
        });
        changedProducts.push(product);
      }

      totalReceivedValue += qtyNow * unitCost;
      receivedLines.push({
        productId: line.productId,
        productName: product?.name || line.product || line.productId,
        orderedQty: ordered,
        receivedQty: qtyNow,
        unitCost,
        batchNumber: batch,
        expiryDate: expiry,
        condition
      });
    });

    if (!receivedLines.length) {
      toast('Enter a received quantity greater than 0 on at least one item');
      return;
    }

    const allReceived = (purchase.lines || []).every(l => (Number(l.receivedQty) || 0) >= (Number(l.qty) || 0));
    purchase.status = allReceived ? 'Received' : 'Partially received';
    const grnRecord = {
      id: grnId,
      purchaseId: purchase.id,
      supplier: purchase.supplier,
      date: grnDate,
      createdAt: new Date().toISOString(),
      receivedBy: actor,
      waybill,
      notes,
      totalValue: totalReceivedValue,
      lines: receivedLines
    };
    state.grns = Array.isArray(state.grns) ? state.grns : [];
    state.grns.unshift(grnRecord);

    if (totalReceivedValue > 0) {
      postAccountEntry({
        partyType: 'Supplier',
        party: purchase.supplier,
        date: grnDate,
        type: 'Credit',
        amount: totalReceivedValue,
        memo: `GRN ${grnId} · ${purchase.id}`,
        sourceType: 'purchase',
        sourceId: purchase.id
      });
    }

    recordActivity('Goods Received Note (GRN) recorded', `${grnId} · ${purchase.supplier} · ${receivedLines.length} item(s) · ${money(totalReceivedValue)}`, grnId);
    saveState();
    if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
    document.getElementById('app-modal').close();
    render();
    toast(`✓ ${grnId} recorded (${purchase.status}) — stock & cost updated`);
    return;
  }
  if (kind === 'update-order-delivery') {
    const order = (state.orders || []).find(o => o.id === form.dataset.recordId);
    if (!order) return;
    order.delivery = {
      status: val('delivery-status') || 'Pending Dispatch',
      date: val('delivery-date') || today(),
      driver: val('delivery-driver') || '',
      vehicle: val('delivery-vehicle') || '',
      address: val('delivery-address') || '',
      updatedAt: new Date().toISOString()
    };
    recordActivity('Order delivery updated', `${order.id} · ${order.delivery.status}${order.delivery.driver ? ` · ${order.delivery.driver}` : ''}`, order.id);
    saveState();
    document.getElementById('app-modal').close();
    render();
    toast(`Delivery updated: ${order.delivery.status}`);
    return;
  }
  if (kind === 'new-branch') {
    const activeCount = (state.branches || []).filter(b => b && b.status !== 'Inactive').length;
    const maxB = Math.max(0, Number(activePlatformControl?.maxBranches) || 0);
    if (maxB > 0 && activeCount >= maxB) {
      toast(`Branch limit reached (${maxB} max for your plan). Contact Tide ERP support to add more branches.`);
      return;
    }
    const name = val('branch-name'); if (!name) { toast('Enter a branch name'); return; }
    const businessMode = normalizeBusinessMode(val('branch-business-mode'), true);
    const branch = { id: idFor('BR', state.branches), name, status: 'Active', businessMode };
    state.branches.push(branch);
    state.branchData[branch.id] = Object.fromEntries(branchCollections.map(k => [k, k === 'stocktakeDraft' ? null : []]));
    saveState();
    if (typeof syncPlatformRegistryMetadata === 'function') {
      syncPlatformRegistryMetadata(state, typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary').catch(() => {});
    }
    document.getElementById('app-modal').close(); render(); toast('Branch added'); return;
  }
  if (kind === 'edit-branch') {
    const branch = (state.branches || []).find(b => b.id === form.dataset.recordId);
    if (!branch) return;
    const name = val('branch-name'); if (!name) { toast('Enter a branch name'); return; }
    branch.name = name;
    branch.businessMode = normalizeBusinessMode(val('branch-business-mode'), true);
    if (activeBranch && activeBranch.id === branch.id) {
      activeBranch.name = name;
      activeBranch.businessMode = branch.businessMode;
      state.branch = name;
    }
    recordActivity('Branch updated', `${name} · mode: ${branch.businessMode}`, branch.id);
    saveState();
    if (typeof syncPlatformRegistryMetadata === 'function') {
      syncPlatformRegistryMetadata(state, typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary').catch(() => {});
    }
    document.getElementById('app-modal').close(); render(); toast('Branch updated'); return;
  }
  if (kind === 'save-expense') {
    const date = val('expense-date') || today();
    const forWhom = val('expense-for-whom');
    const purpose = val('expense-purpose');
    const notes = val('expense-notes');
    const amount = Number(val('expense-amount')) || 0;
    const paid = Boolean(data.get('expense-paid'));
    const paymentDate = paid ? (val('expense-payment-date') || today()) : '';
    const paymentMethod = paid ? (val('expense-payment-method') || 'Cash') : '';

    if (!forWhom) { toast('Enter who the expense is for'); return; }
    if (!purpose) { toast('Enter the purpose of the expense'); return; }
    if (amount <= 0) { toast('Enter a valid expense amount greater than 0'); return; }

    if (!Array.isArray(state.expenses)) state.expenses = [];
    const existingId = form.dataset.recordId;
    const existing = existingId ? state.expenses.find(e => e.id === existingId) : null;
    const attachments = structuredClone(currentDraftAttachments || []);

    if (existing) {
      Object.assign(existing, {
        date, forWhom, purpose, notes, amount, paid, paymentDate, paymentMethod, attachments,
        updatedAt: new Date().toISOString()
      });
      recordActivity('Expense updated', `${forWhom} · ${purpose} · ${money(amount)}`, existing.id);
    } else {
      const expense = {
        id: idFor('EXP', state.expenses),
        date,
        forWhom,
        purpose,
        notes,
        amount,
        paid,
        paymentDate,
        paymentMethod,
        attachments,
        createdBy: currentWorkspaceUser().name,
        createdAt: new Date().toISOString()
      };
      state.expenses.unshift(expense);
      recordActivity('Expense recorded', `${forWhom} · ${purpose} · ${money(amount)} (${paid ? 'Paid' : 'Unpaid'})`, expense.id);
    }

    currentDraftAttachments = [];
    saveState();
    document.getElementById('app-modal')?.close();
    render();
    toast(existing ? 'Expense updated' : `✓ Expense recorded (${money(amount)})`);
    return;
  }
  if (kind === 'mark-expense-paid') {
    const expense = (state.expenses || []).find(e => e.id === form.dataset.recordId);
    if (!expense) return;
    expense.paid = true;
    expense.paymentDate = val('mark-expense-payment-date') || today();
    expense.paymentMethod = val('mark-expense-payment-method') || 'Cash';
    expense.attachments = structuredClone(currentDraftAttachments || []);
    expense.updatedAt = new Date().toISOString();
    currentDraftAttachments = [];
    recordActivity('Expense marked paid', `${expense.forWhom} · ${expense.purpose} · ${money(expense.amount)} on ${expense.paymentDate}`, expense.id);
    saveState();
    document.getElementById('app-modal')?.close();
    render();
    toast(`✓ Expense ${expense.id} marked as paid`);
    return;
  }
  if (kind === 'save-notice') {
    const title = val('notice-title');
    const message = val('notice-message');
    const priority = val('notice-priority') || 'General';
    const isAdmin = isWorkspaceAdministrator();
    const pinned = isAdmin ? Boolean(data.get('notice-pinned')) : false;

    if (!title) { toast('Enter an announcement title'); return; }
    if (!message) { toast('Enter the announcement message'); return; }

    if (!Array.isArray(state.notices)) state.notices = [];
    const existingId = form.dataset.recordId;
    const existing = existingId ? state.notices.find(n => n.id === existingId) : null;
    const user = currentWorkspaceUser();
    const nowIso = new Date().toISOString();

    if (existing) {
      if (!isAdmin) { toast('Only an Administrator can edit published notices'); return; }
      Object.assign(existing, { title, message, priority, pinned, updatedAt: nowIso });
      recordActivity('Notice updated', title, existing.id);
    } else {
      const notice = {
        id: idFor('NTC', state.notices),
        title,
        message,
        priority,
        pinned,
        status: isAdmin ? 'Published' : 'Pending',
        authorId: user.id,
        authorName: user.name || 'User',
        authorRole: isAdmin ? 'Owner / Administrator' : (user.role || 'Staff'),
        approvedBy: isAdmin ? (user.name || 'Administrator') : '',
        createdAt: nowIso,
        publishedAt: isAdmin ? nowIso : ''
      };
      state.notices.unshift(notice);
      if (isAdmin) markNoticeReadForUser(notice.id);
      recordActivity(isAdmin ? 'Announcement published' : 'Notice submitted for approval', title, notice.id);
    }

    if (existing) markNoticeReadForUser(existing.id);
    saveState();
    document.getElementById('app-modal')?.close();
    render();
    toast(existing ? 'Announcement updated' : (isAdmin ? '📢 Announcement published to all users' : '⏳ Notice submitted — awaiting administrator approval'));
    return;
  }
  toast('This form is not available yet');
}

function handleAction(button) {
  const action = button.dataset.action;
  const id = button.dataset.id;
  const type = button.dataset.partyType;

  if (!canPerformAction(action, button)) { toast('Your account does not have permission to perform that action'); return; }
  if (button.dataset.deleteMode) {
    document.getElementById('app-modal')?.close();
  }

  switch (action) {
    case 'apply-date-range':
    case 'clear-date-range': {
      const kind = button.dataset.filterKind;
      const isSales = kind === 'sales';
      const fromInput = document.getElementById(`${kind}-date-from`);
      const toInput = document.getElementById(`${kind}-date-to`);
      const from = action === 'clear-date-range' ? '' : fromInput?.value || '';
      const to = action === 'clear-date-range' ? '' : toInput?.value || '';
      if (from && to && from > to) { toast('The start date must be before the end date'); break; }
      if (isSales) { salesDateFrom = from; salesDateTo = to; }
      else if (kind === 'purchase') { purchaseDateFrom = from; purchaseDateTo = to; }
      else if (kind === 'expense') { expenseDateFrom = from; expenseDateTo = to; }
      closeDateFilterPortal();
      button.closest('details')?.removeAttribute('open');
      render();
      break;
    }
    case 'toggle-filter-panel': {
      const fKey = button.dataset.filterKey;
      if (fKey) toggleFilterPanel(fKey, button.closest('.collapsible-filter-bar'));
      break;
    }
    case 'clear-sales-filters':
      salesStatusFilter = ''; salesPaymentFilter = ''; salesDeliveryFilter = ''; salesDateFrom = ''; salesDateTo = '';
      render();
      break;
    case 'clear-product-filters':
      inventoryFilter = '';
      productsPage = 1;
      render();
      break;
    case 'clear-movement-filters':
      inventoryMovementTypeFilter = '';
      render();
      break;
    case 'clear-purchase-filters':
      purchaseStatusFilter = ''; purchaseDateFrom = ''; purchaseDateTo = '';
      render();
      break;
    case 'clear-expense-filters':
      expenseStatusFilter = ''; expenseDateFrom = ''; expenseDateTo = '';
      render();
      break;
    case 'clear-payment-report-filters':
      reportPaymentDirectionFilter = ''; reportPaymentMethodFilter = '';
      render();
      break;
    case 'new-product': openProductForm(); break;
    case 'edit-product': openProductForm(state.products.find(p => p.id === id)); break;
    case 'new-expense': openExpenseForm(); break;
    case 'edit-expense': {
      const exp = (state.expenses || []).find(e => e.id === id);
      if (exp) openExpenseForm(exp);
      break;
    }
    case 'view-expense': {
      const exp = (state.expenses || []).find(e => e.id === id);
      if (exp) openExpenseDetail(exp);
      break;
    }
    case 'mark-expense-paid': {
      const exp = (state.expenses || []).find(e => e.id === id);
      if (exp) openMarkExpensePaidDialog(exp);
      break;
    }
    case 'delete-expense': {
      const exp = (state.expenses || []).find(e => e.id === id);
      if (!exp) break;
      if (!button.dataset.deleteMode) {
        openDeleteChoice(button, `Delete expense ${exp.id}?`, `${exp.forWhom} — ${exp.purpose} (${money(exp.amount)}). This expense will be moved to the Trash bin.`);
        break;
      }
      if (typeof archiveToTrashBin === 'function') {
        archiveToTrashBin(state, 'Expense', { expense: exp }, `${exp.id} — ${exp.forWhom}`, currentWorkspaceUser().name);
      }
      state.expenses = (state.expenses || []).filter(e => e.id !== id);
      recordActivity('Expense deleted', `${exp.forWhom} · ${exp.purpose} · ${money(exp.amount)} · moved to Trash bin`, id);
      saveState();
      render();
      toast('Expense moved to Trash bin');
      break;
    }
    case 'export-expenses': {
      const list = Array.isArray(state.expenses) ? state.expenses : [];
      downloadCSV(`tide-expenses-${today()}.csv`, [
        ['Reference', 'Date', 'For Whom', 'Purpose', 'Notes', 'Amount', 'Status', 'Payment Date', 'Payment Method', 'Attachments', 'Recorded By'],
        ...list.map(e => [
          e.id, e.date || '', e.forWhom || '', e.purpose || '', e.notes || '',
          Number(e.amount) || 0, e.paid ? 'Paid' : 'Unpaid', e.paymentDate || '',
          e.paymentMethod || '', (e.attachments || []).length, e.createdBy || ''
        ])
      ]);
      toast('Expenses exported to CSV');
      break;
    }
    case 'new-party': openPartyForm(type || 'Customer'); break;
    case 'edit-party': { const partyType = type === 'Supplier' ? 'Supplier' : 'Customer', list = partyType === 'Supplier' ? state.suppliers : state.customers, party = list.find(item => item.name === button.dataset.partyName); if (party) openPartyForm(partyType, party); break; }
    case 'delete-party': {
      if (!isWorkspaceAdministrator()) { toast('Only the Owner / Administrator can permanently delete customer or supplier accounts'); break; }
      const partyType = type === 'Supplier' ? 'Supplier' : 'Customer', partyName = button.dataset.partyName;
      const partyList = partyType === 'Supplier' ? state.suppliers : state.customers;
      if (!partyList.some(item => item.name === partyName)) { toast(`${partyType} account could not be found`); break; }
      const directSales = partyType === 'Customer' ? state.sales.filter(item => item.customer === partyName) : [];
      const directSaleOrderIds = new Set(directSales.map(item => item.orderId).filter(Boolean));
      const linkedOrders = partyType === 'Customer' ? state.orders.filter(item => item.customer === partyName || directSaleOrderIds.has(item.id)) : [];
      const orderIds = new Set(linkedOrders.map(item => item.id));
      const invoiceIds = new Set(linkedOrders.map(item => item.invoiceId).filter(Boolean));
      const linkedSales = partyType === 'Customer' ? state.sales.filter(item => item.customer === partyName || orderIds.has(item.orderId) || invoiceIds.has(item.id)) : [];
      const linkedPurchases = partyType === 'Supplier' ? state.purchases.filter(item => item.supplier === partyName) : [];
      const linkedReturns = partyType === 'Customer'
        ? (state.returns || []).filter(item => orderIds.has(item.saleId) || linkedSales.some(sale => sale.id === item.saleId))
        : (state.purchaseReturns || []).filter(item => linkedPurchases.some(purchase => purchase.id === item.purchaseId || purchase.id === item.purchaseOrderId));
      const linkedLedger = state.entries.filter(item => item.partyType === partyType && item.party === partyName).length;
      const details = partyType === 'Customer'
        ? `${linkedOrders.length} sales orders, ${linkedSales.length} invoices, ${linkedReturns.length} returns and ${linkedLedger} account entries`
        : `${linkedPurchases.length} purchase orders, ${linkedReturns.length} returns and ${linkedLedger} account entries`;
      if (!button.dataset.deleteMode) { openDeleteChoice(button, `Delete ${partyType.toLowerCase()} ${partyName}?`, `This profile will be moved to the Trash bin while keeping ${details} in history.`); break; }
      const partyRecord = partyList.find(item => item.name === partyName);
      if (partyRecord && typeof archiveToTrashBin === 'function') {
        archiveToTrashBin(state, partyType === 'Supplier' ? 'Supplier account' : 'Customer account', partyType === 'Supplier' ? { supplier: partyRecord } : { customer: partyRecord }, `${partyType}: ${partyName}`, currentWorkspaceUser().name);
      }
      permanentlyDeleteParty(partyType, partyName);
      saveState();
      render(); toast(`${partyType} profile moved to Trash bin; linked transaction history retained`); break;
    }
    case 'view-customer-orders': openCustomerOrderHistory(button.dataset.partyName); break;
    case 'view-party-orders': openPartyOrderHistory(type, button.dataset.partyName); break;
    case 'toggle-party': {
      const partyType = type === 'Supplier' ? 'Supplier' : 'Customer', list = partyType === 'Supplier' ? state.suppliers : state.customers, party = list.find(item => item.name === button.dataset.partyName);
      if (!party) break;
      if (!userHasPermission(partyType === 'Supplier' ? 'suppliers' : 'customers', 'activate')) { toast(`You do not have permission to activate or deactivate ${partyType.toLowerCase()} accounts`); break; }
      party.status = party.status === 'Inactive' ? 'Active' : 'Inactive';
      recordActivity(`${partyType} ${party.status === 'Active' ? 'activated' : 'deactivated'}`, party.name, party.id);
      saveState(); render(); toast(`${partyType} ${party.name} ${party.status === 'Active' ? 'activated' : 'deactivated'}`); break;
    }
    case 'new-order': openOrderForm(); break;
    case 'edit-order': { const order = state.orders.find(item => item.id === id); if (order) openOrderForm(order); break; }
    case 'record-payment': if (document.getElementById('app-modal')?.open) document.getElementById('app-modal').close(); openPaymentForm(type || '', button.dataset.partyName || ''); break;
    case 'reconcile-account': if (document.getElementById('app-modal')?.open) document.getElementById('app-modal').close(); openAccountReconcile(type, button.dataset.partyName || ''); break;
    case 'view-account-ledger': if (document.getElementById('app-modal')?.open) document.getElementById('app-modal').close(); openAccountLedger(type, button.dataset.partyName || ''); break;
    case 'new-purchase': openPurchaseForm(); break;
    case 'edit-purchase': { const purchase = state.purchases.find(item => item.id === id); if (purchase) openPurchaseForm(purchase); break; }
    case 'select-transaction-product': addTransactionProduct(button.dataset.kind, button.dataset.id); break;
    case 'add-transaction-product-btn': {
      const txKind = button.dataset.kind || 'purchase';
      const searchEl = document.getElementById(`${txKind}-product-search`);
      const q = (searchEl?.value || '').trim();
      if (!q) {
        renderTransactionSuggestions(txKind, '', true);
        searchEl?.focus();
        break;
      }
      const matches = getMatchingTransactionProducts(txKind, q);
      if (matches.length) {
        addTransactionProduct(txKind, matches[0].id);
      } else {
        renderTransactionSuggestions(txKind, q, true);
        toast('No matching product found');
      }
      break;
    }
    case 'remove-transaction-product': {
      const host = button.closest('.transaction-product-line')?.parentElement;
      const kind = host?.id === 'order-product-lines' ? 'order' : 'purchase';
      button.closest('.transaction-product-line')?.remove();
      if (host && !host.querySelector('.transaction-product-line')) host.innerHTML = '<div class="transaction-empty">Search and select products to add them to this order.</div>';
      updateTransactionLines(kind); break;
    }
    case 'purchase-payment': {
      const purchase = state.purchases.find(p => p.id === id); if (!purchase) break;
      openDialog('purchase-payment', 'Add supplier payment', `Record a payment for ${esc(purchase.id)} to ${esc(purchase.supplier)}.`, `${inputField('purchase-payment-amount', 'Amount (TZS)', '', 'number', true, Math.max(0, purchase.total - (purchase.paid || 0) - (purchase.returned || 0)))}${selectField('purchase-payment-method', 'Method', ['Cash', 'M-Pesa', 'Bank transfer', 'Card'])}${renderAttachmentUploader([], 'purchase-payment')}`, 'Record payment');
      document.getElementById('modal-content').dataset.recordId = id; break;
    }
    case 'view-purchase': {
      const purchase = state.purchases.find(p => p.id === id);
      if (!purchase) break;
      const net = Math.max(0, purchase.total - (purchase.returned || 0));
      const due = Math.max(0, net - (purchase.paid || 0));
      const paymentStatus = (purchase.paid || 0) >= net ? 'Fully paid' : purchase.paid ? 'Partially paid' : 'Due';
      const lines = (purchase.lines || []).map(l => {
        const p = state.products.find(x => x.id === l.productId);
        const prodName = p?.name || l.product || l.productId;
        const sellVal = Number.isFinite(Number(l.sellingPrice)) ? Number(l.sellingPrice) : (p?.price ?? null);
        return `<tr>
          <td><strong>${esc(prodName)}</strong></td>
          <td>${l.qty}</td>
          <td>${money(l.unitCost ?? p?.cost ?? 0)}</td>
          <td>${sellVal !== null ? money(sellVal) : '—'}</td>
          <td>${money(l.qty * (l.unitCost ?? p?.cost ?? 0))}</td>
        </tr>`;
      }).join('') || emptyRow(5, 'No line items');

      const attsHTML = renderAttachmentsGallery(purchase.attachments || [], { scope: 'purchase', recordId: purchase.id, canAdd: true });
      const poMeta = resolveRecordCreatedMeta(purchase);
      const poSubtitle = [
        esc(purchase.id),
        esc(purchase.supplier),
        esc(purchase.status),
        `${dateLabel(purchase.date)}${poMeta.timeText ? ` at ${esc(poMeta.timeText)}` : ''}`,
        poMeta.createdBy ? `Added by ${esc(poMeta.createdBy)}` : ''
      ].filter(Boolean).join(' · ');

      const grns = (state.grns || []).filter(g => g.purchaseId === purchase.id);
      const grnsHtml = grns.length ? `
        <div class="po-grn-list">
          <strong>📋 Goods Received Notes (${grns.length})</strong>
          ${grns.map(g => `
            <div class="po-grn-item">
              <span><strong>${esc(g.id)}</strong> · ${dateLabel(g.date)} · ${(g.lines || []).reduce((s, l) => s + (Number(l.receivedQty) || 0), 0)} units (${money(g.totalValue || 0)})${g.waybill ? ` · DN: ${esc(g.waybill)}` : ''}</span>
              <button type="button" class="button small" data-action="print-grn" data-id="${esc(g.id)}">🖨 Print GRN</button>
            </div>
          `).join('')}
        </div>
      ` : '';
      const canReceiveMore = purchase.status === 'Pending' || purchase.status === 'Partially received';

      openModal('Purchase order details', poSubtitle,
        `<div class="table-scroll"><table class="data-table"><thead><tr><th>Product</th><th>Qty</th><th>Unit cost</th><th>Selling price</th><th>Total</th></tr></thead><tbody>${lines}</tbody></table></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:8px">
          <p style="margin:0"><strong>Total ${money(purchase.total)} · Paid ${money(purchase.paid || 0)}${due > 0 ? ` · <span style="color:${paymentStatus === 'Partially paid' ? '#d97706' : '#dc2626'}">Due ${money(due)}</span>` : ''} · ${paymentStatus}</strong> · Method: <span class="status-pill status-paid" style="font-size:11px;padding:2px 8px">${esc(purchase.paymentMethod || 'Cash')}</span></p>
          ${canReceiveMore ? `<button class="button small primary" data-action="receive-purchase" data-id="${esc(purchase.id)}">📋 Record GRN / Receive</button>` : ''}
        </div>
        ${grnsHtml}
        <div style="margin-top:16px">${attsHTML}</div>`,
        'Close'
      );
      break;
    }
    case 'return-purchase': openPurchaseReturn(id); break;
    case 'new-user':
      openDialog('new-user', 'Add user', 'Create the user profile, assigned branch, and personal login together.', `<div class="form-grid">${inputField('user-name', 'Full name', '', 'text', true)}${branchSelectField('user-branch', 'Assigned branch', activeBranch.id, accessibleBranches())}${inputField('user-username', 'Username', 'Choose a unique username', 'text', true)}${inputField('user-email', 'Email', 'name@example.com', 'email', true)}${inputField('user-phone', 'Phone', '', 'tel')}${inputField('user-password', 'Password', 'At least 8 characters', 'password', true)}${inputField('user-password-confirm', 'Confirm password', 'Re-enter password', 'password', true)}${selectField('user-role', 'Role', ['Salesman', 'Storekeeper', 'Manager', 'Owner / Administrator'], 'Salesman')}</div>`, 'Create account'); break;
    case 'edit-user': { const user = state.users.find(item => item.id === id); openUserEditForm(user); break; }
    case 'view-user-activity': { const user = state.users.find(item => item.id === id); openUserActivityHistory(user); break; }
    case 'set-user-credentials': { const user = state.users.find(item => item.id === id); openUserCredentialsForm(user); break; }
    case 'my-account': openOwnCredentialsForm(); break;
    case 'logout': logout(); break;
    case 'lock-screen': lockScreen('manual'); break;
    case 'unlock-switch-account': clearScreenLock(); logout(); break;
    case 'set-dashboard-range': {
      const nextRange = button.dataset.range || 'All time';
      dashboardRange = nextRange;
      render();
      break;
    }
    case 'set-chart-granularity': {
      const g = button.dataset.granularity;
      if (['daily', 'monthly', 'yearly'].includes(g)) {
        localStorage.setItem('tide-erp-chart-granularity', g);
        render();
      }
      break;
    }
    case 'set-chart-series': {
      const s = button.dataset.series === 'both' ? 'both' : 'sales';
      localStorage.setItem('tide-erp-chart-series', s);
      render();
      break;
    }
    case 'set-chart-period': {
      const g = button.dataset.granularity || getDashChartConfig().granularity;
      const p = button.dataset.period || '';
      if (['daily', 'monthly', 'yearly'].includes(g)) localStorage.setItem('tide-erp-chart-granularity', g);
      if (p && g === 'daily') localStorage.setItem('tide-erp-chart-period-daily', p);
      if (p && g === 'monthly') localStorage.setItem('tide-erp-chart-period-monthly', p);
      render();
      break;
    }
    case 'set-home-debts-filter': {
      const nextFilter = button.dataset.filter || 'all';
      if (['all', 'customers', 'suppliers'].includes(nextFilter)) {
        localStorage.setItem('tide-erp-home-debts-filter', nextFilter);
        render();
      }
      break;
    }
    case 'new-notice': openNoticeForm(); break;
    case 'mark-notice-read': {
      if (id) markNoticeReadForUser(id);
      refreshNotificationIndicator();
      render();
      break;
    }
    case 'mark-all-notices-read': {
      markAllPublishedNoticesRead();
      refreshNotificationIndicator();
      render();
      toast('✓ All Notice Board announcements marked as read');
      break;
    }
    case 'enable-desktop-notifications': {
      requestDesktopNotificationPermission().then(() => {
        if (page === 'settings') render();
      });
      break;
    }
    case 'open-launch-notices': {
      const sample = getUnreadPublishedNotices()[0] || getSortedPublishedNotices()[0];
      if (sample) {
        showNoticeLiveCard(sample, 0, true, false);
      } else {
        pushLiveNotification({
          id: 'live-preview-sample',
          icon: '📢',
          category: 'Notice Board',
          title: 'Live bottom-right notifications are active',
          message: 'Team announcements, live sales, and stock alerts will appear neatly here without blocking your work.',
          meta: 'Just now',
          tone: 'info',
          durationMs: 9000,
          playSound: true,
          actions: [{ label: 'Open Board', primary: true, onClick: () => setPage('dashboard') }]
        });
      }
      break;
    }
    case 'edit-notice': {
      if (!isWorkspaceAdministrator()) { toast('Only an Administrator can edit announcements'); break; }
      const notice = (state.notices || []).find(n => n.id === id);
      if (notice) openNoticeForm(notice);
      break;
    }
    case 'approve-notice': {
      if (!isWorkspaceAdministrator()) { toast('Only an Administrator can approve announcements'); break; }
      const notice = (state.notices || []).find(n => n.id === id);
      if (!notice) break;
      notice.status = 'Published';
      notice.approvedBy = currentWorkspaceUser().name || 'Administrator';
      notice.publishedAt = new Date().toISOString();
      markNoticeReadForUser(notice.id);
      recordActivity('Announcement approved & published', notice.title, notice.id);
      saveState();
      render();
      toast(`✓ Approved and published "${notice.title}"`);
      break;
    }
    case 'reject-notice': {
      if (!isWorkspaceAdministrator()) { toast('Only an Administrator can reject notices'); break; }
      const notice = (state.notices || []).find(n => n.id === id);
      if (!notice) break;
      state.notices = (state.notices || []).filter(n => n.id !== id);
      recordActivity('Pending notice rejected', notice.title, id);
      saveState();
      render();
      toast('Pending notice rejected and removed');
      break;
    }
    case 'pin-notice': {
      if (!isWorkspaceAdministrator()) { toast('Only an Administrator can pin announcements'); break; }
      const notice = (state.notices || []).find(n => n.id === id);
      if (!notice) break;
      notice.pinned = !notice.pinned;
      saveState();
      render();
      toast(notice.pinned ? '📌 Announcement pinned to top' : 'Announcement unpinned');
      break;
    }
    case 'delete-notice': {
      const notice = (state.notices || []).find(n => n.id === id);
      if (!notice) break;
      const user = currentWorkspaceUser();
      const canDelete = isWorkspaceAdministrator() || (notice.status === 'Pending' && notice.authorId === user.id);
      if (!canDelete) { toast('You do not have permission to delete this announcement'); break; }
      if (typeof archiveToTrashBin === 'function') {
        archiveToTrashBin(state, 'Notice', { notice }, `Notice: ${notice.title}`, user.name);
      }
      state.notices = (state.notices || []).filter(n => n.id !== id);
      recordActivity('Notice removed', `${notice.title} · moved to Trash bin`, id);
      saveState();
      render();
      toast(notice.status === 'Pending' ? 'Notice withdrawn and moved to Trash bin' : 'Announcement moved to Trash bin');
      break;
    }
    case 'test-notification-sound': {
      const tone = document.getElementById('setting-sound-tone')?.value || getNotificationSoundConfig().tone;
      const volPct = Number(document.getElementById('setting-sound-volume')?.value) || Math.round(getNotificationSoundConfig().volume * 100);
      playNotificationSound(tone, Math.max(0.15, Math.min(1, volPct / 100)));
      toast('🔊 Playing alert sound preview');
      break;
    }
    case 'pick-brand-swatch': {
      if (!isWorkspaceAdministrator()) break;
      const target = button.dataset.swatchTarget;
      const color = normalizeHex(button.dataset.swatchColor, '');
      if (!parseHex(color) || !['primary', 'secondary', 'canvas', 'chart'].includes(target)) break;
      const next = { ...readBrandColorInputs(), [target]: color };
      syncBrandColorControlsUI(next);
      button.closest('.color-swatch-row')?.querySelectorAll('.color-swatch-btn').forEach(b => b.classList.toggle('active', b === button));
      applyBrandColors(next.primary, next.secondary, false, next);
      break;
    }
    case 'apply-theme-preset': {
      if (!isWorkspaceAdministrator()) break;
      const preset = THEME_COLOR_PRESETS.find(p => p.id === button.dataset.presetId);
      if (!preset) break;
      syncBrandColorControlsUI(preset);
      document.querySelectorAll('.color-swatch-btn').forEach(b => {
        const t = b.dataset.swatchTarget;
        b.classList.toggle('active', Boolean(t && preset[t] === b.dataset.swatchColor));
      });
      applyBrandColors(preset.primary, preset.secondary, false, preset);
      toast(`Previewing "${preset.name}" — click Apply & Save Theme to keep`);
      break;
    }
    case 'save-brand-colors-now': {
      if (!isWorkspaceAdministrator()) { toast('Only an Administrator can save theme colors'); break; }
      const next = readBrandColorInputs();
      state.themeColors = next;
      applyBrandColors(next.primary, next.secondary, true, next);
      saveState();
      toast('✓ Theme colors saved across your workspace');
      break;
    }
    case 'reset-brand-colors': {
      if (!isWorkspaceAdministrator()) { toast('Only an Administrator can reset brand colors'); break; }
      state.themeColors = { ...DEFAULT_BRAND_COLORS };
      applyBrandColors(DEFAULT_BRAND_COLORS.primary, DEFAULT_BRAND_COLORS.secondary, true, DEFAULT_BRAND_COLORS);
      saveState();
      render();
      toast('↺ Theme colors reset to Tide Classic default');
      break;
    }
    case 'edit-user-permissions': { const user = state.users.find(item => item.id === id); openUserPermissionsForm(user); break; }
    case 'toggle-user': {
      const user = state.users.find(u => u.id === id); if (!user || user.isBootstrap) { toast('The owner account cannot be deactivated'); break; }
      user.status = user.status === 'Active' ? 'Inactive' : 'Active';
      if (typeof registerAccountInDirectory === 'function') registerAccountInDirectory(user, getActiveWorkspaceId(), state.companyName).catch(() => {});
      recordActivity(`User ${user.status.toLowerCase()}`, user.name, user.id); saveState(); render(); toast(`User ${user.status.toLowerCase()}`); break;
    }
    case 'delete-user': {
      if (!isWorkspaceAdministrator()) { toast('Only an Owner / Administrator can delete users'); break; }
      const user = state.users.find(item => item.id === id);
      if (!user || user.isBootstrap || isAdministratorUser(user)) { toast('Owner / Administrator accounts cannot be deleted'); break; }
      if (!button.dataset.deleteMode) { openDeleteChoice(button, `Delete user ${user.name}?`, 'This user account will be moved to the Trash bin while preserving their activity and stock history.'); break; }
      if (typeof archiveToTrashBin === 'function') {
        archiveToTrashBin(state, 'Workspace user', { user }, `User: ${user.name}`, currentWorkspaceUser().name);
      }
      state.users = state.users.filter(item => item.id !== user.id);
      if (typeof removeAccountFromDirectory === 'function') removeAccountFromDirectory(user).catch(() => {});
      if (state.currentUserId === user.id) {
        const builtInOwner = state.users.find(item => item.isBootstrap && item.status === 'Active');
        const nextAdmin = state.users.find(item => item.role === 'Owner / Administrator' && item.status === 'Active');
        const nextActive = state.users.find(item => item.status === 'Active');
        state.currentUserId = (builtInOwner || nextAdmin || nextActive)?.id || '';
        if (state.currentUserId) { const nextUser = state.users.find(item => item.id === state.currentUserId); setSavedAuthSession({ id: nextUser.id, passwordHash: nextUser.passwordHash, workspaceId: getActiveWorkspaceId() }); } else clearSavedAuthSession();
      }
      recordActivity('User deleted', `${user.name} · moved to Trash bin`, user.id);
      saveState(); render(); toast(`User ${user.name} moved to Trash bin`); break;
    }
    case 'new-branch': openBranchForm(); break;
    case 'edit-branch': {
      const br = (state.branches || []).find(b => b.id === id);
      if (br) openBranchForm(br);
      break;
    }
    case 'finalize-order': {
      const order = state.orders.find(o => o.id === id); if (!order || order.status !== 'Draft') break;
      if (finalizeSalesOrder(order)) toast('Order finalized and invoice created');
      break;
    }
    case 'view-order': {
      const order = salesOrderRows().find(o => o.id === id); if (!order) break;
      const discrepancies = order.discrepancies || [];
      const lines = (order.items || []).map(l => {
        const p = state.products.find(x => x.id === l.productId);
        const prodName = p?.name || l.product || l.productName || l.productId;
        const lineIssues = discrepancies.filter(d => d.productId === l.productId || d.productName === prodName);
        const issueBadges = lineIssues.map(d => `<div class="line-issue-tag">⚠️ ${esc(d.typeLabel || d.type)}: ${esc(d.note || d.status)}</div>`).join('');
        return `<tr>
          <td>
            <strong>${esc(prodName)}</strong>
            ${issueBadges}
          </td>
          <td>${l.qty}</td>
          <td>${money(l.unitPrice ?? p?.price ?? 0)}</td>
          <td>${money(l.qty * (l.unitPrice ?? p?.price ?? 0))}</td>
        </tr>`;
      }).join('');

      let issuesBox = '';
      if (discrepancies.length > 0) {
        const issueItems = discrepancies.map(d => `
          <div style="padding:6px 0;border-bottom:1px solid rgba(0,0,0,0.08);display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div>
              <strong>${esc(d.typeLabel || d.type)}</strong>: ${esc(d.productName || 'Order item')}
              <div style="font-size:11.5px;color:#64748b;margin-top:2px">
                ${d.orderedQty != null && d.deliveredQty != null ? `Ordered: <strong>${d.orderedQty}</strong> · Delivered: <strong>${d.deliveredQty}</strong> · Discrepancy: <strong style="color:#b91c1c">${d.shortageQty ?? (d.orderedQty - d.deliveredQty)}</strong>` : ''}
                ${d.substitutedProduct ? ` · Sent instead: <em>${esc(d.substitutedProduct)}</em>` : ''}
                ${d.note ? ` · Note: "${esc(d.note)}"` : ''}
              </div>
            </div>
            <span class="status-pill ${d.status === 'Resolved' ? 'status-paid' : 'status-issue'}" style="white-space:nowrap;font-size:11px">${esc(d.status || 'Action Required')}</span>
          </div>
        `).join('');
        issuesBox = `
          <div class="order-issues-box">
            <div class="order-issues-head">
              <span>⚠️ Reported Delivery Mistakes (${discrepancies.length})</span>
              <button class="button small" data-action="manage-delivery-issues" data-id="${esc(order.id)}" style="font-size:11px;padding:3px 8px">Manage mistakes</button>
            </div>
            ${issueItems}
          </div>
        `;
      }

      const orderDue = Math.max(0, Number(order.total || 0) - Number(order.paid || 0));
      const orderPayStatus = orderPaymentStatus(order);
      const attsHTML = renderAttachmentsGallery(order.attachments || [], { scope: 'order', recordId: order.id, canAdd: true });
      const ordMeta = resolveRecordCreatedMeta(order);
      const ordSubtitle = [
        esc(order.id),
        esc(order.customer),
        esc(order.status),
        `${dateLabel(order.date)}${ordMeta.timeText ? ` at ${esc(ordMeta.timeText)}` : ''}`,
        ordMeta.createdBy ? `Added by ${esc(ordMeta.createdBy)}` : ''
      ].filter(Boolean).join(' · ');
      const deliveryBox = order.delivery ? `
        <div class="order-delivery-box">
          <div>
            <strong>🚚 ${esc(order.delivery.status || 'Pending Dispatch')}</strong>
            <small>${[order.delivery.date ? dateLabel(order.delivery.date) : '', order.delivery.driver ? `Driver: ${esc(order.delivery.driver)}` : '', order.delivery.vehicle ? `Ref: ${esc(order.delivery.vehicle)}` : '', order.delivery.address ? esc(order.delivery.address) : ''].filter(Boolean).join(' · ') || 'No shipping notes'}</small>
          </div>
          <button type="button" class="button small" data-action="update-order-delivery" data-id="${esc(order.id)}">✎ Update</button>
        </div>
      ` : '';
      openModal('Order details', ordSubtitle,
        `${deliveryBox}${issuesBox}
        <div class="table-scroll"><table class="data-table"><thead><tr><th>Product</th><th>Qty</th><th>Unit price</th><th>Total</th></tr></thead><tbody>${lines}</tbody></table></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:8px">
          <p style="margin:0"><strong>Total ${money(order.total)} · Paid ${money(order.paid || 0)}${orderDue > 0 ? ` · <span style="color:${orderPayStatus === 'Partially paid' ? '#d97706' : '#dc2626'}">Due ${money(orderDue)}</span>` : ''} · ${orderPayStatus}</strong> · Method: <span class="status-pill ${methodPillClass(order)}" style="font-size:11px;padding:2px 8px">${esc(orderPaymentMethodLabel(order))}</span>${order.bankDeposited !== undefined && order.bankDeposited !== null ? (() => {
            const bAmt = Number(order.bankDeposited) || 0;
            const bDiff = bAmt - Number(order.total || 0);
            const bCls = bDiff > 0 ? 'is-excess' : bDiff < 0 ? 'is-short' : 'is-balanced';
            const bTxt = bDiff > 0 ? `+${money(bDiff)} above total` : bDiff < 0 ? `−${money(Math.abs(bDiff))} short` : 'Matches total ✓';
            return ` · <span class="bank-diff-pill ${bCls}">🏦 Sent to bank: ${money(bAmt)} (${bTxt})</span>`;
          })() : ''}</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="button small" data-action="update-order-delivery" data-id="${esc(order.id)}">🚚 Delivery</button>
            <button class="button small" data-action="manage-delivery-issues" data-id="${esc(order.id)}">⚠️ Delivery Mistakes</button>
          </div>
        </div>
        <div style="margin-top:16px">${attsHTML}</div>`,
        'Close',
        `<button type="button" class="button" data-action="print-delivery-note" data-id="${esc(order.id)}">📋 Delivery Note</button><button type="button" class="button" data-action="print-thermal-receipt" data-id="${esc(order.id)}">🧾 Receipt (${esc(state.receiptWidth || '80mm')})</button>`
      );
      break;
    }
    case 'view-attachment': {
      const attId = button.dataset.attId;
      if (!attId) break;
      const found = findAttachmentById(attId);
      if (found) openAttachmentViewer(found.attachment || found);
      else toast('Attachment not found');
      break;
    }
    case 'download-attachment': {
      const attId = button.dataset.attId;
      if (!attId) break;
      const found = findAttachmentById(attId);
      const att = found?.attachment || found;
      if (att) {
        downloadAttachment(att);
        toast(`Downloading ${att.name}`);
      } else toast('Attachment not found');
      break;
    }
    case 'delete-attachment': {
      const attId = button.dataset.attId;
      const recordId = button.dataset.recordId;
      const scope = button.dataset.scope;
      if (!attId) break;
      const draftIdx = currentDraftAttachments.findIndex(a => a.id === attId);
      if (draftIdx >= 0) {
        const removed = currentDraftAttachments.splice(draftIdx, 1)[0];
        const list = document.getElementById('attachments-list');
        if (list) {
          list.classList.toggle('is-empty', !currentDraftAttachments.length);
          list.innerHTML = renderAttachmentCards(currentDraftAttachments, { allowDelete: true });
        }
        toast(`Removed ${removed.name}`);
        break;
      }
      if (recordId && scope) {
        let target = null;
        if (scope === 'order') target = state.orders.find(o => o.id === recordId) || state.sales.find(s => s.id === recordId);
        else if (scope === 'purchase') target = state.purchases.find(p => p.id === recordId);
        else if (scope === 'entry') target = state.entries.find(e => e.id === recordId);
        else if (scope === 'expense') target = (state.expenses || []).find(e => e.id === recordId);
        if (target && Array.isArray(target.attachments)) {
          const idx = target.attachments.findIndex(a => a.id === attId);
          if (idx >= 0) {
            const removed = target.attachments.splice(idx, 1)[0];
            saveState();
            recordActivity('Attachment removed', `${removed.name} · ${target.id}`, target.id);
            const list = document.getElementById(`gallery-attachments-list-${recordId}`);
            if (list) {
              list.classList.toggle('is-empty', !target.attachments.length);
              list.innerHTML = renderAttachmentCards(target.attachments, { allowDelete: true, recordId, scope }) ||
                `<div class="attachments-empty-state"><span style="font-size:24px">📄</span><p>No documents attached to this record yet.</p></div>`;
            }
            toast(`Removed ${removed.name}`);
          }
        }
      }
      break;
    }
    case 'view-entry-attachments': {
      const entryId = button.dataset.id;
      const entry = state.entries.find(e => e.id === entryId);
      if (!entry) break;
      openModal(`Receipts & Payment Slips · ${esc(entry.id)}`, `${esc(entry.partyType)} · ${esc(entry.party)} · ${money(entry.amount)}`,
        `<div style="margin-bottom:12px;background:var(--surface,#f1f5f9);padding:10px 14px;border-radius:8px">
           <p style="margin:0 0 4px"><strong>Date:</strong> ${dateLabel(entry.date)} · <strong>Direction:</strong> ${esc(entry.type)} · <strong>Amount:</strong> ${money(entry.amount)}</p>
           <p style="margin:0;font-size:12px;color:var(--muted)"><strong>Note:</strong> ${esc(entry.memo || '—')}</p>
         </div>
         ${renderAttachmentsGallery(entry.attachments || [], { scope: 'entry', recordId: entry.id, canAdd: true })}`,
        'Close'
      );
      break;
    }
    case 'manage-delivery-issues': {
      openOrderDiscrepancies(id);
      break;
    }
    case 'toggle-discrepancy-status': {
      const orderId = button.dataset.id;
      const discId = button.dataset.discId;
      let order = state.orders.find(o => o.id === orderId);
      if (!order) {
        const sale = state.sales.find(s => s.id === orderId || s.orderId === orderId);
        if (sale) order = state.orders.find(o => o.id === sale.orderId || o.invoiceId === sale.id) || sale;
      }
      if (!order || !Array.isArray(order.discrepancies)) break;
      const disc = order.discrepancies.find(d => d.id === discId);
      if (!disc) break;
      disc.status = (disc.status === 'Resolved') ? 'Action Required' : 'Resolved';

      if (order.invoiceId) {
        const inv = state.sales.find(s => s.id === order.invoiceId);
        if (inv) inv.discrepancies = order.discrepancies;
      }
      recordActivity('Delivery mistake status updated', `${disc.typeLabel} on ${order.id} marked ${disc.status}`, order.id);
      saveState();
      openOrderDiscrepancies(order.id);
      toast(`Status updated to "${disc.status}"`);
      break;
    }
    case 'delete-discrepancy': {
      const orderId = button.dataset.id;
      const discId = button.dataset.discId;
      let order = state.orders.find(o => o.id === orderId);
      if (!order) {
        const sale = state.sales.find(s => s.id === orderId || s.orderId === orderId);
        if (sale) order = state.orders.find(o => o.id === sale.orderId || o.invoiceId === sale.id) || sale;
      }
      if (!order || !Array.isArray(order.discrepancies)) break;
      order.discrepancies = order.discrepancies.filter(d => d.id !== discId);
      if (order.invoiceId) {
        const inv = state.sales.find(s => s.id === order.invoiceId);
        if (inv) inv.discrepancies = order.discrepancies;
      }
      recordActivity('Delivery mistake removed', `Discrepancy ${discId} removed from ${order.id}`, order.id);
      saveState();
      openOrderDiscrepancies(order.id);
      toast('Delivery mistake record removed');
      break;
    }
    case 'add-order-payment': openOrderPayment(id); break;
    case 'manage-order-returns': openOrderReturn(id); break;
    case 'delete-order': {
      const order = state.orders.find(o => o.id === id); if (!order) break;
      const adminOverride = isWorkspaceAdministrator() && order.status !== 'Draft';
      if (order.status !== 'Draft' && !adminOverride) { toast('Only the Owner / Administrator can override deletion of a finalized order'); break; }
      if (!button.dataset.deleteMode) { openDeleteChoice(button, `Delete sales order ${id}?`, adminOverride ? 'This finalized order bundle (invoice, account entries, returns) will be moved to the Trash bin and its stock restored.' : 'This draft order will be moved to the Trash bin.'); break; }
      const invoice = state.sales.find(sale => sale.id === order.invoiceId || sale.orderId === order.id);
      const returns = state.returns.filter(record => record.saleId === (order.invoiceId || order.id));
      const entryMatches = entry => ['order', 'order-payment', 'sales', 'sales-payment'].includes(entry.sourceType) && [order.id, order.invoiceId].includes(entry.sourceId);
      const accountEntries = state.entries.filter(entryMatches);
      archiveToTrashBin(state, order.source === 'POS' ? 'POS sale' : 'Sales order', { order, invoice, returns, accountEntries }, order.id, currentWorkspaceUser().name);
      const changedProducts = [];
      if (adminOverride) {
        const restocked = new Map(); for (const ret of returns) if (ret.restocked) restocked.set(ret.productId, (restocked.get(ret.productId) || 0) + (Number(ret.qty) || 0));
        for (const line of order.items || []) { const product = state.products.find(p => p.id === line.productId); if (!product) continue; const qty = Math.max(0, (Number(line.qty) || 0) - (restocked.get(line.productId) || 0)); if (!qty) continue; const before = product.stock; product.stock += qty; changedProducts.push(product); state.stockMovements.unshift({ id: idFor('STK', state.stockMovements), productId: product.id, product: product.name, date: today(), before, after: product.stock, delta: qty, reason: `Admin deleted sale ${id}`, user: currentWorkspaceUser().name }); }
        state.sales = state.sales.filter(sale => sale.id !== invoice?.id && sale.orderId !== order.id);
        for (const entry of state.entries) if (entry.sourceType === 'account-payment' && Array.isArray(entry.allocations)) entry.allocations = entry.allocations.filter(allocation => allocation.orderId !== order.id);
      }
      removeAccountEntries(entryMatches); state.returns = state.returns.filter(record => !returns.some(ret => ret.id === record.id));
      if (!adminOverride && invoice) state.sales = state.sales.filter(sale => sale.id !== invoice.id);
      state.orders = state.orders.filter(o => o.id !== id); recordActivity(adminOverride ? 'Finalized sales order deleted by administrator' : 'Draft sales order deleted', `${id} · moved to Trash bin`, id); saveState();
      if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
      render(); toast('Order bundle moved to Trash bin'); break;
    }
    case 'receive-purchase': {
      openGrnDialog(id);
      break;
    }
    case 'print-grn': {
      printGrnDocument(id);
      break;
    }
    case 'delete-purchase': {
      const purchase = state.purchases.find(p => p.id === id); if (!purchase) break;
      const adminOverride = isWorkspaceAdministrator() && purchase.status === 'Received';
      if (purchase.status === 'Received' && !adminOverride) { toast('Only the Owner / Administrator can override deletion of a received purchase'); break; }
      if (!button.dataset.deleteMode) { openDeleteChoice(button, `Delete purchase ${id}?`, adminOverride ? 'This received purchase bundle (account entries, returns) will be moved to the Trash bin and its stock adjusted.' : 'This purchase order and its account entries will be moved to the Trash bin.'); break; }
      const returns = (state.purchaseReturns || []).filter(record => record.purchaseId === id || record.purchaseOrderId === id);
      const accountEntries = state.entries.filter(entry => ['purchase', 'purchase-payment'].includes(entry.sourceType) && entry.sourceId === id);
      archiveToTrashBin(state, 'Purchase order', { purchase, returns, accountEntries }, id, currentWorkspaceUser().name);
      const changedProducts = [];
      if (adminOverride) {
        const returnedByProduct = new Map(); for (const ret of returns) returnedByProduct.set(ret.productId, (returnedByProduct.get(ret.productId) || 0) + (Number(ret.qty) || 0));
        for (const line of purchase.lines || []) { const product = state.products.find(p => p.id === line.productId); if (!product) continue; const before = product.stock, qty = Math.max(0, (Number(line.qty) || 0) - (returnedByProduct.get(line.productId) || 0)); if (!qty) continue; product.stock = Math.max(0, product.stock - qty); changedProducts.push(product); state.stockMovements.unshift({ id: idFor('STK', state.stockMovements), productId: product.id, product: product.name, date: today(), before, after: product.stock, delta: product.stock - before, reason: `Admin deleted received purchase ${id}`, user: currentWorkspaceUser().name }); }
      }
      removeAccountEntries(entry => ['purchase', 'purchase-payment'].includes(entry.sourceType) && entry.sourceId === id); state.purchaseReturns = (state.purchaseReturns || []).filter(record => !returns.some(ret => ret.id === record.id));
      state.purchases = state.purchases.filter(p => p.id !== id); recordActivity(adminOverride ? 'Received purchase deleted by administrator' : 'Purchase order deleted', `${id} · moved to Trash bin`, id); saveState();
      if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
      render(); toast('Purchase bundle moved to Trash bin'); break;
    }
    case 'export-parties': {
      const list = type === 'Supplier' ? state.suppliers : state.customers;
      downloadCSV(type === 'Supplier' ? 'tide-suppliers.csv' : 'tide-customers.csv', type === 'Supplier' ? [['Name', 'Phone', 'Email', 'Terms', 'Balance', 'Status'], ...list.map(p => [p.name, p.phone, p.email, p.terms, p.balance, p.status])] : [['Name', 'Phone', 'Email', 'Terms', 'Credit limit', 'Balance', 'Status'], ...list.map(p => [p.name, p.phone, p.email, p.terms, p.creditLimit || 0, p.balance, p.status])]); break;
    }
    case 'download-product-template':
      downloadCSV('tide-product-template.csv', [
        ['SKU', 'Name', 'Category', 'Selling Price', 'Unit Cost', 'Stock', 'Low stock', 'Unit', 'Expiry Date', 'Batch'],
        ['SKU-1001', 'Maize Flour 1kg', 'Food & Grains', '2500', '1800', '50', '10', 'Piece', '2026-12-31', 'BATCH-001'],
        ['SKU-1002', 'Fresh Whole Milk 500ml', 'Dairy', '1500', '1100', '35', '5', 'Piece', '2026-11-25', 'LOT-DAIRY-02']
      ]);
      toast('Product template downloaded with pricing and expiration sample rows');
      break;
    case 'remove-company-logo': state.companyLogo = ''; pendingCompanyLogo = ''; saveState(); refreshCompanyLogo(); render(); toast('Company logo removed'); break;
    case 'product-stock-history': {
      const product = state.products.find(p => p.id === id); if (!product) break;
      const rows = state.stockMovements.filter(m => m.productId === id).map(m => `<tr><td>${dateLabel(m.date)}</td><td>${esc(m.reason)}</td><td>${m.before}</td><td>${m.after}</td><td>${m.delta > 0 ? '+' : ''}${m.delta}</td></tr>`).join('') || emptyRow(5, 'No stock movements recorded');
      openModal('Stock history', esc(product.name), `<div class="table-scroll"><table class="data-table"><thead><tr><th>Date</th><th>Reason</th><th>Before</th><th>After</th><th>Change</th></tr></thead><tbody>${rows}</tbody></table></div>`, 'Close'); break;
    }
    case 'adjust-stock': {
      const product = state.products.find(p => p.id === id); if (!product) break;
      openDialog('adjust-stock', 'Adjust stock', `Set the new on-hand quantity for ${esc(product.name)}.`, `${inputField('stock-new-quantity', 'New quantity', '', 'number', true, product.stock)}${inputField('stock-reason', 'Reason', 'e.g. Count correction')}`, 'Save adjustment');
      document.getElementById('modal-content').dataset.recordId = id; break;
    }
    case 'bulk-stock-adjust': {
      if (!state.products.length) { toast('Add products to Inventory before adjusting stock'); break; }
      const options = state.products.map(p => `${p.id} · ${p.name}`);
      openDialog('bulk-adjust-stock', 'Bulk stock adjustment', 'Select a product and enter its verified on-hand count.', `${selectField('bulk-product', 'Product', options)}${inputField('bulk-quantity', 'Counted / new quantity', '', 'number', true)}${inputField('stock-reason', 'Reason', 'e.g. Damaged goods correction')}`, 'Save stock'); break;
    }
    case 'bulk-stocktake':
    case 'open-stocktake':
    case 'resume-stocktake': {
      openStocktakeDialog();
      break;
    }
    case 'pause-stocktake': {
      pauseStocktakeSession();
      break;
    }
    case 'discard-stocktake-draft': {
      if (confirm('Discard in-progress stock take draft? Unapplied physical counts will be erased.')) {
        state.stocktakeDraft = null;
        saveState();
        render();
        document.getElementById('app-modal')?.close();
        toast('Stock take draft discarded');
      }
      break;
    }
    case 'stocktake-remove-item': {
      const row = button.closest('tr[data-product-id]');
      if (row) {
        row.remove();
        updateStocktakeStats();
        autoSaveStocktakeDraft();
      }
      break;
    }
    case 'stocktake-add-all': {
      stocktakeAddAllActiveProducts();
      break;
    }
    case 'stocktake-fill-current': {
      stocktakeFillCurrentStock();
      break;
    }
    case 'stocktake-clear-all': {
      stocktakeClearAllCounts();
      break;
    }
    case 'stocktake-sort-alpha': {
      stocktakeSortRows();
      break;
    }
    case 'stocktake-pick-product': {
      stocktakeAddSingleProduct(button.dataset.id || button.closest('[data-id]')?.dataset.id);
      break;
    }
    case 'set-report-tab': {
      reportActiveTab = button.dataset.tab || 'overview';
      render();
      break;
    }
    case 'record-bank-deposit': {
      openBankDepositDialog({ date: button.dataset.date || today() });
      break;
    }
    case 'edit-bank-deposit': {
      openBankDepositDialog({ existingId: button.dataset.id || id });
      break;
    }
    case 'delete-bank-deposit': {
      const depId = button.dataset.id || id;
      const dep = (state.bankDeposits || []).find(d => d.id === depId);
      if (!dep) break;
      if (typeof archiveToTrashBin === 'function') {
        archiveToTrashBin(state, 'Bank deposit', { deposit: dep }, `Bank deposit ${dateLabel(dep.date)} (${money(dep.amount)})`, currentWorkspaceUser().name);
      }
      state.bankDeposits = (state.bankDeposits || []).filter(d => d.id !== depId);
      recordActivity('Bank deposit deleted', `${dateLabel(dep.date)} · ${money(dep.amount)} · moved to Trash bin`, depId);
      saveState();
      const targetDate = dep.date;
      if (document.getElementById('app-modal')?.open) {
        openBankDepositDialog({ date: targetDate });
      }
      render();
      toast('Bank deposit entry moved to Trash bin');
      break;
    }
    case 'view-stocktake-session': {
      viewStocktakeSession(button.dataset.id || id);
      break;
    }
    case 'edit-stocktake-session': {
      openEditStocktakeModal(button.dataset.id || id);
      break;
    }
    case 'revoke-stocktake-session': {
      if (!isWorkspaceAdministrator()) { toast('Administrator privileges required'); break; }
      const sessionRef = button.dataset.id || id;
      const st = (state.stocktakes || []).find(s => s.id === sessionRef);
      if (!st) { toast('Stock take record not found'); break; }
      if (st.status === 'Revoked') { toast('This stock take session has already been revoked'); break; }
      if (!confirm(`Are you sure you want to REVOKE stock take session ${st.id}?\n\nThis will reverse all physical count adjustments back to their initial balances and record compensating adjustment entries.`)) break;

      const changedProducts = [];
      for (const item of st.items || []) {
        const delta = Number(item.delta || 0);
        if (delta !== 0) {
          const p = state.products.find(prod => prod.id === item.productId);
          if (p) {
            const before = p.stock;
            p.stock = Math.max(0, p.stock - delta);
            changedProducts.push(p);
            state.stockMovements.unshift({
              id: idFor('STK', state.stockMovements),
              productId: p.id,
              product: p.name,
              date: today(),
              before,
              after: p.stock,
              delta: -delta,
              reason: `Revoked stock take session ${st.id}`,
              user: currentWorkspaceUser().name
            });
          }
        }
      }

      st.status = 'Revoked';
      st.revokedAt = new Date().toISOString();
      st.revokedBy = currentWorkspaceUser().name;

      recordActivity('Stock take revoked', `Revoked all quantity adjustments for session ${st.id}`, st.id);
      saveState();
      if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
      document.getElementById('app-modal')?.close();
      render();
      toast(`Stock take session ${st.id} revoked and stock reversed!`);
      break;
    }
    case 'delete-stocktake-session': {
      if (!isWorkspaceAdministrator()) { toast('Administrator privileges required'); break; }
      const sessionRef = button.dataset.id || id;
      const st = (state.stocktakes || []).find(s => s.id === sessionRef);
      if (!st) { toast('Stock take record not found'); break; }
      if (!confirm(`Delete stock take audit session ${st.id} and move it to the Trash bin?`)) break;

      let revertStock = false;
      if (st.status !== 'Revoked') {
        revertStock = confirm(`Revert product stock quantities back to their pre-audit balances?\n\nOK = Revert stock balances\nCancel = Keep stock as is and delete record only`);
      }

      const changedProducts = [];
      if (revertStock) {
        for (const item of st.items || []) {
          const delta = Number(item.delta || 0);
          if (delta !== 0) {
            const p = state.products.find(prod => prod.id === item.productId);
            if (p) {
              p.stock = Math.max(0, p.stock - delta);
              changedProducts.push(p);
            }
          }
        }
      }

      archiveToTrashBin(state, 'Stock take', st, `Stock take ${st.id} (${st.reason})`, currentWorkspaceUser().name);
      state.stocktakes = state.stocktakes.filter(s => s.id !== st.id);
      recordActivity('Stock take deleted', `Deleted session ${st.id}${revertStock ? ' (stock reverted)' : ''}`, st.id);
      saveState();
      if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
      document.getElementById('app-modal')?.close();
      render();
      toast(`Stock take session ${st.id} deleted (archived to Trash)`);
      break;
    }
    case 'edit-stock-movement': {
      openEditStockMovementModal(button.dataset.id || id);
      break;
    }
    case 'revoke-stock-movement': {
      if (!isWorkspaceAdministrator()) { toast('Administrator privileges required'); break; }
      const moveId = button.dataset.id || id;
      const m = (state.stockMovements || []).find(item => item.id === moveId);
      if (!m) { toast('Stock movement record not found'); break; }
      if (m.status === 'Revoked') { toast('This adjustment has already been revoked'); break; }
      const delta = Number(m.delta || 0);
      if (delta === 0) { toast('This movement has no quantity variance to reverse'); break; }
      if (!confirm(`Revoke stock adjustment ${m.id} for ${m.product}?\n\nThis will reverse the ${delta > 0 ? '+' : ''}${delta} stock change.`)) break;

      const p = state.products.find(prod => prod.id === m.productId || prod.name === m.product);
      if (p) {
        const before = p.stock;
        p.stock = Math.max(0, p.stock - delta);
        state.stockMovements.unshift({
          id: idFor('STK', state.stockMovements),
          productId: p.id,
          product: p.name,
          date: today(),
          before,
          after: p.stock,
          delta: -delta,
          reason: `Revocation of ${m.id} (${m.reason || 'adjustment'})`,
          user: currentWorkspaceUser().name
        });
      }

      m.status = 'Revoked';
      m.revokedAt = new Date().toISOString();
      m.revokedBy = currentWorkspaceUser().name;

      recordActivity('Stock adjustment revoked', `Revoked adjustment ${m.id} for ${m.product}`, m.id);
      saveState();
      if (p) syncProductToCloud(p);
      render();
      toast(`Adjustment ${m.id} revoked and stock reversed!`);
      break;
    }
    case 'delete-stock-movement': {
      if (!isWorkspaceAdministrator()) { toast('Administrator privileges required'); break; }
      const moveId = button.dataset.id || id;
      const m = (state.stockMovements || []).find(item => item.id === moveId);
      if (!m) { toast('Stock movement record not found'); break; }
      if (!confirm(`Delete adjustment record ${m.id}?`)) break;

      let revertStock = false;
      if (m.status !== 'Revoked' && Number(m.delta || 0) !== 0) {
        revertStock = confirm(`Revert the ${Number(m.delta) > 0 ? '+' : ''}${m.delta} stock quantity change for ${m.product}?\n\nOK = Revert stock\nCancel = Keep stock as is and delete record only`);
      }

      let revertedProduct = null;
      if (revertStock) {
        const p = state.products.find(prod => prod.id === m.productId || prod.name === m.product);
        if (p) {
          p.stock = Math.max(0, p.stock - Number(m.delta || 0));
          revertedProduct = p;
        }
      }

      archiveToTrashBin(state, 'Stock movement', m, `Adjustment ${m.id} (${m.product})`, currentWorkspaceUser().name);
      state.stockMovements = state.stockMovements.filter(item => item.id !== m.id);
      recordActivity('Stock movement deleted', `Deleted adjustment ${m.id}${revertStock ? ' (stock reverted)' : ''}`, m.id);
      saveState();
      if (revertedProduct) syncProductToCloud(revertedProduct);
      render();
      toast(`Adjustment record ${m.id} deleted (archived to Trash)`);
      break;
    }
    case 'view-product-sales-history': {
      viewProductSalesHistory(button.dataset.id || id);
      break;
    }
    case 'view-product-purchase-history': {
      viewProductPurchaseHistory(button.dataset.id || id);
      break;
    }
    case 'import-products': document.getElementById('product-csv-file')?.click(); break;
    case 'restore-trash': {
      const archived = state.trashBin.find(item => item.id === id);
      const res = restoreFromTrash(state, id);
      if (res.success) {
        const changedProducts = [];
        for (const entry of archived?.data?.accountEntries || []) {
          const account = (entry.partyType === 'Supplier' ? state.suppliers : state.customers).find(item => item.name === entry.party);
          if (account) account.balance += entryBalanceDelta(entry.partyType, entry.type, Number(entry.amount) || 0);
        }
        if (archived?.type === 'Product') {
          const restoredProd = state.products.find(p => p.id === archived.data?.id);
          if (restoredProd) changedProducts.push(restoredProd);
        } else if (archived?.type === 'Sales order' || archived?.type === 'POS sale') {
          const order = archived.data.order || archived.data;
          const restocked = new Map();
          for (const ret of archived.data.returns || []) if (ret.restocked) restocked.set(ret.productId, (restocked.get(ret.productId) || 0) + (Number(ret.qty) || 0));
          for (const line of order.items || []) {
            const product = state.products.find(item => item.id === line.productId);
            const qty = Math.max(0, (Number(line.qty) || 0) - (restocked.get(line.productId) || 0));
            if (product && qty) {
              product.stock = Math.max(0, product.stock - qty);
              changedProducts.push(product);
            }
          }
        } else if (archived?.type === 'Purchase order') {
          const purchase = archived.data.purchase || archived.data;
          if (purchase.status === 'Received') for (const line of purchase.lines || []) {
            const product = state.products.find(item => item.id === line.productId);
            const qty = Number(line.qty) || 0;
            if (product && qty) {
              product.stock += qty;
              changedProducts.push(product);
            }
          }
        } else if (archived?.type === 'Workspace user') {
          const restoredUser = archived.data?.user || archived.data;
          if (restoredUser && typeof registerAccountInDirectory === 'function') {
            registerAccountInDirectory(restoredUser, getActiveWorkspaceId(), state.companyName).catch(() => {});
          }
        }
        saveState();
        if (changedProducts.length) syncProductsBatchToCloud(changedProducts);
        render();
        toast(res.message);
      } else {
        toast(res.message);
      }
      break;
    }
    case 'delete-trash-item': {
      if (!isWorkspaceAdministrator()) { toast('Only an authorized administrator can permanently delete items from Trash'); return; }
      const item = (state.trashBin || []).find(t => t.id === id);
      if (!item) return;
      if (!confirm(`Permanently delete "${item.summary}" from the Trash bin? This cannot be undone.`)) return;
      state.trashBin = (state.trashBin || []).filter(t => t.id !== id);
      recordActivity('Trash item permanently deleted', `${item.type}: ${item.summary}`, id);
      saveState();
      render();
      toast('Record permanently deleted from Trash bin');
      break;
    }
    case 'clear-trash': {
      if (!isWorkspaceAdministrator()) { toast('Admin rights required to empty trash'); return; }
      if (!confirm('Permanently remove all items in the Trash bin? This cannot be undone.')) return;
      const count = (state.trashBin || []).length;
      state.trashBin = [];
      recordActivity('Trash bin cleared', `${count} item(s) permanently deleted`);
      saveState();
      render();
      toast('Trash bin permanently cleared');
      break;
    }
    case 'add-cart': addToCart(id); break;
    case 'cart-qty': {
      const line = posCart.find(x => x.id === id);
      if (line) {
        line.qty += Number(button.dataset.delta);
        if (line.qty <= 0) posCart = posCart.filter(x => x.id !== id);
        refreshPosDomInPlace(id);
      }
      break;
    }
    case 'clear-cart':
      posCart = []; posDraftOrderId = ''; posCustomer = 'Walk-in customer'; posMethod = 'Cash';
      setPosCartSheetOpen(false);
      refreshPosDomInPlace();
      break;
    case 'complete-pos': completePOS(); break;
    case 'complete-pos-print': {
      const saleId = completePOS();
      if (saleId && canPerformAction('print-thermal-receipt')) {
        printThermalReceipt(saleId);
      }
      break;
    }
    case 'save-pos-draft': savePOSDraft(); break;
    case 'hold-pos-cart': holdPOSCart(); break;
    case 'resume-pos': resumePOSDraft(id); break;
    case 'set-pos-sort': {
      const next = button.dataset.sort === 'az' ? 'az' : 'fast';
      localStorage.setItem('tide-erp-pos-sort', next);
      posShowAll = false;
      render();
      break;
    }
    case 'set-pos-method': {
      const next = button.dataset.method || 'Cash';
      posMethod = next;
      const sel = document.getElementById('pos-method');
      if (sel) sel.value = next;
      document.querySelectorAll('.pos-method-chip').forEach(c => c.classList.toggle('active', c.dataset.method === next));
      const total = posCart.reduce((s, l) => s + l.qty * l.price, 0);
      const totalQty = posCart.reduce((s, l) => s + l.qty, 0);
      const barHost = document.getElementById('mobile-pos-cart-bar-host');
      if (barHost) barHost.innerHTML = renderMobilePosCartBar(total, totalQty);
      break;
    }
    case 'pos-show-all': {
      posShowAll = true;
      const term = document.getElementById('pos-search')?.value || '';
      const grid = document.getElementById('pos-products');
      if (grid) {
        grid.innerHTML = productCards(getPosFilteredProducts(term), { isSearching: Boolean(term.trim()), noLimit: true });
        refreshPermissionVisibility();
      }
      break;
    }
    case 'pos-clear-search': {
      const input = document.getElementById('pos-search');
      if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
      }
      break;
    }
    case 'open-pos-cart': setPosCartSheetOpen(true); break;
    case 'close-pos-cart': setPosCartSheetOpen(false); break;
    case 'set-report-period': {
      const period = button.dataset.period;
      if (['weekly', 'monthly', 'annual'].includes(period)) { reportPeriod = period; render(); }
      break;
    }
    case 'delete-product': deleteProduct(id, button); break;
    case 'bulk-delete-products': {
      if (!canPerformAction('delete-product')) { toast('You do not have permission to delete products'); break; }
      const ids = [...selectedProductIds];
      if (!ids.length) break;
      if (!button.dataset.deleteMode) {
        openDeleteChoice(button, `Delete ${ids.length} product${ids.length !== 1 ? 's' : ''}?`,
          'Selected products will be moved to the Trash bin. All linked sales and purchase history will be preserved.');
        break;
      }
      const idSet = new Set(ids);
      const nameById = new Map();
      const toDelete = [];
      for (const p of state.products) {
        if (idSet.has(p.id)) {
          nameById.set(p.id, p.name);
          toDelete.push(p);
        }
      }
      if (!toDelete.length) { selectedProductIds.clear(); render(); break; }

      for (const record of [...state.orders, ...state.sales]) {
        for (const line of record.items || []) {
          if (idSet.has(line.productId) && !line.product && !line.productName) {
            line.product = nameById.get(line.productId) || line.productId;
          }
        }
      }
      for (const purchase of state.purchases) {
        for (const line of purchase.lines || []) {
          if (idSet.has(line.productId) && !line.product && !line.productName) {
            line.product = nameById.get(line.productId) || line.productId;
          }
        }
      }

      if (typeof archiveToTrashBin === 'function') {
        for (const p of toDelete) {
          archiveToTrashBin(state, 'Product', p, `${p.name} (${p.sku || p.id})`, currentWorkspaceUser().name);
        }
      }

      // Remove all selected products in a single O(N) pass
      state.products = state.products.filter(p => !idSet.has(p.id));
      recordActivity('Bulk product delete', `${toDelete.length} product${toDelete.length !== 1 ? 's' : ''} moved to Trash bin`);
      selectedProductIds.clear();
      saveState();
      render();

      if (typeof window.TideFirebase?.batchDeleteProducts === 'function') {
        toast(`Deleting ${toDelete.length} product${toDelete.length !== 1 ? 's' : ''} from cloud...`);
        window.TideFirebase.batchDeleteProducts(toDelete, (done, total) => {
          if (total > 450 && done < total) {
            toast(`Deleting products from cloud: ${done} / ${total}...`);
          }
        }).then(res => {
          if (res.failed > 0) {
            toast(`Deleted ${res.deleted}/${res.total} products (${res.failed} failed)`);
          } else {
            toast(`✓ ${res.deleted} product${res.deleted !== 1 ? 's' : ''} moved to Trash bin`);
          }
        }).catch(err => {
          console.error('Bulk cloud product delete error:', err);
          toast('Products moved to Trash locally; cloud delete will retry when online');
        });
      } else {
        toast(`${toDelete.length} product${toDelete.length !== 1 ? 's' : ''} moved to Trash bin`);
      }
      break;
    }
    case 'open-branch': switchBranch(id); break;
    case 'new-stock-transfer': openStockTransferDialog(); break;
    case 'add-transfer-line': {
      const pid = document.getElementById('transfer-product-id')?.value;
      const qty = Number(document.getElementById('transfer-qty')?.value) || 1;
      if (pid) addStockTransferLineRow(pid, qty);
      break;
    }
    case 'remove-transfer-line': {
      button.closest('.transfer-line-row')?.remove();
      break;
    }
    case 'print-stock-transfer': {
      printStockTransferNote(id);
      break;
    }
    case 'open-barcode-scanner': openBarcodeScanner(button.dataset.scanTarget || (page === 'pos' ? 'pos' : 'products')); break;
    case 'toggle-language': {
      const nextLang = window.TideI18n?.toggleLang?.() || 'en';
      if (state.currentUserId) {
        render();
      } else {
        window.TideI18n?.applyDomTranslations?.(document);
      }
      toast(nextLang === 'sw' ? '🇹🇿 Lugha: Kiswahili' : '🇬🇧 Language: English');
      break;
    }
    case 'print-thermal-receipt': {
      const order = salesOrderRows().find(o => o.id === id) || state.orders.find(o => o.id === id) || state.sales.find(s => s.id === id);
      if (order) printThermalReceipt(order);
      break;
    }
    case 'update-order-delivery': openOrderDeliveryDialog(id); break;
    case 'print-delivery-note': printDeliveryNote(id); break;
    case 'print-order-invoice': {
      const order = state.orders.find(o => o.id === id) || state.sales.find(s => s.id === id);
      if (order) printOrderInvoice(order);
      break;
    }
    case 'close-modal': stopBarcodeScanner(); currentDraftAttachments = []; document.getElementById('app-modal')?.close(); break;
    case 'export-sales':
      downloadCSV('tide-sales.csv', [
        ['Date', 'Time added', 'Order', 'Customer', 'Added by', 'Total', 'Due amount', 'Payment method', 'Status', 'Payment'],
        ...salesOrderRows().map(r => {
          const due = Math.max(0, Number(r.total || 0) - Number(r.paid || 0));
          const ps = orderPaymentStatus(r);
          const exportDue = (ps === 'Due' || ps === 'Partially paid' || (due > 0 && r.status !== 'Draft')) ? due : 0;
          const meta = resolveRecordCreatedMeta(r);
          return [r.date, meta.timeText || '', r.id, r.customer, meta.createdBy || '', r.total, exportDue, orderPaymentMethodLabel(r), r.status, ps];
        })
      ]);
      break;
    case 'export-financial-report': {
      const report = reportPeriodData();
      const receivables = accountOutstandingTotal('Customer');
      const payables = accountOutstandingTotal('Supplier');
      const methodTotals = new Map(); report.sales.forEach(sale => { const method = sale.method || 'Other'; methodTotals.set(method, (methodTotals.get(method) || 0) + (Number(sale.total) || 0)); });
      const reportBankRows = buildBankDepositComparisonRows(report.start, report.end);
      const reportBanked = reportBankRows.reduce((s, r) => s + r.banked, 0);
      const reportHasBank = reportBankRows.some(r => r.hasAnyLog);
      downloadCSV(`tide-financial-${reportPeriod}-${today()}.csv`, [
        ['Report', report.label], ['From', report.start], ['To', report.end], [],
        ['Measure', 'Amount TZS'],
        ['Sales revenue', report.salesTotal],
        ...(reportHasBank || shouldShowBankDeposits() ? [
          ['Amount sent to bank', reportBanked],
          ['Bank vs recorded sales variance', reportBanked - report.salesTotal]
        ] : []),
        ['Cost of goods sold (COGS)', report.cogsTotal],
        ['Gross profit', report.grossProfit],
        ['Operating expenses', report.expensesTotal],
        ['Net profit', report.netProfit],
        ['Customer payments collected', report.collected],
        ['Purchases ordered', report.purchaseTotal],
        ['Supplier payments made', report.supplierPaid],
        ['Operating expenses paid', report.expensesPaid],
        ['Net cash movement', report.netCollected],
        ['Customer receivables', receivables],
        ['Supplier payables', payables], [],
        ['Sales by payment method', 'Amount TZS'], ...Array.from(methodTotals)
      ]);
      break;
    }
    case 'export-inventory':
      downloadCSV('tide-inventory.csv', [
        ['SKU', 'Product', 'Category', 'Price TZS', 'Cost TZS', 'Stock', 'Low stock alert', 'Unit', 'Expiry Date', 'Batch / Lot #', 'Status'],
        ...sortProducts(state.products).map(p => [p.id, p.name, p.category, p.price, p.cost, p.stock, p.low, p.unit, p.expiryDate || '', p.batchNumber || '', getProductStockStatus(p).label])
      ]);
      break;
    case 'export-stocktakes': {
      const stocktakes = Array.isArray(state.stocktakes) ? state.stocktakes : [];
      downloadCSV(`tide-stocktakes-${today()}.csv`, [
        ['Session ID', 'Date', 'Auditor', 'Reason', 'Products Counted', 'Matches', 'Shortages', 'Surpluses', 'Net Quantity Delta', 'Net Cost Impact TZS'],
        ...stocktakes.map(s => [
          s.id,
          s.dateStr || s.date?.slice(0, 10),
          s.user || 'Administrator',
          s.reason || '',
          s.countedProducts || s.items?.length || 0,
          s.matchedCount || 0,
          s.shortageCount || 0,
          s.surplusCount || 0,
          s.netQtyDelta || 0,
          s.netValueDelta || 0
        ])
      ]);
      toast('Stock take audit sessions exported to CSV');
      break;
    }
    case 'products-page-prev': {
      if (productsPage > 1) { productsPage--; render(); }
      break;
    }
    case 'products-page-next': {
      productsPage++;
      render();
      break;
    }
    case 'force-cloud-sync': {
      toast('Refreshing active branch ERP from cloud database...');
      (async () => {
        try {
          const ok = await hydrateActiveBranchFromCloud(activeBranch?.id || 'BR-MAIN');
          if (ok) {
            refreshBranchSwitcher();
            refreshNotificationIndicator();
            updateConnection();
            render();
            toast(`✓ ${activeBranch?.name || 'Branch'} synced (${state.products.length} products, ${state.customers.length} customers, ${state.sales.length} sales)`);
          } else {
            toast('Could not reach cloud — using local offline cache');
          }
        } catch (err) {
          console.warn('Manual full ERP sync failed:', err);
          toast('Could not reach cloud — using local offline cache');
        }
      })();
      break;
    }
    case 'force-reload-app': {
      forceReloadApp();
      break;
    }
    case 'export-stock-movements': {
      const movements = Array.isArray(state.stockMovements) ? state.stockMovements : [];
      downloadCSV(`tide-stock-movements-${today()}.csv`, [
        ['Date', 'Product', 'Product ID', 'Movement ID', 'Before Stock', 'After Stock', 'Quantity Delta', 'Reason', 'Auditor'],
        ...movements.map(m => [
          m.date,
          m.product || '',
          m.productId || '',
          m.id || '',
          m.before !== undefined ? m.before : '',
          m.after !== undefined ? m.after : '',
          m.delta !== undefined ? m.delta : '',
          m.reason || '',
          m.user || ''
        ])
      ]);
      toast('Stock movements ledger exported to CSV');
      break;
    }
    case 'export-product-sales': {
      const allOrders = typeof salesOrderRows === 'function' ? salesOrderRows() : (state.orders || []);
      const validOrders = allOrders.filter(o => o.status !== 'Draft' && o.status !== 'Cancelled');
      const rows = state.products.map(p => {
        let sold = 0, rev = 0;
        for (const o of validOrders) {
          for (const line of o.items || []) {
            if (line.productId === p.id || line.product === p.name) {
              const q = Number(line.qty || 0);
              sold += q;
              rev += q * Number(line.unitPrice || p.price || 0);
            }
          }
        }
        const cogs = sold * Number(p.cost || 0);
        const profit = rev - cogs;
        const margin = rev > 0 ? ((profit / rev) * 100).toFixed(1) : '0.0';
        const avg = sold > 0 ? Math.round(rev / sold) : p.price;
        return [p.id, p.name, p.sku || p.id, p.category || '', p.stock, sold, avg, rev, cogs, profit, `${margin}%`];
      });
      downloadCSV(`tide-product-sales-report-${today()}.csv`, [
        ['Product ID', 'Product Name', 'SKU', 'Category', 'Current Stock', 'Units Sold', 'Avg Selling Price TZS', 'Total Revenue TZS', 'COGS TZS', 'Gross Profit TZS', 'Margin %'],
        ...rows
      ]);
      toast('Product sales report exported to CSV');
      break;
    }
    case 'export-product-purchases': {
      const purchases = (state.purchases || []).filter(p => p.status !== 'Draft' && p.status !== 'Cancelled');
      const rows = state.products.map(p => {
        let bought = 0, spend = 0;
        const sups = new Set();
        for (const po of purchases) {
          for (const line of po.lines || po.items || []) {
            if (line.productId === p.id || line.product === p.name) {
              const q = Number(line.qty || 0);
              spend += q * Number(line.unitCost || p.cost || 0);
              bought += q;
              if (po.supplier) sups.add(po.supplier);
            }
          }
        }
        const avg = bought > 0 ? Math.round(spend / bought) : p.cost;
        return [p.id, p.name, p.sku || p.id, p.category || '', p.stock, bought, avg, spend, [...sups].join('; ')];
      });
      downloadCSV(`tide-product-purchases-report-${today()}.csv`, [
        ['Product ID', 'Product Name', 'SKU', 'Category', 'Current Stock', 'Units Restocked', 'Avg Purchase Cost TZS', 'Total Spend TZS', 'Suppliers'],
        ...rows
      ]);
      toast('Product purchases report exported to CSV');
      break;
    }
    case 'export-bank-report': {
      const rows = buildBankDepositComparisonRows();
      downloadCSV(`tide-bank-reconciliation-${today()}.csv`, [
        ['Date', 'Orders Count', 'Recorded Sales TZS', 'Daily Bank Log TZS', 'Per-Order Banked TZS', 'Total Sent to Bank TZS', 'Difference (Banked - Sales) TZS', 'Status', 'Daily Entries', 'Order Deposits', 'Notes', 'Logged By'],
        ...rows.map(r => [
          r.date,
          r.orderCount,
          r.recordedSales,
          r.dailyBanked,
          r.orderBanked,
          r.banked,
          r.hasAnyLog ? r.difference : '',
          !r.hasAnyLog ? 'Not logged' : r.difference > 0 ? 'Unrecorded excess' : r.difference < 0 ? 'Shortfall' : 'Balanced',
          r.deposits.length,
          r.orderDepositsCount,
          r.deposits.map(d => d.note).filter(Boolean).join('; '),
          [...new Set(r.deposits.map(d => d.createdBy).filter(Boolean))].join(', ')
        ])
      ]);
      toast('Bank reconciliation report exported to CSV');
      break;
    }
    case 'export-payment-report': {
      const records = collectAllPaymentRecords();
      downloadCSV(`tide-payment-report-${today()}.csv`, [
        ['Date', 'Direction', 'Party Type', 'Party ("Made to" / "Received from")', 'Amount TZS', 'Payment Method', 'Reference ID', 'Memo / Notes'],
        ...records.map(r => [
          r.date,
          r.direction === 'INFLOW' ? 'Inflow (Received)' : 'Outflow (Paid out)',
          r.partyType,
          r.party,
          r.amount,
          r.method,
          r.sourceId,
          r.memo
        ])
      ]);
      toast('Payment report exported to CSV');
      break;
    }
    case 'export-expiry-report': {
      const expiringList = state.products.filter(p => p.expiryDate).sort((a, b) => String(a.expiryDate).localeCompare(String(b.expiryDate)));
      downloadCSV('tide-product-expiry-report.csv', [
        ['SKU', 'Product', 'Category', 'Batch #', 'Stock', 'Unit', 'Unit Cost TZS', 'Total Cost Value TZS', 'Selling Price TZS', 'Expiry Date', 'Days Status', 'Status'],
        ...expiringList.map(p => {
          const info = getProductExpiryInfo(p);
          const totalCost = (Number(p.stock) || 0) * (Number(p.cost) || 0);
          return [p.id, p.name, p.category, p.batchNumber || '', p.stock, p.unit, p.cost, totalCost, p.price, p.expiryDate, info.label, info.status.toUpperCase()];
        })
      ]);
      toast('Product expiration report downloaded');
      break;
    }
    case 'jump-to-expiry': {
      const el = document.getElementById('product-expiration-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      break;
    }
    case 'toggle-mobile-menu': {
      toggleMobileSidebar();
      break;
    }
    case 'jump-to-pos-cart': {
      if (window.innerWidth <= 760) setPosCartSheetOpen(true);
      else document.querySelector('.cart-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    case 'jump-to-pricelist': {
      const el = document.getElementById('product-pricelist-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      break;
    }
    case 'pricelist-pick-samples': {
      const count = Math.max(1, Number(button.dataset.count) || 10);
      const cfg = getPriceListConfig();
      const picked = pickRepresentativeSampleProducts(count);
      if (!picked.length) { toast('Add active products first to pick samples'); break; }
      cfg.mode = 'samples';
      cfg.sampleIds = picked;
      savePriceListConfig();
      render();
      document.getElementById('product-pricelist-section')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      toast(`★ Selected ${picked.length} representative sample product${picked.length === 1 ? '' : 's'} across categories`);
      break;
    }
    case 'pricelist-use-selected': {
      const ids = Array.from(selectedProductIds);
      if (!ids.length) { toast('Tick products in the table above first'); break; }
      const cfg = getPriceListConfig();
      cfg.mode = 'samples';
      cfg.sampleIds = Array.from(new Set([...(cfg.sampleIds || []), ...ids]));
      savePriceListConfig();
      render();
      document.getElementById('product-pricelist-section')?.scrollIntoView({ behavior: 'smooth' });
      toast(`✓ Added ${ids.length} product${ids.length === 1 ? '' : 's'} to your custom sample price list`);
      break;
    }
    case 'pricelist-select-all-filtered': {
      const cfg = getPriceListConfig();
      const shownIds = getPriceListPreviewRows(cfg).map(p => p.id);
      cfg.mode = 'samples';
      cfg.sampleIds = Array.from(new Set([...(cfg.sampleIds || []), ...shownIds]));
      savePriceListConfig();
      render();
      toast(`Selected ${shownIds.length} shown product${shownIds.length === 1 ? '' : 's'}`);
      break;
    }
    case 'pricelist-clear-samples': {
      const cfg = getPriceListConfig();
      cfg.sampleIds = [];
      savePriceListConfig();
      render();
      toast('Cleared sample product selection');
      break;
    }
    case 'pricelist-reset-overrides': {
      const cfg = getPriceListConfig();
      cfg.overrides = {};
      savePriceListConfig();
      render();
      toast('↺ Reset all custom price overrides');
      break;
    }
    case 'pricelist-download-pdf': {
      downloadPriceListPDF();
      break;
    }
    case 'pricelist-download-csv': {
      downloadPriceListCSV();
      break;
    }
    case 'pricelist-download-html': {
      downloadPriceListHTML();
      break;
    }
    case 'filter-expiry-tab': {
      inventoryExpiryTab = button.dataset.tab || 'attention';
      render();
      const el = document.getElementById('product-expiration-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      break;
    }
    case 'write-off-expired': {
      const product = state.products.find(p => p.id === id);
      if (!product) break;
      if (!product.stock || product.stock <= 0) {
        toast(`${product.name} currently has 0 on-hand stock`);
        break;
      }
      openDialog('confirm-write-off', `Write off expired stock: ${esc(product.name)}`,
        'Record an inventory loss and write off remaining stock for this expired product.',
        `<div class="form-grid">
          <div class="field"><label>Product</label><strong>${esc(product.name)} (${esc(product.id)})</strong></div>
          <div class="field"><label>Batch / Lot #</label><span>${esc(product.batchNumber || 'None')}</span></div>
          <div class="field"><label>Expiry Date</label><span style="color:#ef233c;font-weight:900">${esc(product.expiryDate)}</span></div>
          <div class="field"><label>Quantity to write off</label><input type="number" name="writeoff-qty" value="${product.stock}" min="1" max="${product.stock}" class="text-input" required></div>
          <div class="field full"><label>Reason / Disposal method</label><input type="text" name="writeoff-reason" value="Expired stock disposal" class="text-input" required></div>
        </div>`,
        'Confirm write-off'
      );
      document.getElementById('modal-content').dataset.recordId = product.id;
      break;
    }
    case 'clearance-discount': {
      const product = state.products.find(p => p.id === id);
      if (!product) break;
      const p10 = Math.round(product.price * 0.9);
      const p20 = Math.round(product.price * 0.8);
      const p30 = Math.round(product.price * 0.7);
      const p50 = Math.round(product.price * 0.5);
      openDialog('confirm-clearance-discount', `Clearance discount: ${esc(product.name)}`,
        `Reduce selling price to clear expiring inventory before ${esc(product.expiryDate || 'expiry')}.`,
        `<div class="form-grid">
          <div class="field"><label>Current Selling Price</label><strong>${money(product.price)}</strong></div>
          <div class="field"><label>Unit Cost (Floor)</label><span>${money(product.cost)}</span></div>
          <div class="field full">
            <label>Suggested clearance discounts</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0">
              <button type="button" class="button small" onclick="document.getElementById('clearance-price-input').value='${p10}'">10% off (${money(p10)})</button>
              <button type="button" class="button small" onclick="document.getElementById('clearance-price-input').value='${p20}'">20% off (${money(p20)})</button>
              <button type="button" class="button small" onclick="document.getElementById('clearance-price-input').value='${p30}'">30% off (${money(p30)})</button>
              <button type="button" class="button small danger-action" onclick="document.getElementById('clearance-price-input').value='${p50}'">50% off (${money(p50)})</button>
            </div>
          </div>
          <div class="field full"><label>New Selling Price (TZS)</label><input type="number" id="clearance-price-input" name="clearance-price" value="${p20}" min="0" class="text-input" required></div>
        </div>`,
        'Apply discount'
      );
      document.getElementById('modal-content').dataset.recordId = product.id;
      break;
    }
    case 'edit-expiry': {
      const product = state.products.find(p => p.id === id);
      if (!product) break;
      openDialog('update-product-expiry', `Update Expiry & Batch: ${esc(product.name)}`,
        'Set or update expiration date and batch/lot identifier.',
        `<div class="form-grid">
          ${inputField('edit-expiry-date', 'Expiration date', '', 'date', false, product.expiryDate || '')}
          ${inputField('edit-expiry-batch', 'Batch / Lot #', 'e.g. B-2026-001', 'text', false, product.batchNumber || '')}
        </div>`,
        'Save expiry details'
      );
      document.getElementById('modal-content').dataset.recordId = product.id;
      break;
    }
    case 'export-ledger':
      downloadCSV('tide-ledger.csv', [['Reference', 'Type', 'Party', 'Date', 'Entry', 'Amount TZS', 'Memo'], ...state.entries.map(e => [e.id, e.partyType, e.party, e.date, e.type, e.amount, e.memo])]);
      break;
    default:
      console.log('Action triggered:', action);
  }
}

function downloadCSV(filename, rows) {
  const sanitizeCell = (v) => {
    let str = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return `"${str.replaceAll('"', '""')}"`;
  };
  const csv = rows.map(r => r.map(sanitizeCell).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
  toast('CSV download ready');
}

async function importProductsCSV(csv) {
  const rows = csv.split(/\r?\n/).filter(line => line.trim());
  if (rows.length < 2) { toast('CSV has no product rows'); return; }
  const delimiter = detectCSVDelimiter(rows[0]);
  const rawHeaders = parseCSVLine(rows[0], delimiter);
  const headers = rawHeaders.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));

  const findCol = (...aliases) => {
    let idx = headers.findIndex(h => aliases.includes(h));
    if (idx !== -1) return idx;
    idx = headers.findIndex(h => aliases.some(a => h.includes(a)));
    return idx;
  };

  const nameIdx = findCol('name', 'product', 'productname', 'item', 'itemname', 'description', 'title');
  const skuIdx = findCol('sku', 'code', 'id', 'productcode', 'itemcode', 'barcode');
  const catIdx = findCol('category', 'group', 'type', 'department');
  const priceIdx = findCol('price', 'sellingprice', 'selling', 'saleprice', 'salesprice', 'retailprice', 'unitprice', 'retail', 'rate');
  const costIdx = findCol('cost', 'unitcost', 'costprice', 'buyprice', 'buyingprice', 'purchaseprice', 'purchasecost', 'buying');
  const stockIdx = findCol('stock', 'quantity', 'qty', 'openingstock', 'onhand', 'inventory', 'balance');
  const lowIdx = findCol('lowstock', 'reorderlevel', 'reorder', 'minstock', 'alert', 'low');
  const unitIdx = findCol('unit', 'measurementunit', 'uom', 'measure');
  const expiryIdx = findCol('expirydate', 'expiry', 'expirationdate', 'expiration', 'expires', 'bestbefore', 'useby', 'exp');
  const batchIdx = findCol('batchnumber', 'batch', 'batchno', 'lot', 'lotnumber', 'lotno');

  // O(1) lookup maps so importing thousands of products is instantaneous
  const bySku = new Map();
  const byName = new Map();
  const usedSkus = new Set();
  for (const p of state.products) {
    if (p?.id) {
      bySku.set(String(p.id).trim(), p);
      usedSkus.add(String(p.id).trim());
    }
    if (p?.name) {
      byName.set(String(p.name).trim().toLowerCase(), p);
    }
  }
  const categorySet = new Set(state.productCategories || []);
  const branchCode = (activeBranch?.id || 'BR-MAIN').replace(/[^A-Za-z0-9]/g, '').slice(-6);
  const tsPrefix = String(Date.now()).slice(-6);
  let autoSeq = 1;
  const nextUniqueSku = () => {
    let candidate;
    do {
      candidate = `SKU-${branchCode}-${tsPrefix}${String(autoSeq++).padStart(4, '0')}`;
    } while (usedSkus.has(candidate));
    usedSkus.add(candidate);
    return candidate;
  };

  let added = 0;
  let updated = 0;
  const newlyAdded = [];
  const touchedMap = new Map();

  for (const rowText of rows.slice(1)) {
    const row = parseCSVLine(rowText, delimiter);
    const name = (nameIdx !== -1 ? row[nameIdx] : '')?.trim() || '';
    if (!name) continue;

    const rawSku = (skuIdx !== -1 && row[skuIdx]) ? row[skuIdx].trim() : '';
    const existing = rawSku
      ? bySku.get(rawSku)
      : byName.get(name.toLowerCase());

    const sku = existing ? existing.id : (rawSku || nextUniqueSku());
    usedSkus.add(sku);

    const category = (catIdx !== -1 && row[catIdx]) ? row[catIdx].trim() : 'General';
    const price = priceIdx !== -1 ? parseCSVNumber(row[priceIdx]) : 0;
    const cost = costIdx !== -1 ? parseCSVNumber(row[costIdx]) : 0;
    const stock = stockIdx !== -1 ? Math.max(0, parseCSVNumber(row[stockIdx])) : 0;
    const low = lowIdx !== -1 ? Math.max(0, parseCSVNumber(row[lowIdx])) : 5;
    const unit = (unitIdx !== -1 && row[unitIdx]) ? row[unitIdx].trim() : 'Piece';
    const expiryDate = expiryIdx !== -1 ? parseCSVDate(row[expiryIdx]) : '';
    const batchNumber = (batchIdx !== -1 && row[batchIdx]) ? row[batchIdx].trim() : '';

    const product = {
      id: sku,
      name,
      category,
      price,
      cost,
      stock,
      low,
      unit,
      status: 'Active',
      expiryDate,
      batchNumber
    };

    if (existing) {
      Object.assign(existing, product);
      touchedMap.set(existing.id, existing);
      updated++;
    } else {
      newlyAdded.push(product);
      bySku.set(product.id, product);
      byName.set(name.toLowerCase(), product);
      touchedMap.set(product.id, product);
      added++;
    }
    if (!categorySet.has(category)) {
      categorySet.add(category);
      state.productCategories.push(category);
    }
  }

  if (newlyAdded.length) {
    state.products = [...newlyAdded.reverse(), ...state.products];
  }

  const touchedProducts = Array.from(touchedMap.values());
  saveState();
  render();

  if (!touchedProducts.length) {
    toast('No valid product rows found in CSV');
    return;
  }

  if (typeof window.TideFirebase?.batchSyncProducts === 'function') {
    toast(`Uploading all ${touchedProducts.length} products to cloud...`);
    try {
      const res = await window.TideFirebase.batchSyncProducts(touchedProducts, (done, total) => {
        if (total > 450 && done < total) {
          toast(`Uploading products to cloud: ${done} / ${total}...`);
        }
      });
      if (res.failed > 0) {
        toast(`Uploaded ${res.synced}/${res.total} products (${res.failed} failed)`);
      } else {
        toast(`✓ All ${res.synced} products uploaded (${added} added, ${updated} updated) — live across all devices!`);
      }
    } catch (err) {
      console.error('CSV cloud batch upload error:', err);
      toast(`${added} added, ${updated} updated locally; cloud sync will retry automatically`);
    }
  } else {
    toast(`${added} added, ${updated} updated with verified pricing & stock`);
  }
}

// Keep table action menus outside the scroll-clipped table.
let orderActionsPortal = null;
let orderActionsAnchor = null;
let dateFilterPortal = null;
let dateFilterAnchor = null;
function closeDateFilterPortal() {
  dateFilterPortal?.remove();
  dateFilterPortal = null;
  dateFilterAnchor = null;
}
function positionDateFilterPortal() {
  if (!dateFilterPortal || !dateFilterAnchor?.isConnected) { closeDateFilterPortal(); return; }
  const rect = dateFilterAnchor.getBoundingClientRect();
  const width = Math.min(250, window.innerWidth - 24);
  const height = dateFilterPortal.getBoundingClientRect().height;
  let left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
  let top = rect.bottom + 6;
  if (top + height > window.innerHeight - 8 && rect.top - height - 6 >= 8) top = rect.top - height - 6;
  top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
  Object.assign(dateFilterPortal.style, { left: `${left}px`, top: `${top}px`, width: `${width}px` });
}
function openDateFilterPortal(details) {
  closeDateFilterPortal();
  const popover = details.querySelector('.date-filter-popover');
  if (!popover) return;
  dateFilterAnchor = details.querySelector('summary');
  dateFilterPortal = document.createElement('div');
  dateFilterPortal.className = 'date-filter-popover date-filter-portal';
  dateFilterPortal.innerHTML = popover.innerHTML;
  document.body.append(dateFilterPortal);
  positionDateFilterPortal();
}
document.addEventListener('click', event => {
  const summary = event.target.closest('.date-filter > summary');
  if (summary) {
    event.preventDefault();
    const details = summary.closest('details');
    if (dateFilterAnchor === summary) closeDateFilterPortal(); else openDateFilterPortal(details);
    return;
  }
  if (dateFilterPortal && !event.target.closest('.date-filter-portal')) closeDateFilterPortal();
}, true);
window.addEventListener('scroll', () => {
  if (dateFilterPortal) positionDateFilterPortal();
}, { passive: true });
window.addEventListener('resize', positionDateFilterPortal);
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeDateFilterPortal(); });

function closeOrderActionsPortal() {
  orderActionsPortal?.remove();
  orderActionsPortal = null;
  orderActionsAnchor = null;
}
function positionOrderActionsPortal() {
  if (!orderActionsPortal || !orderActionsAnchor?.isConnected) { closeOrderActionsPortal(); return; }
  const anchor = orderActionsAnchor.querySelector('summary');
  if (!anchor) { closeOrderActionsPortal(); return; }
  const rect = anchor.getBoundingClientRect();
  if (rect.bottom < -50 || rect.top > window.innerHeight + 50) { closeOrderActionsPortal(); return; }
  orderActionsPortal.style.width = 'max-content';
  orderActionsPortal.style.minWidth = '210px';
  orderActionsPortal.style.maxWidth = 'min(320px, calc(100vw - 20px))';
  const width = Math.min(orderActionsPortal.offsetWidth || 220, window.innerWidth - 16);
  const height = Math.min(orderActionsPortal.scrollHeight, window.innerHeight - 16);
  let left = rect.right - width;
  if (left < 8) left = rect.left;
  left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
  let top = rect.bottom + 4;
  if (top + height > window.innerHeight - 8 && rect.top - height - 4 >= 8) top = rect.top - height - 4;
  top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
  Object.assign(orderActionsPortal.style, {
    position: 'fixed',
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    maxHeight: `${window.innerHeight - 16}px`,
    zIndex: '10000'
  });
}
function openOrderActionsPortal(details) {
  closeOrderActionsPortal();
  const menu = details.querySelector('.order-actions-menu');
  if (!menu) return;
  orderActionsAnchor = details;
  orderActionsPortal = document.createElement('div');
  orderActionsPortal.className = 'order-actions-portal order-actions-menu';
  orderActionsPortal.setAttribute('role', 'menu');
  orderActionsPortal.innerHTML = menu.innerHTML;
  document.body.append(orderActionsPortal);
  if (typeof window.TideI18n?.applyDomTranslations === 'function') {
    window.TideI18n.applyDomTranslations(orderActionsPortal);
  }
  positionOrderActionsPortal();
}
document.addEventListener('click', event => {
  const summary = event.target.closest('.order-actions > summary');
  if (summary) {
    event.preventDefault();
    event.stopPropagation();
    const details = summary.closest('details');
    if (orderActionsAnchor === details) closeOrderActionsPortal(); else openOrderActionsPortal(details);
    return;
  }
  if (orderActionsPortal && !event.target.closest('.order-actions-portal')) closeOrderActionsPortal();
}, true);
document.addEventListener('click', event => {
  if (event.target.closest('.order-actions-portal [data-action]')) setTimeout(closeOrderActionsPortal, 25);
}, true);
window.addEventListener('scroll', () => {
  if (orderActionsPortal) positionOrderActionsPortal();
}, { passive: true });
window.addEventListener('resize', positionOrderActionsPortal);
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeOrderActionsPortal(); });

// Global Event Listeners
document.addEventListener('click', event => {
  const toggleBtn = event.target.closest('#toggle-password-btn, .pwd-visibility-toggle');
  if (toggleBtn) {
    const wrap = toggleBtn.closest('.input-wrap');
    const pwdInput = wrap?.querySelector('input') || document.getElementById('login-password');
    if (pwdInput) {
      const isPwd = pwdInput.type === 'password';
      pwdInput.type = isPwd ? 'text' : 'password';
      toggleBtn.textContent = isPwd ? '🙈' : '👁';
      toggleBtn.setAttribute('title', isPwd ? 'Hide password' : 'Show password');
    }
    return;
  }
  const tabBtn = event.target.closest('[data-auth-tab], [data-switch-auth]');
  if (tabBtn) {
    const targetTab = tabBtn.dataset.authTab || tabBtn.dataset.switchAuth;
    if (targetTab && typeof switchAuthTab === 'function') switchAuthTab(targetTab);
    return;
  }
  if (!event.target.closest('.stocktake-search-wrap')) {
    const sr = document.getElementById('stocktake-search-results');
    if (sr) sr.hidden = true;
  }
  if (!event.target.closest('.transaction-product-search')) {
    document.querySelectorAll('.transaction-suggestions').forEach(el => { el.hidden = true; });
  }
  const nav = event.target.closest('[data-page]');
  if (nav) {
    event.preventDefault();
    setPage(nav.dataset.page);
    return;
  }
  if (event.target.matches('.pos-qty-input, .cart-qty-input')) return;
  const action = event.target.closest('[data-action]');
  if (action) {
    handleAction(action);
    return;
  }
  const orderViewTarget = event.target.closest('[data-order-view-id]');
  if (orderViewTarget && !event.target.closest('details, button, a, input, select, .order-actions-menu')) {
    if (window.getSelection && window.getSelection().toString().trim()) return;
    const proxy = document.createElement('button');
    proxy.dataset.action = 'view-order';
    proxy.dataset.id = orderViewTarget.dataset.orderViewId;
    handleAction(proxy);
  }
});

document.addEventListener('change', event => {
  if (event.target.id === 'home-debts-sort') {
    const nextSort = event.target.value || 'oldest';
    if (['oldest', 'newest', 'highest', 'lowest'].includes(nextSort)) {
      localStorage.setItem('tide-erp-home-debts-sort', nextSort);
      render();
    }
    return;
  }
  if (event.target.id === 'attachment-file-input') {
    const files = event.target.files;
    handleFilesSelected(files, att => {
      currentDraftAttachments.push(att);
      const list = document.getElementById('attachments-list');
      if (list) {
        list.classList.remove('is-empty');
        list.innerHTML = renderAttachmentCards(currentDraftAttachments, { allowDelete: true });
      }
    });
    event.target.value = '';
  } else if (event.target.dataset.galleryRecordId) {
    const recordId = event.target.dataset.galleryRecordId;
    const scope = event.target.dataset.galleryScope;
    const files = event.target.files;
    handleFilesSelected(files, att => {
      let targetRecord = null;
      if (scope === 'order') {
        targetRecord = state.orders.find(o => o.id === recordId) || state.sales.find(s => s.id === recordId);
      } else if (scope === 'purchase') {
        targetRecord = state.purchases.find(p => p.id === recordId);
      } else if (scope === 'entry') {
        targetRecord = state.entries.find(e => e.id === recordId);
      } else if (scope === 'expense') {
        targetRecord = (state.expenses || []).find(e => e.id === recordId);
      }
      if (targetRecord) {
        targetRecord.attachments = targetRecord.attachments || [];
        targetRecord.attachments.push(att);
        saveState();
        recordActivity('Attachment added', `${att.name} · ${targetRecord.id}`, targetRecord.id);
        const list = document.getElementById(`gallery-attachments-list-${recordId}`);
        if (list) {
          list.classList.remove('is-empty');
          list.innerHTML = renderAttachmentCards(targetRecord.attachments, { allowDelete: true, recordId, scope });
        }
        toast(`Attached "${att.name}"`);
      }
    });
    event.target.value = '';
  }
});

document.addEventListener('dragover', event => {
  const dropzone = event.target.closest('#attachments-dropzone');
  if (dropzone) {
    event.preventDefault();
    dropzone.classList.add('dragover');
  }
});

document.addEventListener('dragleave', event => {
  const dropzone = event.target.closest('#attachments-dropzone');
  if (dropzone) dropzone.classList.remove('dragover');
});

document.addEventListener('drop', event => {
  const dropzone = event.target.closest('#attachments-dropzone');
  if (dropzone) {
    event.preventDefault();
    dropzone.classList.remove('dragover');
    const files = event.dataTransfer?.files;
    if (files && files.length) {
      handleFilesSelected(files, att => {
        currentDraftAttachments.push(att);
        const list = document.getElementById('attachments-list');
        if (list) {
          list.classList.remove('is-empty');
          list.innerHTML = renderAttachmentCards(currentDraftAttachments, { allowDelete: true });
        }
      });
    }
  }
});

document.addEventListener('click', event => {
  const dropzone = event.target.closest('#attachments-dropzone');
  if (dropzone && !event.target.closest('input[type="file"]') && !event.target.closest('button') && !event.target.closest('label')) {
    const input = dropzone.parentElement?.querySelector('#attachment-file-input');
    if (input) input.click();
  }
});

document.addEventListener('focusin', event => {
  const searchKind = event.target?.dataset?.transactionSearch;
  if (searchKind) renderTransactionSuggestions(searchKind, event.target.value, true);
});

document.addEventListener('keydown', event => {
  const txSearchKind = event.target?.dataset?.transactionSearch;
  if (txSearchKind) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const q = (event.target.value || '').trim();
      const matches = getMatchingTransactionProducts(txSearchKind, q);
      if (q && matches.length) {
        addTransactionProduct(txSearchKind, matches[0].id);
      } else {
        renderTransactionSuggestions(txSearchKind, q, true);
      }
      return;
    }
    if (event.key === 'Escape') {
      const sug = document.getElementById(`${txSearchKind}-product-suggestions`);
      if (sug) sug.hidden = true;
      return;
    }
  }
  if (event.key === 'Enter' || event.key === ' ') {
    const nav = event.target.closest('[data-page]');
    if (nav && nav.tagName !== 'BUTTON' && nav.tagName !== 'A' && nav.tagName !== 'INPUT' && nav.tagName !== 'TEXTAREA') {
      event.preventDefault();
      setPage(nav.dataset.page);
    }
  }
});

window.addEventListener('popstate', event => {
  const targetPage = event.state?.erpPage || (location.hash ? location.hash.replace(/^#/, '') : 'home');
  if (targetPage && pageLabels[targetPage] && targetPage !== page) {
    if (canViewPage(targetPage)) {
      page = targetPage;
      tableQuery = '';
      selectedProductIds.clear();
      document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
      render();
    }
  }
});

document.addEventListener('invalid', event => {
  if (!event.target?.closest?.('#modal-content')) return;
  event.preventDefault();
  const field = event.target;
  const label = field.closest('.field, .transaction-number')?.querySelector('label, span')?.textContent?.trim()
    || field.getAttribute('aria-label')
    || field.name
    || 'Field';
  try {
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field.focus();
  } catch {}
  toast(`⚠️ ${label}: ${field.validationMessage || 'Please enter a valid value'}`);
}, true);

document.addEventListener('submit', event => {
  if (event.target.id === 'login-form') {
    event.preventDefault();
    handleLogin(event.target);
  } else if (event.target.id === 'register-form') {
    event.preventDefault();
    handleRegister(event.target);
  } else if (event.target.id === 'screen-lock-form') {
    event.preventDefault();
    handleUnlockSubmit(event.target);
  } else if (event.target.id === 'company-settings-form') {
    event.preventDefault();
    if (!isWorkspaceAdministrator() && !userHasPermission('settings', 'edit-company')) { toast('You do not have permission to change company settings'); return; }
    saveCompanySettings(event.target);
  } else if (event.target.id === 'modal-content' && event.target.dataset.dialogKind) {
    event.preventDefault();
    const submitButton = event.submitter;
    if (submitButton?.disabled) return;
    if (submitButton) submitButton.disabled = true;
    Promise.resolve(handleDialogSubmit(event.target))
      .catch(error => toast(error.message || 'The requested change could not be saved'))
      .finally(() => { if (submitButton?.isConnected) submitButton.disabled = false; });
  }
});

document.addEventListener('input', event => {
  const searchKind = event.target.dataset.transactionSearch;
  if (searchKind) renderTransactionSuggestions(searchKind, event.target.value, true);
  const lineHost = event.target.closest('#order-product-lines, #purchase-product-lines');
  if (lineHost) updateTransactionLines(lineHost.id.startsWith('order-') ? 'order' : 'purchase');
  const summary = event.target.closest('[data-transaction-summary]');
  if (summary) transactionLineTotals(summary.dataset.transactionSummary);
  if (event.target.id === 'table-search') {
    tableQuery = event.target.value;
    productsPage = 1;
    if (searchRenderDebounce) clearTimeout(searchRenderDebounce);
    const delay = tableQuery === '' ? 0 : 160;
    searchRenderDebounce = setTimeout(() => {
      searchRenderDebounce = null;
      render();
      const input = document.getElementById('table-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }, delay);
  }
  if (['setting-primary-color', 'setting-secondary-color', 'setting-canvas-color', 'setting-chart-color'].includes(event.target.id)) {
    const next = readBrandColorInputs();
    syncBrandColorControlsUI(next);
    applyBrandColors(next.primary, next.secondary, false, next);
  }
  if (event.target.classList?.contains('color-hex-input')) {
    const target = event.target.dataset.hexTarget;
    const raw = String(event.target.value || '').trim();
    const withHash = raw.startsWith('#') ? raw : `#${raw}`;
    if (parseHex(withHash) && ['primary', 'secondary', 'canvas', 'chart'].includes(target)) {
      const next = { ...readBrandColorInputs(), [target]: withHash.toLowerCase() };
      syncBrandColorControlsUI(next);
      applyBrandColors(next.primary, next.secondary, false, next);
    }
  }
  if (event.target.id === 'setting-sound-volume') {
    const lbl = document.getElementById('setting-sound-volume-label');
    if (lbl) lbl.textContent = `${event.target.value}%`;
  }
  if (event.target.id === 'report-search') {
    reportSearchQuery = event.target.value;
    if (searchRenderDebounce) clearTimeout(searchRenderDebounce);
    const delay = reportSearchQuery === '' ? 0 : 160;
    searchRenderDebounce = setTimeout(() => {
      searchRenderDebounce = null;
      render();
      const input = document.getElementById('report-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }, delay);
  }
  if (event.target.id === 'bank-deposit-amount' || event.target.id === 'bank-deposit-date') {
    const pv = document.getElementById('bank-deposit-preview');
    if (pv) {
      const dt = document.getElementById('bank-deposit-date')?.value || today();
      const amt = document.getElementById('bank-deposit-amount')?.value || 0;
      pv.innerHTML = renderBankDepositPreviewHtml(dt, amt, pv.dataset.excludeId || '');
    }
  }
  if (event.target.id === 'pos-bank-deposited') {
    updatePosBankHint();
  }
  if (event.target.id === 'order-bank-deposited') {
    transactionLineTotals('order');
  }
  if (event.target.id === 'pos-search') {
    const term = event.target.value || '';
    const clearBtn = document.getElementById('pos-search-clear');
    if (clearBtn) clearBtn.hidden = !term;
    posShowAll = false;
    const grid = document.getElementById('pos-products');
    if (grid) {
      grid.innerHTML = productCards(getPosFilteredProducts(term), { isSearching: Boolean(term.trim()) });
      refreshPermissionVisibility();
    }
  }
  if (event.target.matches('.pos-qty-input, .cart-qty-input')) {
    setPosLineQty(event.target.dataset.posQtyId, event.target.value, { removeIfZero: false });
  }
  if (event.target.classList.contains('stocktake-qty-input')) {
    const row = event.target.closest('tr[data-product-id]');
    if (row) {
      const cur = Number(row.dataset.currentStock || 0);
      const unit = row.dataset.productUnit || '';
      const varCell = row.querySelector('.stocktake-var-cell');
      if (varCell) varCell.innerHTML = renderStocktakeVariance(event.target.value, cur, unit);
      updateStocktakeStats();
      autoSaveStocktakeDraft();
    }
  }
  if (event.target.classList.contains('stocktake-exp-input')) {
    const row = event.target.closest('tr[data-product-id]');
    if (row) {
      const statusCell = row.querySelector('.stocktake-exp-status');
      if (statusCell) statusCell.innerHTML = renderStocktakeExpiryBadge(event.target.value.trim());
      autoSaveStocktakeDraft();
    }
  }
  if (event.target.id === 'stocktake-sheet-search') {
    stocktakeFilterSheet(event.target.value);
    return;
  }
  if (event.target.id === 'stocktake-search-input') {
    handleStocktakeSearch(event.target.value);
  }
  if (event.target.id === 'stocktake-reason') {
    autoSaveStocktakeDraft();
  }
  if (event.target.id === 'pl-title') {
    const cfg = getPriceListConfig();
    cfg.title = event.target.value;
    savePriceListConfig();
  }
  if (event.target.id === 'pl-subtitle') {
    const cfg = getPriceListConfig();
    cfg.subtitle = event.target.value;
    savePriceListConfig();
  }
  if (event.target.id === 'pl-adjust-pct') {
    const cfg = getPriceListConfig();
    cfg.adjustPct = Number(event.target.value) || 0;
    savePriceListConfig();
    const tbody = document.getElementById('pl-preview-body');
    if (tbody) tbody.innerHTML = renderPriceListPreviewRowsHTML(cfg);
  }
  if (event.target.id === 'pl-picker-search') {
    priceListPickerQuery = event.target.value;
    const tbody = document.getElementById('pl-preview-body');
    if (tbody) tbody.innerHTML = renderPriceListPreviewRowsHTML(getPriceListConfig());
  }
  if (event.target.classList.contains('pl-custom-price-input')) {
    const prodId = event.target.dataset.id;
    const cfg = getPriceListConfig();
    const raw = String(event.target.value || '').trim();
    if (raw === '') {
      delete cfg.overrides[prodId];
      event.target.classList.remove('is-overridden');
    } else if (Number.isFinite(Number(raw)) && Number(raw) >= 0) {
      cfg.overrides[prodId] = Math.round(Number(raw));
      event.target.classList.add('is-overridden');
    }
    savePriceListConfig();
  }
});

document.addEventListener('change', event => {
  if (event.target.id === 'select-all-products') {
    const checks = document.querySelectorAll('.product-row-check');
    checks.forEach(cb => {
      selectedProductIds[event.target.checked ? 'add' : 'delete'](cb.dataset.id);
      cb.checked = event.target.checked;
    });
    updateBulkProductBar();
  }
  if (event.target.classList.contains('product-row-check')) {
    selectedProductIds[event.target.checked ? 'add' : 'delete'](event.target.dataset.id);
    updateBulkProductBar();
  }
  if (event.target.id === 'sales-status') { salesStatusFilter = event.target.value; render(); }
  if (event.target.id === 'sales-payment') { salesPaymentFilter = event.target.value; render(); }
  if (event.target.id === 'sales-delivery') { salesDeliveryFilter = event.target.value; render(); }
  if (event.target.id === 'purchase-status') { purchaseStatusFilter = event.target.value; render(); }
  if (event.target.id === 'expense-status') { expenseStatusFilter = event.target.value; render(); }
  if (event.target.id === 'expense-paid-checkbox') {
    const fields = document.getElementById('expense-payment-fields');
    const payDateInput = document.getElementById('expense-payment-date');
    const checked = event.target.checked;
    if (fields) fields.hidden = !checked;
    if (payDateInput) {
      payDateInput.required = checked;
      if (checked && !payDateInput.value) payDateInput.value = document.getElementById('expense-date')?.value || today();
    }
  }
  if (event.target.id === 'report-payment-direction') { reportPaymentDirectionFilter = event.target.value; render(); }
  if (event.target.id === 'report-payment-method') { reportPaymentMethodFilter = event.target.value; render(); }
  if (event.target.id === 'inventory-filter') { inventoryFilter = event.target.value; productsPage = 1; render(); }
  if (event.target.id === 'products-page-size') { productsPageSize = Number(event.target.value) || 0; productsPage = 1; render(); }
  if (event.target.id === 'pl-mode') {
    const cfg = getPriceListConfig();
    cfg.mode = event.target.value;
    savePriceListConfig();
    render();
  }
  if (event.target.id === 'pl-category') {
    const cfg = getPriceListConfig();
    cfg.category = event.target.value;
    savePriceListConfig();
    render();
  }
  if (event.target.id === 'pl-sort') {
    const cfg = getPriceListConfig();
    cfg.sort = event.target.value;
    savePriceListConfig();
    render();
  }
  if (event.target.id === 'pl-rounding') {
    const cfg = getPriceListConfig();
    cfg.rounding = Number(event.target.value) || 0;
    savePriceListConfig();
    render();
  }
  if (event.target.classList.contains('pl-col-check')) {
    const cfg = getPriceListConfig();
    cfg.columns[event.target.dataset.col] = event.target.checked;
    savePriceListConfig();
  }
  if (event.target.classList.contains('pl-opt-check')) {
    const cfg = getPriceListConfig();
    cfg.options[event.target.dataset.opt] = event.target.checked;
    savePriceListConfig();
  }
  if (event.target.classList.contains('pl-sample-check')) {
    const cfg = getPriceListConfig();
    const prodId = event.target.dataset.id;
    if (cfg.mode !== 'samples') {
      // Seamlessly switch to Custom Sample Selection starting from currently included products
      const currentIds = getPriceListExportProducts(cfg).map(p => p.id);
      cfg.mode = 'samples';
      cfg.sampleIds = currentIds;
    }
    const set = new Set(cfg.sampleIds || []);
    if (event.target.checked) set.add(prodId);
    else set.delete(prodId);
    cfg.sampleIds = Array.from(set);
    savePriceListConfig();
    render();
  }
  if (event.target.id === 'inventory-movement-filter') { inventoryMovementTypeFilter = event.target.value; render(); }
  if (event.target.id === 'company-logo-file' && event.target.files?.[0]) {
    processCompanyLogoFile(event.target.files[0]);
    event.target.value = '';
  }
  if (event.target.id === 'payment-party-type') {
    const partyType = event.target.value;
    const partySelect = document.getElementById('payment-party');
    if (partySelect) {
      const names = (partyType === 'Supplier' ? state.suppliers : state.customers).map(p => p.name);
      const opts = names.length ? names : [partyType === 'Supplier' ? 'No suppliers yet' : 'Walk-in customer'];
      partySelect.innerHTML = opts.map(opt => `<option value="${esc(opt)}">${esc(opt)}</option>`).join('');
    }
  }
  if (event.target.matches('[data-permission-module]')) {
    const group = event.target.closest('fieldset');
    group?.querySelectorAll('input[name="user-permission"]').forEach(input => { input.checked = event.target.checked; });
    event.target.indeterminate = false;
  }
  if (event.target.matches('input[name="user-permission"]')) {
    const group = event.target.closest('fieldset'), parent = group?.querySelector('[data-permission-module]');
    const children = [...(group?.querySelectorAll('input[name="user-permission"]') || [])], checked = children.filter(input => input.checked).length;
    if (parent) { parent.checked = checked === children.length; parent.indeterminate = checked > 0 && checked < children.length; }
  }
  if (event.target.id === 'pos-category') {
    posCategory = event.target.value;
    posShowAll = false;
    render();
  }
  if (event.target.matches('.pos-qty-input, .cart-qty-input')) {
    setPosLineQty(event.target.dataset.posQtyId, event.target.value, { removeIfZero: true });
  }
  if (event.target.id === 'pos-customer') posCustomer = event.target.value;
  if (event.target.id === 'pos-method') posMethod = event.target.value;
  if (event.target.id === 'order-customer') {
    updateOrderCreditBanner();
  }
  if (event.target.id === 'order-method') {
    const chosenMethod = event.target.value || '';
    if (chosenMethod.toLowerCase().includes('credit')) {
      const paidInput = document.getElementById('order-paid');
      if (paidInput) {
        paidInput.value = '0';
        transactionLineTotals('order');
      }
    }
  }
  if (event.target.id === 'bank-deposit-date') {
    const pv = document.getElementById('bank-deposit-preview');
    if (pv) {
      const amt = document.getElementById('bank-deposit-amount')?.value || 0;
      pv.innerHTML = renderBankDepositPreviewHtml(event.target.value || today(), amt, pv.dataset.excludeId || '');
    }
  }
  if (event.target.id === 'dashboard-range') {
    dashboardRange = event.target.value;
    render();
  }
  if (event.target.id === 'dash-chart-period') {
    const cfg = getDashChartConfig();
    if (cfg.granularity === 'daily') localStorage.setItem('tide-erp-chart-period-daily', event.target.value);
    else if (cfg.granularity === 'monthly') localStorage.setItem('tide-erp-chart-period-monthly', event.target.value);
    render();
  }
  if (event.target.id === 'product-csv-file' && event.target.files?.[0]) {
    const reader = new FileReader(); reader.onload = () => importProductsCSV(String(reader.result || '')); reader.readAsText(event.target.files[0]); event.target.value = '';
  }
  if (event.target.id === 'stocktake-select-category') {
    const cat = event.target.value;
    if (cat) {
      stocktakeAddCategory(cat);
      event.target.value = '';
    }
  }
});

document.getElementById('theme-toggle')?.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

async function forceReloadApp() {
  toast('Updating app and clearing mobile cache...');
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const reg of registrations) await reg.unregister();
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      for (const key of keys) await caches.delete(key);
    }
  } catch { }
  setTimeout(() => {
    window.location.href = window.location.origin + window.location.pathname + '?v=' + Date.now() + window.location.hash;
  }, 350);
}

function openCloudStatusModal() {
  const connected = typeof isCloudSyncConnected === 'function' && isCloudSyncConnected();
  const deviceType = /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'Phone' : 'PC';
  const prodCount = state?.products?.length || 0;
  const custCount = state?.customers?.length || 0;
  const suppCount = state?.suppliers?.length || 0;
  const saleCount = (state?.orders?.length || 0) + (state?.sales?.filter(s => !state.orders?.some(o => o.id === s.orderId || o.invoiceId === s.id))?.length || 0);
  const purchCount = state?.purchases?.length || 0;
  const expCount = state?.expenses?.length || 0;
  const userCount = state?.users?.length || 0;

  const content = `
    <div style="display:flex;flex-direction:column;gap:12px">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px;background:${connected ? 'rgba(0,166,81,0.08)' : 'rgba(239,68,68,0.08)'};border-radius:10px;border:1px solid ${connected ? '#00a651' : '#ef4444'}">
        <div>
          <strong style="display:block;font-size:13px;color:${connected ? '#00a651' : '#ef4444'}">${connected ? '● Unified Cloud ERP Active (Dual Mode)' : '○ Offline Mode (Local IndexedDB Cache)'}</strong>
          <small class="muted">Device: <strong>${deviceType}</strong> · Shared Database: <strong>Google Firebase (tideerp)</strong></small>
        </div>
      </div>
      <div style="background:var(--bg-subtle, rgba(0,0,0,0.04));padding:10px;border-radius:8px;font-size:12px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center">
        <div><small class="muted" style="display:block">Products</small><strong>${prodCount}</strong></div>
        <div><small class="muted" style="display:block">Customers</small><strong>${custCount}</strong></div>
        <div><small class="muted" style="display:block">Suppliers</small><strong>${suppCount}</strong></div>
        <div><small class="muted" style="display:block">Sales/Orders</small><strong>${saleCount}</strong></div>
        <div><small class="muted" style="display:block">Purchases</small><strong>${purchCount}</strong></div>
        <div><small class="muted" style="display:block">Expenses</small><strong>${expCount}</strong></div>
        <div><small class="muted" style="display:block">Users</small><strong>${userCount}</strong></div>
      </div>
      <div style="font-size:12px;line-height:1.45">
        ${connected
      ? `✓ <strong>Whole ERP Unified:</strong> Products, customers, suppliers, sales, POS, purchases, accounting, inventory logs, users, branches &amp; settings all run on one shared cloud database — with automatic offline caching.`
      : `⚠️ <strong>Offline Mode:</strong> Changes are safely saved locally on this ${deviceType} and will automatically sync across all devices as soon as internet reconnects.`}
      </div>
      <div style="display:flex;gap:8px;flex-direction:column;margin-top:4px">
        <button type="button" class="button primary" data-action="force-cloud-sync" style="width:100%">⚡ Refresh Entire ERP from Cloud</button>
        <button type="button" class="button" data-action="force-reload-app" style="width:100%">🔄 Clear Cache &amp; Reload Latest App Version</button>
      </div>
    </div>
  `;
  openDialog('cloud-status', 'Unified Cloud ERP Status', 'One live database across PC, Phone & Tablets (with offline support).', content, 'Close');
}

document.getElementById('cloud-sync-button')?.addEventListener('click', openCloudStatusModal);

document.getElementById('back-button')?.addEventListener('click', navigateBack);

window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);

// Keyboard shortcuts: / for POS search, Ctrl+K for general search, Enter on POS search for USB barcode scanners
document.getElementById('app-modal')?.addEventListener('close', () => {
  stopBarcodeScanner();
});

document.addEventListener('keydown', event => {
  if (isScreenLocked()) return;
  if (event.target?.matches?.('.pos-qty-input, .cart-qty-input') && event.key === 'Enter') {
    event.preventDefault();
    setPosLineQty(event.target.dataset.posQtyId, event.target.value, { removeIfZero: true });
    event.target.blur();
    return;
  }
  if (event.target?.id === 'pos-search' && event.key === 'Enter') {
    const raw = String(event.target.value || '').trim();
    if (raw) {
      event.preventDefault();
      handleBarcodeScanned(raw, 'pos');
    }
    return;
  }
  if (event.target?.id === 'stocktake-search-input' && event.key === 'Enter') {
    event.preventDefault();
    const firstItem = document.querySelector('#stocktake-search-results .stocktake-search-item');
    if (firstItem) {
      stocktakeAddSingleProduct(firstItem.dataset.id);
    }
    return;
  }
  if (event.target?.classList?.contains('stocktake-qty-input') && event.key === 'Enter') {
    event.preventDefault();
    const inputs = Array.from(document.querySelectorAll('.stocktake-qty-input')).filter(inp => {
      const tr = inp.closest('tr[data-product-id]');
      return !tr || !tr.hidden;
    });
    const idx = inputs.indexOf(event.target);
    if (idx !== -1 && idx < inputs.length - 1) {
      inputs[idx + 1].focus();
      inputs[idx + 1].select();
    }
    return;
  }
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (page !== 'inventory') setPage('inventory');
    setTimeout(() => document.getElementById('table-search')?.focus(), 0);
  } else if (event.altKey && event.key.toLowerCase() === 'e' && !typing) {
    event.preventDefault();
    if (canPerformAction('new-expense')) openExpenseForm();
  } else if (event.key === '/' && !typing) {
    event.preventDefault();
    if (page === 'pos') document.getElementById('pos-search')?.focus();
    else {
      setPage('inventory');
      setTimeout(() => document.getElementById('table-search')?.focus(), 0);
    }
  }
});

// Sidebar Controller:
// - PC (Desktop > 760px): Automatic hover-based collapse/extend (no toggle button)
// - Phone (Mobile <= 760px): Button-driven toggle drawer with backdrop
const sidebar = document.getElementById('sidebar');
const sidebarToggleButton = document.getElementById('sidebar-toggle');
const sidebarBackdrop = document.getElementById('sidebar-backdrop');
const sidebarHoverZone = document.getElementById('sidebar-hover-zone');
let sidebarHoverTimer = 0;

function isDesktopSidebar() {
  return window.innerWidth > 760 && (!window.matchMedia || window.matchMedia('(hover: hover) and (pointer: fine)').matches);
}

function syncMobileTopbarActionsPlacement() {
  const actions = document.querySelector('.topbar-actions');
  const mobileHost = document.getElementById('sidebar-mobile-tools');
  const topbar = document.querySelector('.topbar');
  if (!actions || !mobileHost || !topbar) return;
  if (window.innerWidth <= 760) {
    if (actions.parentElement !== mobileHost) mobileHost.appendChild(actions);
  } else {
    if (actions.parentElement !== topbar) topbar.appendChild(actions);
  }
}

function updateSidebarUI() {
  syncMobileTopbarActionsPlacement();
  if (!sidebar) return;
  if (isDesktopSidebar()) {
    // Desktop: completely closed off-screen by default, auto-slides out only on hover
    sidebar.classList.remove('open', 'collapsed');
    sidebarBackdrop?.classList.remove('active');
    document.body.classList.remove('mobile-sidebar-open');
    if (sidebarToggleButton) {
      sidebarToggleButton.hidden = true;
    }
  } else {
    // Mobile: drawer driven by sidebarToggleButton
    sidebar.classList.remove('collapsed', 'hover-expanded');
    const isOpen = sidebar.classList.contains('open');
    sidebarBackdrop?.classList.toggle('active', isOpen);
    document.body.classList.toggle('mobile-sidebar-open', isOpen);
    if (sidebarToggleButton) {
      sidebarToggleButton.hidden = false;
      const label = isOpen ? 'Close navigation' : 'Open navigation';
      sidebarToggleButton.setAttribute('aria-label', label);
      sidebarToggleButton.setAttribute('title', label);
      sidebarToggleButton.textContent = isOpen ? '×' : '☰';
    }
  }
}

// Automatic hover expansion for desktop
function handleDesktopEnter() {
  if (!isDesktopSidebar() || !sidebar) return;
  clearTimeout(sidebarHoverTimer);
  sidebar.classList.add('hover-expanded');
}

function handleDesktopLeave() {
  if (!isDesktopSidebar() || !sidebar) return;
  clearTimeout(sidebarHoverTimer);
  sidebarHoverTimer = setTimeout(() => {
    sidebar.classList.remove('hover-expanded');
  }, 160);
}

sidebar?.addEventListener('mouseenter', handleDesktopEnter);
sidebar?.addEventListener('mouseleave', handleDesktopLeave);
sidebarHoverZone?.addEventListener('mouseenter', handleDesktopEnter);
sidebarHoverZone?.addEventListener('mouseleave', handleDesktopLeave);

// Proximity detection: moving cursor to left edge (<= 18px) automatically slides open sidebar on desktop
document.addEventListener('pointermove', event => {
  if (!isDesktopSidebar() || !sidebar) return;
  if (event.clientX <= 18) {
    handleDesktopEnter();
  }
}, { passive: true });

// Mobile toggle button and backdrop interactions
function toggleMobileSidebar() {
  if (!sidebar || isDesktopSidebar()) return;
  sidebar.classList.toggle('open');
  updateSidebarUI();
}

function closeMobileSidebar() {
  if (sidebar && sidebar.classList.contains('open')) {
    sidebar.classList.remove('open');
    updateSidebarUI();
  }
}

sidebarToggleButton?.addEventListener('click', event => {
  event.stopPropagation();
  toggleMobileSidebar();
});

sidebarBackdrop?.addEventListener('click', closeMobileSidebar);
document.getElementById('sidebar-mobile-close')?.addEventListener('click', event => {
  event.stopPropagation();
  closeMobileSidebar();
});

document.addEventListener('click', event => {
  if (!isDesktopSidebar() && sidebar?.classList.contains('open')) {
    if (!sidebar.contains(event.target) && !sidebarToggleButton?.contains(event.target) && !event.target.closest('.notifications-popover')) {
      closeMobileSidebar();
    }
  }
});

sidebar?.addEventListener('click', event => {
  if (event.target.closest('.nav-item') || event.target.closest('[data-page]')) {
    if (isDesktopSidebar()) {
      sidebar.classList.remove('hover-expanded');
    } else {
      closeMobileSidebar();
    }
  }
});

window.addEventListener('resize', updateSidebarUI);
updateSidebarUI();
function hideBootSplash() {
  const splash = document.getElementById('boot-splash');
  if (!splash) return;
  splash.classList.add('is-done');
  setTimeout(() => splash.remove(), 220);
}

// App Initialization (Instant Local-First Paint + Non-Blocking Live Cloud Hydration)
async function initApp() {
  applyTheme(safeStorageGet(THEME_KEY) === 'dark' ? 'dark' : 'light');
  try {
    const cachedColors = JSON.parse(safeStorageGet(BRAND_COLORS_KEY) || 'null');
    if (cachedColors?.primary && cachedColors?.secondary) {
      applyBrandColors(cachedColors.primary, cachedColors.secondary, false, cachedColors);
    }
  } catch {}

  // 0. Resolve active tenant workspace from saved session (persisted across PWA close for offline launch)
  const savedSession = getSavedAuthSession();
  const bootWorkspaceId = savedSession?.workspaceId || (typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary');
  if (typeof setActiveWorkspaceId === 'function') {
    setActiveWorkspaceId(bootWorkspaceId);
  }
  const bootTemplate = bootWorkspaceId === 'ws_primary' ? initialState : createBlankWorkspaceState();

  // 1. Load isolated local IndexedDB cache (~15ms) and PAINT UI IMMEDIATELY (zero blank wait!)
  state = await loadPersistedState(bootTemplate, bootWorkspaceId);
  state.currentUserId = '';

  const normalizeBootState = () => {
    const preferredBranchId = (typeof getActiveBranchId === 'function' ? getActiveBranchId(bootWorkspaceId) : '') || state.activeBranchId;
    activeBranch = state.branches.find(b => b.id === preferredBranchId && b.status !== 'Inactive')
      || state.branches.find(b => b.id === state.activeBranchId && b.status !== 'Inactive')
      || state.branches[0]
      || { id: 'BR-MAIN', name: 'Main branch' };
    state.activeBranchId = activeBranch.id;
    state.branch = activeBranch.name;
    if (typeof setActiveBranchId === 'function') {
      setActiveBranchId(activeBranch.id, bootWorkspaceId);
    }
    state.users.forEach(user => {
      if (!user.branchId) user.branchId = activeBranch.id;
      if (user.isBootstrap && !user.role) {
        user.role = 'Owner / Administrator';
        user.modules = ['*'];
        user.permissions = { '*': ['*'] };
      }
    });
    if (!state.companyName || !String(state.companyName).trim()) {
      state.companyName = 'My Company';
    }
  };
  normalizeBootState();
  window.getTidePrintContext = () => ({
    state,
    page,
    activeBranch,
    currentUser: typeof currentWorkspaceUser === 'function' ? currentWorkspaceUser() : null
  });
  applyBrandColors(state.themeColors?.primary, state.themeColors?.secondary, true);

  const todayLabel = document.getElementById('today-label');
  if (todayLabel) {
    todayLabel.textContent = new Intl.DateTimeFormat('en-TZ', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
      timeZone: 'Africa/Dar_es_Salaam'
    }).format(new Date());
  }

  try {
    await ensureAdministratorLogin();
  } catch (error) {
    console.warn('Admin login pre-check skipped:', error);
  }

  const signedInUser = state.users.find(user => user.id === savedSession?.id && user.passwordHash === savedSession?.passwordHash && user.status !== 'Inactive');
  if (signedInUser) {
    state.currentUserId = signedInUser.id;
    if (!activateAssignedBranch(signedInUser)) {
      state.currentUserId = ''; clearSavedAuthSession();
      hideBootSplash();
      renderAuthGate('This account has no active assigned branch. Ask an administrator to assign it to an active branch.');
      return;
    }
    // Mirror active session to both sessionStorage & localStorage for seamless offline PWA reopen
    setSavedAuthSession({ id: signedInUser.id, passwordHash: signedInUser.passwordHash, workspaceId: bootWorkspaceId });
    const hash = (location.hash || '').replace(/^#/, '');
    page = hash && pageLabels[hash] ? hash : 'home';
    document.getElementById('auth-gate').hidden = true;
    document.querySelector('.app-shell').hidden = false;
    seedProductStockSnapshot();
    render();
    updateConnection();
    hideBootSplash();

    let savedLock = null;
    try { savedLock = JSON.parse(safeSessionGet(LOCK_STATE_KEY) || 'null'); } catch {}
    if (savedLock?.locked && savedLock.userId === signedInUser.id) {
      startAutoLockWatcher(true);
      lockScreen(savedLock.reason || 'inactivity');
    } else {
      startAutoLockWatcher(true);
      setTimeout(() => maybeShowLaunchNoticeBoard('boot'), 260);
    }
  } else {
    stopAutoLockWatcher();
    clearScreenLock();
    clearSavedAuthSession();
    state.currentUserId = '';
    renderAuthGate();
    window.TideI18n?.applyDomTranslations?.(document);
    hideBootSplash();
  }

  // 2. Non-blocking background cloud hydration & live real-time stream setup
  //    (Because cloudHydrated stays false until hydration completes, no stale overwrite can occur!)
  window.requestPushStateToCloud = () => {
    if (typeof pushStateToCloud === 'function' && state) pushStateToCloud(state);
  };

  (async () => {
    if (navigator.onLine === false) {
      if (typeof updateCloudStatusUI === 'function') updateCloudStatusUI('offline');
      updateConnection();
      return;
    }
    try {
      const bootBranchId = activeBranch?.id || 'BR-MAIN';
      await ensureFirebaseSdkLoaded();
      if (typeof window.TideFirebase?.initFirebase === 'function') {
        await window.TideFirebase.initFirebase();
        window.TideFirebase.setWorkspace?.(bootWorkspaceId);
        window.TideFirebase.setBranch?.(bootBranchId);
      }
      // Abort if user already signed into / registered a different company or switched branch
      if ((typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary') !== bootWorkspaceId || activeBranch?.id !== bootBranchId) return;

      // Flush any offline sales/edits FIRST so remote hydration never clobbers offline work
      const hadPendingOffline = hasOfflineDirty() || getOfflineProductIds().length > 0 || (Array.isArray(state.queue) && state.queue.length > 0);
      if (hadPendingOffline) {
        const flushed = await flushOfflineChangesToCloud();
        if (flushed) {
          attachActiveWorkspaceStreams();
          if (state.currentUserId) toast('☁️ Offline changes synced to cloud');
          return;
        }
      }

      // Hydrate modular ERP docs once, then let streamProducts() be the single authoritative
      // real-time product loader (eliminates duplicate full-collection reads on every refresh!)
      const modResult = typeof hydrateFromCloud === 'function'
        ? await hydrateFromCloud(state, bootTemplate, true)
        : null;

      if ((typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary') !== bootWorkspaceId || activeBranch?.id !== bootBranchId) return;

      if (modResult?.hydrated && modResult.state) {
        const curUserId = state.currentUserId;
        const curProds = state.products;
        const prevBranchData = state.branchData || {};
        state = modResult.state;
        state.currentUserId = curUserId;
        state.products = curProds;
        state.branchData = { ...prevBranchData, ...(state.branchData || {}) };
        normalizeBootState();
        snapshotCurrentBranch();
        applyBrandColors(state.themeColors?.primary, state.themeColors?.secondary, true);
        await persistState(state, bootWorkspaceId);
        if (state.currentUserId) {
          render();
          setTimeout(() => maybeShowLaunchNoticeBoard('cloud-hydrate'), 220);
        }
      }

      attachActiveWorkspaceStreams();

      // Only sync user directory entries to Firestore when users/company actually changed
      if (typeof syncWorkspaceUsersToDirectory === 'function') {
        const dirFingerprint = `${state.companyName || ''}|${(state.users || []).map(u => `${u.id}:${u.username || ''}:${u.email || ''}:${u.status || ''}:${(u.passwordHash || '').slice(0, 12)}`).join(';')}`;
        const dirKey = `tide-dir-sync-hash_${bootWorkspaceId}`;
        if (safeStorageGet(dirKey) !== dirFingerprint) {
          syncWorkspaceUsersToDirectory(state.users, bootWorkspaceId, state.companyName)
            .then(() => safeStorageSet(dirKey, dirFingerprint))
            .catch(() => {});
        }
      }
    } catch (err) {
      console.warn('Background cloud hydration fell back to local cache:', err);
      if (navigator.onLine === false) {
        if (typeof updateCloudStatusUI === 'function') updateCloudStatusUI('offline');
      } else {
        attachActiveWorkspaceStreams();
      }
    }
  })();

  // Auto-reconcile with cloud whenever a device comes back online (flush offline edits FIRST!)
  window.addEventListener('online', async () => {
    updateConnection();
    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      if (navigator.onLine === false) return;
      const flushed = await flushOfflineChangesToCloud();
      if (flushed) {
        attachActiveWorkspaceStreams();
        if (state.currentUserId) {
          render();
          toast('☁️ Back online — offline changes synced to cloud');
        }
        return;
      }
      await ensureFirebaseSdkLoaded();
      const wsId = typeof getActiveWorkspaceId === 'function' ? getActiveWorkspaceId() : 'ws_primary';
      const brId = activeBranch?.id || state?.activeBranchId || 'BR-MAIN';
      if (typeof window.TideFirebase?.initFirebase === 'function') {
        await window.TideFirebase.initFirebase();
        window.TideFirebase.setWorkspace?.(wsId);
        window.TideFirebase.setBranch?.(brId);
      }
      if (typeof pullFullCloudState === 'function') {
        const res = await pullFullCloudState(state, getActiveWorkspaceTemplate());
        if (res?.hydrated && res.state) {
          const curId = state.currentUserId;
          const curProds = state.products;
          state = res.state;
          state.currentUserId = curId;
          state.products = curProds;
          await persistState(state, wsId);
          if (state.currentUserId) render();
        }
      }
      attachActiveWorkspaceStreams();
    } catch {} finally {
      updateConnection();
    }
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(reg => reg.update()).catch(() => { });
  }

  initPwaInstallSupport();
}

function isRunningAsInstalledPwa() {
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches
    || window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches
    || window.navigator?.standalone === true
  );
}

function openDesktopInstallGuideModal() {
  const modal = document.getElementById('app-modal');
  const form = document.getElementById('modal-content');
  if (!modal || !form) return;
  const ua = navigator.userAgent || '';
  const isEdge = /Edg\//i.test(ua);
  const isChrome = /Chrome\//i.test(ua) && !isEdge;
  const isSafari = /Safari\//i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua);
  const isFirefox = /Firefox\//i.test(ua);

  const stepsHtml = isEdge
    ? `
      <ol style="margin:8px 0 0;padding-left:18px;line-height:1.7;font-size:13px">
        <li>Click the <strong>App Available (⊕)</strong> icon at the right end of the Microsoft Edge address bar, <em>or</em></li>
        <li>Click <strong>⋯ (Menu) → Apps → Install Tide ERP</strong> (or <em>Install this site as an app</em>).</li>
        <li>If it says <em>Open in app</em>, Tide ERP is already installed — check <strong>edge://apps</strong> or your Start Menu.</li>
      </ol>`
    : isChrome
      ? `
        <ol style="margin:8px 0 0;padding-left:18px;line-height:1.7;font-size:13px">
          <li>Click the <strong>Install (⊕)</strong> icon at the right end of the Chrome address bar, <em>or</em></li>
          <li>Click <strong>⋮ (Menu) → Cast, save, and share → Install page as app…</strong></li>
          <li>Make sure you are not in <strong>Incognito / Guest</strong> mode. If you installed it previously and deleted the shortcut, open <code>chrome://apps</code> to launch or uninstall &amp; reinstall it.</li>
        </ol>`
      : isSafari
        ? `
          <ol style="margin:8px 0 0;padding-left:18px;line-height:1.7;font-size:13px">
            <li>On <strong>Mac (macOS Sonoma+)</strong>: Click <strong>File → Add to Dock…</strong> in Safari's menu bar.</li>
            <li>On <strong>iPhone / iPad</strong>: Tap the <strong>Share (□↑)</strong> button → <strong>Add to Home Screen</strong>.</li>
          </ol>`
        : isFirefox
          ? `
            <p style="margin:8px 0 0;line-height:1.6;font-size:13px">Desktop Firefox does not support installing PWAs natively. Open <strong>https://tideerp.vercel.app</strong> in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong> to install Tide ERP as a standalone Windows/Mac desktop app.</p>`
          : `
            <p style="margin:8px 0 0;line-height:1.6;font-size:13px">Open the browser menu and select <strong>Install Tide ERP</strong> or <strong>Install page as app</strong> (use Google Chrome or Microsoft Edge on PC).</p>`;

  form.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <h2 style="margin:0;font-size:18px">Install Tide ERP App</h2>
        <button type="button" class="button small" onclick="document.getElementById('app-modal')?.close()">✕</button>
      </div>
      <p class="panel-subtitle" style="margin:0;font-size:13px">Install Tide ERP on your PC for a standalone desktop window, Start Menu / Taskbar icon, and instant offline launch.</p>
      <div style="background:var(--bg-subtle, rgba(0,0,0,0.03));border:1px solid var(--line, #cbd8e6);border-radius:10px;padding:12px 14px">
        <strong style="font-size:13px">How to install in your browser:</strong>
        ${stepsHtml}
      </div>
      <div class="modal-actions" style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
        <button type="button" class="button primary" onclick="document.getElementById('app-modal')?.close()">Got it</button>
      </div>
    </div>
  `;
  delete form.dataset.dialogKind;
  modal.showModal();
}

function initPwaInstallSupport() {
  const btn = document.getElementById('install-button');
  if (!btn) return;

  const updateInstallBtn = () => {
    if (isRunningAsInstalledPwa()) {
      btn.hidden = true;
      return;
    }
    const ready = Boolean(window.__tideInstallPrompt);
    btn.hidden = false;
    btn.title = ready
      ? 'Install Tide ERP on this device (1-click install)'
      : 'Install Tide ERP as a desktop / phone app';
    btn.setAttribute('aria-label', btn.title);
    btn.classList.toggle('install-ready', ready);
  };

  window.__onTideInstallPrompt = () => updateInstallBtn();

  window.addEventListener('appinstalled', () => {
    window.__tideInstallPrompt = null;
    btn.hidden = true;
    toast('✓ Tide ERP installed! You can now launch it directly from your desktop or apps menu.');
  });

  btn.addEventListener('click', async () => {
    const promptEvent = window.__tideInstallPrompt;
    if (promptEvent && typeof promptEvent.prompt === 'function') {
      try {
        promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          window.__tideInstallPrompt = null;
          btn.hidden = true;
          toast('⬇ Installing Tide ERP…');
        }
        return;
      } catch {}
    }
    openDesktopInstallGuideModal();
  });

  updateInstallBtn();
}

// Start app
initApp();
