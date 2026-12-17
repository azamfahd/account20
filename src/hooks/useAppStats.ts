import React, { useMemo } from 'react';
import { Product, Customer, Supplier, Sale } from '../db';
import { calculateSupplierAndCashBasisMetrics } from '../utils/accounting';
import { getSaleCheckoutCashPaid, getSaleCheckoutCreditRemaining } from '../utils/cashBox';
import { getLocalDateString } from '../utils/sanitize';

export interface UseAppStatsProps {
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  supplierPayments: any[];
  allSalesForCashBox: Sale[];
  allExpensesForCashBox: any[];
  allSaleItemsForDetails: any[];
  sales: Sale[];
  activeTab: string;
  isDashboardSummaryNeeded: boolean;
  isSummaryOrDetailsNeeded: boolean;
  showSalesSummaryModal: boolean;
  showProfitSummaryModal: boolean;
  showInventoryDetailsModal: boolean;
  showMonthlySalesDetailsModal: boolean;
  showSupplierSummaryModal: boolean;
  productsRaw: Product[] | undefined;
  customersRaw: Customer[] | undefined;
  suppliersRaw: Supplier[] | undefined;
  supplierPaymentsRaw: any[] | undefined;
  allSalesRaw: Sale[] | undefined;
  allExpensesRaw: any[] | undefined;
  allSaleItemsRaw: any[] | undefined;
}

export function useAppStats({
  products,
  customers,
  suppliers,
  supplierPayments,
  allSalesForCashBox,
  allExpensesForCashBox,
  allSaleItemsForDetails,
  sales,
  activeTab,
  isDashboardSummaryNeeded,
  showSalesSummaryModal,
  showProfitSummaryModal,
  showInventoryDetailsModal,
  showMonthlySalesDetailsModal,
  showSupplierSummaryModal,
  productsRaw,
  customersRaw,
  suppliersRaw,
  supplierPaymentsRaw,
  allSalesRaw,
  allExpensesRaw,
  allSaleItemsRaw,
}: UseAppStatsProps) {
  // Memoized Summary Data derived from single live table subscriptions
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
    startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay());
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

    const last12Months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }).reverse();

    const monthlySalesData = last12Months.map(month => {
      const bucket = monthlyMap.get(month);
      return { date: month, total: bucket?.total ?? 0, count: bucket?.count ?? 0 };
    });

    const sortedYears = Array.from(yearsSet).sort();
    const yearlySalesData = sortedYears.map(year => {
      const bucket = yearlyMap.get(year);
      return { date: year, total: bucket?.total ?? 0, count: bucket?.count ?? 0 };
    });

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
    const salesListToUse = allSaleItemsForDetails.length > 0 ? allSalesForCashBox : sales;
    if (!salesListToUse.length) {
      return { days: [], weeks: [], months: [], productStats: [] };
    }

    const itemsBySaleId = new Map<number, any[]>();
    allSaleItemsForDetails.forEach(item => {
      const list = itemsBySaleId.get(item.sale_id) || [];
      list.push(item);
      itemsBySaleId.set(item.sale_id, list);
    });

    const prodMap = new Map<number, any>();
    products.forEach(p => {
      if (p.id !== undefined) prodMap.set(p.id, p);
    });

    const dayGroups: { [key: string]: { total: number; count: number; itemsCount: number; cash: number; debt: number } } = {};
    const weekGroups: { [key: string]: { total: number; count: number; itemsCount: number; cash: number; debt: number } } = {};
    const monthGroups: { [key: string]: { total: number; count: number; itemsCount: number; cash: number; debt: number } } = {};
    const productSalesMap = new Map<number, { id: number; name: string; category: string; soldQty: number; revenue: number; transactions: number }>();

    salesListToUse.forEach(sale => {
      if (!sale.created_at) return;
      const date = new Date(sale.created_at);
      if (isNaN(date.getTime())) return;

      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      const dayKey = `${yyyy}-${mm}-${dd}`;

      const dayOffset = date.getDay();
      const startOfWeekDate = new Date(date);
      startOfWeekDate.setDate(date.getDate() - dayOffset);
      const wY = startOfWeekDate.getFullYear();
      const wM = String(startOfWeekDate.getMonth() + 1).padStart(2, '0');
      const wD = String(startOfWeekDate.getDate()).padStart(2, '0');
      const weekKey = `${wY}-${wM}-${wD}`;
      const monthKey = `${yyyy}-${mm}`;

      const saleId = sale.id;
      const items = saleId !== undefined ? (itemsBySaleId.get(saleId) || []) : [];
      const itemsCount = items.reduce((sum, it) => sum + (it.quantity || 0), 0);

      const saleCashPaid = getSaleCheckoutCashPaid(sale);
      const saleCreditLeft = getSaleCheckoutCreditRemaining(sale);

      if (!dayGroups[dayKey]) dayGroups[dayKey] = { total: 0, count: 0, itemsCount: 0, cash: 0, debt: 0 };
      dayGroups[dayKey].total += sale.total_amount || 0;
      dayGroups[dayKey].count += 1;
      dayGroups[dayKey].itemsCount += itemsCount;
      dayGroups[dayKey].cash += saleCashPaid;
      dayGroups[dayKey].debt += saleCreditLeft;

      if (!weekGroups[weekKey]) weekGroups[weekKey] = { total: 0, count: 0, itemsCount: 0, cash: 0, debt: 0 };
      weekGroups[weekKey].total += sale.total_amount || 0;
      weekGroups[weekKey].count += 1;
      weekGroups[weekKey].itemsCount += itemsCount;
      weekGroups[weekKey].cash += saleCashPaid;
      weekGroups[weekKey].debt += saleCreditLeft;

      if (!monthGroups[monthKey]) monthGroups[monthKey] = { total: 0, count: 0, itemsCount: 0, cash: 0, debt: 0 };
      monthGroups[monthKey].total += sale.total_amount || 0;
      monthGroups[monthKey].count += 1;
      monthGroups[monthKey].itemsCount += itemsCount;
      monthGroups[monthKey].cash += saleCashPaid;
      monthGroups[monthKey].debt += saleCreditLeft;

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
  }, [allSalesForCashBox, allSaleItemsForDetails, sales, products, showMonthlySalesDetailsModal, showSalesSummaryModal, showProfitSummaryModal, showInventoryDetailsModal, activeTab]);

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

  return {
    liveSummary,
    liveTrends,
    salesDetailsStats,
    enrichedSales,
    enrichedSupplierPayments
  };
}
