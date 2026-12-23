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
import { loadReorderGroups, onProductCanvasAuth } from "@/lib/api/productReports";

export default function PurchaseOrdersRepeatReport({
  lang: t,
  params: a,
  products: n = [],
  purchaseOrders: o = [],
  setPurchaseOrders: l,
  groups: r = [],
}) {
  const i = t === "ar",
    p = (a == null ? undefined : a.filterType) || "sales",
    x = (a == null ? undefined : a.salesPercent) || "65",
    j = (a == null ? undefined : a.remainingBalance) || "2",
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
    [ae, _] = React.useState([]);
    oe = React.useMemo(() => {
      let S = ae;
      return (
        u !== "all" &&
          (S = S.filter((E) => E.supplierId === u || E.supplierName === u)),
        S.map((E) => {
          const I = E.items.filter((N) => {
              if (y && !y.includes("all") && y.length > 0) {
                const q = N.department;
                if (
                  !y.some(
                    (de) =>
                      !!(
                        (de === "men" &&
                          (q === "رجالى" ||
                            (q != null && q.includes("رجال")) ||
                            (q != null && q.toLowerCase().includes("men")))) ||
                        (de === "kids" &&
                          (q === "اطفال" ||
                            (q != null && q.includes("طفل")) ||
                            (q != null && q.toLowerCase().includes("kid")))) ||
                        (de === "women" &&
                          (q === "حريمى" ||
                            (q != null && q.includes("حريم")) ||
                            (q != null &&
                              q.toLowerCase().includes("women")))) ||
                        (de === "shoes_bags" &&
                          (q === "احذيه وشنط" ||
                            (q != null && q.includes("حذاء")) ||
                            (q != null && q.includes("شنط")) ||
                            (q != null && q.includes("احذية")) ||
                            (q != null && q.toLowerCase().includes("shoe")) ||
                            (q != null && q.toLowerCase().includes("bag"))))
                      ),
                  )
                )
                  return false;
              }
              if (p === "sales") {
                if ((N.netIn > 0 ? (N.netSold / N.netIn) * 100 : 0) < Number(x))
                  return false;
              } else if (p === "balance" && N.balance > Number(j)) return false;
              return true;
            }),
            re = I.reduce((N, q) => N + (q.netSold || 0), 0),
            xe = I.reduce((N, q) => N + (q.inQty || 0), 0),
            C = xe > 0 ? Math.round((re / xe) * 100) : 0;
          return {
            ...E,
            items: I,
            totalItems: I.length,
            soldQuantity: re,
            totalQuantity: xe,
            salesPercentage: C,
          };
        }).filter((E) => E.items.length > 0)
      );
    }, [ae, u, y, p, x, j]),
    ne = (S, E) => {
      const I = (n || []).find(
        (re) =>
          re.barcode === S.barcode || re.code === S.model || re.id === S.id,
      );
      c(
        I || {
          id: S.id || `prod-${S.barcode}`,
          code: S.model || S.barcode,
          barcode: S.barcode,
          name: `${S.brand || ""} ${S.desc || ""}`.trim(),
          nameAr: `${S.brand || ""} ${S.desc || ""}`.trim(),
          nameEn: S.desc || "",
          brand: S.brand || "",
          department: S.department || "",
          category: S.department || "",
          itemCategory: S.department || "",
          costPrice: S.costPrice || 0,
          sellPrice: S.sellPrice || 0,
          reorderPoint: S.balance || 5,
          balance: S.balance || 0,
          supplierName:
            (E == null ? undefined : E.supplierName) ||
            (i ? "مورد عام" : "General Supplier"),
          inQty: S.inQty || 0,
          netSold: S.netSold || 0,
          returnQty: S.returnQty || 0,
        },
      );
    },
    le = (S, E) => {
      _((I) =>
        I.map((re) =>
          re.supplierId === S
            ? { ...re, items: re.items.filter((xe) => xe.id !== E) }
            : re,
        ),
      );
    },
    b = (S) => {
      (M(S), w(true));
    },
    he = () => {
      if (!k) return;
      const S = "PO-" + Math.floor(1e3 + Math.random() * 9e3),
        E = {
          id: "PO-" + Date.now(),
          code: S,
          barcode: new Date().toISOString().split("T")[0],
          name: k.supplierName,
          costPrice: 0,
          sellPrice: 0,
          groupId: "not_supplied",
          components: k.items.map((re) => ({
            productId: re.id,
            qty: re.orderQty || 1,
            barcode: re.barcode,
            model: re.model,
            desc: re.desc,
            brand: re.brand,
          })),
        };
      l && o && l([E, ...o]);
      const I = k.items.map((re) => ({
        ...(i
          ? {
              "رقم الأمر": S,
              المورد: k.supplierName,
              الباركود: re.barcode,
              الموديل: re.model,
              القسم: re.department || "عام",
              "اسم الصنف": `${re.brand || ""} ${re.desc || ""}`.trim(),
              "الكمية المطلوبة": re.orderQty || 1,
              "الرصيد الحالي": re.balance,
              "صافي المباع": re.netSold,
            }
          : {
              "Order No": S,
              Supplier: k.supplierName,
              Barcode: re.barcode,
              Model: re.model,
              Division: re.department || "General",
              "Item Name": `${re.brand || ""} ${re.desc || ""}`.trim(),
              "Order Qty": re.orderQty || 1,
              "Current Balance": re.balance,
              "Net Sold": re.netSold,
            }),
      }));
      (W(
        i
          ? `أمر شراء - ${S} - ${k.supplierName}`
          : `Purchase Order - ${S} - ${k.supplierName}`,
      ),
        Z(I),
        fe(k.supplierPhone || ""),
        te(k.supplierName || ""),
        _((re) => re.filter((xe) => xe.supplierId !== k.supplierId)),
        w(false),
        se(true));
    },
    v = () => {
      if (!k) return;
      const S = "PO-" + Math.floor(1e3 + Math.random() * 9e3),
        E = {
          id: "PO-" + Date.now(),
          code: S,
          barcode: new Date().toISOString().split("T")[0],
          name: k.supplierName,
          costPrice: 0,
          sellPrice: 0,
          groupId: "not_supplied",
          components: k.items.map((I) => ({
            productId: I.id,
            qty: I.orderQty || 1,
            barcode: I.barcode,
            model: I.model,
            desc: I.desc,
            brand: I.brand,
          })),
        };
      (l && o && l([E, ...o]),
        _((I) => I.filter((re) => re.supplierId !== k.supplierId)),
        w(false));
    };
  return jsxs("div", {
    className: "h-full flex flex-col space-y-6 pb-20 -mx-[8px] sm:mx-0",
    dir: i ? "rtl" : "ltr",
    children: [
      jsxs("div", {
        className: "space-y-6",
        children: [
          oe.map((S) =>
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
                            children: S.supplierName,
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
                                children: i ? "عدد الأصناف:" : "Items Count:",
                              }),
                              jsx("span", {
                                className: "text-orange-600 font-black",
                                children: S.totalItems,
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className:
                              "bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 shadow-xs flex items-center gap-1.5 shrink-0",
                            children: [
                              jsx("span", {
                                className: "text-slate-500",
                                children: i ? "مبيعاتهم:" : "Sales:",
                              }),
                              jsx("span", {
                                className: "text-orange-600 font-black",
                                children: i
                                  ? `عدد ${S.soldQuantity} من أصل ${S.totalQuantity}`
                                  : `${S.soldQuantity} out of ${S.totalQuantity}`,
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className:
                              "bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-slate-700 shadow-xs flex items-center gap-1.5 shrink-0",
                            children: [
                              jsx("span", {
                                className: "text-slate-500",
                                children: i ? "نسبة مبيعاتهم:" : "Sales Ratio:",
                              }),
                              jsxs("span", {
                                className: "text-orange-600 font-black",
                                children: [S.salesPercentage, "%"],
                              }),
                            ],
                          }),
                          jsxs("button", {
                            onClick: () => b(S),
                            className:
                              "bg-orange-500 hover:bg-orange-600 text-white px-5 py-1.5 rounded-lg font-black transition-colors text-xs shrink-0 cursor-pointer shadow-sm active:scale-95 flex items-center gap-1.5",
                            children: [
                              jsx(Package, { size: 14 }),
                              i ? "اصنع أمر شراء" : "Create Order",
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
                                "sticky top-0 z-30 bg-orange-500 text-white select-none",
                              children: jsxs("tr", {
                                className:
                                  "bg-orange-500 text-white font-extrabold border-b border-white/30",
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
                                    children: i ? "اوردر" : "Order",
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
                            jsxs("tbody", {
                              className:
                                "divide-y divide-gray-300 text-[#040466]",
                              children: [
                                S.items.map((E, I) =>
                                  jsxs(
                                    "tr",
                                    {
                                      className: cn(
                                        "transition-colors hover:bg-orange-50/70 border-b border-gray-200",
                                        I % 2 === 0
                                          ? "bg-white"
                                          : "bg-slate-50/50",
                                      ),
                                      children: [
                                        jsx("td", {
                                          className:
                                            "p-1.5 whitespace-nowrap text-center font-black",
                                          children: jsx("button", {
                                            type: "button",
                                            onClick: () => ne(E, S),
                                            className:
                                              "text-blue-600 hover:text-blue-800 hover:underline cursor-pointer font-black inline-flex items-center justify-center transition-colors",
                                            title: i
                                              ? "عرض بيانات الصنف"
                                              : "View product specs",
                                            children: E.barcode,
                                          }),
                                        }),
                                        jsx("td", {
                                          className:
                                            "p-1.5 whitespace-nowrap text-center",
                                          children: E.model,
                                        }),
                                        jsx("td", {
                                          className:
                                            "p-1.5 whitespace-nowrap text-center text-slate-600 font-bold",
                                          children:
                                            E.department ||
                                            (i ? "عام" : "General"),
                                        }),
                                        jsxs("td", {
                                          className:
                                            "p-1.5 text-right text-[#040466] whitespace-normal break-words min-w-[120px]",
                                          children: [E.brand, " ", E.desc],
                                        }),
                                        jsx("td", {
                                          className:
                                            "p-1.5 text-center whitespace-nowrap",
                                          children: E.inQty,
                                        }),
                                        jsx("td", {
                                          className:
                                            "p-1.5 text-center whitespace-nowrap",
                                          children:
                                            E.returnQty > 0 ? E.returnQty : "",
                                        }),
                                        jsx("td", {
                                          className:
                                            "p-1.5 text-center whitespace-nowrap font-black text-orange-600",
                                          children: E.netSold,
                                        }),
                                        jsx("td", {
                                          className:
                                            "p-1.5 text-center whitespace-nowrap font-black",
                                          children: E.balance,
                                        }),
                                        jsx("td", {
                                          className:
                                            "p-1.5 text-center whitespace-nowrap",
                                          children: jsx("input", {
                                            type: "number",
                                            value: E.orderQty,
                                            onChange: (re) => {
                                              const xe =
                                                parseInt(re.target.value) || 0;
                                              _((C) =>
                                                C.map((N) =>
                                                  N.supplierId === S.supplierId
                                                    ? {
                                                        ...N,
                                                        items: N.items.map(
                                                          (q) =>
                                                            q.id === E.id
                                                              ? {
                                                                  ...q,
                                                                  orderQty: xe,
                                                                }
                                                              : q,
                                                        ),
                                                      }
                                                    : N,
                                                ),
                                              );
                                            },
                                            className:
                                              "w-full max-w-[64px] h-8 text-center border border-gray-300 rounded focus:border-orange-500 outline-none font-bold text-slate-700 bg-white",
                                          }),
                                        }),
                                        jsx("td", {
                                          className:
                                            "p-1.5 text-center whitespace-nowrap",
                                          children: jsx("button", {
                                            onClick: () =>
                                              le(S.supplierId, E.id),
                                            className:
                                              "p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors mx-auto cursor-pointer",
                                            title: i
                                              ? "إزالة من التنبيهات"
                                              : "Remove from alerts",
                                            children: jsx(Trash2, { size: 16 }),
                                          }),
                                        }),
                                      ],
                                    },
                                    E.id,
                                  ),
                                ),
                                S.items.length === 0 &&
                                  jsx("tr", {
                                    children: jsx("td", {
                                      colSpan: 10,
                                      className:
                                        "p-6 text-slate-400 text-center font-bold",
                                      children: i
                                        ? "لا توجد أصناف"
                                        : "No items",
                                    }),
                                  }),
                              ],
                            }),
                          ],
                        }),
                      }),
                      jsxs("div", {
                        className:
                          "lg:hidden flex flex-col gap-3 p-3 bg-slate-50",
                        children: [
                          S.items.map((E) =>
                            jsxs(
                              "div",
                              {
                                className:
                                  "bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex flex-col gap-3 relative",
                                children: [
                                  jsx("button", {
                                    onClick: () => le(S.supplierId, E.id),
                                    className:
                                      "absolute top-3 left-3 rtl:right-auto rtl:left-3 ltr:right-3 ltr:left-auto p-1.5 text-red-500 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer",
                                    title: i
                                      ? "إزالة من التنبيهات"
                                      : "Remove from alerts",
                                    children: jsx(Trash2, { size: 16 }),
                                  }),
                                  jsxs("div", {
                                    className:
                                      "flex flex-col pr-8 rtl:pr-0 rtl:pl-8",
                                    children: [
                                      jsxs("div", {
                                        className:
                                          "flex items-center gap-1.5 mb-1 flex-wrap",
                                        children: [
                                          jsx("button", {
                                            type: "button",
                                            onClick: () => ne(E, S),
                                            className:
                                              "text-xs text-blue-600 hover:text-blue-800 underline font-black cursor-pointer",
                                            title: i
                                              ? "عرض بيانات الصنف"
                                              : "View product specs",
                                            dir: "ltr",
                                            children: E.barcode,
                                          }),
                                          jsx("span", {
                                            className:
                                              "text-xs text-slate-400 font-bold",
                                            children: "•",
                                          }),
                                          jsx("span", {
                                            className:
                                              "text-xs text-slate-500 font-bold",
                                            dir: "ltr",
                                            children: E.model,
                                          }),
                                          E.department &&
                                            jsx("span", {
                                              className:
                                                "text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold",
                                              children: E.department,
                                            }),
                                        ],
                                      }),
                                      jsxs("h4", {
                                        className:
                                          "text-[13px] font-bold text-slate-800 leading-tight",
                                        children: [E.brand, " ", E.desc],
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
                                            className:
                                              "font-bold text-slate-700",
                                            children: E.inQty,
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
                                            className:
                                              "font-bold text-slate-700",
                                            children:
                                              E.returnQty > 0
                                                ? E.returnQty
                                                : "-",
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
                                            children: E.netSold,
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
                                            children: E.balance,
                                          }),
                                        ],
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className:
                                      "flex items-center justify-between border-t border-gray-100 pt-3 mt-1",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "font-bold text-slate-700 text-[13px]",
                                        children: i
                                          ? "تكرار (اوردر)"
                                          : "Order Qty",
                                      }),
                                      jsx("input", {
                                        type: "number",
                                        value: E.orderQty,
                                        onChange: (I) => {
                                          const re =
                                            parseInt(I.target.value) || 0;
                                          _((xe) =>
                                            xe.map((C) =>
                                              C.supplierId === S.supplierId
                                                ? {
                                                    ...C,
                                                    items: C.items.map((N) =>
                                                      N.id === E.id
                                                        ? { ...N, orderQty: re }
                                                        : N,
                                                    ),
                                                  }
                                                : C,
                                            ),
                                          );
                                        },
                                        className:
                                          "w-20 h-9 text-center border border-gray-300 rounded focus:border-orange-500 outline-none font-bold text-slate-700 bg-white",
                                      }),
                                    ],
                                  }),
                                ],
                              },
                              E.id,
                            ),
                          ),
                          S.items.length === 0 &&
                            jsx("div", {
                              className:
                                "p-6 text-slate-400 text-center font-bold bg-white border border-gray-200 rounded-xl",
                              children: i ? "لا توجد أصناف" : "No items",
                            }),
                        ],
                      }),
                    ],
                  }),
                ],
              },
              S.supplierId,
            ),
          ),
          oe.length === 0 &&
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
                    ? "لا توجد تنبيهات تطابق المعايير المحددة"
                    : "No alerts matching the selected criteria",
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
                          jsx(Package, {
                            className: "w-5 h-5 text-white shrink-0",
                          }),
                          jsx("h3", {
                            className: "text-sm font-black text-white",
                            children: i
                              ? "إنشاء أمر شراء"
                              : "Create Purchase Order",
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
                          "bg-orange-50/50 p-3 rounded-lg border border-orange-200/60 text-center",
                        children: jsx("p", {
                          className: "font-bold text-slate-700 text-xs",
                          children: i
                            ? `سيتم إنشاء أمر شراء لعدد ${k.items.length} صنف بإجمالي (${k.items.reduce((S, E) => S + (E.orderQty || 0), 0)} قطعة)`
                            : `Order will be created for ${k.items.length} items (${k.items.reduce((S, E) => S + (E.orderQty || 0), 0)} pcs total)`,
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
                            onClick: v,
                            className:
                              "px-3 h-[34px] bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-[6px] flex items-center gap-1.5 text-xs transition-colors cursor-pointer shadow-sm active:scale-95",
                            children: [
                              jsx(Save, { size: 14 }),
                              i ? "حفظ فقط" : "Save Only",
                            ],
                          }),
                          jsxs("button", {
                            type: "button",
                            onClick: he,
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
