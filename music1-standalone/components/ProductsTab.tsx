import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  loadCanvasProducts,
  persistCanvasProduct,
  removeCanvasProduct,
} from "@/lib/canvas/productPersistence";
import { fetchSeasons, fetchStockTransferOptions, fetchSuppliers } from "@/lib/api/inventory";
import {
  approveCanvasStockDoc,
  cancelCanvasStockDoc,
  loadCanvasCatalogs,
  loadCanvasStockDocs,
  persistCanvasCatalogItem,
  persistCanvasStockDoc,
  removeCanvasCatalogItem,
  catalogSaveErrorMessage,
  type CanvasCatalogKind,
} from "@/lib/canvas/catalogPersistence";
import { whenCanvasAuthReady } from "@/lib/canvas/waitAuth";
import {
  Layers,
  Boxes,
  Tag,
  Shirt,
  Ruler,
  Palette,
  Plus,
  Edit2,
  Trash2,
  Package,
  Check,
  X,
  Search,
  Filter,
  Settings,
  List,
  Eye,
  Percent,
  TrendingUp,
  DollarSign,
  Copy,
  Sliders,
  Sparkles,
  MoreVertical,
  CheckCircle2,
  AlertTriangle,
  Grid,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  ArrowRightLeft,
  Calendar,
  Layers2,
  User,
  Printer,
  Download,
  Maximize2,
  Minimize2,
  Camera,
  Image as ImageIcon,
  Scale,
  File,
} from "lucide-react";
import { cn } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { ExportDataButton } from "./ui/ExportDataButton";
import { ProductsListContainer } from "./ProductsListContainer";
import { ProductTablePagination } from "./ProductTablePagination";
import { CompositeItemsTab, CompositeItem } from "./CompositeItemsTab";
import { BundledItemsTab, BundledItem } from "./BundledItemsTab";
import { BarcodePrintingTab } from "./BarcodePrintingTab";
import { PriceModificationTab } from "./PriceModificationTab";
import { InventoryCheckTab } from "./InventoryCheckTab";
import { ProductReportsTab } from "./ProductReportsTab";
import { ProductOffersTab } from "./ProductOffersTab";
import { ProductViewTabs } from "./ProductViewTabs";
import { ProductViewSpecs, catalogLabel } from "./ProductViewSpecs";

interface ProductsTabProps {
  lang: "ar" | "en";
  activeSubTab: string;
  setActiveSubTab: (tab: string) => void;
  products: any[];
  setProducts: (products: any[]) => void;
  compositeItems?: CompositeItem[];
  setCompositeItems?: (items: CompositeItem[]) => void;
  bundledItems?: BundledItem[];
  setBundledItems?: (items: BundledItem[]) => void;
  selectedBranches: string[];
}

