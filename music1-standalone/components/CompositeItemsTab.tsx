import React, { useState, useEffect, useRef } from 'react';
import { Package, Plus, Trash2, Edit, Save, X, Search, FileDown, CheckCircle2, ImagePlus, Printer, Download, Layers } from 'lucide-react';
import { cn } from '../lib/utils';
import { ProductsListContainer } from './ProductsListContainer';
import { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ExportDataButton } from './ui/ExportDataButton';
import {
  persistCanvasComposite,
  removeCanvasComposite,
} from '@/lib/canvas/productPersistence';
import { salesInvoicesApi, salesReturnsApi } from '@/lib/api/sales';
import { fetchOkazionNotices, fetchOkazionNotice, fetchStoreOfferNotices, fetchStoreOfferNotice } from '@/lib/api/inventory';

interface CompositeComponent {
  productId: string;
  qty: number;
}

export interface CompositeItem {
  id: string;
  name: string;
  code: string;
  barcode?: string;
  sellPrice: number;
  costPrice?: number;
  groupId?: string;
  image?: string;
  components: CompositeComponent[];
}

function findComponentProduct(products: any[], comp: { productId?: string; productCode?: string }) {
  const id = String(comp.productId || '').trim();
  const code = String(comp.productCode || '').trim().toLowerCase();
  return (
    products.find((p) => String(p.id) === id) ||
    products.find((p) => String(p.code || '').toLowerCase() === id.toLowerCase()) ||
    (code ? products.find((p) => String(p.code || '').toLowerCase() === code) : null) ||
    products.find((p) => (p.variants || []).some((v: any) => String(v.id) === id)) ||
    null
  );
}

function componentAvailable(prod: any, branchId?: string) {
  if (!prod) return 0;
  if (branchId) {
    const hit = (prod.branchStocks || []).find(
      (b: any) => String(b.branchId) === String(branchId) || String(b.branchName) === String(branchId),
    );
    return Number(hit?.qty) || 0;
  }
  if (prod.allBranchesStock !== undefined && prod.allBranchesStock !== null) {
    return Number(prod.allBranchesStock) || 0;
  }
  return Number(prod.qty) || 0;
}

function compositeKitQty(products: any[], components: any[], branchId?: string) {
  if (!components?.length) return 0;
  const ratios = components.map((comp) => {
    const prod = findComponentProduct(products, comp);
    const need = Math.max(1, Number(comp.qty) || 1);
    return Math.floor(componentAvailable(prod, branchId) / need);
  });
  const qty = Math.min(...ratios);
  return Number.isFinite(qty) ? Math.max(0, qty) : 0;
}

function compositeCost(products: any[], item: { costPrice?: number; components?: any[] }) {
  const fromComponents = (item.components || []).reduce((sum, comp) => {
    const prod = findComponentProduct(products, comp);
    const unit = Number(prod?.costPrice ?? comp.costPrice) || 0;
    return sum + unit * (Number(comp.qty) || 0);
  }, 0);
  if (fromComponents > 0) return Number(fromComponents.toFixed(2));
  return Number(item.costPrice) || 0;
}

interface CompositeItemsTabProps {
  lang: "ar" | "en";
  products: any[];
  compositeItems: CompositeItem[];
  setCompositeItems: (items: CompositeItem[]) => void;
  groups?: any[];
}

