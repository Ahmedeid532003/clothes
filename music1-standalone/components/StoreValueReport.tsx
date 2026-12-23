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
import { loadStoreValueRows, onProductCanvasAuth } from "@/lib/api/productReports";

export function StoreValueReport({ lang: t }) {
  const a = t === "ar",
    [n, o] = React.useState(false),
    [l, r] = React.useState(false),
    [i, p] = React.useState("table"),
    [x, j] = React.useState(""),
    [u, y] = React.useState(1),
    [g, w] = React.useState(10),
    [k, M] = React.useState(null),
    [F, c] = React.useState({
      id: "",
      barcode: "",
      name: "",
      quantity: "",
      costPrice: "",
      costTotal: "",
      sellPrice: "",
      sellTotal: "",
      promoPrice: "",
      promoTotal: "",
      group: "",
      supplierName: "",
      department: "",
      brand: "",
    }),
    T = () => {
      (c({
        id: "",
        barcode: "",
        name: "",
        quantity: "",
        costPrice: "",
        costTotal: "",
        sellPrice: "",
        sellTotal: "",
        promoPrice: "",
        promoTotal: "",
        group: "",
        supplierName: "",
        department: "",
        brand: "",
      }),
        j(""),
        y(1));
    },
    se = (N) => {
      const q = _b(N, t);
      M(q);
    },
    [B, W] = React.useState(null),
    [f, Z] = React.useState({
      id: true,
      barcode: true,
      name: true,
      quantity: true,
      costPrice: true,
      sellPrice: true,
      promoPrice: true,
      group: true,
      supplierName: true,
      department: true,
      brand: true,
    }),
    [D, setStoreRows] = React.useState([]);
  React.useEffect(() => {
    const stop = onProductCanvasAuth(() => {
      void loadStoreValueRows()
        .then((rows) => setStoreRows(rows))
        .catch((e) => console.error(e));
    });
    return stop;
  }, []);
  const fe = React.useMemo(
      () =>
        Array.from(
          new Set(D.map((N) => (a ? N.groupAr : N.group)).filter(Boolean)),
        ),
      [D, a],
    ),
    V = React.useMemo(
      () =>
        Array.from(
          new Set(
            D.map((N) => (a ? N.supplierNameAr : N.supplierName)).filter(
              Boolean,
            ),
          ),
        ),
      [D, a],
    ),
    te = React.useMemo(
      () =>
        Array.from(
          new Set(
            D.map((N) => (a ? N.departmentAr : N.department)).filter(Boolean),
          ),
        ),
      [D, a],
    ),
    ae = React.useMemo(
      () =>
        Array.from(
          new Set(D.map((N) => (a ? N.brandAr : N.brand)).filter(Boolean)),
        ),
      [D, a],
    ),
    _ = React.useMemo(
      () =>
        D.filter((N) => {
          if (x.trim()) {
            const q = x.trim().toLowerCase();
            if (!(
              N.barcode.toLowerCase().includes(q) ||
              N.name.toLowerCase().includes(q) ||
              N.nameAr.toLowerCase().includes(q) ||
              N.brand.toLowerCase().includes(q) ||
              N.brandAr.toLowerCase().includes(q) ||
              N.supplierName.toLowerCase().includes(q) ||
              N.supplierNameAr.toLowerCase().includes(q)
            ))
              return false;
          }
          if (
            (F.id && !String(N.id).includes(F.id.trim())) ||
            (F.barcode &&
              !N.barcode.toLowerCase().includes(F.barcode.trim().toLowerCase()))
          )
            return false;
          if (F.name) {
            const q = F.name.trim().toLowerCase();
            if (!(
              (N.nameAr || "").toLowerCase().includes(q) ||
              (N.name || "").toLowerCase().includes(q)
            ))
              return false;
          }
          if (
            (F.quantity && !String(N.quantity).includes(F.quantity.trim())) ||
            (F.costPrice && !String(N.costPrice).includes(F.costPrice.trim()))
          )
            return false;
          if (F.costTotal) {
            const q = (N.quantity || 0) * (N.costPrice || 0);
            if (!String(q).includes(F.costTotal.trim())) return false;
          }
          if (F.sellPrice && !String(N.sellPrice).includes(F.sellPrice.trim()))
            return false;
          if (F.sellTotal) {
            const q = (N.quantity || 0) * (N.sellPrice || 0);
            if (!String(q).includes(F.sellTotal.trim())) return false;
          }
          if (
            F.promoPrice &&
            !String(N.promoPrice).includes(F.promoPrice.trim())
          )
            return false;
          if (F.promoTotal) {
            const q = (N.quantity || 0) * (N.promoPrice || 0);
            if (!String(q).includes(F.promoTotal.trim())) return false;
          }
          return !(
            (F.group &&
              (a ? N.groupAr : N.group) !== F.group &&
              N.group !== F.group &&
              N.groupAr !== F.group) ||
            (F.supplierName &&
              (a ? N.supplierNameAr : N.supplierName) !== F.supplierName &&
              N.supplierName !== F.supplierName &&
              N.supplierNameAr !== F.supplierName) ||
            (F.department &&
              (a ? N.departmentAr : N.department) !== F.department &&
              N.department !== F.department &&
              N.departmentAr !== F.department) ||
            (F.brand &&
              (a ? N.brandAr : N.brand) !== F.brand &&
              N.brand !== F.brand &&
              N.brandAr !== F.brand)
          );
        }),
      [D, x, F, a],
    ),
    oe = (N) => {
      W((q) =>
        (q == null ? undefined : q.key) === N
          ? { key: N, direction: q.direction === "asc" ? "desc" : "asc" }
          : { key: N, direction: "desc" },
      );
    },
    ne = React.useMemo(() => {
      let N = [..._];
      return B
        ? N.sort((q, Y) => {
            let de = q[B.key],
              z = Y[B.key];
            return (
              B.key === "costTotal"
                ? ((de = (q.quantity || 0) * (q.costPrice || 0)),
                  (z = (Y.quantity || 0) * (Y.costPrice || 0)))
                : B.key === "sellTotal"
                  ? ((de = (q.quantity || 0) * (q.sellPrice || 0)),
                    (z = (Y.quantity || 0) * (Y.sellPrice || 0)))
                  : B.key === "promoTotal"
                    ? ((de = (q.quantity || 0) * (q.promoPrice || 0)),
                      (z = (Y.quantity || 0) * (Y.promoPrice || 0)))
                    : B.key === "name"
                      ? ((de = a ? q.nameAr : q.name),
                        (z = a ? Y.nameAr : Y.name))
                      : B.key === "group"
                        ? ((de = a ? q.groupAr : q.group),
                          (z = a ? Y.groupAr : Y.group))
                        : B.key === "supplierName"
                          ? ((de = a ? q.supplierNameAr : q.supplierName),
                            (z = a ? Y.supplierNameAr : Y.supplierName))
                          : B.key === "department"
                            ? ((de = a ? q.departmentAr : q.department),
                              (z = a ? Y.departmentAr : Y.department))
                            : B.key === "brand" &&
                              ((de = a ? q.brandAr : q.brand),
                              (z = a ? Y.brandAr : Y.brand)),
              typeof de == "string" && typeof z == "string"
                ? B.direction === "asc"
                  ? de.localeCompare(z, a ? "ar" : "en")
                  : z.localeCompare(de, a ? "ar" : "en")
                : de < z
                  ? B.direction === "asc"
                    ? -1
                    : 1
                  : de > z
                    ? B.direction === "asc"
                      ? 1
                      : -1
                    : 0
            );
          })
        : N;
    }, [_, B, a]),
    le = _.length,
    b = React.useMemo(() => _.reduce((N, q) => N + (q.quantity || 0), 0), [_]),
    he = React.useMemo(
      () => _.reduce((N, q) => N + (q.quantity || 0) * (q.costPrice || 0), 0),
      [_],
    ),
    v = React.useMemo(
      () => _.reduce((N, q) => N + (q.quantity || 0) * (q.sellPrice || 0), 0),
      [_],
    ),
    S = React.useMemo(
      () => _.reduce((N, q) => N + (q.quantity || 0) * (q.promoPrice || 0), 0),
      [_],
    ),
    E = Math.ceil(ne.length / g) || 1,
    I = ne.slice((u - 1) * g, u * g),
    re = (N) =>
      (B == null ? undefined : B.key) === N
        ? B.direction === "asc"
          ? jsx(ChevronUp, {
              size: 14,
              className: "text-white shrink-0 stroke-[3]",
            })
          : jsx(ChevronDown, {
              size: 14,
              className: "text-white shrink-0 stroke-[3]",
            })
        : jsx(ArrowUpDown, {
            size: 11,
            className:
              "text-white/60 hover:text-white shrink-0 transition-opacity",
          }),
    xe = React.useMemo(
      () =>
        ne.map((N) => ({
          ...N,
          nameDisplay: a ? N.nameAr : N.name,
          costTotal: (N.quantity * N.costPrice).toFixed(2),
          sellTotal: (N.quantity * N.sellPrice).toFixed(2),
          promoTotal: (N.quantity * N.promoPrice).toFixed(2),
        })),
      [ne, a],
    ),
    C =
      1 +
      (f.costPrice ? 1 : 0) +
      (f.sellPrice ? 1 : 0) +
      (f.promoPrice ? 1 : 0);
  return jsxs("div", {
    className: "flex flex-col gap-[20px] -mx-[8px]",
    children: [
      jsxs("div", {
        className: cn(
          "grid gap-4",
          C === 4 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
          C === 3 && "grid-cols-1 sm:grid-cols-3 lg:grid-cols-3",
          C === 2 && "grid-cols-1 sm:grid-cols-2 lg:grid-cols-2",
          C === 1 && "grid-cols-1",
        ),
        children: [
          jsxs("div", {
            className:
              "bg-white border border-gray-300 hover:border-orange-300 rounded-[12px] h-[84px] p-3 text-left rtl:text-right flex items-center gap-3 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
            children: [
              jsx("div", {
                className:
                  "w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center shrink-0",
                children: jsx(Package, { size: 20 }),
              }),
              jsxs("div", {
                className: "flex-1 min-w-0 flex flex-col justify-center mt-1",
                children: [
                  jsx("h4", {
                    className:
                      "text-[11px] font-semibold text-[#141313] mb-1.5 truncate",
                    children: a ? "الأصناف" : "Products",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: le,
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: a ? "صنف" : "Items",
                          }),
                        ],
                      }),
                      jsx("div", { className: "w-[1px] h-6 bg-slate-200" }),
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: b.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: a ? "كمية" : "Qty",
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          f.costPrice &&
            jsxs("div", {
              className:
                "bg-white border border-gray-300 hover:border-orange-300 rounded-[12px] h-[84px] p-3 text-left rtl:text-right flex items-center gap-3 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
              children: [
                jsx("div", {
                  className:
                    "w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center shrink-0",
                  children: jsx(DollarSign, { size: 20 }),
                }),
                jsxs("div", {
                  className: "flex-1 min-w-0 flex flex-col justify-center mt-1",
                  children: [
                    jsx("h4", {
                      className:
                        "text-[11px] font-semibold text-[#141313] mb-1.5 truncate",
                      children: a
                        ? "اجمالى القيمه بسعر الشراء"
                        : "Total Value at Purchase Price",
                    }),
                    jsxs("div", {
                      className: "flex items-baseline gap-1",
                      children: [
                        jsx("span", {
                          className:
                            "text-sm font-black text-slate-800 tracking-tight",
                          children: he.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }),
                        }),
                        jsx("span", {
                          className:
                            "text-[10px] text-slate-400 font-bold ml-1 rtl:mr-1",
                          children: a ? "ج.م" : "EGP",
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          f.sellPrice &&
            jsxs("div", {
              className:
                "bg-white border border-gray-300 hover:border-orange-300 rounded-[12px] h-[84px] p-3 text-left rtl:text-right flex items-center gap-3 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
              children: [
                jsx("div", {
                  className:
                    "w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center shrink-0",
                  children: jsx(Tag, { size: 20 }),
                }),
                jsxs("div", {
                  className: "flex-1 min-w-0 flex flex-col justify-center mt-1",
                  children: [
                    jsx("h4", {
                      className:
                        "text-[11px] font-semibold text-[#141313] mb-1.5 truncate",
                      children: a
                        ? "اجمالى القيمه بسعر البيع"
                        : "Total Value at Selling Price",
                    }),
                    jsxs("div", {
                      className: "flex items-baseline gap-1",
                      children: [
                        jsx("span", {
                          className:
                            "text-sm font-black text-slate-800 tracking-tight",
                          children: v.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }),
                        }),
                        jsx("span", {
                          className:
                            "text-[10px] text-slate-400 font-bold ml-1 rtl:mr-1",
                          children: a ? "ج.م" : "EGP",
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          f.promoPrice &&
            jsxs("div", {
              className:
                "bg-white border border-gray-300 hover:border-orange-300 rounded-[12px] h-[84px] p-3 text-left rtl:text-right flex items-center gap-3 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
              children: [
                jsx("div", {
                  className:
                    "w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center shrink-0",
                  children: jsx(Percent, { size: 20 }),
                }),
                jsxs("div", {
                  className: "flex-1 min-w-0 flex flex-col justify-center mt-1",
                  children: [
                    jsx("h4", {
                      className:
                        "text-[11px] font-semibold text-[#141313] mb-1.5 truncate",
                      children: a
                        ? "اجمالى القيمه بسعر العرض"
                        : "Total Value at Offer Price",
                    }),
                    jsxs("div", {
                      className: "flex items-baseline gap-1",
                      children: [
                        jsx("span", {
                          className:
                            "text-sm font-black text-slate-800 tracking-tight",
                          children: S.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }),
                        }),
                        jsx("span", {
                          className:
                            "text-[10px] text-slate-400 font-bold ml-1 rtl:mr-1",
                          children: a ? "ج.م" : "EGP",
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
          "bg-white border border-gray-300 rounded-[10px] overflow-visible shadow-sm relative pt-[13px] mt-[-10px] mb-[0px] h-auto min-h-[427px] flex flex-col",
        children: [
          jsxs("div", {
            className:
              "p-[5px] mt-[-13px] h-[43px] border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 w-full rounded-t-[12px]",
            children: [
              jsxs("div", {
                className: "flex items-center gap-2",
                children: [
                  jsx("button", {
                    onClick: () => o(true),
                    className:
                      "w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-lg shadow-sm transition-all cursor-pointer active:scale-95 shrink-0",
                    title: a ? "تخصيص الأعمدة" : "Columns",
                    children: jsx(Settings, { size: 15 }),
                  }),
                  jsx(ColumnCustomizerModal, {
                    isOpen: n,
                    onClose: () => o(false),
                    customColumnLabels: {
                      id: { en: "#", ar: "#" },
                      barcode: { en: "Barcode", ar: "الباركود" },
                      name: { en: "Item Name / Model", ar: "اسم وموديل الصنف" },
                      quantity: { en: "Quantity", ar: "الكمية" },
                      costPrice: {
                        en: "Purchase Price (Unit/Total)",
                        ar: "سعر الشراء (قيمة/إجمالي)",
                      },
                      sellPrice: {
                        en: "Sell Price (Unit/Total)",
                        ar: "سعر البيع (قيمة/إجمالي)",
                      },
                      promoPrice: {
                        en: "Offer Price (Unit/Total)",
                        ar: "سعر العرض (قيمة/إجمالي)",
                      },
                      group: { en: "Item Group", ar: "مجموعة الصنف" },
                      supplierName: { en: "Supplier Name", ar: "اسم المورد" },
                      department: { en: "Department", ar: "القسم" },
                      brand: { en: "Brand", ar: "البراند" },
                    },
                    visibleColumns: f,
                    onApply: (N) => Z(N),
                    lang: t,
                    title: a ? "شاشة تخصيص الأعمدة" : "Customize Columns",
                    subtitle: a
                      ? "تقرير ارصده وقيمه مخزن / فرع"
                      : "Store/Branch Balances & Value Report",
                  }),
                  jsx(ExportDataButton, {
                    data: xe,
                    title: a
                      ? "تقرير ارصده وقيمه مخزن / فرع"
                      : "Store/Branch Balances & Value Report",
                    lang: t,
                    className: "w-[32px] h-[32px]",
                    hideText: true,
                  }),
                  jsx("button", {
                    onClick: () => p(i === "table" ? "cards" : "table"),
                    className:
                      "h-[32px] px-3 flex items-center justify-center gap-1.5 bg-white border border-gray-300 rounded-[8px] hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer select-none font-black text-[11px]",
                    title: a ? "تبديل العرض" : "Toggle View",
                    children:
                      i === "table"
                        ? jsxs(Fragment, {
                            children: [
                              jsx(Grid3x3, {
                                size: 14,
                                className: "text-[#0a1945]",
                              }),
                              jsx("span", { children: a ? "بطاقات" : "Cards" }),
                            ],
                          })
                        : jsxs(Fragment, {
                            children: [
                              jsx(List, {
                                size: 14,
                                className: "text-orange-500",
                              }),
                              jsx("span", { children: a ? "جدول" : "Table" }),
                            ],
                          }),
                  }),
                ],
              }),
              jsxs("div", {
                className:
                  "flex items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md justify-end",
                children: [
                  jsx("button", {
                    onClick: () => {
                      i === "cards" ? (p("table"), r(true)) : r(!l);
                    },
                    className: cn(
                      "w-[32px] h-[32px] flex items-center justify-center rounded-[8px] border transition cursor-pointer select-none",
                      l
                        ? "bg-[#0a1945] text-white border-[#0a1945]"
                        : "bg-white text-orange-500 border-gray-300 hover:border-orange-400",
                    ),
                    title: a ? "بحث متقدم" : "Advanced Search",
                    children: jsx(Filter, { size: 15 }),
                  }),
                  jsxs("div", {
                    className:
                      "relative flex-1 flex items-center max-w-[300px]",
                    children: [
                      jsx(Search, {
                        size: 14,
                        className:
                          "absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none",
                      }),
                      jsx("input", {
                        type: "text",
                        value: x,
                        onChange: (N) => j(N.target.value),
                        placeholder: a
                          ? "البحث بالاسم، الكود، الباركود..."
                          : "Search by name, SKU...",
                        className:
                          "w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[8px] outline-none focus:border-orange-400 transition h-[32px]",
                      }),
                      x &&
                        jsx("button", {
                          onClick: () => j(""),
                          className:
                            "absolute right-3 rtl:left-3 rtl:right-auto top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-orange-500 rounded-lg hover:bg-slate-100 transition cursor-pointer",
                          children: jsx(XIcon, { size: 13 }),
                        }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          i === "table"
            ? jsx("div", {
                className:
                  "overflow-x-auto max-h-[520px] overflow-y-auto relative bg-white",
                children: jsxs("table", {
                  className:
                    "w-full text-left rtl:text-right border-collapse text-xs font-bold text-slate-700",
                  children: [
                    jsxs("thead", {
                      className:
                        "sticky top-0 z-30 bg-orange-500 text-white select-none",
                      children: [
                        jsxs("tr", {
                          className:
                            "bg-[#FF6900] text-white font-extrabold border-b border-orange-600",
                          children: [
                            f.id &&
                              jsx("th", {
                                rowSpan: 2,
                                onClick: () => oe("id"),
                                className:
                                  "p-2 border border-orange-600 text-center w-12 cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                title: a ? "ترتيب حسب الرقم" : "Sort by ID",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1",
                                  children: [
                                    jsx("span", { children: "#" }),
                                    re("id"),
                                  ],
                                }),
                              }),
                            f.barcode &&
                              jsx("th", {
                                rowSpan: 2,
                                onClick: () => oe("barcode"),
                                className:
                                  "p-2 border border-orange-600 text-center min-w-[105px] cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                title: a
                                  ? "ترتيب حسب الباركود"
                                  : "Sort by Barcode",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1",
                                  children: [
                                    jsx("span", {
                                      children: a ? "الباركود" : "Barcode",
                                    }),
                                    re("barcode"),
                                  ],
                                }),
                              }),
                            f.name &&
                              jsx("th", {
                                rowSpan: 2,
                                onClick: () => oe("name"),
                                className:
                                  "p-2 border border-orange-600 min-w-[190px] text-right cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                title: a
                                  ? "ترتيب حسب اسم الصنف"
                                  : "Sort by Item Name",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-between gap-1",
                                  children: [
                                    jsx("span", {
                                      children: a
                                        ? "اسم وموديل الصنف"
                                        : "Item Name / Model",
                                    }),
                                    re("name"),
                                  ],
                                }),
                              }),
                            f.quantity &&
                              jsx("th", {
                                rowSpan: 2,
                                onClick: () => oe("quantity"),
                                className:
                                  "p-2 border border-orange-600 text-center min-w-[70px] cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                title: a
                                  ? "ترتيب حسب الكمية"
                                  : "Sort by Quantity",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1",
                                  children: [
                                    jsx("span", {
                                      children: a ? "الكمية" : "Quantity",
                                    }),
                                    re("quantity"),
                                  ],
                                }),
                              }),
                            f.costPrice &&
                              jsx("th", {
                                colSpan: 2,
                                className:
                                  "p-2 border border-orange-600 text-center select-none",
                                children: jsx("span", {
                                  children: a ? "سعر الشراء" : "Purchase Price",
                                }),
                              }),
                            f.sellPrice &&
                              jsx("th", {
                                colSpan: 2,
                                className:
                                  "p-2 border border-orange-600 text-center select-none",
                                children: jsx("span", {
                                  children: a ? "سعر البيع" : "Sell Price",
                                }),
                              }),
                            f.promoPrice &&
                              jsx("th", {
                                colSpan: 2,
                                className:
                                  "p-2 border border-orange-600 text-center select-none",
                                children: jsx("span", {
                                  children: a ? "سعر العرض" : "Offer Price",
                                }),
                              }),
                            f.group &&
                              jsx("th", {
                                rowSpan: 2,
                                onClick: () => oe("group"),
                                className:
                                  "p-2 border border-orange-600 text-center cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                title: a
                                  ? "ترتيب حسب مجموعة الصنف"
                                  : "Sort by Group",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1",
                                  children: [
                                    jsx("span", {
                                      children: a
                                        ? "مجموعة الصنف"
                                        : "Item Group",
                                    }),
                                    re("group"),
                                  ],
                                }),
                              }),
                            f.supplierName &&
                              jsx("th", {
                                rowSpan: 2,
                                onClick: () => oe("supplierName"),
                                className:
                                  "p-2 border border-orange-600 text-right cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                title: a
                                  ? "ترتيب حسب المورد"
                                  : "Sort by Supplier",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-between gap-1",
                                  children: [
                                    jsx("span", {
                                      children: a ? "اسم المورد" : "Supplier",
                                    }),
                                    re("supplierName"),
                                  ],
                                }),
                              }),
                            f.department &&
                              jsx("th", {
                                rowSpan: 2,
                                onClick: () => oe("department"),
                                className:
                                  "p-2 border border-orange-600 text-center cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                title: a
                                  ? "ترتيب حسب القسم"
                                  : "Sort by Department",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1",
                                  children: [
                                    jsx("span", {
                                      children: a ? "القسم" : "Department",
                                    }),
                                    re("department"),
                                  ],
                                }),
                              }),
                            f.brand &&
                              jsx("th", {
                                rowSpan: 2,
                                onClick: () => oe("brand"),
                                className:
                                  "p-2 border border-orange-600 text-center cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                title: a
                                  ? "ترتيب حسب البراند"
                                  : "Sort by Brand",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1",
                                  children: [
                                    jsx("span", {
                                      children: a ? "البراند" : "Brand",
                                    }),
                                    re("brand"),
                                  ],
                                }),
                              }),
                          ],
                        }),
                        jsxs("tr", {
                          className:
                            "bg-[#FF6900] text-white font-bold border-b border-orange-600 text-[11px]",
                          children: [
                            f.costPrice &&
                              jsxs(Fragment, {
                                children: [
                                  jsx("th", {
                                    onClick: () => oe("costPrice"),
                                    className:
                                      "p-1 border border-orange-600 text-center w-20 cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                    title: a
                                      ? "ترتيب حسب قيمة سعر الشراء"
                                      : "Sort by Purchase Unit Cost",
                                    children: jsxs("div", {
                                      className:
                                        "flex items-center justify-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: a ? "قيمة" : "Unit",
                                        }),
                                        re("costPrice"),
                                      ],
                                    }),
                                  }),
                                  jsx("th", {
                                    onClick: () => oe("costTotal"),
                                    className:
                                      "p-1 border border-orange-600 text-center w-24 cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                    title: a
                                      ? "ترتيب حسب إجمالي سعر الشراء"
                                      : "Sort by Purchase Total",
                                    children: jsxs("div", {
                                      className:
                                        "flex items-center justify-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: a ? "إجمالي" : "Total",
                                        }),
                                        re("costTotal"),
                                      ],
                                    }),
                                  }),
                                ],
                              }),
                            f.sellPrice &&
                              jsxs(Fragment, {
                                children: [
                                  jsx("th", {
                                    onClick: () => oe("sellPrice"),
                                    className:
                                      "p-1 border border-orange-600 text-center w-20 cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                    title: a
                                      ? "ترتيب حسب قيمة سعر البيع"
                                      : "Sort by Sell Unit Price",
                                    children: jsxs("div", {
                                      className:
                                        "flex items-center justify-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: a ? "قيمة" : "Unit",
                                        }),
                                        re("sellPrice"),
                                      ],
                                    }),
                                  }),
                                  jsx("th", {
                                    onClick: () => oe("sellTotal"),
                                    className:
                                      "p-1 border border-orange-600 text-center w-24 cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                    title: a
                                      ? "ترتيب حسب إجمالي سعر البيع"
                                      : "Sort by Sell Total",
                                    children: jsxs("div", {
                                      className:
                                        "flex items-center justify-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: a ? "إجمالي" : "Total",
                                        }),
                                        re("sellTotal"),
                                      ],
                                    }),
                                  }),
                                ],
                              }),
                            f.promoPrice &&
                              jsxs(Fragment, {
                                children: [
                                  jsx("th", {
                                    onClick: () => oe("promoPrice"),
                                    className:
                                      "p-1 border border-orange-600 text-center w-20 cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                    title: a
                                      ? "ترتيب حسب قيمة سعر العرض"
                                      : "Sort by Offer Unit Price",
                                    children: jsxs("div", {
                                      className:
                                        "flex items-center justify-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: a ? "قيمة" : "Unit",
                                        }),
                                        re("promoPrice"),
                                      ],
                                    }),
                                  }),
                                  jsx("th", {
                                    onClick: () => oe("promoTotal"),
                                    className:
                                      "p-1 border border-orange-600 text-center w-24 cursor-pointer hover:bg-orange-600/80 select-none transition-colors",
                                    title: a
                                      ? "ترتيب حسب إجمالي سعر العرض"
                                      : "Sort by Offer Total",
                                    children: jsxs("div", {
                                      className:
                                        "flex items-center justify-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: a ? "إجمالي" : "Total",
                                        }),
                                        re("promoTotal"),
                                      ],
                                    }),
                                  }),
                                ],
                              }),
                          ],
                        }),
                        l &&
                          jsxs("tr", {
                            className:
                              "bg-white border-b border-gray-300 text-slate-700 animate-in fade-in slide-in-from-top-1 duration-150",
                            children: [
                              f.id &&
                                jsx("td", {
                                  className:
                                    "w-12 p-[1.5px] text-center border border-gray-300 h-[34px] bg-slate-50/70",
                                  children: jsx("button", {
                                    type: "button",
                                    onClick: T,
                                    title: a
                                      ? "مسح وإعادة ضبط كل فلاتر البحث"
                                      : "Reset all filters",
                                    className:
                                      "w-full h-full flex items-center justify-center rounded-[3px] hover:bg-red-50 text-red-500 hover:text-red-700 cursor-pointer transition-colors",
                                    children: jsx(XIcon, {
                                      size: 15,
                                      className:
                                        "text-red-500 hover:text-red-700 stroke-[2.5]",
                                    }),
                                  }),
                                }),
                              f.barcode &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.barcode,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            barcode: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-2 rtl:pl-6 rtl:pr-2 ltr:pr-6 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-right rtl:text-right",
                                      }),
                                      jsx(Search, {
                                        size: 12,
                                        className:
                                          "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.name &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.name,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            name: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-2 rtl:pl-6 rtl:pr-2 ltr:pr-6 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal transition-colors text-right rtl:text-right",
                                      }),
                                      jsx(Search, {
                                        size: 12,
                                        className:
                                          "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.quantity &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.quantity,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            quantity: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-2 rtl:pl-6 rtl:pr-2 ltr:pr-6 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                      }),
                                      jsx(Search, {
                                        size: 12,
                                        className:
                                          "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.costPrice &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.costPrice,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            costPrice: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-1.5 rtl:pl-5 rtl:pr-1 ltr:pr-5 ltr:pl-1 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                      }),
                                      jsx(Search, {
                                        size: 11,
                                        className:
                                          "absolute rtl:left-1 rtl:right-auto ltr:right-1 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.costPrice &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.costTotal,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            costTotal: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-1.5 rtl:pl-5 rtl:pr-1 ltr:pr-5 ltr:pl-1 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                      }),
                                      jsx(Search, {
                                        size: 11,
                                        className:
                                          "absolute rtl:left-1 rtl:right-auto ltr:right-1 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.sellPrice &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.sellPrice,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            sellPrice: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-1.5 rtl:pl-5 rtl:pr-1 ltr:pr-5 ltr:pl-1 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                      }),
                                      jsx(Search, {
                                        size: 11,
                                        className:
                                          "absolute rtl:left-1 rtl:right-auto ltr:right-1 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.sellPrice &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.sellTotal,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            sellTotal: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-1.5 rtl:pl-5 rtl:pr-1 ltr:pr-5 ltr:pl-1 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                      }),
                                      jsx(Search, {
                                        size: 11,
                                        className:
                                          "absolute rtl:left-1 rtl:right-auto ltr:right-1 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.promoPrice &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.promoPrice,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            promoPrice: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-1.5 rtl:pl-5 rtl:pr-1 ltr:pr-5 ltr:pl-1 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                      }),
                                      jsx(Search, {
                                        size: 11,
                                        className:
                                          "absolute rtl:left-1 rtl:right-auto ltr:right-1 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.promoPrice &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-full w-full",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: F.promoTotal,
                                        onChange: (N) => {
                                          (c((q) => ({
                                            ...q,
                                            promoTotal: N.target.value,
                                          })),
                                            y(1));
                                        },
                                        placeholder: a ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full text-xs px-1.5 rtl:pl-5 rtl:pr-1 ltr:pr-5 ltr:pl-1 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                      }),
                                      jsx(Search, {
                                        size: 11,
                                        className:
                                          "absolute rtl:left-1 rtl:right-auto ltr:right-1 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              f.group &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("select", {
                                    value: F.group,
                                    onChange: (N) => {
                                      (c((q) => ({
                                        ...q,
                                        group: N.target.value,
                                      })),
                                        y(1));
                                    },
                                    className:
                                      "w-full h-full text-xs px-1.5 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 transition-colors cursor-pointer text-right rtl:text-right",
                                    children: [
                                      jsx("option", {
                                        value: "",
                                        children: a ? "الكل" : "All",
                                      }),
                                      fe.map((N) =>
                                        jsx(
                                          "option",
                                          { value: N, children: N },
                                          N,
                                        ),
                                      ),
                                    ],
                                  }),
                                }),
                              f.supplierName &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("select", {
                                    value: F.supplierName,
                                    onChange: (N) => {
                                      (c((q) => ({
                                        ...q,
                                        supplierName: N.target.value,
                                      })),
                                        y(1));
                                    },
                                    className:
                                      "w-full h-full text-xs px-1.5 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 transition-colors cursor-pointer text-right rtl:text-right",
                                    children: [
                                      jsx("option", {
                                        value: "",
                                        children: a ? "الكل" : "All",
                                      }),
                                      V.map((N) =>
                                        jsx(
                                          "option",
                                          { value: N, children: N },
                                          N,
                                        ),
                                      ),
                                    ],
                                  }),
                                }),
                              f.department &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("select", {
                                    value: F.department,
                                    onChange: (N) => {
                                      (c((q) => ({
                                        ...q,
                                        department: N.target.value,
                                      })),
                                        y(1));
                                    },
                                    className:
                                      "w-full h-full text-xs px-1.5 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 transition-colors cursor-pointer text-right rtl:text-right",
                                    children: [
                                      jsx("option", {
                                        value: "",
                                        children: a ? "الكل" : "All",
                                      }),
                                      te.map((N) =>
                                        jsx(
                                          "option",
                                          { value: N, children: N },
                                          N,
                                        ),
                                      ),
                                    ],
                                  }),
                                }),
                              f.brand &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px]",
                                  children: jsxs("select", {
                                    value: F.brand,
                                    onChange: (N) => {
                                      (c((q) => ({
                                        ...q,
                                        brand: N.target.value,
                                      })),
                                        y(1));
                                    },
                                    className:
                                      "w-full h-full text-xs px-1.5 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 transition-colors cursor-pointer text-right rtl:text-right",
                                    children: [
                                      jsx("option", {
                                        value: "",
                                        children: a ? "الكل" : "All",
                                      }),
                                      ae.map((N) =>
                                        jsx(
                                          "option",
                                          { value: N, children: N },
                                          N,
                                        ),
                                      ),
                                    ],
                                  }),
                                }),
                            ],
                          }),
                      ],
                    }),
                    jsxs("tbody", {
                      className: "divide-y divide-gray-300",
                      children: [
                        I.map((N, q) => {
                          const Y = (N.quantity || 0) * (N.costPrice || 0),
                            de = (N.quantity || 0) * (N.sellPrice || 0),
                            z = (N.quantity || 0) * (N.promoPrice || 0);
                          return jsxs(
                            "tr",
                            {
                              className:
                                "h-[40px] hover:bg-orange-50/50 transition-colors group",
                              children: [
                                f.id &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center text-slate-400 font-bold",
                                    children: (u - 1) * g + q + 1,
                                  }),
                                f.barcode &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center font-mono text-[11px] text-slate-800 font-bold",
                                    children: jsx("button", {
                                      type: "button",
                                      onClick: () => se(N),
                                      className:
                                        "text-[#FF6900] hover:text-orange-700 hover:underline font-mono font-bold cursor-pointer transition-colors inline-block",
                                      title: a
                                        ? "عرض بيانات الصنف"
                                        : "View product details",
                                      children: N.barcode,
                                    }),
                                  }),
                                f.name &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300",
                                    children: jsxs("div", {
                                      className: "flex items-center gap-2",
                                      children: [
                                        jsx("div", {
                                          className:
                                            "w-5 h-5 rounded-md bg-slate-100 border border-gray-300 flex items-center justify-center shrink-0",
                                          children: jsx(Tag, {
                                            size: 11,
                                            className: "text-slate-400",
                                          }),
                                        }),
                                        jsx("span", {
                                          className:
                                            "font-bold text-slate-700 truncate max-w-[200px]",
                                          title: a ? N.nameAr : N.name,
                                          children: a ? N.nameAr : N.name,
                                        }),
                                      ],
                                    }),
                                  }),
                                f.quantity &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center",
                                    children: jsx("span", {
                                      className:
                                        "inline-flex items-center justify-center min-w-[32px] h-5 px-1.5 text-xs font-black rounded bg-orange-100 text-orange-600 border border-orange-200 font-mono",
                                      children: N.quantity,
                                    }),
                                  }),
                                f.costPrice &&
                                  jsxs(Fragment, {
                                    children: [
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-2 border border-gray-300 text-center text-slate-700 font-bold font-mono",
                                        children: (N.costPrice || 0).toFixed(2),
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-2 border border-gray-300 text-center text-emerald-600 font-black font-mono",
                                        children: Y.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }),
                                      }),
                                    ],
                                  }),
                                f.sellPrice &&
                                  jsxs(Fragment, {
                                    children: [
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-2 border border-gray-300 text-center text-slate-700 font-bold font-mono",
                                        children: (N.sellPrice || 0).toFixed(2),
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-2 border border-gray-300 text-center text-blue-600 font-black font-mono",
                                        children: de.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }),
                                      }),
                                    ],
                                  }),
                                f.promoPrice &&
                                  jsxs(Fragment, {
                                    children: [
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-2 border border-gray-300 text-center text-slate-700 font-bold font-mono",
                                        children: (N.promoPrice || 0).toFixed(
                                          2,
                                        ),
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-2 border border-gray-300 text-center text-purple-600 font-black font-mono",
                                        children: z.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }),
                                      }),
                                    ],
                                  }),
                                f.group &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center text-slate-600 font-bold",
                                    children: a ? N.groupAr : N.group,
                                  }),
                                f.supplierName &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-slate-600",
                                    children: jsxs("span", {
                                      className: "flex items-center gap-1.5",
                                      children: [
                                        jsx(Building2, {
                                          size: 12,
                                          className: "text-slate-400 shrink-0",
                                        }),
                                        jsx("span", {
                                          className: "truncate max-w-[150px]",
                                          children: a
                                            ? N.supplierNameAr
                                            : N.supplierName,
                                        }),
                                      ],
                                    }),
                                  }),
                                f.department &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center text-slate-500 text-[11px] font-bold",
                                    children: a ? N.departmentAr : N.department,
                                  }),
                                f.brand &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center text-slate-500 text-[11px] font-bold",
                                    children: a ? N.brandAr : N.brand,
                                  }),
                              ],
                            },
                            N.id,
                          );
                        }),
                        I.length === 0 &&
                          jsx("tr", {
                            children: jsx("td", {
                              colSpan: 20,
                              className: "p-8 text-center text-slate-500",
                              children: a
                                ? "لا توجد بيانات مطابقة"
                                : "No matching data found",
                            }),
                          }),
                      ],
                    }),
                  ],
                }),
              })
            : jsxs("div", {
                className:
                  "p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 bg-slate-50/50 rounded-b-3xl",
                children: [
                  I.map((N, q) => {
                    const Y = (N.quantity || 0) * (N.costPrice || 0),
                      de = (N.quantity || 0) * (N.sellPrice || 0),
                      z = (N.quantity || 0) * (N.promoPrice || 0);
                    return jsxs(
                      "div",
                      {
                        className:
                          "bg-white border border-gray-300 rounded-2xl p-4 shadow-xs hover:shadow-md hover:border-orange-200 transition-all",
                        children: [
                          jsxs("div", {
                            className:
                              "flex items-center justify-between mb-3 border-b border-gray-300 pb-3",
                            children: [
                              jsxs("div", {
                                className: "flex items-center gap-2",
                                children: [
                                  jsx("span", {
                                    className:
                                      "w-6 h-6 flex items-center justify-center rounded bg-slate-100 text-slate-500 font-bold text-xs",
                                    children: (u - 1) * g + q + 1,
                                  }),
                                  jsx("button", {
                                    type: "button",
                                    onClick: () => se(N),
                                    className:
                                      "text-xs font-mono text-[#FF6900] hover:text-orange-700 hover:underline font-bold cursor-pointer transition-colors",
                                    title: a
                                      ? "عرض بيانات الصنف"
                                      : "View product details",
                                    children: N.barcode,
                                  }),
                                ],
                              }),
                              jsxs("span", {
                                className:
                                  "inline-flex items-center justify-center min-w-[32px] h-5 px-1.5 text-xs font-black rounded bg-orange-100 text-orange-600 border border-orange-200 font-mono",
                                children: [N.quantity, " ", a ? "قطعة" : "pcs"],
                              }),
                            ],
                          }),
                          jsx("h4", {
                            className:
                              "font-bold text-sm text-slate-800 mb-4 line-clamp-2",
                            title: a ? N.nameAr : N.name,
                            children: a ? N.nameAr : N.name,
                          }),
                          jsxs("div", {
                            className: "space-y-2 text-xs",
                            children: [
                              jsxs("div", {
                                className:
                                  "flex justify-between items-center py-1 border-b border-gray-200",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-500 font-bold",
                                    children: a
                                      ? "سعر الشراء (قيمة/إجمالي)"
                                      : "Cost (Unit/Total)",
                                  }),
                                  jsxs("div", {
                                    className:
                                      "flex items-center gap-1 font-mono",
                                    children: [
                                      jsx("span", {
                                        className: "text-slate-600",
                                        children: (N.costPrice || 0).toFixed(2),
                                      }),
                                      jsx("span", {
                                        className: "text-slate-300",
                                        children: "/",
                                      }),
                                      jsx("span", {
                                        className:
                                          "font-black text-emerald-600",
                                        children: Y.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }),
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex justify-between items-center py-1 border-b border-gray-200",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-500 font-bold",
                                    children: a
                                      ? "سعر البيع (قيمة/إجمالي)"
                                      : "Sell (Unit/Total)",
                                  }),
                                  jsxs("div", {
                                    className:
                                      "flex items-center gap-1 font-mono",
                                    children: [
                                      jsx("span", {
                                        className: "text-slate-600",
                                        children: (N.sellPrice || 0).toFixed(2),
                                      }),
                                      jsx("span", {
                                        className: "text-slate-300",
                                        children: "/",
                                      }),
                                      jsx("span", {
                                        className: "font-black text-blue-600",
                                        children: de.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }),
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex justify-between items-center py-1",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-500 font-bold",
                                    children: a
                                      ? "سعر العرض (قيمة/إجمالي)"
                                      : "Offer (Unit/Total)",
                                  }),
                                  jsxs("div", {
                                    className:
                                      "flex items-center gap-1 font-mono",
                                    children: [
                                      jsx("span", {
                                        className: "text-slate-600",
                                        children: (N.promoPrice || 0).toFixed(
                                          2,
                                        ),
                                      }),
                                      jsx("span", {
                                        className: "text-slate-300",
                                        children: "/",
                                      }),
                                      jsx("span", {
                                        className: "font-black text-purple-600",
                                        children: z.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }),
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      },
                      N.id,
                    );
                  }),
                  I.length === 0 &&
                    jsx("div", {
                      className:
                        "col-span-full p-8 text-center text-slate-500 bg-white rounded-2xl border border-dashed border-gray-300",
                      children: a
                        ? "لا توجد بيانات مطابقة"
                        : "No matching data found",
                    }),
                ],
              }),
          jsxs("div", {
            className:
              "px-4 pt-[4px] pb-[0px] h-[34px] border-t border-black flex flex-col md:flex-row items-center justify-between gap-4 text-xs bg-slate-50/40 mt-auto rounded-b-[10px] text-slate-600",
            children: [
              jsxs("div", {
                className:
                  "flex items-center gap-1.5 text-slate-500 font-bold font-sans",
                children: [
                  jsx("span", { children: a ? "عرض" : "Show" }),
                  jsx("select", {
                    value: g,
                    onChange: (N) => {
                      (w(Number(N.target.value)), y(1));
                    },
                    className:
                      "bg-white border border-gray-300 rounded text-xs font-bold outline-none cursor-pointer w-[40px] h-[28px] text-center px-0 appearance-none focus:border-[#FF6900]",
                    style: {
                      width: "40px",
                      height: "28px",
                      WebkitAppearance: "none",
                      MozAppearance: "none",
                      appearance: "none",
                      textAlign: "center",
                    },
                    children: [5, 10, 25, 50, 100].map((N) =>
                      jsx("option", { value: N, children: N }, N),
                    ),
                  }),
                  jsx("span", { children: a ? "من أصل" : "of" }),
                  jsx("span", {
                    className:
                      "font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424] text-xs h-[24px] flex items-center justify-center",
                    children: ne.length,
                  }),
                ],
              }),
              jsxs("div", {
                className: "flex items-center gap-1 select-none",
                dir: "ltr",
                children: [
                  jsx("button", {
                    onClick: () => y((N) => Math.max(1, N - 1)),
                    disabled: u === 1,
                    className:
                      "p-1 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer flex items-center justify-center w-7 h-7",
                    children: jsx(ChevronLeft, { size: 13, strokeWidth: 2.5 }),
                  }),
                  jsx("div", {
                    className: "flex items-center px-1 gap-1",
                    children: [...Array(E)].map((N, q) => {
                      const Y = q + 1;
                      return Y === 1 || Y === E || (Y >= u - 1 && Y <= u + 1)
                        ? jsx(
                            "button",
                            {
                              onClick: () => y(Y),
                              className: `w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black font-mono transition-colors cursor-pointer border ${u === Y ? "bg-[#0a1945] text-white border-[#0a1945]" : "bg-white text-[#0a1945] border-gray-300 hover:border-[#0a1945]"}`,
                              children: Y,
                            },
                            Y,
                          )
                        : Y === u - 2 || Y === u + 2
                          ? jsx(
                              "span",
                              {
                                className: "text-slate-400 px-1 text-xs",
                                children: "...",
                              },
                              Y,
                            )
                          : null;
                    }),
                  }),
                  jsx("button", {
                    onClick: () => y((N) => Math.min(E, N + 1)),
                    disabled: u === E,
                    className:
                      "p-1 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer flex items-center justify-center w-7 h-7",
                    children: jsx(ChevronRight, { size: 13, strokeWidth: 2.5 }),
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      k &&
        jsx(ProductQuickView, {
          viewingProduct: k,
          setViewingProduct: M,
          lang: t,
        }),
    ],
  });
}

export default StoreValueReport;