export function ProductsTab({
  lang,
  activeSubTab,
  setActiveSubTab,
  products,
  setProducts,
  compositeItems = [],
  setCompositeItems = () => {},
  bundledItems = [],
  setBundledItems = () => {},
  selectedBranches,
}: ProductsTabProps) {
  // Toast notifications trigger function helper
  const triggerToast = (msg: string) => {
    // We can use a browser alert or simple console, but let's provide custom feedback state if needed.
    // However, App.tsx's showStateToast is usually passed down or we can simulate alert/toast style inside our file.
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const reloadProductsFromDb = async () => {
    try {
      const rows = await loadCanvasProducts();
      setProducts(rows);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeSubTab !== "products-list") return;
    void reloadProductsFromDb();
    const onFocus = () => {
      void reloadProductsFromDb();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void reloadProductsFromDb();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSubTab]);
  const [maximizedBox, setMaximizedBox] = useState<string | null>(null);
  /** Search opens together with full-card maximize (like org structure). */
  const [catSearchOpen, setCatSearchOpen] = useState<Record<string, boolean>>({});
  /** Orange chevron collapses/expands the card list. */
  const [catDataCollapsed, setCatDataCollapsed] = useState<Record<string, boolean>>({});
  const handleCatMaximize = (key: string) => {
    if (maximizedBox === key) {
      setMaximizedBox(null);
      setCatSearchOpen((prev) => ({ ...prev, [key]: false }));
    } else {
      setMaximizedBox(key);
      setCatSearchOpen((prev) => ({ ...prev, [key]: true }));
    }
  };
  const toggleCatData = (key: string) =>
    setCatDataCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  const catCircleBtn =
    "w-7 h-7 rounded-full border-[2.5px] border-orange-500 flex items-center justify-center transition duration-150 active:scale-95 cursor-pointer shrink-0";
  const catCircleBtnFill = `${catCircleBtn} bg-orange-50 text-orange-500 hover:bg-orange-100`;
  const catCircleBtnOutline = `${catCircleBtn} bg-white text-orange-500 hover:bg-orange-50`;

  // 1. الأقسام (Product Divisions / Departments) — empty until user creates
  const [divisions, setDivisions] = useState<any[]>([]);

  // 2. المجموعات (Product Groups)
  const [groups, setGroups] = useState<any[]>([]);

  // 3. العلامات التجارية (Brands)
  const [brands, setBrands] = useState<any[]>([]);

  // 4. البند (Items)
  const [items, setItems] = useState<any[]>([]);

  // 5. المقاسات (Sizes)
  const [sizes, setSizes] = useState<any[]>([]);

  // 6. الألوان (Colors)
  const [colors, setColors] = useState<any[]>([]);

  // 7. وحدات الأصناف (Item Units)
  const [units, setUnits] = useState<any[]>([]);
  const [catalogSaving, setCatalogSaving] = useState(false);

  // Search and filter states
  const [searchDivision, setSearchDivision] = useState("");
  const [searchGroup, setSearchGroup] = useState("");
  const [searchBrand, setSearchBrand] = useState("");
  const [searchItem, setSearchItem] = useState("");
  const [searchSize, setSearchSize] = useState("");
  const [searchColor, setSearchColor] = useState("");
  const [searchUnit, setSearchUnit] = useState("");

  // --- Products Registry Tab States ---
  const [prodSearchQuery, setProdSearchQuery] = useState("");
  const [isColumnFiltersOpen, setIsColumnFiltersOpen] = useState(false);
  const [dirViewMode, setDirViewMode] = useState<"table" | "kanban">("table");
  const [columnSettingsOpen, setColumnSettingsOpen] = useState(false);
  const [globalReorderLimit, setGlobalReorderLimit] = useState(15);
  const [isReorderSettingsOpen, setIsReorderSettingsOpen] = useState(false);

  // Pagination states
  const [prodCurrentPage, setProdCurrentPage] = useState(1);
  const [prodPageSize, setProdPageSize] = useState(5);

  // Advanced search inputs
  const [advCode, setAdvCode] = useState("");
  const [advBarcode, setAdvBarcode] = useState("");
  const [advBrandId, setAdvBrandId] = useState("ALL");
  const [advGroupId, setAdvGroupId] = useState("ALL");
  const [advColorId, setAdvColorId] = useState("ALL");
  const [advSizeId, setAdvSizeId] = useState("ALL");
  const [advDivisionId, setAdvDivisionId] = useState("ALL");
  const [advItemId, setAdvItemId] = useState("ALL");
  const [advSupplierName, setAdvSupplierName] = useState("");

  // Column Customization flags
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>(
    {
      code: true,
      barcode: true,
      name: true,
      brand: true,
      group: true,
      color: true,
      size: true,
      division: true,
      item: true,
      costPrice: true,
      profitMargin: true,
      sellPrice: true,
      promoPrice: true,
      supplierName: true,
      reorderPoint: true,
    },
  );
  const [tempVisibleColumns, setTempVisibleColumns] = useState<
    Record<string, boolean>
  >({ ...visibleColumns });

  // View & Edit product state
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [productFormReadOnly, setProductFormReadOnly] = useState(false);
  const [productViewMode, setProductViewMode] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<any | null>(null);
  const [viewingTab, setViewingTab] = useState<
    "specs" | "movement" | "promotions"
  >("specs");
  const [movementBranch, setMovementBranch] = useState<string>("all");
  const [movementStartDate, setMovementStartDate] =
    useState<string>("2026-01-01");
  const [movementEndDate, setMovementEndDate] = useState<string>("2026-12-31");

  // New Promotion Sub-Form state (inside viewingProduct details)
  const [newPromoOfferNo, setNewPromoOfferNo] = useState("");
  const [newPromoDiscount, setNewPromoDiscount] = useState(0);

  // Form states for creating/editing product
  const [formCode, setFormCode] = useState("");
  const [formBarcode, setFormBarcode] = useState("");
  const [formAutoBarcode, setFormAutoBarcode] = useState(true);
  const [formNameAr, setFormNameAr] = useState("");
  const [formNameEn, setFormNameEn] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formMainImage, setFormMainImage] = useState<string | null>(null);
  const [formSubImages, setFormSubImages] = useState<(string | null)[]>([
    null,
    null,
    null,
  ]);
  const [formMainImageFile, setFormMainImageFile] = useState<File | null>(null);
  const [formSubImageFiles, setFormSubImageFiles] = useState<
    Array<File | null>
  >([null, null, null]);
  const [formBrandId, setFormBrandId] = useState("");
  const [formGroupId, setFormGroupId] = useState("");
  const [formColorId, setFormColorId] = useState("");
  const [formSizeId, setFormSizeId] = useState("");
  const [formDivisionId, setFormDivisionId] = useState("");
  const [formItemId, setFormItemId] = useState("");
  const [formCostPrice, setFormCostPrice] = useState(0);
  const [formProfitMargin, setFormProfitMargin] = useState(40);
  const [formSellPrice, setFormSellPrice] = useState(0);
  const [formPromoPrice, setFormPromoPrice] = useState<number | "">("");
  const [formSupplierId, setFormSupplierId] = useState("");
  const [formSupplierName, setFormSupplierName] = useState("");
  const [formIsCustomReorder, setFormIsCustomReorder] = useState(false);
  const [formReorderPoint, setFormReorderPoint] = useState(15);
  const [formQty, setFormQty] = useState(10);
  const [formReorderSalePercent, setFormReorderSalePercent] = useState(60);
  const [formIsReorderSaleActive, setFormIsReorderSaleActive] = useState(false);
  const [formSeasonId, setFormSeasonId] = useState("");
  const [formShowInStore, setFormShowInStore] = useState(true);
  const [formCommissionType, setFormCommissionType] = useState<
    "none" | "fixed" | "percent"
  >("none");
  const [formCommissionValue, setFormCommissionValue] = useState(0);
  const [formHasVariants, setFormHasVariants] = useState(false);
  const [formVariants, setFormVariants] = useState<any[]>([]);
  const [formHasExtraUnits, setFormHasExtraUnits] = useState(false);
  const [formUnitId, setFormUnitId] = useState("");
  const [formUnitPieces, setFormUnitPieces] = useState("");
  const [formExtraUnits, setFormExtraUnits] = useState<
    Array<{ unitId: string; unitName: string; pieces: number }>
  >([]);
  const [seasonOptions, setSeasonOptions] = useState<
    Array<{ id: string; name_ar: string; name_en?: string }>
  >([]);
  const [supplierOptions, setSupplierOptions] = useState<
    Array<{ id: string; name_ar: string; name_en?: string }>
  >([]);
  // ------------------------------------

  // Modal forms management states
  const [activeModal, setActiveModal] = useState<string | null>(null); // 'division' | 'group' | 'brand' | 'item' | 'size' | 'color' | 'unit'
  const [editingId, setEditingId] = useState<string | null>(null);

  // Common input states
  const [modalNameAr, setModalNameAr] = useState("");
  const [modalNameEn, setModalNameEn] = useState("");

  // Specific input states
  const [selectedColor, setSelectedColor] = useState("bg-blue-500"); // for groups
  const [brandCountry, setBrandCountry] = useState(""); // for brands
  const [itemDivisionId, setItemDivisionId] = useState(""); // for items — never default to local DIV1
  const [colorHex, setColorHex] = useState("#000000"); // for colors

  // --- Transfer / issue / addition / destruction docs (API-backed; no localStorage as DB) ---
  const [transfers, setTransfers] = useState<any[]>([]);
  const [stockLocationNames, setStockLocationNames] = useState<string[]>([]);
  const [stockAccountNames, setStockAccountNames] = useState<string[]>([]);
  const [preparedByName, setPreparedByName] = useState("");

  useEffect(() => {
    try {
      localStorage.removeItem("transfer_orders");
      localStorage.removeItem("transfer_orders_v2_empty");
    } catch {
      /* ignore */
    }
    let cancelled = false;
    const hydrateMeta = async () => {
      try {
        const catalogs = await loadCanvasCatalogs();
        if (cancelled) return;
        setDivisions(catalogs.divisions);
        setGroups(catalogs.groups);
        setBrands(catalogs.brands);
        setItems(catalogs.items);
        setSizes(catalogs.sizes);
        setColors(catalogs.colors);
        setUnits(catalogs.units);
        const [seasons, suppliers] = await Promise.all([
          fetchSeasons().catch(() => []),
          fetchSuppliers().catch(() => []),
        ]);
        if (!cancelled) {
          setSeasonOptions(
            (seasons || []).map((row: any) => ({
              id: row.id,
              name_ar: row.name_ar,
              name_en: row.name_en,
            })),
          );
          setSupplierOptions(
            (suppliers || []).map((row: any) => ({
              id: row.id,
              name_ar: row.name_ar || row.name_en || row.code,
              name_en: row.name_en || row.name_ar,
            })),
          );
        }
      } catch (err: any) {
        if (cancelled) return;
        const detail =
          err?.body?.detail ||
          err?.message ||
          (lang === "ar"
            ? "تعذر تحميل التصنيفات من الخادم"
            : "Failed to load catalogs from server");
        triggerToast(typeof detail === "string" ? detail : JSON.stringify(detail));
        console.error(err);
      }
      try {
        const [docs, transferOpts] = await Promise.all([
          loadCanvasStockDocs(),
          fetchStockTransferOptions().catch(() => null),
        ]);
        if (cancelled) return;
        setTransfers(docs);
        const branchNames = (transferOpts?.branches || [])
          .map((b: any) => String(b.name_ar || '').trim())
          .filter(Boolean);
        const warehouseNames = (transferOpts?.warehouses || [])
          .map((w: any) => String(w.name_ar || '').trim())
          .filter(Boolean);
        const locations = Array.from(new Set([...branchNames, ...warehouseNames]));
        setStockLocationNames(locations);
        setStockAccountNames(locations);
        try {
          const raw = localStorage.getItem('auth_user') || localStorage.getItem('user');
          if (raw) {
            const user = JSON.parse(raw);
            const name =
              user?.full_name ||
              user?.name_ar ||
              user?.name ||
              user?.username ||
              '';
            if (name) setPreparedByName(String(name));
          }
        } catch {
          /* ignore */
        }
      } catch (err: any) {
        if (cancelled) return;
        const detail =
          err?.body?.detail ||
          err?.message ||
          (lang === "ar"
            ? "تعذر تحميل أذون المخزون من الخادم"
            : "Failed to load stock documents from server");
        triggerToast(typeof detail === "string" ? detail : JSON.stringify(detail));
        console.error(err);
      }
    };
    const stop = whenCanvasAuthReady("mahaly-product-auth-ready", () => {
      void hydrateMeta();
    });
    return () => {
      cancelled = true;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Search/Filter query for transfers
  const [transferSearchQuery, setTransferSearchQuery] = useState("");

  // Transfer form field states
  const [trfMenuOpenId, setTrfMenuOpenId] = useState<string | null>(null);
  const [transferFormOpen, setTransferFormOpen] = useState(false);
  const [transferFormEditingId, setTransferFormEditingId] = useState<
    string | null
  >(null); // null if new, else order id
  const [tfFromBranch, setTfFromBranch] = useState("فرع الممر");
  const [tfToBranch, setTfToBranch] = useState("فرع المسرح الروماني");
  const [tfDate, setTfDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [tfUsername, setTfUsername] = useState(" دياب");
  const [tfStatus, setTfStatus] = useState("pending");
  const [tfNotes, setTfNotes] = useState("");
  const [tfItems, setTfItems] = useState<any[]>([]);
  const [tfPrintType, setTfPrintType] = useState<"a4" | "a5" | "thermal">("a4");

  // Selected item to be added to the items list inside the modal
  const [tfSelectedProductId, setTfSelectedProductId] = useState("");
  const [tfItemQty, setTfItemQty] = useState<number | "">("");

  // Refs for focusing search input and quantity input in the transfer order modal
  const tfProductSearchInputRef = useRef<HTMLInputElement | null>(null);
  const tfQtyInputRef = useRef<HTMLInputElement | null>(null);

  // Search query state for selecting products inside transfer modal
  const [tfProductSearchQuery, setTfProductSearchQuery] = useState("");
  const [tfProductSearchFocused, setTfProductSearchFocused] = useState(false);
  const [tfProductHighlightedIndex, setTfProductHighlightedIndex] = useState(0);

  // View transfer detail modal state
  const [viewingTransfer, setViewingTransfer] = useState<any | null>(null);
  const [trfPage, setTrfPage] = useState(1);
  const [trfPageSize, setTrfPageSize] = useState(5);
  const [trfViewMode, setTrfViewMode] = useState<"table" | "kanban">("table");
  const [trfColumnSettingsOpen, setTrfColumnSettingsOpen] = useState(false);
  const [isTrfColumnFiltersOpen, setIsTrfColumnFiltersOpen] = useState(false);

  // Advanced transfer search fields
  const [advTrfId, setAdvTrfId] = useState("");
  const [advTrfFromBranch, setAdvTrfFromBranch] = useState("ALL");
  const [advTrfToBranch, setAdvTrfToBranch] = useState("ALL");
  const [advTrfStatus, setAdvTrfStatus] = useState("ALL");
  const [advTrfUsername, setAdvTrfUsername] = useState("");

  // Column visibility for transfers
  const [trfVisibleColumns, setTrfVisibleColumns] = useState<
    Record<string, boolean>
  >({
    id: true,
    fromBranch: true,
    toBranch: true,
    totalQty: true,
    totalValue: true,
    status: true,
    username: true,
    notes: true,
  });
  const [tempTrfVisibleColumns, setTempTrfVisibleColumns] = useState<
    Record<string, boolean>
  >({
    id: true,
    fromBranch: true,
    toBranch: true,
    totalQty: true,
    totalValue: true,
    status: true,
    username: true,
    notes: true,
  });

  const branchesList = stockLocationNames.length
    ? stockLocationNames
    : ["—"];
  const accountsList = stockAccountNames.length
    ? stockAccountNames
    : branchesList;

  // --- Normalize from API/DB only (no demo BRD1/SZ1/fake qty/promo) ---
  const richProducts = useMemo(() => {
    return (products || []).map((p: any) => {
      const variants = Array.isArray(p.variants) ? p.variants : [];
      const first = variants[0] || null;
      const pCost = Number(p.costPrice) || 0;
      const pSell = Number(p.sellPrice) || 0;
      const computedMargin =
        p.profitMargin !== undefined && p.profitMargin !== null && p.profitMargin !== ''
          ? Number(p.profitMargin) || 0
          : pCost > 0
            ? Math.round(((pSell - pCost) / pCost) * 100)
            : 0;
      const pQty = Number(p.qty) || 0;
      const pInitialQty =
        p.initialQty !== undefined && p.initialQty !== null ? Number(p.initialQty) || 0 : pQty;
      const pReorderSalePercent = Number(p.reorderSalePercent) || 0;
      const pReorderPoint = Number(p.reorderPoint) || 0;
      const soldQty =
        p.soldQty !== undefined && p.soldQty !== null
          ? Number(p.soldQty) || 0
          : Math.max(0, pInitialQty - pQty);
      const salesPercent =
        p.salesPercent !== undefined && p.salesPercent !== null
          ? Number(p.salesPercent) || 0
          : pInitialQty > 0
            ? (soldQty / pInitialQty) * 100
            : 0;
      const hasReachedSalePercent =
        pReorderSalePercent > 0 ? salesPercent >= pReorderSalePercent : false;
      const isBelowReorder =
        (pReorderPoint > 0 && pQty <= pReorderPoint) || hasReachedSalePercent;

      return {
        ...p,
        id: p.id,
        code: p.code || '',
        barcode: p.barcode || '',
        nameAr: p.nameAr || p.name || '',
        nameEn: p.nameEn || p.name || '',
        brandId: p.brandId || '',
        brandName: p.brandName || '',
        groupId: p.groupId || '',
        groupName: p.groupName || '',
        colorId: p.colorId || first?.colorId || '',
        colorName: p.colorName || first?.colorName || '',
        sizeId: p.sizeId || first?.sizeId || '',
        sizeName: p.sizeName || first?.sizeName || '',
        divisionId: p.divisionId || '',
        divisionName: p.divisionName || '',
        itemId: p.itemId || '',
        itemName: p.itemName || '',
        costPrice: pCost,
        profitMargin: computedMargin,
        sellPrice: pSell,
        promoPrice: p.promoPrice != null && p.promoPrice !== '' ? Number(p.promoPrice) : null,
        promoDetails: Array.isArray(p.promoDetails) ? p.promoDetails : [],
        supplierName: p.supplierName || '',
        supplierId: p.supplierId || '',
        reorderPoint: pReorderPoint,
        isCustomReorderPoint: !!p.isCustomReorderPoint,
        qty: pQty,
        initialQty: pInitialQty,
        allBranchesStock:
          p.allBranchesStock !== undefined && p.allBranchesStock !== null
            ? Number(p.allBranchesStock) || pQty
            : pQty,
        soldQty,
        salesPercent,
        reorderSalePercent: pReorderSalePercent,
        variants,
        status:
          p.status === 'Inactive'
            ? 'Inactive'
            : pQty === 0
              ? 'Out of Stock'
              : isBelowReorder
                ? 'Low Stock'
                : 'In Stock',
      };
    });
  }, [products]);

  // Filter products for the transfer modal selection based on barcode, nameAr, nameEn, or code (model)
  const tfFilteredProductsList = useMemo(() => {
    const q = (tfProductSearchQuery || "").trim().toLowerCase();
    if (!q) return [];
    return richProducts
      .filter((p: any) => {
        return (
          (p.nameAr || "").toLowerCase().includes(q) ||
          (p.nameEn || "").toLowerCase().includes(q) ||
          (p.code || "").toLowerCase().includes(q) ||
          (p.barcode || "").toLowerCase().includes(q)
        );
      })
      .slice(0, 8); // Limit to top 8 results for better performance and clean UI
  }, [richProducts, tfProductSearchQuery]);

  const handleSelectProduct = (prod: any) => {
    setTfSelectedProductId(prod.id);
    setTfProductSearchQuery(prod.nameAr || prod.nameEn || "");
    setTfProductSearchFocused(false);
    setTimeout(() => {
      tfQtyInputRef.current?.focus();
      tfQtyInputRef.current?.select();
    }, 50);
  };

  // Filtered products list
  const filteredProducts = useMemo(() => {
    return richProducts.filter((p: any) => {
      // 1. Global Search
      const search = prodSearchQuery.toLowerCase().trim();
      if (search) {
        const matchesGlobal =
          p.code.toLowerCase().includes(search) ||
          p.barcode.toLowerCase().includes(search) ||
          p.nameAr.toLowerCase().includes(search) ||
          p.nameEn.toLowerCase().includes(search) ||
          p.supplierName.toLowerCase().includes(search);
        if (!matchesGlobal) return false;
      }

      // 2. Advanced filters
      if (advCode && !p.code.toLowerCase().includes(advCode.toLowerCase()))
        return false;
      if (
        advBarcode &&
        !p.barcode.toLowerCase().includes(advBarcode.toLowerCase())
      )
        return false;
      if (advBrandId !== "ALL" && p.brandId !== advBrandId) return false;
      if (advGroupId !== "ALL" && p.groupId !== advGroupId) return false;
      if (advColorId !== "ALL") {
        const variantColors = (p.variants || []).map((v: any) => v.colorId);
        if (p.colorId !== advColorId && !variantColors.includes(advColorId)) return false;
      }
      if (advSizeId !== "ALL") {
        const variantSizes = (p.variants || []).map((v: any) => v.sizeId);
        if (p.sizeId !== advSizeId && !variantSizes.includes(advSizeId)) return false;
      }
      if (advDivisionId !== "ALL" && p.divisionId !== advDivisionId)
        return false;
      if (advItemId !== "ALL" && p.itemId !== advItemId) return false;
      if (
        advSupplierName &&
        !(p.supplierName || "").toLowerCase().includes(advSupplierName.toLowerCase())
      )
        return false;

      return true;
    });
  }, [
    richProducts,
    prodSearchQuery,
    advCode,
    advBarcode,
    advBrandId,
    advGroupId,
    advColorId,
    advSizeId,
    advDivisionId,
    advItemId,
    advSupplierName,
  ]);

  // Reset page when filters change
  useEffect(() => {
    setProdCurrentPage(1);
  }, [
    prodSearchQuery,
    advCode,
    advBarcode,
    advBrandId,
    advGroupId,
    advColorId,
    advSizeId,
    advDivisionId,
    advItemId,
    advSupplierName,
  ]);

  // Pagination calculation
  const totalProdPages = Math.ceil(filteredProducts.length / prodPageSize) || 1;
  const activeProdPage = Math.min(prodCurrentPage, totalProdPages);
  const prodStartIndex = (activeProdPage - 1) * prodPageSize;
  const paginatedProducts = useMemo(() => {
    return filteredProducts.slice(
      prodStartIndex,
      prodStartIndex + prodPageSize,
    );
  }, [filteredProducts, prodStartIndex, prodPageSize]);

  // --- Product Forms Handlers ---
  const openAddProductModal = () => {
    setProductFormReadOnly(false);
    setProductViewMode(false);
    setViewingTab("specs");
    setEditingProduct("NEW"); // Indicator for modal open
    setFormCode(`PROD-${Math.floor(1000 + Math.random() * 9000)}`);
    setFormBarcode(`2026${Math.floor(10000000 + Math.random() * 90000000)}`);
    setFormAutoBarcode(true);
    setFormNameAr("");
    setFormNameEn("");
    setFormDescription("");
    setFormMainImage(null);
    setFormSubImages([null, null, null]);
    setFormMainImageFile(null);
    setFormSubImageFiles([null, null, null]);
    setFormBrandId(brands[0]?.id || "");
    setFormGroupId(groups[0]?.id || "");
    setFormColorId(colors[0]?.id || "");
    setFormSizeId(sizes[0]?.id || "");
    setFormDivisionId(divisions[0]?.id || "");
    setFormItemId(items[0]?.id || "");
    setFormCostPrice(0);
    setFormProfitMargin(40);
    setFormSellPrice(0);
    setFormPromoPrice("");
    setFormSupplierId(supplierOptions[0]?.id || "");
    setFormSupplierName(supplierOptions[0]?.name_ar || "");
    setFormIsCustomReorder(false);
    setFormReorderPoint(globalReorderLimit || 15);
    setFormQty(0);
    setFormReorderSalePercent(60);
    setFormIsReorderSaleActive(true);
    setFormSeasonId(seasonOptions[0]?.id || "");
    setFormShowInStore(true);
    setFormCommissionType("percent");
    setFormCommissionValue(2);
    setFormHasVariants(false);
    setFormHasExtraUnits(false);
    setFormUnitId(units[0]?.id || "");
    setFormUnitPieces("");
    setFormExtraUnits([]);
    setFormVariants([
      {
        sizeId: sizes[0]?.id || "",
        colorId: colors[0]?.id || "",
        costPrice: 0,
        sellPrice: 0,
        barcode: `2026${Math.floor(10000000 + Math.random() * 90000000)}`,
        autoBarcode: true,
      },
    ]);
  };

  const openEditProductModal = (p: any, readOnly = false) => {
    setProductFormReadOnly(!!readOnly);
    setProductViewMode(!!readOnly);
    setViewingTab("specs");
    setEditingProduct(p);
    setFormCode(p.code);
    setFormBarcode(p.barcode);
    setFormAutoBarcode(false);
    setFormNameAr(p.nameAr);
    setFormNameEn(p.nameEn);
    setFormDescription(p.description || "");
    setFormMainImage(p.mainImage || null);
    setFormSubImages(p.subImages || [null, null, null]);
    setFormMainImageFile(null);
    setFormSubImageFiles([null, null, null]);
    setFormBrandId(p.brandId || "");
    setFormGroupId(p.groupId || "");
    setFormColorId(p.colorId || "");
    setFormSizeId(p.sizeId || "");
    setFormDivisionId(p.divisionId || "");
    setFormItemId(p.itemId || "");
    setFormCostPrice(p.costPrice);
    setFormProfitMargin(p.profitMargin);
    setFormSellPrice(p.sellPrice);
    setFormPromoPrice(
      p.promoPrice !== null && p.promoPrice !== undefined ? p.promoPrice : "",
    );
    setFormSupplierId(p.supplierId || "");
    setFormSupplierName(p.supplierName || "");
    setFormIsCustomReorder(!!p.isCustomReorderPoint || Number(p.reorderPoint) > 0);
    setFormReorderPoint(p.reorderPoint || 15);
    setFormQty(p.qty);
    setFormReorderSalePercent(
      p.reorderSalePercent !== undefined && p.reorderSalePercent > 0
        ? p.reorderSalePercent
        : 60,
    );
    setFormIsReorderSaleActive(
      p.reorderSalePercent !== undefined && p.reorderSalePercent > 0,
    );
    setFormSeasonId(p.seasonId || "");
    setFormShowInStore(p.showInStore !== false);
    setFormCommissionType(p.commissionType || "none");
    setFormCommissionValue(Number(p.commissionValue) || 0);
    const savedUnits = Array.isArray(p.extraUnits) ? p.extraUnits : [];
    setFormExtraUnits(savedUnits);
    setFormHasExtraUnits(savedUnits.length > 0);
    setFormUnitId(units[0]?.id || "");
    setFormUnitPieces("");
    const hasVar = p.variants && p.variants.length > 0;
    setFormHasVariants(hasVar);
    setFormVariants(
      hasVar
        ? p.variants
        : [
            {
              sizeId: sizes[0]?.id || "",
              colorId: colors[0]?.id || "",
              costPrice: p.costPrice || 0,
              sellPrice: p.sellPrice || 0,
              barcode: `2026${Math.floor(10000000 + Math.random() * 90000000)}`,
              autoBarcode: true,
            },
          ],
    );
  };

  const handleAutoBarcodeChange = (checked: boolean) => {
    setFormAutoBarcode(checked);
    if (checked) {
      setFormBarcode(`2026${Math.floor(10000000 + Math.random() * 90000000)}`);
    }
  };

  const handleAddVariantRow = () => {
    setFormVariants((prev) => [
      ...prev,
      {
        sizeId: sizes[0]?.id || "SZ1",
        colorId: colors[0]?.id || "CLR1",
        costPrice: Number(formCostPrice) || 0,
        sellPrice: Number(formSellPrice) || 0,
        barcode: `2026${Math.floor(10000000 + Math.random() * 90000000)}`,
        autoBarcode: true,
      },
    ]);
  };

  const handleUpdateVariant = (index: number, field: string, value: any) => {
    setFormVariants((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          const updated = { ...item, [field]: value };
          if (field === "autoBarcode" && value === true) {
            updated.barcode = `2026${Math.floor(10000000 + Math.random() * 90000000)}`;
          }
          return updated;
        }
        return item;
      }),
    );
  };

  const handleDeleteVariant = (index: number) => {
    setFormVariants((prev) => {
      if (prev.length <= 1) {
        return [
          {
            sizeId: sizes[0]?.id || "SZ1",
            colorId: colors[0]?.id || "CLR1",
            costPrice: Number(formCostPrice) || 0,
            sellPrice: Number(formSellPrice) || 0,
            barcode: `2026${Math.floor(10000000 + Math.random() * 90000000)}`,
            autoBarcode: true,
          },
        ];
      }
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleVariantKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddVariantRow();
    }
  };

  const handleSaveProductForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (productFormReadOnly) return;
    if (!formNameAr.trim() && !formNameEn.trim()) {
      triggerToast(
        lang === "ar"
          ? "الرجاء إدخال اسم الصنف"
          : "Please enter a product name",
      );
      return;
    }

    if (formSellPrice <= 0) {
      triggerToast(
        lang === "ar" ? "الرجاء إدخال سعر البيع" : "Please enter Selling Price",
      );
      return;
    }

    const calculatedSellPrice =
      formSellPrice || formCostPrice * (1 + formProfitMargin / 100);

    const isNew = editingProduct === "NEW";
    const finalQty = Number(formQty);
    const existingInitialQty = isNew
      ? finalQty
      : editingProduct.initialQty !== undefined
        ? Number(editingProduct.initialQty)
        : Number(editingProduct.qty);
    const finalInitialQty = existingInitialQty;

    const soldQty = Math.max(0, finalInitialQty - finalQty);
    const salesPercent =
      finalInitialQty > 0 ? (soldQty / finalInitialQty) * 100 : 0;
    const hasReachedSalePercent =
      formIsReorderSaleActive && Number(formReorderSalePercent) > 0
        ? salesPercent >= Number(formReorderSalePercent)
        : false;

    const isBelowReorder =
      finalQty <=
        (formIsCustomReorder ? Number(formReorderPoint) : globalReorderLimit) ||
      hasReachedSalePercent;
    const finalStatus =
      finalQty === 0
        ? "Out of Stock"
        : isBelowReorder
          ? "Low Stock"
          : "In Stock";

    const productPayload = {
      id: isNew
        ? `P${Math.floor(1000 + Math.random() * 9000)}`
        : editingProduct.id,
      code: formCode,
      barcode: formBarcode,
      nameAr: formNameAr || formNameEn,
      nameEn: formNameEn || formNameAr,
      description: formDescription,
      brandId: formBrandId,
      groupId: formGroupId,
      colorId: formColorId,
      sizeId: formSizeId,
      divisionId: formDivisionId,
      itemId: formItemId,
      costPrice: Number(formCostPrice),
      profitMargin: Number(formProfitMargin),
      sellPrice: Number(calculatedSellPrice),
      promoPrice: formPromoPrice !== "" ? Number(formPromoPrice) : null,
      promoDetails: isNew ? [] : editingProduct.promoDetails || [],
      supplierId: formSupplierId,
      supplierName:
        formSupplierName ||
        supplierOptions.find((x) => x.id === formSupplierId)?.name_ar ||
        "",
      seasonId: formSeasonId,
      showInStore: formShowInStore,
      commissionType: formCommissionType,
      commissionValue: Number(formCommissionValue) || 0,
      reorderPoint: formIsCustomReorder
        ? Number(formReorderPoint)
        : Number(globalReorderLimit) || 0,
      isCustomReorderPoint: formIsCustomReorder,
      qty: finalQty,
      initialQty: finalInitialQty,
      reorderSalePercent: formIsReorderSaleActive
        ? Number(formReorderSalePercent)
        : 0,
      status: finalStatus,
      variants: formHasVariants ? formVariants : [],
      extraUnits: formHasExtraUnits ? formExtraUnits : [],
    };

    try {
      const saved = await persistCanvasProduct(productPayload, isNew, {
        mainImage: formMainImageFile,
        gallery: formSubImageFiles,
      });
      const merged = {
        ...productPayload,
        ...saved,
        name: lang === "ar" ? saved.nameAr || productPayload.nameAr : saved.nameEn || productPayload.nameEn,
        category:
          divisions.find((d) => d.id === productPayload.divisionId)?.nameEn ||
          saved.category ||
          "General",
        qty: finalQty,
        initialQty: finalInitialQty,
        status: finalStatus,
      };
      const exists = (products || []).some((p: any) => p.id === merged.id || (!isNew && p.id === productPayload.id));
      const updatedList = exists
        ? products.map((p: any) =>
            p.id === productPayload.id || p.id === merged.id ? { ...p, ...merged } : p,
          )
        : [...products, merged];
      setProducts(updatedList);
      setEditingProduct(null);
      setProductViewMode(false);
      void reloadProductsFromDb();
      triggerToast(
        lang === "ar"
          ? "تم حفظ بيانات الصنف بنجاح!"
          : "Product details saved successfully!",
      );
    } catch (err: any) {
      const detail =
        err?.body?.detail ||
        err?.message ||
        (lang === "ar" ? "فشل حفظ الصنف على الخادم" : "Failed to save product on server");
      triggerToast(typeof detail === "string" ? detail : JSON.stringify(detail));
      console.error(err);
    }
  };

  const handleAddNewPromoOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoOfferNo.trim() || !newPromoDiscount || newPromoDiscount <= 0) {
      triggerToast(
        lang === "ar"
          ? "الرجاء ملء رقم العرض وقيمة خصم صحيحة"
          : "Please fill offer no. and a valid discount",
      );
      return;
    }

    const currentCost = viewingProduct.costPrice || 0;
    const currentSell = viewingProduct.sellPrice || 0;
    const discount = Number(newPromoDiscount);
    const promoPrice = Math.max(0, currentSell - discount);

    const newOffer = {
      offerNo: newPromoOfferNo.trim(),
      currentCost: currentCost,
      discountValue: discount,
      promoSellPrice: promoPrice,
    };

    const updatedPromoDetails = [
      newOffer,
      ...(viewingProduct.promoDetails || []),
    ];

    const updatedProduct = {
      ...viewingProduct,
      promoPrice: promoPrice,
      promoDetails: updatedPromoDetails,
    };

    try {
      const saved = await persistCanvasProduct(updatedProduct, false);
      const merged = { ...updatedProduct, ...saved, promoDetails: updatedPromoDetails, promoPrice };
      const updatedList = products.map((p: any) =>
        p.id === viewingProduct.id || p.id === merged.id
          ? {
              ...p,
              ...merged,
              name: lang === "ar" ? merged.nameAr : merged.nameEn,
              category:
                divisions.find((d) => d.id === merged.divisionId)?.nameEn ||
                "General",
            }
          : p,
      );
      setProducts(updatedList);
      setViewingProduct(merged);
      setNewPromoOfferNo("");
      setNewPromoDiscount(0);
      triggerToast(
        lang === "ar"
          ? "تم تسجيل عرض الأوكازيون بنجاح للصنف!"
          : "New promo offer logged successfully for the item!",
      );
    } catch (err: any) {
      const detail =
        err?.body?.detail ||
        err?.message ||
        (lang === "ar" ? "فشل حفظ العرض على الخادم" : "Failed to save promo on server");
      triggerToast(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await removeCanvasProduct(productId);
      const updatedList = products.filter((p: any) => p.id !== productId);
      setProducts(updatedList);
      triggerToast(
        lang === "ar" ? "تم حذف الصنف بنجاح!" : "Product deleted successfully!",
      );
    } catch (err: any) {
      const detail =
        err?.body?.detail ||
        err?.message ||
        (lang === "ar" ? "فشل حذف الصنف" : "Failed to delete product");
      triggerToast(typeof detail === "string" ? detail : JSON.stringify(detail));
      console.error(err);
    }
  };

  const handleCancelStockDoc = async (t: any) => {
    if (
      !confirm(
        lang === "ar"
          ? "هل أنت متأكد من إلغاء هذا الإذن على الخادم؟"
          : "Are you sure you want to cancel this voucher on the server?",
      )
    ) {
      return;
    }
    try {
      await cancelCanvasStockDoc(t);
      setTransfers((prev) => prev.filter((tr) => tr.id !== t.id));
      setViewingTransfer((cur: any) => (cur?.id === t.id ? null : cur));
      triggerToast(
        lang === "ar" ? "تم إلغاء الإذن على الخادم" : "Voucher cancelled on server",
      );
    } catch (err: any) {
      const detail =
        err?.body?.detail ||
        err?.message ||
        (lang === "ar" ? "فشل إلغاء الإذن على الخادم" : "Failed to cancel voucher on server");
      triggerToast(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
  };

  const handleApproveStockDoc = async (t: any) => {
    try {
      const saved = await approveCanvasStockDoc(t);
      setTransfers((prev) => prev.map((tr) => (tr.id === saved.id ? saved : tr)));
      setViewingTransfer(null);
      triggerToast(
        lang === "ar" ? "تم اعتماد الإذن على الخادم" : "Voucher approved on server",
      );
    } catch (err: any) {
      const detail =
        err?.body?.detail ||
        err?.message ||
        (lang === "ar" ? "فشل اعتماد الإذن على الخادم" : "Failed to approve voucher on server");
      triggerToast(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
  };

  // Handlers for opening Add Modals
  const handleOpenAdd = (type: string) => {
    setEditingId(null);
    setModalNameAr("");
    setModalNameEn("");

    if (type === "group") {
      setSelectedColor("bg-blue-500");
    } else if (type === "brand") {
      setBrandCountry("");
    } else if (type === "item") {
      setItemDivisionId(divisions[0]?.id || "");
    } else if (type === "color") {
      setColorHex("#3b82f6");
    }

    setActiveModal(type);
  };

  // Handlers for opening Edit Modals
  const handleOpenEdit = (type: string, data: any) => {
    setEditingId(data.id);
    setModalNameAr(data.nameAr);
    setModalNameEn(data.nameEn);

    if (type === "group") {
      setSelectedColor(data.color || "bg-blue-500");
    } else if (type === "brand") {
      setBrandCountry(data.country || "");
    } else if (type === "item") {
      setItemDivisionId(data.divisionId || "DIV1");
    } else if (type === "color") {
      setColorHex(data.hex || "#000000");
    }

    setActiveModal(type);
  };

  // Generic Save Handler — API-backed for catalog masters
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModal || catalogSaving) return;

    const nameAr = modalNameAr.replace(/\\/g, "").trim();
    const formattedEn = modalNameEn.replace(/\\/g, "").trim() || nameAr;
    if (!nameAr) {
      triggerToast(lang === "ar" ? "الاسم بالعربية مطلوب" : "Arabic name is required");
      return;
    }

    const kind = activeModal as CanvasCatalogKind;
    const isNew = !editingId;
    const draft = {
      id: editingId || "",
      nameAr,
      nameEn: formattedEn,
      ...(kind === "group" ? { color: selectedColor } : {}),
      ...(kind === "brand" ? { country: brandCountry } : {}),
      ...(kind === "item" ? { divisionId: itemDivisionId } : {}),
      ...(kind === "color" ? { hex: colorHex } : {}),
    };

    const successMsg = (() => {
      if (lang === "ar") {
        if (kind === "division") return isNew ? "تم إضافة القسم الجديد بنجاح" : "تم تعديل القسم بنجاح";
        if (kind === "group") return isNew ? "تم إضافة المجموعة الجديدة بنجاح" : "تم تعديل المجموعة بنجاح";
        if (kind === "brand") return isNew ? "تم إضافة العلامة التجارية بنجاح" : "تم تعديل العلامة التجارية بنجاح";
        if (kind === "item") return isNew ? "تم إضافة البند الجديد بنجاح" : "تم تعديل البند بنجاح";
        if (kind === "size") return isNew ? "تم إضافة المقاس الجديد بنجاح" : "تم تعديل المقاس بنجاح";
        if (kind === "unit") return isNew ? "تم إضافة وحدة الصنف بنجاح" : "تم تعديل وحدة الصنف بنجاح";
        return isNew ? "تم إضافة اللون بنجاح" : "تم تعديل اللون بنجاح";
      }
      if (kind === "division") return isNew ? "New division added successfully" : "Division updated successfully";
      if (kind === "group") return isNew ? "New group added successfully" : "Group updated successfully";
      if (kind === "brand") return isNew ? "New brand added successfully" : "Brand updated successfully";
      if (kind === "item") return isNew ? "New item added successfully" : "Item updated successfully";
      if (kind === "size") return isNew ? "New size added successfully" : "Size updated successfully";
      if (kind === "unit") return isNew ? "New item unit added successfully" : "Item unit updated successfully";
      return isNew ? "New color added successfully" : "Color updated successfully";
    })();

    setCatalogSaving(true);
    try {
      const saved = await persistCanvasCatalogItem(kind, draft, isNew);
      if (kind === "division") {
        setDivisions(
          isNew
            ? [saved, ...divisions]
            : divisions.map((d) => (d.id === editingId ? saved : d)),
        );
      } else if (kind === "group") {
        setGroups(
          isNew
            ? [saved, ...groups]
            : groups.map((g) => (g.id === editingId ? saved : g)),
        );
      } else if (kind === "brand") {
        setBrands(
          isNew
            ? [saved, ...brands]
            : brands.map((b) => (b.id === editingId ? saved : b)),
        );
      } else if (kind === "item") {
        setItems(
          isNew
            ? [saved, ...items]
            : items.map((i) => (i.id === editingId ? saved : i)),
        );
      } else if (kind === "size") {
        setSizes(
          isNew
            ? [saved, ...sizes]
            : sizes.map((s) => (s.id === editingId ? saved : s)),
        );
      } else if (kind === "color") {
        setColors(
          isNew
            ? [saved, ...colors]
            : colors.map((c) => (c.id === editingId ? saved : c)),
        );
      } else if (kind === "unit") {
        setUnits(
          isNew
            ? [saved, ...units]
            : units.map((u) => (u.id === editingId ? saved : u)),
        );
      }
      setActiveModal(null);
      triggerToast(successMsg);
    } catch (err: unknown) {
      triggerToast(catalogSaveErrorMessage(err, lang));
      console.error(err);
    } finally {
      setCatalogSaving(false);
    }
  };

  // Delete Handlers — API-backed for catalog masters
  const handleDelete = async (type: string, id: string) => {
    if (
      !confirm(
        lang === "ar"
          ? "هل أنت متأكد من الحذف؟"
          : "Are you sure you want to delete this classification?",
      )
    )
      return;

    const kind = type as CanvasCatalogKind;
    try {
      await removeCanvasCatalogItem(kind, id);
      if (type === "division") {
        setDivisions(divisions.filter((d) => d.id !== id));
        triggerToast(
          lang === "ar" ? "تم حذف القسم بنجاح" : "Division removed successfully",
        );
      } else if (type === "group") {
        setGroups(groups.filter((g) => g.id !== id));
        triggerToast(
          lang === "ar" ? "تم حذف المجموعة بنجاح" : "Group removed successfully",
        );
      } else if (type === "brand") {
        setBrands(brands.filter((b) => b.id !== id));
        triggerToast(
          lang === "ar"
            ? "تم حذف العلامة التجارية بنجاح"
            : "Brand removed successfully",
        );
      } else if (type === "item") {
        setItems(items.filter((i) => i.id !== id));
        triggerToast(
          lang === "ar" ? "تم حذف البند بنجاح" : "Item removed successfully",
        );
      } else if (type === "size") {
        setSizes(sizes.filter((s) => s.id !== id));
        triggerToast(
          lang === "ar" ? "تم حذف المقاس بنجاح" : "Size removed successfully",
        );
      } else if (type === "color") {
        setColors(colors.filter((c) => c.id !== id));
        triggerToast(
          lang === "ar" ? "تم حذف اللون بنجاح" : "Color removed successfully",
        );
      } else if (type === "unit") {
        setUnits(units.filter((u) => u.id !== id));
        triggerToast(
          lang === "ar"
            ? "تم حذف وحدة الصنف بنجاح"
            : "Item unit removed successfully",
        );
      }
    } catch (err: unknown) {
      triggerToast(catalogSaveErrorMessage(err, lang));
      console.error(err);
    }
  };

  const filteredDivisions = divisions.filter((d) => {
    const term = searchDivision.toLowerCase().trim();
    if (!term) return true;
    return (
      d.nameAr.toLowerCase().includes(term) ||
      d.nameEn.toLowerCase().includes(term) ||
      d.id.toLowerCase().includes(term)
    );
  });

  const filteredGroups = groups.filter((g) => {
    const term = searchGroup.toLowerCase().trim();
    if (!term) return true;
    return (
      g.nameAr.toLowerCase().includes(term) ||
      g.nameEn.toLowerCase().includes(term) ||
      g.id.toLowerCase().includes(term)
    );
  });

  const filteredBrands = brands.filter((b) => {
    const term = searchBrand.toLowerCase().trim();
    if (!term) return true;
    return (
      b.nameAr.toLowerCase().includes(term) ||
      b.nameEn.toLowerCase().includes(term) ||
      b.id.toLowerCase().includes(term) ||
      b.country.toLowerCase().includes(term)
    );
  });

  const filteredItems = items.filter((i) => {
    const term = searchItem.toLowerCase().trim();
    if (!term) return true;
    const parentDiv = divisions.find((d) => d.id === i.divisionId);
    const parentLabel = parentDiv
      ? lang === "ar"
        ? parentDiv.nameAr
        : parentDiv.nameEn
      : "";
    return (
      i.nameAr.toLowerCase().includes(term) ||
      i.nameEn.toLowerCase().includes(term) ||
      i.id.toLowerCase().includes(term) ||
      parentLabel.toLowerCase().includes(term)
    );
  });

  const filteredSizes = sizes.filter((s) => {
    const term = searchSize.toLowerCase().trim();
    if (!term) return true;
    return (
      s.nameAr.toLowerCase().includes(term) ||
      s.nameEn.toLowerCase().includes(term) ||
      s.id.toLowerCase().includes(term)
    );
  });

  const filteredColors = colors.filter((c) => {
    const term = searchColor.toLowerCase().trim();
    if (!term) return true;
    return (
      c.nameAr.toLowerCase().includes(term) ||
      c.nameEn.toLowerCase().includes(term) ||
      c.id.toLowerCase().includes(term) ||
      c.hex.toLowerCase().includes(term)
    );
  });

  const filteredUnits = units.filter((u) => {
    const term = searchUnit.toLowerCase().trim();
    if (!term) return true;
    return (
      u.nameAr.toLowerCase().includes(term) ||
      u.nameEn.toLowerCase().includes(term) ||
      u.id.toLowerCase().includes(term)
    );
  });

  if (activeSubTab === "composite-items") {
    return <CompositeItemsTab lang={lang} products={products} compositeItems={compositeItems} setCompositeItems={setCompositeItems} groups={groups} />;
  }

  if (activeSubTab === "bundled-items") {
    return <BundledItemsTab lang={lang} products={products} bundledItems={bundledItems} setBundledItems={setBundledItems} groups={groups} />;
  }

  if (activeSubTab === "barcode-printing") {
    return <BarcodePrintingTab lang={lang} products={products} selectedBranches={selectedBranches} />;
  }

  if (activeSubTab === "price-modification") {
    return <PriceModificationTab lang={lang} products={products} setActiveSubTab={setActiveSubTab} />;
  }

  if (activeSubTab === "product-offers") {
    return (
      <ProductOffersTab
        lang={lang}
        products={products}
        setActiveSubTab={setActiveSubTab}
        triggerToast={triggerToast}
      />
    );
  }

  if (activeSubTab === "inventory-check") {
    return <InventoryCheckTab lang={lang} products={products} />;
  }
  
  if (activeSubTab === "product-reports-shortcut") {
    return <ProductReportsTab lang={lang} products={products} groups={groups} />;
  }
  
  if (
    activeSubTab === "products-list" ||
    activeSubTab === "item-transfer" ||
    activeSubTab === "item-issue" ||
    activeSubTab === "item-addition" ||
    activeSubTab === "item-destruction"
  ) {
    const isTransferMode = activeSubTab === "item-transfer";
    const isIssueMode = activeSubTab === "item-issue";
    const isAdditionMode = activeSubTab === "item-addition";
    const isDestructionMode = activeSubTab === "item-destruction";

    // Filtered transfers computation
    const filteredTransfers = transfers.filter((t) => {
      // 0. Filter by active subtab type
      const modeType = t.type || "item-transfer"; // fallback for legacy data
      if (modeType !== activeSubTab) return false;

      // 1. General query search
      const q = transferSearchQuery.toLowerCase().trim();
      if (q) {
        const matchesGeneral =
          t.id.toLowerCase().includes(q) ||
          String(t.code || "").toLowerCase().includes(q) ||
          t.fromBranch.toLowerCase().includes(q) ||
          t.toBranch.toLowerCase().includes(q) ||
          t.username.toLowerCase().includes(q) ||
          (t.notes || "").toLowerCase().includes(q);
        if (!matchesGeneral) return false;
      }

      // 2. Advanced filters
      if (
        advTrfId &&
        !t.id.toLowerCase().includes(advTrfId.toLowerCase()) &&
        !String(t.code || "").toLowerCase().includes(advTrfId.toLowerCase())
      )
        return false;
      if (
        advTrfFromBranch &&
        advTrfFromBranch !== "ALL" &&
        t.fromBranch !== advTrfFromBranch
      )
        return false;
      if (
        advTrfToBranch &&
        advTrfToBranch !== "ALL" &&
        t.toBranch !== advTrfToBranch
      )
        return false;
      if (advTrfStatus && advTrfStatus !== "ALL" && t.status !== advTrfStatus)
        return false;
      if (
        advTrfUsername &&
        !t.username.toLowerCase().includes(advTrfUsername.toLowerCase())
      )
        return false;

      return true;
    });

    const totalTrfPages =
      Math.ceil(filteredTransfers.length / trfPageSize) || 1;
    const activeTrfPage = Math.min(trfPage || 1, totalTrfPages);
    const paginatedTransfers = filteredTransfers.slice(
      (activeTrfPage - 1) * trfPageSize,
      activeTrfPage * trfPageSize,
    );

    // Selected product inside the transfer modal to view stock/balance
    const selectedProductObj = richProducts.find(
      (p: any) => p.id === tfSelectedProductId,
    );

    // Add item to transfer list handler
    const handleAddItemToTransfer = () => {
      if (!tfSelectedProductId) {
        triggerToast(
          lang === "ar"
            ? "يرجى اختيار صنف أولاً!"
            : "Please select an item first!",
        );
        return;
      }
      const prod = richProducts.find((p: any) => p.id === tfSelectedProductId);
      if (!prod) return;

      if (tfItems.some((item: any) => item.id === prod.id)) {
        triggerToast(
          lang === "ar"
            ? isAdditionMode
              ? "هذا الصنف مضاف بالفعل للإضافة!"
              : isIssueMode
                ? "هذا الصنف مضاف بالفعل للصرف!"
              : isDestructionMode
                ? "هذا الصنف مضاف بالفعل للاهلاك!"
                : "هذا الصنف مضاف بالفعل للتحويل!"
            : "This item is already added!",
        );
        return;
      }

      const qtyNum = typeof tfItemQty === "number" ? tfItemQty : Number(tfItemQty);
      if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
        triggerToast(
          lang === "ar"
            ? "يرجى إدخال كمية صحيحة!"
            : "Please enter a valid quantity!",
        );
        return;
      }

      const newItem = {
        id: prod.id,
        code: prod.code,
        barcode: prod.barcode,
        nameAr: prod.nameAr,
        nameEn: prod.nameEn,
        quantity: qtyNum,
        buyPrice: prod.costPrice || 250,
        currentStock: prod.qty !== undefined ? prod.qty : 10,
      };

      setTfItems([...tfItems, newItem]);
      setTfSelectedProductId("");
      setTfProductSearchQuery("");
      setTfItemQty("");
      setTimeout(() => {
        tfProductSearchInputRef.current?.focus();
      }, 50);
      triggerToast(
        lang === "ar"
          ? isAdditionMode
            ? "تم إضافة الصنف للإضافة بنجاح!"
            : isIssueMode
              ? "تم إضافة الصنف للصرف بنجاح!"
            : isDestructionMode
              ? "تم إضافة الصنف للاهلاك بنجاح!"
              : "تم إضافة الصنف للتحويل بنجاح!"
          : "Item added!",
      );
    };

    // Print transfer order helper
    const printTransferOrder = (order: any, type: "a4" | "a5" | "thermal") => {
      // Create a hidden iframe
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document || iframe.contentDocument;
      if (!doc) return;

      const isAr = lang === "ar";

      // Total quantity and values
      const totalQty = order.items.reduce(
        (sum: number, i: any) => sum + i.quantity,
        0,
      );
      const totalVal = order.items.reduce(
        (sum: number, i: any) => sum + i.quantity * i.buyPrice,
        0,
      );

      let columnsHtml = "";
      let itemsRowsHtml = "";

      if (type === "thermal") {
        // Thermal prints only: Barcode + Qty + Item Name
        columnsHtml = `
          <th style="padding: 6px; text-align: right; border-bottom: 2px solid #000;">${isAr ? "الصنف" : "Item"}</th>
          <th style="padding: 6px; text-align: center; border-bottom: 2px solid #000;">${isAr ? "الكمية" : "Qty"}</th>
          <th style="padding: 6px; text-align: left; border-bottom: 2px solid #000;">${isAr ? "الباركود" : "Barcode"}</th>
        `;
        itemsRowsHtml = order.items
          .map(
            (item: any) => `
          <tr style="border-bottom: 1px dashed #ccc;">
            <td style="padding: 6px 4px; text-align: right; font-weight: bold; font-size: 13px;">${item.nameAr || item.nameEn}</td>
            <td style="padding: 6px 4px; text-align: center; font-weight: bold; font-size: 13px;">${item.quantity}</td>
            <td style="padding: 6px 4px; text-align: left; font-family: monospace; font-size: 11px;">${item.barcode || "-"}</td>
          </tr>
        `,
          )
          .join("");
      } else {
        // A4/A5 prints show all columns: Item Name, Code, Barcode, Qty, Cost Price, Subtotal
        columnsHtml = `
          <th style="padding: 10px; text-align: right; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? "اسم الصنف" : "Item Name"}</th>
          <th style="padding: 10px; text-align: center; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? "الكود" : "Code"}</th>
          <th style="padding: 10px; text-align: center; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? "الباركود" : "Barcode"}</th>
          <th style="padding: 10px; text-align: center; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? "الكمية" : "Qty"}</th>
          <th style="padding: 10px; text-align: center; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? "سعر الشراء" : "Cost"}</th>
          <th style="padding: 10px; text-align: left; border-bottom: 2px solid #334155; background: #f8fafc;">${isAr ? "إجمالي القيمة" : "Total"}</th>
        `;
        itemsRowsHtml = order.items
          .map(
            (item: any) => `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 10px; text-align: right; font-weight: bold; color: #0f172a;">${item.nameAr || item.nameEn}</td>
            <td style="padding: 10px; text-align: center; font-family: monospace; color: #475569;">${item.code || "-"}</td>
            <td style="padding: 10px; text-align: center; font-family: monospace; color: #64748b;">${item.barcode || "-"}</td>
            <td style="padding: 10px; text-align: center; font-weight: bold; color: #0f172a;">${item.quantity}</td>
            <td style="padding: 10px; text-align: center; font-family: monospace; color: #475569;">${item.buyPrice} ${isAr ? "ج.م" : "EGP"}</td>
            <td style="padding: 10px; text-align: left; font-family: monospace; font-weight: bold; color: #15803d;">${(item.quantity * item.buyPrice).toLocaleString()} ${isAr ? "ج.م" : "EGP"}</td>
          </tr>
        `,
          )
          .join("");
      }

      const printHtml = `
        <!DOCTYPE html>
        <html lang="${isAr ? "ar" : "en"}" dir="${isAr ? "rtl" : "ltr"}">
        <head>
          <meta charset="utf-8">
          <title>${isAr ? (isAdditionMode ? "إذن إضافة أصناف" : isIssueMode ? "إذن صرف أصناف" : isDestructionMode ? "إذن اهلاك أصناف" : "إذن تحويل أصناف") : isAdditionMode ? "Addition Voucher" : isIssueMode ? "Issue Voucher" : isDestructionMode ? "Destruction Voucher" : "Transfer Permit"}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&family=Inter:wght@400;700&display=swap');
            body {
              font-family: ${isAr ? "'Cairo', sans-serif" : "'Inter', sans-serif"};
              color: #333;
              margin: 0;
              padding: ${type === "thermal" ? "10px" : "40px"};
              font-size: ${type === "thermal" ? "12px" : "14px"};
              line-height: 1.4;
              background: #fff;
            }
            .header {
              text-align: center;
              margin-bottom: 20px;
              border-bottom: ${type === "thermal" ? "2px dashed #000" : "2px solid #ea580c"};
              padding-bottom: 10px;
            }
            .title {
              font-size: ${type === "thermal" ? "16px" : "22px"};
              font-weight: 900;
              margin: 5px 0;
              color: ${type === "thermal" ? "#000" : "#c2410c"};
            }
            .meta-grid {
              display: grid;
              grid-template-columns: ${type === "thermal" ? "1fr" : "1fr 1fr"};
              gap: 10px;
              margin-bottom: 20px;
              background: ${type === "thermal" ? "transparent" : "#f8fafc"};
              padding: ${type === "thermal" ? "0" : "15px"};
              border-radius: ${type === "thermal" ? "0" : "10px"};
              border: ${type === "thermal" ? "none" : "1px solid #e2e8f0"};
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
              background: ${type === "thermal" ? "transparent" : "#f8fafc"};
              border-top: ${type === "thermal" ? "2px dashed #000" : "1px solid #e2e8f0"};
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              font-size: ${type === "thermal" ? "13px" : "16px"};
              font-weight: bold;
              margin-top: 5px;
            }
            .footer-sigs {
              margin-top: 40px;
              display: flex;
              justify-content: space-between;
              font-weight: bold;
              color: #475569;
            }
            @media print {
              body { padding: 0; }
              @page {
                size: ${type === "a4" ? "A4" : type === "a5" ? "A5" : "80mm auto"};
                margin: ${type === "thermal" ? "0" : "15mm"};
              }
            }
          </style>
        </head>
        <body onload="window.print(); setTimeout(() => { if (window.parent && window.parent.document && window.frameElement) { window.parent.document.body.removeChild(window.frameElement); } }, 1000);">
          <div class="header">
            <div class="title">${isAr ? (isAdditionMode ? "إذن إضافة" : isIssueMode ? "إذن صرف" : isDestructionMode ? "إذن اهلاك" : "إذن تحويل بين الفروع") : isAdditionMode ? "Item Addition Voucher" : isIssueMode ? "Item Issue Voucher" : isDestructionMode ? "Destruction Voucher" : "Stock Transfer Permit"}</div>
            <div style="font-weight: bold; font-size: ${type === "thermal" ? "12px" : "14px"}; margin-top: 5px;">
              ${isAr ? `رقم الإذن: ${order.id}` : `Permit ID: ${order.id}`}
            </div>
          </div>

          <div class="meta-grid">
            <div class="meta-item">
              <span class="meta-label">${isAr ? (isAdditionMode ? "من حساب:" : isIssueMode ? "الفرع / المخزن:" : isDestructionMode ? "الفرع / المخزن:" : "من فرع (المُرسل):") : isAdditionMode ? "From Account:" : isIssueMode ? "Branch / Warehouse:" : isDestructionMode ? "Branch / Warehouse:" : "From Branch:"}</span>
              <span class="meta-value">${order.fromBranch}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">${isAr ? (isAdditionMode ? "الفرع / المخزن:" : isIssueMode ? "إلى حساب:" : isDestructionMode ? "إلى حساب:" : "إلى فرع (المُستقبِل):") : isAdditionMode ? "Branch / Store:" : isIssueMode ? "To Account:" : isDestructionMode ? "To Account:" : "To Branch:"}</span>
              <span class="meta-value">${order.toBranch}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">${isAr ? "التاريخ:" : "Date:"}</span>
              <span class="meta-value">${order.date}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">${isAr ? "مُعد الإذن:" : "Prepared By:"}</span>
              <span class="meta-value">${order.username}</span>
            </div>
            ${
              order.notes
                ? `
            <div class="meta-item" style="grid-column: ${type === "thermal" ? "1" : "1 / span 2"};">
              <span class="meta-label">${isAr ? (isDestructionMode ? "سبب الاهلاك:" : "ملاحظات التحويل:") : (isDestructionMode ? "Destruction Reason:" : "Notes:")}</span>
              <span class="meta-value">${order.notes}</span>
            </div>
            `
                : ""
            }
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
              <span>${isAr ? "إجمالي الكمية:" : "Total Qty:"}</span>
              <span>${totalQty} ${isAr ? "قطعة" : "pcs"}</span>
            </div>
            ${
              type !== "thermal"
                ? `
            <div class="total-row" style="color: #15803d;">
              <span>${isAr ? "إجمالي القيمة:" : "Total Value:"}</span>
              <span>${totalVal.toLocaleString()} ${isAr ? "ج.م" : "EGP"}</span>
            </div>
            `
                : ""
            }
          </div>

          ${
            type !== "thermal"
              ? `
          <div class="footer-sigs">
            <div>${isAr ? "توقيع أمين المخزن المُرسل: _________________" : "Sender Signature: _________________"}</div>
            <div>${isAr ? "توقيع أمين المخزن المُستقبل: _________________" : "Receiver Signature: _________________"}</div>
          </div>
          `
              : `
          <div style="text-align: center; margin-top: 15px; font-weight: bold; font-size: 10px; border-top: 1px dashed #000; padding-top: 8px;">
            ${isAr ? "تمت الطباعة بنجاح - برنامج إدارة المخازن" : "Printed Successfully - Inventory System"}
          </div>
          `
          }
        </body>
        </html>
      `;

      doc.open();
      doc.write(printHtml);
      doc.close();
    };

    // Save transfer order core function — API create (no localStorage fake-save)
    const saveTransferOrderAndGetObj = async (): Promise<any | null> => {
      if (tfItems.length === 0) {
        triggerToast(
          lang === "ar"
            ? isAdditionMode
              ? "يجب إضافة صنف واحد على الأقل لإتمام الإضافة!"
              : isIssueMode
                ? "يجب إضافة صنف واحد على الأقل لإتمام الصرف!"
              : isDestructionMode
                ? "يجب إضافة صنف واحد على الأقل لإتمام الاهلاك!"
                : "يجب إضافة صنف واحد على الأقل لإتمام التحويل!"
            : "Please add at least one item!",
        );
        return null;
      }
      if (tfFromBranch === tfToBranch) {
        triggerToast(
          lang === "ar"
            ? isAdditionMode
              ? "عفواً، الوجهة والمصدر متطابقان!"
              : isIssueMode
                ? "عفواً، الوجهة والمصدر متطابقان!"
              : isDestructionMode
                ? "عفواً، الوجهة والمصدر متطابقان!"
                : "عفواً، لا يمكن التحويل لنفس الفرع!"
            : "Source and destination cannot be the same!",
        );
        return null;
      }

      if (isDestructionMode && !tfNotes.trim()) {
        triggerToast(
          lang === "ar"
            ? "يجب إدخال سبب الإهلاك!"
            : "Please enter the reason for destruction!",
        );
        return null;
      }

      if (transferFormEditingId) {
        triggerToast(
          lang === "ar"
            ? "تعديل الأذون المحفوظة على الخادم غير مدعوم من هذه الشاشة — أنشئ إذناً جديداً"
            : "Editing server vouchers is not supported here — create a new document instead",
        );
        return null;
      }

      const draft = {
        id: "",
        type: activeSubTab,
        fromBranch: tfFromBranch,
        toBranch: tfToBranch,
        date: tfDate,
        username: tfUsername,
        status: tfStatus,
        notes: tfNotes,
        items: tfItems,
      };

      try {
        let savedOrder = await persistCanvasStockDoc(draft, products || []);
        if (tfStatus === "approved") {
          try {
            savedOrder = await approveCanvasStockDoc(savedOrder);
          } catch (approveErr) {
            console.error(approveErr);
            triggerToast(
              lang === "ar"
                ? "تم الحفظ كمسودة — تعذر الاعتماد تلقائياً"
                : "Saved as draft — automatic approval failed",
            );
          }
        }
        setTransfers([savedOrder, ...transfers]);
        setTransferFormOpen(false);
        triggerToast(
          lang === "ar"
            ? isAdditionMode
              ? "تم تسجيل إذن الإضافة الجديد بنجاح!"
              : isIssueMode
                ? "تم تسجيل إذن الصرف الجديد بنجاح!"
              : isDestructionMode
                ? "تم تسجيل إذن الاهلاك الجديد بنجاح!"
                : "تم تسجيل إذن التحويل الجديد بنجاح!"
            : "New transfer order created successfully!",
        );
        return savedOrder;
      } catch (err: any) {
        const detail =
          err?.body?.detail ||
          err?.message ||
          (lang === "ar" ? "فشل حفظ الإذن على الخادم" : "Failed to save voucher on server");
        triggerToast(typeof detail === "string" ? detail : JSON.stringify(detail));
        console.error(err);
        return null;
      }
    };

    // Save transfer order handler
    const handleSaveTransferOrder = async (e: React.FormEvent) => {
      e.preventDefault();
      await saveTransferOrderAndGetObj();
    };

    // Save & Print handler
    const handleSaveAndPrintTransferOrder = async (e: React.MouseEvent) => {
      e.preventDefault();
      const order = await saveTransferOrderAndGetObj();
      if (order) {
        printTransferOrder(order, tfPrintType);
      }
    };

    const isProductsRegistry =
      !isTransferMode && !isIssueMode && !isAdditionMode && !isDestructionMode;

    return (
      <div
        className={cn(
          "space-y-5 font-sans",
          lang === "ar" && "rtl font-[Cairo] text-right",
        )}
      >
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-5 left-5 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl z-[200] animate-bounce flex items-center gap-2 text-xs font-bold font-sans">
            <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Page Header — screenshot parity h-[76px] card */}
        <div className="bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] -mx-[8px]">
          <div className="flex items-center justify-between h-full gap-4">
            <div className="space-y-0.5 overflow-hidden">
              <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate">
                <Package className="w-5 h-5 text-[#FF6900] shrink-0" />
                <span className="truncate">
                  {isTransferMode
                    ? lang === "ar"
                      ? "تحويل الاصناف بين الفروع"
                      : "Item Transfers Between Branches"
                    : isIssueMode
                      ? lang === "ar"
                        ? "اذون صرف"
                        : "Item Issue Vouchers"
                    : isDestructionMode
                      ? lang === "ar"
                        ? "اذون اهلاك"
                        : "Item Destruction Vouchers"
                      : isAdditionMode
                        ? lang === "ar"
                          ? "اذون اضافه"
                          : "Item Addition Vouchers"
                        : lang === "ar"
                          ? "سجل المنتجات والأصناف"
                          : "Products & Apparel Inventory"}
                </span>
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-500 truncate">
                {isTransferMode
                  ? lang === "ar"
                    ? "تحويل ومناقلة الأصناف بين الفروع والمخازن"
                    : "Transfer items between branches and warehouses"
                  : isIssueMode
                    ? lang === "ar"
                      ? "تسجيل أذونات صرف الأصناف والمواد"
                      : "Record item and material issue vouchers"
                    : isDestructionMode
                      ? lang === "ar"
                        ? "تسجيل اهلاك الاصناف واسباب الاهلاك وخصمها من الارصده"
                        : "Log item destructions, reasons, and deduct them from stock."
                      : isAdditionMode
                        ? lang === "ar"
                          ? "تسجيل أذونات إضافة الأصناف إلى المخازن"
                          : "Record item addition vouchers to stores"
                        : lang === "ar"
                          ? "قم بانشاء الاصناف وتحديد مجموعاتها واضافه الوان ومقاسات"
                          : "Create items, specify their groups, and add colors and sizes."}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isProductsRegistry && (
                <div
                  className="hidden sm:flex flex-col items-center justify-center min-w-[72px] h-[32px] px-3 rounded-[5px] border border-orange-300 bg-orange-50 text-[#FF6900] leading-tight"
                  title={lang === "ar" ? "عدد المنتجات من قاعدة البيانات" : "Product count from database"}
                >
                  <span className="text-sm font-black tabular-nums">{richProducts.length}</span>
                  <span className="text-[9px] font-bold uppercase tracking-wide">
                    {lang === "ar" ? "منتج" : "products"}
                  </span>
                </div>
              )}
              <button
                onClick={() => {
                  if (isTransferMode || isIssueMode || isAdditionMode || isDestructionMode) {
                    setTransferFormEditingId(null);
                    const fromDefault = branchesList[0] || "";
                    const toDefault =
                      branchesList.find((b) => b !== fromDefault) ||
                      accountsList.find((b) => b !== fromDefault) ||
                      fromDefault;
                    setTfFromBranch(fromDefault);
                    setTfToBranch(isDestructionMode ? fromDefault : toDefault);
                    setTfDate(new Date().toISOString().split("T")[0]);
                    setTfUsername(preparedByName || (lang === "ar" ? "هاني دياب" : "Hani Diab"));
                    setTfStatus("pending");
                    setTfNotes("");
                    setTfItems([]);
                    setTfSelectedProductId("");
                    setTfItemQty("");
                    setTransferFormOpen(true);
                  } else {
                    openAddProductModal();
                  }
                }}
                className="px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[5px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[32px] shrink-0"
                title={
                  isTransferMode
                    ? lang === "ar" ? "إنشاء إذن تحويل جديد" : "Create Transfer Order"
                    : isIssueMode
                      ? lang === "ar" ? "إنشاء إذن صرف جديد" : "Create Issue Voucher"
                      : isDestructionMode
                        ? lang === "ar" ? "إنشاء إذن اهلاك جديد" : "Create Destruction Voucher"
                        : isAdditionMode
                          ? lang === "ar" ? "إنشاء إذن اضافه جديد" : "Create Addition Voucher"
                          : lang === "ar" ? "إنشاء صنف جديد" : "Create Product"
                }
              >
                <Plus size={16} />
                <span className="text-[11px] whitespace-nowrap font-black hidden sm:inline-block">
                  {isTransferMode
                    ? lang === "ar" ? "إنشاء إذن تحويل جديد" : "Create Transfer Order"
                    : isIssueMode
                      ? lang === "ar" ? "إنشاء إذن صرف جديد" : "Create Issue Voucher"
                      : isDestructionMode
                        ? lang === "ar" ? "إنشاء إذن اهلاك جديد" : "Create Destruction Voucher"
                        : isAdditionMode
                          ? lang === "ar" ? "إنشاء إذن اضافه جديد" : "Create Addition Voucher"
                          : lang === "ar" ? "إنشاء صنف جديد" : "Create Product"}
                </span>
              </button>
            </div>
          </div>
        </div>

        {isTransferMode || isIssueMode || isAdditionMode || isDestructionMode ? (
          <div className="space-y-6">
            {/* VIEW 1: DESKTOP/RESPONSIVE CONTAINER */}
            <div className="bg-white border border-slate-200 rounded-[12px] overflow-visible shadow-sm relative">
              {/* Toolbar bar */}
              <div className="p-3.5 border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 w-full">
                
                {/* Right Actions (First in DOM so it goes to the Right in RTL) */}
                <div className="flex items-center gap-2">
                  {/* Columns Customizer Gear dropdown (FAR RIGHT) */}
                  <div className="relative">
                    <button
                      onClick={() => {
                        setTempTrfVisibleColumns({ ...trfVisibleColumns });
                        setTrfColumnSettingsOpen(!trfColumnSettingsOpen);
                      }}
                      className="w-[36px] h-[36px] flex items-center justify-center text-[#f06424] bg-white border border-slate-200 hover:border-orange-400 rounded-lg hover:shadow-xs transition cursor-pointer"
                      title={lang === "ar" ? "تخصيص الأعمدة" : "Columns"}
                    >
                      <Settings size={15} className="!text-[#f06424] shrink-0" stroke="currentColor" />
                    </button>
                    {trfColumnSettingsOpen && (
                      <div className="absolute right-0 rtl:right-0 rtl:left-auto mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 p-3.5 text-xs text-left rtl:text-right">
                        <div className="pb-2 border-b border-slate-100 mb-2.5 flex justify-between items-center rtl:flex-row-reverse">
                          <h4 className="font-extrabold text-slate-800 text-[12px]">
                            {lang === "ar"
                              ? isAdditionMode
                                ? "أعمدة جدول أذونات الإضافة"
                                : isIssueMode
                                  ? "أعمدة جدول أذونات الصرف"
                                : isDestructionMode
                                  ? "أعمدة جدول أذونات الاهلاك"
                                  : "أعمدة جدول أذونات التحويل"
                              : isAdditionMode
                                ? "Addition Columns"
                                : isIssueMode
                                  ? "Issue Columns"
                                : isDestructionMode
                                  ? "Destruction Columns"
                                  : "Transfer Columns"}
                          </h4>
                          <button
                            onClick={() => setTrfColumnSettingsOpen(false)}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            <X size={12} />
                          </button>
                        </div>
                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                          {Object.entries({
                            id: { en: "Permit No.", ar: "رقم الإذن" },
                            fromBranch: {
                              en: isAdditionMode
                                ? "From Account"
                                : isIssueMode
                                  ? "Branch / Warehouse"
                                : isDestructionMode
                                  ? "Branch / Warehouse"
                                  : "From Branch",
                              ar: isAdditionMode
                                ? "من حساب"
                                : isIssueMode
                                  ? "الفرع / المخزن"
                                : isDestructionMode
                                  ? "الفرع / المخزن"
                                  : "من فرع",
                            },
                            toBranch: {
                              en: isAdditionMode
                                ? "Branch / Store"
                                : isIssueMode
                                  ? "To Account"
                                : isDestructionMode
                                  ? "To Account"
                                  : "To Branch",
                              ar: isAdditionMode
                                ? "الفرع / المخزن"
                                : isIssueMode
                                  ? "إلى حساب"
                                : isDestructionMode
                                  ? "إلى حساب"
                                  : "إلى فرع",
                            },
                            totalQty: { en: "Total Qty", ar: "عدد القطع" },
                            status: {
                              en: isAdditionMode
                                ? "Addition Status"
                                : isIssueMode
                                  ? "Issue Status"
                                : isDestructionMode
                                  ? "Destruction Status"
                                  : "Transfer Status",
                              ar: isAdditionMode
                                ? "حالة الإضافة"
                                : isIssueMode
                                  ? "حالة الصرف"
                                : isDestructionMode
                                  ? "حالة الاهلاك"
                                  : "حالة التحويل",
                            },
                            username: { en: "Username", ar: "اسم المستخدم" },
                            notes: {
                              en: isDestructionMode
                                ? "Destruction Reason"
                                : "Notes",
                              ar: isDestructionMode
                                ? "سبب الاهلاك"
                                : "ملاحظات",
                            },
                          }).map(([key, value]) => (
                            <label
                              key={key}
                              className="flex items-center gap-2 hover:bg-slate-50 p-1.5 rounded-lg cursor-pointer select-none rtl:flex-row-reverse"
                            >
                              <input
                                type="checkbox"
                                checked={tempTrfVisibleColumns[key] ?? false}
                                onChange={(e) =>
                                  setTempTrfVisibleColumns({
                                    ...tempTrfVisibleColumns,
                                    [key]: e.target.checked,
                                  })
                                }
                                className="accent-orange-500 rounded text-white cursor-pointer"
                              />
                              <span className="text-slate-700 font-bold">
                                {lang === "ar" ? value.ar : value.en}
                              </span>
                            </label>
                          ))}
                        </div>
                        <div className="flex gap-2 pt-3 mt-3 border-t border-slate-100">
                          <button
                            onClick={() => setTrfColumnSettingsOpen(false)}
                            className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-bold text-center cursor-pointer"
                          >
                            {lang === "ar" ? "إلغاء" : "Cancel"}
                          </button>
                          <button
                            onClick={() => {
                              setTrfVisibleColumns({
                                ...tempTrfVisibleColumns,
                              });
                              setTrfColumnSettingsOpen(false);
                              triggerToast(
                                lang === "ar"
                                  ? "تم تطبيق تفضيلات الأعمدة"
                                  : "Columns view applied!",
                              );
                            }}
                            className="flex-1 py-1.5 bg-orange-500 hover:bg-orange-650 text-white rounded-lg text-[10px] font-bold text-center cursor-pointer"
                          >
                            {lang === "ar" ? "تطبيق" : "Apply"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Download/Export — between Settings and Cards (matches Products Registry) */}
                  <ExportDataButton
                    lang={lang}
                    onToast={triggerToast}
                    hideText={true}
                    onCopy={() =>
                      triggerToast(
                        lang === "ar"
                          ? "تم نسخ البيانات إلى الحافظة"
                          : "Data copied to clipboard!",
                      )
                    }
                    onPrint={() =>
                      triggerToast(
                        lang === "ar"
                          ? "تم فتح خيارات الطباعة للجدول"
                          : "Print dialog opened!",
                      )
                    }
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "8px",
                    }}
                  />

                  {/* Table/Cards Mode Toggle (SECOND ON THE RIGHT) */}
                  <button
                    onClick={() =>
                      setTrfViewMode(
                        trfViewMode === "table" ? "kanban" : "table"
                      )
                    }
                    className="h-[36px] px-3 flex items-center justify-center gap-1.5 bg-white border border-slate-200 rounded-lg hover:border-orange-400 hover:shadow-xs transition cursor-pointer select-none font-black text-[11px] text-slate-700"
                    title={lang === "ar" ? "تبديل العرض" : "Toggle View"}
                  >
                    {trfViewMode === "table" ? (
                      <>
                        <Grid size={14} className="!text-[#f06424] shrink-0" stroke="currentColor" />
                        <span className="text-slate-700">{lang === "ar" ? "بطاقات" : "Cards"}</span>
                      </>
                    ) : (
                      <>
                        <List size={14} className="!text-[#f06424] shrink-0" stroke="currentColor" />
                        <span className="text-slate-700">{lang === "ar" ? "جدول" : "Table"}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Left side (Second in DOM so it goes to the Left in RTL) */}
                <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md justify-end">
                  <button
                    onClick={() =>
                      setIsTrfColumnFiltersOpen(!isTrfColumnFiltersOpen)
                    }
                    className={cn(
                      "w-[36px] h-[36px] flex items-center justify-center rounded-lg border transition cursor-pointer select-none",
                      isTrfColumnFiltersOpen
                        ? "bg-[#0a1945] text-white border-[#0a1945]"
                        : "bg-white text-orange-500 border-slate-200 hover:border-orange-400"
                    )}
                    title={lang === "ar" ? "بحث متقدم" : "Advanced Search"}
                  >
                    <Filter size={15} />
                  </button>
                  <div className="relative flex-1 flex items-center max-w-[300px]">
                    <Search
                      size={14}
                      className="absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={transferSearchQuery}
                      onChange={(e) => {
                        setTransferSearchQuery(e.target.value);
                        setTrfPage(1);
                      }}
                      placeholder={
                        lang === "ar"
                          ? isTransferMode
                            ? "البحث برقم الإذن، الفرع، المستخدم..."
                            : "البحث بالاسم، الكود، الباركود..."
                          : isTransferMode
                            ? "Search by permit no, branch, user..."
                            : "Search by name, SKU..."
                      }
                      className="w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-slate-200 rounded-xl outline-none focus:border-orange-400 transition h-[36px]"
                    />
                    {transferSearchQuery && (
                      <button
                        onClick={() => {
                          setTransferSearchQuery("");
                          setTrfPage(1);
                        }}
                        className="absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-orange-500 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
        {/* Dynamic Display (Table or Cards) */}
              {trfViewMode === "table" ? (
                <>
                  {/* Table View: Hidden on mobile and tablet (below lg), shown on desktop (lg and up) */}
                  <div className="hidden lg:block overflow-x-auto max-h-[520px] overflow-y-auto relative border border-slate-200 rounded-b-2xl shadow-xs bg-white">
                    <table className="w-full border-collapse text-right text-xs font-bold text-slate-700">
                      <thead className="sticky top-0 z-30 bg-orange-500 text-white select-none">
                        <tr className="bg-[#f06424] text-white font-extrabold border-b border-orange-600">
                          {trfVisibleColumns.id && (
                            <th className="p-3.5 text-center w-[120px]">
                              {lang === "ar" ? "رقم الإذن" : "Permit No."}
                            </th>
                          )}
                          {trfVisibleColumns.fromBranch && (
                            <th className="p-3.5">
                              {lang === "ar"
                                ? isAdditionMode
                                  ? "من حساب"
                                  : isIssueMode
                                    ? "الفرع / المخزن"
                                  : isDestructionMode
                                    ? "الفرع / المخزن"
                                    : "من فرع"
                                : isAdditionMode
                                  ? "From Account"
                                  : isIssueMode
                                    ? "Branch / Warehouse"
                                  : isDestructionMode
                                    ? "Branch / Warehouse"
                                    : "From Branch"}
                            </th>
                          )}
                          {trfVisibleColumns.toBranch && (
                            <th className="p-3.5">
                              {lang === "ar"
                                ? isAdditionMode
                                  ? "الفرع / المخزن"
                                  : isIssueMode
                                    ? "إلى حساب"
                                  : isDestructionMode
                                    ? "إلى حساب"
                                    : "إلى فرع"
                                : isAdditionMode
                                  ? "Branch / Store"
                                  : isIssueMode
                                    ? "To Account"
                                  : isDestructionMode
                                    ? "To Account"
                                    : "To Branch"}
                            </th>
                          )}
                          {trfVisibleColumns.totalQty && (
                            <th className="p-3.5 text-center">
                              {lang === "ar" ? "عدد القطع" : "Total Qty"}
                            </th>
                          )}
                          {trfVisibleColumns.totalValue && (
                            <th className="p-3.5 text-center">
                              {lang === "ar"
                                ? isAdditionMode
                                  ? "قيمة الإضافة"
                                  : isIssueMode
                                    ? "قيمة الصرف"
                                  : isDestructionMode
                                    ? "قيمة الاهلاك"
                                    : "قيمة التحويل"
                                : isAdditionMode
                                  ? "Addition Value"
                                  : isIssueMode
                                    ? "Issue Value"
                                  : isDestructionMode
                                    ? "Destruction Value"
                                    : "Transfer Value"}
                            </th>
                          )}
                          {trfVisibleColumns.status && (
                            <th className="p-3.5 text-center">
                              {lang === "ar"
                                ? isAdditionMode
                                  ? "حالة الإضافة"
                                  : isIssueMode
                                    ? "حالة الصرف"
                                  : isDestructionMode
                                    ? "حالة الاهلاك"
                                    : "حالة التحويل"
                                : isAdditionMode
                                  ? "Addition Status"
                                  : isIssueMode
                                    ? "Issue Status"
                                  : isDestructionMode
                                    ? "Destruction Status"
                                    : "Transfer Status"}
                            </th>
                          )}
                          {trfVisibleColumns.username && (
                            <th className="p-3.5">
                              {lang === "ar" ? "اسم المستخدم" : "Username"}
                            </th>
                          )}
                           {trfVisibleColumns.notes && (
                             <th className="p-3.5 max-w-[180px] truncate">
                               {lang === "ar"
                                 ? isDestructionMode
                                   ? "سبب الاهلاك"
                                   : "ملاحظات"
                                 : isDestructionMode
                                   ? "Destruction Reason"
                                   : "Notes"}
                             </th>
                           )}
                          <th className="p-3.5 text-center w-[56px]"></th>
                        </tr>
                        {isTrfColumnFiltersOpen && (
                          <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                            {trfVisibleColumns.id && (
                              <td className="py-2 px-3">
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={advTrfId}
                                    onChange={(e) => {
                                      setAdvTrfId(e.target.value);
                                      setTrfPage(1);
                                    }}
                                    placeholder={
                                      lang === "ar"
                                        ? "بحث بالإذن..."
                                        : "Filter No..."
                                    }
                                    className="w-full text-[10px] p-1.5 px-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans text-center font-bold"
                                  />
                                  {advTrfId && (
                                    <button
                                      onClick={() => {
                                        setAdvTrfId("");
                                        setTrfPage(1);
                                      }}
                                      className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500"
                                    >
                                      <X size={10} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                            {trfVisibleColumns.fromBranch && (
                              <td className="py-2 px-3">
                                <select
                                  value={advTrfFromBranch}
                                  onChange={(e) => {
                                    setAdvTrfFromBranch(e.target.value);
                                    setTrfPage(1);
                                  }}
                                  className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold text-slate-700"
                                >
                                  <option value="ALL">
                                    {lang === "ar" ? "الكل" : "All"}
                                  </option>
                                  {branchesList.map((b) => (
                                    <option key={b} value={b}>
                                      {b}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            )}
                            {trfVisibleColumns.toBranch && (
                              <td className="py-2 px-3">
                                <select
                                  value={advTrfToBranch}
                                  onChange={(e) => {
                                    setAdvTrfToBranch(e.target.value);
                                    setTrfPage(1);
                                  }}
                                  className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold text-slate-700"
                                >
                                  <option value="ALL">
                                    {lang === "ar" ? "الكل" : "All"}
                                  </option>
                                  {(isIssueMode || isAdditionMode || isDestructionMode
                                    ? accountsList
                                    : branchesList
                                  ).map((b) => (
                                    <option key={b} value={b}>
                                      {b}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            )}
                            {trfVisibleColumns.totalQty && (
                              <td className="py-2 px-3"></td>
                            )}
                            {trfVisibleColumns.totalValue && (
                              <td className="py-2 px-3"></td>
                            )}
                            {trfVisibleColumns.status && (
                              <td className="py-2 px-3">
                                <select
                                  value={advTrfStatus}
                                  onChange={(e) => {
                                    setAdvTrfStatus(e.target.value);
                                    setTrfPage(1);
                                  }}
                                  className="w-full text-[10px] p-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans font-bold text-slate-700"
                                >
                                  <option value="ALL">
                                    {lang === "ar" ? "الكل" : "All"}
                                  </option>
                                  <option value="pending">
                                    {lang === "ar" ? "قيد الانتظار" : "Pending"}
                                  </option>
                                  <option value="approved">
                                    {lang === "ar" ? "موافق عليه" : "Approved"}
                                  </option>
                                  <option value="rejected">
                                    {lang === "ar" ? "مرفوض" : "Rejected"}
                                  </option>
                                </select>
                              </td>
                            )}
                            {trfVisibleColumns.username && (
                              <td className="py-2 px-3">
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={advTrfUsername}
                                    onChange={(e) => {
                                      setAdvTrfUsername(e.target.value);
                                      setTrfPage(1);
                                    }}
                                    placeholder={
                                      lang === "ar" ? "المستخدم..." : "User..."
                                    }
                                    className="w-full text-[10px] p-1.5 px-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-400 font-sans text-center font-bold text-slate-700"
                                  />
                                  {advTrfUsername && (
                                    <button
                                      onClick={() => {
                                        setAdvTrfUsername("");
                                        setTrfPage(1);
                                      }}
                                      className="absolute right-1.5 rtl:left-1.5 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500"
                                    >
                                      <X size={10} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                            {trfVisibleColumns.notes && (
                              <td className="py-2 px-3"></td>
                            )}
                            <td className="py-2 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setAdvTrfId("");
                                  setAdvTrfFromBranch("ALL");
                                  setAdvTrfToBranch("ALL");
                                  setAdvTrfStatus("ALL");
                                  setAdvTrfUsername("");
                                  setTrfPage(1);
                                  triggerToast(
                                    lang === "ar"
                                      ? "تم إعادة ضبط فلاتر البحث"
                                      : "Filters reset!",
                                  );
                                }}
                                className="text-[10px] bg-white border border-slate-200 hover:bg-rose-50 hover:text-red-655 rounded-lg px-2.5 py-1 font-black cursor-pointer transition select-none"
                              >
                                {lang === "ar" ? "إعادة ضبط" : "Clear"}
                              </button>
                            </td>
                          </tr>
                        )}
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-bold bg-white">
                        {paginatedTransfers.length === 0 ? (
                          <tr>
                            <td
                              colSpan={
                                Object.values(trfVisibleColumns).filter(Boolean)
                                  .length + 1
                              }
                              className="py-12 text-center text-slate-400 font-bold"
                            >
                              {lang === "ar"
                                ? isAdditionMode
                                  ? "لا توجد أذونات إضافة مطابقة لمعايير البحث حالياً"
                                  : isIssueMode
                                    ? "لا توجد أذونات صرف مطابقة لمعايير البحث حالياً"
                                  : isDestructionMode
                                    ? "لا توجد أذونات اهلاك مطابقة لمعايير البحث حالياً"
                                    : "لا توجد أذون تحويل مطابقة لمعايير البحث حالياً"
                                : isAdditionMode
                                  ? "No addition vouchers found matching search criteria"
                                  : isIssueMode
                                    ? "No issue vouchers found matching search criteria"
                                  : isDestructionMode
                                    ? "No issue vouchers found matching search criteria"
                                    : "No transfer orders found matching search criteria"}
                            </td>
                          </tr>
                        ) : (
                          paginatedTransfers.map((t) => {
                            const totalQty = t.items.reduce(
                              (sum: number, item: any) => sum + item.quantity,
                              0,
                            );
                            const totalValue = t.items.reduce(
                              (sum: number, item: any) =>
                                sum + item.quantity * item.buyPrice,
                              0,
                            );

                            return (
                              <tr
                                key={t.id}
                                className="hover:bg-slate-50/50 transition"
                              >
                                {trfVisibleColumns.id && (
                                  <td className="p-3.5 text-center font-mono font-black text-orange-600">
                                    {t.code || t.id}
                                  </td>
                                )}
                                {trfVisibleColumns.fromBranch && (
                                  <td className="p-3.5 text-[#0a1945]">
                                    {t.fromBranch}
                                  </td>
                                )}
                                {trfVisibleColumns.toBranch && (
                                  <td className="p-3.5 text-[#0a1945]">
                                    {t.toBranch}
                                  </td>
                                )}
                                {trfVisibleColumns.totalQty && (
                                  <td className="p-3.5 text-center text-slate-900">
                                    {totalQty} {lang === "ar" ? "قطعة" : "pcs"}
                                  </td>
                                )}
                                {trfVisibleColumns.totalValue && (
                                  <td className="p-3.5 text-center font-mono font-black text-emerald-600">
                                    {totalValue.toLocaleString()}{" "}
                                    {lang === "ar" ? "ج.م" : "EGP"}
                                  </td>
                                )}
                                {trfVisibleColumns.status && (
                                  <td className="py-3.5 text-center text-[8px] leading-none w-[96px] px-0">
                                    <span
                                      className={cn(
                                        "px-2.5 py-1 rounded-[8px] text-[10px] font-black border",
                                        t.status === "approved"
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                          : t.status === "rejected"
                                            ? "bg-red-50 text-red-700 border-red-200"
                                            : "bg-amber-50 text-amber-700 border-amber-200",
                                      )}
                                    >
                                      {t.status === "approved"
                                        ? lang === "ar"
                                          ? "معتمد"
                                          : "Approved"
                                        : t.status === "rejected"
                                          ? lang === "ar"
                                            ? "مرفوض"
                                            : "Rejected"
                                          : lang === "ar"
                                            ? "قيد الانتظار"
                                            : "Pending"}
                                    </span>
                                  </td>
                                )}
                                {trfVisibleColumns.username && (
                                  <td className="p-3.5 text-slate-500">
                                    {t.username}
                                  </td>
                                )}
                                {trfVisibleColumns.notes && (
                                  <td
                                    className="p-3.5 text-slate-500 max-w-[180px] truncate"
                                    title={t.notes}
                                  >
                                    {t.notes || "-"}
                                  </td>
                                )}
                                <td className="p-3.5 text-center relative">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setTrfMenuOpenId(trfMenuOpenId === t.id ? null : t.id);
                                    }}
                                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-orange-400 hover:text-[#f06424] transition cursor-pointer"
                                    title={lang === "ar" ? "خيارات الإذن" : "Permit options"}
                                  >
                                    <MoreVertical size={15} />
                                  </button>
                                  {trfMenuOpenId === t.id && (
                                    <div className="absolute z-40 top-10 left-1/2 -translate-x-1/2 w-40 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 text-right">
                                      <button
                                        type="button"
                                        className="w-full px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
                                        onClick={() => {
                                          setTrfMenuOpenId(null);
                                          setViewingTransfer(t);
                                        }}
                                      >
                                        {lang === "ar" ? "عرض" : "View"}
                                      </button>
                                      <button
                                        type="button"
                                        className="w-full px-3 py-2 text-[11px] font-bold text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                                        onClick={() => {
                                          setTrfMenuOpenId(null);
                                          setTransferFormEditingId(t.id);
                                          setTfFromBranch(t.fromBranch);
                                          setTfToBranch(t.toBranch);
                                          setTfDate(t.date);
                                          setTfUsername(t.username);
                                          setTfStatus(t.status);
                                          setTfNotes(t.notes || "");
                                          setTfItems([...t.items]);
                                          setTfSelectedProductId("");
                                          setTfItemQty("");
                                          setTransferFormOpen(true);
                                        }}
                                      >
                                        {lang === "ar" ? "تعديل" : "Edit"}
                                      </button>
                                      {t.status !== "approved" && (
                                        <button
                                          type="button"
                                          className="w-full px-3 py-2 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 rounded-lg cursor-pointer"
                                          onClick={() => {
                                            setTrfMenuOpenId(null);
                                            void handleApproveStockDoc(t);
                                          }}
                                        >
                                          {lang === "ar" ? "اعتماد" : "Approve"}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        className="w-full px-3 py-2 text-[11px] font-bold text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                        onClick={() => {
                                          setTrfMenuOpenId(null);
                                          void handleCancelStockDoc(t);
                                        }}
                                      >
                                        {lang === "ar" ? "إلغاء" : "Cancel"}
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Cards View: Automatically shown on mobile and tablet (below lg) as fallback */}
                  <div className="block lg:hidden p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {paginatedTransfers.length === 0 ? (
                      <div className="bg-white border border-slate-200 p-12 text-center text-slate-400 rounded-3xl font-bold col-span-full">
                        {lang === "ar"
                          ? isAdditionMode
                            ? "لا توجد أذونات إضافة مطابقة للبحث"
                            : isIssueMode
                              ? "لا توجد أذونات صرف مطابقة للبحث"
                            : isDestructionMode
                              ? "لا توجد أذونات اهلاك مطابقة للبحث"
                              : "لا توجد أذون تحويل مطابقة للبحث"
                          : isAdditionMode
                            ? "No addition vouchers found"
                            : isIssueMode
                              ? "No issue vouchers found"
                            : isDestructionMode
                              ? "No issue vouchers found"
                              : "No transfer orders found"}
                      </div>
                    ) : (
                      paginatedTransfers.map((t) => {
                        const totalQty = t.items.reduce(
                          (sum: number, item: any) => sum + item.quantity,
                          0,
                        );
                        const totalValue = t.items.reduce(
                          (sum: number, item: any) =>
                            sum + item.quantity * item.buyPrice,
                          0,
                        );

                        return (
                          <div
                            key={`resp-${t.id}`}
                            className="bg-white border rounded-3xl p-5 shadow-xs flex flex-col justify-between hover:border-orange-300 transition-all text-right border-slate-200"
                          >
                            <div className="flex justify-between items-center mb-3.5 rtl:flex-row-reverse">
                              <span className="font-mono text-[9px] bg-slate-100 text-[#f06424] px-2 py-0.5 rounded border border-slate-200 font-extrabold">
                                {t.id}
                              </span>
                              <span
                                className={cn(
                                  "text-[9.5px] font-black px-2.5 py-0.5 rounded-full border",
                                  t.status === "approved"
                                    ? "bg-emerald-50 text-emerald-655 border-emerald-150"
                                    : t.status === "rejected"
                                      ? "bg-rose-50 text-rose-655 border-rose-150"
                                      : "bg-amber-50 text-amber-655 border-amber-150",
                                )}
                              >
                                {t.status === "approved"
                                  ? lang === "ar"
                                    ? "معتمد"
                                    : "Approved"
                                  : t.status === "rejected"
                                    ? lang === "ar"
                                      ? "مرفوض"
                                      : "Rejected"
                                    : lang === "ar"
                                      ? "قيد الانتظار"
                                      : "Pending"}
                              </span>
                            </div>

                            <div className="space-y-1">
                              <h4 className="text-[13px] font-black text-slate-800 leading-snug flex items-center gap-1.5 justify-end">
                                <span>{t.toBranch}</span>
                                <ArrowRightLeft
                                  size={12}
                                  className="text-orange-400 rotate-180"
                                />
                                <span className="text-slate-500">
                                  {t.fromBranch}
                                </span>
                              </h4>
                            </div>

                            <div className="flex gap-2 justify-between items-center py-2 border-y border-slate-100 my-3 text-[10px] text-slate-500 font-bold rtl:flex-row-reverse">
                              <div>
                                {lang === "ar" ? "المستلم:" : "To:"}{" "}
                                {t.toBranch}
                              </div>
                              <div>
                                {lang === "ar" ? "المُرسل:" : "From:"}{" "}
                                {t.fromBranch}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-1 bg-slate-50 p-2.5 rounded-xl text-center text-[10px] font-bold border border-slate-100 mb-3.5">
                              <div>
                                <span className="text-slate-400 block text-[8px]">
                                  {lang === "ar" ? "القطع" : "Qty"}
                                </span>
                                <span className="font-mono text-slate-700 text-[11px] font-black">
                                  {totalQty} {lang === "ar" ? "قطعة" : "pcs"}
                                </span>
                              </div>
                              <div className="border-r border-slate-200">
                                <span className="text-slate-400 block text-[8px]">
                                  {lang === "ar" ? "القيمة" : "Value"}
                                </span>
                                <span className="font-mono text-emerald-600 text-[11px] font-black">
                                  {totalValue.toLocaleString()}{" "}
                                  {lang === "ar" ? "ج.م" : "EGP"}
                                </span>
                              </div>
                            </div>

                            <div className="flex justify-between items-center pt-2 border-t border-slate-100 rtl:flex-row-reverse">
                              <div className="text-[10px] text-slate-400 text-right">
                                <span className="block">
                                  {lang === "ar" ? "المُعد:" : "By:"}
                                </span>
                                <span className="text-slate-650 font-extrabold truncate block max-w-[125px]">
                                  {t.username}
                                </span>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => setViewingTransfer(t)}
                                  className="p-1.5 bg-[#0a1945] text-white rounded-lg transition hover:bg-slate-950 cursor-pointer"
                                >
                                  <Eye size={12} />
                                </button>
                                <button
                                  onClick={() => {
                                    setTransferFormEditingId(t.id);
                                    setTfFromBranch(t.fromBranch);
                                    setTfToBranch(t.toBranch);
                                    setTfDate(t.date);
                                    setTfUsername(t.username);
                                    setTfStatus(t.status);
                                    setTfNotes(t.notes || "");
                                    setTfItems([...t.items]);
                                    setTfSelectedProductId("");
                                    setTfItemQty("");
                                    setTransferFormOpen(true);
                                  }}
                                  className="p-1.5 bg-blue-50 text-blue-600 rounded-lg transition hover:bg-blue-100 cursor-pointer"
                                >
                                  <Edit2 size={12} />
                                </button>
                                <button
                                  onClick={() => {
                                    void handleCancelStockDoc(t);
                                  }}
                                  className="p-1.5 bg-rose-50 text-rose-600 rounded-lg transition hover:bg-rose-100 cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              ) : (
                /* Cards Bento view for Transfers */
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {paginatedTransfers.length === 0 ? (
                    <div className="bg-white border border-slate-200 p-12 text-center text-slate-400 rounded-3xl font-bold col-span-full">
                      {lang === "ar"
                        ? isAdditionMode
                          ? "لا توجد أذونات إضافة مطابقة للبحث"
                          : isIssueMode
                            ? "لا توجد أذونات صرف مطابقة للبحث"
                          : isDestructionMode
                            ? "لا توجد أذونات اهلاك مطابقة للبحث"
                            : "لا توجد أذون تحويل مطابقة للبحث"
                        : isAdditionMode
                          ? "No addition vouchers found"
                          : isIssueMode
                            ? "No issue vouchers found"
                          : isDestructionMode
                            ? "No issue vouchers found"
                            : "No transfer orders found"}
                    </div>
                  ) : (
                    paginatedTransfers.map((t) => {
                      const totalQty = t.items.reduce(
                        (sum: number, item: any) => sum + item.quantity,
                        0,
                      );
                      const totalValue = t.items.reduce(
                        (sum: number, item: any) =>
                          sum + item.quantity * item.buyPrice,
                        0,
                      );

                      return (
                        <div
                          key={t.id}
                          className="bg-white border rounded-3xl p-5 shadow-xs flex flex-col justify-between hover:border-orange-300 transition-all text-right border-slate-200"
                        >
                          <div className="flex justify-between items-center mb-3.5 rtl:flex-row-reverse">
                            <span className="font-mono text-[9px] bg-slate-100 text-[#f06424] px-2 py-0.5 rounded border border-slate-200 font-extrabold">
                              {t.id}
                            </span>
                            <span
                              className={cn(
                                "text-[9.5px] font-black px-2.5 py-0.5 rounded-full border",
                                t.status === "approved"
                                  ? "bg-emerald-50 text-emerald-655 border-emerald-150"
                                  : t.status === "rejected"
                                    ? "bg-rose-50 text-rose-655 border-rose-150"
                                    : "bg-amber-50 text-amber-655 border-amber-150",
                              )}
                            >
                              {t.status === "approved"
                                ? lang === "ar"
                                  ? "معتمد"
                                  : "Approved"
                                : t.status === "rejected"
                                  ? lang === "ar"
                                    ? "مرفوض"
                                    : "Rejected"
                                  : lang === "ar"
                                    ? "قيد الانتظار"
                                    : "Pending"}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <h4 className="text-[13px] font-black text-slate-800 leading-snug flex items-center gap-1.5 justify-end">
                              <span>{t.toBranch}</span>
                              <ArrowRightLeft
                                size={12}
                                className="text-orange-400 rotate-180"
                              />
                              <span className="text-slate-500">
                                {t.fromBranch}
                              </span>
                            </h4>
                          </div>

                          <div className="flex gap-2 justify-between items-center py-2 border-y border-slate-100 my-3 text-[10px] text-slate-500 font-bold rtl:flex-row-reverse">
                            <div>
                              {lang === "ar" ? "المستلم:" : "To:"} {t.toBranch}
                            </div>
                            <div>
                              {lang === "ar" ? "المُرسل:" : "From:"}{" "}
                              {t.fromBranch}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1 bg-slate-50 p-2.5 rounded-xl text-center text-[10px] font-bold border border-slate-100 mb-3.5">
                            <div>
                              <span className="text-slate-400 block text-[8px]">
                                {lang === "ar" ? "القطع" : "Qty"}
                              </span>
                              <span className="font-mono text-slate-700 text-[11px] font-black">
                                {totalQty} {lang === "ar" ? "قطعة" : "pcs"}
                              </span>
                            </div>
                            <div className="border-r border-slate-200">
                              <span className="text-slate-400 block text-[8px]">
                                {lang === "ar" ? "القيمة" : "Value"}
                              </span>
                              <span className="font-mono text-emerald-600 text-[11px] font-black">
                                {totalValue.toLocaleString()}{" "}
                                {lang === "ar" ? "ج.م" : "EGP"}
                              </span>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-2 border-t border-slate-100 rtl:flex-row-reverse">
                            <div className="text-[10px] text-slate-400 text-right">
                              <span className="block">
                                {lang === "ar" ? "المُعد:" : "By:"}
                              </span>
                              <span className="text-slate-650 font-extrabold truncate block max-w-[125px]">
                                {t.username}
                              </span>
                            </div>
                            <div className="flex gap-1">
                              <button
                                onClick={() => setViewingTransfer(t)}
                                className="p-1.5 bg-[#0a1945] text-white rounded-lg transition hover:bg-slate-950 cursor-pointer"
                              >
                                <Eye size={12} />
                              </button>
                              <button
                                onClick={() => {
                                  setTransferFormEditingId(t.id);
                                  setTfFromBranch(t.fromBranch);
                                  setTfToBranch(t.toBranch);
                                  setTfDate(t.date);
                                  setTfUsername(t.username);
                                  setTfStatus(t.status);
                                  setTfNotes(t.notes || "");
                                  setTfItems([...t.items]);
                                  setTfSelectedProductId("");
                                  setTfItemQty("");
                                  setTransferFormOpen(true);
                                }}
                                className="p-1.5 bg-blue-50 text-blue-600 rounded-lg transition hover:bg-blue-100 cursor-pointer"
                              >
                                <Edit2 size={12} />
                              </button>
                              <button
                                onClick={() => {
                                  void handleCancelStockDoc(t);
                                }}
                                className="p-1.5 bg-rose-50 text-rose-600 rounded-lg transition hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              <ProductTablePagination
                lang={lang}
                page={activeTrfPage}
                pageCount={totalTrfPages}
                pageSize={trfPageSize}
                shown={paginatedTransfers.length}
                total={filteredTransfers.length}
                onPageChange={setTrfPage}
                onPageSizeChange={(size) => {
                  setTrfPageSize(size);
                  setTrfPage(1);
                }}
                className="mt-0 border-t-0 rounded-t-none"
              />
            </div>
          </div>
        ) : (
          <ProductsListContainer
            lang={lang}
            filteredProducts={filteredProducts}
            richProducts={richProducts}
            brands={brands}
            groups={groups}
            colors={colors}
            sizes={sizes}
            divisions={divisions}
            items={items}
            setViewingProduct={(p) => openEditProductModal(p, true)}
            openEditProductModal={openEditProductModal}
            handleDeleteProduct={handleDeleteProduct}
            triggerToast={triggerToast}
            prodSearchQuery={prodSearchQuery}
            setProdSearchQuery={setProdSearchQuery}
            isColumnFiltersOpen={isColumnFiltersOpen}
            setIsColumnFiltersOpen={setIsColumnFiltersOpen}
            advCode={advCode}
            setAdvCode={setAdvCode}
            advBarcode={advBarcode}
            setAdvBarcode={setAdvBarcode}
            advBrandId={advBrandId}
            setAdvBrandId={setAdvBrandId}
            advGroupId={advGroupId}
            setAdvGroupId={setAdvGroupId}
            advColorId={advColorId}
            setAdvColorId={setAdvColorId}
            advSizeId={advSizeId}
            setAdvSizeId={setAdvSizeId}
            advDivisionId={advDivisionId}
            setAdvDivisionId={setAdvDivisionId}
            advItemId={advItemId}
            setAdvItemId={setAdvItemId}
            advSupplierName={advSupplierName}
            setAdvSupplierName={setAdvSupplierName}
            extraToolbarAction={
              <ExportDataButton
                lang={lang}
                onToast={triggerToast}
                hideText={true}
                onCopy={() =>
                  triggerToast(
                    lang === "ar"
                      ? "تم نسخ البيانات إلى الحافظة"
                      : "Data copied to clipboard!",
                  )
                }
                onPrint={() =>
                  triggerToast(
                    lang === "ar"
                      ? "تم فتح خيارات الطباعة للجدول"
                      : "Print dialog opened!",
                  )
                }
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "8px",
                }}
              />
            }
          />
        )}

        {/* MODAL 1: VIEW DETAILED PROFILE AND PROMOTIONS OFFERS (أوكازيون) */}
        <AnimatePresence>
          {viewingProduct &&
            (() => {
              // Dynamic movements builder
              const dynamicMovements = [
                {
                  date: "2026-05-16",
                  docNo: "383838",
                  descAr: "فاتوره مشتريات - هانى محاسب",
                  descEn: "Purchase Invoice - Hany Accountant",
                  inQty: 10,
                  inPrice: Number((viewingProduct.costPrice * 0.95).toFixed(2)),
                  outQty: null,
                  outPrice: null,
                  balance: 10,
                  branch: "cairo",
                },
                {
                  date: "2026-05-18",
                  docNo: "877",
                  descAr: "فاتوره بيع - احمد كاشير",
                  descEn: "Sales Invoice - Ahmed Cashier",
                  inQty: null,
                  inPrice: null,
                  outQty: 1,
                  outPrice: Number(viewingProduct.sellPrice.toFixed(2)),
                  balance: 9,
                  branch: "giza",
                },
                {
                  date: "2026-06-01",
                  docNo: "TRF-4402",
                  descAr: "تحويل مخزني وارد",
                  descEn: "Incoming Stock Transfer",
                  inQty: 5,
                  inPrice: Number(viewingProduct.costPrice.toFixed(2)),
                  outQty: null,
                  outPrice: null,
                  balance: 14,
                  branch: "alex",
                },
                {
                  date: "2026-06-12",
                  docNo: "INV-9022",
                  descAr: "فاتوره بيع - ساره كاشير",
                  descEn: "Sales Invoice - Sarah Cashier",
                  inQty: null,
                  inPrice: null,
                  outQty: 2,
                  outPrice: Number(viewingProduct.sellPrice.toFixed(2)),
                  balance: 12,
                  branch: "cairo",
                },
              ];

              // Filter movements by branch and date-range picker inputs
              const filteredMovements = dynamicMovements.filter((m) => {
                const matchesBranch =
                  movementBranch === "all" || m.branch === movementBranch;
                const matchesDate =
                  m.date >= movementStartDate && m.date <= movementEndDate;
                return matchesBranch && matchesDate;
              });

              // Dynamic promotions builder
              const basePromos = [
                {
                  date: "2026-06-15",
                  docNo: "PRM-8891",
                  user: lang === "ar" ? "أحمد منصور" : "Ahmed Mansour",
                  qty: 50,
                  prevBuyPrice: viewingProduct.costPrice * 1.05,
                  discount: viewingProduct.sellPrice * 0.1,
                  currBuyPrice: viewingProduct.costPrice,
                  promoPrice: viewingProduct.sellPrice * 0.9,
                },
                {
                  date: "2026-05-01",
                  docNo: "PRM-7712",
                  user: lang === "ar" ? "ليلى حسن" : "Layla Hassan",
                  qty: 100,
                  prevBuyPrice: viewingProduct.costPrice * 1.1,
                  discount: viewingProduct.sellPrice * 0.15,
                  currBuyPrice: viewingProduct.costPrice,
                  promoPrice: viewingProduct.sellPrice * 0.85,
                },
              ];

              return (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-white rounded-3xl w-full max-w-4xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
                  >
                    {/* Header */}
                    <div
                      className="p-5 border-b border-slate-100 flex justify-between items-center rtl:flex-row-reverse"
                      style={{
                        height: "59.6667px",
                        backgroundColor: "#ff6900",
                        color: "#f0f3f8",
                      }}
                    >
                      <div>
                        <h3
                          className="text-md font-extrabold"
                          style={{
                            fontSize: "18px",
                            lineHeight: "28px",
                            color: "#f3f5f8",
                          }}
                        >
                          {isTransferMode
                            ? lang === "ar"
                              ? "تفاصيل إذن التحويل"
                              : "Transfer Details"
                            : isIssueMode
                              ? lang === "ar"
                                ? "تفاصيل إذن الصرف"
                                : "Issue Details"
                            : isDestructionMode
                              ? lang === "ar"
                                ? "تفاصيل إذن الاهلاك"
                                : "Destruction Details"
                              : lang === "ar"
                                ? "تفاصيل الصنف"
                                : "Product Details"}
                        </h3>
                      </div>
                      <button
                        onClick={() => {
                          setViewingProduct(null);
                          setNewPromoOfferNo("");
                          setNewPromoDiscount(0);
                        }}
                        className="p-1.5 bg-slate-200 hover:bg-slate-300 text-slate-500 hover:text-slate-800 rounded-lg transition cursor-pointer"
                      >
                        <X size={15} />
                      </button>
                    </div>

                    {/* Tabbed Navigation */}
                    <div className="flex bg-slate-100 border-b border-slate-200 p-1 gap-1 rtl:flex-row-reverse">
                      <button
                        onClick={() => setViewingTab("specs")}
                        className={cn(
                          "flex-1 py-2 text-xs font-extrabold rounded-lg transition-all cursor-pointer",
                          viewingTab === "specs"
                            ? "bg-orange-500 text-white shadow-sm"
                            : "text-slate-600 hover:bg-slate-200",
                        )}
                      >
                        {lang === "ar" ? "بيانات الصنف" : "Product Specs"}
                      </button>
                      <button
                        onClick={() => setViewingTab("movement")}
                        className={cn(
                          "flex-1 py-2 text-xs font-extrabold rounded-lg transition-all cursor-pointer",
                          viewingTab === "movement"
                            ? "bg-orange-500 text-white shadow-sm"
                            : "text-slate-600 hover:bg-slate-200",
                        )}
                      >
                        {lang === "ar" ? "حركة الصنف" : "Product Movement"}
                      </button>
                      <button
                        onClick={() => setViewingTab("promotions")}
                        className={cn(
                          "flex-1 py-2 text-xs font-extrabold rounded-lg transition-all cursor-pointer",
                          viewingTab === "promotions"
                            ? "bg-orange-500 text-white shadow-sm"
                            : "text-slate-600 hover:bg-slate-200",
                        )}
                      >
                        {lang === "ar" ? "أوكازيونات" : "Promotions"}
                      </button>
                    </div>

                    {/* Content Body */}
                    <div className="p-6 overflow-y-auto space-y-6">
                      {/* 1. PRODUCT SPECS TAB */}
                      {viewingTab === "specs" && (
                        <div className="space-y-6">
                          {/* Top Cards Grid */}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {/* Card 1: Purchase Price */}
                            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between rtl:flex-row-reverse">
                              <div className="text-right">
                                <span className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "سعر الشراء"
                                    : "Purchase Cost"}
                                </span>
                                <span className="text-sm font-black text-slate-800 font-mono block mt-0.5">
                                  ${viewingProduct.costPrice.toFixed(2)}
                                </span>
                              </div>
                              <div className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                                <DollarSign size={16} />
                              </div>
                            </div>

                            {/* Card 2: Selling Price */}
                            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between rtl:flex-row-reverse">
                              <div className="text-right">
                                <span className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "سعر البيع"
                                    : "Selling Price"}
                                </span>
                                <span className="text-sm font-black text-[#0a1945] font-mono block mt-0.5">
                                  ${viewingProduct.sellPrice.toFixed(2)}
                                </span>
                              </div>
                              <div className="w-8 h-8 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                                <Tag size={16} />
                              </div>
                            </div>

                            {/* Card 3: Promo Price */}
                            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between rtl:flex-row-reverse">
                              <div className="text-right">
                                <span className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar" ? "سعر العرض" : "Promo Price"}
                                </span>
                                <span className="text-sm font-black text-rose-600 font-mono block mt-0.5">
                                  {viewingProduct.promoPrice ||
                                  (viewingProduct.promoDetails &&
                                    viewingProduct.promoDetails.length > 0)
                                    ? `$${(viewingProduct.promoPrice || viewingProduct.promoDetails?.[0]?.promoSellPrice || 0).toFixed(2)}`
                                    : lang === "ar"
                                      ? "لا يوجد"
                                      : "N/A"}
                                </span>
                              </div>
                              <div className="w-8 h-8 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                                <Percent size={15} />
                              </div>
                            </div>

                            {/* Card 4: Total Stock */}
                            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between rtl:flex-row-reverse">
                              <div className="text-right">
                                <span className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "اجمالى رصيد الفروع"
                                    : "Total Branches Stock"}
                                </span>
                                <span className="text-sm font-black text-emerald-600 font-mono block mt-0.5">
                                  {viewingProduct.qty} pcs
                                </span>
                              </div>
                              <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                                <Boxes size={16} />
                              </div>
                            </div>
                          </div>

                          {/* Specs Form Layout (Replicating create product form) */}
                          <div className="flex flex-col md:flex-row gap-6 items-start mt-4">
                            {/* Left Side: Images & Financials */}
                            <div className="flex flex-col items-center gap-4 shrink-0 w-full md:w-auto">
                              {/* Main Image View */}
                              <div className="w-[178px] h-[178px] bg-slate-100 border border-slate-200 rounded-2xl flex items-center justify-center text-slate-300 relative overflow-hidden">
                                {viewingProduct.mainImage ? (
                                  <img
                                    src={viewingProduct.mainImage}
                                    className="w-full h-full object-cover"
                                    alt="Product main"
                                  />
                                ) : (
                                  <div className="flex flex-col items-center opacity-40">
                                    <Shirt
                                      size={48}
                                      className="text-slate-400"
                                    />
                                    <span className="text-[10px] mt-1 font-extrabold">
                                      {lang === "ar"
                                        ? "لا توجد صورة"
                                        : "No Image"}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Sub Images View */}
                              <div className="grid grid-cols-3 gap-2 w-[178px]">
                                {[0, 1, 2].map((i) => (
                                  <div
                                    key={i}
                                    className="aspect-square bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center overflow-hidden"
                                  >
                                    {viewingProduct.subImages?.[i] ? (
                                      <img
                                        src={viewingProduct.subImages[i]}
                                        className="w-full h-full object-cover"
                                        alt="Sub"
                                      />
                                    ) : (
                                      <div className="w-full h-full bg-slate-50 flex items-center justify-center">
                                        <Plus
                                          size={14}
                                          className="text-slate-300"
                                        />
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Right Side: Grid of metadata fields */}
                            <div
                              className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 w-full text-right"
                              dir="rtl"
                            >
                              {/* Style Code */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "كود الموديل / SKU"
                                    : "Style Code"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-mono font-bold text-slate-800 text-[13px]">
                                  {viewingProduct.code}
                                </div>
                              </div>

                              {/* Barcode */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "باركود الصنف"
                                    : "EAN / Barcode"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-mono font-bold text-slate-800 text-[13px]">
                                  {viewingProduct.barcode || "N/A"}
                                </div>
                              </div>

                              {/* Profit Margin */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "نسبة الربح"
                                    : "Profit Margin"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-mono font-bold text-emerald-600 text-[13px]">
                                  {viewingProduct.costPrice > 0
                                    ? (
                                        ((viewingProduct.sellPrice -
                                          viewingProduct.costPrice) /
                                          viewingProduct.costPrice) *
                                        100
                                      ).toFixed(1) + "%"
                                    : "100%"}
                                </div>
                              </div>

                              {/* Description / Name */}
                              <div className="space-y-1 flex flex-col items-start text-start col-span-2 sm:col-span-3">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar" ? "الوصف" : "Description"}
                                </label>
                                <div className="w-full min-h-[50px] bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-start p-2 font-bold text-slate-800 text-xs text-right">
                                  {lang === "ar"
                                    ? viewingProduct.nameAr
                                    : viewingProduct.nameEn}
                                </div>
                              </div>

                              {/* Supplier Name */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "اسم المورد"
                                    : "Supplier Name"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-bold text-slate-800 text-xs">
                                  {viewingProduct.supplierName ||
                                    (lang === "ar"
                                      ? "مورد عام"
                                      : "General Supplier")}
                                </div>
                              </div>

                              {/* Division */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar" ? "القسم الرئيسي" : "Division"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-bold text-slate-800 text-xs">
                                  {divisions.find(
                                    (d) => d.id === viewingProduct.divisionId,
                                  )?.[lang === "ar" ? "nameAr" : "nameEn"] ||
                                    "General"}
                                </div>
                              </div>

                              {/* Season */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar" ? "الموسم" : "Season"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-bold text-slate-800 text-xs">
                                  {viewingProduct.season ||
                                    (lang === "ar" ? "محير" : "All seasons")}
                                </div>
                              </div>

                              {/* Brand */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar" ? "العلامة التجارية" : "Brand"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-bold text-slate-800 text-xs">
                                  {brands.find(
                                    (b) => b.id === viewingProduct.brandId,
                                  )?.[lang === "ar" ? "nameAr" : "nameEn"] ||
                                    "General"}
                                </div>
                              </div>

                              {/* Group */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "مجموعة الصنف"
                                    : "Item Group"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-bold text-slate-800 text-xs">
                                  {groups.find(
                                    (g) => g.id === viewingProduct.groupId,
                                  )?.[lang === "ar" ? "nameAr" : "nameEn"] ||
                                    "General"}
                                </div>
                              </div>

                              {/* Category */}
                              <div className="space-y-1 flex flex-col items-start text-start">
                                <label className="text-slate-400 block text-[10px] font-extrabold">
                                  {lang === "ar"
                                    ? "البند التابع له"
                                    : "Category"}
                                </label>
                                <div className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center px-2 font-bold text-slate-800 text-xs">
                                  {items.find(
                                    (i) => i.id === viewingProduct.itemId,
                                  )?.[lang === "ar" ? "nameAr" : "nameEn"] ||
                                    "General"}
                                </div>
                              </div>

                              {/* Reorder preferences */}
                              <div className="col-span-2 sm:col-span-3 bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-right w-full mt-1">
                                <span className="text-[10px] font-extrabold text-slate-500 block mb-1">
                                  {lang === "ar"
                                    ? "إعدادات حد إعادة الطلب الآمن"
                                    : "Reorder Alert Preferences"}
                                </span>
                                <div className="flex items-center gap-2 justify-end">
                                  <span className="text-xs font-bold text-slate-800">
                                    {viewingProduct.isCustomReorder
                                      ? lang === "ar"
                                        ? `تنبيه النقص عند رصيد أقل من: ${viewingProduct.reorderPoint || 5} قطع`
                                        : `Alert when stock falls below: ${viewingProduct.reorderPoint || 5} pcs`
                                      : lang === "ar"
                                        ? "تنبيه آلي قياسي (عند رصيد أقل من 10 قطع)"
                                        : "Standard Auto Alert (below 10 pcs)"}
                                  </span>
                                </div>
                              </div>

                              {/* Variants Table */}
                              {viewingProduct.variants &&
                                viewingProduct.variants.length > 0 && (
                                  <div className="col-span-2 sm:col-span-3 mt-4 space-y-2">
                                    <h4 className="text-xs font-black text-slate-800 text-right">
                                      {lang === "ar"
                                        ? "المتغيرات (الألوان والمقاسات)"
                                        : "Variants (Colors & Sizes)"}
                                    </h4>
                                    <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
                                      <table
                                        className="w-full text-center border-collapse text-xs font-bold text-slate-700"
                                        dir={lang === "ar" ? "rtl" : "ltr"}
                                      >
                                        <thead>
                                          <tr className="bg-slate-50 border-b border-slate-200">
                                            <th className="p-2 border-slate-200">
                                              {lang === "ar"
                                                ? "اللون"
                                                : "Color"}
                                            </th>
                                            <th className="p-2 border-slate-200">
                                              {lang === "ar"
                                                ? "المقاس"
                                                : "Size"}
                                            </th>
                                            <th className="p-2 border-slate-200">
                                              {lang === "ar"
                                                ? "كود الصنف"
                                                : "Code"}
                                            </th>
                                            <th className="p-2 border-slate-200">
                                              {lang === "ar"
                                                ? "الباركود"
                                                : "Barcode"}
                                            </th>
                                            <th className="p-2">
                                              {lang === "ar" ? "الكمية" : "Qty"}
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {viewingProduct.variants.map(
                                            (v: any, idx: number) => (
                                              <tr
                                                key={idx}
                                                className="hover:bg-slate-50/50"
                                              >
                                                <td className="p-2 border-slate-100">
                                                  {colors.find(
                                                    (c: any) =>
                                                      c.id === v.colorId,
                                                  )?.[
                                                    lang === "ar"
                                                      ? "nameAr"
                                                      : "nameEn"
                                                  ] || "-"}
                                                </td>
                                                <td className="p-2 border-slate-100">
                                                  {sizes.find(
                                                    (s: any) =>
                                                      s.id === v.sizeId,
                                                  )?.[
                                                    lang === "ar"
                                                      ? "nameAr"
                                                      : "nameEn"
                                                  ] || "-"}
                                                </td>
                                                <td className="p-2 border-slate-100 font-mono text-[13px]">
                                                  {v.code || "-"}
                                                </td>
                                                <td className="p-2 border-slate-100 font-mono text-[13px]">
                                                  {v.barcode || "-"}
                                                </td>
                                                <td className="p-2 font-mono text-[13px] text-emerald-600 font-black">
                                                  {v.qty || 0}
                                                </td>
                                              </tr>
                                            ),
                                          )}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 2. PRODUCT MOVEMENT TAB */}
                      {viewingTab === "movement" && (
                        <div className="space-y-4">
                          {/* Filters Panel */}
                          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-200 w-full lg:h-[90px]">
                            {/* Date Range Picker */}
                            <div className="flex flex-col gap-2 w-full sm:w-auto">
                              <div className="flex items-center gap-2 rtl:flex-row-reverse">
                                <span className="text-slate-500 text-[11px] font-extrabold shrink-0 w-16 text-right">
                                  {lang === "ar" ? "الفترة من:" : "From:"}
                                </span>
                                <input
                                  type="date"
                                  value={movementStartDate}
                                  onChange={(e) =>
                                    setMovementStartDate(e.target.value)
                                  }
                                  className="h-8 px-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 text-[13px] font-bold font-mono text-slate-700 flex-1 sm:w-auto"
                                />
                              </div>
                              <div className="flex items-center gap-2 rtl:flex-row-reverse">
                                <span className="text-slate-500 text-[11px] font-extrabold shrink-0 w-16 text-right">
                                  {lang === "ar" ? "إلى:" : "To:"}
                                </span>
                                <input
                                  type="date"
                                  value={movementEndDate}
                                  onChange={(e) =>
                                    setMovementEndDate(e.target.value)
                                  }
                                  className="h-8 px-2 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 text-[13px] font-bold font-mono text-slate-700 flex-1 sm:w-auto"
                                />
                              </div>
                            </div>

                            {/* Branch Dropdown */}
                            <div className="flex items-center gap-2 rtl:flex-row-reverse w-full sm:w-auto h-full pt-1 sm:pt-0 sm:mr-auto">
                              <select
                                value={movementBranch}
                                onChange={(e) =>
                                  setMovementBranch(e.target.value)
                                }
                                className="h-[64px] lg:h-[46px] w-full lg:w-[370px] px-3 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 text-xs font-black text-slate-700 text-center"
                              >
                                <option value="all">
                                  {lang === "ar" ? "كل الفروع" : "All Branches"}
                                </option>
                                <option value="cairo">
                                  {lang === "ar"
                                    ? "الفرع الرئيسي - القاهرة"
                                    : "Main Cairo Branch"}
                                </option>
                                <option value="giza">
                                  {lang === "ar" ? "فرع الجيزة" : "Giza Branch"}
                                </option>
                                <option value="alex">
                                  {lang === "ar"
                                    ? "فرع الإسكندرية"
                                    : "Alexandria Branch"}
                                </option>
                              </select>
                            </div>
                          </div>

                          {/* Movement Table Container */}
                          <div className="space-y-4">
                            {/* Desktop: Movement Table */}
                            <div className="hidden md:block border border-slate-200 rounded-2xl overflow-hidden overflow-x-auto">
                              <table
                                dir={lang === "ar" ? "rtl" : "ltr"}
                                className="w-full text-center border-collapse border border-slate-300 text-xs font-bold text-slate-700"
                              >
                                <thead>
                                  <tr className="bg-slate-100 border-b border-slate-300">
                                    <th
                                      rowSpan={2}
                                      className="p-2 border-r border-slate-300 w-28 text-center"
                                    >
                                      {lang === "ar" ? "تاريخ" : "Date"}
                                    </th>
                                    <th
                                      rowSpan={2}
                                      className="p-2 border-r border-slate-300 w-28 text-center"
                                    >
                                      {lang === "ar"
                                        ? "رقم المستند"
                                        : "Doc No."}
                                    </th>
                                    <th
                                      rowSpan={2}
                                      className="p-2 border-r border-slate-300 text-right pr-4"
                                    >
                                      {lang === "ar" ? "بيان" : "Description"}
                                    </th>
                                    <th
                                      colSpan={2}
                                      className="p-2 border-r border-slate-300 text-center"
                                    >
                                      {lang === "ar" ? "وارد" : "Inward"}
                                    </th>
                                    <th
                                      colSpan={2}
                                      className="p-2 border-r border-slate-300 text-center"
                                    >
                                      {lang === "ar" ? "صادر" : "Outward"}
                                    </th>
                                    <th
                                      rowSpan={2}
                                      className="p-2 border-r border-slate-300 w-24 text-center"
                                    >
                                      {lang === "ar" ? "الرصيد" : "Balance"}
                                    </th>
                                  </tr>
                                  <tr className="bg-slate-50 border-b border-slate-300 text-[10px] text-slate-500 font-extrabold">
                                    {/* Under Inward */}
                                    <th className="p-1 border-r border-slate-300 w-16 text-center">
                                      {lang === "ar" ? "كمية" : "Qty"}
                                    </th>
                                    <th className="p-1 border-r border-slate-300 w-16 text-center">
                                      {lang === "ar" ? "سعر" : "Price"}
                                    </th>
                                    {/* Under Outward */}
                                    <th className="p-1 border-r border-slate-300 w-16 text-center">
                                      {lang === "ar" ? "كمية" : "Qty"}
                                    </th>
                                    <th className="p-1 border-r border-slate-300 w-16 text-center">
                                      {lang === "ar" ? "سعر" : "Price"}
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                  {filteredMovements.length === 0 ? (
                                    <tr>
                                      <td
                                        colSpan={8}
                                        className="p-6 text-center text-slate-400 font-bold"
                                      >
                                        {lang === "ar"
                                          ? "لا توجد قيود حركة مخزنية لهذه الفترة والفرع المحددين."
                                          : "No movement records found for selected period & branch."}
                                      </td>
                                    </tr>
                                  ) : (
                                    filteredMovements.map((m, idx) => (
                                      <tr
                                        key={idx}
                                        className="hover:bg-slate-50 text-slate-700 text-[11px] font-bold border-b border-slate-150"
                                      >
                                        {/* تاريخ */}
                                        <td className="p-2.5 border-r border-slate-150 font-mono text-[13px] text-center text-slate-600">
                                          {m.date}
                                        </td>

                                        {/* رقم المستند */}
                                        <td className="p-2.5 border-r border-slate-150 font-mono text-[13px] text-center text-slate-800 font-black">
                                          {m.docNo}
                                        </td>

                                        {/* بيان */}
                                        <td className="p-2.5 border-r border-slate-150 text-[13px] text-right pr-4 text-slate-800">
                                          {lang === "ar" ? m.descAr : m.descEn}
                                        </td>

                                        {/* وارد - كمية */}
                                        <td className="p-2.5 border-r border-slate-150 font-mono text-[13px] text-center text-emerald-600 font-black">
                                          {m.inQty !== null ? m.inQty : ""}
                                        </td>
                                        {/* وارد - سعر */}
                                        <td className="p-2.5 border-r border-slate-150 font-mono text-[13px] text-center text-emerald-600">
                                          {m.inPrice !== null
                                            ? `$${m.inPrice.toFixed(2)}`
                                            : ""}
                                        </td>

                                        {/* صادر - كمية */}
                                        <td className="p-2.5 border-r border-slate-150 font-mono text-[13px] text-center text-red-600 font-black">
                                          {m.outQty !== null ? m.outQty : ""}
                                        </td>
                                        {/* صادر - سعر */}
                                        <td className="p-2.5 border-r border-slate-150 font-mono text-[13px] text-center text-red-600">
                                          {m.outPrice !== null
                                            ? `$${m.outPrice.toFixed(2)}`
                                            : ""}
                                        </td>

                                        {/* الرصيد */}
                                        <td className="p-2.5 border-r border-slate-150 bg-slate-50 font-mono text-[13px] text-center text-slate-900">
                                          {m.balance}
                                        </td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>

                            {/* Mobile: Cards View */}
                            <div
                              className="block md:hidden space-y-4"
                              dir={lang === "ar" ? "rtl" : "ltr"}
                            >
                              {filteredMovements.length === 0 ? (
                                <div className="p-6 text-center text-slate-400 bg-slate-50 border border-slate-200 rounded-2xl font-bold">
                                  {lang === "ar"
                                    ? "لا توجد قيود حركة مخزنية لهذه الفترة والفرع المحددين."
                                    : "No movement records found for selected period & branch."}
                                </div>
                              ) : (
                                filteredMovements.map((m, idx) => {
                                  const isInward = m.inQty !== null;
                                  return (
                                    <div
                                      key={idx}
                                      className={cn(
                                        "p-4 rounded-2xl shadow-xs transition-all text-xs font-bold space-y-3",
                                        isInward
                                          ? "bg-emerald-50/20 border border-emerald-300"
                                          : "bg-rose-50/20 border border-red-300",
                                      )}
                                    >
                                      {/* Title & Type Badge */}
                                      <div className="flex items-center justify-between border-b pb-2">
                                        <span
                                          className={cn(
                                            "px-3 py-1 rounded-full text-[11px] font-black tracking-wide shadow-xs",
                                            isInward
                                              ? "bg-emerald-500 text-white"
                                              : "bg-red-500 text-white",
                                          )}
                                        >
                                          {isInward
                                            ? lang === "ar"
                                              ? "وارد"
                                              : "Inward"
                                            : lang === "ar"
                                              ? "صادر"
                                              : "Outward"}
                                        </span>
                                        <div className="text-right flex items-center gap-2">
                                          <span className="font-mono text-[13px] text-slate-500">
                                            {m.date}
                                          </span>
                                        </div>
                                      </div>

                                      {/* Details Grid */}
                                      <div className="grid grid-cols-2 gap-y-2.5 gap-x-4">
                                        {/* Description */}
                                        <div className="col-span-2 flex flex-col items-start gap-1">
                                          <span className="text-[10px] text-slate-450 uppercase tracking-wider">
                                            {lang === "ar"
                                              ? "البيان"
                                              : "Description"}
                                          </span>
                                          <span className="text-slate-800 text-sm font-black text-right w-full">
                                            {lang === "ar"
                                              ? m.descAr
                                              : m.descEn}
                                          </span>
                                        </div>

                                        {/* Document Number */}
                                        <div className="flex flex-col items-start gap-1">
                                          <span className="text-[10px] text-slate-450 uppercase tracking-wider">
                                            {lang === "ar"
                                              ? "رقم المستند"
                                              : "Doc No."}
                                          </span>
                                          <span className="font-mono text-[13px] text-slate-700">
                                            {m.docNo}
                                          </span>
                                        </div>

                                        {/* Quantity & Price */}
                                        <div className="flex flex-col items-start gap-1">
                                          {isInward ? (
                                            <>
                                              <span className="text-[10px] text-slate-450 uppercase tracking-wider">
                                                {lang === "ar"
                                                  ? "الكمية الواردة / السعر"
                                                  : "Inward Qty / Price"}
                                              </span>
                                              <span className="text-emerald-600 font-mono text-[13px]">
                                                {m.inQty} pcs / $
                                                {m.inPrice?.toFixed(2)}
                                              </span>
                                            </>
                                          ) : (
                                            <>
                                              <span className="text-[10px] text-slate-450 uppercase tracking-wider">
                                                {lang === "ar"
                                                  ? "الكمية الصادرة / السعر"
                                                  : "Outward Qty / Price"}
                                              </span>
                                              <span className="text-red-600 font-mono text-[13px]">
                                                {m.outQty} pcs / $
                                                {m.outPrice?.toFixed(2)}
                                              </span>
                                            </>
                                          )}
                                        </div>

                                        {/* Current Balance */}
                                        <div className="flex flex-col items-start gap-1">
                                          <span className="text-[10px] text-slate-450 uppercase tracking-wider">
                                            {lang === "ar"
                                              ? "الرصيد بعد الحركة"
                                              : "Post-balance"}
                                          </span>
                                          <span className="font-mono text-[13px] text-slate-900 bg-slate-100 px-2 py-0.5 rounded-lg">
                                            {m.balance} pcs
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 3. PROMOTIONS TAB */}
                      {viewingTab === "promotions" && (
                        <div className="space-y-4">
                          {/* Summary Header */}
                          <div className="flex justify-between items-center border-b pb-2 rtl:flex-row-reverse">
                            <h4 className="text-xs font-black text-rose-600 flex items-center gap-1.5">
                              <Percent size={14} />
                              <span>
                                {lang === "ar"
                                  ? "سجل الأوكازيونات وعروض الأسعار الترويجية المفعّلة"
                                  : "Seasonal Promotions & Active Offers"}
                              </span>
                            </h4>
                            <span className="bg-rose-50 text-rose-600 px-2 py-0.5 rounded border border-rose-100 font-bold text-[10.5px]">
                              {lang === "ar"
                                ? `${basePromos.length} عروض مسجلة`
                                : `${basePromos.length} active promos`}
                            </span>
                          </div>

                          {/* Promotions Table Container */}
                          <div className="space-y-4">
                            {/* Desktop: Promotions Table */}
                            <div className="hidden md:block border border-orange-200 rounded-2xl overflow-hidden overflow-x-auto">
                              <table className="w-full text-center border-collapse border border-slate-200 text-xs font-bold text-slate-700">
                                <thead>
                                  <tr className="bg-orange-500 text-white text-[11px] font-black uppercase tracking-wider">
                                    <th className="p-2.5 border border-orange-600">
                                      {lang === "ar" ? "تاريخ" : "Date"}
                                    </th>
                                    <th className="p-2.5 border border-orange-600">
                                      {lang === "ar" ? "رقم مستند" : "Doc No."}
                                    </th>
                                    <th className="p-2.5 border border-orange-600">
                                      {lang === "ar" ? "مستخدم" : "User"}
                                    </th>
                                    <th className="p-2.5 border border-orange-600">
                                      {lang === "ar" ? "كمية" : "Qty"}
                                    </th>
                                    <th className="p-2.5 border border-orange-600 font-mono">
                                      {lang === "ar"
                                        ? "سعر شراء سابق"
                                        : "Prev Buy Price"}
                                    </th>
                                    <th className="p-2.5 border border-orange-600 text-yellow-100">
                                      {lang === "ar" ? "خصم" : "Discount"}
                                    </th>
                                    <th className="p-2.5 border border-orange-600 font-mono">
                                      {lang === "ar"
                                        ? "سعر شراء حالى"
                                        : "Curr Buy Price"}
                                    </th>
                                    <th className="p-2.5 border border-orange-600 text-orange-100 font-black">
                                      {lang === "ar"
                                        ? "بيع بالعرض"
                                        : "Promo Sell Price"}
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                  {basePromos.length === 0 ? (
                                    <tr>
                                      <td
                                        colSpan={8}
                                        className="p-6 text-center text-slate-400 font-bold"
                                      >
                                        {lang === "ar"
                                          ? "لا توجد عروض ترويجية مسجلة حالياً"
                                          : "No promotions found."}
                                      </td>
                                    </tr>
                                  ) : (
                                    basePromos.map((p, idx) => (
                                      <tr
                                        key={idx}
                                        className="hover:bg-orange-50/20 text-slate-700 font-mono text-[13px] font-bold border-b border-slate-150"
                                      >
                                        <td className="p-2.5 border border-slate-150 font-sans">
                                          {p.date}
                                        </td>
                                        <td className="p-2.5 border border-slate-150 text-slate-900 font-sans font-black">
                                          {p.docNo}
                                        </td>
                                        <td className="p-2.5 border border-slate-150 font-sans">
                                          {p.user}
                                        </td>
                                        <td className="p-2.5 border border-slate-150 text-slate-800">
                                          {p.qty}
                                        </td>
                                        <td className="p-2.5 border border-slate-150 text-slate-500">
                                          ${p.prevBuyPrice.toFixed(2)}
                                        </td>
                                        <td className="p-2.5 border border-slate-150 text-red-600 font-black">
                                          -${p.discount.toFixed(2)}
                                        </td>
                                        <td className="p-2.5 border border-slate-150 text-emerald-600 font-black">
                                          ${p.currBuyPrice.toFixed(2)}
                                        </td>
                                        <td className="p-2.5 border border-slate-150 bg-orange-50/30 text-orange-600 font-black">
                                          ${p.promoPrice.toFixed(2)}
                                        </td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>

                            {/* Mobile: Cards View */}
                            <div
                              className="block md:hidden space-y-4"
                              dir={lang === "ar" ? "rtl" : "ltr"}
                            >
                              {basePromos.length === 0 ? (
                                <div className="p-6 text-center text-slate-400 bg-slate-50 border border-slate-200 rounded-2xl font-bold">
                                  {lang === "ar"
                                    ? "لا توجد عروض ترويجية مسجلة حالياً"
                                    : "No promotions found."}
                                </div>
                              ) : (
                                basePromos.map((p, idx) => (
                                  <div
                                    key={idx}
                                    className="bg-orange-50/20 border border-orange-200 p-4 rounded-2xl shadow-xs transition-all text-xs font-bold space-y-3"
                                  >
                                    {/* Title & Type Badge */}
                                    <div className="flex items-center justify-between border-b border-orange-200/50 pb-2">
                                      <span className="px-3 py-1 rounded-full text-[11px] font-black tracking-wide shadow-xs bg-orange-500 text-white">
                                        {p.docNo}
                                      </span>
                                      <span className="text-slate-500 font-mono text-[11px]">
                                        {p.date}
                                      </span>
                                    </div>

                                    {/* Details Grid */}
                                    <div className="grid grid-cols-2 gap-3 text-slate-700">
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-slate-400 text-[10px] uppercase tracking-wider">
                                          {lang === "ar" ? "المستخدم" : "User"}
                                        </span>
                                        <span className="font-bold">
                                          {p.user}
                                        </span>
                                      </div>
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-slate-400 text-[10px] uppercase tracking-wider">
                                          {lang === "ar" ? "الكمية" : "Qty"}
                                        </span>
                                        <span className="font-mono">
                                          {p.qty}
                                        </span>
                                      </div>

                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-slate-400 text-[10px] uppercase tracking-wider">
                                          {lang === "ar"
                                            ? "سعر شراء سابق"
                                            : "Prev Buy Price"}
                                        </span>
                                        <span className="font-mono">
                                          ${p.prevBuyPrice.toFixed(2)}
                                        </span>
                                      </div>
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-slate-400 text-[10px] uppercase tracking-wider">
                                          {lang === "ar" ? "الخصم" : "Discount"}
                                        </span>
                                        <span className="font-mono text-red-600 font-black">
                                          -${p.discount.toFixed(2)}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Footer with Prices */}
                                    <div className="flex items-center justify-between pt-2 border-t border-orange-200/50 mt-1">
                                      <div className="flex flex-col gap-0.5">
                                        <span className="text-slate-400 text-[10px] uppercase tracking-wider">
                                          {lang === "ar"
                                            ? "سعر شراء حالى"
                                            : "Curr Buy Price"}
                                        </span>
                                        <span className="font-mono text-emerald-600 font-black">
                                          ${p.currBuyPrice.toFixed(2)}
                                        </span>
                                      </div>
                                      <div className="flex flex-col gap-0.5 text-right rtl:text-left">
                                        <span className="text-slate-400 text-[10px] uppercase tracking-wider">
                                          {lang === "ar"
                                            ? "بيع بالعرض"
                                            : "Promo Sell Price"}
                                        </span>
                                        <span className="font-mono text-orange-600 font-black text-sm">
                                          ${p.promoPrice.toFixed(2)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                      <button
                        onClick={() => {
                          setViewingProduct(null);
                          setNewPromoOfferNo("");
                          setNewPromoDiscount(0);
                        }}
                        className="px-6 py-2 bg-[#0a1945] hover:bg-slate-900 text-white font-bold rounded-lg text-xs transition cursor-pointer"
                      >
                        {lang === "ar" ? "إغلاق النافذة" : "Close window"}
                      </button>
                    </div>
                  </motion.div>
                </div>
              );
            })()}
        </AnimatePresence>

        {/* MODAL 2: CREATE / EDIT PRODUCT MODAL */}
        <AnimatePresence>
          {editingProduct && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-[8px] w-full max-w-[96vw] md:w-[980px] min-h-[560px] border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
              >
                {/* Header — title on the right for Arabic */}
                <div
                  className="px-5 flex items-center shrink-0 gap-2"
                  style={{
                    height: "57px",
                    backgroundColor: "#FF6900",
                    color: "#eceff5",
                    direction: lang === "ar" ? "rtl" : "ltr",
                  }}
                >
                  <h3 className="text-md font-extrabold text-[#eceff5] flex flex-1 items-center gap-2 justify-start">
                    <Package size={18} />
                    {editingProduct === "NEW"
                      ? isTransferMode
                        ? lang === "ar"
                          ? "إنشاء إذن تحويل جديد بين الفروع"
                          : "Create New Branch Transfer Order"
                        : isIssueMode
                          ? lang === "ar"
                            ? "إنشاء إذن صرف جديد"
                            : "Create New Issue Voucher"
                        : isDestructionMode
                          ? lang === "ar"
                            ? "إنشاء إذن اهلاك جديد"
                            : "Create New Destruction Voucher"
                          : lang === "ar"
                            ? "إنشاء صنف جديد"
                            : "Create New Product"
                      : isTransferMode
                        ? lang === "ar"
                          ? `تعديل إذن التحويل: ${editingProduct.code}`
                          : `Edit Transfer Order: ${editingProduct.code}`
                        : isIssueMode
                          ? lang === "ar"
                            ? `تعديل إذن الصرف: ${editingProduct.code}`
                            : `Edit Issue Voucher: ${editingProduct.code}`
                        : isDestructionMode
                          ? lang === "ar"
                            ? `تعديل إذن الاهلاك: ${editingProduct.code}`
                            : `Edit Destruction Voucher: ${editingProduct.code}`
                          : productViewMode
                            ? lang === "ar"
                              ? "تفاصيل الصنف"
                              : "Product Details"
                            : lang === "ar"
                              ? `تعديل بيانات الصنف: ${editingProduct.code}`
                              : `Edit Product: ${editingProduct.code}`}
                  </h3>
                  {productViewMode && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="p-1.5 hover:bg-black/10 text-[#eceff5] rounded-md transition cursor-pointer"
                        title={lang === "ar" ? "طباعة" : "Print"}
                      >
                        <Printer size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const blob = new Blob(
                            [JSON.stringify(editingProduct, null, 2)],
                            { type: "application/json" },
                          );
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `${editingProduct.code || "product"}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="p-1.5 hover:bg-black/10 text-[#eceff5] rounded-md transition cursor-pointer"
                        title={lang === "ar" ? "تحميل" : "Download"}
                      >
                        <Download size={15} />
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => {
                      setProductFormReadOnly(false);
                      setProductViewMode(false);
                      setEditingProduct(null);
                    }}
                    className="p-1.5 hover:bg-black/10 text-[#eceff5] rounded-lg transition cursor-pointer shrink-0"
                  >
                    <X size={15} />
                  </button>
                </div>

                {productViewMode && (
                  <div className="grid grid-cols-3 bg-slate-50 border-b border-slate-200 shrink-0" style={{ direction: lang === "ar" ? "rtl" : "ltr" }}>
                    {(
                      [
                        ["specs", lang === "ar" ? "بيانات الصنف" : "Product Data"],
                        ["movement", lang === "ar" ? "حركة الصنف" : "Item Movement"],
                        ["promotions", lang === "ar" ? "العروض الترويجية" : "Promotions"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setViewingTab(key)}
                        className={cn(
                          "py-2.5 text-xs font-extrabold transition cursor-pointer",
                          viewingTab === key
                            ? "bg-[#FF6900] text-white"
                            : "text-slate-600 hover:bg-slate-100",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {productViewMode && viewingTab === "specs" && editingProduct && editingProduct !== "NEW" && (
                  <ProductViewSpecs
                    lang={lang}
                    product={editingProduct}
                    barcode={formBarcode}
                    code={formCode}
                    name={lang === "ar" ? formNameAr || formNameEn : formNameEn || formNameAr}
                    brand={catalogLabel(brands, formBrandId, editingProduct.brandName || editingProduct.brand)}
                    description={formDescription}
                    showInStore={formShowInStore}
                    season={editingProduct.seasonName || editingProduct.season || "—"}
                    costPrice={Number(formCostPrice) || 0}
                    profitMargin={Number(formProfitMargin) || 0}
                    sellPrice={Number(formSellPrice) || 0}
                    promoPrice={formPromoPrice}
                    supplier={formSupplierName || editingProduct.supplierName || ""}
                    section={catalogLabel(divisions, formDivisionId, editingProduct.sectionName)}
                    group={catalogLabel(groups, formGroupId, editingProduct.groupName)}
                    item={catalogLabel(items, formItemId, editingProduct.itemName)}
                    mainImage={formMainImage}
                    subImages={formSubImages}
                    reorderPoint={Number(formReorderPoint) || 0}
                    reorderActive={formIsCustomReorder}
                    salePercent={Number(formReorderSalePercent) || 0}
                    salePercentActive={formIsReorderSaleActive}
                    variants={formVariants}
                    extraUnits={formExtraUnits}
                  />
                )}

                {productViewMode && viewingTab !== "specs" && editingProduct && editingProduct !== "NEW" && (
                  <ProductViewTabs
                    lang={lang}
                    productId={String(editingProduct.id || "")}
                    tab={viewingTab === "promotions" ? "promotions" : "movement"}
                    branch={movementBranch}
                    startDate={movementStartDate}
                    endDate={movementEndDate}
                    onBranch={setMovementBranch}
                    onStartDate={setMovementStartDate}
                    onEndDate={setMovementEndDate}
                  />
                )}

                {productViewMode && (
                  <div className="flex justify-end px-4 py-3 border-t border-slate-100" dir={lang === "ar" ? "rtl" : "ltr"}>
                    <button
                      type="button"
                      onClick={() => {
                        setProductFormReadOnly(false);
                        setProductViewMode(false);
                        setEditingProduct(null);
                      }}
                      className="py-2 px-4 bg-white text-red-500 border border-slate-200 hover:bg-red-50 font-bold rounded-[6px] text-xs cursor-pointer"
                    >
                      {lang === "ar" ? "← إلغاء ورجوع" : "← Cancel & Back"}
                    </button>
                  </div>
                )}

                {/* Form body */}
                <form
                  onSubmit={handleSaveProductForm}
                  className={`overflow-y-auto flex-1 px-4 py-3 text-xs font-bold text-slate-700 w-full flex flex-col gap-3 ${productFormReadOnly ? "select-text [&_input]:pointer-events-none [&_select]:pointer-events-none [&_textarea]:pointer-events-none [&_input]:bg-slate-50 [&_select]:bg-slate-50 [&_textarea]:bg-slate-50" : ""} ${productViewMode ? "hidden" : "flex"}`}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                >
                  <div className="w-full flex flex-col gap-3">
                    <div className="grid grid-cols-2 md:grid-cols-[repeat(20,minmax(0,1fr))] gap-x-3 gap-y-2 w-full">
                        {/* Code */}
                        <div className="space-y-1 flex flex-col items-start text-start order-2 md:col-span-4">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "موديل" : "Model"}
                          </label>
                          <input
                            type="text"
                            required
                            value={formCode}
                            onChange={(e) => setFormCode(e.target.value)}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] font-mono text-center font-bold outline-none focus:border-orange-500 text-[15px] px-2"
                          />
                        </div>

                        {/* Barcode */}
                        <div className="space-y-1 flex flex-col items-start text-start order-1 md:col-span-4">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "باركود الصنف" : "EAN / Barcode"}
                          </label>
                          <div className="relative w-full h-[34px]">
                            <input
                              type="text"
                              required
                              disabled={false}
                              value={formBarcode}
                              onChange={(e) => setFormBarcode(e.target.value)}
                              className={cn(
                                "w-full h-full border border-slate-200 rounded-[8px] font-mono text-center font-bold outline-none focus:border-orange-500 text-[15px] pl-2 pr-7 transition-colors",
                                formAutoBarcode
                                  ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                                  : "bg-slate-50 text-slate-800",
                              )}
                            />
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
                              <input
                                type="checkbox"
                                checked={formAutoBarcode}
                                onChange={(e) =>
                                  handleAutoBarcodeChange(e.target.checked)
                                }
                                className="accent-orange-500 w-3.5 h-3.5 cursor-pointer"
                                title={
                                  lang === "ar"
                                    ? "إنشاء الباركود آلياً"
                                    : "Auto Generate Barcode"
                                }
                              />
                            </div>
                          </div>
                        </div>

                        {/* Purchase Price */}
                        <div className="space-y-1 flex flex-col items-start text-start order-8 md:col-span-4">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "سعر الشراء" : "Purchase Price"}
                          </label>
                          <input
                            type="number"
                            required
                            min="0"
                            step="0.01"
                            value={formCostPrice || ""}
                            onChange={(e) => {
                              const cost = Number(e.target.value);
                              setFormCostPrice(cost);
                              setFormSellPrice(
                                Number(
                                  (cost * (1 + formProfitMargin / 100)).toFixed(
                                    2,
                                  ),
                                ),
                              );
                            }}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] font-mono text-center font-bold text-[15px] px-2 outline-none focus:border-orange-500 text-slate-800"
                          />
                        </div>

                        {/* Profit Margin */}
                        <div className="space-y-1 flex flex-col items-start text-start order-9 md:col-span-4">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "نسبة الربح (%)" : "Profit Margin"}
                          </label>
                          <input
                            type="number"
                            step="1"
                            value={formProfitMargin || ""}
                            onChange={(e) => {
                              const margin = Number(e.target.value);
                              setFormProfitMargin(margin);
                              setFormSellPrice(
                                Number(
                                  (formCostPrice * (1 + margin / 100)).toFixed(
                                    2,
                                  ),
                                ),
                              );
                            }}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] font-mono text-center font-bold outline-none focus:border-orange-500 text-[15px] px-2 text-emerald-600"
                          />
                        </div>

                        {/* Selling Price */}
                        <div className="space-y-1 flex flex-col items-start text-start order-10 md:col-span-4">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "سعر البيع" : "Selling Price"}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={formSellPrice || ""}
                            onChange={(e) => {
                              const sell = Number(e.target.value);
                              setFormSellPrice(sell);
                              if (formCostPrice > 0) {
                                setFormProfitMargin(
                                  Number(
                                    (
                                      ((sell - formCostPrice) / formCostPrice) *
                                      100
                                    ).toFixed(0),
                                  ),
                                );
                              }
                            }}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] font-mono text-center font-bold outline-none focus:border-orange-500 text-[15px] px-2 text-[#0a1945]"
                          />
                        </div>

                        {/* Offer Price */}
                        <div className="space-y-1 flex flex-col items-start text-start order-11 md:col-span-4">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "سعر العرض" : "Offer Price"}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={formPromoPrice || ""}
                            onChange={(e) =>
                              setFormPromoPrice(
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value),
                              )
                            }
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] font-mono text-center font-bold outline-none focus:border-orange-500 text-[15px] px-2 text-red-500"
                          />
                        </div>

                        {/* Product name */}
                        <div className="space-y-1 flex flex-col items-start text-start order-3 md:col-span-7">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "اسم الصنف" : "Product Name"}
                          </label>
                          <input
                            type="text"
                            required
                            value={formNameAr}
                            onChange={(e) => {
                              setFormNameAr(e.target.value);
                              setFormNameEn(e.target.value);
                            }}
                            placeholder={lang === "ar" ? "اسم الصنف..." : "Product name..."}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] text-right font-bold outline-none focus:border-orange-500 text-xs px-2"
                          />
                        </div>

                        {/* Show in store */}
                        <div className="space-y-1 flex flex-col items-start justify-end text-start order-6 md:col-span-4">
                          <label className="inline-flex items-center gap-2 h-[34px] cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={formShowInStore}
                              onChange={(e) => setFormShowInStore(e.target.checked)}
                              className="accent-orange-500 w-4 h-4"
                            />
                            <span className="text-slate-700 text-[11px] font-bold">
                              {lang === "ar" ? "ظهور في المتجر" : "Show in store"}
                            </span>
                          </label>
                        </div>

                        {/* Description */}
                        <div className="space-y-1 flex flex-col items-start text-start col-span-2 md:col-[span_16] order-5">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "وصف الصنف" : "Description"}
                          </label>
                          <textarea
                            value={formDescription}
                            onChange={(e) => setFormDescription(e.target.value)}
                            placeholder={
                              lang === "ar"
                                ? "اكتب وصف الصنف..."
                                : "Write product description..."
                            }
                            className="w-full bg-slate-50 border border-slate-200 rounded-[8px] text-right font-bold outline-none focus:border-orange-500 text-xs px-2 py-2 resize-none"
                            style={{ height: "69px" }}
                          />
                        </div>

                        {/* Season */}
                        <div className="space-y-1 flex flex-col items-start text-start order-7 md:col-span-4">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "الموسم" : "Season"}
                          </label>
                          <select
                            value={formSeasonId}
                            onChange={(e) => setFormSeasonId(e.target.value)}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] text-right font-bold text-xs px-2 outline-none focus:border-orange-500"
                          >
                            <option value="">
                              {lang === "ar"
                                ? "اختر الموسم..."
                                : "Select Season..."}
                            </option>
                            {seasonOptions.map((season) => (
                              <option key={season.id} value={season.id}>
                                {lang === "ar"
                                  ? season.name_ar
                                  : season.name_en || season.name_ar}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Brand */}
                        <div className="space-y-1 flex flex-col items-start text-start order-4 md:col-span-5">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "العلامة التجارية" : "Brand"}
                          </label>
                          <select
                            value={formBrandId}
                            onChange={(e) => setFormBrandId(e.target.value)}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] text-right font-bold text-xs px-2 outline-none focus:border-orange-500"
                          >
                            {brands.map((b) => (
                              <option key={b.id} value={b.id}>
                                {lang === "ar" ? b.nameAr : b.nameEn}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-span-2 md:col-[span_20] order-[16] grid grid-cols-1 md:grid-cols-[1fr_210px] gap-3 items-start">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {/* Supplier Name Dropdown */}
                        <div className="space-y-1 flex flex-col items-start text-start max-md:order-8">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "اسم المورد" : "Supplier Name"}
                          </label>
                          <select
                            value={formSupplierId}
                            onChange={(e) => {
                              const id = e.target.value;
                              setFormSupplierId(id);
                              const hit = supplierOptions.find((x) => x.id === id);
                              setFormSupplierName(hit?.name_ar || "");
                            }}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] text-right font-bold text-xs px-2 outline-none focus:border-orange-500"
                          >
                            <option value="">
                              {lang === "ar"
                                ? "اختر المورد..."
                                : "Select Supplier..."}
                            </option>
                            {supplierOptions.map((sup) => (
                              <option key={sup.id} value={sup.id}>
                                {lang === "ar" ? sup.name_ar : sup.name_en || sup.name_ar}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Division */}
                        <div className="space-y-1 flex flex-col items-start text-start max-md:order-11">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "القسم الرئيسي" : "Division"}
                          </label>
                          <select
                            value={formDivisionId}
                            onChange={(e) => setFormDivisionId(e.target.value)}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] text-right font-bold text-xs px-2 outline-none focus:border-orange-500"
                          >
                            {divisions.map((d) => (
                              <option key={d.id} value={d.id}>
                                {lang === "ar" ? d.nameAr : d.nameEn}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Group */}
                        <div className="space-y-1 flex flex-col items-start text-start max-md:order-12">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "مجموعة الصنف" : "Item Group"}
                          </label>
                          <select
                            value={formGroupId}
                            onChange={(e) => setFormGroupId(e.target.value)}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] text-right font-bold text-xs px-2 outline-none focus:border-orange-500"
                          >
                            {groups.map((g) => (
                              <option key={g.id} value={g.id}>
                                {lang === "ar" ? g.nameAr : g.nameEn}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Item category */}
                        <div className="space-y-1 flex flex-col items-start text-start max-md:order-13">
                          <label className="text-slate-500 block">
                            {lang === "ar" ? "بنود الأصناف" : "Item category"}
                          </label>
                          <select
                            value={formItemId}
                            onChange={(e) => setFormItemId(e.target.value)}
                            className="w-full h-[34px] bg-slate-50 border border-slate-200 rounded-[8px] text-right font-bold text-xs px-2 outline-none focus:border-orange-500"
                          >
                            {items.map((i) => (
                              <option key={i.id} value={i.id}>
                                {lang === "ar" ? i.nameAr : i.nameEn}
                              </option>
                            ))}
                          </select>
                        </div>

                          </div>
                  {/* Images Section */}
                  <div className="shrink-0 space-y-2 w-full md:w-[210px]">
                    {/* Main Image */}
                    <label className="aspect-square bg-slate-50 border-2 border-dashed border-slate-200 rounded-[6px] flex flex-col items-center justify-center text-slate-400 hover:border-orange-500 hover:text-orange-500 transition cursor-pointer relative overflow-hidden group w-full md:h-[168px]">
                      {formMainImage ? (
                        <>
                          <img
                            src={formMainImage}
                            className="w-full h-full object-cover"
                            alt="Main product"
                          />
                          <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Camera className="text-white" size={32} />
                          </div>
                        </>
                      ) : (
                        <>
                          <ImageIcon
                            size={36}
                            className="mb-2 opacity-50 group-hover:opacity-100 transition-opacity"
                          />
                          <span className="text-[11px] uppercase tracking-wider">
                            {lang === "ar"
                              ? "رفع الصورة الأساسية"
                              : "Upload Main Image"}
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            const file = e.target.files[0];
                            setFormMainImageFile(file);
                            setFormMainImage(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </label>

                    {/* Sub Images */}
                    <div className="grid grid-cols-3 gap-2 w-full">
                      {[0, 1, 2].map((idx) => (
                        <label
                          key={idx}
                          className="aspect-square bg-slate-50 border-2 border-dashed border-slate-200 rounded-[6px] flex items-center justify-center text-slate-300 hover:border-orange-400 hover:text-orange-400 transition cursor-pointer relative overflow-hidden group"
                        >
                          {formSubImages[idx] ? (
                            <>
                              <img
                                src={formSubImages[idx]!}
                                className="w-full h-full object-cover"
                                alt={`Sub product ${idx + 1}`}
                              />
                              <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Camera className="text-white w-5 h-5" />
                              </div>
                            </>
                          ) : (
                            <Plus
                              size={20}
                              className="group-hover:opacity-100 transition-opacity"
                            />
                          )}
                          <input
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                const file = e.target.files[0];
                                const newSub = [...formSubImages];
                                newSub[idx] = URL.createObjectURL(file);
                                setFormSubImages(newSub);
                                const newFiles = [...formSubImageFiles];
                                newFiles[idx] = file;
                                setFormSubImageFiles(newFiles);
                              }
                            }}
                          />
                        </label>
                      ))}
                    </div>

                    <div className="hidden">
                    {/* Financial Inputs under Images */}
                    <div className="hidden md:flex flex-row md:flex-col gap-2 mx-auto md:mx-0 w-full md:w-[180px] mt-2">
                      {/* Profit Margin */}
                      <div className="flex flex-row items-center justify-center shrink-0 gap-2 w-full h-[45px] text-center rounded-lg border-[0.2px] border-[#10b346] border-solid">
                        <label
                          className="text-slate-500 block text-[11px]"
                          style={{
                            textAlign: "center",
                            height: "20.3281px",
                            width: "65.9375px",
                            paddingTop: "2px",
                          }}
                        >
                          {lang === "ar" ? "نسبة الربح (%)" : "Profit Margin"}
                        </label>
                        <input
                          type="number"
                          step="1"
                          value={formProfitMargin || ""}
                          onChange={(e) => {
                            const margin = Number(e.target.value);
                            setFormProfitMargin(margin);
                            setFormSellPrice(
                              Number(
                                (formCostPrice * (1 + margin / 100)).toFixed(2),
                              ),
                            );
                          }}
                          className="bg-slate-50 border border-slate-200 rounded-[8px] font-mono text-center font-bold text-[14px] px-1 outline-none focus:border-orange-500 text-emerald-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          style={{ height: "36px", width: "74px" }}
                        />
                      </div>

                      <div className="flex flex-row justify-between items-center gap-2">
                        {/* Offer Price */}
                        <div
                          className="space-y-1 flex flex-col items-center shrink-0"
                          style={{
                            width: "80px",
                            height: "87.4px",
                            paddingTop: "3px",
                            textAlign: "center",
                            borderRadius: "8px",
                            borderWidth: "0.2px",
                            borderColor: "#10b346",
                            borderStyle: "solid",
                          }}
                        >
                          <label
                            className="text-slate-500 block"
                            style={{
                              textAlign: "center",
                              width: "67.5104px",
                              height: "24px",
                            }}
                          >
                            {lang === "ar" ? "سعر العرض" : "Offer Price"}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={formPromoPrice || ""}
                            onChange={(e) =>
                              setFormPromoPrice(
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value),
                              )
                            }
                            className="bg-slate-50 border border-slate-200 rounded-[8px] font-mono text-center font-bold text-[16px] px-1 outline-none focus:border-orange-500 text-red-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            style={{
                              height: "60.0833px",
                              width: "71.6667px",
                              paddingBottom: "0px",
                              marginBottom: "4px",
                            }}
                          />
                        </div>

                        {/* Selling Price */}
                        <div
                          className="space-y-1 flex flex-col items-center shrink-0"
                          style={{
                            width: "80px",
                            height: "87.4px",
                            paddingTop: "3px",
                            textAlign: "center",
                            borderRadius: "8px",
                            borderWidth: "0.2px",
                            borderColor: "#10b346",
                            borderStyle: "solid",
                          }}
                        >
                          <label
                            className="text-slate-500 block"
                            style={{
                              textAlign: "center",
                              width: "67.5104px",
                              height: "24px",
                            }}
                          >
                            {lang === "ar" ? "سعر البيع" : "Selling Price"}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={formSellPrice || ""}
                            onChange={(e) => {
                              const sell = Number(e.target.value);
                              setFormSellPrice(sell);
                              if (formCostPrice > 0) {
                                setFormProfitMargin(
                                  Number(
                                    (
                                      ((sell - formCostPrice) / formCostPrice) *
                                      100
                                    ).toFixed(0),
                                  ),
                                );
                              }
                            }}
                            className="bg-slate-50 border border-slate-200 rounded-[8px] font-mono text-center font-bold text-[16px] px-1 outline-none focus:border-orange-500 text-[#0a1945] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            style={{
                              height: "60.0833px",
                              width: "71.6667px",
                              paddingBottom: "0px",
                              marginBottom: "3px",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    </div>
                  </div>

                        </div>

                        {/* Reorder settings */}
                        <div
                          className="bg-slate-50/50 p-2.5 rounded-[6px] border border-slate-200 text-right w-full col-span-2 md:col-[span_20] order-[17]"
                          style={{ marginTop: "-1px", borderRadius: "8px" }}
                        >
                          <div className="flex justify-between items-center rtl:flex-row-reverse mb-2">
                            <span className="text-[11px] font-extrabold text-slate-800 shrink-0">
                              {lang === "ar"
                                ? "إعدادات حد إعادة الطلب الآمن"
                                : "Reorder Alert Preferences"}
                            </span>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-4 justify-between w-full">
                            {/* Option 1: Quantity based */}
                            <div
                              className={cn(
                                "flex-1 flex items-center justify-between p-2 rounded-xl border transition-colors cursor-pointer",
                                formIsCustomReorder
                                  ? "bg-orange-50/50 border-orange-400"
                                  : "bg-white border-slate-200 hover:border-orange-200",
                              )}
                              onClick={() =>
                                setFormIsCustomReorder(!formIsCustomReorder)
                              }
                              style={{ height: "46px", borderRadius: "8px" }}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={formIsCustomReorder}
                                  onChange={(e) =>
                                    setFormIsCustomReorder(e.target.checked)
                                  }
                                  className="accent-orange-500 w-4 h-4 cursor-pointer"
                                  onClick={(e) => e.stopPropagation()}
                                />
                                <span
                                  className="text-[11.5px] font-bold text-slate-700"
                                  style={{
                                    marginLeft: "0px",
                                    marginRight: "8px",
                                  }}
                                >
                                  {lang === "ar"
                                    ? "تنبيه النقص عند رصيد:"
                                    : "Alert when stock falls below:"}
                                </span>
                              </div>

                              <div
                                className="flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="number"
                                  min="0"
                                  max="1000"
                                  disabled={!formIsCustomReorder}
                                  value={formReorderPoint}
                                  onChange={(e) =>
                                    setFormReorderPoint(Number(e.target.value))
                                  }
                                  className={cn(
                                    "bg-white border font-bold outline-none focus:border-orange-500 text-slate-800 transition-colors",
                                    formIsCustomReorder
                                      ? "border-slate-300"
                                      : "border-slate-100 text-slate-400 bg-slate-50",
                                  )}
                                  style={{
                                    width: "70px",
                                    height: "32px",
                                    borderRadius: "8px",
                                    textAlign: "center",
                                    fontSize: "15px",
                                    paddingBottom: "6px",
                                    paddingTop: "5px",
                                    lineHeight: "11px",
                                    fontFamily: "system-ui",
                                    paddingRight: "14px",
                                  }}
                                />
                                <span
                                  className={cn(
                                    "text-[11px] font-bold",
                                    formIsCustomReorder
                                      ? "text-slate-500"
                                      : "text-slate-300",
                                  )}
                                >
                                  {lang === "ar" ? "قطعة" : "pieces"}
                                </span>
                              </div>
                            </div>

                            {/* Option 2: Percentage based */}
                            <div
                              className={cn(
                                "flex-1 flex items-center justify-between p-2 rounded-xl border transition-colors cursor-pointer",
                                formIsReorderSaleActive
                                  ? "bg-orange-50/50 border-orange-400"
                                  : "bg-white border-slate-200 hover:border-orange-200",
                              )}
                              onClick={() =>
                                setFormIsReorderSaleActive(
                                  !formIsReorderSaleActive,
                                )
                              }
                              style={{ height: "46px", borderRadius: "8px" }}
                            >
                              <div
                                className="flex items-center gap-2"
                                style={{
                                  marginLeft: "0px",
                                  marginRight: "0px",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={formIsReorderSaleActive}
                                  onChange={(e) =>
                                    setFormIsReorderSaleActive(e.target.checked)
                                  }
                                  className="accent-orange-500 w-4 h-4 cursor-pointer"
                                  onClick={(e) => e.stopPropagation()}
                                />
                                <span
                                  className="text-[11.5px] font-bold text-slate-700"
                                  style={{ marginRight: "8px" }}
                                >
                                  {lang === "ar"
                                    ? "تنبيه عند مبيعات"
                                    : "Alert at sales %"}
                                </span>
                              </div>

                              <div
                                className="flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  disabled={!formIsReorderSaleActive}
                                  value={formReorderSalePercent}
                                  onChange={(e) =>
                                    setFormReorderSalePercent(
                                      Number(e.target.value),
                                    )
                                  }
                                  className={cn(
                                    "bg-white border font-bold outline-none focus:border-orange-500 text-slate-800 transition-colors",
                                    formIsReorderSaleActive
                                      ? "border-slate-300"
                                      : "border-slate-100 text-slate-400 bg-slate-50",
                                  )}
                                  style={{
                                    width: "70px",
                                    height: "32px",
                                    borderRadius: "8px",
                                    textAlign: "center",
                                    fontSize: "15px",
                                    paddingBottom: "6px",
                                    paddingTop: "5px",
                                    lineHeight: "11px",
                                    fontFamily: "system-ui",
                                    paddingRight: "14px",
                                    marginRight: "0px",
                                    marginLeft: "0px",
                                  }}
                                />
                                <span
                                  className={cn(
                                    "text-[11px] font-bold",
                                    formIsReorderSaleActive
                                      ? "text-slate-500"
                                      : "text-slate-300",
                                  )}
                                  style={{ marginLeft: "0px" }}
                                >
                                  %
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        {/* Seller commission */}
                        <div
                          className="bg-slate-50/50 p-2.5 rounded-[6px] border border-slate-200 text-right w-full col-span-2 md:col-[span_20] order-[18]"
                          style={{ borderRadius: "8px" }}
                        >
                          <div className="flex justify-between items-center rtl:flex-row-reverse mb-2">
                            <span className="text-[11px] font-extrabold text-slate-800 shrink-0">
                              {lang === "ar"
                                ? "طريقه احتساب عموله البائع عن الصنف"
                                : "Seller commission for this item"}
                            </span>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-4 justify-between w-full">
                            <div
                              className={
                                "flex-1 flex items-center justify-between p-2 rounded-xl border transition-colors cursor-pointer " +
                                (formCommissionType === "fixed"
                                  ? "bg-orange-50/50 border-orange-400"
                                  : "bg-white border-slate-200 hover:border-orange-200")
                              }
                              onClick={() =>
                                setFormCommissionType(
                                  formCommissionType === "fixed" ? "none" : "fixed",
                                )
                              }
                              style={{ height: "46px", borderRadius: "8px" }}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={formCommissionType === "fixed"}
                                  onChange={() =>
                                    setFormCommissionType(
                                      formCommissionType === "fixed" ? "none" : "fixed",
                                    )
                                  }
                                  className="accent-orange-500 w-4 h-4 cursor-pointer"
                                  onClick={(e) => e.stopPropagation()}
                                />
                                <span className="text-[11.5px] font-bold text-slate-700">
                                  {lang === "ar"
                                    ? "مبلغ ثابت عن كل قطعه مباعه"
                                    : "Fixed amount per sold unit"}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  disabled={formCommissionType !== "fixed"}
                                  value={formCommissionType === "fixed" ? formCommissionValue : ""}
                                  onChange={(e) => setFormCommissionValue(Number(e.target.value) || 0)}
                                  className="bg-white border border-slate-300 font-bold outline-none focus:border-orange-500 text-slate-800 text-center"
                                  style={{ width: "70px", height: "32px", borderRadius: "8px" }}
                                />
                                <span className="text-[11px] font-bold text-slate-500">
                                  {lang === "ar" ? "ج.م" : "EGP"}
                                </span>
                              </div>
                            </div>
                            <div
                              className={
                                "flex-1 flex items-center justify-between p-2 rounded-xl border transition-colors cursor-pointer " +
                                (formCommissionType === "percent"
                                  ? "bg-orange-50/50 border-orange-400"
                                  : "bg-white border-slate-200 hover:border-orange-200")
                              }
                              onClick={() =>
                                setFormCommissionType(
                                  formCommissionType === "percent" ? "none" : "percent",
                                )
                              }
                              style={{ height: "46px", borderRadius: "8px" }}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={formCommissionType === "percent"}
                                  onChange={() =>
                                    setFormCommissionType(
                                      formCommissionType === "percent" ? "none" : "percent",
                                    )
                                  }
                                  className="accent-orange-500 w-4 h-4 cursor-pointer"
                                  onClick={(e) => e.stopPropagation()}
                                />
                                <span className="text-[11.5px] font-bold text-slate-700">
                                  {lang === "ar"
                                    ? "نسبه مئويه من سعر البيع"
                                    : "% of selling price"}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.1"
                                  disabled={formCommissionType !== "percent"}
                                  value={formCommissionType === "percent" ? formCommissionValue : ""}
                                  onChange={(e) => setFormCommissionValue(Number(e.target.value) || 0)}
                                  className="bg-white border border-slate-300 font-bold outline-none focus:border-orange-500 text-slate-800 text-center"
                                  style={{ width: "70px", height: "32px", borderRadius: "8px" }}
                                />
                                <span className="text-[11px] font-bold text-slate-500">%</span>
                              </div>
                            </div>
                          </div>
                        </div>

                    </div>
                  </div>

                  {/* Variants and Options Bar */}
                  <div className="w-full mt-2 bg-slate-50 rounded-[6px] border border-slate-200 overflow-hidden text-xs font-bold text-slate-700 max-md:order-3">
                    {/* Header Bar */}
                    <div
                      className="flex flex-row justify-between items-center p-3 cursor-pointer bg-slate-100 hover:bg-slate-200 transition-colors select-none"
                      onClick={() => {
                        const nextVal = !formHasVariants;
                        setFormHasVariants(nextVal);
                        if (nextVal && formVariants.length === 0) {
                          setFormVariants([
                            {
                              sizeId: sizes[0]?.id || "SZ1",
                              colorId: colors[0]?.id || "CLR1",
                              costPrice: Number(formCostPrice) || 0,
                              sellPrice: Number(formSellPrice) || 0,
                              barcode: `2026${Math.floor(10000000 + Math.random() * 90000000)}`,
                              autoBarcode: true,
                            },
                          ]);
                        }
                      }}
                    >
                      <span className="text-xs font-extrabold text-slate-800">
                        {lang === "ar"
                          ? "إعدادات الألوان والمقاسات والمتغيرات للصنف"
                          : "Size, Color & Variant Options"}
                      </span>
                      <input
                        type="checkbox"
                        checked={formHasVariants}
                        onChange={(e) => {
                          const nextVal = e.target.checked;
                          setFormHasVariants(nextVal);
                          if (nextVal && formVariants.length === 0) {
                            setFormVariants([
                              {
                                sizeId: sizes[0]?.id || "SZ1",
                                colorId: colors[0]?.id || "CLR1",
                                costPrice: Number(formCostPrice) || 0,
                                sellPrice: Number(formSellPrice) || 0,
                                barcode: `2026${Math.floor(10000000 + Math.random() * 90000000)}`,
                                autoBarcode: true,
                              },
                            ]);
                          }
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="accent-orange-500 w-4 h-4 cursor-pointer"
                      />
                    </div>

                    {/* Expandable Table Content */}
                    {formHasVariants && (
                      <div className="p-4 border-t border-slate-200 bg-white space-y-3 overflow-x-auto">
                        <div className="min-w-[600px]">
                          {/* Table Headers */}
                          <div className="grid grid-cols-12 gap-2 text-center text-slate-500 font-extrabold text-[11px] border-b border-slate-100 pb-2 rtl:flex-row-reverse">
                            <div className="col-span-2 text-right rtl:text-right pr-2">
                              {lang === "ar" ? "المقاس" : "Size"}
                            </div>
                            <div className="col-span-2 text-right rtl:text-right pr-2">
                              {lang === "ar" ? "اللون" : "Color"}
                            </div>
                            <div className="col-span-2 text-center">
                              {lang === "ar" ? "سعر الشراء" : "Buy Price"}
                            </div>
                            <div className="col-span-2 text-center">
                              {lang === "ar" ? "سعر البيع" : "Sell Price"}
                            </div>
                            <div className="col-span-3 text-center">
                              {lang === "ar" ? "الباركود" : "Barcode"}
                            </div>
                            <div className="col-span-1"></div>
                          </div>

                          {/* Table Rows */}
                          <div className="max-h-[180px] overflow-y-auto space-y-2 pr-1">
                            {formVariants.map((item, idx) => (
                              <div
                                key={idx}
                                className="grid grid-cols-12 gap-2 items-center text-xs rtl:flex-row-reverse"
                              >
                                {/* Size Dropdown */}
                                <div className="col-span-2">
                                  <select
                                    value={item.sizeId}
                                    onChange={(e) =>
                                      handleUpdateVariant(
                                        idx,
                                        "sizeId",
                                        e.target.value,
                                      )
                                    }
                                    className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg px-1 font-bold outline-none focus:border-orange-500 text-[11px]"
                                  >
                                    {sizes.map((s) => (
                                      <option key={s.id} value={s.id}>
                                        {lang === "ar" ? s.nameAr : s.nameEn}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {/* Color Dropdown */}
                                <div className="col-span-2">
                                  <select
                                    value={item.colorId}
                                    onChange={(e) =>
                                      handleUpdateVariant(
                                        idx,
                                        "colorId",
                                        e.target.value,
                                      )
                                    }
                                    className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg px-1 font-bold outline-none focus:border-orange-500 text-[11px]"
                                  >
                                    {colors.map((c) => (
                                      <option key={c.id} value={c.id}>
                                        {lang === "ar" ? c.nameAr : c.nameEn}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {/* Buy Price */}
                                <div className="col-span-2">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={item.costPrice}
                                    onKeyDown={(e) =>
                                      handleVariantKeyDown(e, idx)
                                    }
                                    onChange={(e) =>
                                      handleUpdateVariant(
                                        idx,
                                        "costPrice",
                                        Number(e.target.value),
                                      )
                                    }
                                    className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg text-center font-bold outline-none focus:border-orange-500 font-mono text-[14px]"
                                  />
                                </div>

                                {/* Sell Price */}
                                <div className="col-span-2">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={item.sellPrice}
                                    onKeyDown={(e) =>
                                      handleVariantKeyDown(e, idx)
                                    }
                                    onChange={(e) =>
                                      handleUpdateVariant(
                                        idx,
                                        "sellPrice",
                                        Number(e.target.value),
                                      )
                                    }
                                    className="w-full h-8 bg-slate-50 border border-slate-200 rounded-lg text-center font-bold outline-none focus:border-orange-500 font-mono text-[14px]"
                                  />
                                </div>

                                {/* Barcode input with auto checkbox */}
                                <div className="col-span-3 flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-1.5 h-8">
                                  <input
                                    type="text"
                                    disabled={false}
                                    value={item.barcode}
                                    onKeyDown={(e) =>
                                      handleVariantKeyDown(e, idx)
                                    }
                                    onChange={(e) =>
                                      handleUpdateVariant(
                                        idx,
                                        "barcode",
                                        e.target.value,
                                      )
                                    }
                                    className={cn(
                                      "flex-1 bg-transparent font-mono font-bold outline-none text-[14px] text-center w-0",
                                      item.autoBarcode
                                        ? "text-slate-400 cursor-not-allowed"
                                        : "text-slate-800",
                                    )}
                                    style={{ lineHeight: "20.6667px" }}
                                  />
                                  <input
                                    type="checkbox"
                                    checked={item.autoBarcode}
                                    onChange={(e) =>
                                      handleUpdateVariant(
                                        idx,
                                        "autoBarcode",
                                        e.target.checked,
                                      )
                                    }
                                    className="accent-orange-500 w-3.5 h-3.5 cursor-pointer shrink-0"
                                    title={
                                      lang === "ar"
                                        ? "توليد تلقائي"
                                        : "Auto Generate"
                                    }
                                  />
                                </div>

                                {/* Actions */}
                                <div className="col-span-1 flex justify-center">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteVariant(idx)}
                                    className="p-1 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-100 transition"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Add Row Button */}
                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={handleAddVariantRow}
                              className="text-[11px] font-bold text-orange-600 hover:text-orange-700 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Plus size={12} />
                              {lang === "ar"
                                ? "إضافة سطر متغير جديد"
                                : "Add New Variant Row"}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Extra units */}
                  <div className="w-full mt-2 bg-white rounded-[6px] border border-slate-200 overflow-hidden text-xs font-bold text-slate-700 max-md:order-3">
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formHasExtraUnits}
                          onChange={(e) => setFormHasExtraUnits(e.target.checked)}
                          className="accent-orange-500 w-4 h-4 cursor-pointer"
                        />
                        <span>
                          {lang === "ar"
                            ? "اضافة وحدات مختلفه للصنف ( لترى - دسته ....)"
                            : "Add different units for this item"}
                        </span>
                      </label>
                      <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">
                        {lang === "ar" ? "الوحدة الأساسية : قطعة" : "Base unit: piece"}
                      </span>
                    </div>
                    {(formHasExtraUnits || (productViewMode && formExtraUnits.length > 0)) && (
                      <div className="p-3 space-y-3">
                        {!productViewMode && (
                        <>
                        <div className="text-slate-500">{lang === "ar" ? "بيانات الوحدة الجديدة:" : "New unit details:"}</div>
                        <div className="flex items-end gap-2" dir={lang === "ar" ? "rtl" : "ltr"}>
                          <div className="flex-[1.4] space-y-1">
                            <label className="text-slate-500 block">
                              {lang === "ar" ? "اسم الوحدة" : "Unit name"} <span className="text-rose-500">*</span>
                            </label>
                            <select
                              value={formUnitId}
                              onChange={(e) => setFormUnitId(e.target.value)}
                              className="w-full h-[36px] bg-white border border-slate-200 rounded-[6px] px-2 font-bold outline-none focus:border-orange-400"
                            >
                              <option value="">
                                {lang === "ar" ? "-- اختر من قائمة الوحدات --" : "-- Select unit --"}
                              </option>
                              {units.map((unit) => (
                                <option key={unit.id} value={unit.id}>
                                  {lang === "ar" ? unit.nameAr : unit.nameEn || unit.nameAr}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="flex-1 space-y-1">
                            <label className="text-slate-500 block">
                              {lang === "ar" ? "عدد القطع" : "Pieces"} <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={formUnitPieces}
                              onChange={(e) => setFormUnitPieces(e.target.value)}
                              placeholder={lang === "ar" ? "مثال: 12 (ثلدسته) أو 4 (ثلثري)" : "e.g. 12"}
                              className="w-full h-[36px] bg-white border border-slate-200 rounded-[6px] px-2 text-center font-bold outline-none focus:border-orange-400"
                            />
                          </div>
                          {!productFormReadOnly && (
                            <button
                              type="button"
                              onClick={() => {
                                const unit = units.find((u) => u.id === formUnitId) || units[0];
                                const pieces = Number(formUnitPieces);
                                if (!unit || !Number.isFinite(pieces) || pieces <= 0) {
                                  triggerToast(
                                    lang === "ar"
                                      ? "اختر الوحدة وأدخل عدد القطع"
                                      : "Select a unit and enter piece count",
                                  );
                                  return;
                                }
                                setFormExtraUnits((prev) => [
                                  ...prev,
                                  {
                                    unitId: unit.id,
                                    unitName: lang === "ar" ? unit.nameAr : unit.nameEn || unit.nameAr,
                                    pieces,
                                  },
                                ]);
                                setFormUnitPieces("");
                              }}
                              className="w-10 h-10 rounded-[6px] bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center cursor-pointer shrink-0"
                            >
                              <Plus size={18} />
                            </button>
                          )}
                        </div>
                        </>
                        )}
                        {formExtraUnits.length === 0 ? (
                          <div className="border border-dashed border-slate-200 rounded-[6px] py-4 text-center text-slate-400">
                            {lang === "ar"
                              ? "لم يتم إضافة وحدات إضافية بعد (الوحدة الأساسية: قطعة واحدة)"
                              : "No extra units added yet (base unit: one piece)"}
                          </div>
                        ) : (
                          <div className="border border-slate-200 rounded-[6px] overflow-hidden">
                            {formExtraUnits.map((row, idx) => (
                              <div key={`${row.unitId}-${idx}`} className="flex items-center justify-between px-3 py-2 border-b border-slate-100 last:border-b-0">
                                <span>
                                  {row.unitName} = {row.pieces} {lang === "ar" ? "قطعة" : "pcs"}
                                </span>
                                {!productFormReadOnly && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setFormExtraUnits((prev) => prev.filter((_, i) => i !== idx))
                                    }
                                    className="text-rose-500 cursor-pointer"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Submit / Cancel */}
                  <div className={`flex gap-3 pt-3 border-t border-slate-100 mt-auto pointer-events-auto ${productViewMode ? "justify-end" : "justify-between"}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setProductFormReadOnly(false);
                        setProductViewMode(false);
                        setEditingProduct(null);
                      }}
                      className={`py-2 px-4 font-bold rounded-[6px] text-xs transition cursor-pointer ${productViewMode ? "bg-white text-red-500 border border-slate-200 hover:bg-red-50" : "bg-red-50 hover:bg-red-100 text-red-600 border border-red-100"}`}
                    >
                      {productViewMode
                        ? lang === "ar"
                          ? "← إلغاء ورجوع"
                          : "← Cancel & Back"
                        : lang === "ar"
                          ? "الغاء ورجوع"
                          : "Cancel & Back"}
                    </button>
                    {productFormReadOnly ? null : (
                    <button
                      type="submit"
                      className="py-2 px-5 bg-[#FF6900] hover:bg-orange-600 text-white font-black rounded-[6px] text-xs transition cursor-pointer shadow-md"
                    >
                      {isTransferMode
                        ? lang === "ar"
                          ? "حفظ إذن التحويل بالكامل"
                          : "Save transfer details"
                        : isIssueMode
                          ? lang === "ar"
                            ? "حفظ إذن الصرف بالكامل"
                            : "Save issue details"
                        : isDestructionMode
                          ? lang === "ar"
                            ? "حفظ إذن الاهلاك بالكامل"
                            : "Save destruction details"
                          : lang === "ar"
                            ? "حفظ الصنف بالكامل"
                            : "Save style details"}
                    </button>
                    )}
                  </div>
                </form>
              </motion.div>
            </div>
          )}

          {/* MODAL 3: VIEW TRANSFER DETAIL */}
          {viewingTransfer && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-3xl w-full max-w-3xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                {/* Header with Orange/Brown title bar style — title on the right for Arabic */}
                <div
                  style={{ height: "56px", direction: lang === "ar" ? "rtl" : "ltr" }}
                  className="px-5 border-b border-orange-600 bg-orange-500 text-white flex items-center gap-2"
                >
                  <div className="flex flex-1 items-center gap-3 justify-start">
                    <ArrowRightLeft size={18} />
                    <h3 className="text-sm font-black">
                      {lang === "ar"
                        ? isAdditionMode
                          ? `تفاصيل إذن إضافة: ${viewingTransfer.id}`
                          : isIssueMode
                            ? `تفاصيل إذن صرف: ${viewingTransfer.id}`
                            : `تفاصيل إذن تحويل: ${viewingTransfer.id}`
                        : isAdditionMode
                          ? `Addition Voucher Details: ${viewingTransfer.id}`
                          : isIssueMode
                            ? `Issue Voucher Details: ${viewingTransfer.id}`
                            : `Transfer Permit Details: ${viewingTransfer.id}`}
                    </h3>
                    <span className="text-[10px] bg-orange-600 px-2 py-0.5 rounded-md font-mono">
                      {lang === "ar"
                        ? `تاريخ: ${viewingTransfer.date}`
                        : `Date: ${viewingTransfer.date}`}
                    </span>
                  </div>
                  <button
                    onClick={() => setViewingTransfer(null)}
                    className="p-1.5 hover:bg-orange-600 text-white rounded-lg transition cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Content body */}
                <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-700 font-bold">
                  {/* General metadata grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <span className="text-slate-400 block text-[9.5px] font-bold">
                        {lang === "ar"
                          ? isAdditionMode
                            ? "من حساب"
                            : isIssueMode
                              ? "الفرع / المخزن"
                            : isDestructionMode
                              ? "الفرع / المخزن"
                              : "من فرع"
                          : isAdditionMode
                            ? "From Account"
                            : isIssueMode
                              ? "Branch / Warehouse"
                            : isDestructionMode
                              ? "Branch / Warehouse"
                              : "From Branch"}
                      </span>
                      <span className="text-xs font-black text-slate-800 block mt-1">
                        {viewingTransfer.fromBranch}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <span className="text-slate-400 block text-[9.5px] font-bold">
                        {lang === "ar"
                          ? isAdditionMode
                            ? "الفرع / المخزن"
                            : isIssueMode
                              ? "إلى حساب"
                            : isDestructionMode
                              ? "إلى حساب"
                              : "إلى فرع"
                          : isAdditionMode
                            ? "Branch / Store"
                            : isIssueMode
                              ? "To Account"
                            : isDestructionMode
                              ? "To Account"
                              : "To Branch"}
                      </span>
                      <span className="text-xs font-black text-slate-800 block mt-1">
                        {viewingTransfer.toBranch}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <span className="text-slate-400 block text-[9.5px] font-bold">
                        {lang === "ar"
                          ? isAdditionMode
                            ? "مسؤول الإضافة"
                            : isIssueMode
                              ? "مسؤول الصرف"
                            : isDestructionMode
                              ? "مسؤول الاهلاك"
                              : "مسؤول التحويل"
                          : "User"}
                      </span>
                      <span className="text-xs font-black text-slate-800 block mt-1">
                        {viewingTransfer.username}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                      <span className="text-slate-400 block text-[9.5px] font-bold">
                        {lang === "ar" ? "الحالة" : "Status"}
                      </span>
                      <span
                        className={cn(
                          "inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black border mt-1",
                          viewingTransfer.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : viewingTransfer.status === "rejected"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-amber-50 text-amber-700 border-amber-200",
                        )}
                      >
                        {viewingTransfer.status === "approved"
                          ? lang === "ar"
                            ? "تمت الموافقة"
                            : "Approved"
                          : viewingTransfer.status === "rejected"
                            ? lang === "ar"
                              ? "مرفوض"
                              : "Rejected"
                            : lang === "ar"
                              ? "قيد الانتظار"
                              : "Pending"}
                      </span>
                    </div>
                  </div>

                  {viewingTransfer.notes && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 text-right">
                      <span className="text-slate-400 block text-[10px] font-bold mb-1">
                        {lang === "ar" ? (isDestructionMode ? "سبب الاهلاك:" : "الملاحظات:") : (isDestructionMode ? "Destruction Reason:" : "Notes:")}
                      </span>
                      <p className="text-xs font-bold text-slate-700 leading-relaxed">
                        {viewingTransfer.notes}
                      </p>
                    </div>
                  )}

                  {/* Transfer Items Table */}
                  <div className="space-y-2">
                    <h4 className="text-[11.5px] font-black text-[#0a1945] border-b pb-1.5 flex justify-between items-center w-full">
                      {/* Left Side: Print Type Dropdown */}
                      <div
                        className="flex items-center gap-1.5 text-slate-700 font-sans"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[10px] text-slate-500 font-bold">
                          {lang === "ar" ? "نوع الطباعة:" : "Print Type:"}
                        </span>
                        <select
                          value={tfPrintType}
                          onChange={(e) =>
                            setTfPrintType(
                              e.target.value as "a4" | "a5" | "thermal",
                            )
                          }
                          className="px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[10px] font-bold outline-none focus:border-orange-500 text-slate-800"
                          style={{ width: "125px", marginRight: "0px", marginLeft: "16px" }}
                        >
                          <option value="a4">
                            {lang === "ar" ? "ورق A4" : "A4 Paper"}
                          </option>
                          <option value="a5">
                            {lang === "ar" ? "ورق A5" : "A5 Paper"}
                          </option>
                          <option value="thermal">
                            {lang === "ar"
                              ? "ورق حراري كاشير (80 مم)"
                              : "Thermal Cashier"}
                          </option>
                        </select>
                      </div>
                      {/* Right Side: Title */}
                      <div className="flex items-center gap-1.5 justify-end">
                        <span>
                          {lang === "ar"
                            ? "الأصناف المحولة"
                            : "Transferred Items"}
                        </span>
                        <Package size={14} className="text-orange-500" />
                      </div>
                    </h4>

                    <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                      <table className="w-full text-center border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 text-[10.5px] font-black">
                            <th className="p-3 text-right">
                              {lang === "ar" ? "اسم الصنف" : "Item Name"}
                            </th>
                            <th className="p-3">
                              {lang === "ar" ? "الكود" : "Code"}
                            </th>
                            <th className="p-3">
                              {lang === "ar" ? "الباركود" : "Barcode"}
                            </th>
                            <th className="p-3">
                              {lang === "ar" ? "الكمية" : "Qty"}
                            </th>
                            <th className="p-3">
                              {lang === "ar" ? "سعر الشراء" : "Cost"}
                            </th>
                            <th className="p-3 text-left">
                              {lang === "ar" ? "إجمالي القيمة" : "Subtotal"}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs font-bold text-slate-700">
                          {viewingTransfer.items.map((item: any) => (
                            <tr
                              key={item.id}
                              className="hover:bg-slate-50/50 transition"
                            >
                              <td className="p-3 text-right text-[#0a1945] font-black">
                                {item.nameAr}
                              </td>
                              <td className="p-3 font-mono">{item.code}</td>
                              <td className="p-3 font-mono text-slate-400">
                                {item.barcode}
                              </td>
                              <td className="p-3 font-bold text-slate-900">
                                {item.quantity}
                              </td>
                              <td className="p-3 font-mono text-slate-600">
                                {item.buyPrice} {lang === "ar" ? "ج.م" : "EGP"}
                              </td>
                              <td className="p-3 text-left font-mono text-emerald-600 font-extrabold">
                                {(
                                  item.quantity * item.buyPrice
                                ).toLocaleString()}{" "}
                                {lang === "ar" ? "ج.م" : "EGP"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-50 font-black border-t border-slate-200 text-xs text-slate-800">
                            <td
                              colSpan={3}
                              className="p-3 text-right font-black"
                            >
                              {lang === "ar" ? "الإجماليات:" : "Totals:"}
                            </td>
                            <td className="p-3 text-slate-900">
                              {viewingTransfer.items.reduce(
                                (sum: number, i: any) => sum + i.quantity,
                                0,
                              )}
                            </td>
                            <td className="p-3"></td>
                            <td className="p-3 text-left text-emerald-600 font-black">
                              {viewingTransfer.items
                                .reduce(
                                  (sum: number, i: any) =>
                                    sum + i.quantity * i.buyPrice,
                                  0,
                                )
                                .toLocaleString()}{" "}
                              {lang === "ar" ? "ج.م" : "EGP"}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Footer action buttons */}
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setViewingTransfer(null)}
                    className="w-[130px] py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-black rounded-lg text-xs transition cursor-pointer flex items-center justify-center"
                  >
                    {lang === "ar" ? "إغلاق النافذة" : "Close"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      printTransferOrder(viewingTransfer, tfPrintType)
                    }
                    className="w-[130px] py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-lg text-xs transition cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                  >
                    <Printer size={13} />
                    {lang === "ar" ? "طباعة" : "Print"}
                  </button>
                  {viewingTransfer.status === "pending" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          void handleApproveStockDoc(viewingTransfer);
                        }}
                        className="w-[140px] py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-lg text-xs transition cursor-pointer shadow-sm flex items-center justify-center"
                      >
                        {lang === "ar" ? "موافقة المستلم" : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void handleCancelStockDoc(viewingTransfer);
                        }}
                        className="w-[120px] py-2 bg-red-500 hover:bg-red-600 text-white font-black rounded-lg text-xs transition cursor-pointer shadow-sm flex items-center justify-center"
                      >
                        {lang === "ar" ? "رفض الطلب" : "Reject"}
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            </div>
          )}

          {/* MODAL 4: CREATE / EDIT TRANSFER ORDER */}
          {transferFormOpen && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-3xl w-full max-w-4xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              >
                {/* Header — Studio transfer modal */}
                <div
                  style={{ height: "56px", direction: lang === "ar" ? "rtl" : "ltr" }}
                  className="px-5 border-b border-orange-600 bg-orange-500 text-white flex items-center gap-2"
                >
                  <div className="flex flex-1 items-center gap-2 justify-start">
                    <ArrowRightLeft size={18} />
                    <h3 className="text-md font-black">
                      {transferFormEditingId
                        ? lang === "ar"
                          ? isAdditionMode
                            ? `تعديل إذن إضافة أصناف رقم: ${transferFormEditingId}`
                            : isIssueMode
                              ? `تعديل إذن صرف أصناف رقم: ${transferFormEditingId}`
                              : `تعديل إذن تحويل أصناف رقم: ${transferFormEditingId}`
                          : isAdditionMode
                            ? `Edit Item Addition Voucher: ${transferFormEditingId}`
                            : isIssueMode
                              ? `Edit Item Issue Voucher: ${transferFormEditingId}`
                              : `Edit Item Transfer Order: ${transferFormEditingId}`
                        : lang === "ar"
                          ? isAdditionMode
                            ? "إذن إضافة أصناف جديد"
                            : isIssueMode
                              ? "إذن صرف أصناف جديد"
                            : isDestructionMode
                              ? "إذن اهلاك أصناف جديد"
                              : "إضافة إذن تحويل جديد"
                          : isAdditionMode
                            ? "New Item Addition Voucher"
                            : isIssueMode
                              ? "New Item Issue Voucher"
                            : isDestructionMode
                              ? "New Item Destruction Voucher"
                              : "Add New Transfer Permit"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTransferFormOpen(false)}
                    className="p-1.5 bg-orange-600/50 hover:bg-orange-600/80 text-white rounded-lg transition cursor-pointer shrink-0"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Content body */}
                <form
                  onSubmit={handleSaveTransferOrder}
                  className="overflow-y-auto flex-1 p-6 space-y-6 text-xs text-slate-700 font-bold"
                >
                  {/* Two-row Excel Style Form Layout */}
                  <div
                    style={{ marginTop: "-18px" }}
                    className="bg-slate-50 p-3 rounded-2xl border border-slate-150 grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-3"
                  >
                    {/* Right Column: 8 columns width */}
                    <div className="md:col-span-8 space-y-3">
                      {/* From Branch dropdown */}
                      <div className={`flex items-center gap-2 ${lang === "ar" ? "text-right" : "text-left"}`}>
                        <label className={`text-[#0a1945] font-black text-[10px] shrink-0 ${lang === "ar" ? "text-right" : "text-left"} w-[95px]`}>
                          {lang === "ar"
                            ? isAdditionMode
                              ? "من حساب:"
                              : isIssueMode
                                ? "الفرع / المخزن:"
                              : isDestructionMode
                                ? "الفرع / المخزن:"
                                : "من فرع (المُرسل):"
                            : isAdditionMode
                              ? "From Account:"
                              : isIssueMode
                                ? "Branch / Warehouse:"
                              : isDestructionMode
                                ? "Branch / Warehouse:"
                                : "From Branch:"}
                        </label>
                        <select
                          value={tfFromBranch}
                          onChange={(e) => setTfFromBranch(e.target.value)}
                          className="flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 font-bold text-slate-700 text-[11px]"
                          style={{ marginRight: "0px", paddingRight: "10px", paddingLeft: "2px" }}
                        >
                          {(isAdditionMode ? accountsList : branchesList).map(
                            (b) => (
                              <option key={b} value={b}>
                                {b}
                              </option>
                            ),
                          )}
                        </select>
                      </div>

                      {/* To Branch dropdown */}
                      <div className={`flex items-center gap-2 ${lang === "ar" ? "text-right" : "text-left"}`}>
                        <label className={`text-[#0a1945] font-black text-[10px] shrink-0 ${lang === "ar" ? "text-right" : "text-left"} w-[95px]`}>
                          {lang === "ar"
                            ? isAdditionMode
                              ? "الفرع / المخزن:"
                              : isIssueMode
                                ? "إلى حساب:"
                              : isDestructionMode
                                ? "إلى حساب:"
                                : "إلى فرع (المُستقبِل):"
                            : isAdditionMode
                              ? "Branch / Warehouse:"
                              : isIssueMode
                                ? "To Account:"
                              : isDestructionMode
                                ? "To Account:"
                                : "To Branch:"}
                        </label>
                        <select
                          value={tfToBranch}
                          onChange={(e) => setTfToBranch(e.target.value)}
                          disabled={isDestructionMode}
                          className={cn(
                            "flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 font-bold text-slate-700 text-[11px]",
                            isDestructionMode && "bg-slate-100 cursor-not-allowed"
                          )}
                          style={{ marginRight: "0px", width: "163px", paddingRight: "10px", paddingLeft: "2px" }}
                        >
                          {isDestructionMode ? (
                            <option value="اهلاك الاصناف">
                              {lang === "ar" ? "اهلاك الاصناف" : "Item Destruction"}
                            </option>
                          ) : (
                            ((isIssueMode || isDestructionMode) ? accountsList : branchesList).map(
                              (b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ),
                            )
                          )}
                        </select>
                      </div>

                      {/* Notes input */}
                      <div className={`flex items-start gap-2 ${lang === "ar" ? "text-right" : "text-left"} w-full`}>
                        <label
                          className={`text-[#0a1945] font-black text-[10px] shrink-0 ${lang === "ar" ? "text-right" : "text-left"} mt-1 w-[85px]`}
                          style={{ height: "17.3281px" }}
                        >
                          {lang === "ar"
                            ? isDestructionMode
                              ? "سبب الاهلاك:"
                              : "ملاحظات:"
                            : isDestructionMode
                              ? "Destruction Reason:"
                              : "Notes:"}
                        </label>
                        <textarea
                          value={tfNotes}
                          onChange={(e) => setTfNotes(e.target.value)}
                          required={isDestructionMode}
                          placeholder={
                            lang === "ar"
                              ? isDestructionMode
                                ? "اكتب سبب الاهلاك..."
                                : "ملاحظات..."
                              : isDestructionMode
                                ? "Enter destruction reason..."
                                : "Notes..."
                          }
                          className="flex-1 px-2.5 py-1 min-h-[32px] bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 font-bold text-slate-700 text-[11px] resize-none"
                        />
                      </div>
                    </div>

                    {/* Left Column: 4 columns width */}
                    <div className="md:col-span-4 space-y-3">
                      {/* Status Dropdown */}
                      <div className={`flex items-center gap-2 ${lang === "ar" ? "text-right" : "text-left"}`}>
                        <label className={`text-[#0a1945] font-black text-[10px] shrink-0 ${lang === "ar" ? "text-right" : "text-left"} w-[85px]`}>
                          {lang === "ar"
                            ? "حالة الاعتماد:"
                            : "Approval Status:"}
                        </label>
                        <select
                          value={tfStatus}
                          onChange={(e) => setTfStatus(e.target.value)}
                          className="flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 font-bold text-slate-700 text-[11px]"
                        >
                          <option value="pending">
                            {lang === "ar" ? "قيد الانتظار" : "Pending"}
                          </option>
                          <option value="approved">
                            {lang === "ar" ? "معتمد ومقبول" : "Approved"}
                          </option>
                          <option value="rejected">
                            {lang === "ar" ? "مرفوض" : "Rejected"}
                          </option>
                        </select>
                      </div>

                      {/* Date input */}
                      <div className={`flex items-center gap-2 ${lang === "ar" ? "text-right" : "text-left"}`}>
                        <label className={`text-[#0a1945] font-black text-[10px] shrink-0 ${lang === "ar" ? "text-right" : "text-left"} w-[85px]`}>
                          {lang === "ar"
                            ? isAdditionMode
                              ? "تاريخ الإضافة:"
                              : isIssueMode
                                ? "تاريخ الصرف:"
                              : isDestructionMode
                                ? "تاريخ الاهلاك:"
                                : "تاريخ التحويل:"
                            : isAdditionMode
                              ? "Addition Date:"
                              : isIssueMode
                                ? "Issue Date:"
                              : isDestructionMode
                                ? "Destruction Date:"
                                : "Transfer Date:"}
                        </label>
                        <input
                          type="date"
                          required
                          value={tfDate}
                          onChange={(e) => setTfDate(e.target.value)}
                          className="flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 font-mono text-center font-bold text-[11px]"
                          style={{ height: "33px" }}
                        />
                      </div>

                      {/* Username input */}
                      <div className={`flex items-center gap-2 ${lang === "ar" ? "text-right" : "text-left"}`}>
                        <label className={`text-[#0a1945] font-black text-[10px] shrink-0 ${lang === "ar" ? "text-right" : "text-left"} w-[85px]`}>
                          {lang === "ar" ? "مُعد الإذن:" : "Prepared By:"}
                        </label>
                        <input
                          type="text"
                          required
                          value={tfUsername}
                          onChange={(e) => setTfUsername(e.target.value)}
                          className="flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 font-bold text-slate-700 text-[11px]"
                          style={{ width: "159px", height: "30.6406px" }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Add Items Sub-Screen (Interactive) */}
                  <div
                    style={{ marginTop: "-11px", marginBottom: "6px" }}
                    className="bg-[#fcf8f2] p-3 rounded-2xl border border-orange-100 space-y-2"
                  >
                    <h4
                      className="text-[12px] font-black text-orange-700 border-b border-orange-100 pb-1 flex justify-between items-center w-full"
                      style={{ direction: lang === "ar" ? "rtl" : "ltr" }}
                    >
                      {/* Right side in Arabic: Title */}
                      <div className="flex items-center gap-1.5">
                        <Plus size={14} className="text-orange-500" />
                        <span>
                          {lang === "ar" ? "اختيار الأصناف" : "Select items"}
                        </span>
                      </div>
                      {/* Left side in Arabic: Print Type */}
                      <div
                        className="flex items-center gap-1.5 text-slate-700 font-sans"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[10px] text-slate-500 font-bold">
                          {lang === "ar" ? "نوع الطباعة:" : "Print Type:"}
                        </span>
                        <select
                          value={tfPrintType}
                          onChange={(e) =>
                            setTfPrintType(
                              e.target.value as "a4" | "a5" | "thermal",
                            )
                          }
                          className="px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[10px] font-bold outline-none focus:border-orange-500 text-slate-800"
                          style={{ width: "125px", marginRight: "0px", marginLeft: "16px" }}
                        >
                          <option value="a4">
                            {lang === "ar" ? "ورق A4" : "A4 Paper"}
                          </option>
                          <option value="a5">
                            {lang === "ar" ? "ورق A5" : "A5 Paper"}
                          </option>
                          <option value="thermal">
                            {lang === "ar"
                              ? "ورق حراري كاشير (80 مم)"
                              : "Thermal Cashier"}
                          </option>
                        </select>
                      </div>
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                      {/* Product Search Input with Autocomplete */}
                      <div className="flex items-center justify-between gap-2 md:col-span-2 relative text-right">
                        <div className="relative w-full">
                          <input
                            ref={tfProductSearchInputRef}
                            type="text"
                            value={tfProductSearchQuery}
                            onChange={(e) => {
                              setTfProductSearchQuery(e.target.value);
                              setTfSelectedProductId("");
                              setTfProductHighlightedIndex(0);
                              setTfProductSearchFocused(true);
                            }}
                            onFocus={() => {
                              setTfProductSearchFocused(true);
                              setTfProductHighlightedIndex(0);
                            }}
                            onBlur={() => {
                              // Small timeout so onMouseDown executes first
                              setTimeout(
                                () => setTfProductSearchFocused(false),
                                200,
                              );
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "ArrowDown") {
                                e.preventDefault();
                                setTfProductHighlightedIndex((prev) =>
                                  tfFilteredProductsList.length > 0
                                    ? (prev + 1) % tfFilteredProductsList.length
                                    : 0,
                                );
                              } else if (e.key === "ArrowUp") {
                                e.preventDefault();
                                setTfProductHighlightedIndex((prev) =>
                                  tfFilteredProductsList.length > 0
                                    ? (prev -
                                        1 +
                                        tfFilteredProductsList.length) %
                                      tfFilteredProductsList.length
                                    : 0,
                                );
                              } else if (e.key === "Enter") {
                                e.preventDefault();
                                if (tfFilteredProductsList.length > 0) {
                                  const selectedProduct =
                                    tfFilteredProductsList[
                                      tfProductHighlightedIndex
                                    ];
                                  handleSelectProduct(selectedProduct);
                                }
                              } else if (e.key === "Escape") {
                                setTfProductSearchFocused(false);
                              }
                            }}
                            placeholder={
                              lang === "ar"
                                ? "ابحث بالاسم، باركود، أو موديل..."
                                : "Search by name, barcode, or model..."
                            }
                            className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 font-bold text-slate-700 text-[13px]"
                          />

                          {/* Autocomplete suggestions dropdown */}
                          {tfProductSearchFocused &&
                            tfFilteredProductsList.length > 0 && (
                              <div className="absolute left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl divide-y divide-slate-100 text-right">
                                {tfFilteredProductsList.map(
                                  (p: any, idx: number) => (
                                    <div
                                      key={p.id}
                                      onMouseDown={() => handleSelectProduct(p)}
                                      onMouseEnter={() =>
                                        setTfProductHighlightedIndex(idx)
                                      }
                                      className={cn(
                                        "px-3 py-2 cursor-pointer text-xs flex justify-between items-center transition-colors font-bold",
                                        idx === tfProductHighlightedIndex
                                          ? "bg-orange-50 text-orange-950"
                                          : "text-slate-700 hover:bg-slate-50",
                                      )}
                                    >
                                      <div className="text-left font-mono text-slate-400 text-[10px]">
                                        {p.barcode} |{" "}
                                        {lang === "ar"
                                          ? `رصيد: ${p.qty !== undefined ? p.qty : 10}`
                                          : `Stock: ${p.qty !== undefined ? p.qty : 10}`}
                                      </div>
                                      <div className="text-right flex flex-col">
                                        <span className="text-slate-900">
                                          {p.nameAr}
                                        </span>
                                        <span className="text-[10px] text-slate-400 font-mono font-medium">
                                          {p.code}
                                        </span>
                                      </div>
                                    </div>
                                  ),
                                )}
                              </div>
                            )}
                        </div>
                      </div>

                      {/* Display read-only current stock/balance */}
                      <div className="flex items-center justify-between gap-2 text-center">
                        <label className="text-slate-500 font-bold text-[12px] shrink-0 text-right">
                          {lang === "ar" ? "الرصيد:" : "Stock:"}
                        </label>
                        <div className="w-[60%] px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg font-mono font-black text-slate-800 text-center text-[13px]">
                          {selectedProductObj
                            ? selectedProductObj.qty !== undefined
                              ? selectedProductObj.qty
                              : 10
                            : 0}{" "}
                          {lang === "ar" ? "قطعة" : "pcs"}
                        </div>
                      </div>

                      {/* Quantity input to transfer */}
                      <div className="flex items-center justify-between gap-2 text-center">
                        <label className="text-slate-500 font-bold text-[12px] shrink-0 text-right">
                          {lang === "ar" ? "الكمية:" : "Qty:"}
                        </label>
                        <input
                          ref={tfQtyInputRef}
                          type="number"
                          min="1"
                          value={tfItemQty || ""}
                          onChange={(e) =>
                            setTfItemQty(e.target.value === "" ? "" : Math.max(1, Number(e.target.value)))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault(); // Prevents saving the main order form
                              handleAddItemToTransfer();
                            }
                          }}
                          className="w-[60%] px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-orange-500 font-mono text-center font-bold text-[13px]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Transfer Items Table */}
                  <div className="space-y-2">
                    <h4 className="text-[11.5px] font-black text-slate-800 border-b pb-1.5 text-right">
                      {lang === "ar"
                        ? isAdditionMode
                          ? "جدول بنود الإضافة"
                          : isIssueMode
                            ? "جدول بنود الصرف"
                          : isDestructionMode
                            ? "جدول بنود الاهلاك"
                            : "جدول بنود التحويل"
                        : isAdditionMode
                          ? "Addition Items Log"
                          : isIssueMode
                            ? "Issue Items Log"
                          : isDestructionMode
                            ? "Destruction Items Log"
                            : "Transfer Items Log"}
                    </h4>
                    <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                      <table className="w-full text-center border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-700 border-b border-slate-200 text-[10.5px] font-black">
                            <th className="p-2.5 text-right">
                              {lang === "ar" ? "اسم الصنف" : "Item Name"}
                            </th>
                            <th className="p-2.5">
                              {lang === "ar" ? "الكود" : "Code"}
                            </th>
                            <th className="p-2.5">
                              {lang === "ar" ? "الباركود" : "Barcode"}
                            </th>
                            <th className="p-2.5">
                              {lang === "ar"
                                ? "الكمية المحولة"
                                : "Transfer Qty"}
                            </th>
                            <th className="p-2.5">
                              {lang === "ar" ? "سعر الشراء" : "Purchase Cost"}
                            </th>
                            <th className="p-2.5">
                              {lang === "ar" ? "إجمالي القيمة" : "Total Value"}
                            </th>
                            <th className="p-2.5">
                              {lang === "ar"
                                ? isAdditionMode
                                  ? "الرصيد قبل الإضافة"
                                  : isIssueMode
                                    ? "الرصيد قبل الصرف"
                                  : isDestructionMode
                                    ? "الرصيد قبل الاهلاك"
                                    : "الرصيد قبل التحويل"
                                : "Stock Before"}
                            </th>
                            <th className="p-2.5 w-[50px]"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs font-bold text-slate-700">
                          {tfItems.length === 0 ? (
                            <tr>
                              <td
                                colSpan={8}
                                className="p-8 text-center text-slate-400 font-bold"
                              >
                                {lang === "ar"
                                  ? "يرجى اختيار وإضافة أصناف لجدول التحويل أعلاه"
                                  : "No items added to this permit yet"}
                              </td>
                            </tr>
                          ) : (
                            tfItems.map((item, index) => (
                              <tr
                                key={item.id}
                                className="hover:bg-slate-50/50 transition"
                              >
                                <td className="p-2.5 text-right text-[#0a1945] font-black">
                                  {item.nameAr}
                                </td>
                                <td className="p-2.5 font-mono">{item.code}</td>
                                <td className="p-2.5 font-mono text-slate-400">
                                  {item.barcode}
                                </td>
                                <td className="p-2.5">
                                  <input
                                    type="number"
                                    min="1"
                                    value={item.quantity || ""}
                                    onChange={(e) => {
                                      const val = e.target.value === "" ? "" : Math.max(1, Number(e.target.value));
                                      const updated = [...tfItems];
                                      updated[index].quantity = val;
                                      setTfItems(updated);
                                    }}
                                    className="w-16 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono font-bold"
                                  />
                                </td>
                                <td className="p-2.5 font-mono text-slate-600">
                                  {item.buyPrice}{" "}
                                  {lang === "ar" ? "ج.م" : "EGP"}
                                </td>
                                <td className="p-2.5 font-mono text-emerald-600">
                                  {(
                                    item.quantity * item.buyPrice
                                  ).toLocaleString()}{" "}
                                  {lang === "ar" ? "ج.م" : "EGP"}
                                </td>
                                <td className="p-2.5 font-mono text-slate-400">
                                  {item.currentStock}{" "}
                                  {lang === "ar" ? "قطعة" : "pcs"}
                                </td>
                                <td className="p-2.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTfItems(
                                        tfItems.filter((i) => i.id !== item.id),
                                      )
                                    }
                                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                    title={
                                      lang === "ar"
                                        ? "حذف من التحويل"
                                        : "Remove from transfer"
                                    }
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-50 font-black border-t border-slate-200 text-xs text-slate-800">
                            <td
                              colSpan={3}
                              className="p-3 text-right font-black"
                            >
                              {lang === "ar" ? "الإجماليات:" : "Totals:"}
                            </td>
                            <td className="p-3 text-slate-900">
                              {tfItems.reduce((sum, i) => sum + i.quantity, 0)}{" "}
                              {lang === "ar" ? "قطع" : "pcs"}
                            </td>
                            <td className="p-3"></td>
                            <td className="p-3 text-emerald-600">
                              {tfItems
                                .reduce(
                                  (sum, i) => sum + i.quantity * i.buyPrice,
                                  0,
                                )
                                .toLocaleString()}{" "}
                              {lang === "ar" ? "ج.م" : "EGP"}
                            </td>
                            <td colSpan={2} className="p-3"></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  {/* Form actions footer — Studio */}
                  <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setTransferFormOpen(false)}
                      className="flex items-center justify-center gap-1.5 px-3 sm:px-4 h-[32px] border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[5px] text-[12px] font-bold transition cursor-pointer"
                    >
                      {lang === "ar" ? "الغاء ورجوع" : "Cancel & Return"}
                    </button>
                    <button
                      type="submit"
                      className="w-[85px] sm:w-[110px] h-[32px] bg-[#FF6900] hover:bg-[#e05d00] text-white font-black rounded-[5px] text-[12px] transition cursor-pointer shadow-md"
                    >
                      {lang === "ar" ? "حفظ" : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAndPrintTransferOrder}
                      className="w-[115px] sm:w-[140px] h-[32px] bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-[5px] text-[12px] transition cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Printer size={13} />
                      {lang === "ar" ? "حفظ وطباعة" : "Save & Print"}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 left-5 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl z-[200] animate-bounce flex items-center gap-2 text-xs font-bold font-sans">
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Container Header */}
      <div
        className={cn(
          "bg-white border border-[#eaeff2] rounded-3xl p-6 shadow-xs",
          lang === "ar" && "rtl font-[Cairo]",
        )}
      >
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#eaeff2] pb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Package className="text-orange-500 w-5 h-5" />
              <span>
                {lang === "ar"
                  ? "تصنيفات وتكويد المنتجات"
                  : "Product Classifications Matrix"}
              </span>
            </h3>
            <p className="text-slate-400 text-xs mt-0.5">
              {lang === "ar"
                ? "إدارة الأقسام والبراندات ومجموعات الأصناف، المقاسات والألوان بالتفصيل لتسهيل فرز المخازن وفواتير المبيعات."
                : "Manage product divisions, brands, collections, sizes and colors globally for seamless warehousing filtering."}
            </p>
          </div>

          <div className="flex gap-2">
            <span
              className="bg-orange-50 text-orange-600 text-xs font-black px-3 py-1.5 rounded-xl border border-orange-100"
              style={{ textAlign: "center" }}
            >
              {lang === "ar" ? "7 تصنيفات رئيسية" : "7 Core Metrics"}
            </span>
          </div>
        </div>

        {/* 7 Grid Classifications Layout (Replicating Org Structure format) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          {/* Card 1: الأقسام */}
          {(!maximizedBox || maximizedBox === "division") && (
            <div
              className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === "division" ? "col-span-1 md:col-span-2 lg:col-span-3" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between border-b pb-2.5" dir="ltr">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCatMaximize("division")}
                      className={maximizedBox === "division" ? catCircleBtnFill : catCircleBtnOutline}
                      title={maximizedBox === "division" ? (lang === "ar" ? "تصغير" : "Minimize") : (lang === "ar" ? "تكبير" : "Maximize")}
                    >
                      {maximizedBox === "division" ? (
                        <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCatData("division")}
                      className={catCircleBtnFill}
                      title={catDataCollapsed.division ? (lang === "ar" ? "عرض البيانات" : "Show data") : (lang === "ar" ? "إخفاء البيانات" : "Hide data")}
                    >
                      {catDataCollapsed.division ? (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd("division")}
                      className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={3} />
                      <span>{lang === "ar" ? "إضافة" : "Add"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-[13.8px] font-black text-slate-700">
                      {lang === "ar" ? "الأقسام الرئيسية" : "Divisions"}
                    </h4>
                    <span className="bg-blue-50 text-[#0a1945] text-[11.5px] font-bold px-2 py-0.5 rounded border border-blue-100">
                      {divisions.length}
                    </span>
                  </div>
                </div>

                {catSearchOpen.division && (
                <div className="pt-2">
                  <div className="relative w-full" dir="ltr">
                    <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                    <input
                      type="text"
                      value={searchDivision}
                      onChange={(e) => setSearchDivision(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "البحث والتصفية..."
                          : "Search and filter..."
                      }
                      className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                      autoFocus
                    />
                    {searchDivision && (
                      <button
                        type="button"
                        onClick={() => setSearchDivision("")}
                        className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
                )}

                {!catDataCollapsed.division && (
                <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                  {filteredDivisions.map((div) => (
                    <div
                      key={div.id}
                      dir="ltr"
                      className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit("division", div)}
                          className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "تعديل" : "Edit"}
                        >
                          <Edit2 size={11} strokeWidth={3} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete("division", div.id)}
                          className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "حذف" : "Delete"}
                        >
                          <Trash2 size={11} strokeWidth={3} />
                        </button>
                      </div>
                      <div className="flex-1 text-right min-w-0">
                        <p className="font-bold text-slate-800">
                          {lang === "ar" ? div.nameAr : div.nameEn}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          ID: {div.id}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            </div>
          )}

          {/* Card 2: المجموعات */}
          {(!maximizedBox || maximizedBox === "group") && (
            <div
              className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === "group" ? "col-span-1 md:col-span-2 lg:col-span-3" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between border-b pb-2.5" dir="ltr">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCatMaximize("group")}
                      className={maximizedBox === "group" ? catCircleBtnFill : catCircleBtnOutline}
                      title={maximizedBox === "group" ? (lang === "ar" ? "تصغير" : "Minimize") : (lang === "ar" ? "تكبير" : "Maximize")}
                    >
                      {maximizedBox === "group" ? (
                        <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCatData("group")}
                      className={catCircleBtnFill}
                      title={catDataCollapsed.group ? (lang === "ar" ? "عرض البيانات" : "Show data") : (lang === "ar" ? "إخفاء البيانات" : "Hide data")}
                    >
                      {catDataCollapsed.group ? (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd("group")}
                      className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={3} />
                      <span>{lang === "ar" ? "إضافة" : "Add"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-[13.8px] font-black text-slate-700">
                      {lang === "ar" ? "المجموعات الفرعية" : "Product Groups"}
                    </h4>
                    <span className="bg-purple-50 text-purple-700 text-[11.5px] font-bold px-2 py-0.5 rounded border border-purple-100">
                      {groups.length}
                    </span>
                  </div>
                </div>

                {catSearchOpen.group && (
                <div className="pt-2">
                  <div className="relative w-full" dir="ltr">
                    <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                    <input
                      type="text"
                      value={searchGroup}
                      onChange={(e) => setSearchGroup(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "البحث والتصفية..."
                          : "Search and filter..."
                      }
                      className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                      autoFocus
                    />
                    {searchGroup && (
                      <button
                        type="button"
                        onClick={() => setSearchGroup("")}
                        className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
                )}

                {!catDataCollapsed.group && (
                <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                  {filteredGroups.map((grp) => (
                    <div
                      key={grp.id}
                      dir="ltr"
                      className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit("group", grp)}
                          className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "تعديل" : "Edit"}
                        >
                          <Edit2 size={11} strokeWidth={3} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete("group", grp.id)}
                          className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "حذف" : "Delete"}
                        >
                          <Trash2 size={11} strokeWidth={3} />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 justify-end flex-1 min-w-0">
                        <div className="text-right min-w-0">
                          <p className="font-bold text-slate-800">
                            {lang === "ar" ? grp.nameAr : grp.nameEn}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            ID: {grp.id}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "w-3 h-3 rounded-full shrink-0",
                            grp.color,
                          )}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            </div>
          )}

          {/* Card 3: العلامات التجارية */}
          {(!maximizedBox || maximizedBox === "brand") && (
            <div
              className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === "brand" ? "col-span-1 md:col-span-2 lg:col-span-3" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between border-b pb-2.5" dir="ltr">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCatMaximize("brand")}
                      className={maximizedBox === "brand" ? catCircleBtnFill : catCircleBtnOutline}
                      title={maximizedBox === "brand" ? (lang === "ar" ? "تصغير" : "Minimize") : (lang === "ar" ? "تكبير" : "Maximize")}
                    >
                      {maximizedBox === "brand" ? (
                        <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCatData("brand")}
                      className={catCircleBtnFill}
                      title={catDataCollapsed.brand ? (lang === "ar" ? "عرض البيانات" : "Show data") : (lang === "ar" ? "إخفاء البيانات" : "Hide data")}
                    >
                      {catDataCollapsed.brand ? (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd("brand")}
                      className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={3} />
                      <span>{lang === "ar" ? "إضافة" : "Add"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-[13.8px] font-black text-slate-700">
                      {lang === "ar" ? "العلامات التجارية" : "Brands"}
                    </h4>
                    <span className="bg-amber-50 text-amber-700 text-[11.5px] font-bold px-2 py-0.5 rounded border border-amber-100">
                      {brands.length}
                    </span>
                  </div>
                </div>

                {catSearchOpen.brand && (
                <div className="pt-2">
                  <div className="relative w-full" dir="ltr">
                    <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                    <input
                      type="text"
                      value={searchBrand}
                      onChange={(e) => setSearchBrand(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "البحث والتصفية..."
                          : "Search and filter..."
                      }
                      className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                      autoFocus
                    />
                    {searchBrand && (
                      <button
                        type="button"
                        onClick={() => setSearchBrand("")}
                        className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
                )}

                {!catDataCollapsed.brand && (
                <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                  {filteredBrands.map((brd) => (
                    <div
                      key={brd.id}
                      dir="ltr"
                      className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit("brand", brd)}
                          className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "تعديل" : "Edit"}
                        >
                          <Edit2 size={11} strokeWidth={3} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete("brand", brd.id)}
                          className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "حذف" : "Delete"}
                        >
                          <Trash2 size={11} strokeWidth={3} />
                        </button>
                      </div>
                      <div className="flex-1 text-right min-w-0">
                        <p className="font-bold text-slate-800">
                          {lang === "ar" ? brd.nameAr : brd.nameEn}
                        </p>
                        <p className="text-[10px] text-slate-400 font-semibold">
                          {lang === "ar"
                            ? `البلد الأصلي: ${brd.country}`
                            : `Origin: ${brd.country}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            </div>
          )}

          {/* Card 4: البند */}
          {(!maximizedBox || maximizedBox === "item") && (
            <div
              className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === "item" ? "col-span-1 md:col-span-2 lg:col-span-3" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between border-b pb-2.5" dir="ltr">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCatMaximize("item")}
                      className={maximizedBox === "item" ? catCircleBtnFill : catCircleBtnOutline}
                      title={maximizedBox === "item" ? (lang === "ar" ? "تصغير" : "Minimize") : (lang === "ar" ? "تكبير" : "Maximize")}
                    >
                      {maximizedBox === "item" ? (
                        <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCatData("item")}
                      className={catCircleBtnFill}
                      title={catDataCollapsed.item ? (lang === "ar" ? "عرض البيانات" : "Show data") : (lang === "ar" ? "إخفاء البيانات" : "Hide data")}
                    >
                      {catDataCollapsed.item ? (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd("item")}
                      className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={3} />
                      <span>{lang === "ar" ? "إضافة" : "Add"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-[13.8px] font-black text-slate-700">
                      {lang === "ar" ? "البند والأصناف" : "Items"}
                    </h4>
                    <span className="bg-emerald-50 text-emerald-750 text-[11.5px] font-bold px-2 py-0.5 rounded border border-emerald-100">
                      {items.length}
                    </span>
                  </div>
                </div>

                {catSearchOpen.item && (
                <div className="pt-2">
                  <div className="relative w-full" dir="ltr">
                    <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                    <input
                      type="text"
                      value={searchItem}
                      onChange={(e) => setSearchItem(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "البحث والتصفية..."
                          : "Search and filter..."
                      }
                      className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                      autoFocus
                    />
                    {searchItem && (
                      <button
                        type="button"
                        onClick={() => setSearchItem("")}
                        className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
                )}

                {!catDataCollapsed.item && (
                <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                  {filteredItems.map((item) => {
                    const div = divisions.find((d) => d.id === item.divisionId);
                    const divLabel = div
                      ? lang === "ar"
                        ? div.nameAr
                        : div.nameEn
                      : "";
                    return (
                      <div
                        key={item.id}
                        dir="ltr"
                        className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit("item", item)}
                            className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                            title={lang === "ar" ? "تعديل" : "Edit"}
                          >
                            <Edit2 size={11} strokeWidth={3} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete("item", item.id)}
                            className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                            title={lang === "ar" ? "حذف" : "Delete"}
                          >
                            <Trash2 size={11} strokeWidth={3} />
                          </button>
                        </div>
                        <div className="flex-1 text-right min-w-0">
                          <p className="font-bold text-slate-800">
                            {lang === "ar" ? item.nameAr : item.nameEn}
                          </p>
                          <p className="text-[10px] text-orange-500 font-semibold">
                            {lang === "ar"
                              ? `القسم: ${divLabel}`
                              : `Division: ${divLabel}`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
            </div>
          )}

          {/* Card 5: المقاسات */}
          {(!maximizedBox || maximizedBox === "size") && (
            <div
              className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === "size" ? "col-span-1 md:col-span-2 lg:col-span-3" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between border-b pb-2.5" dir="ltr">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCatMaximize("size")}
                      className={maximizedBox === "size" ? catCircleBtnFill : catCircleBtnOutline}
                      title={maximizedBox === "size" ? (lang === "ar" ? "تصغير" : "Minimize") : (lang === "ar" ? "تكبير" : "Maximize")}
                    >
                      {maximizedBox === "size" ? (
                        <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCatData("size")}
                      className={catCircleBtnFill}
                      title={catDataCollapsed.size ? (lang === "ar" ? "عرض البيانات" : "Show data") : (lang === "ar" ? "إخفاء البيانات" : "Hide data")}
                    >
                      {catDataCollapsed.size ? (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd("size")}
                      className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={3} />
                      <span>{lang === "ar" ? "إضافة" : "Add"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-[13.8px] font-black text-slate-700">
                      {lang === "ar" ? "المقاسات المتاحة" : "Sizes"}
                    </h4>
                    <span className="bg-rose-50 text-rose-700 text-[11.5px] font-bold px-2 py-0.5 rounded border border-rose-100">
                      {sizes.length}
                    </span>
                  </div>
                </div>

                {catSearchOpen.size && (
                <div className="pt-2">
                  <div className="relative w-full" dir="ltr">
                    <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                    <input
                      type="text"
                      value={searchSize}
                      onChange={(e) => setSearchSize(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "البحث والتصفية..."
                          : "Search and filter..."
                      }
                      className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                      autoFocus
                    />
                    {searchSize && (
                      <button
                        type="button"
                        onClick={() => setSearchSize("")}
                        className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
                )}

                {!catDataCollapsed.size && (
                <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                  {filteredSizes.map((sz) => (
                    <div
                      key={sz.id}
                      dir="ltr"
                      className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit("size", sz)}
                          className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "تعديل" : "Edit"}
                        >
                          <Edit2 size={11} strokeWidth={3} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete("size", sz.id)}
                          className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "حذف" : "Delete"}
                        >
                          <Trash2 size={11} strokeWidth={3} />
                        </button>
                      </div>
                      <div className="flex-1 text-right min-w-0">
                        <p className="font-bold text-slate-800">
                          {lang === "ar" ? sz.nameAr : sz.nameEn}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          ID: {sz.id}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            </div>
          )}

          {/* Card 6: الالوان */}
          {(!maximizedBox || maximizedBox === "color") && (
            <div
              className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === "color" ? "col-span-1 md:col-span-2 lg:col-span-3" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between border-b pb-2.5" dir="ltr">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCatMaximize("color")}
                      className={maximizedBox === "color" ? catCircleBtnFill : catCircleBtnOutline}
                      title={maximizedBox === "color" ? (lang === "ar" ? "تصغير" : "Minimize") : (lang === "ar" ? "تكبير" : "Maximize")}
                    >
                      {maximizedBox === "color" ? (
                        <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCatData("color")}
                      className={catCircleBtnFill}
                      title={catDataCollapsed.color ? (lang === "ar" ? "عرض البيانات" : "Show data") : (lang === "ar" ? "إخفاء البيانات" : "Hide data")}
                    >
                      {catDataCollapsed.color ? (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd("color")}
                      className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={3} />
                      <span>{lang === "ar" ? "إضافة" : "Add"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-[13.8px] font-black text-slate-700">
                      {lang === "ar" ? "الألوان المتوفرة" : "Colors"}
                    </h4>
                    <span className="bg-indigo-50 text-indigo-700 text-[11.5px] font-bold px-2 py-0.5 rounded border border-indigo-100">
                      {colors.length}
                    </span>
                  </div>
                </div>

                {catSearchOpen.color && (
                <div className="pt-2">
                  <div className="relative w-full" dir="ltr">
                    <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                    <input
                      type="text"
                      value={searchColor}
                      onChange={(e) => setSearchColor(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "البحث والتصفية..."
                          : "Search and filter..."
                      }
                      className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                      autoFocus
                    />
                    {searchColor && (
                      <button
                        type="button"
                        onClick={() => setSearchColor("")}
                        className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>
                )}

                {!catDataCollapsed.color && (
                <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                  {filteredColors.map((clr) => (
                    <div
                      key={clr.id}
                      dir="ltr"
                      className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit("color", clr)}
                          className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "تعديل" : "Edit"}
                        >
                          <Edit2 size={11} strokeWidth={3} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete("color", clr.id)}
                          className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "حذف" : "Delete"}
                        >
                          <Trash2 size={11} strokeWidth={3} />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 justify-end flex-1 min-w-0">
                        <div className="text-right min-w-0">
                          <p className="font-bold text-slate-800">
                            {lang === "ar" ? clr.nameAr : clr.nameEn}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {clr.hex}
                          </p>
                        </div>
                        <span
                          className="w-4 h-4 rounded-md border border-slate-200 shadow-xs shrink-0"
                          style={{ backgroundColor: clr.hex }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            </div>
          )}

          {/* Card 7: وحدات الأصناف */}
          {(!maximizedBox || maximizedBox === "unit") && (
            <div
              className={`bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-slate-300 transition-all ${maximizedBox === "unit" ? "col-span-1 md:col-span-2 lg:col-span-3" : ""}`}
            >
              <div>
                <div className="flex items-center justify-between border-b pb-2.5" dir="ltr">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCatMaximize("unit")}
                      className={maximizedBox === "unit" ? catCircleBtnFill : catCircleBtnOutline}
                      title={maximizedBox === "unit" ? (lang === "ar" ? "تصغير" : "Minimize") : (lang === "ar" ? "تكبير" : "Maximize")}
                    >
                      {maximizedBox === "unit" ? (
                        <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCatData("unit")}
                      className={catCircleBtnFill}
                      title={catDataCollapsed.unit ? (lang === "ar" ? "عرض البيانات" : "Show data") : (lang === "ar" ? "إخفاء البيانات" : "Hide data")}
                    >
                      {catDataCollapsed.unit ? (
                        <ChevronDown className="w-3.5 h-3.5" strokeWidth={2.75} />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAdd("unit")}
                      className="text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer"
                    >
                      <Plus size={12} strokeWidth={3} />
                      <span>{lang === "ar" ? "إضافة" : "Add"}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2" dir="rtl">
                    <div className="w-8 h-8 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
                      <Scale className="w-4 h-4 text-teal-600" strokeWidth={2.25} />
                    </div>
                    <h4 className="text-[13.8px] font-black text-teal-700">
                      {lang === "ar" ? "وحدات الأصناف" : "Item Units"}
                    </h4>
                    <span className="bg-teal-50 text-teal-700 text-[11.5px] font-bold px-2 py-0.5 rounded border border-teal-100">
                      {units.length}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="relative w-full" dir="ltr">
                    <Search className="absolute top-2.5 left-2.5 text-slate-400 pointer-events-none" size={12} />
                    <input
                      type="text"
                      value={searchUnit}
                      onChange={(e) => setSearchUnit(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "البحث والتصفية..."
                          : "Search and filter..."
                      }
                      className="w-full h-8 pl-8 pr-3 text-[11.5px] bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all font-sans text-right"
                    />
                    {searchUnit && (
                      <button
                        type="button"
                        onClick={() => setSearchUnit("")}
                        className="absolute top-2 right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {!catDataCollapsed.unit && (
                <div className="max-h-[480px] overflow-y-auto space-y-1.5 pt-3">
                  {filteredUnits.map((unt) => (
                    <div
                      key={unt.id}
                      dir="ltr"
                      className="p-2.5 border border-slate-100 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1 bg-white border border-slate-150 shadow-xs rounded-lg p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit("unit", unt)}
                          className="p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "تعديل" : "Edit"}
                        >
                          <Edit2 size={11} strokeWidth={3} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete("unit", unt.id)}
                          className="p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition cursor-pointer"
                          title={lang === "ar" ? "حذف" : "Delete"}
                        >
                          <Trash2 size={11} strokeWidth={3} />
                        </button>
                      </div>
                      <div className="flex-1 text-right min-w-0">
                        <p className="font-bold text-slate-800">
                          {lang === "ar" ? unt.nameAr : unt.nameEn}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          ID: {unt.id}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* POPUP OVERLAY MODAL - Styled identically to Employees Org Hierarchy Modals */}
      {activeModal && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-[110] p-4 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden transform transition-all duration-200">
            {/* Modal Header */}
            <div
              className="bg-orange-500 text-white px-5 flex items-center gap-2"
              style={{ height: "56px", direction: lang === "ar" ? "rtl" : "ltr" }}
            >
              <div className="flex flex-1 items-center gap-2 justify-start">
                <Package className="w-5 h-5" />
                <h3 className="font-bold text-xs uppercase tracking-wider">
                  {(() => {
                    const isEdit = !!editingId;
                    if (activeModal === "division") {
                      return isEdit
                        ? lang === "ar"
                          ? "تعديل بيانات القسم"
                          : "Edit Division Details"
                        : lang === "ar"
                          ? "إضافة قسم جديد"
                          : "Add New Division";
                    }
                    if (activeModal === "group") {
                      return isEdit
                        ? lang === "ar"
                          ? "تعديل بيانات المجموعة"
                          : "Edit Group Details"
                        : lang === "ar"
                          ? "إضافة مجموعة جديدة"
                          : "Add New Group";
                    }
                    if (activeModal === "brand") {
                      return isEdit
                        ? lang === "ar"
                          ? "تعديل بيانات العلامة التجارية"
                          : "Edit Brand Details"
                        : lang === "ar"
                          ? "إضافة علامة تجارية جديدة"
                          : "Add New Brand";
                    }
                    if (activeModal === "item") {
                      return isEdit
                        ? lang === "ar"
                          ? "تعديل بيانات البند"
                          : "Edit Item Details"
                        : lang === "ar"
                          ? "إضافة بند جديد"
                          : "Add New Item";
                    }
                    if (activeModal === "size") {
                      return isEdit
                        ? lang === "ar"
                          ? "تعديل بيانات المقاس"
                          : "Edit Size Details"
                        : lang === "ar"
                          ? "إضافة مقاس جديد"
                          : "Add New Size";
                    }
                    if (activeModal === "color") {
                      return isEdit
                        ? lang === "ar"
                          ? "تعديل بيانات اللون"
                          : "Edit Color Details"
                        : lang === "ar"
                          ? "إضافة لون جديد"
                          : "Add New Color";
                    }
                    if (activeModal === "unit") {
                      return isEdit
                        ? lang === "ar"
                          ? "تعديل وحدة صنف"
                          : "Edit Item Unit"
                        : lang === "ar"
                          ? "إضافة وحدة صنف جديدة"
                          : "Add New Item Unit";
                    }
                    return "";
                  })()}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-2 py-1 rounded-lg text-xs font-black transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Form Content */}
            <form
              onSubmit={handleSaveItem}
              className="p-6 space-y-4 text-right"
            >
              {/* Generic Name Input */}
              <div className="space-y-1" style={{ height: "66px" }}>
                <label className="text-xs font-bold text-slate-500 block text-right">
                  {activeModal === "unit"
                    ? lang === "ar"
                      ? "مسمى الوحدة"
                      : "Unit Name"
                    : lang === "ar"
                      ? "الاسم بالكامل"
                      : "Full Name"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    activeModal === "unit"
                      ? lang === "ar"
                        ? "مثال: قطعه، دسته، ثرى..."
                        : "e.g. Piece, Dozen, Three-pack..."
                      : lang === "ar"
                        ? "مثال: ملابس أطفال قطنية"
                        : "e.g. Kids cotton apparel"
                  }
                  value={modalNameAr}
                  onChange={(e) => {
                    setModalNameAr(e.target.value);
                    setModalNameEn(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 transition text-right"
                />
              </div>

              {/* Specific Field for Group: Color Dot selection */}
              {activeModal === "group" && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 block text-right">
                    {lang === "ar"
                      ? "اللون المميز للمجموعة"
                      : "Assigned Collection Dot Color"}
                  </label>
                  <div className="flex gap-2 justify-end">
                    {[
                      { value: "bg-rose-500", name: "Rose" },
                      { value: "bg-amber-500", name: "Amber" },
                      { value: "bg-emerald-500", name: "Emerald" },
                      { value: "bg-blue-500", name: "Blue" },
                      { value: "bg-purple-500", name: "Purple" },
                      { value: "bg-indigo-500", name: "Indigo" },
                      { value: "bg-slate-400", name: "Gray" },
                    ].map((colorDot) => (
                      <button
                        key={colorDot.value}
                        type="button"
                        onClick={() => setSelectedColor(colorDot.value)}
                        className={cn(
                          "w-6 h-6 rounded-lg border transition cursor-pointer relative flex items-center justify-center",
                          colorDot.value,
                          selectedColor === colorDot.value
                            ? "border-slate-800 scale-110"
                            : "border-transparent",
                        )}
                      >
                        {selectedColor === colorDot.value && (
                          <Check size={11} className="text-white font-black" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Specific Field for Brand: Country of Origin */}
              {activeModal === "brand" && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 block text-right">
                    {lang === "ar" ? "البلد المنشأ" : "Country of Origin"}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Germany, USA, Egypt"
                    value={brandCountry}
                    onChange={(e) => setBrandCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 transition text-right"
                  />
                </div>
              )}

              {/* Specific Field for Item: Link to Division */}
              {activeModal === "item" && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 block text-right">
                    {lang === "ar"
                      ? "القسم التابع له البند"
                      : "Associated Apparel Division"}
                  </label>
                  <select
                    value={itemDivisionId}
                    onChange={(e) => setItemDivisionId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:ring-2 focus:ring-orange-500/20 transition text-right"
                  >
                    {divisions.map((div) => (
                      <option key={div.id} value={div.id}>
                        {lang === "ar" ? div.nameAr : div.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Specific Field for Color: Hex Palette picker */}
              {activeModal === "color" && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 block text-right">
                    {lang === "ar" ? "اختر درجة اللون" : "Assign HEX Color"}
                  </label>
                  <div className="flex gap-3 items-center justify-end">
                    <input
                      type="text"
                      placeholder="#000000"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="w-24 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-center uppercase"
                    />
                    <input
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="w-12 h-10 rounded-xl border border-slate-200 cursor-pointer p-0.5 bg-white shrink-0"
                    />
                  </div>
                </div>
              )}

              {/* Modal Actions — RTL: Save left / Cancel right (matches screenshots) */}
              <div
                className="flex gap-3 pt-4"
                dir={lang === "ar" ? "rtl" : "ltr"}
              >
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-lg text-xs transition active:scale-95 cursor-pointer"
                >
                  {lang === "ar" ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={catalogSaving}
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg text-xs transition active:scale-95 cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-wait"
                >
                  {catalogSaving
                    ? lang === "ar"
                      ? "جاري الحفظ..."
                      : "Saving..."
                    : lang === "ar"
                      ? "حفظ البيانات"
                      : "Save Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
