/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * تنبيهات لشراء منتجات — ديزاين Y1 (منقول في الريبو) مربوط بـ Turso reorder-alerts.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Settings,
  Download,
  MapPin,
  Save,
  Search,
  Tags,
  Trash2,
  X as XIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { fetchReorderAlerts, type ReorderAlertItem } from '@/lib/api/reorderAlerts';
import { createOrdersFromReorder } from '@/lib/api/purchaseOrders';
import { groupBySupplier, soldPercent } from '@/components/purchases/reorderUtils';
import { cn } from '../lib/utils';
import { showPremiumToast, showSaveBlockedToast } from '@/components/ui/premium-toast';
import { ProductViewModal } from './ProductViewModal';
import { ExportShareModal } from './ExportShareModal';
import type { PurchaseSystemMeta } from '../purchaseSystemMeta';
import { seasonOptions } from '../purchaseSystemMeta';

type Lang = 'ar' | 'en';

type AlertRow = ReorderAlertItem & {
  orderQty: number;
  removed?: boolean;
};

type SupplierCard = {
  supplierId: string;
  supplierName: string;
  supplierPhone: string;
  items: AlertRow[];
  totalItems: number;
  soldQuantity: number;
  totalQuantity: number;
  salesPercentage: number;
};

type Props = {
  lang: Lang;
  products?: any[];
  purchaseOrders?: any[];
  setPurchaseOrders?: (rows: any[]) => void;
  groups?: any[];
  /** Live Turso suppliers (بيانات الموردين). */
  suppliers?: Array<Record<string, any>>;
  showStateToast?: (msg: string) => void;
  onOrdersCreated?: () => void;
  systemMeta?: PurchaseSystemMeta;
};

function num(v: string | number | undefined | null): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toAlertRows(items: ReorderAlertItem[]): AlertRow[] {
  return items.map((it) => ({
    ...it,
    orderQty: Math.max(1, Math.round(num(it.suggested_order_qty) || num(it.sold_qty) || 1)),
  }));
}