export function CompositeItemsTab({ lang, products, compositeItems, setCompositeItems, groups = [] }: CompositeItemsTabProps) {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingItem, setViewingItem] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [printType, setPrintType] = useState<'thermal' | 'a4' | 'a5'>('thermal');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [soldById, setSoldById] = useState<Record<string, number>>({});
  const [saleMoves, setSaleMoves] = useState<any[]>([]);
  const [viewTab, setViewTab] = useState<'data' | 'movement' | 'offers'>('data');
  const [moveBranch, setMoveBranch] = useState('all');
  const [moveFrom, setMoveFrom] = useState('2026-01-01');
  const [moveTo, setMoveTo] = useState('2026-12-31');
  const [moveAll, setMoveAll] = useState(false);
  const [offerRows, setOfferRows] = useState<any[]>([]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };
  
  // Form State
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [barcode, setBarcode] = useState("");
  const [sellPrice, setSellPrice] = useState<number | "">("");
  const [costPrice, setCostPrice] = useState<number>(0);
  const [profitMargin, setProfitMargin] = useState<number | "">("");
  const [groupId, setGroupId] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [components, setComponents] = useState<CompositeComponent[]>([]);
  
  // Auto-calculate cost price + sync sell/margin (Studio exact)
  useEffect(() => {
    const total = components.reduce((sum, comp) => {
      const product = products.find(p => p.id === comp.productId);
      const price = product?.costPrice || 0;
      return sum + (price * comp.qty);
    }, 0);
    setCostPrice(total);
    if (profitMargin !== "" && profitMargin !== undefined && typeof profitMargin === "number") {
      setSellPrice(Number((total * (1 + profitMargin / 100)).toFixed(2)));
    } else if (sellPrice !== "" && sellPrice !== undefined && typeof sellPrice === "number" && total > 0) {
      setProfitMargin(Number((((sellPrice - total) / total) * 100).toFixed(2)));
    }
  }, [components, products]);

  const handleMarginChange = (raw: string) => {
    if (raw === "") { setProfitMargin(""); return; }
    const m = Number(raw);
    setProfitMargin(m);
    if (costPrice >= 0) setSellPrice(Number((costPrice * (1 + m / 100)).toFixed(2)));
  };

  const handleSellPriceChange = (raw: string) => {
    if (raw === "") { setSellPrice(""); setProfitMargin(""); return; }
    const s = Number(raw);
    setSellPrice(s);
    if (costPrice > 0) setProfitMargin(Number((((s - costPrice) / costPrice) * 100).toFixed(2)));
  };
  
  // Component Selection State
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedProductQty, setSelectedProductQty] = useState<number | "">("");

  // Search autocomplete states for components
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [productSearchFocused, setProductSearchFocused] = useState(false);
  const [productHighlightedIndex, setProductHighlightedIndex] = useState(0);

  // Refs for navigation and focus
  const productSearchInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);

  const isAr = lang === "ar";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [invoices, returns] = await Promise.all([
          salesInvoicesApi.list().catch(() => []),
          salesReturnsApi.list().catch(() => []),
        ]);
        if (cancelled) return;
        const sold: Record<string, number> = {};
        const moves: any[] = [];
        for (const inv of invoices || []) {
          if (String(inv.status || '').toLowerCase() === 'cancelled') continue;
          for (const ln of inv.lines || []) {
            const cid = String(ln.composite_product || '');
            const codeKey = String(ln.product_code || '');
            if (!cid && !ln.is_composite) continue;
            const qty = Number(ln.quantity) || 0;
            if (cid) sold[cid] = (sold[cid] || 0) + qty;
            if (codeKey) sold[codeKey] = (sold[codeKey] || 0) + qty;
            moves.push({
              compositeId: cid || codeKey,
              compositeCode: codeKey,
              date: String(inv.created_at || '').slice(0, 10),
              docNo: inv.code,
              desc: isAr
                ? `فاتورة بيع${inv.customer_name ? ` - ${inv.customer_name}` : ''}`
                : `Sales invoice${inv.customer_name ? ` - ${inv.customer_name}` : ''}`,
              inQty: null,
              inPrice: null,
              outQty: qty,
              outPrice: Number(ln.unit_price) || 0,
              branch: inv.branch_name || '',
            });
          }
        }
        for (const ret of returns || []) {
          if (String(ret.status || '').toLowerCase() === 'cancelled') continue;
          for (const ln of ret.lines || []) {
            const cid = String((ln as any).composite_product || '');
            const codeKey = String(ln.product_code || '');
            const knownComposite = compositeItems.some((item) => item.code === codeKey || item.id === cid);
            if (!cid && !knownComposite) continue;
            const qty = Number(ln.quantity) || 0;
            if (cid) sold[cid] = Math.max(0, (sold[cid] || 0) - qty);
            if (codeKey) sold[codeKey] = Math.max(0, (sold[codeKey] || 0) - qty);
            moves.push({
              compositeId: cid || codeKey,
              compositeCode: codeKey,
              date: String(ret.created_at || '').slice(0, 10),
              docNo: ret.code,
              desc: isAr ? 'مرتجع مبيعات' : 'Sales return',
              inQty: qty,
              inPrice: Number(ln.unit_price) || 0,
              outQty: null,
              outPrice: null,
              branch: ret.branch_name || '',
            });
          }
        }
        setSoldById(sold);
        setSaleMoves(moves);
      } catch (err) {
        console.error(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAr, compositeItems]);

  useEffect(() => {
    if (!isViewModalOpen || !viewingItem) return;
    let cancelled = false;
    (async () => {
      const rows: any[] = [];
      if (viewingItem.offerPrice) {
        rows.push({
          date: '',
          docNo: viewingItem.code,
          docType: isAr ? 'عرض الصنف المركب' : 'Composite offer',
          qty: viewingItem.qty || 0,
          prevBuy: viewingItem.costPrice || 0,
          prevSell: viewingItem.sellPrice || 0,
          change: '',
          buy: viewingItem.costPrice || 0,
          sell: viewingItem.sellPrice || 0,
          offer: viewingItem.offerPrice,
        });
      }
      try {
        const notices = await fetchOkazionNotices(40).catch(() => []);
        for (const notice of notices.slice(0, 12)) {
          const detail = await fetchOkazionNotice(notice.id).catch(() => null);
          const line = detail?.lines?.find(
            (ln: any) => ln.code === viewingItem.code || ln.product_id === viewingItem.id,
          );
          if (!line) continue;
          rows.push({
            date: detail?.notice_date || '',
            docNo: detail?.code || notice.code,
            docType: isAr ? 'اوكازيون مواسم' : 'Season okazion',
            qty: Number(line.stock_qty || line.qty) || 0,
            prevBuy: Number(line.old_purchase_price || viewingItem.costPrice) || 0,
            prevSell: Number(line.old_sale_price || viewingItem.sellPrice) || 0,
            change: line.value ? `خصم ${line.value}${line.mode === 'percent' ? '%' : ''}` : '',
            buy: Number(line.new_purchase_price || viewingItem.costPrice) || 0,
            sell: Number(line.new_sale_price || viewingItem.sellPrice) || 0,
            offer: Number(line.new_offer_price || line.new_sale_price) || 0,
          });
        }
        const offers = await fetchStoreOfferNotices(20).catch(() => []);
        for (const notice of offers.slice(0, 8)) {
          const detail = await fetchStoreOfferNotice(notice.id).catch(() => null);
          const line = detail?.lines?.find(
            (ln) => ln.code === viewingItem.code || ln.product_id === viewingItem.id,
          );
          if (!line) continue;
          rows.push({
            date: detail?.notice_date || notice.notice_date || '',
            docNo: detail?.code || notice.code,
            docType: isAr ? 'عرض باكدج' : 'Package offer',
            qty: Number(line.stock_qty || line.qty) || 0,
            prevBuy: viewingItem.costPrice || 0,
            prevSell: Number(line.old_sale_price) || viewingItem.sellPrice || 0,
            change: line.value ? `خصم ${line.value}${line.mode === 'percent' ? '%' : ''}` : '',
            buy: viewingItem.costPrice || 0,
            sell: Number(line.new_sale_price) || viewingItem.sellPrice || 0,
            offer: Number(line.new_offer_price) || 0,
          });
        }
      } catch (err) {
        console.error(err);
      }
      if (!cancelled) setOfferRows(rows);
    })();
    return () => {
      cancelled = true;
    };
  }, [isViewModalOpen, viewingItem, isAr]);

  // Filtered products list for component selection autocomplete
  const filteredProductsList = useMemo(() => {
    const q = productSearchQuery.toLowerCase().trim();
    if (!q) {
      return [];
    }
    return products.filter(p => {
      const pName = (p.name || "").toLowerCase();
      const pNameAr = (p.nameAr || "").toLowerCase();
      const pNameEn = (p.nameEn || "").toLowerCase();
      const pCode = (p.code || "").toLowerCase();
      const pBarcode = (p.barcode || "").toLowerCase();
      return pName.includes(q) || pNameAr.includes(q) || pNameEn.includes(q) || pCode.includes(q) || pBarcode.includes(q);
    }).slice(0, 30);
  }, [products, productSearchQuery]);

  const handleSelectProduct = (prod: any) => {
    setSelectedProductId(prod.id);
    setProductSearchQuery(isAr ? (prod.nameAr || prod.name) : (prod.nameEn || prod.name));
    setProductSearchFocused(false);
    // Focus quantity input and select text
    setTimeout(() => {
      qtyInputRef.current?.focus();
      qtyInputRef.current?.select();
    }, 50);
  };

  // ProductsListContainer State
  const [prodSearchQuery, setProdSearchQuery] = useState("");
  const [isColumnFiltersOpen, setIsColumnFiltersOpen] = useState(false);
  const [advCode, setAdvCode] = useState("");
  const [advBarcode, setAdvBarcode] = useState("");
  const [advCostMin, setAdvCostMin] = useState("");
  const [advCostMax, setAdvCostMax] = useState("");
  const [advSellMin, setAdvSellMin] = useState("");
  const [advSellMax, setAdvSellMax] = useState("");
  const [advBrand, setAdvBrand] = useState("");
  const [advGroup, setAdvGroup] = useState("");
  const [advColor, setAdvColor] = useState("");
  const [advSize, setAdvSize] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(5);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

  const visibleCols = {
    code: true,
    barcode: true,
    brand: true,
    group: true,
    size: true,
    color: true,
    cost: true,
    sell: true,
    qty: true,
    actions: true,
  };

  const resetAdvFilters = () => {
    setAdvCode("");
    setAdvBarcode("");
    setAdvCostMin("");
    setAdvCostMax("");
    setAdvSellMin("");
    setAdvSellMax("");
    setAdvBrand("");
    setAdvGroup("");
    setAdvColor("");
    setAdvSize("");
  };

  const mappedCompositeItems = useMemo(() => {
    return compositeItems.map(item => {
      const groupObj = groups.find(g => g.id === item.groupId);
      const groupName = groupObj 
        ? (isAr ? groupObj.nameAr : groupObj.nameEn) 
        : (isAr ? "غير محدد" : "Unassigned");

      const stockQty = compositeKitQty(products, item.components || []);
      const soldQty = Number(soldById[item.id] || soldById[item.code] || 0);
      const inbound = stockQty + soldQty;
      const branchNames = new Map<string, string>();
      for (const comp of item.components || []) {
        const prod = findComponentProduct(products, comp);
        for (const b of prod?.branchStocks || []) {
          branchNames.set(String(b.branchId || b.branchName), String(b.branchName || b.branchId));
        }
      }
      const branchStocks = Array.from(branchNames.entries()).map(([branchId, branchName]) => ({
        branchId,
        branchName,
        qty: compositeKitQty(products, item.components || [], branchId),
      }));

      return {
        ...item,
        nameAr: item.name,
        nameEn: item.name,
        qty: stockQty,
        soldQty,
        initialQty: inbound,
        salesPercent: inbound > 0 ? (soldQty / inbound) * 100 : 0,
        allBranchesStock: stockQty,
        branchStocks,
        costPrice: compositeCost(products, item),
        brandId: '',
        groupId: item.groupId || '',
        group: groupName,
        colorId: '',
        sizeId: '',
        promoPrice: null,
        status: 'In Stock',
        barcode: item.barcode || ''
      };
    });
  }, [compositeItems, groups, isAr, products, soldById]);

  const filteredMappedItems = useMemo(() => {
    return mappedCompositeItems.filter((p: any) => {
      const search = prodSearchQuery.toLowerCase().trim();
      if (search) {
        const matchesGlobal =
          p.code.toLowerCase().includes(search) ||
          p.barcode.toLowerCase().includes(search) ||
          p.nameAr.toLowerCase().includes(search) ||
          p.nameEn.toLowerCase().includes(search);
        if (!matchesGlobal) return false;
      }
      
      if (advCode && !p.code.toLowerCase().includes(advCode.toLowerCase())) return false;
      if (advBarcode && !p.barcode.toLowerCase().includes(advBarcode.toLowerCase())) return false;
      if (advSellMin && p.sellPrice < Number(advSellMin)) return false;
      if (advSellMax && p.sellPrice > Number(advSellMax)) return false;
      
      return true;
    });
  }, [mappedCompositeItems, prodSearchQuery, advCode, advBarcode, advSellMin, advSellMax]);


  const handleAddComposite = async () => {
    if (!name || !code || components.length === 0 || sellPrice === "") {
      alert(isAr ? "يرجى تعبئة جميع الحقول وإضافة صنف واحد على الأقل للمكونات." : "Please fill all fields and add at least one component.");
      return;
    }
    const draft: CompositeItem = {
      id: "COMP-" + Date.now(),
      name,
      code,
      barcode,
      sellPrice: Number(sellPrice),
      costPrice,
      groupId,
      image: image || undefined,
      components
    };
    try {
      const saved = await persistCanvasComposite(draft, products, true);
      setCompositeItems([...compositeItems, { ...draft, ...saved, image: draft.image }]);
      resetForm();
      setIsModalOpen(false);
      triggerToast(isAr ? "تمت إضافة الصنف المركب بنجاح" : "Composite item added successfully");
    } catch (err) {
      console.error(err);
      triggerToast(
        isAr
          ? `تعذر الحفظ على الخادم: ${err instanceof Error ? err.message : String(err)}`
          : `Save failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleUpdateComposite = async () => {
    if (!name || !code || components.length === 0 || sellPrice === "" || !editingId) return;
    const draft: CompositeItem = {
      id: editingId,
      name,
      code,
      barcode,
      sellPrice: Number(sellPrice),
      costPrice,
      groupId,
      image: image || undefined,
      components
    };
    try {
      const saved = await persistCanvasComposite(draft, products, false);
      setCompositeItems(
        compositeItems.map((item) =>
          item.id === editingId ? { ...item, ...saved, image: draft.image } : item,
        ),
      );
      resetForm();
      setIsModalOpen(false);
      triggerToast(isAr ? "تم تحديث الصنف المركب بنجاح" : "Composite item updated successfully");
    } catch (err) {
      console.error(err);
      triggerToast(
        isAr
          ? `تعذر التحديث على الخادم: ${err instanceof Error ? err.message : String(err)}`
          : `Update failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleDeleteComposite = async (id: string) => {
    if (!confirm(isAr ? "هل أنت متأكد من الحذف؟" : "Are you sure you want to delete?")) return;
    try {
      await removeCanvasComposite(id);
      setCompositeItems(compositeItems.filter((item) => item.id !== id));
      triggerToast(isAr ? "تم الحذف" : "Deleted");
    } catch (err) {
      console.error(err);
      triggerToast(
        isAr
          ? `تعذر الحذف من الخادم: ${err instanceof Error ? err.message : String(err)}`
          : `Delete failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const handleEditComposite = (item: CompositeItem) => {
    setEditingId(item.id);
    setName(item.name);
    setCode(item.code);
    setBarcode(item.barcode || "");
    setSellPrice(item.sellPrice);
    setCostPrice(item.costPrice || 0);
    const c = item.costPrice || 0;
    setProfitMargin(c > 0 ? Number((((item.sellPrice - c) / c) * 100).toFixed(2)) : "");
    setGroupId(item.groupId || "");
    setImage(item.image || null);
    setComponents(item.components);
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCode("");
    setBarcode("");
    setSellPrice("");
    setCostPrice(0);
    setProfitMargin("");
    setGroupId("");
    setImage(null);
    setComponents([]);
    setSelectedProductId("");
    setSelectedProductQty("");
    setProductSearchQuery("");
    setProductSearchFocused(false);
    setIsModalOpen(false);
  };

  const handlePrint = () => {
    if (!viewingItem) return;
    
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) return;

    const isAr = lang === 'ar';
    const item = viewingItem;
    
    // Calculate totals
    const totalCost = item.costPrice || 0;
    
    let columnsHtml = '';
    let itemsRowsHtml = '';

    if (printType === 'thermal') {
      columnsHtml = `
        <th style="padding: 6px; text-align: right; border-bottom: 2px solid #000;">${isAr ? 'الصنف' : 'Item'}</th>
        <th style="padding: 6px; text-align: center; border-bottom: 2px solid #000;">${isAr ? 'الكمية' : 'Qty'}</th>
      `;
      itemsRowsHtml = item.components.map((comp: any) => {
        const p = products.find(prod => prod.id === comp.productId);
        return `
          <tr style="border-bottom: 1px dashed #ccc;">
            <td style="padding: 6px 4px; text-align: right; font-weight: bold; font-size: 13px;">${p ? (isAr ? p.nameAr : p.nameEn) : 'Unknown'}</td>
            <td style="padding: 6px 4px; text-align: center; font-weight: bold; font-size: 13px;">${comp.qty}</td>
          </tr>
        `;
      }).join('');
    } else {
      columnsHtml = `
        <th style="padding: 10px; text-align: right; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? 'اسم المكون' : 'Component Name'}</th>
        <th style="padding: 10px; text-align: center; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? 'الكمية' : 'Qty'}</th>
        <th style="padding: 10px; text-align: center; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? 'سعر التكلفة' : 'Cost Price'}</th>
        <th style="padding: 10px; text-align: left; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? 'الإجمالي' : 'Total'}</th>
      `;
      itemsRowsHtml = item.components.map((comp: any) => {
        const p = products.find(prod => prod.id === comp.productId);
        const cost = p?.costPrice || 0;
        return `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 10px; text-align: right; font-weight: bold; color: #0f172a;">${p ? (isAr ? p.nameAr : p.nameEn) : 'Unknown'}</td>
            <td style="padding: 10px; text-align: center; font-weight: bold; color: #0f172a;">${comp.qty}</td>
            <td style="padding: 10px; text-align: center; font-family: monospace; color: #475569;">${cost}</td>
            <td style="padding: 10px; text-align: left; font-family: monospace; font-weight: bold; color: #15803d;">${(comp.qty * cost).toLocaleString()}</td>
          </tr>
        `;
      }).join('');
    }

    const printHtml = `
      <!DOCTYPE html>
      <html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}">
      <head>
        <meta charset="utf-8">
        <title>${isAr ? 'بيانات الصنف المركب' : 'Composite Item Details'}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&family=Inter:wght@400;700&display=swap');
          body {
            font-family: ${isAr ? "'Cairo', sans-serif" : "'Inter', sans-serif"};
            color: #333;
            margin: 0;
            padding: ${printType === 'thermal' ? '10px' : '40px'};
            font-size: ${printType === 'thermal' ? '12px' : '14px'};
            line-height: 1.4;
            background: #fff;
          }
          .header {
            text-align: center;
            margin-bottom: 20px;
            border-bottom: ${printType === 'thermal' ? '2px dashed #000' : '2px solid #ea580c'};
            padding-bottom: 10px;
          }
          .title {
            font-size: ${printType === 'thermal' ? '16px' : '22px'};
            font-weight: 900;
            margin: 5px 0;
            color: ${printType === 'thermal' ? '#000' : '#c2410c'};
          }
          .meta-grid {
            display: grid;
            grid-template-columns: ${printType === 'thermal' ? '1fr' : '1fr 1fr'};
            gap: 10px;
            margin-bottom: 20px;
            background: ${printType === 'thermal' ? 'transparent' : '#f8fafc'};
            padding: ${printType === 'thermal' ? '0' : '15px'};
            border-radius: ${printType === 'thermal' ? '0' : '10px'};
            border: ${printType === 'thermal' ? 'none' : '1px solid #e2e8f0'};
          }
          .meta-item {
            display: flex;
            justify-content: space-between;
            border-bottom: 1px solid #f1f5f9;
            padding-bottom: 4px;
          }
          .meta-label {
            color: #64748b;
            font-weight: bold;
          }
          .meta-value {
            font-weight: bold;
            color: #0f172a;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
          }
          .totals {
            margin-top: 20px;
            text-align: left;
            padding: 10px;
            background: ${printType === 'thermal' ? 'transparent' : '#f8fafc'};
            border-top: ${printType === 'thermal' ? '2px dashed #000' : '1px solid #e2e8f0'};
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            font-size: ${printType === 'thermal' ? '13px' : '16px'};
            font-weight: bold;
            margin-top: 5px;
          }
          @media print {
            body { padding: 0; }
            @page {
              size: ${printType === 'a4' ? 'A4' : printType === 'a5' ? 'A5' : '80mm auto'};
              margin: ${printType === 'thermal' ? '0' : '15mm'};
            }
          }
        </style>
      </head>
      <body onload="window.print(); setTimeout(() => { document.body.removeChild(window.frameElement); }, 1000);">
        <div class="header">
          <div class="title">${item.name}</div>
          <div style="font-weight: bold;">${isAr ? 'كود الصنف:' : 'Item Code:'} ${item.code}</div>
        </div>

        <div class="meta-grid">
          <div class="meta-item">
            <span class="meta-label">${isAr ? 'الباركود:' : 'Barcode:'}</span>
            <span class="meta-value">${item.barcode || '-'}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">${isAr ? 'سعر البيع:' : 'Sell Price:'}</span>
            <span class="meta-value">${item.sellPrice}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">${isAr ? 'التكلفة الإجمالية:' : 'Total Cost:'}</span>
            <span class="meta-value">${totalCost}</span>
          </div>
        </div>

        <table style="width: 100%;">
          <thead>
            <tr>
              ${columnsHtml}
            </tr>
          </thead>
          <tbody>
            ${itemsRowsHtml}
          </tbody>
        </table>

        <div class="totals">
          <div class="total-row">
            <span>${isAr ? 'سعر البيع النهائي:' : 'Final Sell Price:'}</span>
            <span>${item.sellPrice}</span>
          </div>
        </div>
      </body>
      </html>
    `;

    doc.open();
    doc.write(printHtml);
    doc.close();
  };

  const handleAddComponent = () => {
    if (!selectedProductId || selectedProductQty === "") return;
    const existing = components.find(c => c.productId === selectedProductId);
    if (existing) {
      setComponents(components.map(c => c.productId === selectedProductId ? { ...c, qty: c.qty + Number(selectedProductQty) } : c));
    } else {
      setComponents([...components, { productId: selectedProductId, qty: Number(selectedProductQty) }]);
    }
    setSelectedProductId("");
    setSelectedProductQty("");
    setProductSearchQuery("");
    setTimeout(() => {
      productSearchInputRef.current?.focus();
    }, 50);
  };

  const handleRemoveComponent = (idx: number) => {
    setComponents(components.filter((_, i) => i !== idx));
  };

  const filteredItems = compositeItems.filter(item => 
    item.name.toLowerCase().includes(search.toLowerCase()) || 
    item.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={cn("font-sans", isAr ? "rtl font-[Cairo]" : "ltr")}>
      <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] -mx-[8px] mb-[20px]">
        <div className="flex items-center justify-between h-full gap-4">
          <div className="space-y-0.5 overflow-hidden">
            <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
              <Package className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="truncate">{isAr ? "الأصناف المركبة (العروض والريسبي)" : "Composite Items (Offers & Recipes)"}</span>
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {isAr ? "انشاء ليسته اصناف باسعار واعداد مختلفه بكود واحد وسعر اجمالى لليسته" : "Create a list of items with different prices and quantities under a single code and a total package price"}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                resetForm();
                setIsModalOpen(true);
              }}
              className="px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[5px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[32px] shrink-0"
              title={isAr ? "إنشاء صنف مركب" : "Create New"}
            >
              <Plus size={16} />
              <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                {isAr ? "إنشاء صنف مركب" : "Create New"}
              </span>
            </button>
          </div>
        </div>
      </div>

        {/* Modal Form */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={resetForm}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-5xl bg-white rounded-[8px] shadow-2xl overflow-hidden border border-gray-300 flex flex-col max-h-[90vh]"
              >
                <div className="h-[56px] px-4 bg-[#FF6900] text-white flex items-center justify-between rounded-t-[8px] shrink-0 border-b border-orange-600/30 select-none">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 bg-white/20 rounded-[5px] flex items-center justify-center shrink-0">
                      <Package size={16} className="text-white" />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-[14px] font-black tracking-tight text-white leading-tight">
                        {editingId 
                          ? (isAr ? "تعديل صنف مركب" : "Edit Composite Item")
                          : (isAr ? "إضافة صنف مركب جديد" : "Add New Composite Item")
                        }
                      </h3>
                      <span className="text-[11px] text-orange-100 font-bold">
                        {isAr ? "( انشاء صنف مكون من عده اصناف مختلفه ك باكدج بكود واحد)" : "(Create an item consisting of multiple different items as a package with one code)"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="w-7 h-7 rounded-[5px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer active:scale-95"
                    title={isAr ? "إغلاق" : "Close"}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="p-4 md:p-6 max-h-[calc(90vh-102px)] overflow-y-auto space-y-6 w-full">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                    <div className="md:col-span-2 flex flex-col justify-between gap-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">{isAr ? "اسم الصنف المركب" : "Composite Item Name"}</label>
                          <input 
                            type="text" 
                            value={name} 
                            onChange={e => setName(e.target.value)} 
                            className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs font-bold text-slate-800" 
                            placeholder={isAr ? "مثال: عرض الصيف" : "e.g. Summer Offer"}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">{isAr ? "مجموعة الصنف" : "Group Collection"}</label>
                          <select
                            value={groupId}
                            onChange={e => setGroupId(e.target.value)}
                            className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs font-bold text-slate-800"
                          >
                            <option value="">{isAr ? "اختر مجموعة..." : "Select group..."}</option>
                            {groups.map(g => (
                              <option key={g.id} value={g.id}>{isAr ? g.nameAr : g.nameEn}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">{isAr ? "الكود" : "Code"}</label>
                          <input 
                            type="text" 
                            value={code} 
                            onChange={e => setCode(e.target.value)} 
                            className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs font-mono font-bold text-slate-800" 
                            placeholder="CMP-001"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">{isAr ? "الباركود" : "Barcode"}</label>
                          <input 
                            type="text" 
                            value={barcode} 
                            onChange={e => setBarcode(e.target.value)} 
                            className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-3 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs font-mono font-bold text-slate-800" 
                            placeholder="622..."
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="space-y-1">
                          <label className="block text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider">{isAr ? "سعر التكلفة" : "Cost Price"}</label>
                          <input 
                            type="number" 
                            value={costPrice} 
                            readOnly
                            title={isAr ? "سعر التكلفة محسوب آلياً من مجموع مكونات الصنف" : "Cost price is auto-calculated from composite components"}
                            className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs outline-none bg-slate-100 transition-all shadow-2xs font-mono font-bold text-slate-700 cursor-not-allowed select-none" 
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider">{isAr ? "هامش الربح (%)" : "Profit Margin (%)"}</label>
                          <div className="relative">
                            <input 
                              type="number"
                              step="any"
                              value={profitMargin}
                              onChange={e => handleMarginChange(e.target.value)}
                              placeholder="0"
                              className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 pl-6 pr-2.5 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs font-mono font-bold text-emerald-600" 
                            />
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold pointer-events-none">%</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider">{isAr ? "سعر البيع" : "Sell Price"}</label>
                          <input 
                            type="number"
                            step="any"
                            value={sellPrice} 
                            onChange={e => handleSellPriceChange(e.target.value)}
                            placeholder="0.00"
                            className="w-full h-[35px] border border-gray-300 rounded-[5px] py-1 px-2.5 text-xs focus:border-orange-500 outline-none bg-slate-50 focus:bg-white transition-all shadow-2xs font-mono font-bold text-orange-600" 
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col space-y-1 w-full h-full min-h-[170px]">
                      <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">{isAr ? "صورة الصنف" : "Item Image"}</label>
                      <div className="relative border-2 border-dashed border-gray-300 rounded-[8px] bg-slate-50 hover:bg-slate-100 hover:border-orange-300 transition-all cursor-pointer group overflow-hidden flex-1 w-full">
                        {image ? (
                          <div className="relative w-full h-full">
                            <img src={image} alt="Composite" className="w-full h-full object-cover" />
                            <button 
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setImage(null); }}
                              className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-[5px] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer p-4 rounded-[8px]">
                            <div className="p-2 bg-white rounded-xl shadow-sm mb-1 group-hover:scale-110 transition-transform">
                              <ImagePlus className="w-5 h-5 text-orange-500" />
                            </div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{isAr ? "رفع صورة" : "Upload Image"}</span>
                            <input 
                              type="file" 
                              className="hidden" 
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => setImage(reader.result as string);
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 md:p-5 rounded-lg border border-gray-300 space-y-4 w-full">
                    <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                      <Plus className="w-4 h-4 text-orange-500" />
                      {isAr ? "مكونات الصنف المركب" : "Composite Components"}
                    </h4>
                    <div 
                      className="flex flex-col md:flex-row gap-3 items-end w-full"
                    >
                      <div className="flex-1 w-full space-y-1 relative">
                        <div className="relative w-full">
                          <input 
                            ref={productSearchInputRef}
                            type="text" 
                            value={productSearchQuery} 
                            onChange={e => {
                              setProductSearchQuery(e.target.value);
                              setSelectedProductId("");
                              setProductHighlightedIndex(0);
                              setProductSearchFocused(true);
                            }}
                            onFocus={() => {
                              setProductSearchFocused(true);
                              setProductHighlightedIndex(0);
                            }}
                            onBlur={() => {
                              // Small timeout so onMouseDown executes first
                              setTimeout(() => setProductSearchFocused(false), 200);
                            }}
                            onKeyDown={e => {
                              if (e.key === "ArrowDown") {
                                e.preventDefault();
                                setProductHighlightedIndex(prev => 
                                  filteredProductsList.length > 0 
                                    ? (prev + 1) % filteredProductsList.length 
                                    : 0
                                );
                              } else if (e.key === "ArrowUp") {
                                e.preventDefault();
                                setProductHighlightedIndex(prev => 
                                  filteredProductsList.length > 0 
                                    ? (prev - 1 + filteredProductsList.length) % filteredProductsList.length 
                                    : 0
                                );
                              } else if (e.key === "Enter") {
                                e.preventDefault();
                                if (filteredProductsList.length > 0) {
                                  handleSelectProduct(filteredProductsList[productHighlightedIndex]);
                                }
                              } else if (e.key === "Escape") {
                                setProductSearchFocused(false);
                              }
                            }}
                            className="w-full border border-slate-200 rounded-lg py-2 px-3 text-sm focus:border-orange-500 outline-none bg-white shadow-xs font-bold text-slate-700 h-[38px]" 
                            placeholder={isAr ? "ابحث بالاسم، الكود، أو الباركود..." : "Search by name, code, or barcode..."}
                            id="focused-composite-product-select"
                          />

                          {/* Autocomplete suggestions dropdown */}
                          {productSearchFocused && productSearchQuery.trim() !== "" && filteredProductsList.length > 0 && (
                            <div className="absolute left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl divide-y divide-slate-100 text-right">
                              {filteredProductsList.map((p: any, idx: number) => (
                                <div
                                  key={p.id}
                                  onMouseDown={() => handleSelectProduct(p)}
                                  onMouseEnter={() => setProductHighlightedIndex(idx)}
                                  className={cn(
                                    "px-4 py-2.5 cursor-pointer text-xs flex justify-between items-center transition-colors font-bold",
                                    idx === productHighlightedIndex
                                      ? "bg-orange-50 text-orange-950"
                                      : "text-slate-700 hover:bg-slate-50"
                                  )}
                                >
                                  <div className="text-left font-mono text-slate-400 text-[10px]">
                                    {p.barcode || "-"}
                                  </div>
                                  <div className="text-right flex flex-col">
                                    <span className="text-slate-900">
                                      {isAr ? (p.nameAr || p.name) : (p.nameEn || p.name)}
                                    </span>
                                    <span className="text-[10px] text-slate-400 font-mono font-medium">
                                      {p.code}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="w-full md:w-32 space-y-1">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase">{isAr ? "الكمية" : "Qty"}</label>
                        <input 
                          ref={qtyInputRef}
                          type="number" 
                          value={selectedProductQty} 
                          onChange={e => setSelectedProductQty(e.target.value === "" ? "" : Math.max(1, Number(e.target.value)))} 
                          onKeyDown={e => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddComponent();
                            }
                          }}
                          className="w-full border border-slate-200 rounded-lg py-2 px-3 text-sm focus:border-orange-500 outline-none bg-white shadow-xs font-mono text-center font-bold h-[38px]" 
                          placeholder="1"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddComponent}
                        disabled={!selectedProductId || selectedProductQty === ""}
                        className="w-full md:w-[42px] h-[38px] shrink-0 rounded-lg bg-[#FF6900] hover:bg-[#e65c00] text-white flex items-center justify-center shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none active:scale-95"
                        title={isAr ? "إضافة الصنف للمكونات" : "Add item to components"}
                      >
                        <Plus size={18} className="stroke-[3]" />
                      </button>
                    </div>

                    {components.length > 0 ? (
                      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm w-full">
                        {/* Desktop Table View */}
                        <table className="w-full text-sm hidden md:table">
                          <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                            <tr>
                              <th className="p-3 text-start font-bold uppercase text-[10px] tracking-wider">{isAr ? "الصنف" : "Item"}</th>
                              <th className="p-3 w-32 text-center font-bold uppercase text-[10px] tracking-wider">{isAr ? "سعر الشراء" : "Purchase Price"}</th>
                              <th className="p-3 w-32 text-center font-bold uppercase text-[10px] tracking-wider">{isAr ? "الكمية" : "Qty"}</th>
                              <th className="p-3 w-16 text-center"></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {components.map((c, idx) => {
                              const prod = products.find(p => p.id === c.productId);
                              return (
                                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="p-3 font-medium text-slate-700">{prod ? (isAr ? prod.nameAr || prod.name : prod.nameEn || prod.name) : "Unknown"}</td>
                                  <td className="p-3 text-center font-black text-orange-600">{prod?.costPrice || 0}</td>
                                  <td className="p-3 text-center">
                                    <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-bold text-slate-600">
                                      {c.qty}
                                    </span>
                                  </td>
                                  <td className="p-3 text-center">
                                    <button 
                                      onClick={() => handleRemoveComponent(idx)} 
                                      className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                    >
                                      <Trash2 className="w-4 h-4 mx-auto" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        {/* Mobile Card View */}
                        <div className="grid grid-cols-1 divide-y divide-slate-100 md:hidden">
                          {components.map((c, idx) => {
                            const prod = products.find(p => p.id === c.productId);
                            return (
                              <div key={idx} className="p-4 flex flex-col gap-3">
                                <div className="flex justify-between items-start gap-2">
                                  <span className="font-medium text-slate-700 text-sm">
                                    {prod ? (isAr ? prod.nameAr || prod.name : prod.nameEn || prod.name) : "Unknown"}
                                  </span>
                                  <button 
                                    onClick={() => handleRemoveComponent(idx)} 
                                    className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shrink-0 -mt-1 -mr-1"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                                <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                  <div className="flex flex-col">
                                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{isAr ? "سعر الشراء" : "Purchase Price"}</span>
                                    <span className="font-black text-orange-600 text-sm">{prod?.costPrice || 0}</span>
                                  </div>
                                  <div className="flex flex-col items-end">
                                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{isAr ? "الكمية" : "Qty"}</span>
                                    <span className="px-2.5 py-0.5 bg-white border border-slate-200 rounded-md text-xs font-bold text-slate-600 shadow-sm mt-0.5">
                                      {c.qty}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                        <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm text-slate-400 font-medium">
                          {isAr ? "لا توجد مكونات مضافة بعد" : "No components added yet"}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 bg-slate-50 border-t border-gray-300 flex justify-end items-center gap-2 h-[46px] rounded-b-[8px] shrink-0">
                  <button 
                    type="button"
                    onClick={resetForm} 
                    className="h-[32px] px-5 border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[5px] text-[12px] font-bold transition cursor-pointer shadow-2xs active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <span>{isAr ? "الغاء ورجوع" : "Cancel & Return"}</span>
                  </button>
                  <button 
                    type="button"
                    onClick={editingId ? handleUpdateComposite : handleAddComposite} 
                    className="h-[32px] px-6 rounded-[5px] text-white bg-[#FF6900] hover:bg-orange-600 font-black text-[12px] transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save size={14} />
                    <span>{isAr ? "حفظ" : "Save"}</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* View Modal */}
        <AnimatePresence>
          {isViewModalOpen && viewingItem && (() => {
            const cost = Number(viewingItem.costPrice) || 0;
            const sell = Number(viewingItem.sellPrice) || 0;
            const margin = cost > 0 ? Math.round(((sell - cost) / cost) * 100) : 0;
            const groupObj = groups.find((g) => g.id === viewingItem.groupId);
            const groupName = groupObj ? (isAr ? groupObj.nameAr : groupObj.nameEn) : (viewingItem.group || "—");
            const componentRows = (viewingItem.components || []).map((c: any) => {
              const prod = findComponentProduct(products, c);
              const unit = Number(prod?.costPrice ?? c.costPrice) || 0;
              const qty = Number(c.qty) || 0;
              return {
                name: prod ? (isAr ? prod.nameAr || prod.name : prod.nameEn || prod.name) : (c.productCode || "—"),
                code: prod?.code || c.productCode || "—",
                unit,
                qty,
                total: unit * qty,
              };
            });
            const componentTotal = componentRows.reduce((sum: number, row: any) => sum + row.total, 0);
            const branchOptions = Array.from(
              new Set((viewingItem.branchStocks || []).map((b: any) => String(b.branchName || "")).filter(Boolean)),
            );
            const moves = saleMoves
              .filter((m) => m.compositeId === viewingItem.id || m.compositeCode === viewingItem.code || m.compositeId === viewingItem.code)
              .filter((m) => moveAll || ((!moveFrom || m.date >= moveFrom) && (!moveTo || m.date <= moveTo)))
              .filter((m) => moveBranch === "all" || !m.branch || m.branch === moveBranch)
              .sort((a, b) => String(a.date).localeCompare(String(b.date)));
            const inTotal = moves.reduce((sum, m) => sum + (Number(m.inQty) || 0), 0);
            const outTotal = moves.reduce((sum, m) => sum + (Number(m.outQty) || 0), 0);
            let running = (Number(viewingItem.qty) || 0) - inTotal + outTotal;
            const moveRows = moves.map((m) => {
              running += (Number(m.inQty) || 0) - (Number(m.outQty) || 0);
              return { ...m, balance: running };
            });
            const money = (n: number) => "$" + (Number(n) || 0).toFixed(2);
            return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsViewModalOpen(false)}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-5xl bg-white rounded-[8px] shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
              >
                <div className="px-4 h-[56px] bg-[#FF6900] text-white flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Package className="w-5 h-5 shrink-0" />
                    <h3 className="text-[15px] font-black truncate">
                      {isAr
                        ? "تفاصيل الصنف المركب (انشاء صنف مكون من عده اصناف مختلفه ل باكدج بكود واحد)"
                        : "Composite item details"}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => window.print()} className="w-8 h-8 rounded-[6px] bg-white/20 hover:bg-white/30 flex items-center justify-center" title={isAr ? "طباعة" : "Print"}>
                      <Printer className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => window.print()} className="w-8 h-8 rounded-[6px] bg-white/20 hover:bg-white/30 flex items-center justify-center" title={isAr ? "تنزيل" : "Download"}>
                      <Download className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setIsViewModalOpen(false)} className="w-8 h-8 rounded-[6px] bg-white/20 hover:bg-white/30 flex items-center justify-center" title={isAr ? "إغلاق" : "Close"}>
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="px-4 pt-3 grid grid-cols-3 gap-2 shrink-0">
                  {[
                    { id: "data", ar: "بيانات الصنف", en: "Item data" },
                    { id: "movement", ar: "حركة الصنف", en: "Item movement" },
                    { id: "offers", ar: "خصومات / عروض", en: "Discounts / offers" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setViewTab(tab.id as any)}
                      className={"h-9 rounded-[6px] text-[12px] font-black " + (viewTab === tab.id ? "bg-[#FF6900] text-white" : "bg-slate-50 text-slate-500")}
                    >
                      {isAr ? tab.ar : tab.en}
                    </button>
                  ))}
                </div>

                <div className="p-4 overflow-y-auto flex-1 space-y-4">
                  {viewTab === "data" && (
                    <>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <label className="text-[11px] font-bold text-slate-500">{isAr ? "كود الصنف المركب" : "Code"}
                          <input readOnly value={viewingItem.code || ""} className="mt-1 w-full h-10 rounded-[6px] border border-slate-200 bg-slate-50 px-3 text-sm font-black text-slate-800" />
                        </label>
                        <label className="text-[11px] font-bold text-slate-500">{isAr ? "باركود الصنف" : "Barcode"}
                          <input readOnly value={viewingItem.barcode || ""} className="mt-1 w-full h-10 rounded-[6px] border border-slate-200 bg-slate-50 px-3 text-sm font-black text-slate-800" />
                        </label>
                        <label className="text-[11px] font-bold text-slate-500">{isAr ? "اسم الصنف المركب" : "Name"}
                          <input readOnly value={viewingItem.name || ""} className="mt-1 w-full h-10 rounded-[6px] border border-slate-200 bg-slate-50 px-3 text-sm font-black text-slate-800" />
                        </label>
                        <label className="text-[11px] font-bold text-slate-500">{isAr ? "مجموعة الصنف" : "Group"}
                          <input readOnly value={groupName} className="mt-1 w-full h-10 rounded-[6px] border border-slate-200 bg-slate-50 px-3 text-sm font-black text-slate-800" />
                        </label>
                      </div>
                      <label className="block text-[11px] font-bold text-slate-500">{isAr ? "وصف الصنف المركب" : "Description"}
                        <span className="text-slate-400 font-bold"> {isAr ? "( يظهر الوصف على المتجر الالكترونى )" : "(shown on the online store)"}</span>
                        <textarea readOnly value={viewingItem.description || ""} className="mt-1 w-full min-h-[72px] rounded-[6px] border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700" />
                      </label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <div className="text-[11px] font-bold text-slate-500 mb-1">{isAr ? "إجمالي سعر التكلفة" : "Total cost"}</div>
                          <div className="h-10 rounded-[6px] border border-slate-200 bg-slate-50 px-3 flex items-center justify-between font-black">
                            <span>{money(cost)}</span>
                            <span className="text-[11px] text-slate-400">{isAr ? "ثابت" : "Fixed"}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-bold text-slate-500 mb-1">
                            {isAr ? "هامش الربح (%)" : "Margin (%)"}
                            <span className="text-orange-500"> {isAr ? "(محسوب من المكونات)" : "(from components)"}</span>
                          </div>
                          <div className="h-10 rounded-[6px] border border-slate-200 bg-slate-50 px-3 flex items-center justify-between font-black text-orange-600">
                            <span>%{margin}</span>
                            <span>{margin}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-bold text-slate-500 mb-1">{isAr ? "سعر البيع النهائي" : "Final sell price"}</div>
                          <div className="h-10 rounded-[6px] border border-slate-200 bg-slate-50 px-3 flex items-center justify-between font-black">
                            <span>{money(sell)}</span>
                            <span className="text-[11px] text-emerald-600">{isAr ? "سعر البيع النهائي" : "Sell price"}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-[12px] font-black text-slate-700 flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[#FF6900]" />
                          {isAr ? "مكونات الصنف المركب (الباكدج)" : "Package components"}
                        </div>
                        <div className="text-[11px] font-bold text-slate-500">{isAr ? "إجمالي المكونات:" : "Components:"} {componentRows.length}</div>
                      </div>
                      <div className="border border-slate-200 rounded-[6px] overflow-hidden">
                        <table className="w-full text-[12px] text-center">
                          <thead className="bg-[#0a1945] text-white">
                            <tr>
                              <th className="p-2 font-black">{isAr ? "اسم الصنف المكون" : "Component"}</th>
                              <th className="p-2 font-black">{isAr ? "كود الصنف" : "Code"}</th>
                              <th className="p-2 font-black">{isAr ? "سعر التكلفة" : "Cost"}</th>
                              <th className="p-2 font-black">{isAr ? "الكمية بالباكدج" : "Qty"}</th>
                              <th className="p-2 font-black">{isAr ? "إجمالي التكلفة" : "Total cost"}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {componentRows.map((row: any, idx: number) => (
                              <tr key={idx} className="border-t border-slate-100">
                                <td className="p-2 text-start font-bold">{row.name}</td>
                                <td className="p-2 font-mono font-bold">{row.code}</td>
                                <td className="p-2 font-mono">{money(row.unit)}</td>
                                <td className="p-2 font-black text-orange-600">{row.qty}</td>
                                <td className="p-2 font-mono font-black text-emerald-700">{money(row.total)}</td>
                              </tr>
                            ))}
                            <tr className="bg-emerald-50 border-t border-emerald-100">
                              <td className="p-2 text-start font-black text-orange-600" colSpan={4}>{isAr ? "إجمالي تكلفة المكونات:" : "Components cost:"}</td>
                              <td className="p-2 font-mono font-black text-emerald-700">{money(componentTotal || cost)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}

                  {viewTab === "movement" && (
                    <>
                      <label className="flex items-center gap-2 text-[12px] font-bold text-slate-600">
                        <input type="checkbox" checked={moveAll} onChange={(e) => setMoveAll(e.target.checked)} />
                        {isAr ? "عرض كافة الحركات للصنف" : "Show all item movements"}
                      </label>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <label className="text-[11px] font-bold text-slate-500">{isAr ? "الفرع:" : "Branch:"}
                          <select value={moveBranch} onChange={(e) => setMoveBranch(e.target.value)} className="mt-1 w-full h-10 rounded-[6px] border border-slate-200 px-3 text-sm font-bold">
                            <option value="all">{isAr ? "جميع الفروع" : "All branches"}</option>
                            {branchOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                          </select>
                        </label>
                        <label className="text-[11px] font-bold text-slate-500">{isAr ? "من:" : "From:"}
                          <input type="date" value={moveFrom} onChange={(e) => setMoveFrom(e.target.value)} className="mt-1 w-full h-10 rounded-[6px] border border-slate-200 px-3 text-sm font-bold" />
                        </label>
                        <label className="text-[11px] font-bold text-slate-500">{isAr ? "إلى:" : "To:"}
                          <input type="date" value={moveTo} onChange={(e) => setMoveTo(e.target.value)} className="mt-1 w-full h-10 rounded-[6px] border border-slate-200 px-3 text-sm font-bold" />
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 p-3">
                          <div className="text-[11px] font-bold text-emerald-700">{isAr ? "إجمالي الوارد" : "Total in"}</div>
                          <div className="text-xl font-black text-emerald-700">{inTotal} <span className="text-xs">{isAr ? "قطع" : "pcs"}</span></div>
                        </div>
                        <div className="rounded-[8px] border border-rose-200 bg-rose-50 p-3">
                          <div className="text-[11px] font-bold text-rose-700">{isAr ? "إجمالي المنصرف" : "Total out"}</div>
                          <div className="text-xl font-black text-rose-600">{outTotal} <span className="text-xs">{isAr ? "قطع" : "pcs"}</span></div>
                        </div>
                        <div className="rounded-[8px] border border-orange-200 bg-orange-50 p-3">
                          <div className="text-[11px] font-bold text-orange-700">{isAr ? "الرصيد الحالي" : "Current balance"}</div>
                          <div className="text-xl font-black text-orange-600">{Number(viewingItem.qty) || 0} <span className="text-xs">{isAr ? "قطع" : "pcs"}</span></div>
                        </div>
                      </div>
                      <div className="border border-slate-200 rounded-[6px] overflow-x-auto">
                        <table className="w-full text-[12px] text-center min-w-[760px]">
                          <thead className="bg-[#0a1945] text-white">
                            <tr>
                              <th className="p-2">{isAr ? "التاريخ" : "Date"}</th>
                              <th className="p-2">{isAr ? "رقم المستند" : "Doc"}</th>
                              <th className="p-2">{isAr ? "بيان الحركة" : "Description"}</th>
                              <th className="p-2">{isAr ? "وارد كمية" : "In qty"}</th>
                              <th className="p-2">{isAr ? "وارد سعر" : "In price"}</th>
                              <th className="p-2">{isAr ? "صادر كمية" : "Out qty"}</th>
                              <th className="p-2">{isAr ? "صادر سعر" : "Out price"}</th>
                              <th className="p-2">{isAr ? "الرصيد" : "Balance"}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {moveRows.length === 0 ? (
                              <tr><td colSpan={8} className="p-6 text-slate-400 font-bold">{isAr ? "لا توجد حركات مسجلة لهذا الصنف المركب" : "No movements for this composite item"}</td></tr>
                            ) : moveRows.map((m, idx) => (
                              <tr key={idx} className="border-t border-slate-100">
                                <td className="p-2 font-mono">{m.date || "—"}</td>
                                <td className="p-2 font-mono font-bold">{m.docNo}</td>
                                <td className="p-2 text-start font-bold">{m.desc}</td>
                                <td className="p-2 font-black text-emerald-600">{m.inQty ?? "—"}</td>
                                <td className="p-2">{m.inPrice != null ? money(m.inPrice) : "—"}</td>
                                <td className="p-2 font-black text-rose-600">{m.outQty ?? "—"}</td>
                                <td className="p-2">{m.outPrice != null ? money(m.outPrice) : "—"}</td>
                                <td className="p-2 font-black">{m.balance}</td>
                              </tr>
                            ))}
                            <tr className="bg-slate-50 border-t">
                              <td className="p-2 font-black text-orange-600" colSpan={3}>{isAr ? "إجماليات:" : "Totals:"}</td>
                              <td className="p-2 font-black text-emerald-600">{inTotal}</td>
                              <td className="p-2">—</td>
                              <td className="p-2 font-black text-rose-600">{outTotal}</td>
                              <td className="p-2">—</td>
                              <td className="p-2 font-black">{Number(viewingItem.qty) || 0}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}

                  {viewTab === "offers" && (
                    <div className="border border-slate-200 rounded-[6px] overflow-x-auto">
                      <table className="w-full text-[12px] text-center min-w-[980px]">
                        <thead className="bg-[#0a1945] text-white">
                          <tr>
                            <th className="p-2">{isAr ? "التاريخ" : "Date"}</th>
                            <th className="p-2">{isAr ? "رقم مستند" : "Doc"}</th>
                            <th className="p-2">{isAr ? "نوع المستند" : "Type"}</th>
                            <th className="p-2">{isAr ? "كمية" : "Qty"}</th>
                            <th className="p-2">{isAr ? "سعر شراء سابق" : "Prev cost"}</th>
                            <th className="p-2">{isAr ? "سعر بيع سابق" : "Prev sell"}</th>
                            <th className="p-2">{isAr ? "زيادة / خصم" : "Change"}</th>
                            <th className="p-2">{isAr ? "شراء حالي" : "Cost"}</th>
                            <th className="p-2">{isAr ? "سعر البيع" : "Sell"}</th>
                            <th className="p-2">{isAr ? "سعر العرض" : "Offer"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {offerRows.length === 0 ? (
                            <tr><td colSpan={10} className="p-6 text-slate-400 font-bold">{isAr ? "لا توجد خصومات أو عروض مسجلة على هذا الصنف" : "No discounts or offers on this item"}</td></tr>
                          ) : offerRows.map((row, idx) => (
                            <tr key={idx} className="border-t border-slate-100">
                              <td className="p-2 font-mono">{row.date || "—"}</td>
                              <td className="p-2 font-mono font-bold">{row.docNo}</td>
                              <td className="p-2 font-bold">{row.docType}</td>
                              <td className="p-2 font-black">{row.qty}</td>
                              <td className="p-2">{money(row.prevBuy)}</td>
                              <td className="p-2">{money(row.prevSell)}</td>
                              <td className="p-2 font-black text-orange-600">{row.change || "—"}</td>
                              <td className="p-2 text-emerald-700 font-bold">{money(row.buy)}</td>
                              <td className="p-2">{money(row.sell)}</td>
                              <td className="p-2 font-black text-rose-600">{money(row.offer)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="px-4 h-[52px] bg-[#f8fafc] border-t border-slate-200 flex items-center shrink-0">
                  <button type="button" onClick={() => setIsViewModalOpen(false)} className="h-9 px-4 rounded-[6px] border border-rose-200 text-rose-600 bg-white text-[12px] font-black">
                    {isAr ? "← إلغاء ورجوع" : "← Cancel and back"}
                  </button>
                </div>
              </motion.div>
            </div>
            );
          })()}
        </AnimatePresence>

        {/* Custom Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-6 left-6 z-[200] bg-slate-800 text-white px-6 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-green-400" />
              <span className="font-bold text-sm">{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8">
          <ProductsListContainer
            extraToolbarAction={
              <ExportDataButton
                hideText={true}
                lang={lang}
                onToast={triggerToast}
                onCopy={() =>
                  triggerToast(
                    lang === 'ar'
                      ? "تم نسخ البيانات إلى الحافظة"
                      : "Data copied to clipboard!",
                  )
                }
                onPrint={() =>
                  triggerToast(
                    lang === 'ar'
                      ? "تم فتح خيارات الطباعة للجدول"
                      : "Print dialog opened!",
                  )
                }
                className="w-[32px] h-[32px]"
              />
            }
            lang={lang}
            filteredProducts={filteredMappedItems}
            richProducts={mappedCompositeItems}
            brands={[]}
            groups={groups}
            colors={[]}
            sizes={[]}
            divisions={[]}
            items={[]}
            setViewingProduct={(p) => {
              setViewingItem(p);
              setViewTab('data');
              setIsViewModalOpen(true);
            }}
            openEditProductModal={(p) => handleEditComposite(p)}
            handleDeleteProduct={(id) => handleDeleteComposite(id)}
            triggerToast={() => {}}
            prodSearchQuery={prodSearchQuery}
            setProdSearchQuery={setProdSearchQuery}
            isColumnFiltersOpen={isColumnFiltersOpen}
            setIsColumnFiltersOpen={setIsColumnFiltersOpen}
            advCode={advCode}
            setAdvCode={setAdvCode}
            advBarcode={advBarcode}
            setAdvBarcode={setAdvBarcode}
            advBrandId={advBrand}
            setAdvBrandId={setAdvBrand}
            advGroupId={advGroup}
            setAdvGroupId={setAdvGroup}
            advColorId={advColor}
            setAdvColorId={setAdvColor}
            advSizeId={advSize}
            setAdvSizeId={setAdvSize}
            advDivisionId={""}
            setAdvDivisionId={() => {}}
            advItemId={""}
            setAdvItemId={() => {}}
            advSupplierName={""}
            setAdvSupplierName={() => {}}
            initialViewMode={window.innerWidth <= 1024 ? "kanban" : "table"}
            customColumnLabels={{
              code: { en: 'Composite Code', ar: 'كود الصنف المركب' },
              barcode: { en: 'Barcode', ar: 'الباركود' },
              name: { en: 'Item Name', ar: 'اسم الصنف' },
              group: { en: 'Group Collection', ar: 'مجموعة الصنف' },
              allBranchesStock: { en: 'Stock (All Branches)', ar: 'رصيد بكل الفروع' },
              costPrice: { en: 'Total Cost Price', ar: 'إجمالي سعر التكلفة' },
              sellPrice: { en: 'Selling Price', ar: 'سعر البيع' }
            }}
            defaultVisibleColumns={{
              code: true,
              barcode: true,
              name: true,
              group: true,
              allBranchesStock: true,
              costPrice: true,
              sellPrice: true,
            }}
          />

        </div>
    </div>
  );
}
