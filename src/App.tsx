import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { ConnectionStatus } from './components/ConnectionStatus';
const BarcodeScanner = lazy(() => import('./components/BarcodeScanner'));
const SmartAnalytics = lazy(() => import('./components/SmartAnalytics'));
const SmartImport = lazy(() => import('./components/SmartImport'));
const SettingsView = lazy(() => import('./features/settings/SettingsView'));
const SecurityTeamView = lazy(() => import('./features/security/SecurityTeamView').then(m => ({ default: m.SecurityTeamView })));
import { isUserActionAllowed, type AccountingRoleTemplateId } from './utils/permissions';
import { Card } from './components/ui/Card';
import { Button } from './components/ui/Button';
const DashboardView = lazy(() => import('./features/dashboard/DashboardView'));
const PosView = lazy(() => import('./features/pos/PosView'));
const ProductsView = lazy(() => import('./features/products/ProductsView'));
const CustomersView = lazy(() => import('./features/customers/CustomersView'));
const NotesView = lazy(() => import('./features/notes/NotesView'));
const SuppliersView = lazy(() => import('./features/suppliers/SuppliersView'));
const HistoryView = lazy(() => import('./features/history/HistoryView'));
const AddProductModal = lazy(() => import('./components/modals/AddProductModal').then(m => ({ default: m.AddProductModal })));
const EditProductModal = lazy(() => import('./components/modals/EditProductModal').then(m => ({ default: m.EditProductModal })));
const AddSupplierModal = lazy(() => import('./components/modals/AddSupplierModal').then(m => ({ default: m.AddSupplierModal })));
const SupplierDetailsModal = lazy(() => import('./components/modals/SupplierDetailsModal').then(m => ({ default: m.SupplierDetailsModal })));
const SupplierSummaryModal = lazy(() => import('./components/modals/SupplierSummaryModal').then(m => ({ default: m.SupplierSummaryModal })));
const InventoryDetailsModal = lazy(() => import('./components/modals/InventoryDetailsModal').then(m => ({ default: m.InventoryDetailsModal })));
const SalesSummaryModal = lazy(() => import('./components/modals/SalesSummaryModal').then(m => ({ default: m.SalesSummaryModal })));
const ProfitSummaryModal = lazy(() => import('./components/modals/ProfitSummaryModal').then(m => ({ default: m.ProfitSummaryModal })));
const MonthlySalesDetailsModal = lazy(() => import('./components/modals/MonthlySalesDetailsModal').then(m => ({ default: m.MonthlySalesDetailsModal })));
const SupplierPaymentModal = lazy(() => import('./components/modals/SupplierPaymentModal').then(m => ({ default: m.SupplierPaymentModal })));
const SupplierPaymentDetailsModal = lazy(() => import('./components/modals/SupplierPaymentDetailsModal').then(m => ({ default: m.SupplierPaymentDetailsModal })));
const AddNoteModal = lazy(() => import('./components/modals/AddNoteModal').then(m => ({ default: m.AddNoteModal })));
const NoteDetailsModal = lazy(() => import('./components/modals/NoteDetailsModal').then(m => ({ default: m.NoteDetailsModal })));
const AddCustomerModal = lazy(() => import('./components/modals/AddCustomerModal').then(m => ({ default: m.AddCustomerModal })));
const EditCustomerModal = lazy(() => import('./components/modals/EditCustomerModal').then(m => ({ default: m.EditCustomerModal })));
const CustomerPaymentModal = lazy(() => import('./components/modals/CustomerPaymentModal').then(m => ({ default: m.CustomerPaymentModal })));
const CustomerAdjustmentModal = lazy(() => import('./components/modals/CustomerAdjustmentModal').then(m => ({ default: m.CustomerAdjustmentModal })));
const SettleModal = lazy(() => import('./components/modals/SettleModal').then(m => ({ default: m.SettleModal })));
const CustomerDetailsModal = lazy(() => import('./components/modals/CustomerDetailsModal').then(m => ({ default: m.CustomerDetailsModal })));
const PinVerificationModal = lazy(() => import('./components/modals/PinVerificationModal').then(m => ({ default: m.PinVerificationModal })));
import { AppLockScreen } from './components/modals/AppLockScreen';
const WithdrawModal = lazy(() => import('./components/modals/WithdrawModal').then(m => ({ default: m.WithdrawModal })));
const VoucherModal = lazy(() => import('./components/modals/VoucherModal').then(m => ({ default: m.VoucherModal })));
import type { VoucherData } from './components/modals/VoucherModal';
const ReceiptModal = lazy(() => import('./components/modals/ReceiptModal').then(m => ({ default: m.ReceiptModal })));
import type { SaleReceiptData } from './components/modals/ReceiptModal';
const CustomerStatementPrintModal = lazy(() => import('./components/modals/CustomerStatementPrintModal').then(m => ({ default: m.CustomerStatementPrintModal })));
const ExpensesModal = lazy(() => import('./components/modals/ExpensesModal').then(m => ({ default: m.ExpensesModal })));
const CashBoxManagerModal = lazy(() => import('./components/modals/CashBoxManagerModal').then(m => ({ default: m.CashBoxManagerModal })));
const VoucherCenterModal = lazy(() => import('./components/modals/VoucherCenterModal').then(m => ({ default: m.VoucherCenterModal })));
const ApprovalInboxModal = lazy(() => import('./components/modals/ApprovalInboxModal').then(m => ({ default: m.ApprovalInboxModal })));
const StockTransferModal = lazy(() => import('./components/modals/StockTransferModal').then(m => ({ default: m.StockTransferModal })));
const ExcelSyncCenterModal = lazy(() => import('./components/modals/ExcelSyncCenterModal').then(m => ({ default: m.ExcelSyncCenterModal })));
const BackupOptionsModal = lazy(() => import('./components/modals/BackupOptionsModal').then(m => ({ default: m.BackupOptionsModal })));
const SecureBackupModal = lazy(() => import('./components/modals/SecureBackupModal').then(m => ({ default: m.SecureBackupModal })));
const DecryptBackupModal = lazy(() => import('./components/modals/DecryptBackupModal').then(m => ({ default: m.DecryptBackupModal })));
const DataAuditReportModal = lazy(() => import('./components/modals/DataAuditReportModal').then(m => ({ default: m.DataAuditReportModal })));
import type { AuditReport } from './services/dataSanitizer';
import { saveFileToDevice, exportHtmlToPdfFile } from './utils/fileSaver';
import { executeDirectPrint, printCustomerStatementDoc, printSaleReceiptDoc } from './utils/printUtils';
import {
  computeEnterpriseCashBoxSummary,
  getSaleCheckoutCashPaid,
  getSaleCheckoutCreditRemaining,
  roundMoney,
  checkUserSalesCeilingStatus,
  checkUserRemittanceCeilingStatus,
  getUserProductStockLimit
} from './utils/cashBox';
const InstallAppModal = lazy(() => import('./components/InstallAppModal').then(m => ({ default: m.InstallAppModal })));
const GoogleAccountModal = lazy(() => import('./components/modals/GoogleAccountModal').then(m => ({ default: m.GoogleAccountModal })));
const OwnerDashboardModal = lazy(() => import('./components/modals/OwnerDashboardModal').then(m => ({ default: m.OwnerDashboardModal })));
import {
  signInWithGoogle,
  signOutGoogle,
  subscribeToAuth,
  isSuperOwner,
  extractUserEmail,
  checkAndProcessRedirectResult,
} from './services/firebase';
import { UpdateNotificationBanner } from './components/UpdateNotificationBanner';
import { BrowserInstallBanner } from './components/BrowserInstallBanner';
import {
  checkAppUpdates,
  applyOTAUpdate,
  installDownloadedAPK,
  getApkDownloadUrl,
  getBundledWebVersion,
  getInstalledVersionInfo,
} from './services/updateService';
import { DownloadToast } from './components/DownloadToast';
import { 
  Scan, QrCode, Smartphone, FileSpreadsheet,
  LayoutDashboard, 
  Package, 
  Users, 
  ShoppingCart, 
  TrendingUp, 
  Plus, 
  Search, 
  ChevronLeft,
  AlertCircle,
  CheckCircle2,
  Trash2,
  UserPlus,
  Edit,
  RotateCcw,
  Printer,
  Download,
  Upload,
  Database,
  RefreshCw,
  Settings,
  Settings2,
  Cloud,
  ShieldCheck,
  FileText,
  Briefcase,
  Wallet,
  Droplet,
  Milk,
  Sparkles,
  Coffee,
  Leaf,
  Apple,
  Beef,
  Croissant,
  Menu,
  X,
  PieChart,
  BarChart3,
  Camera,
  Home,
  BookOpen,
  Edit2,
  Copy,
  Check,
  Calendar,
  Bookmark,
  Info,
  AlertTriangle,
  Minus,
  PackagePlus,
  PackageMinus,
  Activity,
  TrendingDown,
  Clock,
  RefreshCcw,
  Lock,
  Key,
  MinusCircle,
  Crown,
  User,
  ArrowLeftRight,
  CheckSquare,
  Megaphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { App as CapApp } from '@capacitor/app';
import { db, seedDatabase, ensureDefaultMainCashBox, Product, Customer, Sale, Supplier, CashBox, CashBoxTransfer, AppUser, AccountingVoucher, StockTransfer, StockAllocation } from './db';
import { calculateSupplierAndCashBasisMetrics } from './utils/accounting';
import { 
  generateDeviceID, 
  generateLicenseKey, 
  verifyLicenseKey, 
  initializeLicensingVault, 
  activateLicenseInVault, 
  deactivateLicenseInVault,
  clearWorkspaceEntitlement,
  isSystemLicensingKey,
  hashSecretSalted,
  verifySaltedSecret,
  resetTrialPeriod,
  activateOwnerLifetime,
  verifyOwnerMasterPasscodeServer,
  getPinLockoutState,
  recordPinFailure,
  resetPinFailures,
  type WorkspaceEntitlement
} from './utils/licensing';
import { escapeHtml, getLocalDateString } from './utils/sanitize';
import { useLiveQuery } from './hooks/useLiveQuery';
import { 
  submitActivationRequest, 
  subscribeToDeviceActivation, 
  subscribeToAllActivationRequests, 
  fetchAllActivationRequestsOnce,
  approveRequestInCloud, 
  rejectRequestInCloud, 
  deleteRequestFromCloud,
  subscribeToOwnerNotices,
  type AppVersionConfig,
  type OwnerNotice,
  type ActivationRequest
} from './services/firebase';
import {
  publishPrimaryWorkspaceToCloud,
  syncWorkspaceByGoogleUser,
  joinWorkspaceAsSubUser,
  syncPendingWorkspaceQueue,
  pullAndReconcileWorkspaceFromCloud,
  getSavedPrimaryWorkspaceMeta,
  enqueueWorkspaceSyncOperation,
  getPendingSyncQueueCount,
  isWorkspaceCodeFormat,
  resolveWorkspaceByCode,
  verifyLinkedDeviceStatus,
  subscribeToLinkedDevices,
  setLinkedDeviceBlocked,
  removeLinkedDevice,
  subscribeToWorkspaceLiveActivities,
  type CloudWorkspaceMetadata,
  type CloudLinkedDevice,
  type CloudBranchActivity,
  type ResolvedWorkspacePreview
} from './services/workspaceCloud';

const EMPTY_LIST: never[] = [];

// --- Types ---
declare global {
  interface Window {
    pywebview?: {
      api: {
        select_file: () => Promise<string | null>;
        save_file: (filename: string, content: string) => Promise<boolean>;
      }
    }
  }
}

// (Local type definitions removed as they conflict with db.ts imports)

interface Summary {
  totalSales: number;
  totalCostOfSales: number;
  totalDebts: number;
  lowStock: number;
  expiringStock: number;
  totalProfit: number;
  totalInventoryCost: number;
  monthlySales: number;
  todaySales: number;
  weeklySales: number;
  totalCostOfSoldItems: number;
  totalOriginalInventoryCost: number;
  totalSaleValueOfRemainingInventory: number;
  totalOriginalInventorySaleValue: number;
  expectedRemainingProfit: number;
  totalStockQuantity: number;
  totalItemsSold: number;
  totalSupplierPayments: number;
  totalOriginalSupplierCost: number;
  pendingSupplierDues?: number;
  totalAllSupplierDues?: number;
  supplierSettledSoldCost?: number;
  totalSupplierSoldCost?: number;
  pendingProfit?: number;
  grossProfitAllSales?: number;
  totalExpenses?: number;
  netProfit?: number;
}

// --- Components ---

export default function App() {
  const [activeTab, setActiveTab] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam && ['dashboard', 'pos', 'products', 'customers', 'suppliers', 'notes', 'history', 'analytics', 'smart-import', 'settings'].includes(tabParam)) {
        return tabParam;
      }
    }
    return 'dashboard';
  });
  const [showInventoryDetailsModal, setShowInventoryDetailsModal] = useState(false);
  const [showSupplierSummaryModal, setShowSupplierSummaryModal] = useState(false);
  const [showSalesSummaryModal, setShowSalesSummaryModal] = useState(false);
  const [showProfitSummaryModal, setShowProfitSummaryModal] = useState(false);
  const [showMonthlySalesDetailsModal, setShowMonthlySalesDetailsModal] = useState(false);
  const [showExpensesModal, setShowExpensesModal] = useState(false);
  const [showExcelSyncModal, setShowExcelSyncModal] = useState(false);
  const [showBackupOptionsModal, setShowBackupOptionsModal] = useState(false);
  const [auditReport, setAuditReport] = useState<AuditReport | null>(null);
  const [showAuditModal, setShowAuditModal] = useState<boolean>(false);
  
  const excelNameSetting = useLiveQuery(() => db.settings.where('key').equals('excel_file_name').first());
  const excelSyncLinked = !!excelNameSetting?.value;
  
  // Local DB Queries using Dexie (single subscription per table with referentially stable fallbacks)
  const productsRaw = useLiveQuery(() => db.products.toArray());
  const customersRaw = useLiveQuery(() => db.customers.toArray());
  const suppliersRaw = useLiveQuery(() => db.suppliers.toArray());
  const supplierPaymentsRaw = useLiveQuery(() => db.supplierPayments.toArray());
  const allSalesRaw = useLiveQuery(() => db.sales.toArray());
  const allExpensesRaw = useLiveQuery(() => db.expenses ? db.expenses.toArray() : Promise.resolve([]));

  const products = productsRaw ?? EMPTY_LIST;
  const customers = customersRaw ?? EMPTY_LIST;
  const suppliers = suppliersRaw ?? EMPTY_LIST;
  const supplierPayments = supplierPaymentsRaw ?? EMPTY_LIST;
  const allSalesForCashBox = allSalesRaw ?? EMPTY_LIST;
  const allExpensesForCashBox = allExpensesRaw ?? EMPTY_LIST;
  const sales = useLiveQuery(() => db.sales.orderBy('created_at').reverse().limit(50).toArray()) ?? EMPTY_LIST;

  // Reuse the single reactive sales subscription instead of duplicating db.sales.toArray()
  const allSalesForDetails = allSalesForCashBox;

  const isSummaryOrDetailsNeeded =
    activeTab === 'dashboard' ||
    activeTab === 'suppliers' ||
    showSalesSummaryModal ||
    showProfitSummaryModal ||
    showInventoryDetailsModal ||
    showMonthlySalesDetailsModal ||
    showSupplierSummaryModal;

  const isDashboardSummaryNeeded =
    activeTab === 'dashboard' ||
    showSalesSummaryModal ||
    showProfitSummaryModal ||
    showInventoryDetailsModal ||
    showMonthlySalesDetailsModal ||
    showSupplierSummaryModal ||
    showExpensesModal;

  const allSaleItemsRaw = useLiveQuery(async () => {
    if (!isSummaryOrDetailsNeeded) return [];
    return db.saleItems.toArray();
  }, [isSummaryOrDetailsNeeded]);
  const allSaleItemsForDetails = allSaleItemsRaw ?? EMPTY_LIST;

  // Memoized Summary Data derived from single live table subscriptions (zero duplicate IndexedDB reads)
  const liveSummary = useMemo(() => {
    if (!isDashboardSummaryNeeded) return null;
    if (
      productsRaw === undefined ||
      customersRaw === undefined ||
      suppliersRaw === undefined ||
      supplierPaymentsRaw === undefined ||
      allSalesRaw === undefined ||
      allExpensesRaw === undefined ||
      allSaleItemsRaw === undefined
    ) {
      return null;
    }

    const lowStockCount = products.reduce((count, p) => count + ((p.stock_quantity || 0) < 5 ? 1 : 0), 0);

    const todayForExpiry = new Date();
    todayForExpiry.setHours(0, 0, 0, 0);
    const thirtyDaysFromNow = new Date(todayForExpiry.getTime() + 30 * 24 * 60 * 60 * 1000);

    let expiringStockCount = 0;
    products.forEach(p => {
      if (p.expiration_date) {
        const expDate = new Date(p.expiration_date);
        if (expDate <= thirtyDaysFromNow) {
          expiringStockCount++;
        }
      }
    });

    const totalSales = allSalesForCashBox.reduce((sum, s) => sum + s.total_amount, 0);
    const totalDebts = customers.reduce((sum, c) => sum + Math.max(0, c.balance || 0), 0);

    let totalInventoryCost = 0;
    let totalStockQuantity = 0;
    let totalSaleValueOfRemainingInventory = 0;
    products.forEach(p => {
      totalInventoryCost += (p.cost_price * p.stock_quantity);
      totalStockQuantity += p.stock_quantity;
      totalSaleValueOfRemainingInventory += (p.sale_price * p.stock_quantity);
    });

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay()); // Start of week (Sunday)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let todaySales = 0;
    let weeklySales = 0;
    let monthlySales = 0;

    allSalesForCashBox.forEach(s => {
      const d = new Date(s.created_at);
      if (d >= startOfDay) todaySales += s.total_amount;
      if (d >= startOfWeek) weeklySales += s.total_amount;
      if (d >= startOfMonth) monthlySales += s.total_amount;
    });

    const cashBasisMetrics = calculateSupplierAndCashBasisMetrics(
      suppliers,
      products,
      allSalesForCashBox,
      allSaleItemsForDetails,
      supplierPayments,
      customers
    );

    const totalProfit = cashBasisMetrics.realizedProfit;
    const pendingProfit = cashBasisMetrics.pendingProfit;
    const grossProfitAllSales = totalProfit + pendingProfit;

    const totalCostOfSoldItems = cashBasisMetrics.allSoldCost;
    const totalItemsSold = allSaleItemsForDetails.reduce((sum, item) => sum + item.quantity, 0);

    const totalOriginalInventoryCost = totalInventoryCost + totalCostOfSoldItems;
    const totalOriginalInventorySaleValue = totalSaleValueOfRemainingInventory + totalSales;
    const expectedRemainingProfit = totalSaleValueOfRemainingInventory - totalInventoryCost;

    const totalSupplierBalances = cashBasisMetrics.global.currentBalance;
    const totalSupplierPayments = cashBasisMetrics.global.totalPaid;
    const totalOriginalSupplierCost = cashBasisMetrics.global.totalRequiredBeforeSettlement;
    const pendingSupplierDues = cashBasisMetrics.global.pendingDebtDues;
    const totalAllSupplierDues = cashBasisMetrics.global.totalAllDues;
    const supplierSettledSoldCost = cashBasisMetrics.global.settledSoldCostValue;
    const totalSupplierSoldCost = cashBasisMetrics.global.soldCostValue;

    const totalExpenses = allExpensesForCashBox.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const netProfit = totalProfit - totalExpenses;

    return {
      totalSales,
      totalCostOfSales: totalSupplierBalances,
      totalDebts,
      lowStock: lowStockCount,
      expiringStock: expiringStockCount,
      totalProfit,
      pendingProfit,
      grossProfitAllSales,
      totalInventoryCost,
      monthlySales,
      todaySales,
      weeklySales,
      totalCostOfSoldItems,
      totalOriginalInventoryCost,
      totalSaleValueOfRemainingInventory,
      totalOriginalInventorySaleValue,
      expectedRemainingProfit,
      totalStockQuantity,
      totalItemsSold,
      totalSupplierPayments,
      totalOriginalSupplierCost,
      pendingSupplierDues,
      totalAllSupplierDues,
      supplierSettledSoldCost,
      totalSupplierSoldCost,
      totalExpenses,
      netProfit
    };
  }, [
    isDashboardSummaryNeeded,
    productsRaw,
    customersRaw,
    suppliersRaw,
    supplierPaymentsRaw,
    allSalesRaw,
    allExpensesRaw,
    allSaleItemsRaw,
    products,
    customers,
    suppliers,
    supplierPayments,
    allSalesForCashBox,
    allExpensesForCashBox,
    allSaleItemsForDetails
  ]);

  // Memoized charts and trends derived from live tables
  const liveTrends = useMemo(() => {
    const isTrendsNeeded =
      activeTab === 'dashboard' ||
      showSalesSummaryModal ||
      showProfitSummaryModal ||
      showInventoryDetailsModal ||
      showMonthlySalesDetailsModal ||
      showSupplierSummaryModal;
    if (!isTrendsNeeded) return null;
    if (productsRaw === undefined || allSalesRaw === undefined || allSaleItemsRaw === undefined) {
      return null;
    }

    const productMap = new Map(products.map(p => [p.id, p]));

    // Aggregate sales once in local calendar time for consistent day/month/year accuracy
    const dailyMap = new Map<string, { total: number; count: number }>();
    const monthlyMap = new Map<string, { total: number; count: number }>();
    const yearlyMap = new Map<string, { total: number; count: number }>();
    const yearsSet = new Set<string>();
    const now = new Date();
    const currentYearStr = String(now.getFullYear());
    yearsSet.add(currentYearStr);

    allSalesForCashBox.forEach(s => {
      if (!s.created_at) return;
      const d = new Date(s.created_at);
      if (isNaN(d.getTime())) return;

      const yyyy = String(d.getFullYear());
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dayKey = `${yyyy}-${mm}-${dd}`;
      const monthKey = `${yyyy}-${mm}`;
      const amount = Number(s.total_amount || 0);

      yearsSet.add(yyyy);

      const dEntry = dailyMap.get(dayKey) || { total: 0, count: 0 };
      dEntry.total += amount;
      dEntry.count += 1;
      dailyMap.set(dayKey, dEntry);

      const mEntry = monthlyMap.get(monthKey) || { total: 0, count: 0 };
      mEntry.total += amount;
      mEntry.count += 1;
      monthlyMap.set(monthKey, mEntry);

      const yEntry = yearlyMap.get(yyyy) || { total: 0, count: 0 };
      yEntry.total += amount;
      yEntry.count += 1;
      yearlyMap.set(yyyy, yEntry);
    });

    // --- Daily Sales (Last 7 Local Days) ---
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const yyyy = String(d.getFullYear());
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }).reverse();

    const dailySalesData = last7Days.map(date => {
      const bucket = dailyMap.get(date);
      return { date, total: bucket?.total ?? 0, count: bucket?.count ?? 0 };
    });

    // --- Monthly Sales (Last 12 Local Months) ---
    const last12Months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }).reverse();

    const monthlySalesData = last12Months.map(month => {
      const bucket = monthlyMap.get(month);
      return { date: month, total: bucket?.total ?? 0, count: bucket?.count ?? 0 };
    });

    // --- Yearly Sales Trend ---
    const sortedYears = Array.from(yearsSet).sort();
    const yearlySalesData = sortedYears.map(year => {
      const bucket = yearlyMap.get(year);
      return { date: year, total: bucket?.total ?? 0, count: bucket?.count ?? 0 };
    });

    // --- Top Products ---
    const productSalesCount: Record<number, { count: number, revenue: number }> = {};
    allSaleItemsForDetails.forEach(item => {
      if (!productSalesCount[item.product_id]) {
        productSalesCount[item.product_id] = { count: 0, revenue: 0 };
      }
      productSalesCount[item.product_id].count += item.quantity;
      productSalesCount[item.product_id].revenue += (item.quantity * item.price_at_sale);
    });

    const topProductsData = Object.entries(productSalesCount)
      .map(([id, data]) => ({
        product: productMap.get(Number(id)),
        count: data.count,
        revenue: data.revenue
      }))
      .filter(item => item.product)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      dailySales: dailySalesData,
      monthlySalesTrend: monthlySalesData,
      yearlySalesTrend: yearlySalesData,
      topProducts: topProductsData
    };
  }, [
    activeTab,
    showSalesSummaryModal,
    showProfitSummaryModal,
    showInventoryDetailsModal,
    showMonthlySalesDetailsModal,
    showSupplierSummaryModal,
    productsRaw,
    allSalesRaw,
    allSaleItemsRaw,
    products,
    allSalesForCashBox,
    allSaleItemsForDetails
  ]);
  
  const salesDetailsStats = React.useMemo(() => {
    if (!showMonthlySalesDetailsModal && !showSalesSummaryModal && !showProfitSummaryModal && !showInventoryDetailsModal && activeTab !== 'dashboard') {
      return { days: [], weeks: [], months: [], productStats: [] };
    }
    const salesListToUse = allSalesForDetails.length > 0 ? allSalesForDetails : sales;
    if (!salesListToUse.length) {
      return { days: [], weeks: [], months: [], productStats: [] };
    }

    // Map sale items by sale_id
    const itemsBySaleId = new Map<number, any[]>();
    allSaleItemsForDetails.forEach(item => {
      const list = itemsBySaleId.get(item.sale_id) || [];
      list.push(item);
      itemsBySaleId.set(item.sale_id, list);
    });

    // Map products for fast name/category lookups
    const prodMap = new Map<number, any>();
    products.forEach(p => {
      if (p.id !== undefined) prodMap.set(p.id, p);
    });

    const dayGroups: { [key: string]: { total: number; count: number; itemsCount: number; cash: number; debt: number } } = {};
    const weekGroups: { [key: string]: { total: number; count: number; itemsCount: number; cash: number; debt: number } } = {};
    const monthGroups: { [key: string]: { total: number; count: number; itemsCount: number; cash: number; debt: number } } = {};

    // For products breakdown
    const productSalesMap = new Map<number, { id: number; name: string; category: string; soldQty: number; revenue: number; transactions: number }>();

    salesListToUse.forEach(sale => {
      if (!sale.created_at) return;
      const date = new Date(sale.created_at);
      if (isNaN(date.getTime())) return;

      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      const dayKey = `${yyyy}-${mm}-${dd}`;

      // Calculate Sunday as day 0
      const dayOffset = date.getDay();
      const startOfWeekDate = new Date(date);
      startOfWeekDate.setDate(date.getDate() - dayOffset);
      const wY = startOfWeekDate.getFullYear();
      const wM = String(startOfWeekDate.getMonth() + 1).padStart(2, '0');
      const wD = String(startOfWeekDate.getDate()).padStart(2, '0');
      const weekKey = `${wY}-${wM}-${wD}`;

      const monthKey = `${yyyy}-${mm}`;

      // Sum quantities of items
      const saleId = sale.id;
      const items = saleId !== undefined ? (itemsBySaleId.get(saleId) || []) : [];
      const itemsCount = items.reduce((sum, it) => sum + (it.quantity || 0), 0);

      const saleCashPaid = getSaleCheckoutCashPaid(sale);
      const saleCreditLeft = getSaleCheckoutCreditRemaining(sale);

      // Group Day
      if (!dayGroups[dayKey]) dayGroups[dayKey] = { total: 0, count: 0, itemsCount: 0, cash: 0, debt: 0 };
      dayGroups[dayKey].total += sale.total_amount || 0;
      dayGroups[dayKey].count += 1;
      dayGroups[dayKey].itemsCount += itemsCount;
      dayGroups[dayKey].cash += saleCashPaid;
      dayGroups[dayKey].debt += saleCreditLeft;

      // Group Week
      if (!weekGroups[weekKey]) weekGroups[weekKey] = { total: 0, count: 0, itemsCount: 0, cash: 0, debt: 0 };
      weekGroups[weekKey].total += sale.total_amount || 0;
      weekGroups[weekKey].count += 1;
      weekGroups[weekKey].itemsCount += itemsCount;
      weekGroups[weekKey].cash += saleCashPaid;
      weekGroups[weekKey].debt += saleCreditLeft;

      // Group Month
      if (!monthGroups[monthKey]) monthGroups[monthKey] = { total: 0, count: 0, itemsCount: 0, cash: 0, debt: 0 };
      monthGroups[monthKey].total += sale.total_amount || 0;
      monthGroups[monthKey].count += 1;
      monthGroups[monthKey].itemsCount += itemsCount;
      monthGroups[monthKey].cash += saleCashPaid;
      monthGroups[monthKey].debt += saleCreditLeft;

      // Product sales breakdown
      items.forEach(item => {
        const prod = prodMap.get(item.product_id);
        const prodName = prod ? prod.name : `منتج ${item.product_id}`;
        const prodCat = prod ? (prod.category || 'عام') : 'عام';
        
        const existing = productSalesMap.get(item.product_id) || {
          id: item.product_id,
          name: prodName,
          category: prodCat,
          soldQty: 0,
          revenue: 0,
          transactions: 0
        };

        existing.soldQty += item.quantity || 0;
        existing.revenue += (item.price_at_sale || 0) * (item.quantity || 0);
        existing.transactions += 1;
        productSalesMap.set(item.product_id, existing);
      });
    });

    const todayStr = getLocalDateString();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterdayDate);

    const daysList = Object.keys(dayGroups).sort((a,b) => b.localeCompare(a)).map(key => {
      let niceLabel = key;
      try {
        const d = new Date(key + 'T00:00:00');
        const formattedDate = d.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        if (key === todayStr) {
          niceLabel = `اليوم (${formattedDate})`;
        } else if (key === yesterdayStr) {
          niceLabel = `أمس (${formattedDate})`;
        } else {
          niceLabel = formattedDate;
        }
      } catch {
        niceLabel = key;
      }
      return {
        label: niceLabel,
        rawDate: key,
        ...dayGroups[key]
      };
    });

    const weeksList = Object.keys(weekGroups).sort((a,b) => b.localeCompare(a)).map(key => {
      let formattedRange = key;
      try {
        const start = new Date(key + 'T00:00:00');
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        const formattedStart = start.toLocaleDateString('ar-EG', { month: 'numeric', day: 'numeric' });
        const formattedEnd = end.toLocaleDateString('ar-EG', { month: 'numeric', day: 'numeric' });
        formattedRange = `الأسبوع (${formattedStart} - ${formattedEnd})`;
      } catch {
        formattedRange = key;
      }
      return {
        label: formattedRange,
        rawDate: key,
        ...weekGroups[key]
      };
    });

    const monthsList = Object.keys(monthGroups).sort((a,b) => b.localeCompare(a)).map(key => {
      let niceLabel = key;
      try {
        const [y, m] = key.split('-');
        const d = new Date(parseInt(y), parseInt(m) - 1, 1);
        niceLabel = d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long' });
      } catch {
        niceLabel = key;
      }
      return {
        label: niceLabel,
        rawKey: key,
        ...monthGroups[key]
      };
    });

    const productStatsList = Array.from(productSalesMap.values()).sort((a,b) => b.soldQty - a.soldQty);

    return {
      days: daysList,
      weeks: weeksList,
      months: monthsList,
      productStats: productStatsList
    };
  }, [allSalesForDetails, allSaleItemsForDetails, products]);

  const enrichedSales = React.useMemo(() => {
    const customerMap = new Map(customers.map(c => [c.id, c.name]));
    return sales.map(s => ({
      ...s,
      customer_name: s.customer_id ? customerMap.get(s.customer_id) : 'زبون نقدي'
    }));
  }, [sales, customers]);

  const enrichedSupplierPayments = React.useMemo(() => {
    const supplierMap = new Map(suppliers.map(s => [s.id, s.name]));
    return [...supplierPayments]
      .map(p => ({
        ...p,
        supplier_name: supplierMap.get(p.supplier_id) || 'مورد مجهول'
      }))
      .sort((a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime());
  }, [supplierPayments, suppliers]);

  const [summary, setSummary] = useState<Summary>(() => {
    const cached = localStorage.getItem('cached_summary');
    return cached ? JSON.parse(cached) : {
      totalSales: 0,
      totalCostOfSales: 0,
      totalDebts: 0,
      lowStock: 0,
      expiringStock: 0,
      totalProfit: 0,
      totalInventoryCost: 0,
      monthlySales: 0,
      todaySales: 0,
      weeklySales: 0,
      totalCostOfSoldItems: 0,
      totalOriginalInventoryCost: 0,
      totalSaleValueOfRemainingInventory: 0,
      totalOriginalInventorySaleValue: 0,
      expectedRemainingProfit: 0,
      totalStockQuantity: 0,
      totalItemsSold: 0,
      totalSupplierPayments: 0,
      totalOriginalSupplierCost: 0,
      pendingSupplierDues: 0,
      totalAllSupplierDues: 0,
      supplierSettledSoldCost: 0,
      totalSupplierSoldCost: 0,
      pendingProfit: 0,
      grossProfitAllSales: 0
    };
  });

  const [selectedCostDetailType, setSelectedCostDetailType] = useState<'total' | 'remaining' | 'sold' | null>('remaining');
  const [costDetailSearchTerm, setCostDetailSearchTerm] = useState('');
  const [salesDetailsTab, setSalesDetailsTab] = useState<'days' | 'weeks' | 'months'>('days');

  // Customer Adjustments
  const [showCustomerAdjustmentModal, setShowCustomerAdjustmentModal] = useState<Customer | null>(null);
      
    const [historyFilter, setHistoryFilter] = useState<'all' | 'cash' | 'debt'>('all');
  const [expandedSaleId, setExpandedSaleId] = useState<number | null>(null);
  const [expandedSaleItems, setExpandedSaleItems] = useState<any[]>([]);

  const costDetailsList = React.useMemo(() => {
    if (!showInventoryDetailsModal && !showProfitSummaryModal && !showSalesSummaryModal) {
      return [];
    }
    const soldStatsMap = new Map<string, { soldQty: number; revenue: number }>();
    (allSaleItemsForDetails || []).forEach(item => {
      if (item.product_id !== undefined && item.product_id !== null) {
        const key = String(item.product_id);
        const existing = soldStatsMap.get(key) || { soldQty: 0, revenue: 0 };
        existing.soldQty += (item.quantity || 0);
        existing.revenue += (item.quantity || 0) * (item.price_at_sale || 0);
        soldStatsMap.set(key, existing);
      }
    });

    return products.map(p => {
      const pKey = String(p.id);
      const soldInfo = p.id !== undefined ? soldStatsMap.get(pKey) : undefined;
      const soldQty = soldInfo?.soldQty || 0;
      const soldRevenue = soldInfo?.revenue || 0;
      const remainingQty = p.stock_quantity || 0;
      const totalQty = remainingQty + soldQty;

      return {
        id: p.id,
        name: p.name,
        category: p.category || 'عام',
        costPrice: p.cost_price || 0,
        salePrice: p.sale_price || 0,
        remainingQty,
        remainingCost: remainingQty * (p.cost_price || 0),
        soldQty,
        soldCost: soldQty * (p.cost_price || 0),
        soldRevenue,
        totalQty,
        totalCost: totalQty * (p.cost_price || 0),
      };
    });
  }, [products, allSaleItemsForDetails, showInventoryDetailsModal, showProfitSummaryModal, showSalesSummaryModal]);

  const filteredCostDetailsList = React.useMemo(() => {
    if (!selectedCostDetailType) return [];
    
    let items = costDetailsList;
    const hasSearch = costDetailSearchTerm.trim().length > 0;
    
    if (hasSearch) {
      const q = costDetailSearchTerm.trim().toLowerCase();
      items = items.filter(it => 
        it.name.toLowerCase().includes(q) || 
        it.category.toLowerCase().includes(q)
      );
    }

    if (selectedCostDetailType === 'remaining') {
      const filtered = hasSearch ? items : items.filter(it => it.remainingQty > 0);
      return filtered.sort((a, b) => b.remainingCost - a.remainingCost);
    } else if (selectedCostDetailType === 'sold') {
      const filtered = hasSearch ? items : items.filter(it => it.soldQty > 0);
      return filtered.sort((a, b) => b.soldCost - a.soldCost);
    } else {
      const filtered = hasSearch ? items : items.filter(it => it.totalQty > 0);
      return filtered.sort((a, b) => b.totalCost - a.totalCost);
    }
  }, [costDetailsList, selectedCostDetailType, costDetailSearchTerm]);

  const handleExpandSale = async (saleId: number) => {
    if (expandedSaleId === saleId) {
      setExpandedSaleId(null);
      return;
    }
    const items = await db.saleItems.where('sale_id').equals(saleId).toArray();
    const allProducts = await db.products.toArray();
    const productMap = new Map(allProducts.map(p => [p.id, p]));
    setExpandedSaleItems(items.map(item => {
      const prod = productMap.get(item.product_id);
      return {
        ...item,
        product_name: prod ? prod.name : 'منتج محذوف',
        product_unit: prod ? (prod.unit || '') : ''
      };
    }));
    setExpandedSaleId(saleId);
  };

  const [cart, setCart] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);
  const [paymentType, setPaymentType] = useState<'cash' | 'debt'>('cash');
  const [saleNotes, setSaleNotes] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState<string>('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [pendingBarcode, setPendingBarcode] = useState<string>('');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState<'pos' | 'add-product' | 'edit-product' | 'manual'>('pos');
  const [scannedProductInfo, setScannedProductInfo] = useState<Product | null>(null);
          const [selectedCategory, setSelectedCategory] = useState('الكل');
  const [inventoryCategory, setInventoryCategory] = useState('الكل');
  const [showPaymentModal, setShowPaymentModal] = useState<Customer | null>(null);
  const [showCustomerDetails, setShowCustomerDetails] = useState<Customer | null>(null);
  const [showProductDetails, setShowProductDetails] = useState<Product | null>(null);
  const [showAddSupplier, setShowAddSupplier] = useState(false);
      const [showSupplierDetails, setShowSupplierDetails] = useState<Supplier | null>(null);
  const [supplierDetailsTab, setSupplierDetailsTab] = useState<'summary' | 'logs' | 'products' | 'payments' | 'sales' | 'stock_qty'>('products');
  const [supplierLogFilter, setSupplierLogFilter] = useState<'all' | 'initial' | 'additions' | 'sales'>('all');
  const [showSupplierPaymentModal, setShowSupplierPaymentModal] = useState<Supplier | null>(null);
  const [selectedSupplierPayment, setSelectedSupplierPayment] = useState<any | null>(null);
      const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [updatingStockProduct, setUpdatingStockProduct] = useState<Product | null>(null);
  const [updatingStockAmount, setUpdatingStockAmount] = useState<string>('');
  const [updatingStockNotes, setUpdatingStockNotes] = useState<string>('');
  const [withdrawingStockProduct, setWithdrawingStockProduct] = useState<Product | null>(null);
  const [withdrawingStockAmount, setWithdrawingStockAmount] = useState<string>('');
  const [withdrawingStockNotes, setWithdrawingStockNotes] = useState<string>('');

  // --- Printing & Vouchers States ---
  const [voucherModalOpen, setVoucherModalOpen] = useState<boolean>(false);
  const [activeVoucherData, setActiveVoucherData] = useState<VoucherData | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState<boolean>(false);
  const [activeReceiptData, setActiveReceiptData] = useState<SaleReceiptData | null>(null);
  const [statementPrintModalOpen, setStatementPrintModalOpen] = useState<boolean>(false);
  const [activeStatementPrintData, setActiveStatementPrintData] = useState<{
    customer: Customer;
    entries: any[];
    stats: { totalPurchased: number; totalPaid: number };
    monthLabel?: string;
  } | null>(null);

  // --- Licensing & Subscription States ---
  const [isAutoBackupEnabled, setIsAutoBackupEnabled] = useState<boolean>(() => {
    const cached = localStorage.getItem('isAutoBackupEnabled');
    return cached === null ? true : cached === 'true';
  });

  useEffect(() => {
    localStorage.setItem('isAutoBackupEnabled', String(isAutoBackupEnabled));
  }, [isAutoBackupEnabled]);

  const [deviceID, setDeviceID] = useState<string>(() => {
    return localStorage.getItem('cache_deviceID') || '';
  });
  const [isActivated, setIsActivated] = useState<boolean>(() => {
    return localStorage.getItem('cache_isActivated') === 'true';
  });
  const [activationDetails, setActivationDetails] = useState<{ licenseKey: string; expiresAt: string; activatedAt: string; isCloud?: boolean } | null>(() => {
    const cached = localStorage.getItem('cache_activationDetails');
    return cached ? JSON.parse(cached) : null;
  });
  const [trialDaysLeft, setTrialDaysLeft] = useState<number>(() => {
    const cached = localStorage.getItem('cache_trialDaysLeft');
    return cached ? parseInt(cached, 10) : 7;
  });
  const [isInTrial, setIsInTrial] = useState<boolean>(() => {
    return localStorage.getItem('cache_isInTrial') !== 'false';
  });
  const [activationDaysLeft, setActivationDaysLeft] = useState<number | null>(() => {
    const cached = localStorage.getItem('cache_activationDaysLeft');
    return cached ? (cached === 'null' ? null : parseInt(cached, 10)) : null;
  });
  const [isLicensingLoading, setIsLicensingLoading] = useState<boolean>(true);
  const [showSplash, setShowSplash] = useState<boolean>(true);
  
  // Failsafe timeout for licensing loading to ensure app always responds
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isLicensingLoading) {
        setIsLicensingLoading(false);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [isLicensingLoading]);
  const backupWarningShownRef = useRef<boolean>(false);
  const [activationModalOpen, setActivationModalOpen] = useState<boolean>(false);
  const [activationKeyInput, setActivationKeyInput] = useState<string>('');
  const [activationError, setActivationError] = useState<string>('');
  
  // Cloud Licensing & Workspace States
  const [requestedRenewalDuration, setRequestedRenewalDuration] = useState<number>(365);
  const [showModalEditDetails, setShowModalEditDetails] = useState<boolean>(false);
  const [cloudRequest, setCloudRequest] = useState<ActivationRequest | null>(null);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState<boolean>(false);
  const [allCloudRequests, setAllCloudRequests] = useState<ActivationRequest[]>([]);
  const [cloudRequestsError, setCloudRequestsError] = useState<string>('');
  const [processingCloudRequestId, setProcessingCloudRequestId] = useState<string | null>(null);
  const [ownerNotices, setOwnerNotices] = useState<OwnerNotice[]>([]);
  const [dismissedNoticeIds, setDismissedNoticeIds] = useState<string[]>(() => {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('dismissed_owner_notices') : null;
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [workspaceEntitlement, setWorkspaceEntitlement] = useState<WorkspaceEntitlement | null>(null);
  const [workspaceMeta, setWorkspaceMeta] = useState<CloudWorkspaceMetadata | null>(() => getSavedPrimaryWorkspaceMeta());
  const [isSyncingWorkspace, setIsSyncingWorkspace] = useState<boolean>(false);
  const [showWorkspaceJoinPanel, setShowWorkspaceJoinPanel] = useState<boolean>(false);
  const [showEmployeeWorkspaceLoginModal, setShowEmployeeWorkspaceLoginModal] = useState<boolean>(false);
  const [verifiedWorkspacePreview, setVerifiedWorkspacePreview] = useState<ResolvedWorkspacePreview | null>(null);
  const [isResolvingWorkspaceCode, setIsResolvingWorkspaceCode] = useState<boolean>(false);
  const [workspaceCodeInput, setWorkspaceCodeInput] = useState<string>('');
  const [subUsernameInput, setSubUsernameInput] = useState<string>('');
  const [subPasswordInput, setSubPasswordInput] = useState<string>('');
  const [isJoiningWorkspace, setIsJoiningWorkspace] = useState<boolean>(false);
  const [joinWorkspaceError, setJoinWorkspaceError] = useState<string>('');
  const [linkedDevices, setLinkedDevices] = useState<CloudLinkedDevice[]>([]);
  const [liveBranchActivities, setLiveBranchActivities] = useState<CloudBranchActivity[]>([]);
  const seenActivityIdsRef = useRef<Set<string>>(new Set());
  const initialActivityFeedLoadedRef = useRef<boolean>(false);

  // Lock Screen Direct Access States
  const [showLockKeyInput, setShowLockKeyInput] = useState<boolean>(false);
  const [lockActivationKey, setLockActivationKey] = useState<string>('');
  const [showOwnerPasscodeModal, setShowOwnerPasscodeModal] = useState<boolean>(false);
  const [ownerPasscodeInput, setOwnerPasscodeInput] = useState<string>('');
  const [ownerPasscodeError, setOwnerPasscodeError] = useState<string>('');
  const [isProcessingGoogleAuth, setIsProcessingGoogleAuth] = useState<boolean>(false);

  // Secure Password-Protected Encrypted Backup States
  const [showSecureBackupModal, setShowSecureBackupModal] = useState<boolean>(false);
  const [showDecryptBackupModal, setShowDecryptBackupModal] = useState<boolean>(false);
  const [encryptedBackupPayload, setEncryptedBackupPayload] = useState<any>(null);

  const [editProfitPercent, setEditProfitPercent] = useState<string>('');
  const [editCostStr, setEditCostStr] = useState<string>('');
  const [editSaleStr, setEditSaleStr] = useState<string>('');
  const [addLastModified, setAddLastModified] = useState<'cost' | 'sale' | 'percent'>('sale');
  const [editLastModified, setEditLastModified] = useState<'cost' | 'sale' | 'percent'>('sale');

  useEffect(() => {
    if (editingProduct) {
      setEditCostStr(editingProduct.cost_price === 0 ? '' : editingProduct.cost_price.toString());
      setEditSaleStr(editingProduct.sale_price === 0 ? '' : editingProduct.sale_price.toString());
      if (editingProduct.cost_price > 0 && editingProduct.sale_price > 0) {
        const pct = Math.round(((editingProduct.sale_price - editingProduct.cost_price) / editingProduct.sale_price) * 100);
        setEditProfitPercent(pct.toString());
      } else {
        setEditProfitPercent('');
      }
      setEditLastModified('sale');
    } else {
      setEditCostStr('');
      setEditSaleStr('');
      setEditProfitPercent('');
      setEditLastModified('sale');
    }
  }, [editingProduct?.id]);
  const [customerHistory, setCustomerHistory] = useState<{ sales: any[], debts: any[] }>({ sales: [], debts: [] });
  const [productHistory, setProductHistory] = useState<any[]>([]);
  const [inventoryHistoryFilter, setInventoryHistoryFilter] = useState<'all' | 'sales' | 'refunds' | 'updates'>('all');
  const [trendMode, setTrendMode] = useState<'daily' | 'monthly' | 'yearly'>('daily');

  // Synchronize live Dexie summary with cached state reactively
  useEffect(() => {
    if (liveSummary) {
      setSummary(liveSummary);
      localStorage.setItem('cached_summary', JSON.stringify(liveSummary));
    }
  }, [liveSummary]);
      const [isCartExpanded, setIsCartExpanded] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCategorySidebarOpen, setIsCategorySidebarOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() => typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Standalone / APK detection
  const isStandaloneMode = React.useMemo(() => {
    if (typeof window === 'undefined') return false;
    const isCapacitor = Boolean(
      (window as any).Capacitor?.isNativePlatform?.() || 
      (window as any).Capacitor?.getPlatform?.() === 'android' || 
      (window as any).Capacitor?.getPlatform?.() === 'ios' ||
      (window as any).isAndroidApp === true ||
      window.location.protocol.includes('capacitor') || 
      window.location.protocol.includes('ionic')
    );
    const isStandaloneWindow = window.matchMedia('(display-mode: standalone)').matches ||
                               window.matchMedia('(display-mode: fullscreen)').matches ||
                               window.matchMedia('(display-mode: window-controls-overlay)').matches ||
                               (window.navigator as any).standalone === true;
    const isTwaReferrer = typeof document !== 'undefined' && document.referrer.includes('android-app://');
    return Boolean(isCapacitor || isStandaloneWindow || isTwaReferrer);
  }, []);

  const [showInstallModal, setShowInstallModal] = useState(false);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [showOwnerModal, setShowOwnerModal] = useState(false);
  const [authenticatedUser, setAuthenticatedUser] = useState<any>(null);
  const [authenticatedEmail, setAuthenticatedEmail] = useState<string>('');
  const [isSuperOwnerLoggedIn, setIsSuperOwnerLoggedIn] = useState(false);
  const [ownerSessionToken, setOwnerSessionToken] = useState<string>('');
  const isCheckingOutRef = useRef<boolean>(false);
  const [googleAuthError, setGoogleAuthError] = useState<string>('');
  const isSuperOwnerUser = useMemo(() => {
    return Boolean(
      (authenticatedUser &&
        (isSuperOwnerLoggedIn || isSuperOwner(authenticatedUser) || isSuperOwner(authenticatedEmail))) ||
      (isSuperOwnerLoggedIn && Boolean(ownerSessionToken))
    );
  }, [authenticatedUser, isSuperOwnerLoggedIn, authenticatedEmail, ownerSessionToken]);
  const [hasPendingUpdate, setHasPendingUpdate] = useState(false);
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const [remoteAppConfig, setRemoteAppConfig] = useState<AppVersionConfig | null>(null);
  const [remoteVersionCode, setRemoteVersionCode] = useState<number | undefined>(undefined);
  const [currentAppVersion, setCurrentAppVersion] = useState<string>(() => getBundledWebVersion().version);
  const [isNativeAndroid, setIsNativeAndroid] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(
      (window as any).Capacitor?.isNativePlatform?.() || 
      (window as any).Capacitor?.getPlatform?.() === 'android' || 
      (window as any).isAndroidApp === true ||
      window.location.protocol.includes('capacitor') || 
      window.location.protocol.includes('ionic')
    );
  });
  const [updateBannerMessage, setUpdateBannerMessage] = useState<string>('');
  const [showBrowserBanner, setShowBrowserBanner] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isCapacitor = Boolean(
      (window as any).Capacitor?.isNativePlatform?.() || 
      (window as any).Capacitor?.getPlatform?.() === 'android' || 
      (window as any).Capacitor?.getPlatform?.() === 'ios' ||
      (window as any).isAndroidApp === true ||
      window.location.protocol.includes('capacitor') || 
      window.location.protocol.includes('ionic')
    );
    const isStandalone = isCapacitor ||
                         window.matchMedia('(display-mode: standalone)').matches ||
                         window.matchMedia('(display-mode: fullscreen)').matches ||
                         (window.navigator as any).standalone === true ||
                         (typeof document !== 'undefined' && document.referrer.includes('android-app://'));
    if (isStandalone) return false;
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('dismiss_browser_install_banner') === 'true') {
      return false;
    }
    return true;
  });

  const handleInstallPWA = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          showNotification('🎉 شكراً لتثبيت التطبيق بنجاح!', 'success');
          setDeferredPrompt(null);
          setShowInstallModal(false);
        }
      });
    } else {
      showNotification('لتثبيت تطبيق الويب: افتح قائمة المتصفح (⋮) ثم اضغط "إضافة إلى الشاشة الرئيسية" أو "تثبيت التطبيق"', 'success');
    }
  };

  const handleDownloadAPK = async (_force = false) => {
    let apkUrl = remoteAppConfig?.apkUrl || getApkDownloadUrl();
    if (isNativeAndroid) {
      const update = await checkAppUpdates();
      apkUrl = update.updateUrl || getApkDownloadUrl();
    }
    showNotification('جاري بدء تحميل وتثبيت حزمة الـ APK مباشرة من مستودع GitHub... (تثبيت آمن مع الاحتفاظ بكافة بياناتك)', 'success');
    const res = await installDownloadedAPK(apkUrl);
    if (res.message && res.method !== 'DIRECT_BROWSER') {
      showNotification(res.message, 'success');
    }
  };

  const handleManualCheckUpdates = async () => {
    if (isCheckingUpdates) return;
    setIsCheckingUpdates(true);
    try {
      const res = await checkAppUpdates();
      setCurrentAppVersion(res.currentVersion);
      setIsNativeAndroid(res.isNativeApp);

      if (!res.verified) {
        showNotification(res.errorMessage || 'تعذر التحقق من التحديثات حالياً، تأكد من اتصال الإنترنت.', 'error');
        return;
      }

      if (res.hasUpdate) {
        setHasPendingUpdate(true);
        setRemoteVersionCode(res.latestVersionCode);
        setRemoteAppConfig({
          latestVersion: res.latestVersion,
          apkUrl: res.updateUrl,
          updateMessage: res.releaseNotes,
          mandatory: false,
          updatedAt: res.publishedAt || new Date().toISOString(),
        });
        setUpdateBannerMessage(res.releaseNotes || `يتوفر إصدار أحدث v${res.latestVersion}`);
        setShowUpdateBanner(true);
        setIsSidebarOpen(false);
      } else {
        setHasPendingUpdate(false);
        setRemoteAppConfig(null);
        setRemoteVersionCode(undefined);
        setShowUpdateBanner(false);
        showNotification(`التطبيق محدث بالفعل على آخر إصدار (v${res.currentVersion})`, 'success');
      }
    } catch {
      showNotification('تعذر التحقق من التحديثات حالياً، تأكد من اتصال الإنترنت.', 'error');
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  const handleUpdateAppNow = async () => {
    if (isNativeAndroid) {
      const update = await checkAppUpdates();
      if (!update.hasUpdate) {
        setHasPendingUpdate(false);
        setShowUpdateBanner(false);
        showNotification(`التطبيق محدث بالفعل على آخر إصدار (v${update.currentVersion})`, 'success');
        return;
      }
      const result = await installDownloadedAPK(update.updateUrl);
      showNotification(result.message, result.success ? 'success' : 'error');
      return;
    }
    showNotification('جاري تطبيق التحديث الجديد وإعادة تحميل التطبيق...', 'success');
    await applyOTAUpdate(remoteAppConfig?.latestVersion, remoteVersionCode);
  };

  const [storeName, setStoreName] = useState<string>(() => {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('cache_clientStoreName') || 'النظام المحاسبي الذكي';
    }
    return 'النظام المحاسبي الذكي';
  });
  const [storePhone, setStorePhone] = useState<string>(() => {
    return typeof localStorage !== 'undefined' ? (localStorage.getItem('cache_clientPhone') || '') : '';
  });
  const [currency, setCurrency] = useState('ر.ي');
  const [roundingFactor, setRoundingFactor] = useState<number | null>(null);
  const [showReceipt, setShowReceipt] = useState<any>(null);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error';
    action?: { label: string; onClick: () => void };
  } | null>(null);
  const notificationTimeoutRef = useRef<any>(null);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmLabel?: string;
    secondaryLabel?: string;
    onSecondaryConfirm?: () => void;
  } | null>(null);
  const [rejectingDevice, setRejectingDevice] = useState<{ deviceId: string; storeName: string } | null>(null);
  const [rejectReasonText, setRejectReasonText] = useState('');

  const appSettingsRaw = useLiveQuery(() => db.settings.toArray());
  const appSettings = appSettingsRaw ?? EMPTY_LIST;
  const notes = useLiveQuery(() => db.notes.orderBy('created_at').reverse().toArray()) ?? EMPTY_LIST;
  const salesSettlements = useLiveQuery(() => db.salesSettlements ? db.salesSettlements.orderBy('created_at').reverse().toArray() : Promise.resolve([])) ?? EMPTY_LIST;

  const [showAddNote, setShowAddNote] = useState(false);
    const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [selectedNote, setSelectedNote] = useState<any | null>(null);
  const [noteFilter, setNoteFilter] = useState<'all' | 'pending' | 'completed' | 'high'>('all');
  
  // States for Reconciling Sales / تصفية المبيعات
  const [showSettleModal, setShowSettleModal] = useState(false);
    
  // States for Drawer Cash Withdrawals / مسحوبات الصندوق (السلفيات والنفقات)
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
      const [withdrawByWhom, setWithdrawByWhom] = useState('أمين الصندوق');

  // States for Security and Permissions / إدارة الصلاحيات والأمان للمدير
  const [permissionsEnabled, setPermissionsEnabled] = useState<boolean>(() => {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('cache_permissionsEnabled') === 'true';
    }
    return false;
  });
  const [appLockEnabled, setAppLockEnabled] = useState<boolean>(() => {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('cache_appLockEnabled') === 'true';
    }
    return false;
  });
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const lockEnabled = localStorage.getItem('cache_appLockEnabled') === 'true';
      let unlockedInSession = sessionStorage.getItem('session_app_unlocked') === 'true';

      // Smart reload detection (protects against strict iframes wiping sessionStorage)
      const tempReload = localStorage.getItem('temp_reload_unlock');
      if (tempReload) {
        if (Date.now() - parseInt(tempReload) < 5000) {
          unlockedInSession = true;
          sessionStorage.setItem('session_app_unlocked', 'true');
        }
        localStorage.removeItem('temp_reload_unlock');
      }

      return lockEnabled && !unlockedInSession;
    }
    return false;
  });
  const [appLockPin, setAppLockPin] = useState('');
  const [autoLookupBarcode, setAutoLookupBarcode] = useState(false);
  const [adminPin, setAdminPin] = useState<string>(() => {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('cache_adminPin') || '';
    }
    return '';
  });
  const [protectedActions, setProtectedActions] = useState<Record<string, boolean>>({
    analytics: true,
    settings: true,
    delete_sale: true,
    edit_product: true,
    cash_withdrawal: true,
    settlement: true,
    supplier_payment: true,
    smart_import: true,
    debt_sale: false,
    customer_adjustment: true,
    discount_application: false,
    reset_database: true
  });

  const [pinModal, setPinModal] = useState<{
    isOpen: boolean;
    actionType: string;
    onSuccess: () => void;
    title: string;
    description: string;
    inputVal: string;
    error: string;
  }>({
    isOpen: false,
    actionType: '',
    onSuccess: () => {},
    title: '',
    description: '',
    inputVal: '',
    error: ''
  });

  const [showCashBoxManagerModal, setShowCashBoxManagerModal] = useState(false);
  const [showVoucherCenterModal, setShowVoucherCenterModal] = useState(false);
  const [showApprovalInboxModal, setShowApprovalInboxModal] = useState(false);
  const [showStockTransferModal, setShowStockTransferModal] = useState(false);
  const [showGoogleAccountModal, setShowGoogleAccountModal] = useState(false);
  const [cashBoxManagerTab, setCashBoxManagerTab] = useState<'boxes' | 'transfer'>('boxes');
  const [selectedCashBoxId, setSelectedCashBoxId] = useState<number | null>(null);
  const [activeUserId, setActiveUserId] = useState<number | null>(() => {
    if (typeof window !== 'undefined') {
      const raw = sessionStorage.getItem('active_pos_user_id') ?? localStorage.getItem('active_pos_user_id');
      if (raw && !Number.isNaN(Number(raw))) return Number(raw);
    }
    return null;
  });

  const setSessionActiveUser = (user: AppUser | null) => {
    const nextId = user?.id ?? null;
    setActiveUserId(nextId);
    if (typeof window !== 'undefined') {
      if (nextId != null) {
        sessionStorage.setItem('active_pos_user_id', String(nextId));
        localStorage.setItem('active_pos_user_id', String(nextId));
      } else {
        sessionStorage.removeItem('active_pos_user_id');
        localStorage.removeItem('active_pos_user_id');
      }
    }
  };

  const allCashWithdrawals = useLiveQuery(() => {
    return db.cashWithdrawals ? db.cashWithdrawals.orderBy('created_at').reverse().toArray() : Promise.resolve([]);
  }) ?? EMPTY_LIST;

  const allDebtsForCashBox = useLiveQuery(() => db.debts ? db.debts.toArray() : Promise.resolve([])) ?? EMPTY_LIST;
  const allSaleRefunds = useLiveQuery(() => db.saleRefunds ? db.saleRefunds.orderBy('refunded_at').reverse().toArray() : Promise.resolve([])) ?? EMPTY_LIST;
  const allCashBoxes = useLiveQuery(() => db.cashBoxes ? db.cashBoxes.toArray() : Promise.resolve([])) ?? EMPTY_LIST;
  const allCashBoxTransfers = useLiveQuery(() => db.cashBoxTransfers ? db.cashBoxTransfers.orderBy('created_at').reverse().toArray() : Promise.resolve([])) ?? EMPTY_LIST;
  const allAppUsers = useLiveQuery(() => db.appUsers ? db.appUsers.toArray() : Promise.resolve([])) ?? EMPTY_LIST;
  const allVouchers = useLiveQuery(() => db.vouchers ? db.vouchers.orderBy('created_at').reverse().toArray() : Promise.resolve([])) ?? EMPTY_LIST;
  const allStockTransfers = useLiveQuery(() => db.stockTransfers ? db.stockTransfers.orderBy('created_at').reverse().toArray() : Promise.resolve([])) ?? EMPTY_LIST;
  const allStockAllocations = useLiveQuery(() => db.stockAllocations ? db.stockAllocations.toArray() : Promise.resolve([])) ?? EMPTY_LIST;

  const activeUser = React.useMemo<AppUser | null>(() => {
    if (activeUserId == null) return null;
    return allAppUsers.find(u => u.id === activeUserId && u.is_active) ?? null;
  }, [activeUserId, allAppUsers]);

  const defaultMainBoxId = React.useMemo(() => {
    return (
      allCashBoxes.find(b => b.is_default || b.box_type === 'main')?.id ??
      allCashBoxes[0]?.id ??
      1
    );
  }, [allCashBoxes]);

  const lockedCashBoxId = React.useMemo<number | null>(() => {
    if (
      isUserActionAllowed({
        actionType: 'switch_cash_box',
        activeUser,
        legacyProtectedActions: protectedActions,
        legacyPermissionsEnabled: permissionsEnabled,
      })
    ) {
      return null;
    }
    return activeUser?.assigned_cash_box_id ?? defaultMainBoxId;
  }, [activeUser, defaultMainBoxId, protectedActions, permissionsEnabled]);

  const viewedCashBoxId = lockedCashBoxId ?? selectedCashBoxId;
  const effectiveOperationBoxId = lockedCashBoxId ?? selectedCashBoxId ?? defaultMainBoxId;
  const settlementTargetBoxId = lockedCashBoxId ?? selectedCashBoxId ?? defaultMainBoxId;

  const enterpriseCashSummary = React.useMemo(() => {
    return computeEnterpriseCashBoxSummary({
      sales: allSalesForCashBox,
      debts: allDebtsForCashBox,
      supplierPayments,
      salesSettlements,
      cashWithdrawals: allCashWithdrawals,
      saleRefunds: allSaleRefunds,
      customers,
      suppliers,
      expenses: allExpensesForCashBox,
      cashBoxes: allCashBoxes,
      cashBoxTransfers: allCashBoxTransfers,
      vouchers: allVouchers,
    });
  }, [
    allSalesForCashBox,
    allDebtsForCashBox,
    supplierPayments,
    salesSettlements,
    allCashWithdrawals,
    allSaleRefunds,
    customers,
    suppliers,
    allExpensesForCashBox,
    allCashBoxes,
    allCashBoxTransfers,
    allVouchers,
  ]);

  const pendingApprovalsCount = React.useMemo(() => {
    const pv = allVouchers.filter(v => v.approval_status === 'pending').length;
    const pct = allCashBoxTransfers.filter(t => t.approval_status === 'pending').length;
    const pst = allStockTransfers.filter(s => s.approval_status === 'pending').length;
    return pv + pct + pst;
  }, [allVouchers, allCashBoxTransfers, allStockTransfers]);

  const activeUserCycleSalesTotal = React.useMemo(() => {
    if (!activeUser || activeUser.role === 'admin' || activeUser.id == null) return 0;
    const boxId = activeUser.assigned_cash_box_id ?? effectiveOperationBoxId;
    const boxState = enterpriseCashSummary.perBoxStates[boxId] ?? enterpriseCashSummary.consolidatedState;
    return boxState.currentCycleSales
      .filter(s => s.user_id === activeUser.id)
      .reduce((sum, s) => sum + Math.max(0, Number(s.total_amount || 0)), 0);
  }, [activeUser, effectiveOperationBoxId, enterpriseCashSummary]);

  const posProducts = React.useMemo(() => {
    if (!activeUser || activeUser.role === 'admin' || !activeUser.offline_stock_only) {
      return products;
    }
    return products.map(p => ({
      ...p,
      stock_quantity: getUserProductStockLimit({ user: activeUser, product: p, allocations: allStockAllocations })
    }));
  }, [products, activeUser, allStockAllocations]);

  const { perBoxStates, consolidatedState: consolidatedCashBoxState } = enterpriseCashSummary;

  const cashBoxState = React.useMemo(() => {
    if (viewedCashBoxId != null) {
      return perBoxStates[viewedCashBoxId] ?? consolidatedCashBoxState;
    }
    return consolidatedCashBoxState;
  }, [viewedCashBoxId, perBoxStates, consolidatedCashBoxState]);

  const settlementTargetState = React.useMemo(() => {
    return perBoxStates[settlementTargetBoxId] ?? cashBoxState;
  }, [perBoxStates, settlementTargetBoxId, cashBoxState]);

  const filteredSettlementsForView = React.useMemo(() => {
    if (viewedCashBoxId == null) return salesSettlements;
    return salesSettlements.filter(s => (s.cash_box_id ?? defaultMainBoxId) === viewedCashBoxId);
  }, [salesSettlements, viewedCashBoxId, defaultMainBoxId]);

  const {
    lastSettleDate,
    currentCycleWithdrawals,
    currentCycleWithdrawalsTotal,
    currentCycleUnpaidWithdrawalsTotal,
    currentCycleCashExpensesTotal,
    currentCycleDrawerExpensesTotal,
    currentCycleIncomingTransfersTotal,
    currentCycleOutgoingTransfersTotal,
    boxOpeningBalance,
    currentCycleCashSales,
    currentCycleDebtPaymentsTotal,
    currentCycleSupplierPaymentsTotal,
    currentCycleCashTotal,
    currentCycleGrossDebtAdded,
    currentCycleNetDebt: currentCycleDebtTotal,
    currentCycleDebtDelta,
    totalAllCustomersDebt,
    currentCycleCancelledCashTotal,
    currentCycleCancelledDebtTotal,
    allTimeDeliveredTotal,
    priorCyclesUnsettledBalance,
    grossCashBoxBeforeCycleSuppliers,
    priorCyclesUnpaidWithdrawalsTotal,
    activeOutstandingCash,
    expectedCashInDrawerNow,
    carriedForwardDeficit,
    currentCycleMovements,
  } = cashBoxState;

  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null);
  const [firstLaunchDate, setFirstLaunchDate] = useState<string | null>(null);
  const [backupAlertInterval, setBackupAlertInterval] = useState<string>('7'); // '7' | '30' | '60' | 'off'

  // Check if backup is overdue based on configured interval (7 days, 14 days, 30 days, 60 days, or disabled/off)
  const isBackupOverdue = React.useMemo(() => {
    if (backupAlertInterval === 'disabled' || backupAlertInterval === 'off') return false;
    const targetDays = parseInt(backupAlertInterval, 10) || 7;
    
    // Baseline date is either last backup date or first launch / installation date
    const baseDateStr = lastBackupDate || firstLaunchDate;
    if (!baseDateStr) return false; // If no date recorded yet, give user time until interval passes
    
    const baseDate = new Date(baseDateStr);
    if (isNaN(baseDate.getTime())) return false;
    
    const now = new Date();
    const diffTime = now.getTime() - baseDate.getTime();
    if (diffTime < 0) return false;
    
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= targetDays;
  }, [lastBackupDate, firstLaunchDate, backupAlertInterval]);

  const updateBackupAlertInterval = async (interval: string) => {
    setBackupAlertInterval(interval);
    try {
      const existingSettings = await db.settings.where('key').equals('backupAlertInterval').toArray();
      if (existingSettings.length > 0) {
        await db.settings.update(existingSettings[existingSettings.length - 1].id!, { value: interval });
        if (existingSettings.length > 1) {
          const duplicateIds = existingSettings.slice(0, existingSettings.length - 1).map(s => s.id!).filter(Boolean);
          await db.settings.bulkDelete(duplicateIds);
        }
      } else {
        await db.settings.add({ key: 'backupAlertInterval', value: interval });
      }
      const label = interval === '7' ? 'أسبوعياً (كل 7 أيام)' :
                    interval === '14' ? 'كل أسبوعين (كل 14 يوماً)' :
                    interval === '30' ? 'شهرياً (كل 30 يوماً)' :
                    interval === '60' ? 'كل شهرين (كل 60 يوماً)' : 'تم تعطيل التنبيه';
      showNotification(`تم حفظ تكرار تنبيه النسخ الاحتياطي: ${label}`, 'success');
    } catch (err) {
      console.error('Failed to update backup alert interval', err);
    }
  };

  // Automated background backup to file system (قاعدة بيانات النظام)
  const [autoBackupFileStatus, setAutoBackupFileStatus] = useState<{ exists: boolean, lastModified?: string, size?: number, path?: string } | null>(null);
  const [isBackupSyncing, setIsBackupSyncing] = useState(false);

  const getBackupAuthHeaders = async (includeJson = false): Promise<Record<string, string> | null> => {
    const headers: Record<string, string> = {};
    if (includeJson) headers['Content-Type'] = 'application/json';
    if (authenticatedUser && typeof authenticatedUser.getIdToken === 'function') {
      try {
        const token = await authenticatedUser.getIdToken();
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
          return headers;
        }
      } catch {}
    }
    if (ownerSessionToken) {
      headers['X-Owner-Session'] = ownerSessionToken;
      return headers;
    }
    return null;
  };

  const fetchBackupStatus = async () => {
    if (typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.()) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const headers = await getBackupAuthHeaders(false);
    if (!headers) return;
    try {
      const res = await fetch('/api/backup/status', { headers });
      if (res.ok) {
        const data = await res.json();
        setAutoBackupFileStatus(data);
      }
    } catch (err) {
      console.warn('Failed to fetch backup file status:', err);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBackupStatus();
    }, 2500);
    return () => clearTimeout(timer);
  }, [authenticatedUser, ownerSessionToken]);

  // Debounced auto backup to disk on operations
  useEffect(() => {
    if (!isAutoBackupEnabled) return;
    if (typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.()) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    if (!authenticatedUser && !ownerSessionToken) return;
    if (products.length === 0 && customers.length === 0 && allSalesForCashBox.length === 0) return;

    const backupTimer = setTimeout(async () => {
      const headers = await getBackupAuthHeaders(true);
      if (!headers) return;
      try {
        setIsBackupSyncing(true);
        const safeSettings = appSettings.filter(s => !isSystemLicensingKey(s.key) && s.key !== 'adminPin');
        const rawUsers = db.appUsers ? await db.appUsers.toArray() : [];
        const safeUsers = rawUsers.map(({ pin_hash: _p, password_hash: _pw, ...rest }) => rest);
        const data = {
          products,
          customers,
          suppliers,
          supplierPayments: db.supplierPayments ? await db.supplierPayments.toArray() : [],
          sales: allSalesForCashBox,
          saleItems: db.saleItems ? await db.saleItems.toArray() : [],
          debts: db.debts ? await db.debts.toArray() : [],
          expenses: db.expenses ? await db.expenses.toArray() : [],
          salesSettlements: db.salesSettlements ? await db.salesSettlements.toArray() : [],
          cashWithdrawals: db.cashWithdrawals ? await db.cashWithdrawals.toArray() : [],
          saleRefunds: db.saleRefunds ? await db.saleRefunds.toArray() : [],
          cashBoxes: db.cashBoxes ? await db.cashBoxes.toArray() : [],
          cashBoxTransfers: db.cashBoxTransfers ? await db.cashBoxTransfers.toArray() : [],
          appUsers: safeUsers,
          vouchers: db.vouchers ? await db.vouchers.toArray() : [],
          stockTransfers: db.stockTransfers ? await db.stockTransfers.toArray() : [],
          stockAllocations: db.stockAllocations ? await db.stockAllocations.toArray() : [],
          inventoryLogs: db.inventoryLogs ? await db.inventoryLogs.toArray() : [],
          settings: safeSettings,
          notes,
          aiConversations: db.aiConversations ? await db.aiConversations.toArray() : [],
          aiMessages: db.aiMessages ? await db.aiMessages.toArray() : [],
          knowledgeDocuments: db.knowledgeDocuments ? await db.knowledgeDocuments.toArray() : [],
          documentChunks: db.documentChunks ? await db.documentChunks.toArray() : [],
          aiFeedback: db.aiFeedback ? await db.aiFeedback.toArray() : [],
          aiTrainingData: db.aiTrainingData ? await db.aiTrainingData.toArray() : []
        };
        const response = await fetch('/api/backup', {
          method: 'POST',
          headers,
          body: JSON.stringify(data),
        });
        if (response.ok) {
          fetchBackupStatus();
          // Update last backup date in app
          const nowStr = new Date().toISOString();
          setLastBackupDate(nowStr);
        }
      } catch (err) {
        console.warn('Auto backup to disk failed:', err);
      } finally {
        setIsBackupSyncing(false);
      }
    }, 8000); // 8 seconds debounce of idle time prevents freezes during active typing/selling

    return () => clearTimeout(backupTimer);
  }, [products, customers, suppliers, allSalesForCashBox, appSettings, notes, isAutoBackupEnabled, authenticatedUser, ownerSessionToken]);

  useEffect(() => {
    const checkReminders = () => {
      if (!notes || notes.length === 0) return;
      const now = new Date();
      notes.forEach(note => {
        if (note.reminder_date && !note.is_completed) {
          const reminderDate = new Date(note.reminder_date);
          if (now >= reminderDate) {
            showNotification(`تذكير بملاحظة: ${note.title}`);
            db.notes.update(note.id!, { is_completed: true });
          }
        }
      });
    };
    checkReminders();
    const interval = setInterval(checkReminders, 1000 * 60 * 60); // Check every hour
    return () => clearInterval(interval);
  }, [notes]);

  useEffect(() => {
    if (appSettingsRaw === undefined) return;

    const nameSetting = appSettings.find(s => s.key === 'storeName');
    if (nameSetting) {
      setStoreName(nameSetting.value);
    }
    const phoneSetting = appSettings.find(s => s.key === 'storePhone' || s.key === 'phone');
    if (phoneSetting) {
      setStorePhone(phoneSetting.value);
    }
    const currencySetting = appSettings.find(s => s.key === 'currency');
    if (currencySetting) {
      setCurrency(currencySetting.value);
    }
    const backupSetting = appSettings.find(s => s.key === 'lastBackupDate');
    if (backupSetting) {
      setLastBackupDate(backupSetting.value);
    }
    const launchSetting = appSettings.find(s => s.key === 'firstLaunchDate');
    if (launchSetting) {
      setFirstLaunchDate(launchSetting.value);
    } else {
      const todayIso = new Date().toISOString();
      db.settings.put({ key: 'firstLaunchDate', value: todayIso });
      setFirstLaunchDate(todayIso);
    }
    const backupIntervalItems = appSettings.filter(s => s.key === 'backupAlertInterval');
    if (backupIntervalItems.length > 0) {
      const latestItem = backupIntervalItems[backupIntervalItems.length - 1];
      setBackupAlertInterval(latestItem.value);

      if (backupIntervalItems.length > 1) {
        const extraIds = backupIntervalItems.slice(0, backupIntervalItems.length - 1).map(s => s.id!).filter(Boolean);
        db.settings.bulkDelete(extraIds).catch(console.error);
      }
    }
    const roundingSetting = appSettings.find(s => s.key === 'roundingFactor');
    if (roundingSetting) {
      setRoundingFactor(roundingSetting.value);
    }
    const permSetting = appSettings.find(s => s.key === 'permissionsEnabled');
    if (permSetting) {
      const isPermOn = !!permSetting.value;
      setPermissionsEnabled(isPermOn);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('cache_permissionsEnabled', String(isPermOn));
      }
    }
    const autoLookupSetting = appSettings.find(s => s.key === 'autoLookupBarcode');
    if (autoLookupSetting) {
      setAutoLookupBarcode(autoLookupSetting.value);
    }
    const pinSetting = appSettings.find(s => s.key === 'adminPin');
    if (pinSetting) {
      if (pinSetting.value && !isSHA256(pinSetting.value)) {
        // Automatically migrate plaintext PIN to salted PBKDF2-HMAC-SHA256 hash
        hashPIN(pinSetting.value).then(hashed => {
          db.settings.where('key').equals('adminPin').first().then(existing => {
            if (existing) {
              db.settings.update(existing.id!, { value: hashed });
            }
          });
          setAdminPin(hashed);
          if (typeof localStorage !== 'undefined') localStorage.setItem('cache_adminPin', hashed);
        });
      } else {
        setAdminPin(pinSetting.value);
        if (typeof localStorage !== 'undefined') localStorage.setItem('cache_adminPin', pinSetting.value);
      }
    }
    const protectedSetting = appSettings.find(s => s.key === 'protectedActions');
    if (protectedSetting) {
      setProtectedActions(protectedSetting.value);
    }
    const appLockSetting = appSettings.find(s => s.key === 'appLockEnabled');
    const isLockOn = appLockSetting ? !!appLockSetting.value : false;

    if (appLockSetting) {
      setAppLockEnabled(isLockOn);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('cache_appLockEnabled', String(isLockOn));
      }
    }

    if (isLockOn && !sessionStorage.getItem('session_app_unlocked')) {
      setIsAppLocked(true);
    }
  }, [appSettingsRaw]);

  // Licensing & Subscription Checks
  useEffect(() => {
    if (appSettingsRaw === undefined) return;

    const initLicensing = async () => {
      // 1. Recover from hardware-bound tamper-proof vault
      const vaultData = await initializeLicensingVault();

      setDeviceID(vaultData.deviceID);
      setActivationDetails(vaultData.activationDetails);
      setWorkspaceEntitlement(vaultData.workspaceEntitlement);
      setIsActivated(vaultData.isActivated);
      setActivationDaysLeft(vaultData.activationDaysLeft);

      // Keep Dexie settings synchronized as mirror
      try {
        const devRec = await db.settings.where('key').equals('deviceID').first();
        if (!devRec) {
          await db.settings.add({ key: 'deviceID', value: vaultData.deviceID });
        } else if (devRec.value !== vaultData.deviceID) {
          await db.settings.update(devRec.id!, { value: vaultData.deviceID });
        }

        const instRec = await db.settings.where('key').equals('firstInstallDate').first();
        if (!instRec) {
          await db.settings.add({ key: 'firstInstallDate', value: vaultData.firstInstallDate });
        }

        const actRec = await db.settings.where('key').equals('activationDetails').first();
        if (vaultData.activationDetails) {
          if (!actRec) {
            await db.settings.add({ key: 'activationDetails', value: vaultData.activationDetails });
          } else {
            await db.settings.update(actRec.id!, { value: vaultData.activationDetails });
          }
        } else if (actRec) {
          await db.settings.delete(actRec.id!);
        }
      } catch (_) {}

      // Calculate trial days remaining (7 days trial)
      const installDate = new Date(vaultData.firstInstallDate);
      const now = new Date();
      const trialMs = 7 * 24 * 60 * 60 * 1000;
      const elapsedMs = now.getTime() - installDate.getTime();
      const daysLeft = Math.max(0, Math.ceil((trialMs - elapsedMs) / (1000 * 60 * 60 * 24)));
      setTrialDaysLeft(daysLeft);
      setIsInTrial(elapsedMs < trialMs);

      setIsLicensingLoading(false);
    };

    initLicensing();
  }, [appSettingsRaw]);

  // 1. Subscribe to client's own activation status in the Cloud
  useEffect(() => {
    if (!deviceID || !isOnline) return;
    
    const unsubscribe = subscribeToDeviceActivation(deviceID, (request) => {
      if (!request) {
        // Missing request -> Keep local activation state untouched and reset request state
        setCloudRequest(null);
        return;
      }

      setCloudRequest(request);
      
      // Auto-deactivation ONLY if explicitly rejected by owner while connected and device currently activated
      if (request.status === 'rejected' && (isActivated || activationDetails)) {
        performSilentDeactivation();
      }
      
      // Auto-activation on the fly when approved
      if (request.status === 'approved' && request.licenseKey) {
        const currentKey = activationDetails?.licenseKey;
        if (currentKey !== request.licenseKey) {
          handleActivateApp(request.licenseKey, true); // true marks it as cloud-activated!
        }
      }
    });
    
    return () => unsubscribe();
  }, [deviceID, activationDetails, isActivated, isOnline]);

  // 1b. Manager Real-Time Branch & Linked Devices Tracking
  useEffect(() => {
    if (!workspaceMeta?.workspaceId || workspaceEntitlement || !isOnline) {
      return;
    }

    const unsubDevices = subscribeToLinkedDevices(workspaceMeta.workspaceId, (devices) => {
      setLinkedDevices(devices);
    });

    initialActivityFeedLoadedRef.current = false;
    seenActivityIdsRef.current = new Set();

    const unsubActivities = subscribeToWorkspaceLiveActivities(workspaceMeta.workspaceId, (activities) => {
      setLiveBranchActivities(activities);

      if (!initialActivityFeedLoadedRef.current) {
        activities.forEach((a) => seenActivityIdsRef.current.add(a.id));
        initialActivityFeedLoadedRef.current = true;
        return;
      }

      const freshRemote = activities.filter(
        (a) => !seenActivityIdsRef.current.has(a.id) && a.sourceDeviceId && a.sourceDeviceId !== deviceID
      );
      activities.forEach((a) => seenActivityIdsRef.current.add(a.id));

      if (freshRemote.length > 0) {
        const latest = freshRemote[0];
        const prefix = latest.status === 'pending' ? '⏳ طلب اعتماد جديد' : '📡 حركة فرع جديدة';
        showNotification(`${prefix}: ${latest.title} (${latest.userName})`, 'success');
      }
    });

    return () => {
      unsubDevices();
      unsubActivities();
    };
  }, [workspaceMeta?.workspaceId, workspaceEntitlement, isOnline, deviceID]);

  // 1b-sync. Background Bidirectional Cloud Sync & Reconcile (Latest-Timestamp Wins + Audit Log)
  useEffect(() => {
    const activeWorkspaceId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
    if (!activeWorkspaceId || !isOnline) return;

    const isPrimaryOwner = Boolean(workspaceMeta?.workspaceId && !workspaceEntitlement);
    const runReconcile = async () => {
      try {
        const pushRes = await syncPendingWorkspaceQueue();
        const pullRes = await pullAndReconcileWorkspaceFromCloud(activeWorkspaceId, { isPrimaryOwner });
        if (pushRes.synced > 0 || pullRes.pulled > 0) {
          const msgParts: string[] = [];
          if (pushRes.synced > 0) msgParts.push(`رفع ${pushRes.synced} عملية أوفلاين`);
          if (pullRes.pulled > 0) msgParts.push(`تحديث ${pullRes.pulled} سجل من السحابة`);
          showNotification(`☁️ تمت المزامنة: ${msgParts.join(' و')}`, 'success');
        }
      } catch {}
    };

    const bootTimer = window.setTimeout(() => {
      void runReconcile();
    }, 1800);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void runReconcile();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(bootTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [workspaceMeta?.workspaceId, workspaceEntitlement?.workspaceId, isOnline]);

  // 1c. Secondary Linked Device Cloud Authorization Verification (Remote Freeze / Revoke Check)
  useEffect(() => {
    if (!workspaceEntitlement || !isOnline || !deviceID) return;

    let cancelled = false;
    const checkStatus = async () => {
      const res = await verifyLinkedDeviceStatus({
        workspaceId: workspaceEntitlement.workspaceId,
        workspaceCode: workspaceEntitlement.workspaceCode,
        subUserId: workspaceEntitlement.subUserId,
        username: workspaceEntitlement.username,
        deviceID
      });
      if (!cancelled && !res.valid) {
        await clearWorkspaceEntitlement();
        setWorkspaceEntitlement(null);
        setSessionActiveUser(null);
        const vault = await initializeLicensingVault();
        setIsActivated(vault.isActivated);
        setActivationDaysLeft(vault.activationDaysLeft);
        showNotification(res.reason || 'تم إيقاف صلاحية جهازك من قبل مدير مساحة العمل 🔒', 'error');
      }
    };

    void checkStatus();
    const timer = window.setInterval(() => {
      void checkStatus();
    }, 90_000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [workspaceEntitlement?.workspaceId, workspaceEntitlement?.subUserId, isOnline, deviceID]);

  // Listen for Google Redirect Auth Result on mount
  useEffect(() => {
    if (typeof sessionStorage !== 'undefined') {
      const persistedErr = sessionStorage.getItem('last_google_auth_error');
      if (persistedErr) {
        setGoogleAuthError(persistedErr);
      }
    }

    checkAndProcessRedirectResult().then(async (res) => {
      if (res.user) {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem('last_google_auth_error');
          sessionStorage.removeItem('unauthorized_domain_host');
          sessionStorage.removeItem('google_auth_redirect_inflight');
        }
        const effectiveEmail = res.resolvedEmail || extractUserEmail(res.user);
        const confirmedOwner = Boolean(res.isOwner || isSuperOwner(res.user) || isSuperOwner(effectiveEmail));
        setAuthenticatedUser(res.user);
        setAuthenticatedEmail(effectiveEmail);
        setIsSuperOwnerLoggedIn(confirmedOwner);
        setGoogleAuthError('');
        if (confirmedOwner) {
          if (deviceID) {
            const lifetimeKey = generateLicenseKey(deviceID, 9999);
            const actRes = activateLicenseInVault(lifetimeKey, true);
            if (actRes.success && actRes.details) {
              setIsActivated(true);
              setActivationDetails(actRes.details);
            }
          }
          setIsActivated(true);
          showNotification('👑 أهلاً بك مالك النظام! تم التحقق من حسابك وتفعيل النظام وفتح لوحة الإدارة.', 'success');
          setShowOwnerModal(true);
        } else {
          setIsInTrial(true);
          setTrialDaysLeft(7);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('cache_isInTrial', 'true');
            localStorage.setItem('cache_trialDaysLeft', '7');
          }
          showNotification(`☁️ تم تسجيل الدخول بحساب Google بنجاح: ${effectiveEmail || res.user.displayName || 'مستخدم Google'} وفتح البرنامج`, 'success');
        }
      } else if (res.error) {
        setGoogleAuthError(res.error);
        showNotification(res.error, 'error');
      }
    }).catch(console.warn);
  }, [deviceID]);

  // 2. Listen for Google Auth state changes & verify role from Firestore Database
  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (user, isOwnerFromDb, _role, resolvedEmail) => {
      setAuthenticatedUser(user);
      const effectiveEmail = resolvedEmail || extractUserEmail(user);
      setAuthenticatedEmail(effectiveEmail);
      const isOwner = Boolean(
        user && (isOwnerFromDb || isSuperOwner(user) || isSuperOwner(effectiveEmail))
      );
      setIsSuperOwnerLoggedIn(isOwner);

      if (user && isOwner && deviceID) {
        // Auto-activate the owner's device with a lifetime license
        const lifetimeKey = generateLicenseKey(deviceID, 9999);
        const res = activateLicenseInVault(lifetimeKey, true);
        if (res.success && res.details) {
          setIsActivated(true);
          setActivationDetails(res.details);
          try {
            const existing = await db.settings.where('key').equals('activationDetails').first();
            if (existing && existing.id) {
              await db.settings.update(existing.id, { value: res.details });
            } else {
              await db.settings.add({ key: 'activationDetails', value: res.details });
            }
          } catch (_) {}
        }
      } else if (user && !isOwner) {
        // Regular user logged in with Google: ensure trial is active for their account so they can operate normally
        setIsInTrial(true);
        setTrialDaysLeft(prev => Math.max(prev, 7));
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('cache_isInTrial', 'true');
          localStorage.setItem('cache_trialDaysLeft', '7');
        }
        if (typeof navigator !== 'undefined' && navigator.onLine) {
          try {
            const syncedMeta = await syncWorkspaceByGoogleUser(user.uid);
            if (syncedMeta) {
              setWorkspaceMeta(syncedMeta);
            }
          } catch (err) {
            console.warn('Workspace auto-sync skipped:', err);
          }
        }
      }
    });
    return () => unsubscribe();
  }, [deviceID]);

  const handleRefreshCloudRequests = async () => {
    if (!isSuperOwnerUser) return;
    setCloudRequestsError('');
    try {
      if (authenticatedUser && typeof authenticatedUser.getIdToken === 'function') {
        await authenticatedUser.getIdToken(true).catch(() => {});
      }
      const list = await fetchAllActivationRequestsOnce();
      setAllCloudRequests(list);
    } catch (err: any) {
      const code = err?.code || '';
      const msg = code === 'permission-denied'
        ? 'تم رفض قراءة الطلبات من Firestore. تأكد من تسجيل الدخول بحساب المالك المعتمد (azamfahd25@gmail.com) ومن نشر قواعد الحماية.'
        : (err?.message || 'تعذر الاتصال بقاعدة البيانات لجلب طلبات التفعيل.');
      setCloudRequestsError(msg);
      throw err;
    }
  };

  // 3. Subscribe to all cloud activation requests ONLY when Super Owner is verified via Google Auth & Firestore
  useEffect(() => {
    if (!isSuperOwnerUser || !authenticatedUser) {
      setAllCloudRequests([]);
      setCloudRequestsError('');
      return;
    }
    if (!isOnline) return;

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    const startSubscription = async () => {
      try {
        if (typeof authenticatedUser.getIdToken === 'function') {
          await authenticatedUser.getIdToken().catch(() => {});
        }
      } catch {}
      if (cancelled) return;

      setCloudRequestsError('');
      unsubscribe = subscribeToAllActivationRequests(
        (requests) => {
          if (!cancelled) {
            setCloudRequestsError('');
            setAllCloudRequests(requests);
          }
        },
        (err) => {
          if (!cancelled) {
            const code = err?.code || '';
            setCloudRequestsError(
              code === 'permission-denied'
                ? 'تم رفض الصلاحية لقراءة الطلبات. تأكد من أن الحساب الحالي هو حساب المالك المعتمد وأن البريد مؤكد.'
                : (err?.message || 'تعذر مزامنة طلبات التفعيل السحابية.')
            );
          }
        }
      );
    };

    startSubscription();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [isSuperOwnerUser, authenticatedUser?.uid, isOnline, showOwnerModal]);

  useEffect(() => {
    // 1. Auto-request persistent storage for IndexedDB/Dexie on Android/Desktop
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      navigator.storage.persisted().then((isPersisted) => {
        if (!isPersisted) {
          navigator.storage.persist().then((granted) => {
            if (granted) {
              console.log('✅ تم تفعيل التخزين الدائم للبيانات في ذاكرة الهاتف/النظام.');
            }
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    // 2. Handle PWA install prompt
    const handleInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    
    // 3. Online/Offline indicators
    const handleOnline = async () => {
      setIsOnline(true);
      showNotification('تم استعادة الاتصال بالإنترنت 🟢', 'success');
      try {
        const res = await syncPendingWorkspaceQueue();
        if (res.synced > 0) {
          showNotification(`☁️ تمت مزامنة ${res.synced} عملية أوفلاين إلى مساحة العمل السحابية بنجاح`, 'success');
        }
      } catch (_) {}
    };
    const handleOffline = () => {
      setIsOnline(false);
      showNotification('أنت الآن تعمل محلياً بدون إنترنت (أوفلاين) - جميع فواتيرك وبياناتك محفوظة بأمان 📴', 'success');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Listen for Service Worker updates (production only, with proper listener cleanup)
  useEffect(() => {
    if (!import.meta.env.PROD || typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let isMounted = true;
    let refreshing = false;

    const handleControllerChange = () => {
      if (!refreshing && isMounted) {
        refreshing = true;
        setShowUpdateBanner(true);
      }
    };

    try {
      navigator.serviceWorker.ready.then(registration => {
        if (!isMounted) return;
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (isMounted && newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setShowUpdateBanner(true);
              }
            });
          }
        });
      }).catch(() => {});
    } catch {
      // SW not supported or failed
    }

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    return () => {
      isMounted = false;
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    };
  }, []);

  // Sync exact runtime version (Web bundle or Android APK) & verify updates once against repository manifest
  useEffect(() => {
    let active = true;
    getInstalledVersionInfo()
      .then((info) => {
        if (!active) return;
        setCurrentAppVersion(info.version);
        setIsNativeAndroid(info.isNative);
      })
      .catch(console.warn);

    checkAppUpdates()
      .then((res) => {
        if (!active) return;
        setCurrentAppVersion(res.currentVersion);
        setIsNativeAndroid(res.isNativeApp);
        if (res.verified && res.hasUpdate) {
          setHasPendingUpdate(true);
          setRemoteVersionCode(res.latestVersionCode);
          setRemoteAppConfig({
            latestVersion: res.latestVersion,
            apkUrl: res.updateUrl,
            updateMessage: res.releaseNotes,
            mandatory: false,
            updatedAt: res.publishedAt || new Date().toISOString(),
          });
          setUpdateBannerMessage(res.releaseNotes || `يتوفر إصدار أحدث v${res.latestVersion}`);
          setShowUpdateBanner(true);
        } else {
          setHasPendingUpdate(false);
          setShowUpdateBanner(false);
        }
      })
      .catch(console.warn);

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isOnline) return;
    const unsub = subscribeToOwnerNotices((notices) => {
      setOwnerNotices(notices);
    });
    return () => unsub();
  }, [isOnline]);

  const visibleOwnerNotices = useMemo(() => {
    return ownerNotices.filter((n) => {
      if (n.isActive === false) return false;
      if (dismissedNoticeIds.includes(n.id)) return false;
      const target = (n.targetDeviceId || 'all').trim();
      if (!target || target === 'all') return true;
      return Boolean(deviceID && target.toUpperCase() === deviceID.toUpperCase());
    });
  }, [ownerNotices, dismissedNoticeIds, deviceID]);

  const handleDismissOwnerNotice = (noticeId: string) => {
    setDismissedNoticeIds((prev) => {
      const next = prev.includes(noticeId) ? prev : [...prev, noticeId];
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('dismissed_owner_notices', JSON.stringify(next));
        }
      } catch {}
      return next;
    });
  };

  const isPopStateRef = useRef<boolean>(false);

  // Sync current tab to URL query and browser history state correctly
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history) return;

    const currentUrl = new URL(window.location.href);
    const urlTab = currentUrl.searchParams.get('tab');

    if (isPopStateRef.current) {
      // Navigation was triggered by popstate (browser back/forward button)
      // The browser's history state is already updated, so we do NOT push a new entry.
      isPopStateRef.current = false;
      
      // Sync URL to match the current tab if needed
      if (urlTab !== activeTab) {
        currentUrl.searchParams.set('tab', activeTab);
        try {
          window.history.replaceState({ isApp: true, tab: activeTab }, '', currentUrl.toString());
        } catch {}
      }
      return;
    }

    // UI-driven tab navigation
    if (urlTab !== activeTab) {
      currentUrl.searchParams.set('tab', activeTab);
      try {
        window.history.pushState({ isApp: true, tab: activeTab }, '', currentUrl.toString());
      } catch {}
    }
  }, [activeTab]);

  // Smart Reload Detection: Save unlock state temporarily right before a page refresh
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!isAppLocked) {
        localStorage.setItem('temp_reload_unlock', Date.now().toString());
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isAppLocked]);

  // Screen Wake Lock API: Keep the cashier screen active while inside POS mode
  useEffect(() => {
    let wakeLockSentinel: any = null;
    if (activeTab === 'pos' && typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      const requestWakeLock = async () => {
        try {
          wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
        } catch {
          // Wake lock request failed or not allowed
        }
      };
      requestWakeLock();
    }
    return () => {
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => {});
      }
    };
  }, [activeTab]);

  useEffect(() => {
    if (products.length === 0) return;

    const today = getLocalDateString();
    const lastAlert = localStorage.getItem('last_expiration_alert_date');

    if (lastAlert !== today) {
      const expiringSoon = products.filter(p => {
          if (!p.expiration_date) return false;
          const expDate = new Date(p.expiration_date);
          const diffDays = Math.ceil((expDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
          return diffDays >= 0 && diffDays <= 30; // 30 days window
      });

      if (expiringSoon.length > 0) {
        showNotification(`تنبيه: يوجد ${expiringSoon.length} منتجات تقترب صلاحيتها من الانتهاء!`, 'error');
        localStorage.setItem('last_expiration_alert_date', today);
      }
    }
  }, [products]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  const showNotification = (
    message: string, 
    type: 'success' | 'error' = 'success', 
    action?: { label: string; onClick: () => void }
  ) => {
    if (notificationTimeoutRef.current) {
      clearTimeout(notificationTimeoutRef.current);
    }
    setNotification({ message, type, action });
    const duration = action ? 8000 : (type === 'error' ? 8000 : 3000);
    notificationTimeoutRef.current = setTimeout(() => {
      setNotification(null);
    }, duration);
  };

  // Periodic background file watcher and auto-sync with linked local Excel file
  useEffect(() => {
    if (!excelSyncLinked) return;

    let isChecking = false;
    const performPeriodicCheck = async () => {
      if (isChecking) return;
      try {
        isChecking = true;
        const autoSyncRec = await db.settings.where('key').equals('excel_auto_sync_enabled').first();
        if (autoSyncRec?.value === false) return;

        const { checkFileModifiedAndSync } = await import('./services/excelSync');
        const check = await checkFileModifiedAndSync();
        if (check.hasChanged && check.result) {
          const total = 
            check.result.addedProducts + check.result.updatedProducts + 
            check.result.addedCustomers + check.result.updatedCustomers + 
            check.result.addedSuppliers + check.result.updatedSuppliers + 
            check.result.addedExpenses;
          if (total > 0) {
            showNotification(`تم رصد تعديلات في ملف الإكسل ومزامنتها بنجاح! (${total} تعديل)`, 'success');
          }
        }
      } catch (e) {
        console.warn('Excel auto-sync check error:', e);
      } finally {
        isChecking = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        performPeriodicCheck();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    // Periodic check every 30 seconds
    const intervalId = setInterval(performPeriodicCheck, 30000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      clearInterval(intervalId);
    };
  }, [excelSyncLinked]);

  // --- Smart Android Hardware Back Button & Navigation Manager ---
  const lastBackHandledTimeRef = useRef<number>(0);
  const lastExitAttemptTimeRef = useRef<number>(0);
  const activeTabRef = useRef<string>(activeTab);
  activeTabRef.current = activeTab;
  const closeTopModalRef = useRef<() => boolean>(() => false);

  // Keep modal closer logic synchronized on every render
  useEffect(() => {
    closeTopModalRef.current = () => {
      // 1. Dispatch custom event for child components (e.g. quick customer search dropdown in POS / Scanner)
      const customBackEvent = new CustomEvent('smartpos:backpress', { cancelable: true });
      window.dispatchEvent(customBackEvent);
      if (customBackEvent.defaultPrevented) {
        return true;
      }

      if (activeTab === 'security') {
        setActiveTab('dashboard');
        return true;
      }

      // 2. High-priority Confirmation dialogs
      if (confirmAction) {
        if (confirmAction.onCancel) {
          try { confirmAction.onCancel(); } catch {}
        }
        setConfirmAction(null);
        return true;
      }

      // 3. Security, PIN, License & Admin Modals
      if (pinModal.isOpen) {
        setPinModal(prev => ({ ...prev, isOpen: false }));
        return true;
      }
      if (rejectingDevice) {
        setRejectingDevice(null);
        setRejectReasonText('');
        return true;
      }
      if (showOwnerModal) {
        setShowOwnerModal(false);
        return true;
      }
      if (showApprovalInboxModal) {
        setShowApprovalInboxModal(false);
        return true;
      }
      if (showStockTransferModal) {
        setShowStockTransferModal(false);
        return true;
      }
      if (showVoucherCenterModal) {
        setShowVoucherCenterModal(false);
        return true;
      }
      if (showCashBoxManagerModal) {
        setShowCashBoxManagerModal(false);
        return true;
      }
      if (showExpensesModal) {
        setShowExpensesModal(false);
        return true;
      }
      if (voucherModalOpen) {
        setVoucherModalOpen(false);
        setActiveVoucherData(null);
        return true;
      }
      if (receiptModalOpen) {
        setReceiptModalOpen(false);
        setActiveReceiptData(null);
        return true;
      }
      if (statementPrintModalOpen) {
        setStatementPrintModalOpen(false);
        setActiveStatementPrintData(null);
        return true;
      }
      if (showApprovalInboxModal) {
        setShowApprovalInboxModal(false);
        return true;
      }
      if (showStockTransferModal) {
        setShowStockTransferModal(false);
        return true;
      }
      if (showVoucherCenterModal) {
        setShowVoucherCenterModal(false);
        return true;
      }
      if (showCashBoxManagerModal) {
        setShowCashBoxManagerModal(false);
        return true;
      }
      if (showExpensesModal) {
        setShowExpensesModal(false);
        return true;
      }
      if (voucherModalOpen) {
        setVoucherModalOpen(false);
        setActiveVoucherData(null);
        return true;
      }
      if (receiptModalOpen) {
        setReceiptModalOpen(false);
        setActiveReceiptData(null);
        return true;
      }
      if (statementPrintModalOpen) {
        setStatementPrintModalOpen(false);
        setActiveStatementPrintData(null);
        return true;
      }
      if (showEmployeeWorkspaceLoginModal) {
        setShowEmployeeWorkspaceLoginModal(false);
        return true;
      }
      if (activationModalOpen) {
        setActivationModalOpen(false);
        return true;
      }
      if (showModalEditDetails) {
        setShowModalEditDetails(false);
        return true;
      }

      // 4. Install App & Excel Sync Modals
      if (showExcelSyncModal) {
        setShowExcelSyncModal(false);
        return true;
      }
      if (showInstallModal) {
        setShowInstallModal(false);
        return true;
      }

      // 5. Receipt / Invoice Modal
      if (showReceipt) {
        setShowReceipt(null);
        return true;
      }

      // 6. Barcode Scanner
      if (isScannerOpen) {
        setIsScannerOpen(false);
        return true;
      }

      // 7. Sub-modals & Secondary Modals
      if (selectedSupplierPayment) {
        setSelectedSupplierPayment(null);
        return true;
      }
      if (showSupplierPaymentModal) {
        setShowSupplierPaymentModal(null);
        return true;
      }
      if (showCustomerAdjustmentModal) {
        setShowCustomerAdjustmentModal(null);
        return true;
      }
      if (showPaymentModal) {
        setShowPaymentModal(null);
        return true;
      }
      if (selectedNote) {
        setSelectedNote(null);
        return true;
      }
      if (editingProduct) {
        setEditingProduct(null);
        return true;
      }
      if (editingCustomer) {
        setEditingCustomer(null);
        return true;
      }

      // 8. Main Feature Modals
      if (showAddProduct) {
        setShowAddProduct(false);
        setPendingBarcode('');
        return true;
      }
      if (showAddCustomer) {
        setShowAddCustomer(false);
        return true;
      }
      if (showAddSupplier) {
        setShowAddSupplier(false);
        return true;
      }
      if (showAddNote) {
        setShowAddNote(false);
        return true;
      }
      if (showSettleModal) {
        setShowSettleModal(false);
        return true;
      }
      if (showWithdrawModal) {
        setShowWithdrawModal(false);
        return true;
      }

      // 9. Details & Analytics Modals
      if (showProductDetails) {
        setShowProductDetails(null);
        return true;
      }
      if (showCustomerDetails) {
        setShowCustomerDetails(null);
        return true;
      }
      if (showSupplierDetails) {
        setShowSupplierDetails(null);
        return true;
      }
      if (showSupplierSummaryModal) {
        setShowSupplierSummaryModal(false);
        return true;
      }
      if (showInventoryDetailsModal) {
        setShowInventoryDetailsModal(false);
        return true;
      }
      if (showSalesSummaryModal) {
        setShowSalesSummaryModal(false);
        return true;
      }
      if (showProfitSummaryModal) {
        setShowProfitSummaryModal(false);
        return true;
      }
      if (showMonthlySalesDetailsModal) {
        setShowMonthlySalesDetailsModal(false);
        return true;
      }

      // 10. Slide-out Drawers & Sidebars
      if (isCategorySidebarOpen) {
        setIsCategorySidebarOpen(false);
        return true;
      }
      if (isSidebarOpen) {
        setIsSidebarOpen(false);
        return true;
      }

      return false;
    };
  });

  // Minimize app to Android background smoothly
  const minimizeAppToBackground = () => {
    // 1. Capacitor Native App Plugin (Standard in Capacitor APK)
    const cap = (window as any).Capacitor;
    if (cap?.Plugins?.App) {
      try {
        if (typeof cap.Plugins.App.minimizeApp === 'function') {
          cap.Plugins.App.minimizeApp();
          return;
        }
        if (typeof cap.Plugins.App.exitApp === 'function') {
          cap.Plugins.App.exitApp();
          return;
        }
      } catch (err) {
        console.warn('Capacitor minimize error:', err);
      }
    }

    // 2. Android Native WebView interface (Custom APK / Java Bridge)
    const androidBridge = (window as any).Android || (window as any).android || (window as any).JSBridge;
    if (androidBridge) {
      try {
        if (typeof androidBridge.minimizeApp === 'function') {
          androidBridge.minimizeApp();
          return;
        }
        if (typeof androidBridge.moveToBackground === 'function') {
          androidBridge.moveToBackground();
          return;
        }
        if (typeof androidBridge.moveTaskToBack === 'function') {
          androidBridge.moveTaskToBack(true);
          return;
        }
        if (typeof androidBridge.closeApp === 'function') {
          androidBridge.closeApp();
          return;
        }
      } catch (err) {
        console.warn('Android bridge minimize error:', err);
      }
    }

    // 3. Cordova / Phonegap
    const nav = navigator as any;
    if (nav?.app) {
      try {
        if ((window as any).plugins?.appMinimize?.minimize) {
          (window as any).plugins.appMinimize.minimize();
          return;
        }
        if (typeof nav.app.exitApp === 'function') {
          nav.app.exitApp();
          return;
        }
      } catch (err) {
        console.warn('Cordova minimize error:', err);
      }
    }

    // 4. Desktop Python wrapper (pywebview)
    if ((window as any).pywebview?.api?.minimize) {
      try {
        (window as any).pywebview.api.minimize();
        return;
      } catch {}
    }

    // 5. Browser / PWA environment:
    // When running directly in mobile browser or PWA where direct OS task minimization
    // is prevented by browser sandbox, show a gentle confirmation prompt and require
    // a second tap within 2.5 seconds to minimize/leave.
    const now = Date.now();
    if (now - lastExitAttemptTimeRef.current < 2500) {
      showNotification('جاري تصغير التطبيق وإبقاؤه في الخلفية... 📱', 'success');
      setTimeout(() => {
        window.history.go(-1);
      }, 150);
    } else {
      lastExitAttemptTimeRef.current = now;
      showNotification('اضغط زر الرجوع مرة أخرى لتصغير التطبيق إلى الخلفية 📱', 'success');
      try {
        window.history.pushState({ isApp: true, tab: 'dashboard' }, '', '?tab=dashboard');
      } catch {}
    }
  };

  // Central hardware back button handler
  const handleHardwareBack = () => {
    const now = Date.now();
    // Debounce rapid duplicate events (e.g. popstate + backbutton firing within 200ms)
    if (now - lastBackHandledTimeRef.current < 200) {
      return;
    }
    lastBackHandledTimeRef.current = now;

    // Step 1: If any modal or overlay is open, close only that modal and stay in app!
    const modalClosed = closeTopModalRef.current();
    if (modalClosed) {
      return; // Handled natively without popping history (since backbutton event stopped propagation)
    }

    // Step 2: Navigate back natively in browser history
    if (typeof window !== 'undefined' && window.history) {
      window.history.back();
    }
  };

  // Register hardware back button listeners (Capacitor, Cordova, Android WebView, Browser PopState)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Initial history state seeding so the first page load has a valid state object
    try {
      const currentUrl = new URL(window.location.href);
      const urlTab = currentUrl.searchParams.get('tab') || 'dashboard';
      window.history.replaceState({ isApp: true, tab: urlTab }, '', currentUrl.toString());
    } catch {}

    const onPopState = (e: PopStateEvent) => {
      // Step 1: If any modal or overlay is open, close only that modal and counteract history pop!
      const modalClosed = closeTopModalRef.current();
      if (modalClosed) {
        try {
          window.history.pushState({ isApp: true, tab: activeTabRef.current }, '', `?tab=${activeTabRef.current}`);
        } catch {}
        return;
      }

      // Step 2: Handle back/forward navigation of tabs
      const state = e.state;
      if (state && state.isApp && state.tab) {
        if (state.tab !== activeTabRef.current) {
          isPopStateRef.current = true;
          setActiveTab(state.tab);
        }
      } else {
        // Pop state has no app state, or we went back past the app's first state
        if (activeTabRef.current !== 'dashboard') {
          isPopStateRef.current = true;
          setActiveTab('dashboard');
          try {
            window.history.pushState({ isApp: true, tab: 'dashboard' }, '', '?tab=dashboard');
          } catch {}
        } else {
          // Already on dashboard, minimize or exit
          minimizeAppToBackground();
        }
      }
    };

    const onCordovaBackButton = (e: Event) => {
      e.preventDefault();
      handleHardwareBack();
    };

    window.addEventListener('popstate', onPopState);
    document.addEventListener('backbutton', onCordovaBackButton, false);

    // Capacitor App backButton plugin support
    const cap = (window as any).Capacitor;
    let capacitorListenerRemove: (() => void) | null = null;
    if (cap?.Plugins?.App?.addListener) {
      try {
        const listenerPromise = cap.Plugins.App.addListener('backButton', () => {
          handleHardwareBack();
        });
        if (listenerPromise?.then) {
          listenerPromise.then((handle: any) => {
            if (handle?.remove) {
              capacitorListenerRemove = () => handle.remove();
            }
          });
        }
      } catch (err) {
        console.warn('Capacitor backButton listener registration error:', err);
      }
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('backbutton', onCordovaBackButton);
      if (capacitorListenerRemove) {
        capacitorListenerRemove();
      }
    };
  }, []);

  // --- Licensing & Activation Handlers ---
  const performSilentDeactivation = async () => {
    try {
      deactivateLicenseInVault();
      const existing = await db.settings.where('key').equals('activationDetails').first();
      if (existing && existing.id) {
        await db.settings.delete(existing.id);
      }
      setActivationDetails(null);
      setIsActivated(false);
      setActivationDaysLeft(null);
      showNotification('تنبيه: تم إلغاء أو تجميد هذا الترخيص سحابياً من قبل المالك 🔒', 'error');
    } catch (err) {
      console.error("Failed to perform silent deactivation:", err);
    }
  };

  const handleActivateApp = async (keyToUse?: string, isCloud: boolean = false) => {
    const key = (keyToUse || activationKeyInput || '').trim();
    if (!key) {
      setActivationError('الرجاء إدخال مفتاح التفعيل أو كود مساحة العمل');
      return;
    }

    // Smart Auto-Detection: Workspace Code (WS-XXXXXX) opens employee/branch login directly
    if (isWorkspaceCodeFormat(key)) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setActivationError('يرجى الاتصال بالإنترنت للتحقق من كود مساحة العمل وربط حساب الموظف.');
        return;
      }
      setIsResolvingWorkspaceCode(true);
      setActivationError('');
      try {
        const preview = await resolveWorkspaceByCode(key);
        setWorkspaceCodeInput(preview.workspaceCode);
        setVerifiedWorkspacePreview(preview);
        setJoinWorkspaceError('');
        setShowEmployeeWorkspaceLoginModal(true);
        showNotification(`تم التعرف على مساحة عمل «${preview.storeName}» ✅ أدخل بيانات الموظف للمتابعة`, 'success');
      } catch (err: any) {
        const msg = err?.message || 'كود مساحة العمل غير صالح أو منتهي الصلاحية.';
        setActivationError(msg);
        showNotification(msg, 'error');
      } finally {
        setIsResolvingWorkspaceCode(false);
      }
      return;
    }

    const res = activateLicenseInVault(key, isCloud || !!cloudRequest);
    if (!res.success || !res.details) {
      setActivationError(res.error || 'مفتاح التفعيل غير صحيح أو غير متوافق مع معرف جهازك!');
      return;
    }

    const details = res.details;

    // Mirror to Dexie db.settings
    try {
      const existing = await db.settings.where('key').equals('activationDetails').first();
      if (existing && existing.id) {
        await db.settings.update(existing.id, { value: details });
      } else {
        await db.settings.add({ key: 'activationDetails', value: details });
      }
    } catch (_) {}

    setActivationDetails(details);
    setIsActivated(true);
    setActivationError('');
    setActivationKeyInput('');
    showNotification('تم تفعيل البرنامج بنجاح وتثبيت الترخيص على جهازك! شكراً لاشتراككم.', 'success');
  };

  useEffect(() => {
    if (cloudRequest) {
      if (!storeName && cloudRequest.storeName) {
        setStoreName(cloudRequest.storeName);
        if (typeof localStorage !== 'undefined') localStorage.setItem('cache_clientStoreName', cloudRequest.storeName);
      }
      if (!storePhone && cloudRequest.phone) {
        setStorePhone(cloudRequest.phone);
        if (typeof localStorage !== 'undefined') localStorage.setItem('cache_clientPhone', cloudRequest.phone);
      }
    }
  }, [cloudRequest]);

  const handleRequestCloudActivation = async (customDuration?: number, forcedRenewal?: boolean) => {
    if (!deviceID) {
      showNotification('جاري تهيئة معرف الجهاز، أعد المحاولة بعد لحظة.', 'error');
      return;
    }
    if (!storeName.trim()) {
      showNotification('يرجى إدخال اسم المتجر أولاً!', 'error');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showNotification('أنت غير متصل بالإنترنت حالياً. اتصل بالإنترنت لإرسال الطلب السحابي.', 'error');
      return;
    }

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('cache_clientStoreName', storeName);
        localStorage.setItem('cache_clientPhone', storePhone);
      }
    } catch (e) {
      console.warn("Failed to persist store details locally:", e);
    }

    const durationToUse = customDuration || requestedRenewalDuration || 365;
    const isRenewalReq = forcedRenewal || isActivated || Boolean(cloudRequest);
    const reqType = isRenewalReq ? 'renewal' : 'initial';
    
    setIsSubmittingRequest(true);
    try {
      const submitted = await submitActivationRequest(deviceID, storeName, storePhone, reqType, durationToUse);
      setCloudRequest(submitted);
      showNotification(
        reqType === 'renewal'
          ? 'تم إرسال طلب تجديد وتمديد الاشتراك إلى المدير بنجاح!'
          : 'تم إرسال طلب التفعيل الرقمي بنجاح وهو قيد المراجعة الآن!',
        'success'
      );
    } catch (e: any) {
      console.error(e);
      const code = e?.code || '';
      const msg = code === 'permission-denied'
        ? 'تم رفض إرسال الطلب من قاعدة البيانات (صلاحيات غير كافية). حاول مجدداً بعد لحظات.'
        : 'حدث خطأ أثناء إرسال الطلب، يرجى التحقق من اتصالك بالإنترنت والمحاولة مجدداً';
      showNotification(msg, 'error');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const hashPIN = async (pin: string): Promise<string> => {
    return hashSecretSalted(pin);
  };

  const isSHA256 = (str: string): boolean => {
    return typeof str === 'string' && (
      str.startsWith('pbkdf2:') ||
      /^[a-f0-9]{16,64}:[a-f0-9]{64}$/i.test(str) ||
      /^[a-f0-9]{64}$/i.test(str)
    );
  };

  const verifyPinMatches = async (input: string, storedHashOrPlain: string): Promise<boolean> => {
    return verifySaltedSecret(input, storedHashOrPlain);
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const handleOpenOwnerPortal = () => {
    if (!isSuperOwnerUser) {
      showNotification('هذه اللوحة محصورة بحساب مالك النظام المعتمد عبر Google وقاعدة البيانات.', 'error');
      return;
    }
    setShowOwnerModal(true);
  };

  const handleGoogleSignIn = async () => {
    setGoogleAuthError('');
    setIsProcessingGoogleAuth(true);
    try {
      const { user, isOwner, resolvedEmail } = await signInWithGoogle();
      const effectiveEmail = resolvedEmail || extractUserEmail(user);
      const confirmedOwner = Boolean(isOwner || isSuperOwner(user) || isSuperOwner(effectiveEmail));
      setAuthenticatedUser(user);
      setAuthenticatedEmail(effectiveEmail);
      setIsSuperOwnerLoggedIn(confirmedOwner);
      setGoogleAuthError('');
      if (confirmedOwner) {
        if (deviceID) {
          const lifetimeKey = generateLicenseKey(deviceID, 9999);
          const actRes = activateLicenseInVault(lifetimeKey, true);
          if (actRes.success && actRes.details) {
            setIsActivated(true);
            setActivationDetails(actRes.details);
          }
        }
        setIsActivated(true);
        showNotification('👑 أهلاً بك مالك النظام! تم التحقق من حسابك وتفعيل النظام وفتح لوحة الإدارة السحابية...', 'success');
        setShowOwnerModal(true);
      } else {
        setIsInTrial(true);
        setTrialDaysLeft(7);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('cache_isInTrial', 'true');
          localStorage.setItem('cache_trialDaysLeft', '7');
        }
        showNotification(`☁️ تم ربط حساب Google بنجاح: ${effectiveEmail || user.displayName || 'مستخدم Google'} وتم فتح البرنامج`, 'success');
        if (activationDetails?.licenseKey) {
          const vAlloc = await db.stockAllocations?.toArray().catch(() => []);
          const meta = await publishPrimaryWorkspaceToCloud({
            deviceID,
            licenseKey: activationDetails.licenseKey,
            subscriptionExpiresAt: activationDetails.expiresAt,
            storeName,
            ownerUid: user.uid,
            ownerEmail: effectiveEmail || '',
            ownerDisplayName: user.displayName || '',
            cashBoxes: allCashBoxes,
            appUsers: allAppUsers,
            products,
            customers,
            stockAllocations: vAlloc || []
          }).catch(() => null);
          if (meta) {
            setWorkspaceMeta(meta);
            showNotification(`☁️ تم نشر مساحة عمل المتجر (${meta.workspaceCode}) على السحابة بنجاح!`, 'success');
          }
        }
      }
    } catch (err: any) {
      const errMessage = err?.message || 'تعذر تسجيل الدخول عبر Google، تأكد من الاتصال بالإنترنت.';
      setGoogleAuthError(errMessage);
      showNotification(errMessage, 'error');
    } finally {
      setIsProcessingGoogleAuth(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogle();
    setAuthenticatedUser(null);
    setAuthenticatedEmail('');
    setOwnerSessionToken('');
    setIsSuperOwnerLoggedIn(false);
    showNotification('تم تسجيل الخروج من حساب Google بنجاح.', 'success');
  };

  const handleLockScreenActivateKey = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const key = lockActivationKey.trim();
    if (!key) {
      showNotification('يرجى إدخال مفتاح الترخيص أو كود مساحة العمل!', 'error');
      return;
    }

    // Smart Auto-Detection on Lock Screen: WS-XXXXXX switches directly to verified employee login panel
    if (isWorkspaceCodeFormat(key)) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        showNotification('يرجى الاتصال بالإنترنت للتحقق من كود مساحة العمل.', 'error');
        return;
      }
      setIsResolvingWorkspaceCode(true);
      try {
        const preview = await resolveWorkspaceByCode(key);
        setWorkspaceCodeInput(preview.workspaceCode);
        setVerifiedWorkspacePreview(preview);
        setJoinWorkspaceError('');
        setLockActivationKey('');
        setShowLockKeyInput(false);
        setShowWorkspaceJoinPanel(true);
        showNotification(`تم التعرف على مساحة عمل «${preview.storeName}» ✅ أدخل اسم المستخدم وكلمة المرور`, 'success');
      } catch (err: any) {
        showNotification(err?.message || 'كود مساحة العمل غير موجود أو منتهي الصلاحية.', 'error');
      } finally {
        setIsResolvingWorkspaceCode(false);
      }
      return;
    }

    const res = activateLicenseInVault(key, false);
    if (!res.success || !res.details) {
      showNotification(res.error || 'مفتاح التفعيل غير صحيح أو غير متوافق مع معرف جهازك!', 'error');
      return;
    }
    const details = res.details;
    try {
      const existing = await db.settings.where('key').equals('activationDetails').first();
      if (existing && existing.id) {
        await db.settings.update(existing.id, { value: details });
      } else {
        await db.settings.add({ key: 'activationDetails', value: details });
      }
    } catch (_) {}
    setActivationDetails(details);
    setIsActivated(true);
    setLockActivationKey('');
    setShowLockKeyInput(false);
    showNotification('🎉 تم تفعيل البرنامج بنجاح وتثبيت الترخيص على جهازك! أهلاً بك.', 'success');
  };

  const handleOwnerPasscodeSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setOwnerPasscodeError('');
    const code = ownerPasscodeInput.trim();
    const verification = await verifyOwnerMasterPasscodeServer(code);
    if (!verification.ok) {
      setOwnerPasscodeError(verification.message || 'رمز المرور الخاص بالمالك غير صحيح! يرجى التأكد والمحاولة مجدداً.');
      return;
    }
    const res = activateOwnerLifetime(deviceID);
    if (res.success && res.details) {
      try {
        const existing = await db.settings.where('key').equals('activationDetails').first();
        if (existing && existing.id) {
          await db.settings.update(existing.id, { value: res.details });
        } else {
          await db.settings.add({ key: 'activationDetails', value: res.details });
        }
      } catch (_) {}
      setActivationDetails(res.details);
      setIsActivated(true);
      if (verification.ownerToken) {
        setOwnerSessionToken(verification.ownerToken);
      }
      setIsSuperOwnerLoggedIn(true);
      setShowOwnerPasscodeModal(false);
      setOwnerPasscodeInput('');
      showNotification('👑 تم التحقق من المالك وتفعيل هذا الجهاز بنجاح وفتح كافة الصلاحيات.', 'success');
      setShowOwnerModal(true);
    } else {
      setOwnerPasscodeError('تعذر تفعيل الترخيص في الخزينة.');
    }
  };

  const handleResetFreeTrial = () => {
    const res = resetTrialPeriod();
    if (res.success) {
      setIsInTrial(true);
      setTrialDaysLeft(7);
      showNotification('🚀 تم بدء فترة تجريبية مجانية جديدة لمدة 7 أيام! مرحباً بك في البرنامج.', 'success');
    } else {
      showNotification(
        res.reason === 'trial_expired'
          ? 'انتهت الفترة التجريبية المجانية على هذا الجهاز — يرجى التفعيل أو تسجيل الدخول بحساب Google.'
          : 'تم استنفاد الفترة التجريبية المجانية بالفعل على هذا الجهاز.',
        'error'
      );
    }
  };

  const syncWorkspaceSilentlyIfConnected = async () => {
    if (!workspaceMeta || !authenticatedUser || !activationDetails?.licenseKey) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const [boxes, users, allocs] = await Promise.all([
        db.cashBoxes.toArray(),
        db.appUsers.toArray(),
        db.stockAllocations?.toArray() ?? Promise.resolve([])
      ]);
      const meta = await publishPrimaryWorkspaceToCloud({
        deviceID,
        licenseKey: activationDetails.licenseKey,
        subscriptionExpiresAt: activationDetails.expiresAt,
        storeName,
        ownerUid: authenticatedUser.uid,
        ownerEmail: extractUserEmail(authenticatedUser, authenticatedEmail) || '',
        ownerDisplayName: authenticatedUser.displayName || '',
        cashBoxes: boxes,
        appUsers: users,
        products,
        customers,
        stockAllocations: allocs
      });
      setWorkspaceMeta(meta);
    } catch (err) {
      console.warn('Background workspace sync skipped:', err);
    }
  };

  const handleToggleLinkedDeviceBlock = async (targetDeviceId: string, block: boolean) => {
    if (!workspaceMeta?.workspaceId) return;
    try {
      await setLinkedDeviceBlocked(workspaceMeta.workspaceId, targetDeviceId, block);
      showNotification(
        block ? 'تم تجميد وإيقاف صلاحية الجهاز سحابياً 🔒' : 'تم إعادة تفعيل صلاحية الجهاز بنجاح ✅',
        'success'
      );
    } catch (err: any) {
      showNotification(err?.message || 'تعذر تحديث حالة الجهاز سحابياً', 'error');
    }
  };

  const handleRemoveLinkedDeviceEntry = async (targetDeviceId: string) => {
    if (!workspaceMeta?.workspaceId) return;
    try {
      await removeLinkedDevice(workspaceMeta.workspaceId, targetDeviceId);
      showNotification('تم إزالة الجهاز من سجل المساحة بنجاح', 'success');
    } catch (err: any) {
      showNotification(err?.message || 'تعذر حذف سجل الجهاز', 'error');
    }
  };

  const handleSyncWorkspaceNow = async () => {
    if (!authenticatedUser) {
      await handleGoogleSignIn();
      return;
    }
    if (!activationDetails?.licenseKey) {
      showNotification('يجب تفعيل الجهاز بترخيص ساري لإنشاء ومزامنة مساحة العمل الرئيسية.', 'error');
      return;
    }
    setIsSyncingWorkspace(true);
    try {
      const [allocs, vouchersList, stockTrList] = await Promise.all([
        db.stockAllocations?.toArray() ?? Promise.resolve([]),
        db.vouchers?.toArray() ?? Promise.resolve([]),
        db.stockTransfers?.toArray() ?? Promise.resolve([])
      ]);
      const meta = await publishPrimaryWorkspaceToCloud({
        deviceID,
        licenseKey: activationDetails.licenseKey,
        subscriptionExpiresAt: activationDetails.expiresAt,
        storeName,
        ownerUid: authenticatedUser.uid,
        ownerEmail: extractUserEmail(authenticatedUser, authenticatedEmail) || '',
        ownerDisplayName: authenticatedUser.displayName || '',
        cashBoxes: allCashBoxes,
        appUsers: allAppUsers,
        products,
        customers,
        stockAllocations: allocs,
        vouchers: vouchersList,
        cashBoxTransfers: allCashBoxTransfers,
        stockTransfers: stockTrList
      });
      await syncPendingWorkspaceQueue();
      await pullAndReconcileWorkspaceFromCloud(meta.workspaceId, { isPrimaryOwner: true });
      setWorkspaceMeta(meta);
      showNotification(`☁️ تمت مزامنة مساحة العمل (${meta.workspaceCode}) وفريق العمل بنجاح!`, 'success');
    } catch (err: any) {
      showNotification(err?.message || 'حدث خطأ أثناء مزامنة مساحة العمل السحابية', 'error');
    } finally {
      setIsSyncingWorkspace(false);
    }
  };

  const handleJoinWorkspace = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setJoinWorkspaceError('');
    if (!workspaceCodeInput.trim() || !subUsernameInput.trim() || !subPasswordInput.trim()) {
      setJoinWorkspaceError('يرجى إدخال رمز مساحة العمل واسم المستخدم وكلمة المرور');
      return;
    }
    setIsJoiningWorkspace(true);
    try {
      const { entitlement, localUser } = await joinWorkspaceAsSubUser({
        workspaceCode: workspaceCodeInput.trim(),
        username: subUsernameInput.trim(),
        password: subPasswordInput.trim()
      });
      setWorkspaceEntitlement(entitlement);
      setIsActivated(true);
      if (entitlement.storeName) {
        await updateStoreName(entitlement.storeName);
      }
      setSessionActiveUser(localUser);
      if (localUser.assigned_cash_box_id != null) {
        setSelectedCashBoxId(localUser.assigned_cash_box_id);
      }
      setIsAppLocked(false);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('session_app_unlocked', 'true');
      }
      setShowWorkspaceJoinPanel(false);
      setShowEmployeeWorkspaceLoginModal(false);
      setVerifiedWorkspacePreview(null);
      setActivationKeyInput('');
      setSubPasswordInput('');
      showNotification(`🚀 تم الربط بنجاح بمساحة عمل "${entitlement.storeName}" كـ ${localUser.name}!`, 'success');
    } catch (err: any) {
      setJoinWorkspaceError(err?.message || 'تعذر الارتباط بمساحة العمل، تأكد من البيانات والإنترنت.');
    } finally {
      setIsJoiningWorkspace(false);
    }
  };

  const handleDisconnectWorkspace = async () => {
    setConfirmAction({
      title: 'إيقاف وفصل التخزين السحابي وإعادة الضبط',
      message: 'هل تريد إيقاف وفصل الارتباط السحابي بمساحة العمل وإعادة ضبط إعدادات المزامنة؟ سيعود التطبيق للوضع المحلي المستقل مع الاحتفاظ بكافة بياناتك المحلية بأمان.',
      onConfirm: async () => {
        try {
          await clearWorkspaceEntitlement();
          setWorkspaceEntitlement(null);
          setWorkspaceMeta(null);
          setSessionActiveUser(null);
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('__SYS_PRIMARY_WORKSPACE_META__');
            localStorage.removeItem('__WS_PENDING_SYNC_QUEUE__');
            localStorage.removeItem('__WS_APPLIED_LEDGER_IDS__');
          }
          const vault = await initializeLicensingVault();
          setIsActivated(vault.isActivated);
          setActivationDaysLeft(vault.activationDaysLeft);
          showNotification('تم إيقاف وفصل التخزين السحابي وإعادة ضبط النظام بنجاح ☁️', 'success');
        } catch (err) {
          console.error("Disconnect workspace error:", err);
          showNotification('حدث خطأ أثناء فصل التخزين السحابي', 'error');
        }
        setConfirmAction(null);
      }
    });
  };

  const handleDeactivateApp = async () => {
    setConfirmAction({
      title: 'إلغاء تفعيل الترخيص',
      message: '⚠️ تنبيه هام: هل أنت متأكد من إلغاء تفعيل هذا الترخيص ومساحة العمل المرتبطة؟ سيتم إخراجك للنسخة التجريبية.',
      onConfirm: async () => {
        try {
          deactivateLicenseInVault();
          await clearWorkspaceEntitlement();
          setWorkspaceEntitlement(null);
          setWorkspaceMeta(null);
          const existing = await db.settings.where('key').equals('activationDetails').first();
          if (existing && existing.id) {
            await db.settings.delete(existing.id);
          }
          setActivationDetails(null);
          setIsActivated(false);
          setActivationDaysLeft(null);
          showNotification('تم إلغاء تفعيل الترخيص ومساحة العمل بنجاح', 'success');
        } catch (err) {
          console.error("Failed to deactivate license:", err);
          showNotification('حدث خطأ أثناء إلغاء التفعيل', 'error');
        }
        setConfirmAction(null);
      }
    });
  };

  const handleDeleteCloudWorkspace = async () => {
    const wsId = workspaceMeta?.workspaceId || workspaceEntitlement?.workspaceId;
    const wsCode = workspaceMeta?.workspaceCode || workspaceEntitlement?.workspaceCode;

    setConfirmAction({
      title: 'حذف وتصفية التخزين السحابي نهائياً',
      message: '⚠️ تحذير خطير: هل أنت متأكد من حذف وتصفية التخزين السحابي المرتبط بهذا الحساب نهائياً من الخادم؟ سيؤدي ذلك لمسح مساحة العمل السحابية ومجلد الفروع والبدء من جديد.',
      onConfirm: async () => {
        try {
          if (wsId) {
            const { deleteCloudWorkspace } = await import('./services/workspaceCloud');
            await deleteCloudWorkspace(wsId, wsCode);
          }
          await clearWorkspaceEntitlement();
          setWorkspaceEntitlement(null);
          setWorkspaceMeta(null);
          setAuthenticatedUser(null);
          setSessionActiveUser(null);
          deactivateLicenseInVault();
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('__SYS_PRIMARY_WORKSPACE_META__');
            localStorage.removeItem('__WS_PENDING_SYNC_QUEUE__');
            localStorage.removeItem('__WS_APPLIED_LEDGER_IDS__');
          }
          const vault = await initializeLicensingVault();
          setIsActivated(vault.isActivated);
          setActivationDaysLeft(vault.activationDaysLeft);
          showNotification('تم حذف وتصفية التخزين السحابي وإعادة ضبط النظام بنجاح 🗑️✨', 'success');
        } catch (err: any) {
          console.error('Delete cloud workspace error:', err);
          showNotification(err?.message || 'حدث خطأ أثناء حذف التخزين السحابي', 'error');
        }
        setConfirmAction(null);
      }
    });
  };

  const handleApproveCloudRequest = async (req: ActivationRequest, duration: number) => {
    setProcessingCloudRequestId(req.deviceId);
    try {
      const key = generateLicenseKey(req.deviceId, duration);
      await approveRequestInCloud(req.deviceId, duration, key);
      showNotification(`تمت الموافقة وتوليد الترخيص لـ ${req.storeName || req.deviceId} بنجاح!`, 'success');
      await handleRefreshCloudRequests().catch(() => {});
    } catch (e: any) {
      console.error(e);
      const msg = e?.code === 'permission-denied'
        ? 'تم رفض العملية: تأكد من تسجيل الدخول بحساب المالك المعتمد.'
        : (e?.message || 'حدث خطأ أثناء الموافقة على الطلب في السحابة');
      showNotification(msg, 'error');
    } finally {
      setProcessingCloudRequestId(null);
    }
  };

  const handleRejectCloudRequest = (deviceId: string, storeName: string) => {
    setRejectingDevice({ deviceId, storeName });
    setRejectReasonText('انتهت صلاحية الاشتراك والمشغل لم يقم بالتجديد.');
  };

  const confirmRejectCloudRequest = async () => {
    if (!rejectingDevice) return;
    const target = rejectingDevice;
    setProcessingCloudRequestId(target.deviceId);
    try {
      await rejectRequestInCloud(target.deviceId, rejectReasonText || 'تم إلغاء تفعيل الترخيص من قبل الإدارة لسبب غير محدد');
      showNotification(`تم تجميد وإلغاء ترخيص ${target.storeName || target.deviceId} بنجاح`, 'success');
      setRejectingDevice(null);
      setRejectReasonText('');
      await handleRefreshCloudRequests().catch(() => {});
    } catch (e: any) {
      console.error(e);
      showNotification(e?.message || 'حدث خطأ أثناء إلغاء أو رفض الطلب', 'error');
    } finally {
      setProcessingCloudRequestId(null);
    }
  };

  const handleDeleteCloudRequest = async (deviceId: string) => {
    setConfirmAction({
      title: 'حذف طلب تفعيل من السحابة',
      message: 'هل أنت متأكد من حذف هذا الطلب بالكامل من السحابة؟ لا يمكن التراجع عن هذا الإجراء.',
      onConfirm: async () => {
        setProcessingCloudRequestId(deviceId);
        try {
          await deleteRequestFromCloud(deviceId);
          if (deviceId === deviceID) {
            setCloudRequest(null);
          }
          showNotification('تم حذف طلب التفعيل من السحابة', 'success');
          if (isSuperOwnerUser) {
            await handleRefreshCloudRequests().catch(() => {});
          }
        } catch (e: any) {
          console.error(e);
          showNotification(e?.message || 'حدث خطأ أثناء حذف الطلب', 'error');
        } finally {
          setProcessingCloudRequestId(null);
        }
        setConfirmAction(null);
      }
    });
  };

  const applyCurrencyRounding = (price: number): number => {
    if (roundingFactor && roundingFactor > 0) {
      return Math.round(price / roundingFactor) * roundingFactor;
    }
    return Number(price.toFixed(2));
  };

  const formatPrice = (price: number) => {
    const val = typeof price === 'number' && !isNaN(price) ? price : 0;
    const roundedPrice = applyCurrencyRounding(val);
    return `${roundedPrice.toLocaleString('en-US')} ${currency}`;
  };

  const formatDateTimeWithDay = (dateInput: string | Date | number | undefined | null) => {
    if (!dateInput) return '';
    const dateObj = new Date(dateInput);
    if (isNaN(dateObj.getTime())) return '';
    
    const daysOfWeek = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const dayName = daysOfWeek[dateObj.getDay()];
    
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const year = dateObj.getFullYear();
    
    let hours = dateObj.getHours();
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'م' : 'ص';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const formattedTime = `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
    
    return `${dayName}، ${year}/${month}/${day} - ${formattedTime}`;
  };

  const formatDateWithDay = (dateInput: string | Date | number | undefined | null) => {
    if (!dateInput) return '';
    const dateObj = new Date(dateInput);
    if (isNaN(dateObj.getTime())) return '';
    
    const daysOfWeek = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const dayName = daysOfWeek[dateObj.getDay()];
    
    const day = String(dateObj.getDate()).padStart(2, '0');
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const year = dateObj.getFullYear();
    
    return `${dayName}، ${year}/${month}/${day}`;
  };

  const getProductBadgeStyles = (name: string) => {
    const colors = [
      { bg: 'bg-indigo-50/70 text-indigo-700 border-indigo-100', dot: 'bg-indigo-500' },
      { bg: 'bg-emerald-50/70 text-emerald-700 border-emerald-100', dot: 'bg-emerald-500' },
      { bg: 'bg-blue-50/70 text-blue-700 border-blue-100', dot: 'bg-blue-500' },
      { bg: 'bg-amber-50/70 text-amber-700 border-amber-100', dot: 'bg-amber-500' },
      { bg: 'bg-rose-50/70 text-rose-700 border-rose-100', dot: 'bg-rose-500' },
      { bg: 'bg-purple-50/70 text-purple-700 border-purple-100', dot: 'bg-purple-500' },
      { bg: 'bg-teal-50/70 text-teal-700 border-teal-100', dot: 'bg-teal-500' },
      { bg: 'bg-cyan-50/70 text-cyan-700 border-cyan-100', dot: 'bg-cyan-500' },
      { bg: 'bg-orange-50/70 text-orange-700 border-orange-100', dot: 'bg-orange-500' },
      { bg: 'bg-violet-50/70 text-violet-700 border-violet-100', dot: 'bg-violet-500' },
      { bg: 'bg-pink-50/70 text-pink-700 border-pink-100', dot: 'bg-pink-500' },
    ];
    
    if (!name) return colors[0];
    
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  const customerStats = React.useMemo(() => {
    if (!showCustomerDetails) return { totalPurchased: 0, totalPaid: 0 };
    // Total purchases: sum of sales + standalone debt adjustments (type === 'purchase')
    const salesTotal = customerHistory.sales.reduce((sum, s) => sum + (Number(s.total_amount) || 0), 0);
    const manualDebtIncreases = customerHistory.debts
      .filter(d => !d.sale_id && d.type === 'purchase')
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const totalPurchased = salesTotal + manualDebtIncreases;

    // Total payments: standalone debt payments + capped sale payments (excess > total_amount is already counted in directPayments/debts)
    const directPayments = customerHistory.debts
      .filter(d => (!d.sale_id && d.type === 'payment') || (d.sale_id && d.type === 'payment'))
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const salesPaid = customerHistory.sales.reduce((sum, s) => sum + getSaleCheckoutCashPaid(s), 0);
    const totalPaid = directPayments + salesPaid;

    return { totalPurchased, totalPaid };
  }, [customerHistory, showCustomerDetails]);

  const ledgerEntries = React.useMemo(() => {
    const entries = [
      ...customerHistory.sales.map(s => ({ ...s, entryType: 'sale' })),
      ...customerHistory.debts.filter(d => !d.sale_id).map(d => ({ ...d, entryType: 'debt_entry' }))
    ];
    return entries.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [customerHistory]);

  useEffect(() => {
    const init = async () => {
      await seedDatabase();
      await ensureDefaultMainCashBox();
    };
    init();
  }, []); // Empty dependency array ensures this runs only once on mount

  const categories: string[] = React.useMemo(() => {
    const rawCategories = Array.from(new Set(products.map(p => p.category).filter(Boolean) as string[]));
    const filtered = rawCategories.filter(cat => cat !== 'الكل');
    return ['الكل', ...filtered];
  }, [products]);

  const categoryIcons: Record<string, React.ReactNode> = {
    'الكل': <Package className="w-4 h-4" />,
    'مواد غذائية': <ShoppingCart className="w-4 h-4" />,
    'زيوت': <Droplet className="w-4 h-4" />,
    'ألبان': <Milk className="w-4 h-4" />,
    'منظفات': <Sparkles className="w-4 h-4" />,
    'مشروبات': <Coffee className="w-4 h-4" />,
    'خضروات': <Leaf className="w-4 h-4" />,
    'فواكه': <Apple className="w-4 h-4" />,
    'لحوم': <Beef className="w-4 h-4" />,
    'خبز': <Croissant className="w-4 h-4" />,
  };

  const categoryCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach(p => {
      const cat = p.category || 'عام';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    // For 'الكل', count all products
    counts['الكل'] = products.length;
    return counts;
  }, [products]);

  const fetchProductHistory = async (product: Product) => {
    const history = await db.inventoryLogs
      .where('product_id')
      .equals(product.id!)
      .reverse()
      .limit(50)
      .toArray();
    setProductHistory(history);
    setShowProductDetails(product);
  };

  const fetchCustomerHistory = async (customer: Customer) => {
    const customerSales = await db.sales
      .where('customer_id')
      .equals(customer.id!)
      .reverse()
      .toArray();
    
    const saleIds = customerSales.map(s => s.id!).filter(Boolean);
    const allItems = saleIds.length > 0
      ? await db.saleItems.where('sale_id').anyOf(saleIds).toArray()
      : [];

    const productIds = Array.from(new Set(allItems.map(si => si.product_id).filter(Boolean)));
    const relevantProducts = productIds.length > 0
      ? await db.products.where('id').anyOf(productIds).toArray()
      : [];
    const productMap = new Map(relevantProducts.map(p => [p.id, p]));

    const itemsBySaleId = new Map<number, any[]>();
    allItems.forEach(si => {
      const list = itemsBySaleId.get(si.sale_id) || [];
      list.push(si);
      itemsBySaleId.set(si.sale_id, list);
    });

    const salesWithItems = customerSales.map(s => {
      const sItems = itemsBySaleId.get(s.id!) || [];
      return {
        ...s,
        items: JSON.stringify(sItems.map(si => ({
          name: productMap.get(si.product_id)?.name || 'منتج محذوف',
          quantity: si.quantity,
          price: si.price_at_sale,
          unit: productMap.get(si.product_id)?.unit || ''
        })))
      };
    });

    const debts = await db.debts
      .where('customer_id')
      .equals(customer.id!)
      .reverse()
      .toArray();

    setCustomerHistory({ sales: salesWithItems, debts });
    setShowCustomerDetails(customer);
  };

  /**
   * Allocates a customer's debt repayment FIFO across their unpaid credit sales
   * and releases the proportional pending supplier cost into supplier.balance.
   */
  const releaseSupplierDuesOnCustomerDebtReduction = async (
    customerId: number,
    prevCustomerBalance: number,
    reductionAmount: number
  ) => {
    const debtPaidAmount = Math.max(0, Math.min(Math.max(0, prevCustomerBalance), Math.max(0, reductionAmount)));
    if (debtPaidAmount <= 0) return;

    const custSales = await db.sales.where('customer_id').equals(customerId).toArray();
    const debtSales = custSales.filter(s => s.payment_type === 'debt' || (s.collected_amount !== undefined && s.collected_amount < s.total_amount));
    if (debtSales.length === 0) return;

    // Sort oldest-first for FIFO debt settlement
    const oldestFirst = [...debtSales].sort((a, b) => {
      const timeDiff = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      if (timeDiff !== 0) return timeDiff;
      return (a.id || 0) - (b.id || 0);
    });

    // Determine exact prior collected amount on any untracked legacy debt sales
    let trackedUncollected = 0;
    let untrackedMaxUnpaid = 0;
    oldestFirst.forEach(s => {
      const total = Math.max(0, Number(s.total_amount || 0));
      if (s.collected_amount !== undefined) {
        trackedUncollected += Math.max(0, total - Math.min(total, Math.max(0, Number(s.collected_amount || 0))));
      } else if (s.payment_type === 'debt') {
        const paidAtCheckout = Math.min(total, Math.max(0, Number(s.paid_amount || 0)));
        untrackedMaxUnpaid += Math.max(0, total - paidAtCheckout);
      }
    });

    const unpaidUntrackedBefore = Math.max(0, Math.max(0, prevCustomerBalance) - trackedUncollected);
    let alreadySettledUntrackedPool = Math.max(0, untrackedMaxUnpaid - unpaidUntrackedBefore);

    const beforeCollectedMap = new Map<number, number>();
    for (const s of oldestFirst) {
      if (s.id === undefined) continue;
      const total = Math.max(0, Number(s.total_amount || 0));
      if (s.collected_amount !== undefined) {
        beforeCollectedMap.set(s.id, Math.min(total, Math.max(0, Number(s.collected_amount || 0))));
      } else {
        const paidAtCheckout = Math.min(total, Math.max(0, Number(s.paid_amount || 0)));
        const maxUnpaid = Math.max(0, total - paidAtCheckout);
        const priorSettled = Math.min(maxUnpaid, alreadySettledUntrackedPool);
        alreadySettledUntrackedPool -= priorSettled;
        const baselineCollected = Math.min(total, paidAtCheckout + priorSettled);
        beforeCollectedMap.set(s.id, baselineCollected);
        // Normalize fully-settled legacy invoices so future scans stay clean
        if (baselineCollected >= total - 0.001) {
          await db.sales.update(s.id, {
            cash_basis_tracking: true,
            collected_amount: Number(total.toFixed(2))
          });
        }
      }
    }

    let remainingToAllocate = debtPaidAmount;
    const supplierDeltaMap = new Map<number, number>();

    for (const s of oldestFirst) {
      if (remainingToAllocate <= 0.0001) break;
      if (s.id === undefined) continue;
      const total = Math.max(0, Number(s.total_amount || 0));
      const beforeCollected = beforeCollectedMap.get(s.id) ?? 0;
      const uncollected = Math.max(0, total - beforeCollected);
      if (uncollected <= 0.0001) continue;

      const allocatedNow = Math.min(remainingToAllocate, uncollected);
      remainingToAllocate -= allocatedNow;

      const newCollected = Math.min(total, beforeCollected + allocatedNow);
      const prevRatio = total > 0 ? Math.min(1, beforeCollected / total) : 0;
      const newRatio = total > 0 ? Math.min(1, newCollected / total) : 1;
      const deltaRatio = Math.max(0, newRatio - prevRatio);

      if (deltaRatio > 0) {
        const items = await db.saleItems.where('sale_id').equals(s.id).toArray();
        for (const item of items) {
          const prod = await db.products.get(item.product_id);
          if (prod?.supplier_id) {
            const deltaCost = (prod.cost_price || 0) * item.quantity * deltaRatio;
            if (deltaCost > 0) {
              supplierDeltaMap.set(prod.supplier_id, (supplierDeltaMap.get(prod.supplier_id) || 0) + deltaCost);
            }
          }
        }
      }

      await db.sales.update(s.id, {
        cash_basis_tracking: true,
        collected_amount: Number(newCollected.toFixed(2))
      });
    }

    for (const [suppId, deltaCost] of supplierDeltaMap.entries()) {
      if (deltaCost > 0) {
        const supp = await db.suppliers.get(suppId);
        if (supp) {
          await db.suppliers.update(suppId, {
            balance: Number(((supp.balance || 0) + deltaCost).toFixed(2))
          });
        }
      }
    }
  };

  const handlePayment = async (data: any, resetForm: () => void) => {
    const { paymentAmount, paymentNotes, showReceiptVoucher } = data;
    if (!showPaymentModal || !showPaymentModal.id) return;
    const amount = Number(paymentAmount);

    const activeBoxState = enterpriseCashSummary.perBoxStates[effectiveOperationBoxId] ?? cashBoxState;
    const remitCheck = checkUserRemittanceCeilingStatus({
      user: activeUser,
      currentBoxBalance: activeBoxState.expectedCashInDrawerNow,
      newAmount: amount,
      cashBoxes: allCashBoxes,
    });
    if (!remitCheck.allowed) {
      showNotification(`تم تجاوز سقف التوريد المسموح للصندوق (${formatPrice(remitCheck.ceiling || 0)}). يرجى توريد أو تحويل المبالغ أولاً.`, 'error');
      return;
    }

    const nowIso = new Date().toISOString();
    const voucherNumber = `REC-${Date.now().toString().slice(-6)}`;

    try {
      let updatedCustomer: Customer | undefined;
      let prevBal = 0;
      let newBal = 0;

      // Update local DB & auto-register official linked AccountingVoucher (no double-counting via affects_cash_box_directly: false)
      await db.transaction('rw', [db.customers, db.debts, db.sales, db.saleItems, db.products, db.suppliers, db.vouchers], async () => {
        const targetCustomer = await db.customers.get(showPaymentModal.id!);
        if (targetCustomer) {
          prevBal = Number(targetCustomer.balance || 0);
          newBal = applyCurrencyRounding(prevBal - amount);
          await db.customers.update(showPaymentModal.id!, {
            balance: newBal
          });
          updatedCustomer = { ...targetCustomer, balance: newBal };

          // Transfer corresponding pending supplier dues into current supplier balance
          await releaseSupplierDuesOnCustomerDebtReduction(showPaymentModal.id!, prevBal, amount);
        }

        const paymentAutoNote = `[سداد وتخفيض مديونية]: الدين السابق: ${formatPrice(prevBal)} | المبلغ المسدد: ${formatPrice(amount)} -> إجمالي الدين المتبقي الجديد: ${formatPrice(newBal)}`;
        const fullPaymentNotes = paymentNotes.trim() ? `${paymentAutoNote} | ملاحظة: ${paymentNotes.trim()}` : paymentAutoNote;

        const debtId = await db.debts.add({
          customer_id: showPaymentModal.id!,
          amount: amount,
          type: 'payment',
          created_at: nowIso,
          previous_balance: prevBal,
          new_balance: newBal,
          notes: fullPaymentNotes,
          cash_box_id: effectiveOperationBoxId,
          user_id: activeUser?.id,
          user_name: activeUser?.name || 'المدير العام',
        });

        await db.vouchers.add({
          voucher_number: voucherNumber,
          voucher_type: 'receipt',
          target_type: 'customer',
          party_name: updatedCustomer?.name || showPaymentModal.name,
          party_id: showPaymentModal.id!,
          party_phone: updatedCustomer?.phone || showPaymentModal.phone || '',
          amount,
          cash_box_id: effectiveOperationBoxId,
          payment_method: 'cash',
          notes: fullPaymentNotes,
          user_id: activeUser?.id,
          user_name: activeUser?.name || 'المدير العام',
          approval_status: 'approved',
          approved_by: activeUser?.name || 'المدير العام',
          approved_at: nowIso,
          affects_cash_box_directly: false,
          source_table: 'debts',
          source_id: debtId as number,
          created_at: nowIso,
        });
      });

      const targetWsId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
      if (targetWsId) {
        enqueueWorkspaceSyncOperation({
          workspaceId: targetWsId,
          collectionName: 'vouchers',
          docId: voucherNumber,
          payload: {
            voucher_number: voucherNumber,
            voucher_type: 'receipt',
            target_type: 'customer',
            party_name: updatedCustomer?.name || showPaymentModal.name,
            amount,
            cash_box_id: effectiveOperationBoxId,
            user_id: activeUser?.id ?? null,
            user_name: activeUser?.name || 'المدير العام',
            approval_status: 'approved',
            created_at: nowIso
          }
        });
      }

      const oldBalance = showPaymentModal.balance;
      const isCleared = updatedCustomer && oldBalance > 0 && updatedCustomer.balance === 0;
      const isCreditIncreased = updatedCustomer && updatedCustomer.balance < 0;

      let notifMsg = 'تم تسجيل العملية وتحديث حساب الزبون بنجاح';
      if (isCleared) {
        notifMsg = 'تم تصفية رصيد الزبون بالكامل وتسوية الدين بنجاح!';
      } else if (isCreditIncreased) {
        if (oldBalance <= 0) {
          notifMsg = `تم إيداع الدفعة المقدمة بنجاح! الرصيد المتوفر حالياً للزبون: ${formatPrice(Math.abs(updatedCustomer.balance))}`;
        } else {
          notifMsg = `تم سداد كامل الدين وتسجيل رصيد إضافي مقدّم بقيمة: ${formatPrice(Math.abs(updatedCustomer.balance))}`;
        }
      } else {
        notifMsg = `تم استلام الدفعة بنجاح! المتبقي المستحق على الزبون: ${formatPrice(updatedCustomer?.balance || 0)}`;
      }
      showNotification(notifMsg, 'success');

      if (updatedCustomer) {
        if (showCustomerDetails && showCustomerDetails.id === updatedCustomer.id) {
          await fetchCustomerHistory(updatedCustomer);
        }

        // إتاحة طباعة سند قبض رسمي عند تفعيل الخيار الاختياري
        if (showReceiptVoucher) {
          setActiveVoucherData({
            type: 'receipt',
            voucherNumber,
            date: nowIso,
            partyName: showPaymentModal.name,
            partyPhone: showPaymentModal.phone || '',
            amount: amount,
            previousBalance: oldBalance,
            newBalance: updatedCustomer.balance,
            notes: paymentNotes?.trim() || 'سداد دفعة نقدية لحساب الزبون',
            paymentMethod: 'cash',
            categoryLabel: 'تحصيل من عميل',
            cashBoxName: allCashBoxes.find(b => b.id === effectiveOperationBoxId)?.name || 'الصندوق الرئيسي',
            createdBy: activeUser?.name || 'المدير العام',
            approvalStatus: 'approved',
            approvedBy: activeUser?.name || 'المدير العام'
          });
          setVoucherModalOpen(true);
        }
      }
    } catch (err) {
      console.error("Failed to process payment:", err);
      showNotification('خطأ في تسجيل الدفعة', 'error');
    }

    if (resetForm) resetForm();
    setShowPaymentModal(null);
  };

  const handleCustomerAdjustmentSubmit = async (data: any, resetForm: () => void) => {
    const { adjustmentType, adjustmentAmount, adjustmentNotes } = data;
    if (!showCustomerAdjustmentModal || !showCustomerAdjustmentModal.id) return;
    const amount = Number(adjustmentAmount) || 0;
    
    try {
      let updatedCustomer: Customer | undefined;
      let prevBal = 0;
      let newBal = 0;

      // Update local DB
      await db.transaction('rw', [db.customers, db.debts, db.sales, db.saleItems, db.products, db.suppliers], async () => {
        const targetCustomer = await db.customers.get(showCustomerAdjustmentModal.id!);
        if (targetCustomer) {
          prevBal = Number(targetCustomer.balance || 0);
          newBal = prevBal;
          if (adjustmentType === 'add_debt') {
             newBal = applyCurrencyRounding(prevBal + amount);
          } else if (adjustmentType === 'add_credit') {
             newBal = applyCurrencyRounding(prevBal - amount);
          }
          await db.customers.update(showCustomerAdjustmentModal.id!, {
            balance: newBal
          });
          updatedCustomer = { ...targetCustomer, balance: newBal };

          if (adjustmentType === 'add_credit' && amount > 0) {
            await releaseSupplierDuesOnCustomerDebtReduction(showCustomerAdjustmentModal.id!, prevBal, amount);
          }
        }

        const adjActionStr = adjustmentType === 'add_debt'
          ? `زيادة دين +${formatPrice(amount)}`
          : adjustmentType === 'add_credit'
          ? `تخفيض/إيداع -${formatPrice(amount)}`
          : 'ملاحظة إدارية فقط';

        const adjAutoNote = `[تسوية حساب العميل]: الدين السابق: ${formatPrice(prevBal)} | البيان: ${adjActionStr} -> إجمالي الدين الجديد: ${formatPrice(newBal)}`;
        const fullAdjNotes = adjustmentNotes.trim() ? `${adjAutoNote} | ملاحظات: ${adjustmentNotes.trim()}` : adjAutoNote;

        await db.debts.add({
          customer_id: showCustomerAdjustmentModal.id!,
          amount: adjustmentType === 'note' ? 0 : amount,
          type: adjustmentType === 'add_debt' ? 'purchase' : 'payment',
          created_at: new Date().toISOString(),
          previous_balance: prevBal,
          new_balance: newBal,
          notes: fullAdjNotes,
          cash_box_id: effectiveOperationBoxId,
          user_id: activeUser?.id,
          user_name: activeUser?.name || 'المدير العام',
        });
      });
      
      showNotification('تم حفظ التعديل بنجاح', 'success');
      
      if (updatedCustomer) {
        if (showCustomerDetails && showCustomerDetails.id === updatedCustomer.id) {
          await fetchCustomerHistory(updatedCustomer);
        }
      }
    } catch (err) {
      console.error("Failed to process adjustment:", err);
      showNotification('خطأ في حفظ التعديل', 'error');
    }

    if (resetForm) resetForm();
    setShowCustomerAdjustmentModal(null);
  };

  const handleSaveSettlement = async (data: any, resetForm: () => void) => {
    const { deliveredSettleAmount, settleNotes, openingFloat } = data;
    const delivered = Number(deliveredSettleAmount);
    const openingFloatVal = Math.max(0, Number(openingFloat) || 0);
    if (isNaN(delivered) || delivered < 0) {
      showNotification('الرجاء إدخال مبلغ مسلم صحيح لتسوية المبيعات', 'error');
      return;
    }
    
    try {
      if (!db.salesSettlements) {
        showNotification('قاعدة البيانات غير مهيأة بعد للتسويات', 'error');
        return;
      }
      const targetToSettle = settlementTargetState.activeOutstandingCash;
      const targetUnpaidWithdrawals = settlementTargetState.currentCycleUnpaidWithdrawalsTotal;
      const expectedPhysicalValue = Math.max(0, targetToSettle + openingFloatVal - targetUnpaidWithdrawals);
      await db.salesSettlements.add({
        total_sales: targetToSettle,
        delivered_amount: delivered,
        difference: roundMoney(delivered - expectedPhysicalValue), // الفارق الفعلي للجرد بالصندوق بعد احتساب العهدة الافتتاحية
        created_at: new Date().toISOString(),
        notes: settleNotes.trim() || undefined,
        cash_withdrawals: targetUnpaidWithdrawals,
        opening_float: openingFloatVal,
        cash_box_id: settlementTargetBoxId,
        user_id: activeUser?.id,
        user_name: activeUser?.name || 'المدير العام',
      });
      if (resetForm) resetForm();
      showNotification('تم حفظ تصفية المبيعات ومطابقة الصندوق بنجاح!');
      setShowSettleModal(false);
    } catch (err) {
      console.error('Failed to save settlement:', err);
      showNotification('خطأ في حفظ تصفية المبيعات', 'error');
    }
  };

  const handleDeleteSettlement = async (id: number) => {
    verifyAdminPermission('settlement', () => {
      setConfirmAction({
        title: 'حذف سجل تصفية',
        message: 'هل أنت متأكد من حذف سجل هذه التصفية؟ القيام بذلك سيعيد دمج المبيعات التي كانت ضمنها إلى دورة التصفية الحالية.',
        onConfirm: async () => {
          try {
            if (db.salesSettlements) {
              await db.salesSettlements.delete(id);
              showNotification('تم حذف سجل التصفية بنجاح وإعادة دمج العمليات');
            }
          } catch (err) {
            console.error('Failed to delete settlement:', err);
            showNotification('فشل حذف سجل التصفية', 'error');
          }
          setConfirmAction(null);
        }
      });
    }, '🗑️ حذف سجل تصفية المبيعات');
  };

  const handleSaveWithdrawal = async (data: any, resetForm: () => void) => {
    const { withdrawAmount, withdrawReason, withdrawByWhom } = data;
    const amount = Number(withdrawAmount);
    if (!withdrawAmount || isNaN(amount) || amount <= 0) {
      showNotification('الرجاء إدخال مبلغ سحب صحيح', 'error');
      return;
    }
    if (!withdrawReason.trim()) {
      showNotification('الرجاء إدخال سبب/بيان السحب', 'error');
      return;
    }
    try {
      if (!db.cashWithdrawals) {
        showNotification('قاعدة البيانات غير مهيأة بعد للمسحوبات', 'error');
        return;
      }
      await db.cashWithdrawals.add({
        amount,
        by_whom: withdrawByWhom.trim() || activeUser?.name || 'أمين الصندوق',
        reason: withdrawReason.trim(),
        created_at: new Date().toISOString(),
        is_repaid: false,
        cash_box_id: effectiveOperationBoxId,
        user_id: activeUser?.id,
        user_name: activeUser?.name || 'المدير العام',
      });
      if (resetForm) resetForm();
      showNotification('تم تسجيل مسحوبات الصندوق (السلفة/المنصرف الكاش) بنجاح!');
      setShowWithdrawModal(false);
                  setWithdrawByWhom('أمين الصندوق');
    } catch (err) {
      console.error('Failed to save withdrawal:', err);
      showNotification('فشل في تسجيل عملية السحب', 'error');
    }
  };

  // --- Multi-Cashbox & Enterprise User Management Handlers ---
  const handleCreateCashBox = async (payload: {
    name: string;
    code?: string;
    opening_balance: number;
    sales_ceiling?: number | null;
    remittance_ceiling?: number | null;
    require_approval_above?: number | null;
    notes?: string;
  }): Promise<boolean> => {
    const trimmed = payload.name.trim();
    if (!trimmed) {
      showNotification('يرجى إدخال اسم الصندوق', 'error');
      return false;
    }
    const duplicate = allCashBoxes.some((b) => b.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (duplicate) {
      showNotification('يوجد صندوق مسجل بهذا الاسم مسبقاً', 'error');
      return false;
    }
    try {
      await ensureDefaultMainCashBox();
      await db.cashBoxes.add({
        name: trimmed,
        code: payload.code?.trim() || undefined,
        box_type: 'sub',
        opening_balance: Math.max(0, Number(payload.opening_balance) || 0),
        sales_ceiling: payload.sales_ceiling ?? null,
        remittance_ceiling: payload.remittance_ceiling ?? null,
        require_approval_above: payload.require_approval_above ?? null,
        is_default: false,
        is_active: true,
        notes: payload.notes?.trim() || undefined,
        created_at: new Date().toISOString(),
      });
      showNotification(`تم إنشاء الصندوق الفرعي "${trimmed}" بنجاح`, 'success');
      return true;
    } catch (err) {
      console.error('Failed to create cash box:', err);
      showNotification('تعذر إنشاء الصندوق الجديد', 'error');
      return false;
    }
  };

  const handleUpdateCashBox = async (
    id: number,
    updates: Partial<Pick<CashBox, 'name' | 'code' | 'opening_balance' | 'sales_ceiling' | 'remittance_ceiling' | 'require_approval_above' | 'is_active' | 'notes'>>
  ): Promise<boolean> => {
    try {
      const existing = await db.cashBoxes.get(id);
      if (!existing) return false;
      if (existing.is_default && updates.is_active === false) {
        showNotification('لا يمكن تعطيل الصندوق الرئيسي الافتراضي للنظام', 'error');
        return false;
      }
      await db.cashBoxes.update(id, updates);
      showNotification('تم تحديث بيانات الصندوق بنجاح', 'success');
      return true;
    } catch (err) {
      console.error('Failed to update cash box:', err);
      showNotification('فشل في تحديث بيانات الصندوق', 'error');
      return false;
    }
  };

  const handleDeleteCashBox = async (id: number): Promise<boolean> => {
    try {
      const box = await db.cashBoxes.get(id);
      if (!box) return false;
      if (box.is_default || box.box_type === 'main') {
        showNotification('لا يمكن حذف الصندوق الرئيسي الافتراضي', 'error');
        return false;
      }
      const hasUsage =
        allSalesForCashBox.some((s) => s.cash_box_id === id) ||
        allDebtsForCashBox.some((d) => d.cash_box_id === id) ||
        supplierPayments.some((p) => p.cash_box_id === id) ||
        salesSettlements.some((s) => s.cash_box_id === id) ||
        allCashWithdrawals.some((w) => w.cash_box_id === id) ||
        allSaleRefunds.some((r) => r.cash_box_id === id) ||
        allExpensesForCashBox.some((e) => e.cash_box_id === id) ||
        allCashBoxTransfers.some((t) => t.from_cash_box_id === id || t.to_cash_box_id === id) ||
        allVouchers.some((v) => v.cash_box_id === id || v.target_cash_box_id === id) ||
        allAppUsers.some((u) => u.assigned_cash_box_id === id);

      if (hasUsage) {
        showNotification('لا يمكن حذف صندوق مرتبط بعمليات أو مستخدمين؛ يمكنك تعطيله بدلاً من الحذف', 'error');
        return false;
      }
      await db.cashBoxes.delete(id);
      if (selectedCashBoxId === id) setSelectedCashBoxId(null);
      showNotification('تم حذف الصندوق الفرعي بنجاح', 'success');
      return true;
    } catch (err) {
      console.error('Failed to delete cash box:', err);
      showNotification('فشل حذف الصندوق', 'error');
      return false;
    }
  };

  const handleTransferBetweenBoxes = async (payload: {
    from_cash_box_id: number;
    to_cash_box_id: number;
    amount: number;
    notes?: string;
  }): Promise<boolean> => {
    if (payload.from_cash_box_id === payload.to_cash_box_id) {
      showNotification('يجب اختيار صندوق وجهة مختلف عن صندوق المصدر', 'error');
      return false;
    }
    const amt = roundMoney(Number(payload.amount) || 0);
    if (amt <= 0) {
      showNotification('يجب إدخال مبلغ تحويل أكبر من صفر', 'error');
      return false;
    }
    if (
      !isUserActionAllowed({
        actionType: 'transfer_between_boxes',
        activeUser,
        legacyProtectedActions: protectedActions,
        legacyPermissionsEnabled: permissionsEnabled,
      })
    ) {
      showNotification('ليس لديك صلاحية تنفيذ تحويلات نقدية بين الصناديق', 'error');
      return false;
    }
    if (lockedCashBoxId != null && payload.from_cash_box_id !== lockedCashBoxId) {
      showNotification('يمكنك التحويل من صندوقك المخصص فقط', 'error');
      return false;
    }

    const fromBox = allCashBoxes.find((b) => b.id === payload.from_cash_box_id);
    const fromName = fromBox?.name || '';
    const toName = allCashBoxes.find((b) => b.id === payload.to_cash_box_id)?.name || '';
    const isNonAdmin = Boolean(activeUser && activeUser.role !== 'admin');
    const needsDirectTransferApproval = !isUserActionAllowed({
      actionType: 'direct_transfers',
      activeUser,
      legacyProtectedActions: protectedActions,
      legacyPermissionsEnabled: permissionsEnabled,
    });
    const needsApproval =
      isNonAdmin &&
      (needsDirectTransferApproval ||
        (fromBox?.require_approval_above != null && fromBox.require_approval_above > 0 && amt > fromBox.require_approval_above));
    const approvalStatus: 'approved' | 'pending' = needsApproval ? 'pending' : 'approved';
    const nowIso = new Date().toISOString();
    const voucherNum = `TRF-${Date.now().toString().slice(-6)}`;

    try {
      await db.transaction('rw', [db.cashBoxTransfers, db.vouchers], async () => {
        const transferId = await db.cashBoxTransfers.add({
          from_cash_box_id: payload.from_cash_box_id,
          to_cash_box_id: payload.to_cash_box_id,
          amount: amt,
          notes: payload.notes?.trim() || undefined,
          created_by: activeUser?.name || 'المدير العام',
          user_id: activeUser?.id,
          voucher_number: voucherNum,
          approval_status: approvalStatus,
          approved_by: approvalStatus === 'approved' ? (activeUser?.name || 'المدير العام') : undefined,
          approved_at: approvalStatus === 'approved' ? nowIso : undefined,
          created_at: nowIso,
        });

        await db.vouchers.add({
          voucher_number: voucherNum,
          voucher_type: 'payment',
          target_type: 'cash_box',
          party_name: `تحويل من (${fromName}) إلى (${toName})`,
          amount: amt,
          cash_box_id: payload.from_cash_box_id,
          target_cash_box_id: payload.to_cash_box_id,
          payment_method: 'transfer',
          notes: payload.notes?.trim() || 'تحويل نقدي بين الصناديق',
          user_id: activeUser?.id,
          user_name: activeUser?.name || 'المدير العام',
          approval_status: approvalStatus,
          approved_by: approvalStatus === 'approved' ? (activeUser?.name || 'المدير العام') : undefined,
          approved_at: approvalStatus === 'approved' ? nowIso : undefined,
          affects_cash_box_directly: false,
          source_table: 'cashBoxTransfers',
          source_id: transferId as number,
          created_at: nowIso,
        });
      });

      const targetWsId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
      if (targetWsId) {
        enqueueWorkspaceSyncOperation({
          workspaceId: targetWsId,
          collectionName: 'cash_box_transfers',
          docId: voucherNum,
          payload: {
            voucher_number: voucherNum,
            from_cash_box_id: payload.from_cash_box_id,
            to_cash_box_id: payload.to_cash_box_id,
            amount: amt,
            approval_status: approvalStatus,
            user_name: activeUser?.name || 'المدير العام',
            created_at: nowIso
          }
        });
      }

      if (approvalStatus === 'pending') {
        showNotification(`تم رفع طلب تحويل ${formatPrice(amt)} إلى مركز الاعتمادات بانتظار موافقة المدير ⏳`, 'success');
      } else {
        showNotification(`تم تحويل ${formatPrice(amt)} من (${fromName}) إلى (${toName}) بنجاح`, 'success');
      }
      return true;
    } catch (err) {
      console.error('Failed to transfer between cash boxes:', err);
      showNotification('فشل تسجيل التحويل النقدي بين الصناديق', 'error');
      return false;
    }
  };

  const isPinUniqueAcrossAccounts = async (plainPin: string, excludeUserId?: number): Promise<boolean> => {
    if (adminPin && (await verifyPinMatches(plainPin, adminPin))) {
      return false;
    }
    for (const u of allAppUsers) {
      if (excludeUserId != null && u.id === excludeUserId) continue;
      if (u.pin_hash && (await verifyPinMatches(plainPin, u.pin_hash))) {
        return false;
      }
    }
    return true;
  };

  const handleAddUser = async (payload: {
    name: string;
    username?: string;
    role: 'admin' | 'cashier';
    role_template?: AccountingRoleTemplateId;
    action_permissions?: Record<string, boolean>;
    pin: string;
    password?: string;
    assigned_cash_box_id: number | null;
    can_switch_cash_box: boolean;
    can_transfer_between_boxes: boolean;
    can_settle_cash_box: boolean;
    assigned_sales_ceiling?: number | null;
    assigned_remittance_ceiling?: number | null;
    offline_stock_only?: boolean;
    require_approval_for_vouchers?: boolean;
    require_approval_for_transfers?: boolean;
  }): Promise<boolean> => {
    const trimmedName = payload.name.trim();
    const trimmedPin = payload.pin.trim();
    const cleanUsername = payload.username?.trim().toLowerCase() || undefined;
    const rawPassword = (payload.password || trimmedPin).trim();

    if (!trimmedName || trimmedPin.length < 4) {
      showNotification('يرجى إدخال اسم المستخدم ورمز مرور من 4 خانات على الأقل', 'error');
      return false;
    }
    if (cleanUsername) {
      const dupUsername = allAppUsers.some(u => (u.username || '').trim().toLowerCase() === cleanUsername);
      if (dupUsername) {
        showNotification('اسم المستخدم السحابي مسجل مسبقاً لموظف آخر، يرجى اختيار اسم مختلف', 'error');
        return false;
      }
    }
    const unique = await isPinUniqueAcrossAccounts(trimmedPin);
    if (!unique) {
      showNotification('رمز الدخول مستخدم مسبقاً في حساب آخر أو للمدير، اختر رمزاً فريداً', 'error');
      return false;
    }
    try {
      const pinHash = await hashSecretSalted(trimmedPin);
      const passwordHash = await hashSecretSalted(rawPassword);
      await db.appUsers.add({
        name: trimmedName,
        username: cleanUsername,
        role: payload.role,
        role_template: payload.role_template ?? (payload.role === 'admin' ? 'assistant_manager' : 'standard_cashier'),
        action_permissions: payload.action_permissions ? { ...payload.action_permissions } : undefined,
        pin_hash: pinHash,
        password_hash: passwordHash,
        assigned_cash_box_id: payload.assigned_cash_box_id,
        can_switch_cash_box: payload.role === 'admin' ? true : payload.can_switch_cash_box,
        can_transfer_between_boxes: payload.role === 'admin' ? true : payload.can_transfer_between_boxes,
        can_settle_cash_box: payload.role === 'admin' ? true : payload.can_settle_cash_box,
        assigned_sales_ceiling: payload.role === 'admin' ? null : (payload.assigned_sales_ceiling ?? null),
        assigned_remittance_ceiling: payload.role === 'admin' ? null : (payload.assigned_remittance_ceiling ?? null),
        offline_stock_only: payload.role === 'admin' ? false : !!payload.offline_stock_only,
        require_approval_for_vouchers: payload.role === 'admin' ? false : payload.require_approval_for_vouchers !== false,
        require_approval_for_transfers: payload.role === 'admin' ? false : payload.require_approval_for_transfers !== false,
        is_active: true,
        created_at: new Date().toISOString(),
      });
      showNotification(`تم إضافة المستخدم "${trimmedName}" بنجاح`, 'success');
      void syncWorkspaceSilentlyIfConnected();
      return true;
    } catch (err) {
      console.error('Failed to add user:', err);
      showNotification('تعذر إضافة المستخدم الجديد', 'error');
      return false;
    }
  };

  const handleUpdateUser = async (
    id: number,
    updates: Partial<AppUser> & { newPin?: string; newPassword?: string }
  ): Promise<boolean> => {
    try {
      const existing = await db.appUsers.get(id);
      if (!existing) return false;
      const patch: Partial<AppUser> = { ...updates };
      delete (patch as any).newPin;
      delete (patch as any).newPassword;

      if (patch.username !== undefined) {
        const cleanU = (patch.username || '').trim().toLowerCase();
        patch.username = cleanU || undefined;
        if (cleanU && allAppUsers.some(u => u.id !== id && (u.username || '').trim().toLowerCase() === cleanU)) {
          showNotification('اسم المستخدم السحابي مسجل مسبقاً لموظف آخر', 'error');
          return false;
        }
      }

      if (updates.newPin && updates.newPin.trim().length > 0) {
        const trimmedPin = updates.newPin.trim();
        if (trimmedPin.length < 4) {
          showNotification('رمز الدخول يجب أن يكون 4 خانات على الأقل', 'error');
          return false;
        }
        const unique = await isPinUniqueAcrossAccounts(trimmedPin, id);
        if (!unique) {
          showNotification('رمز الدخول مستخدم مسبقاً في حساب آخر، اختر رمزاً مختلفاً', 'error');
          return false;
        }
        patch.pin_hash = await hashSecretSalted(trimmedPin);
      }

      if (updates.newPassword && updates.newPassword.trim().length > 0) {
        const trimmedPwd = updates.newPassword.trim();
        if (trimmedPwd.length < 4) {
          showNotification('كلمة المرور السحابية يجب أن تكون 4 خانات على الأقل', 'error');
          return false;
        }
        patch.password_hash = await hashSecretSalted(trimmedPwd);
      }

      await db.appUsers.update(id, patch);
      if (activeUserId === id && patch.is_active === false) {
        setSessionActiveUser(null);
      }
      showNotification('تم تحديث بيانات المستخدم بنجاح', 'success');
      void syncWorkspaceSilentlyIfConnected();
      return true;
    } catch (err) {
      console.error('Failed to update user:', err);
      showNotification('فشل تحديث بيانات المستخدم', 'error');
      return false;
    }
  };

  const handleDeleteUser = async (id: number): Promise<boolean> => {
    try {
      await db.appUsers.delete(id);
      if (activeUserId === id) {
        setSessionActiveUser(null);
      }
      showNotification('تم حذف المستخدم بنجاح', 'success');
      void syncWorkspaceSilentlyIfConnected();
      return true;
    } catch (err) {
      console.error('Failed to delete user:', err);
      showNotification('فشل حذف المستخدم', 'error');
      return false;
    }
  };

  const handleSwitchActiveUser = (user: AppUser | null) => {
    if (user) {
      setSessionActiveUser(user);
      if (user.assigned_cash_box_id != null) {
        setSelectedCashBoxId(user.assigned_cash_box_id);
      }
      if (user.role !== 'admin') {
        const restrictedTabMap: Record<string, string> = {
          security: 'security_settings',
          analytics: 'analytics',
          'smart-import': 'smart_import',
          settings: 'settings',
        };
        const actionForCurrentTab = restrictedTabMap[activeTab];
        if (
          actionForCurrentTab &&
          !isUserActionAllowed({
            actionType: actionForCurrentTab,
            activeUser: user,
            legacyProtectedActions: protectedActions,
            legacyPermissionsEnabled: permissionsEnabled,
          })
        ) {
          setActiveTab('dashboard');
        }
      }
      showNotification(`تم التبديل إلى المستخدم: ${user.name}`, 'success');
    } else {
      const completeOwnerSwitch = () => {
        setSessionActiveUser(null);
        showNotification('تم التبديل إلى حساب المدير العام', 'success');
      };
      if (activeUser && adminPin) {
        verifyAdminPermission(
          'security_settings',
          completeOwnerSwitch,
          '🛡️ تأكيد الهوية للعودة لحساب المدير العام'
        );
      } else {
        completeOwnerSwitch();
      }
    }
  };

  // --- Enterprise Accounting Vouchers, Approvals & Stock Transfer Handlers ---
  const handleCreateVoucher = async (payload: {
    voucher_type: 'receipt' | 'payment';
    target_type: 'customer' | 'supplier' | 'cash_box' | 'salary' | 'expense' | 'other';
    party_name: string;
    party_id?: number | null;
    party_phone?: string;
    amount: number;
    cash_box_id: number;
    target_cash_box_id?: number | null;
    payment_method: 'cash' | 'transfer' | 'network';
    notes?: string;
  }): Promise<boolean> => {
    const amt = roundMoney(Number(payload.amount) || 0);
    if (amt <= 0) {
      showNotification('يجب إدخال مبلغ سند صحيح أكبر من صفر', 'error');
      return false;
    }
    const opBoxId = lockedCashBoxId ?? payload.cash_box_id ?? effectiveOperationBoxId;
    const opBox = allCashBoxes.find(b => b.id === opBoxId);
    const isNonAdmin = Boolean(activeUser && activeUser.role !== 'admin');

    if (payload.voucher_type === 'receipt' && isNonAdmin) {
      const boxState = enterpriseCashSummary.perBoxStates[opBoxId] ?? cashBoxState;
      const remitCheck = checkUserRemittanceCeilingStatus({
        user: activeUser,
        currentBoxBalance: boxState.expectedCashInDrawerNow,
        newAmount: amt,
        cashBoxes: allCashBoxes,
      });
      if (!remitCheck.allowed) {
        showNotification(`تم بلوغ سقف العهدة النقدية للصندوق (${formatPrice(remitCheck.ceiling || 0)})، يرجى التوريد أولاً.`, 'error');
        return false;
      }
    }

    const needsDirectVoucherApproval = !isUserActionAllowed({
      actionType: 'direct_vouchers',
      activeUser,
      legacyProtectedActions: protectedActions,
      legacyPermissionsEnabled: permissionsEnabled,
    });
    const needsApproval =
      isNonAdmin &&
      (needsDirectVoucherApproval ||
        (opBox?.require_approval_above != null && opBox.require_approval_above > 0 && amt > opBox.require_approval_above));
    const approvalStatus: 'approved' | 'pending' = needsApproval ? 'pending' : 'approved';
    const nowIso = new Date().toISOString();
    const voucherNumber = `${payload.voucher_type === 'receipt' ? 'REC' : 'PAY'}-${Date.now().toString().slice(-6)}`;

    try {
      await db.transaction(
        'rw',
        [db.vouchers, db.customers, db.debts, db.suppliers, db.supplierPayments, db.sales, db.saleItems, db.products],
        async () => {
          let affectsDirectly = payload.target_type !== 'customer' && payload.target_type !== 'supplier';
          let sourceTable: AccountingVoucher['source_table'] =
            payload.target_type === 'customer'
              ? 'debts'
              : payload.target_type === 'supplier'
              ? 'supplierPayments'
              : 'standalone';
          let sourceId: number | undefined;

          if (approvalStatus === 'approved') {
            if (payload.target_type === 'customer' && payload.party_id != null) {
              const cust = await db.customers.get(payload.party_id);
              if (cust) {
                const prevBal = Number(cust.balance || 0);
                const newBal = payload.voucher_type === 'receipt'
                  ? applyCurrencyRounding(prevBal - amt)
                  : applyCurrencyRounding(prevBal + amt);
                await db.customers.update(cust.id!, { balance: newBal });
                if (payload.voucher_type === 'receipt') {
                  await releaseSupplierDuesOnCustomerDebtReduction(cust.id!, prevBal, amt);
                }
                const debtId = await db.debts.add({
                  customer_id: cust.id!,
                  amount: amt,
                  type: payload.voucher_type === 'receipt' ? 'payment' : 'purchase',
                  created_at: nowIso,
                  previous_balance: prevBal,
                  new_balance: newBal,
                  notes: `[سند #${voucherNumber}] ${payload.notes || payload.party_name}`,
                  cash_box_id: opBoxId,
                  user_id: activeUser?.id,
                  user_name: activeUser?.name || 'المدير العام',
                });
                sourceId = debtId as number;
                affectsDirectly = false;
              } else {
                affectsDirectly = true;
                sourceTable = 'standalone';
              }
            } else if (payload.target_type === 'supplier' && payload.party_id != null) {
              const supp = await db.suppliers.get(payload.party_id);
              if (supp) {
                const payId = await db.supplierPayments.add({
                  supplier_id: supp.id!,
                  amount: amt,
                  payment_date: nowIso,
                  notes: `[سند #${voucherNumber}] ${payload.notes || payload.party_name}`,
                  cash_box_id: opBoxId,
                  user_id: activeUser?.id,
                  user_name: activeUser?.name || 'المدير العام',
                });
                await db.suppliers.update(supp.id!, {
                  balance: applyCurrencyRounding(Number(supp.balance || 0) - amt),
                });
                sourceId = payId as number;
                affectsDirectly = false;
              } else {
                affectsDirectly = true;
                sourceTable = 'standalone';
              }
            }
          }

          await db.vouchers.add({
            voucher_number: voucherNumber,
            voucher_type: payload.voucher_type,
            target_type: payload.target_type,
            party_name: payload.party_name.trim(),
            party_id: payload.party_id ?? null,
            party_phone: payload.party_phone || '',
            amount: amt,
            cash_box_id: opBoxId,
            target_cash_box_id: payload.target_cash_box_id ?? null,
            payment_method: payload.payment_method,
            notes: payload.notes?.trim() || undefined,
            user_id: activeUser?.id,
            user_name: activeUser?.name || 'المدير العام',
            approval_status: approvalStatus,
            approved_by: approvalStatus === 'approved' ? (activeUser?.name || 'المدير العام') : undefined,
            approved_at: approvalStatus === 'approved' ? nowIso : undefined,
            affects_cash_box_directly: affectsDirectly,
            source_table: sourceTable,
            source_id: sourceId,
            created_at: nowIso,
          });
        }
      );

      const targetWsId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
      if (targetWsId) {
        enqueueWorkspaceSyncOperation({
          workspaceId: targetWsId,
          collectionName: 'vouchers',
          docId: voucherNumber,
          payload: {
            voucher_number: voucherNumber,
            voucher_type: payload.voucher_type,
            target_type: payload.target_type,
            party_name: payload.party_name.trim(),
            amount: amt,
            cash_box_id: opBoxId,
            target_cash_box_id: payload.target_cash_box_id ?? null,
            approval_status: approvalStatus,
            user_name: activeUser?.name || 'المدير العام',
            created_at: nowIso
          }
        });
      }

      if (approvalStatus === 'pending') {
        showNotification(`تم تسجيل السند #${voucherNumber} وإرساله للاعتماد من المدير/المالك ⏳`, 'success');
      } else {
        showNotification(`تم إصدار وترحيل السند #${voucherNumber} بنجاح ✅`, 'success');
      }
      return true;
    } catch (err) {
      console.error('Failed to create voucher:', err);
      showNotification('حدث خطأ أثناء إصدار السند المالي', 'error');
      return false;
    }
  };

  const handleApproveVoucher = async (v: AccountingVoucher) => {
    if (!v.id) return;
    if (activeUser && activeUser.role !== 'admin') {
      showNotification('اعتماد السندات محصور بالمدير أو المالك فقط', 'error');
      return;
    }
    const approverName = activeUser?.name || 'المدير العام';
    const nowIso = new Date().toISOString();

    try {
      await db.transaction(
        'rw',
        [db.vouchers, db.customers, db.debts, db.suppliers, db.supplierPayments, db.sales, db.saleItems, db.products],
        async () => {
          const fresh = await db.vouchers.get(v.id!);
          if (!fresh || fresh.approval_status !== 'pending') return;

          let affectsDirectly = fresh.target_type !== 'customer' && fresh.target_type !== 'supplier';
          let sourceTable = fresh.source_table || 'standalone';
          let sourceId = fresh.source_id;

          if (fresh.target_type === 'customer' && fresh.party_id != null) {
            const cust = await db.customers.get(fresh.party_id);
            if (cust) {
              const prevBal = Number(cust.balance || 0);
              const newBal = fresh.voucher_type === 'receipt'
                ? applyCurrencyRounding(prevBal - fresh.amount)
                : applyCurrencyRounding(prevBal + fresh.amount);
              await db.customers.update(cust.id!, { balance: newBal });
              if (fresh.voucher_type === 'receipt') {
                await releaseSupplierDuesOnCustomerDebtReduction(cust.id!, prevBal, fresh.amount);
              }
              sourceId = (await db.debts.add({
                customer_id: cust.id!,
                amount: fresh.amount,
                type: fresh.voucher_type === 'receipt' ? 'payment' : 'purchase',
                created_at: nowIso,
                previous_balance: prevBal,
                new_balance: newBal,
                notes: `[اعتماد سند #${fresh.voucher_number}] ${fresh.notes || fresh.party_name}`,
                cash_box_id: fresh.cash_box_id,
                user_id: fresh.user_id,
                user_name: fresh.user_name,
              })) as number;
              affectsDirectly = false;
              sourceTable = 'debts';
            } else {
              affectsDirectly = true;
              sourceTable = 'standalone';
            }
          } else if (fresh.target_type === 'supplier' && fresh.party_id != null) {
            const supp = await db.suppliers.get(fresh.party_id);
            if (supp) {
              sourceId = (await db.supplierPayments.add({
                supplier_id: supp.id!,
                amount: fresh.amount,
                payment_date: nowIso,
                notes: `[اعتماد سند #${fresh.voucher_number}] ${fresh.notes || fresh.party_name}`,
                cash_box_id: fresh.cash_box_id,
                user_id: fresh.user_id,
                user_name: fresh.user_name,
              })) as number;
              await db.suppliers.update(supp.id!, {
                balance: applyCurrencyRounding(Number(supp.balance || 0) - fresh.amount),
              });
              affectsDirectly = false;
              sourceTable = 'supplierPayments';
            } else {
              affectsDirectly = true;
              sourceTable = 'standalone';
            }
          }

          await db.vouchers.update(fresh.id!, {
            approval_status: 'approved',
            approved_by: approverName,
            approved_at: nowIso,
            affects_cash_box_directly: affectsDirectly,
            source_table: sourceTable,
            source_id: sourceId,
          });
        }
      );
      showNotification(`تم اعتماد وترحيل السند #${v.voucher_number} بنجاح ✅`, 'success');
    } catch (err) {
      console.error('Failed to approve voucher:', err);
      showNotification('فشل اعتماد السند المالي', 'error');
    }
  };

  const handleRejectVoucher = async (v: AccountingVoucher, reason: string) => {
    if (!v.id) return;
    if (activeUser && activeUser.role !== 'admin') {
      showNotification('رفض السندات محصور بالمدير أو المالك فقط', 'error');
      return;
    }
    const approverName = activeUser?.name || 'المدير العام';
    try {
      await db.vouchers.update(v.id, {
        approval_status: 'rejected',
        approved_by: approverName,
        approved_at: new Date().toISOString(),
        rejection_reason: reason.trim() || 'مرفوض من الإدارة',
      });
      showNotification(`تم رفض السند #${v.voucher_number}`, 'success');
    } catch (err) {
      console.error('Failed to reject voucher:', err);
      showNotification('فشل رفض السند', 'error');
    }
  };

  const handleApproveCashTransfer = async (transfer: CashBoxTransfer) => {
    if (!transfer.id) return;
    if (activeUser && activeUser.role !== 'admin') {
      showNotification('اعتماد التحويلات النقدية محصور بالمدير أو المالك فقط', 'error');
      return;
    }
    const approverName = activeUser?.name || 'المدير العام';
    const nowIso = new Date().toISOString();
    try {
      await db.transaction('rw', [db.cashBoxTransfers, db.vouchers], async () => {
        await db.cashBoxTransfers.update(transfer.id!, {
          approval_status: 'approved',
          approved_by: approverName,
          approved_at: nowIso,
        });
        const linkedVoucher = await db.vouchers
          .filter(v => v.source_table === 'cashBoxTransfers' && v.source_id === transfer.id)
          .first();
        if (linkedVoucher?.id) {
          await db.vouchers.update(linkedVoucher.id, {
            approval_status: 'approved',
            approved_by: approverName,
            approved_at: nowIso,
          });
        }
      });
      showNotification(`تم اعتماد التحويل النقدي (${formatPrice(transfer.amount)}) وتحديث الصناديق ✅`, 'success');
    } catch (err) {
      console.error('Failed to approve cash transfer:', err);
      showNotification('تعذر اعتماد التحويل النقدي', 'error');
    }
  };

  const handleRejectCashTransfer = async (transfer: CashBoxTransfer, reason: string) => {
    if (!transfer.id) return;
    if (activeUser && activeUser.role !== 'admin') {
      showNotification('رفض التحويلات النقدية محصور بالمدير أو المالك فقط', 'error');
      return;
    }
    const approverName = activeUser?.name || 'المدير العام';
    const nowIso = new Date().toISOString();
    try {
      await db.transaction('rw', [db.cashBoxTransfers, db.vouchers], async () => {
        await db.cashBoxTransfers.update(transfer.id!, {
          approval_status: 'rejected',
          approved_by: approverName,
          approved_at: nowIso,
          rejection_reason: reason.trim() || 'مرفوض من الإدارة',
        });
        const linkedVoucher = await db.vouchers
          .filter(v => v.source_table === 'cashBoxTransfers' && v.source_id === transfer.id)
          .first();
        if (linkedVoucher?.id) {
          await db.vouchers.update(linkedVoucher.id, {
            approval_status: 'rejected',
            approved_by: approverName,
            approved_at: nowIso,
            rejection_reason: reason.trim() || 'مرفوض من الإدارة',
          });
        }
      });
      showNotification('تم رفض طلب التحويل النقدي', 'success');
    } catch (err) {
      console.error('Failed to reject cash transfer:', err);
      showNotification('تعذر رفض التحويل النقدي', 'error');
    }
  };

  const applyApprovedStockTransferAtomic = async (transfer: StockTransfer) => {
    const nowIso = new Date().toISOString();
    await db.transaction('rw', [db.products, db.stockAllocations, db.inventoryLogs, db.stockTransfers], async () => {
      const prod = await db.products.get(transfer.product_id);
      if (!prod) throw new Error('المنتج غير موجود في قاعدة البيانات');

      if (transfer.from_location === 'main_warehouse' && transfer.to_user_id != null) {
        if (prod.stock_quantity < transfer.quantity) {
          throw new Error(`الكمية المتوفرة في المستودع الرئيسي (${prod.stock_quantity}) أقل من المطلوب (${transfer.quantity})`);
        }
        await db.products.update(prod.id!, {
          stock_quantity: prod.stock_quantity - transfer.quantity,
        });
        await db.inventoryLogs.add({
          product_id: prod.id!,
          change_amount: -transfer.quantity,
          reason: `stock_transfer_out:${transfer.to_user_name || transfer.to_user_id}`,
          created_at: nowIso,
        });

        const existingAlloc = await db.stockAllocations
          .filter(a => a.user_id === transfer.to_user_id && a.product_id === prod.id!)
          .first();
        if (existingAlloc?.id) {
          await db.stockAllocations.update(existingAlloc.id, {
            allocated_quantity: existingAlloc.allocated_quantity + transfer.quantity,
            user_name: transfer.to_user_name || existingAlloc.user_name,
            product_name: prod.name,
            updated_at: nowIso,
          });
        } else {
          await db.stockAllocations.add({
            user_id: transfer.to_user_id,
            user_name: transfer.to_user_name,
            product_id: prod.id!,
            product_name: prod.name,
            allocated_quantity: transfer.quantity,
            updated_at: nowIso,
          });
        }
      } else if (transfer.from_location === 'user_quota' && transfer.from_user_id != null) {
        const existingAlloc = await db.stockAllocations
          .filter(a => a.user_id === transfer.from_user_id && a.product_id === prod.id!)
          .first();
        if (!existingAlloc || existingAlloc.allocated_quantity < transfer.quantity) {
          throw new Error('الكمية المتبقية في عهدة الموزع غير كافية لإرجاعها');
        }
        await db.stockAllocations.update(existingAlloc.id!, {
          allocated_quantity: existingAlloc.allocated_quantity - transfer.quantity,
          updated_at: nowIso,
        });
        await db.products.update(prod.id!, {
          stock_quantity: prod.stock_quantity + transfer.quantity,
        });
        await db.inventoryLogs.add({
          product_id: prod.id!,
          change_amount: transfer.quantity,
          reason: `stock_transfer_return:${transfer.to_user_name || transfer.from_user_id}`,
          created_at: nowIso,
        });
      }
    });
  };

  const handleCreateStockTransfer = async (payload: {
    direction: 'to_user' | 'return_to_main';
    product_id: number;
    user_id: number;
    quantity: number;
    notes?: string;
  }): Promise<boolean> => {
    const prod = products.find(p => p.id === payload.product_id);
    const targetUser = allAppUsers.find(u => u.id === payload.user_id);
    if (!prod || !targetUser) {
      showNotification('بيانات الصنف أو الموزع غير مكتملة', 'error');
      return false;
    }
    const qty = Number(payload.quantity);
    if (!qty || qty <= 0) {
      showNotification('يرجى إدخال كمية صحيحة', 'error');
      return false;
    }

    const isNonAdmin = Boolean(activeUser && activeUser.role !== 'admin');
    const needsApproval =
      isNonAdmin &&
      !isUserActionAllowed({
        actionType: 'direct_transfers',
        activeUser,
        legacyProtectedActions: protectedActions,
        legacyPermissionsEnabled: permissionsEnabled,
      });
    const approvalStatus: 'approved' | 'pending' = needsApproval ? 'pending' : 'approved';
    const nowIso = new Date().toISOString();
    const transferNumber = `STK-${Date.now().toString().slice(-6)}`;

    const record: StockTransfer = {
      transfer_number: transferNumber,
      product_id: prod.id!,
      product_name: prod.name,
      quantity: qty,
      from_location: payload.direction === 'to_user' ? 'main_warehouse' : 'user_quota',
      to_location: payload.direction === 'to_user' ? 'user_quota' : 'main_warehouse',
      from_user_id: payload.direction === 'return_to_main' ? targetUser.id! : null,
      to_user_id: payload.direction === 'to_user' ? targetUser.id! : null,
      to_user_name: targetUser.name,
      notes: payload.notes?.trim() || undefined,
      requested_by: activeUser?.name || 'المدير العام',
      user_id: activeUser?.id,
      approval_status: approvalStatus,
      approved_by: approvalStatus === 'approved' ? (activeUser?.name || 'المدير العام') : undefined,
      approved_at: approvalStatus === 'approved' ? nowIso : undefined,
      created_at: nowIso,
    };

    try {
      if (approvalStatus === 'approved') {
        await applyApprovedStockTransferAtomic(record);
      }
      await db.stockTransfers.add(record);

      const targetWsId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
      if (targetWsId) {
        enqueueWorkspaceSyncOperation({
          workspaceId: targetWsId,
          collectionName: 'stock_transfers',
          docId: transferNumber,
          payload: record
        });
      }

      if (approvalStatus === 'pending') {
        showNotification(`تم إرسال طلب التحويل المخزني #${transferNumber} بانتظار اعتماد المدير ⏳`, 'success');
      } else {
        showNotification(`تم تنفيذ التحويل المخزني #${transferNumber} وتحديث الحصص بنجاح ✅`, 'success');
      }
      return true;
    } catch (err: any) {
      showNotification(err?.message || 'فشل تنفيذ التحويل المخزني', 'error');
      return false;
    }
  };

  const handleApproveStockTransfer = async (transfer: StockTransfer) => {
    if (!transfer.id) return;
    if (activeUser && activeUser.role !== 'admin') {
      showNotification('اعتماد التحويلات المخزنية محصور بالمدير أو المالك فقط', 'error');
      return;
    }
    const approverName = activeUser?.name || 'المدير العام';
    try {
      const fresh = await db.stockTransfers.get(transfer.id);
      if (!fresh || fresh.approval_status !== 'pending') return;
      await applyApprovedStockTransferAtomic(fresh);
      await db.stockTransfers.update(fresh.id!, {
        approval_status: 'approved',
        approved_by: approverName,
        approved_at: new Date().toISOString(),
      });
      showNotification(`تم اعتماد التحويل المخزني #${transfer.transfer_number} وتحديث العهدة ✅`, 'success');
    } catch (err: any) {
      showNotification(err?.message || 'فشل اعتماد التحويل المخزني', 'error');
    }
  };

  const handleRejectStockTransfer = async (transfer: StockTransfer, reason: string) => {
    if (!transfer.id) return;
    if (activeUser && activeUser.role !== 'admin') {
      showNotification('رفض التحويلات المخزنية محصور بالمدير أو المالك فقط', 'error');
      return;
    }
    try {
      await db.stockTransfers.update(transfer.id, {
        approval_status: 'rejected',
        approved_by: activeUser?.name || 'المدير العام',
        approved_at: new Date().toISOString(),
        rejection_reason: reason.trim() || 'مرفوض من الإدارة',
      });
      showNotification(`تم رفض التحويل المخزني #${transfer.transfer_number}`, 'success');
    } catch (err) {
      console.error('Failed to reject stock transfer:', err);
      showNotification('تعذر رفض التحويل المخزني', 'error');
    }
  };

  const handleRepayWithdrawal = async (id: number) => {
    try {
      if (!db.cashWithdrawals) return;
      const w = await db.cashWithdrawals.get(id);
      if (w) {
        const nextState = !w.is_repaid;
        await db.cashWithdrawals.update(id, {
          is_repaid: nextState,
          repay_date: nextState ? new Date().toISOString() : undefined
        });
        showNotification(
          nextState 
            ? 'تم تأكيد السداد وإرجاع المبلغ للصندوق بنجاح! تم شطب السلفة.' 
            : 'تم تراجع السداد، والمبلغ مطلوب سداده مجدداً.'
        );
      }
    } catch (err) {
      console.error('Failed to update repayment status:', err);
      showNotification('حدث خطأ أثناء تعديل حالة السداد', 'error');
    }
  };

  const handleDeleteWithdrawal = async (id: number) => {
    verifyAdminPermission('cash_withdrawal', () => {
      setConfirmAction({
        title: 'حذف سحب نقدي',
        message: 'هل أنت متأكد من رغبتك في حذف سجل السحب النقدي هذا من الصندوق؟',
        onConfirm: async () => {
          try {
            if (db.cashWithdrawals) {
              await db.cashWithdrawals.delete(id);
              showNotification('تم حذف سجل السحب بنجاح');
            }
          } catch (err) {
            console.error('Failed to delete withdrawal:', err);
            showNotification('فشل حذف سجل السحب', 'error');
          }
          setConfirmAction(null);
        }
      });
    }, '🗑️ حذف سجل مسحوبات من الصندوق');
  };

  const handleAddNote = async (newNote: any, resetForm: () => void) => {
    if (!newNote.title.trim()) {
      showNotification('يرجى إدخال عنوان الملاحظة', 'error');
      return;
    }
    try {
      if (editingNoteId) {
        await db.notes.update(editingNoteId, {
          title: newNote.title.trim(),
          content: newNote.content.trim(),
          reminder_date: newNote.reminder_date || null,
          priority: newNote.priority || 'normal',
          category: newNote.category || 'cashier',
          color_tag: newNote.color_tag || 'emerald',
          calculated_total: typeof newNote.calculated_total === 'number' ? newNote.calculated_total : 0,
          checklist: Array.isArray(newNote.checklist) ? newNote.checklist : [],
          is_pinned: Boolean(newNote.is_pinned),
          paper_style: newNote.paper_style || 'plain',
          font_size: newNote.font_size || 'base',
          text_align: newNote.text_align || 'right',
          font_family: newNote.font_family || 'sans',
          line_height: newNote.line_height || 'normal',
          border_style: newNote.border_style || 'gold',
          auto_sum: newNote.auto_sum !== undefined ? Boolean(newNote.auto_sum) : true
        });
        showNotification('تم تحديث الملاحظة بنجاح');
      } else {
        await db.notes.add({
          title: newNote.title.trim(),
          content: newNote.content.trim(),
          reminder_date: newNote.reminder_date || null,
          created_at: new Date().toISOString(),
          is_completed: false,
          priority: newNote.priority || 'normal',
          category: newNote.category || 'cashier',
          color_tag: newNote.color_tag || 'emerald',
          calculated_total: typeof newNote.calculated_total === 'number' ? newNote.calculated_total : 0,
          checklist: Array.isArray(newNote.checklist) ? newNote.checklist : [],
          is_pinned: Boolean(newNote.is_pinned),
          paper_style: newNote.paper_style || 'plain',
          font_size: newNote.font_size || 'base',
          text_align: newNote.text_align || 'right',
          font_family: newNote.font_family || 'sans',
          line_height: newNote.line_height || 'normal',
          border_style: newNote.border_style || 'gold',
          auto_sum: newNote.auto_sum !== undefined ? Boolean(newNote.auto_sum) : true
        });
        showNotification('تم حفظ الملاحظة بنجاح');
      }
      resetForm();
      setEditingNoteId(null);
      setShowAddNote(false);
    } catch (err) {
      console.error('Failed to save note: ', err);
      showNotification('حدث خطأ أثناء حفظ الملاحظة', 'error');
    }
  };

  const handleEditNoteAction = (note: any) => {
    setEditingNoteId(note.id);
    setShowAddNote(true);
  };

  const handleDeleteNote = (id: number) => {
    setConfirmAction({
      title: 'حذف الملاحظة',
      message: 'هل أنت متأكد من رغبتك في حذف هذه الملاحظة نهائياً؟',
      onConfirm: async () => {
        try {
          await db.notes.delete(id);
          showNotification('تم حذف الملاحظة بنجاح');
          if (selectedNote && selectedNote.id === id) {
            setSelectedNote(null);
          }
        } catch (err) {
          console.error("Failed to delete note:", err);
          showNotification('حدث خطأ أثناء الحذف', 'error');
        }
      }
    });
  };

  const handleToggleNoteCompletion = async (note: any) => {
    try {
      const updatedStatus = !note.is_completed;
      await db.notes.update(note.id!, { is_completed: updatedStatus });
      showNotification(updatedStatus ? 'تم إكمال المهمة بنجاح ✓' : 'تم تفعيل المهمة كغير مكتملة 📝');
      if (selectedNote && selectedNote.id === note.id) {
        setSelectedNote({ ...selectedNote, is_completed: updatedStatus });
      }
    } catch (err) {
      console.error("Failed to toggle note completion:", err);
      showNotification('حدث خطأ أثناء تحديث حالة الملاحظة', 'error');
    }
  };

  const handleCopyNoteContent = (content: string) => {
    try {
      navigator.clipboard.writeText(content);
      showNotification('تم نسخ محتوى الملاحظة بنجاح 📋');
    } catch (err) {
      console.error("Failed to copy note content: ", err);
      showNotification('فشل في نسخ النص', 'error');
    }
  };

  
  const handleUpdateStock = async () => {
    if (!updatingStockProduct || !updatingStockProduct.id || !updatingStockAmount || isNaN(Number(updatingStockAmount))) return;
    
    const amount = Number(updatingStockAmount);
    if (amount <= 0) {
      showNotification('يجب إدخال كمية صحيحة أكبر من الصفر', 'error');
      return;
    }

    try {
      const dbProduct = await db.products.get(updatingStockProduct.id);
      if (!dbProduct) return;

      const changeAmount = amount;
      const newStock = dbProduct.stock_quantity + changeAmount;

      await db.transaction('rw', [db.products, db.inventoryLogs], async () => {
        // Update product stock
        await db.products.update(dbProduct.id!, { stock_quantity: newStock });

        // Add inventory log
        await db.inventoryLogs.add({
          product_id: dbProduct.id!,
          product_name: dbProduct.name,
          old_quantity: dbProduct.stock_quantity,
          new_quantity: newStock,
          change_amount: changeAmount,
          reason: 'manual_update',
          type: 'إضافة مخزون',
          notes: updatingStockNotes || 'إضافة مخزون يدوية',
          created_at: new Date().toISOString()
        });
      });
      
      showNotification('تم تحديث المخزون بنجاح', 'success');
      setUpdatingStockProduct(null);
      setUpdatingStockAmount('');
      setUpdatingStockNotes('');
    } catch (e) {
      console.error(e);
      showNotification('حدث خطأ أثناء تحديث المخزون', 'error');
    }
  };

  const handleWithdrawStock = async () => {
    if (!withdrawingStockProduct || !withdrawingStockProduct.id || !withdrawingStockAmount || isNaN(Number(withdrawingStockAmount))) return;
    
    const amount = Number(withdrawingStockAmount);
    if (amount <= 0) {
      showNotification('يجب إدخال كمية صحيحة أكبر من الصفر', 'error');
      return;
    }

    if (amount > withdrawingStockProduct.stock_quantity) {
      showNotification('الكمية المراد سحبها أكبر من المخزون الحالي!', 'error');
      return;
    }

    try {
      const dbProduct = await db.products.get(withdrawingStockProduct.id);
      if (!dbProduct) return;

      const changeAmount = -amount;
      const newStock = dbProduct.stock_quantity + changeAmount;

      await db.transaction('rw', [db.products, db.inventoryLogs], async () => {
        await db.products.update(dbProduct.id!, { stock_quantity: newStock });

        await db.inventoryLogs.add({
          product_id: dbProduct.id!,
          product_name: dbProduct.name,
          old_quantity: dbProduct.stock_quantity,
          new_quantity: newStock,
          change_amount: changeAmount,
          reason: 'manual_withdraw',
          type: 'سحب / تسوية نقصان',
          notes: withdrawingStockNotes || 'سحب أو تسوية نقصان',
          created_at: new Date().toISOString()
        });
      });
      
      showNotification('تم سحب المخزن وتسجيل النقصان بنجاح', 'success');
      setWithdrawingStockProduct(null);
      setWithdrawingStockAmount('');
      setWithdrawingStockNotes('');
    } catch (e) {
      console.error(e);
      showNotification('حدث خطأ أثناء سحب المخزن', 'error');
    }
  };

  const handleAddProduct = async (product: any, resetForm: () => void) => {
    if (!product.name || !product.name.trim()) {
      showNotification('يجب إدخال اسم المنتج', 'error');
      return;
    }
    const cost_price = Number(product.cost) || 0;
    const sale_price = Number(product.sale) || 0;
    const stock_quantity = Number(product.stock) || 0;

    if (sale_price < 0 || cost_price < 0 || stock_quantity < 0) {
      showNotification('يرجى إدخال قيم صحيحة وموجبة', 'error');
      return;
    }

    try {
      let createdProduct: any = null;
      await db.transaction('rw', [db.products, db.inventoryLogs], async () => {
        const alertThreshold = product.min_stock_alert !== undefined && product.min_stock_alert !== '' 
          ? Number(product.min_stock_alert) 
          : (product.min_stock ? Number(product.min_stock) : 5);

        const productId = await db.products.add({
          name: product.name.trim(),
          category: product.category?.trim() || 'عام',
          barcode: product.barcode?.trim() || undefined,
          cost_price,
          sale_price,
          stock_quantity,
          unit: product.unit?.trim() || 'حبة',
          min_stock: alertThreshold,
          min_stock_alert: alertThreshold,
          supplier_id: product.supplier_id || undefined,
          production_date: product.production_date || undefined,
          expiration_date: product.expiration_date || undefined
        });

        // Add to inventory log
        await db.inventoryLogs.add({
          product_id: productId as number,
          product_name: product.name.trim(),
          old_quantity: 0,
          new_quantity: stock_quantity,
          change_amount: stock_quantity,
          reason: 'new_product',
          type: 'إضافة صنف',
          notes: 'إدخال صنف جديد لأول مرة في النظام',
          created_at: new Date().toISOString()
        });

        createdProduct = {
          id: productId as number,
          name: product.name.trim(),
          category: product.category?.trim() || 'عام',
          barcode: product.barcode?.trim() || undefined,
          cost_price,
          sale_price,
          stock_quantity,
          unit: product.unit?.trim() || 'حبة',
          supplier_id: product.supplier_id || undefined,
          production_date: product.production_date || undefined,
          expiration_date: product.expiration_date || undefined
        };
      });

      const targetWsId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
      if (targetWsId && createdProduct) {
        enqueueWorkspaceSyncOperation({
          workspaceId: targetWsId,
          collectionName: 'sync_ledger',
          docId: `stock_add_${createdProduct.id}_${Date.now()}`,
          payload: {
            kind: 'stock_adjustment',
            product_id: createdProduct.id,
            product_name: createdProduct.name,
            quantity_delta: createdProduct.stock_quantity,
            stock_quantity: createdProduct.stock_quantity,
            reason: 'إضافة صنف جديد',
            user_id: activeUser?.id ?? null,
            user_name: activeUser?.name || 'المدير العام',
            created_at: new Date().toISOString()
          }
        });
      }

      showNotification('تم إضافة المنتج بنجاح', 'success');
      setShowAddProduct(false);
      resetForm();

      if (createdProduct && createdProduct.stock_quantity > 0 && (scannerMode === 'pos' || pendingBarcode)) {
        addToCart(createdProduct);
        showNotification(`تم إضافة المنتج الجديد "${createdProduct.name}" تلقائياً لسلة الشراء!`, 'success');
      }
      setPendingBarcode('');
    } catch (err) {
      console.error("Failed to add product:", err);
      showNotification('خطأ في إضافة المنتج', 'error');
    }
  };

  const handleEditProduct = async () => {
    if (!editingProduct || !editingProduct.id) return;
    if (!editingProduct.name || !editingProduct.name.trim()) {
      showNotification('يجب إدخال اسم المنتج', 'error');
      return;
    }
    if (editingProduct.sale_price === undefined || editingProduct.sale_price === null || isNaN(Number(editingProduct.sale_price))) {
      showNotification('يجب إدخال سعر البيع بشكل صحيح', 'error');
      return;
    }
    if (editingProduct.stock_quantity === undefined || editingProduct.stock_quantity === null || isNaN(Number(editingProduct.stock_quantity))) {
      showNotification('يجب إدخال الكمية بشكل صحيح', 'error');
      return;
    }
    
    try {
      await db.transaction('rw', [db.products, db.inventoryLogs], async () => {
        // Update local DB
        const oldProduct = await db.products.get(editingProduct.id!);
        if (oldProduct) {
          const diff = editingProduct.stock_quantity - oldProduct.stock_quantity;
          const nameChanged = oldProduct.name !== editingProduct.name;
          const priceChanged = oldProduct.sale_price !== editingProduct.sale_price || oldProduct.cost_price !== editingProduct.cost_price;
          
          await db.products.update(editingProduct.id!, editingProduct);
          
          let noteParts = [];
          if (nameChanged) noteParts.push(`تغيير الاسم من "${oldProduct.name}" إلى "${editingProduct.name}"`);
          if (priceChanged) noteParts.push(`تحديث الأسعار (تكلفة: ${oldProduct.cost_price} -> ${editingProduct.cost_price}, بيع: ${oldProduct.sale_price} -> ${editingProduct.sale_price})`);
          if (diff !== 0) noteParts.push(`تغيير الكمية بمقدار ${diff > 0 ? `+${diff}` : diff}`);

          if (diff !== 0 || nameChanged || priceChanged) {
            await db.inventoryLogs.add({
              product_id: editingProduct.id!,
              product_name: editingProduct.name,
              old_quantity: oldProduct.stock_quantity,
              new_quantity: editingProduct.stock_quantity,
              change_amount: diff,
              reason: nameChanged || priceChanged ? 'edit_product' : 'manual_update',
              type: nameChanged || priceChanged ? 'تعديل صنف' : 'تحديث كمية',
              notes: noteParts.join(' | ') || 'تعديل بيانات المنتج',
              created_at: new Date().toISOString()
            });
          }
        }
      });

      const targetWsId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
      if (targetWsId && editingProduct?.id) {
        enqueueWorkspaceSyncOperation({
          workspaceId: targetWsId,
          collectionName: 'sync_ledger',
          docId: `stock_edit_${editingProduct.id}_${Date.now()}`,
          payload: {
            kind: 'stock_adjustment',
            product_id: editingProduct.id,
            product_name: editingProduct.name,
            stock_quantity: editingProduct.stock_quantity,
            reason: 'تحديث بيانات/كمية صنف',
            user_id: activeUser?.id ?? null,
            user_name: activeUser?.name || 'المدير العام',
            created_at: new Date().toISOString()
          }
        });
      }

      showNotification('تم تحديث المنتج بنجاح');
    } catch (err) {
      console.error("Failed to update product:", err);
      showNotification('خطأ في تحديث المنتج', 'error');
    }

    setEditingProduct(null);
  };

  const handleDeleteProduct = async (id: number) => {
    const productToDelete = await db.products.get(id);
    setConfirmAction({
      title: 'حذف منتج',
      message: `هل أنت متأكد من حذف المنتج "${productToDelete?.name || ''}"؟`,
      onConfirm: async () => {
        try {
          await db.transaction('rw', [db.products, db.inventoryLogs], async () => {
            if (productToDelete) {
              await db.inventoryLogs.add({
                product_id: id,
                product_name: productToDelete.name,
                old_quantity: productToDelete.stock_quantity,
                new_quantity: 0,
                change_amount: -productToDelete.stock_quantity,
                reason: 'delete_product',
                type: 'حذف صنف',
                notes: `حذف الصنف نهائياً من المخزن (كان يحتوي على ${productToDelete.stock_quantity} ${productToDelete.unit || 'حبة'})`,
                created_at: new Date().toISOString()
              });
            }
            // Delete from local DB
            await db.products.delete(id);
          });

          const wsId = workspaceMeta?.workspaceId || workspaceEntitlement?.workspaceId;
          if (wsId) {
            const { deleteWorkspaceEntityCloud } = await import('./services/workspaceCloud');
            deleteWorkspaceEntityCloud({
              workspaceId: wsId,
              collectionName: 'products_snapshot',
              docId: String(id),
              recordLabel: productToDelete?.name
            });
          }
          
          showNotification('تم حذف المنتج وتسجيل الحركة');
        } catch (err) {
          console.error("Failed to delete product:", err);
          showNotification('خطأ في حذف المنتج', 'error');
        }
        setConfirmAction(null);
      }
    });
  };

  const handleDeleteCustomer = async (id: number) => {
    const cust = customers.find(c => c.id === id);
    const hasBalance = cust && Math.abs(cust.balance) > 0;
    const warningMsg = hasBalance
      ? `تنبيه: هذا العميل لديه رصيد حالي (${cust.balance} ${currency}). هل أنت متأكد من حذفه نهائياً؟`
      : 'هل أنت متأكد من حذف هذا العميل؟';

    setConfirmAction({
      title: 'حذف العميل',
      message: warningMsg,
      onConfirm: async () => {
        try {
          await db.customers.delete(id);
          if (showCustomerDetails && showCustomerDetails.id === id) {
            setShowCustomerDetails(null);
          }
          const wsId = workspaceMeta?.workspaceId || workspaceEntitlement?.workspaceId;
          if (wsId && cust) {
            const { deleteWorkspaceEntityCloud } = await import('./services/workspaceCloud');
            deleteWorkspaceEntityCloud({
              workspaceId: wsId,
              collectionName: 'customers_snapshot',
              docId: String(id),
              recordLabel: cust.name
            });
          }
          showNotification('تم حذف العميل بنجاح');
        } catch (err) {
          console.error("Failed to delete customer:", err);
          showNotification('خطأ في حذف العميل', 'error');
        }
        setConfirmAction(null);
      }
    });
  };

  const executeRefundSale = async (id: number, refundLaterCollectedCash: boolean) => {
    try {
      await db.transaction(
        'rw',
        [db.sales, db.saleItems, db.products, db.inventoryLogs, db.customers, db.debts, db.suppliers, db.saleRefunds],
        async () => {
          const sale = await db.sales.get(id);
          if (!sale) return;

          const checkoutCash = getSaleCheckoutCashPaid(sale);
          const saleDebts = await db.debts.where('sale_id').equals(id).toArray();
          const saleLinkedExcessCash = roundMoney(
            saleDebts
              .filter(d => d.type === 'payment' && !d.is_non_cash)
              .reduce((sum, d) => sum + Math.max(0, Number(d.amount || 0)), 0)
          );
          const laterCollected = Math.max(
            0,
            roundMoney((sale.collected_amount !== undefined ? Number(sale.collected_amount) : checkoutCash) - checkoutCash)
          );
          const extraCashReversed = refundLaterCollectedCash ? laterCollected : 0;
          const totalCashRefunded = roundMoney(checkoutCash + saleLinkedExcessCash + extraCashReversed);

          // Determine the fraction of supplier cost that was actually released to supplier.balance for this sale
          const releasedRatio = sale.cash_basis_tracking
            ? (sale.total_amount > 0 ? Math.min(1, Math.max(0, (sale.collected_amount ?? 0) / sale.total_amount)) : (sale.payment_type === 'cash' ? 1 : 0))
            : (sale.payment_type === 'cash' ? 1 : (sale.collected_amount && sale.total_amount > 0 ? Math.min(1, sale.collected_amount / sale.total_amount) : 0));

          const items = await db.saleItems.where('sale_id').equals(id).toArray();
          for (const item of items) {
            const product = await db.products.get(item.product_id);
            if (product) {
              await db.products.update(item.product_id, {
                stock_quantity: product.stock_quantity + item.quantity
              });
              await db.inventoryLogs.add({
                product_id: item.product_id,
                change_amount: item.quantity,
                reason: 'refund',
                notes: `إرجاع وإلغاء الفاتورة #${id}`,
                created_at: new Date().toISOString()
              });

              // Reverse only the supplier balance portion that was previously credited
              if (product.supplier_id && releasedRatio > 0) {
                const supplier = await db.suppliers.get(product.supplier_id);
                if (supplier) {
                  const reverseAmount = product.cost_price * item.quantity * releasedRatio;
                  await db.suppliers.update(product.supplier_id, {
                    balance: Number((supplier.balance - reverseAmount).toFixed(2))
                  });
                }
              }
            }
          }

          let customerNameForLog = sale.customer_name || '';
          let refundedDebtAmount = getSaleCheckoutCreditRemaining(sale);

          if (sale.customer_id) {
            const customer = await db.customers.get(sale.customer_id);
            if (customer) {
              customerNameForLog = customer.name;
              const rawDebtDelta = saleDebts.length > 0
                ? saleDebts.reduce((sum, d) => sum + (d.type === 'purchase' ? d.amount : -d.amount), 0)
                : (sale.payment_type === 'debt' ? (sale.remaining_amount ?? sale.total_amount) : 0);

              refundedDebtAmount = Math.max(0, roundMoney(rawDebtDelta - extraCashReversed));
              const effectiveBalanceReduction = roundMoney(rawDebtDelta - extraCashReversed);

              if (effectiveBalanceReduction !== 0) {
                await db.customers.update(sale.customer_id, {
                  balance: roundMoney(customer.balance - effectiveBalanceReduction)
                });
              }

              if (extraCashReversed > 0) {
                const updatedBal = roundMoney(customer.balance - effectiveBalanceReduction);
                await db.debts.add({
                  customer_id: sale.customer_id,
                  amount: 0,
                  type: 'payment',
                  is_non_cash: true,
                  created_at: new Date().toISOString(),
                  previous_balance: customer.balance,
                  new_balance: updatedBal,
                  notes: `إلغاء الفاتورة #${id} وإرجاع مبلغ (${formatPrice(extraCashReversed)}) نقداً من الصندوق للعميل`
                });
              }
            }
          }

          await db.debts.where('sale_id').equals(id).delete();

          if (db.saleRefunds) {
            await db.saleRefunds.add({
              sale_id: id,
              customer_id: sale.customer_id ?? null,
              customer_name: customerNameForLog || (sale.customer_id ? `عميل #${sale.customer_id}` : 'زبون نقدي عام'),
              total_amount: Number(sale.total_amount || 0),
              payment_type: sale.payment_type,
              refunded_cash_amount: totalCashRefunded,
              checkout_cash_amount: checkoutCash,
              sale_linked_excess_cash: saleLinkedExcessCash,
              extra_cash_reversed: extraCashReversed,
              refunded_debt_amount: refundedDebtAmount,
              sale_created_at: sale.created_at,
              refunded_at: new Date().toISOString(),
              notes: extraCashReversed > 0
                ? 'إلغاء فاتورة آجلة مسددة مع إرجاع النقدية من الصندوق'
                : 'إلغاء فاتورة وإرجاع البضاعة للمخزون',
              cash_box_id: sale.cash_box_id ?? effectiveOperationBoxId,
              user_id: activeUser?.id,
              user_name: activeUser?.name || 'المدير العام',
            });
          }

          await db.saleItems.where('sale_id').equals(id).delete();
          await db.sales.delete(id);
        }
      );

      showNotification('تم إلغاء العملية، استعادة المخزون، وتحديث الصندوق والديون بنجاح');
    } catch (err) {
      console.error("Failed to refund sale:", err);
      showNotification('خطأ في إلغاء العملية', 'error');
    }
    setConfirmAction(null);
  };

  const handleRefundSale = async (id: number) => {
    const sale = await db.sales.get(id);
    if (!sale) return;
    const checkoutCash = getSaleCheckoutCashPaid(sale);
    const laterCollected = Math.max(
      0,
      roundMoney((sale.collected_amount !== undefined ? Number(sale.collected_amount) : checkoutCash) - checkoutCash)
    );

    if (laterCollected > 0 && sale.customer_id) {
      setConfirmAction({
        title: 'إلغاء فاتورة مسددة مسبقاً',
        message: `هذه الفاتورة سبق وأن سدد العميل منها مبلغ ${formatPrice(laterCollected)} عبر سداد الديون. عند الإلغاء، هل تم تسليم المبلغ للعميل نقداً من الصندوق أم إبقائه كرصيد دائن للعميل؟`,
        confirmLabel: 'إلغاء وإرجاع الكاش من الصندوق',
        onConfirm: () => executeRefundSale(id, true),
        secondaryLabel: 'إلغاء وإبقاء الرصيد للعميل',
        onSecondaryConfirm: () => executeRefundSale(id, false),
      });
      return;
    }

    setConfirmAction({
      title: 'إلغاء عملية بيع',
      message: checkoutCash > 0
        ? `هل أنت متأكد من إلغاء هذه العملية؟ سيتم استعادة المخزون وخصم (${formatPrice(checkoutCash)}) المرتجع نقداً من الصندوق${sale.customer_id ? ' وعكس أي مديونية مرتبطة' : ''}.`
        : 'هل أنت متأكد من إلغاء هذه العملية؟ سيتم استعادة المخزون وعكس الديون من الصندوق وحساب العميل.',
      confirmLabel: 'تأكيد الإلغاء والإرجاع',
      onConfirm: () => executeRefundSale(id, false),
    });
  };

  const updateStoreName = async (newName: string) => {
    try {
      const existing = await db.settings.where('key').equals('storeName').first();
      if (existing) {
        await db.settings.update(existing.id!, { value: newName });
      } else {
        await db.settings.add({ key: 'storeName', value: newName });
      }
      setStoreName(newName);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('cache_clientStoreName', newName);
      }
      showNotification('تم تحديث اسم النشاط التجاري');
    } catch (err) {
      console.error("Failed to update store name:", err);
      showNotification('خطأ في تحديث اسم النشاط التجاري', 'error');
    }
  };

  const updateCurrency = async (newCurrency: string) => {
    const existing = await db.settings.where('key').equals('currency').first();
    if (existing) {
      await db.settings.update(existing.id!, { value: newCurrency });
    } else {
      await db.settings.add({ key: 'currency', value: newCurrency });
    }
    setCurrency(newCurrency);

    showNotification('تم تحديث العملة');
  };

  const updateRoundingFactor = async (factor: number | null, silent: boolean = false) => {
    const existing = await db.settings.where('key').equals('roundingFactor').first();
    if (existing) {
      await db.settings.update(existing.id!, { value: factor });
    } else {
      await db.settings.add({ key: 'roundingFactor', value: factor });
    }
    setRoundingFactor(factor);
    if (!silent) showNotification('تم تحديث إعدادات التقريب');
  };

  const updatePermissionsEnabled = async (enabled: boolean) => {
    const existing = await db.settings.where('key').equals('permissionsEnabled').first();
    if (existing) {
      await db.settings.update(existing.id!, { value: enabled });
    } else {
      await db.settings.add({ key: 'permissionsEnabled', value: enabled });
    }
    setPermissionsEnabled(enabled);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('cache_permissionsEnabled', String(enabled));
    }
    if (enabled) {
      showNotification('🛡️ تم تفعيل نظام حماية وصلاحيات الكاشير', 'success');
    } else {
      showNotification('🔓 تم تعطيل صلاحيات الكاشير (العمل بحرية دون طلب الرمز في الحركات)', 'success');
    }
  };

  const updateAppLockEnabled = async (val: boolean) => {
    setAppLockEnabled(val);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('cache_appLockEnabled', String(val));
    }
    const existing = await db.settings.where('key').equals('appLockEnabled').first();
    if (existing) {
      await db.settings.update(existing.id!, { value: val });
    } else {
      await db.settings.add({ key: 'appLockEnabled', value: val });
    }
    if (val) {
      sessionStorage.setItem('session_app_unlocked', 'true');
      showNotification('🔐 تم تفعيل قفل النظام (سيطبق عند إعادة فتح البرنامج)', 'success');
    } else {
      showNotification('🔓 تم إلغاء قفل فتح البرنامج', 'success');
    }
  };

  const updateAdminPin = async (newPin: string) => {
    let pinToStore = '';
    if (newPin) {
      pinToStore = await hashPIN(newPin);
    }
    const existing = await db.settings.where('key').equals('adminPin').first();
    if (existing) {
      await db.settings.update(existing.id!, { value: pinToStore });
    } else {
      await db.settings.add({ key: 'adminPin', value: pinToStore });
    }
    setAdminPin(pinToStore);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('cache_adminPin', pinToStore);
    }
  };

  const updateProtectedActions = async (actions: Record<string, boolean>) => {
    const existing = await db.settings.where('key').equals('protectedActions').first();
    if (existing) {
      await db.settings.update(existing.id!, { value: actions });
    } else {
      await db.settings.add({ key: 'protectedActions', value: actions });
    }
    setProtectedActions(actions);
  };

  const pinModalSucceededRef = useRef(false);

  const verifyAdminPermission = (actionType: string, onSuccess: () => void, title = 'التحقق من صلاحية المدير') => {
    if (actionType === 'security_settings') {
      // Single-device Owner with no Admin PIN configured yet can open Security Center directly
      if (!activeUser && !adminPin) {
        onSuccess();
        return;
      }
      // Otherwise require General Manager PIN (or setup_first if employee is trying to elevate without PIN)
    } else if (actionType === 'settlement') {
      const allowedByMatrix = isUserActionAllowed({
        actionType: 'settlement',
        activeUser,
        legacyProtectedActions: protectedActions,
        legacyPermissionsEnabled: permissionsEnabled,
      });
      const assignedId = activeUser?.assigned_cash_box_id;
      const settlingOwnBox =
        !activeUser ||
        activeUser.role === 'admin' ||
        assignedId == null ||
        settlementTargetBoxId === assignedId;
      if (allowedByMatrix && settlingOwnBox) {
        onSuccess();
        return;
      }
    } else if (
      isUserActionAllowed({
        actionType,
        activeUser,
        legacyProtectedActions: protectedActions,
        legacyPermissionsEnabled: permissionsEnabled,
      })
    ) {
      onSuccess();
      return;
    }

    if (!adminPin) {
      pinModalSucceededRef.current = false;
      setPinModal({
        isOpen: true,
        actionType: 'setup_first',
        onSuccess: onSuccess,
        title: '🔑 إنشاء رمز حماية المدير (لأول مرة)',
        description: 'الرجاء تعيين رمز مرور أو كلمة سر خاصة بالمدير لحماية الإجراءات الحساسة والنظام. يرجى حفظ هذا الرمز جيداً.',
        inputVal: '',
        error: ''
      });
      return;
    }

    let actionDesc = 'الرجاء إدخال رمز الأمان للمتابعة';
    if (actionType === 'security_settings') actionDesc = 'الوصول لتهيئة إعدادات الأمان وتغيير الرمز';
    else if (actionType === 'analytics') actionDesc = 'رؤية الأرباح والتقارير المالية والتحليلات الذكية';
    else if (actionType === 'settings') actionDesc = 'الوصول لإعدادات النظام والنسخ الاحتياطي وإعادة الضبط';
    else if (actionType === 'delete_sale') actionDesc = 'تأكيد صلاحية حذف أو تعديل فاتورة بيع من السجل';
    else if (actionType === 'edit_product') actionDesc = 'تأكيد صلاحية تعديل أسعار المنتجات أو حذف السلع من المخزن';
    else if (actionType === 'cash_withdrawal') actionDesc = 'الموافقة على سحب مبلغ كاش أو سلفة من الصندوق';
    else if (actionType === 'settlement') actionDesc = 'صلاحية تصفية وردية الكاش وتسوية المبيعات اليومية';
    else if (actionType === 'supplier_payment') actionDesc = 'تسجيل دفعة مالية جديدة للمورد أو تسوية حسابه المالي';
    else if (actionType === 'smart_import') actionDesc = 'الوصول لأداة الاستيراد الذكية لرفع أو استيراد البيانات بالفاتورة والباركود';
    else if (actionType === 'debt_sale') actionDesc = 'الموافقة على إتمام عملية البيع بالآجل / الدَّيْن للزبون';
    else if (actionType === 'customer_adjustment') actionDesc = 'تعديل وتصفية رصيد مديونية العميل بشكل استثنائي';
    else if (actionType === 'discount_application') actionDesc = 'تأكيد صلاحية تطبيق خصم أو تغيير أسعار الفاتورة';
    else if (actionType === 'reset_database') actionDesc = 'تأكيد صلاحية تصفية ومسح بيانات القاعدة بالكامل';
    else if (actionType === 'hide_dashboard_stats') actionDesc = 'عرض وفك حجب بطاقات الإحصائيات والأرقام المالية بالصفحة الرئيسية';
    else if (actionType === 'hide_dashboard_charts') actionDesc = 'عرض وفك حجب الرسوم والمخططات البيانية بالصفحة الرئيسية';
    else if (actionType === 'hide_dashboard_alerts') actionDesc = 'عرض وفك حجب شريط تنبيهات النواقص وتواريخ الانتهاء بالواجهة الرئيسية';
    else if (actionType === 'hide_dashboard_top_products') actionDesc = 'عرض وفك حجب قائمة الأصناف الأكثر مبيعاً ونسبة المساهمة بالواجهة الرئيسية';

    pinModalSucceededRef.current = false;
    setPinModal({
      isOpen: true,
      actionType: actionType,
      onSuccess: onSuccess,
      title: title,
      description: actionDesc,
      inputVal: '',
      error: ''
    });
  };

  // High-performance physical keyboard PIN input listener
  useEffect(() => {
    if (!pinModal.isOpen) {
      pinModalSucceededRef.current = false;
      return;
    }

    const completePinSuccessOnce = (callback: () => void) => {
      if (pinModalSucceededRef.current) return;
      pinModalSucceededRef.current = true;
      setPinModal(prev => ({ ...prev, isOpen: false }));
      callback();
    };

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (pinModalSucceededRef.current) return;

      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        setPinModal(p => {
          const newVal = p.inputVal + e.key;
          if (newVal.length > 32) return p;

          // Instant auto-unlock upon correct PIN match (only if not locked out)
          if (p.actionType !== 'setup_first') {
            const lockState = getPinLockoutState('admin_pin');
            if (!lockState.isLockedOut) {
              verifyPinMatches(newVal, adminPin).then(isMatch => {
                if (isMatch && !pinModalSucceededRef.current) {
                  resetPinFailures('admin_pin');
                  setTimeout(() => {
                    completePinSuccessOnce(p.onSuccess);
                  }, 30);
                }
              });
            }
          }
          return { ...p, inputVal: newVal, error: '' };
        });
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPinModal(p => ({ ...p, inputVal: p.inputVal.slice(0, -1), error: '' }));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (pinModal.actionType === 'setup_first') {
          if (pinModal.inputVal.length < 4) {
            setPinModal(p => ({ ...p, error: 'يجب أن تكون كلمة السر أو الرمز من 4 خانات على الأقل' }));
            return;
          }
          updateAdminPin(pinModal.inputVal);
          updatePermissionsEnabled(true);
          resetPinFailures('admin_pin');
          showNotification('🔑 تم تعيين رمز أمان المدير وتفعيل نظام الحماية بنجاح!');
          completePinSuccessOnce(pinModal.onSuccess);
        } else {
          const lockState = getPinLockoutState('admin_pin');
          if (lockState.isLockedOut) {
            setPinModal(p => ({ ...p, error: `⏳ تم إيقاف التحقق مؤقتاً لكثرة المحاولات الخاطئة. انتظر ${lockState.remainingSeconds} ثانية.` }));
            return;
          }
          verifyPinMatches(pinModal.inputVal, adminPin).then(isMatch => {
            if (isMatch) {
              resetPinFailures('admin_pin');
              completePinSuccessOnce(pinModal.onSuccess);
            } else {
              const nextLock = recordPinFailure('admin_pin');
              setPinModal(p => ({
                ...p,
                inputVal: '',
                error: nextLock.isLockedOut
                  ? `⛔ محاولات خاطئة متكررة! تم القفل لمدة ${nextLock.remainingSeconds} ثانية.`
                  : '❌ رمز المرور غير صحيح! الرجاء المحاولة مرة أخرى.'
              }));
            }
          });
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setPinModal(p => ({ ...p, isOpen: false }));
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [pinModal.isOpen, pinModal.inputVal, pinModal.actionType, pinModal.onSuccess, adminPin]);

  const exportData = async () => {
    try {
      const allSettings = await db.settings.toArray();
      const safeSettings = allSettings.filter(s => !isSystemLicensingKey(s.key) && s.key !== 'adminPin');
      const rawUsers = db.appUsers ? await db.appUsers.toArray() : [];
      const sanitizedUsers = rawUsers.map(({ pin_hash: _p, password_hash: _pw, ...rest }) => ({
        ...rest,
        pin_hash: '',
        password_hash: '',
      }));

      const data = {
        products: await db.products.toArray(),
        customers: await db.customers.toArray(),
        suppliers: await db.suppliers.toArray(),
        supplierPayments: await db.supplierPayments.toArray(),
        sales: await db.sales.toArray(),
        saleItems: await db.saleItems.toArray(),
        debts: await db.debts.toArray(),
        inventoryLogs: await db.inventoryLogs.toArray(),
        settings: safeSettings,
        notes: await db.notes.toArray(),
        expenses: db.expenses ? await db.expenses.toArray() : [],
        salesSettlements: db.salesSettlements ? await db.salesSettlements.toArray() : [],
        cashWithdrawals: db.cashWithdrawals ? await db.cashWithdrawals.toArray() : [],
        saleRefunds: db.saleRefunds ? await db.saleRefunds.toArray() : [],
        cashBoxes: db.cashBoxes ? await db.cashBoxes.toArray() : [],
        cashBoxTransfers: db.cashBoxTransfers ? await db.cashBoxTransfers.toArray() : [],
        appUsers: sanitizedUsers,
        vouchers: db.vouchers ? await db.vouchers.toArray() : [],
        stockTransfers: db.stockTransfers ? await db.stockTransfers.toArray() : [],
        stockAllocations: db.stockAllocations ? await db.stockAllocations.toArray() : [],
        aiConversations: db.aiConversations ? await db.aiConversations.toArray() : [],
        aiMessages: db.aiMessages ? await db.aiMessages.toArray() : [],
        knowledgeDocuments: db.knowledgeDocuments ? await db.knowledgeDocuments.toArray() : [],
        documentChunks: db.documentChunks ? await db.documentChunks.toArray() : [],
        aiFeedback: db.aiFeedback ? await db.aiFeedback.toArray() : [],
        aiTrainingData: db.aiTrainingData ? await db.aiTrainingData.toArray() : []
      };
      const jsonString = JSON.stringify(data, null, 2);
      const fileName = `${storeName || 'المتجر'}_بيانات_${getLocalDateString()}.json`;

      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const res = await saveFileToDevice(blob, fileName, 'application/json');
      
      if (res.success) {
        // Update last backup date
        const now = new Date().toISOString();
        const existing = await db.settings.where('key').equals('lastBackupDate').first();
        if (existing && existing.id) {
          await db.settings.update(existing.id, { value: now });
        } else {
          await db.settings.add({ key: 'lastBackupDate', value: now });
        }
        setLastBackupDate(now);
        showNotification('تم تصدير نسخة احتياطية (JSON) بنجاح وحفظها على جهازك 📥', 'success');
      } else {
        showNotification('تعذر حفظ ملف النسخة الاحتياطية على جهازك', 'error');
      }
    } catch (err: any) {
      console.error('Export Data error:', err);
      showNotification('حدث خطأ أثناء تصدير البيانات: ' + (err.message || ''), 'error');
    }
  };

  const handleImportPython = async () => {
    if (window.pywebview && window.pywebview.api) {
      try {
        const content = await window.pywebview.api.select_file();
        if (!content) {
          showNotification('تم إلغاء استيراد الملف', 'error');
          return;
        }
        
        let data;
        try {
          data = JSON.parse(content);
        } catch (e) {
          showNotification('الملف ليس بتنسيق JSON صحيح', 'error');
          return;
        }

        const { isEncryptedBackup } = await import('./services/security/encryptedBackup');
        if (isEncryptedBackup(data)) {
          setEncryptedBackupPayload(data);
          setShowDecryptBackupModal(true);
          return;
        }

        const { importAndRepairDatabaseOffline } = await import('./services/dataSanitizer');
        const { report, success } = await importAndRepairDatabaseOffline(data, 'replace');
        if (success) {
          setAuditReport(report);
          setShowAuditModal(true);
          showNotification('تم استيراد ومعالجة قاعدة البيانات بنجاح!');
        } else {
          showNotification('فشل استيراد قاعدة البيانات', 'error');
        }
      } catch (err) {
        console.error("Pywebview import failed:", err);
        showNotification('خطأ في استيراد البيانات', 'error');
      }
    }
  };

  const importData = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        // Import from Excel workbook into Database
        const [XLSX, { convertExcelToDatabaseJson, importAndRepairDatabaseOffline }, buffer] = await Promise.all([
          import('xlsx'),
          import('./services/dataSanitizer'),
          file.arrayBuffer()
        ]);
        const wb = XLSX.read(buffer, { type: 'array' });
        const rawJson = convertExcelToDatabaseJson(wb);
        const { report, success } = await importAndRepairDatabaseOffline(rawJson, 'replace');
        if (success) {
          setAuditReport(report);
          setShowAuditModal(true);
          showNotification('تم تحويل واستيراد ملف Excel إلى قاعدة البيانات ومعالجة الأخطاء بنجاح!', 'success');
        } else {
          showNotification('فشل تحويل ملف Excel', 'error');
        }
      } else {
        // Import from JSON database file
        const reader = new FileReader();
        reader.onload = async (event) => {
          try {
            const data = JSON.parse(event.target?.result as string);
            const [{ isEncryptedBackup }, { importAndRepairDatabaseOffline }] = await Promise.all([
              import('./services/security/encryptedBackup'),
              import('./services/dataSanitizer')
            ]);
            
            // Check if this is a secure password-protected backup
            if (isEncryptedBackup(data)) {
              setEncryptedBackupPayload(data);
              setShowDecryptBackupModal(true);
              return;
            }

            const { report, success } = await importAndRepairDatabaseOffline(data, 'replace');
            if (success) {
              setAuditReport(report);
              setShowAuditModal(true);
              showNotification('تم استيراد وتدقيق قاعدة البيانات بنجاح!', 'success');
            } else {
              showNotification('فشل استيراد الملف', 'error');
            }
          } catch (err) {
            showNotification('صيغة ملف JSON غير صحيحة', 'error');
          }
        };
        reader.readAsText(file);
      }
    } catch (err: any) {
      showNotification('خطأ في استيراد الملف: ' + err.message, 'error');
    }
  };

  const forceLocalDiskBackup = async () => {
    const headers = await getBackupAuthHeaders(true);
    if (!headers) {
      showNotification('يرجى تسجيل الدخول بحساب Google أولاً لتنفيذ النسخ الاحتياطي الآمن على الخادم.', 'error');
      return;
    }
    try {
      setIsBackupSyncing(true);
      const safeSettings = appSettings.filter(s => !isSystemLicensingKey(s.key) && s.key !== 'adminPin');
      const rawUsers = db.appUsers ? await db.appUsers.toArray() : [];
      const safeUsers = rawUsers.map(({ pin_hash: _p, password_hash: _pw, ...rest }) => rest);
      const data = {
        products,
        customers,
        suppliers,
        supplierPayments: db.supplierPayments ? await db.supplierPayments.toArray() : [],
        sales: await db.sales.toArray(),
        saleItems: db.saleItems ? await db.saleItems.toArray() : [],
        debts: db.debts ? await db.debts.toArray() : [],
        expenses: db.expenses ? await db.expenses.toArray() : [],
        salesSettlements: db.salesSettlements ? await db.salesSettlements.toArray() : [],
        cashWithdrawals: db.cashWithdrawals ? await db.cashWithdrawals.toArray() : [],
        saleRefunds: db.saleRefunds ? await db.saleRefunds.toArray() : [],
        cashBoxes: db.cashBoxes ? await db.cashBoxes.toArray() : [],
        cashBoxTransfers: db.cashBoxTransfers ? await db.cashBoxTransfers.toArray() : [],
        appUsers: safeUsers,
        inventoryLogs: db.inventoryLogs ? await db.inventoryLogs.toArray() : [],
        settings: safeSettings,
        notes,
        aiConversations: db.aiConversations ? await db.aiConversations.toArray() : [],
        aiMessages: db.aiMessages ? await db.aiMessages.toArray() : [],
        knowledgeDocuments: db.knowledgeDocuments ? await db.knowledgeDocuments.toArray() : [],
        documentChunks: db.documentChunks ? await db.documentChunks.toArray() : [],
        aiFeedback: db.aiFeedback ? await db.aiFeedback.toArray() : [],
        aiTrainingData: db.aiTrainingData ? await db.aiTrainingData.toArray() : []
      };
      const response = await fetch('/api/backup', {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });
      if (response.ok) {
        await fetchBackupStatus();
        showNotification('تم تحديث وحفظ كافة بيانات النظام على القرص بنجاح!');
      } else {
        showNotification('فشل تحديث قاعدة البيانات التلقائية', 'error');
      }
    } catch (err: any) {
      showNotification('خطأ في إرسال النسخة الاحتياطية للقرص', 'error');
    } finally {
      setIsBackupSyncing(false);
    }
  };


  const resetDatabase = async () => {
    verifyAdminPermission('reset_database', () => {
      setConfirmAction({
        title: 'إعادة ضبط البرنامج (تصفير البيانات)',
        message: 'هل تريد مسح كافة سجلات المبيعات والمنتجات والزبائن محلياً؟ يمكنك اختيار (تصفير محلي فقط) أو (تصفير محلي مع حذف التخزين السحابي المرتبط نهائياً).',
        confirmLabel: 'تصفير محلي فقط 💾',
        secondaryLabel: 'تصفير محلي + حذف التخزين السحابي نهائياً 🗑️',
        onConfirm: async () => {
          await executeLocalReset(false);
        },
        onSecondaryConfirm: async () => {
          await executeLocalReset(true);
        }
      });
    }, '⚠️ تصفية وإعادة ضبط البيانات');
  };

  const executeLocalReset = async (deleteCloud: boolean) => {
    try {
      if (deleteCloud) {
        const wsId = workspaceMeta?.workspaceId || workspaceEntitlement?.workspaceId;
        const wsCode = workspaceMeta?.workspaceCode || workspaceEntitlement?.workspaceCode;
        if (wsId) {
          const { deleteCloudWorkspace } = await import('./services/workspaceCloud');
          await deleteCloudWorkspace(wsId, wsCode);
        }
      }

      await db.transaction('rw', [
        db.products, 
        db.customers, 
        db.suppliers, 
        db.supplierPayments, 
        db.sales, 
        db.saleItems, 
        db.debts, 
        db.expenses,
        db.salesSettlements,
        db.cashWithdrawals,
        db.saleRefunds,
        db.cashBoxes,
        db.cashBoxTransfers,
        db.appUsers,
        db.inventoryLogs, 
        db.settings, 
        db.notes
      ], async () => {
        await db.products.clear();
        await db.customers.clear();
        await db.suppliers.clear();
        if (db.supplierPayments) await db.supplierPayments.clear();
        await db.sales.clear();
        if (db.saleItems) await db.saleItems.clear();
        if (db.debts) await db.debts.clear();
        if (db.expenses) await db.expenses.clear();
        if (db.salesSettlements) await db.salesSettlements.clear();
        if (db.cashWithdrawals) await db.cashWithdrawals.clear();
        if (db.saleRefunds) await db.saleRefunds.clear();
        if (db.cashBoxes) await db.cashBoxes.clear();
        if (db.cashBoxTransfers) await db.cashBoxTransfers.clear();
        if (db.appUsers) await db.appUsers.clear();
        if (db.inventoryLogs) await db.inventoryLogs.clear();
        if (db.notes) await db.notes.clear();
        await db.settings.filter(s => 
          s.key !== 'isFirstRun' && 
          s.key !== 'storeName' && 
          s.key !== 'adminPin' && 
          !isSystemLicensingKey(s.key)
        ).delete();
      });

      await clearWorkspaceEntitlement();
      setWorkspaceEntitlement(null);
      setWorkspaceMeta(null);
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('__SYS_PRIMARY_WORKSPACE_META__');
        localStorage.removeItem('__WS_PENDING_SYNC_QUEUE__');
        localStorage.removeItem('__WS_APPLIED_LEDGER_IDS__');
      }

      await ensureDefaultMainCashBox();
      setSessionActiveUser(null);
      setSelectedCashBoxId(null);
      showNotification(deleteCloud ? 'تم تصفير البيانات المحلية وحذف التخزين السحابي وإعادة الضبط بنجاح 🗑️✨' : 'تم تصفير البيانات المحلية بنجاح مع الاحتفاظ بالترخيص والبيانات السحابية 🔒', 'success');
      setConfirmAction(null);
      setTimeout(() => window.location.reload(), 1000);
    } catch (err: any) {
      console.error('Reset database error:', err);
      showNotification(err?.message || 'حدث خطأ أثناء إعادة الضبط', 'error');
      setConfirmAction(null);
    }
  };

  const printReceipt = async (sale: any) => {
    try {
      let items: any[] = [];
      if (sale.items) {
        try {
          items = typeof sale.items === 'string' ? JSON.parse(sale.items) : sale.items;
        } catch (e) {
          items = [];
        }
      }

      // If items array is empty and sale has a valid ID, query db.saleItems & db.products
      if ((!Array.isArray(items) || items.length === 0) && sale.id) {
        const dbSaleItems = await db.saleItems.where('sale_id').equals(Number(sale.id)).toArray();
        if (dbSaleItems && dbSaleItems.length > 0) {
          const productIds = dbSaleItems.map(si => si.product_id).filter(Boolean);
          const prods = productIds.length > 0 ? await db.products.where('id').anyOf(productIds).toArray() : [];
          const prodMap = new Map(prods.map(p => [p.id, p]));
          items = dbSaleItems.map(si => {
            const p = prodMap.get(si.product_id);
            return {
              name: p?.name || 'صنف',
              quantity: si.quantity,
              price: si.price_at_sale,
              unit: p?.unit || ''
            };
          });
        }
      }

      const customer = customers.find(c => c.id === sale.customer_id) || (showCustomerDetails?.id === sale.customer_id ? showCustomerDetails : undefined);
      
      setActiveReceiptData({
        sale: {
          ...sale,
          items
        },
        items,
        customerName: sale.customer_name || customer?.name || showCustomerDetails?.name || 'زبون نقدي',
        customerPhone: customer?.phone || showCustomerDetails?.phone || ''
      });
      setReceiptModalOpen(true);
    } catch (err) {
      console.error('Error opening receipt preview:', err);
      showNotification('حدث خطأ أثناء إعداد بطاقة الإيصال للمعاينة', 'error');
    }
  };

  const handleDownloadPDF = (
    customer: Customer,
    customEntries?: any[],
    customStats?: { totalPurchased: number; totalPaid: number },
    customMonthLabel?: string
  ) => {
    const entriesToRender = customEntries || ledgerEntries;
    const statsToRender = customStats || customerStats;
    const label = customMonthLabel || 'كشف الحساب الكامل';

    const element = document.createElement('div');
    element.innerHTML = `
      <div dir="rtl" style="font-family: 'Cairo', Arial, sans-serif; padding: 30px; color: #1e293b;">
        <div style="text-align: center; border-bottom: 3px double #000; margin-bottom: 25px; padding-bottom: 12px;">
          <h1 style="margin: 0; font-size: 24px; color: #047857;">${escapeHtml(storeName)} - كشف حساب</h1>
          <p style="margin: 4px 0 0 0; font-size: 13px; color: #64748b;">${escapeHtml(label)}</p>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #94a3b8;">تاريخ الإصدار: ${escapeHtml(formatDateTimeWithDay(new Date()))}</p>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 14px; background: #f8fafc; padding: 12px; border-radius: 8px;">
          <div><strong>الزبون:</strong> ${escapeHtml(customer.name)}</div>
          <div><strong>الهاتف:</strong> ${escapeHtml(customer.phone || 'غير مسجل')}</div>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
          <thead>
            <tr style="background: #f1f5f9;">
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: right;">التاريخ</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: right;">البيان</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: right; color: #dc2626;">مدين (+)</th>
              <th style="border: 1px solid #cbd5e1; padding: 8px; text-align: right; color: #059669;">دائن (-)</th>
            </tr>
          </thead>
          <tbody>
            ${entriesToRender.map(entry => {
              let itemsHtml = '';
              let title = '';
              let debit = '-';
              let credit = '-';

              if (entry.entryType === 'sale') {
                if (entry.items) {
                  try {
                    const items = typeof entry.items === 'string' ? JSON.parse(entry.items) : entry.items;
                    if (Array.isArray(items) && items.length > 0) {
                      itemsHtml = `<div style="font-size: 10px; color: #64748b; margin-top: 3px;">
                        الأصناف: ${items.map((item: any) => `${escapeHtml(item.name)}${item.quantity > 1 ? ` (×${escapeHtml(item.quantity)})` : ''}`).join('، ')}
                      </div>`;
                    }
                  } catch (e) {}
                }
                title = `فاتورة مشتريات #${escapeHtml(entry.id)}${itemsHtml}`;
                debit = `${escapeHtml(entry.total_amount)} ${escapeHtml(currency)}`;
              } else {
                if (entry.amount === 0) {
                  title = escapeHtml(entry.notes || 'ملاحظة عامة');
                } else if (entry.type === 'purchase') {
                  title = entry.notes ? `زيادة مديونية: ${escapeHtml(entry.notes)}` : 'زيادة مديونية';
                  debit = `${escapeHtml(entry.amount)} ${escapeHtml(currency)}`;
                } else {
                  title = entry.notes ? `دفعة: ${escapeHtml(entry.notes)}` : 'سداد مبلغ';
                  credit = `${escapeHtml(entry.amount)} ${escapeHtml(currency)}`;
                }
              }

              return `
                <tr>
                  <td style="border: 1px solid #e2e8f0; padding: 8px; text-align: right; white-space: nowrap;">${escapeHtml(formatDateWithDay(entry.created_at))}</td>
                  <td style="border: 1px solid #e2e8f0; padding: 8px; text-align: right;">${title}</td>
                  <td style="border: 1px solid #e2e8f0; padding: 8px; text-align: right; font-weight: bold; color: ${debit !== '-' ? '#dc2626' : '#94a3b8'};">${debit}</td>
                  <td style="border: 1px solid #e2e8f0; padding: 8px; text-align: right; font-weight: bold; color: ${credit !== '-' ? '#059669' : '#94a3b8'};">${credit}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
        <div style="margin-top: 25px; float: left; width: 280px; background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0;">
          <div style="display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px;"><span>إجمالي المشتريات:</span> <span style="font-weight: bold;">${escapeHtml(statsToRender.totalPurchased)} ${escapeHtml(currency)}</span></div>
          <div style="display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px;"><span>إجمالي المدفوعات:</span> <span style="font-weight: bold; color: #059669;">${escapeHtml(statsToRender.totalPaid)} ${escapeHtml(currency)}</span></div>
          <div style="display: flex; justify-content: space-between; padding: 8px 0 0 0; font-weight: bold; font-size: 14px; border-top: 2px solid #cbd5e1; margin-top: 8px;">
            <span>الرصيد المتبقي:</span> 
            <span style="color: ${customer.balance > 0 ? '#dc2626' : customer.balance < 0 ? '#059669' : '#475569'};">${escapeHtml(customer.balance)} ${escapeHtml(currency)}</span>
          </div>
        </div>
      </div>
    `;
    
    const fileName = `كشف_حساب_${customer.name}_${getLocalDateString()}.pdf`;
    exportHtmlToPdfFile(element, fileName, {
      margin: 0.4,
      format: 'a4',
      orientation: 'portrait'
    });
  };

  const handleDownloadInventoryPDF = async () => {
    const allProducts = await db.products.toArray();
    const element = document.createElement('div');
    element.innerHTML = `
      <div dir="rtl" style="font-family: Arial, sans-serif; padding: 30px;">
        <div style="text-align: center; border-bottom: 3px double #000; margin-bottom: 30px; padding-bottom: 10px;">
          <h1>${escapeHtml(storeName)} - تقرير المخزون</h1>
          <p>تاريخ الإصدار: ${escapeHtml(formatDateTimeWithDay(new Date()))}</p>
        </div>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f2f2f2;">
              <th style="border: 1px solid #000; padding: 8px; text-align: right;">المنتج</th>
              <th style="border: 1px solid #000; padding: 8px; text-align: right;">التصنيف</th>
              <th style="border: 1px solid #000; padding: 8px; text-align: right;">سعر التكلفة</th>
              <th style="border: 1px solid #000; padding: 8px; text-align: right;">سعر البيع</th>
              <th style="border: 1px solid #000; padding: 8px; text-align: right;">الكمية</th>
            </tr>
          </thead>
          <tbody>
            ${allProducts.map(p => `
              <tr>
                <td style="border: 1px solid #000; padding: 8px; text-align: right;">${escapeHtml(p.name)}</td>
                <td style="border: 1px solid #000; padding: 8px; text-align: right;">${escapeHtml(p.category)}</td>
                <td style="border: 1px solid #000; padding: 8px; text-align: right;">${escapeHtml(p.cost_price)} ${escapeHtml(currency)}</td>
                <td style="border: 1px solid #000; padding: 8px; text-align: right;">${escapeHtml(p.sale_price)} ${escapeHtml(currency)}</td>
                <td style="border: 1px solid #000; padding: 8px; text-align: right;">${escapeHtml(p.stock_quantity)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    
    const fileName = `تقرير_المخزون_${getLocalDateString()}.pdf`;
    exportHtmlToPdfFile(element, fileName, {
      margin: 0.5,
      format: 'letter',
      orientation: 'portrait'
    });
  };

  const handleShareWhatsApp = (customer: Customer, stats?: any, monthLabel?: string) => {
    const currentStats = stats || customerStats;
    const statusText = customer.balance > 0
      ? `🔴 *المبلغ المتبقي المستحق:* ${formatPrice(customer.balance)}`
      : customer.balance < 0
      ? `🟢 *رصيد دائن مقدّم متوفر:* ${formatPrice(Math.abs(customer.balance))}`
      : `✅ *الحساب خالص تماماً (0 ${currency})*`;

    const monthInfo = monthLabel && monthLabel !== 'كشف الحساب الكامل' ? `\n📅 *الفترة:* ${monthLabel}` : '';
    const purchasesInfo = currentStats.totalPurchased > 0 ? `\n🛒 *إجمالي المشتريات للفترة:* ${formatPrice(currentStats.totalPurchased)}` : '';
    const paymentsInfo = currentStats.totalPaid > 0 ? `\n💰 *إجمالي المسدد للفترة:* ${formatPrice(currentStats.totalPaid)}` : '';

    const message = `🧾 *كشف حساب رسمي - ${storeName}*
👤 *العميل المكرم:* ${customer.name}
📱 *رقم الهاتف:* ${customer.phone || 'غير مسجل'}${monthInfo}${purchasesInfo}${paymentsInfo}
----------------------------------
📌 ${statusText}

شاكرين لكم حسن تعاونكم ودائمين في خدمتكم 🌹
📞 للتواصل مع المتجر: ${storePhone || 'عبر هذا الرقم'}`;

    const phoneNum = customer.phone ? customer.phone.replace(/\D/g, '') : '';
    const whatsappUrl = `https://wa.me/${phoneNum}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const printStatement = (
    customer: Customer,
    customEntries?: any[],
    customStats?: { totalPurchased: number; totalPaid: number },
    customMonthLabel?: string
  ) => {
    setActiveStatementPrintData({
      customer,
      entries: customEntries || ledgerEntries,
      stats: customStats || customerStats,
      monthLabel: customMonthLabel || 'كشف الحساب الكامل'
    });
    setStatementPrintModalOpen(true);
  };

  const handleQuickPrintCustomerStatement = async (customer: Customer) => {
    try {
      const customerSales = await db.sales
        .where('customer_id')
        .equals(customer.id!)
        .reverse()
        .toArray();
      
      const saleIds = customerSales.map(s => s.id!).filter(Boolean);
      const allItems = saleIds.length > 0
        ? await db.saleItems.where('sale_id').anyOf(saleIds).toArray()
        : [];

      const productIds = Array.from(new Set(allItems.map(si => si.product_id).filter(Boolean)));
      const relevantProducts = productIds.length > 0
        ? await db.products.where('id').anyOf(productIds).toArray()
        : [];
      const productMap = new Map(relevantProducts.map(p => [p.id, p]));

      const itemsBySaleId = new Map<number, any[]>();
      allItems.forEach(si => {
        const list = itemsBySaleId.get(si.sale_id) || [];
        list.push(si);
        itemsBySaleId.set(si.sale_id, list);
      });

      const salesWithItems = customerSales.map(s => {
        const sItems = itemsBySaleId.get(s.id!) || [];
        return {
          ...s,
          entryType: 'sale' as const,
          items: JSON.stringify(sItems.map(si => ({
            name: productMap.get(si.product_id)?.name || 'منتج محذوف',
            quantity: si.quantity,
            price: si.price_at_sale,
            unit: productMap.get(si.product_id)?.unit || ''
          })))
        };
      });

      const debts = await db.debts
        .where('customer_id')
        .equals(customer.id!)
        .reverse()
        .toArray();

      const debtsWithEntryType = debts.map(d => ({
        ...d,
        entryType: 'debt' as const
      }));

      const combined = [...salesWithItems, ...debtsWithEntryType].sort((a, b) => {
        const timeA = new Date(a.created_at || 0).getTime();
        const timeB = new Date(b.created_at || 0).getTime();
        return timeB - timeA;
      });

      let totalPurchased = 0;
      let totalPaid = 0;
      combined.forEach(entry => {
        if (entry.entryType === 'sale') {
          totalPurchased += entry.total_amount || 0;
          totalPaid += getSaleCheckoutCashPaid(entry);
        } else {
          if (entry.type === 'purchase') {
            totalPurchased += entry.amount || 0;
          } else if (entry.type === 'payment' || entry.amount > 0) {
            totalPaid += entry.amount || 0;
          }
        }
      });

      setActiveStatementPrintData({
        customer,
        entries: combined,
        stats: { totalPurchased, totalPaid },
        monthLabel: 'كشف الحساب الكامل'
      });
      setStatementPrintModalOpen(true);
    } catch (err) {
      console.error('Quick print error:', err);
      showNotification('حدث خطأ أثناء إعداد كشف الحساب للمعاينة والطباعة', 'error');
    }
  };

  const [supplierHistory, setSupplierHistory] = useState<{
    payments: any[];
    products: any[];
    inventoryLogs: any[];
    stats: {
      totalSoldQuantity: number;
      totalSoldValue: number;
      totalReceivedQuantity: number;
      totalReceivedValue: number;
      currentInventoryValue: number;
      currentInventoryStock: number;
      totalPayments: number;
      pendingDebtDues?: number;
      settledSoldValue?: number;
      totalAllDues?: number;
      netTotalWithInventory?: number;
      totalGrossWithInventory?: number;
    }
  }>({
    payments: [],
    products: [],
    inventoryLogs: [],
    stats: {
      totalSoldQuantity: 0,
      totalSoldValue: 0,
      totalReceivedQuantity: 0,
      totalReceivedValue: 0,
      currentInventoryValue: 0,
      currentInventoryStock: 0,
      totalPayments: 0,
      pendingDebtDues: 0,
      settledSoldValue: 0,
      totalAllDues: 0,
      netTotalWithInventory: 0,
      totalGrossWithInventory: 0
    }
  });

  const fetchSupplierHistory = async (supplier: any) => {
    const freshSupplier = (supplier?.id !== undefined ? await db.suppliers.get(supplier.id) : null) || supplier;
    const payments = await db.supplierPayments.where('supplier_id').equals(freshSupplier.id).toArray();
    const prods = await db.products.where('supplier_id').equals(freshSupplier.id).toArray();
    const [allSalesData, allSaleItemsData, allCustomersData] = await Promise.all([
      db.sales.toArray(),
      db.saleItems.toArray(),
      db.customers.toArray(),
    ]);
    const cashBasis = calculateSupplierAndCashBasisMetrics(
      [freshSupplier],
      prods,
      allSalesData,
      allSaleItemsData,
      payments,
      allCustomersData
    );
    const suppMetrics = freshSupplier.id !== undefined ? cashBasis.bySupplierId.get(freshSupplier.id) : undefined;
    
    const productIds = prods.map(p => p.id).filter(Boolean) as number[];
    let logs: any[] = [];
    if (productIds.length > 0) {
      logs = await db.inventoryLogs.where('product_id').anyOf(productIds).toArray();
    }

    // Attach product name and details to logs
    const logsWithProductInfo = logs.map(log => {
      const product = prods.find(p => p.id === log.product_id);
      return {
        ...log,
        product_name: product ? product.name : 'منتج غير معروف',
        cost_price: product ? product.cost_price : 0
      };
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Calculate advanced statistics
    const currentInventoryStock = prods.reduce((sum, p) => sum + (p.stock_quantity || 0), 0);
    const currentInventoryValue = prods.reduce((sum, p) => sum + ((p.stock_quantity || 0) * (p.cost_price || 0)), 0);
    
    // Total payments made
    const totalPayments = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    
    // Sold items calculation (all negative logs with reason = 'sale')
    const soldLogs = logs.filter(l => l.reason === 'sale');
    const canceledLogs = logs.filter(l => l.reason === 'sale_cancel');
    const totalSoldQuantity = soldLogs.reduce((sum, l) => sum + Math.abs(l.change_amount), 0) - canceledLogs.reduce((sum, l) => sum + l.change_amount, 0);
    
    // Calculate total cost value of sold items
    const totalSoldValue = soldLogs.reduce((sum, l) => {
      const product = prods.find(p => p.id === l.product_id);
      const cost = product ? product.cost_price : 0;
      return sum + (Math.abs(l.change_amount) * cost);
    }, 0) - canceledLogs.reduce((sum, l) => {
      const product = prods.find(p => p.id === l.product_id);
      const cost = product ? product.cost_price : 0;
      return sum + (l.change_amount * cost);
    }, 0);

    // Total supplied historically
    const totalReceivedQuantity = logs.filter(l => l.change_amount > 0 && l.reason !== 'sale_cancel').reduce((sum, l) => sum + l.change_amount, 0);
    const totalReceivedValue = logs.filter(l => l.change_amount > 0 && l.reason !== 'sale_cancel').reduce((sum, l) => {
      const product = prods.find(p => p.id === l.product_id);
      const cost = product ? product.cost_price : 0;
      return sum + (l.change_amount * cost);
    }, 0);

    const pendingDebtDues = suppMetrics ? suppMetrics.pendingDebtDues : 0;
    const settledSoldValue = suppMetrics ? suppMetrics.settledSoldCostValue : Math.max(0, totalSoldValue);
    const totalAllDues = suppMetrics ? suppMetrics.totalAllDues : Number(freshSupplier.balance || 0);
    const netTotalWithInventory = suppMetrics
      ? suppMetrics.netTotalWithInventory
      : (Number(freshSupplier.balance || 0) + pendingDebtDues + currentInventoryValue);
    const totalGrossWithInventory = suppMetrics
      ? suppMetrics.totalGrossWithInventory
      : (netTotalWithInventory + totalPayments);

    setSupplierHistory({
      payments,
      products: prods,
      inventoryLogs: logsWithProductInfo,
      stats: {
        totalSoldQuantity: Math.max(0, totalSoldQuantity),
        totalSoldValue: Math.max(0, totalSoldValue),
        totalReceivedQuantity,
        totalReceivedValue,
        currentInventoryValue,
        currentInventoryStock,
        totalPayments,
        pendingDebtDues,
        settledSoldValue,
        totalAllDues,
        netTotalWithInventory,
        totalGrossWithInventory
      }
    });
    
    setShowSupplierDetails(freshSupplier);
  };

  const handleAddSupplier = async (newSupplier: any, resetForm: () => void) => {
    if (!newSupplier.name) {
      showNotification('يرجى إدخال اسم المورد', 'error');
      return;
    }
    try {
      await db.suppliers.add({
        name: newSupplier.name,
        phone: newSupplier.phone,
        balance: Number(newSupplier.initialBalance) || 0
      });
      setShowAddSupplier(false);
      resetForm();
      showNotification('تم إضافة المورد بنجاح');
    } catch (err) {
      console.error("Failed to add supplier:", err);
      showNotification('خطأ في إضافة المورد', 'error');
    }
  };

  const handleSupplierPayment = async (data: any, resetForm: () => void) => {
    const { supplierPaymentAmount, supplierPaymentNotes, showVoucher } = data;
    if (!showSupplierPaymentModal || !supplierPaymentAmount) return;
    const amount = Number(supplierPaymentAmount);
    const nowIso = new Date().toISOString();
    const voucherNumber = `PAY-${Date.now().toString().slice(-6)}`;
    const prevBal = showSupplierPaymentModal.balance;
    const newBal = prevBal - amount;
    const supplierName = showSupplierPaymentModal.name;
    const supplierPhone = showSupplierPaymentModal.phone || '';

    try {
      await db.transaction('rw', [db.suppliers, db.supplierPayments, db.vouchers], async () => {
        const payId = await db.supplierPayments.add({
          supplier_id: showSupplierPaymentModal.id!,
          amount,
          payment_date: nowIso,
          notes: supplierPaymentNotes,
          cash_box_id: effectiveOperationBoxId,
          user_id: activeUser?.id,
          user_name: activeUser?.name || 'المدير العام',
        });

        await db.suppliers.update(showSupplierPaymentModal.id!, {
          balance: newBal
        });

        await db.vouchers.add({
          voucher_number: voucherNumber,
          voucher_type: 'payment',
          target_type: 'supplier',
          party_name: supplierName,
          party_id: showSupplierPaymentModal.id!,
          party_phone: supplierPhone,
          amount,
          cash_box_id: effectiveOperationBoxId,
          payment_method: 'cash',
          notes: supplierPaymentNotes?.trim() || 'سداد دفعة نقدية للمورد',
          user_id: activeUser?.id,
          user_name: activeUser?.name || 'المدير العام',
          approval_status: 'approved',
          approved_by: activeUser?.name || 'المدير العام',
          approved_at: nowIso,
          affects_cash_box_directly: false,
          source_table: 'supplierPayments',
          source_id: payId as number,
          created_at: nowIso,
        });
      });

      const targetWsId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
      if (targetWsId) {
        enqueueWorkspaceSyncOperation({
          workspaceId: targetWsId,
          collectionName: 'vouchers',
          docId: voucherNumber,
          payload: {
            voucher_number: voucherNumber,
            voucher_type: 'payment',
            target_type: 'supplier',
            party_name: supplierName,
            amount,
            cash_box_id: effectiveOperationBoxId,
            approval_status: 'approved',
            user_name: activeUser?.name || 'المدير العام',
            created_at: nowIso
          }
        });
      }

      showNotification('تم تسجيل الدفعة بنجاح', 'success');

      setShowSupplierPaymentModal(null);
      if (showSupplierDetails && showSupplierDetails.id === showSupplierPaymentModal.id) {
        fetchSupplierHistory({ ...showSupplierPaymentModal, balance: newBal });
      }

      // فتح سند الصرف للمورد اختيارياً
      if (showVoucher) {
        setActiveVoucherData({
          type: 'payment',
          voucherNumber,
          date: nowIso,
          partyName: supplierName,
          partyPhone: supplierPhone,
          amount: amount,
          previousBalance: prevBal,
          newBalance: newBal,
          notes: supplierPaymentNotes?.trim() || 'سداد دفعة نقدية للمورد',
          paymentMethod: 'cash',
          categoryLabel: 'دفعة لمورد',
          cashBoxName: allCashBoxes.find(b => b.id === effectiveOperationBoxId)?.name || 'الصندوق الرئيسي',
          createdBy: activeUser?.name || 'المدير العام',
          approvalStatus: 'approved',
          approvedBy: activeUser?.name || 'المدير العام'
        });
        setVoucherModalOpen(true);
      }
    } catch (err) {
      console.error("Failed to record supplier payment:", err);
      showNotification('خطأ في تسجيل الدفعة', 'error');
    }

    if (resetForm) resetForm();
  };

  const handleAddCustomer = async (newCustomer: any, resetForm: () => void) => {
    const trimmedName = newCustomer.name?.trim();
    if (!trimmedName) {
      showNotification('يرجى إدخال اسم الزبون', 'error');
      return;
    }

    // Check if customer with same name already exists in the system
    const existing = customers.find(
      c => c.name && c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (existing) {
      showNotification(`تنبيه: العميل "${existing.name}" مسجل مسبقاً في النظام! يرجى تغيير الاسم أو تمييزه.`, 'error');
      return;
    }
    
    const initialDebtVal = parseFloat(newCustomer.initialDebt) || 0;
    
    const customerData = {
      name: trimmedName,
      phone: newCustomer.phone?.trim() || '',
      balance: initialDebtVal
    };
    
    try {
      // Add to local DB
      const customerId = await db.customers.add(customerData);
      
      // If there is an initial debt, record it in debts log table
      if (initialDebtVal > 0) {
        await db.debts.add({
          customer_id: customerId as number,
          amount: initialDebtVal,
          type: 'purchase',
          created_at: new Date().toISOString(),
          notes: 'رصيد دين سابق عند إضافة وإدخال الزبون لأول مرة'
        });
      }
      
      setShowAddCustomer(false);
      resetForm();
      setSelectedCustomer(customerId as number);
      // Re-trigger cart preview if it was closed
      setIsCartExpanded(true);
      showNotification('تم إضافة الزبون بنجاح');
    } catch (err) {
      console.error("Failed to add customer:", err);
      showNotification('خطأ في إضافة الزبون', 'error');
    }
  };

  const handleUpdateCustomer = async (id: number, updatedData: { name: string; phone: string }) => {
    const trimmedName = updatedData.name.trim();
    if (!trimmedName) {
      showNotification('يرجى إدخال اسم الزبون', 'error');
      return false;
    }
    const duplicate = customers.find(
      c => c.id !== id && c.name && c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      showNotification(`تنبيه: يوجد عميل آخر مسجل بالاسم "${duplicate.name}" مسبقاً!`, 'error');
      return false;
    }
    try {
      await db.customers.update(id, {
        name: trimmedName,
        phone: updatedData.phone.trim()
      });
      if (showCustomerDetails && showCustomerDetails.id === id) {
        setShowCustomerDetails(prev => prev ? { ...prev, name: trimmedName, phone: updatedData.phone.trim() } : null);
      }
      showNotification('تم تحديث بيانات العميل بنجاح', 'success');
      return true;
    } catch (err) {
      console.error("Failed to update customer:", err);
      showNotification('خطأ في تحديث بيانات العميل', 'error');
      return false;
    }
  };

  const handleBarcodeScan = (code: string, playBeep?: () => void) => {
    if (confirmAction) {
      return; // Ignore any background camera scans while a dialog is active
    }
    if (scannerMode === 'add-product') {
      playBeep?.();
      if ((window as any).onBarcodeScanned) {
        (window as any).onBarcodeScanned(code);
      }
      showNotification(`تم قراءة الباركود: ${code}`);
    } else if (scannerMode === 'edit-product') {
      playBeep?.();
      if ((window as any).onBarcodeScanned) {
        (window as any).onBarcodeScanned(code);
      }
      showNotification(`تم تسجيل الباركود: ${code}`);
    } else if (scannerMode === 'pos') {
      const trimmedCode = code.trim();
      const product = posProducts.find(p => p.barcode && p.barcode.trim() === trimmedCode);
      if (product) {
        if (product.stock_quantity <= 0) {
          playBeep?.();
          setIsScannerOpen(false); // Close the scanner to stop background feed and focus user guidance
          if (activeUser?.offline_stock_only) {
            showNotification(`لا توجد حصة متوفرة لك من "${product.name}" في عهدة الموزع`, 'error');
            setScannedProductInfo(product);
            return;
          }
          showNotification(`تنبيه: المنتج "${product.name}" غير متوفر في المخزون`, 'error');
          setScannedProductInfo(product);
          setConfirmAction({
            title: 'تعبئة المخزون تلقائياً؟',
            message: `المنتج "${product.name}" غير متوفر حالياً في المخزون. هل ترغب في إضافة 5 قطع للمخزون وإدخاله في سلة المشتريات تلقائياً؟`,
            onConfirm: async () => {
              try {
                await db.products.update(product.id!, { stock_quantity: 5 });
                const updated = await db.products.get(product.id!);
                if (updated) {
                  setScannedProductInfo(updated);
                  addToCart(updated);
                  showNotification(`تم زيادة مخزون "${updated.name}" بـ 5 قطع وإضافته للسلة بنجاح!`, 'success');
                }
              } catch (err) {
                console.error("Failed auto stock addition via scanner dialog:", err);
                showNotification('خطأ في معالجة الإضافة التلقائية للمخزون', 'error');
              }
              setConfirmAction(null);
            }
          });
        } else {
          // التحقق مما إذا كان المنتج مضافاً مسبقاً في السلة لتجنب تكرار الإضافة التلقائية للكمية
          const isAlreadyInCart = cart.some(item => item.product_id === product.id);
          if (isAlreadyInCart) {
            setScannedProductInfo(product);
            showNotification(
              `المنتج "${product.name}" موجود ومضاف مسبقاً للسلة`,
              'success',
              {
                label: 'تكرار الكمية +1 🔁',
                onClick: () => {
                  setConfirmAction({
                    title: 'تأكيد تكرار الكمية',
                    message: `هل أنت متأكد من رغبتك في زيادة كمية "${product.name}" بمقدار 1 قطعة إضافية؟`,
                    onConfirm: () => {
                      setCart(prevCart => {
                        const existing = prevCart.find(item => item.product_id === product.id);
                        if (existing) {
                          if (existing.quantity + 1 > product.stock_quantity) {
                            showNotification('لا يمكن إضافة كمية أكبر من المتوفر في العهدة/المخزون', 'error');
                            return prevCart;
                          }
                          return prevCart.map(item =>
                            item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item
                          );
                        }
                        return prevCart;
                      });
                      setConfirmAction(null);
                      showNotification(`تم زيادة كمية "${product.name}" بمقدار 1 بنجاح`, 'success');
                    }
                  });
                }
              }
            );
          } else {
            playBeep?.();
            addToCart(product);
            setScannedProductInfo(product);
            showNotification(`تمت إضافة "${product.name}" إلى السلة`);
          }
        }
      } else {
        playBeep?.();
        setIsScannerOpen(false); // Close the scanner to stop background feed and focus product creation
        setPendingBarcode(code);
        
        showNotification(`الرمز ${code} غير مرتبط بأي منتج`, 'error');
        setConfirmAction({
          title: 'منتج غير مسجل',
          message: `لم يتم العثور على الباركود (${code}) في المخزون. هل ترغب في تسجيل صنف جديد بهذا الباركود الآن؟`,
          onConfirm: () => {
            setConfirmAction(null);
            setScannerMode('add-product');
            setShowAddProduct(true);
            setActiveTab('products');
          },
          onCancel: () => {
            setPendingBarcode('');
            if (scannerMode === 'pos') {
              setIsScannerOpen(true);
            }
          }
        });
      }
    }
  };

  const addToCart = (product: Product, quantity: number = 1) => {
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }
    const rawProduct = products.find(p => p.id === product.id) ?? product;
    const maxLimit = getUserProductStockLimit({
      user: activeUser,
      product: rawProduct,
      allocations: allStockAllocations
    });

    if (maxLimit <= 0) {
      showNotification(
        activeUser?.offline_stock_only
          ? `لا توجد كمية متوفرة لك من "${product.name}" في عهدة الموزع`
          : 'عذراً، هذا المنتج غير متوفر في المخزون',
        'error'
      );
      return;
    }

    setCart(prevCart => {
      const existing = prevCart.find(item => item.product_id === product.id);
      if (existing) {
        if (existing.quantity + quantity > maxLimit) {
          showNotification('لا يمكن إضافة كمية أكبر من المتوفر في العهدة/المخزون', 'error');
          return prevCart;
        }
        return prevCart.map(item => 
          item.product_id === product.id ? { ...item, quantity: item.quantity + quantity, max_stock: maxLimit } : item
        );
      } else {
        if (quantity > maxLimit) {
          showNotification('لا يمكن إضافة كمية أكبر من المتوفر في العهدة/المخزون', 'error');
          return prevCart;
        }
        return [...prevCart, { product_id: product.id, name: product.name, price: applyCurrencyRounding(product.sale_price), quantity: quantity, base_quantity: quantity, max_stock: maxLimit, unit: product.unit }];
      }
    });
  };

  const updateCartQuantity = (productId: number, delta: number) => {
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }
    const rawProduct = products.find(p => p.id === productId);
    const maxAllowed = rawProduct
      ? getUserProductStockLimit({ user: activeUser, product: rawProduct, allocations: allStockAllocations })
      : null;

    setCart(cart.map(item => {
      if (item.product_id === productId) {
        const newQty = item.quantity + delta;
        if (newQty <= 0) return item;
        const cap = maxAllowed !== null ? maxAllowed : item.max_stock;
        if (newQty > cap) {
          showNotification('لا يمكن تجاوز الكمية المتوفرة في العهدة/المخزون', 'error');
          return item;
        }
        return { ...item, quantity: newQty, max_stock: cap };
      }
      return item;
    }).filter(Boolean));
  };

  const removeFromCart = (productId: number) => {
    setCart(cart.filter(item => item.product_id !== productId));
  };

  const generateCartHTML = () => {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const dateStr = formatDateTimeWithDay(new Date());
    let customerStr = '';
    if (selectedCustomer) {
      const cust = customers.find(c => c.id === selectedCustomer);
      if (cust) customerStr = `<div style="margin-bottom: 10px; font-size: 12px;"><strong>الزبون:</strong> ${escapeHtml(cust.name)}</div>`;
    }

    return `
      <div dir="rtl" style="font-family: 'Cairo', Arial, sans-serif; padding: 20px; color: #000; width: 100%; max-width: 400px; margin: 0 auto; background: #fff;">
        <div style="text-align: center; border-bottom: 2px dashed #000; margin-bottom: 15px; padding-bottom: 10px;">
          <h2 style="margin: 0 0 5px 0;">${escapeHtml(storeName)}</h2>
          <div style="font-size: 12px; margin-bottom: 5px; font-weight: bold;">فاتورة مبدئية / سلة مشتريات</div>
          <div style="font-size: 11px;">تاريخ: ${escapeHtml(dateStr)}</div>
        </div>
        ${customerStr}
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px;">
          <thead>
            <tr style="border-bottom: 1px solid #000;">
              <th style="padding: 5px 0; text-align: right;">الصنف</th>
              <th style="padding: 5px 0; text-align: center;">الكمية</th>
              <th style="padding: 5px 0; text-align: left;">المجموع</th>
            </tr>
          </thead>
          <tbody>
            ${cart.map(item => `
              <tr>
                <td style="padding: 5px 0; text-align: right;">${escapeHtml(item.name)}</td>
                <td style="padding: 5px 0; text-align: center; font-family: monospace;">${escapeHtml(item.quantity)}</td>
                <td style="padding: 5px 0; text-align: left; font-family: monospace;">${escapeHtml(formatPrice(item.price * item.quantity))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div style="border-top: 2px dashed #000; margin-top: 15px; padding-top: 10px; display: flex; justify-content: space-between; font-weight: bold; font-size: 14px;">
          <span>الإجمالي:</span>
          <span style="font-family: monospace;">${escapeHtml(formatPrice(total))}</span>
        </div>
      </div>
    `;
  };

  const handlePrintCart = () => {
    if (cart.length === 0) return showNotification('السلة فارغة، يرجى إضافة منتجات أولاً', 'error');
    
    const rawTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const total = applyCurrencyRounding(rawTotal);

    let actualPaid: number;
    if (paidAmountInput !== '' && !isNaN(parseFloat(paidAmountInput))) {
      actualPaid = applyCurrencyRounding(Math.max(0, parseFloat(paidAmountInput)));
    } else {
      actualPaid = paymentType === 'cash' ? total : 0;
    }

    const customer = selectedCustomer ? customers.find(c => c.id === selectedCustomer) : null;
    const clientName = customer?.name || (selectedCustomer ? 'عميل محدد' : 'زبون نقدي عام');
    const clientPhone = customer?.phone || '';

    setActiveReceiptData({
      sale: {
        id: 'معاينة-السلة',
        created_at: new Date().toISOString(),
        total_amount: total,
        paid_amount: actualPaid,
        payment_type: paymentType,
        customer_id: selectedCustomer,
        customer_name: clientName,
        customer_phone: clientPhone,
        items: cart,
        notes: saleNotes.trim() ? saleNotes.trim() : undefined
      },
      items: cart.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        unit: item.unit
      })),
      customerName: clientName,
      customerPhone: clientPhone
    });
    setReceiptModalOpen(true);
  };

  const handleDownloadCartPDF = () => {
    if (cart.length === 0) return showNotification('السلة فارغة', 'error');
    const htmlContent = generateCartHTML();
    const fileName = `cart_${new Date().getTime()}.pdf`;
    
    exportHtmlToPdfFile(htmlContent, fileName, {
      margin: 5,
      format: [80, 200],
      orientation: 'portrait'
    });
  };

  const handleCheckout = async () => {
    if (isCheckingOutRef.current || cart.length === 0) return;
    isCheckingOutRef.current = true;
    try {
      for (const item of cart) {
        if (!Number.isFinite(item.quantity) || item.quantity <= 0 || !Number.isFinite(item.price) || item.price < 0) {
          showNotification(`بيانات الصنف "${item.name}" غير صالحة لإتمام الفاتورة.`, 'error');
          return;
        }
      }
      const rawTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const total = applyCurrencyRounding(rawTotal);

    // Calculate actual paid amount
    let actualPaid: number;
    if (paidAmountInput !== '' && !isNaN(parseFloat(paidAmountInput))) {
      actualPaid = applyCurrencyRounding(Math.max(0, parseFloat(paidAmountInput)));
    } else {
      actualPaid = paymentType === 'cash' ? total : 0;
    }

    let remaining = applyCurrencyRounding(total - actualPaid);

    // Require customer whenever there is an unpaid debt balance
    if (remaining > 0 && !selectedCustomer) {
      showNotification('يرجى تحديد عميل لتسجيل المبلغ المتبقي كآجل، أو دفع كامل قيمة الفاتورة نقداً', 'error');
      return;
    }

    // For anonymous walk-in cash customers, any amount handed over above total is change, not stored customer credit
    if (!selectedCustomer && remaining < 0) {
      actualPaid = total;
      remaining = 0;
    }

    // Enforce Enterprise Ceilings (Sales Ceiling & Remittance Cash Custody Ceiling) & Offline Stock Quota
    const salesCheck = checkUserSalesCeilingStatus({
      user: activeUser,
      userCurrentCycleSalesTotal: activeUserCycleSalesTotal,
      newSaleAmount: total,
      cashBoxes: allCashBoxes,
    });
    if (!salesCheck.allowed) {
      showNotification(`تجاوزت سقف المبيعات المسموح (${formatPrice(salesCheck.ceiling || 0)}). المتبقي من السقف: ${formatPrice(salesCheck.remaining || 0)}`, 'error');
      return;
    }

    const opBoxState = enterpriseCashSummary.perBoxStates[effectiveOperationBoxId] ?? cashBoxState;
    const remitCheck = checkUserRemittanceCeilingStatus({
      user: activeUser,
      currentBoxBalance: opBoxState.expectedCashInDrawerNow,
      newAmount: actualPaid,
      cashBoxes: allCashBoxes,
    });
    if (!remitCheck.allowed) {
      showNotification(`تجاوزت سقف العهدة النقدية للصندوق (${formatPrice(remitCheck.ceiling || 0)}). يرجى التوريد أو التحويل للصندوق الرئيسي أولاً.`, 'error');
      return;
    }

    for (const item of cart) {
      const prodObj = products.find(p => p.id === item.product_id);
      if (prodObj) {
        const allowedQty = getUserProductStockLimit({
          user: activeUser,
          product: prodObj,
          allocations: allStockAllocations,
        });
        if (item.quantity > allowedQty) {
          showNotification(`الكمية المطلوبة من "${item.name}" (${item.quantity}) تتجاوز حصتك المتوفرة (${allowedQty})`, 'error');
          return;
        }
      }
    }

    const effectivePaymentType: 'cash' | 'debt' = remaining > 0 ? 'debt' : 'cash';

    // Determine payment status
    let paymentStatus: 'unpaid' | 'partial' | 'paid' | 'overpaid';
    if (actualPaid <= 0 && remaining > 0) {
      paymentStatus = 'unpaid';
    } else if (remaining > 0) {
      paymentStatus = 'partial';
    } else if (remaining === 0) {
      paymentStatus = 'paid';
    } else {
      paymentStatus = 'overpaid';
    }

    let previousBalance = 0;
    let newCustomerBalance = 0;
    let customerObj: any = null;

    if (selectedCustomer) {
      customerObj = await db.customers.get(selectedCustomer);
      if (customerObj) {
        previousBalance = Number(customerObj.balance || 0);
        newCustomerBalance = applyCurrencyRounding(previousBalance + remaining);
      }
    }

    // Auto-generated detailed note/explanation
    let autoExplanation = '';
    if (selectedCustomer && customerObj) {
      const prevDebtStr = previousBalance > 0
        ? `الدين السابق: ${formatPrice(previousBalance)}`
        : previousBalance < 0
        ? `الرصيد الدائن السابق: ${formatPrice(Math.abs(previousBalance))}`
        : `الدين السابق: لا يوجد (0)`;

      let debtImpactStr = '';
      if (remaining > 0) {
        debtImpactStr = `زيادة مديونية بقيمة (+${formatPrice(remaining)}) -> إجمالي الدين الجديد: ${formatPrice(newCustomerBalance)}`;
      } else if (remaining < 0) {
        debtImpactStr = `فائض دفع (${formatPrice(Math.abs(remaining))}) تخفيض دين -> الرصيد الجديد: ${formatPrice(newCustomerBalance)}`;
      } else {
        debtImpactStr = `سداد نقدي كامل (بدون زيادة دين) -> إجمالي الدين المتبقي: ${formatPrice(newCustomerBalance)}`;
      }

      autoExplanation = `[تتبع ومقارنة المديونية]: ${prevDebtStr} | الفاتورة الحالية: ${formatPrice(total)} (مدفوع: ${formatPrice(actualPaid)}) | ${debtImpactStr}`;
    } else {
      if (paymentStatus === 'unpaid') {
        autoExplanation = `فاتورة آجل بالكامل: إجمالي الفاتورة ${formatPrice(total)} - لم يُدفع منها شيء وقُيدت بالكامل كدَيْنٌ.`;
      } else if (paymentStatus === 'partial') {
        autoExplanation = `دفع جزئي: إجمالي الفاتورة ${formatPrice(total)} - سدد منها ${formatPrice(actualPaid)} نقداً - المتبقي دَيْنٌ مستحق ${formatPrice(remaining)}.`;
      } else if (paymentStatus === 'paid') {
        autoExplanation = `دفع مكتمل: إجمالي الفاتورة ${formatPrice(total)} - تم تسديد المبلغ بالكامل نقداً.`;
      } else {
        autoExplanation = `دفع زائد (فائض): إجمالي الفاتورة ${formatPrice(total)} - سدد ${formatPrice(actualPaid)} (فائض ${formatPrice(Math.abs(remaining))}).`;
      }
    }

    const fullNotes = saleNotes.trim() ? `${autoExplanation} | ملاحظة: ${saleNotes.trim()}` : autoExplanation;

    const effectiveAdvanceCredit = previousBalance < 0 ? Math.min(total, Math.max(0, Math.abs(previousBalance))) : 0;
    const collectedAtCheckout = Math.min(total, Math.max(0, actualPaid + effectiveAdvanceCredit));
    const supplierReleaseRatio = total > 0
      ? Math.min(1, Math.max(0, collectedAtCheckout / total))
      : 1;

    const nowIso = new Date().toISOString();
    let createdSaleId: number | undefined;

    try {
      await db.transaction('rw', [db.sales, db.saleItems, db.products, db.inventoryLogs, db.customers, db.debts, db.suppliers, db.stockAllocations], async () => {
        const saleId = await db.sales.add({
          customer_id: selectedCustomer,
          total_amount: total,
          paid_amount: actualPaid,
          remaining_amount: remaining,
          payment_status: paymentStatus,
          payment_type: effectivePaymentType,
          previous_balance: previousBalance,
          new_balance: newCustomerBalance,
          created_at: nowIso,
          notes: fullNotes,
          cash_basis_tracking: true,
          collected_amount: Number(collectedAtCheckout.toFixed(2)),
          cash_box_id: effectiveOperationBoxId,
          user_id: activeUser?.id,
          user_name: activeUser?.name || 'المدير العام',
        });
        createdSaleId = saleId as number;

        for (const item of cart) {
          await db.saleItems.add({
            sale_id: saleId as number,
            product_id: item.product_id,
            quantity: item.quantity,
            price_at_sale: item.price
          });

          const product = await db.products.get(item.product_id);
          if (!product) {
            throw new Error(`الصنف "${item.name}" لم يعد متوفراً في قاعدة البيانات.`);
          }
          if (activeUser?.offline_stock_only && activeUser.id != null) {
            // Deduct from user's pre-allocated offline stock quota (main warehouse was already deducted on allocation)
            const existingAlloc = await db.stockAllocations
              .filter(a => a.user_id === activeUser.id && a.product_id === item.product_id)
              .first();
            const currentAllocQty = Number(existingAlloc?.allocated_quantity ?? 0);
            if (!existingAlloc?.id || currentAllocQty < item.quantity) {
              throw new Error(`الحصة المتوفرة من "${product.name}" (${currentAllocQty}) غير كافية لإتمام البيع.`);
            }
            await db.stockAllocations.update(existingAlloc.id, {
              allocated_quantity: currentAllocQty - item.quantity,
              updated_at: nowIso,
            });
            await db.inventoryLogs.add({
              product_id: item.product_id,
              change_amount: -item.quantity,
              reason: `sale_quota:${activeUser.name}`,
              created_at: nowIso
            });
          } else {
            const currentStock = Number(product.stock_quantity ?? 0);
            if (currentStock < item.quantity) {
              throw new Error(`الكمية المتوفرة في المخزون من "${product.name}" (${currentStock}) غير كافية لإتمام البيع.`);
            }
            await db.products.update(item.product_id, {
              stock_quantity: currentStock - item.quantity
            });
            await db.inventoryLogs.add({
              product_id: item.product_id,
              change_amount: -item.quantity,
              reason: 'sale',
              created_at: nowIso
            });
          }

            // Release supplier cost proportionally to collected cash (100% for cash sales, 0% for unpaid credit sales until repaid)
            if (product.supplier_id && supplierReleaseRatio > 0) {
              const supplier = await db.suppliers.get(product.supplier_id);
              if (supplier) {
                const releasedCost = product.cost_price * item.quantity * supplierReleaseRatio;
                await db.suppliers.update(product.supplier_id, {
                  balance: Number(((supplier.balance || 0) + releasedCost).toFixed(2))
                });
              }
            }
        }

        // Customer ledger and balance update
        if (selectedCustomer && customerObj) {
          await db.customers.update(selectedCustomer, {
            balance: newCustomerBalance
          });

          if (remaining > 0) {
            await db.debts.add({
              customer_id: selectedCustomer,
              sale_id: saleId as number,
              amount: remaining,
              type: 'purchase',
              created_at: nowIso,
              previous_balance: previousBalance,
              new_balance: newCustomerBalance,
              notes: fullNotes,
              cash_box_id: effectiveOperationBoxId,
              user_id: activeUser?.id,
              user_name: activeUser?.name || 'المدير العام',
            });
          } else if (remaining < 0) {
            await db.debts.add({
              customer_id: selectedCustomer,
              sale_id: saleId as number,
              amount: Math.abs(remaining),
              type: 'payment',
              created_at: nowIso,
              previous_balance: previousBalance,
              new_balance: newCustomerBalance,
              notes: `فائض دفع الفاتورة #${saleId}: تم قيد ${formatPrice(Math.abs(remaining))} كرصيد دائن لصالح العميل | ${fullNotes}`,
              cash_box_id: effectiveOperationBoxId,
              user_id: activeUser?.id,
              user_name: activeUser?.name || 'المدير العام',
            });
          }
        }
      });

      const targetWsId = workspaceEntitlement?.workspaceId || workspaceMeta?.workspaceId;
      if (targetWsId && createdSaleId != null) {
        const opBoxName = allCashBoxes.find(b => b.id === effectiveOperationBoxId)?.name || workspaceEntitlement?.assignedCashBoxName || '';
        const opCustomerName = selectedCustomer ? customers.find(c => c.id === selectedCustomer)?.name || '' : 'عميل نقدي';
        enqueueWorkspaceSyncOperation({
          workspaceId: targetWsId,
          collectionName: 'sync_ledger',
          docId: `sale_${createdSaleId}_${Date.now()}`,
          payload: {
            kind: 'sale',
            sale_id: createdSaleId,
            total_amount: total,
            paid_amount: actualPaid,
            remaining_amount: remaining,
            cash_box_id: effectiveOperationBoxId,
            cash_box_name: opBoxName,
            customer_name: opCustomerName,
            user_id: activeUser?.id ?? null,
            user_name: activeUser?.name || 'المدير العام',
            created_at: nowIso
          }
        });
      }

      if (paymentStatus === 'partial') {
        showNotification(`تم حفظ الفاتورة دفع جزئي (سدد ${formatPrice(actualPaid)} والمتبقي دَيْن ${formatPrice(remaining)})`, 'success');
      } else if (paymentStatus === 'overpaid') {
        showNotification(`تم حفظ الفاتورة وإيداع الفائض (${formatPrice(Math.abs(remaining))}) كرصيد دائن للعميل`, 'success');
      } else {
        showNotification('تمت العملية بنجاح', 'success');
      }
    } catch (err: any) {
      console.error("Failed to checkout:", err);
      showNotification(err?.message || 'خطأ في إتمام العملية', 'error');
      return;
    }

    setCart([]);
    setSelectedCustomer(null);
    setPaymentType('cash');
    setSaleNotes('');
    setPaidAmountInput('');
    } finally {
      isCheckingOutRef.current = false;
    }
  };

  const requestGlobalCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        showNotification('تم منح صلاحية الكاميرا بنجاح!');
      }
    } catch (err: any) {
      console.warn("Camera permission error:", err);
      if (err.name === 'NotAllowedError') {
        showNotification('تم رفض الصلاحية مسبقاً. للحل: اذهب لإعدادات الهاتف -> التطبيقات -> تطبيقك (أو المتصفح) -> الأذونات، وفعل الكاميرا.', 'error');
      } else {
        showNotification('تعذر الوصول للكاميرا أو الجهاز لا يدعم ذلك.', 'error');
      }
    }
  };

  if (appSettingsRaw === undefined || isLicensingLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  let finalIsAppLocked = isAppLocked;
  if (appSettingsRaw !== undefined) {
    const s = (Array.isArray(appSettingsRaw) ? appSettingsRaw.reduce((acc, curr) => ({ ...acc, [curr.key]: curr.value }), {}) : appSettingsRaw) as Record<string, any>;
    const isLockOn = s?.appLockEnabled || false;
    let unlockedInSession = typeof window !== 'undefined' ? sessionStorage.getItem('session_app_unlocked') === 'true' : false;
    const tempReload = typeof window !== 'undefined' ? localStorage.getItem('temp_reload_unlock') : null;
    if (tempReload) {
      if (Date.now() - parseInt(tempReload) < 5000) {
        unlockedInSession = true;
      }
    }
    if (isLockOn && !unlockedInSession) {
      finalIsAppLocked = true;
    }
  }

  // --- Beautiful Activation Lock Screen ---
  if (!isActivated && !isInTrial && !isSuperOwnerUser && !authenticatedUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-slate-100 font-sans relative overflow-hidden" dir="rtl">
        {/* Ambient Decorative Gradients */}
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md bg-slate-900 border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-5">
          {/* Logo & Brand Header */}
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-gradient-to-tr from-emerald-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
              <Lock className="w-8 h-8 text-white animate-pulse" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">{storeName || 'نظام المبيعات الذكي'}</h1>
            <p className="text-xs text-slate-400 font-bold">نظام نقاط البيع وإدارة المخازن المتكامل</p>
          </div>

          {/* Expired Notification */}
          <div className="bg-rose-950/40 border border-rose-900/50 rounded-2xl p-4 flex gap-3 text-right">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-black text-rose-400">انتهت الفترة التجريبية المجانية</h4>
              <p className="text-xs text-rose-200/80 leading-relaxed font-bold">
                لقد انتهت فترة الـ 7 أيام التجريبية الممنوحة لجهازك. يرجى تفعيل البرنامج للمتابعة والوصول إلى بياناتك بأمان.
              </p>
            </div>
          </div>

          {visibleOwnerNotices.slice(0, 2).map((notice) => (
            <div
              key={`trial-notice-${notice.id}`}
              className={`p-3.5 rounded-2xl border text-right space-y-1.5 ${
                notice.priority === 'important'
                  ? 'bg-rose-950/60 border-rose-500/50 text-rose-100'
                  : notice.priority === 'warning'
                    ? 'bg-amber-950/60 border-amber-500/50 text-amber-100'
                    : 'bg-sky-950/60 border-sky-500/50 text-sky-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleDismissOwnerNotice(notice.id)}
                  className="text-[11px] opacity-75 hover:opacity-100 cursor-pointer"
                  title="إخفاء الملاحظة"
                >
                  ✕
                </button>
                <div className="flex items-center gap-1.5 font-black text-xs">
                  <span>{notice.title}</span>
                  <Megaphone className="w-3.5 h-3.5 shrink-0" />
                </div>
              </div>
              <p className="text-[11px] leading-relaxed opacity-90 whitespace-pre-line">{notice.message}</p>
            </div>
          ))}

          {/* Device ID Card */}
          <div className="bg-slate-950 border border-slate-800/60 rounded-2xl p-4 space-y-1.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">معرّف الجهاز الفريد (Device ID)</p>
            <div className="flex items-center justify-between bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-800/50">
              <span className="font-mono text-base font-extrabold text-emerald-400 tracking-wider select-all">{deviceID}</span>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(deviceID);
                  showNotification('تم نسخ معرف الجهاز بنجاح!');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 active:scale-95 border border-slate-700/60 rounded-lg transition-all cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ</span>
              </button>
            </div>
          </div>

          {/* Request Status Checker & Forms */}
          {cloudRequest ? (
            <div className="space-y-4">
              {cloudRequest.status === 'pending' && (
                <div className="bg-amber-950/40 border border-amber-900/50 rounded-2xl p-4 space-y-3 text-right">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                    </span>
                    <h4 className="text-sm font-black text-amber-400">طلبك معلق وقيد المراجعة ⏳</h4>
                  </div>
                  <div className="text-xs text-amber-200/80 space-y-1 font-bold leading-normal">
                    <p>• تم إرسال طلب التفعيل لاسم المتجر: <span className="text-white font-extrabold">{cloudRequest.storeName}</span></p>
                    <p>• حالة الطلب الآن: بانتظار موافقة مالك البرنامج وتفعيل جهازك.</p>
                    <p className="text-amber-400/90 text-[11px] mt-2 bg-amber-950/60 p-2 rounded-xl border border-amber-900/30">
                      💡 عندما يقوم مالك البرنامج بالموافقة على طلبك من لوحة التحكم السحابية الخاصة به، سيتم تفعيل جهازك وفتح البرنامج تلقائياً بالكامل في نفس اللحظة! لا داعي لإغلاق هذه الصفحة.
                    </p>
                  </div>
                  <button 
                    onClick={() => handleDeleteCloudRequest(deviceID)}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-all border border-slate-700/50 cursor-pointer"
                  >
                    إلغاء الطلب الحالي أو تعديله 🗑️
                  </button>
                </div>
              )}

              {cloudRequest.status === 'rejected' && (
                <div className="bg-rose-950/40 border border-rose-900/50 rounded-2xl p-4 space-y-3 text-right">
                  <div className="flex items-center gap-2 text-rose-400 border-b border-rose-900/30 pb-2">
                    <X className="w-5 h-5 animate-pulse" />
                    <h4 className="text-sm font-black">تم إلغاء أو تجميد ترخيص جهازك 🔒</h4>
                  </div>
                  {cloudRequest.rejectReason ? (
                    <div className="space-y-1 bg-rose-950/80 border border-rose-900/40 p-3 rounded-xl">
                      <p className="text-[10px] text-rose-400 font-black">السبب المذكور من الإدارة:</p>
                      <p className="text-xs text-rose-200 leading-relaxed font-bold">⚠️ {cloudRequest.rejectReason}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-rose-200/80 leading-relaxed font-bold">
                      للأسف، تم تجميد أو إلغاء تفعيل هذا الترخيص من قبل إدارة البرنامج سحابياً. يرجى مراجعة المسؤول أو تجديد اشتراكك للوصول الآمن لبياناتك.
                    </p>
                  )}
                  <p className="text-[10px] text-rose-300 font-medium">إذا قمت بحل المشكلة مع الإدارة، يمكنك إعادة التقديم أدناه.</p>
                  <button 
                    onClick={() => handleDeleteCloudRequest(deviceID)}
                    className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-rose-600/15 cursor-pointer"
                  >
                    إعادة تقديم طلب تفعيل جديد 📡
                  </button>
                </div>
              )}

              {cloudRequest.status === 'approved' && (
                <div className="bg-emerald-950/40 border border-emerald-900/50 rounded-2xl p-4 space-y-3 text-right">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 className="w-5 h-5 animate-bounce" />
                    <h4 className="text-sm font-black">
                      {activationDetails?.licenseKey === cloudRequest.licenseKey
                        ? 'تم تطبيق هذا الترخيص مسبقاً وانتهت مدته'
                        : 'تهانينا! تمت الموافقة بنجاح 🎉'}
                    </h4>
                  </div>
                  <p className="text-xs text-emerald-200/80 leading-relaxed font-bold">
                    {activationDetails?.licenseKey === cloudRequest.licenseKey
                      ? 'يمكنك إرسال طلب تجديد وتمديد جديد إلى مالك البرنامج ليصدر لك مفتاحاً جديداً.'
                      : 'تم إصدار ترخيص معتمد لجهازك سحابياً. يقوم النظام الآن بفتح وتنشيط البرنامج تلقائياً...'}
                  </p>
                  <div className="p-2.5 bg-slate-950 rounded-xl font-mono text-center text-[11px] text-emerald-400 border border-emerald-900/40">
                    {cloudRequest.licenseKey}
                  </div>
                  <div className="flex gap-2">
                    {cloudRequest.licenseKey && activationDetails?.licenseKey !== cloudRequest.licenseKey && (
                      <button
                        type="button"
                        onClick={() => handleActivateApp(cloudRequest.licenseKey, true)}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        تنشيط فوري ⚡
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSubmittingRequest}
                      onClick={() => handleRequestCloudActivation(requestedRenewalDuration, true)}
                      className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      {isSubmittingRequest ? 'جاري الإرسال...' : 'طلب تجديد وتمديد جديد 📡'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {(storeName || isActivated || cloudRequest) ? (
                /* Streamlined Renewal Form using saved Store Name & Phone */
                <div className="space-y-3.5 text-right bg-slate-900/90 p-4 border border-slate-800 rounded-2xl">
                  <div className="flex justify-between items-center border-b border-slate-800/80 pb-2.5">
                    <button 
                      type="button"
                      onClick={() => setShowModalEditDetails(!showModalEditDetails)}
                      className="text-xs text-emerald-400 hover:text-emerald-300 font-bold underline cursor-pointer"
                    >
                      {showModalEditDetails ? 'إلغاء التعديل' : 'تعديل البيانات ✏️'}
                    </button>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-300 block">
                        اسم المتجر: <span className="text-white font-extrabold">{storeName || 'غير محدد'}</span>
                      </span>
                      {storePhone && <span className="text-xs font-mono text-emerald-400 font-bold block">{storePhone}</span>}
                    </div>
                  </div>

                  {showModalEditDetails && (
                    <div className="space-y-2.5 pt-1 border-b border-slate-800/80 pb-3">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400">تعديل اسم المتجر:</label>
                        <input 
                          type="text"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          className="w-full p-2.5 bg-slate-950 text-white rounded-xl border border-slate-800 text-xs font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400">تعديل رقم الهاتف:</label>
                        <input 
                          type="text"
                          value={storePhone}
                          onChange={(e) => setStorePhone(e.target.value)}
                          className="w-full p-2.5 bg-slate-950 text-white rounded-xl border border-slate-800 text-xs font-mono text-left"
                        />
                      </div>
                    </div>
                  )}

                  {/* Renewal Duration Selector */}
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-bold text-slate-300 block">مدة التجديد والتمديد المطلوبة:</label>
                    <select 
                      value={requestedRenewalDuration}
                      onChange={(e) => setRequestedRenewalDuration(Number(e.target.value))}
                      className="w-full p-2.5 bg-slate-950 text-white rounded-xl border border-slate-800 focus:border-emerald-500 outline-none text-xs font-bold"
                    >
                      <option value={30}>شهر (30 يوم)</option>
                      <option value={90}>3 أشهر (90 يوم)</option>
                      <option value={180}>6 أشهر (180 يوم)</option>
                      <option value={365}>سنة كاملة (365 يوم - الموصى به)</option>
                      <option value={9999}>مدى الحياة ♾️</option>
                    </select>
                  </div>

                  <button 
                    disabled={isSubmittingRequest}
                    onClick={() => handleRequestCloudActivation(requestedRenewalDuration, true)}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-55 active:scale-[0.98] text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
                  >
                    {isSubmittingRequest ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جاري إرسال طلب التجديد...</span>
                      </>
                    ) : (
                      <>
                        <Activity className="w-4 h-4" />
                        <span>إرسال طلب تجديد وتمديد الاشتراك للمدير 📡</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                /* Initial Request Form */
                <div className="space-y-3 text-right">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">اسم المتجر / النشاط التجاري:</label>
                    <input 
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="مثال: سوبرماركت الوفاء"
                      className="w-full p-3 bg-slate-950 text-white rounded-xl border border-slate-800 focus:border-emerald-500 outline-none text-sm transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">رقم الهاتف (للتواصل):</label>
                    <input 
                      type="text"
                      value={storePhone}
                      onChange={(e) => setStorePhone(e.target.value)}
                      placeholder="مثال: 777xxxxxx"
                      className="w-full p-3 bg-slate-950 text-white rounded-xl border border-slate-800 focus:border-emerald-500 outline-none text-sm font-mono transition-all text-left"
                    />
                  </div>

                  <button 
                    disabled={isSubmittingRequest}
                    onClick={() => handleRequestCloudActivation(365, false)}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-55 active:scale-[0.98] text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
                  >
                    {isSubmittingRequest ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جاري إرسال طلب التفعيل...</span>
                      </>
                    ) : (
                      <>
                        <Activity className="w-4 h-4" />
                        <span>إرسال طلب التفعيل السحابي 📡</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Instructions / Contact Footer */}
          <div className="pt-2 border-t border-slate-800/60 text-center space-y-3">
            <p className="text-[11px] text-slate-400 leading-relaxed font-bold">
              للاستفسار السريع أو الشراء المباشر لنسخة مرخصة، يرجى النقر للاتصال بمالك البرنامج أو مطوره عبر الواتساب:
            </p>
            <div className="flex gap-2 justify-center">
              <a 
                href={`https://wa.me/?text=${encodeURIComponent(`أهلاً، أود الحصول على ترخيص معتمد لبرنامج المبيعات لجهازي ذو الرقم الفريد: ${deviceID}`)}`}
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-650 hover:bg-emerald-600 rounded-xl text-white text-xs font-bold shadow-md shadow-emerald-600/10 transition-all cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>طلب التفعيل الفوري (واتساب) 💬</span>
              </a>
            </div>
          </div>

          {/* الارتباط السحابي لموظف / موزع بدون ترخيص + حساب Google اختياري */}
          <div className="pt-3 border-t border-slate-800/60 space-y-3">
            {showWorkspaceJoinPanel ? (
              <form onSubmit={handleJoinWorkspace} className="bg-slate-950/90 p-4 border border-indigo-500/40 rounded-2xl space-y-3 text-right">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setShowWorkspaceJoinPanel(false);
                      setVerifiedWorkspacePreview(null);
                      setJoinWorkspaceError('');
                    }}
                    className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    إلغاء ✕
                  </button>
                  <p className="text-xs font-black text-indigo-300">🔗 ربط جهاز موظف بمساحة عمل مفعّلة</p>
                </div>
                {verifiedWorkspacePreview && verifiedWorkspacePreview.workspaceCode === workspaceCodeInput.trim().toUpperCase() && (
                  <div className="p-2.5 bg-emerald-950/70 border border-emerald-500/40 rounded-xl flex items-center justify-between text-[11px]">
                    <span className="font-mono font-bold text-emerald-300">{verifiedWorkspacePreview.workspaceCode}</span>
                    <span className="font-black text-emerald-200">متجر: {verifiedWorkspacePreview.storeName} ✅</span>
                  </div>
                )}
                <input
                  type="text"
                  value={workspaceCodeInput}
                  onChange={(e) => setWorkspaceCodeInput(e.target.value.toUpperCase())}
                  placeholder="رمز مساحة العمل (مثال: WS-8F2K9A)"
                  className="w-full p-2.5 bg-slate-900 text-white font-mono rounded-xl border border-slate-800 focus:border-indigo-500 outline-none text-xs text-center uppercase"
                />
                <input
                  type="text"
                  value={subUsernameInput}
                  onChange={(e) => setSubUsernameInput(e.target.value)}
                  placeholder="اسم المستخدم الممنوح من المدير"
                  className="w-full p-2.5 bg-slate-900 text-white rounded-xl border border-slate-800 focus:border-indigo-500 outline-none text-xs text-right"
                />
                <input
                  type="password"
                  value={subPasswordInput}
                  onChange={(e) => setSubPasswordInput(e.target.value)}
                  placeholder="كلمة المرور الخاصة بالموظف"
                  className="w-full p-2.5 bg-slate-900 text-white rounded-xl border border-slate-800 focus:border-indigo-500 outline-none text-xs text-right"
                />
                {joinWorkspaceError && (
                  <p className="text-[11px] text-rose-400 font-bold">{joinWorkspaceError}</p>
                )}
                <button
                  type="submit"
                  disabled={isJoiningWorkspace}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-all cursor-pointer"
                >
                  {isJoiningWorkspace ? 'جاري التحقق وتنزيل الصلاحيات والحصة...' : 'تأكيد الارتباط السحابي وتشغيل الحساب ✅'}
                </button>
              </form>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setShowWorkspaceJoinPanel(true)}
                  className="w-full py-2.5 px-4 bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-500/40 rounded-xl text-xs font-black text-indigo-200 transition-all cursor-pointer"
                >
                  🔗 الارتباط بمساحة عمل مفعّلة (دخول موظف / موزع)
                </button>
                <div className="flex items-center gap-2">
                  {!authenticatedUser ? (
                    <button
                      type="button"
                      disabled={isProcessingGoogleAuth}
                      onClick={handleGoogleSignIn}
                      className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-slate-700 rounded-xl text-xs font-bold text-slate-200 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      {isProcessingGoogleAuth ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                          <span>جاري التحقق عبر Google...</span>
                        </>
                      ) : (
                        <>
                          <Cloud className="w-3.5 h-3.5 text-sky-400" />
                          <span>المتابعة عبر حساب Google ☁️</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <>
                      {isSuperOwnerUser && (
                        <button
                          type="button"
                          onClick={handleOpenOwnerPortal}
                          className="flex-1 py-2.5 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 rounded-xl text-xs font-black shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          title="نافذة إدارة البرنامج"
                        >
                          <Crown className="w-4 h-4" />
                          <span>نافذة المالك</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleGoogleSignOut}
                        className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        خروج ({(extractUserEmail(authenticatedUser, authenticatedEmail) || authenticatedUser.displayName || 'Google').split('@')[0]})
                      </button>
                    </>
                  )}
                </div>

                {googleAuthError && (
                  <div className="p-3.5 bg-rose-950/80 border border-rose-500/40 rounded-2xl text-right space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGoogleAuthError('');
                          if (typeof sessionStorage !== 'undefined') {
                            sessionStorage.removeItem('last_google_auth_error');
                          }
                        }}
                        className="text-xs text-rose-300 hover:text-white cursor-pointer"
                        title="إغلاق التنبيه"
                      >
                        ✕
                      </button>
                      <div className="flex items-center gap-1.5 text-rose-300 text-xs font-black">
                        <span>تنبيه بخصوص تسجيل الدخول عبر Google</span>
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      </div>
                    </div>
                    <p className="text-[11px] font-bold text-rose-200 leading-relaxed">{googleAuthError}</p>
                    {typeof window !== 'undefined' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-rose-900/40">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(window.location.hostname);
                            showNotification('تم نسخ اسم النطاق إلى الحافظة ✅', 'success');
                          }}
                          className="px-2.5 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 border border-rose-400/30 rounded-xl text-[10px] font-black cursor-pointer flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          <span>نسخ النطاق ({window.location.hostname})</span>
                        </button>
                        <a
                          href={window.location.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 rounded-xl text-[10px] font-black flex items-center gap-1"
                        >
                          <span>فتح في تبويب متصفح مستقل ↗</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Direct Bypass and Local Activation Options */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 text-center">أو اختر التفعيل الفوري المباشر لجهازك دون انتظار:</p>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setShowLockKeyInput(!showLockKeyInput)}
                      className="py-2.5 px-3 bg-slate-800/90 hover:bg-slate-750 border border-slate-700/80 rounded-xl text-xs font-bold text-slate-200 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Key className="w-3.5 h-3.5 text-amber-400" />
                      <span>إدخال مفتاح ترخيص 🔑</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowOwnerPasscodeModal(true);
                        setOwnerPasscodeError('');
                        setOwnerPasscodeInput('');
                      }}
                      className="py-2.5 px-3 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-xl text-xs font-black text-amber-300 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Crown className="w-3.5 h-3.5 text-amber-400" />
                      <span>دخول المالك المعتمد 👑</span>
                    </button>
                  </div>

                  {showLockKeyInput && (
                    <form onSubmit={handleLockScreenActivateKey} className="bg-slate-950 p-3 rounded-2xl border border-slate-800 space-y-2 text-right">
                      <label className="text-[11px] font-bold text-slate-300 block">
                        أدخل مفتاح الترخيص أو كود مساحة العمل (WS-... للموظفين):
                      </label>
                      <input
                        type="text"
                        value={lockActivationKey}
                        onChange={(e) => setLockActivationKey(e.target.value.toUpperCase())}
                        placeholder="ACT-XXXX-... أو WS-XXXXXX"
                        className="w-full p-2.5 bg-slate-900 text-white font-mono rounded-xl border border-slate-700 focus:border-emerald-500 outline-none text-xs text-center uppercase tracking-wider"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={isResolvingWorkspaceCode}
                          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-all cursor-pointer"
                        >
                          {isResolvingWorkspaceCode ? 'جاري التحقق...' : 'تفعيل / ربط المساحة ⚡'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowLockKeyInput(false);
                            setLockActivationKey('');
                          }}
                          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </form>
                  )}

                  <button
                    type="button"
                    onClick={handleResetFreeTrial}
                    className="w-full py-2.5 px-4 bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-300 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                    <span>بدء فترة تجربة مجانية جديدة (7 أيام) 🚀</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {notification && (
          <div
            className={`fixed top-4 left-4 right-4 z-[160] p-4 rounded-2xl shadow-2xl flex items-center gap-3 max-w-md mx-auto ${
              notification.type === 'success'
                ? 'bg-slate-900 border border-slate-700 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle2 className="text-emerald-400 shrink-0 w-5 h-5" />
            ) : (
              <AlertCircle className="shrink-0 w-5 h-5 text-white" />
            )}
            <p className="font-bold text-xs sm:text-sm leading-relaxed">{notification.message}</p>
          </div>
        )}

        {showOwnerPasscodeModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[150] flex items-center justify-center p-4" dir="rtl">
            <div className="bg-slate-900 border border-amber-500/40 w-full max-w-sm rounded-3xl p-6 space-y-4 shadow-2xl text-right">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowOwnerPasscodeModal(false);
                    setOwnerPasscodeInput('');
                    setOwnerPasscodeError('');
                  }}
                  className="text-slate-400 hover:text-white text-sm cursor-pointer"
                >
                  ✕
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 font-black text-sm">دخول وتفعيل المالك المعتمد (أ. عزام)</span>
                  <Crown className="w-5 h-5 text-amber-400" />
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-bold">
                أدخل رمز المرور السري للمالك لتفعيل هذا الجهاز تلقائياً بترخيص دائم مدى الحياة (♾️) وفتح كافة صلاحيات النظام ولوحة الإدارة فوراً دون الحاجة لمصادقة خارجية:
              </p>

              <form onSubmit={handleOwnerPasscodeSubmit} className="space-y-3">
                <input
                  type="password"
                  value={ownerPasscodeInput}
                  onChange={(e) => {
                    setOwnerPasscodeInput(e.target.value);
                    setOwnerPasscodeError('');
                  }}
                  placeholder="رمز مرور المالك السري..."
                  className="w-full p-3 bg-slate-950 text-white rounded-xl border border-slate-800 focus:border-amber-500 outline-none text-sm text-center font-mono tracking-widest"
                  autoFocus
                />

                {ownerPasscodeError && (
                  <p className="text-xs text-rose-400 font-bold bg-rose-950/50 p-2 rounded-lg border border-rose-900/40">
                    {ownerPasscodeError}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black rounded-xl text-xs shadow-lg transition-all cursor-pointer"
                  >
                    تفعيل مدى الحياة وفتح النظام 👑
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowOwnerPasscodeModal(false);
                      setOwnerPasscodeInput('');
                      setOwnerPasscodeError('');
                    }}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {confirmAction && (
          <div className="fixed inset-0 bg-black/50 z-[140] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 space-y-4 shadow-2xl text-right" dir="rtl">
              <h3 className="text-xl font-bold text-slate-800">{confirmAction.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{confirmAction.message}</p>
              <div className="flex flex-col gap-2 pt-2">
                <div className="flex gap-2">
                  <Button className="flex-1" variant="danger" onClick={confirmAction.onConfirm}>
                    {confirmAction.confirmLabel || 'تأكيد'}
                  </Button>
                  <Button className="flex-1" variant="secondary" onClick={() => {
                    if (confirmAction.onCancel) confirmAction.onCancel();
                    setConfirmAction(null);
                  }}>إلغاء</Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {rejectingDevice && (
          <div className="fixed inset-0 bg-black/60 z-[140] flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-white w-full max-w-md rounded-3xl p-6 space-y-5 shadow-2xl text-right" dir="rtl">
              <div className="flex items-center gap-2 justify-start border-b border-slate-100 pb-3">
                <div className="w-9 h-9 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800">تجميد ترخيص العميل وحظر البرنامج 🔒</h3>
                  <p className="text-[11px] text-slate-400 font-bold">اسم المتجر: {rejectingDevice.storeName}</p>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-extrabold text-slate-500 block">اختر سبب تجميد التفعيل السريع:</label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    'انتهت فترة الاشتراك التجريبي أو السنوي للبرنامج ولم يتم التجديد.',
                    'تم تجميد الترخيص مؤقتاً لعدم سداد المستحقات المالية.',
                    'مخالفة بنود الاستخدام ومحاولة تشغيل الترخيص على جهاز آخر.',
                    'بناءً على طلب مباشر من صاحب المتجر لإيقاف أو نقل الخدمة.',
                  ].map((reason, index) => (
                    <button
                      key={`trial-reject-reason-${index}`}
                      type="button"
                      onClick={() => setRejectReasonText(reason)}
                      className={`p-2.5 text-xs text-right rounded-xl border font-bold transition-all ${
                        rejectReasonText === reason 
                          ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-xs' 
                          : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100/50'
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5 pt-2">
                  <label className="text-xs font-extrabold text-slate-500 block">أو اكتب نصاً مخصصاً يظهر للعميل:</label>
                  <textarea
                    value={rejectReasonText}
                    onChange={(e) => setRejectReasonText(e.target.value)}
                    placeholder="اكتب هنا سبب إيقاف التفعيل بالتفصيل..."
                    rows={3}
                    className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-300 focus:bg-white font-medium text-slate-700 transition-colors resize-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2 border-t border-slate-100">
                <button 
                  type="button"
                  onClick={confirmRejectCloudRequest}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-600/10 cursor-pointer"
                >
                  تأكيد إلغاء التفعيل وحظر الجهاز 🚫
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    setRejectingDevice(null);
                    setRejectReasonText('');
                  }}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  تراجع وإلغاء
                </button>
              </div>
            </div>
          </div>
        )}

        {/* لوحة تحكم وإدارة المالك الشاملة (أستاذ عزام) في شاشة القفل */}
        {showOwnerModal && (
          <Suspense fallback={null}>
            <OwnerDashboardModal
              isOpen={showOwnerModal}
              onClose={() => setShowOwnerModal(false)}
              currentUser={authenticatedUser}
              allCloudRequests={allCloudRequests}
              requestsError={cloudRequestsError}
              onRefreshRequests={handleRefreshCloudRequests}
              processingDeviceId={processingCloudRequestId}
              onApproveRequest={(req, dur) => handleApproveCloudRequest(req, dur)}
              onRejectRequest={(devId, sName) => handleRejectCloudRequest(devId, sName)}
              onDeleteRequest={(devId) => handleDeleteCloudRequest(devId)}
              onSignOut={handleGoogleSignOut}
              showNotification={showNotification}
            />
          </Suspense>
        )}
      </div>
    );
  }

  if (finalIsAppLocked) {
    return (
      <AppLockScreen
        key="app-lock-screen-standalone"
        isLocked={true}
        onUnlock={(matchedUser) => {
          setIsAppLocked(false);
          sessionStorage.setItem('session_app_unlocked', 'true');
          if (matchedUser) {
            setSessionActiveUser(matchedUser);
            if (matchedUser.assigned_cash_box_id != null) {
              setSelectedCashBoxId(matchedUser.assigned_cash_box_id);
            }
            showNotification(`🔓 مرحباً ${matchedUser.name}! تم الدخول لحسابك بنجاح`, 'success');
          } else {
            setSessionActiveUser(null);
            showNotification('🔓 مرحباً بك (المدير العام)! تم فك قفل النظام بنجاح', 'success');
          }
        }}
        storeName={storeName}
        adminPin={adminPin}
        appLockPin={appLockPin}
        appUsers={allAppUsers}
        verifyPinMatches={verifyPinMatches}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar Overlay and Drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <React.Fragment key="sidebar-nav-fragment">
            <motion.div
              key="sidebar-nav-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
            />

            <motion.aside
              key="sidebar-nav-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 250 }}
              className="fixed top-0 right-0 bottom-0 w-72 bg-white z-50 shadow-2xl border-l border-slate-100 flex flex-col"
            >
        <div className="p-6 border-b border-slate-50 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-xl">
              <TrendingUp className="text-white w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">{storeName}</h2>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-4 overflow-y-auto no-scrollbar">
          {/* المجموعة الأولى: التحليلات والمتابعة */}
          <div className="space-y-1">
            <p className="text-[10px] font-black text-slate-450 mr-2 mb-1.5">الرئيسية والتحليل</p>
            <SidebarButton 
              active={activeTab === 'dashboard'} 
              onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} 
              icon={<LayoutDashboard />} 
              label="الرئيسية" 
            />
            <SidebarButton 
              active={activeTab === 'analytics'} 
              onClick={() => {
                verifyAdminPermission('analytics', () => {
                  setActiveTab('analytics');
                  setIsSidebarOpen(false);
                }, '📊 صلاحية التقارير والتحليلات');
              }} 
              icon={<BarChart3 />} 
              label="التحليل البصري الذكي Power BI" 
              badge="تقارير"
              badgeColor="emerald"
              isLocked={!isUserActionAllowed({ actionType: 'analytics', activeUser, legacyProtectedActions: protectedActions, legacyPermissionsEnabled: permissionsEnabled })}
            />
          </div>

          {/* المجموعة الثانية: الكاونتر والمبيعات */}
          <div className="space-y-1">
            <p className="text-[10px] font-black text-slate-450 mr-2 mb-1.5">العمليات والبيع</p>
            <SidebarButton 
              active={activeTab === 'pos'} 
              onClick={() => { setActiveTab('pos'); setIsSidebarOpen(false); }} 
              icon={<ShoppingCart />} 
              label="نقطة البيع (الكاشير)" 
              badge={cart.length > 0 ? `${cart.reduce((sum, item) => sum + (item.cartQty || 1), 0)} قطع` : undefined}
              badgeColor="amber"
            />
            <SidebarButton 
              active={activeTab === 'history'} 
              onClick={() => { setActiveTab('history'); setIsSidebarOpen(false); }} 
              icon={<TrendingUp />} 
              label="سجل المبيعات اليومية" 
            />
          </div>

          {/* المجموعة الثالثة: قواعد البيانات والسلع */}
          <div className="space-y-1">
            <p className="text-[10px] font-black text-slate-455 mr-2 mb-1.5">إحصاءات السلع والحلفاء</p>
            <SidebarButton 
              active={activeTab === 'products'} 
              onClick={() => { setActiveTab('products'); setIsSidebarOpen(false); }} 
              icon={<Package />} 
              label="إدارة المخزون" 
              badge={summary.lowStock > 0 ? `${summary.lowStock} تنبيه` : undefined}
              badgeColor="red"
            />
            <SidebarButton 
              active={activeTab === 'customers'} 
              onClick={() => { setActiveTab('customers'); setIsSidebarOpen(false); }} 
              icon={<Users />} 
              label="الزبائن والديون" 
              badge={customers.filter(c => c.balance > 0).length > 0 ? `${customers.filter(c => c.balance > 0).length} مدين` : undefined}
              badgeColor="red"
            />
            <SidebarButton 
              active={activeTab === 'suppliers'} 
              onClick={() => { setActiveTab('suppliers'); setIsSidebarOpen(false); }} 
              icon={<Briefcase />} 
              label="الموردين والتسويات" 
              badge={suppliers.length > 0 ? `${suppliers.length} مورد` : undefined}
              badgeColor="violet"
            />
          </div>

          {/* المجموعة الرابعة: المحاسبة الذكية والمهام */}
          <div className="space-y-1">
            <p className="text-[10px] font-black text-slate-450 mr-2 mb-1.5">الإدارة المالية والذكاء</p>
            <SidebarButton 
              active={activeTab === 'notes'} 
              onClick={() => { setActiveTab('notes'); setIsSidebarOpen(false); }} 
              icon={<BookOpen />} 
              label="تصفية الصندوق والملاحظات" 
              badge={notes.filter(n => !n.is_completed).length > 0 ? `${notes.filter(n => !n.is_completed).length} مهام` : undefined}
              badgeColor="amber"
            />
            <SidebarButton 
              active={showExpensesModal} 
              onClick={() => { setShowExpensesModal(true); setIsSidebarOpen(false); }} 
              icon={<TrendingDown className="text-rose-500" />} 
              label="المصروفات التشغيلية" 
              badge={summary.totalExpenses && summary.totalExpenses > 0 ? formatPrice(summary.totalExpenses) : undefined}
              badgeColor="red"
            />
            <SidebarButton 
              active={showVoucherCenterModal} 
              onClick={() => { setShowVoucherCenterModal(true); setIsSidebarOpen(false); }} 
              icon={<FileText className="text-indigo-600" />} 
              label="سندات القبض والصرف" 
              badge={allVouchers.length > 0 ? `${allVouchers.length}` : undefined}
              badgeColor="emerald"
            />
            <SidebarButton 
              active={showApprovalInboxModal} 
              onClick={() => { setShowApprovalInboxModal(true); setIsSidebarOpen(false); }} 
              icon={<ShieldCheck className="text-amber-600" />} 
              label="مركز الاعتمادات والموافقات" 
              badge={pendingApprovalsCount > 0 ? `${pendingApprovalsCount} معلق` : undefined}
              badgeColor="amber"
            />
            <SidebarButton 
              active={showStockTransferModal} 
              onClick={() => { setShowStockTransferModal(true); setIsSidebarOpen(false); }} 
              icon={<Package className="text-cyan-600" />} 
              label="التحويل المخزني والحصص" 
              badge={allStockTransfers.filter(t => t.approval_status === 'pending').length > 0 ? `${allStockTransfers.filter(t => t.approval_status === 'pending').length}` : undefined}
              badgeColor="violet"
            />
            <SidebarButton 
              active={activeTab === 'security'} 
              onClick={() => {
                verifyAdminPermission('security_settings', () => {
                  setActiveTab('security');
                  setIsSidebarOpen(false);
                }, '🛡️ مركز الأمان والفريق والصلاحيات');
              }} 
              icon={<Users className="text-indigo-500" />} 
              label="الفريق والصلاحيات والأمان" 
              badge={allAppUsers.filter(u => u.is_active).length > 0 ? `${allAppUsers.filter(u => u.is_active).length}` : undefined}
              badgeColor="violet"
            />
            <SidebarButton 
              active={showExcelSyncModal} 
              onClick={() => { setShowExcelSyncModal(true); setIsSidebarOpen(false); }} 
              icon={<FileSpreadsheet className="text-emerald-500" />} 
              label="مركز المزامنة مع Excel 📊" 
              badge={excelSyncLinked ? "متصل" : undefined}
              badgeColor="emerald"
            />
            <SidebarButton 
              active={activeTab === 'smart-import'} 
              onClick={() => {
                verifyAdminPermission('smart_import', () => {
                  setActiveTab('smart-import');
                  setIsSidebarOpen(false);
                }, '✨ صلاحية الاستيراد الذكي (AI)');
              }} 
              icon={<Sparkles className="animate-pulse text-violet-500" />} 
              label="الاستيراد الذكي (AI) ✨" 
              badge="محاسب ذكي"
              badgeColor="violet"
              isLocked={!isUserActionAllowed({ actionType: 'smart_import', activeUser, legacyProtectedActions: protectedActions, legacyPermissionsEnabled: permissionsEnabled })}
            />
            <SidebarButton 
              active={false} 
              onClick={handleManualCheckUpdates} 
              icon={
                <RefreshCw
                  className={`w-4 h-4 ${
                    isCheckingUpdates
                      ? 'animate-spin text-emerald-600'
                      : hasPendingUpdate
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                  }`}
                />
              } 
              label={isCheckingUpdates ? 'جاري الفحص...' : 'فحص التحديث'} 
              badge={
                hasPendingUpdate && remoteAppConfig?.latestVersion
                  ? `جديد v${remoteAppConfig.latestVersion}`
                  : `v${currentAppVersion}`
              }
              badgeColor={hasPendingUpdate ? 'amber' : 'emerald'}
            />
          </div>

        </nav>

        <div className="p-3 border-t border-slate-150/40 bg-slate-50/40 rounded-b-3xl">
          <p className="text-[9px] text-slate-400 font-extrabold uppercase mb-2 pr-1">النظام وأمان البيانات</p>
          
          <div className="grid grid-cols-2 gap-1.5">
            {/* زر الإعدادات العامة */}
            <button 
              onClick={() => {
                verifyAdminPermission('settings', () => {
                  setActiveTab('settings');
                  setIsSidebarOpen(false);
                }, '⚙️ صلاحية إعدادات النظام');
              }}
              className={`flex items-center gap-2 p-2 rounded-xl border transition-all text-right cursor-pointer group ${
                activeTab === 'settings' 
                  ? 'bg-indigo-600 border-indigo-700 text-white shadow-sm' 
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100/60 hover:border-slate-300'
              }`}
            >
              <div className={`p-1.5 rounded-lg transition-all shrink-0 ${
                activeTab === 'settings' 
                  ? 'bg-indigo-500 text-white' 
                  : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100'
              }`}>
                <Settings className={`w-3.5 h-3.5 ${activeTab === 'settings' ? 'rotate-45' : 'group-hover:rotate-45 transition-transform duration-350'}`} />
              </div>
              <div className="min-w-0 flex-1 flex items-center justify-between gap-1">
                <span className="text-[10px] font-black block truncate leading-tight">الإعدادات</span>
                {!isUserActionAllowed({ actionType: 'settings', activeUser, legacyProtectedActions: protectedActions, legacyPermissionsEnabled: permissionsEnabled }) && (
                  <span className="text-[8px] font-black px-1 py-0.2 bg-amber-100 text-amber-800 rounded border border-amber-300 flex items-center gap-0.5 shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
            </button>

            {/* زر نسخة احتياطية */}
            <button 
              onClick={() => {
                setShowBackupOptionsModal(true);
                setIsSidebarOpen(false);
              }} 
              className={`flex items-center gap-2 p-2 rounded-xl transition-all text-right cursor-pointer group ${
                isBackupOverdue 
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white border border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.6)] animate-pulse hover:from-red-500 hover:to-rose-500' 
                  : 'bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-100/60'
              }`}
            >
              <div className={`p-1.5 rounded-lg transition-all shrink-0 ${
                isBackupOverdue 
                  ? 'bg-white/20 text-white' 
                  : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100'
              }`}>
                <Download className={`w-3.5 h-3.5 ${isBackupOverdue ? 'animate-bounce text-white' : 'group-hover:translate-y-0.5 transition-transform'}`} />
              </div>
              <div className="min-w-0">
                <span className={`text-[10px] font-black block truncate leading-tight ${isBackupOverdue ? 'text-white' : 'text-slate-700'}`}>
                  {isBackupOverdue ? 'نسخة مطلوبة ⚠️' : 'النسخ الاحتياطي'}
                </span>
              </div>
            </button>
          </div>
          
          {/* زر تثبيت البرنامج وتحميل APK بجانب الإعدادات - يظهر فقط لمتصفح الويب والـ PWA ويختفي داخل تطبيق الـ APK */}
          {!isStandaloneMode && !isNativeAndroid && (
            <button 
              onClick={() => setShowInstallModal(true)} 
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl transition-all mt-2 cursor-pointer shadow-sm bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white border border-emerald-500 font-bold"
            >
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-lg bg-white/20 text-white">
                  <Smartphone className="w-3.5 h-3.5" />
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black block leading-none">
                    تثبيت البرنامج (APK / PWA)
                  </span>
                  <span className="text-[8px] block font-medium mt-0.5 text-emerald-100">
                    تنزيل APK أو التثبيت السريع
                  </span>
                </div>
              </div>
              <span className="text-[8px] font-black px-1.5 py-0.5 rounded-full bg-white text-emerald-700">
                تحميل
              </span>
            </button>
          )}
        </div>
      </motion.aside>
    </React.Fragment>
  )}
</AnimatePresence>

      {/* لوحة الأقسام التفصيلية الجانبية المرنة */}
      <AnimatePresence>
        {isCategorySidebarOpen && (
          <React.Fragment key="category-sidebar-fragment">
            {/* الخلفية المظلمة */}
            <motion.div
              key="category-sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCategorySidebarOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[80]"
            />

            {/* ورقة الأقسام الجانبية */}
            <motion.aside
              key="category-sidebar-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 24, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 w-80 sm:w-85 bg-slate-50 z-[90] shadow-2xl border-l border-slate-100 flex flex-col text-right"
            >
              {/* هيدر اللوحة */}
              <div className="p-5 bg-white border-b border-slate-100 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-2.5">
                  <div className="bg-emerald-500 p-2 rounded-xl text-white shadow-sm">
                    <Package className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-xs text-slate-800">أقسام وتصنيفات المتجر</h3>
                    <p className="text-[10px] text-slate-400 font-bold">جميع أقسام السلع النشطة مع الإحصائيات</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsCategorySidebarOpen(false)} 
                  className="p-1.5 hover:bg-slate-100 hover:text-rose-500 text-slate-400 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* محتوى الأقسام المرتب احترافياً */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
                
                {/* ملخص إحصاءات الأقسام */}
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">ملخص البيانات والرفوف</p>
                  <div className="grid grid-cols-2 gap-2 text-right">
                    <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold">إجمالي السلع</p>
                      <p className="text-sm font-black text-slate-700">{products.length}</p>
                    </div>
                    <div className="bg-slate-50/60 p-3 rounded-xl border border-slate-100">
                      <p className="text-[10px] text-slate-400 font-bold">عدد الأقسام</p>
                      <p className="text-sm font-black text-slate-700">{categories.length - 1}</p>
                    </div>
                  </div>
                </div>

                {/* قائمة الأقسام مع البحث السريع والتصفية والفلترة الفورية */}
                <div className="space-y-2">
                  <p className="text-[10px] font-black text-slate-400 mr-1.5">اختر القسم لفلترة النتائج فوراً:</p>
                  
                  <div className="space-y-2.5">
                    {categories.map((cat, idx) => {
                      const itemsCount = categoryCounts[cat] || 0;
                      const isSelected = (activeTab === 'pos' && selectedCategory === cat) || (activeTab === 'products' && inventoryCategory === cat);
                      
                      return (
                        <motion.button
                          whileHover={{ x: -2 }}
                          key={`drawer-cat-${cat}-${idx}`}
                          onClick={() => {
                            if (activeTab === 'pos') {
                              setSelectedCategory(cat);
                            } else {
                              setInventoryCategory(cat);
                            }
                            setIsCategorySidebarOpen(false);
                            showNotification(`تصفية المنتجات حسب قسم "${cat}"`, 'success');
                          }}
                          className={`w-full flex items-center justify-between p-3 rounded-xl transition-all duration-205 cursor-pointer border ${
                            isSelected 
                              ? 'bg-emerald-600 text-white border-transparent shadow-md shadow-emerald-500/10 font-bold' 
                              : 'bg-white text-slate-700 border-slate-100 hover:border-slate-200 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-5 h-5 rounded-lg flex items-center justify-center ${
                              isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {categoryIcons[cat] || <Package className="w-3.5 h-3.5" />}
                            </span>
                            <span className="text-xs font-bold">{cat}</span>
                          </div>
                          
                          <div className="flex items-center gap-1.55">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              isSelected ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {itemsCount} قطعة
                            </span>
                            <ChevronLeft className={`w-3.5 h-3.5 transition-transform ${
                              isSelected ? 'text-white' : 'text-slate-300'
                            }`} />
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* ذيل ورقة الأقسام الجانبية */}
              <div className="p-4 bg-white border-t border-slate-100 text-center">
                <p className="text-[10px] text-slate-400 font-bold leading-relaxed">
                  يمكنك إضافة أقسام جديدة ببساطة عن طريق كتابة اسم القسم المطلوب في مربع "تصنيف السلعة" عند إضافتها أو تعديلها.
                </p>
              </div>
            </motion.aside>
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="p-4 bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="flex justify-between items-center max-w-lg mx-auto">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <Menu className="w-6 h-6 text-slate-600" />
          </button>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-emerald-700">{storeName}</h1>
            {isBackupSyncing && (
              <span className="text-[10px] font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full border border-violet-200 animate-pulse flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-ping" />
                تحديث...
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {isBackupOverdue && (
              <motion.button
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: [1, 1.05, 1], opacity: 1 }}
                transition={{ repeat: Infinity, duration: 2 }}
                onClick={() => setShowBackupOptionsModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-red-600 to-rose-600 text-white text-[11px] font-black rounded-xl shadow-[0_0_15px_rgba(239,68,68,0.65)] border border-red-400/80 cursor-pointer hover:from-red-500 hover:to-rose-500 active:scale-95 transition-all"
                title="مطلوب أخذ نسخة احتياطية للبيانات فوراً"
              >
                <Download className="w-3.5 h-3.5 animate-bounce" />
                <span className="hidden sm:inline">نسخة احتياطية ⚠️</span>
                <span className="sm:hidden">احتياطية ⚠️</span>
              </motion.button>
            )}
            {(permissionsEnabled || appLockEnabled || allAppUsers.some(u => u.is_active)) && (
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem('session_app_unlocked');
                  localStorage.removeItem('temp_reload_unlock');
                  setIsAppLocked(true);
                  showNotification('🔒 تم قفل الشاشة / جاهز لتبديل المستخدم', 'success');
                }}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-xl transition-all border border-slate-200/80 cursor-pointer flex items-center gap-1.5 text-[11px] font-black"
                title="قفل الشاشة أو تبديل المستخدم والصندوق"
              >
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate max-w-[90px]">
                  {activeUser ? activeUser.name : 'المدير العام'}
                </span>
                {allCashBoxes.length > 1 && (
                  <span className="hidden sm:inline px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-black">
                    {allCashBoxes.find(b => b.id === effectiveOperationBoxId)?.name || 'الرئيسي'}
                  </span>
                )}
              </button>
            )}
            {isSuperOwnerUser && (
              <button
                type="button"
                onClick={handleOpenOwnerPortal}
                className="px-2.5 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1 text-[11px] font-black"
                title="نافذة إدارة البرنامج"
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>نافذة المالك</span>
                {allCloudRequests.filter(r => r.status === 'pending').length > 0 && (
                  <span className="px-1.5 py-0.2 bg-rose-600 text-white rounded-full text-[9px] font-mono">
                    {allCloudRequests.filter(r => r.status === 'pending').length}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowGoogleAccountModal(true)}
              className={`px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 text-[11px] font-black ${
                authenticatedUser
                  ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200 shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200/80'
              }`}
              title={authenticatedUser ? `متصل كـ ${extractUserEmail(authenticatedUser, authenticatedEmail) || authenticatedUser.displayName || 'Google'} (اضغط لإدارة الحساب ومساحة العمل)` : 'تسجيل الدخول بحساب Google ومساحة العمل'}
            >
              {authenticatedUser?.photoURL ? (
                <img src={authenticatedUser.photoURL} alt="Google" className="w-4 h-4 rounded-full border border-indigo-300 object-cover" />
              ) : (
                <User className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {authenticatedUser ? (authenticatedUser.displayName ? authenticatedUser.displayName.split(' ')[0] : 'حسابي') : 'Google'}
              </span>
            </button>
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="text-emerald-600 w-5 h-5" />
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 max-w-lg mx-auto pb-10">
        {visibleOwnerNotices.map((notice) => (
          <div
            key={`main-notice-${notice.id}`}
            className={`mb-4 rounded-2xl p-3.5 border shadow-xs text-right space-y-1.5 ${
              notice.priority === 'important'
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : notice.priority === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-sky-50 border-sky-200 text-sky-950'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleDismissOwnerNotice(notice.id)}
                className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-white/80 hover:bg-white border border-black/10 cursor-pointer shrink-0"
              >
                تمت القراءة ✕
              </button>
              <div className="flex items-center gap-1.5 font-black text-xs">
                <span>{notice.title}</span>
                <Megaphone className={`w-4 h-4 shrink-0 ${
                  notice.priority === 'important'
                    ? 'text-rose-600'
                    : notice.priority === 'warning'
                      ? 'text-amber-600'
                      : 'text-sky-600'
                }`} />
              </div>
            </div>
            <p className="text-xs leading-relaxed font-medium whitespace-pre-line">{notice.message}</p>
          </div>
        ))}
        {false ? null : (
          <>
            {/* 1. Free Trial Banner */}
            {!isActivated && isInTrial && (
              <div className="mb-6 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm text-right">
                <div className="flex items-center gap-3">
                  <div className="bg-amber-100 p-2.5 rounded-xl text-amber-600 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-black text-amber-800">أنت تستخدم النسخة التجريبية المجانية ⏳</p>
                    <p className="text-[10px] text-amber-700 font-bold">متبقي لديك {trialDaysLeft} أيام تجريبية مجانية للبرنامج على هذا الجهاز.</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setActiveTab('settings');
                    showNotification('يرجى إدخال مفتاح التفعيل في كرت الاشتراك بالأسفل');
                  }}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer active:scale-95 shadow-md shadow-amber-600/10"
                >
                  تفعيل البرنامج الآن
                </button>
              </div>
            )}

            {/* 2. Expiring Subscription Banner */}
            {isActivated && activationDaysLeft !== null && activationDaysLeft <= 7 && (
              <div className="mb-6 bg-gradient-to-r from-rose-50 to-amber-50 border border-rose-200/80 rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm text-right animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="bg-rose-100 p-2.5 rounded-xl text-rose-600 shrink-0">
                    <AlertTriangle className="w-5 h-5 text-rose-500" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-black text-rose-800">تنبيه: اقترب انتهاء صلاحية تفعيل النظام ⚠️</p>
                    <p className="text-[10px] text-rose-700 font-bold">متبقي لديك {activationDaysLeft} أيام فقط على انتهاء التفعيل الحالي.</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setActiveTab('settings');
                    showNotification('يرجى إدخال مفتاح التفعيل الجديد لتجديد اشتراككم');
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition-all cursor-pointer active:scale-95 shadow-md shadow-rose-600/10"
                >
                  تجديد التفعيل الآن
                </button>
              </div>
            )}
          </>
        )}

        {!isOnline && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 bg-slate-900/95 border border-amber-500/40 p-3 sm:px-4 rounded-2xl text-slate-200 flex flex-wrap items-center justify-between gap-2 shadow-lg text-xs"
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
              <span className="font-extrabold text-amber-300">وضع العمل بدون إنترنت (أوفلاين 📴):</span>
              <span className="text-slate-300 text-[11px] font-medium">النظام يعمل محلياً بالكامل، وكافة الفواتير والديون والحركات تُحفظ تلقائياً في جهازك.</span>
            </div>
            <span className="text-[10px] bg-amber-500/15 text-amber-300 font-bold px-2 py-0.5 rounded-lg border border-amber-500/30">
              مخزن محلياً 100%
            </span>
          </motion.div>
        )}

        {deferredPrompt && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-emerald-600 p-4 rounded-3xl text-white flex items-center justify-between shadow-lg shadow-emerald-200"
          >
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-xl">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold">تثبيت التطبيق</p>
                <p className="text-xs opacity-90">احصل على وصول أسرع من شاشتك الرئيسية</p>
              </div>
            </div>
            <Button onClick={handleInstall} className="bg-white text-emerald-700 hover:bg-emerald-50">تثبيت</Button>
          </motion.div>
        )}
        <div className="relative">
          {activeTab === 'security' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل مركز الأمان والفريق...</div>}>
              <SecurityTeamView
                onBack={() => setActiveTab('dashboard')}
                initialTab="team"
                appLockEnabled={appLockEnabled}
                updateAppLockEnabled={updateAppLockEnabled}
                onLockScreenNow={() => {
                  sessionStorage.removeItem('session_app_unlocked');
                  localStorage.removeItem('temp_reload_unlock');
                  setIsAppLocked(true);
                }}
                adminPin={adminPin}
                updateAdminPin={updateAdminPin}
                updatePermissionsEnabled={updatePermissionsEnabled}
                showNotification={showNotification}
                appUsers={allAppUsers}
                cashBoxes={allCashBoxes}
                activeUser={activeUser}
                workspaceCode={workspaceMeta?.workspaceCode}
                onSyncWorkspace={handleSyncWorkspaceNow}
                onOpenStockTransfers={() => setShowStockTransferModal(true)}
                onAddUser={handleAddUser}
                onUpdateUser={handleUpdateUser}
                onDeleteUser={handleDeleteUser}
                onSwitchActiveUser={handleSwitchActiveUser}
                linkedDevices={linkedDevices}
                onToggleDeviceBlock={handleToggleLinkedDeviceBlock}
                onRemoveLinkedDevice={handleRemoveLinkedDeviceEntry}
                legacyProtectedActions={protectedActions}
                legacyPermissionsEnabled={permissionsEnabled}
              />
            </Suspense>
          )}

          {activeTab === 'dashboard' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل لوحة التحكم...</div>}>
              <DashboardView
                summary={summary}
                formatPrice={formatPrice}
                setActiveTab={setActiveTab}
                setScannerMode={setScannerMode}
                setIsScannerOpen={setIsScannerOpen}
                exportData={exportData}
                onOpenBackupOptions={() => setShowBackupOptionsModal(true)}
                isBackupOverdue={isBackupOverdue}
                verifyAdminPermission={verifyAdminPermission}
                activeUser={activeUser}
                permissionsEnabled={permissionsEnabled}
                protectedActions={protectedActions}
                setSalesDetailsTab={setSalesDetailsTab}
                setShowMonthlySalesDetailsModal={setShowMonthlySalesDetailsModal}
                setShowSalesSummaryModal={setShowSalesSummaryModal}
                setShowProfitSummaryModal={setShowProfitSummaryModal}
                setShowInventoryDetailsModal={setShowInventoryDetailsModal}
                setShowSupplierSummaryModal={setShowSupplierSummaryModal}
                setShowExpensesModal={setShowExpensesModal}
                setShowExcelSyncModal={setShowExcelSyncModal}
                onOpenVoucherCenter={() => setShowVoucherCenterModal(true)}
                onOpenApprovalInbox={() => setShowApprovalInboxModal(true)}
                onOpenStockTransfers={() => setShowStockTransferModal(true)}
                pendingApprovalsCount={pendingApprovalsCount}
                trendMode={trendMode}
                setTrendMode={setTrendMode}
                dailySales={liveTrends?.dailySales ?? EMPTY_LIST}
                monthlySalesTrend={liveTrends?.monthlySalesTrend ?? EMPTY_LIST}
                yearlySalesTrend={liveTrends?.yearlySalesTrend ?? EMPTY_LIST}
                topProducts={liveTrends?.topProducts ?? EMPTY_LIST}
              />
            </Suspense>
          )}

          {activeTab === 'pos' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل نقطة البيع...</div>}>
              <PosView
                setActiveTab={setActiveTab}
                setScannerMode={setScannerMode}
                setIsScannerOpen={setIsScannerOpen}
                scannedProductInfo={scannedProductInfo}
                setScannedProductInfo={setScannedProductInfo}
                formatPrice={formatPrice}
                addToCart={addToCart}
                showNotification={showNotification}
                categories={categories}
                categoryCounts={categoryCounts}
                categoryIcons={categoryIcons}
                setIsCategorySidebarOpen={setIsCategorySidebarOpen}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                products={posProducts}
                fetchProductHistory={fetchProductHistory}
                cart={cart}
                setCart={setCart}
                isCartExpanded={isCartExpanded}
                setIsCartExpanded={setIsCartExpanded}
                handlePrintCart={handlePrintCart}
                handleDownloadCartPDF={handleDownloadCartPDF}
                selectedCustomer={selectedCustomer}
                setSelectedCustomer={setSelectedCustomer}
                customers={customers}
                setShowAddCustomer={setShowAddCustomer}
                paymentType={paymentType}
                setPaymentType={setPaymentType}
                saleNotes={saleNotes}
                setSaleNotes={setSaleNotes}
                paidAmountInput={paidAmountInput}
                setPaidAmountInput={setPaidAmountInput}
                currency={currency}
                removeFromCart={removeFromCart}
                handleCheckout={handleCheckout}
                verifyAdminPermission={verifyAdminPermission}
                db={db}
              />
            </Suspense>
          )}

          {activeTab === 'products' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل المخزون والمنتجات...</div>}>
              <ProductsView
                setActiveTab={setActiveTab}
                handleDownloadInventoryPDF={handleDownloadInventoryPDF}
                setScannerMode={setScannerMode}
                setShowAddProduct={setShowAddProduct}
                categories={categories}
                categoryCounts={categoryCounts}
                categoryIcons={categoryIcons}
                setIsCategorySidebarOpen={setIsCategorySidebarOpen}
                inventoryCategory={inventoryCategory}
                setInventoryCategory={setInventoryCategory}
                products={products}
                fetchProductHistory={fetchProductHistory}
                formatPrice={formatPrice}
                setUpdatingStockProduct={setUpdatingStockProduct}
                setWithdrawingStockProduct={setWithdrawingStockProduct}
                verifyAdminPermission={verifyAdminPermission}
                setEditingProduct={setEditingProduct}
                handleDeleteProduct={handleDeleteProduct}
              />
            </Suspense>
          )}

          {activeTab === 'customers' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل العملاء...</div>}>
              <CustomersView
                setActiveTab={setActiveTab}
                setShowAddCustomer={setShowAddCustomer}
                customers={customers}
                fetchCustomerHistory={fetchCustomerHistory}
                formatPrice={formatPrice}
                setShowPaymentModal={setShowPaymentModal}
                handleDeleteCustomer={handleDeleteCustomer}
                setEditingCustomer={setEditingCustomer}
                onPrintCustomerStatement={handleQuickPrintCustomerStatement}
              />
            </Suspense>
          )}

          {activeTab === 'notes' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل الصندوق والملاحظات...</div>}>
              <NotesView
                setActiveTab={setActiveTab}
                setEditingNoteId={setEditingNoteId}
                setShowAddNote={setShowAddNote}
                notes={notes}
                noteFilter={noteFilter}
                setNoteFilter={setNoteFilter}
                setSelectedNote={setSelectedNote}
                handleToggleNoteCompletion={handleToggleNoteCompletion}
                handleEditNoteAction={handleEditNoteAction}
                handleDeleteNote={handleDeleteNote}
                formatDateWithDay={formatDateWithDay}
                verifyAdminPermission={verifyAdminPermission}
                setShowWithdrawModal={setShowWithdrawModal}
                currentCycleWithdrawalsTotal={currentCycleWithdrawalsTotal}
                currentCycleUnpaidWithdrawalsTotal={currentCycleUnpaidWithdrawalsTotal}
                currentCycleWithdrawals={currentCycleWithdrawals}
                formatPrice={formatPrice}
                formatDateTimeWithDay={formatDateTimeWithDay}
                handleRepayWithdrawal={handleRepayWithdrawal}
                handleDeleteWithdrawal={handleDeleteWithdrawal}
                lastSettleDate={lastSettleDate}
                setShowSettleModal={setShowSettleModal}
                activeOutstandingCash={activeOutstandingCash}
                expectedCashInDrawerNow={expectedCashInDrawerNow}
                grossCashBoxBeforeCycleSuppliers={grossCashBoxBeforeCycleSuppliers}
                priorCyclesUnsettledBalance={priorCyclesUnsettledBalance}
                priorCyclesUnpaidWithdrawalsTotal={priorCyclesUnpaidWithdrawalsTotal}
                allTimeDeliveredTotal={allTimeDeliveredTotal}
                currentCycleCashExpensesTotal={currentCycleCashExpensesTotal}
                currentCycleCashTotal={currentCycleCashTotal}
                currentCycleCashSales={currentCycleCashSales}
                currentCycleDebtPaymentsTotal={currentCycleDebtPaymentsTotal}
                carriedForwardDeficit={carriedForwardDeficit}
                currentCycleSupplierPaymentsTotal={currentCycleSupplierPaymentsTotal}
                currentCycleDebtTotal={currentCycleDebtTotal}
                currentCycleGrossDebtAdded={currentCycleGrossDebtAdded}
                currentCycleDebtDelta={currentCycleDebtDelta}
                totalAllCustomersDebt={totalAllCustomersDebt}
                currentCycleCancelledCashTotal={currentCycleCancelledCashTotal}
                currentCycleCancelledDebtTotal={currentCycleCancelledDebtTotal}
                currentCycleMovements={currentCycleMovements}
                salesSettlements={filteredSettlementsForView}
                handleDeleteSettlement={handleDeleteSettlement}
                cashBoxes={allCashBoxes}
                perBoxStates={perBoxStates}
                selectedCashBoxId={selectedCashBoxId}
                setSelectedCashBoxId={setSelectedCashBoxId}
                activeUser={activeUser}
                appUsers={allAppUsers}
                lockedCashBoxId={lockedCashBoxId}
                consolidatedExpectedCash={consolidatedCashBoxState.expectedCashInDrawerNow}
                onOpenCashBoxManager={(initialTab) => {
                  if (initialTab === 'boxes') {
                    verifyAdminPermission('security_settings', () => {
                      setCashBoxManagerTab('boxes');
                      setShowCashBoxManagerModal(true);
                    }, '🏦 إدارة الصناديق الفرعية');
                  } else {
                    setCashBoxManagerTab('transfer');
                    setShowCashBoxManagerModal(true);
                  }
                }}
                onOpenVoucherCenter={() => setShowVoucherCenterModal(true)}
                onOpenApprovalInbox={() => setShowApprovalInboxModal(true)}
                onOpenStockTransfers={() => setShowStockTransferModal(true)}
                pendingApprovalsCount={pendingApprovalsCount}
                boxOpeningBalance={boxOpeningBalance}
                currentCycleIncomingTransfersTotal={currentCycleIncomingTransfersTotal}
                currentCycleOutgoingTransfersTotal={currentCycleOutgoingTransfersTotal}
                currentCycleDrawerExpensesTotal={currentCycleDrawerExpensesTotal}
              />
            </Suspense>
          )}

          {activeTab === 'suppliers' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل الموردين...</div>}>
              <SuppliersView
                setActiveTab={setActiveTab}
                setShowAddSupplier={setShowAddSupplier}
                suppliers={suppliers}
                products={products}
                sales={allSalesForDetails}
                saleItems={allSaleItemsForDetails}
                supplierPayments={supplierPayments}
                customers={customers}
                fetchSupplierHistory={fetchSupplierHistory}
                formatPrice={formatPrice}
              />
            </Suspense>
          )}

          {activeTab === 'smart-import' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل الاستيراد الذكي...</div>}>
              <div className="space-y-6">
                <SmartImport 
                  storeName={storeName}
                  onGoBack={() => setActiveTab('dashboard')}
                  onImported={() => {
                    setTimeout(() => {
                      exportData();
                    }, 800);
                  }}
                  exportData={exportData}
                  importData={importData}
                  handleImportPython={handleImportPython}
                  isBackupOverdue={isBackupOverdue}
                  lastBackupDate={lastBackupDate}
                  backupAlertInterval={backupAlertInterval}
                  updateBackupAlertInterval={updateBackupAlertInterval}
                  isBackupSyncing={isBackupSyncing}
                  isAutoBackupEnabled={isAutoBackupEnabled}
                  setIsAutoBackupEnabled={setIsAutoBackupEnabled}
                  autoBackupFileStatus={autoBackupFileStatus}
                  forceLocalDiskBackup={forceLocalDiskBackup}
                  resetDatabase={resetDatabase}
                  showNotification={showNotification}
                  onOpenExcelSyncCenter={() => setShowExcelSyncModal(true)}
                  onOpenSecureExport={() => setShowSecureBackupModal(true)}
                  deviceID={deviceID}
                  isActivated={isActivated}
                  trialDaysLeft={trialDaysLeft}
                  activationDetails={activationDetails}
                  handleRequestCloudActivation={handleRequestCloudActivation}
                  isSubmittingRequest={isSubmittingRequest}
                  setActiveTab={setActiveTab}
                />
              </div>
            </Suspense>
          )}

          {activeTab === 'settings' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل الإعدادات...</div>}>
              <SettingsView
                isAutoBackupEnabled={isAutoBackupEnabled}
                setIsAutoBackupEnabled={setIsAutoBackupEnabled}
                setActiveTab={setActiveTab}
                storeName={storeName}
                setStoreName={setStoreName}
                storePhone={storePhone}
                setStorePhone={setStorePhone}
                updateStoreName={updateStoreName}
                currency={currency}
                updateCurrency={updateCurrency}
                roundingFactor={roundingFactor}
                updateRoundingFactor={updateRoundingFactor}
                activeUser={activeUser}
                appUsersCount={allAppUsers.filter(u => u.is_active).length}
                permissionsEnabled={permissionsEnabled}
                appLockEnabled={appLockEnabled}
                updateAppLockEnabled={updateAppLockEnabled}
                onLockScreenNow={() => {
                  sessionStorage.removeItem('session_app_unlocked');
                  localStorage.removeItem('temp_reload_unlock');
                  setIsAppLocked(true);
                }}
                protectedActions={protectedActions}
                verifyAdminPermission={verifyAdminPermission}
                onOpenSecurityCenter={() => setActiveTab('security')}
                exportData={exportData}
                isBackupOverdue={isBackupOverdue}
                lastBackupDate={lastBackupDate}
                backupAlertInterval={backupAlertInterval}
                updateBackupAlertInterval={updateBackupAlertInterval}
                handleImportPython={handleImportPython}
                importData={importData}
                isBackupSyncing={isBackupSyncing}
                autoBackupFileStatus={autoBackupFileStatus}
                forceLocalDiskBackup={forceLocalDiskBackup}
                resetDatabase={resetDatabase}
                deferredPrompt={deferredPrompt}
                handleInstall={handleInstall}
                requestGlobalCameraPermission={requestGlobalCameraPermission}
                showNotification={showNotification}
                deviceID={deviceID}
                isActivated={isActivated}
                trialDaysLeft={trialDaysLeft}
                activationDetails={activationDetails}
                workspaceEntitlement={workspaceEntitlement}
                workspaceMeta={workspaceMeta}
                authenticatedUser={authenticatedUser}
                authenticatedEmail={authenticatedEmail}
                isOwnerVerified={isSuperOwnerUser}
                isSyncingWorkspace={isSyncingWorkspace}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleSignOut={handleGoogleSignOut}
                onSyncWorkspaceNow={handleSyncWorkspaceNow}
                onDisconnectWorkspace={handleDisconnectWorkspace}
                onDeleteCloudWorkspace={handleDeleteCloudWorkspace}
                activationKeyInput={activationKeyInput}
                setActivationKeyInput={setActivationKeyInput}
                activationError={activationError}
                setActivationError={setActivationError}
                handleActivateApp={handleActivateApp}
                isResolvingWorkspaceKey={isResolvingWorkspaceCode}
                cloudRequest={cloudRequest}
                handleDeleteCloudRequest={handleDeleteCloudRequest}
                isSubmittingRequest={isSubmittingRequest}
                handleRequestCloudActivation={handleRequestCloudActivation}
                handleDeactivateApp={handleDeactivateApp}
                onOpenExcelSyncCenter={() => setShowExcelSyncModal(true)}
                onOpenSecureExport={() => setShowSecureBackupModal(true)}
                onCheckForUpdates={handleManualCheckUpdates}
                isCheckingUpdates={isCheckingUpdates}
                hasPendingUpdate={hasPendingUpdate}
                currentAppVersion={currentAppVersion}
                latestCloudVersion={remoteAppConfig?.latestVersion}
              />
            </Suspense>
          )}

          {activeTab === 'analytics' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل التحليلات...</div>}>
              <SmartAnalytics 
                currency={currency} 
                formatPrice={formatPrice} 
                onGoBack={() => setActiveTab('dashboard')} 
              />
            </Suspense>
          )}

          {activeTab === 'history' && (
            <Suspense fallback={<div className="p-12 text-center text-slate-400 font-bold">جاري تحميل سجل المبيعات...</div>}>
              <HistoryView
                setActiveTab={setActiveTab}
                enrichedSales={enrichedSales}
                historyFilter={historyFilter}
                setHistoryFilter={setHistoryFilter}
                expandedSaleId={expandedSaleId}
                handleExpandSale={handleExpandSale}
                expandedSaleItems={expandedSaleItems}
                printReceipt={printReceipt}
                verifyAdminPermission={verifyAdminPermission}
                handleRefundSale={handleRefundSale}
                formatDateTimeWithDay={formatDateTimeWithDay}
                formatPrice={formatPrice}
              />
            </Suspense>
          )}
        </div>

        {/* Modals */}
        <AnimatePresence>
          {notification && (
            <motion.div 
              key="modal-notification"
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 20 }}
              exit={{ opacity: 0, y: -50 }}
              className={`fixed top-4 left-4 right-4 z-[160] p-4 rounded-2xl shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-w-md mx-auto transition-all ${
                notification.type === 'success' 
                  ? 'bg-slate-900 border border-slate-800 text-white' 
                  : 'bg-red-600 text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                {notification.type === 'success' ? (
                  <CheckCircle2 className="text-emerald-400 shrink-0 w-5 h-5" />
                ) : (
                  <AlertCircle className="shrink-0 w-5 h-5 text-white" />
                )}
                <p className="font-bold text-sm leading-relaxed">{notification.message}</p>
              </div>
              {notification.action && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    notification.action?.onClick();
                    setNotification(null);
                  }}
                  className="bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white text-xs font-black px-4 py-2 rounded-xl transition-all shadow-[0_4px_12px_rgba(16,185,129,0.3)] self-end sm:self-auto shrink-0 flex items-center gap-1 border border-emerald-400/20 cursor-pointer"
                >
                  {notification.action.label}
                </button>
              )}
            </motion.div>
          )}

          {confirmAction && (
            <div key="modal-confirm" className="fixed inset-0 bg-black/50 z-[140] flex items-center justify-center p-4">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white w-full max-w-sm rounded-3xl p-6 space-y-4 shadow-2xl text-right"
                dir="rtl"
              >
                <h3 className="text-xl font-bold text-slate-800">{confirmAction.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{confirmAction.message}</p>
                <div className="flex flex-col gap-2 pt-2">
                  <div className="flex gap-2">
                    <Button className="flex-1" variant="danger" onClick={confirmAction.onConfirm}>
                      {confirmAction.confirmLabel || 'تأكيد'}
                    </Button>
                    {!confirmAction.secondaryLabel && (
                      <Button className="flex-1" variant="secondary" onClick={() => {
                        if (confirmAction.onCancel) confirmAction.onCancel();
                        setConfirmAction(null);
                      }}>إلغاء</Button>
                    )}
                  </div>
                  {confirmAction.secondaryLabel && confirmAction.onSecondaryConfirm && (
                    <Button className="w-full" variant="outline" onClick={confirmAction.onSecondaryConfirm}>
                      {confirmAction.secondaryLabel}
                    </Button>
                  )}
                  {confirmAction.secondaryLabel && (
                    <Button className="w-full" variant="secondary" onClick={() => {
                      if (confirmAction.onCancel) confirmAction.onCancel();
                      setConfirmAction(null);
                    }}>إغلاق بدون إلغاء</Button>
                  )}
                </div>
              </motion.div>
            </div>
          )}

          {rejectingDevice && (
            <div key="modal-reject-reason" className="fixed inset-0 bg-black/60 z-[140] flex items-center justify-center p-4 backdrop-blur-xs">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white w-full max-w-md rounded-3xl p-6 space-y-5 shadow-2xl text-right"
                dir="rtl"
              >
                <div className="flex items-center gap-2 justify-start border-b border-slate-100 pb-3">
                  <div className="w-9 h-9 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800">تجميد ترخيص العميل وحظر البرنامج 🔒</h3>
                    <p className="text-[11px] text-slate-400 font-bold">اسم المتجر: {rejectingDevice.storeName}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-extrabold text-slate-500 block">اختر سبب تجميد التفعيل السريع:</label>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      'انتهت فترة الاشتراك التجريبي أو السنوي للبرنامج ولم يتم التجديد.',
                      'تم تجميد الترخيص مؤقتاً لعدم سداد المستحقات المالية.',
                      'مخالفة بنود الاستخدام ومحاولة تشغيل الترخيص على جهاز آخر.',
                      'بناءً على طلب مباشر من صاحب المتجر لإيقاف أو نقل الخدمة.',
                    ].map((reason, index) => (
                      <button
                        key={`reject-reason-${index}`}
                        type="button"
                        onClick={() => setRejectReasonText(reason)}
                        className={`p-2.5 text-xs text-right rounded-xl border font-bold transition-all ${
                          rejectReasonText === reason 
                            ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-xs' 
                            : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100/50'
                        }`}
                      >
                        {reason}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <label className="text-xs font-extrabold text-slate-500 block">أو اكتب نصاً مخصصاً يظهر للعميل:</label>
                    <textarea
                      value={rejectReasonText}
                      onChange={(e) => setRejectReasonText(e.target.value)}
                      placeholder="اكتب هنا سبب إيقاف التفعيل بالتفصيل..."
                      rows={3}
                      className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-300 focus:bg-white font-medium text-slate-700 transition-colors resize-none"
                    />
                  </div>
                </div>

                <div className="flex gap-2.5 pt-2 border-t border-slate-100">
                  <button 
                    onClick={confirmRejectCloudRequest}
                    className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-600/10 cursor-pointer"
                  >
                    تأكيد إلغاء التفعيل وحظر الجهاز 🚫
                  </button>
                  <button 
                    onClick={() => {
                      setRejectingDevice(null);
                      setRejectReasonText('');
                    }}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    تراجع وإلغاء
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {showAddProduct && (
            <Suspense fallback={null}>
              <AddProductModal
                key="modal-add-product"
                showAddProduct={showAddProduct}
                setShowAddProduct={(show) => {
                  setShowAddProduct(show);
                  if (!show) setPendingBarcode('');
                }}
                scannerMode={scannerMode}
                setScannerMode={setScannerMode}
                setIsScannerOpen={setIsScannerOpen}
                suppliers={suppliers}
                handleAddProduct={handleAddProduct}
                setActiveTab={setActiveTab}
                initialBarcode={pendingBarcode}
                roundingFactor={roundingFactor}
              />
            </Suspense>
          )}

          {showProductDetails && (
            <div key="modal-product-details" className="fixed inset-0 bg-black/60 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm">
              <motion.div 
                initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                className="bg-slate-50 w-full max-w-md rounded-t-3xl sm:rounded-3xl flex flex-col max-h-[90vh] overflow-hidden"
              >
                <div className="bg-white p-6 border-b border-slate-200">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-2xl font-bold text-slate-800">{showProductDetails.name}</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <span className="text-slate-500 text-xs bg-slate-100 px-2.5 py-0.5 rounded-lg font-bold">{showProductDetails.category}</span>
                        {showProductDetails.barcode && (
                          <span className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100/50 font-mono px-2 py-0.5 rounded-lg flex items-center gap-1.5 font-bold">
                            <QrCode className="w-3 h-3" />
                            <span>{showProductDetails.barcode}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <button onClick={() => setShowProductDetails(null)} className="p-2 hover:bg-slate-100 rounded-full">
                      <ChevronLeft className="w-6 h-6 rotate-180 text-slate-400" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-slate-50 p-3 rounded-2xl text-center">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">التكلفة</p>
                      <p className="font-bold text-slate-700">{showProductDetails.cost_price}</p>
                    </div>
                    <div className="bg-emerald-50 p-3 rounded-2xl text-center">
                      <p className="text-[10px] text-emerald-600 font-bold uppercase">البيع</p>
                      <p className="font-bold text-emerald-700">{showProductDetails.sale_price}</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-2xl text-center">
                      <p className="text-[10px] text-blue-600 font-bold uppercase">المخزون</p>
                      <p className="font-bold text-blue-700">{showProductDetails.stock_quantity}</p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-0 bg-slate-50 relative">
                  <div className="sticky top-0 bg-slate-50/95 backdrop-blur-md z-20 px-6 py-4 border-b border-slate-200 shadow-sm flex justify-between items-center">
                    <h4 className="font-black text-slate-800 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-indigo-500" />
                      سجل حركة المخزون بالتفصيل
                    </h4>
                  </div>
                  
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 gap-3 p-6 pb-2">
                    {/* الوارد الجديد */}
                    <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-3 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                        <PackagePlus className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] text-emerald-600 font-bold mb-0.5">وارد وتزويد جديد</p>
                        <p className="text-lg font-black text-emerald-700 font-mono">
                          {productHistory.reduce((sum, log) => sum + ((log.change_amount > 0 && log.reason !== 'refund') ? log.change_amount : 0), 0)}
                        </p>
                      </div>
                    </div>

                    {/* المرتجعات */}
                    <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-3 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                        <RotateCcw className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] text-indigo-600 font-bold mb-0.5">بضاعة مرتجعة</p>
                        <p className="text-lg font-black text-indigo-700 font-mono">
                          {productHistory.reduce((sum, log) => sum + ((log.change_amount > 0 && log.reason === 'refund') ? log.change_amount : 0), 0)}
                        </p>
                      </div>
                    </div>

                    {/* المبيعات */}
                    <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-3 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                        <ShoppingCart className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] text-rose-600 font-bold mb-0.5">إجمالي المبيعات</p>
                        <p className="text-lg font-black text-rose-700 font-mono">
                          {productHistory.reduce((sum, log) => sum + ((log.change_amount < 0 && log.reason === 'sale') ? Math.abs(log.change_amount) : 0), 0)}
                        </p>
                      </div>
                    </div>

                    {/* التوالف والتسويات */}
                    <div className="bg-orange-50/50 border border-orange-100 rounded-2xl p-3 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                        <Minus className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] text-orange-600 font-bold mb-0.5">سحب وتسويات (نقص)</p>
                        <p className="text-lg font-black text-orange-700 font-mono">
                          {productHistory.reduce((sum, log) => sum + ((log.change_amount < 0 && log.reason !== 'sale') ? Math.abs(log.change_amount) : 0), 0)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Filter Tabs */}
                  <div className="px-6 py-2">
                    <div className="flex bg-slate-200/50 p-1 rounded-xl">
                      <button 
                        onClick={() => setInventoryHistoryFilter('all')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${inventoryHistoryFilter === 'all' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:bg-slate-200/50'}`}
                      >الكل</button>
                      <button 
                        onClick={() => setInventoryHistoryFilter('sales')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${inventoryHistoryFilter === 'sales' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:bg-slate-200/50'}`}
                      >مبيعات</button>
                      <button 
                        onClick={() => setInventoryHistoryFilter('refunds')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${inventoryHistoryFilter === 'refunds' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:bg-slate-200/50'}`}
                      >إرجاع</button>
                      <button 
                        onClick={() => setInventoryHistoryFilter('updates')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${inventoryHistoryFilter === 'updates' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:bg-slate-200/50'}`}
                      >تحديثات</button>
                    </div>
                  </div>

                  <div className="p-6 relative pt-2">
                    <div className="absolute top-2 bottom-0 right-10 w-0.5 bg-gradient-to-b from-slate-200 via-slate-200 to-transparent" />
                    <div className="space-y-6">
                      {productHistory.filter(log => {
                        if (inventoryHistoryFilter === 'all') return true;
                        if (inventoryHistoryFilter === 'sales') return log.reason === 'sale';
                        if (inventoryHistoryFilter === 'refunds') return log.reason === 'refund';
                        if (inventoryHistoryFilter === 'updates') return log.reason === 'manual_update' || log.reason === 'manual_withdraw' || log.reason === 'initial_stock' || log.reason === 'new_product' || log.reason === 'edit_product' || log.reason === 'delete_product';
                        return true;
                      }).length > 0 ? productHistory.filter(log => {
                        if (inventoryHistoryFilter === 'all') return true;
                        if (inventoryHistoryFilter === 'sales') return log.reason === 'sale';
                        if (inventoryHistoryFilter === 'refunds') return log.reason === 'refund';
                        if (inventoryHistoryFilter === 'updates') return log.reason === 'manual_update' || log.reason === 'manual_withdraw' || log.reason === 'initial_stock' || log.reason === 'new_product' || log.reason === 'edit_product' || log.reason === 'delete_product';
                        return true;
                      }).map((log, idx) => {
                        const isWithdrawal = log.reason === 'manual_withdraw' || (log.reason === 'manual_update' && log.change_amount < 0) || (log.change_amount < 0 && log.reason !== 'sale');
                        return (
                        <div key={`product-log-${log.id ?? 'no-id'}-${idx}`} className="relative flex items-start gap-4 group">
                          <div className={`w-10 h-10 rounded-2xl flex-shrink-0 flex items-center justify-center z-10 shadow-sm border-[3px] border-slate-50 transition-transform group-hover:scale-110
                            ${log.reason === 'sale' ? 'bg-rose-100 text-rose-600' : 
                              log.reason === 'refund' ? 'bg-indigo-100 text-indigo-600' : 
                              isWithdrawal ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-600'}`}
                          >
                            {log.reason === 'sale' ? <ShoppingCart className="w-5 h-5" /> : 
                             log.reason === 'refund' ? <RotateCcw className="w-5 h-5" /> : 
                             isWithdrawal ? <Minus className="w-5 h-5" /> : <PackagePlus className="w-5 h-5" />}
                          </div>
                          <div className="flex-1 bg-white p-4 rounded-3xl shadow-sm border border-slate-100/80 hover:border-slate-300 transition-all hover:shadow-md">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <p className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                                  {log.reason === 'sale' ? 'فاتورة مبيعات' : 
                                   log.reason === 'refund' ? 'إرجاع بضاعة / مردودات' : 
                                   log.reason === 'manual_withdraw' ? 'سحب من المخزن / تسوية نقصان' :
                                   log.reason === 'manual_update' ? (log.change_amount < 0 ? 'سحب من المخزن / تسوية نقصان' : 'تحديث أو إضافة مخزون') :
                                   log.reason === 'edit_product' ? 'تعديل بيانات المنتج' :
                                   log.reason === 'initial_stock' ? 'رصيد مخزون أولي' :
                                   log.reason === 'new_product' ? 'إضافة منتج جديد' :
                                   log.reason === 'delete_product' ? 'حذف صنف من المخزن' :
                                   log.type || (log.change_amount < 0 ? 'سحب / تسوية نقصان' : 'إضافة بضاعة جديدة')}
                                </p>
                                <p className="text-[11px] text-slate-500 font-bold mt-1 flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 opacity-70" />
                                  <span dir="ltr">{formatDateTimeWithDay(log.created_at)}</span>
                                </p>
                              </div>
                              <div className={`px-3 py-1.5 rounded-xl text-sm font-black font-mono shadow-sm border ${log.change_amount > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                                <span className="opacity-70 text-[10px] ml-1.5 font-sans">{log.change_amount > 0 ? 'إضافة' : 'سحب'}</span>
                                <span dir="ltr">{log.change_amount > 0 ? '+' : ''}{log.change_amount}</span>
                              </div>
                            </div>
                            {log.notes && (
                              <div className="mt-3 bg-slate-50/80 p-3 rounded-2xl flex items-start gap-2.5 border border-slate-100">
                                <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                                <p className="text-xs text-slate-600 leading-relaxed font-bold">
                                  {log.notes}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                      }) : (
                        <div className="text-center py-16 bg-white rounded-3xl border border-slate-100 border-dashed">
                          <Activity className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                          <p className="text-slate-500 font-bold">لا توجد حركات مسجلة لهذا المنتج بعد.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-white border-t border-slate-100">
                  <Button variant="secondary" className="w-full" onClick={() => setShowProductDetails(null)}>إغلاق</Button>
                </div>
              </motion.div>
            </div>
          )}

          {updatingStockProduct && (
            <div key="modal-updating-stock" className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center p-4 backdrop-blur-sm">
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                className="bg-white w-full max-w-sm rounded-[2rem] p-6 space-y-6 shadow-2xl relative"
                dir="rtl"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                      <RefreshCcw className="w-5 h-5 text-indigo-600" />
                      إضافة مخزون يدوية
                    </h3>
                    <p className="text-xs text-slate-500 font-bold mt-1 line-clamp-1">{updatingStockProduct.name}</p>
                  </div>
                  <button onClick={() => setUpdatingStockProduct(null)} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center justify-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400 font-bold mb-1">المخزون الحالي</p>
                    <p className="text-2xl font-black text-slate-700 font-mono">{updatingStockProduct.stock_quantity}</p>
                  </div>
                  <div className="w-px h-10 bg-slate-200"></div>
                  <div className="text-center">
                    <p className="text-[10px] text-indigo-400 font-bold mb-1">بعد التحديث</p>
                    <p className="text-2xl font-black font-mono text-emerald-600">
                      {updatingStockAmount ? (updatingStockProduct.stock_quantity + Number(updatingStockAmount)) : updatingStockProduct.stock_quantity}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-2">الالكمية المراد إضافتها</label>
                    <input 
                      type="number" 
                      className="w-full p-4 rounded-xl border-2 bg-slate-50 text-xl font-black font-mono text-center focus:outline-none transition-all border-emerald-200 focus:border-emerald-500 text-emerald-700"
                      value={updatingStockAmount}
                      onChange={e => setUpdatingStockAmount(e.target.value)}
                      placeholder="0"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-2">ملاحظات / سبب التحديث</label>
                    <input 
                      type="text" 
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 outline-none"
                      value={updatingStockNotes}
                      onChange={e => setUpdatingStockNotes(e.target.value)}
                      placeholder="مثال: بضاعة جديدة، جرد..."
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button className="flex-1 py-4 text-sm shadow-md" onClick={handleUpdateStock}>حفظ التحديث</Button>
                  <Button variant="secondary" className="py-4 px-6 text-sm" onClick={() => setUpdatingStockProduct(null)}>إلغاء</Button>
                </div>
              </motion.div>
            </div>
          )}

          {withdrawingStockProduct && (
            <div key="modal-withdrawing-stock" className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center p-4 backdrop-blur-sm">
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} 
                animate={{ scale: 1, opacity: 1 }} 
                className="bg-white w-full max-w-sm rounded-[2rem] p-6 space-y-6 shadow-2xl relative"
                dir="rtl"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                      <MinusCircle className="w-5 h-5 text-amber-600" />
                      سحب من المخزن / تسوية نقصان
                    </h3>
                    <p className="text-xs text-slate-500 font-bold mt-1 line-clamp-1">{withdrawingStockProduct.name}</p>
                  </div>
                  <button onClick={() => setWithdrawingStockProduct(null)} className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center justify-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400 font-bold mb-1">المخزون الحالي</p>
                    <p className="text-2xl font-black text-slate-700 font-mono">{withdrawingStockProduct.stock_quantity}</p>
                  </div>
                  <div className="w-px h-10 bg-slate-200"></div>
                  <div className="text-center">
                    <p className="text-[10px] text-amber-500 font-bold mb-1">بعد السحب</p>
                    <p className="text-2xl font-black font-mono text-amber-600">
                      {withdrawingStockAmount ? Math.max(0, withdrawingStockProduct.stock_quantity - Number(withdrawingStockAmount)) : withdrawingStockProduct.stock_quantity}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-2">الكمية المراد سحبها</label>
                    <input 
                      type="number" 
                      className="w-full p-4 rounded-xl border-2 bg-slate-50 text-xl font-black font-mono text-center focus:outline-none transition-all border-amber-200 focus:border-amber-500 text-amber-700"
                      value={withdrawingStockAmount}
                      onChange={e => setWithdrawingStockAmount(e.target.value)}
                      placeholder="0"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-2">ملاحظات / سبب السحب (مثل: تسوية نقصان، تلف...)</label>
                    <input 
                      type="text" 
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 outline-none"
                      value={withdrawingStockNotes}
                      onChange={e => setWithdrawingStockNotes(e.target.value)}
                      placeholder="مثال: تسوية نقصان، تلف، عينة..."
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button className="flex-1 py-4 text-sm shadow-md bg-amber-600 hover:bg-amber-700 text-white" onClick={handleWithdrawStock}>حفظ السحب</Button>
                  <Button variant="secondary" className="py-4 px-6 text-sm" onClick={() => setWithdrawingStockProduct(null)}>إلغاء</Button>
                </div>
              </motion.div>
            </div>
          )}

          <Suspense fallback={null}>
            {editingProduct && (
              <EditProductModal
              key="modal-edit-product"
              editingProduct={editingProduct}
              setEditingProduct={setEditingProduct}
              setScannerMode={setScannerMode}
              setIsScannerOpen={setIsScannerOpen}
              suppliers={suppliers}
              handleEditProduct={handleEditProduct}
              roundingFactor={roundingFactor}
            />
          )}

          {showAddSupplier && (
            <AddSupplierModal
              key="modal-add-supplier"
              showAddSupplier={showAddSupplier}
              setShowAddSupplier={setShowAddSupplier}
              handleAddSupplier={handleAddSupplier}
            />
          )}

          {showSupplierDetails && (
            <SupplierDetailsModal
              key="modal-supplier-details"
              showSupplierDetails={showSupplierDetails}
              setShowSupplierDetails={setShowSupplierDetails}
              supplierDetailsTab={supplierDetailsTab}
              setSupplierDetailsTab={setSupplierDetailsTab}
              supplierHistory={supplierHistory}
              formatPrice={formatPrice}
              getProductBadgeStyles={getProductBadgeStyles}
              formatDateWithDay={formatDateWithDay}
              setSelectedSupplierPayment={setSelectedSupplierPayment}
              verifyAdminPermission={verifyAdminPermission}
              setShowSupplierPaymentModal={setShowSupplierPaymentModal}
            />
          )}


          {showSupplierSummaryModal && (
            <SupplierSummaryModal
              key="modal-supplier-summary"
              showSupplierSummaryModal={showSupplierSummaryModal}
              setShowSupplierSummaryModal={setShowSupplierSummaryModal}
              summary={summary}
              suppliers={suppliers}
              products={products}
              sales={allSalesForDetails}
              saleItems={allSaleItemsForDetails}
              customers={customers}
              enrichedSupplierPayments={enrichedSupplierPayments}
              formatPrice={formatPrice}
              formatDateWithDay={formatDateWithDay}
              fetchSupplierHistory={fetchSupplierHistory}
              setSelectedSupplierPayment={setSelectedSupplierPayment}
            />
          )}

          {showInventoryDetailsModal && (
            <InventoryDetailsModal
              key="modal-inventory-details"
              showInventoryDetailsModal={showInventoryDetailsModal}
              setShowInventoryDetailsModal={setShowInventoryDetailsModal}
              summary={summary}
              selectedCostDetailType={selectedCostDetailType}
              setSelectedCostDetailType={setSelectedCostDetailType}
              costDetailSearchTerm={costDetailSearchTerm}
              setCostDetailSearchTerm={setCostDetailSearchTerm}
              filteredCostDetailsList={filteredCostDetailsList}
              formatPrice={formatPrice}
            />
          )}

          {showSalesSummaryModal && (
            <SalesSummaryModal
              key="modal-sales-summary"
              showSalesSummaryModal={showSalesSummaryModal}
              setShowSalesSummaryModal={setShowSalesSummaryModal}
              summary={summary}
              products={products}
              saleItems={allSaleItemsForDetails}
              sales={allSalesForDetails}
              formatPrice={formatPrice}
            />
          )}

          {showProfitSummaryModal && (
            <ProfitSummaryModal
              key="modal-profit-summary"
              showProfitSummaryModal={showProfitSummaryModal}
              setShowProfitSummaryModal={setShowProfitSummaryModal}
              summary={{
                ...summary,
                expensesTotal: summary.totalExpenses,
                totalSalesRevenue: summary.totalSales
              }}
              formatPrice={formatPrice}
              onOpenExpensesModal={() => setShowExpensesModal(true)}
            />
          )}

          {showExpensesModal && (
            <ExpensesModal
              key="modal-expenses-manager"
              isOpen={showExpensesModal}
              onClose={() => setShowExpensesModal(false)}
              formatPrice={formatPrice}
              currency={currency}
              storeName={storeName}
              cashBoxes={allCashBoxes}
              defaultCashBoxId={effectiveOperationBoxId}
              lockedCashBoxId={lockedCashBoxId}
              activeUser={activeUser}
              onExpenseChanged={async () => {
                const allExpenses = await db.expenses.toArray();
                const totalExpenses = allExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
                setSummary(prev => ({
                  ...prev,
                  totalExpenses,
                  netProfit: prev.totalProfit - totalExpenses
                }));
              }}
            />
          )}

          {showMonthlySalesDetailsModal && (
            <MonthlySalesDetailsModal
              key="modal-monthly-sales-details"
              showMonthlySalesDetailsModal={showMonthlySalesDetailsModal}
              setShowMonthlySalesDetailsModal={setShowMonthlySalesDetailsModal}
              salesDetailsStats={salesDetailsStats}
              salesDetailsTab={salesDetailsTab}
              setSalesDetailsTab={setSalesDetailsTab}
              formatPrice={formatPrice}
            />
          )}

          {showSupplierPaymentModal && (
            <SupplierPaymentModal
              key="modal-supplier-payment"
              showSupplierPaymentModal={showSupplierPaymentModal}
              setShowSupplierPaymentModal={setShowSupplierPaymentModal}
              handleSupplierPayment={handleSupplierPayment}
              formatPrice={formatPrice}
            />
          )}

          {selectedSupplierPayment && (
            <SupplierPaymentDetailsModal
              key="modal-supplier-payment-details"
              selectedSupplierPayment={selectedSupplierPayment}
              setSelectedSupplierPayment={setSelectedSupplierPayment}
              formatPrice={formatPrice}
              formatDateTimeWithDay={formatDateTimeWithDay}
              onPrintVoucher={(payment) => {
                setActiveVoucherData({
                  type: 'payment',
                  voucherNumber: `PAY-${String(payment.id || Date.now()).slice(-6)}`,
                  date: payment.payment_date || new Date().toISOString(),
                  partyName: payment.supplier_name || showSupplierDetails?.name || 'المورد',
                  partyPhone: showSupplierDetails?.phone || '',
                  amount: payment.amount,
                  previousBalance: payment.previous_balance || 0,
                  newBalance: payment.new_balance !== undefined ? payment.new_balance : 0,
                  notes: payment.notes || 'سداد دفعة للمورد',
                  paymentMethod: 'cash'
                });
                setVoucherModalOpen(true);
              }}
            />
          )}

          {showAddNote && (
            <AddNoteModal
              key="modal-add-note"
              showAddNote={showAddNote}
              setShowAddNote={setShowAddNote}
              editingNoteId={editingNoteId}
              setEditingNoteId={setEditingNoteId}
              notes={notes}
              handleAddNote={handleAddNote}
            />
          )}

          {selectedNote && (
            <NoteDetailsModal
              key="modal-note-details"
              selectedNote={selectedNote}
              setSelectedNote={setSelectedNote}
              formatDateWithDay={formatDateWithDay}
              handleCopyNoteContent={handleCopyNoteContent}
              handleToggleNoteCompletion={handleToggleNoteCompletion}
              handleEditNoteAction={handleEditNoteAction}
              handleDeleteNote={handleDeleteNote}
            />
          )}

          {showAddCustomer && (
            <AddCustomerModal
              key="modal-add-customer"
              showAddCustomer={showAddCustomer}
              setShowAddCustomer={setShowAddCustomer}
              handleAddCustomer={handleAddCustomer}
              customers={customers}
              formatPrice={formatPrice}
              onSelectExistingCustomer={(c) => {
                setSelectedCustomer(c.id);
                setIsCartExpanded(true);
              }}
              fetchCustomerHistory={fetchCustomerHistory}
            />
          )}

          {editingCustomer && (
            <EditCustomerModal
              key="modal-edit-customer"
              customer={editingCustomer}
              onClose={() => setEditingCustomer(null)}
              onUpdateCustomer={handleUpdateCustomer}
              customers={customers}
            />
          )}

          {showPaymentModal && (
            <CustomerPaymentModal
              key="modal-customer-payment"
              showPaymentModal={showPaymentModal}
              setShowPaymentModal={setShowPaymentModal}
              handlePayment={handlePayment}
              formatPrice={formatPrice}
              currency={currency}
            />
          )}

          {showCustomerAdjustmentModal && (
            <CustomerAdjustmentModal
              key="modal-customer-adjustment"
              showCustomerAdjustmentModal={showCustomerAdjustmentModal}
              setShowCustomerAdjustmentModal={setShowCustomerAdjustmentModal}
              handleCustomerAdjustmentSubmit={handleCustomerAdjustmentSubmit}
              formatPrice={formatPrice}
              currency={currency}
            />
          )}

          {showSettleModal && (
            <SettleModal
              key="modal-settle"
              showSettleModal={showSettleModal}
              setShowSettleModal={setShowSettleModal}
              currentCycleCashSales={settlementTargetState.currentCycleCashSales}
              currentCycleDebtPaymentsTotal={settlementTargetState.currentCycleDebtPaymentsTotal}
              currentCycleDebtTotal={settlementTargetState.currentCycleNetDebt}
              currentCycleGrossDebtAdded={settlementTargetState.currentCycleGrossDebtAdded}
              totalAllCustomersDebt={settlementTargetState.totalAllCustomersDebt}
              currentCycleCancelledCashTotal={settlementTargetState.currentCycleCancelledCashTotal}
              carriedForwardDeficit={settlementTargetState.carriedForwardDeficit}
              priorCyclesUnsettledBalance={settlementTargetState.priorCyclesUnsettledBalance}
              grossCashBoxBeforeCycleSuppliers={settlementTargetState.grossCashBoxBeforeCycleSuppliers}
              currentCycleUnpaidWithdrawalsTotal={settlementTargetState.currentCycleUnpaidWithdrawalsTotal}
              activeOutstandingCash={settlementTargetState.activeOutstandingCash}
              currentCycleSupplierPaymentsTotal={settlementTargetState.currentCycleSupplierPaymentsTotal}
              handleSaveSettlement={handleSaveSettlement}
              formatPrice={formatPrice}
              currency={currency}
              cashBoxName={allCashBoxes.find(b => b.id === settlementTargetBoxId)?.name || 'الصندوق الرئيسي'}
            />
          )}

          {showCashBoxManagerModal && (
            <CashBoxManagerModal
              key="modal-cashbox-manager"
              isOpen={showCashBoxManagerModal}
              initialTab={cashBoxManagerTab}
              onClose={() => setShowCashBoxManagerModal(false)}
              cashBoxes={allCashBoxes}
              cashBoxTransfers={allCashBoxTransfers}
              perBoxStates={perBoxStates}
              appUsers={allAppUsers}
              activeUser={activeUser}
              lockedCashBoxId={lockedCashBoxId}
              onCreateCashBox={handleCreateCashBox}
              onUpdateCashBox={handleUpdateCashBox}
              onDeleteCashBox={handleDeleteCashBox}
              onTransferBetweenBoxes={handleTransferBetweenBoxes}
              formatPrice={formatPrice}
              currency={currency}
            />
          )}

          {showVoucherCenterModal && (
            <VoucherCenterModal
              key="modal-voucher-center"
              isOpen={showVoucherCenterModal}
              onClose={() => setShowVoucherCenterModal(false)}
              vouchers={allVouchers}
              cashBoxes={allCashBoxes}
              customers={customers}
              suppliers={suppliers}
              appUsers={allAppUsers}
              activeUser={activeUser}
              lockedCashBoxId={lockedCashBoxId}
              defaultCashBoxId={effectiveOperationBoxId}
              currency={currency}
              formatPrice={formatPrice}
              onCreateVoucher={handleCreateVoucher}
              onPrintVoucher={(voucherData) => {
                setActiveVoucherData(voucherData);
                setVoucherModalOpen(true);
              }}
            />
          )}

          {showApprovalInboxModal && (
            <ApprovalInboxModal
              key="modal-approval-inbox"
              isOpen={showApprovalInboxModal}
              onClose={() => setShowApprovalInboxModal(false)}
              vouchers={allVouchers}
              cashBoxTransfers={allCashBoxTransfers}
              stockTransfers={allStockTransfers}
              cashBoxes={allCashBoxes}
              activeUser={activeUser}
              formatPrice={formatPrice}
              liveActivities={liveBranchActivities}
              currentDeviceId={deviceID}
              onApproveVoucher={handleApproveVoucher}
              onRejectVoucher={handleRejectVoucher}
              onApproveCashTransfer={handleApproveCashTransfer}
              onRejectCashTransfer={handleRejectCashTransfer}
              onApproveStockTransfer={handleApproveStockTransfer}
              onRejectStockTransfer={handleRejectStockTransfer}
            />
          )}

          {showStockTransferModal && (
            <StockTransferModal
              key="modal-stock-transfer"
              isOpen={showStockTransferModal}
              onClose={() => setShowStockTransferModal(false)}
              products={products}
              appUsers={allAppUsers}
              stockAllocations={allStockAllocations}
              stockTransfers={allStockTransfers}
              activeUser={activeUser}
              onCreateStockTransfer={handleCreateStockTransfer}
            />
          )}

          {showCustomerDetails && (
            <CustomerDetailsModal
              key="modal-customer-details"
              showCustomerDetails={showCustomerDetails}
              setShowCustomerDetails={setShowCustomerDetails}
              customerStats={customerStats}
              ledgerEntries={ledgerEntries}
              printStatement={printStatement}
              handleDownloadPDF={handleDownloadPDF}
              handleShareWhatsApp={handleShareWhatsApp}
              printReceipt={printReceipt}
              formatPrice={formatPrice}
              formatDateTimeWithDay={formatDateTimeWithDay}
              setShowPaymentModal={setShowPaymentModal}
              setShowCustomerAdjustmentModal={setShowCustomerAdjustmentModal}
              verifyAdminPermission={verifyAdminPermission}
              onEditCustomer={(c) => setEditingCustomer(c)}
              storeName={storeName}
              storePhone={storePhone}
              currency={currency}
              onPrintVoucher={(voucher) => {
                setActiveVoucherData(voucher);
                setVoucherModalOpen(true);
              }}
            />
          )}

          {/* PIN Verification Modal / واجهة التحقق من رمز أمان المدير */}
          {pinModal.isOpen && (
            <PinVerificationModal
              key="modal-pin-verification"
              pinModal={pinModal}
              setPinModal={setPinModal}
              verifyPinMatches={verifyPinMatches}
              adminPin={adminPin}
              updateAdminPin={updateAdminPin}
              updatePermissionsEnabled={updatePermissionsEnabled}
              showNotification={showNotification}
            />
          )}

          {showWithdrawModal && (
            <WithdrawModal
              key="modal-withdraw"
              showWithdrawModal={showWithdrawModal}
              setShowWithdrawModal={setShowWithdrawModal}
              handleSaveWithdrawal={handleSaveWithdrawal}
              currency={currency}
            />
          )}

          {isScannerOpen && (
            <BarcodeScanner 
              key="modal-barcode-scanner"
              onScan={handleBarcodeScan}
              onClose={() => setIsScannerOpen(false)}
              title={
                scannerMode === 'pos' ? "قراءة باركود السلعة للمبيعات" : 
                scannerMode === 'add-product' ? "مسح باركود لمنتج جديد" : "تحديث باركود المنتج"
              }
              autoClose={scannerMode !== 'pos'}
              scannerMode={scannerMode}
              cart={cart}
              onUpdateCartQuantity={updateCartQuantity}
              onRemoveFromCart={removeFromCart}
              onCheckout={handleCheckout}
              onPrintCart={handlePrintCart}
              onDownloadCart={handleDownloadCartPDF}
              formatPrice={formatPrice}
              paymentType={paymentType}
              setPaymentType={setPaymentType}
              selectedCustomer={selectedCustomer}
              setSelectedCustomer={setSelectedCustomer}
              customers={customers}
            />
          )}

          {voucherModalOpen && (
            <VoucherModal
              key="modal-voucher-print"
              isOpen={voucherModalOpen}
              onClose={() => {
                setVoucherModalOpen(false);
                setActiveVoucherData(null);
              }}
              voucher={activeVoucherData}
              storeName={storeName}
              formatPrice={formatPrice}
              currency={currency}
            />
          )}

          {receiptModalOpen && (
            <ReceiptModal
              key="modal-receipt-print-preview"
              isOpen={receiptModalOpen}
              onClose={() => {
                setReceiptModalOpen(false);
                setActiveReceiptData(null);
              }}
              receiptData={activeReceiptData}
              storeName={storeName}
              storePhone={storePhone}
              formatPrice={formatPrice}
              currency={currency}
            />
          )}

          {statementPrintModalOpen && activeStatementPrintData && (
            <CustomerStatementPrintModal
              key="modal-statement-print-preview"
              isOpen={statementPrintModalOpen}
              onClose={() => {
                setStatementPrintModalOpen(false);
                setActiveStatementPrintData(null);
              }}
              customer={activeStatementPrintData.customer}
              entries={activeStatementPrintData.entries}
              stats={activeStatementPrintData.stats}
              monthLabel={activeStatementPrintData.monthLabel}
              storeName={storeName}
              storePhone={storePhone}
              formatPrice={formatPrice}
              currency={currency}
              onExportPDF={() => {
                handleDownloadPDF(
                  activeStatementPrintData.customer,
                  activeStatementPrintData.entries,
                  activeStatementPrintData.stats,
                  activeStatementPrintData.monthLabel
                );
              }}
              onShareWhatsApp={() => {
                handleShareWhatsApp(
                  activeStatementPrintData.customer,
                  activeStatementPrintData.stats,
                  activeStatementPrintData.monthLabel
                );
              }}
            />
          )}

          {showExcelSyncModal && (
            <ExcelSyncCenterModal
              key="modal-excel-sync-center"
              isOpen={showExcelSyncModal}
              onClose={() => setShowExcelSyncModal(false)}
              showNotification={showNotification}
            />
          )}

          {showBackupOptionsModal && (
            <BackupOptionsModal
              key="modal-backup-options"
              isOpen={showBackupOptionsModal}
              onClose={() => setShowBackupOptionsModal(false)}
              exportData={exportData}
              importData={importData}
              handleImportPython={handleImportPython}
              lastBackupDate={lastBackupDate}
              isBackupOverdue={isBackupOverdue}
              onOpenSmartImportHub={() => {
                setActiveTab('smart-import');
                setIsSidebarOpen(false);
              }}
              onOpenSecureExport={() => {
                setShowBackupOptionsModal(false);
                setShowSecureBackupModal(true);
              }}
            />
          )}

          {showSecureBackupModal && (
            <SecureBackupModal
              key="modal-secure-backup-export"
              isOpen={showSecureBackupModal}
              onClose={() => setShowSecureBackupModal(false)}
              storeName={storeName}
              adminPin={adminPin}
              onSuccessNotification={showNotification}
            />
          )}

          {showDecryptBackupModal && (
            <DecryptBackupModal
              key="modal-decrypt-backup-import"
              isOpen={showDecryptBackupModal}
              onClose={() => {
                setShowDecryptBackupModal(false);
                setEncryptedBackupPayload(null);
              }}
              encryptedContainer={encryptedBackupPayload}
              onSuccessDecrypted={async (decryptedData) => {
                try {
                  const { importAndRepairDatabaseOffline } = await import('./services/dataSanitizer');
                  const { report, success } = await importAndRepairDatabaseOffline(decryptedData, 'replace');
                  if (success) {
                    setAuditReport(report);
                    setShowAuditModal(true);
                    showNotification('تم فك التشفير واستيراد قاعدة البيانات بنجاح تام!', 'success');
                  } else {
                    showNotification('فشل استيراد البيانات بعد فك التشفير', 'error');
                  }
                } catch (err: any) {
                  showNotification('حدث خطأ أثناء معالجة البيانات: ' + err.message, 'error');
                }
              }}
            />
          )}

          {showAuditModal && (
            <DataAuditReportModal
              key="modal-data-audit-report"
              isOpen={showAuditModal}
              onClose={() => setShowAuditModal(false)}
              report={auditReport}
              onComplete={() => {
                setTimeout(() => window.location.reload(), 300);
              }}
            />
          )}
          </Suspense>

          {showEmployeeWorkspaceLoginModal && (
            <div key="modal-employee-ws-login" className="fixed inset-0 bg-black/60 backdrop-blur-md z-[130] flex items-center justify-center p-4" dir="rtl">
              <motion.div
                initial={{ scale: 0.94, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.94, opacity: 0, y: 12 }}
                className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-slate-200 text-right"
              >
                <div className="bg-gradient-to-l from-indigo-600 to-sky-600 p-5 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-white/15 rounded-2xl">
                      <Cloud className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black">دخول الموظف / الفرع لمساحة العمل</h3>
                      <p className="text-[11px] text-indigo-100 font-bold">
                        {verifiedWorkspacePreview
                          ? `تم التحقق من: ${verifiedWorkspacePreview.storeName} (${verifiedWorkspacePreview.workspaceCode})`
                          : 'الارتباط بالصلاحية الممنوحة من المدير'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEmployeeWorkspaceLoginModal(false);
                      setJoinWorkspaceError('');
                    }}
                    className="p-1.5 bg-white/15 hover:bg-white/25 rounded-xl text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleJoinWorkspace} className="p-5 space-y-3.5">
                  {verifiedWorkspacePreview && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs">
                      <span className="font-black text-emerald-800">{verifiedWorkspacePreview.storeName}</span>
                      <span className="font-mono font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-lg border border-emerald-200">
                        {verifiedWorkspacePreview.workspaceCode}
                      </span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-black text-slate-700 block">اسم المستخدم (الممنوح من المدير)</label>
                    <input
                      type="text"
                      value={subUsernameInput}
                      onChange={(e) => setSubUsernameInput(e.target.value)}
                      placeholder="مثال: ahmad_1"
                      autoFocus
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono font-bold text-left dir-ltr focus:border-indigo-500 outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-black text-slate-700 block">كلمة المرور أو رمز PIN الخاص بالموظف</label>
                    <input
                      type="password"
                      value={subPasswordInput}
                      onChange={(e) => setSubPasswordInput(e.target.value)}
                      placeholder="أدخل كلمة المرور الخاصة بك"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono font-bold text-center dir-ltr focus:border-indigo-500 outline-none"
                    />
                  </div>

                  {joinWorkspaceError && (
                    <p className="text-xs text-rose-600 font-bold bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                      {joinWorkspaceError}
                    </p>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={isJoiningWorkspace}
                      className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-2xl text-xs font-black cursor-pointer shadow-md"
                    >
                      {isJoiningWorkspace ? 'جاري التحقق وتنزيل الصلاحيات...' : 'دخول وتفعيل صلاحية الموظف ✅'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEmployeeWorkspaceLoginModal(false);
                        setJoinWorkspaceError('');
                      }}
                      className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-black cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* راية إشعار تثبيت التطبيق للمتصفح فقط - تختفي تماماً داخل تطبيق الـ APK والتطبيق المستقل */}
        {!isStandaloneMode && !isNativeAndroid && (
          <BrowserInstallBanner 
            key="global-browser-install-banner"
            show={showBrowserBanner}
            onOpenInstallModal={() => setShowInstallModal(true)}
            onDismiss={() => {
              setShowBrowserBanner(false);
              if (typeof sessionStorage !== 'undefined') {
                sessionStorage.setItem('dismiss_browser_install_banner', 'true');
              }
            }}
          />
        )}

        {/* راية تنبيه التحديثات والإصدارات الجديدة (الواجهة الموحدة الوحيدة للتحديث) */}
        <UpdateNotificationBanner 
          key="global-update-notification-banner"
          show={showUpdateBanner}
          updateMessage={updateBannerMessage}
          currentVersion={currentAppVersion}
          versionName={remoteAppConfig?.latestVersion}
          isNativeAndroid={isNativeAndroid}
          onUpdateNow={handleUpdateAppNow}
          onDismiss={() => setShowUpdateBanner(false)}
          onDownloadAPK={handleDownloadAPK}
        />

        {/* نافذة تثبيت التطبيق وتحميل ملف APK المستقل */}
        {showInstallModal && (
          <Suspense fallback={null}>
            <InstallAppModal 
              key="global-install-app-modal"
              isOpen={showInstallModal}
              onClose={() => setShowInstallModal(false)}
              deferredPrompt={deferredPrompt}
              onInstallPWA={handleInstallPWA}
              isStandalone={isStandaloneMode}
            />
          </Suspense>
        )}

        {/* نافذة إدارة حساب Google ومساحة العمل */}
        {showGoogleAccountModal && (
          <Suspense fallback={null}>
            <GoogleAccountModal
              key="global-google-account-modal"
              isOpen={showGoogleAccountModal}
              onClose={() => setShowGoogleAccountModal(false)}
              authenticatedUser={authenticatedUser}
              resolvedEmail={authenticatedEmail}
              isSuperOwnerLoggedIn={isSuperOwnerUser}
              isSuperOwner={isSuperOwner}
              onGoogleSignIn={handleGoogleSignIn}
              onGoogleSignOut={handleGoogleSignOut}
              onSyncWorkspaceNow={handleSyncWorkspaceNow}
              isSyncingWorkspace={isSyncingWorkspace}
              handleOpenOwnerPortal={() => {
                setShowGoogleAccountModal(false);
                handleOpenOwnerPortal();
              }}
              workspaceMeta={workspaceMeta}
              workspaceEntitlement={workspaceEntitlement}
              showNotification={showNotification}
            />
          </Suspense>
        )}

        {/* لوحة تحكم وإدارة المالك الشاملة (أستاذ عزام) */}
        {showOwnerModal && (
          <Suspense fallback={null}>
            <OwnerDashboardModal
              isOpen={showOwnerModal}
              onClose={() => setShowOwnerModal(false)}
              currentUser={authenticatedUser}
              allCloudRequests={allCloudRequests}
              requestsError={cloudRequestsError}
              onRefreshRequests={handleRefreshCloudRequests}
              processingDeviceId={processingCloudRequestId}
              onApproveRequest={(req, dur) => handleApproveCloudRequest(req, dur)}
              onRejectRequest={(devId, sName) => handleRejectCloudRequest(devId, sName)}
              onDeleteRequest={(devId) => handleDeleteCloudRequest(devId)}
              onSignOut={handleGoogleSignOut}
              showNotification={showNotification}
            />
          </Suspense>
        )}

        {/* إشعار وزر تنزيل الملف الفوري المباشر */}
        <DownloadToast />
      </main>
    </div>
  );
}

const SidebarButton = ({ active, onClick, icon, label, badge, badgeColor = 'emerald', isLocked }: any) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center justify-between p-2 rounded-xl transition-all duration-200 cursor-pointer text-right group ${
      active 
        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/10 font-bold translate-x-[-1px]' 
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent hover:border-slate-100/50'
    }`}
  >
    <div className="flex items-center gap-3">
      <span className={`w-4 h-4 flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600'}`}>
        {icon}
      </span>
      <span className="text-[11px] sm:text-xs font-bold leading-none">{label}</span>
    </div>
    {isLocked ? (
      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0 ${
        active 
          ? 'bg-white/20 text-white' 
          : 'bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs'
      }`}>
        <Lock className="w-2.5 h-2.5" />
        <span>محمي</span>
      </span>
    ) : badge ? (
      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
        active 
          ? 'bg-white/20 text-white' 
          : badgeColor === 'red' 
            ? 'bg-red-50 text-red-650 border border-red-100' 
            : badgeColor === 'amber'
              ? 'bg-amber-50 text-amber-650 border border-amber-100'
              : badgeColor === 'violet'
                ? 'bg-violet-50 text-violet-650 border border-violet-100'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
      }`}>
        {badge}
      </span>
    ) : null}
  </button>
);
