/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Ported from AI Studio product management — exact parity.
 */
import React from "react";
import {
  jsx,
  jsxs,
  Fragment } from "react/jsx-runtime";
import {
  Plus,
  Search,
  Settings,
  X as XIcon,
  Check,
  Eye,
  Trash2,
  Pen,
  Printer,
  Download,
  DollarSign,
  Tag,
  User,
  Hash,
  Minus,
  ArrowUpDown,
  LayoutGrid,
  List,
  Filter,
  Grid3x3,
  Package,
  Barcode,
  FileText,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  EllipsisVertical,
  GripVertical,
  Maximize2,
  ArrowRightLeft,
  BellRing,
  RefreshCcw,
  Files,
  Building2,
  Activity,
  FileBarChart2,
  Percent,
  ShoppingBag,
  RotateCcw,
  ShoppingCart,
  Save,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "../lib/utils";
import {
  ColumnCustomizerModal,
  ExportDataButton,
  StudioFilterMultiSelect,
  StudioCheckMultiSelect,
  StudioOfferMultiSelect,
} from "./productStudioShared";
import { ExportShareModal } from "./ExportShareModal";

import ProductQuickView from "./ProductQuickView";
import { loadStagnantGroups, onProductCanvasAuth } from "@/lib/api/productReports";

export default function StagnantItemsReturnReport({
  lang: t,
  params: a,
  products: n = [],
  purchaseOrders: o = [],
  setPurchaseOrders: l,
  groups: r = [],
}) {
  const i = t === "ar",
    p = (a == null ? undefined : a.filterType) || "salesPercent",
    x = (a == null ? undefined : a.salesPercent) || "10",
    j = (a == null ? undefined : a.maxSoldQty) || "3",
    u = (a == null ? undefined : a.selectedSupplierId) || "all",
    y = (a == null ? undefined : a.selectedDivisions) || ["all"],
    [g, w] = React.useState(false),
    [k, M] = React.useState(null),
    [F, c] = React.useState(null),
    [T, se] = React.useState(false),
    [B, W] = React.useState(""),
    [f, Z] = React.useState([]),
    [D, fe] = React.useState(""),
    [V, te] = React.useState(""),
    [ae, _] = React.useState(null),
    [oe, ne] = React.useState([]);
  React.useEffect(() => {
    const stop = onProductCanvasAuth(() => {
      void loadStagnantGroups(a?.seasonId || null)
        .then((rows) => ne(rows))
        .catch((e) => console.error(e));
    });
    return stop;
  }, [a?.seasonId]);
    le = React.useMemo(() => {
      let E = oe;
      return (
        u !== "all" &&
          (E = E.filter((I) => I.supplierId === u || I.supplierName === u)),
        E.map((I) => {
          const re = I.items.filter((Y) => {
              if (y && !y.includes("all") && y.length > 0) {
                const de = Y.department;
                if (
                  !y.some(
                    ($) =>
                      !!(
                        ($ === "men" &&
                          (de === "رجالى" ||
                            (de != null && de.includes("رجال")) ||
                            (de != null &&
                              de.toLowerCase().includes("men")))) ||
                        ($ === "kids" &&
                          (de === "اطفال" ||
                            (de != null && de.includes("طفل")) ||
                            (de != null &&
                              de.toLowerCase().includes("kid")))) ||
                        ($ === "women" &&
                          (de === "حريمى" ||
                            (de != null && de.includes("حريم")) ||
                            (de != null &&
                              de.toLowerCase().includes("women")))) ||
                        ($ === "shoes_bags" &&
                          (de === "احذيه وشنط" ||
                            (de != null && de.includes("حذاء")) ||
                            (de != null && de.includes("شنط")) ||
                            (de != null && de.includes("احذية")) ||
                            (de != null && de.toLowerCase().includes("shoe")) ||
                            (de != null && de.toLowerCase().includes("bag"))))
                      ),
                  )
                )
                  return false;
              }
              if (p === "salesPercent") {
                if ((Y.netIn > 0 ? (Y.netSold / Y.netIn) * 100 : 0) > Number(x))
                  return false;
              } else if (p === "salesQty" && (Y.netSold || 0) > Number(j))
                return false;
              return true;
            }),
            xe = re.reduce((Y, de) => Y + (de.netSold || 0), 0),
            C = re.reduce((Y, de) => Y + (de.inQty || 0), 0),
            N = re.reduce((Y, de) => Y + (de.balance || 0), 0),
            q = C > 0 ? Math.round((xe / C) * 100) : 0;
          return {
            ...I,
            items: re,
            totalItems: re.length,
            soldQuantity: xe,
            totalQuantity: C,
            remainingTotal: N,
            salesPercentage: q,
          };
        }).filter((I) => I.items.length > 0)
      );
    }, [oe, u, y, p, x, j]),
    b = (E, I) => {
      const re = (n || []).find(
        (xe) =>
          xe.barcode === E.barcode || xe.code === E.model || xe.id === E.id,
      );
      c(
        re || {
          id: E.id,
          barcode: E.barcode,
          code: E.model,
          nameAr: `${E.brand || ""} ${E.desc || ""}`.trim(),
          nameEn: `${E.brand || ""} ${E.desc || ""}`.trim(),
          brand: E.brand,
          department: E.department,
          buyPrice: 100,
          sellPrice: 150,
          stock: E.balance,
          availableStock: E.balance,
          minLimit: 5,
          maxLimit: 50,
          status: "نشط",
          company: (I == null ? undefined : I.supplierName) || "",
          category: E.department || (i ? "عام" : "General"),
          image: "",
        },
      );
    },
    he = (E) => {
      (M(E), w(true));
    },
    v = () => {
      if (!k) return;
      const E = "RET-PO-" + Math.floor(1e3 + Math.random() * 9e3),
        I = {
          id: "RET-PO-" + Date.now(),
          code: E,
          barcode: new Date().toISOString().split("T")[0],
          name: k.supplierName,
          costPrice: 0,
          sellPrice: 0,
          type: "purchase_return",
          status: "أمر مرتجع",
          groupId: "return_order",
          notes: i
            ? "أمر مرتد شراء أصناف راكدة"
            : "Purchase return order for stagnant items",
          components: k.items.map((N) => ({
            productId: N.id,
            productName: `${N.brand || ""} ${N.desc || ""}`.trim(),
            qty: N.returnOrderQty || N.balance || 1,
            barcode: N.barcode,
            model: N.model,
            desc: N.desc,
            brand: N.brand,
          })),
        },
        re = [
          {
            id: "PO-1001",
            code: "PO-2026-001",
            name: "شركة غزل المحلة للمنسوجات",
            barcode: "2026-08-01",
            costPrice: 15400,
            groupId: "under_request",
            status: "قيد الطلب",
            components: [
              {
                productId: "p1",
                productName: "تيشيرت صيفي قطن كلاسيك",
                qty: 200,
                costPrice: 50,
              },
              {
                productId: "p2",
                productName: "بنطلون جينز سليم",
                qty: 45,
                costPrice: 120,
              },
            ],
            notes: "توريد أولي للموسم الشتوي",
          },
          {
            id: "PO-1002",
            code: "PO-2026-002",
            name: "مصنع الجلود والصناعات الحديثة",
            barcode: "2026-08-03",
            costPrice: 8500,
            groupId: "completed",
            status: "مكتمل",
            components: [],
            notes: "",
          },
        ],
        xe = o && o.length > 0 ? o : re;
      l && l([I, ...xe]);
      const C = k.items.map((N) => ({
        ...(i
          ? {
              "رقم أمر المرتجع": E,
              المورد: k.supplierName,
              الباركود: N.barcode,
              الموديل: N.model,
              القسم: N.department || "عام",
              "اسم الصنف": `${N.brand || ""} ${N.desc || ""}`.trim(),
              "الكمية المرتدة": N.returnOrderQty || N.balance || 1,
              "الرصيد الحالي": N.balance,
              "صافي المباع": N.netSold,
              الوارد: N.inQty,
            }
          : {
              "Return Order No": E,
              Supplier: k.supplierName,
              Barcode: N.barcode,
              Model: N.model,
              Division: N.department || "General",
              "Item Name": `${N.brand || ""} ${N.desc || ""}`.trim(),
              "Return Qty": N.returnOrderQty || N.balance || 1,
              "Current Balance": N.balance,
              "Net Sold": N.netSold,
              "In Qty": N.inQty,
            }),
      }));
      (W(
        i
          ? `إذن مرتد شراء - ${E} - ${k.supplierName}`
          : `Purchase Return Order - ${E} - ${k.supplierName}`,
      ),
        Z(C),
        fe(k.supplierPhone || ""),
        te(k.supplierName || ""),
        ne((N) => N.filter((q) => q.supplierId !== k.supplierId)),
        w(false),
        se(true));
    },
    S = () => {
      if (!k) return;
      const E = "RET-PO-" + Math.floor(1e3 + Math.random() * 9e3),
        I = {
          id: "RET-PO-" + Date.now(),
          code: E,
          barcode: new Date().toISOString().split("T")[0],
          name: k.supplierName,
          costPrice: 0,
          sellPrice: 0,
          type: "purchase_return",
          status: "أمر مرتجع",
          groupId: "return_order",
          notes: i
            ? "أمر مرتد شراء أصناف راكدة"
            : "Purchase return order for stagnant items",
          components: k.items.map((C) => ({
            productId: C.id,
            productName: `${C.brand || ""} ${C.desc || ""}`.trim(),
            qty: C.returnOrderQty || C.balance || 1,
            barcode: C.barcode,
            model: C.model,
            desc: C.desc,
            brand: C.brand,
          })),
        },
        re = [
          {
            id: "PO-1001",
            code: "PO-2026-001",
            name: "شركة غزل المحلة للمنسوجات",
            barcode: "2026-08-01",
            costPrice: 15400,
            groupId: "under_request",
            status: "قيد الطلب",
            components: [
              {
                productId: "p1",
                productName: "تيشيرت صيفي قطن كلاسيك",
                qty: 200,
                costPrice: 50,
              },
              {
                productId: "p2",
                productName: "بنطلون جينز سليم",
                qty: 45,
                costPrice: 120,
              },
            ],
            notes: "توريد أولي للموسم الشتوي",
          },
          {
            id: "PO-1002",
            code: "PO-2026-002",
            name: "مصنع الجلود والصناعات الحديثة",
            barcode: "2026-08-03",
            costPrice: 8500,
            groupId: "completed",
            status: "مكتمل",
            components: [],
            notes: "",
          },
        ],
        xe = o && o.length > 0 ? o : re;
      (l && l([I, ...xe]),
        ne((C) => C.filter((N) => N.supplierId !== k.supplierId)),
        w(false));
    };
  return jsxs("div", {
    className: "h-full flex flex-col space-y-6 pb-20 -mx-[8px] sm:mx-0",
    dir: i ? "rtl" : "ltr",
    children: [
      jsxs("div", {
        className: "space-y-6",
        children: [
          le.map((E) =>
            jsxs(
              "div",
              {
                className:
                  "bg-white rounded-xl border-2 border-orange-200 overflow-hidden shadow-sm mb-4",
                children: [
                  jsxs("div", {
                    className:
                      "bg-slate-50 p-3 sm:px-4 sm:py-2.5 border-b border-orange-200 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 sm:gap-3 text-[11px]",
                    children: [
                      jsxs("div", {
                        className: "flex items-center gap-2 min-w-0",
                        children: [
                          jsx(Building2, {
                            className: "w-4 h-4 text-orange-500 shrink-0",
                          }),
                          jsx("h3", {
                            className:
                              "text-sm sm:text-base font-black text-slate-800 truncate",
                            children: E.supplierName,
                          }),
                        ],
                      }),
                      jsxs("div", {
                        className:
                          "flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] font-bold",
                        children: [
                          jsxs("div", {
                            className:
                              "bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 shadow-xs flex items-center gap-1.5 shrink-0",
                            children: [
                              jsx("span", {
                                className: "text-slate-500",
                                children: i
                                  ? "عدد الأصناف الراكدة:"
                                  : "Stagnant Items:",
                              }),
                              jsx("span", {
                                className: "text-orange-600 font-black",
                                children: E.totalItems,
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className:
                              "bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 shadow-xs flex items-center gap-1.5 shrink-0",
                            children: [
                              jsx("span", {
                                className: "text-slate-500",
                                children: i
                                  ? "إجمالي الراكد المتبقي:"
                                  : "Total Balance:",
                              }),
                              jsx("span", {
                                className: "text-orange-600 font-black",
                                children: i
                                  ? `${E.remainingTotal} قطعة`
                                  : `${E.remainingTotal} pcs`,
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className:
                              "bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 shadow-xs flex items-center gap-1.5 shrink-0",
                            children: [
                              jsx("span", {
                                className: "text-slate-500",
                                children: i ? "المباع:" : "Sold:",
                              }),
                              jsx("span", {
                                className: "text-slate-700 font-black",
                                children: i
                                  ? `${E.soldQuantity} من أصل ${E.totalQuantity}`
                                  : `${E.soldQuantity} out of ${E.totalQuantity}`,
                              }),
                            ],
                          }),
                          jsxs("button", {
                            onClick: () => he(E),
                            className:
                              "bg-[#FF6900] hover:bg-[#e05d00] text-white px-4 py-1.5 rounded-lg font-black transition-colors text-xs shrink-0 cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5",
                            children: [
                              jsx(RefreshCcw, { size: 14 }),
                              i ? "اصنع أمر مرتد شراء" : "Create Return Order",
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className: "w-full",
                    children: [
                      jsx("div", {
                        className: "hidden lg:block overflow-x-auto",
                        children: jsxs("table", {
                          className:
                            "w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700",
                          children: [
                            jsx("thead", {
                              className:
                                "sticky top-0 z-30 bg-[#FF6900] text-white select-none",
                              children: jsxs("tr", {
                                className:
                                  "bg-[#FF6900] text-white font-extrabold border-b border-white/30",
                                children: [
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: i ? "باركود" : "Barcode",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: i ? "موديل" : "Model",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: i ? "القسم" : "Division",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto min-w-[120px] whitespace-normal break-words",
                                    children: i ? "اسم الصنف" : "Item Name",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: i ? "وارد" : "In",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: i ? "مرتد" : "Return",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: i ? "صافي مباع" : "Net Sold",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: i
                                      ? "رصيد بكل الفروع"
                                      : "Total Balance",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: i ? "كمية المرتد" : "Return Qty",
                                  }),
                                  jsx("th", {
                                    className:
                                      "p-1.5 text-center w-auto whitespace-nowrap",
                                    children: jsx(Settings, {
                                      className: "w-4 h-4 mx-auto text-white",
                                    }),
                                  }),
                                ],
                              }),
                            }),
                            jsx("tbody", {
                              className:
                                "divide-y divide-gray-300 text-[#040466]",
                              children: E.items.map((I, re) =>
                                jsxs(
                                  "tr",
                                  {
                                    className: cn(
                                      "transition-colors hover:bg-orange-50/70 border-b border-gray-200 h-[40px]",
                                      re % 2 === 0
                                        ? "bg-white"
                                        : "bg-slate-50/50",
                                    ),
                                    children: [
                                      jsx("td", {
                                        className:
                                          "p-1.5 whitespace-nowrap text-center font-black",
                                        children: jsx("button", {
                                          type: "button",
                                          onClick: () => b(I, E),
                                          className:
                                            "text-blue-600 hover:text-blue-800 hover:underline cursor-pointer font-black inline-flex items-center justify-center transition-colors",
                                          title: i
                                            ? "عرض بيانات الصنف"
                                            : "View product specs",
                                          children: I.barcode,
                                        }),
                                      }),
                                      jsx("td", {
                                        className:
                                          "p-1.5 whitespace-nowrap text-center",
                                        children: I.model,
                                      }),
                                      jsx("td", {
                                        className:
                                          "p-1.5 whitespace-nowrap text-center text-slate-600 font-bold",
                                        children:
                                          I.department ||
                                          (i ? "عام" : "General"),
                                      }),
                                      jsxs("td", {
                                        className:
                                          "p-1.5 text-right text-[#040466] whitespace-normal break-words min-w-[120px]",
                                        children: [I.brand, " ", I.desc],
                                      }),
                                      jsx("td", {
                                        className:
                                          "p-1.5 text-center whitespace-nowrap",
                                        children: I.inQty,
                                      }),
                                      jsx("td", {
                                        className:
                                          "p-1.5 text-center whitespace-nowrap",
                                        children:
                                          I.returnQty > 0 ? I.returnQty : "-",
                                      }),
                                      jsx("td", {
                                        className:
                                          "p-1.5 text-center whitespace-nowrap font-black text-orange-600",
                                        children: I.netSold,
                                      }),
                                      jsx("td", {
                                        className:
                                          "p-1.5 text-center whitespace-nowrap font-black",
                                        children: I.balance,
                                      }),
                                      jsx("td", {
                                        className:
                                          "p-1.5 text-center whitespace-nowrap",
                                        children: jsx("input", {
                                          type: "number",
                                          value: I.returnOrderQty,
                                          onChange: (xe) => {
                                            const C =
                                              parseInt(xe.target.value) || 0;
                                            ne((N) =>
                                              N.map((q) =>
                                                q.supplierId === E.supplierId
                                                  ? {
                                                      ...q,
                                                      items: q.items.map((Y) =>
                                                        Y.id === I.id
                                                          ? {
                                                              ...Y,
                                                              returnOrderQty: C,
                                                            }
                                                          : Y,
                                                      ),
                                                    }
                                                  : q,
                                              ),
                                            );
                                          },
                                          className:
                                            "w-16 h-7 text-center border border-gray-300 rounded focus:border-[#FF6900] outline-none font-bold text-slate-700 bg-white",
                                        }),
                                      }),
                                      jsx("td", {
                                        className:
                                          "p-1.5 text-center whitespace-nowrap w-[45px]",
                                        children: jsx("button", {
                                          type: "button",
                                          onClick: () => {
                                            ne((xe) =>
                                              xe.map((C) =>
                                                C.supplierId === E.supplierId
                                                  ? {
                                                      ...C,
                                                      items: C.items.filter(
                                                        (N) => N.id !== I.id,
                                                      ),
                                                    }
                                                  : C,
                                              ),
                                            );
                                          },
                                          className:
                                            "text-red-500 hover:text-red-700 p-1 rounded transition-colors cursor-pointer",
                                          title: i
                                            ? "حذف من القائمة"
                                            : "Remove",
                                          children: jsx(Trash2, { size: 15 }),
                                        }),
                                      }),
                                    ],
                                  },
                                  I.id,
                                ),
                              ),
                            }),
                          ],
                        }),
                      }),
                      jsx("div", {
                        className:
                          "block lg:hidden p-3 space-y-3 bg-slate-50/50",
                        children: E.items.map((I) =>
                          jsxs(
                            "div",
                            {
                              className:
                                "bg-white border border-gray-200 rounded-xl p-3.5 shadow-sm space-y-3 relative",
                              children: [
                                jsxs("div", {
                                  className:
                                    "flex items-start justify-between gap-2",
                                  children: [
                                    jsxs("div", {
                                      className: "flex-1 min-w-0",
                                      children: [
                                        jsxs("div", {
                                          className:
                                            "flex items-center gap-1.5 flex-wrap text-xs mb-1",
                                          children: [
                                            jsx("button", {
                                              type: "button",
                                              onClick: () => b(I, E),
                                              className:
                                                "text-blue-600 hover:text-blue-800 underline font-black cursor-pointer",
                                              dir: "ltr",
                                              children: I.barcode,
                                            }),
                                            jsx("span", {
                                              className:
                                                "text-slate-400 font-bold",
                                              children: "•",
                                            }),
                                            jsx("span", {
                                              className:
                                                "text-slate-500 font-bold",
                                              dir: "ltr",
                                              children: I.model,
                                            }),
                                            I.department &&
                                              jsx("span", {
                                                className:
                                                  "text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold",
                                                children: I.department,
                                              }),
                                          ],
                                        }),
                                        jsxs("h4", {
                                          className:
                                            "text-[13px] font-bold text-slate-800 leading-tight",
                                          children: [I.brand, " ", I.desc],
                                        }),
                                      ],
                                    }),
                                    jsxs("div", {
                                      className: "relative shrink-0",
                                      children: [
                                        jsx("button", {
                                          type: "button",
                                          onClick: () =>
                                            _(ae === I.id ? null : I.id),
                                          className:
                                            "w-[28px] h-[28px] rounded-[4px] border border-gray-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 cursor-pointer",
                                          children: jsx(EllipsisVertical, {
                                            size: 16,
                                          }),
                                        }),
                                        ae === I.id &&
                                          jsxs(Fragment, {
                                            children: [
                                              jsx("div", {
                                                className: "fixed inset-0 z-40",
                                                onClick: () => _(null),
                                              }),
                                              jsxs("div", {
                                                className:
                                                  "absolute top-full left-0 rtl:left-auto rtl:right-0 mt-1 w-36 bg-white border border-gray-200 rounded-lg shadow-xl py-1 z-50 text-xs font-bold",
                                                children: [
                                                  jsx("button", {
                                                    type: "button",
                                                    onClick: () => {
                                                      (_(null), b(I, E));
                                                    },
                                                    className:
                                                      "w-full text-start px-3 py-1.5 hover:bg-slate-50 text-slate-700 flex items-center gap-2 cursor-pointer",
                                                    children: i
                                                      ? "عرض الصنف"
                                                      : "View Item",
                                                  }),
                                                  jsxs("button", {
                                                    type: "button",
                                                    onClick: () => {
                                                      (_(null),
                                                        ne((re) =>
                                                          re.map((xe) =>
                                                            xe.supplierId ===
                                                            E.supplierId
                                                              ? {
                                                                  ...xe,
                                                                  items:
                                                                    xe.items.filter(
                                                                      (C) =>
                                                                        C.id !==
                                                                        I.id,
                                                                    ),
                                                                }
                                                              : xe,
                                                          ),
                                                        ));
                                                    },
                                                    className:
                                                      "w-full text-start px-3 py-1.5 hover:bg-red-50 text-red-600 flex items-center gap-2 cursor-pointer",
                                                    children: [
                                                      jsx(Trash2, { size: 13 }),
                                                      i
                                                        ? "حذف من القائمة"
                                                        : "Remove",
                                                    ],
                                                  }),
                                                ],
                                              }),
                                            ],
                                          }),
                                      ],
                                    }),
                                  ],
                                }),
                                jsxs("div", {
                                  className:
                                    "grid grid-cols-4 gap-2 text-center text-xs bg-slate-50 p-2 rounded-lg border border-gray-100",
                                  children: [
                                    jsxs("div", {
                                      className: "flex flex-col",
                                      children: [
                                        jsx("span", {
                                          className: "text-slate-500 mb-0.5",
                                          children: i ? "وارد" : "In",
                                        }),
                                        jsx("span", {
                                          className: "font-bold text-slate-700",
                                          children: I.inQty,
                                        }),
                                      ],
                                    }),
                                    jsxs("div", {
                                      className: "flex flex-col",
                                      children: [
                                        jsx("span", {
                                          className: "text-slate-500 mb-0.5",
                                          children: i ? "مرتد" : "Return",
                                        }),
                                        jsx("span", {
                                          className: "font-bold text-slate-700",
                                          children:
                                            I.returnQty > 0 ? I.returnQty : "-",
                                        }),
                                      ],
                                    }),
                                    jsxs("div", {
                                      className: "flex flex-col",
                                      children: [
                                        jsx("span", {
                                          className: "text-slate-500 mb-0.5",
                                          children: i ? "مباع" : "Sold",
                                        }),
                                        jsx("span", {
                                          className:
                                            "font-black text-orange-600",
                                          children: I.netSold,
                                        }),
                                      ],
                                    }),
                                    jsxs("div", {
                                      className: "flex flex-col",
                                      children: [
                                        jsx("span", {
                                          className: "text-slate-500 mb-0.5",
                                          children: i ? "رصيد" : "Bal",
                                        }),
                                        jsx("span", {
                                          className:
                                            "font-black text-slate-700",
                                          children: I.balance,
                                        }),
                                      ],
                                    }),
                                  ],
                                }),
                                jsxs("div", {
                                  className:
                                    "flex items-center justify-between border-t border-gray-100 pt-2.5",
                                  children: [
                                    jsx("span", {
                                      className:
                                        "font-bold text-slate-700 text-[12px]",
                                      children: i
                                        ? "كمية المرتد المطلوب:"
                                        : "Return Qty:",
                                    }),
                                    jsx("input", {
                                      type: "number",
                                      value: I.returnOrderQty,
                                      onChange: (re) => {
                                        const xe =
                                          parseInt(re.target.value) || 0;
                                        ne((C) =>
                                          C.map((N) =>
                                            N.supplierId === E.supplierId
                                              ? {
                                                  ...N,
                                                  items: N.items.map((q) =>
                                                    q.id === I.id
                                                      ? {
                                                          ...q,
                                                          returnOrderQty: xe,
                                                        }
                                                      : q,
                                                  ),
                                                }
                                              : N,
                                          ),
                                        );
                                      },
                                      className:
                                        "w-20 h-8 text-center border border-gray-300 rounded focus:border-[#FF6900] outline-none font-bold text-slate-700 bg-white",
                                    }),
                                  ],
                                }),
                              ],
                            },
                            I.id,
                          ),
                        ),
                      }),
                    ],
                  }),
                ],
              },
              E.supplierId,
            ),
          ),
          le.length === 0 &&
            jsxs("div", {
              className:
                "text-center p-12 bg-white rounded-xl border border-gray-200",
              children: [
                jsx(Package, {
                  size: 48,
                  className: "mx-auto text-slate-300 mb-4",
                }),
                jsx("p", {
                  className: "text-lg font-bold text-slate-500",
                  children: i
                    ? "لا توجد أصناف راكدة تطابق المعايير المحددة"
                    : "No stagnant items matching the selected criteria",
                }),
              ],
            }),
        ],
      }),
      jsx(AnimatePresence, {
        children:
          g &&
          k &&
          jsxs("div", {
            className:
              "fixed inset-0 z-50 flex items-center justify-center p-4",
            children: [
              jsx(motion.div, {
                initial: { opacity: 0 },
                animate: { opacity: 1 },
                exit: { opacity: 0 },
                className: "absolute inset-0 bg-slate-900/50 backdrop-blur-xs",
                onClick: () => w(false),
              }),
              jsxs(motion.div, {
                initial: { scale: 0.95, opacity: 0, y: 20 },
                animate: { scale: 1, opacity: 1, y: 0 },
                exit: { scale: 0.95, opacity: 0, y: 20 },
                className:
                  "relative bg-white rounded-[8px] shadow-2xl w-full max-w-md overflow-hidden border border-gray-200 flex flex-col",
                children: [
                  jsxs("div", {
                    className:
                      "bg-[#FF6900] h-[46px] px-4 flex items-center justify-between text-white rounded-t-[8px]",
                    children: [
                      jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [
                          jsx(RefreshCcw, {
                            className: "w-5 h-5 text-white shrink-0",
                          }),
                          jsx("h3", {
                            className: "text-sm font-black text-white",
                            children: i
                              ? "إنشاء إذن مرتد شراء"
                              : "Create Purchase Return Order",
                          }),
                        ],
                      }),
                      jsx("button", {
                        onClick: () => w(false),
                        className:
                          "w-7 h-7 rounded-[6px] bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer",
                        title: i ? "إغلاق" : "Close",
                        children: jsx(XIcon, { size: 15 }),
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className: "p-5 space-y-4",
                    children: [
                      jsxs("div", {
                        className:
                          "text-center bg-slate-50 p-3.5 rounded-lg border border-gray-200",
                        children: [
                          jsx("p", {
                            className: "text-slate-400 text-xs font-bold mb-1",
                            children: i ? "المورد" : "Supplier",
                          }),
                          jsx("p", {
                            className: "text-base font-black text-slate-800",
                            children: k.supplierName,
                          }),
                        ],
                      }),
                      jsx("div", {
                        className:
                          "bg-orange-50/50 p-3.5 rounded-lg border border-orange-200/60 text-center",
                        children: jsx("p", {
                          className: "font-bold text-slate-700 text-xs",
                          children: i
                            ? `سيتم إنشاء إذن مرتد شراء لعدد ${k.items.length} صنف راكد بإجمالي (${k.items.reduce((E, I) => E + (I.returnOrderQty || 0), 0)} قطعة)`
                            : `Purchase return order will be created for ${k.items.length} stagnant items (${k.items.reduce((E, I) => E + (I.returnOrderQty || 0), 0)} pcs total)`,
                        }),
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className:
                      "bg-[#f3f4f6] px-4 py-2.5 border-t border-gray-200 flex items-center justify-between gap-2",
                    children: [
                      jsxs("button", {
                        type: "button",
                        onClick: () => w(false),
                        className:
                          "px-3 h-[34px] bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 font-bold rounded-[6px] flex items-center gap-1.5 text-xs transition-colors cursor-pointer",
                        children: [
                          jsx(ArrowRight, {
                            size: 14,
                            className: "rtl:rotate-0 ltr:rotate-180",
                          }),
                          i ? "إلغاء ورجوع" : "Cancel",
                        ],
                      }),
                      jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [
                          jsxs("button", {
                            type: "button",
                            onClick: S,
                            className:
                              "px-3 h-[34px] bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-[6px] flex items-center gap-1.5 text-xs transition-colors cursor-pointer shadow-sm active:scale-95",
                            children: [
                              jsx(Save, { size: 14 }),
                              i ? "حفظ فقط" : "Save Only",
                            ],
                          }),
                          jsxs("button", {
                            type: "button",
                            onClick: v,
                            className:
                              "px-3.5 h-[34px] bg-[#FF6900] hover:bg-orange-600 text-white font-black rounded-[6px] flex items-center gap-1.5 text-xs transition-colors cursor-pointer shadow-sm active:scale-95",
                            children: [
                              jsx(Download, { size: 14 }),
                              i ? "الحفظ والتصدير" : "Save & Export",
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
      }),
      F &&
        jsx(ProductQuickView, {
          viewingProduct: F,
          setViewingProduct: c,
          lang: t,
          groups: r,
          setExportModalTitle: W,
          setExportModalData: Z,
          setExportModalOpen: se,
        }),
      jsx(ExportShareModal, {
        isOpen: T,
        onClose: () => se(false),
        title: B,
        data: f,
        lang: t,
        defaultCategory: "suppliers",
        defaultContactPhone: D,
        defaultContactName: V,
      }),
    ],
  });
}