export function PurchaseAlertsApiTab({
  lang,
  products = [],
  groups = [],
  suppliers: suppliersProp = [],
  showStateToast,
  onOrdersCreated,
  systemMeta,
}: Props) {
  const isAr = lang === 'ar';

  const [rawItems, setRawItems] = useState<AlertRow[]>([]);
  const [liveSuppliers, setLiveSuppliers] = useState<Array<Record<string, any>>>(
    Array.isArray(suppliersProp) ? suppliersProp : [],
  );
  const [seasonId, setSeasonId] = useState<string>('');
  const [seasonName, setSeasonName] = useState('');
  const [warning, setWarning] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Filters (Y1) — default sales % = 0 so alerts from DB show until user tightens filter
  const [mode, setMode] = useState<'sales' | 'balance'>('sales');
  const [salesPct, setSalesPct] = useState('0');
  const [balanceMax, setBalanceMax] = useState('2');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [supplierOpen, setSupplierOpen] = useState(false);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [divisions, setDivisions] = useState<string[]>(['all']);
  const [divisionOpen, setDivisionOpen] = useState(false);
  const [seasonOpen, setSeasonOpen] = useState(false);
  const [seasonSearch, setSeasonSearch] = useState('');
  const [sortBySupplier, setSortBySupplier] = useState(true);

  useEffect(() => {
    if (Array.isArray(suppliersProp) && suppliersProp.length) {
      setLiveSuppliers(suppliersProp);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { fetchSuppliers } = await import('@/lib/api/inventory');
        const rows = await fetchSuppliers();
        if (!cancelled && Array.isArray(rows)) {
          setLiveSuppliers(rows as Array<Record<string, any>>);
        }
      } catch {
        /* keep empty; alerts may still carry supplier names */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [suppliersProp]);

  // Modals
  const [orderSupplier, setOrderSupplier] = useState<SupplierCard | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [viewProduct, setViewProduct] = useState<any>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportTitle, setExportTitle] = useState('');
  const [exportData, setExportData] = useState<Record<string, any>[]>([]);
  const [exportPhone, setExportPhone] = useState('');
  const [exportName, setExportName] = useState('');

  const seasonOpts = useMemo(
    () => [{ value: '', label: isAr ? 'الموسم الحالي' : 'Current season' }, ...seasonOptions(systemMeta?.seasons || [], isAr)],
    [systemMeta?.seasons, isAr],
  );

  const divisionOptions = useMemo(() => {
    const fromMeta = (systemMeta?.catalogs?.divisions || []).map((d) => ({
      id: String(d.id),
      nameAr: d.nameAr || d.nameEn || d.code || '',
      nameEn: d.nameEn || d.nameAr || d.code || '',
    }));
    if (fromMeta.length) return fromMeta;
    const uniq = new Map<string, { id: string; nameAr: string; nameEn: string }>();
    for (const it of rawItems) {
      const name = (it.department || it.group_name || '').trim();
      if (!name) continue;
      const id = it.section_id || name;
      if (!uniq.has(id)) uniq.set(id, { id, nameAr: name, nameEn: name });
    }
    return Array.from(uniq.values());
  }, [systemMeta?.catalogs?.divisions, rawItems]);

  const supplierOptions = useMemo(() => {
    const map = new Map<string, { id: string; nameAr: string; nameEn: string }>();
    const add = (id: string, nameAr: string, nameEn?: string) => {
      const key = String(id || '').trim();
      if (!key || key === 'all') return;
      const ar = (nameAr || nameEn || key).trim();
      const en = (nameEn || nameAr || key).trim();
      if (!ar) return;
      if (!map.has(key)) map.set(key, { id: key, nameAr: ar, nameEn: en });
    };

    for (const s of liveSuppliers) {
      const id = String(s.id || s.supplier_id || s.apiId || '').trim();
      const nameAr = String(s.nameAr || s.name_ar || s.name || s.nameEn || s.name_en || '').trim();
      const nameEn = String(s.nameEn || s.name_en || s.name || s.nameAr || s.name_ar || '').trim();
      if (id) add(id, nameAr, nameEn);
      else if (nameAr) add(nameAr, nameAr, nameEn);
    }

    for (const g of groups || []) {
      const id = String(g.id || '').trim();
      const nameAr = String(g.nameAr || g.name || g.nameEn || '').trim();
      const nameEn = String(g.nameEn || g.name || g.nameAr || '').trim();
      if (id) add(id, nameAr, nameEn);
    }

    for (const it of rawItems) {
      const id = String(it.supplier_id || it.supplier_name || '').trim();
      if (!id) continue;
      add(id, it.supplier_name || '—', it.supplier_name || '—');
    }

    const rows = Array.from(map.values()).sort((a, b) =>
      a.nameAr.localeCompare(b.nameAr, isAr ? 'ar' : 'en'),
    );
    return [
      { id: 'all', nameAr: 'كل الموردين', nameEn: 'All Suppliers' },
      ...rows,
    ];
  }, [liveSuppliers, groups, rawItems, isAr]);

  const reload = useCallback(async () => {
    const res = await fetchReorderAlerts(seasonId || null);
    const list = toAlertRows(Array.isArray(res.items) ? res.items : []);
    setRawItems(list);
    setSeasonName(res.season_name || '');
    if (!seasonId && res.season_id) {
      // keep "" meaning current; show name from response
    }
    setWarning(res.warning || '');
    setDirty(false);
    setLoaded(true);
  }, [seasonId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!localStorage.getItem('access_token')) {
          setLoading(false);
          return;
        }
        setLoading(true);
        await reload();
      } catch (e: any) {
        if (!cancelled) setError(e?.message || String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const markDirty = () => setDirty(true);

  const divisionLabel = () => {
    if (divisions.includes('all') || divisions.length === divisionOptions.length) {
      return isAr ? 'كل الاقسام' : 'All Divisions';
    }
    if (divisions.length === 0) return isAr ? 'لم يتم تحديد قسم' : 'No division selected';
    if (divisions.length <= 2) {
      return divisions
        .map((id) => {
          const d = divisionOptions.find((x) => x.id === id);
          return d ? (isAr ? d.nameAr : d.nameEn) : id;
        })
        .filter(Boolean)
        .join(' ، ');
    }
    return isAr ? `محدد (${divisions.length})` : `Selected (${divisions.length})`;
  };

  const supplierLabel = () => {
    if (supplierFilter === 'all') return isAr ? 'كل الموردين' : 'All Suppliers';
    const hit = supplierOptions.find((s) => s.id === supplierFilter);
    return hit ? (isAr ? hit.nameAr : hit.nameEn) : isAr ? 'كل الموردين' : 'All Suppliers';
  };

  const toggleDivision = (id: string) => {
    markDirty();
    if (id === 'all') {
      setDivisions(divisions.includes('all') || divisions.length === divisionOptions.length ? [] : ['all']);
      return;
    }
    let next: string[];
    if (divisions.includes('all')) {
      next = divisionOptions.map((d) => d.id).filter((x) => x !== id);
    } else if (divisions.includes(id)) {
      next = divisions.filter((x) => x !== id);
    } else {
      next = [...divisions, id];
      if (next.length === divisionOptions.length) next = ['all'];
    }
    setDivisions(next.length === 0 ? [] : next);
  };

  const matchesDivision = (it: AlertRow) => {
    if (divisions.includes('all') || divisions.length === 0) return true;
    const dept = (it.department || it.group_name || '').toLowerCase();
    const sid = it.section_id || '';
    return divisions.some((d) => {
      if (d === sid) return true;
      const opt = divisionOptions.find((x) => x.id === d);
      if (!opt) return false;
      const ar = (opt.nameAr || '').toLowerCase();
      const en = (opt.nameEn || '').toLowerCase();
      return (
        (ar && dept.includes(ar)) ||
        (en && dept.includes(en)) ||
        dept.includes(d.toLowerCase())
      );
    });
  };

  const filteredCards: SupplierCard[] = useMemo(() => {
    let items = rawItems.filter((it) => !it.removed);
    if (supplierFilter !== 'all') {
      const selected = supplierOptions.find((s) => s.id === supplierFilter);
      const selectedName = (selected?.nameAr || selected?.nameEn || '').trim().toLowerCase();
      items = items.filter((it) => {
        if (it.supplier_id === supplierFilter) return true;
        if (it.supplier_name === supplierFilter) return true;
        if (selectedName && (it.supplier_name || '').trim().toLowerCase() === selectedName) return true;
        return false;
      });
    }
    items = items.filter(matchesDivision);

    if (mode === 'sales') {
      const minPct = Number(salesPct) || 0;
      items = items.filter((it) => soldPercent(it) >= minPct);
    } else {
      const maxBal = Number(balanceMax) || 0;
      items = items.filter((it) => num(it.balance ?? it.remaining_qty) <= maxBal);
    }

    const groups = groupBySupplier(items).map((g) => {
      const rows = g.items as AlertRow[];
      const soldQuantity = rows.reduce((s, r) => s + num(r.net_sold ?? r.sold_qty), 0);
      const totalQuantity = rows.reduce((s, r) => s + num(r.net_in ?? r.purchased_qty), 0);
      const salesPercentage = totalQuantity > 0 ? Math.round((soldQuantity / totalQuantity) * 100) : 0;
      return {
        supplierId: g.supplierId,
        supplierName: g.supplierName,
        supplierPhone: rows[0]?.supplier_whatsapp || rows[0]?.supplier_phone || '',
        items: rows,
        totalItems: rows.length,
        soldQuantity,
        totalQuantity,
        salesPercentage,
      } satisfies SupplierCard;
    });

    if (!sortBySupplier) return groups;
    return [...groups].sort((a, b) => a.supplierName.localeCompare(b.supplierName, isAr ? 'ar' : 'en'));
  }, [rawItems, supplierFilter, divisions, mode, salesPct, balanceMax, sortBySupplier, isAr, divisionOptions]);

  const toast = (msg: string, ok = true) => {
    showStateToast?.(msg);
    showPremiumToast({ title: msg, tone: ok ? 'success' : 'error' });
  };

  const updateOrderQty = (supplierId: string, productId: string, qty: number) => {
    setRawItems((prev) =>
      prev.map((it) =>
        (it.supplier_id || it.supplier_name) === supplierId && it.product_id === productId
          ? { ...it, orderQty: qty }
          : it,
      ),
    );
  };

  const removeItem = (supplierId: string, productId: string) => {
    setRawItems((prev) =>
      prev.map((it) =>
        (it.supplier_id || it.supplier_name) === supplierId && it.product_id === productId
          ? { ...it, removed: true }
          : it,
      ),
    );
  };

  const openProduct = (it: AlertRow, card: SupplierCard) => {
    const fromCatalog = (products || []).find(
      (p: any) =>
        p.id === it.product_id ||
        p.barcode === it.barcode ||
        p.code === it.product_code ||
        p.code === it.model,
    );
    setViewProduct(
      fromCatalog || {
        id: it.product_id,
        code: it.model || it.product_code,
        barcode: it.barcode || it.product_code,
        name: it.product_name,
        nameAr: it.product_name,
        nameEn: it.product_name,
        brand: it.brand_name,
        department: it.department || '',
        category: it.department || '',
        itemCategory: it.group_name || '',
        supplierName: card.supplierName,
        balance: num(it.balance ?? it.remaining_qty),
        inQty: num(it.in_qty ?? it.purchased_qty),
        netSold: num(it.net_sold ?? it.sold_qty),
        reorderPoint: num(it.threshold_qty),
      },
    );
  };

  const createOrderForSupplier = async (card: SupplierCard, andExport: boolean) => {
    if (!card.items.length) return;
    setBusy(true);
    setError('');
    try {
      const lines = card.items.map((it) => ({
        product_id: it.product_id,
        quantity_ordered: String(it.orderQty || 1),
      }));
      const result = await createOrdersFromReorder(lines, seasonId || null);
      const order = result.orders?.[0];
      if (!order?.code) {
        throw new Error(isAr ? 'تعذر إنشاء أمر الشراء' : 'Could not create the purchase order');
      }
      const code = order.code;

      toast(
        isAr
          ? `تم إنشاء أمر شراء ${code} للمورد ${card.supplierName}`
          : `Created PO ${code} for ${card.supplierName}`,
      );

      // Remove ordered items from current alert list (like Y1)
      setRawItems((prev) =>
        prev.map((it) =>
          (it.supplier_id || it.supplier_name) === card.supplierId ? { ...it, removed: true } : it,
        ),
      );

      onOrdersCreated?.();
      setOrderModalOpen(false);
      setOrderSupplier(null);

      if (andExport) {
        const rows = card.items.map((it) =>
          isAr
            ? {
                'رقم الأمر': code,
                المورد: card.supplierName,
                الباركود: it.barcode || it.product_code,
                الموديل: it.model || it.product_code,
                القسم: it.department || 'عام',
                'اسم الصنف': `${it.brand_name || ''} ${it.product_name}`.trim(),
                'الكمية المطلوبة': it.orderQty,
                'الرصيد الحالي': it.balance ?? it.remaining_qty,
                'صافي المباع': it.net_sold ?? it.sold_qty,
              }
            : {
                'Order No': code,
                Supplier: card.supplierName,
                Barcode: it.barcode || it.product_code,
                Model: it.model || it.product_code,
                Division: it.department || 'General',
                'Item Name': `${it.brand_name || ''} ${it.product_name}`.trim(),
                'Order Qty': it.orderQty,
                'Current Balance': it.balance ?? it.remaining_qty,
                'Net Sold': it.net_sold ?? it.sold_qty,
              },
        );
        setExportTitle(
          isAr
            ? `أمر شراء - ${code} - ${card.supplierName}`
            : `Purchase Order - ${code} - ${card.supplierName}`,
        );
        setExportData(rows);
        setExportPhone(card.supplierPhone || order?.supplier_whatsapp || '');
        setExportName(card.supplierName);
        setExportOpen(true);
      }

      // Soft refresh remaining alerts from DB (PO-excluded)
      try {
        await reload();
      } catch {
        /* keep local removals */
      }
    } catch (e: any) {
      const msg = e?.message || String(e);
      setError(msg);
      showSaveBlockedToast(msg, isAr);
    } finally {
      setBusy(false);
    }
  };

  const closeDropdowns = () => {
    setSupplierOpen(false);
    setDivisionOpen(false);
    setSeasonOpen(false);
  };

  return (
    <div className={cn('h-full flex flex-col space-y-4 font-sans', isAr && 'rtl font-[Cairo] text-right')} dir={isAr ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Bell className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">{isAr ? 'التنبيهات لشراء المنتجات' : 'Products Purchase Alerts'}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {seasonName
                ? isAr
                  ? `الموسم: ${seasonName} — تنبيهات لسرعة تكرار شراء الأصناف الأعلى مبيعًا`
                  : `Season: ${seasonName} — fast re-purchase of high-selling items`
                : isAr
                  ? 'تنبيهات لسرعة تكرار شراء الأصناف التي تحقق أعلى معدلات للمبيعات'
                  : 'Alerts for fast re-purchasing of high-selling items'}
            </p>
          </div>
          <button
            type="button"
            disabled={!dirty && loaded}
            onClick={() => {
              setLoading(true);
              reload()
                .catch((e) => setError(e?.message || String(e)))
                .finally(() => setLoading(false));
            }}
            className={cn(
              'h-[36px] pr-4 pl-2 font-black rounded-lg shadow-sm transition-colors text-xs flex items-center gap-2 w-[134px] justify-center cursor-pointer',
              dirty || !loaded
                ? 'bg-orange-500 hover:bg-orange-600 text-white'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed',
            )}
          >
            <Search size={16} />
            {isAr ? 'إعادة التحميل' : 'Reload'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mt-4 mb-4 -mx-[8px] text-[12px]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3.5">
          <label
            className={cn(
              'flex items-center gap-3 border rounded-lg p-2 bg-slate-50 text-[16px] h-[42px] transition-colors cursor-pointer',
              mode === 'sales' ? 'border-orange-500 bg-orange-50/20' : 'border-gray-300',
            )}
          >
            <input
              type="checkbox"
              checked={mode === 'sales'}
              onChange={() => {
                setMode('sales');
                markDirty();
              }}
              className="w-4 h-4 rounded text-orange-500 focus:ring-orange-500 accent-orange-500 cursor-pointer"
            />
            <span className="font-bold text-[11px] text-slate-700 flex-1">
              {isAr ? 'مبيعات تساوي أو أعلى من :' : 'Sales >= :'}
            </span>
            <div className="flex items-center gap-2 bg-white border border-gray-300 rounded px-2" onClick={(e) => e.stopPropagation()}>
              <span className="text-slate-500 font-bold text-[11px]">%</span>
              <input
                type="number"
                value={salesPct}
                onChange={(e) => {
                  setSalesPct(e.target.value);
                  markDirty();
                }}
                disabled={mode !== 'sales'}
                className="w-16 h-8 outline-none text-left font-bold text-[14px] text-slate-700 disabled:bg-slate-100"
              />
            </div>
          </label>

          <label
            className={cn(
              'flex items-center gap-3 border rounded-lg p-2 bg-slate-50 h-[42px] transition-colors cursor-pointer',
              mode === 'balance' ? 'border-orange-500 bg-orange-50/20' : 'border-gray-300',
            )}
          >
            <input
              type="checkbox"
              checked={mode === 'balance'}
              onChange={() => {
                setMode('balance');
                markDirty();
              }}
              className="w-4 h-4 rounded text-orange-500 focus:ring-orange-500 accent-orange-500 cursor-pointer"
            />
            <span className="font-bold text-[11px] text-slate-700 flex-1">
              {isAr ? 'الرصيد الحالي يساوي أو أقل من :' : 'Current balance <= :'}
            </span>
            <div className="flex items-center gap-2 bg-white border border-gray-300 rounded px-2" onClick={(e) => e.stopPropagation()}>
              <span className="text-slate-500 font-bold text-[11px]">{isAr ? 'قطعة' : 'Pcs'}</span>
              <input
                type="number"
                value={balanceMax}
                onChange={(e) => {
                  setBalanceMax(e.target.value);
                  markDirty();
                }}
                disabled={mode !== 'balance'}
                className="w-16 h-8 outline-none text-left font-bold text-[14px] text-slate-700 disabled:bg-slate-100"
              />
            </div>
          </label>

          {/* Supplier — always filled from بيانات الموردين + alerts */}
          <div className="relative z-20 border border-orange-300 rounded-lg bg-orange-50/30 h-[42px] flex items-center">
            <button
              type="button"
              onClick={() => {
                setSupplierOpen(!supplierOpen);
                setDivisionOpen(false);
                setSeasonOpen(false);
              }}
              className="w-full h-full px-3 flex items-center justify-between text-[13px] font-bold text-slate-700 outline-none cursor-pointer"
            >
              <div className="flex items-center gap-2 truncate">
                <MapPin size={16} className="text-orange-500 shrink-0" />
                <span className="text-slate-400 font-normal text-[11px]">{isAr ? 'اسم المورد:' : 'Supplier:'}</span>
                <span className="truncate text-slate-800 font-bold">{supplierLabel()}</span>
                <span className="text-[10px] font-black text-orange-600 shrink-0">
                  ({Math.max(0, supplierOptions.length - 1)})
                </span>
              </div>
              <ChevronDown size={16} className={cn('text-slate-500 transition-transform shrink-0', supplierOpen && 'rotate-180')} />
            </button>
            <AnimatePresence>
              {supplierOpen && (
                <>
                  <div className="fixed inset-0 z-[60]" onClick={closeDropdowns} />
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden z-[70]"
                  >
                    <div className="p-2 border-b border-gray-100">
                      <div className="relative">
                        <input
                          type="text"
                          value={supplierSearch}
                          onChange={(e) => setSupplierSearch(e.target.value)}
                          placeholder={isAr ? 'بحث عن مورد...' : 'Search supplier...'}
                          className="w-full text-[12px] p-2 pl-8 pr-2 rtl:pr-8 rtl:pl-2 bg-slate-50 border border-gray-200 rounded-md outline-none focus:border-orange-400 focus:bg-white transition-colors font-bold"
                        />
                        <Search size={14} className="absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                    <div className="max-h-52 overflow-y-auto p-1 divide-y divide-gray-50">
                      {supplierOptions
                        .filter((s) =>
                          (s.nameAr || s.nameEn || '').toLowerCase().includes(supplierSearch.toLowerCase()),
                        )
                        .map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setSupplierFilter(s.id);
                              markDirty();
                              setSupplierOpen(false);
                              setSupplierSearch('');
                            }}
                            className={cn(
                              'w-full text-start px-3 py-2 text-[12px] rounded-md transition-colors flex items-center justify-between cursor-pointer',
                              supplierFilter === s.id ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-700 hover:bg-slate-50',
                            )}
                          >
                            <span>{isAr ? s.nameAr : s.nameEn}</span>
                            {supplierFilter === s.id && <Check size={14} className="text-orange-600 shrink-0" />}
                          </button>
                        ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Division */}
          <div className="relative border border-gray-300 rounded-lg bg-slate-50 h-[42px] flex items-center">
            <button
              type="button"
              onClick={() => {
                setDivisionOpen(!divisionOpen);
                setSupplierOpen(false);
                setSeasonOpen(false);
              }}
              className="w-full h-full px-3 flex items-center justify-between text-[13px] font-bold text-slate-700 outline-none cursor-pointer"
            >
              <div className="flex items-center gap-2 truncate">
                <Tags size={16} className="text-orange-500 shrink-0" />
                <span className="text-slate-400 font-normal text-[11px]">{isAr ? 'القسم:' : 'Division:'}</span>
                <span className="truncate text-slate-800 font-bold">{divisionLabel()}</span>
              </div>
              <ChevronDown size={16} className={cn('text-slate-500 transition-transform shrink-0', divisionOpen && 'rotate-180')} />
            </button>
            <AnimatePresence>
              {divisionOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={closeDropdowns} />
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden z-50 p-1.5 space-y-1"
                  >
                    <button
                      type="button"
                      onClick={() => toggleDivision('all')}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2 text-[12px] rounded-md transition-colors cursor-pointer',
                        divisions.includes('all') || divisions.length === divisionOptions.length
                          ? 'bg-orange-50 text-orange-600 font-bold'
                          : 'text-slate-700 hover:bg-slate-50',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={divisions.includes('all') || (divisionOptions.length > 0 && divisions.length === divisionOptions.length)}
                          onChange={() => {}}
                          className="w-4 h-4 rounded text-orange-500 accent-orange-500 pointer-events-none"
                        />
                        <span>{isAr ? 'كل الاقسام' : 'All Divisions'}</span>
                      </div>
                    </button>
                    <div className="border-t border-gray-100 my-1" />
                    {divisionOptions.map((d) => {
                      const checked = divisions.includes('all') || divisions.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleDivision(d.id)}
                          className={cn(
                            'w-full flex items-center justify-between px-3 py-2 text-[12px] rounded-md transition-colors cursor-pointer',
                            checked ? 'bg-orange-50/50 text-slate-900 font-bold' : 'text-slate-700 hover:bg-slate-50',
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <input type="checkbox" checked={checked} onChange={() => {}} className="w-4 h-4 rounded text-orange-500 accent-orange-500 pointer-events-none" />
                            <span>{isAr ? d.nameAr : d.nameEn}</span>
                          </div>
                        </button>
                      );
                    })}
                    {divisionOptions.length === 0 && (
                      <div className="px-3 py-3 text-center text-[11px] text-slate-400 font-bold">
                        {isAr ? 'لا توجد أقسام' : 'No divisions'}
                      </div>
                    )}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Season */}
          <div className="relative border border-gray-300 rounded-lg bg-slate-50 h-[42px] flex items-center">
            <button
              type="button"
              onClick={() => {
                setSeasonOpen(!seasonOpen);
                setSupplierOpen(false);
                setDivisionOpen(false);
              }}
              className="w-full h-full px-3 flex items-center justify-between text-[13px] font-bold text-slate-700 outline-none cursor-pointer"
            >
              <span>
                {seasonOpts.find((s) => s.value === seasonId)?.label ||
                  seasonName ||
                  (isAr ? 'الموسم الحالي' : 'Current season')}
              </span>
              <ChevronDown size={16} className={cn('text-slate-500 transition-transform', seasonOpen && 'rotate-180')} />
            </button>
            <AnimatePresence>
              {seasonOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={closeDropdowns} />
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-50"
                  >
                    <div className="p-2 border-b border-gray-100">
                      <div className="relative">
                        <input
                          type="text"
                          value={seasonSearch}
                          onChange={(e) => setSeasonSearch(e.target.value)}
                          placeholder={isAr ? 'بحث عن موسم...' : 'Search season...'}
                          className="w-full text-[12px] p-2 pl-8 pr-2 rtl:pr-8 rtl:pl-2 bg-slate-50 border border-gray-200 rounded-md outline-none focus:border-orange-400"
                        />
                        <Search size={14} className="absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400" />
                      </div>
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      {seasonOpts
                        .filter((s) => s.label.toLowerCase().includes(seasonSearch.toLowerCase()))
                        .map((s) => (
                          <button
                            key={s.value || 'current'}
                            type="button"
                            onClick={() => {
                              setSeasonId(s.value);
                              markDirty();
                              setSeasonOpen(false);
                              setSeasonSearch('');
                            }}
                            className={cn(
                              'w-full text-start px-3 py-2 text-[12px] transition-colors cursor-pointer',
                              seasonId === s.value ? 'bg-orange-50 text-orange-600 font-bold' : 'text-slate-700 hover:bg-slate-50',
                            )}
                          >
                            {s.label}
                          </button>
                        ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <label
            className={cn(
              'flex items-center gap-2 border rounded-lg p-2 bg-slate-50 h-[42px] transition-colors cursor-pointer',
              sortBySupplier ? 'border-orange-500 bg-orange-50/20' : 'border-gray-300',
            )}
          >
            <input
              type="checkbox"
              checked={sortBySupplier}
              onChange={(e) => {
                setSortBySupplier(e.target.checked);
                markDirty();
              }}
              className="w-4 h-4 rounded text-orange-500 accent-orange-500 cursor-pointer"
            />
            <span className="font-bold text-[11px] text-slate-700">
              {isAr ? 'ترتيب حسب المورد' : 'Sort by Supplier'}
            </span>
          </label>
        </div>
      </div>

      {error && (
        <div className="mx-0 px-3 py-2 rounded-[8px] border border-rose-300 bg-rose-50 text-rose-700 text-xs font-extrabold">
          {error}
        </div>
      )}
      {warning && (
        <div className="mx-0 px-3 py-2 rounded-[8px] border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold">
          {warning}
        </div>
      )}

      {/* Cards */}
      <div className="flex-1 overflow-y-auto space-y-6 pb-20">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500 font-bold">{isAr ? 'جاري التحميل…' : 'Loading…'}</p>
        ) : filteredCards.length === 0 ? (
          <div className="text-center p-12 bg-white rounded-xl border border-gray-200">
            <ClipboardList size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-lg font-bold text-slate-500">
              {isAr ? 'لا توجد تنبيهات تطابق المعايير المحددة' : 'No alerts matching the selected criteria'}
            </p>
          </div>
        ) : (
          filteredCards.map((card) => (
            <div key={card.supplierId} className="bg-white rounded-xl border-2 border-orange-200 overflow-hidden shadow-sm mb-4">
              <div className="bg-slate-50 p-3 sm:px-4 sm:py-2.5 border-b border-orange-200 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 sm:gap-3 text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                  <h3 className="text-sm sm:text-base font-black text-slate-800 truncate">{card.supplierName}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] font-bold">
                  <div className="bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 shadow-xs flex items-center gap-1.5 shrink-0">
                    <span className="text-slate-500">{isAr ? 'عدد الأصناف:' : 'Items Count:'}</span>
                    <span className="text-orange-600 font-black">{card.totalItems}</span>
                  </div>
                  <div className="bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 shadow-xs flex items-center gap-1.5 shrink-0">
                    <span className="text-slate-500">{isAr ? 'مبيعاتهم:' : 'Sales:'}</span>
                    <span className="text-orange-600 font-black">
                      {isAr
                        ? `عدد ${card.soldQuantity} من أصل ${card.totalQuantity}`
                        : `${card.soldQuantity} out of ${card.totalQuantity}`}
                    </span>
                  </div>
                  <div className="bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 shadow-xs flex items-center gap-1.5 shrink-0">
                    <span className="text-slate-500">{isAr ? 'نسبة مبيعاتهم:' : 'Sales Ratio:'}</span>
                    <span className="text-orange-600 font-black">{card.salesPercentage}%</span>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setOrderSupplier(card);
                      setOrderModalOpen(true);
                    }}
                    className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-1.5 rounded-lg font-black transition-colors text-xs shrink-0 cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <ClipboardList size={14} />
                    {isAr ? 'اصنع أمر شراء' : 'Create Order'}
                  </button>
                </div>
              </div>

              {/* Desktop table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700">
                  <thead className="sticky top-0 z-30 bg-orange-500 text-white select-none">
                    <tr className="bg-orange-500 text-white font-extrabold border-b border-white/30">
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'باركود' : 'Barcode'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'موديل' : 'Model'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'القسم' : 'Division'}</th>
                      <th className="p-1.5 text-center min-w-[120px] whitespace-normal break-words">{isAr ? 'اسم الصنف' : 'Item Name'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'وارد' : 'In'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'مرتد' : 'Return'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'صافي مباع' : 'Net Sold'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'رصيد بكل الفروع' : 'Total Balance'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">{isAr ? 'اوردر' : 'Order'}</th>
                      <th className="p-1.5 text-center whitespace-nowrap">
                        <Settings className="w-4 h-4 mx-auto text-white" />
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-300 text-[#040466]">
                    {card.items.map((it, idx) => (
                      <tr
                        key={it.product_id}
                        className={cn(
                          'transition-colors hover:bg-orange-50/70 border-b border-gray-200',
                          idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50',
                        )}
                      >
                        <td className="p-1.5 whitespace-nowrap text-center font-black">
                          <button
                            type="button"
                            onClick={() => openProduct(it, card)}
                            className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer font-black"
                            title={isAr ? 'عرض بيانات الصنف' : 'View product specs'}
                          >
                            {it.barcode || it.product_code}
                          </button>
                        </td>
                        <td className="p-1.5 whitespace-nowrap text-center">{it.model || it.product_code}</td>
                        <td className="p-1.5 whitespace-nowrap text-center text-slate-600 font-bold">
                          {it.department || (isAr ? 'عام' : 'General')}
                        </td>
                        <td className="p-1.5 text-right text-[#040466] whitespace-normal break-words min-w-[120px]">
                          {it.brand_name} {it.product_name}
                        </td>
                        <td className="p-1.5 text-center whitespace-nowrap">{it.in_qty ?? it.purchased_qty}</td>
                        <td className="p-1.5 text-center whitespace-nowrap">
                          {num(it.return_qty) > 0 ? it.return_qty : ''}
                        </td>
                        <td className="p-1.5 text-center whitespace-nowrap font-black text-orange-600">
                          {it.net_sold ?? it.sold_qty}
                        </td>
                        <td className="p-1.5 text-center whitespace-nowrap font-black">
                          {it.balance ?? it.remaining_qty}
                        </td>
                        <td className="p-1.5 text-center whitespace-nowrap">
                          <input
                            type="number"
                            min={0}
                            value={it.orderQty}
                            onChange={(e) =>
                              updateOrderQty(card.supplierId, it.product_id, parseInt(e.target.value, 10) || 0)
                            }
                            className="w-full max-w-[64px] h-8 text-center border border-gray-300 rounded focus:border-orange-500 outline-none font-bold text-slate-700 bg-white"
                          />
                        </td>
                        <td className="p-1.5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => removeItem(card.supplierId, it.product_id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors mx-auto cursor-pointer"
                            title={isAr ? 'إزالة من التنبيهات' : 'Remove from alerts'}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="lg:hidden flex flex-col gap-3 p-3 bg-slate-50">
                {card.items.map((it) => (
                  <div key={it.product_id} className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex flex-col gap-3 relative">
                    <button
                      type="button"
                      onClick={() => removeItem(card.supplierId, it.product_id)}
                      className="absolute top-3 left-3 rtl:left-3 p-1.5 text-red-500 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                    <div className="flex flex-col pr-8 rtl:pr-0 rtl:pl-8">
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openProduct(it, card)}
                          className="text-xs text-blue-600 underline font-black"
                          dir="ltr"
                        >
                          {it.barcode || it.product_code}
                        </button>
                        <span className="text-xs text-slate-400 font-bold">•</span>
                        <span className="text-xs text-slate-500 font-bold" dir="ltr">
                          {it.model || it.product_code}
                        </span>
                        {it.department && (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">
                            {it.department}
                          </span>
                        )}
                      </div>
                      <h4 className="text-[13px] font-bold text-slate-800 leading-tight">
                        {it.brand_name} {it.product_name}
                      </h4>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center text-xs bg-slate-50 p-2 rounded-lg border border-gray-100">
                      <div className="flex flex-col">
                        <span className="text-slate-500 mb-0.5">{isAr ? 'وارد' : 'In'}</span>
                        <span className="font-bold text-slate-700">{it.in_qty ?? it.purchased_qty}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-slate-500 mb-0.5">{isAr ? 'مرتد' : 'Return'}</span>
                        <span className="font-bold text-slate-700">{num(it.return_qty) > 0 ? it.return_qty : '-'}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-slate-500 mb-0.5">{isAr ? 'مباع' : 'Sold'}</span>
                        <span className="font-black text-orange-600">{it.net_sold ?? it.sold_qty}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-slate-500 mb-0.5">{isAr ? 'رصيد' : 'Bal'}</span>
                        <span className="font-black text-slate-700">{it.balance ?? it.remaining_qty}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-gray-100 pt-3 mt-1">
                      <span className="font-bold text-slate-700 text-[13px]">{isAr ? 'تكرار (اوردر)' : 'Order Qty'}</span>
                      <input
                        type="number"
                        min={0}
                        value={it.orderQty}
                        onChange={(e) =>
                          updateOrderQty(card.supplierId, it.product_id, parseInt(e.target.value, 10) || 0)
                        }
                        className="w-20 h-9 text-center border border-gray-300 rounded focus:border-orange-500 outline-none font-bold text-slate-700 bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create PO modal */}
      <AnimatePresence>
        {orderModalOpen && orderSupplier && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
              onClick={() => !busy && setOrderModalOpen(false)}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white rounded-[8px] shadow-2xl w-full max-w-md overflow-hidden border border-gray-200 flex flex-col"
            >
              <div className="bg-[#FF6900] h-[46px] px-4 flex items-center justify-between text-white rounded-t-[8px]">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-white shrink-0" />
                  <h3 className="text-sm font-black text-white">{isAr ? 'إنشاء أمر شراء' : 'Create Purchase Order'}</h3>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setOrderModalOpen(false)}
                  className="w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
                >
                  <XIcon size={15} />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="text-center bg-slate-50 p-3.5 rounded-lg border border-gray-200">
                  <p className="text-slate-400 text-xs font-bold mb-1">{isAr ? 'المورد' : 'Supplier'}</p>
                  <p className="text-base font-black text-slate-800">{orderSupplier.supplierName}</p>
                </div>
                <div className="bg-orange-50/50 p-3 rounded-lg border border-orange-200/60 text-center">
                  <p className="font-bold text-slate-700 text-xs">
                    {isAr
                      ? `سيتم إنشاء أمر شراء لعدد ${orderSupplier.items.length} صنف بإجمالي (${orderSupplier.items.reduce((s, i) => s + (i.orderQty || 0), 0)} قطعة)`
                      : `Order will be created for ${orderSupplier.items.length} items (${orderSupplier.items.reduce((s, i) => s + (i.orderQty || 0), 0)} pcs total)`}
                  </p>
                </div>
              </div>
              <div className="bg-[#f3f4f6] px-4 py-2.5 border-t border-gray-200 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setOrderModalOpen(false)}
                  className="px-3 h-[34px] bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 font-bold rounded-[6px] flex items-center gap-1.5 text-xs cursor-pointer"
                >
                  <ChevronRight size={14} className="rtl:rotate-0 ltr:rotate-180" />
                  {isAr ? 'إلغاء ورجوع' : 'Cancel'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => createOrderForSupplier(orderSupplier, false)}
                    className="px-3 h-[34px] bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-[6px] flex items-center gap-1.5 text-xs cursor-pointer shadow-sm active:scale-95 disabled:opacity-50"
                  >
                    <Save size={14} />
                    {isAr ? 'حفظ فقط' : 'Save Only'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => createOrderForSupplier(orderSupplier, true)}
                    className="px-3.5 h-[34px] bg-[#FF6900] hover:bg-orange-600 text-white font-black rounded-[6px] flex items-center gap-1.5 text-xs cursor-pointer shadow-sm active:scale-95 disabled:opacity-50"
                  >
                    <Download size={14} />
                    {isAr ? 'الحفظ والتصدير' : 'Save & Export'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {viewProduct && (
        <ProductViewModal
          product={viewProduct}
          onClose={() => setViewProduct(null)}
          lang={lang}
          groups={groups}
          setExportModalTitle={setExportTitle}
          setExportModalData={setExportData}
          setExportModalOpen={setExportOpen}
        />
      )}

      <ExportShareModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title={exportTitle}
        data={exportData}
        lang={lang}
        defaultCategory="suppliers"
        defaultContactPhone={exportPhone}
        defaultContactName={exportName}
      />
    </div>
  );
}
